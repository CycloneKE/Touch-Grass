/**
 * Chooses the questions for a game and puts them in order. No question lives here: the server deals
 * from all of them (decks.ts), and a phone without internet deals from the few it has saved.
 */
import { coupleRoundKind, planCoupleRounds } from './coupleRounds';
import { guessesPartner, icebreakerKind } from './icebreakerRules';
import { isEverydaySlang } from './promptText';
import { isAllowed } from './questionRating';
import { sameQuestion, withSameQuestions } from './repeats';
import type {
  CountyFactItem,
  DifficultyPreference,
  EnergyLevel,
  MusicEraFilter,
  MusicThemeFilter,
  OccasionType,
  PlayMode,
  PromptItem,
  RoundFormat,
  SongCatalogItem,
} from './types';

const MODE_ENABLED_FORMATS: Record<PlayMode, PromptItem['format'][]> = {
  couples: ['icebreaker', 'kitendawili', 'name_the_jam', 'sheng_bluff', 'mama_mboga', 'una_uhakika', 'music_history', 'roots', 'made_in_africa', 'think_twice', 'bluff_facts', 'guess_reference', 'football', 'movies', 'pop_culture', 'online_life'],
  squad: [
    'icebreaker',
    'name_the_jam',
    'kitendawili',
    'sheng_bluff',
    'kcpe_revenge',
    'matatu_madness',
    'mama_mboga',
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
    'sports',
    'movies',
    'pop_culture',
    'online_life',
  ],
  big_room: [
    'icebreaker',
    'name_the_jam',
    'kitendawili',
    'sheng_bluff',
    'kcpe_revenge',
    'matatu_madness',
    'mama_mboga',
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
    'sports',
    'movies',
    'pop_culture',
    'online_life',
  ],
};

/**
 * How much likelier a question of each tier is to be dealt. These are odds, not a ranking:
 * every question that suits the game keeps a real chance, so none stays hidden for good.
 * Zero means never, unless a small pack has nothing else. Icebreakers have no right answer
 * and are left alone.
 */
const TIER_ODDS: Record<DifficultyPreference, Record<PromptItem['tier'], number>> = {
  easy: { rahisi: 4, kati: 1, ngumu: 0 },
  mixed: { rahisi: 1, kati: 1.3, ngumu: 1.3 },
  hard: { rahisi: 0, kati: 1, ngumu: 4 },
};

const TIER_RANK: Record<PromptItem['tier'], number> = { rahisi: 0, kati: 1, ngumu: 2 };

/** How many dealt questions a screen remembers: more than there are, so all get a turn. */
export const RECENT_PROMPT_MEMORY = 1500;
/** Once everything has been shown, the latest of those are still held back the longest. */
export const HELD_BACK = 360;

export interface DeckParams {
  mode: PlayMode;
  occasion: OccasionType;
  energy: EnergyLevel;
  totalRounds: number;
  spiceEnabled: boolean;
  /** How hard the questions should be. Defaults to mixed. */
  difficulty?: DifficultyPreference;
  extraPrompts?: PromptItem[];
  musicTheme?: MusicThemeFilter;
  musicEra?: MusicEraFilter;
  songCatalog?: SongCatalogItem[];
  countyFacts?: CountyFactItem[];
  /** Optional curated/offline pack items to build this game exclusively from. */
  packItems?: PromptItem[];
  /** The host's own choice of categories. Takes the place of a pack, and only these are played. */
  formats?: RoundFormat[] | null;
  /** The host's own questions. All of them are played; the rest of the deck fills up around them. */
  ownPrompts?: PromptItem[];
  /** Ids dealt in recent games, oldest first. The oldest come back first when nothing fresh is left. */
  recentIds?: Iterable<string>;
  /** How hard players have found a question. Defaults to the mark its writer gave it. */
  tierOf?: (item: PromptItem) => PromptItem['tier'];
  /** A last check on each question, for games that cannot use every kind. */
  accept?: (item: PromptItem) => boolean;
}

/** Where the questions come from: the whole collection on the server, or the few kept on a phone. */
export interface QuestionSource {
  questions: () => PromptItem[];
  /** The songs that suit the music setting. */
  songIds: ReadonlySet<string>;
}

