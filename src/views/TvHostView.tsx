import { useDarkOnly } from '../lib/theme';
import { isBluffFormat } from '../shared/types';
import { Fragment, Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '../lib/authContext';
import { aiAllowanceLine, hostAuthHeaders, useHostAccount } from '../lib/hostAccount';
import { BuyPassModal, usePassOptions } from '../components/BuyPassModal';
import { QRCodeSVG } from 'qrcode.react';
import {
  Volume2,
  VolumeX,
  Sparkles,
  Play,
  SkipForward,
  RotateCcw,
  Share2,
  ArrowLeft,
  CheckCircle2,
  WifiOff,
  Flag,
  Heart,
  Trash2,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  ChevronDown,
  Music,
  Pause,
  Megaphone,
  PartyPopper,
  Users,
  Shuffle,
  Mic,
  MicOff,
} from '../components/icons';
import { AgeGateModal } from '../components/AgeGateModal';
import { PartnerReveals } from '../components/PartnerReveals';
import { AvatarMark } from '../components/AvatarMark';
import { IcebreakerRuleCard } from '../components/IcebreakerRuleCard';
import { BrandLogo, BrandSymbol } from '../components/BrandMark';
import { ScoreMoments } from '../components/ScoreMoments';
import { namedMomentText, scoreMoments } from '../lib/scoreMoments';
import { BRAND_NAME } from '../shared/brand';
import { CelebrationConfetti } from '../components/CelebrationConfetti';
import { matchCountyLandmark } from '../components/art/CountyClashArt';
import { CountyLandmarkMedia } from '../components/art/CountyLandmarkMedia';
import { SETUP_STEPS, StepTrail } from '../components/kit/StepTrail';
import { NumberPlate } from '../components/kit/NumberPlate';
import { RankedNightNote, RankedNightSettings } from '../components/RankedNight';
import { RoomEnded } from '../components/RoomEnded';
import { RecapCardModal, championHeadline, computeAwards } from '../components/RecapCardModal';
import { ReportQuestionModal } from '../components/ReportQuestionModal';
import { hasConfirmed18Plus, mark18PlusConfirmed } from '../lib/deviceConsent';
import { soundFx } from '../lib/soundFx';
import {
  ignoreKeysForMs,
  isBackKey,
  isNextKey,
  isPauseKey,
  primaryActionForPhase,
  primaryActionHint,
  rankByScore,
  scoreBarPercent,
} from '../lib/tvControls';
import { focusForRemote, holdPresses, isDialogOpen } from '../lib/remoteNavigation';
import { useTvTextSize } from '../lib/useTvTextSize';
import { PhoneInControlDialog } from '../components/PhoneInControlDialog';
import { ChangeGameDialog } from '../components/ChangeGameDialog';
import { getCuratedPackMeta } from '../shared/packList';
import { useRoomSocket } from '../lib/useRoomSocket';
import { picturesForFormat, preloadPictures } from '../lib/imagePreload';

const RoundIntroCard = lazy(() =>
  import('../components/art/RoundIntroCard').then((m) => ({ default: m.RoundIntroCard }))
);
const MusicGenreArt = lazy(() =>
  import('../components/art/MusicGenreArt').then((m) => ({ default: m.MusicGenreArt }))
);
const RoundFormatIllustration = lazy(() =>
  import('../components/art/RoundFormatCards').then((m) => ({ default: m.RoundFormatIllustration }))
);
const ReferencePhoto = lazy(() =>
  import('../components/art/ReferencePhoto').then((m) => ({ default: m.ReferencePhoto }))
);
const PodiumIllustration = lazy(() =>
  import('../components/art/PodiumIllustration').then((m) => ({ default: m.PodiumIllustration }))
);
import {
  ENERGY_LABELS,
  FORMAT_META,
  MODE_LABELS,
  formatLabel,
  tierLabel,
  MUSIC_ERAS,
  MUSIC_THEMES,
  TIER_POINTS,
  normalizeLanguageMix,
  DIFFICULTY_LABELS,
  type EnergyLevel,
  type LanguageMix,
  type MusicEraFilter,
  type MusicThemeFilter,
  type OccasionType,
  type GamePhase,
  type PlayerPublic,
  type PlayMode,
  type PromptItem,
  type PublicRoomState,
} from '../shared/types';
import { podiumPlaces } from '../shared/podium';
import { carryingOnLine, changeGameLabel, gamesTogetherLine, nextGameLine, offersScoreChoice, startFreshLabel } from '../shared/playAgain';
import { joinNames, placeName } from '../lib/podiumText';
import { coupleRoundEnding, coupleRoundProgress, phoneMainAction } from '../lib/phoneHelpers';
import { coupleRoundCount } from '../shared/coupleRounds';
import { nameCategories, playsInRounds } from '../shared/events';
import { coupleRoundName, icebreakerPoints } from '../shared/icebreakerRules';
import { getUiCopy } from '../lib/uiCopy';
import { gameMood, useMood } from '../lib/mood';
import { loadRecentPromptIds, rememberPromptIds } from '../lib/recentPrompts';

type TvPrompt = NonNullable<PublicRoomState['currentPrompt']>;

/**
 * Keeps a screen's content inside the space available. A TV cannot scroll, so if
 * the content is taller than its area (long question, many players, a small
 * display) it is scaled down just enough to fit. When it already fits it is
 * simply centred and left at full size.
 */
function FitToHeight({ children }: { children: ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, top: 0 });

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const measure = () => {
      const available = outer.clientHeight;
      const needed = inner.offsetHeight;
      if (!available || !needed) return;
      const scale = needed > available ? Math.max(0.45, available / needed) : 1;
      const top = scale === 1 ? Math.floor((available - needed) / 2) : 0;
      setFit((prev) => (prev.scale === scale && prev.top === top ? prev : { scale, top }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={outerRef} className="flex-1 min-h-0 overflow-hidden">
      <div
        ref={innerRef}
        style={{
          transform: fit.scale < 1 ? `scale(${fit.scale})` : undefined,
          transformOrigin: 'top center',
          marginTop: fit.top,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Small "Press Space or →" line under the main button (large screens only). */
function KeyHint({ phase, phoneName }: { phase: GamePhase; phoneName?: string }) {
  const hint = primaryActionHint(phase);
  if (!hint) return null;
  return (
    <p className="hidden lg:block text-sm text-muted">
      Press {hint}
      {phoneName ? `, or use ${phoneName}'s phone` : ''}
    </p>
  );
}

/** One player: avatar, full name, and a clear done / still-working marker. */
function PlayerStatusChip({
  player,
  doneLabel = 'Answered',
  waitLabel = 'Thinking',
  compact = false,
}: {
  player: Pick<PlayerPublic, 'id' | 'name' | 'avatarId' | 'hasResponded' | 'connected'>;
  doneLabel?: string;
  waitLabel?: string;
  /** Tighter chip, used when many players share one row. */
  compact?: boolean;
}) {
  const done = player.hasResponded;
  return (
    <div
      className={`flex items-center gap-2 pl-1.5 rounded-full border font-semibold ${
        compact ? 'pr-2.5 py-1 text-sm' : 'pr-3.5 py-1.5 text-base'
      } ${
        done
          ? 'bg-panel border-transparent text-fg'
          : 'bg-raised border-transparent text-soft'
      }`}
    >
      <AvatarMark avatarId={player.avatarId} size={compact ? 30 : 40} />
      <span className={`${compact ? 'max-w-[6.5rem]' : 'max-w-[10rem]'} truncate`}>{player.name}</span>
      {done ? (
        <CheckCircle2 className="w-4 h-4 text-good" aria-label={doneLabel} />
      ) : !player.connected ? (
        <WifiOff className="w-4 h-4 text-muted" aria-label="Phone not connected" />
      ) : (
        <span className="w-2 h-2 rounded-full bg-gold animate-pulse" aria-label={waitLabel} />
      )}
    </div>
  );
}

/** The answer choices as large tiles, in the same order as on the phones. */
function OptionGrid({ options }: { options: string[] }) {
  return (
    <div className="grid sm:grid-cols-2 gap-2 sm:gap-4 text-left">
      {options.map((text, i) => {
        return (
          <div key={i} className="min-h-14 sm:min-h-[5.75rem] py-2 sm:py-3 px-5 sm:px-7 rounded-2xl bg-panel flex items-center">
            <span className="text-xl lg:text-[1.65rem] font-question text-fg leading-snug line-clamp-3">
              {text}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Couples: each partner's own question, side by side. */
function PartnerQuestions({ room }: { room: PublicRoomState }) {
  const mine = room.currentPrompt;
  const other = room.partnerPrompt;
  if (!mine || !other || !room.promptOwners) return null;
  const sw = normalizeLanguageMix(room.languageMix) === 'swahili';
  return (
    <div className="grid sm:grid-cols-2 gap-6 text-left items-start">
      {[mine, other].map((q, i) => {
        const owner = room.players.find((p) => p.id === room.promptOwners![i]);
        return (
          <section key={q.id} className="rounded-2xl bg-panel p-6 space-y-4 min-w-0">
            <p className="flex items-center gap-3 text-2xl font-display text-accent">
              {owner && <AvatarMark avatarId={owner.avatarId} size={48} />}
              <span className="truncate">{sw ? `Swali la ${owner?.name ?? ''}` : `${owner?.name ?? ''}’s question`}</span>
            </p>
            {q.pictureId && (
              <Suspense fallback={null}>
                <div className="max-w-sm rounded-xl overflow-hidden">
                  <ReferencePhoto photoId={q.pictureId} languageMix={room.languageMix} />
                </div>
              </Suspense>
            )}
            <h1 className="text-3xl font-question text-fg leading-tight">{q.prompt}</h1>
            <ul className="space-y-2">
              {(q.options ?? []).map((text, n) => (
                <li key={n} className="flex items-center min-h-[3.25rem] rounded-xl bg-well px-5 py-1.5">
                  <span className="text-xl font-question leading-snug">{text}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** County Clash question with no photo for its county: a big themed card instead of a generic picture. */
function CountyThemePanel({ category }: { category: string }) {
  return (
    <div className="aspect-[16/10] w-full rounded-lg mood-card text-fg flex items-center justify-center p-6 text-center">
      <p className="text-5xl leading-none font-display">{category}</p>
    </div>
  );
}

/** Large picture panel: landmark photo, music card, riddle art or the round's own artwork. */
function TvVisual({
  prompt,
  landmark,
  languageMix,
  compact = false,
}: {
  prompt: TvPrompt;
  landmark: ReturnType<typeof matchCountyLandmark>;
  languageMix?: LanguageMix;
  /** Smaller panel, so a long list of results below it still fits without scrolling. */
  compact?: boolean;
}) {
  return (
    <div
      className="w-full mx-auto rounded-2xl bg-panel p-3"
      style={compact ? { maxWidth: '55vh' } : undefined}
    >
      <Suspense fallback={<div className="aspect-[16/10] w-full rounded-2xl bg-panel" />}>
        {prompt.format === 'county_clash' && landmark ? (
          <CountyLandmarkMedia landmarkId={landmark.id} alt={landmark.label} />
        ) : prompt.format === 'county_clash' ? (
          <CountyThemePanel category={prompt.category ?? 'Geography'} />
        ) : prompt.format === 'name_the_jam' ? (
          <MusicGenreArt theme={prompt.musicTheme ?? prompt.category} era={prompt.musicEra} />
        ) : prompt.pictureId ? (
          <ReferencePhoto photoId={prompt.pictureId} languageMix={languageMix} />
        ) : (
          <RoundFormatIllustration format={prompt.format} />
        )}
      </Suspense>
    </div>
  );
}

interface TvHostViewProps {
  roomCode: string;
  hostSecret: string;
  onExitHome: () => void;
}

/** The empty seats to draw: enough to finish the row of four, and one whole row before anyone joins. */
function openSeats(taken: number, most: number): number {
  const shown = Math.min(most, Math.max(4, Math.ceil(taken / 4) * 4));
  return Math.max(0, shown - taken);
}

export function TvHostView({ roomCode, hostSecret, onExitHome }: TvHostViewProps) {
  useDarkOnly();
  const { roomState, connectionStatus, errorMsg, sendMessage } = useRoomSocket({
    roomCode,
    role: 'host',
    hostSecret,
  });
  useMood(gameMood(roomState?.phase, roomState?.currentPrompt?.format));

  const [muted, setMuted] = useState(() => soundFx.isMuted());
  const [beatEnabled, setBeatEnabled] = useState(() => soundFx.isPartyBeatEnabled());
  const [voiceEnabled, setVoiceEnabled] = useState(() => soundFx.isVoiceEnabled());
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [recapOpen, setRecapOpen] = useState(false);
  const [lobbyToolsOpen, setLobbyToolsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hypeBanner, setHypeBanner] = useState<string | null>(null);
  const lastHypeIdRef = useRef<number>(0);

  // AI Custom Round Generator state (preview -> host approval required)
  const { firebaseUser, openAuthModal } = useAuth();
  const { summary: hostAccount, setAi: setHostAi, setSummary: setHostSummary, refresh: refreshHost } = useHostAccount();
  const passOptions = usePassOptions();
  const [buyPassOpen, setBuyPassOpen] = useState(false);
  const aiLimitReached = hostAccount?.ai.remaining === 0;
  const [aiTopic, setAiTopic] = useState('');
  const [aiFormat, setAiFormat] = useState<
    'mixed' | 'kitendawili' | 'sheng_bluff' | 'pub_nostalgia' | 'icebreaker'
  >('mixed');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiApproving, setAiApproving] = useState(false);
  const [aiDraftPrompts, setAiDraftPrompts] = useState<PromptItem[]>([]);
  const [lastAiConfig, setLastAiConfig] = useState<{
    topic: string;
    format: 'mixed' | 'kitendawili' | 'sheng_bluff' | 'pub_nostalgia' | 'icebreaker';
  } | null>(null);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Content safety: 18+ age gate & question report dialog
  const [ageGateOpen, setAgeGateOpen] = useState(false);
  /** Couples with a question each: which of the two is being reported. */
  const [reportTwin, setReportTwin] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [phoneDialogOpen, setPhoneDialogOpen] = useState(false);
  const [reportedQuestionIds, setReportedQuestionIds] = useState<Record<string, boolean>>({});

  const prevPlayerCount = useRef(0);
  const prevPhase = useRef<string | null>(null);
  const lastTickSec = useRef<number>(-1);
  const phaseChangedAt = useRef<number>(Date.now());
  const aiAbortRef = useRef<AbortController | null>(null);

  const joinUrl = `${window.location.origin}/?join=${roomCode}`;

  // Remember what this screen has shown, so the same people do not meet it again soon.
  const shownPrompt = roomState?.currentPrompt;
  const shownId = shownPrompt && !shownPrompt.ownCategory && !shownPrompt.isAiGenerated ? shownPrompt.id : null;
  const twinId = roomState?.partnerPrompt?.id;
  useEffect(() => {
    if (shownId) rememberPromptIds(twinId ? [shownId, twinId] : [shownId]);
  }, [shownId, twinId]);

  // Drafts waiting to be checked must not be hidden by closing the settings.
  const showSettings = settingsOpen || aiDraftPrompts.length > 0;

  // So that a game started from a phone also skips what this screen showed lately.
  const inLobby = roomState?.phase === 'LOBBY';
  useEffect(() => {
    if (inLobby) sendMessage({ type: 'host:remember', hostSecret, recentIds: loadRecentPromptIds() });
  }, [inLobby, hostSecret, sendMessage]);

  // Once a picture round starts, fetch the rest of its pictures in the background,
  // so the next questions show their photo at once instead of loading on screen.
  const pictureFormat = roomState?.currentPrompt?.format;
  useEffect(() => {
    const items = picturesForFormat(pictureFormat);
    if (items.length === 0) return;
    const id = window.setTimeout(() => preloadPictures(items), 1500);
    return () => window.clearTimeout(id);
  }, [pictureFormat]);

  useEffect(() => {
    return () => {
      aiAbortRef.current?.abort();
      soundFx.stopPartyBeat();
    };
  }, []);

  // Before the new screen is drawn: a quick second press could otherwise reach its button first.
  useLayoutEffect(() => {
    if (!roomState) return;
    if (roomState.players.length > prevPlayerCount.current) {
      soundFx.playJoin();
    }
    prevPlayerCount.current = roomState.players.length;

    // The podium is one phase with several screens.
    const step = roomState.phase + (roomState.podium?.shown.length ?? '');
    if (prevPhase.current !== step) {
      // Also covers a game started from a phone, where nobody presses anything here.
      if (prevPhase.current === 'LOBBY') soundFx.startPartyBeat();
      if (
        roomState.phase === 'TEGA_RITUAL' ||
        roomState.phase === 'BLUFF_WRITE' ||
        roomState.phase === 'QUESTION_ACTIVE'
      ) {
        soundFx.playTransition();
      } else if (roomState.phase === 'ROUND_REVEAL') {
        if ((roomState.reveal?.winners.length ?? 0) > 0) {
          soundFx.playCorrect();
        } else {
          soundFx.playWrong();
        }
      } else if (roomState.phase === 'SCOREBOARD' || roomState.phase === 'PODIUM') {
        soundFx.playScoreboardFanfare();
      } else if (roomState.phase === 'GAME_OVER') {
        soundFx.playVictory();
      }
      prevPhase.current = step;
      phaseChangedAt.current = Date.now();
      holdPresses(ignoreKeysForMs(roomState.phase));
    }
  }, [roomState]);

  useEffect(() => {
    const hype = roomState?.hypeEvent;
    if (!hype || hype.id === lastHypeIdRef.current) return;
    lastHypeIdRef.current = hype.id;
    if (hype.kind === 'horn') soundFx.playHornHype();
    else if (hype.kind === 'buzzer') soundFx.playBuzzer();
    else soundFx.playCrowdCheer();
    setHypeBanner(hype.label);
    const id = window.setTimeout(() => setHypeBanner(null), 1800);
    return () => window.clearTimeout(id);
  }, [roomState?.hypeEvent]);

  useEffect(() => {
    if (!roomState?.timerEndsAt || roomState.isPaused) {
      if (!roomState?.isPaused) setSecondsLeft(0);
      return;
    }
    const updateTimer = () => {
      const rem = Math.max(0, Math.ceil((roomState.timerEndsAt! - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem > 0 && rem <= 5 && rem !== lastTickSec.current && roomState.phase === 'QUESTION_ACTIVE') {
        lastTickSec.current = rem;
        soundFx.playTick();
        soundFx.speakCountdown(rem, roomState.languageMix);
      }
    };
    updateTimer();
    const interval = setInterval(updateTimer, 250);
    return () => clearInterval(interval);
  }, [roomState?.timerEndsAt, roomState?.phase, roomState?.isPaused, roomState?.languageMix]);

  const handleToggleMute = () => {
    const next = soundFx.toggleMute();
    setMuted(next);
  };

  const handleToggleBeat = () => {
    const next = soundFx.togglePartyBeat();
    setBeatEnabled(next);
  };

  const handleToggleVoice = () => {
    const next = soundFx.toggleVoice();
    setVoiceEnabled(next);
  };

  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  useTvTextSize();

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // Keyboard, presentation clicker and TV remote control. See src/lib/tvControls.ts.
  const rootRef = useRef<HTMLDivElement>(null);
  const currentPhase = roomState?.phase ?? null;
  const playerCount = roomState?.players.length ?? 0;
  const roundIndex = roomState?.roundIndex ?? 0;
  const podiumShown = roomState?.podium?.shown.length ?? 0;
  const gamesInScores = roomState?.gamesInScores ?? 0;
  const isPaused = Boolean(roomState?.isPaused);
  const modalOpen = ageGateOpen || reportOpen || recapOpen || categoriesOpen || phoneDialogOpen;

  // Exit takes two presses, so a slip on the remote cannot end the game.
  const [exitArmed, setExitArmed] = useState(false);
  useEffect(() => {
    if (!exitArmed) return;
    const id = window.setTimeout(() => setExitArmed(false), 3000);
    return () => window.clearTimeout(id);
  }, [exitArmed]);
  const handleExitPress = () => {
    if (exitArmed) onExitHome();
    else setExitArmed(true);
  };

  // Each screen starts with its main button highlighted, so OK does the obvious thing.
  const hasPlayers = playerCount > 0;
  useEffect(() => {
    if (!currentPhase || modalOpen) return;
    const id = window.requestAnimationFrame(() => {
      const root = rootRef.current;
      if (!root) return;
      const active = document.activeElement as HTMLElement | null;
      // Leave the host alone while they are typing or choosing in the lobby tools.
      if (active && root.contains(active) && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) return;
      const primary = (root.querySelector('[data-tv-scope]') ?? root).querySelector<HTMLElement>(
        '[data-tv-primary]:not([disabled])'
      );
      if (primary) focusForRemote(primary);
    });
    return () => window.cancelAnimationFrame(id);
  }, [currentPhase, roundIndex, hasPlayers, gamesInScores, modalOpen, isPaused]);

  const togglePause = () => sendMessage({ type: 'host:pause_timer', hostSecret });

  useEffect(() => {
    if (!currentPhase) return;
    const onKeyDown = (e: KeyboardEvent) => {
      // The arrows, and every key while a dialog is open, belong to remoteNavigation.ts.
      if (modalOpen || isDialogOpen()) return;
      const target = e.target as HTMLElement | null;
      const info = {
        key: e.key,
        repeat: e.repeat,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        targetTag: target?.tagName ?? '',
        targetEditable: Boolean(target?.isContentEditable),
      };
      const typing =
        info.targetEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(info.targetTag);
      const plain = !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !typing;
      if (plain && (e.key === 'f' || e.key === 'F')) {
        toggleFullscreen();
        return;
      }
      if (plain && (e.key === 'm' || e.key === 'M')) {
        handleToggleMute();
        return;
      }
      if (plain && (e.key === 'b' || e.key === 'B')) {
        handleToggleBeat();
        return;
      }

      const timed = currentPhase === 'QUESTION_ACTIVE' || currentPhase === 'BLUFF_WRITE';
      if (isPauseKey(info) || isBackKey(info)) {
        if (timed) {
          e.preventDefault();
          togglePause();
        } else if (isBackKey(info) && e.key !== 'Escape') {
          // Stop Backspace or the remote's Back from leaving the game page.
          e.preventDefault();
        }
        return;
      }

      // Just after a screen changes, OK and Space are swallowed, so a press meant
      // for the last screen cannot reveal this question's answer.
      const tooSoon = Date.now() - phaseChangedAt.current < ignoreKeysForMs(currentPhase);
      if (tooSoon && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        return;
      }

      if (!isNextKey(info) || tooSoon) return;
      // While paused, "go on" means resume. It must not end the question.
      if (isPaused) {
        e.preventDefault();
        togglePause();
        return;
      }
      const action = primaryActionForPhase(currentPhase, playerCount);
      if (!action) return;
      e.preventDefault();
      soundFx.startPartyBeat();
      sendMessage({ type: `host:${action}`, hostSecret, podiumShown } as Parameters<typeof sendMessage>[0]);
    };
    // Capture phase, so an early OK is stopped before the focused button sees it.
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [currentPhase, podiumShown, playerCount, modalOpen, hostSecret, sendMessage, isPaused]);

  const requestAiDrafts = async (
    topicText: string,
    formatChoice: 'mixed' | 'kitendawili' | 'sheng_bluff' | 'pub_nostalgia' | 'icebreaker'
  ) => {
    const cleanTopic = topicText.trim().slice(0, 80);
    if (!cleanTopic || !roomState) return;

    aiAbortRef.current?.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;
    let didTimeout = false;
    const timeoutId = window.setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, 20_000);

    setLastAiConfig({ topic: cleanTopic, format: formatChoice });
    setAiLoading(true);
    setAiError(null);
    setAiMessage(null);

    try {
      const res = await fetch('/api/ai/generate-round', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...(await hostAuthHeaders(firebaseUser)) },
        signal: controller.signal,
        body: JSON.stringify({
          roomCode,
          hostSecret,
          topic: cleanTopic,
          mode: roomState.mode,
          occasion: roomState.occasion,
          energy: roomState.energy,
          languageMix: roomState.languageMix,
          format: formatChoice,
          count: 4,
        }),
      });
      const data = await res.json().catch(() => null);
      if (data?.ai) setHostAi(data.ai);
      if (!res.ok) {
        throw new Error(data?.error || 'Could not generate AI prompts right now. Please tap Retry.');
      }
      if (!Array.isArray(data?.prompts) || data.prompts.length === 0) {
        throw new Error('No AI prompts were returned. Please tap Retry.');
      }
      setAiDraftPrompts(data.prompts);
      setAiMessage('Review and edit these drafts before adding them to the TV.');
    } catch (err) {
      if (didTimeout || (err instanceof Error && err.name === 'AbortError')) {
        setAiError('Taking too long — timed out after 20 seconds. Please tap Retry or try a shorter topic.');
      } else {
        setAiError(err instanceof Error ? err.message : 'AI generation failed. Please tap Retry.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (aiAbortRef.current === controller) {
        aiAbortRef.current = null;
      }
      setAiLoading(false);
    }
  };

  const handleGenerateAiRound = async (e: React.FormEvent) => {
    e.preventDefault();
    await requestAiDrafts(aiTopic, aiFormat);
  };

  const handleApproveAiDrafts = async () => {
    if (aiDraftPrompts.length === 0) return;
    setAiApproving(true);
    setAiError(null);
    try {
      const res = await fetch(`/api/rooms/${roomCode}/ai-prompts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hostSecret,
          prompts: aiDraftPrompts,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not approve AI prompts.');
      setAiMessage(`Approved ${data.count} AI generated prompts for this room.`);
      setAiDraftPrompts([]);
      setAiTopic('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not add approved prompts.');
    } finally {
      setAiApproving(false);
    }
  };

  const handleSelectEnergy = (nextEnergy: EnergyLevel) => {
    if (nextEnergy === 'savage' && !hasConfirmed18Plus()) {
      setAgeGateOpen(true);
      return;
    }
    sendMessage({ type: 'host:update_config', hostSecret, energy: nextEnergy });
  };

  if (connectionStatus === 'ended') {
    return (
      <RoomEnded
        large
        players={roomState?.players ?? []}
        sw={normalizeLanguageMix(roomState?.languageMix) === 'swahili'}
        onExitHome={onExitHome}
      />
    );
  }

  if (!roomState) {
    return (
      <div className="min-h-screen text-fg flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <p className="text-sm text-accent">Connecting TV Host Screen</p>
          <p className="text-2xl font-display">Setting up Room {roomCode}...</p>
          {errorMsg && <p className="text-sm text-bad">{errorMsg}</p>}
        </div>
      </div>
    );
  }

  const phoneName = roomState.players.find((p) => p.id === roomState.controllerId && p.connected)?.name;
  const prompt = roomState.currentPrompt;
  const reported = reportTwin && roomState.partnerPrompt ? roomState.partnerPrompt : prompt;
  const timerPct =
    roomState.timerEndsAt && roomState.timerDurationMs > 0
      ? Math.max(0, Math.min(100, ((roomState.timerEndsAt - Date.now()) / roomState.timerDurationMs) * 100))
      : 0;

  const getTvPromptFontClass = (text: string) => {
    if (text.length <= 55) return 'text-3xl sm:text-4xl lg:text-5xl';
    if (text.length <= 95) return 'text-2xl sm:text-3xl lg:text-4xl';
    if (text.length <= 145) return 'text-xl sm:text-2xl lg:text-3xl';
    return 'text-lg sm:text-xl lg:text-2xl';
  };

  const isScrollLockedPhase = roomState.phase !== 'LOBBY' && roomState.phase !== 'GAME_OVER';
  // The final screen must fit a TV without scrolling, but may scroll when a phone is the host screen.
  const frameHeight = isScrollLockedPhase
    ? 'h-dvh overflow-hidden'
    : roomState.phase === 'GAME_OVER'
      ? 'min-h-dvh min-[900px]:h-dvh min-[900px]:overflow-hidden'
      : 'min-h-screen';
  const showIntroOverlay =
    Boolean(prompt) &&
    // Couples rounds are introduced once, not before each of their questions.
    (roomState.coupleRound?.question ?? 1) === 1 &&
    (roomState.phase === 'TEGA_RITUAL' ||
      roomState.phase === 'BLUFF_WRITE' ||
      roomState.phase === 'QUESTION_ACTIVE');
  const countyLandmark =
    prompt?.format === 'county_clash'
      ? matchCountyLandmark(prompt.countyName ?? roomState.reveal?.countyName, prompt.id)
      : null;
  const isPictureQuestion = Boolean(
    prompt &&
      ((prompt.format === 'county_clash' && countyLandmark) ||
        prompt.pictureId)
  );

  const sw = normalizeLanguageMix(roomState.languageMix) === 'swahili';
  const copy = getUiCopy(roomState.languageMix);
  const performer = roomState.players.find((p) => p.id === prompt?.performerId);
  const roundName = prompt
    ? prompt.ownCategory ??
      (roomState.mode === 'couples' && prompt.icebreakerSubType
        ? coupleRoundName(prompt.icebreakerSubType, sw)
        : formatLabel(prompt.format, roomState.languageMix))
    : '';
  const joinHost = window.location.host;
  const moments = scoreMoments(roomState.reveal, roomState.players);

  return (
    <div
      ref={rootRef}
      className={`tv-root ${frameHeight} relative text-fg tv-safe-zone flex flex-col justify-between gap-4`}
    >
      {hypeBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-6 py-2.5 rounded-xl bg-gold text-ink font-display text-2xl score-pop-anim">
          {hypeBanner}
        </div>
      )}

      {categoriesOpen && (roomState.phase === 'LOBBY' || roomState.phase === 'GAME_OVER') && (
        <ChangeGameDialog
          room={roomState}
          onSave={(change) => {
            sendMessage({ type: 'host:update_config', hostSecret, ...change });
            setCategoriesOpen(false);
          }}
          onClose={() => setCategoriesOpen(false)}
        />
      )}
      {phoneDialogOpen && roomState.phase === 'LOBBY' && (
        <PhoneInControlDialog
          players={roomState.players}
          controllerId={roomState.controllerId}
          onPick={(playerId) => {
            sendMessage({ type: 'host:set_controller', hostSecret, playerId });
            setPhoneDialogOpen(false);
          }}
          onClose={() => setPhoneDialogOpen(false)}
        />
      )}
      {buyPassOpen && passOptions && (
        <BuyPassModal
          options={passOptions}
          onClose={() => setBuyPassOpen(false)}
          onPaid={(host) => {
            if (host) setHostSummary(host);
            else void refreshHost();
          }}
        />
      )}
      {showIntroOverlay && prompt && (
        <Suspense fallback={null}>
          <RoundIntroCard
            roundKey={`${roomState.roundIndex}-${prompt.id}`}
            roundNumber={roomState.roundIndex + 1}
            totalRounds={roomState.totalRounds}
            format={prompt.format}
            ownCategory={prompt.ownCategory}
            coupleRound={roomState.coupleRound}
            coupleKind={roomState.mode === 'couples' ? prompt.icebreakerSubType : undefined}
            isDoublePoints={roomState.isDoublePoints}
            languageMix={roomState.languageMix}
          />
        </Suspense>
      )}

      {/* Large enough to read across a room. The question stays faintly visible behind it. */}
      {isPaused && !modalOpen && (
        <div
          data-tv-scope
          role="status"
          className="fixed inset-0 z-[45] flex flex-col items-center justify-center gap-10 p-8 text-center bg-black/75"
        >
          <p className={`font-display leading-none text-fg ${sw ? 'text-[clamp(2.4rem,9vw,12rem)]' : 'text-[clamp(3rem,15vw,20rem)]'}`}>
            {sw ? 'Imesimamishwa' : 'Paused'}
          </p>
          <button
            type="button"
            data-tv-primary
            onClick={togglePause}
            className="min-h-[3.5rem] px-10 py-3 rounded-xl bg-gold text-ink text-xl font-bold flex items-center gap-2.5 hover:bg-gold-hi whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" />
            {sw ? 'Endelea' : 'Resume'}
          </button>
        </div>
      )}

      {roomState.phase === 'ROUND_REVEAL' && moments.length > 0 && (
        <ScoreMoments key={`${roomState.roundIndex}`}>
          {moments.slice(0, 2).map((m) => (
            <p
              key={m.playerId + m.kind}
              className="px-8 py-3 rounded-2xl bg-gold text-ink font-display text-3xl lg:text-4xl score-pop-anim"
            >
              {namedMomentText(m, sw)}
            </p>
          ))}
        </ScoreMoments>
      )}

      {/* Top bar: what game this is, where we are, and how to join. */}
      <header className="screen-head screen-head-padded z-10 flex items-center justify-between flex-wrap sm:flex-nowrap gap-x-6 gap-y-3 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={handleExitPress}
            aria-label={exitArmed ? 'Press again to leave the game' : 'Leave the game'}
            className={`min-h-[2.6rem] px-3 rounded-lg text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              exitArmed
                ? 'bg-tomato text-paper'
                : 'bg-panel text-muted hover:text-fg'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            {exitArmed ? 'Press again to leave' : 'Exit'}
          </button>
          {roomState.phase === 'LOBBY' ? (
            <BrandLogo size="lg" />
          ) : roomState.phase === 'GAME_OVER' ? (
            // People photograph this screen, so it says what the game is and where to find it.
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 min-w-0">
              <BrandLogo size="lg" />
              <span className="text-xl font-semibold text-fg">{joinHost}</span>
            </div>
          ) : (
            <BrandSymbol className="size-10" label={BRAND_NAME} />
          )}
          {roomState.phase !== 'LOBBY' && roomState.phase !== 'GAME_OVER' && roomState.phase !== 'PODIUM' && (
            <span className="text-lg text-soft tabular-nums whitespace-nowrap">
              {roomState.coupleRound ? (
                coupleRoundProgress(roomState.coupleRound, sw)
              ) : (
                <>
                  {sw ? 'Raundi' : 'Round'} {roomState.roundIndex + 1}{' '}
                  <span className="text-muted">/ {roomState.totalRounds}</span>
                </>
              )}
            </span>
          )}
        </div>

        {roomState.phase === 'LOBBY' && <StepTrail steps={SETUP_STEPS} at={3} className="max-xl:hidden" />}

        <div className="flex items-center gap-2 max-sm:w-full max-sm:justify-between sm:shrink-0">
          {roomState.phase !== 'LOBBY' && (
            <span className="sm:mr-3 text-base text-muted whitespace-nowrap">
              {sw ? 'Jiunge' : 'Join'}: {roomState.phase !== 'GAME_OVER' && <span className="max-sm:hidden">{joinHost} · </span>}
              <NumberPlate code={roomState.code} className="ml-1 text-xl align-middle" />
            </span>
          )}
          <button
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
            title="Full screen (F)"
            className="min-h-[2.6rem] min-w-[2.6rem] flex items-center justify-center rounded-lg bg-panel text-muted hover:text-fg"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={handleToggleVoice}
            aria-label={voiceEnabled ? 'Turn off spoken countdown' : 'Turn on spoken countdown'}
            title="Spoken countdown"
            className={`min-h-[2.6rem] min-w-[2.6rem] flex items-center justify-center rounded-lg ${
              voiceEnabled && !muted ? 'bg-raised text-fg' : 'bg-panel text-muted'
            }`}
          >
            {voiceEnabled && !muted ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </button>
          <button
            onClick={handleToggleBeat}
            aria-label={beatEnabled ? 'Turn off background music' : 'Turn on background music'}
            title="Background music (B)"
            className={`min-h-[2.6rem] min-w-[2.6rem] flex items-center justify-center rounded-lg ${
              beatEnabled && !muted ? 'bg-raised text-fg' : 'bg-panel text-muted'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>
          <button
            onClick={handleToggleMute}
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            title="Sound (M)"
            className={`min-h-[2.6rem] min-w-[2.6rem] flex items-center justify-center rounded-lg ${
              muted ? 'bg-panel text-muted' : 'bg-raised text-fg'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {connectionStatus === 'reconnecting' && (
        <div className="px-4 py-2 rounded-xl bg-tomato/20 border border-bad/40 text-sm text-fg text-center">
          Reconnecting host screen to room {roomState.code}...
        </div>
      )}

      {/* LOBBY: how to join, who is in, start. */}
      {roomState.phase === 'LOBBY' && (
        <main className="relative z-10 flex-1 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 items-start py-2">
          {/* Left: how to join. Stays in view while the host scrolls through the settings. */}
          <section className="bg-panel rounded-3xl p-4 flex flex-col items-center text-center gap-2.5 lg:sticky lg:top-4">
            <div>
              <h1 className="text-[2rem] font-display leading-tight">Join on your phone</h1>
              <p className="text-lg text-soft">No app needed. Any phone browser works.</p>
            </div>
            <div className="p-3 bg-fg rounded-2xl">
              <QRCodeSVG
                value={joinUrl}
                size={256}
                bgColor="#ffffff"
                fgColor="#1a1420"
                className="size-48 lg:max-[1360px]:size-40"
              />
            </div>
            <p className="text-xl text-soft">
              Scan the code, or go to{' '}
              <span className="text-fg font-semibold">
                {/* A long address may break after a dot, never in the middle of a word. */}
                {joinHost.split('.').map((part, i) => (
                  <Fragment key={i}>
                    {i > 0 && (
                      <>
                        .<wbr />
                      </>
                    )}
                    {part}
                  </Fragment>
                ))}
              </span>{' '}
              and enter
            </p>
            {/* Sized to the card, so that even WMWM stays inside it. */}
            <div className="@container w-full">
              <NumberPlate code={roomState.code} className="text-[min(4.5rem,20cqw)]" />
            </div>
          </section>

          {/* Right: players, start, settings */}
          <section className="flex flex-col gap-5 rounded-3xl bg-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-3xl font-display">
                {roomState.players.length === 0
                  ? 'Waiting for players'
                  : `${roomState.players.length} ${roomState.players.length === 1 ? 'player' : 'players'} in`}
              </h2>
              <p className="text-base text-muted">
                {roomState.mode === 'couples'
                  ? 'Couples: 2 players'
                  : roomState.mode === 'squad'
                  ? 'Up to 8 players'
                  : 'Up to 8 players, then everyone else joins the audience'}
              </p>
            </div>

            {roomState.teamMode?.enabled && (
              <div className="grid grid-cols-2 gap-3">
                <div className="px-4 py-2.5 rounded-lg bg-pick flex items-center justify-between">
                  <span className="text-base font-bold text-accent">{roomState.teamMode.names.A}</span>
                  <span className="text-sm tabular-nums text-soft">
                    {Object.values(roomState.teamMode.assignments).filter((t) => t === 'A').length} players
                  </span>
                </div>
                <div className="px-4 py-2.5 rounded-lg bg-sky/15 flex items-center justify-between">
                  <span className="text-base font-bold text-info">{roomState.teamMode.names.B}</span>
                  <span className="text-sm tabular-nums text-soft">
                    {Object.values(roomState.teamMode.assignments).filter((t) => t === 'B').length} players
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {roomState.players.map((p) => {
                const team = roomState.teamMode?.assignments[p.id];
                return (
                  <div
                    key={p.id}
                    className={`flex flex-col items-center justify-center text-center gap-1 p-2 min-h-[7.5rem] rounded-2xl bg-well min-w-0 ${
                      roomState.teamMode?.enabled
                        ? team === 'B'
                          ? 'ring-2 ring-info/60'
                          : 'ring-2 ring-accent/60'
                        : ''
                    }`}
                  >
                    <AvatarMark avatarId={p.avatarId} size={56} />
                    <p className="w-full text-lg font-bold leading-tight truncate">{p.name}</p>
                        {roomState.teamMode?.enabled ? (
                          <button
                            type="button"
                            onClick={() =>
                              sendMessage({
                                type: 'host:assign_team',
                                hostSecret,
                                playerId: p.id,
                                team: team === 'B' ? 'A' : 'B',
                              })
                            }
                            className={`text-sm font-semibold hover:underline ${
                              team === 'B' ? 'text-info' : 'text-accent'
                            }`}
                          >
                            {team === 'B' ? roomState.teamMode.names.B : roomState.teamMode.names.A} · Swap
                          </button>
                        ) : (
                          <p className="text-sm text-muted leading-tight">
                            {gamesInScores > 0 && <span className="font-bold text-fg tabular-nums">{p.score} · </span>}
                            {p.connected ? (p.spiceOptIn ? 'Spicy questions on' : 'Ready') : 'Reconnecting...'}
                          </p>
                        )}
                  </div>
                );
              })}
              {/* Seats still free, a row at a time, so that the start button stays in sight. */}
              {Array.from({ length: openSeats(roomState.players.length, roomState.mode === 'couples' ? 2 : 8) }, (_, i) => (
                <div
                  key={`open-${i}`}
                  aria-hidden="true"
                  className="flex items-center justify-center min-h-[7.5rem] rounded-2xl border-2 border-dashed border-fg/25 text-base text-muted"
                >
                  Open
                </div>
              ))}
            </div>

            {gamesInScores > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-well">
                <p className="text-lg font-semibold">{carryingOnLine(gamesInScores, sw)}</p>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:clear_scores', hostSecret })}
                  className="min-h-[2.75rem] px-5 rounded-lg bg-raised text-base font-semibold text-fg whitespace-nowrap"
                >
                  {startFreshLabel(sw)}
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-4">
              <p className="text-base text-muted">
                {roomState.eventName ? `${roomState.eventName} · ` : ''}
                {playsInRounds(roomState.mode, roomState.formats)
                  ? `${coupleRoundCount(roomState.totalRounds)} rounds, ${roomState.totalRounds} questions`
                  : `${roomState.totalRounds} questions`}
                {roomState.mode === 'couples' && roomState.spiceActive ? ' · spicy questions on' : ''}
              </p>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <button
                  data-tv-primary
                  onClick={() => {
                    soundFx.startPartyBeat();
                    sendMessage({ type: 'host:start_game', hostSecret, recentIds: loadRecentPromptIds() });
                  }}
                  disabled={roomState.players.length < 1}
                  className="min-h-[3.5rem] px-10 py-3 rounded-xl bg-gold text-ink font-bold text-xl flex items-center gap-2.5 hover:bg-gold-hi transition-colors disabled:opacity-40 whitespace-nowrap"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Start game
                </button>
                {roomState.players.length >= 1 && <KeyHint phase={roomState.phase} phoneName={phoneName} />}
              </div>
            </div>

            {/* Settings, each row labelled so it is clear what it changes. */}
            <div className="pt-5 border-t border-fg/10 space-y-3">
              <div className="grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center gap-1.5 sm:gap-3">
                <span className="text-base text-muted">Phone in charge</span>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-base font-semibold truncate">
                    {phoneName ??
                      (roomState.players.length === 0 && roomState.occasion !== 'pub'
                        ? 'First player to join'
                        : 'Nobody, this screen only')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPhoneDialogOpen(true)}
                    disabled={roomState.players.length === 0}
                    className="min-h-[2.75rem] px-4 rounded-lg bg-well text-sm font-semibold text-soft hover:text-fg whitespace-nowrap disabled:opacity-40"
                  >
                    Choose phone
                  </button>
                </div>
              </div>

              {roomState.ranked ? (
                <RankedNightSettings
                  languageMix={roomState.languageMix}
                  onLanguage={(languageMix) => sendMessage({ type: 'host:update_config', hostSecret, languageMix })}
                />
              ) : (
              <>
              <div className="grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center gap-1.5 sm:gap-3">
                <span className="text-base text-muted">Categories</span>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-base font-semibold">
                    {[
                      roomState.ownCategory && `${roomState.ownCategory.name} (${roomState.ownCategory.count})`,
                      !roomState.formats
                        ? getCuratedPackMeta(roomState.packId).titleEn
                        : roomState.formats.length > 0 && nameCategories(roomState.formats, (f) => formatLabel(f, roomState.languageMix)),
                    ]
                      .filter(Boolean)
                      .join(' and ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCategoriesOpen(true)}
                    className="min-h-[2.75rem] px-4 rounded-lg bg-well text-sm font-semibold text-soft hover:text-fg"
                  >
                    {changeGameLabel(sw)}
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center gap-1.5 sm:gap-3">
                <span className="text-base text-muted">Settings</span>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-base font-semibold">
                    {[
                      MODE_LABELS[roomState.mode],
                      DIFFICULTY_LABELS[roomState.difficulty],
                      normalizeLanguageMix(roomState.languageMix) === 'swahili' ? 'Kiswahili' : 'English',
                      roomState.teamMode?.enabled && 'Two teams',
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen((open) => !open)}
                    aria-expanded={showSettings}
                    className="min-h-[2.75rem] px-4 rounded-lg bg-well text-sm font-semibold text-soft hover:text-fg whitespace-nowrap flex items-center gap-2"
                  >
                    {showSettings ? 'Hide settings' : 'Change settings'}
                    <ChevronDown className={`w-4 h-4 ${showSettings ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </div>

              {showSettings && (
              <>
              <div className="grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center gap-1.5 sm:gap-3">
                <span className="text-base text-muted">Group</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['couples', 'squad', 'big_room'] as PlayMode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() =>
                        sendMessage({
                          type: 'host:update_config',
                          hostSecret,
                          mode: m,
                          occasion: (m === 'couples' ? 'couples' : m === 'big_room' ? 'pub' : 'squad') as OccasionType,
                        })
                      }
                      aria-pressed={roomState.mode === m}
                      className={`min-h-[2.75rem] px-1 sm:px-3 rounded-lg text-sm font-semibold whitespace-nowrap ${
                        roomState.mode === m
                          ? 'bg-fg text-ground'
                          : 'bg-well text-soft hover:text-fg'
                      }`}
                    >
                      {MODE_LABELS[m]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center gap-1.5 sm:gap-3">
                <span className="text-base text-muted">Difficulty</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['easy', 'mixed', 'hard'] as const).map((d) => (
                    <button
                      key={d}
                      onClick={() => sendMessage({ type: 'host:update_config', hostSecret, difficulty: d })}
                      aria-pressed={roomState.difficulty === d}
                      className={`min-h-[2.75rem] px-1 sm:px-3 rounded-lg text-sm font-semibold whitespace-nowrap ${
                        roomState.difficulty === d
                          ? 'bg-fg text-ground'
                          : 'bg-well text-soft hover:text-fg'
                      }`}
                    >
                      {DIFFICULTY_LABELS[d]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center gap-1.5 sm:gap-3">
                <span className="text-base text-muted">Mood</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['chill', 'lit', 'savage'] as EnergyLevel[]).map((en) => (
                    <button
                      key={en}
                      onClick={() => handleSelectEnergy(en)}
                      aria-pressed={roomState.energy === en}
                      className={`min-h-[2.75rem] px-1 sm:px-2 py-1 rounded-lg text-sm font-semibold leading-tight ${
                        roomState.energy === en
                          ? 'bg-fg text-ground'
                          : 'bg-well text-soft hover:text-fg'
                      }`}
                    >
                      {ENERGY_LABELS[en]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center gap-1.5 sm:gap-3">
                <span className="text-base text-muted">Language</span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'english', label: 'English' },
                      { id: 'swahili', label: 'Kiswahili' },
                    ] as { id: LanguageMix; label: string }[]
                  ).map((l) => (
                    <button
                      key={l.id}
                      onClick={() => sendMessage({ type: 'host:update_config', hostSecret, languageMix: l.id })}
                      aria-pressed={normalizeLanguageMix(roomState.languageMix) === l.id}
                      className={`min-h-[2.75rem] px-1 sm:px-3 rounded-lg text-sm font-semibold whitespace-nowrap ${
                        normalizeLanguageMix(roomState.languageMix) === l.id
                          ? 'bg-fg text-ground'
                          : 'bg-well text-soft hover:text-fg'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center gap-1.5 sm:gap-3">
                <span className="text-base text-muted">Teams</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => sendMessage({ type: 'host:toggle_team_mode', hostSecret })}
                    aria-pressed={Boolean(roomState.teamMode?.enabled)}
                    className={`min-h-[2.75rem] px-4 rounded-lg text-sm font-semibold flex items-center gap-2 ${
                      roomState.teamMode?.enabled
                        ? 'bg-fg text-ground'
                        : 'bg-well text-soft hover:text-fg'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    {roomState.teamMode?.enabled ? 'Two teams' : 'Everyone for themselves'}
                  </button>
                  {roomState.teamMode?.enabled && roomState.players.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => sendMessage({ type: 'host:shuffle_teams', hostSecret })}
                      className="min-h-[2.75rem] px-4 rounded-lg bg-well text-sm font-semibold text-soft hover:text-fg flex items-center gap-2"
                    >
                      <Shuffle className="w-4 h-4" />
                      Shuffle teams
                    </button>
                  )}
                </div>
              </div>

              {(() => {
                const toolsExpanded = lobbyToolsOpen || aiDraftPrompts.length > 0 || Boolean(aiError);
                const activeToolSummary = [
                  roomState.musicTheme === 'kenya' ? null : roomState.musicTheme === 'all' ? 'Kenyan and world music' : roomState.musicTheme,
                  roomState.musicEra !== 'all' ? roomState.musicEra : null,
                  roomState.customDeckCount > 0 ? `${roomState.customDeckCount} of your own` : null,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <div className="pt-3 border-t border-fg/10 space-y-4">
                    <button
                      type="button"
                      onClick={() => setLobbyToolsOpen((prev) => !prev)}
                      aria-expanded={toolsExpanded}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-well border border-fg/12 text-xs font-semibold text-fg hover:border-accent/50 flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-accent shrink-0" />
                        <span className="truncate">Music and your own questions</span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0 text-xs text-muted">
                        {activeToolSummary && (
                          <span className="text-good font-medium">{activeToolSummary}</span>
                        )}
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-150 ${
                            toolsExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </span>
                    </button>

                    {toolsExpanded && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            aria-label="Music Theme"
                            value={roomState.musicTheme}
                            onChange={(e) =>
                              sendMessage({
                                type: 'host:update_config',
                                hostSecret,
                                musicTheme: e.target.value as MusicThemeFilter,
                              })
                            }
                            className="min-h-[38px] px-2.5 rounded-xl bg-well border border-fg/15 text-xs text-fg focus:outline-none focus:border-accent"
                          >
                            <option value="kenya">Music: Kenyan songs</option>
                            <option value="all">Music: Kenya and the world</option>
                            {MUSIC_THEMES.map((theme) => (
                              <option key={theme} value={theme}>
                                {theme}
                              </option>
                            ))}
                          </select>
                          <select
                            aria-label="Music Era"
                            value={roomState.musicEra}
                            onChange={(e) =>
                              sendMessage({
                                type: 'host:update_config',
                                hostSecret,
                                musicEra: e.target.value as MusicEraFilter,
                              })
                            }
                            className="min-h-[38px] px-2.5 rounded-xl bg-well border border-fg/15 text-xs text-fg focus:outline-none focus:border-accent"
                          >
                            <option value="all">Music: all years</option>
                            {MUSIC_ERAS.map((era) => (
                              <option key={era} value={era}>
                                {era}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Write questions with AI (optional) Generator */}
                        <form onSubmit={handleGenerateAiRound} className="pt-3 border-t border-fg/10 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-accent flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5" />
                              Write questions with AI (optional)
                            </span>
                            {roomState.customDeckCount > 0 && (
                              <span className="text-xs tabular-nums text-good">
                                {roomState.customDeckCount} of your questions added
                              </span>
                            )}
                          </div>

                          {hostAccount && (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className={`tabular-nums ${aiLimitReached ? 'text-accent' : 'text-muted'}`}>
                                {aiAllowanceLine(hostAccount.ai)}
                                {hostAccount.pass ? ` · ${hostAccount.pass.label}` : ''}
                              </span>
                              {!hostAccount.signedIn && (
                                <button
                                  type="button"
                                  onClick={openAuthModal}
                                  className="font-semibold text-accent hover:underline"
                                >
                                  Sign in for 3 a day
                                </button>
                              )}
                              {hostAccount.signedIn && !hostAccount.pass && passOptions && (
                                <button
                                  type="button"
                                  onClick={() => setBuyPassOpen(true)}
                                  className="font-semibold text-accent hover:underline"
                                >
                                  Get a pass for 20 a day
                                </button>
                              )}
                            </div>
                          )}

                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={80}
                              value={aiTopic}
                              onChange={(e) => setAiTopic(e.target.value)}
                              placeholder='A topic, e.g. "Nairobi in the 2000s" or "our first date"'
                              className="flex-1 min-h-[42px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg focus:outline-none focus:border-accent"
                            />
                            <select
                              value={aiFormat}
                              onChange={(e) => setAiFormat(e.target.value as typeof aiFormat)}
                              className="min-h-[42px] px-2.5 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                              aria-label="AI round style"
                            >
                              <option value="mixed">Mixed</option>
                              <option value="kitendawili">{FORMAT_META.kitendawili.label}</option>
                              <option value="sheng_bluff">{FORMAT_META.sheng_bluff.label}</option>
                              <option value="pub_nostalgia">{FORMAT_META.pub_nostalgia.label}</option>
                              <option value="icebreaker">Icebreakers</option>
                            </select>
                          </div>

                          {aiError && (
                            <div className="p-3 rounded-xl bg-tomato/15 border border-bad/40 flex items-center justify-between gap-3">
                              <p className="text-xs text-fg">{aiError}</p>
                              {!aiLimitReached && (
                              <button
                                type="button"
                                disabled={aiLoading || !(lastAiConfig?.topic || aiTopic.trim())}
                                onClick={() =>
                                  requestAiDrafts(
                                    lastAiConfig?.topic ?? aiTopic,
                                    lastAiConfig?.format ?? aiFormat
                                  )
                                }
                                className="min-h-[34px] px-3 rounded-lg bg-tomato text-paper text-xs font-semibold hover:opacity-90 disabled:opacity-50 shrink-0 flex items-center gap-1"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Retry
                              </button>
                              )}
                            </div>
                          )}
                          {aiMessage && <p className="text-xs text-good">{aiMessage}</p>}

                          <button
                            type="submit"
                            disabled={aiLoading || !aiTopic.trim() || aiLimitReached}
                            className="w-full min-h-[42px] px-4 rounded-xl bg-raised border border-fg/15 text-xs font-semibold text-fg hover:bg-raised disabled:opacity-50 whitespace-nowrap"
                          >
                            {aiLoading
                              ? 'Writing questions...'
                              : aiLimitReached
                                ? 'No AI rounds left today'
                                : 'Write questions'}
                          </button>
                        </form>

                        {/* Host Draft Preview & Approval List */}
                        {aiDraftPrompts.length > 0 && (
                          <div className="pt-3 border-t border-fg/10 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-accent">
                                {aiDraftPrompts.length} drafts. Check them before they go on the TV
                              </span>
                              <button
                                type="button"
                                disabled={aiLoading || !lastAiConfig}
                                onClick={() => lastAiConfig && requestAiDrafts(lastAiConfig.topic, lastAiConfig.format)}
                                className="text-xs font-semibold text-muted hover:text-fg flex items-center gap-1 disabled:opacity-50"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Regenerate
                              </button>
                            </div>

                            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                              {aiDraftPrompts.map((draft) => (
                                <div
                                  key={draft.id}
                                  className="p-3 rounded-xl bg-well border border-fg/15 flex items-start justify-between gap-2.5 text-left"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <div className="text-xs font-semibold text-accent">
                                      {formatLabel(draft.format)} · {tierLabel(draft.tier)}
                                    </div>
                                    <p className="text-xs font-medium text-fg leading-snug">{draft.prompt}</p>
                                    <p className="text-xs text-good">
                                      Answer: <span className="font-semibold">{draft.answer}</span>
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAiDraftPrompts((prev) => prev.filter((item) => item.id !== draft.id))
                                    }
                                    aria-label="Delete draft question"
                                    className="p-1.5 rounded-lg text-muted hover:text-bad shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>

                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setAiDraftPrompts([])}
                                className="min-h-[40px] px-3 rounded-xl bg-well border border-fg/15 text-xs font-semibold text-muted hover:text-fg"
                              >
                                Discard
                              </button>
                              <button
                                type="button"
                                disabled={aiApproving}
                                onClick={handleApproveAiDrafts}
                                className="flex-1 min-h-[40px] px-4 rounded-xl bg-leaf text-paper text-xs font-bold hover:bg-leaf-deep disabled:opacity-50"
                              >
                                {aiApproving
                                  ? 'Approving...'
                                  : `Add ${aiDraftPrompts.length} to this game`}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
              </>
              )}
              </>
              )}
            </div>
          </section>
        </main>
      )}

      {/* TEGA RITUAL (Kitendawili! -> Tega!) */}
      {roomState.phase === 'TEGA_RITUAL' && (
        <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-8 py-8">
          <p className="text-2xl font-semibold text-muted">{roundName}</p>
          <h1 className="text-8xl font-display text-fg">“Kitendawili!”</h1>
          <p className="text-3xl text-soft max-w-[48rem] leading-snug">
            {sw ? (
              <>Wote semeni <span className="text-fg font-bold">“Tega!”</span>, kisha bonyeza Tega kwenye simu.</>
            ) : (
              <>Everyone shout <span className="text-fg font-bold">“Tega!”</span>, then press Tega on your phone.</>
            )}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {roomState.players.map((p) => {
              const ready = roomState.tegaReadyIds.includes(p.id);
              return <PlayerStatusChip key={p.id} player={{ ...p, hasResponded: ready }} />;
            })}
          </div>
          <p className="text-2xl tabular-nums text-soft">
            {roomState.tegaReadyIds.length} of {roomState.players.length} ready · {secondsLeft}s
          </p>
          <div className="flex flex-col items-center gap-2">
            <button
              data-tv-primary
              onClick={() => sendMessage({ type: 'host:open_riddle', hostSecret })}
              className="min-h-[3.5rem] px-10 py-3 rounded-xl bg-gold text-ink text-xl font-bold hover:bg-gold-hi whitespace-nowrap"
            >
              Show the riddle
            </button>
            <KeyHint phase={roomState.phase} phoneName={phoneName} />
          </div>
        </main>
      )}

      {/* BLUFF WRITE PHASE (Sheng Dictionary) */}
      {roomState.phase === 'BLUFF_WRITE' && prompt && (
        <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-6 py-4 max-w-[64rem] mx-auto w-full">
          <p className="text-2xl font-semibold text-muted">
            {roundName} · {sw ? 'Hatua ya 1 kati ya 2' : 'Step 1 of 2'}
          </p>
          <h1 className={`${getTvPromptFontClass(prompt.prompt)} font-question text-fg leading-tight`}>
            {prompt.prompt}
          </h1>
          <p className="text-2xl text-soft max-w-[52rem] leading-snug">
            {sw
              ? 'Andika jibu feki linaloonekana la kweli kwenye simu yako. Unapata alama kwa kila mtu utakayemdanganya.'
              : 'On your phone, write a fake answer that sounds real. You score for everyone who falls for it.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {roomState.players.map((p) => (
              <PlayerStatusChip key={p.id} player={p} doneLabel="Submitted" waitLabel="Writing" />
            ))}
          </div>
          <div className="flex items-center gap-6">
            <span className="tabular-nums text-6xl font-extrabold text-fg">{secondsLeft}</span>
            <div className="flex flex-col items-center gap-1.5">
              <button
                data-tv-primary
                onClick={() => sendMessage({ type: 'host:skip_prompt', hostSecret })}
                className="min-h-[3rem] px-6 py-2 rounded-xl bg-raised text-lg font-semibold text-fg hover:bg-raised whitespace-nowrap"
              >
                Go to voting
              </button>
              <KeyHint phase={roomState.phase} phoneName={phoneName} />
            </div>
          </div>
        </main>
      )}

      {/* QUESTION ACTIVE PHASE */}
      {roomState.phase === 'QUESTION_ACTIVE' && prompt && (
        <main className="relative z-10 flex-1 min-h-0 flex flex-col gap-4 max-w-[84rem] mx-auto w-full py-2">
          <div className="space-y-2.5 shrink-0">
            <div className="flex items-end justify-between gap-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xl text-muted">
                <span className="text-fg font-bold">{roundName}</span>
                {prompt.category && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{prompt.category}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>
                  {isBluffFormat(prompt.format) && roomState.bluffChoices.length > 0
                    ? sw
                      ? 'Hatua ya 2: chagua jibu la kweli'
                      : 'Step 2 of 2: pick the real answer'
                    : prompt.icebreakerSubType
                    ? `${icebreakerPoints(prompt.icebreakerSubType, TIER_POINTS[prompt.tier], roomState.mode === 'couples')} ${sw ? 'alama' : 'points'}`
                    : `${tierLabel(prompt.tier, roomState.languageMix)} · ${TIER_POINTS[prompt.tier]} ${sw ? 'alama' : 'points'}`}
                </span>
                {roomState.isDoublePoints && (
                  <span className="ml-1 px-2.5 py-0.5 rounded-md bg-gold text-ink text-base font-bold">
                    {sw ? 'Alama mara mbili' : 'Double points'}
                  </span>
                )}
                {prompt.isAiGenerated && <span className="text-base">· AI</span>}
              </div>
              <span
                className={`tabular-nums text-6xl font-extrabold leading-none ${
                  secondsLeft <= 5 ? 'text-bad' : 'text-fg'
                }`}
              >
                {secondsLeft}
              </span>
            </div>

            <div className="h-2 w-full bg-panel rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  secondsLeft <= 5 ? 'bg-tomato' : 'bg-gold'
                }`}
                style={{ width: `${timerPct}%` }}
              />
            </div>
          </div>

          <FitToHeight>
          {roomState.partnerPrompt ? (
            <div className="space-y-5">
              <PartnerQuestions room={roomState} />
              {prompt.icebreakerSubType ? (
                <IcebreakerRuleCard
                  large
                  kind={prompt.icebreakerSubType}
                  tier={prompt.tier}
                  multiplier={roomState.isDoublePoints ? 2 : 1}
                  languageMix={roomState.languageMix}
                  forTwo
                />
              ) : (
                <p className="text-2xl text-soft text-center">
                  {sw ? 'Kila mtu ajibu swali lake kwenye simu. Msisaidiane!' : 'Answer your own question on your phone. No helping!'}
                </p>
              )}
            </div>
          ) : (
          <div
            className={`grid gap-4 sm:gap-10 items-center ${
              isPictureQuestion
                ? 'lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]'
                : 'lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]'
            }`}
          >
            {/* In a picture round the picture is the question, so it shows on every screen size. */}
            <div className={isPictureQuestion ? 'block w-full max-w-[11rem] sm:max-w-3xl mx-auto lg:max-w-none' : 'hidden lg:block'}>
              <TvVisual
                prompt={prompt}
                landmark={countyLandmark}
                languageMix={roomState.languageMix}
              />
            </div>

            <div className="min-w-0 flex flex-col gap-5 text-center lg:text-left">
              {prompt.isSpicy && (
                <p className="text-lg font-semibold text-accent flex items-center gap-2">
                  <Heart className="w-5 h-5" /> {sw ? 'Swali la watu wazima. Mtu yeyote anaweza kuruka.' : 'Spicy question. Anyone can skip it.'}
                </p>
              )}

              {performer && (
                <p className="flex items-center justify-center lg:justify-start gap-4 text-4xl font-display text-accent">
                  <AvatarMark avatarId={performer.avatarId} size={64} />
                  {copy.onTheSpotOther(performer.name)}
                </p>
              )}

              <h1 className={`${getTvPromptFontClass(prompt.prompt)} font-question text-fg leading-tight`}>
                {prompt.prompt}
              </h1>
              {/* Only people who sent in a riddle are credited ("Name · County"); reference sources are not. */}
              {prompt.credit?.includes(' · ') && (
                <p className="text-lg text-muted">{sw ? 'Imetumwa na' : 'Sent in by'} {prompt.credit}</p>
              )}

              {isBluffFormat(prompt.format) && roomState.bluffChoices.length > 0 ? (
                <OptionGrid options={roomState.bluffChoices.map((b) => b.text)} />
              ) : prompt.options && prompt.options.length > 0 ? (
                <OptionGrid options={prompt.options} />
              ) : prompt.format === 'una_uhakika' && prompt.twistKind === 'closest_guess' ? (
                <div className="space-y-2">
                  <p className="text-4xl font-display text-fg">
                    {sw ? 'Andika makisio yako kwenye simu.' : 'Type your guess on your phone.'}
                  </p>
                  <p className="text-xl text-muted">
                    {prompt.unit ? `Your answer is in ${prompt.unit}. ` : ''}Closest wins, and near misses still earn points.
                  </p>
                </div>
              ) : (
                <p className="text-2xl text-soft">
                  {performer
                    ? roomState.mode === 'couples'
                      ? sw ? 'Mwenzi, amua kwenye simu yako.' : 'Partner, decide on your phone.'
                      : sw ? 'Waamuzi, pigeni kura kwenye simu zenu.' : 'Judges, vote on your phones.'
                    : sw ? 'Jibu kwenye simu yako.' : 'Answer on your phone.'}
                </p>
              )}
              {prompt.icebreakerSubType && (
                <IcebreakerRuleCard
                  large
                  kind={prompt.icebreakerSubType}
                  tier={prompt.tier}
                  multiplier={roomState.isDoublePoints ? 2 : 1}
                  languageMix={roomState.languageMix}
                  performerName={performer?.name}
                  forTwo={roomState.mode === 'couples'}
                />
              )}
            </div>
          </div>
          )}
          </FitToHeight>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-fg/10 shrink-0">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              {roomState.players.map((p) => (
                <PlayerStatusChip key={p.id} player={p} compact={roomState.players.length > 5} />
              ))}
              <span className="tabular-nums text-lg text-muted ml-1">
                {roomState.players.filter((p) => p.hasResponded).length} of {roomState.players.length}{' '}
                {sw ? 'wamejibu' : 'answered'}
              </span>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={togglePause}
                  title="Pause (P or Back)"
                  className="min-h-[2.75rem] px-4 rounded-lg text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap bg-panel text-fg hover:bg-raised"
                >
                  <Pause className="w-3.5 h-3.5" />
                  Pause
                </button>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:extend_timer', hostSecret, ms: 10000 })}
                  className="min-h-[2.75rem] px-4 rounded-lg bg-panel text-sm font-semibold tabular-nums text-fg hover:bg-raised whitespace-nowrap"
                >
                  +10 sec
                </button>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:trigger_hype', hostSecret, kind: 'cheer' })}
                  aria-label="Play a cheer"
                  title="Cheer"
                  className="min-h-[2.75rem] min-w-[2.75rem] rounded-lg bg-panel text-soft hover:bg-raised flex items-center justify-center"
                >
                  <PartyPopper className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:trigger_hype', hostSecret, kind: 'horn' })}
                  aria-label="Play an air horn"
                  title="Air horn"
                  className="min-h-[2.75rem] min-w-[2.75rem] rounded-lg bg-panel text-soft hover:bg-raised flex items-center justify-center"
                >
                  <Megaphone className="w-4 h-4" />
                </button>
                <button
                  data-tv-primary
                  onClick={() => sendMessage({ type: 'host:skip_prompt', hostSecret })}
                  className="min-h-[2.75rem] px-5 py-2 rounded-lg bg-raised text-sm font-semibold text-fg hover:bg-raised whitespace-nowrap"
                >
                  {sw ? 'Onyesha jibu' : 'Show answer'}
                </button>
              </div>
              <KeyHint phase={roomState.phase} phoneName={phoneName} />
            </div>
          </div>
        </main>
      )}

      {/* ROUND REVEAL */}
      {roomState.phase === 'ROUND_REVEAL' && roomState.reveal && prompt && (
        <main className="relative z-10 flex-1 min-h-0 flex flex-col gap-4 max-w-[84rem] mx-auto w-full py-2">
          <FitToHeight>
            <div className="grid lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)] gap-8 items-center">
              <div className="min-w-0 space-y-5">
                <div className="rounded-2xl bg-panel p-7 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-lg font-semibold">
                    <span className="flex items-center gap-2 text-good">
                      <CheckCircle2 className="w-6 h-6" /> {prompt.format === 'icebreaker' ? (roomState.mode === 'couples' ? copy.coupleResultLabel : copy.theResultLabel) : sw ? 'Jibu' : 'The answer'}
                      {roomState.reveal.countyName && (
                        <span className="ml-1 font-normal text-muted">
                          · {roomState.reveal.countyName.replace(/\s*\(\d+\)$/, '')}
                        </span>
                      )}
                    </span>
                  </div>

                  <h2
                    className={`${
                      (roomState.reveal.bluffOptions?.length ?? 0) > 4
                        ? 'text-3xl lg:text-4xl'
                        : getTvPromptFontClass(roomState.reveal.correctAnswer)
                    } font-question text-fg`}
                  >
                    {roomState.reveal.correctAnswer}
                  </h2>

                  {!roomState.reveal.partners && roomState.reveal.culturalNote && (
                    <p className="text-2xl text-soft leading-relaxed">{roomState.reveal.culturalNote}</p>
                  )}
                </div>

                {roomState.reveal.bluffOptions && (
                  <div
                    className={`grid gap-3 ${
                      roomState.reveal.bluffOptions.length > 6 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                    }`}
                  >
                    {roomState.reveal.bluffOptions.map((b) => (
                      <div
                        key={b.id}
                        className={`${
                          roomState.reveal!.bluffOptions!.length > 6 ? 'p-3' : 'p-4'
                        } rounded-xl ${
                          b.isReal ? 'bg-panel ring-4 ring-gold' : 'bg-panel'
                        }`}
                      >
                        <div className="text-xl font-semibold text-fg leading-snug">{b.text}</div>
                        <div className="text-base text-muted mt-1.5">
                          {b.isReal ? (sw ? 'Jibu la kweli' : 'Real answer') : sw ? `Feki ya ${b.authorName}` : `${b.authorName}’s fake`} ·{' '}
                          <span className="tabular-nums">
                            {b.voterIds?.length ?? 0} {(b.voterIds?.length ?? 0) === 1 ? (sw ? 'kura' : 'vote') : sw ? 'kura' : 'votes'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {roomState.reveal.partners && (
                  <PartnerReveals large partners={roomState.reveal.partners} languageMix={roomState.languageMix} />
                )}

                {!roomState.reveal.partners && roomState.reveal.voteTallies && roomState.reveal.voteTallies.length > 0 && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {roomState.reveal.voteTallies.map((vt, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-xl ${
                          vt.isWinner ? 'bg-panel ring-4 ring-gold' : 'bg-panel'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-semibold text-xl text-fg">{vt.label}</span>
                          <span className="tabular-nums text-lg text-soft shrink-0">
                            {!vt.detail && `${vt.count} ${sw ? 'kura' : vt.count === 1 ? 'vote' : 'votes'}`}
                          </span>
                        </div>
                        <p className="text-sm text-muted mt-1.5">{vt.detail ?? vt.voterNames.join(', ')}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-5">
                {roomState.reveal.winners.length <= 4 && (
                  <div className="hidden lg:block">
                    <TvVisual
                      prompt={prompt}
                      landmark={countyLandmark}
                      languageMix={roomState.languageMix}
                      compact={roomState.reveal.winners.length > 2}
                    />
                  </div>
                )}

                <div className="space-y-2.5">
                  <h3 className="text-lg font-semibold text-muted">
                    {sw ? 'Waliopata alama' : 'Who scored'}
                  </h3>
                  {roomState.reveal.winners.length > 0 ? (
                    <div className={roomState.reveal.winners.length > 4 ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
                      {roomState.reveal.winners.slice(0, 8).map((w, idx) => {
                        const who = roomState.players.find((p) => p.id === w.playerId);
                        return (
                          <div
                            key={`${w.playerId}-${idx}`}
                            className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-panel"
                          >
                            {who && <AvatarMark avatarId={who.avatarId} size={32} />}
                            <div className="min-w-0 flex-1">
                              <p className="text-lg font-semibold text-fg truncate leading-tight">{w.name}</p>
                              <p className="text-sm text-muted truncate leading-tight">{w.reason}</p>
                            </div>
                            <span className="tabular-nums text-2xl font-extrabold text-good shrink-0">
                              +{w.points}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xl text-soft">{sw ? 'Hakuna aliyepata hili.' : 'Nobody got this one.'}</p>
                  )}
                </div>
              </div>
            </div>
          </FitToHeight>

          <div className="flex items-center justify-between gap-4 pt-1 shrink-0">
            {/* Reports go to the game's makers, who have no business reading a host's own questions. */}
            <button
              type="button"
              hidden={Boolean(prompt.ownCategory)}
              onClick={() => {
                setReportTwin(false);
                setReportOpen(true);
              }}
              className="min-h-[2.75rem] px-4 py-2 rounded-lg bg-panel text-sm font-semibold text-muted hover:text-fg flex items-center gap-2 text-left sm:whitespace-nowrap"
            >
              <Flag className="w-4 h-4" />
              {reportedQuestionIds[prompt.id]
                ? 'Reported'
                : roomState.reveal.partners
                  ? `Report ${roomState.reveal.partners[0].name}’s question`
                  : 'Something wrong with this question?'}
            </button>
            {roomState.reveal.partners && roomState.partnerPrompt && (
              <button
                type="button"
                onClick={() => {
                  setReportTwin(true);
                  setReportOpen(true);
                }}
                className="min-h-[2.75rem] px-4 py-2 rounded-lg bg-panel text-sm font-semibold text-muted hover:text-fg flex items-center gap-2 text-left sm:whitespace-nowrap"
              >
                <Flag className="w-4 h-4" />
                {reportedQuestionIds[roomState.partnerPrompt.id] ? 'Reported' : `Report ${roomState.reveal.partners[1].name}’s question`}
              </button>
            )}

            <div className="flex flex-col ml-auto items-end gap-1.5">
              <button
                data-tv-primary
                onClick={() => sendMessage({ type: 'host:next_step', hostSecret, podiumShown })}
                className="min-h-[3.5rem] px-10 py-3 rounded-xl bg-gold text-ink font-bold text-xl flex items-center gap-2.5 hover:bg-gold-hi whitespace-nowrap"
              >
                {phoneMainAction(roomState, sw).label}
                <SkipForward className="w-5 h-5" />
              </button>
              <KeyHint phase={roomState.phase} phoneName={phoneName} />
            </div>
          </div>
        </main>
      )}

      {/* SCOREBOARD */}
      {roomState.phase === 'SCOREBOARD' && (() => {
        const ranked = rankByScore(roomState.players);
        const topScore = ranked[0]?.player.score ?? 0;
        // With 6 or more players the rows tighten so the whole table fits on a TV.
        const dense = ranked.length > 5;
        const ending = coupleRoundEnding(roomState, sw);
        const lastNext = !ending && roomState.roundIndex + 2 === roomState.totalRounds;
        return (
          <main className="relative z-10 flex-1 min-h-0 flex flex-col gap-6 max-w-[64rem] mx-auto w-full py-2">
            <div className="flex items-end justify-between gap-4 shrink-0">
              <h2 className="text-5xl font-display text-fg">{ending?.result ?? (sw ? 'Alama' : 'Scores')}</h2>
              <span className="text-xl text-muted tabular-nums">
                {ending
                  ? sw
                    ? `Zimebaki raundi ${roomState.coupleRound!.total - roomState.coupleRound!.number}`
                    : `${roomState.coupleRound!.total - roomState.coupleRound!.number} more to play`
                  : sw
                  ? `Baada ya raundi ${roomState.roundIndex + 1} kati ya ${roomState.totalRounds}`
                  : `After round ${roomState.roundIndex + 1} of ${roomState.totalRounds}`}
              </span>
            </div>

            {roomState.teamMode?.enabled && (
              <div className="grid grid-cols-2 gap-4 shrink-0">
                <div className="px-5 py-3.5 rounded-xl bg-panel flex items-center justify-between">
                  <span className="text-2xl font-display text-accent">{roomState.teamMode.names.A}</span>
                  <span className="tabular-nums text-3xl font-extrabold text-fg">{roomState.teamMode.scores.A}</span>
                </div>
                <div className="px-5 py-3.5 rounded-xl bg-panel flex items-center justify-between">
                  <span className="text-2xl font-display text-info">{roomState.teamMode.names.B}</span>
                  <span className="tabular-nums text-3xl font-extrabold text-fg">{roomState.teamMode.scores.B}</span>
                </div>
              </div>
            )}

            <FitToHeight>
              <ol className={`flex flex-col ${dense ? 'gap-1.5' : 'gap-2.5'}`}>
                {ranked.map(({ player: p, rank }) => {
                  const leading = rank === 1 && topScore > 0;
                  return (
                    <li
                      key={p.id}
                      className="relative overflow-hidden rounded-xl bg-panel"
                    >
                      <div
                        className={`absolute inset-y-0 left-0 transition-[width] duration-700 ${
                          leading ? 'bg-pick' : 'bg-fg/[0.05]'
                        }`}
                        style={{ width: `${scoreBarPercent(p.score, topScore)}%` }}
                        aria-hidden="true"
                      />
                      <div className={`relative flex items-center gap-2.5 sm:gap-5 px-3 sm:px-5 ${dense ? 'py-2' : 'py-3.5'}`}>
                        <span
                          className={`w-6 sm:w-10 text-right tabular-nums text-3xl font-extrabold shrink-0 ${
                            leading ? 'text-accent' : 'text-muted'
                          }`}
                        >
                          {rank}
                        </span>
                        <AvatarMark avatarId={p.avatarId} size={dense ? 48 : 64} className="max-sm:w-11 max-sm:h-11" />
                        <div className="min-w-0 flex-1">
                          <p className={`${dense ? 'text-xl' : 'text-2xl'} font-bold text-fg truncate leading-tight`}>
                            {p.name}
                          </p>
                          {ending && (p.stats.roundsWon ?? 0) > 0 && (
                            <p className="text-lg text-soft leading-tight">
                              {sw
                                ? `Ameshinda raundi ${p.stats.roundsWon}`
                                : `${p.stats.roundsWon} ${p.stats.roundsWon === 1 ? 'round' : 'rounds'} won`}
                            </p>
                          )}
                          {!ending && p.streak >= 2 && (
                            <p className="text-base text-muted leading-tight">
                              {sw ? `${p.streak} mfululizo` : `${p.streak} in a row`}
                            </p>
                          )}
                        </div>
                        {!ending && p.lastPointsDelta > 0 && (
                          <span className="score-pop-anim tabular-nums text-xl font-bold text-good shrink-0">
                            +{p.lastPointsDelta}
                          </span>
                        )}
                        <span
                          className={`tabular-nums ${dense ? 'text-3xl' : 'text-4xl'} font-extrabold text-fg sm:min-w-[5.5rem] text-right shrink-0`}
                        >
                          {p.score}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </FitToHeight>

            <div className="flex items-center justify-between gap-4 shrink-0">
              <p className="text-xl text-soft">
                {ending
                  ? ending.next
                  : lastNext
                  ? sw
                    ? 'Raundi ya mwisho ina alama mara mbili.'
                    : 'The last round is worth double points.'
                  : ''}
              </p>
              <div className="flex flex-col items-end gap-1.5">
                <button
                  data-tv-primary
                  onClick={() => {
                    soundFx.startPartyBeat();
                    sendMessage({ type: 'host:next_step', hostSecret, podiumShown });
                  }}
                  className="min-h-[3.5rem] px-10 py-3 rounded-xl bg-gold text-ink font-bold text-xl hover:bg-gold-hi whitespace-nowrap"
                >
                  {phoneMainAction(roomState, sw).label}
                </button>
                <KeyHint phase={roomState.phase} phoneName={phoneName} />
              </div>
            </div>
          </main>
        );
      })()}

      {/* PODIUM: third, then second. The next press goes to the final screen, with the winner. */}
      {roomState.phase === 'PODIUM' && roomState.podium && (() => {
        const { shown } = roomState.podium;
        const latest = shown[shown.length - 1];
        const names = latest.players.map((p) => p.name);
        return (
          <main className="relative z-10 flex-1 min-h-0 max-w-[64rem] mx-auto w-full flex flex-col gap-6 py-2">
            <div key={latest.place} role="status" className="text-center space-y-1 shrink-0">
              <p className="text-3xl font-semibold text-muted">{placeName(latest.place, sw)}</p>
              <h1 className={`${names.length > 3 ? 'text-3xl' : 'text-5xl lg:text-6xl'} font-display text-fg score-pop-anim`}>
                {joinNames(names, sw)}
              </h1>
            </div>

            <FitToHeight>
              <Suspense fallback={null}>
                <PodiumIllustration places={shown} revealing sw={sw} />
              </Suspense>
            </FitToHeight>

            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <button
                data-tv-primary={`podium-${shown.length}`}
                onClick={() => sendMessage({ type: 'host:next_step', hostSecret, podiumShown })}
                className="min-h-[3.5rem] px-10 py-3 rounded-xl bg-gold text-ink font-bold text-xl hover:bg-gold-hi whitespace-nowrap"
              >
                {phoneMainAction(roomState, sw).label}
              </button>
              <KeyHint phase={roomState.phase} phoneName={phoneName} />
            </div>
          </main>
        );
      })()}

      {/* GAME OVER */}
      {roomState.phase === 'GAME_OVER' && (() => {
        const { champions, sorted, ranks, awards } = computeAwards(roomState.players);
        return (
          <main className="relative z-10 flex-1 min-h-0 max-w-[80rem] mx-auto w-full flex flex-col gap-5 py-2">
            <CelebrationConfetti variant="victory" triggerKey={`go-${roomState.code}-${roomState.roundIndex}`} />
            <div className="text-center space-y-1 shrink-0">
              <p className="text-2xl font-semibold text-muted">
                {sw ? 'Mchezo umeisha' : 'Game over'}
                {gamesInScores > 0 && ` · ${gamesTogetherLine(gamesInScores, sw)}`}
              </p>
              <h1 className="text-5xl font-display text-fg">
                {roomState.teamMode?.enabled
                  ? roomState.teamMode.scores.A === roomState.teamMode.scores.B
                    ? `${roomState.teamMode.names.A} & ${roomState.teamMode.names.B} Tie!`
                    : `${
                        roomState.teamMode.scores.A > roomState.teamMode.scores.B
                          ? roomState.teamMode.names.A
                          : roomState.teamMode.names.B
                      } Wins!`
                  : championHeadline(champions, sw ? 'ameshinda!' : 'wins!')}
              </h1>
              {roomState.teamMode?.enabled && (
                <p className="tabular-nums text-xl text-soft pt-1">
                  {roomState.teamMode.names.A}: {roomState.teamMode.scores.A} pts · {roomState.teamMode.names.B}:{' '}
                  {roomState.teamMode.scores.B} pts
                </p>
              )}
            </div>

            {roomState.ranked && <RankedNightNote ranked={roomState.ranked} sw={sw} className="text-xl text-center shrink-0" />}

            <FitToHeight>
              {/* Side by side, so nobody's score is below the edge. A small TV screen shows only the list. */}
              <div className="grid gap-5 tv-tall:grid-cols-2 tv-tall:items-center p-1">
                <div className="space-y-4 min-w-0 tv-short:hidden">
                  <Suspense fallback={null}>
                    <PodiumIllustration places={podiumPlaces(roomState.players)} sw={sw} />
                  </Suspense>

                  {awards.length > 0 && (
                    <div className={`grid gap-4 ${({ 1: 'sm:grid-cols-1', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3' } as Record<number, string>)[awards.length]}`}>
                      {awards.map((aw) => (
                        <div key={aw.key} className="px-4 py-3 rounded-xl bg-panel min-w-0">
                          <p className="text-base text-muted">{aw.title}</p>
                          <p className="text-xl font-display text-fg truncate">{aw.name}</p>
                          <p className="text-base text-soft">{aw.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className={`grid content-start gap-2 ${sorted.length > 8 ? 'sm:grid-cols-2' : 'tv-short:grid-cols-2'}`}>
                  {sorted.map((p, i) => {
                    const isWinner = ranks[i] === 1 && p.score > 0;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-3 px-4 py-2 rounded-xl ${
                          isWinner ? 'bg-panel ring-4 ring-gold' : 'bg-panel'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`w-8 text-right tabular-nums text-xl font-bold ${isWinner ? 'text-accent' : 'text-muted'}`}>
                            {ranks[i]}
                          </span>
                          <AvatarMark avatarId={p.avatarId} size={44} />
                          <span className="text-xl font-semibold text-fg truncate">{p.name}</span>
                        </div>
                        <span className="tabular-nums text-xl font-bold text-fg shrink-0">{p.score}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </FitToHeight>

            {!roomState.ranked && <p className="text-lg text-center text-soft shrink-0">{nextGameLine(roomState, sw)}</p>}

            <div className="flex flex-wrap items-center justify-center gap-4 shrink-0">
              <button
                onClick={() => setRecapOpen(true)}
                className="min-h-[3.25rem] px-7 py-3 rounded-xl bg-raised text-fg font-semibold text-lg flex items-center gap-2 hover:bg-raised whitespace-nowrap"
              >
                <Share2 className="w-5 h-5" />
                {sw ? 'Shiriki WhatsApp' : 'Share on WhatsApp'}
              </button>
              {!roomState.ranked && (
                <button
                  onClick={() => setCategoriesOpen(true)}
                  className="min-h-[3.25rem] px-7 py-3 rounded-xl bg-raised text-fg font-semibold text-lg whitespace-nowrap"
                >
                  {changeGameLabel(sw)}
                </button>
              )}
              {/* No default press here, because it wipes the points. */}
              {offersScoreChoice(roomState) && (
                <button
                  onClick={() => sendMessage({ type: 'host:play_again', hostSecret, keepScores: false })}
                  className="min-h-[3.25rem] px-7 py-3 rounded-xl bg-raised text-fg font-semibold text-lg whitespace-nowrap"
                >
                  {startFreshLabel(sw)}
                </button>
              )}
              <button
                data-tv-primary
                onClick={() => {
                  soundFx.startPartyBeat();
                  sendMessage({ type: 'host:play_again', hostSecret, keepScores: offersScoreChoice(roomState) });
                }}
                className="min-h-[3.25rem] px-7 py-3 rounded-xl bg-gold text-ink font-bold text-lg flex items-center gap-2 hover:bg-gold-hi whitespace-nowrap"
              >
                <RotateCcw className="w-5 h-5" />
                {phoneMainAction(roomState, sw).label}
              </button>
            </div>

            <RecapCardModal
              open={recapOpen}
              onClose={() => setRecapOpen(false)}
              roomCode={roomState.code}
              mode={roomState.mode}
              players={roomState.players}
              languageMix={roomState.languageMix}
            />
          </main>
        );
      })()}

      <AgeGateModal
        open={ageGateOpen}
        contextLabel="No-limits questions"
        onCancel={() => setAgeGateOpen(false)}
        onConfirm={() => {
          mark18PlusConfirmed();
          setAgeGateOpen(false);
          sendMessage({ type: 'host:update_config', hostSecret, energy: 'savage' });
        }}
      />

      {prompt && reported && (
        <ReportQuestionModal
          open={reportOpen}
          questionId={reported.id}
          format={prompt.format}
          promptText={reported.prompt}
          source="tv_host"
          roomCode={roomState.code}
          onClose={() => setReportOpen(false)}
          onReported={() =>
            setReportedQuestionIds((prev) => ({
              ...prev,
              [reported.id]: true,
            }))
          }
        />
      )}
    </div>
  );
}
