import { isBluffFormat } from '../shared/types';
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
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
} from 'lucide-react';
import { AgeGateModal } from '../components/AgeGateModal';
import { AvatarMark } from '../components/AvatarMark';
import { IcebreakerRuleCard } from '../components/IcebreakerRuleCard';
import { BrandLogo } from '../components/BrandMark';
import { CelebrationConfetti } from '../components/CelebrationConfetti';
import { CountyCategoryIcon, matchCountyLandmark } from '../components/art/CountyClashArt';
import { CountyLandmarkMedia } from '../components/art/CountyLandmarkMedia';
import { OPTION_STYLES } from '../lib/optionStyles';
import { RecapCardModal, championHeadline, computeAwards } from '../components/RecapCardModal';
import { ReportQuestionModal } from '../components/ReportQuestionModal';
import { hasConfirmed18Plus, mark18PlusConfirmed } from '../lib/deviceConsent';
import { soundFx } from '../lib/soundFx';
import {
  directionForKey,
  ignoreKeysForMs,
  isBackKey,
  isNextKey,
  isPauseKey,
  pickSpatialTarget,
  primaryActionForPhase,
  primaryActionHint,
  rankByScore,
  scoreBarPercent,
} from '../lib/tvControls';
import { useRoomSocket } from '../lib/useRoomSocket';
import { picturesForFormat, preloadPictures } from '../lib/imagePreload';

