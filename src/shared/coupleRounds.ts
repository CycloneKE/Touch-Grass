/**
 * How a couples game is built.
 *
 * Other games are one long line of questions. A couples game is a set of rounds, usually of
 * four questions, and every round is a different kind of challenge. Whoever earns the most
 * points in a round takes it, and every question in the last round is worth double.
 */
import { coupleRoundLine, coupleRoundName, icebreakerKind } from './icebreakerRules.ts';
import type { IcebreakerSubType, PlayMode, PromptItem } from './types.ts';

/** 'quiz' is Head to head: ordinary quiz questions, the same for both. 'own' is the host's own. */
export type CoupleRoundKind = IcebreakerSubType | 'quiz' | 'own';

export const COUPLE_ROUND_SIZE = 4;
/** What a host can pick, in rounds. */
export const COUPLE_ROUND_CHOICES = [3, 4, 6, 8];
/** Six rounds: one of every kind. */
export const DEFAULT_COUPLE_QUESTIONS = 6 * COUPLE_ROUND_SIZE;

/** The kinds in playing order, for each number of rounds. Guess my answer always decides it. */
const PLANS: Record<number, CoupleRoundKind[]> = {
  1: ['know_me'],
  2: ['quiz', 'know_me'],
  3: ['would_you_rather', 'quiz', 'know_me'],
  4: ['most_likely', 'quiz', 'would_you_rather', 'know_me'],
  5: ['most_likely', 'quiz', 'would_you_rather', 'dare_story', 'know_me'],
  6: ['most_likely', 'quiz', 'would_you_rather', 'dare_story', 'couple_match', 'know_me'],
  7: ['most_likely', 'know_me', 'quiz', 'would_you_rather', 'dare_story', 'couple_match', 'know_me'],
  8: ['most_likely', 'know_me', 'quiz', 'would_you_rather', 'dare_story', 'quiz', 'couple_match', 'know_me'],
};
/** With no quiz questions to play, the other kinds move up. */
const PLANS_WITHOUT_QUIZ: Record<number, CoupleRoundKind[]> = {
  1: ['know_me'],
  2: ['would_you_rather', 'know_me'],
  3: ['most_likely', 'would_you_rather', 'know_me'],
  4: ['most_likely', 'would_you_rather', 'dare_story', 'know_me'],
  5: ['most_likely', 'would_you_rather', 'dare_story', 'couple_match', 'know_me'],
  6: ['most_likely', 'know_me', 'would_you_rather', 'dare_story', 'couple_match', 'know_me'],
  7: ['most_likely', 'know_me', 'would_you_rather', 'dare_story', 'couple_match', 'would_you_rather', 'know_me'],
  8: ['most_likely', 'know_me', 'would_you_rather', 'dare_story', 'couple_match', 'most_likely', 'would_you_rather', 'know_me'],
};

export function coupleRoundCount(questions: number): number {
  return Math.min(8, Math.max(1, Math.round(questions / COUPLE_ROUND_SIZE)));
}

/** The rounds of a game with this many questions. The sizes always add up to it. */
export function planCoupleRounds(questions: number, withQuiz = true): { kind: CoupleRoundKind; size: number }[] {
  const count = coupleRoundCount(questions);
  const plan = (withQuiz ? PLANS : PLANS_WITHOUT_QUIZ)[count].map((kind, i) => ({
    kind,
    size: Math.floor(questions / count) + (i < questions % count ? 1 : 0),
  }));
  // Each partner must be on the spot equally often, so that round always has an even number.
  const turns = plan.find((r) => r.kind === 'dare_story');
  if (turns && turns.size % 2 === 1) {
    turns.size -= 1;
    plan[0].size += 1;
  }
  return plan;
}

export function coupleRoundKind(prompt: PromptItem): CoupleRoundKind {
  if (prompt.ownCategory) return 'own';
  return icebreakerKind(prompt) ?? 'quiz';
}

