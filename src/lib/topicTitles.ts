/**
 * Titles by topic, such as "Football expert", so somebody can be the best at what they know
 * without topping a board. Kept on this phone only: nothing here is sent to the server, and no
 * other player sees a title unless its owner shares it.
 *
 * Only games where one phone is one person count. When a phone is passed around, nobody can say
 * whose answers they were.
 */
import { BRAND_NAME } from '../shared/brand';
import { DUEL_CATEGORIES, type DuelCategory } from '../shared/duel';
import { normalizeLanguageMix, type LanguageMix, type PromptItem, type PublicRoomState } from '../shared/types';

export type Topic = DuelCategory;

const STORE = 'tg_topic_titles_v1';

/** The words that go before "expert" (English) or after "Mtaalamu wa" (Kiswahili). */
const TOPIC_NAMES: Record<Topic, { en: string; sw: string }> = {
  football: { en: 'Football', sw: 'Soka' },
  sports: { en: 'Kenyan sports', sw: 'Michezo ya Kenya' },
  name_the_jam: { en: 'Song', sw: 'Nyimbo' },
  movies: { en: 'Movie', sw: 'Filamu' },
  pop_culture: { en: 'Pop culture', sw: 'Mastaa na Mitindo' },
  online_life: { en: 'Internet', sw: 'Mtandao' },
  sheng_bluff: { en: 'Sheng', sw: 'Sheng' },
  guess_reference: { en: 'Cartoon and advert', sw: 'Katuni na Matangazo' },
  pub_nostalgia: { en: 'Old TV', sw: 'TV ya Zamani' },
  county_clash: { en: 'County', sw: 'Kaunti' },
  mama_mboga: { en: 'Food', sw: 'Chakula' },
  matatu_madness: { en: 'Matatu', sw: 'Matatu' },
  kitendawili: { en: 'Riddle', sw: 'Vitendawili' },
  kcpe_revenge: { en: 'School', sw: 'Shule' },
  think_twice: { en: 'Puzzle', sw: 'Mafumbo' },
  una_uhakika: { en: 'Trick question', sw: 'Maswali ya Mtego' },
  bluff_facts: { en: 'Strange but true', sw: 'Ajabu Lakini Kweli' },
  music_history: { en: 'Music history', sw: 'Historia ya Muziki' },
  roots: { en: 'Heritage', sw: 'Asili Yetu' },
  made_in_africa: { en: 'African brands', sw: 'Bidhaa za Afrika' },
};

interface TitleLevel {
  en: string;
  sw: string;
  /** Different questions answered right. The same question never counts twice. */
  right: number;
  /** How many of the last RECENT answers must be right, as a share, so guessing is not enough. */
  share: number;
}

/** The smallest topic has 25 questions, so the last level must stay well under that. */
export const TITLE_LEVELS: readonly TitleLevel[] = [
  { en: 'fan', sw: 'Shabiki', right: 5, share: 0 },
  { en: 'expert', sw: 'Mtaalamu', right: 12, share: 0.6 },
  { en: 'legend', sw: 'Gwiji', right: 20, share: 0.75 },
];
const TOP = TITLE_LEVELS.length;
const RECENT = 20;

interface TopicRecord {
  /** The questions answered right, up to what the last level needs. */
  right: string[];
  /** The latest answers, oldest first: 1 right, 0 wrong. */
  recent: number[];
  /** Levels earned, 0 to 3. It never goes down. */
  level: number;
  /** The level this phone has already congratulated them on. */
  told: number;
}