const RoundIntroCard = lazy(() =>
  import('../components/art/RoundIntroCard').then((m) => ({ default: m.RoundIntroCard }))
);
const MusicGenreArt = lazy(() =>
  import('../components/art/MusicGenreArt').then((m) => ({ default: m.MusicGenreArt }))
);
const RiddleAnswerArt = lazy(() =>
  import('../components/art/RiddleAnswerArt').then((m) => ({ default: m.RiddleAnswerArt }))
);
const RoundFormatIllustration = lazy(() =>
  import('../components/art/RoundFormatCards').then((m) => ({ default: m.RoundFormatIllustration }))
);
const PubNostalgiaMedia = lazy(() =>
  import('../components/art/PubNostalgiaMedia').then((m) => ({ default: m.PubNostalgiaMedia }))
);
const TileRevealBoard = lazy(() =>
  import('../components/art/TileRevealBoard').then((m) => ({ default: m.TileRevealBoard }))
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
import { icebreakerPoints } from '../shared/icebreakerRules';
import { getUiCopy } from '../lib/uiCopy';

type TvPrompt = NonNullable<PublicRoomState['currentPrompt']>;

/** Everything the TV remote's arrows can land on. */
const TV_FOCUSABLE = 'button:not([disabled]), select:not([disabled]), input:not([disabled]), a[href], [data-tv-focusable]';

function isShown(el: HTMLElement): boolean {
  if (el.closest('[aria-hidden="true"]')) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

/** Focus an element with the remote highlight showing, and keep it on screen. */
function focusForRemote(el: HTMLElement | null | undefined) {
  if (!el) return;
  // focusVisible is honoured by current Chrome and Firefox; older browsers ignore it.
  el.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}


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
function KeyHint({ phase }: { phase: GamePhase }) {
  const hint = primaryActionHint(phase);
  if (!hint) return null;
  return <p className="hidden lg:block text-sm text-[#a89f91]">Press {hint}</p>;
}

/** One player: avatar, full name, and a clear done / still-working marker. */
function PlayerStatusChip({
  player,
  doneLabel = 'Answered',
  waitLabel = 'Thinking',
  compact = false,
}: {
  player: Pick<PlayerPublic, 'id' | 'name' | 'avatarId' | 'hasResponded'>;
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
          ? 'bg-[#2d936c]/20 border-[#2d936c] text-[#f6f2ea]'
          : 'bg-[#201d1a] border-[#f6f2ea]/10 text-[#a89f91]'
      }`}
    >
      <AvatarMark avatarId={player.avatarId} size={compact ? 22 : 28} />
      <span className={`${compact ? 'max-w-[6.5rem]' : 'max-w-[10rem]'} truncate`}>{player.name}</span>
      {done ? (
        <CheckCircle2 className="w-4 h-4 text-[#2d936c]" aria-label={doneLabel} />
      ) : (
        <span className="w-2 h-2 rounded-full bg-[#e09f3e] animate-pulse" aria-label={waitLabel} />
      )}
    </div>
  );
}

/** The answer choices as large colour-coded tiles. */
function OptionGrid({ options }: { options: string[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 text-left">
      {options.map((text, i) => {
        const style = OPTION_STYLES[i % OPTION_STYLES.length];
        return (
          <div
            key={i}
            className={`p-4 rounded-2xl bg-[#201d1a] border ${style.ring} flex items-center gap-4`}
          >
            <span
              className={`w-12 h-12 rounded-xl flex items-center justify-center tabular-nums font-extrabold text-xl shrink-0 ${style.chip}`}
            >
              {String.fromCharCode(65 + i)}
            </span>
            <span className="text-xl lg:text-2xl font-semibold text-[#f6f2ea] leading-snug line-clamp-3">
              {text}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** County Clash question with no photo for its county: a big themed card instead of a generic picture. */
function CountyThemePanel({ category }: { category: string }) {
  return (
    <div className="aspect-[16/10] w-full rounded-2xl bg-[#181512] flex flex-col items-center justify-center gap-4">
      <CountyCategoryIcon category={category} size={176} />
      <p className="text-xl font-semibold text-[#cfc6b8]">{category}</p>
    </div>
  );
}

/** Large picture panel: landmark photo, music card, riddle art or the round's own artwork. */
function TvVisual({
  prompt,
  landmark,
  answer,
  languageMix,
  compact = false,
  tileRevealState,
  revealAll = false,
  multiplier = 1,
  onRevealTile,
}: {
  prompt: TvPrompt;
  landmark: ReturnType<typeof matchCountyLandmark>;
  answer?: string;
  languageMix?: LanguageMix;
  /** Smaller panel, so a long list of results below it still fits without scrolling. */
  compact?: boolean;
  tileRevealState?: PublicRoomState['tileRevealState'];
  revealAll?: boolean;
  multiplier?: number;
  onRevealTile?: (tileIndex?: number) => void;
}) {
  return (
    <div
      className="w-full mx-auto rounded-2xl bg-[#1c1916] p-3"
      style={compact ? { maxWidth: '55vh' } : undefined}
    >
      <Suspense fallback={<div className="aspect-[16/10] w-full rounded-2xl bg-[#181512]" />}>
        {prompt.format === 'county_clash' && landmark ? (
          <CountyLandmarkMedia landmarkId={landmark.id} alt={landmark.label} />
        ) : prompt.format === 'county_clash' ? (
          <CountyThemePanel category={prompt.category ?? 'Geography'} />
        ) : prompt.format === 'name_the_jam' ? (
          <MusicGenreArt theme={prompt.musicTheme ?? prompt.category} era={prompt.musicEra} />
        ) : prompt.format === 'pub_nostalgia' && prompt.nostalgiaArtId && prompt.tileReveal ? (
          <TileRevealBoard
            artId={prompt.nostalgiaArtId}
            revealedIndices={tileRevealState?.revealedIndices ?? []}
            totalTiles={tileRevealState?.totalTiles ?? 9}
            revealAll={revealAll}
            multiplier={multiplier}
            languageMix={languageMix}
            interactive={!revealAll && Boolean(onRevealTile)}
            onRevealTile={onRevealTile ? (idx) => onRevealTile(idx) : undefined}
            onRevealNext={onRevealTile ? () => onRevealTile() : undefined}
            compact={compact}
          />
        ) : prompt.format === 'pub_nostalgia' && prompt.nostalgiaArtId ? (
          <PubNostalgiaMedia artId={prompt.nostalgiaArtId} languageMix={languageMix} compact={compact} />
        ) : prompt.format === 'kitendawili' && answer ? (
          <RiddleAnswerArt answer={answer} size={220} className="w-full max-w-[18rem] mx-auto h-auto" />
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

export function TvHostView({ roomCode, hostSecret, onExitHome }: TvHostViewProps) {
  const { roomState, connectionStatus, errorMsg, sendMessage } = useRoomSocket({
    roomCode,
    role: 'host',
    hostSecret,
  });

  const [muted, setMuted] = useState(() => soundFx.isMuted());
  const [beatEnabled, setBeatEnabled] = useState(() => soundFx.isPartyBeatEnabled());
  const [voiceEnabled, setVoiceEnabled] = useState(() => soundFx.isVoiceEnabled());
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [recapOpen, setRecapOpen] = useState(false);
  const [lobbyToolsOpen, setLobbyToolsOpen] = useState(false);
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
  const [reportOpen, setReportOpen] = useState(false);
  const [reportedQuestionIds, setReportedQuestionIds] = useState<Record<string, boolean>>({});

  const prevPlayerCount = useRef(0);
  const prevPhase = useRef<string | null>(null);
  const lastTickSec = useRef<number>(-1);
  const phaseChangedAt = useRef<number>(Date.now());
  const aiAbortRef = useRef<AbortController | null>(null);

  const joinUrl = `${window.location.origin}/?join=${roomCode}`;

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

  useEffect(() => {
    if (!roomState) return;
    if (roomState.players.length > prevPlayerCount.current) {
      soundFx.playJoin();
    }
    prevPlayerCount.current = roomState.players.length;

    if (prevPhase.current !== roomState.phase) {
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
      } else if (roomState.phase === 'SCOREBOARD') {
        soundFx.playScoreboardFanfare();
      } else if (roomState.phase === 'GAME_OVER') {
        soundFx.playVictory();
      }
      prevPhase.current = roomState.phase;
      phaseChangedAt.current = Date.now();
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

  // Scale the whole screen to the display. Everything on this page is sized in
  // rem, so changing the root font size makes text, spacing and widths grow
  // together on a TV and shrink back to normal on a laptop. The height limb of
  // the formula stops it growing past what fits on a short window.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.fontSize;
    root.style.fontSize = 'clamp(16px, min(1.15vw, 2.05vh), 44px)';
    return () => {
      root.style.fontSize = previous;
    };
  }, []);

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
  const modalOpen = ageGateOpen || reportOpen || recapOpen;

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
      const primary = root.querySelector<HTMLElement>('[data-tv-primary]:not([disabled])');
      if (primary) focusForRemote(primary);
    });
    return () => window.cancelAnimationFrame(id);
  }, [currentPhase, roundIndex, hasPlayers, modalOpen]);

  const moveRemoteFocus = (dir: Parameters<typeof pickSpatialTarget>[2]) => {
    const root = rootRef.current;
    if (!root) return;
    const all = Array.from(root.querySelectorAll<HTMLElement>(TV_FOCUSABLE)).filter(isShown);
    if (all.length === 0) return;
    const active = document.activeElement as HTMLElement | null;
    if (!active || !root.contains(active) || !all.includes(active)) {
      // Nothing highlighted yet: start on the main button, else the first one.
      focusForRemote(root.querySelector<HTMLElement>('[data-tv-primary]:not([disabled])') ?? all[0]);
      return;
    }
    const others = all.filter((el) => el !== active);
    const idx = pickSpatialTarget(
      active.getBoundingClientRect(),
      others.map((el) => el.getBoundingClientRect()),
      dir
    );
    if (idx >= 0) focusForRemote(others[idx]);
  };

  const togglePause = () => sendMessage({ type: 'host:pause_timer', hostSecret });

  useEffect(() => {
    if (!currentPhase) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (modalOpen) return;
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

      const dir = directionForKey(info);
      if (dir) {
        e.preventDefault();
        moveRemoteFocus(dir);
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
      const action = primaryActionForPhase(currentPhase, playerCount);
      if (!action) return;
      e.preventDefault();
      soundFx.startPartyBeat();
      sendMessage({ type: `host:${action}`, hostSecret } as Parameters<typeof sendMessage>[0]);
    };
    // Capture phase, so an early OK is stopped before the focused button sees it.
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [currentPhase, playerCount, modalOpen, hostSecret, sendMessage]);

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

  if (!roomState) {
    return (
      <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <p className="text-sm text-[#e09f3e]">Connecting TV Host Screen</p>
          <p className="text-2xl font-bold font-display">Setting up Room {roomCode}...</p>
          {errorMsg && <p className="text-sm text-[#c83e37]">{errorMsg}</p>}
        </div>
      </div>
    );
  }

  const prompt = roomState.currentPrompt;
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
  const showIntroOverlay =
    Boolean(prompt) &&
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
        (prompt.format === 'pub_nostalgia' && prompt.nostalgiaArtId))
  );

  const sw = normalizeLanguageMix(roomState.languageMix) === 'swahili';
  const copy = getUiCopy(roomState.languageMix);
  const performer = roomState.players.find((p) => p.id === prompt?.performerId);
  const roundName = prompt ? formatLabel(prompt.format, roomState.languageMix) : '';
  const joinHost = window.location.host;

  return (
    <div
      ref={rootRef}
      className={`tv-root ${
        isScrollLockedPhase ? 'h-dvh overflow-hidden' : 'min-h-screen'
      } relative bg-[#13110f] text-[#f6f2ea] tv-safe-zone flex flex-col justify-between gap-4`}
    >
      {hypeBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-6 py-2.5 rounded-xl bg-[#e09f3e] text-[#13110f] font-display font-extrabold text-2xl score-pop-anim">
          {hypeBanner}
        </div>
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
            isDoublePoints={roomState.isDoublePoints}
            languageMix={roomState.languageMix}
          />
        </Suspense>
      )}

      {/* Top bar: what game this is, where we are, and how to join. */}
      <header className="relative z-10 flex items-center justify-between gap-6 pb-3 border-b border-[#f6f2ea]/10 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={handleExitPress}
            aria-label={exitArmed ? 'Press again to leave the game' : 'Leave the game'}
            className={`min-h-[2.6rem] px-3 rounded-lg text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              exitArmed
                ? 'bg-[#c83e37] text-[#f6f2ea]'
                : 'bg-[#201d1a] text-[#a89f91] hover:text-[#f6f2ea]'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            {exitArmed ? 'Press again to leave' : 'Exit'}
          </button>
          <BrandLogo size="md" />
          {roomState.phase !== 'LOBBY' && roomState.phase !== 'GAME_OVER' && (
            <span className="text-lg text-[#cfc6b8] tabular-nums whitespace-nowrap">
              {sw ? 'Raundi' : 'Round'} {roomState.roundIndex + 1}{' '}
              <span className="text-[#a89f91]">/ {roomState.totalRounds}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {roomState.phase !== 'LOBBY' && (
            <span className="mr-3 text-base text-[#a89f91] whitespace-nowrap">
              {sw ? 'Jiunge' : 'Join'}: {joinHost} ·{' '}
              <span className="font-bold text-[#f6f2ea] tracking-[0.15em]">{roomState.code}</span>
            </span>
          )}
          <button
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
            title="Full screen (F)"
            className="min-h-[2.6rem] min-w-[2.6rem] flex items-center justify-center rounded-lg bg-[#201d1a] text-[#a89f91] hover:text-[#f6f2ea]"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={handleToggleVoice}
            aria-label={voiceEnabled ? 'Turn off spoken countdown' : 'Turn on spoken countdown'}
            title="Spoken countdown"
            className={`min-h-[2.6rem] min-w-[2.6rem] flex items-center justify-center rounded-lg ${
              voiceEnabled && !muted ? 'bg-[#2a2622] text-[#f6f2ea]' : 'bg-[#201d1a] text-[#6f675c]'
            }`}
          >
            {voiceEnabled && !muted ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </button>
          <button
            onClick={handleToggleBeat}
            aria-label={beatEnabled ? 'Turn off background music' : 'Turn on background music'}
            title="Background music (B)"
            className={`min-h-[2.6rem] min-w-[2.6rem] flex items-center justify-center rounded-lg ${
              beatEnabled && !muted ? 'bg-[#2a2622] text-[#f6f2ea]' : 'bg-[#201d1a] text-[#6f675c]'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>
          <button
            onClick={handleToggleMute}
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            title="Sound (M)"
            className={`min-h-[2.6rem] min-w-[2.6rem] flex items-center justify-center rounded-lg ${
              muted ? 'bg-[#201d1a] text-[#6f675c]' : 'bg-[#2a2622] text-[#f6f2ea]'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {connectionStatus === 'reconnecting' && (
        <div className="px-4 py-2 rounded-xl bg-[#c83e37]/20 border border-[#c83e37]/40 text-sm text-[#f6f2ea] text-center">
          Reconnecting host screen to room {roomState.code}...
        </div>
      )}

      {/* LOBBY: how to join, who is in, start. */}
      {roomState.phase === 'LOBBY' && (
        <main className="relative z-10 flex-1 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 items-start py-4">
          {/* Left: how to join */}
          <section className="space-y-8">
            <div className="space-y-2">
              <h1 className="text-5xl font-extrabold font-display leading-tight">Join on your phone</h1>
              <p className="text-xl text-[#cfc6b8]">No app needed. Any phone browser works.</p>
            </div>
            <div className="flex items-center gap-8">
              <div className="p-3 bg-[#f6f2ea] rounded-xl shrink-0">
                <QRCodeSVG
                  value={joinUrl}
                  size={256}
                  bgColor="#f6f2ea"
                  fgColor="#13110f"
                  className="w-[12rem] h-[12rem]"
                />
              </div>
              <ol className="space-y-4 text-xl text-[#cfc6b8]">
                <li>
                  <span className="text-[#a89f91]">1.</span> Scan the code, or go to{' '}
                  <span className="text-[#f6f2ea] font-semibold">{joinHost}</span>
                </li>
                <li>
                  <span className="text-[#a89f91]">2.</span> Enter the room code
                </li>
                <li>
                  <span className="block text-7xl font-extrabold font-display tracking-[0.2em] text-[#e09f3e] tabular-nums">
                    {roomState.code}
                  </span>
                </li>
              </ol>
            </div>
          </section>

          {/* Right: players, start, settings */}
          <section className="flex flex-col gap-6 rounded-2xl bg-[#1c1916] p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-3xl font-bold font-display">
                {roomState.players.length === 0
                  ? 'Waiting for players'
                  : `${roomState.players.length} ${roomState.players.length === 1 ? 'player' : 'players'} in`}
              </h2>
              <p className="text-base text-[#a89f91]">
                {roomState.mode === 'couples'
                  ? 'Couples: 2 players'
                  : roomState.mode === 'squad'
                  ? 'Up to 8 players'
                  : 'Up to 8 players, then everyone else joins the audience'}
              </p>
            </div>

            {roomState.teamMode?.enabled && (
              <div className="grid grid-cols-2 gap-3">
                <div className="px-4 py-2.5 rounded-lg bg-[#e09f3e]/12 flex items-center justify-between">
                  <span className="text-base font-bold text-[#e09f3e]">{roomState.teamMode.names.A}</span>
                  <span className="text-sm tabular-nums text-[#cfc6b8]">
                    {Object.values(roomState.teamMode.assignments).filter((t) => t === 'A').length} players
                  </span>
                </div>
                <div className="px-4 py-2.5 rounded-lg bg-[#1b9aaa]/15 flex items-center justify-between">
                  <span className="text-base font-bold text-[#5bd1df]">{roomState.teamMode.names.B}</span>
                  <span className="text-sm tabular-nums text-[#cfc6b8]">
                    {Object.values(roomState.teamMode.assignments).filter((t) => t === 'B').length} players
                  </span>
                </div>
              </div>
            )}

            {roomState.players.length === 0 ? (
              <p className="py-10 text-center text-xl text-[#a89f91] border border-dashed border-[#f6f2ea]/15 rounded-xl">
                Names appear here as people join.
              </p>
            ) : (
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
                {roomState.players.map((p) => {
                  const team = roomState.teamMode?.assignments[p.id];
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center gap-3 p-3 rounded-xl bg-[#13110f] ${
                        roomState.teamMode?.enabled
                          ? team === 'B'
                            ? 'ring-1 ring-[#1b9aaa]/60'
                            : 'ring-1 ring-[#e09f3e]/60'
                          : ''
                      }`}
                    >
                      <AvatarMark avatarId={p.avatarId} size={44} />
                      <div className="min-w-0 flex-1">
                        <p className="text-lg font-semibold truncate">{p.name}</p>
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
                              team === 'B' ? 'text-[#5bd1df]' : 'text-[#e09f3e]'
                            }`}
                          >
                            {team === 'B' ? roomState.teamMode.names.B : roomState.teamMode.names.A} · Swap
                          </button>
                        ) : (
                          <p className="text-sm text-[#a89f91]">
                            {p.connected ? (p.spiceOptIn ? 'Spicy questions on' : 'Ready') : 'Reconnecting...'}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between gap-4">
              <p className="text-base text-[#a89f91]">
                {roomState.totalRounds} rounds
                {roomState.mode === 'couples' && roomState.spiceActive ? ' · spicy questions on' : ''}
              </p>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <button
                  data-tv-primary
                  onClick={() => {
                    soundFx.startPartyBeat();
                    sendMessage({ type: 'host:start_game', hostSecret });
                  }}
                  disabled={roomState.players.length < 1}
                  className="min-h-[3.5rem] px-10 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-xl flex items-center gap-2.5 hover:bg-[#ebb156] transition-colors disabled:opacity-40 whitespace-nowrap"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Start game
                </button>
                {roomState.players.length >= 1 && <KeyHint phase={roomState.phase} />}
              </div>
            </div>

            {/* Settings, each row labelled so it is clear what it changes. */}
            <div className="pt-5 border-t border-[#f6f2ea]/10 space-y-3">
              <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-3">
                <span className="text-base text-[#a89f91]">Group</span>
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
                      className={`min-h-[2.75rem] px-3 rounded-lg text-sm font-semibold whitespace-nowrap ${
                        roomState.mode === m
                          ? 'bg-[#f6f2ea] text-[#13110f]'
                          : 'bg-[#13110f] text-[#cfc6b8] hover:text-[#f6f2ea]'
                      }`}
                    >
                      {MODE_LABELS[m]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-3">
                <span className="text-base text-[#a89f91]">Difficulty</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['easy', 'mixed', 'hard'] as const).map((d) => (
                    <button
                      key={d}
                      onClick={() => sendMessage({ type: 'host:update_config', hostSecret, difficulty: d })}
                      aria-pressed={roomState.difficulty === d}
                      className={`min-h-[2.75rem] px-3 rounded-lg text-sm font-semibold whitespace-nowrap ${
                        roomState.difficulty === d
                          ? 'bg-[#f6f2ea] text-[#13110f]'
                          : 'bg-[#13110f] text-[#cfc6b8] hover:text-[#f6f2ea]'
                      }`}
                    >
                      {DIFFICULTY_LABELS[d]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-3">
                <span className="text-base text-[#a89f91]">Mood</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['chill', 'lit', 'savage'] as EnergyLevel[]).map((en) => (
                    <button
                      key={en}
                      onClick={() => handleSelectEnergy(en)}
                      aria-pressed={roomState.energy === en}
                      className={`min-h-[2.75rem] px-3 rounded-lg text-sm font-semibold whitespace-nowrap ${
                        roomState.energy === en
                          ? 'bg-[#f6f2ea] text-[#13110f]'
                          : 'bg-[#13110f] text-[#cfc6b8] hover:text-[#f6f2ea]'
                      }`}
                    >
                      {ENERGY_LABELS[en]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-3">
                <span className="text-base text-[#a89f91]">Language</span>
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
                      className={`min-h-[2.75rem] px-3 rounded-lg text-sm font-semibold whitespace-nowrap ${
                        normalizeLanguageMix(roomState.languageMix) === l.id
                          ? 'bg-[#f6f2ea] text-[#13110f]'
                          : 'bg-[#13110f] text-[#cfc6b8] hover:text-[#f6f2ea]'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-3">
                <span className="text-base text-[#a89f91]">Teams</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => sendMessage({ type: 'host:toggle_team_mode', hostSecret })}
                    aria-pressed={Boolean(roomState.teamMode?.enabled)}
                    className={`min-h-[2.75rem] px-4 rounded-lg text-sm font-semibold flex items-center gap-2 ${
                      roomState.teamMode?.enabled
                        ? 'bg-[#f6f2ea] text-[#13110f]'
                        : 'bg-[#13110f] text-[#cfc6b8] hover:text-[#f6f2ea]'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    {roomState.teamMode?.enabled ? 'Two teams' : 'Everyone for themselves'}
                  </button>
                  {roomState.teamMode?.enabled && roomState.players.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => sendMessage({ type: 'host:shuffle_teams', hostSecret })}
                      className="min-h-[2.75rem] px-4 rounded-lg bg-[#13110f] text-sm font-semibold text-[#cfc6b8] hover:text-[#f6f2ea] flex items-center gap-2"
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
                  <div className="pt-3 border-t border-[#f6f2ea]/10 space-y-4">
                    <button
                      type="button"
                      onClick={() => setLobbyToolsOpen((prev) => !prev)}
                      aria-expanded={toolsExpanded}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/12 text-xs font-semibold text-[#f6f2ea] hover:border-[#e09f3e]/50 flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[#e09f3e] shrink-0" />
                        <span className="truncate">Music and your own questions</span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0 text-[11px] text-[#a89f91]">
                        {activeToolSummary && (
                          <span className="text-[#2d936c] font-medium">{activeToolSummary}</span>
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
                            className="min-h-[38px] px-2.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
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
                            className="min-h-[38px] px-2.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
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
                        <form onSubmit={handleGenerateAiRound} className="pt-3 border-t border-[#f6f2ea]/10 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#e09f3e] flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5" />
                              Write questions with AI (optional)
                            </span>
                            {roomState.customDeckCount > 0 && (
                              <span className="text-xs tabular-nums text-[#2d936c]">
                                {roomState.customDeckCount} of your questions added
                              </span>
                            )}
                          </div>

                          {hostAccount && (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className={`tabular-nums ${aiLimitReached ? 'text-[#e09f3e]' : 'text-[#a89f91]'}`}>
                                {aiAllowanceLine(hostAccount.ai)}
                                {hostAccount.pass ? ` · ${hostAccount.pass.label}` : ''}
                              </span>
                              {!hostAccount.signedIn && (
                                <button
                                  type="button"
                                  onClick={openAuthModal}
                                  className="font-semibold text-[#e09f3e] hover:underline"
                                >
                                  Sign in for 3 a day
                                </button>
                              )}
                              {hostAccount.signedIn && !hostAccount.pass && passOptions && (
                                <button
                                  type="button"
                                  onClick={() => setBuyPassOpen(true)}
                                  className="font-semibold text-[#e09f3e] hover:underline"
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
                              className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                            />
                            <select
                              value={aiFormat}
                              onChange={(e) => setAiFormat(e.target.value as typeof aiFormat)}
                              className="min-h-[42px] px-2.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea]"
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
                            <div className="p-3 rounded-xl bg-[#c83e37]/15 border border-[#c83e37]/40 flex items-center justify-between gap-3">
                              <p className="text-xs text-[#f6f2ea]">{aiError}</p>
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
                                className="min-h-[34px] px-3 rounded-lg bg-[#c83e37] text-[#f6f2ea] text-xs font-semibold hover:opacity-90 disabled:opacity-50 shrink-0 flex items-center gap-1"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Retry
                              </button>
                              )}
                            </div>
                          )}
                          {aiMessage && <p className="text-xs text-[#2d936c]">{aiMessage}</p>}

                          <button
                            type="submit"
                            disabled={aiLoading || !aiTopic.trim() || aiLimitReached}
                            className="w-full min-h-[42px] px-4 rounded-xl bg-[#2a2622] border border-[#f6f2ea]/15 text-xs font-semibold text-[#f6f2ea] hover:bg-[#332e29] disabled:opacity-50 whitespace-nowrap"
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
                          <div className="pt-3 border-t border-[#f6f2ea]/10 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#e09f3e]">
                                {aiDraftPrompts.length} drafts. Check them before they go on the TV
                              </span>
                              <button
                                type="button"
                                disabled={aiLoading || !lastAiConfig}
                                onClick={() => lastAiConfig && requestAiDrafts(lastAiConfig.topic, lastAiConfig.format)}
                                className="text-xs font-semibold text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1 disabled:opacity-50"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Regenerate
                              </button>
                            </div>

                            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                              {aiDraftPrompts.map((draft) => (
                                <div
                                  key={draft.id}
                                  className="p-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 flex items-start justify-between gap-2.5 text-left"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <div className="text-[11px] font-semibold text-[#e09f3e]">
                                      {formatLabel(draft.format)} · {tierLabel(draft.tier)}
                                    </div>
                                    <p className="text-xs font-medium text-[#f6f2ea] leading-snug">{draft.prompt}</p>
                                    <p className="text-[11px] text-[#2d936c]">
                                      Answer: <span className="font-semibold">{draft.answer}</span>
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAiDraftPrompts((prev) => prev.filter((item) => item.id !== draft.id))
                                    }
                                    aria-label="Delete draft question"
                                    className="p-1.5 rounded-lg text-[#a89f91] hover:text-[#c83e37] shrink-0"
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
                                className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs font-semibold text-[#a89f91] hover:text-[#f6f2ea]"
                              >
                                Discard
                              </button>
                              <button
                                type="button"
                                disabled={aiApproving}
                                onClick={handleApproveAiDrafts}
                                className="flex-1 min-h-[40px] px-4 rounded-xl bg-[#2d936c] text-[#f6f2ea] text-xs font-bold hover:bg-[#36a87d] disabled:opacity-50"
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
            </div>
          </section>
        </main>
      )}

      {/* TEGA RITUAL (Kitendawili! -> Tega!) */}
      {roomState.phase === 'TEGA_RITUAL' && (
        <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-8 py-8">
          <p className="text-2xl font-semibold text-[#a89f91]">{roundName}</p>
          <h1 className="text-8xl font-extrabold font-display text-[#f6f2ea]">“Kitendawili!”</h1>
          <p className="text-3xl text-[#cfc6b8] max-w-[48rem] leading-snug">
            {sw ? (
              <>Wote semeni <span className="text-[#f6f2ea] font-bold">“Tega!”</span>, kisha bonyeza Tega kwenye simu.</>
            ) : (
              <>Everyone shout <span className="text-[#f6f2ea] font-bold">“Tega!”</span>, then press Tega on your phone.</>
            )}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {roomState.players.map((p) => {
              const ready = roomState.tegaReadyIds.includes(p.id);
              return <PlayerStatusChip key={p.id} player={{ ...p, hasResponded: ready }} />;
            })}
          </div>
          <p className="text-2xl tabular-nums text-[#cfc6b8]">
            {roomState.tegaReadyIds.length} of {roomState.players.length} ready · {secondsLeft}s
          </p>
          <div className="flex flex-col items-center gap-2">
            <button
              data-tv-primary
              onClick={() => sendMessage({ type: 'host:open_riddle', hostSecret })}
              className="min-h-[3.5rem] px-10 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] text-xl font-bold hover:bg-[#ebb156] whitespace-nowrap"
            >
              Show the riddle
            </button>
            <KeyHint phase={roomState.phase} />
          </div>
        </main>
      )}

      {/* BLUFF WRITE PHASE (Sheng Dictionary) */}
      {roomState.phase === 'BLUFF_WRITE' && prompt && (
        <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-6 py-4 max-w-[64rem] mx-auto w-full">
          <p className="text-2xl font-semibold text-[#a89f91]">
            {roundName} · {sw ? 'Hatua ya 1 kati ya 2' : 'Step 1 of 2'}
          </p>
          <h1 className={`${getTvPromptFontClass(prompt.prompt)} font-bold font-display text-[#f6f2ea] leading-tight`}>
            {prompt.prompt}
          </h1>
          <p className="text-2xl text-[#cfc6b8] max-w-[52rem] leading-snug">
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
            <span className="tabular-nums text-6xl font-extrabold text-[#f6f2ea]">{secondsLeft}</span>
            <div className="flex flex-col items-center gap-1.5">
              <button
                data-tv-primary
                onClick={() => sendMessage({ type: 'host:skip_prompt', hostSecret })}
                className="min-h-[3rem] px-6 py-2 rounded-xl bg-[#2a2622] text-lg font-semibold text-[#f6f2ea] hover:bg-[#332e29] whitespace-nowrap"
              >
                Go to voting
              </button>
              <KeyHint phase={roomState.phase} />
            </div>
          </div>
        </main>
      )}

      {/* QUESTION ACTIVE PHASE */}
      {roomState.phase === 'QUESTION_ACTIVE' && prompt && (
        <main className="relative z-10 flex-1 min-h-0 flex flex-col gap-4 max-w-[84rem] mx-auto w-full py-2">
          <div className="space-y-2.5 shrink-0">
            <div className="flex items-end justify-between gap-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xl text-[#a89f91]">
                <span className="text-[#f6f2ea] font-bold">{roundName}</span>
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
                    ? `${icebreakerPoints(prompt.icebreakerSubType, TIER_POINTS[prompt.tier])} ${sw ? 'alama' : 'points'}`
                    : `${tierLabel(prompt.tier, roomState.languageMix)} · ${TIER_POINTS[prompt.tier]} ${sw ? 'alama' : 'points'}`}
                </span>
                {roomState.isDoublePoints && (
                  <span className="ml-1 px-2.5 py-0.5 rounded-md bg-[#e09f3e] text-[#13110f] text-base font-bold">
                    {sw ? 'Alama mara mbili' : 'Double points'}
                  </span>
                )}
                {prompt.isAiGenerated && <span className="text-base">· AI</span>}
                {roomState.isPaused && (
                  <span className="ml-1 px-2.5 py-0.5 rounded-md bg-[#f6f2ea] text-[#13110f] text-base font-bold">
                    {sw ? 'Imesimamishwa' : 'Paused'}
                  </span>
                )}
              </div>
              <span
                className={`tabular-nums text-6xl font-extrabold leading-none ${
                  secondsLeft <= 5 ? 'text-[#e5574f]' : 'text-[#f6f2ea]'
                }`}
              >
                {secondsLeft}
              </span>
            </div>

            <div className="h-2 w-full bg-[#201d1a] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  secondsLeft <= 5 ? 'bg-[#e5574f]' : 'bg-[#e09f3e]'
                }`}
                style={{ width: `${timerPct}%` }}
              />
            </div>
          </div>

          <FitToHeight>
          <div
            className={`grid gap-10 items-center ${
              isPictureQuestion
                ? 'lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]'
                : 'lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]'
            }`}
          >
            {/* In a picture round the picture is the question, so it shows on every screen size. */}
            <div className={isPictureQuestion ? 'block w-full max-w-3xl mx-auto lg:max-w-none' : 'hidden lg:block'}>
              <TvVisual
                prompt={prompt}
                landmark={countyLandmark}
                languageMix={roomState.languageMix}
                tileRevealState={roomState.tileRevealState}
                multiplier={roomState.isDoublePoints ? 2 : 1}
                onRevealTile={
                  prompt.tileReveal
                    ? (tileIndex) =>
                        sendMessage({
                          type: 'host:reveal_tile',
                          hostSecret,
                          tileIndex,
                        })
                    : undefined
                }
              />
            </div>

            <div className="min-w-0 flex flex-col gap-5 text-center lg:text-left">
              {prompt.isSpicy && (
                <p className="text-lg font-semibold text-[#e09f3e] flex items-center gap-2">
                  <Heart className="w-5 h-5" /> {sw ? 'Swali la watu wazima. Mtu yeyote anaweza kuruka.' : 'Spicy question. Anyone can skip it.'}
                </p>
              )}

              {performer && (
                <p className="flex items-center justify-center lg:justify-start gap-4 text-4xl font-extrabold font-display text-[#e09f3e]">
                  <AvatarMark avatarId={performer.avatarId} size={64} />
                  {copy.onTheSpotOther(performer.name)}
                </p>
              )}

              <h1 className={`${getTvPromptFontClass(prompt.prompt)} font-bold font-display text-[#f6f2ea] leading-tight`}>
                {prompt.prompt}
              </h1>
              {/* Only people who sent in a riddle are credited ("Name · County"); reference sources are not. */}
              {prompt.credit?.includes(' · ') && (
                <p className="text-lg text-[#a89f91]">{sw ? 'Imetumwa na' : 'Sent in by'} {prompt.credit}</p>
              )}

              {isBluffFormat(prompt.format) && roomState.bluffChoices.length > 0 ? (
                <OptionGrid options={roomState.bluffChoices.map((b) => b.text)} />
              ) : prompt.options && prompt.options.length > 0 ? (
                <OptionGrid options={prompt.options} />
              ) : prompt.format === 'una_uhakika' && prompt.twistKind === 'closest_guess' ? (
                <div className="space-y-2">
                  <p className="text-4xl font-extrabold font-display text-[#f6f2ea]">
                    {sw ? 'Andika makisio yako kwenye simu.' : 'Type your guess on your phone.'}
                  </p>
                  <p className="text-xl text-[#a89f91]">
                    {prompt.unit ? `Your answer is in ${prompt.unit}. ` : ''}Closest wins, and near misses still earn points.
                  </p>
                </div>
              ) : (
                <p className="text-2xl text-[#cfc6b8]">
                  {performer
                    ? sw ? 'Waamuzi, pigeni kura kwenye simu zenu.' : 'Judges, vote on your phones.'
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
                />
              )}
            </div>
          </div>
          </FitToHeight>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#f6f2ea]/10 shrink-0">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              {roomState.players.map((p) => (
                <PlayerStatusChip key={p.id} player={p} compact={roomState.players.length > 5} />
              ))}
              <span className="tabular-nums text-lg text-[#a89f91] ml-1">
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
                  className={`min-h-[2.75rem] px-4 rounded-lg text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                    roomState.isPaused
                      ? 'bg-[#f6f2ea] text-[#13110f]'
                      : 'bg-[#201d1a] text-[#f6f2ea] hover:bg-[#2a2622]'
                  }`}
                >
                  {roomState.isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
                  {roomState.isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:extend_timer', hostSecret, ms: 10000 })}
                  className="min-h-[2.75rem] px-4 rounded-lg bg-[#201d1a] text-sm font-semibold tabular-nums text-[#f6f2ea] hover:bg-[#2a2622] whitespace-nowrap"
                >
                  +10 sec
                </button>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:trigger_hype', hostSecret, kind: 'cheer' })}
                  aria-label="Play a cheer"
                  title="Cheer"
                  className="min-h-[2.75rem] min-w-[2.75rem] rounded-lg bg-[#201d1a] text-[#cfc6b8] hover:bg-[#2a2622] flex items-center justify-center"
                >
                  <PartyPopper className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:trigger_hype', hostSecret, kind: 'horn' })}
                  aria-label="Play an air horn"
                  title="Air horn"
                  className="min-h-[2.75rem] min-w-[2.75rem] rounded-lg bg-[#201d1a] text-[#cfc6b8] hover:bg-[#2a2622] flex items-center justify-center"
                >
                  <Megaphone className="w-4 h-4" />
                </button>
                <button
                  data-tv-primary
                  onClick={() => sendMessage({ type: 'host:skip_prompt', hostSecret })}
                  className="min-h-[2.75rem] px-5 py-2 rounded-lg bg-[#2a2622] text-sm font-semibold text-[#f6f2ea] hover:bg-[#332e29] whitespace-nowrap"
                >
                  {sw ? 'Onyesha jibu' : 'Show answer'}
                </button>
              </div>
              <KeyHint phase={roomState.phase} />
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
                <div className="rounded-2xl bg-[#1c1916] border-l-8 border-[#2d936c] p-7 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-lg font-semibold">
                    <span className="flex items-center gap-2 text-[#5cc49b]">
                      <CheckCircle2 className="w-6 h-6" /> {prompt.format === 'icebreaker' ? copy.theResultLabel : sw ? 'Jibu' : 'The answer'}
                      {roomState.reveal.countyName && (
                        <span className="ml-1 font-normal text-[#a89f91]">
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
                    } font-extrabold font-display text-[#f6f2ea]`}
                  >
                    {roomState.reveal.correctAnswer}
                  </h2>

                  <p className="text-2xl text-[#cfc6b8] leading-relaxed">{roomState.reveal.culturalNote}</p>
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
                          b.isReal ? 'bg-[#2d936c]/20 ring-2 ring-[#2d936c]' : 'bg-[#1c1916]'
                        }`}
                      >
                        <div className="text-xl font-semibold text-[#f6f2ea] leading-snug">{b.text}</div>
                        <div className="text-base text-[#a89f91] mt-1.5">
                          {b.isReal ? (sw ? 'Jibu la kweli' : 'Real answer') : sw ? `Feki ya ${b.authorName}` : `${b.authorName}’s fake`} ·{' '}
                          <span className="tabular-nums">
                            {b.voterIds?.length ?? 0} {(b.voterIds?.length ?? 0) === 1 ? (sw ? 'kura' : 'vote') : sw ? 'kura' : 'votes'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {roomState.reveal.voteTallies && roomState.reveal.voteTallies.length > 0 && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {roomState.reveal.voteTallies.map((vt, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-xl ${
                          vt.isWinner ? 'bg-[#e09f3e]/15 ring-2 ring-[#e09f3e]' : 'bg-[#1c1916]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-semibold text-xl text-[#f6f2ea]">{vt.label}</span>
                          <span className="tabular-nums text-lg text-[#cfc6b8] shrink-0">
                            {vt.count} {vt.count === 1 ? (sw ? 'kura' : 'vote') : sw ? 'kura' : 'votes'}
                          </span>
                        </div>
                        <p className="text-sm text-[#a89f91] mt-1.5">{vt.voterNames.join(', ')}</p>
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
                      answer={roomState.reveal.correctAnswer}
                      languageMix={roomState.languageMix}
                      tileRevealState={roomState.tileRevealState}
                      revealAll={Boolean(prompt.tileReveal)}
                      multiplier={roomState.isDoublePoints ? 2 : 1}
                      compact={roomState.reveal.winners.length > 2}
                    />
                  </div>
                )}

                <div className="space-y-2.5">
                  <h3 className="text-lg font-semibold text-[#a89f91]">
                    {sw ? 'Waliopata alama' : 'Who scored'}
                  </h3>
                  {roomState.reveal.winners.length > 0 ? (
                    <div className={roomState.reveal.winners.length > 4 ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
                      {roomState.reveal.winners.slice(0, 8).map((w, idx) => {
                        const who = roomState.players.find((p) => p.id === w.playerId);
                        return (
                          <div
                            key={`${w.playerId}-${idx}`}
                            className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#1c1916]"
                          >
                            {who && <AvatarMark avatarId={who.avatarId} size={32} />}
                            <div className="min-w-0 flex-1">
                              <p className="text-lg font-semibold text-[#f6f2ea] truncate leading-tight">{w.name}</p>
                              <p className="text-sm text-[#a89f91] truncate leading-tight">{w.reason}</p>
                            </div>
                            <span className="tabular-nums text-2xl font-extrabold text-[#5cc49b] shrink-0">
                              +{w.points}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xl text-[#cfc6b8]">{sw ? 'Hakuna aliyepata hili.' : 'Nobody got this one.'}</p>
                  )}
                </div>
              </div>
            </div>
          </FitToHeight>

          <div className="flex items-center justify-between gap-4 pt-1 shrink-0">
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="min-h-[2.75rem] px-4 py-2 rounded-lg bg-[#1c1916] text-sm font-semibold text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-2 whitespace-nowrap"
            >
              <Flag className="w-4 h-4" />
              {reportedQuestionIds[prompt.id] ? 'Reported' : 'Something wrong with this question?'}
            </button>

            <div className="flex flex-col items-end gap-1.5">
              <button
                data-tv-primary
                onClick={() => sendMessage({ type: 'host:next_step', hostSecret })}
                className="min-h-[3.5rem] px-10 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-xl flex items-center gap-2.5 hover:bg-[#ebb156] whitespace-nowrap"
              >
                {roomState.roundIndex + 1 >= roomState.totalRounds
                  ? sw ? 'Matokeo ya mwisho' : 'Final scores'
                  : sw ? 'Alama' : 'Scores'}
                <SkipForward className="w-5 h-5" />
              </button>
              <KeyHint phase={roomState.phase} />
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
        const nextRound = roomState.roundIndex + 2;
        const lastNext = nextRound === roomState.totalRounds;
        return (
          <main className="relative z-10 flex-1 min-h-0 flex flex-col gap-6 max-w-[64rem] mx-auto w-full py-2">
            <div className="flex items-end justify-between gap-4 shrink-0">
              <h2 className="text-5xl font-extrabold font-display text-[#f6f2ea]">{sw ? 'Alama' : 'Scores'}</h2>
              <span className="text-xl text-[#a89f91] tabular-nums">
                {sw
                  ? `Baada ya raundi ${roomState.roundIndex + 1} kati ya ${roomState.totalRounds}`
                  : `After round ${roomState.roundIndex + 1} of ${roomState.totalRounds}`}
              </span>
            </div>

            {roomState.teamMode?.enabled && (
              <div className="grid grid-cols-2 gap-4 shrink-0">
                <div className="px-5 py-3.5 rounded-xl bg-[#e09f3e]/12 flex items-center justify-between">
                  <span className="text-2xl font-display font-bold text-[#e09f3e]">{roomState.teamMode.names.A}</span>
                  <span className="tabular-nums text-3xl font-extrabold text-[#f6f2ea]">{roomState.teamMode.scores.A}</span>
                </div>
                <div className="px-5 py-3.5 rounded-xl bg-[#1b9aaa]/15 flex items-center justify-between">
                  <span className="text-2xl font-display font-bold text-[#5bd1df]">{roomState.teamMode.names.B}</span>
                  <span className="tabular-nums text-3xl font-extrabold text-[#f6f2ea]">{roomState.teamMode.scores.B}</span>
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
                      className={`relative overflow-hidden rounded-xl ${leading ? 'bg-[#2a2219]' : 'bg-[#1c1916]'}`}
                    >
                      <div
                        className={`absolute inset-y-0 left-0 transition-[width] duration-700 ${
                          leading ? 'bg-[#e09f3e]/20' : 'bg-[#f6f2ea]/[0.05]'
                        }`}
                        style={{ width: `${scoreBarPercent(p.score, topScore)}%` }}
                        aria-hidden="true"
                      />
                      <div className={`relative flex items-center gap-5 px-5 ${dense ? 'py-2' : 'py-3.5'}`}>
                        <span
                          className={`w-10 text-right tabular-nums text-3xl font-extrabold shrink-0 ${
                            leading ? 'text-[#e09f3e]' : 'text-[#a89f91]'
                          }`}
                        >
                          {rank}
                        </span>
                        <AvatarMark avatarId={p.avatarId} size={dense ? 40 : 52} />
                        <div className="min-w-0 flex-1">
                          <p className={`${dense ? 'text-xl' : 'text-2xl'} font-bold text-[#f6f2ea] truncate leading-tight`}>
                            {p.name}
                          </p>
                          {p.streak >= 2 && (
                            <p className="text-base text-[#a89f91] leading-tight">
                              {sw ? `${p.streak} mfululizo` : `${p.streak} in a row`}
                            </p>
                          )}
                        </div>
                        {p.lastPointsDelta > 0 && (
                          <span className="score-pop-anim tabular-nums text-xl font-bold text-[#5cc49b] shrink-0">
                            +{p.lastPointsDelta}
                          </span>
                        )}
                        <span
                          className={`tabular-nums ${dense ? 'text-3xl' : 'text-4xl'} font-extrabold text-[#f6f2ea] min-w-[5.5rem] text-right shrink-0`}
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
              <p className="text-xl text-[#cfc6b8]">
                {lastNext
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
                    sendMessage({ type: 'host:next_step', hostSecret });
                  }}
                  className="min-h-[3.5rem] px-10 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-xl hover:bg-[#ebb156] whitespace-nowrap"
                >
                  {lastNext
                    ? sw ? 'Raundi ya mwisho' : 'Last round'
                    : sw ? `Raundi ${nextRound}` : `Round ${nextRound}`}
                </button>
                <KeyHint phase={roomState.phase} />
              </div>
            </div>
          </main>
        );
      })()}

      {/* GAME OVER */}
      {roomState.phase === 'GAME_OVER' && (() => {
        const { champions, sorted, ranks, awards } = computeAwards(roomState.players);
        return (
          <main className="relative z-10 flex-1 max-w-[72rem] mx-auto w-full flex flex-col justify-center space-y-6 py-4">
            <CelebrationConfetti variant="victory" triggerKey={`go-${roomState.code}-${roomState.roundIndex}`} />
            <div className="text-center space-y-2">
              <p className="text-2xl font-semibold text-[#a89f91]">{sw ? 'Mchezo umeisha' : 'Game over'}</p>
              <h1 className="text-6xl font-extrabold font-display text-[#f6f2ea]">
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
                <p className="tabular-nums text-xl text-[#cfc6b8] pt-1">
                  {roomState.teamMode.names.A}: {roomState.teamMode.scores.A} pts · {roomState.teamMode.names.B}:{' '}
                  {roomState.teamMode.scores.B} pts
                </p>
              )}
            </div>

            <Suspense fallback={null}>
              <PodiumIllustration players={roomState.players} />
            </Suspense>

            {awards.length > 0 && (
              <div className={`grid gap-4 ${({ 1: 'sm:grid-cols-1', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3' } as Record<number, string>)[awards.length]}`}>
                {awards.map((aw) => (
                  <div key={aw.key} className="p-5 rounded-xl bg-[#1c1916] space-y-1">
                    <p className="text-base text-[#a89f91]">{aw.title}</p>
                    <p className="text-2xl font-bold font-display text-[#f6f2ea]">{aw.name}</p>
                    <p className="text-base text-[#cfc6b8]">{aw.detail}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              {sorted.map((p, i) => {
                const isWinner = ranks[i] === 1 && p.score > 0;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-4 rounded-xl ${
                      isWinner ? 'bg-[#2a2219] ring-2 ring-[#e09f3e]' : 'bg-[#1c1916]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-8 text-right tabular-nums text-xl font-bold ${isWinner ? 'text-[#e09f3e]' : 'text-[#a89f91]'}`}>
                        {ranks[i]}
                      </span>
                      <AvatarMark avatarId={p.avatarId} size={40} />
                      <span className="text-xl font-semibold text-[#f6f2ea] truncate">{p.name}</span>
                    </div>
                    <span className="tabular-nums text-xl font-bold text-[#f6f2ea] shrink-0">{p.score}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={() => setRecapOpen(true)}
                className="min-h-[3.25rem] px-7 py-3 rounded-xl bg-[#2a2622] text-[#f6f2ea] font-semibold text-lg flex items-center gap-2 hover:bg-[#332e29] whitespace-nowrap"
              >
                <Share2 className="w-5 h-5" />
                {sw ? 'Shiriki WhatsApp' : 'Share on WhatsApp'}
              </button>
              <button
                data-tv-primary
                onClick={() => {
                  soundFx.startPartyBeat();
                  sendMessage({ type: 'host:play_again', hostSecret });
                }}
                className="min-h-[3.25rem] px-7 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-lg flex items-center gap-2 hover:bg-[#ebb156] whitespace-nowrap"
              >
                <RotateCcw className="w-5 h-5" />
                {sw ? 'Cheza tena' : 'Play again'}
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

      {prompt && (
        <ReportQuestionModal
          open={reportOpen}
          questionId={prompt.id}
          format={prompt.format}
          promptText={prompt.prompt}
          source="tv_host"
          roomCode={roomState.code}
          onClose={() => setReportOpen(false)}
          onReported={() =>
            setReportedQuestionIds((prev) => ({
              ...prev,
              [prompt.id]: true,
            }))
          }
        />
      )}
    </div>
  );
}
