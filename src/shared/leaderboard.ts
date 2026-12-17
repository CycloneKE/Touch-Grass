export type DailyRegionGroup = 'kenya' | 'diaspora';

export type DailyLeaderboardSortBy = 'streak' | 'today_score' | 'best_streak';

export type DailyLeaderboardScope = 'all' | 'kenya' | 'diaspora' | 'friends';

export interface DailyHubOption {
  label: string;
  group: DailyRegionGroup;
}

export const KENYA_DIASPORA_HUBS: readonly DailyHubOption[] = [
  // Kenya Counties & Major Cities
  { label: 'Nairobi', group: 'kenya' },
  { label: 'Mombasa', group: 'kenya' },
  { label: 'Kisumu', group: 'kenya' },
  { label: 'Nakuru', group: 'kenya' },
  { label: 'Eldoret', group: 'kenya' },
  { label: 'Kiambu', group: 'kenya' },
  { label: 'Machakos', group: 'kenya' },
  { label: 'Nyeri', group: 'kenya' },
  { label: 'Kilifi', group: 'kenya' },
  { label: 'Kisii', group: 'kenya' },
  { label: 'Kajiado', group: 'kenya' },
  { label: 'Kakamega', group: 'kenya' },
  { label: 'Kenya · Other', group: 'kenya' },
  // Kenyan Diaspora Hubs
  { label: 'London · UK', group: 'diaspora' },
  { label: 'USA · East Coast', group: 'diaspora' },
  { label: 'USA · Texas / South', group: 'diaspora' },
  { label: 'USA · West Coast', group: 'diaspora' },
  { label: 'USA · Midwest', group: 'diaspora' },
  { label: 'Toronto / Canada', group: 'diaspora' },
  { label: 'Dubai / UAE', group: 'diaspora' },
  { label: 'Doha / Gulf', group: 'diaspora' },
  { label: 'Sydney / Australia', group: 'diaspora' },
  { label: 'Germany / Europe', group: 'diaspora' },
  { label: 'Diaspora · Other', group: 'diaspora' },
] as const;

export interface DailyLeaderboardEntry {
  id: string;
  friendCode: string;
  displayName: string;
  avatarId: string;
  regionGroup: DailyRegionGroup;
  regionLabel: string;
  currentStreak: number;
  bestStreak: number;
  totalDaysPlayed: number;
  lastCompletedDate: string;
  lastScore: number;
  lastCorrectCount: number;
  lastTotalQuestions: number;
  updatedAt: number;
}

export function normalizeRegionGroup(raw: unknown, regionLabel?: string): DailyRegionGroup {
  if (raw === 'kenya' || raw === 'diaspora') return raw;
  if (regionLabel) {
    const matched = KENYA_DIASPORA_HUBS.find(
      (h) => h.label.toLowerCase() === regionLabel.trim().toLowerCase()
    );
    if (matched) return matched.group;
  }
  return 'kenya';
}

export function normalizeRegionLabel(raw: unknown, group: DailyRegionGroup): string {
  const cleaned = typeof raw === 'string' ? raw.trim().slice(0, 40) : '';
  if (!cleaned) {
    return group === 'diaspora' ? 'Diaspora · Other' : 'Nairobi';
  }
  return cleaned;
}

export function buildFriendCode(ownerSeed: string): string {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < ownerSeed.length; i++) {
    hash ^= ownerSeed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'TG-';
  let n = hash >>> 0;
  for (let i = 0; i < 4; i++) {
    code += alphabet[n % alphabet.length];
    n = Math.floor(n / alphabet.length) || ((hash >>> (i + 3)) + i * 7);
  }
  return code;
}

export function sortLeaderboardEntries(
  entries: readonly DailyLeaderboardEntry[],
  sortBy: DailyLeaderboardSortBy,
  todayKey: string
): DailyLeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    const aPlayedToday = a.lastCompletedDate === todayKey ? 1 : 0;
    const bPlayedToday = b.lastCompletedDate === todayKey ? 1 : 0;

    if (sortBy === 'today_score') {
      if (aPlayedToday !== bPlayedToday) return bPlayedToday - aPlayedToday;
      if (a.lastScore !== b.lastScore) return b.lastScore - a.lastScore;
      if (a.currentStreak !== b.currentStreak) return b.currentStreak - a.currentStreak;
      return b.bestStreak - a.bestStreak || b.updatedAt - a.updatedAt;
    }

    if (sortBy === 'best_streak') {
      if (a.bestStreak !== b.bestStreak) return b.bestStreak - a.bestStreak;
      if (a.currentStreak !== b.currentStreak) return b.currentStreak - a.currentStreak;
      return b.lastScore - a.lastScore || b.updatedAt - a.updatedAt;
    }

    // Default: 'streak'
    if (a.currentStreak !== b.currentStreak) return b.currentStreak - a.currentStreak;
    if (aPlayedToday !== bPlayedToday) return bPlayedToday - aPlayedToday;
    if (a.lastScore !== b.lastScore) return b.lastScore - a.lastScore;
    return b.bestStreak - a.bestStreak || b.updatedAt - a.updatedAt;
  });
}

export function filterLeaderboardEntries(
  entries: readonly DailyLeaderboardEntry[],
  opts: {
    scope: DailyLeaderboardScope;
    searchQuery?: string;
    pinnedFriendCodes?: readonly string[];
    ownEntryId?: string | null;
  }
): DailyLeaderboardEntry[] {
  const pinnedSet = new Set(
    (opts.pinnedFriendCodes ?? []).map((c) => c.trim().toUpperCase()).filter(Boolean)
  );
  const query = (opts.searchQuery ?? '').trim().toLowerCase();

  return entries.filter((entry) => {
    if (opts.scope === 'kenya' && entry.regionGroup !== 'kenya') return false;
    if (opts.scope === 'diaspora' && entry.regionGroup !== 'diaspora') return false;
    if (opts.scope === 'friends') {
      const isSelf = Boolean(opts.ownEntryId && entry.id === opts.ownEntryId);
      const isPinned = pinnedSet.has(entry.friendCode.toUpperCase());
      if (!isSelf && !isPinned) return false;
    }
    if (!query) return true;
    return (
      entry.displayName.toLowerCase().includes(query) ||
      entry.regionLabel.toLowerCase().includes(query) ||
      entry.friendCode.toLowerCase().includes(query)
    );
  });
}
