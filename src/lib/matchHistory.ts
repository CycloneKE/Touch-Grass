import type { PackId } from '../shared/curatedPacks';

export type MatchMode =
  | 'tv_room'
  | 'pass_and_play'
  | 'daily_solo'
  | 'friend_duel'
  | 'tile_reveal' // Guess the Reference. Old name kept because saved histories use it.
  | 'bracket';

export interface MatchRecordInput {
  mode: MatchMode;
  packId: PackId | string;
  packTitle: string;
  locale: string;
  score: number;
  rank: number;
  playerCount: number;
  correctCount: number;
  answeredCount: number;
  isWin: boolean;
  durationSeconds: number;
}

export interface MatchRecordView extends MatchRecordInput {
  id: string;
  createdAtMs: number;
  syncedToCloud: boolean;
}

export interface ProfileBadge {
  id: string;
  titleEn: string;
  titleSw: string;
  descriptionEn: string;
  unlocked: boolean;
  accentHex: string;
}

export interface PackBreakdownRow {
  packId: string;
  packTitle: string;
  matches: number;
  wins: number;
  avgAccuracy: number;
  bestScore: number;
}

export interface ProfileStats {
  gamesPlayed: number;
  winsCount: number;
  winRate: number;
  totalCorrect: number;
  totalAnswered: number;
  accuracyPct: number;
  bestScore: number;
  favoritePackId: string | null;
  favoritePackTitle: string | null;
  packBreakdown: PackBreakdownRow[];
  badges: ProfileBadge[];
}

export const LOCAL_MATCH_HISTORY_KEY = 'tg_match_history_v1';
export const MAX_LOCAL_MATCH_HISTORY = 30;

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function getSafeStorage(override?: StorageLike): StorageLike | null {
  if (override) return override;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function sanitizeMatchInput(input: MatchRecordInput): MatchRecordInput {
  const playerCount = Math.max(1, Math.min(100, Math.round(input.playerCount || 1)));
  const rank = Math.max(1, Math.min(playerCount, Math.round(input.rank || 1)));
  const answeredCount = Math.max(0, Math.min(200, Math.round(input.answeredCount || 0)));
  const correctCount = Math.max(0, Math.min(answeredCount, Math.round(input.correctCount || 0)));
  const score = Math.max(0, Math.min(100000, Math.round(input.score || 0)));
  const durationSeconds = Math.max(0, Math.min(86400, Math.round(input.durationSeconds || 0)));
  const cleanPackId =
    (input.packId || 'all_star')
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_')
      .slice(0, 64) || 'all_star';
  const cleanPackTitle = (input.packTitle || 'All-Star Mix').trim().slice(0, 80) || 'All-Star Mix';
  const cleanLocale = (input.locale || 'en').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'en';

  return {
    mode: input.mode,
    packId: cleanPackId,
    packTitle: cleanPackTitle,
    locale: cleanLocale,
    score,
    rank,
    playerCount,
    correctCount,
    answeredCount,
    isWin: Boolean(input.isWin),
    durationSeconds,
  };
}

export function generateMatchId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `m_${ts}_${rand}`;
}

export function loadLocalMatchHistory(storageOverride?: StorageLike): MatchRecordView[] {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return [];
  try {
    const raw = storage.getItem(LOCAL_MATCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry): entry is MatchRecordView => {
        if (!entry || typeof entry !== 'object') return false;
        const e = entry as Record<string, unknown>;
        return typeof e.id === 'string' && typeof e.mode === 'string' && typeof e.score === 'number';
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, MAX_LOCAL_MATCH_HISTORY);
  } catch {
    return [];
  }
}

