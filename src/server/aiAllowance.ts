/**
 * Daily AI round allowance. Every AI round costs money (the AI provider bills per
 * use), so each host gets a set number per day depending on their level:
 *
 *   guest   not signed in             1 a day (counted per internet address)
 *   free    signed in, no pass         3 a day
 *   pass    signed in with a pass     20 a day
 *
 * The day resets at midnight Nairobi time. The older per-address and per-room
 * limits in server.ts stay on as a backstop against abuse.
 */

export type AiTier = 'guest' | 'free' | 'pass';

export const AI_DAILY_LIMITS: Record<AiTier, number> = {
  guest: 1,
  free: 3,
  pass: 20,
};

export interface AiAllowanceStatus {
  tier: AiTier;
  used: number;
  limit: number;
  remaining: number;
  /** When the count goes back to zero (next Nairobi midnight), as a timestamp. */
  resetsAt: number;
}

/** Nairobi is UTC+3 all year (no daylight saving). */
const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Calendar day in Nairobi, e.g. "2026-12-19". */
export function nairobiDayKey(now = Date.now()): string {
  return new Date(now + NAIROBI_OFFSET_MS).toISOString().slice(0, 10);
}

/** The next Nairobi midnight after `now`. */
export function nextNairobiMidnight(now = Date.now()): number {
  const local = now + NAIROBI_OFFSET_MS;
  return Math.floor(local / DAY_MS) * DAY_MS + DAY_MS - NAIROBI_OFFSET_MS;
}

/** Who is counted: the account for signed-in hosts, the internet address for guests. */
export function allowanceKey(accountId: string | null, clientIp: string): string {
  return accountId ? `acct:${accountId}` : `ip:${clientIp}`;
}

export class AiAllowance {
  /** "key|day" -> rounds used that day. Old days are dropped as the date moves on. */
  private used = new Map<string, number>();
  private currentDay = '';

  private roll(now: number) {
    const day = nairobiDayKey(now);
    if (day !== this.currentDay) {
      this.used.clear();
      this.currentDay = day;
    }
  }

  public status(key: string, tier: AiTier, now = Date.now()): AiAllowanceStatus {
    this.roll(now);
    const limit = AI_DAILY_LIMITS[tier];
    const used = this.used.get(key) ?? 0;
    return {
      tier,
      used,
      limit,
      remaining: Math.max(0, limit - used),
      resetsAt: nextNairobiMidnight(now),
    };
  }

  /**
   * Takes one round from today's allowance before the AI is called, so two quick
   * clicks can't both slip through. Call refund() if the AI then fails.
   */
  public reserve(key: string, tier: AiTier, now = Date.now()): { ok: boolean; status: AiAllowanceStatus } {
    const before = this.status(key, tier, now);
    if (before.remaining <= 0) return { ok: false, status: before };
    this.used.set(key, before.used + 1);
    return { ok: true, status: this.status(key, tier, now) };
  }

  /** Gives a round back, for when the AI failed and the host got nothing. */
  public refund(key: string, now = Date.now()) {
    this.roll(now);
    const used = this.used.get(key) ?? 0;
    if (used > 0) this.used.set(key, used - 1);
  }
}

/** Plain-language message for when today's AI rounds are used up. */
export function aiLimitMessage(tier: AiTier): string {
  if (tier === 'guest') {
    return `You've used today's free AI round. Sign in to get ${AI_DAILY_LIMITS.free} a day.`;
  }
  if (tier === 'free') {
    return `You've used your ${AI_DAILY_LIMITS.free} free AI rounds for today. They reset at midnight.`;
  }
  return `You've used all ${AI_DAILY_LIMITS.pass} AI rounds for today. They reset at midnight.`;
}
