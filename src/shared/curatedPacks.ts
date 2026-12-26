import { EXTRA_DECKS } from './extraDecks';
import { buildCountyClashPrompts, COUNTY_FACTS } from './countyFacts';
import { CURATED_DECK, getPromptEasiness, getShengWordLabel, plainSlangQuestion } from './decks';
import { MUSIC_CATALOG, songToPromptItem } from './musicCatalog';
import { PUB_NOSTALGIA_DECK } from './pubNostalgiaDeck';
import { SPORTS_CLASSICS_DECK } from './sportsDeck';
import { TWIST_DECK } from './twistDeck';
import type { LanguageMix, PlayMode, PromptItem, RoundFormat } from './types';
import { isBluffFormat } from './types';

export type PackId =
  | 'all_star'
  | 'pub_night'
  | 'sports_classics'
  | 'guess_reference'
  | 'sheng_street'
  | 'swahili_vitendawili'
  | 'county_clash_47'
  | 'icebreakers_squad'
  | 'just_us_two'
  | 'music_history'
  | 'roots'
  | 'made_in_africa'
  | 'big_brain'
  | 'bluff_night'
  | 'football'
  | 'movies'
  | 'pop_culture'
  | 'online_life';

export type DisplayLocaleMode = LanguageMix | 'x-sheng';

export interface CuratedPackMeta {
  id: PackId;
  slug: string;
  titleEn: string;
  titleSw: string;
  titleSheng: string;
  taglineEn: string;
  taglineSw: string;
  taglineSheng: string;
  primaryLocale: 'en' | 'sw-KE' | 'x-sheng';
  accentHex: string;
  iconKey:
    | 'sparkles'
    | 'beer'
    | 'trophy'
    | 'layout_grid'
    | 'flame'
    | 'book_open'
    | 'map_pin'
    | 'heart';
  formats: RoundFormat[];
  isFeatured: boolean;
  isShengFirst?: boolean;
  /** Estimated pack size in KB for offline download display. */
  approxSizeKb: number;
}

