/**
 * Questions a host writes for one event: a name for the category, and questions with one right
 * answer and up to three wrong ones. They are always all played, and are never shared with
 * other hosts or added to the game's own questions.
 */
import type { PromptItem } from './types.ts';

export interface OwnQuestion {
  prompt: string;
  answer: string;
  /** One to three wrong answers. */
  wrong: string[];
}

export interface OwnCategory {
  name: string;
  questions: OwnQuestion[];
}

export const OWN_NAME_MAX = 24;
export const OWN_PROMPT_MAX = 160;
export const OWN_ANSWER_MAX = 60;
/** As many as a standard game has rounds. Never more than MAX_ROUNDS, so all can be played. */
export const OWN_QUESTIONS_MAX = 12;
export const OWN_DEFAULT_NAME = 'Our questions';

const clean = (raw: unknown, max: number) =>
  typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, max).trim() : '';

export function cleanOwnQuestion(raw: unknown): OwnQuestion {
  const q = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    prompt: clean(q.prompt, OWN_PROMPT_MAX),
    answer: clean(q.answer, OWN_ANSWER_MAX),
    wrong: (Array.isArray(q.wrong) ? q.wrong : [])
      .slice(0, 3)
      .map((w) => clean(w, OWN_ANSWER_MAX))
      .filter(Boolean),
  };
}

/** What still has to be fixed before a question can be played, in words for the writer. */
export function ownQuestionProblem(q: OwnQuestion): string | null {
  if (!q.prompt) return 'Write the question.';
  if (!q.answer) return 'Write the right answer.';
  if (q.wrong.length === 0) return 'Write at least one wrong answer.';
  const answers = [q.answer, ...q.wrong].map((a) => a.toLowerCase());
  if (new Set(answers).size < answers.length) return 'Two answers are the same. Change one.';
  return null;
}

/** Checks a category from a phone, a browser or the database. Null when nothing can be played. */
export function normalizeOwnCategory(raw: unknown): OwnCategory | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  const questions = (Array.isArray(c.questions) ? c.questions : [])
    .slice(0, OWN_QUESTIONS_MAX)
    .map(cleanOwnQuestion)
    .filter((q) => ownQuestionProblem(q) === null);
  if (questions.length === 0) return null;
  return { name: clean(c.name, OWN_NAME_MAX) || OWN_DEFAULT_NAME, questions };
}

/**
 * The questions as the game plays them. They borrow the plain multiple-choice round, with its
 * picture and colours; `ownCategory` replaces its name on every screen.
 */
export function ownQuestionsToPrompts(own: OwnCategory | null | undefined): PromptItem[] {
  return (own?.questions ?? []).map((q, i) => ({
    id: `own-${i}`,
    format: 'kcpe_revenge',
    ownCategory: own!.name,
    tier: 'kati',
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'],
    energies: ['chill', 'lit', 'savage'],
    prompt: q.prompt,
    options: [q.answer, ...q.wrong],
    correctIndex: 0,
    answer: q.answer,
    culturalNote: '',
    reviewed: true,
  }));
}

/** How many rounds the game will have once the host's own questions are counted. */
export function roundsWithOwn(totalRounds: number, categories: number, ownCount: number): number {
  if (ownCount === 0) return totalRounds;
  return categories === 0 ? ownCount : Math.max(totalRounds, ownCount);
}
