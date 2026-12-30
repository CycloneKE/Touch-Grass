/**
 * The live duel: two phones, the same question on both at the same moment. The other phone can
 * belong to a friend, to a stranger who is also looking for a game, or to nobody (the computer).
 * The server deals, keeps the clock and marks the answers; the phones only show it.
 */
import { formatLabel, normalizeLanguageMix, type LanguageMix, type RoundFormat } from './types.ts';

/** A round of the party game, or the Kenyan sports questions, which sit inside two other rounds. */
export type DuelCategory = Exclude<RoundFormat, 'icebreaker'> | 'sports';

/** Order on the setup screen. Icebreakers are missing: they have no right answer to race for. */
export const DUEL_CATEGORIES: DuelCategory[] = [
  'football',
  'sports',
  'name_the_jam',
  'movies',
  'pop_culture',
  'online_life',
  'sheng_bluff',
  'guess_reference',
  'pub_nostalgia',
  'county_clash',
  'mama_mboga',
  'matatu_madness',
  'kitendawili',
  'kcpe_revenge',
  'think_twice',
  'una_uhakika',
  'bluff_facts',
  'music_history',
  'roots',
  'made_in_africa',
];

/** Rounds that work differently in a duel: nobody writes a fake answer, both pick from a list. */
const DUEL_NAMES: Partial<Record<DuelCategory, { en: string; sw: string }>> = {
  sports: { en: 'Kenyan Sports', sw: 'Michezo ya Kenya' },
  sheng_bluff: { en: 'Street Slang', sw: 'Sheng ya Mtaa' },
  bluff_facts: { en: 'Strange but True', sw: 'Ajabu Lakini Kweli' },
};

export function duelCategoryLabel(category: DuelCategory, mix: LanguageMix): string {
  const own = DUEL_NAMES[category];
  if (own) return normalizeLanguageMix(mix) === 'swahili' ? own.sw : own.en;
  return formatLabel(category as RoundFormat, mix);
}

/** "Everything Mixed", "Football", "Football and Movies & Series" or "5 categories". An empty choice means everything. */
export function describeDuelMix(categories: readonly DuelCategory[], mix: LanguageMix): string {
  const sw = normalizeLanguageMix(mix) === 'swahili';
  if (categories.length === 0) return sw ? 'Mchanganyiko wa kila kitu' : 'Everything Mixed';
  if (categories.length > 2) return sw ? `Mada ${categories.length}` : `${categories.length} categories`;
  return categories.map((c) => duelCategoryLabel(c, mix)).join(sw ? ' na ' : ' and ');
}

/** Keeps only real categories, once each. All of them is the same as none: everything. */
export function normalizeDuelCategories(raw: unknown): DuelCategory[] {
  if (!Array.isArray(raw)) return [];
  const chosen = DUEL_CATEGORIES.filter((c) => raw.includes(c));
  return chosen.length === DUEL_CATEGORIES.length ? [] : chosen;
}

export const DUEL_LENGTHS = [7, 12, 20] as const;
export const DEFAULT_DUEL_LENGTH = 12;

export function normalizeDuelLength(raw: unknown): number {
  return DUEL_LENGTHS.find((n) => n === raw) ?? DEFAULT_DUEL_LENGTH;
}

/** Letters and numbers that cannot be mistaken for each other. */
export const DUEL_CODE = /^[a-hjkmnp-z2-9]{8}$/;
export const DUEL_KEY = /^[a-f0-9]{32}$/;
/** The short code a friend can type instead of opening a link. It works until the duel starts. */
export const DUEL_PIN = /^[0-9]{6}$/;
/** How many earlier friends a phone remembers. */
export const MAX_DUEL_FRIENDS = 20;
/** Strangers always get this many questions, from every category, so that anybody can be matched with anybody. */
export const ONLINE_DUEL_LENGTH = 7;
export const DUEL_NAME_MAX = 18;

const RIGHT_POINTS = 150;
const SPEED_POINTS = 120;

/** `left` is the share of the time that was still on the clock, from 0 to 1. */
export function duelPoints(right: boolean, left: number): number {
  return right ? RIGHT_POINTS + Math.round(SPEED_POINTS * Math.min(Math.max(left, 0), 1)) : 0;
}

interface InBoth<T> {
  en: T;
  sw: T;
}