export const CURATED_PACKS: CuratedPackMeta[] = [
  {
    id: 'all_star',
    slug: 'all-star-mix',
    titleEn: 'All-Star Mix',
    titleSw: 'Mchanganyiko Mkuu',
    titleSheng: 'Mix ya Ma-Legend',
    taglineEn: 'Riddles, slang, music, sports, counties and icebreakers.',
    taglineSw: 'Vitendawili, Sheng, muziki, michezo, kaunti na maswali ya kuvunja barafu.',
    taglineSheng: 'Kila kitu imemixwa — kutoka mtaa hadi kaunti zote 47.',
    primaryLocale: 'en',
    accentHex: '#e09f3e',
    iconKey: 'sparkles',
    formats: [
      'kitendawili',
      'sheng_bluff',
      'kcpe_revenge',
      'matatu_madness',
      'mama_mboga',
      'name_the_jam',
      'county_clash',
      'una_uhakika',
      'music_history',
      'roots',
      'made_in_africa',
      'think_twice',
      'bluff_facts',
      'pub_nostalgia',
      'guess_reference',
      'football',
      'movies',
      'pop_culture',
      'online_life',
      'icebreaker',
    ],
    isFeatured: true,
    approxSizeKb: 165,
  },
  {
    id: 'sheng_street',
    slug: 'sheng-street-talk',
    titleEn: 'Street Slang',
    titleSw: 'Sheng na Lugha ya Mtaa',
    titleSheng: 'Sheng ya Mtaa',
    taglineEn: 'Guess what everyday slang means, plus questions about getting around town.',
    taglineSw: 'Hali maalum ya x-sheng yenye maana kwa Kiingereza na maelezo ya mtaa.',
    taglineSheng: 'Pima kama unashika lugha ya mtaa — na notes za Kiingereza.',
    primaryLocale: 'x-sheng',
    accentHex: '#f26419',
    iconKey: 'flame',
    formats: ['sheng_bluff', 'matatu_madness'],
    isFeatured: true,
    isShengFirst: true,
    approxSizeKb: 48,
  },
  {
    id: 'pub_night',
    slug: 'nairobi-pub-night',
    titleEn: 'Nairobi Pub Night',
    titleSw: 'Usiku wa Pub Nairobi',
    titleSheng: 'Pub Night Nairobi',
    taglineEn: 'Old TV and adverts, songs, sports and trick questions.',
    taglineSw: 'Vipindi na matangazo ya zamani, nyimbo, michezo na maswali ya mtego.',
    taglineSheng: 'Vibe ya meza ya bar — muziki, ball, nostalgia na traps.',
    primaryLocale: 'en',
    accentHex: '#e09f3e',
    iconKey: 'beer',
    formats: ['pub_nostalgia', 'guess_reference', 'name_the_jam', 'music_history', 'una_uhakika', 'sheng_bluff', 'bluff_facts'],
    isFeatured: true,
    approxSizeKb: 92,
  },
  {
    id: 'music_history',
    slug: 'kenyan-music-history',
    titleEn: 'Kenyan Music History',
    titleSw: 'Historia ya Muziki wa Kenya',
    titleSheng: 'Muziki ya Kitambo',
    taglineEn: 'Taarab, mugithi, benga, genge: who made it, where and why.',
    taglineSw: 'Taarab, mugithi, benga, genge: nani, wapi na kwa nini.',
    taglineSheng: 'Kutoka taarab hadi genge, unajua story?',
    primaryLocale: 'en',
    accentHex: '#38bdf8',
    iconKey: 'trophy',
    formats: ['music_history'],
    isFeatured: true,
    approxSizeKb: 24,
  },
  {
    id: 'roots',
    slug: 'where-we-come-from',
    titleEn: 'Where We Come From',
    titleSw: 'Asili Yetu',
    titleSheng: 'Tulitoka Wapi',
    taglineEn: 'How the languages, communities and names of East Africa began.',
    taglineSw: 'Chanzo cha lugha, jamii na majina ya Afrika Mashariki.',
    taglineSheng: 'Unajua tulitoka wapi? Lugha, majina na story za kitambo.',
    primaryLocale: 'en',
    accentHex: '#34d399',
    iconKey: 'book_open',
    formats: ['roots'],
    isFeatured: true,
    approxSizeKb: 40,
  },
  {
    id: 'made_in_africa',
    slug: 'made-in-africa',
    titleEn: 'Made in Africa',
    titleSw: 'Bidhaa za Afrika',
    titleSheng: 'Brand za Kwetu',
    taglineEn: 'The Kenyan, East African and African companies behind the brands you know.',
    taglineSw: 'Kampuni za Kenya, Afrika Mashariki na Afrika nzima nyuma ya majina unayoyajua.',
    taglineSheng: 'Unajua brand, lakini unajua story yake?',
    primaryLocale: 'en',
    accentHex: '#f59e0b',
    iconKey: 'book_open',
    formats: ['made_in_africa'],
    isFeatured: true,
    approxSizeKb: 36,
  },
  {
    id: 'football',
    slug: 'football',
    titleEn: 'Football',
    titleSw: 'Soka',
    titleSheng: 'Ball',
    taglineEn: 'Harambee Stars, the Premier League, Champions League nights and the World Cup.',
    taglineSw: 'Harambee Stars, Premier League, Champions League na Kombe la Dunia.',
    taglineSheng: 'Kutoka Kasarani hadi Champions League.',
    primaryLocale: 'en',
    accentHex: '#e8402f',
    iconKey: 'trophy',
    formats: ['football'],
    isFeatured: true,
    approxSizeKb: 32,
  },
  {
    id: 'movies',
    slug: 'movies-and-series',
    titleEn: 'Movies & Series',
    titleSw: 'Filamu na Misururu',
    titleSheng: 'Movie na Series',
    taglineEn: 'Kenyan films, Netflix hits, Hollywood and anime.',
    taglineSw: 'Filamu za Kenya, Netflix, Hollywood na anime.',
    taglineSheng: 'Kama umebinge, hii ni yako.',
    primaryLocale: 'en',
    accentHex: '#c97f28',
    iconKey: 'sparkles',
    formats: ['movies'],
    isFeatured: true,
    approxSizeKb: 32,
  },
  {
    id: 'pop_culture',
    slug: 'pop-culture',
    titleEn: 'Pop Culture',
    titleSw: 'Mastaa na Mitindo',
    titleSheng: 'Mastaa na Drip',
    taglineEn: 'The stars, songs, sneakers and moments everyone was talking about.',
    taglineSw: 'Mastaa, nyimbo, viatu na matukio yaliyozungumziwa na wote.',
    taglineSheng: 'Mastaa, ngoma na drip.',
    primaryLocale: 'en',
    accentHex: '#3563f0',
    iconKey: 'sparkles',
    formats: ['pop_culture'],
    isFeatured: true,
    approxSizeKb: 32,
  },
  {
    id: 'online_life',
    slug: 'online-and-gaming',
    titleEn: 'Online & Gaming',
    titleSw: 'Mtandaoni na Gemu',
    titleSheng: 'Online na Game',
    taglineEn: 'Memes, TikTok sayings, apps and the games on your phone.',
    taglineSw: 'Meme, misemo ya TikTok, programu na gemu za simu.',
    taglineSheng: 'Memes, TikTok na game.',
    primaryLocale: 'en',
    accentHex: '#c42f6c',
    iconKey: 'flame',
    formats: ['online_life'],
    isFeatured: true,
    approxSizeKb: 32,
  },
  {
    id: 'bluff_night',
    slug: 'bluff-night',
    titleEn: 'Bluff Night',
    titleSw: 'Usiku wa Uongo',
    titleSheng: 'Vako Night',
    taglineEn: 'Write fake answers and catch your friends. Best with 3 or more.',
    taglineSw: 'Andika majibu ya uongo na uwanase marafiki. Bora kwa watu 3 au zaidi.',
    taglineSheng: 'Piga vako, nasa mabeste. Watu 3 ama zaidi.',
    primaryLocale: 'en',
    accentHex: '#f26419',
    iconKey: 'flame',
    formats: ['sheng_bluff', 'bluff_facts'],
    isFeatured: true,
    approxSizeKb: 24,
  },
  {
    id: 'big_brain',
    slug: 'work-it-out',
    titleEn: 'Work It Out',
    titleSw: 'Tumia Akili',
    titleSheng: 'Tumia Ubongo',
    taglineEn: 'Short puzzles where your first answer is usually wrong.',
    taglineSw: 'Mafumbo mafupi ambayo jibu la kwanza huwa si sahihi.',
    taglineSheng: 'Puzzle fupi. Jibu ya kwanza huwa trap.',
    primaryLocale: 'en',
    accentHex: '#a78bfa',
    iconKey: 'sparkles',
    formats: ['think_twice'],
    isFeatured: true,
    approxSizeKb: 24,
  },
  {
    id: 'sports_classics',
    slug: 'kenyan-sports-classics',
    titleEn: 'Kenyan Sports Classics',
    titleSw: 'Michezo Maarufu Kenya',
    titleSheng: 'Ball & Riara Classics',
    taglineEn: 'Harambee Stars, Olympics legends, Shujaa, and Safari Rally.',
    taglineSw: 'Harambee Stars, magwiji wa Olimpiki, Shujaa na Safari Rally.',
    taglineSheng: 'Kutoka Kasarani hadi Paris — Kenya ikiwa juu.',
    primaryLocale: 'en',
    accentHex: '#2d936c',
    iconKey: 'trophy',
    formats: ['pub_nostalgia', 'una_uhakika'],
    isFeatured: true,
    approxSizeKb: 24,
  },
  {
    id: 'guess_reference',
    slug: 'guess-the-reference',
    titleEn: 'Guess the Reference',
    titleSw: 'Dokezo la Picha',
    titleSheng: 'Shika Reference',
    taglineEn: 'A written clue and a real photo. Name the cartoon or the advert.',
    taglineSw: 'Dokezo na picha halisi. Taja katuni au tangazo.',
    taglineSheng: 'Clue moja, picha moja. Taja cartoon ama ad.',
    primaryLocale: 'en',
    accentHex: '#e09f3e',
    iconKey: 'layout_grid',
    formats: ['guess_reference'],
    isFeatured: true,
    approxSizeKb: 32,
  },
  {
    id: 'swahili_vitendawili',
    slug: 'swahili-coast-vitendawili',
    titleEn: 'Riddles & Proverbs',
    titleSw: 'Vitendawili vya Pwani',
    titleSheng: 'Vitendawili & Methali',
    taglineEn: 'The riddles and proverbs we all learnt in school, in Swahili and English.',
    taglineSw: 'Vitendawili na methali za asili za Afrika Mashariki.',
    taglineSheng: 'Tega nikutege — methali na vitendawili heavy.',
    primaryLocale: 'sw-KE',
    accentHex: '#2d936c',
    iconKey: 'book_open',
    formats: ['kitendawili'],
    isFeatured: false,
    approxSizeKb: 36,
  },
  {
    id: 'county_clash_47',
    slug: 'all-47-counties',
    titleEn: 'All 47 Counties',
    titleSw: 'Kaunti Zote 47',
    titleSheng: 'Kaunti 47 Clash',
    taglineEn: 'History, geography, tourism, economy, and food across Kenya.',
    taglineSw: 'Historia, jiografia, utalii, uchumi na vyakula kote Kenya.',
    taglineSheng: 'Unajua county yenu na za mabeste kweli?',
    primaryLocale: 'en',
    accentHex: '#2d936c',
    iconKey: 'map_pin',
    formats: ['county_clash'],
    isFeatured: false,
    approxSizeKb: 58,
  },
  {
    id: 'just_us_two',
    slug: 'just-us-two',
    titleEn: 'Just Us Two',
    titleSw: 'Sisi Wawili Tu',
    titleSheng: 'Sisi Wawili Tu',
    taglineEn: 'For couples: guess each other’s answers and see who knows who better.',
    taglineSw: 'Kwa wapenzi: kisia majibu ya mwenzi wako, muone nani anamjua mwenzake zaidi.',
    taglineSheng: 'Unamjua partner wako kweli? Kisia majibu yake.',
    primaryLocale: 'en',
    accentHex: '#c83e37',
    iconKey: 'heart',
    formats: ['icebreaker'],
    isFeatured: true,
    approxSizeKb: 60,
  },
  {
    id: 'icebreakers_squad',
    slug: 'couples-squad-icebreakers',
    titleEn: 'Icebreakers',
    titleSw: 'Maswali ya Marafiki',
    titleSheng: 'Vibe Check & Dares',
    taglineEn: 'Who is most likely to, would you rather, and light dares.',
    taglineSw: 'Nani Zaidi, Ungechagua Nini, na changamoto za kuchekesha.',
    taglineSheng: 'Vunja barafu na squad bila stress.',
    primaryLocale: 'en',
    accentHex: '#c83e37',
    iconKey: 'heart',
    formats: ['icebreaker'],
    isFeatured: false,
    approxSizeKb: 28,
  },
];

