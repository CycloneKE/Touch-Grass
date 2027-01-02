/**
 * The daily quiz. The server deals it one question at a time: the next question comes only once
 * the one before has been answered, and an answer is told only after a choice has been made.
 */
import { getChallengeNumber } from '../lib/dailyChallenge.ts';
import { pointsForEasiness, toDailyQuestion, type DailyTurn } from '../shared/daily.ts';
import { COUNTY_FACTS, countyFactToPromptItem } from '../shared/countyFacts.ts';
import { CURATED_DECK, getPromptEasiness } from '../shared/decks.ts';
import { EXTRA_DECKS } from '../shared/extraDecks.ts';
import { MUSIC_CATALOG, songToPromptItem } from '../shared/musicCatalog.ts';
import { PUB_NOSTALGIA_DECK } from '../shared/pubNostalgiaDeck.ts';
import { SPORTS_CLASSICS_DECK } from '../shared/sportsDeck.ts';
import { TWIST_DECK } from '../shared/twistDeck.ts';
import type { PromptItem, RoundFormat } from '../shared/types.ts';
import { kenyaDate } from '../shared/weekly.ts';

export interface DealtDaily {
  id: string;
  pointsWorth: number;
  sourcePrompt: PromptItem;
  /** Maps each button to the choice it stands for. */
  optionOrder: number[];
  correctDisplayIndex: number;
}

function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seedStr: string): () => number {
  let state = hashString(seedStr) || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * The daily quiz asks one question from each of these groups. The bigger a group, the longer
 * before any of its questions comes back.
 */
const DAILY_GROUPS: readonly (readonly RoundFormat[])[] = [
  ['sheng_bluff'],
  ['county_clash'],
  ['name_the_jam', 'music_history'],
  ['pub_nostalgia', 'guess_reference', 'football', 'sports', 'movies', 'pop_culture', 'online_life'],
  ['kitendawili', 'think_twice', 'una_uhakika', 'bluff_facts'],
  ['kcpe_revenge', 'matatu_madness', 'mama_mboga', 'roots', 'made_in_africa'],
];

let cachedDecks: PromptItem[][] | null = null;

/** Each group in one fixed, mixed-up order that is the same for every player. */
function getDailyDecks(): PromptItem[][] {
  if (cachedDecks) return cachedDecks;
  const playable = [
    ...CURATED_DECK,
    ...PUB_NOSTALGIA_DECK,
    ...SPORTS_CLASSICS_DECK,
    ...TWIST_DECK,
    ...EXTRA_DECKS,
    ...MUSIC_CATALOG.map(songToPromptItem),
    ...COUNTY_FACTS.map((fact) =>
      countyFactToPromptItem(fact, createSeededRng(`daily-county:${fact.id}`))
    ),
  ].filter(
    (item) =>
      item.twistKind !== 'closest_guess' &&
      typeof item.correctIndex === 'number' &&
      (item.options?.length ?? 0) >= 2 &&
      Boolean(item.swahiliPrompt)
  );
  cachedDecks = DAILY_GROUPS.map((formats) =>
    playable
      .filter((item) => formats.includes(item.format))
      .sort((a, b) => hashString(`daily:${a.id}`) - hashString(`daily:${b.id}`))
  );
  return cachedDecks;
}

function deal(prompt: PromptItem, dateKey: string): DealtDaily {
  const indices = (prompt.options ?? []).map((_, idx) => idx);
  // Kweli stays above Uongo. All other choices are shuffled, the same way for everybody.
  const optionOrder =
    prompt.twistKind === 'myth_fact' ? indices : seededShuffle(indices, createSeededRng(`${dateKey}:${prompt.id}:opts`));
  return {
    id: prompt.id,
    pointsWorth: pointsForEasiness(getPromptEasiness(prompt).score),
    sourcePrompt: prompt,
    optionOrder,
    correctDisplayIndex: Math.max(0, optionOrder.indexOf(prompt.correctIndex ?? 0)),
  };
}

/**
 * The six questions for a day, the same for every player on that date, easiest first.
 *
 * Each group is dealt in order, one question a day, and starts again only when it runs out,
 * so a question comes back after as many days as its group has questions. Adding or removing
 * questions moves that group to a new place in its order.
 */
export function buildDailyChallenge(dateKey: string): DealtDaily[] {
  const day = getChallengeNumber(dateKey) - 1;
  return getDailyDecks()
    .map((deck) => deck[day % deck.length])
    .sort((a, b) => getPromptEasiness(b).score - getPromptEasiness(a).score)
    .map((item) => deal(item, dateKey));
}

const DAY = 24 * 60 * 60 * 1000;
/** A phone's clock can be a little ahead. */
const CLOCK_SLACK = 2 * 60 * 1000;

/**
 * What a phone may see after these choices, or null when the day has not begun in Kenya or is long
 * over. Two days back is enough for players west of Kenya and for a quiz left open overnight.
 */
export function dailyTurn(day: unknown, picks: unknown, now: number = Date.now()): DailyTurn | null {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(picks)) return null;
  if (day > kenyaDate(now + CLOCK_SLACK) || day < kenyaDate(now - 2 * DAY)) return null;
  const questions = buildDailyChallenge(day);
  const valid = picks.length <= questions.length && picks.every(
    (pick, i) => Number.isInteger(pick) && pick >= 0 && pick < questions[i].optionOrder.length
  );
  if (!valid) return null;
  const show = (q: DealtDaily, answered: boolean) => toDailyQuestion(q.sourcePrompt, q.optionOrder, answered);
  const next = questions[picks.length];
  return {
    total: questions.length,
    answered: questions.slice(0, picks.length).map((q) => show(q, true)),
    next: next ? show(next, false) : null,
  };
}
