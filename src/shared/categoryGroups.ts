/** The headings a host sees while choosing categories, so all of them can be scanned in rows. */
import { EVENT_CATEGORIES } from './events.ts';
import type { RoundFormat } from './types.ts';

export interface CategoryGroup {
  title: string;
  formats: RoundFormat[];
}

const GROUPS: CategoryGroup[] = [
  { title: 'Kenya and Africa', formats: ['county_clash', 'roots', 'kitendawili', 'made_in_africa', 'music_history'] },
  { title: 'Stars, songs and sport', formats: ['football', 'sports', 'movies', 'name_the_jam', 'pop_culture', 'online_life'] },
  { title: 'Growing up here', formats: ['kcpe_revenge', 'pub_nostalgia', 'guess_reference', 'mama_mboga', 'matatu_madness'] },
  { title: 'Party and puzzles', formats: ['icebreaker', 'sheng_bluff', 'bluff_facts', 'think_twice', 'una_uhakika'] },
];

/** A round that nobody has placed yet still shows, in a last row. */
const unplaced = EVENT_CATEGORIES.filter((f) => !GROUPS.some((g) => g.formats.includes(f)));

export const CATEGORY_GROUPS: CategoryGroup[] =
  unplaced.length > 0 ? [...GROUPS, { title: 'More', formats: unplaced }] : GROUPS;
