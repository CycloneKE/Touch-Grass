import crypto from 'node:crypto';
import {
  GROUP_ID,
  GROUP_NAME_MIN,
  monthBefore,
  monthPoints,
  nightOf,
  nightPoints,
  NIGHTS_KEPT_DAYS,
  normalizeGroupName,
  QUIET_GROUP_DAYS,
  RANKED_FORMATS,
  RANKED_MIN_PLAYERS,
  yearRecap,
  type CategoryTallies,
  type GroupBoardRow,
  type GroupListing,
  type GroupNight,
  type GroupView,
  type HallOfFameMonth,
  type NightResult,
  type RankedOutcome,
} from '../shared/groups.ts';
import { containsProfanity } from './moderation.ts';

/** The whole record of a group. There is nothing in it about any person. */
export interface GroupRecord {
  id: string;
  name: string;
  /** Proof of who keeps the group, stored so that it cannot be read back. */
  keyHash: string;
  createdAt: number;
  lastPlayedAt: number;
  listing: GroupListing;
  reports: number;
  nights: GroupNight[];
}

/** A finished month. The winners' names stay in their own records, so that deleting a group deletes its name. */
export interface SeasonRecord {
  month: string;
  winners: Array<{ id: string; points: number; nights: number }>;
}

export interface GroupsDatabase {
  /** Null when the database cannot be read. */
  loadGroups(): Promise<unknown[] | null>;
  /** False when nothing was saved. */
  saveGroup(group: GroupRecord): Promise<boolean>;
  deleteGroup(id: string): Promise<boolean>;
  loadSeasons(): Promise<unknown[] | null>;
  saveSeason(season: SeasonRecord): Promise<boolean>;
}

const DAY = 24 * 60 * 60 * 1000;
const MAX_GROUPS = 20_000;
const BOARD_SIZE = 50;
const ID_CHARS = 'abcdefghijkmnpqrstuvwxyz23456789';
const LISTINGS: GroupListing[] = ['private', 'asked', 'listed', 'refused'];

const hash = (key: string) => crypto.createHash('sha256').update(key).digest('hex');
const count = (raw: unknown) => (Number.isInteger(raw) && (raw as number) >= 0 ? (raw as number) : 0);

function readCategories(raw: unknown): CategoryTallies {
  const saved = (raw ?? {}) as CategoryTallies;
  return Object.fromEntries(
    RANKED_FORMATS.filter((f) => count(saved[f]?.asked) > 0).map((f) => [f, { right: count(saved[f]!.right), asked: saved[f]!.asked }])
  );
}

function readSeason(raw: unknown): SeasonRecord | null {
  const s = raw as Partial<SeasonRecord> | null;
  if (!s || typeof s.month !== 'string' || !/^\d{4}-\d{2}$/.test(s.month) || !Array.isArray(s.winners)) return null;
  return {
    month: s.month,
    winners: s.winners
      .filter((w) => typeof w?.id === 'string')
      .map((w) => ({ id: w.id, points: count(w.points), nights: count(w.nights) })),
  };
}

function readGroup(raw: unknown): GroupRecord | null {
  const g = raw as Partial<GroupRecord> | null;
  if (!g || typeof g.id !== 'string' || !GROUP_ID.test(g.id) || typeof g.name !== 'string' || typeof g.keyHash !== 'string') return null;
  return {
    id: g.id,
    name: g.name,
    keyHash: g.keyHash,
    createdAt: count(g.createdAt),
    lastPlayedAt: count(g.lastPlayedAt),
    listing: LISTINGS.includes(g.listing!) ? g.listing! : 'private',
    reports: count(g.reports),
    nights: (Array.isArray(g.nights) ? g.nights : [])
      .filter((n) => typeof n?.day === 'string')
      .map((n) => ({ day: n.day, players: count(n.players), right: count(n.right), asked: count(n.asked), categories: readCategories(n.categories) })),
  };
}

export class Groups {
  private groups = new Map<string, GroupRecord>();
  /** Finished months, by month. */
  private seasons = new Map<string, SeasonRecord>();
  /** Groups and months changed or deleted here, and not yet in the database. */
  private unsaved = new Set<string>();
  private loaded = false;
  private busy: Promise<void> | null = null;

  constructor(private readonly db: GroupsDatabase, private readonly now: () => number = Date.now) {}

  /** Reads the saved groups the first time, closes a month that has ended, clears out old groups, then saves anything new. */
  public sync(): Promise<void> {
    this.busy ??= this.run().finally(() => { this.busy = null; });
    return this.busy;
  }

