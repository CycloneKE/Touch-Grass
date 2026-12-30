import crypto from 'node:crypto';
import {
  GROUP_ID,
  GROUP_NAME_MIN,
  monthPoints,
  nightOf,
  nightPoints,
  NIGHTS_KEPT_DAYS,
  normalizeGroupName,
  QUIET_GROUP_DAYS,
  RANKED_MIN_PLAYERS,
  type GroupBoardRow,
  type GroupListing,
  type GroupNight,
  type GroupView,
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

export interface GroupsDatabase {
  /** Null when the database cannot be read. */
  loadGroups(): Promise<unknown[] | null>;
  /** False when nothing was saved. */
  saveGroup(group: GroupRecord): Promise<boolean>;
  deleteGroup(id: string): Promise<boolean>;
}

const DAY = 24 * 60 * 60 * 1000;
const MAX_GROUPS = 20_000;
const BOARD_SIZE = 50;
const ID_CHARS = 'abcdefghijkmnpqrstuvwxyz23456789';
const LISTINGS: GroupListing[] = ['private', 'asked', 'listed', 'refused'];

const hash = (key: string) => crypto.createHash('sha256').update(key).digest('hex');
const count = (raw: unknown) => (Number.isInteger(raw) && (raw as number) >= 0 ? (raw as number) : 0);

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
      .map((n) => ({ day: n.day, players: count(n.players), right: count(n.right), asked: count(n.asked) })),
  };
}

export class Groups {
  private groups = new Map<string, GroupRecord>();
  /** Changed or deleted here, and not yet in the database. */
  private unsaved = new Set<string>();
  private loaded = false;
  private busy: Promise<void> | null = null;

  constructor(private readonly db: GroupsDatabase, private readonly now: () => number = Date.now) {}

  /** Reads the saved groups the first time, clears out old ones, then saves anything new. */
  public sync(): Promise<void> {
    this.busy ??= this.run().finally(() => { this.busy = null; });
    return this.busy;
  }

  private async run(): Promise<void> {
    if (!this.loaded) {
      const rows = await this.db.loadGroups();
      if (!rows) return;
      for (const raw of rows) {
        const group = readGroup(raw);
        if (group && !this.groups.has(group.id)) this.groups.set(group.id, group);
      }
      this.loaded = true;
    }
    this.clearOld();
    while (this.unsaved.size > 0) {
      const ids = [...this.unsaved];
      this.unsaved.clear();
      let failed = false;
      for (const id of ids) {
        const group = this.groups.get(id);
        const done = group ? await this.db.saveGroup({ ...group, nights: [...group.nights] }) : await this.db.deleteGroup(id);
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

  /** Nights go after a year, and a group goes when nobody has played for three months. */
  private clearOld(): void {
    const now = this.now();
    const oldest = nightOf(now - NIGHTS_KEPT_DAYS * DAY);
    for (const group of this.groups.values()) {
      if (Math.max(group.createdAt, group.lastPlayedAt) < now - QUIET_GROUP_DAYS * DAY) {
        this.groups.delete(group.id);
        this.unsaved.add(group.id);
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
    const place = group.listing === 'listed' ? this.ranked().find((r) => r.id === id)?.place : undefined;
    return {
      id: group.id,
      name: group.name,
      month,
      points: monthPoints(group.nights, month),
      place: place ?? null,
      nights: [...group.nights].reverse().slice(0, 12).map((n) => ({ day: n.day, players: n.players, points: nightPoints(n) })),
      listed: group.listing === 'listed',
      ...(this.kept(id, key) ? { listing: group.listing } : {}),
    };
  }

  public board(): { month: string; rows: GroupBoardRow[] } {
    return { month: this.month(), rows: this.ranked().slice(0, BOARD_SIZE) };
  }

  /** Adds a finished Ranked night. Only the first one of an evening counts. */
  public addNight(id: string, result: { players: number; right: number; asked: number }): RankedOutcome {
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
    if (!this.groups.delete(id)) return false;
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

  private ranked(): GroupBoardRow[] {
    const month = this.month();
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