export const DEFAULT_PACK_ID: PackId = 'all_star';

export function isValidPackId(raw: unknown): raw is PackId {
  return typeof raw === 'string' && CURATED_PACKS.some((pack) => pack.id === raw);
}

/** The couples pack has nothing for a group, so a room that changes to a group gets the group icebreakers. */
export function packForMode(packId: PackId, mode: PlayMode): PackId {
  return packId === 'just_us_two' && mode !== 'couples' ? 'icebreakers_squad' : packId;
}

export function getCuratedPackMeta(packId: string | null | undefined): CuratedPackMeta {
  const found = CURATED_PACKS.find((pack) => pack.id === packId);
  return found ?? CURATED_PACKS[0];
}

export function getPackLocalizedTitle(pack: CuratedPackMeta, locale: DisplayLocaleMode): string {
  if (locale === 'swahili') return pack.titleSw;
  if (locale === 'x-sheng') return pack.titleSheng;
  return pack.titleEn;
}

export function getPackLocalizedTagline(pack: CuratedPackMeta, locale: DisplayLocaleMode): string {
  if (locale === 'swahili') return pack.taglineSw;
  if (locale === 'x-sheng') return pack.taglineSheng;
  return pack.taglineEn;
}

/**
 * Returns the full ordered list of bundled PromptItems belonging to a curated pack.
 * Safe for both browser and Node environments.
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
      const pubIds = new Set(PUB_NOSTALGIA_DECK.map((p) => p.id));
      const sportsIds = new Set(
        [...SPORTS_CLASSICS_DECK, ...EXTRA_DECKS.filter((p) => p.format === 'pub_nostalgia')].map((p) => p.id)
      );
      return allPrompts.filter(
        (item) =>
          pubIds.has(item.id) ||
          sportsIds.has(item.id) ||
          item.format === 'name_the_jam' ||
          item.format === 'una_uhakika' ||
          item.format === 'guess_reference' ||
          item.format === 'music_history' ||
          isBluffFormat(item.format)
      );
    }
    case 'sports_classics':
      return [...SPORTS_CLASSICS_DECK, ...EXTRA_DECKS.filter((p) => p.category === 'Kenyan Sports')];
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

export interface LocalizedPromptPresentation {
  resolvedLocale: 'x-sheng' | 'sw-KE' | 'sw' | 'en';
  fallbackChainUsed: string[];
  promptText: string;
  options: string[];
  answer: string;
  culturalNote: string;
  englishNote?: string;
}

/**
 * Resolves a PromptItem using the regional fallback chain:
 * - 'x-sheng' -> x-sheng -> sw-KE -> sw -> en (always attaches English cultural note!)
 * - 'swahili' -> sw-KE -> sw -> en
 * - 'english' -> en
 */
