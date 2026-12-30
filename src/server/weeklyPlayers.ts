import crypto from 'node:crypto';
import { pointsForAnswer } from '../shared/daily.ts';
import { buildDailyChallenge } from './dailyQuiz.ts';
import {
  FIRST_SPLIT,
  kenyaDate,
  LEAGUE_FULL,
  nicknameFault,
  nicknameKey,
  normalizeNickname,
  PLAYER_ID,
  weekCloses,
  weekOf,
  weekPoints,
  type DayPicks,
  type NicknameFault,
  type WeeklyBoard,
  type WeeklyRow,
} from '../shared/weekly.ts';
import { isRudeName } from './moderation.ts';

/** Everything kept about a player on the board. It is deleted when the week closes. */
export interface WeeklyPlayer {
  id: string;
  week: string;
  name: string;
  /** Proof of whose entry it is, stored so that it cannot be read back. */
  keyHash: string;
  league: number;
  /** Points for each day of the quiz. */
  days: Record<string, number>;
  reports: number;
  /** An admin has looked at the nickname and found nothing wrong. */
  checked: boolean;
  /** Taken down by an admin. Kept until the week closes, so that the name and the phone stay out. */
  removed: boolean;
}

/** How many people got 0, 1, 2... right on one day. Says nothing about who. */
export interface DayTotals {
  day: string;
  counts: number[];
}

export interface WeeklyDatabase {
  /** Null when the database cannot be read. */
  loadWeekly(): Promise<{ players: unknown[]; totals: unknown[] } | null>;
  /** False when nothing was saved. */
  saveWeeklyPlayer(player: WeeklyPlayer): Promise<boolean>;
  deleteWeeklyPlayer(id: string): Promise<boolean>;
  saveDayTotals(totals: DayTotals): Promise<boolean>;
  deleteDayTotals(day: string): Promise<boolean>;
}

const DAY = 24 * 60 * 60 * 1000;
const MAX_PLAYERS = 20_000;
const BOARD_SIZE = 60;
/** This many people reporting a nickname hides it until an admin has looked. */
const REPORTS_TO_HIDE = 3;
const ID_CHARS = 'abcdefghijkmnpqrstuvwxyz23456789';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const FAULTS: Record<NicknameFault, string> = {
  short: 'Choose a nickname of at least 3 letters.',
  long: 'That nickname is too long. Use 18 letters or fewer.',
  letters: 'Use letters, numbers and spaces only, with at least two letters.',
  contact: 'Please leave out phone numbers, links and addresses. Everyone can see the nickname.',
  given_out: 'The game gives that name to players at random, so nobody can choose it. Pick another one.',
  official: 'That nickname looks as if it belongs to the game itself. Pick another one.',
};

const hash = (key: string) => crypto.createHash('sha256').update(key).digest('hex');
const count = (raw: unknown) => (Number.isInteger(raw) && (raw as number) >= 0 ? (raw as number) : 0);

function readPlayer(raw: unknown): WeeklyPlayer | null {
  const p = raw as Partial<WeeklyPlayer> | null;
  if (!p || typeof p.id !== 'string' || !PLAYER_ID.test(p.id) || typeof p.name !== 'string' || typeof p.keyHash !== 'string') return null;
  return {
    id: p.id,
    week: typeof p.week === 'string' ? p.week : '',
    name: p.name,
    keyHash: p.keyHash,
    league: Math.max(1, count(p.league)),
    days: Object.fromEntries(Object.entries(p.days ?? {}).filter(([d]) => DATE.test(d)).map(([d, n]) => [d, count(n)])),
    reports: count(p.reports),
    checked: p.checked === true,
    removed: p.removed === true,
  };
}

/** Marks a day's answers, or null when they are not answers to that day's questions. */
export function markDay(raw: unknown): { day: string; points: number; right: number } | null {
  const { day, picks } = (raw ?? {}) as Partial<DayPicks>;
  if (typeof day !== 'string' || !DATE.test(day) || !Array.isArray(picks)) return null;
  const questions = buildDailyChallenge(day);
  if (picks.length !== questions.length) return null;
  let combo = 0;
  let points = 0;
  let right = 0;
  for (const [i, q] of questions.entries()) {
    if (picks[i]?.id !== q.id || !Number.isInteger(picks[i].pick)) return null;
    const correct = picks[i].pick === q.correctDisplayIndex;
    combo = correct ? combo + 1 : 0;
    if (correct) right += 1;
    points += correct ? pointsForAnswer(q.pointsWorth, combo) : 0;
  }
  return { day, points, right };
}

export class WeeklyPlayers {
  private players = new Map<string, WeeklyPlayer>();
  private totals = new Map<string, number[]>();
  /** Players and days changed or deleted here, and not yet in the database. */
  private unsaved = new Set<string>();
  /** Who has reported whom, only while the server runs, so that one person counts once. */
  private reporters = new Set<string>();
  private loaded = false;
  private busy: Promise<void> | null = null;

