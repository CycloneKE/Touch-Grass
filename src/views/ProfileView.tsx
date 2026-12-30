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
  Share2,
  Trash2,
  Trophy,
  WifiOff,
} from '../components/icons';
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
import { titleShareText, titleText, topicProgress } from '../lib/topicTitles';
import { buildWhatsAppChatHref } from '../lib/whatsappShare';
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

  const [topics] = useState(() => topicProgress());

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
    <div className="min-h-screen text-fg flex flex-col">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 px-6 py-5 border-b border-fg/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitHome}
            className="min-h-[44px] px-3.5 rounded-xl bg-panel text-xs font-semibold text-muted hover:text-fg flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Home
          </button>
          <BrandLogo size="sm" />
        </div>

        <button
          type="button"
          onClick={openAuthModal}
          className="min-h-[44px] px-4 rounded-xl bg-panel text-xs font-semibold text-fg hover:border-accent/60 flex items-center gap-2 cursor-pointer"
        >
          {activeUser ? (
            <>
              <Cloud className="w-4 h-4 text-good" />
              <span>Account</span>
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4 text-accent" />
              <span>Sign in to sync</span>
            </>
          )}
        </button>
      </header>

      <main className="max-w-5xl w-full mx-auto px-6 py-10 space-y-10 flex-1">
        {/* Player Identity Header */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-8 border-b border-fg/10">
          <div className="flex items-center gap-4">
            <div className="p-2 rounded-2xl bg-panel">
              <AvatarMark avatarId={avatarId} size={56} />
            </div>
            <div className="space-y-1">
              <h1 className="text-3xl font-display text-fg">{displayName}</h1>
              <p className="text-sm text-muted">
                {activeUser
                  ? `Connected via ${activeUser.providerLabel}${activeUser.canSyncCloudProfile ? ' · Cloud history active' : ' · Local history'}`
                  : 'Playing as guest · Matches are saved on this browser'}
              </p>
              {stats.favoritePackTitle && (
                <p className="text-xs text-accent font-medium">
                  Favorite pack: {stats.favoritePackTitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenDailyChallenge}
              className="min-h-[44px] px-4 rounded-xl bg-gold text-ink text-sm font-semibold hover:bg-gold-hi flex items-center gap-2 cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              Play Daily Solo
            </button>
          </div>
        </section>

        {/* KPI Summary Grid */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="p-5 rounded-2xl bg-panel space-y-1">
            <p className="text-xs text-muted">Matches</p>
            <p className="text-3xl font-bold font-mono-tabular text-fg">
              {stats.gamesPlayed}
            </p>
            <p className="text-xs text-muted">{stats.winsCount} wins</p>
          </div>

          <div className="p-5 rounded-2xl bg-panel space-y-1">
            <p className="text-xs text-muted">Win Rate</p>
            <p className="text-3xl font-bold font-mono-tabular text-good">
              {stats.winRate}%
            </p>
            <p className="text-xs text-muted">Top finish share</p>
          </div>

          <div className="p-5 rounded-2xl bg-panel space-y-1">
            <p className="text-xs text-muted">Accuracy</p>
            <p className="text-3xl font-bold font-mono-tabular text-accent">
              {stats.accuracyPct}%
            </p>
            <p className="text-xs text-muted">
              {stats.totalCorrect}/{stats.totalAnswered} right
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-panel space-y-1">
            <p className="text-xs text-muted">Best Score</p>
            <p className="text-3xl font-bold font-mono-tabular text-fg">
              {stats.bestScore}
            </p>
            <p className="text-xs text-muted">Single match peak</p>
          </div>

          <div className="p-5 rounded-2xl bg-panel space-y-1 col-span-2 lg:col-span-1">
            <p className="text-xs text-muted">Daily Streak</p>
            <p className="text-3xl font-bold font-mono-tabular text-hot">
              {dailyStreak.current}d
            </p>
            <p className="text-xs text-muted">Best {dailyStreak.best}d</p>
          </div>
        </section>

        {/* Titles by topic */}
        <section className="space-y-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-accent" />
              <h2 className="text-xl font-display">Your titles</h2>
            </div>
            <p className="text-base text-muted">
              {topics.length === 0
                ? 'Answer questions on your own phone to become a fan, then an expert, then a legend of a topic.'
                : 'Titles are for keeps. They stay on this phone, and nobody else sees one unless you share it.'}{' '}
              Games where one phone goes round do not count.
            </p>
          </div>
          {topics.length > 0 && (
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {topics.map((t) => (
                <li key={t.topic} className="p-4 rounded-2xl bg-panel space-y-3">
                  <div className="flex items-center justify-between gap-3 min-h-[44px]">
                    <div className="min-w-0">
                      <p className={`text-lg leading-tight ${t.level > 0 ? 'font-display text-fg' : 'font-semibold text-muted'}`}>
                        {t.level > 0 ? titleText(t, 'english') : t.name}
                      </p>
                      {t.level > 0 && <p className="text-sm text-accent">{titleText(t, 'swahili')}</p>}
                    </div>
                    {t.level > 0 && (
                      <a
                        href={buildWhatsAppChatHref(titleShareText(t, window.location.origin, 'english'))}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Share ${titleText(t, 'english')} on WhatsApp`}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-raised text-fg flex items-center justify-center shrink-0"
                      >
                        <Share2 className="w-4 h-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <div className="h-2 rounded-full bg-well overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full bg-gold" style={{ width: `${Math.max(4, t.progress * 100)}%` }} />
                  </div>
                  <p className="text-sm text-muted">{t.next}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Badges */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-accent" />
              <h2 className="text-xl font-display">Earned Badges</h2>
            </div>
            <span className="text-xs font-mono-tabular text-muted">
              {unlockedBadgeCount} / {stats.badges.length} unlocked
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {stats.badges.map((badge) => (
              <div
                key={badge.id}
                className={`p-4 rounded-2xl border space-y-1.5 transition-colors ${
                  badge.unlocked
                    ? 'bg-panel border-accent/45'
                    : 'bg-well border-fg/8 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-fg">{badge.titleEn}</span>
                  {badge.unlocked && (
                    <CheckCircle2
                      className="w-4 h-4 shrink-0 text-good"
                    />
                  )}
                </div>
                <p className="text-xs text-accent">{badge.titleSw}</p>
                <p className="text-xs text-muted leading-relaxed">{badge.descriptionEn}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pack Breakdown + Offline Packs */}
        <section className="grid lg:grid-cols-12 gap-6 items-start">
          <div className={`${cachedPacks.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} bg-panel rounded-2xl p-6 space-y-4`}>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-accent" />
              <h2 className="text-lg font-display">Pack Performance</h2>
            </div>

            {stats.packBreakdown.length === 0 ? (
              <p className="text-sm text-muted">
                Complete a match in Daily Solo, Pass &amp; Play, Friend Duel, or Guess the Reference to see
                your pack stats here.
              </p>
            ) : (
              <div className="space-y-4">
                {stats.packBreakdown.map((row) => (
                  <div key={row.packId} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-semibold text-fg truncate">{row.packTitle}</span>
                      <span className="text-xs font-mono-tabular text-muted shrink-0">
                        {row.matches} played · {row.avgAccuracy}% acc · best {row.bestScore}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-well overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gold"
                        style={{ width: `${Math.max(6, row.avgAccuracy)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Packs saved before the whole game worked offline. Nothing saves new ones. */}
          {cachedPacks.length > 0 && (
          <div className="lg:col-span-5 bg-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-good" />
                <h2 className="text-lg font-display">Offline Packs</h2>
              </div>
              <span className="text-xs font-mono-tabular text-muted">
                {formatBytesCompact(totalCachedBytes)}
              </span>
            </div>

              <div className="space-y-2.5">
                {cachedPacks.map((entry) => {
                  const meta = getCuratedPackMeta(entry.packId);
                  return (
                    <div
                      key={entry.packId}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-well border border-fg/10"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-fg truncate">
                          {meta.titleEn}
                        </p>
                        <p className="text-xs text-muted font-mono-tabular">
                          {entry.itemCount} cards · {formatBytesCompact(entry.byteSize)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveCachedPack(entry.packId)}
                        className="min-h-[38px] min-w-[38px] rounded-lg bg-panel text-muted hover:text-bad flex items-center justify-center cursor-pointer"
                        aria-label={`Remove ${meta.titleEn} from offline storage`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
          </div>
          )}
        </section>

        {/* Recent Match History */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-accent" />
              <h2 className="text-xl font-display">Recent Matches</h2>
            </div>
            {loadingCloud && <span className="text-xs text-muted">Syncing cloud history...</span>}
          </div>

          {cloudError && (
            <p className="text-xs text-accent" role="status">
              {cloudError}
            </p>
          )}

          {matches.length === 0 ? (
            <div className="p-8 rounded-2xl bg-panel text-center space-y-2">
              <p className="text-sm font-semibold text-fg">No completed matches yet</p>
              <p className="text-xs text-muted">
                Play a round of Daily Solo, Pass &amp; Play, Friend Duel, or Guess the Reference and your
                scores will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-fg/10 rounded-2xl bg-panel overflow-hidden">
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
                        <span className="text-sm font-semibold text-fg truncate">
                          {match.packTitle}
                        </span>
                        <span className="text-xs text-muted">
                          {formatMatchModeLabel(match.mode)}
                        </span>
                        <span className="text-xs text-muted">·</span>
                        <span className="text-xs text-muted">{match.locale}</span>
                      </div>
                      <p className="text-xs text-muted font-mono-tabular">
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
                          match.isWin ? 'text-good' : 'text-muted'
                        }`}
                      >
                        {match.isWin ? 'Win' : 'Played'}
                      </span>
                      <span className="text-lg font-bold font-mono-tabular text-accent">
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
