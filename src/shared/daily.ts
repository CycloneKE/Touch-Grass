/** A question of the daily quiz or of practice, as a phone gets it. */
import { topicOf, type Topic } from '../lib/topicTitles.ts';
import {
  formatPromptAnswer,
  formatPromptCulturalNote,
  formatPromptOptions,
  formatPromptText,
  getPromptEasiness,
  getShengWordLabel,
} from './promptText.ts';
import { FORMAT_META, type PromptItem } from './types.ts';

interface BothLanguages<T> {
  en: T;
  sw: T;
}

export interface DailyReveal {
  /** The place of the right answer in `options`. */
  correct: number;
  answer: BothLanguages<string>;
  note: BothLanguages<string>;
}

export interface DailyQuestion {
  id: string;
  kind: 'sheng' | 'trivia';
  formatLabel: string;
  wordTag?: string;
  easiness: 1 | 2 | 3 | 4 | 5;
  pointsWorth: number;
  topic: Topic | null;
  pictureId?: string;
  credit?: string;
  text: BothLanguages<string>;
  options: BothLanguages<string[]>;
  /** Missing until the question has been answered. */
  reveal?: DailyReveal;
}

/** How far a player has come: the questions they answered, and the one to answer now. */
export interface DailyTurn {
  total: number;
  answered: DailyQuestion[];
  next: DailyQuestion | null;
}

export function pointsForEasiness(score: 1 | 2 | 3 | 4 | 5): number {
  return { 5: 100, 4: 125, 3: 150, 2: 200, 1: 250 }[score];
}

/** What a right answer earns. `inARow` counts the right answers up to and including this one. */
export function pointsForAnswer(pointsWorth: number, inARow: number): number {
  return pointsWorth + Math.max(0, inARow - 1) * 25;
}

/** `order` maps each button to the choice it stands for. */
export function toDailyQuestion(prompt: PromptItem, order: number[], withReveal: boolean): DailyQuestion {
  const both = <T>(read: (mix: 'english' | 'swahili') => T): BothLanguages<T> => ({ en: read('english'), sw: read('swahili') });
  const easiness = getPromptEasiness(prompt).score;
  const isSheng = prompt.format === 'sheng_bluff';
  return {
    id: prompt.id,
    kind: isSheng ? 'sheng' : 'trivia',
    formatLabel: FORMAT_META[prompt.format].label,
    wordTag: isSheng ? getShengWordLabel(prompt) : undefined,
    easiness,
    pointsWorth: pointsForEasiness(easiness),
    topic: topicOf(prompt),
    pictureId: prompt.pictureId,
    credit: prompt.credit,
    text: both((mix) => formatPromptText(prompt, mix)),
    options: both((mix) => {
      const list = formatPromptOptions(prompt, mix) ?? [];
      return order.map((i) => list[i]);
    }),
    reveal: withReveal
      ? {
          correct: Math.max(0, order.indexOf(prompt.correctIndex ?? 0)),
          answer: both((mix) => formatPromptAnswer(prompt, mix)),
          note: both((mix) => formatPromptCulturalNote(prompt, mix)),
        }
      : undefined,
  };
}
