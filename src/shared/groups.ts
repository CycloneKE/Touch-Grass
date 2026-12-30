/**
 * Group boards: a chama, an office or a group of friends, ranked by its "Ranked nights".
 *
 * A group is only a name and its results. Who is in it, and who played, is never kept.
 */
import type { RoundFormat } from './types.ts';

export const GROUP_NAME_MIN = 3;
export const GROUP_NAME_MAX = 24;
export const GROUP_ID = /^[a-z2-9]{10}$/;

/** A Ranked night is the same game for everybody: one question from each of these, and nothing else. */
export const RANKED_FORMATS: RoundFormat[] = [
  'kitendawili',
  'county_clash',
  'roots',
  'kcpe_revenge',
  'mama_mboga',
  'name_the_jam',
  'music_history',
  'think_twice',
  'pub_nostalgia',
  'football',
  'movies',
  'pop_culture',
];
export const RANKED_ROUNDS = RANKED_FORMATS.length;
export const RANKED_MIN_PLAYERS = 3;
/** The best nights that make up a month's points, so playing more often is not enough to win. */
export const BEST_NIGHTS = 3;
/** A little over a year, so that a year's recap is still whole in the January after it. */
export const NIGHTS_KEPT_DAYS = 400;
export const QUIET_GROUP_DAYS = 90;
/** Fewer nights than this do not make a year worth telling. */
export const RECAP_MIN_NIGHTS = 3;

export interface Tally {
  right: number;
  /** Every question, once for each player who was there. Passing counts as a miss. */
  asked: number;
}

export type CategoryTallies = Partial<Record<RoundFormat, Tally>>;

export interface NightResult extends Tally {
  players: number;
  /** For the whole room together, never for one player. */
  categories: CategoryTallies;
}

export interface GroupNight extends NightResult {
  /** The evening it was played, in Kenya: "2026-12-30". */
  day: string;
}

/** A month that is over. */
export interface PastSeason {
  month: string;
  points: number;
  nights: number;
  /** Top of the public board when the month ended. */
  won: boolean;
}

/** The champions of one month: more than one when they were equal. */
export interface HallOfFameMonth {
  month: string;
  winners: Array<{ id: string; name: string; points: number; nights: number }>;
}

/** A group's year, for the page and the picture it shares. */
export interface GroupYear {
  year: string;
  /** True until December, while there is still a lot of the year to play. */
  soFar: boolean;
  nights: number;
  right: number;
  /** The share of right answers, out of 100. */
  percent: number;
  bestNight: { day: string; points: number };
  /** Null when there is nothing to tell apart. */
  best: CategoryScore | null;
  worst: CategoryScore | null;
  /** Months won on the public board. */
  won: string[];
}

export interface CategoryScore {
  format: RoundFormat;
  percent: number;
}

export type GroupListing = 'private' | 'asked' | 'listed' | 'refused';

/** What anybody with the link may see. */
export interface GroupView {
  id: string;
  name: string;
  month: string;
  points: number;
  /** Place on the public board. Null when the group is not on it. */
  place: number | null;
  nights: Array<{ day: string; players: number; points: number }>;
  listed: boolean;
  /** Newest first. */
  past: PastSeason[];
  year: GroupYear | null;
  /** Only sent to whoever keeps the group. */
  listing?: GroupListing;
}

export interface GroupBoardRow {
  /** Shared by groups with the same points and nights. */
  place: number;
  id: string;
  name: string;
  points: number;
  nights: number;
}

/** What became of a Ranked night when it ended. */
export interface RankedOutcome {
  points: number;
  players: number;
  status: 'saved' | 'too_few' | 'played_today' | 'gone';
}

export interface RankedRoom {
  groupId: string;
  name: string;
  outcome: RankedOutcome | null;
}

const HOUR = 60 * 60 * 1000;
const kenyaDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' });