export interface CoupleRound {
  kind: CoupleRoundKind;
  /** Position of its first question in the game. */
  start: number;
  size: number;
}

/**
 * Finds the rounds in a dealt game: neighbours of the same kind belong together. Null when the
 * game is not played in rounds, for example a couples room with only quiz categories.
 */
export function coupleRoundsOf(deck: PromptItem[], mode: PlayMode): CoupleRound[] | null {
  if (mode !== 'couples') return null;
  const rounds: CoupleRound[] = [];
  deck.forEach((prompt, i) => {
    const kind = coupleRoundKind(prompt);
    const last = rounds[rounds.length - 1];
    if (last?.kind === kind) last.size += 1;
    else rounds.push({ kind, start: i, size: 1 });
  });
  return rounds.length > 1 ? rounds : null;
}

/** Where a game in rounds is, as the screens need it. */
export interface CoupleRoundState {
  kind: CoupleRoundKind;
  /** From 1. */
  number: number;
  total: number;
  /** Which question of this round, from 1. */
  question: number;
  questions: number;
  /** The kind of the round after this one, or null in the last round. */
  next: CoupleRoundKind | null;
}

export function coupleRoundAt(rounds: CoupleRound[] | null, index: number): CoupleRoundState | null {
  const at = rounds?.findIndex((r) => index >= r.start && index < r.start + r.size) ?? -1;
  if (!rounds || at < 0) return null;
  const round = rounds[at];
  return {
    kind: round.kind,
    number: at + 1,
    total: rounds.length,
    question: index - round.start + 1,
    questions: round.size,
    next: rounds[at + 1]?.kind ?? null,
  };
}

/** The last question of a game is worth double. In a game of rounds, the whole last round is. */
export function isDoubleQuestion(rounds: CoupleRound[] | null, index: number, deckLength: number): boolean {
  const last = rounds?.[rounds.length - 1];
  return last ? index >= last.start : index === deckLength - 1;
}

export function coupleRoundTitle(kind: CoupleRoundKind, sw: boolean): string {
  if (kind === 'quiz') return sw ? 'Ana kwa ana' : 'Head to head';
  if (kind === 'own') return sw ? 'Maswali yenu' : 'Your own questions';
  return coupleRoundName(kind, sw);
}

export function coupleRoundTagline(kind: CoupleRoundKind, sw: boolean): string {
  if (kind === 'quiz') return sw ? 'Maswali yale yale kwenu wote. Nani anajua zaidi?' : 'The same quiz questions for both of you. Who knows more?';
  if (kind === 'own') return sw ? 'Maswali yaliyoandikwa kwa ajili ya mchezo huu' : 'Questions your host wrote for this event';
  return coupleRoundLine(kind, sw);
}

/** Who took a round: the most points earned in it. More than one means a draw, none means no points. */
export function roundLeaders<T extends { id: string; score: number }>(players: T[], scoreBefore: ReadonlyMap<string, number>): T[] {
  const earned = (p: T) => p.score - (scoreBefore.get(p.id) ?? 0);
  const best = Math.max(0, ...players.map(earned));
  return best === 0 ? [] : players.filter((p) => earned(p) === best);
}

/** "Round 2 goes to Amina", or what happened instead. In two kinds the partners score as a team. */
export function roundResultLine(kind: CoupleRoundKind, number: number, winnerNames: string[], sw: boolean): string {
  if (winnerNames.length === 0) return sw ? `Raundi ${number}: hakuna alama` : `Nobody scored in round ${number}`;
  if (winnerNames.length > 1 && (kind === 'most_likely' || kind === 'couple_match')) {
    return sw ? `Raundi ${number}: mmepata alama pamoja` : `Round ${number}: you scored as a team`;
  }
  if (winnerNames.length > 1) return sw ? `Raundi ${number} ni sare` : `Round ${number} is a draw`;
  return sw ? `${winnerNames[0]} ameshinda raundi ${number}` : `Round ${number} goes to ${winnerNames[0]}`;
}
