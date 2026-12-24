/**
 * How the game learns.
 *
 * It works like chess ratings. The room plays against the question: a question that rooms
 * keep missing gets tougher, and a room that beats expectations gets a higher level.
 *
 *  - A question's rating is kept for good, as totals only ("40 answers, 26 right").
 *  - A room's level lives in the room's memory and disappears with it.
 *  - Nothing here knows, or may be given, who answered.
 *
 * Both are on one scale: 0 is a middling question or room, about +1 is hard or strong,
 * about -1 is easy or weak.
 */
import type { DifficultyPreference, DifficultyTier, PromptItem } from './types.ts';

export interface QuestionTotals {
  id: string;
  /** Games that counted towards these totals. */
  games: number;
  answers: number;
  right: number;
  /** Players who passed instead of answering. */
  passes: number;
  /** The same count, from rooms that were doing well. A good question is one they get right. */
  strongAnswers: number;
  strongRight: number;
  toughness: number;
  /** A person has confirmed that the answer is right. */
  checked?: boolean;
}

/** What one room did with one question. */
export interface RoundResult {
  prompt: PromptItem;
  answers: number;
  right: number;
  passes: number;
  /** The share who would be right by picking blindly. */
  guess: number;
}

/** Where a question starts, from the mark its writer gave it. */
const START: Record<DifficultyTier, number> = { rahisi: -0.8, kati: 0, ngumu: 0.8 };

/** Answers needed before the learned difficulty replaces the writer's mark. */
export const ANSWERS_TO_TRUST = 30;
/** One very big room must not decide a question on its own. */
const MAX_ANSWERS_PER_ROOM = 12;
const STRONG_ROOM = 0.5;

/** Only questions with a right answer that belong to the game itself can be rated. */
export function canBeRated(item: PromptItem): boolean {
  return (
    item.format !== 'icebreaker' &&
    item.twistKind !== 'closest_guess' && // the nearest guess always "wins", so it says nothing
    !item.ownCategory &&
    !item.isAiGenerated
  );
}

/** The chance of being right by luck, from the number of answers to choose from. */
export function guessChance(item: PromptItem): number {
  return 1 / Math.max(2, item.options?.length ?? 4);
}

export function toughnessOf(item: PromptItem, totals?: QuestionTotals): number {
  return totals?.toughness ?? START[item.tier];
}

/** Easy, medium or hard as players have found it, once enough of them have answered. */
export function learnedTier(item: PromptItem, totals?: QuestionTotals): DifficultyTier {
  if (!totals || totals.answers < ANSWERS_TO_TRUST) return item.tier;
  if (totals.toughness > 0.4) return 'ngumu';
  return totals.toughness < -0.4 ? 'rahisi' : 'kati';
}

/** The share of a room at this level that should be right. */
export function expectedShare(level: number, toughness: number, guess: number): number {
  return guess + (1 - guess) / (1 + Math.exp(toughness - level));
}

/** The room's level after one more question. Early rounds move it most. */
export function nextRoomLevel(level: number, roundsSeen: number, result: RoundResult, toughness: number): number {
  if (result.answers === 0) return level;
  const surprise = result.right / result.answers - expectedShare(level, toughness, result.guess);
  const trust = result.answers / (result.answers + 1.5);
  return level + (surprise * trust * 2.6) / (1 + 0.35 * (roundsSeen + 1));
}

export function freshTotals(item: PromptItem): QuestionTotals {
  return { id: item.id, games: 0, answers: 0, right: 0, passes: 0, strongAnswers: 0, strongRight: 0, toughness: START[item.tier] };
}

/** The question's totals after one more room, measured against how that room did overall. */
export function addResult(before: QuestionTotals | undefined, result: RoundResult, roomLevel: number): QuestionTotals {
  const start = before ?? freshTotals(result.prompt);
  const { answers, right, passes } = result;
  const next = { ...start, games: start.games + 1, passes: start.passes + passes };
  if (answers === 0) return next;
  const weight = Math.min(answers, MAX_ANSWERS_PER_ROOM);
  const surprise = right / answers - expectedShare(roomLevel, start.toughness, result.guess);
  next.toughness = start.toughness - (surprise * weight * 0.5) / (1 + 0.12 * (start.answers + weight));
  next.answers += answers;
  next.right += right;
  if (roomLevel > STRONG_ROOM) {
    next.strongAnswers += answers;
    next.strongRight += right;
  }
  return next;
}

/** Joins two sets of totals for one question, for example after the database was away. */
export function joinTotals(a: QuestionTotals, b: QuestionTotals): QuestionTotals {
  return {
    id: a.id,
    games: a.games + b.games,
    answers: a.answers + b.answers,
    right: a.right + b.right,
    passes: a.passes + b.passes,
    strongAnswers: a.strongAnswers + b.strongAnswers,
    strongRight: a.strongRight + b.strongRight,
    toughness: a.answers >= b.answers ? a.toughness : b.toughness,
    ...(a.checked || b.checked ? { checked: true } : {}),
  };
}

