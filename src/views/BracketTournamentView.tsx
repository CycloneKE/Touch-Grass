import { MUSIC_CATALOG } from '../shared/musicCatalog';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  Crown,
  Dices,
  Flag,
  Play,
  RotateCcw,
  Share2,
  Shuffle,
  Smartphone,
  Trophy,
} from '../components/icons';
import { BrandLogo } from '../components/BrandMark';
import { BracketTree } from '../components/bracket/BracketTree';
import { CrowdMatch, CrowdTextSize, FitToScreen } from '../components/bracket/CrowdMatch';
import { ModeratorPhoneDialog } from '../components/bracket/ModeratorPhoneDialog';
import { CelebrationConfetti } from '../components/CelebrationConfetti';
import { useAuth } from '../lib/authContext';
import { useCupTv } from '../lib/cupSocket';
import { generateEastAfricanNickname } from '../lib/nicknameGenerator';
import { getCachedPackItems, isPackCached } from '../lib/offlinePackCache';
import { soundFx } from '../lib/soundFx';
import { useMood } from '../lib/mood';
import {
  advanceMatchResult,
  computeOpeningSlots,
  computeTournamentStandings,
  createBracketTournament,
  formatBracketShareText,
  getBracketPodium,
  getBracketProgress,
  getBracketSlotCount,
  getRoundLabel,
  getRoundLabelSw,
  normalizeTeams,
  reopenCompletedMatch,
  updateLiveMatchState,
  type BracketMatch,
  type BracketSize,
  type SavedBracketTournament,
  type SeedingMode,
} from '../shared/bracketEngine';
import {
  CURATED_PACKS,
  getCuratedPackMeta,
  getPackLocalizedTitle,
  getPackPrompts,
  resolvePromptForLocale,
  type DisplayLocaleMode,
  type PackId,
} from '../shared/curatedPacks';
import { buildCupSnapshot, type CupCommand, type CupTvScreen } from '../shared/cupLink';
import type { PromptItem } from '../shared/types';
import { isRudeName, RUDE_NAME_MESSAGE, RUDE_NAME_MESSAGE_SW } from '../shared/rudeWords';

const ReferencePhoto = lazy(() =>
  import('../components/art/ReferencePhoto').then((m) => ({ default: m.ReferencePhoto }))
);

interface BracketTournamentViewProps {
  onBack: () => void;
}

const STORAGE_KEY = 'tg_bracket_v2';
const SIZE_OPTIONS: readonly BracketSize[] = [4, 6, 8, 16];
const QUESTIONS_OPTIONS: readonly (3 | 5 | 7)[] = [3, 5, 7];

function defaultTeamNames(count: BracketSize): string[] {
  const used: string[] = [];
  return Array.from({ length: count }, () => {
    const name = generateEastAfricanNickname({ exclude: used });
    used.push(name);
    return name;
  });
}

function loadSavedTournament(): SavedBracketTournament | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedBracketTournament>;
    if (
      parsed &&
      parsed.version === 2 &&
      (parsed.teamCount === 4 ||
        parsed.teamCount === 6 ||
        parsed.teamCount === 8 ||
        parsed.teamCount === 16) &&
      Array.isArray(parsed.teams) &&
      Array.isArray(parsed.matches) &&
      parsed.matches.length >= 3
    ) {
      return parsed as SavedBracketTournament;
    }
    return null;
  } catch {
    return null;
  }
}

const WORLD_SONG_IDS = new Set(MUSIC_CATALOG.filter((s) => s.regionGroup !== 'kenya').map((s) => s.id));

function drawMatchQuestions(packId: PackId, count: number): PromptItem[] {
  const cached = getCachedPackItems(packId);
  const packPool = cached && cached.length > 0 ? cached : getPackPrompts(packId);
  // Tournaments have no music setting, so they use Kenyan songs like every other game does by default.
  const kenyanPool = packPool.filter((item) => !WORLD_SONG_IDS.has(item.id));
  const rawPool = kenyanPool.length > 0 ? kenyanPool : packPool;
  const answerable = rawPool.filter(
    (item) => item.format !== 'icebreaker' && (item.answer?.trim() || item.options?.length)
  );
  const pool = answerable.length >= count ? answerable : rawPool;
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.max(1, Math.min(count, copy.length)));
}

