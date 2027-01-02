/**
 * Events: a named game setup a host can start from, change and save.
 *
 * An event says which categories to play, how many rounds and how hard. The ready-made
 * ones are below; to change what "Family gathering" contains, edit its list here.
 * Categories are the round formats, so a new round shows up on the setup screen by itself.
 */
import { COUPLE_ROUND_CHOICES, COUPLE_ROUND_SIZE, coupleRoundCount, coupleRoundTitle, DEFAULT_COUPLE_QUESTIONS, planCoupleRounds } from './coupleRounds.ts';
import { normalizeOwnCategory, roundsWithOwn, type OwnCategory } from './ownQuestions.ts';
import {
  FORMAT_META,
  formatLabel,
  normalizeDifficulty,
  type DifficultyPreference,
  type EnergyLevel,
  type OccasionType,
  type PlayMode,
  type RoundFormat,
} from './types.ts';

export interface EventSetup {
  name: string;
  formats: RoundFormat[];
  totalRounds: number;
  difficulty: DifficultyPreference;
  mode: PlayMode;
  occasion: OccasionType;
  energy: EnergyLevel;
  /** Questions the host wrote for this event. With these, `formats` may be empty. */
  own?: OwnCategory | null;
}

export interface SavedEvent extends EventSetup {
  id: string;
  savedAt: number;
}

export interface EventTemplate extends EventSetup {
  id: string;
  line: string;
  /** The round whose photograph and colours stand for this event. */
  picture: RoundFormat;
}

export const EVENT_NAME_MAX = 32;
export const MAX_SAVED_EVENTS = 20;
/** A round is one question. Twelve gives most categories two each. */
export const DEFAULT_ROUNDS = 12;
export const MIN_ROUNDS = 3;
/** The marathon, the longest game there is. */
export const MAX_ROUNDS = 50;
const EVENT_ROUND_CHOICES = [7, 12, 15, 20, 30, MAX_ROUNDS];

/** The lengths a host can pick, with the event's own length added when it is another one. */
export function roundChoices(own: number, inRounds = false): number[] {
  if (inRounds) return [...new Set([...COUPLE_ROUND_CHOICES.map((n) => n * COUPLE_ROUND_SIZE), own])].sort((a, b) => a - b);
  return [...new Set([...EVENT_ROUND_CHOICES, own])].sort((a, b) => a - b);
}

/** A couples event with couple questions is set in rounds of several questions, not in questions. */
export function playsInRounds(mode: PlayMode, formats: RoundFormat[] | null): boolean {
  return mode === 'couples' && (!formats || formats.includes('icebreaker'));
}

export function normalizeRounds(raw: unknown): number {
  const rounds = typeof raw === 'number' ? raw : NaN;
  return Number.isFinite(rounds) ? Math.min(Math.max(Math.round(rounds), MIN_ROUNDS), MAX_ROUNDS) : DEFAULT_ROUNDS;
}

/** Order on the setup screen. Rounds missing here are added at the end. */
const CATEGORY_ORDER: RoundFormat[] = [
  'kitendawili',
  'county_clash',
  'roots',
  'kcpe_revenge',
  'mama_mboga',
  'name_the_jam',
  'music_history',
  'icebreaker',
  'sheng_bluff',
  'bluff_facts',
  'think_twice',
  'una_uhakika',
  'pub_nostalgia',
  'guess_reference',
  'football',
  'sports',
  'movies',
  'pop_culture',
  'online_life',
  'matatu_madness',
];

const ALL_FORMATS = Object.keys(FORMAT_META) as RoundFormat[];

export const EVENT_CATEGORIES: RoundFormat[] = [
  ...CATEGORY_ORDER,
  ...ALL_FORMATS.filter((f) => !CATEGORY_ORDER.includes(f)),
];

