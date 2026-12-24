import type { DifficultyTier, OccasionType, PlayMode, PromptItem, QuestionMood, RoundFormat, TwistKind } from './types';

/** Short form for writing bilingual questions. The right answer always comes first. */
const MODES: PlayMode[] = ['couples', 'squad', 'big_room'];
const OCCASIONS: OccasionType[] = ['couples', 'squad', 'family', 'icebreaker', 'pub'];

export type Four = [string, string, string, string];

export interface QuestionInput {
  id: string;
  format: RoundFormat;
  tier?: DifficultyTier;
  en: string;
  sw: string;
  /** The right answer always comes first; the game shuffles before showing. */
  options: Four;
  swOptions?: Four;
  note: string;
  swNote: string;
  check: string;
  category?: string;
  mood?: QuestionMood;
  twistKind?: TwistKind;
  /** Closest-guess questions only. */
  value?: number;
  unit?: string;
  scale?: number;
}

export function question(q: QuestionInput): PromptItem {
  const swOptions = q.swOptions ?? q.options;
  return {
    id: q.id,
    format: q.format,
    tier: q.tier ?? 'ngumu',
    modes: MODES,
    occasions: OCCASIONS,
    energies: ['chill', 'lit', 'savage'],
    prompt: q.en,
    englishPrompt: q.en,
    swahiliPrompt: q.sw,
    options: [...q.options],
    swahiliOptions: [...swOptions],
    correctIndex: 0,
    answer: q.options[0],
    swahiliAnswer: swOptions[0],
    culturalNote: q.note,
    swahiliCulturalNote: q.swNote,
    category: q.category,
    mood: q.mood,
    twistKind: q.twistKind ?? (q.format === 'una_uhakika' ? 'trap' : undefined),
    numericAnswer: q.value,
    unit: q.unit,
    scoreScale: q.scale,
    reviewed: false,
    reviewerNote: q.check,
  };
}

export const WEB_CHECKED = 'Web-checked December 2026.';
export const NEEDS_SOURCE = 'Needs source: written from general knowledge, not yet looked up.';
export const WORKING = 'Puzzle: check the working and the Kiswahili. No outside source needed.';