  constructor(private readonly db: WeeklyDatabase, private readonly now: () => number = Date.now) {}

  /** Reads what was saved the first time, wipes a week that has closed, then saves anything new. */
  public sync(): Promise<void> {
    this.busy ??= this.run().finally(() => { this.busy = null; });
    return this.busy;
  }

  private async run(): Promise<void> {
    if (!this.loaded) {
      const saved = await this.db.loadWeekly();
      if (!saved) return;
      for (const raw of saved.players) {
        const player = readPlayer(raw);
        if (player && !this.players.has(player.id)) this.players.set(player.id, player);
      }
      for (const raw of saved.totals as Array<Partial<DayTotals> | null>) {
        if (typeof raw?.day !== 'string' || !DATE.test(raw.day) || !Array.isArray(raw.counts)) continue;
        const here = this.totals.get(raw.day) ?? [];
        this.totals.set(raw.day, Array.from({ length: Math.max(here.length, raw.counts.length) }, (_, i) => count(raw.counts![i]) + (here[i] ?? 0)));
        if (here.length) this.unsaved.add(raw.day);
      }
      this.loaded = true;
    }
    this.wipeOld();
    while (this.unsaved.size > 0) {
      const ids = [...this.unsaved];
      this.unsaved.clear();
      let failed = false;
      for (const id of ids) {
        if (!(await this.save(id))) {
          this.unsaved.add(id);
          failed = true;
        }
      }
      if (failed) return;
    }
  }

  private save(id: string): Promise<boolean> {
    if (DATE.test(id)) {
      const counts = this.totals.get(id);
      return counts ? this.db.saveDayTotals({ day: id, counts: [...counts] }) : this.db.deleteDayTotals(id);
    }
    const player = this.players.get(id);
    return player ? this.db.saveWeeklyPlayer({ ...player, days: { ...player.days } }) : this.db.deleteWeeklyPlayer(id);
  }

  private changed(...ids: string[]): void {
    for (const id of ids) this.unsaved.add(id);
    void this.sync().catch(() => undefined);
  }

  private week(): string {
    return weekOf(kenyaDate(this.now()));
  }

  /** Every entry of a week that has closed goes, whole. Totals of a day go a week later. */
  private wipeOld(): void {
    const week = this.week();
    for (const p of this.players.values()) {
      if (p.week === week) continue;
      this.players.delete(p.id);
      this.unsaved.add(p.id);
    }
    const oldest = kenyaDate(this.now() - 7 * DAY);
    for (const day of this.totals.keys()) {
      if (day >= oldest) continue;
      this.totals.delete(day);
      this.unsaved.add(day);
    }
    if (this.reporters.size > 0) {
      for (const r of this.reporters) if (!this.players.has(r.split(':')[0])) this.reporters.delete(r);
    }
  }

  private thisWeek(): WeeklyPlayer[] {
    const week = this.week();
    return [...this.players.values()].filter((p) => p.week === week);
  }

  public join(rawName: unknown, results: unknown): { id: string; key: string } | { error: string } {
    const name = normalizeNickname(rawName);
    const fault = nicknameFault(name);
    if (fault) return { error: FAULTS[fault] };
    if (isRudeName(name)) return { error: 'That nickname contains a word we do not allow. Pick another one.' };
    const here = this.thisWeek();
    const taken = nicknameKey(name);
    if (here.some((p) => nicknameKey(p.name) === taken)) {
      return { error: 'Somebody has that nickname this week, or one that looks the same. Pick another one.' };
    }
    if (here.length >= MAX_PLAYERS) return { error: 'The board is full this week. Try again on Monday.' };
    let id: string;
    do id = Array.from({ length: 10 }, () => ID_CHARS[crypto.randomInt(ID_CHARS.length)]).join('');
    while (this.players.has(id));
    const key = crypto.randomBytes(16).toString('hex');
    const player: WeeklyPlayer = {
      id, week: this.week(), name, keyHash: hash(key), league: this.leagueFor(here), days: {}, reports: 0, checked: false, removed: false,
    };
    this.players.set(id, player);
    this.addResults(player, results);
    this.changed(id);
    return { id, key };
  }

  /**
   * A new player goes to the emptiest league. When all are full, another one opens, with an equal
   * share of players drawn at random from the rest, so that it does not start empty.
   */
  private leagueFor(here: WeeklyPlayer[]): number {
    const leagues = Math.max(1, ...here.map((p) => p.league));
    const members = Array.from({ length: leagues }, (_, i) => here.filter((p) => p.league === i + 1));
    if (here.length + 1 >= leagues * (leagues === 1 ? FIRST_SPLIT : LEAGUE_FULL)) {
      const share = Math.floor(here.length / (leagues + 1));
      for (let moved = 0; moved < share; moved++) {
        const from = members.reduce((a, b) => (b.length > a.length ? b : a));
        const [player] = from.splice(crypto.randomInt(from.length), 1);
        player.league = leagues + 1;
        this.unsaved.add(player.id);
      }
      return leagues + 1;
    }
    return members.reduce((best, m, i) => (m.length < members[best].length ? i : best), 0) + 1;
  }

