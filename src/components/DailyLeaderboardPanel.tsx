import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Flame,
  Globe,
  MapPin,
  MessageCircle,
  Pin,
  RefreshCw,
  Search,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { AvatarMark } from './AvatarMark';
import { buildDailyWhatsAppHref, type DailyAttemptResult } from '../lib/dailyChallenge';
import {
  KENYA_DIASPORA_HUBS,
  filterLeaderboardEntries,
  sortLeaderboardEntries,
  type DailyLeaderboardEntry,
  type DailyLeaderboardScope,
  type DailyLeaderboardSortBy,
  type DailyRegionGroup,
} from '../shared/leaderboard';
import { AVATAR_OPTIONS, type LanguageMix } from '../shared/types';

const TOKEN_STORAGE_KEY = 'tg_daily_lb_token_v1';
const PROFILE_STORAGE_KEY = 'tg_daily_lb_profile_v1';
const PINNED_STORAGE_KEY = 'tg_daily_lb_pinned_v1';

interface SavedLeaderboardProfile {
  displayName: string;
  avatarId: string;
  regionGroup: DailyRegionGroup;
  regionLabel: string;
  ownEntryId?: string;
  friendCode?: string;
}

function getOrCreateClientToken(): string {
  if (typeof window === 'undefined') return 'server_fallback_token';
  try {
    const existing = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,80}$/.test(existing)) {
      return existing;
    }
    const randomPart =
      typeof window.crypto?.randomUUID === 'function'
        ? window.crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    const next = `tg_${randomPart}`;
    window.localStorage.setItem(TOKEN_STORAGE_KEY, next);
    return next;
  } catch {
    return `tg_ephemeral_${Date.now().toString(36)}`;
  }
}

function loadSavedProfile(fallbackName: string, fallbackAvatar: string): SavedLeaderboardProfile {
  const defaults: SavedLeaderboardProfile = {
    displayName: fallbackName,
    avatarId: fallbackAvatar,
    regionGroup: 'kenya',
    regionLabel: 'Nairobi',
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedLeaderboardProfile>;
    const group: DailyRegionGroup = parsed.regionGroup === 'diaspora' ? 'diaspora' : 'kenya';
    return {
      displayName:
        typeof parsed.displayName === 'string' && parsed.displayName.trim()
          ? parsed.displayName.trim().slice(0, 24)
          : fallbackName,
      avatarId:
        typeof parsed.avatarId === 'string' && AVATAR_OPTIONS.some((a) => a.id === parsed.avatarId)
          ? parsed.avatarId
          : fallbackAvatar,
      regionGroup: group,
      regionLabel:
        typeof parsed.regionLabel === 'string' && parsed.regionLabel.trim()
          ? parsed.regionLabel.trim().slice(0, 40)
          : group === 'diaspora'
          ? 'London · UK'
          : 'Nairobi',
      ownEntryId: typeof parsed.ownEntryId === 'string' ? parsed.ownEntryId : undefined,
      friendCode: typeof parsed.friendCode === 'string' ? parsed.friendCode : undefined,
    };
  } catch {
    return defaults;
  }
}

function saveLeaderboardProfile(profile: SavedLeaderboardProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore private mode errors
  }
}

function loadPinnedFriendCodes(initialCode?: string | null): string[] {
  let list: string[] = [];
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(PINNED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          list = parsed
            .filter((item): item is string => typeof item === 'string')
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean);
        }
      }
    } catch {
      list = [];
    }
  }
  const normalizedInitial = initialCode?.trim().toUpperCase();
  if (normalizedInitial && /^TG-[A-Z0-9]{4}$/.test(normalizedInitial) && !list.includes(normalizedInitial)) {
    list = [normalizedInitial, ...list];
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(list));
      } catch {
        // Ignore
      }
    }
  }
  return list;
}

function savePinnedFriendCodes(codes: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(codes));
  } catch {
    // Ignore
  }
}

