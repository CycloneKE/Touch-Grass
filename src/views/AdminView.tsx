import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Ban,
  CheckCircle2,
  Edit3,
  Flag,
  Lock,
  LogOut,
  Save,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandMark';
import { MultilingualCatalogPanel } from '../components/admin/MultilingualCatalogPanel';
import { HostAccountsPanel } from '../components/admin/HostAccountsPanel';
import {
  COUNTY_FACT_CATEGORIES,
  MUSIC_THEMES,
  type AdminCommunityRiddleView,
  type CountyFactCategory,
  type CountyFactItem,
  type QuestionReportRecord,
  type SongCatalogItem,
} from '../shared/types';

interface AdminViewProps {
  onExitHome: () => void;
}

interface AdminContentPayload {
  songs: SongCatalogItem[];
  countyFacts: CountyFactItem[];
  summary: {
    totalSongs: number;
    reviewedSongs: number;
    byTheme: Record<string, number>;
    byEra: Record<string, number>;
    totalCountyFacts: number;
    reviewedCountyFacts: number;
    uniqueCounties: number;
    byCategory: Record<string, number>;
  };
}

export function AdminView({ onExitHome }: AdminViewProps) {
  // Keep admin token in JS/React memory only (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [persistenceConnected, setPersistenceConnected] = useState<boolean | null>(null);

  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [activeTab, setActiveTab] = useState<'riddles' | 'content' | 'multilingual' | 'hosts'>('riddles');

  const [riddles, setRiddles] = useState<AdminCommunityRiddleView[]>([]);
  const [reports, setReports] = useState<QuestionReportRecord[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  // Local draft edits per contributorId for contactedVerified & internalNotes
  const [contributorDrafts, setContributorDrafts] = useState<
    Record<string, { contactedVerified: boolean; internalNotes: string }>
  >({});
  const [savingContributorId, setSavingContributorId] = useState<string | null>(null);

  // Content review state
  const [contentData, setContentData] = useState<AdminContentPayload | null>(null);
  const [contentTypeFilter, setContentTypeFilter] = useState<'all' | 'songs' | 'county'>('all');
  const [reviewedFilter, setReviewedFilter] = useState<'all' | 'unreviewed' | 'reviewed'>('all');
  const [confidenceFilter, setConfidenceFilter] = useState<'all' | 'medium' | 'high'>('all');
  const [subCategoryFilter, setSubCategoryFilter] = useState<string>('all');
  const [contentSearch, setContentSearch] = useState('');
  const [showAllRows, setShowAllRows] = useState(false);

  // Inline editing state for songs & county facts
  const [editingSong, setEditingSong] = useState<SongCatalogItem | null>(null);
  const [editingFact, setEditingFact] = useState<CountyFactItem | null>(null);
  const [savingContentId, setSavingContentId] = useState<string | null>(null);
  const [confirmApproveHigh, setConfirmApproveHigh] = useState(false);
  const [approvingHighConfidence, setApprovingHighConfidence] = useState(false);
  const [bulkActionNotice, setBulkActionNotice] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/status');
      const data = await res.json();
      setEnvConfigured(Boolean(data.envConfigured));
      setPersistenceConnected(Boolean(data.persistence?.connected));
    } catch {
      setAuthError('Could not connect to moderation server.');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const syncContributorDrafts = useCallback((items: AdminCommunityRiddleView[]) => {
    setContributorDrafts((prev) => {
      const next = { ...prev };
      for (const item of items) {
        if (item.contributor && !next[item.contributor.id]) {
          next[item.contributor.id] = {
            contactedVerified: item.contributor.contactedVerified,
            internalNotes: item.contributor.internalNotes,
          };
        }
      }
      return next;
    });
  }, []);

  const loadOverview = useCallback(
    async (authToken: string) => {
      setDataError(null);
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.status === 401) {
          setToken(null);
          setAuthError('Session expired. Please sign in again.');
          return;
        }
        const data = await res.json();
        const loadedRiddles: AdminCommunityRiddleView[] = Array.isArray(data.riddles)
          ? data.riddles
          : [];
        setRiddles(loadedRiddles);
        syncContributorDrafts(loadedRiddles);
        setReports(Array.isArray(data.reports) ? data.reports : []);
        if (data.persistence && typeof data.persistence.connected === 'boolean') {
          setPersistenceConnected(data.persistence.connected);
        }
      } catch {
        setDataError('Failed to load moderation queue.');
      }
    },
    [syncContributorDrafts]
  );

  const loadContent = useCallback(async (authToken: string) => {
    setDataError(null);
    try {
      const res = await fetch('/api/admin/content', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      const data = await res.json();
      setContentData(data);
    } catch {
      setDataError('Failed to load content catalog.');
    }
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!envConfigured || !password.trim()) return;
    setSubmittingAuth(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed.');
      setToken(data.token);
      setPassword('');
      await Promise.all([loadOverview(data.token), loadContent(data.token)]);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleModerateRiddle = async (id: string, action: 'approve' | 'reject') => {
    if (!token) return;
    const res = await fetch(`/api/admin/riddles/${encodeURIComponent(id)}/${action}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadOverview(token);
    }
  };

  const handleSaveContributorNotes = async (contributorId: string) => {
    if (!token) return;
    const draft = contributorDrafts[contributorId];
    if (!draft) return;
    setSavingContributorId(contributorId);
    try {
      const res = await fetch(
        `/api/admin/contributors/${encodeURIComponent(contributorId)}/notes`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contactedVerified: draft.contactedVerified,
            internalNotes: draft.internalNotes,
          }),
        }
      );
      if (res.ok) {
        await loadOverview(token);
      }
    } finally {
      setSavingContributorId(null);
    }
  };

  const handleToggleBanContributor = async (contributorId: string, currentlyBanned: boolean) => {
    if (!token) return;
    setSavingContributorId(contributorId);
    try {
      const res = await fetch(
        `/api/admin/contributors/${encodeURIComponent(contributorId)}/ban`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ banned: !currentlyBanned }),
        }
      );
      if (res.ok) {
        await loadOverview(token);
      }
    } finally {
      setSavingContributorId(null);
    }
  };

  const handleResolveReport = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/reports/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadOverview(token);
    }
  };

  const handleToggleSongReviewed = async (song: SongCatalogItem) => {
    if (!token) return;
    setSavingContentId(song.id);
    try {
      const res = await fetch(`/api/admin/content/songs/${encodeURIComponent(song.id)}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reviewed: !song.reviewed }),
      });
      if (res.ok) {
        await loadContent(token);
      }
    } finally {
      setSavingContentId(null);
    }
  };

  const handleSaveSongEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingSong) return;
    setSavingContentId(editingSong.id);
    try {
      const res = await fetch(`/api/admin/content/songs/${encodeURIComponent(editingSong.id)}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: editingSong.title,
          artist: editingSong.artist,
          clue: editingSong.clue,
          culturalNote: editingSong.culturalNote,
          source: editingSong.source,
          reviewed: editingSong.reviewed,
          reviewerNote: editingSong.reviewerNote,
        }),
      });
      if (res.ok) {
        setEditingSong(null);
        await loadContent(token);
      }
    } finally {
      setSavingContentId(null);
    }
  };

  const handleToggleFactReviewed = async (fact: CountyFactItem) => {
    if (!token) return;
    setSavingContentId(fact.id);
    try {
      const res = await fetch(`/api/admin/content/county-facts/${encodeURIComponent(fact.id)}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reviewed: !fact.reviewed }),
      });
      if (res.ok) {
        await loadContent(token);
      }
    } finally {
      setSavingContentId(null);
    }
  };

  const handleSaveFactEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingFact) return;
    setSavingContentId(editingFact.id);
    try {
      const res = await fetch(
        `/api/admin/content/county-facts/${encodeURIComponent(editingFact.id)}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            category: editingFact.category,
            questionPrompt: editingFact.questionPrompt,
            answer: editingFact.answer,
            fact: editingFact.fact,
            culturalNote: editingFact.culturalNote,
            source: editingFact.source,
            confidence: editingFact.confidence,
            reviewed: editingFact.reviewed,
            reviewerNote: editingFact.reviewerNote ?? '',
          }),
        }
      );
      if (res.ok) {
        setEditingFact(null);
        await loadContent(token);
      }
    } finally {
      setSavingContentId(null);
    }
  };

  const handleApproveAllHighConfidence = async () => {
    if (!token) return;
    setApprovingHighConfidence(true);
    setBulkActionNotice(null);
    try {
      const res = await fetch('/api/admin/content/county-facts/approve-high-confidence', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not bulk-approve high-confidence facts.');
      }
      setConfirmApproveHigh(false);
      setBulkActionNotice(
        `Approved ${Number(data.updatedCount ?? 0)} high-confidence county facts.`
      );
      await loadContent(token);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Bulk approval failed.');
    } finally {
      setApprovingHighConfidence(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken(null);
    setRiddles([]);
    setReports([]);
    setContentData(null);
  };

  const filteredSongs = useMemo(() => {
    if (!contentData || contentTypeFilter === 'county' || confidenceFilter !== 'all') return [];
    const q = contentSearch.trim().toLowerCase();
    return contentData.songs.filter((s) => {
      if (reviewedFilter === 'reviewed' && !s.reviewed) return false;
      if (reviewedFilter === 'unreviewed' && s.reviewed) return false;
      if (
        subCategoryFilter !== 'all' &&
        MUSIC_THEMES.includes(subCategoryFilter as (typeof MUSIC_THEMES)[number]) &&
        s.theme !== subCategoryFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${s.title} ${s.artist} ${s.country} ${s.theme} ${s.era} ${s.clue} ${s.source}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contentData, contentTypeFilter, confidenceFilter, reviewedFilter, subCategoryFilter, contentSearch]);

  const filteredFacts = useMemo(() => {
    if (!contentData || contentTypeFilter === 'songs') return [];
    const q = contentSearch.trim().toLowerCase();
    return contentData.countyFacts
      .filter((f) => {
        if (reviewedFilter === 'reviewed' && !f.reviewed) return false;
        if (reviewedFilter === 'unreviewed' && f.reviewed) return false;
        if (confidenceFilter !== 'all' && f.confidence !== confidenceFilter) return false;
        if (
          subCategoryFilter !== 'all' &&
          COUNTY_FACT_CATEGORIES.includes(subCategoryFilter as CountyFactCategory) &&
          f.category !== subCategoryFilter
        ) {
          return false;
        }
        if (q) {
          const hay = `${f.countyCode} ${f.county} ${f.category} ${f.questionPrompt} ${f.answer} ${f.fact} ${f.source}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rank = (c: CountyFactItem['confidence']) => (c === 'medium' ? 0 : 1);
        return rank(a.confidence) - rank(b.confidence);
      });
  }, [contentData, contentTypeFilter, confidenceFilter, reviewedFilter, subCategoryFilter, contentSearch]);

  const pendingRiddles = riddles.filter((r) => r.status === 'pending');
  const reviewedRiddles = riddles.filter((r) => r.status !== 'pending');
  const openReports = reports.filter((rep) => rep.status === 'open');
  const resolvedReports = reports.filter((rep) => rep.status === 'resolved');

  const openReportQuestionIds = useMemo(
    () => new Set(reports.filter((rep) => rep.status === 'open').map((rep) => rep.questionId)),
    [reports]
  );

  const unreviewedHighConfidenceCount = useMemo(
    () =>
      contentData
        ? contentData.countyFacts.filter((f) => f.confidence === 'high' && !f.reviewed).length
        : 0,
    [contentData]
  );

  const mediumFactsNeedingReviewCount = useMemo(
    () =>
      contentData
        ? contentData.countyFacts.filter((f) => f.confidence === 'medium' && !f.reviewed).length
        : 0,
    [contentData]
  );

  const flaggedSongsNeedingReviewCount = useMemo(
    () =>
      contentData
        ? contentData.songs.filter((s) => !s.reviewed || openReportQuestionIds.has(s.id)).length
        : 0,
    [contentData, openReportQuestionIds]
  );

  return (
    <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] flex flex-col">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-4 px-6 py-5 border-b border-[#f6f2ea]/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onExitHome}
            className="min-h-[42px] px-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-xs font-medium text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </button>
          <BrandLogo size="sm" />
          <span className="text-sm font-medium text-[#a89f91] hidden sm:inline">Admin Moderation</span>
          {!statusLoading && persistenceConnected !== null && (
            <span
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                persistenceConnected
                  ? 'bg-[#2d936c]/15 border-[#2d936c]/50 text-[#2d936c]'
                  : 'bg-[#c83e37]/15 border-[#c83e37]/50 text-[#e09f3e]'
              }`}
            >
              {persistenceConnected ? 'Connected' : 'Fallback'}
            </span>
          )}
        </div>

        {token && (
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-[#201d1a] border border-[#f6f2ea]/10 rounded-xl p-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('riddles')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  activeTab === 'riddles'
                    ? 'bg-[#e09f3e] text-[#13110f]'
                    : 'text-[#a89f91] hover:text-[#f6f2ea]'
                }`}
              >
                Riddles &amp; Reports ({pendingRiddles.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('content');
                  if (!contentData) loadContent(token);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  activeTab === 'content'
                    ? 'bg-[#e09f3e] text-[#13110f]'
                    : 'text-[#a89f91] hover:text-[#f6f2ea]'
                }`}
              >
                Content Review
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('multilingual')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  activeTab === 'multilingual'
                    ? 'bg-[#e09f3e] text-[#13110f]'
                    : 'text-[#a89f91] hover:text-[#f6f2ea]'
                }`}
              >
                Multilingual Catalog
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('hosts')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  activeTab === 'hosts'
                    ? 'bg-[#e09f3e] text-[#13110f]'
                    : 'text-[#a89f91] hover:text-[#f6f2ea]'
                }`}
              >
                Hosts
              </button>
            </div>
            <button
              onClick={handleLogout}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        )}
      </header>

      <main className="max-w-6xl w-full mx-auto px-6 py-10 flex-1">
        {!statusLoading && persistenceConnected === false && (
          <div
            role="status"
            className="mb-6 p-4 rounded-2xl bg-[#c83e37]/15 border border-[#c83e37]/50 flex items-center gap-3 text-sm text-[#f6f2ea]"
          >
            <AlertTriangle className="w-5 h-5 text-[#e09f3e] shrink-0" />
            <span className="font-medium">
              Persistence not connected, data will be lost on restart.
            </span>
          </div>
        )}

        {!token ? (
          <div className="max-w-md mx-auto bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 sm:p-8 space-y-5 mt-8">
            <div className="flex items-center gap-2 text-[#e09f3e] text-xs font-semibold">
              <Lock className="w-4 h-4" />
              <span>Protected Moderation Area</span>
            </div>

            {statusLoading ? (
              <p className="text-xs text-[#a89f91]">Checking server status...</p>
            ) : !envConfigured ? (
              <div className="space-y-3" role="status">
                <h1 className="text-2xl font-bold font-display">Admin Disabled</h1>
                <p className="text-sm text-[#e09f3e] font-medium">
                  Admin is disabled until ADMIN_PASSWORD is configured.
                </p>
                <p className="text-xs text-[#a89f91] leading-relaxed">
                  Set the <code className="text-[#f6f2ea]">ADMIN_PASSWORD</code> environment secret
                  on the server and reload to unlock moderation and content review.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <h1 className="text-2xl font-bold font-display">Admin Sign-In</h1>
                  <p className="text-xs text-[#a89f91] leading-relaxed">
                    Enter the ADMIN_PASSWORD configured in your environment to review pending
                    riddles, flagged questions, and catalog facts.
                  </p>
                </div>

                <form onSubmit={handleAuthSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="admin-password" className="block text-xs text-[#a89f91] mb-1.5">
                      Admin Password
                    </label>
                    <input
                      id="admin-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                    />
                  </div>

                  {authError && (
                    <p className="text-xs text-[#c83e37] font-medium" role="alert">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submittingAuth}
                    className="w-full min-h-[46px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-sm hover:bg-[#ebb156] disabled:opacity-50"
                  >
                    {submittingAuth ? 'Verifying...' : 'Unlock Moderation Console'}
                  </button>
                </form>
              </>
            )}
          </div>
        ) : activeTab === 'riddles' ? (
          <div className="space-y-10">
            {dataError && <p className="text-sm text-[#c83e37]">{dataError}</p>}

            {/* Pending Community Riddles */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#e09f3e]" />
                  <h1 className="text-2xl font-bold font-display">
                    Pending Community Riddles ({pendingRiddles.length})
                  </h1>
                </div>
                <button
                  onClick={() => loadOverview(token)}
                  className="text-xs text-[#e09f3e] hover:underline"
                >
                  Refresh
                </button>
              </div>

              {pendingRiddles.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 text-sm text-[#a89f91]">
                  No pending riddles in queue right now.
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingRiddles.map((item) => {
                    const contrib = item.contributor;
                    const draft = contrib
                      ? contributorDrafts[contrib.id] ?? {
                          contactedVerified: contrib.contactedVerified,
                          internalNotes: contrib.internalNotes,
                        }
                      : null;

                    return (
                      <div
                        key={item.id}
                        className="p-5 rounded-2xl bg-[#201d1a] border border-[#e09f3e]/35 space-y-4"
                      >
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-semibold text-[#f6f2ea]">
                                {item.authorName} · {item.county}
                              </span>
                              {item.originCommunity && (
                                <span className="px-2 py-0.5 rounded bg-[#13110f] border border-[#f6f2ea]/15 text-[#a89f91]">
                                  Origin: {item.originCommunity}
                                </span>
                              )}
                              {contrib?.trustLevel === 'trusted' && (
                                <span className="px-2 py-0.5 rounded bg-[#2d936c]/20 border border-[#2d936c]/50 text-[#2d936c] font-semibold flex items-center gap-1">
                                  <Award className="w-3 h-3" />
                                  Trusted Contributor
                                </span>
                              )}
                              {contrib?.trustLevel === 'banned' && (
                                <span className="px-2 py-0.5 rounded bg-[#c83e37]/20 border border-[#c83e37]/50 text-[#c83e37] font-semibold">
                                  Banned
                                </span>
                              )}
                            </div>

                            <p className="text-base font-semibold text-[#f6f2ea]">{item.riddle}</p>
                            <p className="text-sm text-[#2d936c] font-medium">
                              Answer: {item.answer}
                            </p>

                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#a89f91]">
                              {item.sourceTeacher && (
                                <span>Source / Teacher: {item.sourceTeacher}</span>
                              )}
                              {item.consentTimestamp && (
                                <span>
                                  Consented:{' '}
                                  {new Date(item.consentTimestamp).toLocaleDateString('en-KE')}
                                </span>
                              )}
                            </div>

                            {item.duplicateWarning && (
                              <div className="mt-2 p-2.5 rounded-xl bg-[#e09f3e]/15 border border-[#e09f3e]/40 text-xs text-[#e09f3e] flex items-start gap-2">
                                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>Possible duplicate: {item.duplicateWarning}</span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => handleModerateRiddle(item.id, 'approve')}
                              className="min-h-[40px] px-4 rounded-xl bg-[#2d936c] text-[#f6f2ea] text-xs font-bold flex items-center gap-1.5 hover:opacity-90"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleModerateRiddle(item.id, 'reject')}
                              className="min-h-[40px] px-4 rounded-xl bg-[#c83e37]/20 border border-[#c83e37]/50 text-[#f6f2ea] text-xs font-bold flex items-center gap-1.5 hover:bg-[#c83e37]/30"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          </div>
                        </div>

                        {contrib && draft && (
                          <div className="pt-3 border-t border-[#f6f2ea]/10 space-y-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[#a89f91]">
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                <span>
                                  Private Contact:{' '}
                                  <strong className="text-[#f6f2ea]">{contrib.contact}</strong>
                                </span>
                                <span className="font-mono-tabular">
                                  History: {contrib.stats.totalSubmitted} submitted ·{' '}
                                  <span className="text-[#2d936c]">
                                    {contrib.stats.approvedCount} approved
                                  </span>{' '}
                                  ·{' '}
                                  <span className="text-[#c83e37]">
                                    {contrib.stats.rejectedCount} rejected
                                  </span>{' '}
                                  · {contrib.stats.reportsCount} reports
                                </span>
                              </div>

                              <button
                                type="button"
                                disabled={savingContributorId === contrib.id}
                                onClick={() =>
                                  handleToggleBanContributor(
                                    contrib.id,
                                    contrib.trustLevel === 'banned'
                                  )
                                }
                                className={`min-h-[32px] px-3 rounded-lg border font-semibold flex items-center gap-1.5 ${
                                  contrib.trustLevel === 'banned'
                                    ? 'bg-[#2a2622] border-[#f6f2ea]/20 text-[#f6f2ea]'
                                    : 'bg-[#c83e37]/15 border-[#c83e37]/40 text-[#c83e37] hover:bg-[#c83e37]/25'
                                }`}
                              >
                                <Ban className="w-3.5 h-3.5" />
                                {contrib.trustLevel === 'banned'
                                  ? 'Unban contributor'
                                  : 'Ban contributor'}
                              </button>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                              <label className="flex items-center gap-2 text-[#f6f2ea] shrink-0 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={draft.contactedVerified}
                                  onChange={(e) =>
                                    setContributorDrafts((prev) => ({
                                      ...prev,
                                      [contrib.id]: {
                                        ...draft,
                                        contactedVerified: e.target.checked,
                                      },
                                    }))
                                  }
                                  className="h-4 w-4 accent-[#2d936c]"
                                />
                                <span>Contacted / verified</span>
                              </label>

                              <input
                                type="text"
                                value={draft.internalNotes}
                                onChange={(e) =>
                                  setContributorDrafts((prev) => ({
                                    ...prev,
                                    [contrib.id]: {
                                      ...draft,
                                      internalNotes: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Internal moderator notes (never shown publicly)..."
                                className="flex-1 min-h-[36px] px-3 rounded-lg bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea]"
                              />

                              <button
                                type="button"
                                disabled={savingContributorId === contrib.id}
                                onClick={() => handleSaveContributorNotes(contrib.id)}
                                className="min-h-[36px] px-3.5 rounded-lg bg-[#2a2622] border border-[#f6f2ea]/15 text-xs font-semibold text-[#f6f2ea] flex items-center gap-1.5 shrink-0"
                              >
                                <Save className="w-3.5 h-3.5" />
                                Save notes
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {reviewedRiddles.length > 0 && (
                <div className="pt-2 space-y-2">
                  <h2 className="text-xs font-semibold text-[#a89f91]">
                    Previously Reviewed ({reviewedRiddles.length})
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {reviewedRiddles.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#a89f91]">
                            {item.authorName} · {item.county}
                            {item.contributor?.trustLevel === 'trusted' ? ' · Trusted' : ''}
                          </span>
                          <span
                            className={`font-semibold capitalize ${
                              item.status === 'approved' ? 'text-[#2d936c]' : 'text-[#c83e37]'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-[#f6f2ea]">{item.riddle}</p>
                        <p className="text-xs text-[#a89f91]">Answer: {item.answer}</p>
                        {item.contributor && (
                          <div className="flex items-center justify-between pt-1 text-[11px] text-[#a89f91]">
                            <span>
                              Contact: {item.contributor.contact} (
                              {item.contributor.stats.approvedCount}✓/{item.contributor.stats.rejectedCount}✗)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleBanContributor(
                                  item.contributor!.id,
                                  item.contributor!.trustLevel === 'banned'
                                )
                              }
                              className="text-[#c83e37] hover:underline"
                            >
                              {item.contributor.trustLevel === 'banned' ? 'Unban' : 'Ban'}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <div className="kanga-divider" />

            {/* Flagged Questions Reports */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Flag className="w-5 h-5 text-[#c83e37]" />
                <h2 className="text-2xl font-bold font-display">
                  Flagged Questions ({openReports.length} open)
                </h2>
              </div>

              {reports.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 text-sm text-[#a89f91]">
                  No question reports logged yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {[...openReports, ...resolvedReports].map((rep) => (
                    <div
                      key={rep.id}
                      className={`p-5 rounded-2xl bg-[#201d1a] border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        rep.status === 'open' ? 'border-[#c83e37]/40' : 'border-[#f6f2ea]/10 opacity-70'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-[#e09f3e] font-mono-tabular">
                          <span>ID: {rep.questionId}</span>
                          <span>·</span>
                          <span>{rep.format}</span>
                          <span>·</span>
                          <span>{rep.source === 'tv_host' ? 'TV Reveal' : 'Pass & Play'}</span>
                        </div>
                        <p className="text-sm font-semibold text-[#f6f2ea]">{rep.promptText}</p>
                        <p className="text-xs text-[#c83e37] font-medium">Reason: {rep.reason}</p>
                      </div>

                      {rep.status === 'open' ? (
                        <button
                          onClick={() => handleResolveReport(rep.id)}
                          className="min-h-[38px] px-4 rounded-xl bg-[#2a2622] border border-[#f6f2ea]/15 text-xs font-semibold text-[#f6f2ea] shrink-0"
                        >
                          Mark Resolved
                        </button>
                      ) : (
                        <span className="text-xs text-[#2d936c] font-semibold shrink-0">
                          Resolved
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : activeTab === 'hosts' && token ? (
          <HostAccountsPanel
            token={token}
            onUnauthorized={() => {
              setToken(null);
              setAuthError('Session expired. Please sign in again.');
            }}
          />
        ) : activeTab === 'multilingual' ? (
          <MultilingualCatalogPanel />
        ) : (
          /* CONTENT REVIEW TAB */
          <div className="space-y-6">
            {dataError && <p className="text-sm text-[#c83e37]">{dataError}</p>}

            {!contentData ? (
              <div className="p-6 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 text-sm text-[#a89f91]">
                Loading songs and county fact sheet...
              </div>
            ) : (
              <>
                <div className="grid sm:grid-cols-4 gap-3">
                  <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10">
                    <p className="text-xs text-[#a89f91]">Name the Jam Catalog</p>
                    <p className="text-2xl font-bold font-mono-tabular text-[#f6f2ea]">
                      {contentData.summary.totalSongs} songs
                    </p>
                    <p className="text-xs text-[#e09f3e]">
                      {contentData.summary.reviewedSongs} reviewed
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10">
                    <p className="text-xs text-[#a89f91]">County Clash Fact Sheet</p>
                    <p className="text-2xl font-bold font-mono-tabular text-[#f6f2ea]">
                      {contentData.summary.totalCountyFacts} facts
                    </p>
                    <p className="text-xs text-[#2d936c]">
                      {contentData.summary.uniqueCounties} counties covered
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10">
                    <p className="text-xs text-[#a89f91]">County Facts Reviewed</p>
                    <p className="text-2xl font-bold font-mono-tabular text-[#f6f2ea]">
                      {contentData.summary.reviewedCountyFacts} /{' '}
                      {contentData.summary.totalCountyFacts}
                    </p>
                    <p className="text-xs text-[#a89f91]">Source + confidence tracked</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10">
                    <p className="text-xs text-[#a89f91]">Active Filter Match</p>
                    <p className="text-2xl font-bold font-mono-tabular text-[#e09f3e]">
                      {filteredSongs.length + filteredFacts.length}
                    </p>
                    <p className="text-xs text-[#a89f91]">
                      {filteredSongs.length} songs · {filteredFacts.length} facts
                    </p>
                  </div>
                </div>

                {/* Human Review Counters + One-Click High-Confidence Approval */}
                <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#e09f3e]/35 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[#e09f3e]">
                      Human Review Queue
                    </p>
                    <p className="text-sm text-[#f6f2ea]">
                      <strong className="font-mono-tabular text-[#e09f3e]">
                        {mediumFactsNeedingReviewCount}
                      </strong>{' '}
                      medium-confidence county facts and{' '}
                      <strong className="font-mono-tabular text-[#e09f3e]">
                        {flaggedSongsNeedingReviewCount}
                      </strong>{' '}
                      flagged songs still need human review.
                    </p>
                    {bulkActionNotice && (
                      <p className="text-xs text-[#2d936c] font-semibold" role="status">
                        {bulkActionNotice}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!confirmApproveHigh ? (
                      <button
                        type="button"
                        disabled={unreviewedHighConfidenceCount === 0 || approvingHighConfidence}
                        onClick={() => {
                          setBulkActionNotice(null);
                          setConfirmApproveHigh(true);
                        }}
                        className="min-h-[40px] px-4 rounded-xl bg-[#2d936c] text-[#f6f2ea] text-xs font-bold hover:bg-[#35a97d] disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Approve all high confidence ({unreviewedHighConfidenceCount})
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-[#13110f] border border-[#e09f3e]/50">
                        <span className="text-xs text-[#f6f2ea] px-1">
                          Approve {unreviewedHighConfidenceCount} high-confidence facts?
                        </span>
                        <button
                          type="button"
                          disabled={approvingHighConfidence}
                          onClick={handleApproveAllHighConfidence}
                          className="min-h-[34px] px-3 rounded-lg bg-[#2d936c] text-[#f6f2ea] text-xs font-bold disabled:opacity-50"
                        >
                          {approvingHighConfidence ? 'Approving...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={approvingHighConfidence}
                          onClick={() => setConfirmApproveHigh(false)}
                          className="min-h-[34px] px-3 rounded-lg bg-[#201d1a] border border-[#f6f2ea]/15 text-xs text-[#a89f91]"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Filters */}
                <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 grid sm:grid-cols-5 gap-3">
                  <select
                    aria-label="Content type filter"
                    value={contentTypeFilter}
                    onChange={(e) => {
                      setContentTypeFilter(e.target.value as typeof contentTypeFilter);
                      setSubCategoryFilter('all');
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea]"
                  >
                    <option value="all">All Content</option>
                    <option value="songs">Songs (Name the Jam)</option>
                    <option value="county">County Facts (County Clash)</option>
                  </select>

                  <select
                    aria-label="Reviewed status filter"
                    value={reviewedFilter}
                    onChange={(e) => setReviewedFilter(e.target.value as typeof reviewedFilter)}
                    className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea]"
                  >
                    <option value="all">All Review Statuses</option>
                    <option value="unreviewed">Unreviewed Only</option>
                    <option value="reviewed">Reviewed Only</option>
                  </select>

                  <select
                    aria-label="Confidence filter"
                    value={confidenceFilter}
                    onChange={(e) => setConfidenceFilter(e.target.value as typeof confidenceFilter)}
                    className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea]"
                  >
                    <option value="all">All Confidences (Medium First)</option>
                    <option value="medium">Medium Confidence</option>
                    <option value="high">High Confidence</option>
                  </select>

                  <select
                    aria-label="Theme or category filter"
                    value={subCategoryFilter}
                    onChange={(e) => setSubCategoryFilter(e.target.value)}
                    className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea]"
                  >
                    <option value="all">All Themes &amp; Categories</option>
                    {contentTypeFilter !== 'county' &&
                      MUSIC_THEMES.map((t) => (
                        <option key={t} value={t}>
                          Song: {t}
                        </option>
                      ))}
                    {contentTypeFilter !== 'songs' &&
                      COUNTY_FACT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          County: {c}
                        </option>
                      ))}
                  </select>

                  <input
                    type="text"
                    value={contentSearch}
                    onChange={(e) => setContentSearch(e.target.value)}
                    placeholder="Search song, county, source..."
                    className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea]"
                  />
                </div>

                {/* Inline Song Editor */}
                {editingSong && (
                  <form
                    onSubmit={handleSaveSongEdit}
                    className="p-5 rounded-2xl bg-[#201d1a] border border-[#e09f3e] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-[#e09f3e]">
                        Editing Song: {editingSong.title} ({editingSong.id})
                      </h2>
                      <button
                        type="button"
                        onClick={() => setEditingSong(null)}
                        className="text-xs text-[#a89f91]"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={editingSong.title}
                        onChange={(e) => setEditingSong({ ...editingSong, title: e.target.value })}
                        placeholder="Song title"
                        className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs"
                      />
                      <input
                        type="text"
                        value={editingSong.artist}
                        onChange={(e) => setEditingSong({ ...editingSong, artist: e.target.value })}
                        placeholder="Artist"
                        className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={editingSong.clue}
                      onChange={(e) => setEditingSong({ ...editingSong, clue: e.target.value })}
                      placeholder="Descriptive clue (no lyrics)"
                      className="w-full p-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs"
                    />
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={editingSong.source}
                        onChange={(e) => setEditingSong({ ...editingSong, source: e.target.value })}
                        placeholder="Reference source"
                        className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs"
                      />
                      <input
                        type="text"
                        value={editingSong.reviewerNote}
                        onChange={(e) =>
                          setEditingSong({ ...editingSong, reviewerNote: e.target.value })
                        }
                        placeholder="Reviewer note"
                        className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs"
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={editingSong.reviewed}
                          onChange={(e) =>
                            setEditingSong({ ...editingSong, reviewed: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#2d936c]"
                        />
                        <span>Mark as verified &amp; reviewed</span>
                      </label>
                      <button
                        type="submit"
                        disabled={savingContentId === editingSong.id}
                        className="min-h-[38px] px-4 rounded-xl bg-[#2d936c] text-[#f6f2ea] text-xs font-bold"
                      >
                        Save Song Changes
                      </button>
                    </div>
                  </form>
                )}

                {/* Inline County Fact Editor */}
                {editingFact && (
                  <form
                    onSubmit={handleSaveFactEdit}
                    className="p-5 rounded-2xl bg-[#201d1a] border border-[#e09f3e] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-[#e09f3e]">
                        Editing {editingFact.county} ({editingFact.countyCode}) ·{' '}
                        {editingFact.category}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setEditingFact(null)}
                        className="text-xs text-[#a89f91]"
                      >
                        Cancel
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={editingFact.questionPrompt}
                      onChange={(e) =>
                        setEditingFact({ ...editingFact, questionPrompt: e.target.value })
                      }
                      placeholder="Question prompt"
                      className="w-full p-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs"
                    />
                    <div className="grid sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={editingFact.answer}
                        onChange={(e) => setEditingFact({ ...editingFact, answer: e.target.value })}
                        placeholder="Correct answer"
                        className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs"
                      />
                      <input
                        type="text"
                        value={editingFact.source}
                        onChange={(e) => setEditingFact({ ...editingFact, source: e.target.value })}
                        placeholder="Source"
                        className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs"
                      />
                      <select
                        value={editingFact.confidence}
                        onChange={(e) =>
                          setEditingFact({
                            ...editingFact,
                            confidence: e.target.value as 'high' | 'medium',
                          })
                        }
                        className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs"
                      >
                        <option value="high">Confidence: high</option>
                        <option value="medium">Confidence: medium</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={editingFact.culturalNote}
                      onChange={(e) =>
                        setEditingFact({ ...editingFact, culturalNote: e.target.value })
                      }
                      placeholder="Reveal cultural note"
                      className="w-full min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs"
                    />
                    <div className="flex items-center justify-between pt-1">
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={editingFact.reviewed}
                          onChange={(e) =>
                            setEditingFact({ ...editingFact, reviewed: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#2d936c]"
                        />
                        <span>Mark as verified &amp; reviewed</span>
                      </label>
                      <button
                        type="submit"
                        disabled={savingContentId === editingFact.id}
                        className="min-h-[38px] px-4 rounded-xl bg-[#2d936c] text-[#f6f2ea] text-xs font-bold"
                      >
                        Save Fact Changes
                      </button>
                    </div>
                  </form>
                )}

                {/* Songs List */}
                {filteredSongs.length > 0 && (
                  <section className="space-y-3">
                    <h2 className="text-sm font-bold text-[#e09f3e]">
                      Name the Jam Songs ({filteredSongs.length})
                    </h2>
                    <div className="space-y-2.5">
                      {(showAllRows ? filteredSongs : filteredSongs.slice(0, 40)).map((song) => (
                        <div
                          key={song.id}
                          className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-bold text-[#f6f2ea]">
                                {song.title} — {song.artist} ({song.year})
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#13110f] text-[#e09f3e]">
                                {song.theme} · {song.era}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded font-semibold ${
                                  song.reviewed
                                    ? 'bg-[#2d936c]/20 text-[#2d936c]'
                                    : 'bg-[#e09f3e]/15 text-[#e09f3e]'
                                }`}
                              >
                                {song.reviewed ? 'Reviewed' : 'Unreviewed'}
                              </span>
                            </div>
                            <p className="text-xs text-[#f6f2ea]/90">{song.clue}</p>
                            <p className="text-[11px] text-[#a89f91]">
                              Source: {song.source} · {song.country}
                            </p>
                            {song.reviewerNote && (
                              <p className="text-[11px] text-[#e09f3e]">
                                Review note: {song.reviewerNote}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingSong({ ...song })}
                              className="min-h-[36px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs font-semibold flex items-center gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={savingContentId === song.id}
                              onClick={() => handleToggleSongReviewed(song)}
                              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold ${
                                song.reviewed
                                  ? 'bg-[#2a2622] text-[#a89f91]'
                                  : 'bg-[#2d936c] text-[#f6f2ea]'
                              }`}
                            >
                              {song.reviewed ? 'Unmark' : 'Mark Reviewed'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* County Facts List */}
                {filteredFacts.length > 0 && (
                  <section className="space-y-3">
                    <h2 className="text-sm font-bold text-[#2d936c]">
                      County Clash Facts ({filteredFacts.length})
                    </h2>
                    <div className="space-y-2.5">
                      {(showAllRows ? filteredFacts : filteredFacts.slice(0, 40)).map((fact) => (
                        <div
                          key={fact.id}
                          className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-bold text-[#f6f2ea]">
                                {fact.countyCode} {fact.county}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#13110f] text-[#e09f3e]">
                                {fact.category}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded font-semibold ${
                                  fact.confidence === 'medium'
                                    ? 'bg-[#e09f3e]/15 text-[#e09f3e]'
                                    : 'bg-[#13110f] text-[#a89f91]'
                                }`}
                              >
                                Confidence: {fact.confidence}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded font-semibold ${
                                  fact.reviewed
                                    ? 'bg-[#2d936c]/20 text-[#2d936c]'
                                    : 'bg-[#e09f3e]/15 text-[#e09f3e]'
                                }`}
                              >
                                {fact.reviewed ? 'Reviewed' : 'Unreviewed'}
                              </span>
                            </div>
                            <p className="text-xs text-[#f6f2ea]/90">
                              <strong className="text-[#2d936c]">{fact.answer}</strong> —{' '}
                              {fact.questionPrompt}
                            </p>
                            <p className="text-[11px] text-[#a89f91]">Source: {fact.source}</p>
                            {fact.reviewerNote && (
                              <p className="text-[11px] text-[#e09f3e]">
                                Review note: {fact.reviewerNote}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingFact({ ...fact })}
                              className="min-h-[36px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs font-semibold flex items-center gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={savingContentId === fact.id}
                              onClick={() => handleToggleFactReviewed(fact)}
                              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold ${
                                fact.reviewed
                                  ? 'bg-[#2a2622] text-[#a89f91]'
                                  : 'bg-[#2d936c] text-[#f6f2ea]'
                              }`}
                            >
                              {fact.reviewed ? 'Unmark' : 'Mark Reviewed'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {(filteredSongs.length > 40 || filteredFacts.length > 40) && !showAllRows && (
                  <button
                    type="button"
                    onClick={() => setShowAllRows(true)}
                    className="w-full min-h-[42px] rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#e09f3e]"
                  >
                    Show All {filteredSongs.length + filteredFacts.length} Matching Items
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
