import type { PromptItem } from './types';
import { COUNTY_STORIES_DECK } from './countyStoriesDeck';
import { COUPLE_DECK } from './coupleDeck';
import { BLUFF_FACTS_DECK } from './bluffFactsDeck';
import { DEEP_CUTS_DECK } from './deepCutsDeck';
import { EVERYDAY_DECK } from './everydayDeck';
import { FOOTBALL_DECK } from './footballDeck';
import { HARD_DECK } from './hardDeck';
import { MADE_IN_AFRICA_DECK } from './madeInAfricaDeck';
import { MOVIES_DECK } from './moviesDeck';
import { MUSIC_HISTORY_DECK } from './musicHistoryDeck';
import { ONLINE_DECK } from './onlineDeck';
import { POP_CULTURE_DECK } from './popCultureDeck';
import { REFERENCE_DECK } from './referenceDeck';
import { RIDDLES_DECK } from './riddlesDeck';
import { ROOTS_DECK } from './rootsDeck';
import { SLANG_DECK } from './slangDeck';
import { THINKING_DECK } from './thinkingDeck';

/** Every question written with questionBuilder, in one list for the dealer, packs and tests. */
export const EXTRA_DECKS: PromptItem[] = [
  ...COUPLE_DECK,
  ...HARD_DECK,
  ...MUSIC_HISTORY_DECK,
  ...THINKING_DECK,
  ...BLUFF_FACTS_DECK,
  ...ROOTS_DECK,
  ...MADE_IN_AFRICA_DECK,
  ...DEEP_CUTS_DECK,
  ...REFERENCE_DECK,
  ...RIDDLES_DECK,
  ...SLANG_DECK,
  ...COUNTY_STORIES_DECK,
  ...EVERYDAY_DECK,
  ...FOOTBALL_DECK,
  ...MOVIES_DECK,
  ...POP_CULTURE_DECK,
  ...ONLINE_DECK,
];
