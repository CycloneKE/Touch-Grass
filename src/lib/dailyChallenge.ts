import { isBluffFormat } from '../shared/types';
import { COUNTY_FACTS, buildCountyClashPrompts } from '../shared/countyFacts';
import {
  CURATED_DECK,
  formatPromptAnswer,
  formatPromptCulturalNote,
  formatPromptOptions,
  formatPromptText,
  getPromptEasiness,
  getShengWordLabel,
  type EasinessRatingInfo,
} from '../shared/decks';
import { MUSIC_CATALOG, songToPromptItem } from '../shared/musicCatalog';
import { PUB_NOSTALGIA_DECK } from '../shared/pubNostalgiaDeck';
import { TWIST_DECK } from '../shared/twistDeck';
import {
  FORMAT_META,
  normalizeLanguageMix,
  type LanguageMix,
  type PromptItem,
} from '../shared/types';

export const DAILY_STORAGE_KEY = 'tg_daily_challenge_v1';
const DAILY_EPOCH_UTC = Date.UTC(2026, 11, 1); // 2026-12-01 -> Challenge #1

export interface DailyQuestionItem {
  id: string;
  orderIndex: number;
  kind: 'sheng' | 'trivia';
  formatLabel: string;
  wordTag?: string;
  easiness: EasinessRatingInfo;
  pointsWorth: number;
  sourcePrompt: PromptItem;
  optionOrder: number[];
  correctDisplayIndex: number;
  credit?: string;
}

export interface DailyAnswerRecord {
  questionId: string;
  kind: 'sheng' | 'trivia';
  wordTag?: string;
  easinessScore: 1 | 2 | 3 | 4 | 5;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  pointsEarned: number;
}

export interface DailyAttemptResult {
  dateKey: string;
  challengeNumber: number;
  completedAt: number;
  score: number;
  correctCount: number;
  totalQuestions: number;
  shengCorrect: number;
  shengTotal: number;
  triviaCorrect: number;
  triviaTotal: number;
  answers: DailyAnswerRecord[];
}

export interface DailyChallengeStorage {
  currentStreak: number;
  bestStreak: number;
  totalDaysPlayed: number;
  totalCorrect: number;
  lastCompletedDate: string | null;
  history: Record<string, DailyAttemptResult>;
}

const DEFAULT_STORAGE: DailyChallengeStorage = {
  currentStreak: 0,
  bestStreak: 0,
  totalDaysPlayed: 0,
  totalCorrect: 0,
  lastCompletedDate: null,
  history: {},
};

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

export function getChallengeNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = Date.UTC(y, (m || 1) - 1, d || 1);
  const diffDays = Math.floor((utc - DAILY_EPOCH_UTC) / (24 * 60 * 60 * 1000));
  return Math.max(1, diffDays + 1);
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

export function pointsForEasiness(score: 1 | 2 | 3 | 4 | 5): number {
  switch (score) {
    case 5:
      return 100;
    case 4:
      return 125;
    case 3:
      return 150;
    case 2:
      return 200;
    case 1:
      return 250;
  }
}

let cachedTriviaPool: PromptItem[] | null = null;
function getSoloTriviaPool(): PromptItem[] {
  if (cachedTriviaPool) return cachedTriviaPool;
  const musicPrompts = MUSIC_CATALOG.map(songToPromptItem);
  const countyPrompts = buildCountyClashPrompts(COUNTY_FACTS);
  const combined = [
    ...CURATED_DECK,
    ...PUB_NOSTALGIA_DECK,
    ...TWIST_DECK,
    ...musicPrompts,
    ...countyPrompts,
  ];

  cachedTriviaPool = combined.filter((item) => {
    if (isBluffFormat(item.format) || item.format === 'icebreaker') return false;
    if (item.twistKind === 'closest_guess') return false;
    if (!item.options || item.options.length < 2) return false;
    if (!item.swahiliOptions || item.swahiliOptions.length !== item.options.length) return false;
    return true;
  });
  return cachedTriviaPool;
}

