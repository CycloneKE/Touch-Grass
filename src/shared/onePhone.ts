/** Which questions suit the games that run on one device. Used by the server, and by a phone without internet. */
import type { PromptItem, RoundFormat } from './types.ts';

/** Questions in one sitting of Guess the Reference. The rest turn up in the next game. */
export const REFERENCE_QUESTIONS = 10;
export const PRACTICE_QUESTIONS = 12;

export function practicePool(all: readonly PromptItem[]): PromptItem[] {
  return all.filter(
    (p) =>
      p.format !== 'icebreaker' &&
      p.twistKind !== 'closest_guess' &&
      (p.options?.length ?? 0) >= 2 &&
      p.swahiliOptions?.length === p.options!.length
  );
}

/** The cup's moderator reads out the answer, so every question needs one. */
export function cupPool(pack: readonly PromptItem[]): PromptItem[] {
  const answerable = pack.filter((p) => p.format !== 'icebreaker' && (p.answer?.trim() || p.options?.length));
  return answerable.length > 0 ? answerable : [...pack];
}

export type QuestionCounts = Partial<Record<RoundFormat, { all: number; easy: number }>>;