/** Every question that suits this game, before any are chosen. */
export function suitableFrom(source: QuestionSource, params: DeckParams): PromptItem[] {
  const allExtras = params.extraPrompts ?? [];
  const enabledFormats = [...MODE_ENABLED_FORMATS[params.mode]];
  if (params.occasion === 'pub' && !enabledFormats.includes('pub_nostalgia')) {
    enabledFormats.push('pub_nostalgia');
  }
  const enabledFormatSet = new Set(enabledFormats);

  const mix = params.formats && params.formats.length > 0 ? new Set(params.formats) : null;
  const hasCustomPack = !mix && Array.isArray(params.packItems) && params.packItems.length > 0;
  const suitable = mix || hasCustomPack
    ? (mix ? source.questions() : [...allExtras, ...params.packItems!]).filter((item) => {
        if (mix && !item.isAiGenerated && !mix.has(item.format)) return false;
        if (item.format === 'name_the_jam' && !item.isAiGenerated && !source.songIds.has(item.id)) return false;
        if (item.isSpicy && !params.spiceEnabled) return false;
        if (!isEverydaySlang(item)) return false;
        // Questions for a group and questions for two people who are together never mix.
        if (item.format === 'icebreaker') return item.modes.includes(params.mode);
        return true;
      })
    : source.questions().filter((item) => {
        if (item.isSpicy && !params.spiceEnabled) return false;
        if (!isEverydaySlang(item)) return false;
        if (!item.modes.includes(params.mode)) return false;
        if (!item.isAiGenerated && !enabledFormatSet.has(item.format)) return false;
        return true;
      });
  return params.accept ? suitable.filter(params.accept) : suitable;
}

