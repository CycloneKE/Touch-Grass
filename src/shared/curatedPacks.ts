import { EXTRA_DECKS } from './extraDecks';
import { buildCountyClashPrompts, COUNTY_FACTS } from './countyFacts';
import { CURATED_DECK, getPromptEasiness } from './decks';
import { MUSIC_CATALOG, songToPromptItem } from './musicCatalog';
import { getCuratedPackMeta, type PackId } from './packList';
import { PUB_NOSTALGIA_DECK } from './pubNostalgiaDeck';
import { SPORTS_CLASSICS_DECK } from './sportsDeck';
import { TWIST_DECK } from './twistDeck';
import type { PromptItem } from './types';
import { isBluffFormat } from './types';

export * from './packList';

/**
 * Returns the full ordered list of bundled PromptItems belonging to a curated pack.
 * For the server only: anything the app imports is downloaded by every player.
 */
export function getPackPrompts(packId: PackId): PromptItem[] {
  const countyPrompts = buildCountyClashPrompts(COUNTY_FACTS);
  const musicPrompts = MUSIC_CATALOG.map(songToPromptItem);
  const allPrompts: PromptItem[] = [
    ...CURATED_DECK,
    ...PUB_NOSTALGIA_DECK,
    ...SPORTS_CLASSICS_DECK,
    ...TWIST_DECK,
    ...EXTRA_DECKS,
    ...musicPrompts,
    ...countyPrompts,
  ];

  switch (packId) {
    case 'all_star':
      return allPrompts;
    case 'pub_night': {
      const { formats } = getCuratedPackMeta('pub_night');
      return allPrompts.filter((item) => formats.includes(item.format));
    }
    case 'sports_classics':
      return allPrompts.filter((item) => item.format === 'sports');
    case 'guess_reference':
      return allPrompts.filter((item) => item.format === 'guess_reference');
    case 'sheng_street':
      return allPrompts
        .filter((item) => item.format === 'sheng_bluff' || item.format === 'matatu_madness')
        .map((item) => ({
          ...item,
          easinessScore: item.easinessScore ?? getPromptEasiness(item).score,
        }));
    case 'swahili_vitendawili':
      return allPrompts.filter((item) => item.format === 'kitendawili');
    case 'county_clash_47':
      return allPrompts.filter((item) => item.format === 'county_clash');
    case 'icebreakers_squad':
      return allPrompts.filter((item) => item.format === 'icebreaker');
    case 'just_us_two':
      return allPrompts.filter((item) => item.format === 'icebreaker' && item.modes.includes('couples'));
    case 'music_history':
      return allPrompts.filter((item) => item.format === 'music_history');
    case 'roots':
      return allPrompts.filter((item) => item.format === 'roots');
    case 'made_in_africa':
      return allPrompts.filter((item) => item.format === 'made_in_africa');
    case 'football':
    case 'movies':
    case 'pop_culture':
    case 'online_life':
      return allPrompts.filter((item) => item.format === packId);
    case 'big_brain':
      return allPrompts.filter((item) => item.format === 'think_twice');
    case 'bluff_night':
      return allPrompts.filter((item) => isBluffFormat(item.format));
    default:
      return allPrompts;
  }
}

export function getPackItemCount(packId: PackId): number {
  return getPackPrompts(packId).length;
}