function toDailyQuestion(
  prompt: PromptItem,
  orderIndex: number,
  dateKey: string
): DailyQuestionItem {
  const rawOptions = prompt.options ?? [];
  const baseCorrectIdx = typeof prompt.correctIndex === 'number' ? prompt.correctIndex : 0;
  const rng = createSeededRng(`${dateKey}:${prompt.id}:opts`);

  // Keep Kweli above Uongo on myth_fact twists cleanly, shuffle all others deterministically
  const indices = rawOptions.map((_, idx) => idx);
  const optionOrder =
    prompt.twistKind === 'myth_fact' ? indices : seededShuffle(indices, rng);
  const correctDisplayIndex = Math.max(0, optionOrder.indexOf(baseCorrectIdx));

  const easiness = getPromptEasiness(prompt);
  const isSheng = prompt.format === 'sheng_bluff';

  return {
    id: prompt.id,
    orderIndex,
    kind: isSheng ? 'sheng' : 'trivia',
    formatLabel: FORMAT_META[prompt.format]?.label ?? prompt.format,
    wordTag: isSheng ? getShengWordLabel(prompt) : undefined,
    easiness,
    pointsWorth: pointsForEasiness(easiness.score),
    sourcePrompt: prompt,
    optionOrder,
    correctDisplayIndex,
    credit: prompt.credit,
  };
}

/**
 * Generates a deterministic 6-question Daily Challenge (3 Sheng + 3 Kenyan Trivia)
 * identical for all players on the same local calendar day.
 */
export function buildDailyChallenge(dateKey: string = getLocalDateKey()): DailyQuestionItem[] {
  const rng = createSeededRng(`touch-grass-daily-${dateKey}`);
  const allSheng = CURATED_DECK.filter(
    (p) => p.format === 'sheng_bluff' && p.options && p.options.length >= 4
  );
  const allTrivia = getSoloTriviaPool();

  const easySheng = seededShuffle(
    allSheng.filter((p) => getPromptEasiness(p).score >= 4),
    rng
  );
  const midSheng = seededShuffle(
    allSheng.filter((p) => getPromptEasiness(p).score === 3),
    rng
  );
  const hardSheng = seededShuffle(
    allSheng.filter((p) => getPromptEasiness(p).score <= 2),
    rng
  );

  const pickedSheng: PromptItem[] = [];
  const usedIds = new Set<string>();
  const pickUnique = (pool: PromptItem[], fallback: PromptItem[]) => {
    const found =
      pool.find((p) => !usedIds.has(p.id)) ?? fallback.find((p) => !usedIds.has(p.id));
    if (found) {
      usedIds.add(found.id);
      return found;
    }
    return null;
  };

  const s1 = pickUnique(easySheng, allSheng);
  const s2 = pickUnique(midSheng, allSheng);
  const s3 = pickUnique(hardSheng, allSheng);
  if (s1) pickedSheng.push(s1);
  if (s2) pickedSheng.push(s2);
  if (s3) pickedSheng.push(s3);

  // Pick 3 distinct Trivia formats ordered easy -> moderate -> harder
  const triviaEasy = seededShuffle(
    allTrivia.filter((p) => getPromptEasiness(p).score >= 4),
    rng
  );
  const triviaMid = seededShuffle(
    allTrivia.filter((p) => getPromptEasiness(p).score === 3),
    rng
  );
  const triviaApproachable = seededShuffle(
    allTrivia.filter((p) => {
      const score = getPromptEasiness(p).score;
      return score >= 2 && score <= 3;
    }),
    rng
  );

  const usedTriviaFormats = new Set<string>();
  const pickTrivia = (primary: PromptItem[], fallback: PromptItem[]) => {
    const found =
      primary.find((p) => !usedIds.has(p.id) && !usedTriviaFormats.has(p.format)) ??
      primary.find((p) => !usedIds.has(p.id)) ??
      fallback.find((p) => !usedIds.has(p.id) && !usedTriviaFormats.has(p.format)) ??
      fallback.find((p) => !usedIds.has(p.id));
    if (found) {
      usedIds.add(found.id);
      usedTriviaFormats.add(found.format);
      return found;
    }
    return null;
  };

  const t1 = pickTrivia(triviaEasy, allTrivia);
  const t2 = pickTrivia(triviaMid, allTrivia);
  const t3 = pickTrivia(triviaApproachable, allTrivia);
  const pickedTrivia = [t1, t2, t3].filter((x): x is PromptItem => Boolean(x));

  // Interleave: Sheng Easy, Trivia Easy, Sheng Mid, Trivia Mid, Sheng Hard, Trivia Hard
  const ordered: PromptItem[] = [];
  for (let i = 0; i < 3; i++) {
    if (pickedSheng[i]) ordered.push(pickedSheng[i]);
    if (pickedTrivia[i]) ordered.push(pickedTrivia[i]);
  }

  return ordered.map((item, idx) => toDailyQuestion(item, idx, dateKey));
}