export function BracketTournamentView({ onBack }: BracketTournamentViewProps) {
  useMood('rush');
  const { recordCompletedMatch } = useAuth();

  const [localeMode, setLocaleMode] = useState<DisplayLocaleMode>('english');
  const [saved, setSaved] = useState<SavedBracketTournament | null>(() => loadSavedTournament());

  // Setup draft state
  const [draftTitle, setDraftTitle] = useState('Friday Pub Night Cup');
  const [size, setSize] = useState<BracketSize>(saved?.teamCount ?? 8);
  const [seedingMode, setSeedingMode] = useState<SeedingMode>(saved?.seedingMode ?? 'seeded');
  const [packId, setPackId] = useState<PackId>(saved?.packId ?? 'pub_night');
  const [questionsPerMatch, setQuestionsPerMatch] = useState<3 | 5 | 7>(
    saved?.questionsPerMatch ?? 3
  );
  const [includeThirdPlace, setIncludeThirdPlace] = useState<boolean>(
    saved?.includeThirdPlace ?? true
  );
  const [draftTeams, setDraftTeams] = useState<string[]>(() =>
    saved ? saved.teams.map((t) => t.name) : defaultTeamNames(8)
  );

  // Active tournament UI state
  const [activeTab, setActiveTab] = useState<'bracket' | 'standings'>('bracket');
  const [bracketFeedback, setBracketFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Moderator's phone
  const [phoneDialogOpen, setPhoneDialogOpen] = useState(false);
  const [controlsHere, setControlsHere] = useState(false);
  /** The phone put the bracket or the standings on screen in the middle of a match. */
  const [matchHidden, setMatchHidden] = useState(false);

  // Live face-off state
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [faceOffQuestions, setFaceOffQuestions] = useState<PromptItem[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [answerShown, setAnswerShown] = useState(false);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [matchStartedAtMs, setMatchStartedAtMs] = useState<number>(0);

  // Persist tournament to localStorage
  useEffect(() => {
    try {
      if (saved) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage quota errors
    }
  }, [saved]);

  const activeMatch = useMemo(
    () => saved?.matches.find((m) => m.id === activeMatchId) ?? null,
    [saved, activeMatchId]
  );

  const currentPrompt = faceOffQuestions[qIdx] ?? null;

  const localizedPrompt = useMemo(() => {
    if (!currentPrompt) return null;
    return resolvePromptForLocale(currentPrompt, localeMode);
  }, [currentPrompt, localeMode]);

  // Live preview of Round 1 pairings in Setup
  const previewBracketSlots = getBracketSlotCount(size);
  const previewPairs = useMemo(() => {
    const normalized = normalizeTeams(draftTeams, size);
    const previewMode: SeedingMode = seedingMode === 'random' ? 'seeded' : seedingMode;
    const slots = computeOpeningSlots(normalized, previewBracketSlots, previewMode);
    const pairs: Array<{ idx: number; a: (typeof slots)[number]; b: (typeof slots)[number] }> = [];
    for (let i = 0; i < slots.length; i += 2) {
      pairs.push({ idx: i / 2, a: slots[i] ?? null, b: slots[i + 1] ?? null });
    }
    return pairs;
  }, [draftTeams, size, seedingMode, previewBracketSlots]);

  const progress = useMemo(() => (saved ? getBracketProgress(saved) : null), [saved]);
  const podium = useMemo(() => (saved ? getBracketPodium(saved) : null), [saved]);
  const standings = useMemo(() => (saved ? computeTournamentStandings(saved) : []), [saved]);

  // Cycle display language EN -> SW -> x-sheng -> EN
  const cycleLocale = () => {
    setLocaleMode((prev) =>
      prev === 'english' ? 'swahili' : prev === 'swahili' ? 'x-sheng' : 'english'
    );
    soundFx.playTap();
  };

  const localeShortLabel =
    localeMode === 'english' ? 'EN' : localeMode === 'swahili' ? 'SW' : 'Sheng';

  const handleResize = (nextSize: BracketSize) => {
    setSize(nextSize);
    setDraftTeams((prev) => {
      if (prev.length === nextSize) return prev;
      if (prev.length > nextSize) return prev.slice(0, nextSize);
      const extras = [...prev];
      while (extras.length < nextSize) {
        extras.push(generateEastAfricanNickname({ exclude: extras }));
      }
      return extras;
    });
    soundFx.playTap();
  };

  const moveDraftTeam = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draftTeams.length) return;
    setDraftTeams((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    soundFx.playTap();
  };

  /** What to correct before the cup can start: the cup's name or a team's place in the list. */
  const rudeTeam = draftTeams.findIndex(isRudeName);
  const rudeName = isRudeName(draftTitle)
    ? localeMode === 'swahili' ? 'Jina la Mashindano' : 'Tournament Name'
    : rudeTeam >= 0 ? `#${rudeTeam + 1}` : undefined;

  const randomizeOneName = (index: number) => {
    setDraftTeams((prev) => {
      const name = generateEastAfricanNickname({ exclude: prev });
      return prev.map((t, i) => (i === index ? name : t));
    });
    soundFx.playTap();
  };

  const handleLaunchTournament = () => {
    if (rudeName) return;
    const tournament = createBracketTournament({
      title: draftTitle,
      teamNames: draftTeams,
      teamCount: size,
      seedingMode,
      packId,
      questionsPerMatch,
      includeThirdPlace,
    });
    setSaved(tournament);
    setActiveTab('bracket');
    setBracketFeedback(null);
    setConfirmReset(false);
    soundFx.playHornHype();
    // A phone hosting on its own small screen, or offline, has no use for the offer.
    if (!cupLink.paired && navigator.onLine && window.matchMedia('(min-width: 1024px)').matches) {
      setPhoneDialogOpen(true);
    }
  };

  const handleReseedOpening = () => {
    if (!saved || progress?.hasAnyPlayed) return;
    const nextTournament = createBracketTournament({
      title: saved.title,
      teamNames: saved.teams.map((t) => t.name),
      teamCount: saved.teamCount,
      seedingMode: 'random',
      packId: saved.packId,
      questionsPerMatch: saved.questionsPerMatch,
      includeThirdPlace: saved.includeThirdPlace,
    });
    setSaved(nextTournament);
    setBracketFeedback('Round 1 re-drawn randomly.');
    soundFx.playTransition();
  };

  const handleResetTournament = (mode: 'new' | 'rematch' = 'new') => {
    if (mode === 'rematch' && saved) {
      const nextTeams = [...saved.teams].reverse().map((t) => t.name);
      const next = createBracketTournament({
        title: saved.title,
        teamNames: nextTeams,
        teamCount: saved.teamCount,
        seedingMode: saved.seedingMode,
        packId: saved.packId,
        questionsPerMatch: saved.questionsPerMatch,
        includeThirdPlace: saved.includeThirdPlace,
      });
      setSaved(next);
      setActiveMatchId(null);
      setBracketFeedback('Rematch launched with inverted seeds.');
      setConfirmReset(false);
      soundFx.playHornHype();
      return;
    }

    setSaved(null);
    setActiveMatchId(null);
    setBracketFeedback(null);
    setConfirmReset(false);
    setDraftTeams(defaultTeamNames(size));
    soundFx.playTap();
  };

  const openMatch = (match: BracketMatch) => {
    if (!saved || !match.teamA || !match.teamB) return;
    if (match.status === 'completed' || match.status === 'bye') return;
    setMatchHidden(false);
    // Already being played: show it again instead of drawing new questions.
    if (match.id === activeMatchId) return;

    const questions = drawMatchQuestions(saved.packId, saved.questionsPerMatch);
    const resumeIdx = Math.min(
      match.currentQuestionIdx ?? 0,
      Math.max(0, questions.length - 1)
    );
    setFaceOffQuestions(questions);
    setQIdx(resumeIdx);
    setScoreA(match.scoreA);
    setScoreB(match.scoreB);
    setAnswerShown(false);
    setMatchStartedAtMs(Date.now());
    setActiveMatchId(match.id);
    setBracketFeedback(null);

    if (match.status === 'pending') {
      setSaved((prev) =>
        prev ? updateLiveMatchState(prev, match.id, { status: 'live', currentQuestionIdx: 0 }) : prev
      );
    }
    soundFx.playTransition();
  };

  const adjustLiveScore = useCallback(
    (side: 'A' | 'B', delta: 1 | -1) => {
      if (!activeMatchId) return;
      if (side === 'A') {
        const nextVal = Math.max(0, scoreA + delta);
        setScoreA(nextVal);
        setSaved((prev) =>
          prev ? updateLiveMatchState(prev, activeMatchId, { scoreA: nextVal, status: 'live' }) : prev
        );
      } else {
        const nextVal = Math.max(0, scoreB + delta);
        setScoreB(nextVal);
        setSaved((prev) =>
          prev ? updateLiveMatchState(prev, activeMatchId, { scoreB: nextVal, status: 'live' }) : prev
        );
      }
      if (delta > 0) soundFx.playCorrect();
      else soundFx.playTap();
    },
    [activeMatchId, scoreA, scoreB]
  );

  const handleNextQuestion = () => {
    const nextIdx = qIdx + 1;
    if (nextIdx >= faceOffQuestions.length) return;
    setQIdx(nextIdx);
    setAnswerShown(false);
    if (activeMatchId) {
      setSaved((prev) =>
        prev
          ? updateLiveMatchState(prev, activeMatchId, { currentQuestionIdx: nextIdx, status: 'live' })
          : prev
      );
    }
    soundFx.playTap();
  };

  const handleDrawTiebreaker = () => {
    if (!saved) return;
    const [extra] = drawMatchQuestions(saved.packId, 1);
    if (!extra) return;
    setFaceOffQuestions((prev) => [...prev, extra]);
    setQIdx((prev) => prev + 1);
    setAnswerShown(false);
    soundFx.playHornHype();
  };

  const crownMatchWinner = (
    winnerId: string,
    winMethod: 'score' | 'tiebreaker' | 'walkover' = 'score'
  ) => {
    if (!saved || !activeMatch) return;
    const updated = advanceMatchResult(saved, activeMatch.id, {
      winnerId,
      scoreA,
      scoreB,
      winMethod,
    });

    const justCrownedChampion = Boolean(updated.championId && !saved.championId);
    if (justCrownedChampion) {
      soundFx.playCrowdCheer();
    } else {
      soundFx.playScoreboardFanfare();
    }

    if (justCrownedChampion && !updated.profileRecorded) {
      const packMeta = getCuratedPackMeta(updated.packId);
      const dur = Math.max(
        1,
        Math.round((Date.now() - (matchStartedAtMs || updated.createdAtMs)) / 1000)
      );
      const totalPts = Math.max(scoreA, scoreB);
      const answeredCount = faceOffQuestions.length;
      void recordCompletedMatch({
        mode: 'bracket',
        packId: packMeta.id,
        packTitle: packMeta.titleEn,
        locale: localeMode === 'swahili' ? 'sw-KE' : localeMode === 'x-sheng' ? 'x-sheng' : 'en',
        score: totalPts * 100,
        rank: 1,
        playerCount: updated.teamCount,
        correctCount: Math.min(totalPts, answeredCount),
        answeredCount,
        isWin: true,
        durationSeconds: dur,
      });
      updated.profileRecorded = true;
    }

    setSaved(updated);
    setActiveMatchId(null);
    setBracketFeedback(
      justCrownedChampion
        ? 'Champion crowned! Share the final bracket.'
        : 'Winner advanced to the next round.'
    );
  };

  const handleReopenMatch = (matchId: string) => {
    if (!saved) return;
    const res = reopenCompletedMatch(saved, matchId);
    if (!res.ok) {
      setBracketFeedback(res.reason);
      soundFx.playTap();
      return;
    }
    setSaved(res.tournament);
    setBracketFeedback('Match re-opened. Tap it to update the score.');
    soundFx.playTap();
  };

  const waShareText = useMemo(() => {
    if (!saved || typeof window === 'undefined') return '';
    return formatBracketShareText(saved, window.location.origin);
  }, [saved]);

  const isTied = scoreA === scoreB;
  const onLastQuestion = qIdx + 1 >= faceOffQuestions.length;

  const showMatch = Boolean(activeMatch) && !matchHidden;
  const tvScreen: CupTvScreen = showMatch ? 'match' : activeTab;
  const snapshot = buildCupSnapshot(saved, {
    tvScreen,
    origin: window.location.origin,
    message: bracketFeedback,
    live:
      saved && activeMatch && localizedPrompt
        ? {
            matchId: activeMatch.id,
            questionNumber: qIdx + 1,
            questionCount: faceOffQuestions.length,
            isTiebreak: qIdx >= saved.questionsPerMatch,
            onLastQuestion,
            question: localizedPrompt.promptText,
            answer: localizedPrompt.answer,
            note: localizedPrompt.culturalNote,
            answerShown,
          }
        : null,
  });

  const showOnTv = (screen: CupTvScreen) => {
    if (screen === 'match') setMatchHidden(false);
    else {
      setMatchHidden(true);
      setActiveTab(screen);
    }
  };

  /** Runs what the moderator pressed on the phone, unless the cup has moved on since. */
  const runPhoneCommand = (command: CupCommand) => {
    if (!saved) return;
    if (command.kind === 'show') return showOnTv(command.screen);
    if (command.kind === 'rematch') {
      if (saved.championId) handleResetTournament('rematch');
      return;
    }
    if (command.kind === 'open_match') {
      const match = saved.matches.find((m) => m.id === command.matchId);
      if (match && !activeMatch) openMatch(match);
      return;
    }
    if (command.kind === 'reopen_match') {
      if (!activeMatch) handleReopenMatch(command.matchId);
      return;
    }

    if (!activeMatch || command.matchId !== activeMatch.id) return;
    if (command.kind === 'score') return adjustLiveScore(command.side, command.delta);
    if (command.kind === 'close_match') return setActiveMatchId(null);
    if (command.kind === 'winner') {
      const winner = command.side === 'A' ? activeMatch.teamA : activeMatch.teamB;
      if (!winner || (!command.walkover && !onLastQuestion)) return;
      const wentToTiebreak = qIdx >= saved.questionsPerMatch || isTied;
      crownMatchWinner(winner.id, command.walkover ? 'walkover' : wentToTiebreak ? 'tiebreaker' : 'score');
      return;
    }

    if (command.questionNumber !== qIdx + 1) return;
    setMatchHidden(false);
    if (command.kind === 'next') handleNextQuestion();
    else if (command.kind === 'tiebreaker' && onLastQuestion && isTied) handleDrawTiebreaker();
    else if (command.kind === 'reveal' && !answerShown) {
      soundFx.playReveal();
      setAnswerShown(true);
    }
  };
  const runPhoneCommandRef = useRef(runPhoneCommand);
  runPhoneCommandRef.current = runPhoneCommand;

  // Each press is drawn before the next one runs, so two quick points both count.
  const cupLink = useCupTv(phoneDialogOpen, snapshot, (command) =>
    flushSync(() => runPhoneCommandRef.current(command))
  );

  // A phone that has just connected takes over, and the controls leave the crowd's screen.
  const { paired, phoneOnline } = cupLink;
  useEffect(() => {
    if (!phoneOnline) return;
    setControlsHere(false);
    setPhoneDialogOpen(false);
  }, [phoneOnline]);

  const phoneControl = Boolean(saved) && paired && !controlsHere;

  const takeControlHere = (here: boolean) => {
    setControlsHere(here);
    if (here) setMatchHidden(false);
  };

  return (
    <div className="min-h-screen text-fg relative flex flex-col">
      <div className="fixed inset-0 pointer-events-none z-0">
        
      </div>

      {/* Top Bar Contract: 3 clean single-line zones */}
      <header className="relative z-10 sticky top-0 bg-bar border-b border-fg/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 shrink-0">
            {!phoneControl && (
              <button
                type="button"
                onClick={onBack}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-panel text-muted hover:text-fg transition-colors"
                aria-label="Back to home"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <BrandLogo size="sm" />
          </div>

          <nav className={`hidden ${phoneControl ? '' : 'sm:flex'} items-center gap-6 text-sm font-medium text-muted`}>
            <button
              type="button"
              onClick={() => {
                setActiveMatchId(null);
                setActiveTab('bracket');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                !saved || (activeTab === 'bracket' && !showMatch)
                  ? 'text-fg underline underline-offset-4 decoration-accent'
                  : 'hover:text-fg'
              }`}
            >
              {localeMode === 'swahili' ? 'Jedwali' : 'Bracket'}
            </button>
            {saved && (
              <button
                type="button"
                // Not Rematch: that clears the cup, so it stays a deliberate press.
                data-tv-primary={saved.championId && !showMatch && !phoneControl ? 'standings' : undefined}
                onClick={() => {
                  setActiveMatchId(null);
                  setActiveTab('standings');
                }}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'standings' && !showMatch
                    ? 'text-fg underline underline-offset-4 decoration-accent'
                    : 'hover:text-fg'
                }`}
              >
                {localeMode === 'swahili' ? 'Msimamo' : 'Standings'}
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {saved && (
              <button
                type="button"
                data-tv-primary={phoneControl || undefined}
                onClick={() =>
                  phoneControl && !phoneOnline ? takeControlHere(true) : setPhoneDialogOpen(true)
                }
                className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  phoneControl && !phoneOnline ? 'bg-gold text-ink' : 'bg-panel text-muted hover:text-fg'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className={phoneControl ? '' : 'sr-only sm:not-sr-only'}>
                  {!phoneControl
                    ? "Moderator's phone"
                    : phoneOnline
                      ? 'Phone in control'
                      : 'Phone lost. Use this screen'}
                </span>
              </button>
            )}
            {!phoneControl && (
              <button
                type="button"
                onClick={cycleLocale}
                className="min-h-[44px] px-3.5 rounded-xl bg-panel text-xs font-semibold text-accent hover:bg-raised whitespace-nowrap shrink-0"
                aria-label="Switch language mode"
              >
                {localeShortLabel}
              </button>
            )}
            {saved && !showMatch && !phoneControl && (
              <button
                type="button"
                onClick={() => setConfirmReset((v) => !v)}
                className="min-h-[44px] px-3.5 rounded-xl bg-panel text-xs font-semibold text-muted hover:text-fg flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{localeMode === 'swahili' ? 'Mpya' : 'New'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* SETUP & SEEDING VIEW */}
        {!saved && (
          <div className="space-y-6">
            <div className="max-w-2xl space-y-2">
              <h1 className="text-3xl sm:text-5xl font-display text-balance">
                {localeMode === 'swahili'
                  ? 'Panga Bracket na Mbegu'
                  : 'Generate & Seed Your Bracket'}
              </h1>
              <p className="text-sm sm:text-base text-muted">
                {localeMode === 'swahili'
                  ? 'Weka timu 4, 6, 8 au 16. Timu 6 huwapa mbegu #1 na #2 bye ya moja kwa moja kwenda nusu fainali.'
                  : 'Enter 4, 6, 8, or 16 pub tables. Choose ranked seeding, random draw, or manual order with live Round 1 previews.'}
              </p>
            </div>

            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Tournament Settings & Team Seeding Roster */}
              <section className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-panel space-y-6">
                {/* Title */}
                <div className="space-y-1.5">
                  <label htmlFor="bracket-title" className="text-xs font-medium text-muted block">
                    {localeMode === 'swahili' ? 'Jina la Mashindano' : 'Tournament Name'}
                  </label>
                  <input
                    id="bracket-title"
                    type="text"
                    maxLength={48}
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="Friday Pub Night Cup"
                    className="w-full min-h-[46px] px-4 rounded-xl bg-well border border-fg/12 text-sm font-semibold text-fg focus:outline-none focus:border-accent"
                  />
                </div>

                {/* Format Controls */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <span className="text-xs font-medium text-muted block">
                      {localeMode === 'swahili' ? 'Idadi ya Timu' : 'Number of Teams'}
                    </span>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-well">
                      {SIZE_OPTIONS.map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => handleResize(n)}
                          className={`flex-1 min-h-[40px] rounded-lg text-sm font-bold font-mono-tabular transition-colors whitespace-nowrap ${
                            size === n
                              ? 'bg-gold text-ink'
                              : 'text-muted hover:text-fg'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                    {size === 6 && (
                      <p className="text-xs text-accent">
                        Top seeds #1 and #2 receive automatic Round 1 byes.
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-medium text-muted block">
                      {localeMode === 'swahili' ? 'Mpangilio wa Mbegu' : 'Seeding Mode'}
                    </span>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-well">
                      {([
                        ['seeded', 'Seeded'],
                        ['random', 'Random'],
                        ['manual', 'Manual'],
                      ] as const).map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => {
                            setSeedingMode(value);
                            soundFx.playTap();
                          }}
                          className={`flex-1 min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            seedingMode === value
                              ? 'bg-gold text-ink'
                              : 'text-muted hover:text-fg'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Question Pack & Length */}
                <div className="grid sm:grid-cols-12 gap-4 items-end">
                  <div className="sm:col-span-6 space-y-1.5">
                    <label htmlFor="bracket-pack" className="text-xs font-medium text-muted block">
                      {localeMode === 'swahili' ? 'Pakiti ya Maswali' : 'Question Pack'}
                    </label>
                    <select
                      id="bracket-pack"
                      value={packId}
                      onChange={(e) => setPackId(e.target.value as PackId)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/12 text-xs font-semibold text-fg"
                    >
                      {CURATED_PACKS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {getPackLocalizedTitle(p, localeMode)}
                          {isPackCached(p.id) ? ' (Offline)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3 space-y-1.5">
                    <span className="text-xs font-medium text-muted block">
                      {localeMode === 'swahili' ? 'Maswali / Mechi' : 'Qs / Match'}
                    </span>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-well">
                      {QUESTIONS_OPTIONS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setQuestionsPerMatch(q)}
                          className={`flex-1 min-h-[36px] rounded-lg text-xs font-mono-tabular font-bold ${
                            questionsPerMatch === q
                              ? 'bg-raised text-accent'
                              : 'text-muted hover:text-fg'
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-3">
                    <button
                      type="button"
                      onClick={() => setIncludeThirdPlace((v) => !v)}
                      className={`w-full min-h-[44px] px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                        includeThirdPlace
                          ? 'bg-pick border-accent text-fg'
                          : 'bg-well border-fg/12 text-muted'
                      }`}
                    >
                      3rd Place {includeThirdPlace ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>

                {/* Seeded Team Roster */}
                <div className="space-y-3 pt-2 border-t border-fg/10">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-fg">
                        {localeMode === 'swahili' ? 'Orodha ya Timu' : 'Seeded Team Roster'}
                      </h2>
                      <p className="text-xs text-muted">
                        {seedingMode === 'seeded'
                          ? 'Seed #1 plays the lowest seed in Round 1.'
                          : seedingMode === 'manual'
                            ? 'Pairs are matched directly top-to-bottom.'
                            : 'Teams will be shuffled fairly on launch.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playTap();
                        setDraftTeams(defaultTeamNames(size));
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-well text-xs font-semibold text-accent hover:bg-raised flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Dices className="w-4 h-4" />
                      Shuffle All
                    </button>
                  </div>

                  <div className={`grid gap-2.5 ${size === 16 ? 'sm:grid-cols-2' : 'sm:grid-cols-1'}`}>
                    {draftTeams.map((team, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <span className="w-7 text-xs font-mono-tabular font-bold text-accent text-right shrink-0">
                          #{idx + 1}
                        </span>
                        <input
                          type="text"
                          maxLength={18}
                          value={team}
                          aria-label={`Seed ${idx + 1} team name`}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftTeams((prev) => prev.map((x, i) => (i === idx ? val : x)));
                          }}
                          className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-well border border-fg/12 text-sm font-medium text-fg focus:outline-none focus:border-accent"
                        />
                        <button
                          type="button"
                          onClick={() => moveDraftTeam(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move seed ${idx + 1} up`}
                          className="min-h-[44px] min-w-[36px] rounded-xl bg-well text-muted hover:text-fg disabled:opacity-30 flex items-center justify-center shrink-0"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveDraftTeam(idx, 1)}
                          disabled={idx === draftTeams.length - 1}
                          aria-label={`Move seed ${idx + 1} down`}
                          className="min-h-[44px] min-w-[36px] rounded-xl bg-well text-muted hover:text-fg disabled:opacity-30 flex items-center justify-center shrink-0"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => randomizeOneName(idx)}
                          aria-label={`Randomize seed ${idx + 1} name`}
                          className="min-h-[44px] min-w-[36px] rounded-xl bg-well text-muted hover:text-accent flex items-center justify-center shrink-0"
                        >
                          <Dices className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Right Column: Live Round 1 Matchup Preview + Launch CTA */}
              <aside className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-panel space-y-5 lg:sticky lg:top-24">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-accent">
                    {seedingMode === 'random'
                      ? 'Sample Draw Preview'
                      : localeMode === 'swahili'
                        ? 'Hakiki ya Raundi ya 1'
                        : 'Round 1 Matchup Preview'}
                  </p>
                  <h2 className="text-lg font-display text-fg">
                    {draftTitle.trim() || 'Pub Night Championship'}
                  </h2>
                  <p className="text-xs text-muted">
                    {size} teams · {previewBracketSlots === 4 ? '2' : previewBracketSlots === 8 ? '3' : '4'} rounds ·{' '}
                    {questionsPerMatch} Qs per match{includeThirdPlace ? ' · 3rd-place playoff' : ''}
                  </p>
                </div>

                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {previewPairs.map((pair) => (
                    <div
                      key={pair.idx}
                      className="p-3 rounded-xl bg-well border border-fg/8 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="font-mono-tabular text-muted shrink-0">
                        M{pair.idx + 1}
                      </span>
                      <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                        <span className="font-semibold text-fg truncate">
                          {pair.a ? (
                            <>
                              <span className="text-accent font-mono-tabular mr-1">
                                #{pair.a.seed}
                              </span>
                              {pair.a.name}
                            </>
                          ) : (
                            <span className="text-muted/60">BYE</span>
                          )}
                        </span>
                        <span className="text-muted shrink-0">vs</span>
                        <span className="font-semibold text-fg truncate text-right">
                          {pair.b ? (
                            <>
                              {pair.b.name}
                              <span className="text-accent font-mono-tabular ml-1">
                                #{pair.b.seed}
                              </span>
                            </>
                          ) : (
                            <span className="text-good font-medium">BYE</span>
                          )}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {rudeName !== undefined && (
                  <p role="alert" className="text-base font-semibold text-bad">
                    {rudeName}: {localeMode === 'swahili' ? RUDE_NAME_MESSAGE_SW : RUDE_NAME_MESSAGE}
                  </p>
                )}
                <button
                  type="button"
                  data-tv-primary="launch"
                  onClick={handleLaunchTournament}
                  disabled={rudeName !== undefined}
                  className="w-full min-h-[54px] rounded-xl bg-gold text-ink font-bold text-base hover:bg-gold-hi transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Play className="w-5 h-5 fill-current" />
                  {localeMode === 'swahili'
                    ? `Anzisha Bracket ya Timu ${size}`
                    : `Launch ${size}-Team Bracket`}
                </button>
              </aside>
            </div>
          </div>
        )}

        {/* ACTIVE TOURNAMENT VIEW */}
        {saved && !showMatch && (
          <FitToScreen on={phoneControl}>
          <div className="space-y-6">
            {/* Optional Reset Confirmation */}
            {confirmReset && !phoneControl && (
              <div className="p-4 rounded-2xl bg-panel border-3 border-bad flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-fg">
                  Start a new tournament or run an immediate rematch with inverted seeds?
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleResetTournament('rematch')}
                    className="min-h-[40px] px-4 rounded-xl bg-gold text-ink text-xs font-bold whitespace-nowrap"
                  >
                    Rematch (Flip Seeds)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResetTournament('new')}
                    className="min-h-[40px] px-4 rounded-xl bg-tomato text-paper text-xs font-bold whitespace-nowrap"
                  >
                    Clear &amp; New Setup
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[40px] px-3 rounded-xl bg-well text-muted text-xs font-semibold whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Champion Podium Celebration */}
            {podium?.champion && (
              <>
                <CelebrationConfetti variant="victory" triggerKey={`champ-${podium.champion.id}`} />
                <section className="p-6 sm:p-8 rounded-3xl bg-panel border border-accent text-center space-y-5 winner-golden-aura">
                  <div className="space-y-2">
                    <Crown
                      className="w-10 h-10 text-accent mx-auto"
                      aria-hidden="true"
                    />
                    <p className="text-xs font-medium text-accent">
                      {localeMode === 'swahili' ? 'Bingwa wa Usiku wa Pub' : 'Pub Night Champion'}
                    </p>
                    <h1 className="text-3xl sm:text-5xl font-display text-balance">
                      {podium.champion.name}
                    </h1>
                    <p className="text-xs text-muted font-mono-tabular">
                      Seed #{podium.champion.seed} · {saved.title}
                    </p>
                  </div>

                  {/* Runner-up & 3rd Place Summary */}
                  <div className="flex flex-wrap items-center justify-center gap-6 text-sm">
                    {podium.runnerUp && (
                      <div className="flex items-center gap-2 text-fg">
                        <Award className="w-4 h-4 text-muted" aria-hidden="true" />
                        <span>
                          2nd: <strong>{podium.runnerUp.name}</strong>{' '}
                          <span className="font-mono-tabular text-xs text-muted">
                            #{podium.runnerUp.seed}
                          </span>
                        </span>
                      </div>
                    )}
                    {podium.thirdPlace && (
                      <div className="flex items-center gap-2 text-fg">
                        <Trophy className="w-4 h-4 text-accent/80" aria-hidden="true" />
                        <span>
                          3rd: <strong>{podium.thirdPlace.name}</strong>{' '}
                          <span className="font-mono-tabular text-xs text-muted">
                            #{podium.thirdPlace.seed}
                          </span>
                        </span>
                      </div>
                    )}
                  </div>

                  {!phoneControl && <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(waShareText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[46px] px-6 rounded-xl bg-[#25D366] text-[#0b1f13] font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      <Share2 className="w-4 h-4" />
                      Share Results
                    </a>
                    <button
                      type="button"
                      onClick={() => handleResetTournament('rematch')}
                      className="min-h-[46px] px-6 rounded-xl bg-well border border-fg/20 text-sm font-semibold text-fg whitespace-nowrap"
                    >
                      Rematch (Flip Seeds)
                    </button>
                  </div>}
                </section>
              </>
            )}

            {/* Tournament Header & Progress Strip */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-2xl sm:text-3xl font-display">
                  {saved.title}
                </h2>
                <p className="text-xs sm:text-sm text-muted">
                  {saved.teamCount} teams ·{' '}
                  {saved.seedingMode === 'seeded'
                    ? 'Seeded'
                    : saved.seedingMode === 'random'
                      ? 'Random draw'
                      : 'Manual order'}{' '}
                  · {getPackLocalizedTitle(getCuratedPackMeta(saved.packId), localeMode)} ·{' '}
                  {saved.questionsPerMatch} Qs/match
                </p>
              </div>

              {!phoneControl && <div className="flex flex-wrap items-center gap-2">
                {!progress?.hasAnyPlayed && (
                  <button
                    type="button"
                    onClick={handleReseedOpening}
                    className="min-h-[42px] px-3.5 rounded-xl bg-panel text-xs font-semibold text-accent hover:bg-raised flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Re-draw Round 1
                  </button>
                )}
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(waShareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-3.5 rounded-xl bg-panel text-xs font-semibold text-fg hover:bg-raised flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5 text-good" />
                  Share
                </a>
                <div className="flex sm:hidden items-center gap-1 p-1 rounded-xl bg-panel">
                  <button
                    type="button"
                    onClick={() => setActiveTab('bracket')}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap ${
                      activeTab === 'bracket' ? 'bg-gold text-ink' : 'text-muted'
                    }`}
                  >
                    Bracket
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('standings')}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap ${
                      activeTab === 'standings' ? 'bg-gold text-ink' : 'text-muted'
                    }`}
                  >
                    Standings
                  </button>
                </div>
              </div>}
            </div>

            {/* Real Progress KPI Strip */}
            {progress && !phoneControl && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-panel">
                  <p className="text-xs text-muted">Matches Played</p>
                  <p className="text-2xl font-bold font-mono-tabular text-fg mt-0.5">
                    {progress.completedPlayable} / {progress.playableTotal}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-panel">
                  <p className="text-xs text-muted">Teams Remaining</p>
                  <p className="text-2xl font-bold font-mono-tabular text-good mt-0.5">
                    {progress.remainingTeams}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-panel">
                  <p className="text-xs text-muted">Ready to Play</p>
                  <p className="text-2xl font-bold font-mono-tabular text-accent mt-0.5">
                    {progress.readyCount}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-panel">
                  <p className="text-xs text-muted">Top Scorer</p>
                  <p className="text-base font-bold text-fg truncate mt-1.5">
                    {standings[0]?.pointsFor
                      ? `${standings[0].team.name} (${standings[0].pointsFor})`
                      : '—'}
                  </p>
                </div>
              </div>
            )}

            {bracketFeedback && !phoneControl && (
              <p role="status" className="text-xs font-medium text-accent">
                {bracketFeedback}
              </p>
            )}

            {activeTab === 'bracket' ? (
              <BracketTree
                tournament={saved}
                localeMode={localeMode}
                onSelectMatch={openMatch}
                onReopenMatch={handleReopenMatch}
                readOnly={phoneControl}
              />
            ) : (
              <div className="rounded-2xl bg-panel overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-fg/10 text-xs text-muted">
                      <th className="py-3 px-4 font-medium">Pos</th>
                      <th className="py-3 px-4 font-medium">Team</th>
                      <th className="py-3 px-4 font-medium text-right">Seed</th>
                      <th className="py-3 px-4 font-medium text-right">W</th>
                      <th className="py-3 px-4 font-medium text-right">L</th>
                      <th className="py-3 px-4 font-medium text-right">PF</th>
                      <th className="py-3 px-4 font-medium text-right">PA</th>
                      <th className="py-3 px-4 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {standings.map((row, idx) => (
                      <tr
                        key={row.team.id}
                        className="border-b border-fg/6 last:border-b-0"
                      >
                        <td className="py-3 px-4 font-mono-tabular text-muted">{idx + 1}</td>
                        <td className="py-3 px-4 font-semibold text-fg">
                          {row.team.name}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-accent">
                          #{row.team.seed}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-good">
                          {row.wins}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-muted">
                          {row.losses}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-fg">
                          {row.pointsFor}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-muted">
                          {row.pointsAgainst}
                        </td>
                        <td className="py-3 px-4 text-right text-xs font-medium">
                          {row.isChampion ? (
                            <span className="text-accent">Champion</span>
                          ) : row.eliminated ? (
                            <span className="text-muted">Out</span>
                          ) : (
                            <span className="text-good">Active</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          </FitToScreen>
        )}

        {/* LIVE MATCH FACE-OFF ARENA */}
        {phoneControl && showMatch && snapshot.live && (
          <FitToScreen on>
            <CrowdMatch
              match={snapshot.live}
              pictureId={currentPrompt?.pictureId}
              swahili={localeMode === 'swahili'}
            />
          </FitToScreen>
        )}
        {!phoneControl && showMatch && saved && activeMatch?.teamA && activeMatch.teamB && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setActiveMatchId(null)}
                className="min-h-[44px] px-3.5 rounded-xl bg-panel text-xs font-semibold text-muted hover:text-fg whitespace-nowrap"
              >
                ← {localeMode === 'swahili' ? 'Rudi kwa Bracket' : 'Back to Bracket'}
              </button>
              <div className="text-right text-xs text-muted">
                <span className="font-semibold text-accent">
                  {activeMatch.isThirdPlace
                    ? '3rd-Place Playoff'
                    : localeMode === 'swahili'
                      ? getRoundLabelSw(activeMatch.roundIdx, saved.bracketSlots)
                      : getRoundLabel(activeMatch.roundIdx, saved.bracketSlots)}
                </span>{' '}
                ·{' '}
                <span className="font-mono-tabular">
                  Q{Math.min(qIdx + 1, faceOffQuestions.length)}/{faceOffQuestions.length}
                </span>
              </div>
            </div>

            {/* Live Team Scoreboard */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="p-4 rounded-2xl bg-panel space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-mono-tabular text-accent">
                      Seed #{activeMatch.teamA.seed}
                    </p>
                    <p className="font-bold text-sm sm:text-base text-fg truncate">
                      {activeMatch.teamA.name}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-3xl font-extrabold text-accent">
                    {scoreA}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustLiveScore('A', -1)}
                    disabled={scoreA <= 0}
                    aria-label={`Remove point from ${activeMatch.teamA.name}`}
                    className="min-h-[44px] w-12 rounded-xl bg-well text-sm font-bold text-muted hover:text-fg disabled:opacity-35"
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustLiveScore('A', 1)}
                    className="flex-1 min-h-[44px] rounded-xl bg-gold text-ink text-sm font-bold hover:bg-gold-hi"
                  >
                    +1 Point
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-panel border border-info/60 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-mono-tabular text-info">
                      Seed #{activeMatch.teamB.seed}
                    </p>
                    <p className="font-bold text-sm sm:text-base text-fg truncate">
                      {activeMatch.teamB.name}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-3xl font-extrabold text-info">
                    {scoreB}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustLiveScore('B', -1)}
                    disabled={scoreB <= 0}
                    aria-label={`Remove point from ${activeMatch.teamB.name}`}
                    className="min-h-[44px] w-12 rounded-xl bg-well text-sm font-bold text-muted hover:text-fg disabled:opacity-35"
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustLiveScore('B', 1)}
                    className="flex-1 min-h-[44px] rounded-xl bg-sky text-paper text-sm font-bold hover:opacity-90"
                  >
                    +1 Point
                  </button>
                </div>
              </div>
            </div>

            {/* Active Question Card */}
            {currentPrompt && localizedPrompt && (
              <div className="p-5 sm:p-6 rounded-2xl bg-panel space-y-5">
                {currentPrompt.pictureId && (
                  <div className="max-w-md mx-auto">
                    <Suspense fallback={null}>
                      <ReferencePhoto photoId={currentPrompt.pictureId} languageMix={localeMode === 'swahili' ? 'swahili' : 'english'} />
                    </Suspense>
                  </div>
                )}

                <div className="space-y-2">
                  {qIdx >= saved.questionsPerMatch && (
                    <p className="text-xs font-semibold text-accent">
                      Sudden-Death Tie-Breaker
                    </p>
                  )}
                  <h2 className="text-xl sm:text-3xl font-question leading-snug text-fg">
                    {localizedPrompt.promptText}
                  </h2>
                  {localeMode === 'x-sheng' && localizedPrompt.englishNote && (
                    <p className="text-xs text-muted">EN: {localizedPrompt.englishNote}</p>
                  )}
                </div>

                {answerShown ? (
                  <div className="p-4 rounded-xl bg-well border border-good/55 space-y-1.5">
                    <p className="text-xs font-semibold text-good">
                      {localeMode === 'swahili' ? 'Jibu' : 'Answer'}
                    </p>
                    <p className="text-lg font-bold text-fg">{localizedPrompt.answer}</p>
                    {localizedPrompt.culturalNote && (
                      <p className="text-xs text-muted">{localizedPrompt.culturalNote}</p>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    data-tv-primary={`answer-${qIdx}`}
                    onClick={() => {
                      soundFx.playReveal();
                      setAnswerShown(true);
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-well border border-accent/50 text-accent font-bold text-sm hover:bg-raised"
                  >
                    {localeMode === 'swahili' ? 'Onyesha Jibu' : 'Reveal Answer'}
                  </button>
                )}

                {!onLastQuestion ? (
                  <button
                    type="button"
                    data-tv-primary={answerShown ? `next-${qIdx}` : undefined}
                    onClick={handleNextQuestion}
                    className="w-full min-h-[48px] rounded-xl bg-raised text-fg font-semibold text-sm hover:bg-raised"
                  >
                    {localeMode === 'swahili'
                      ? 'Swali Linalofuata →'
                      : 'Next Face-Off Question →'}
                  </button>
                ) : (
                  <div className="pt-3 border-t border-fg/10 space-y-3">
                    {isTied && (
                      <button
                        type="button"
                        data-tv-primary={answerShown ? `result-${qIdx}` : undefined}
                        onClick={handleDrawTiebreaker}
                        className="w-full min-h-[48px] rounded-xl bg-pick border border-accent/55 text-accent font-bold text-sm flex items-center justify-center gap-2"
                      >
                        <Flag className="w-4 h-4" />
                        Tied {scoreA}–{scoreB} — Draw Sudden-Death Question
                      </button>
                    )}

                    <p className="text-xs text-muted text-center">
                      {isTied
                        ? 'Or manually advance the tie-break winner:'
                        : 'Advance match winner to the next round:'}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        data-tv-primary={answerShown && scoreA > scoreB ? `result-${qIdx}` : undefined}
                        onClick={() =>
                          crownMatchWinner(
                            activeMatch.teamA!.id,
                            qIdx >= saved.questionsPerMatch || isTied ? 'tiebreaker' : 'score'
                          )
                        }
                        className="min-h-[48px] rounded-xl bg-gold text-ink font-bold text-sm truncate px-3"
                      >
                        {activeMatch.teamA.name} Wins
                      </button>
                      <button
                        type="button"
                        data-tv-primary={answerShown && scoreB > scoreA ? `result-${qIdx}` : undefined}
                        onClick={() =>
                          crownMatchWinner(
                            activeMatch.teamB!.id,
                            qIdx >= saved.questionsPerMatch || isTied ? 'tiebreaker' : 'score'
                          )
                        }
                        className="min-h-[48px] rounded-xl bg-sky text-paper font-bold text-sm truncate px-3"
                      >
                        {activeMatch.teamB.name} Wins
                      </button>
                    </div>
                  </div>
                )}

                {/* Quick Walkover Override */}
                <div className="pt-2 flex flex-wrap items-center justify-center gap-4 text-xs text-muted">
                  <button
                    type="button"
                    onClick={() => crownMatchWinner(activeMatch.teamA!.id, 'walkover')}
                    className="hover:text-fg underline underline-offset-2"
                  >
                    Walkover: {activeMatch.teamA.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => crownMatchWinner(activeMatch.teamB!.id, 'walkover')}
                    className="hover:text-fg underline underline-offset-2"
                  >
                    Walkover: {activeMatch.teamB.name}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {phoneControl && <CrowdTextSize />}
      {phoneDialogOpen && (
        <ModeratorPhoneDialog
          link={cupLink}
          controlsHere={controlsHere}
          onControlsHere={takeControlHere}
          onClose={() => setPhoneDialogOpen(false)}
        />
      )}
    </div>
  );
}