interface DailyLeaderboardPanelProps {
  lang: LanguageMix;
  todayKey: string;
  currentStreak: number;
  bestStreak: number;
  totalDaysPlayed: number;
  savedToday: DailyAttemptResult | null;
  defaultDisplayName?: string;
  defaultAvatarId?: string;
  initialFriendCode?: string | null;
  onPlayTodayDaily: () => void;
}

export function DailyLeaderboardPanel({
  lang,
  todayKey,
  currentStreak,
  bestStreak,
  totalDaysPlayed,
  savedToday,
  defaultDisplayName = '',
  defaultAvatarId = 'simba',
  initialFriendCode,
  onPlayTodayDaily,
}: DailyLeaderboardPanelProps) {
  const isSwahili = lang === 'swahili';
  const clientToken = useMemo(() => getOrCreateClientToken(), []);

  const initialProfile = useMemo(
    () => loadSavedProfile(defaultDisplayName.slice(0, 24), defaultAvatarId),
    [defaultDisplayName, defaultAvatarId]
  );

  const [displayName, setDisplayName] = useState(initialProfile.displayName);
  const [avatarId, setAvatarId] = useState(initialProfile.avatarId);
  const [regionGroup, setRegionGroup] = useState<DailyRegionGroup>(initialProfile.regionGroup);
  const [regionLabel, setRegionLabel] = useState(initialProfile.regionLabel);
  const [ownEntryId, setOwnEntryId] = useState<string | undefined>(initialProfile.ownEntryId);
  const [myFriendCode, setMyFriendCode] = useState<string | undefined>(initialProfile.friendCode);

  const [entries, setEntries] = useState<DailyLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [scope, setScope] = useState<DailyLeaderboardScope>(() =>
    initialFriendCode ? 'friends' : 'all'
  );
  const [sortBy, setSortBy] = useState<DailyLeaderboardSortBy>('streak');
  const [searchQuery, setSearchQuery] = useState('');
  const [friendInput, setFriendInput] = useState('');
  const [pinnedCodes, setPinnedCodes] = useState<string[]>(() =>
    loadPinnedFriendCodes(initialFriendCode)
  );
  const [copiedLink, setCopiedLink] = useState(false);

  // Sync displayName if user signs in later and hasn't typed a custom name yet
  useEffect(() => {
    if (!displayName && defaultDisplayName) {
      setDisplayName(defaultDisplayName.slice(0, 24));
    }
  }, [defaultDisplayName, displayName]);

  const hubsForGroup = useMemo(
    () => KENYA_DIASPORA_HUBS.filter((h) => h.group === regionGroup),
    [regionGroup]
  );

  const handleChangeRegionGroup = (group: DailyRegionGroup) => {
    setRegionGroup(group);
    const matchesCurrent = KENYA_DIASPORA_HUBS.some(
      (h) => h.group === group && h.label === regionLabel
    );
    if (!matchesCurrent) {
      setRegionLabel(group === 'diaspora' ? 'London · UK' : 'Nairobi');
    }
  };

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/daily-leaderboard?today=${encodeURIComponent(todayKey)}`);
      if (!res.ok) throw new Error('Failed to load leaderboard');
      const data = (await res.json()) as { entries?: DailyLeaderboardEntry[] };
      if (Array.isArray(data.entries)) {
        setEntries(data.entries);
      }
      setErrorMsg(null);
    } catch {
      setErrorMsg(
        isSwahili
          ? 'Imeshindwa kupakia orodha ya kimataifa. Jaribu tena.'
          : 'Could not load global standings right now. Try refreshing.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchLeaderboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayKey]);

  const handlePostScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!savedToday) {
      setErrorMsg(
        isSwahili
          ? 'Kamilisha Changamoto ya Leo kwanza kabla ya kutuma alama.'
          : 'Complete today’s Daily Challenge first before posting your streak.'
      );
      return;
    }

    const cleanName = displayName.trim().slice(0, 24);
    if (cleanName.length < 2) {
      setErrorMsg(
        isSwahili
          ? 'Weka jina la angalau herufi 2.'
          : 'Enter a display name of at least 2 characters.'
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/daily-leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientToken,
          displayName: cleanName,
          avatarId,
          regionGroup,
          regionLabel,
          currentStreak,
          bestStreak,
          totalDaysPlayed: Math.max(1, totalDaysPlayed),
          lastCompletedDate: savedToday.dateKey,
          lastScore: savedToday.score,
          lastCorrectCount: savedToday.correctCount,
          lastTotalQuestions: savedToday.totalQuestions,
        }),
      });
      const data = (await res.json()) as {
        entry?: DailyLeaderboardEntry;
        entries?: DailyLeaderboardEntry[];
        error?: string;
      };
      if (!res.ok || !data.entry) {
        setErrorMsg(data.error || 'Could not update leaderboard.');
        return;
      }

      if (Array.isArray(data.entries)) {
        setEntries(data.entries);
      }
      setOwnEntryId(data.entry.id);
      setMyFriendCode(data.entry.friendCode);
      saveLeaderboardProfile({
        displayName: cleanName,
        avatarId,
        regionGroup,
        regionLabel,
        ownEntryId: data.entry.id,
        friendCode: data.entry.friendCode,
      });
      setStatusMsg(
        isSwahili
          ? `Alama imesawazishwa! Nambari yako ya rafiki ni ${data.entry.friendCode}.`
          : `Synced to global standings! Your Friend Code is ${data.entry.friendCode}.`
      );
    } catch {
      setErrorMsg(
        isSwahili
          ? 'Mtandao umekatika wakati wa kuhifadhi alama.'
          : 'Network error while syncing your streak.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const togglePinFriend = (code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;
    setPinnedCodes((prev) => {
      const exists = prev.includes(normalized);
      const next = exists ? prev.filter((c) => c !== normalized) : [normalized, ...prev];
      savePinnedFriendCodes(next);
      return next;
    });
  };

  const handlePinFromInput = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = friendInput.trim().toUpperCase();
    if (!cleaned) return;
    if (!pinnedCodes.includes(cleaned)) {
      const next = [cleaned, ...pinnedCodes];
      setPinnedCodes(next);
      savePinnedFriendCodes(next);
    }
    setFriendInput('');
    setScope('friends');
  };

  const compareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const base = `${window.location.origin}/?daily=1&tab=leaderboard`;
    return myFriendCode ? `${base}&friend=${encodeURIComponent(myFriendCode)}` : base;
  }, [myFriendCode]);

  const compareWhatsAppMessage = useMemo(() => {
    const streakLine = isSwahili
      ? `Mfululizo wangu wa Touch Grass Daily ni siku ${currentStreak} (${
          savedToday ? `${savedToday.correctCount}/${savedToday.totalQuestions}, alama ${savedToday.score}` : 'bado leo'
        }) kutoka ${regionLabel}.`
      : `My Touch Grass Daily streak is ${currentStreak} ${
          currentStreak === 1 ? 'day' : 'days'
        }${
          savedToday
            ? ` (${savedToday.correctCount}/${savedToday.totalQuestions}, ${savedToday.score} pts today)`
            : ''
        } from ${regionLabel}!`;

    const codeLine = myFriendCode
      ? isSwahili
        ? `Nambari yangu ya rafiki: ${myFriendCode}`
        : `Pin my Friend Code: ${myFriendCode}`
      : '';

    return [
      streakLine,
      codeLine,
      isSwahili ? `Linganisha alama hapa: ${compareUrl}` : `Compare our streaks here: ${compareUrl}`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [compareUrl, currentStreak, isSwahili, myFriendCode, regionLabel, savedToday]);

  const handleCopyCompareLink = async () => {
    if (!compareUrl) return;
    try {
      await navigator.clipboard.writeText(compareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const counts = useMemo(() => {
    let kenya = 0;
    let diaspora = 0;
    for (const entry of entries) {
      if (entry.regionGroup === 'diaspora') diaspora += 1;
      else kenya += 1;
    }
    const pinnedSet = new Set(pinnedCodes);
    const friends = entries.filter(
      (e) => (ownEntryId && e.id === ownEntryId) || pinnedSet.has(e.friendCode.toUpperCase())
    ).length;
    return { all: entries.length, kenya, diaspora, friends };
  }, [entries, ownEntryId, pinnedCodes]);

  const visibleEntries = useMemo(() => {
    const filtered = filterLeaderboardEntries(entries, {
      scope,
      searchQuery,
      pinnedFriendCodes: pinnedCodes,
      ownEntryId,
    });
    return sortLeaderboardEntries(filtered, sortBy, todayKey);
  }, [entries, ownEntryId, pinnedCodes, scope, searchQuery, sortBy, todayKey]);

  const ownRankIndex = useMemo(
    () => (ownEntryId ? visibleEntries.findIndex((e) => e.id === ownEntryId) : -1),
    [ownEntryId, visibleEntries]
  );

  return (
    <section className="space-y-6">
      {/* Sync Your Score & Region Card */}
      <form
        onSubmit={handlePostScore}
        className="bg-[#201d1a] border border-[#f6f2ea]/12 rounded-2xl p-6 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#e09f3e]">
              <Globe className="w-4 h-4" />
              <span>
                {isSwahili
                  ? 'Kenya na Diaspora · Orodha ya Kila Siku'
                  : 'Kenya & Diaspora · Global Daily Standings'}
              </span>
            </div>
            <h2 className="text-xl font-bold font-display text-[#f6f2ea]">
              {isSwahili
                ? 'Tuma Mfululizo Wako na Linganisha na Marafiki'
                : 'Sync Your Streak & Compare With Friends Worldwide'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm bg-[#13110f] border border-[#f6f2ea]/10 rounded-xl px-4 py-2.5">
            <div>
              <span className="text-xs text-[#a89f91] block">
                {isSwahili ? 'Mfululizo' : 'Streak'}
              </span>
              <span className="font-mono-tabular font-bold text-[#f26419]">
                {currentStreak}d
              </span>
            </div>
            <span className="text-[#f6f2ea]/15" aria-hidden="true">|</span>
            <div>
              <span className="text-xs text-[#a89f91] block">
                {isSwahili ? 'Bora' : 'Best'}
              </span>
              <span className="font-mono-tabular font-bold text-[#e09f3e]">{bestStreak}d</span>
            </div>
            <span className="text-[#f6f2ea]/15" aria-hidden="true">|</span>
            <div>
              <span className="text-xs text-[#a89f91] block">
                {isSwahili ? 'Leo' : 'Today'}
              </span>
              <span className="font-mono-tabular font-bold text-[#2d936c]">
                {savedToday ? `${savedToday.score} pts` : isSwahili ? 'Bado' : 'Not yet'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="lb-display-name" className="text-xs font-semibold text-[#a89f91] block">
              {isSwahili ? 'Jina Lako' : 'Display Name'}
            </label>
            <input
              id="lb-display-name"
              type="text"
              maxLength={24}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={isSwahili ? 'Mfano: Wanjiku Nairobi' : 'e.g. Wanjiku · Westlands'}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] placeholder:text-[#a89f91]/50 focus:outline-none focus:border-[#e09f3e]"
            />
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <span className="text-xs font-semibold text-[#a89f91] block">
              {isSwahili ? 'Mahali Unapochezea' : 'Kenya or Diaspora'}
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#13110f] border border-[#f6f2ea]/15 rounded-xl">
              <button
                type="button"
                onClick={() => handleChangeRegionGroup('kenya')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  regionGroup === 'kenya'
                    ? 'bg-[#2d936c] text-[#f6f2ea]'
                    : 'text-[#a89f91] hover:text-[#f6f2ea]'
                }`}
              >
                🇰🇪 Kenya
              </button>
              <button
                type="button"
                onClick={() => handleChangeRegionGroup('diaspora')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  regionGroup === 'diaspora'
                    ? 'bg-[#e09f3e] text-[#13110f]'
                    : 'text-[#a89f91] hover:text-[#f6f2ea]'
                }`}
              >
                🌍 Diaspora
              </button>
            </div>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="lb-region-hub" className="text-xs font-semibold text-[#a89f91] block">
              {regionGroup === 'kenya'
                ? isSwahili
                  ? 'Kaunti au Jiji'
                  : 'County / City'
                : isSwahili
                ? 'Mji au Eneo la Diaspora'
                : 'Diaspora Hub'}
            </label>
            <select
              id="lb-region-hub"
              value={regionLabel}
              onChange={(e) => setRegionLabel(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
            >
              {hubsForGroup.map((hub) => (
                <option key={hub.label} value={hub.label}>
                  {hub.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Avatar Picker + Submit CTA */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2 border-t border-[#f6f2ea]/10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#a89f91] mr-1">
              {isSwahili ? 'Alama:' : 'Emblem:'}
            </span>
            {AVATAR_OPTIONS.map((av) => {
              const selected = avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatarId(av.id)}
                  title={av.label}
                  aria-label={`Select ${av.label} emblem`}
                  className={`p-1 rounded-xl border transition-all ${
                    selected
                      ? 'border-[#e09f3e] bg-[#e09f3e]/15 scale-105'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <AvatarMark avatarId={av.id} size={32} />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!savedToday && (
              <button
                type="button"
                onClick={onPlayTodayDaily}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#13110f] border border-[#e09f3e]/50 text-xs font-semibold text-[#e09f3e] hover:bg-[#e09f3e]/10 transition-colors whitespace-nowrap"
              >
                {isSwahili ? 'Cheza Swali la Leo Kwanza' : 'Play Today’s Daily First'}
              </button>
            )}
            <button
              type="submit"
              disabled={submitting || !savedToday}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#e09f3e] text-[#13110f] text-sm font-bold hover:bg-[#ebb156] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              {submitting
                ? isSwahili
                  ? 'Inatuma...'
                  : 'Syncing...'
                : ownEntryId
                ? isSwahili
                  ? 'Sasisha Alama Yangu'
                  : 'Update My Standing'
                : isSwahili
                ? 'Tuma Kwenye Orodha'
                : 'Post to Global Board'}
            </button>
          </div>
        </div>

        {/* Friend Code & WhatsApp Compare Bar */}
        {myFriendCode && (
          <div className="bg-[#13110f] border border-[#2d936c]/35 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs text-[#2d936c] font-semibold">
                {isSwahili
                  ? 'Nambari Yako ya Kulinganisha na Marafiki'
                  : 'Your Friend Compare Code'}
              </p>
              <p className="text-sm text-[#f6f2ea]">
                <span className="font-mono-tabular font-bold text-[#e09f3e] text-base mr-2">
                  {myFriendCode}
                </span>
                <span className="text-xs text-[#a89f91]">
                  {isSwahili
                    ? 'Watume marafiki wa Kenya au Diaspora wakubandike.'
                    : 'Send this code or link to friends in Kenya or the diaspora.'}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyCompareLink}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#f6f2ea] hover:border-[#e09f3e]/60 flex items-center gap-1.5 whitespace-nowrap"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#2d936c]" />
                    {isSwahili ? 'Kiungo Kimenakiliwa!' : 'Link Copied!'}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#e09f3e]" />
                    {isSwahili ? 'Nakili Kiungo' : 'Copy Compare Link'}
                  </>
                )}
              </button>
              <a
                href={buildDailyWhatsAppHref(compareWhatsAppMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#2d936c] text-[#f6f2ea] text-xs font-semibold hover:bg-[#36a87d] flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {isSwahili ? 'Alika Kwenye WhatsApp' : 'Challenge on WhatsApp'}
              </a>
            </div>
          </div>
        )}

        {errorMsg && <p className="text-xs font-medium text-[#f26419]">{errorMsg}</p>}
        {statusMsg && <p className="text-xs font-medium text-[#2d936c]">{statusMsg}</p>}
      </form>

      {/* Filter, Pin Friend & Sort Controls */}
      <div className="bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Regional Scope Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#13110f] rounded-xl">
            {(
              [
                { id: 'all', label: isSwahili ? `Wote (${counts.all})` : `All Global (${counts.all})` },
                { id: 'kenya', label: `🇰🇪 Kenya (${counts.kenya})` },
                { id: 'diaspora', label: `🌍 Diaspora (${counts.diaspora})` },
                {
                  id: 'friends',
                  label: isSwahili
                    ? `Marafiki (${counts.friends})`
                    : `Friends (${counts.friends})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  scope === tab.id
                    ? 'bg-[#e09f3e] text-[#13110f]'
                    : 'text-[#a89f91] hover:text-[#f6f2ea]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sort By & Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#a89f91]">
              {isSwahili ? 'Panga kwa:' : 'Rank by:'}
            </span>
            {(
              [
                { id: 'streak', label: isSwahili ? 'Mfululizo' : 'Day Streak' },
                { id: 'today_score', label: isSwahili ? 'Alama za Leo' : 'Today’s Score' },
                { id: 'best_streak', label: isSwahili ? 'Rekodi Bora' : 'Best Streak' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSortBy(s.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  sortBy === s.id
                    ? 'bg-[#2a2622] text-[#e09f3e] border border-[#e09f3e]/40'
                    : 'bg-[#13110f] text-[#a89f91] hover:text-[#f6f2ea]'
                }`}
              >
                {s.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void fetchLeaderboard()}
              title={isSwahili ? 'Sasisha orodha' : 'Refresh standings'}
              aria-label="Refresh standings"
              className="min-h-[36px] min-w-[36px] px-2.5 rounded-lg bg-[#13110f] border border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#f6f2ea] flex items-center justify-center"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search & Pin Friend Code Row */}
        <div className="grid md:grid-cols-12 gap-3">
          <div className="md:col-span-7 relative">
            <Search className="w-4 h-4 text-[#a89f91] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isSwahili
                  ? 'Tafuta mchezaji, mji (mfano Nairobi, London), au TG-code...'
                  : 'Filter by player name, city (Nairobi, London, Texas), or TG code...'
              }
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] placeholder:text-[#a89f91]/50 focus:outline-none focus:border-[#e09f3e]"
            />
          </div>

          <form onSubmit={handlePinFromInput} className="md:col-span-5 flex gap-2">
            <input
              type="text"
              maxLength={12}
              value={friendInput}
              onChange={(e) => setFriendInput(e.target.value.toUpperCase())}
              placeholder={isSwahili ? 'Bandika nambari e.g. TG-A4K9' : 'Pin Friend Code (e.g. TG-A4K9)'}
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm font-mono-tabular text-[#f6f2ea] placeholder:text-[#a89f91]/50 focus:outline-none focus:border-[#e09f3e]"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-[#13110f] border border-[#e09f3e]/50 text-xs font-semibold text-[#e09f3e] hover:bg-[#e09f3e]/10 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {isSwahili ? 'Bandika' : 'Pin'}
            </button>
          </form>
        </div>

        {initialFriendCode && (
          <p className="text-xs text-[#2d936c]">
            {isSwahili
              ? `Unalinganisha na nambari ya rafiki ${initialFriendCode.toUpperCase()}.`
              : `Comparing directly with friend code ${initialFriendCode.toUpperCase()}.`}
          </p>
        )}
      </div>

      {/* Standings List */}
      {loading && entries.length === 0 ? (
        <div className="bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-10 text-center text-sm text-[#a89f91]">
          {isSwahili ? 'Inapakia orodha ya kimataifa...' : 'Loading global standings...'}
        </div>
      ) : visibleEntries.length === 0 ? (
        <div className="bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-10 text-center space-y-3">
          <Users className="w-8 h-8 text-[#e09f3e] mx-auto" />
          <h3 className="text-base font-bold font-display text-[#f6f2ea]">
            {scope === 'friends'
              ? isSwahili
                ? 'Hakuna marafiki waliobandikwa bado'
                : 'No pinned friends on this view yet'
              : isSwahili
              ? 'Bado hakuna alama zilizotumwa hapa'
              : 'No daily scores posted in this view yet'}
          </h3>
          <p className="text-xs text-[#a89f91] max-w-md mx-auto leading-relaxed">
            {scope === 'friends'
              ? isSwahili
                ? 'Bandika nambari ya rafiki (kama TG-A4K9) hapo juu au tuma alama yako kwanza kisha alika marafiki wa Kenya na Diaspora.'
                : 'Pin a friend’s TG code above, or post your own daily streak first and share your compare link to WhatsApp.'
              : isSwahili
              ? 'Kuwa wa kwanza kuweka rekodi ya Kenya au Diaspora leo!'
              : 'Be the first player in Kenya or the diaspora to post today’s Daily Challenge streak!'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {ownRankIndex >= 0 && (
            <p className="text-xs text-[#a89f91] px-1">
              {isSwahili
                ? `Nafasi yako katika orodha hii: #${ownRankIndex + 1} kati ya ${visibleEntries.length}`
                : `Your rank in this view: #${ownRankIndex + 1} of ${visibleEntries.length}`}
            </p>
          )}

          {visibleEntries.map((entry, idx) => {
            const rank = idx + 1;
            const isSelf = Boolean(ownEntryId && entry.id === ownEntryId);
            const isPinned = pinnedCodes.includes(entry.friendCode.toUpperCase());
            const playedToday = entry.lastCompletedDate === todayKey;

            const rankColor =
              rank === 1
                ? 'text-[#e09f3e]'
                : rank === 2
                ? 'text-[#f6f2ea]'
                : rank === 3
                ? 'text-[#f26419]'
                : 'text-[#a89f91]';

            return (
              <div
                key={entry.id}
                className={`bg-[#201d1a] border rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isSelf
                    ? 'border-[#e09f3e]/65'
                    : isPinned
                    ? 'border-[#2d936c]/45'
                    : 'border-[#f6f2ea]/10'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className={`font-mono-tabular font-extrabold text-lg w-8 shrink-0 ${rankColor}`}>
                    #{rank}
                  </span>
                  <AvatarMark avatarId={entry.avatarId} size={40} />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm sm:text-base text-[#f6f2ea] truncate">
                        {entry.displayName}
                      </span>
                      {isSelf && (
                        <span className="text-xs font-semibold text-[#e09f3e]">
                          {isSwahili ? '(Wewe)' : '(You)'}
                        </span>
                      )}
                      {!isSelf && isPinned && (
                        <span className="text-xs font-semibold text-[#2d936c]">
                          {isSwahili ? '· Rafiki' : '· Friend'}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#a89f91]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#e09f3e]" />
                        {entry.regionGroup === 'diaspora' ? '🌍 Diaspora' : '🇰🇪 Kenya'} ·{' '}
                        {entry.regionLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{entry.friendCode}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4 sm:gap-5 shrink-0">
                  <div className="flex items-center gap-4 text-xs sm:text-sm">
                    <div className="text-right">
                      <span className="text-[11px] text-[#a89f91] block">
                        {playedToday
                          ? isSwahili
                            ? 'Alama Leo'
                            : 'Today'
                          : entry.lastCompletedDate}
                      </span>
                      <span
                        className={`font-mono-tabular font-bold ${
                          playedToday ? 'text-[#2d936c]' : 'text-[#a89f91]'
                        }`}
                      >
                        {entry.lastScore.toLocaleString()} pts ({entry.lastCorrectCount}/
                        {entry.lastTotalQuestions})
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-[#a89f91] block">
                        {isSwahili ? 'Mfululizo' : 'Streak'}
                      </span>
                      <span className="font-mono-tabular font-bold text-[#f26419] inline-flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5" />
                        {entry.currentStreak}d
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-[#a89f91] block">
                        {isSwahili ? 'Bora' : 'Best'}
                      </span>
                      <span className="font-mono-tabular font-bold text-[#e09f3e] inline-flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5" />
                        {entry.bestStreak}d
                      </span>
                    </div>
                  </div>

                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => togglePinFriend(entry.friendCode)}
                      className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        isPinned
                          ? 'bg-[#2d936c]/20 border-[#2d936c]/60 text-[#2d936c]'
                          : 'bg-[#13110f] border-[#f6f2ea]/15 text-[#a89f91] hover:text-[#f6f2ea] hover:border-[#e09f3e]/60'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                      {isPinned
                        ? isSwahili
                          ? 'Umebandikwa'
                          : 'Pinned'
                        : isSwahili
                        ? 'Bandika'
                        : 'Pin'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
