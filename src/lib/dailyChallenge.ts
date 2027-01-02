import { BRAND_NAME } from '../shared/brand';
import { pointsForAnswer, type DailyQuestion, type DailyTurn } from '../shared/daily';
import { normalizeLanguageMix, type LanguageMix } from '../shared/types';
import { kenyaDate } from '../shared/weekly';

export const DAILY_STORAGE_KEY = 'tg_daily_challenge_v1';
const DAILY_EPOCH_UTC = Date.UTC(2026, 11, 1); // 2026-12-01 -> Challenge #1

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

/**
 * The day of the quiz: the date where the player is. East of Kenya it is tomorrow already, and
 * there the new questions wait until the day has begun in Kenya.
 */
export function getQuizDay(now: Date = new Date()): string {
  const here = getLocalDateKey(now);
  const kenya = kenyaDate(now.getTime());
  return here < kenya ? here : kenya;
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

/** The record of a run, worked out from the choices made. Only revealed questions can be marked. */
export function answersFor(questions: readonly DailyQuestion[], picks: readonly number[]): DailyAnswerRecord[] {
  let inARow = 0;
  return picks.flatMap((pick, i) => {
    const q = questions[i];
    if (!q?.reveal) return [];
    const isCorrect = pick === q.reveal.correct;
    inARow = isCorrect ? inARow + 1 : 0;
    return [{
      questionId: q.id,
      kind: q.kind,
      wordTag: q.wordTag,
      easinessScore: q.easiness,
      selectedIndex: pick,
      correctIndex: q.reveal.correct,
      isCorrect,
      pointsEarned: isCorrect ? pointsForAnswer(q.pointsWorth, inARow) : 0,
    }];
  });
}

const RUN_KEY = 'tg_daily_run_v1';

/** The choices of today's unfinished run, so closing the page does not give a second try. */
export function loadDailyRun(day: string): number[] {
  try {
    const run = JSON.parse(window.localStorage.getItem(RUN_KEY) ?? 'null');
    return run?.day === day && Array.isArray(run.picks) ? run.picks.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

export function saveDailyRun(day: string, picks: readonly number[]): void {
  try {
    window.localStorage.setItem(RUN_KEY, JSON.stringify({ day, picks }));
  } catch {
    // Private browsing: a refresh starts the run again.
  }
}

/** The server is there but does not accept this day or these choices. */
export const QUIZ_REFUSED = 'Quiz refused';

/** Sends the choices so far. The server answers with what they were worth and the next question. */
export async function fetchDailyTurn(day: string, picks: readonly number[]): Promise<DailyTurn> {
  const res = await fetch('/api/daily', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ day, picks }),
  });
  if (!res.ok) throw new Error(res.status === 400 ? QUIZ_REFUSED : 'No daily quiz');
  return res.json();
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

/**
 * A streak counts the days played and forgives one missed day at a time. Two missed days in a
 * row end it. True when `lastKey` is yesterday or the day before.
 */
function streakReaches(lastKey: string | null, dateKey: string): boolean {
  const yesterdayKey = getPreviousDateKey(dateKey);
  return lastKey === yesterdayKey || lastKey === getPreviousDateKey(yesterdayKey);
}

export function getEffectiveStreak(
  storage: DailyChallengeStorage,
  todayKey: string = getQuizDay()
): number {
  if (storage.currentStreak <= 0) return 0;
  return storage.lastCompletedDate === todayKey || streakReaches(storage.lastCompletedDate, todayKey)
    ? storage.currentStreak
    : 0;
}

/** Yesterday was missed and the streak is still alive, so a returning player can be told it is fine. */
export function isStreakForgiven(
  storage: DailyChallengeStorage,
  todayKey: string = getQuizDay()
): boolean {
  return (
    getEffectiveStreak(storage, todayKey) > 0 &&
    storage.lastCompletedDate === getPreviousDateKey(getPreviousDateKey(todayKey))
  );
}

export function applyCompletedDailyAttempt(
  prev: DailyChallengeStorage,
  attempt: DailyAttemptResult
): DailyChallengeStorage {
  // Prevent double counting if already completed today
  if (prev.history[attempt.dateKey]) {
    return prev;
  }

  const nextStreak =
    streakReaches(prev.lastCompletedDate, attempt.dateKey)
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
      return a.kind === 'sheng' ? '🟩' : '🟦';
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
        ? `Alama kamili na mfululizo wa siku ${streak}, mitaa ya Nairobi inakusalimia!`
        : `Perfect sweep on a ${streak}-day streak. Nairobi streets bow down!`;
    }
    return isSwahili
      ? 'Alama kamili! Leo unastahili chai na mandazi ya bure.'
      : `Clean ${correctCount}/${totalQuestions} sweep! Zero misses, marking scheme energy.`;
  }
  if (correctCount >= Math.ceil(totalQuestions * 0.65)) {
    return isSwahili
      ? 'Kazi nzuri! Umepiga mitaa na maswali ya nyumbani kwa ujasiri.'
      : 'Solid Nairobi credentials. Only a narrow slip kept it from perfection.';
  }
  if (correctCount >= Math.ceil(totalQuestions * 0.3)) {
    return isSwahili
      ? 'Leo mitaa ilikuwasha moto kidogo, kesho tunarudi tena!'
      : 'Tough questions today, but the streak lives on!';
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
    `*${BRAND_NAME.toUpperCase()} · ${isSwahili ? 'CHANGAMOTO YA LEO' : 'DAILY CHALLENGE'} #${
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
    // Some days ask about no slang word.
    ...(attempt.shengTotal > 0
      ? [
          `Sheng: ${attempt.shengCorrect}/${attempt.shengTotal} · ${
            isSwahili ? 'Maarifa' : 'Trivia'
          }: ${attempt.triviaCorrect}/${attempt.triviaTotal}`,
        ]
      : []),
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
