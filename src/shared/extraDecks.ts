import type { PromptItem } from './types';
import { BLUFF_FACTS_DECK } from './bluffFactsDeck';
import { HARD_DECK } from './hardDeck';
import { MUSIC_HISTORY_DECK } from './musicHistoryDeck';
import { THINKING_DECK } from './thinkingDeck';

/** Every question written with questionBuilder, in one list for the dealer, packs and tests. */
export const EXTRA_DECKS: PromptItem[] = [
  ...HARD_DECK,
  ...MUSIC_HISTORY_DECK,
  ...THINKING_DECK,
  ...BLUFF_FACTS_DECK,
];
