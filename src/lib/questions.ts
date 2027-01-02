/**
 * Gets the questions for a game that runs on this device. They come from the server when the game
 * starts. An installed game also keeps a small set, scrambled, for when there is no internet.
 */
import { dealFrom, type DeckParams } from '../shared/dealing';
import { cupPool, PRACTICE_QUESTIONS, practicePool, REFERENCE_QUESTIONS } from '../shared/onePhone';
import { getCuratedPackMeta, packForMode, type PackId } from '../shared/packList';
import { pickFresh } from '../shared/repeats';
import { unseal } from '../shared/sealed';
import type { PromptItem } from '../shared/types';
import { loadRecentPromptIds } from './recentPrompts';

type PartyAsk = { game: 'party'; packId: PackId } & Pick<
  DeckParams,
  'mode' | 'occasion' | 'energy' | 'difficulty' | 'totalRounds' | 'spiceEnabled' | 'musicTheme' | 'musicEra' | 'extraPrompts'
>;
type Ask = PartyAsk | { game: 'cup'; packId: PackId; count: number } | { game: 'reference' } | { game: 'practice' };

/** The number goes up when questions change category, so that no phone keeps the old ones. */
const OFFLINE_KEY = 'tg_offline_set_v2';
const OFFLINE_SET_AGE_MS = 3 * 24 * 60 * 60 * 1000;
/** On a connection this slow, the saved questions are the better choice. */
const WAIT_MS = 12_000;

const NO_QUESTIONS = {
  en: 'Could not get the questions. Check your connection and try again.',
  sw: 'Maswali hayakupatikana. Angalia mtandao wako, kisha ujaribu tena.',
};
export const noQuestionsMessage = (isSwahili: boolean): string => (isSwahili ? NO_QUESTIONS.sw : NO_QUESTIONS.en);

function readOfflineSet(): { savedAt: number; questions: PromptItem[] } | null {
  try {
    const kept = JSON.parse(window.localStorage.getItem(OFFLINE_KEY) ?? 'null');
    const questions = unseal<PromptItem[]>(kept.sealed);
    return Array.isArray(questions) && questions.length > 0 ? { savedAt: Number(kept.savedAt) || 0, questions } : null;
  } catch {
    return null;
  }
}

/** Saves the set for playing without internet, or replaces one that is a few days old. */
export async function keepOfflineSet(): Promise<void> {
  const age = Date.now() - (readOfflineSet()?.savedAt ?? 0);
  if (age >= 0 && age < OFFLINE_SET_AGE_MS) return;
  try {
    const res = await fetch('/api/offline-set');
    const sealed = res.ok ? (await res.json()).sealed : null;
    if (typeof sealed === 'string') window.localStorage.setItem(OFFLINE_KEY, JSON.stringify({ savedAt: Date.now(), sealed }));
  } catch {
    // No connection or no space. It is tried again the next time the game opens.
  }
}

/** Old saved questions: whole packs (before December 2026), and sets with questions in the wrong category. */
export function clearOldOfflinePacks(): void {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith('tg_offline_pack_') || key === 'tg_offline_set_v1') window.localStorage.removeItem(key);
    }
  } catch {
    // Storage is blocked, so there is nothing in it either.
  }
}

export function dealOffline(kept: readonly PromptItem[], ask: Ask, recentIds: readonly string[]): PromptItem[] {
  if (ask.game === 'reference') return pickFresh(kept.filter((p) => p.format === 'guess_reference'), REFERENCE_QUESTIONS, recentIds);
  if (ask.game === 'practice') return pickFresh(practicePool(kept), PRACTICE_QUESTIONS, recentIds);

  const packId = ask.game === 'party' ? packForMode(ask.packId, ask.mode) : ask.packId;
  const { formats } = getCuratedPackMeta(packId);
  const everything = packId === 'all_star';
  const pack = everything ? [] : kept.filter((p) => formats.includes(p.format));
  // Better no game than one about something that was not chosen.
  if (!everything && pack.length === 0) return [];
  if (ask.game === 'cup') return pickFresh(cupPool(everything ? kept : pack), ask.count, recentIds);

  // The set has Kenyan songs only, so every one of them may be played whatever the music setting.
  const source = {
    questions: () => [...(ask.extraPrompts ?? []), ...kept],
    songIds: new Set(kept.map((p) => p.id)),
  };
  return dealFrom(source, { ...ask, packItems: pack, recentIds });
}

/** Fails when the server cannot be reached and this device has no saved questions. */
export async function getQuestions(ask: Ask): Promise<PromptItem[]> {
  const recentIds = loadRecentPromptIds();
  const patience = new AbortController();
  const timer = window.setTimeout(() => patience.abort(), WAIT_MS);
  try {
    const res = await fetch('/api/deal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: patience.signal,
      body: JSON.stringify({ ...ask, recentIds }),
    });
    if (res.ok) {
      const questions = unseal<PromptItem[]>((await res.json()).sealed);
      if (questions.length > 0) return questions;
    }
  } catch {
    // No answer from the server: use what this device has.
  } finally {
    window.clearTimeout(timer);
  }
  const kept = readOfflineSet();
  const questions = kept ? dealOffline(kept.questions, ask, recentIds) : [];
  if (questions.length === 0) throw new Error('No questions');
  return questions;
}