/** Checks totals read from the database. Null when they make no sense. */
export function readTotals(raw: unknown): QuestionTotals | null {
  if (!raw || typeof raw !== 'object') return null;
  const t = raw as Record<string, unknown>;
  const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0);
  if (typeof t.id !== 'string' || !t.id || typeof t.toughness !== 'number' || !Number.isFinite(t.toughness)) return null;
  return {
    id: t.id,
    games: count(t.games),
    answers: count(t.answers),
    right: Math.min(count(t.right), count(t.answers)),
    passes: count(t.passes),
    strongAnswers: count(t.strongAnswers),
    strongRight: Math.min(count(t.strongRight), count(t.strongAnswers)),
    toughness: Math.min(4, Math.max(-4, t.toughness)),
    ...(t.checked === true ? { checked: true } : {}),
  };
}

/** One round in five is left exactly as it was dealt, so the game keeps its surprises. */
export const WILDCARD_CHANCE = 0.2;

/** The share of the room that should be right. Mixed games start gently and climb. */
export function targetShare(difficulty: DifficultyPreference, progress: number, someoneIsStuck: boolean): number {
  const base = difficulty === 'easy' ? 0.78 : difficulty === 'hard' ? 0.52 : 0.72 - 0.16 * progress;
  return someoneIsStuck ? Math.min(0.85, base + 0.12) : base;
}

/**
 * The best question for this room to play next, in the same category as the one planned.
 * Picks at random from a group of good matches, never simply the closest one. Returns the
 * planned question when that already suits the room.
 */
export function fitNextQuestion(params: {
  planned: PromptItem;
  /** Everything that suits this event, whatever the category. */
  pool: PromptItem[];
  /** Questions already in this game or shown lately on this screen. */
  avoid: Set<string>;
  level: number;
  target: number;
  difficulty: DifficultyPreference;
  /** The other questions of this game, which may already bring the laugh or the proud moment. */
  others?: PromptItem[];
  totalsOf: (id: string) => QuestionTotals | undefined;
  random?: () => number;
}): PromptItem {
  const { planned, level, target, difficulty, totalsOf } = params;
  const random = params.random ?? Math.random;
  if (!canBeRated(planned)) return planned;

  const miss = (item: PromptItem) =>
    Math.abs(expectedShare(level, toughnessOf(item, totalsOf(item.id)), guessChance(item)) - target);
  if (miss(planned) <= 0.06) return planned;

  // A game is dealt with one funny and one moving or proud question. Keep that promise.
  const promise = [['funny'], ['moving', 'proud']].find((moods) => planned.mood && moods.includes(planned.mood));
  const promised = (item: PromptItem) => !promise || (item.mood !== undefined && promise.includes(item.mood));
  const keepPromise = promise && !params.others?.some(promised);

  const matches = params.pool.filter(
    (item) =>
      item.id !== planned.id &&
      item.format === planned.format &&
      (!keepPromise || promised(item)) &&
      canBeRated(item) &&
      !params.avoid.has(item.id) &&
      isAllowed(item, difficulty, learnedTier(item, totalsOf(item.id)))
  );
  const closest = matches
    .map((item) => ({ item, off: miss(item) }))
    .filter((m) => m.off < miss(planned))
    .sort((a, b) => a.off - b.off);
  const good = closest.filter((m, i) => i < 4 || m.off <= closest[0].off + 0.07);
  return good.length > 0 ? good[Math.floor(random() * good.length)].item : planned;
}

/**
 * The host's choice always wins. Easy leaves out a question that was written as hard or that
 * players find hard. Hard leaves out the easy ones in the same way.
 */
export function isAllowed(item: PromptItem, difficulty: DifficultyPreference, learned: DifficultyTier): boolean {
  if (item.format === 'icebreaker' || item.isAiGenerated) return true;
  if (difficulty === 'easy') return item.tier !== 'ngumu' && learned !== 'ngumu';
  if (difficulty === 'hard') return item.tier !== 'rahisi' && learned !== 'rahisi';
  return true;
}

export type RatingFlag = 'check_answer' | 'harder_than_marked' | 'easier_than_marked';

/** Why a person should look at this question, or null when it behaves. */
export function flagQuestion(item: PromptItem, totals: QuestionTotals): RatingFlag | null {
  const guess = guessChance(item);
  // Clearly fewer right than blind picking would give, so not just an unlucky evening.
  const belowGuessing = (right: number, answers: number, least: number) =>
    answers >= least && right / answers < guess - 1.64 * Math.sqrt((guess * (1 - guess)) / answers);
  if (!totals.checked && belowGuessing(totals.right, totals.answers, 20)) return 'check_answer';
  // Even strong rooms do no better than guessing.
  if (!totals.checked && totals.strongAnswers >= 20 && totals.strongRight / totals.strongAnswers <= guess) return 'check_answer';
  const learned = learnedTier(item, totals);
  if (item.tier !== 'ngumu' && learned === 'ngumu') return 'harder_than_marked';
  if (item.tier !== 'rahisi' && learned === 'rahisi') return 'easier_than_marked';
  return null;
}

export interface FlaggedQuestion {
  id: string;
  flag: RatingFlag;
  format: PromptItem['format'];
  question: string;
  answer: string;
  markedAs: DifficultyTier;
  answers: number;
  right: number;
  games: number;
}