export function dealFrom(source: QuestionSource, params: DeckParams): PromptItem[] {
  const own = params.ownPrompts ?? [];
  if (own.length > 0) {
    const rest = params.totalRounds - own.length;
    const onlyOwn = params.formats?.length === 0;
    const others = rest > 0 && !onlyOwn
      ? dealFrom(source, { ...params, ownPrompts: undefined, totalRounds: rest })
      : [];
    // A couples game keeps its rounds, with the host's own questions as the last but one.
    if (params.mode === 'couples' && others.some(isForTwo)) {
      const lastKind = coupleRoundKind(others[others.length - 1]);
      let decider = others.length - 1;
      while (decider > 0 && coupleRoundKind(others[decider - 1]) === lastKind) decider -= 1;
      return [...others.slice(0, decider), ...own, ...others.slice(decider)];
    }
    return orderRounds([...own, ...others], params.difficulty ?? 'mixed', params.tierOf);
  }

  // Later positions were dealt more recently.
  const shown = withSameQuestions(params.recentIds ?? []);
  const seenBefore = new Set(shown);
  const recent = new Map(shown.slice(-HELD_BACK).map((id, i) => [id, i]));
  const difficulty = params.difficulty ?? 'mixed';
  const tierOf = params.tierOf ?? ((item: PromptItem) => item.tier);
  const allowed = (it: PromptItem) => isAllowed(it, difficulty, tierOf(it));
  const mix = params.formats && params.formats.length > 0 ? new Set(params.formats) : null;
  const pool = suitableFrom(source, params);

  // Draw lots. Questions written for this occasion and energy hold more tickets, but every
  // suitable question holds one. (The double log turns odds into a random order.)
  const scored = pool
    .map((item) => {
      let odds = 1;
      if (item.occasions.includes(params.occasion)) odds *= 2;
      if (item.energies.includes(params.energy)) odds *= 1.5;
      if (item.format !== 'icebreaker' && !item.isAiGenerated) odds *= TIER_ODDS[difficulty][tierOf(item)] || 1;
      let order = Math.log(odds) - Math.log(-Math.log(Math.random() || Number.MIN_VALUE));
      // The host asked for these.
      if (item.isAiGenerated) order += 1000;
      // Seen lately: behind every fresh question, the longest ago first.
      const seen = recent.get(item.id);
      if (seen !== undefined) order -= 1000 + seen;
      // Seen long ago: still behind every question never shown here.
      else if (seenBefore.has(item.id)) order -= 500;
      // Against the host's difficulty: only when there is truly nothing else.
      if (!allowed(item)) order -= 100_000;
      return { item, order };
    })
    .sort((a, b) => b.order - a.order)
    .map((s) => s.item);

  const selected: PromptItem[] = [];
  const usedIds = new Set<string>();
  const usedFormats = new Set<PromptItem['format']>();

  const pickItem = (predicate: (it: PromptItem) => boolean): PromptItem | null => {
    const found = scored.find((it) => !usedIds.has(it.id) && predicate(it));
    if (!found) return null;
    usedIds.add(found.id);
    const partner = sameQuestion(found.id);
    if (partner) usedIds.add(partner);
    usedFormats.add(found.format);
    selected.push(found);
    return found;
  };

  const isNew = (it: PromptItem) => !seenBefore.has(it.id) && allowed(it);
  const newLeft = () => scored.filter((it) => !usedIds.has(it.id) && isNew(it));
  /** For favourites: a question never shown here, or none at all while other new ones are left. */
  const pickNew = (predicate: (it: PromptItem) => boolean): PromptItem | null =>
    pickItem((it) => isNew(it) && predicate(it)) ?? (newLeft().length > 0 ? null : pickItem(predicate));

  /** Quiz questions for Head to head: every category once before any comes back. */
  const pickQuiz = (played: PromptItem['format'][], easy: boolean): PromptItem | null => {
    // Each partner gets a different question, so both must have choices: "closest guess" needs a shared one.
    const quiz = scored.filter(
      (it) => it.format !== 'icebreaker' && !usedIds.has(it.id) && allowed(it) && it.twistKind !== 'closest_guess'
    );
    const asked = quiz.find((it) => it.isAiGenerated);
    if (asked) return pickItem((it) => it === asked);
    const fresh = quiz.filter(isNew);
    const rested = quiz.filter((it) => !recent.has(it.id));
    const open = fresh.length > 0 ? fresh : rested.length > 0 ? rested : quiz;
    const times = (f: PromptItem['format']) => played.filter((p) => p === f).length;
    const formats = [...new Set(open.map((it) => it.format))];
    const fewest = Math.min(...formats.map(times));
    const waiting = formats.filter((f) => times(f) === fewest);
    const format = !mix && played.length === 0 && waiting.includes('name_the_jam')
      ? 'name_the_jam'
      : waiting[Math.floor(Math.random() * waiting.length)];
    const from = open.filter((it) => it.format === format);
    const chosen = (easy ? from.find((it) => tierOf(it) === 'rahisi') : undefined) ?? from[0];
    return chosen ? pickItem((it) => it === chosen) : null;
  };

  /** The other partner's question: the same kind and just as hard, so neither has it easier. */
  const withTwin = (item: PromptItem): PromptItem => {
    const kind = icebreakerKind(item);
    if (item.format === 'icebreaker' ? !guessesPartner(kind, true) : item.twistKind === 'closest_guess') return item;
    const alike = (it: PromptItem) =>
      it.format === item.format &&
      icebreakerKind(it) === kind &&
      it.twistKind === item.twistKind &&
      it.options?.length === item.options?.length &&
      Boolean(it.isSpicy) === Boolean(item.isSpicy);
    const asHard = (it: PromptItem) => alike(it) && tierOf(it) === tierOf(item);
    const twin =
      pickItem((it) => asHard(it) && isNew(it)) ??
      (kind ? pickItem((it) => alike(it) && isNew(it)) : null) ??
      // Nothing new: one from long ago, even if it is not quite as hard, before a recent one.
      pickItem((it) => asHard(it) && !recent.has(it.id)) ??
      pickItem((it) => alike(it) && allowed(it) && !recent.has(it.id)) ??
      pickItem((it) => alike(it) && allowed(it));
    return twin ? { ...item, twin } : item;
  };

  function dealCoupleRounds(): PromptItem[] {
    const withQuiz = scored.some((it) => it.format !== 'icebreaker' && allowed(it));
    const plan = planCoupleRounds(params.totalRounds, withQuiz);
    // Flirty questions, only when both asked for them: one in a round, in up to half the rounds.
    let spicyLeft = params.spiceEnabled ? Math.max(2, Math.floor(plan.length / 2)) : 0;
    const quizFormats: PromptItem['format'][] = [];
    const pickCouple = (kind: string, spicyFirst: boolean): PromptItem | null => {
      const fits = (it: PromptItem) => it.format === 'icebreaker' && coupleRoundKind(it) === kind;
      const spicy = spicyFirst ? pickItem((it) => fits(it) && isNew(it) && Boolean(it.isSpicy)) : null;
      return spicy ?? pickItem((it) => fits(it) && isNew(it) && !it.isSpicy) ?? pickItem(fits);
    };
    // The deciding round chooses first, so it always has the newest questions.
    const rounds = [...plan].reverse().map(({ kind, size }) => {
      const items: PromptItem[] = [];
      while (items.length < size) {
        const spicyFirst = spicyLeft > 0 && !items.some((it) => it.isSpicy);
        const next = kind === 'quiz'
          ? pickQuiz(quizFormats, difficulty === 'mixed' && items.length === 0)
          : pickCouple(kind, spicyFirst);
        if (!next) break;
        if (next.isSpicy) spicyLeft -= 1;
        if (kind === 'quiz') quizFormats.push(next.format);
        items.push(withTwin(next));
      }
      return { kind, items };
    }).reverse();
    // A small pack can run dry. Any other kind then makes up the length.
    let missing = params.totalRounds - rounds.reduce((n, r) => n + r.items.length, 0);
    for (const r of rounds) {
      while (missing > 0) {
        const extra = r.kind === 'quiz' ? pickQuiz(quizFormats, false) : pickCouple(r.kind, false);
        if (!extra) break;
        r.items.push(withTwin(extra));
        missing -= 1;
      }
    }
    // Every round climbs from light to personal, or from easy to hard.
    const rank = (it: PromptItem) => TIER_RANK[it.format === 'icebreaker' ? it.tier : tierOf(it)] + Math.random() * 0.8;
    return rounds.flatMap((r) => r.items.map((it) => ({ it, at: rank(it) })).sort((x, y) => x.at - y.at).map((x) => x.it));
  }

  // 0. A couples game is played in rounds, each a different kind of challenge.
  if (params.mode === 'couples' && (!mix || mix.has('icebreaker')) && scored.some(isForTwo)) {
    return dealCoupleRounds();
  }

  // 1. Always guarantee at least 1 Vibe Check & Thubutu (icebreaker) and 1 Name the Jam
  // (A host's own mix has no favourites: every chosen category gets the same chance.)
  if (!mix) {
    // (Icebreakers have no answer to remember, so an old one is better than none.)
    if (!usedFormats.has('icebreaker')) pickItem((it) => it.format === 'icebreaker');
    pickNew((it) => it.format === 'name_the_jam');
  }

  // Pub nights and big rooms always get a throwback question and a photo to shout at.
  if (!mix && (params.occasion === 'pub' || params.mode === 'big_room')) {
    pickNew((it) => it.format === 'pub_nostalgia');
    pickNew((it) => it.format === 'guess_reference');
  }

  // 2. Include any custom AI prompts without repeating formats prematurely
  for (const aiItem of scored.filter((it) => it.isAiGenerated)) {
    if (selected.length >= params.totalRounds) break;
    if (!usedIds.has(aiItem.id) && !usedFormats.has(aiItem.format)) {
      usedIds.add(aiItem.id);
      usedFormats.add(aiItem.format);
      selected.push(aiItem);
    }
  }

  // A host's own mix: every chosen category gets a round first, in random order. The rest go
  // where the most questions are still new to this screen, so a small category is not used up
  // while a large one has hundreds waiting. The cap stops the largest from taking over.
  if (mix) {
    const tally = (items: PromptItem[]) => {
      const n = new Map<PromptItem['format'], number>();
      for (const it of items) n.set(it.format, (n.get(it.format) ?? 0) + 1);
      return n;
    };
    const played = tally(selected);
    const count = (f: PromptItem['format']) => played.get(f) ?? 0;
    const cap = Math.ceil(params.totalRounds / mix.size) + 1;
    let easyLeft = difficulty === 'mixed' ? Math.max(1, Math.round(params.totalRounds / 7)) : 0;
    const sizes = tally(scored.filter(allowed));
    let left = [...mix];
    while (selected.length < params.totalRounds && left.length > 0) {
      const waiting = left.filter((f) => count(f) === 0);
      const roomFor = waiting.length > 0 ? waiting : left.filter((f) => count(f) < cap);
      const open = roomFor.length > 0 ? roomFor : left;
      // New questions first. Once they run out, larger categories still go further.
      const fresh = tally(newLeft());
      const withNew = open.filter((f) => fresh.has(f));
      const next = withNew.length > 0 ? withNew : open;
      const supply = withNew.length > 0 ? fresh : sizes;
      const share = (f: PromptItem['format']) =>
        waiting.length > 0 ? Math.random() : ((supply.get(f) ?? 1) / (count(f) + 1)) * (0.7 + Math.random() * 0.6);
      const format = next.map((f) => ({ f, at: share(f) })).sort((x, y) => y.at - x.at)[0].f;
      const easy = easyLeft > 0 && format !== 'icebreaker'
        ? pickItem((it) => it.format === format && tierOf(it) === 'rahisi' && isNew(it))
        : null;
      if (easy) easyLeft -= 1;
      if (easy ?? pickItem((it) => it.format === format)) played.set(format, count(format) + 1);
      else left = left.filter((f) => f !== format);
    }
  }

  // Mixed games always keep one easy round per seven, so everybody scores early on.
  if (difficulty === 'mixed') {
    const already = selected.filter((it) => it.format !== 'icebreaker' && tierOf(it) === 'rahisi').length;
    for (let left = Math.max(1, Math.round(params.totalRounds / 7)) - already; left > 0 && selected.length < params.totalRounds; left--) {
      if (!pickNew((it) => tierOf(it) === 'rahisi' && it.format !== 'icebreaker' && !usedFormats.has(it.format))) break;
    }
  }

  // A longer game gets one question that goes quiet or proud and one that gets a laugh, so the
  // room does not stay on one note. The difficulty setting still decides which are allowed.
  if (params.totalRounds >= 5) {
    for (const moods of [['moving', 'proud'], ['funny']]) {
      if (selected.length >= params.totalRounds) break;
      if (selected.some((it) => it.mood !== undefined && moods.includes(it.mood))) continue;
      pickNew((it) => it.mood !== undefined && moods.includes(it.mood) && allowed(it) && !usedFormats.has(it.format));
    }
  }

  // 3. Fill up to totalRounds using ONLY unused enabled formats until ALL enabled formats are used
  const availableFormats = Array.from(new Set(scored.map((it) => it.format)));
  while (selected.length < params.totalRounds) {
    const unusedFormats = availableFormats.filter((fmt) => !usedFormats.has(fmt));
    if (unusedFormats.length === 0) break;
    const picked = pickNew((it) => !usedFormats.has(it.format));
    if (!picked) break;
  }

  // 4. More rounds than kinds of round: fill up, never two of the same kind in a row
  while (selected.length < params.totalRounds) {
    const lastFmt = selected[selected.length - 1]?.format;
    if (!(pickNew((it) => it.format !== lastFmt) ?? pickItem(() => true))) break;
  }

  return orderRounds(selected, difficulty, tierOf);
}