export interface DuelQuestion {
  id: string;
  category: DuelCategory;
  pictureId?: string;
  text: InBoth<string>;
  options: InBoth<string[]>;
}

export interface DuelReveal {
  correct: number;
  note: InBoth<string>;
}

/** lobby: waiting for the friend, or for the host to start. paused: one of them has lost connection. */
export type DuelPhase = 'lobby' | 'countdown' | 'question' | 'reveal' | 'paused' | 'final';

export type DuelKind = 'friend' | 'online' | 'computer';

export interface DuelPlayer {
  name: string;
  avatar: string;
  online: boolean;
  score: number;
  /** Duels won since the two sat down. */
  wins: number;
  /** Has locked in an answer, or has tapped "next" during a reveal. */
  done: boolean;
  /** One mark for each finished question: 1 right, 0 wrong or no answer. */
  marks: number[];
  /** Only during a reveal: what they chose and what it earned. */
  choice: number | null;
  earned: number;
  wantsRematch: boolean;
}

export interface DuelState {
  code: string;
  kind: DuelKind;
  /** Only while a friend can still join. */
  pin: string | null;
  /** The same for these two phones every time they meet, so each can offer to play the other again. */
  pair: string | null;
  /** Only against the computer: a real person is looking for somebody to play. */
  personWaiting: boolean;
  /** The invited friend pressed "Not now". */
  declined: boolean;
  /** Set at the end. Null is a tie. Against a stranger, whoever leaves loses, whatever the score. */
  winner: 0 | 1 | null;
  /** Which of the two players this phone is. The host is 0. */
  you: 0 | 1;
  players: [DuelPlayer, DuelPlayer | null];
  categories: DuelCategory[];
  length: number;
  phase: DuelPhase;
  /** Counts the duels played here, so a phone saves each result once. */
  game: number;
  index: number;
  total: number;
  question: DuelQuestion | null;
  /** This phone's own answer to the question on screen. */
  yourChoice: number | null;
  reveal: DuelReveal | null;
  /** Time left in this phase and its full length. Null when nothing is counting down. */
  msLeft: number | null;
  phaseMs: number | null;
}

export interface DuelInvite {
  hostName: string;
  hostAvatar: string;
  hostOnline: boolean;
  categories: DuelCategory[];
  length: number;
}

interface DuelSeat {
  key: string;
  name: string;
  avatar: string;
  /** Questions this phone has shown lately, oldest first. */
  recent: string[];
}

/** An earlier friend who is waiting in a new duel right now. */
export interface DuelCall {
  pair: string;
  code: string;
}

export type DuelToServer =
  /** `pair` calls an earlier friend. */
  | ({ type: 'create'; categories: DuelCategory[]; length: number; pair?: string } & DuelSeat)
  | ({ type: 'find' } & DuelSeat)
  | ({ type: 'computer' } & DuelSeat)
  /** The page is hidden, so nobody should be matched with it. */
  | { type: 'leave' }
  /**
   * Asks which of these friends are here, and to be told when one of them calls. A quiet phone
   * still gets calls, but is not shown to its friends and is not told about them.
   */
  | { type: 'watch'; key: string; pairs: string[]; quiet: boolean }
  /** "Not now" to the friend who is calling. */
  | { type: 'decline'; pair: string }
  | { type: 'hello'; code: string; key: string }
  | ({ type: 'join'; code: string } & DuelSeat)
  | { type: 'settings'; categories: DuelCategory[]; length: number }
  | { type: 'start' }
  | { type: 'answer'; index: number; choice: number }
  | { type: 'next'; index: number }
  | { type: 'rematch' }
  | { type: 'finish' };

export type DuelToPhone =
  | { type: 'state'; state: DuelState }
  | { type: 'invite'; invite: DuelInvite }
  /** Looking for a stranger, and nobody else is. */
  | { type: 'waiting' }
  /** `here`: the friends who have the game open and are free to play. */
  | { type: 'friends'; calls: DuelCall[]; here: string[] }
  /**
   * gone: no such duel. full: two other people are in it. moved: opened in another tab. busy: no space.
   * nocode: no duel has that short code. slow: too many wrong codes.
   */
  | { type: 'closed'; reason: 'gone' | 'full' | 'moved' | 'busy' | 'nocode' | 'slow' };
