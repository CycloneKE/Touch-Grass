/**
 * Deals questions to games that run on one device: pass the phone, Guess the Reference, practice
 * and the pub cup. The phone gets one game's questions when that game starts, never the collection.
 */
import { buildCuratedDeck, RECENT_PROMPT_MEMORY } from '../shared/decks.ts';
import { getPackPrompts } from '../shared/curatedPacks.ts';
import { DEFAULT_PACK_ID, isValidPackId, packForMode } from '../shared/packList.ts';
import { cupPool, PRACTICE_QUESTIONS, practicePool, REFERENCE_QUESTIONS, type QuestionCounts } from '../shared/onePhone.ts';
import { MUSIC_CATALOG } from '../shared/musicCatalog.ts';
import { pickFresh } from '../shared/repeats.ts';
import {
  DEFAULT_MUSIC_THEME,
  FORMAT_META,
  isMusicThemeFilter,
  MUSIC_ERAS,
  normalizeDifficulty,
  type CountyFactItem,
  type DifficultyTier,
  type EnergyLevel,
  type MusicEraFilter,
  type OccasionType,
  type PlayMode,
  type PromptItem,
  type RoundFormat,
  type SongCatalogItem,
} from '../shared/types.ts';
import { MAX_ROUNDS } from '../shared/events.ts';

/** The songs and county facts as last corrected on the admin page. */
export interface LiveContent {
  songs: SongCatalogItem[];
  countyFacts: CountyFactItem[];
}

const oneOf = <T extends string>(allowed: readonly T[], raw: unknown, otherwise: T): T =>
  allowed.includes(raw as T) ? (raw as T) : otherwise;
const wholeNumber = (raw: unknown, max: number, otherwise: number) =>
  Number.isInteger(raw) ? Math.min(max, Math.max(1, raw as number)) : otherwise;

const WORLD_SONG_IDS = new Set(MUSIC_CATALOG.filter((s) => s.regionGroup !== 'kenya').map((s) => s.id));
const kenyan = (pool: PromptItem[]) => pool.filter((p) => !WORLD_SONG_IDS.has(p.id));

export function dealOnePhone(raw: unknown, live: LiveContent): PromptItem[] | null {
  const ask = (raw ?? {}) as Record<string, unknown>;
  const recentIds = Array.isArray(ask.recentIds)
    ? ask.recentIds.filter((id): id is string => typeof id === 'string').slice(-RECENT_PROMPT_MEMORY)
    : [];
  const packId = isValidPackId(ask.packId) ? ask.packId : DEFAULT_PACK_ID;

  if (ask.game === 'reference') return pickFresh(getPackPrompts('guess_reference'), REFERENCE_QUESTIONS, recentIds);
  if (ask.game === 'practice') return pickFresh(practicePool(getPackPrompts('all_star')), PRACTICE_QUESTIONS, recentIds);
  if (ask.game === 'cup') return pickFresh(cupPool(kenyan(getPackPrompts(packId))), wholeNumber(ask.count, 7, 3), recentIds);
  if (ask.game !== 'party') return null;

  const mode = oneOf<PlayMode>(['couples', 'squad', 'big_room'], ask.mode, 'squad');
  const played = packForMode(packId, mode);
  return buildCuratedDeck({
    mode,
    occasion: oneOf<OccasionType>(['couples', 'squad', 'family', 'icebreaker', 'pub'], ask.occasion, 'squad'),
    energy: oneOf<EnergyLevel>(['chill', 'lit', 'savage'], ask.energy, 'lit'),
    difficulty: normalizeDifficulty(ask.difficulty),
    totalRounds: wholeNumber(ask.totalRounds, MAX_ROUNDS, 7),
    spiceEnabled: ask.spiceEnabled === true,
    musicTheme: isMusicThemeFilter(ask.musicTheme) ? ask.musicTheme : DEFAULT_MUSIC_THEME,
    musicEra: oneOf<MusicEraFilter>(['all', ...MUSIC_ERAS], ask.musicEra, 'all'),
    extraPrompts: readExtras(ask.extraPrompts),
    songCatalog: live.songs,
    countyFacts: live.countyFacts,
    packItems: played !== 'all_star' ? getPackPrompts(played) : undefined,
    recentIds,
  });
}

/** How many questions an installed phone keeps for when it has no internet, by kind. */
const KEPT_OF_EACH = 12;
const KEPT_FOR_COUPLES = 80;

/** Questions the AI wrote for this player, who has already read them. They go back to nobody else. */
function readExtras(raw: unknown): PromptItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 24).flatMap((p) => {
    const isText = [p?.id, p?.prompt, p?.answer].every((t) => typeof t === 'string');
    const known = Object.hasOwn(FORMAT_META, p?.format ?? '');
    const choices = p?.options === undefined || (Array.isArray(p.options) && p.options.every((o: unknown) => typeof o === 'string'));
    if (!isText || !known || !choices) return [];
    return [{
      ...(p as PromptItem),
      tier: oneOf<DifficultyTier>(['rahisi', 'kati', 'ngumu'], p.tier, 'kati'),
      modes: ['couples', 'squad', 'big_room'] as PlayMode[],
      occasions: ['couples', 'squad', 'family', 'icebreaker', 'pub'] as OccasionType[],
      energies: ['chill', 'lit', 'savage'] as EnergyLevel[],
      isAiGenerated: true,
    }];
  });
}

/** A small random share of the collection. */
export function offlineSet(): PromptItem[] {
  const all = kenyan(getPackPrompts('all_star'));
  const forTwo = (p: PromptItem) => p.format === 'icebreaker' && p.modes.length === 1 && p.modes[0] === 'couples';
  const formats = new Set<RoundFormat>(all.map((p) => p.format));
  return [
    ...[...formats].flatMap((f) => pickFresh(all.filter((p) => p.format === f && !forTwo(p)), KEPT_OF_EACH, [])),
    ...pickFresh(all.filter(forTwo), KEPT_FOR_COUPLES, []),
  ];
}

/** How many questions each category has. Easy games never deal the hard ones. */
export function questionCounts(): QuestionCounts {
  const counts: QuestionCounts = {};
  for (const { format, tier } of getPackPrompts('all_star')) {
    const count = (counts[format] ??= { all: 0, easy: 0 });
    count.all += 1;
    if (tier !== 'ngumu') count.easy += 1;
  }
  return counts;
}