  private async run(): Promise<void> {
    if (!this.loaded) {
      const [rows, months] = await Promise.all([this.db.loadGroups(), this.db.loadSeasons()]);
      if (!rows || !months) return;
      for (const raw of months) {
        const season = readSeason(raw);
        if (season) this.seasons.set(season.month, season);
      }
      for (const raw of rows) {
        const group = readGroup(raw);
        if (group && !this.groups.has(group.id)) this.groups.set(group.id, group);
      }
      this.loaded = true;
    }
    this.closeMonths();
    this.clearOld();
    while (this.unsaved.size > 0) {
      const ids = [...this.unsaved];
      this.unsaved.clear();
      let failed = false;
      for (const id of ids) {
        const group = this.groups.get(id);
        const season = this.seasons.get(id);
        const done = season
          ? await this.db.saveSeason({ ...season, winners: [...season.winners] })
          : group
            ? await this.db.saveGroup({ ...group, nights: [...group.nights] })
            : await this.db.deleteGroup(id);
        if (!done) {
          this.unsaved.add(id);
          failed = true;
        }
      }
      if (failed) return;
    }
  }

  private changed(id: string): void {
    this.unsaved.add(id);
    void this.sync().catch(() => undefined);
  }

  /**
   * Fixes the champions of every month that has ended since the last time. Later changes to the
   * board cannot make a new one. The first time ever, only the month before this one is closed.
   */
  private closeMonths(): void {
    const ended = monthBefore(this.month());
    const last = [...this.seasons.keys()].sort().at(-1) ?? monthBefore(ended);
    for (let month = ended; month > last; month = monthBefore(month)) {
      const winners = this.ranked(month).filter((r) => r.place === 1 && r.points > 0);
      this.seasons.set(month, { month, winners: winners.map(({ id, points, nights }) => ({ id, points, nights })) });
      this.unsaved.add(month);
    }
  }

  private wonBy(id: string): string[] {
    return [...this.seasons.values()].filter((s) => s.winners.some((w) => w.id === id)).map((s) => s.month);
  }

  private forget(id: string): void {
    this.groups.delete(id);
    this.unsaved.add(id);
    for (const month of this.wonBy(id)) {
      const season = this.seasons.get(month)!;
      season.winners = season.winners.filter((w) => w.id !== id);
      this.unsaved.add(month);
    }
  }

  /**
   * Nights go after 400 days, and a group goes when nobody has played for three months. A group
   * that is in the Hall of Fame stays, or its name would vanish from there.
   */
  private clearOld(): void {
    const now = this.now();
    const oldest = nightOf(now - NIGHTS_KEPT_DAYS * DAY);
    for (const group of this.groups.values()) {
      const quiet = Math.max(group.createdAt, group.lastPlayedAt) < now - QUIET_GROUP_DAYS * DAY;
      if (quiet && !(group.listing === 'listed' && this.wonBy(group.id).length > 0)) {
        this.forget(group.id);
        continue;
      }
      const kept = group.nights.filter((n) => n.day >= oldest);
      if (kept.length < group.nights.length) {
        group.nights = kept;
        this.unsaved.add(group.id);
      }
    }
  }

  public create(rawName: unknown): { id: string; key: string } | { error: string } {
    const name = normalizeGroupName(rawName);
    if (name.length < GROUP_NAME_MIN) return { error: `Give the group a name of at least ${GROUP_NAME_MIN} letters.` };
    if (containsProfanity(name)) return { error: 'That name contains a word we do not allow. Choose another one.' };
    if (this.groups.size >= MAX_GROUPS) return { error: 'No new groups can be made right now. Try again later.' };
    let id: string;
    do id = Array.from({ length: 10 }, () => ID_CHARS[crypto.randomInt(ID_CHARS.length)]).join('');
    while (this.groups.has(id));
    const key = crypto.randomBytes(16).toString('hex');
    this.groups.set(id, {
      id, name, keyHash: hash(key), createdAt: this.now(), lastPlayedAt: 0, listing: 'private', reports: 0, nights: [],
    });
    this.changed(id);
    return { id, key };
  }

  /** The group, if this key is the one its keeper was given. */
  public kept(id: unknown, key: unknown): GroupRecord | null {
    const group = typeof id === 'string' ? this.groups.get(id) : undefined;
    if (!group || typeof key !== 'string') return null;
    return crypto.timingSafeEqual(Buffer.from(hash(key)), Buffer.from(group.keyHash.padEnd(64).slice(0, 64))) ? group : null;
  }