/** Written for two people who are together, not for a group. */
function isForTwo(it: PromptItem | undefined): boolean {
  return it?.format === 'icebreaker' && it.modes.length === 1 && it.modes[0] === 'couples';
}

/** Orders rounds so no two of the same kind sit back to back where that can be avoided. */
function orderRounds(
  selected: PromptItem[],
  difficulty: DifficultyPreference,
  tierOf: (item: PromptItem) => PromptItem['tier'] = (item) => item.tier
): PromptItem[] {
  const kind = (it: PromptItem | undefined) => (it?.ownCategory ? 'own' : it?.format);
  const ordered: PromptItem[] = [];
  // Mixed games climb: gentle openers first, the hardest questions near the double-points
  // finale. The random part keeps the order from feeling mechanical.
  const climb = (it: PromptItem) =>
    difficulty === 'mixed' && it.format !== 'icebreaker'
      ? TIER_RANK[tierOf(it)] + Math.random() * 0.8
      : Math.random() * 2.8;
  const remaining = selected
    .map((item) => ({ item, at: climb(item) }))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.item);
  while (remaining.length > 0) {
    const lastKind = kind(ordered[ordered.length - 1]);
    const lastMood = ordered[ordered.length - 1]?.mood;
    const freshIdx = remaining.findIndex((it) => kind(it) !== lastKind && (!lastMood || it.mood !== lastMood));
    const diffIdx = freshIdx >= 0 ? freshIdx : remaining.findIndex((it) => kind(it) !== lastKind);
    const next = remaining.splice(Math.max(diffIdx, 0), 1)[0];
    // Only this kind is left: put it back at the latest place where it has no neighbour of its kind.
    let at = ordered.length;
    if (diffIdx < 0) {
      while (at > 0 && (kind(ordered[at - 1]) === kind(next) || kind(ordered[at]) === kind(next))) at -= 1;
      if (at === 0 && kind(ordered[0]) === kind(next)) at = ordered.length;
    }
    ordered.splice(at, 0, next);
  }

  return ordered;
}
