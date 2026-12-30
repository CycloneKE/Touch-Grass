/**
 * How a question is put into words: its text, choices, answer and difficulty in the chosen language.
 * No question lives here, so the app that players download can use it.
 */
import { normalizeLanguageMix, type LanguageMix, type PromptItem } from './types';

/**
 * The question for a slang card, worded the way people actually ask it.
 * The stored prompts lean on dictionary names and staged example sentences
 * ("According to Go Sheng Kamusi...", "In deep Nairobi Sheng..."), which no one
 * says out loud. Asking plainly also keeps the word itself front and centre.
 * Cards written by the AI tool or the community keep their own wording.
 */
export function plainSlangQuestion(item: PromptItem, mix: LanguageMix): string | null {
  if (item.format !== 'sheng_bluff' || item.isAiGenerated || item.credit?.includes('·')) return null;
  const word = getShengWordLabel(item);
  if (!word || word === 'Sheng') return null;
  return normalizeLanguageMix(mix) === 'swahili'
    ? `“${word}” maana yake ni nini?`
    : `What does “${word}” mean?`;
}

/** Slang words people actually use. Rare dictionary finds (rated 1 or 2 of 5) stay out of party games. */
export function isEverydaySlang(item: PromptItem): boolean {
  if (item.format !== 'sheng_bluff' || item.isAiGenerated) return true;
  return getPromptEasiness(item).score >= 3;
}

export function formatPromptText(item: PromptItem, mix: LanguageMix): string {
  const lang = normalizeLanguageMix(mix);
  const slang = plainSlangQuestion(item, lang);
  if (slang) return slang;
  if (lang === 'swahili') {
    return item.swahiliPrompt || item.prompt;
  }
  return item.englishPrompt || item.prompt;
}

export function formatPromptOptions(item: PromptItem, mix: LanguageMix): string[] | undefined {
  const lang = normalizeLanguageMix(mix);
  if (lang === 'swahili' && item.swahiliOptions && item.swahiliOptions.length > 0) {
    return item.swahiliOptions;
  }
  return item.options;
}

export function formatPromptAnswer(item: PromptItem, mix: LanguageMix): string {
  const lang = normalizeLanguageMix(mix);
  if (lang === 'swahili') {
    if (item.swahiliAnswer) return item.swahiliAnswer;
    if (item.swahiliOptions && typeof item.correctIndex === 'number' && item.swahiliOptions[item.correctIndex]) {
      return item.swahiliOptions[item.correctIndex];
    }
  }
  return item.answer;
}

export function formatPromptCulturalNote(item: PromptItem, mix: LanguageMix): string {
  const lang = normalizeLanguageMix(mix);
  if (lang === 'swahili' && item.swahiliCulturalNote) {
    return item.swahiliCulturalNote;
  }
  return item.culturalNote;
}

export interface EasinessRatingInfo {
  /** 5 is the easiest. Stored with questions and saved results; players see `difficulty`. */
  score: 1 | 2 | 3 | 4 | 5;
  /** The same rating the way players read it: 5 is the hardest and pays the most. */
  difficulty: 1 | 2 | 3 | 4 | 5;
  labelEn: string;
  labelSw: string;
  hintEn: string;
  hintSw: string;
}

export const EASINESS_RATING_META: Record<1 | 2 | 3 | 4 | 5, EasinessRatingInfo> = {
  5: {
    score: 5,
    difficulty: 1,
    labelEn: 'Very Easy',
    labelSw: 'Rahisi Sana',
    hintEn: 'Everyday Kenyan staple almost everyone gets right',
    hintSw: 'Neno au swali la kila siku linalojulikana na wengi',
  },
  4: {
    score: 4,
    difficulty: 2,
    labelEn: 'Easy',
    labelSw: 'Rahisi',
    hintEn: 'Common urban slang or well-known local knowledge',
    hintSw: 'Sheng au maarifa ya kawaida mjini',
  },
  3: {
    score: 3,
    difficulty: 3,
    labelEn: 'Moderate',
    labelSw: 'Wastani',
    hintEn: 'Conversational Sheng or mid-level Kenyan trivia',
    hintSw: 'Kiwango cha kati kinachohitaji uelewa wa mtaa',
  },
  2: {
    score: 2,
    difficulty: 4,
    labelEn: 'Tricky',
    labelSw: 'Ngumu Kiasi',
    hintEn: 'Deep neighborhood slang or razor-close distractors',
    hintSw: 'Sheng ya ndani au machaguo yanayokaribiana sana',
  },
  1: {
    score: 1,
    difficulty: 5,
    labelEn: 'Hardcore',
    labelSw: 'Ngumu Sana',
    hintEn: 'Rare word or deep local trivia',
    hintSw: 'Mtihani mzito kwa wataalamu wa mitaa tu',
  },
};

const SHENG_EASINESS_BY_ID: Record<string, 1 | 2 | 3 | 4 | 5> = {
  'sh-1': 3,
  'sh-2': 3,
  'sh-3': 2,
  'sh-4': 4,
  'sh-5': 2,
  'sh-6': 2,
  'sh-7': 3,
  'sh-8': 4,
  'sh-9': 3,
  'sh-10': 3,
  'sh-11': 3,
  'sh-12': 3,
  'sh-13': 2,
  'sh-14': 2,
  'sh-15': 3,
  'sh-16': 2,
  'sh-18': 4,
  'sh-20': 2,
  'sh-21': 1,
  'sh-22': 2,
  'sh-23': 1,
  'sh-24': 2,
  'sh-25': 3,
  'sh-26': 3,
  'sh-27': 3,
};

/**
 * Rates any prompt item on a 1 (Hardcore) to 5 (Very Easy) "easiness to get correct" scale.
 */
export function getPromptEasiness(item: Pick<PromptItem, 'id' | 'tier' | 'easinessScore'>): EasinessRatingInfo {
  const mappedScore = item.easinessScore ?? SHENG_EASINESS_BY_ID[item.id];
  if (mappedScore) {
    return EASINESS_RATING_META[mappedScore];
  }
  const fallbackScore: 1 | 2 | 3 | 4 | 5 =
    item.tier === 'rahisi' ? 5 : item.tier === 'kati' ? 3 : 2;
  return EASINESS_RATING_META[fallbackScore];
}

/** The slang word a question asks about. */
export function getShengWordLabel(item: PromptItem): string {
  if (item.slangWord) return item.slangWord;
  const quoteMatch = item.prompt.match(/"([^"]{2,24})"/);
  return quoteMatch?.[1] ?? 'Sheng';
}

/** Their county's photo is the answer: Mount Elgon and Thimlich Ohinga. */
const PHOTO_IS_ANSWER = new Set(['cf-039-geo', 'cf-044-his']);

/** The county a question is about, unless naming it (or showing its photo) would help with the answer. */
export function countyInQuestion(item: PromptItem): string | undefined {
  if (PHOTO_IS_ANSWER.has(item.id)) return undefined;
  const name = item.countyName?.replace(/\s*\(\d+\)$/, '');
  const named = name && item.prompt.toLowerCase().includes(name.toLowerCase());
  return named && item.answer.toLowerCase() !== name.toLowerCase() ? item.countyName : undefined;
}