  public view(id: string, key?: unknown): GroupView | null {
    const group = this.groups.get(id);
    if (!group) return null;
    const month = this.month();
    const place = group.listing === 'listed' ? this.ranked(month).find((r) => r.id === id)?.place : undefined;
    const won = this.wonBy(id);
    // A month that was won is remembered for longer than its nights.
    const past = [...new Set([...group.nights.map((n) => n.day.slice(0, 7)), ...won])].filter((m) => m < month).sort().reverse();
    return {
      id: group.id,
      name: group.name,
      month,
      points: monthPoints(group.nights, month),
      place: place ?? null,
      nights: [...group.nights].reverse().slice(0, 12).map((n) => ({ day: n.day, players: n.players, points: nightPoints(n) })),
      listed: group.listing === 'listed',
      past: past.map((m) => {
        const win = this.seasons.get(m)?.winners.find((w) => w.id === id);
        return {
          month: m,
          points: win?.points ?? monthPoints(group.nights, m),
          nights: win?.nights ?? group.nights.filter((n) => n.day.startsWith(m)).length,
          won: win !== undefined,
        };
      }),
      year: yearRecap(group.nights, nightOf(this.now()), won),
      ...(this.kept(id, key) ? { listing: group.listing } : {}),
    };
  }

  public board(): { month: string; rows: GroupBoardRow[]; hall: HallOfFameMonth[] } {
    const month = this.month();
    return { month, rows: this.ranked(month).slice(0, BOARD_SIZE), hall: this.hall() };
  }

  /** Newest first. A group that left the board, or whose name was refused, is not shown. */
  private hall(): HallOfFameMonth[] {
    return [...this.seasons.values()]
      .sort((a, b) => b.month.localeCompare(a.month))
      .map(({ month, winners }) => ({
        month,
        winners: winners.flatMap((w) => {
          const group = this.groups.get(w.id);
          return group?.listing === 'listed' ? [{ ...w, name: group.name }] : [];
        }),
      }))
      .filter((s) => s.winners.length > 0);
  }

  /** Adds a finished Ranked night. Only the first one of an evening counts. */
  public addNight(id: string, result: NightResult): RankedOutcome {
    const group = this.groups.get(id);
    const night = { day: nightOf(this.now()), ...result };
    const outcome = { points: nightPoints(night), players: result.players };
    if (!group) return { ...outcome, status: 'gone' };
    if (result.players < RANKED_MIN_PLAYERS) return { ...outcome, status: 'too_few' };
    if (group.nights.some((n) => n.day === night.day)) return { ...outcome, status: 'played_today' };
    group.nights.push(night);
    group.lastPlayedAt = this.now();
    this.changed(id);
    return { ...outcome, status: 'saved' };
  }

  /** The keeper asks for the public board, or takes the group off it. */
  public setPublic(group: GroupRecord, wanted: boolean): void {
    if (wanted && group.listing !== 'private') return;
    // A refusal stands, or a keeper could ask again and again.
    if (!wanted && group.listing === 'refused') return;
    group.listing = wanted ? 'asked' : 'private';
    this.changed(group.id);
  }

  /** Only a group that strangers can see can be reported. */
  public report(id: string): boolean {
    const group = this.groups.get(id);
    if (group?.listing !== 'listed') return false;
    group.reports += 1;
    this.changed(id);
    return true;
  }

  public remove(id: string): boolean {
    if (!this.groups.has(id)) return false;
    this.forget(id);
    this.changed(id);
    return true;
  }

  /** The admin's decision about a name. Approving also clears old reports. */
  public decide(id: string, approve: boolean): boolean {
    const group = this.groups.get(id);
    if (!group || group.listing === 'private') return false;
    group.listing = approve ? 'listed' : 'refused';
    group.reports = 0;
    this.changed(id);
    return true;
  }

  /** For the admin page: names waiting, then reported ones, then the rest that asked to be public. */
  public forAdmin(): Array<Pick<GroupRecord, 'id' | 'name' | 'listing' | 'reports' | 'createdAt'> & { nights: number }> {
    const urgency = (g: GroupRecord) => (g.listing === 'asked' ? 0 : g.reports > 0 ? 1 : g.listing === 'listed' ? 2 : 3);
    return [...this.groups.values()]
      .filter((g) => g.listing !== 'private')
      .sort((a, b) => urgency(a) - urgency(b) || b.createdAt - a.createdAt)
      .slice(0, 200)
      .map((g) => ({ id: g.id, name: g.name, listing: g.listing, reports: g.reports, createdAt: g.createdAt, nights: g.nights.length }));
  }

  private month(): string {
    return nightOf(this.now()).slice(0, 7);
  }

  private ranked(month: string): GroupBoardRow[] {
    const rows = [...this.groups.values()]
      .filter((g) => g.listing === 'listed')
      .map((g) => ({
        place: 0,
        id: g.id,
        name: g.name,
        points: monthPoints(g.nights, month),
        nights: g.nights.filter((n) => n.day.startsWith(month)).length,
      }))
      .filter((r) => r.nights > 0)
      .sort((a, b) => b.points - a.points || a.nights - b.nights || a.name.localeCompare(b.name));
    rows.forEach((r, i) => {
      const before = rows[i - 1];
      r.place = before?.points === r.points && before.nights === r.nights ? before.place : i + 1;
    });
    return rows;
  }
}
