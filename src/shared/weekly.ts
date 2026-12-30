/**
 * The weekly board for single players of the daily quiz.
 *
 * A player is a nickname and this week's points. Everything goes when the week closes, on Sunday
 * at midnight in Kenya.
 */
import { ALL_EAST_AFRICAN_NICKNAMES, MAX_NICKNAME_LENGTH } from '../lib/nicknameGenerator.ts';

export const NICKNAME_MIN = 3;
export const NICKNAME_MAX = MAX_NICKNAME_LENGTH;
export const PLAYER_ID = /^[a-z2-9]{10}$/;

/** The best days that make up a week's points, so a missed day or two does not end the week. */
export const BEST_DAYS = 5;
/** One list until this many have joined, so that no league looks empty. */
export const FIRST_SPLIT = 60;
/** Once there are several leagues, another opens when all of them are this full. */
export const LEAGUE_FULL = 45;
/** With fewer players than this, "better than 50%" says nothing. */
export const COMPARE_MIN_PLAYERS = 10;

/** One day of the quiz as the phone sends it. The server marks it. */
export interface DayPicks {
  day: string;
  picks: Array<{ id: string; pick: number }>;
}

export interface WeeklyRow {
  /** Shared by players with the same points. */
  place: number;
  id: string;
  /** Null while a reported nickname is being checked. */
  name: string | null;
  points: number;
  days: number;
}

export interface WeeklyYou extends Omit<WeeklyRow, 'name'> {
  name: string;
  league: number;
  /** The days of this week that the server already has. */
  sent: string[];
  /** The nickname was taken down, so this phone is out until next week. */
  removed: boolean;
}

export interface WeeklyBoard {
  /** The Monday it began: "2026-12-28". */
  week: string;
  closesAt: number;
  players: number;
  leagues: number;
  league: number;
  rows: WeeklyRow[];
  you: WeeklyYou | null;
}

const DAY = 24 * 60 * 60 * 1000;
const kenyaDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' });

export const kenyaDate = (at: number) => kenyaDay.format(new Date(at));

/** The Monday of the week a date is in. */
export function weekOf(day: string): string {
  const at = Date.parse(`${day}T00:00:00Z`);
  const sinceMonday = (new Date(at).getUTCDay() + 6) % 7;
  return new Date(at - sinceMonday * DAY).toISOString().slice(0, 10);
}

/** Midnight in Kenya after the Sunday of that week. */
export const weekCloses = (week: string) => Date.parse(`${week}T00:00:00+03:00`) + 7 * DAY;

export function weekPoints(days: Record<string, number>): number {
  return Object.values(days)
    .sort((a, b) => b - a)
    .slice(0, BEST_DAYS)
    .reduce((sum, p) => sum + p, 0);
}

/** The share of the other players who got fewer right, or null when there are too few to compare. */
export function betterThan(counts: readonly number[], right: number): number | null {
  const players = counts.reduce((sum, n) => sum + n, 0);
  if (players < COMPARE_MIN_PLAYERS) return null;
  const below = counts.slice(0, right).reduce((sum, n) => sum + n, 0);
  return Math.round((below / Math.max(1, players - 1)) * 100);
}

export function normalizeNickname(raw: unknown): string {
  return typeof raw === 'string' ? raw.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
}

const LOOKALIKES: Record<string, string> = { '0': 'o', '1': 'i', l: 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b' };

/** The same for names that people would read as the same: "Asha K", "asha-k" and "A5HA K". */
export function nicknameKey(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')
    .replace(/[01l34578]/g, (c) => LOOKALIKES[c]);
}

/** Names the game gives to strangers in duels. Nobody can choose one, with or without a number after it. */
const GIVEN_OUT = new Set(ALL_EAST_AFRICAN_NICKNAMES.map(nicknameKey));
const OFFICIAL = ['touchgrass', 'admin', 'administrator', 'moderator', 'official'].map(nicknameKey);

export type NicknameFault = 'short' | 'long' | 'letters' | 'contact' | 'given_out' | 'official';

/** What is wrong with a nickname, apart from rude words and names already taken, which the server checks. */
export function nicknameFault(name: string): NicknameFault | null {
  if (name.length < NICKNAME_MIN) return 'short';
  if (name.length > NICKNAME_MAX) return 'long';
  if (/[@/]|\bwww\b|\.(?:com|co|ke|org|net|me)\b/i.test(name) || (name.match(/\d/g)?.length ?? 0) > 6) return 'contact';
  if (!/^[\p{Script=Latin}\p{M}\d .'_-]+$/u.test(name) || !/\p{L}.*\p{L}/u.test(name)) return 'letters';
  if (GIVEN_OUT.has(nicknameKey(name)) || GIVEN_OUT.has(nicknameKey(name.replace(/[\d\s.'_-]+$/, '')))) return 'given_out';
  const key = nicknameKey(name);
  if (key.includes(OFFICIAL[0]) || OFFICIAL.includes(key)) return 'official';
  return null;
}