export function getLocalizedDailyQuestion(
  q: DailyQuestionItem,
  mix: LanguageMix
): {
  prompt: string;
  options: string[];
  answer: string;
  culturalNote: string;
  easinessLabel: string;
  easinessHint: string;
} {
  const lang = normalizeLanguageMix(mix);
  const baseOptions = formatPromptOptions(q.sourcePrompt, lang) ?? q.sourcePrompt.options ?? [];
  const options = q.optionOrder.map((origIdx) => baseOptions[origIdx] ?? '').filter(Boolean);
  return {
    prompt: formatPromptText(q.sourcePrompt, lang),
    options,
    answer: formatPromptAnswer(q.sourcePrompt, lang),
    culturalNote: formatPromptCulturalNote(q.sourcePrompt, lang),
    easinessLabel: lang === 'swahili' ? q.easiness.labelSw : q.easiness.labelEn,
    easinessHint: lang === 'swahili' ? q.easiness.hintSw : q.easiness.hintEn,
  };
}

export function loadDailyStorage(): DailyChallengeStorage {
  if (typeof window === 'undefined') return { ...DEFAULT_STORAGE, history: {} };
  try {
    const raw = window.localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORAGE, history: {} };
    const parsed = JSON.parse(raw) as Partial<DailyChallengeStorage>;
    return {
      currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      totalDaysPlayed: typeof parsed.totalDaysPlayed === 'number' ? parsed.totalDaysPlayed : 0,
      totalCorrect: typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0,
      lastCompletedDate:
        typeof parsed.lastCompletedDate === 'string' ? parsed.lastCompletedDate : null,
      history:
        parsed.history && typeof parsed.history === 'object' ? parsed.history : {},
    };
  } catch {
    return { ...DEFAULT_STORAGE, history: {} };
  }
}

export function saveDailyStorage(storage: DailyChallengeStorage): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(storage));
  } catch {
    // Ignore storage errors in private mode
  }
}

export function getEffectiveStreak(
  storage: DailyChallengeStorage,
  todayKey: string = getLocalDateKey()
): number {
  if (!storage.lastCompletedDate || storage.currentStreak <= 0) return 0;
  const yesterdayKey = getPreviousDateKey(todayKey);
  if (
    storage.lastCompletedDate === todayKey ||
    storage.lastCompletedDate === yesterdayKey
  ) {
    return storage.currentStreak;
  }
  return 0;
}

export function applyCompletedDailyAttempt(
  prev: DailyChallengeStorage,
  attempt: DailyAttemptResult
): DailyChallengeStorage {
  // Prevent double counting if already completed today
  if (prev.history[attempt.dateKey]) {
    return prev;
  }

  const yesterdayKey = getPreviousDateKey(attempt.dateKey);
  const nextStreak =
    prev.lastCompletedDate === yesterdayKey
      ? prev.currentStreak + 1
      : prev.lastCompletedDate === attempt.dateKey
      ? Math.max(1, prev.currentStreak)
      : 1;

  const nextBest = Math.max(prev.bestStreak, nextStreak);
  const next: DailyChallengeStorage = {
    currentStreak: nextStreak,
    bestStreak: nextBest,
    totalDaysPlayed: prev.totalDaysPlayed + 1,
    totalCorrect: prev.totalCorrect + attempt.correctCount,
    lastCompletedDate: attempt.dateKey,
    history: {
      ...prev.history,
      [attempt.dateKey]: attempt,
    },
  };
  return next;
}