export function saveLocalMatchRecord(
  input: MatchRecordInput,
  options?: { id?: string; syncedToCloud?: boolean; createdAtMs?: number; storage?: StorageLike }
): MatchRecordView {
  const clean = sanitizeMatchInput(input);
  const record: MatchRecordView = {
    ...clean,
    id: options?.id ?? generateMatchId(),
    createdAtMs: options?.createdAtMs ?? Date.now(),
    syncedToCloud: Boolean(options?.syncedToCloud),
  };

  const storage = getSafeStorage(options?.storage);
  if (!storage) return record;

  try {
    const current = loadLocalMatchHistory(storage).filter((m) => m.id !== record.id);
    const next = [record, ...current].slice(0, MAX_LOCAL_MATCH_HISTORY);
    storage.setItem(LOCAL_MATCH_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }

  return record;
}

export function clearLocalMatchHistory(storageOverride?: StorageLike): void {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return;
  try {
    storage.removeItem(LOCAL_MATCH_HISTORY_KEY);
  } catch {
    // Ignore errors
  }
}

export function formatMatchModeLabel(mode: MatchMode): string {
  switch (mode) {
    case 'tv_room':
      return 'TV Room';
    case 'pass_and_play':
      return 'Pass & Play';
    case 'daily_solo':
      return 'Daily Solo';
    case 'friend_duel':
      return 'Friend Duel';
    case 'tile_reveal':
      return 'Guess the Reference';
    case 'bracket':
      return 'Pub Bracket';
    default:
      return 'Match';
  }
}

export function computeProfileStats(
  matches: MatchRecordView[],
  accountTotals?: { gamesPlayed?: number; winsCount?: number },
  dailyStreak?: { current?: number; best?: number }
): ProfileStats {
  const gamesPlayed = Math.max(accountTotals?.gamesPlayed ?? 0, matches.length);
  const winsFromMatches = matches.filter((m) => m.isWin).length;
  const winsCount = Math.max(accountTotals?.winsCount ?? 0, winsFromMatches);
  const clampedWins = Math.min(winsCount, gamesPlayed);
  const winRate = gamesPlayed > 0 ? Math.round((clampedWins / gamesPlayed) * 100) : 0;

  let totalCorrect = 0;
  let totalAnswered = 0;
  let bestScore = 0;

  const packAgg = new Map<
    string,
    { packTitle: string; matches: number; wins: number; correct: number; answered: number; bestScore: number }
  >();

  let riddleMatches = 0;
  let shengMatches = 0;
  let sportsMatches = 0;
  let tileMatches = 0;
  let pubWins = 0;

  for (const m of matches) {
    totalCorrect += m.correctCount;
    totalAnswered += m.answeredCount;
    if (m.score > bestScore) bestScore = m.score;

    const prev = packAgg.get(m.packId) ?? {
      packTitle: m.packTitle,
      matches: 0,
      wins: 0,
      correct: 0,
      answered: 0,
      bestScore: 0,
    };
    prev.matches += 1;
    if (m.isWin) prev.wins += 1;
    prev.correct += m.correctCount;
    prev.answered += m.answeredCount;
    if (m.score > prev.bestScore) prev.bestScore = m.score;
    packAgg.set(m.packId, prev);

    if (m.packId === 'swahili_vitendawili') riddleMatches += 1;
    if (m.packId === 'sheng_street' || m.locale === 'x-sheng') shengMatches += 1;
    if (m.packId === 'sports_classics') sportsMatches += 1;
    if (m.packId === 'guess_reference' || m.packId === 'tile_reveal_2000s' || m.mode === 'tile_reveal') tileMatches += 1;
    if ((m.packId === 'pub_night' || m.mode === 'bracket') && m.isWin) pubWins += 1;
  }

  const accuracyPct = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  const packBreakdown: PackBreakdownRow[] = Array.from(packAgg.entries())
    .map(([packId, row]) => ({
      packId,
      packTitle: row.packTitle,
      matches: row.matches,
      wins: row.wins,
      avgAccuracy: row.answered > 0 ? Math.round((row.correct / row.answered) * 100) : 0,
      bestScore: row.bestScore,
    }))
    .sort((a, b) => b.matches - a.matches || b.bestScore - a.bestScore);

  const favorite = packBreakdown[0] ?? null;
  const bestStreak = Math.max(dailyStreak?.best ?? 0, dailyStreak?.current ?? 0);

  const badges: ProfileBadge[] = [
    {
      id: 'first_round',
      titleEn: 'First Kickoff',
      titleSw: 'Mwanzo Mwema',
      descriptionEn: 'Finish your first Touch Grass match.',
      unlocked: gamesPlayed >= 1,
      accentHex: '#2d936c',
    },
    {
      id: 'sheng_boss',
      titleEn: 'Sheng Boss',
      titleSw: 'Kiongozi wa Sheng',
      descriptionEn: 'Play a match in Sheng mode or the Sheng & Street Talk pack.',
      unlocked: shengMatches >= 1,
      accentHex: '#f26419',
    },
    {
      id: 'kitendawili_sage',
      titleEn: 'Kitendawili Sage',
      titleSw: 'Mbingwa wa Vitendawili',
      descriptionEn: 'Complete a Swahili Coast Vitendawili pack round.',
      unlocked: riddleMatches >= 1,
      accentHex: '#e09f3e',
    },
    {
      id: 'pub_champion',
      titleEn: 'Pub Champion',
      titleSw: 'Bingwa wa Pub',
      descriptionEn: 'Win a Nairobi Pub Night or Pub Bracket match.',
      unlocked: pubWins >= 1 || winsCount >= 3,
      accentHex: '#e09f3e',
    },
    {
      id: 'sports_legend',
      titleEn: 'Sports Legend',
      titleSw: 'Gwiji wa Michezo',
      descriptionEn: 'Play Kenyan Sports Classics.',
      unlocked: sportsMatches >= 1,
      accentHex: '#2d936c',
    },
    {
      id: 'nostalgia_eye',
      titleEn: 'Sharp Eye',
      titleSw: 'Jicho Kali',
      descriptionEn: 'Finish a round of Guess the Reference.',
      unlocked: tileMatches >= 1,
      accentHex: '#e09f3e',
    },
    {
      id: 'streak_keeper',
      titleEn: 'Streak Keeper',
      titleSw: 'Mlinzi wa Mfululizo',
      descriptionEn: 'Reach a 3-day Daily Solo streak.',
      unlocked: bestStreak >= 3,
      accentHex: '#f26419',
    },
    {
      id: 'sharpshooter',
      titleEn: 'Sharp Shooter',
      titleSw: 'Mpiga Shabaha',
      descriptionEn: 'Hit 80%+ accuracy across at least 10 answered questions.',
      unlocked: totalAnswered >= 10 && accuracyPct >= 80,
      accentHex: '#2d936c',
    },
  ];

  return {
    gamesPlayed,
    winsCount: clampedWins,
    winRate,
    totalCorrect,
    totalAnswered,
    accuracyPct,
    bestScore,
    favoritePackId: favorite?.packId ?? null,
    favoritePackTitle: favorite?.packTitle ?? null,
    packBreakdown,
    badges,
  };
}