interface TitleStore {
  /** The last answer counted, so that reopening a page on the same answer does not count it again. */
  last: string;
  topics: Partial<Record<Topic, TopicRecord>>;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function storageOf(override?: StorageLike): StorageLike | null {
  if (override) return override;
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

const whole = (raw: unknown, max: number): number =>
  typeof raw === 'number' && Number.isFinite(raw) ? Math.min(max, Math.max(0, Math.floor(raw))) : 0;

function load(storage: StorageLike | null): TitleStore {
  const store: TitleStore = { last: '', topics: {} };
  try {
    const raw = JSON.parse(storage?.getItem(STORE) ?? 'null');
    if (!raw || typeof raw !== 'object') return store;
    if (typeof raw.last === 'string') store.last = raw.last;
    for (const topic of DUEL_CATEGORIES) {
      const t = raw.topics?.[topic];
      if (!t || !Array.isArray(t.right) || !Array.isArray(t.recent)) continue;
      store.topics[topic] = {
        right: t.right.filter((id: unknown) => typeof id === 'string'),
        recent: t.recent.map((n: unknown) => (n ? 1 : 0)).slice(-RECENT),
        level: whole(t.level, TOP),
        told: whole(t.told, TOP),
      };
    }
  } catch {
    // Unreadable or blocked: titles start again.
  }
  return store;
}

function save(storage: StorageLike | null, store: TitleStore): void {
  try {
    storage?.setItem(STORE, JSON.stringify(store));
  } catch {
    // Private browsing or a full disk: the game carries on without titles.
  }
}

/** Kenyan sports questions sit inside two other rounds. Null for rounds without a right answer. */
export function topicOf(prompt: Pick<PromptItem, 'id' | 'format' | 'category'>): Topic | null {
  if (prompt.format === 'icebreaker') return null;
  if (/^sp-\d+$/.test(prompt.id) || prompt.category === 'Kenyan Sports') return 'sports';
  return prompt.format;
}

export interface TopicAnswer {
  topic: Topic;
  questionId: string;
  right: boolean;
}

const shareRight = (t: TopicRecord) => t.recent.reduce((sum, n) => sum + n, 0) / Math.max(1, t.recent.length);

/** Counts one answer towards its topic. */
export function recordTopicAnswer(answer: TopicAnswer, override?: StorageLike): void {
  const storage = storageOf(override);
  const store = load(storage);
  if (store.last === answer.questionId) return;
  store.last = answer.questionId;

  const t = (store.topics[answer.topic] ??= { right: [], recent: [], level: 0, told: 0 });
  if (t.level < TOP) {
    t.recent = [...t.recent, answer.right ? 1 : 0].slice(-RECENT);
    if (answer.right && !t.right.includes(answer.questionId)) t.right.push(answer.questionId);
    while (t.level < TOP) {
      const next = TITLE_LEVELS[t.level];
      if (t.right.length < next.right || shareRight(t) < next.share) break;
      t.level += 1;
    }
  }
  save(storage, store);
}

/**
 * How this player did on the question a room has just revealed. Null when it says nothing about
 * what they know: they did not answer, there is no right answer, the nearest number wins, or the
 * question was written by the host or by AI, so its topic is not ours to vouch for.
 */
export function roomTopicAnswer(
  room: Pick<PublicRoomState, 'phase' | 'reveal' | 'currentPrompt' | 'received'> | null,
  playerId: string | null | undefined
): TopicAnswer | null {
  const prompt = room?.currentPrompt;
  if (!room || !playerId || !prompt || room.phase !== 'ROUND_REVEAL' || !room.reveal || !room.received?.answer) return null;
  if (prompt.ownCategory || prompt.isAiGenerated || prompt.twistKind === 'closest_guess') return null;
  const topic = topicOf(prompt);
  if (!topic) return null;
  // In a bluffing round points also come from fooling people, so look at what they picked.
  const real = room.reveal.bluffOptions?.find((o) => o.isReal);
  const right = real
    ? Boolean(real.voterIds?.includes(playerId))
    : room.reveal.winners.some((w) => w.playerId === playerId);
  return { topic, questionId: prompt.id, right };
}

export interface EarnedTitle {
  topic: Topic;
  /** 1 fan, 2 expert, 3 legend. */
  level: number;
}

/** "Football expert", "Mtaalamu wa Soka". */
export function titleText({ topic, level }: EarnedTitle, mix: LanguageMix): string {
  const { en, sw } = TITLE_LEVELS[level - 1];
  const name = TOPIC_NAMES[topic];
  return normalizeLanguageMix(mix) === 'swahili' ? `${sw} wa ${name.sw}` : `${name.en} ${en}`;
}

export function titleShareText(title: EarnedTitle, origin: string, mix: LanguageMix): string {
  const text = titleText(title, mix);
  return normalizeLanguageMix(mix) === 'swahili'
    ? `Mimi ni *${text}* kwenye ${BRAND_NAME}. Wewe je?\n${origin}/daily`
    : `My title on ${BRAND_NAME}: *${text}*. What would yours be?\n${origin}/daily`;
}

/** Titles earned since this phone last showed any. */
export function untoldTitles(override?: StorageLike): EarnedTitle[] {
  const { topics } = load(storageOf(override));
  return DUEL_CATEGORIES.flatMap((topic) => {
    const t = topics[topic];
    return t && t.level > t.told ? [{ topic, level: t.level }] : [];
  });
}

export function markTitlesTold(titles: readonly EarnedTitle[], override?: StorageLike): void {
  if (titles.length === 0) return;
  const storage = storageOf(override);
  const store = load(storage);
  for (const { topic, level } of titles) {
    const t = store.topics[topic];
    if (t) t.told = Math.max(t.told, level);
  }
  save(storage, store);
}

export interface TopicProgress extends EarnedTitle {
  name: string;
  /** From 0 to 1, towards the next level. */
  progress: number;
  /** What the next level takes, in English like the rest of the profile page. */
  next: string;
}

/** Every topic this phone has answered, best first. */
export function topicProgress(override?: StorageLike): TopicProgress[] {
  const { topics } = load(storageOf(override));
  return DUEL_CATEGORIES.flatMap((topic) => {
    const t = topics[topic];
    if (!t) return [];
    const name = TOPIC_NAMES[topic].en;
    const next = TITLE_LEVELS[t.level];
    if (!next) return [{ topic, level: t.level, name, progress: 1, next: 'The highest title there is.' }];
    const left = next.right - t.right.length;
    const text =
      left > 0
        ? `${left} more right ${left === 1 ? 'answer' : 'answers'} to reach ${next.en}.`
        : `Get ${next.share * 100}% of your latest answers right to reach ${next.en}.`;
    return [{ topic, level: t.level, name, progress: Math.min(1, t.right.length / next.right), next: text }];
  }).sort((a, b) => b.level - a.level || b.progress - a.progress);
}