export function buildDailyEmojiGrid(answers: DailyAnswerRecord[]): string {
  return answers
    .map((a) => {
      if (!a.isCorrect) return '🟥';
      return a.kind === 'sheng' ? '🟩' : '🟨';
    })
    .join('');
}

export function getDailyQuip(
  correctCount: number,
  totalQuestions: number,
  streak: number,
  lang: LanguageMix
): string {
  const isSwahili = normalizeLanguageMix(lang) === 'swahili';
  if (correctCount === totalQuestions) {
    if (streak >= 3) {
      return isSwahili
        ? `Alama kamili na mfululizo wa siku ${streak}—mitaa ya Nairobi inakusalimia!`
        : `Perfect sweep on a ${streak}-day streak—Nairobi streets bow down!`;
    }
    return isSwahili
      ? 'Alama kamili! Leo unastahili chai na mandazi ya bure.'
      : 'Clean 6/6 sweep! Zero misses—marking scheme energy.';
  }
  if (correctCount >= Math.ceil(totalQuestions * 0.65)) {
    return isSwahili
      ? 'Kazi nzuri! Umepiga mitaa na maswali ya nyumbani kwa ujasiri.'
      : 'Solid Nairobi credentials—only a narrow slip kept it from perfection.';
  }
  if (correctCount >= 2) {
    return isSwahili
      ? 'Leo mitaa ilikuwasha moto kidogo—kesho tunarudi tena!'
      : 'The slang was tough today, but the streak lives on!';
  }
  return isSwahili
    ? 'Leo tumeteleza, lakini kesho ni siku mpya ya Sheng!'
    : 'Took an L today so tomorrow’s comeback tastes sweeter.';
}

export function formatDailyShareText(params: {
  attempt: DailyAttemptResult;
  streak: number;
  bestStreak: number;
  languageMix?: LanguageMix;
  shareUrl?: string;
}): string {
  const lang = normalizeLanguageMix(params.languageMix);
  const isSwahili = lang === 'swahili';
  const { attempt, streak, bestStreak, shareUrl } = params;
  const grid = buildDailyEmojiGrid(attempt.answers);
  const quip = getDailyQuip(attempt.correctCount, attempt.totalQuestions, streak, lang);

  const lines = [
    `*TOUCH GRASS · ${isSwahili ? 'CHANGAMOTO YA LEO' : 'DAILY CHALLENGE'} #${
      attempt.challengeNumber
    }*`,
    `📅 ${attempt.dateKey} · ${attempt.correctCount}/${attempt.totalQuestions} (${attempt.score.toLocaleString()} ${
      isSwahili ? 'alama' : 'pts'
    })`,
    `🔥 ${isSwahili ? 'Mfululizo' : 'Streak'}: ${streak} ${
      isSwahili ? 'siku' : streak === 1 ? 'day' : 'days'
    } (${isSwahili ? 'Bora' : 'Best'}: ${bestStreak})`,
    '',
    grid,
    `Sheng: ${attempt.shengCorrect}/${attempt.shengTotal} · ${
      isSwahili ? 'Maarifa' : 'Trivia'
    }: ${attempt.triviaCorrect}/${attempt.triviaTotal}`,
    '',
    `_"${quip}"_`,
  ];

  if (shareUrl) {
    lines.push(
      '',
      `${isSwahili ? 'Jaribu swali la leo:' : 'Try today’s challenge:'} ${shareUrl}`
    );
  }
  return lines.join('\n');
}

export function buildDailyWhatsAppHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