// Everything except Date night uses "big group", so nobody is turned away: after eight
// players, the rest join as the audience.
export const EVENT_TEMPLATES: EventTemplate[] = [
  {
    id: 'family',
    name: 'Family gathering',
    line: 'Riddles, food, school days and songs',
    picture: 'kitendawili',
    formats: ['kitendawili', 'county_clash', 'kcpe_revenge', 'mama_mboga', 'roots', 'name_the_jam', 'icebreaker'],
    totalRounds: DEFAULT_ROUNDS,
    difficulty: 'easy',
    mode: 'big_room',
    occasion: 'family',
    energy: 'chill',
  },
  {
    id: 'birthday',
    name: 'Birthday party',
    line: 'Icebreakers, songs, bluffing and old TV',
    picture: 'name_the_jam',
    formats: ['icebreaker', 'name_the_jam', 'bluff_facts', 'guess_reference', 'pub_nostalgia', 'sheng_bluff'],
    totalRounds: DEFAULT_ROUNDS,
    difficulty: 'mixed',
    mode: 'big_room',
    occasion: 'squad',
    energy: 'lit',
  },
  {
    id: 'gen_z',
    name: 'Gen Z night',
    line: 'Football, series, music stars and memes',
    picture: 'online_life',
    formats: ['football', 'movies', 'pop_culture', 'online_life', 'sheng_bluff', 'icebreaker'],
    totalRounds: DEFAULT_ROUNDS,
    difficulty: 'mixed',
    mode: 'big_room',
    occasion: 'squad',
    energy: 'lit',
  },
  {
    id: 'office',
    name: 'Office party',
    line: 'Icebreakers, African brands and puzzles',
    picture: 'icebreaker',
    formats: ['icebreaker', 'made_in_africa', 'think_twice', 'county_clash', 'una_uhakika', 'music_history', 'bluff_facts'],
    totalRounds: DEFAULT_ROUNDS,
    difficulty: 'mixed',
    mode: 'big_room',
    occasion: 'squad',
    energy: 'lit',
  },
  {
    id: 'pub',
    name: 'Pub quiz',
    line: 'Sport, old TV, music and slang',
    picture: 'pub_nostalgia',
    formats: ['pub_nostalgia', 'guess_reference', 'name_the_jam', 'music_history', 'una_uhakika', 'sheng_bluff', 'matatu_madness', 'county_clash', 'football', 'sports'],
    totalRounds: 20,
    difficulty: 'hard',
    mode: 'big_room',
    occasion: 'pub',
    energy: 'lit',
  },
  {
    id: 'date',
    name: 'Date night',
    line: 'Six rounds for two, and a winner for each',
    picture: 'music_history',
    formats: ['icebreaker', 'name_the_jam', 'think_twice', 'mama_mboga', 'una_uhakika'],
    totalRounds: DEFAULT_COUPLE_QUESTIONS,
    difficulty: 'mixed',
    mode: 'couples',
    occasion: 'couples',
    energy: 'lit',
  },
  {
    id: 'community',
    name: 'Community group',
    line: 'Heritage, counties and proverbs',
    picture: 'roots',
    formats: ['kitendawili', 'roots', 'county_clash', 'music_history', 'una_uhakika', 'mama_mboga'],
    totalRounds: DEFAULT_ROUNDS,
    difficulty: 'easy',
    mode: 'big_room',
    occasion: 'family',
    energy: 'chill',
  },
  {
    id: 'marathon',
    name: 'Marathon',
    line: 'Every category in one long game',
    picture: 'matatu_madness',
    formats: EVENT_CATEGORIES,
    totalRounds: MAX_ROUNDS,
    difficulty: 'mixed',
    mode: 'big_room',
    occasion: 'squad',
    energy: 'lit',
  },
];

/** What a host may change about the next game in a room that is already open. */
export interface GameChange {
  /** The id of a ready-made event, which also sets the group, the mood and the difficulty. */
  event?: string;
  formats: RoundFormat[];
  totalRounds: number;
}

/**
 * The name of an open room after its game was changed. A name the host typed stays; one that only
 * said which game it was must not go on naming the old one.
 */
export function nameAfterChange(current: string, template: EventTemplate | undefined): string {
  const fromGame =
    !current ||
    current === EMPTY_EVENT.name ||
    EVENT_TEMPLATES.some((t) => t.name === current);
  const fromCategory = ALL_FORMATS.some((f) => formatLabel(f) === current);
  if (template) return fromGame || fromCategory ? template.name : current;
  return fromCategory ? '' : current;
}

export const EMPTY_EVENT: EventSetup = {
  name: 'My event',
  formats: [],
  totalRounds: DEFAULT_ROUNDS,
  difficulty: 'mixed',
  mode: 'big_room',
  occasion: 'squad',
  energy: 'lit',
};

/** The chosen categories in words: "Football only", "Football and Riddles", or "7 categories". */
export function nameCategories(formats: RoundFormat[], labelOf: (format: RoundFormat) => string = (f) => FORMAT_META[f].label): string {
  const names = formats.map(labelOf);
  if (names.length === 1) return `${names[0]} only`;
  if (names.length > 3) return `${names.length} categories`;
  return names.join(', ').replace(/, ([^,]*)$/, ' and $1');
}

