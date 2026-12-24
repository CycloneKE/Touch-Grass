/**
 * Host accounts: one record per signed-in host, remembering who they are and
 * which passes they hold. Players who join on their phones never need one.
 *
 * Phase 1 has no payments yet: passes are given from the admin console (for
 * pilots and testing). Phase 2 adds M-Pesa, which will call grantPass() too.
 */

import { MAX_SAVED_EVENTS, normalizeSavedEvent, type SavedEvent } from '../shared/events.ts';

export type HostPassKind = 'night' | 'month';

export interface HostPass {
  kind: HostPassKind;
  startsAt: number;
  expiresAt: number;
  /** Who gave it: the admin console now, M-Pesa later. */
  source: 'admin' | 'mpesa';
  note?: string;
}

export interface HostAccount {
  /** Stable id built from the sign-in provider and the provider's user id. */
  id: string;
  provider: string;
  displayName: string;
  email: string | null;
  createdAt: number;
  lastSeenAt: number;
  passes: HostPass[];
  /** Event setups the host saved to use again. */
  events?: SavedEvent[];
}

/** The part of a sign-in profile this module needs. */
export interface HostIdentity {
  id: string;
  provider: string;
  displayName: string;
  email: string | null;
}

export interface HostAccountPersistence {
  loadHostAccounts(): Promise<HostAccount[] | null>;
  saveHostAccount(account: HostAccount): Promise<void>;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** How long each pass lasts. */
export const PASS_DURATION_MS: Record<HostPassKind, number> = {
  night: DAY,
  month: 30 * DAY,
};

export const PASS_LABELS: Record<HostPassKind, string> = {
  night: 'Night pass',
  month: 'Month pass',
};

/**
 * Database-safe account id, e.g. "google_1234". Only letters, digits, "_" and "-",
 * so it can be used directly as a document id.
 */
export function hostAccountIdFor(identity: Pick<HostIdentity, 'id' | 'provider'>): string {
  const clean = (s: string) => String(s ?? '').replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 96);
  return `${clean(identity.provider)}_${clean(identity.id)}`;
}

/** The pass that is running right now, preferring the one that lasts longest. */
export function activePass(account: HostAccount | null | undefined, now = Date.now()): HostPass | null {
  if (!account) return null;
  let best: HostPass | null = null;
  for (const pass of account.passes) {
    if (pass.startsAt <= now && pass.expiresAt > now && (!best || pass.expiresAt > best.expiresAt)) {
      best = pass;
    }
  }
  return best;
}

export function isPassKind(value: unknown): value is HostPassKind {
  return value === 'night' || value === 'month';
}

export class HostAccountStore {
  private accounts = new Map<string, HostAccount>();

  constructor(private persistence?: HostAccountPersistence) {}

  /** Loads saved accounts at start-up. Safe to skip when there is no database. */
  public async load(): Promise<number> {
    if (!this.persistence) return 0;
    const saved = await this.persistence.loadHostAccounts();
    if (!saved) return 0;
    for (const account of saved) {
      if (account?.id) this.accounts.set(account.id, { ...account, passes: account.passes ?? [] });
    }
    return saved.length;
  }

  public get(id: string): HostAccount | null {
    return this.accounts.get(id) ?? null;
  }

  /** Finds the host's account, creating it on first sign-in, and notes the visit. */
  public getOrCreate(identity: HostIdentity, now = Date.now()): HostAccount {
    const id = hostAccountIdFor(identity);
    const existing = this.accounts.get(id);
    if (existing) {
      // Save at most once an hour for routine visits, so busy hosts don't cause constant writes.
      const changed =
        existing.displayName !== identity.displayName || existing.email !== identity.email;
      existing.displayName = identity.displayName;
      existing.email = identity.email;
      const due = now - existing.lastSeenAt > HOUR;
      existing.lastSeenAt = now;
      if (changed || due) this.save(existing);
      return existing;
    }
    const created: HostAccount = {
      id,
      provider: identity.provider,
      displayName: identity.displayName,
      email: identity.email,
      createdAt: now,
      lastSeenAt: now,
      passes: [],
    };
    this.accounts.set(id, created);
    this.save(created);
    return created;
  }

  /**
   * Adds a pass. If the host already has time left, the new pass starts when the
   * current one ends, so buying twice never wastes time.
   */
  public grantPass(
    id: string,
    kind: HostPassKind,
    source: HostPass['source'],
    note?: string,
    now = Date.now()
  ): HostAccount | null {
    const account = this.accounts.get(id);
    if (!account) return null;
    const latestEnd = account.passes.reduce((max, p) => Math.max(max, p.expiresAt), 0);
    const startsAt = Math.max(now, latestEnd);
    account.passes.push({
      kind,
      startsAt,
      expiresAt: startsAt + PASS_DURATION_MS[kind],
      source,
      ...(note ? { note: note.slice(0, 140) } : {}),
    });
    // Keep the record small: drop passes that ended more than 90 days ago.
    account.passes = account.passes.filter((p) => p.expiresAt > now - 90 * DAY);
    this.save(account);
    return account;
  }

  /** The host's saved events. Ones that can no longer be played are left out. */
  public listEvents(id: string): SavedEvent[] {
    return (this.accounts.get(id)?.events ?? [])
      .map(normalizeSavedEvent)
      .filter((e): e is SavedEvent => e !== null);
  }

  /** Adds an event or replaces the one with the same id. False when the account is full. */
  public saveEvent(id: string, event: SavedEvent): boolean {
    const account = this.accounts.get(id);
    if (!account) return false;
    const others = this.listEvents(id).filter((e) => e.id !== event.id);
    if (others.length >= MAX_SAVED_EVENTS) return false;
    account.events = [event, ...others];
    this.save(account);
    return true;
  }

  public deleteEvent(id: string, eventId: string): void {
    const account = this.accounts.get(id);
    if (!account?.events) return;
    account.events = account.events.filter((e) => e.id !== eventId);
    this.save(account);
  }

  /** Most recently seen first, for the admin console. */
  public list(limit = 200): HostAccount[] {
    return Array.from(this.accounts.values())
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
      .slice(0, limit);
  }

  private save(account: HostAccount) {
    if (this.persistence) void this.persistence.saveHostAccount({ ...account, passes: [...account.passes] });
  }
}