  /** The entry, if this key is the one its phone was given. */
  public owned(id: unknown, key: unknown): WeeklyPlayer | null {
    const player = typeof id === 'string' ? this.players.get(id) : undefined;
    if (!player || typeof key !== 'string' || player.week !== this.week()) return null;
    return crypto.timingSafeEqual(Buffer.from(hash(key)), Buffer.from(player.keyHash.padEnd(64).slice(0, 64))) ? player : null;
  }

  /** Marks and adds days of this week. The first answers sent for a day stand. */
  public addResults(player: WeeklyPlayer, results: unknown): void {
    if (player.removed || !Array.isArray(results)) return;
    // East of Kenya it is already tomorrow.
    const latest = kenyaDate(this.now() + DAY);
    for (const raw of results.slice(0, 7)) {
      const marked = markDay(raw);
      if (!marked || marked.day > latest || weekOf(marked.day) !== player.week || marked.day in player.days) continue;
      player.days[marked.day] = marked.points;
      this.changed(player.id);
    }
  }

  /** Counts a finished quiz for "better than 72% of players". Nothing is noted about who played. */
  public countDay(raw: unknown): boolean {
    const marked = markDay(raw);
    if (!marked || marked.day < kenyaDate(this.now() - DAY) || marked.day > kenyaDate(this.now() + DAY)) return false;
    const counts = this.totals.get(marked.day) ?? [];
    this.totals.set(marked.day, Array.from({ length: Math.max(counts.length, marked.right + 1) }, (_, i) => (counts[i] ?? 0) + (i === marked.right ? 1 : 0)));
    this.changed(marked.day);
    return true;
  }

  public countsFor(day: unknown): number[] {
    return typeof day === 'string' ? this.totals.get(day) ?? [] : [];
  }

  public board(wanted: unknown, id?: unknown, key?: unknown): WeeklyBoard {
    const here = this.thisWeek();
    const you = this.owned(id, key);
    const leagues = Math.max(1, ...here.map((p) => p.league));
    const asked = Number(wanted);
    const league = Number.isInteger(asked) && asked >= 1 && asked <= leagues ? asked : you?.league ?? 1;
    const week = this.week();
    return {
      week,
      closesAt: weekCloses(week),
      players: here.filter((p) => !p.removed).length,
      leagues,
      league,
      rows: this.ranked(here, league).slice(0, BOARD_SIZE),
      you: you && {
        id: you.id,
        name: you.name,
        league: you.league,
        place: this.ranked(here, you.league).find((r) => r.id === you.id)?.place ?? 0,
        points: weekPoints(you.days),
        days: Object.keys(you.days).length,
        sent: Object.keys(you.days).sort(),
        removed: you.removed,
      },
    };
  }

  private ranked(here: WeeklyPlayer[], league: number): WeeklyRow[] {
    const rows = here
      .filter((p) => p.league === league && !p.removed)
      .map((p) => ({
        place: 0,
        id: p.id,
        name: p.reports >= REPORTS_TO_HIDE ? null : p.name,
        points: weekPoints(p.days),
        days: Object.keys(p.days).length,
      }))
      .sort((a, b) => b.points - a.points || (a.name ?? '').localeCompare(b.name ?? ''));
    rows.forEach((r, i) => { r.place = rows[i - 1]?.points === r.points ? rows[i - 1].place : i + 1; });
    return rows;
  }

  /** `reporter` is used only to count each person once, and is not saved. */
  public report(id: string, reporter: string): boolean {
    const player = this.players.get(id);
    if (!player || player.removed) return false;
    const mark = `${id}:${hash(reporter)}`;
    if (player.checked || this.reporters.has(mark)) return true;
    this.reporters.add(mark);
    player.reports += 1;
    this.changed(id);
    return true;
  }

  public remove(id: string): boolean {
    if (!this.players.delete(id)) return false;
    this.changed(id);
    return true;
  }

  /** The admin's decision about a nickname. */
  public decide(id: string, fine: boolean): boolean {
    const player = this.players.get(id);
    if (!player) return false;
    player.reports = 0;
    player.checked = fine;
    player.removed = !fine;
    this.changed(id);
    return true;
  }

  /** For the admin page: reported nicknames, then the rest. */
  public forAdmin(): Array<{ id: string; name: string; points: number; reports: number; hidden: boolean; removed: boolean }> {
    return this.thisWeek()
      .map((p) => ({
        id: p.id, name: p.name, points: weekPoints(p.days), reports: p.reports, hidden: p.reports >= REPORTS_TO_HIDE, removed: p.removed,
      }))
      .sort((a, b) => b.reports - a.reports || Number(a.removed) - Number(b.removed) || b.points - a.points)
      .slice(0, 300);
  }
}