export function resolvePromptForLocale(
  item: PromptItem,
  localeMode: DisplayLocaleMode
): LocalizedPromptPresentation {
  if (localeMode === 'x-sheng') {
    const hasSheng = Boolean(item.shengPrompt?.trim()) || item.format === 'sheng_bluff';
    const shengPrompt =
      item.shengPrompt?.trim() ||
      (item.format === 'sheng_bluff'
        ? `“${getShengWordLabel(item)}” ni nini?`
        : item.swahiliPrompt?.trim() || item.prompt);

    const hasSwOptions = Array.isArray(item.swahiliOptions) && item.swahiliOptions.length > 0;
    const options = item.options && item.options.length > 0
      ? item.options
      : hasSwOptions
      ? item.swahiliOptions!
      : [];

    return {
      resolvedLocale: hasSheng ? 'x-sheng' : item.swahiliPrompt ? 'sw-KE' : 'en',
      fallbackChainUsed: ['x-sheng', 'sw-KE', 'sw', 'en'],
      promptText: shengPrompt,
      options,
      answer: item.answer,
      culturalNote: item.culturalNote,
      englishNote:
        item.englishPrompt && item.englishPrompt !== shengPrompt
          ? `${item.englishPrompt} — ${item.culturalNote}`
          : item.culturalNote,
    };
  }

  if (localeMode === 'swahili') {
    const hasSw = Boolean(item.swahiliPrompt?.trim());
    return {
      resolvedLocale: hasSw ? 'sw-KE' : 'en',
      fallbackChainUsed: ['sw-KE', 'sw', 'en'],
      promptText: plainSlangQuestion(item, 'swahili') ?? (item.swahiliPrompt?.trim() || item.prompt),
      options:
        item.swahiliOptions && item.swahiliOptions.length > 0
          ? item.swahiliOptions
          : item.options ?? [],
      answer: item.swahiliAnswer?.trim() || item.answer,
      culturalNote: item.swahiliCulturalNote?.trim() || item.culturalNote,
    };
  }

  return {
    resolvedLocale: 'en',
    fallbackChainUsed: ['en'],
    promptText: plainSlangQuestion(item, 'english') ?? (item.englishPrompt?.trim() || item.prompt),
    options: item.options ?? [],
    answer: item.answer,
    culturalNote: item.culturalNote,
  };
}