/** A game at one in the morning belongs to the evening before. A new day starts at 05:00. */
export function nightOf(at: number): string {
  return kenyaDay.format(new Date(at - 5 * HOUR));
}

export function nightPoints({ right, asked }: Tally): number {
  return asked > 0 ? Math.round((right / asked) * 100) : 0;
}

/** "2027-01" to "2026-12". */
export function monthBefore(month: string): string {
  const [year, m] = month.split('-').map(Number);
  return m === 1 ? `${year - 1}-12` : `${year}-${String(m - 1).padStart(2, '0')}`;
}

/** The year to look back on: in January the one that just ended, otherwise this one. */
export function yearRecap(nights: readonly GroupNight[], today: string, wonMonths: readonly string[]): GroupYear | null {
  const thisYear = today.slice(0, 4);
  const month = today.slice(5, 7);
  const inYear = (y: string) => nights.filter((n) => n.day.startsWith(y));
  const lastYear = String(Number(thisYear) - 1);
  const year = month === '01' && inYear(lastYear).length >= RECAP_MIN_NIGHTS ? lastYear : thisYear;
  const played = inYear(year);
  if (played.length < RECAP_MIN_NIGHTS) return null;

  const total: Tally = { right: 0, asked: 0 };
  const byFormat = new Map<RoundFormat, Tally>();
  for (const night of played) {
    total.right += night.right;
    total.asked += night.asked;
    for (const [format, t] of Object.entries(night.categories) as Array<[RoundFormat, Tally]>) {
      const sum = byFormat.get(format) ?? { right: 0, asked: 0 };
      byFormat.set(format, { right: sum.right + t.right, asked: sum.asked + t.asked });
    }
  }
  const scores = [...byFormat]
    .map(([format, t]) => ({ format, percent: nightPoints(t) }))
    .sort((a, b) => b.percent - a.percent);
  const best = scores[0];
  const worst = scores.at(-1);
  const differ = best && worst && best.percent > worst.percent;
  const top = played.reduce((a, b) => (nightPoints(b) > nightPoints(a) ? b : a));
  return {
    year,
    soFar: year === thisYear && month !== '12',
    nights: played.length,
    right: total.right,
    percent: nightPoints(total),
    bestNight: { day: top.day, points: nightPoints(top) },
    best: differ ? best : null,
    worst: differ ? worst : null,
    won: wonMonths.filter((m) => m.startsWith(year)).sort(),
  };
}

/** The best nights of a month, added up. `month` is "2026-12". */
export function monthPoints(nights: readonly GroupNight[], month: string): number {
  return nights
    .filter((n) => n.day.startsWith(month))
    .map(nightPoints)
    .sort((a, b) => b - a)
    .slice(0, BEST_NIGHTS)
    .reduce((sum, p) => sum + p, 0);
}

export function normalizeGroupName(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, GROUP_NAME_MAX) : '';
}

export function outcomeText({ status, points }: RankedOutcome, sw: boolean): string {
  if (status === 'saved') {
    return sw ? `Kikundi kimepata alama ${points} kati ya 100 usiku huu.` : `The group scored ${points} out of 100 tonight.`;
  }
  if (status === 'too_few') {
    return sw
      ? `Alama ${points} kati ya 100. Haikuhesabiwa: wanahitajika wachezaji ${RANKED_MIN_PLAYERS} wanaojibu angalau nusu ya maswali.`
      : `${points} out of 100. Not counted: it takes ${RANKED_MIN_PLAYERS} players who each answer at least half the questions.`;
  }
  if (status === 'played_today') {
    return sw
      ? `Alama ${points} kati ya 100. Mchezo wa kwanza wa leo ndio unaohesabiwa.`
      : `${points} out of 100. Not counted: only the first Ranked night of the day counts.`;
  }
  return sw ? 'Haikuhifadhiwa: kikundi hiki kimefutwa.' : 'Not saved: this group has been deleted.';
}
