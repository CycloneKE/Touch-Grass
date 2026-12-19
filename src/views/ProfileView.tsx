import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Cloud,
  Flame,
  HardDrive,
  History,
  LogIn,
  Trash2,
  Trophy,
  WifiOff,
} from 'lucide-react';
import { AvatarMark } from '../components/AvatarMark';
import { BrandLogo } from '../components/BrandMark';
import { useAuth } from '../lib/authContext';
import { getEffectiveStreak, getLocalDateKey, loadDailyStorage } from '../lib/dailyChallenge';
import { loadUserMatchHistory } from '../lib/firebase';
import {
  computeProfileStats,
  formatMatchModeLabel,
  loadLocalMatchHistory,
  type MatchRecordView,
} from '../lib/matchHistory';
import {
  formatBytesCompact,
  getAllCachedPackSummaries,
  removeCachedPack,
  type CachedPackSummary,
} from '../lib/offlinePackCache';
import { getCuratedPackMeta } from '../shared/curatedPacks';

interface ProfileViewProps {
  onExitHome: () => void;
  onOpenDailyChallenge: () => void;
}

export function ProfileView({ onExitHome, onOpenDailyChallenge }: ProfileViewProps) {
  const { activeUser, firebaseUser, openAuthModal } = useAuth();
  const [matches, setMatches] = useState<MatchRecordView[]>(() => loadLocalMatchHistory());
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cachedPacks, setCachedPacks] = useState<CachedPackSummary[]>(() =>
    getAllCachedPackSummaries()
  );

  const dailyStreak = useMemo(() => {
    const s = loadDailyStorage();
    return {
      current: getEffectiveStreak(s, getLocalDateKey()),
      best: s.bestStreak,
    };
  }, []);

  const refreshHistory = useCallback(async () => {
    const localList = loadLocalMatchHistory();
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setMatches(localList);
      return;
    }

    setLoadingCloud(true);
    setCloudError(null);
    try {
      const cloudList = await loadUserMatchHistory(firebaseUser.uid, 50);
      const merged = new Map<string, MatchRecordView>();
      for (const item of localList) merged.set(item.id, item);
      for (const item of cloudList) merged.set(item.id, item);
      const sorted = Array.from(merged.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
      setMatches(sorted.slice(0, 50));
    } catch {
      setCloudError('Showing matches saved on this device while cloud history reconnects.');
      setMatches(localList);
    } finally {
      setLoadingCloud(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  const stats = useMemo(
    () =>
      computeProfileStats(
        matches,
        activeUser
          ? { gamesPlayed: activeUser.gamesPlayed, winsCount: activeUser.winsCount }
          : undefined,
        dailyStreak
      ),
    [matches, activeUser, dailyStreak]
  );

  const totalCachedBytes = useMemo(
    () => cachedPacks.reduce((sum, entry) => sum + entry.byteSize, 0),
    [cachedPacks]
  );

  const unlockedBadgeCount = stats.badges.filter((b) => b.unlocked).length;

  const displayName =
    activeUser?.displayName ||
    (typeof window !== 'undefined' ? window.localStorage.getItem('tg_nickname') : null) ||
    'Guest Player';
  const avatarId =
    activeUser?.avatarId ||
    (typeof window !== 'undefined' ? window.localStorage.getItem('tg_avatar') : null) ||
    'simba';

  const handleRemoveCachedPack = (packId: CachedPackSummary['packId']) => {
    removeCachedPack(packId);
    setCachedPacks(getAllCachedPackSummaries());
  };

  return (
    <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] flex flex-col">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 px-6 py-5 border-b border-[#f6f2ea]/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitHome}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-xs font-semibold text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Home
          </button>
          <BrandLogo size="sm" />
        </div>

        <button
          type="button"
          onClick={openAuthModal}
          className="min-h-[44px] px-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#f6f2ea] hover:border-[#e09f3e]/60 flex items-center gap-2 cursor-pointer"
        >
          {activeUser ? (
            <>
              <Cloud className="w-4 h-4 text-[#2d936c]" />
              <span>Account</span>
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4 text-[#e09f3e]" />
              <span>Sign in to sync</span>
            </>
          )}
        </button>
      </header>

      <main className="max-w-5xl w-full mx-auto px-6 py-10 space-y-10 flex-1">
        {/* Player Identity Header */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-8 border-b border-[#f6f2ea]/10">
          <div className="flex items-center gap-4">
            <div className="p-2 rounded-2xl bg-[#201d1a] border border-[#e09f3e]/35">
              <AvatarMark avatarId={avatarId} size={56} />
            </div>
            <div className="space-y-1">
              <h1 className="text-3xl font-bold font-display text-[#f6f2ea]">{displayName}</h1>
              <p className="text-sm text-[#a89f91]">
                {activeUser
                  ? `Connected via ${activeUser.providerLabel}${activeUser.canSyncCloudProfile ? ' · Cloud history active' : ' · Local history'}`
                  : 'Playing as guest · Matches are saved on this browser'}
              </p>
              {stats.favoritePackTitle && (
                <p className="text-xs text-[#e09f3e] font-medium">
                  Favorite pack: {stats.favoritePackTitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenDailyChallenge}
              className="min-h-[44px] px-4 rounded-xl bg-[#e09f3e] text-[#13110f] text-sm font-semibold hover:bg-[#ebb156] flex items-center gap-2 cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              Play Daily Solo
            </button>
          </div>
        </section>

        {/* KPI Summary Grid */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1">
            <p className="text-xs text-[#a89f91]">Matches</p>
            <p className="text-3xl font-bold font-mono-tabular text-[#f6f2ea]">
              {stats.gamesPlayed}
            </p>
            <p className="text-xs text-[#a89f91]">{stats.winsCount} wins</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1">
            <p className="text-xs text-[#a89f91]">Win Rate</p>
            <p className="text-3xl font-bold font-mono-tabular text-[#2d936c]">
              {stats.winRate}%
            </p>
            <p className="text-xs text-[#a89f91]">Top finish share</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1">
            <p className="text-xs text-[#a89f91]">Accuracy</p>
            <p className="text-3xl font-bold font-mono-tabular text-[#e09f3e]">
              {stats.accuracyPct}%
            </p>
            <p className="text-xs text-[#a89f91]">
              {stats.totalCorrect}/{stats.totalAnswered} right
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1">
            <p className="text-xs text-[#a89f91]">Best Score</p>
            <p className="text-3xl font-bold font-mono-tabular text-[#f6f2ea]">
              {stats.bestScore}
            </p>
            <p className="text-xs text-[#a89f91]">Single match peak</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1 col-span-2 lg:col-span-1">
            <p className="text-xs text-[#a89f91]">Daily Streak</p>
            <p className="text-3xl font-bold font-mono-tabular text-[#f26419]">
              {dailyStreak.current}d
            </p>
            <p className="text-xs text-[#a89f91]">Best {dailyStreak.best}d</p>
          </div>
        </section>

        {/* Badges */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#e09f3e]" />
              <h2 className="text-xl font-bold font-display">Earned Badges</h2>
            </div>
            <span className="text-xs font-mono-tabular text-[#a89f91]">
              {unlockedBadgeCount} / {stats.badges.length} unlocked
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {stats.badges.map((badge) => (
              <div
                key={badge.id}
                className={`p-4 rounded-2xl border space-y-1.5 transition-colors ${
                  badge.unlocked
                    ? 'bg-[#201d1a] border-[#e09f3e]/45'
                    : 'bg-[#191613] border-[#f6f2ea]/8 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#f6f2ea]">{badge.titleEn}</span>
                  {badge.unlocked && (
                    <CheckCircle2
                      className="w-4 h-4 shrink-0"
                      style={{ color: badge.accentHex }}
                    />
                  )}
                </div>
                <p className="text-[11px] text-[#e09f3e]">{badge.titleSw}</p>
                <p className="text-xs text-[#a89f91] leading-relaxed">{badge.descriptionEn}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pack Breakdown + Offline Packs */}
        <section className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#e09f3e]" />
              <h2 className="text-lg font-bold font-display">Pack Performance</h2>
            </div>

            {stats.packBreakdown.length === 0 ? (
              <p className="text-sm text-[#a89f91]">
                Complete a match in Daily Solo, Pass &amp; Play, Friend Duel, or Tile Reveal to see
                your pack stats here.
              </p>
            ) : (
              <div className="space-y-4">
                {stats.packBreakdown.map((row) => (
                  <div key={row.packId} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-semibold text-[#f6f2ea] truncate">{row.packTitle}</span>
                      <span className="text-xs font-mono-tabular text-[#a89f91] shrink-0">
                        {row.matches} played · {row.avgAccuracy}% acc · best {row.bestScore}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#13110f] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#e09f3e]"
                        style={{ width: `${Math.max(6, row.avgAccuracy)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-[#2d936c]" />
                <h2 className="text-lg font-bold font-display">Offline Packs</h2>
              </div>
              <span className="text-xs font-mono-tabular text-[#a89f91]">
                {formatBytesCompact(totalCachedBytes)}
              </span>
            </div>

            {cachedPacks.length === 0 ? (
              <div className="space-y-2 text-sm text-[#a89f91]">
                <p className="flex items-center gap-2">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span>No packs downloaded yet.</span>
                </p>
                <p className="text-xs">
                  Download any pack from the Home screen pack picker so games launch fast even on
                  patchy pub Wi-Fi.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {cachedPacks.map((entry) => {
                  const meta = getCuratedPackMeta(entry.packId);
                  return (
                    <div
                      key={entry.packId}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/10"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#f6f2ea] truncate">
                          {meta.titleEn}
                        </p>
                        <p className="text-xs text-[#a89f91] font-mono-tabular">
                          {entry.itemCount} cards · {formatBytesCompact(entry.byteSize)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveCachedPack(entry.packId)}
                        className="min-h-[38px] min-w-[38px] rounded-lg bg-[#201d1a] border border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#c83e37] flex items-center justify-center cursor-pointer"
                        aria-label={`Remove ${meta.titleEn} from offline storage`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Recent Match History */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-[#e09f3e]" />
              <h2 className="text-xl font-bold font-display">Recent Matches</h2>
            </div>
            {loadingCloud && <span className="text-xs text-[#a89f91]">Syncing cloud history...</span>}
          </div>

          {cloudError && (
            <p className="text-xs text-[#e09f3e]" role="status">
              {cloudError}
            </p>
          )}

          {matches.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#f6f2ea]">No completed matches yet</p>
              <p className="text-xs text-[#a89f91]">
                Play a round of Daily Solo, Pass &amp; Play, Friend Duel, or Tile Reveal and your
                scores will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#f6f2ea]/10 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 overflow-hidden">
              {matches.slice(0, 20).map((match) => {
                const accuracy =
                  match.answeredCount > 0
                    ? Math.round((match.correctCount / match.answeredCount) * 100)
                    : 0;
                return (
                  <div
                    key={match.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="text-sm font-semibold text-[#f6f2ea] truncate">
                          {match.packTitle}
                        </span>
                        <span className="text-xs text-[#a89f91]">
                          {formatMatchModeLabel(match.mode)}
                        </span>
                        <span className="text-xs text-[#a89f91]">·</span>
                        <span className="text-xs text-[#a89f91]">{match.locale}</span>
                      </div>
                      <p className="text-xs text-[#a89f91] font-mono-tabular">
                        {new Date(match.createdAtMs).toLocaleDateString('en-KE', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · Rank {match.rank}/{match.playerCount} · {match.correctCount}/
                        {match.answeredCount} ({accuracy}%)
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span
                        className={`text-xs font-semibold ${
                          match.isWin ? 'text-[#2d936c]' : 'text-[#a89f91]'
                        }`}
                      >
                        {match.isWin ? 'Win' : 'Played'}
                      </span>
                      <span className="text-lg font-bold font-mono-tabular text-[#e09f3e]">
                        {match.score}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