/** Keeps only real categories, once each. Returns null when none are left. */
export function normalizeFormats(raw: unknown): RoundFormat[] | null {
  if (!Array.isArray(raw)) return null;
  const chosen = ALL_FORMATS.filter((f) => raw.includes(f));
  return chosen.length > 0 ? chosen : null;
}

export function normalizeEventName(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, EVENT_NAME_MAX) : '';
}

function oneOf<T extends string>(raw: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(raw as T) ? (raw as T) : fallback;
}

/** Checks a saved event from a browser or the database. Null when it cannot be played. */
export function normalizeSavedEvent(raw: unknown): SavedEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const e = raw as Record<string, unknown>;
  const own = normalizeOwnCategory(e.own);
  const formats = normalizeFormats(e.formats) ?? (own ? [] : null);
  const name = normalizeEventName(e.name);
  if (!formats || !name || typeof e.id !== 'string' || !/^[A-Za-z0-9-]{1,40}$/.test(e.id)) return null;
  return {
    id: e.id,
    name,
    formats,
    totalRounds: normalizeRounds(e.totalRounds),
    difficulty: normalizeDifficulty(e.difficulty),
    mode: oneOf(e.mode, ['couples', 'squad', 'big_room'], 'big_room'),
    occasion: oneOf(e.occasion, ['couples', 'squad', 'family', 'icebreaker', 'pub'], 'squad'),
    // Never "savage": that mood needs the 18+ check in the room itself.
    energy: oneOf(e.energy, ['chill', 'lit'], 'lit'),
    own,
    savedAt: Number.isFinite(e.savedAt) ? Number(e.savedAt) : 0,
  };
}

/** "Birthday party", then "Birthday party 2", so two saved events never look the same. */
export function uniqueEventName(name: string, taken: string[]): string {
  const used = new Set(taken.map((t) => t.toLowerCase()));
  if (!used.has(name.toLowerCase())) return name;
  for (let n = 2; ; n++) {
    const suffix = ` ${n}`;
    const next = name.slice(0, EVENT_NAME_MAX - suffix.length) + suffix;
    if (!used.has(next.toLowerCase())) return next;
  }
}

function describeCoupleRounds(questions: number, withQuiz: boolean, ownCount: number): string {
  const rest = Math.max(questions - ownCount, 0);
  const plan = rest > 0 ? planCoupleRounds(rest, withQuiz) : [];
  const names = [...new Set(plan.map((r) => coupleRoundTitle(r.kind, false)))].join(', ');
  const yours = ownCount === 1 ? 'your own question' : `your ${ownCount} own questions`;
  if (rest === 0) return `One round, all from ${yours}.`;
  if (ownCount > 0) return `${plan.length + 1} rounds: ${names}, and one with ${yours}.`;
  return `${coupleRoundCount(questions)} rounds of ${COUPLE_ROUND_SIZE} questions: ${names}.`;
}

/**
 * One plain line on what the chosen mix will do. `available` is how many questions the chosen
 * categories hold: one small category cannot fill the longest games.
 */
export function describeMix(rounds: number, categories: number, ownCount = 0, inRounds = false, available = Infinity): string {
  if (inRounds && categories > 0) return describeCoupleRounds(rounds, categories > 1, ownCount);
  if (categories > 0 && available + ownCount < rounds) {
    return `Up to ${available + ownCount} questions. That is all ${categories === 1 ? 'this category has' : 'these categories have'}.`;
  }
  if (ownCount > 0) {
    const all = roundsWithOwn(rounds, categories, ownCount);
    const rest = all - ownCount;
    const yours = ownCount === 1 ? 'your question' : `your ${ownCount} questions`;
    if (rest === 0) return `${all} ${all === 1 ? 'question' : 'questions'}, all from ${yours}.`;
    return `${all} questions: ${ownCount === 1 ? 'yours' : `${ownCount} of yours`} and ${rest} from the chosen categories.`;
  }
  if (categories === 0) return 'Choose at least one category.';
  if (categories > rounds) {
    return `${rounds} questions from ${rounds} of your ${categories} categories, picked by the game.`;
  }
  return `${rounds} questions from ${categories} ${categories === 1 ? 'category' : 'categories'}.`;
}
