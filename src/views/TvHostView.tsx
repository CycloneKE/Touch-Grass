import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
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
  Crown,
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
import { BrandLogo } from '../components/BrandMark';
import { CelebrationConfetti } from '../components/CelebrationConfetti';
import { KitengeBackdrop, KitengeBorderStrip } from '../components/art/EastAfricanPatterns';
import { CountyCategoryIcon, matchCountyLandmark } from '../components/art/CountyClashArt';
import { CountyLandmarkMedia } from '../components/art/CountyLandmarkMedia';
import { OPTION_STYLES } from '../lib/optionStyles';
import { RecapCardModal, championHeadline, computeAwards } from '../components/RecapCardModal';
import { ReportQuestionModal } from '../components/ReportQuestionModal';
import { hasConfirmed18Plus, mark18PlusConfirmed } from '../lib/deviceConsent';
import { soundFx } from '../lib/soundFx';
import {
  ignoreKeysForMs,
  isNextKey,
  primaryActionForPhase,
  primaryActionHint,
  rankByScore,
  scoreBarPercent,
} from '../lib/tvControls';
import { useRoomSocket } from '../lib/useRoomSocket';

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
  FORMAT_META,
  MUSIC_ERAS,
  MUSIC_THEMES,
  TIER_POINTS,
  normalizeLanguageMix,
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

type TvPrompt = NonNullable<PublicRoomState['currentPrompt']>;

/** Visible ring for keyboard and TV-remote navigation. */
const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f6f2ea]/80';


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
  return <p className="hidden lg:block text-sm text-[#a89f91]/80">Press {hint}</p>;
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
              className={`w-12 h-12 rounded-xl flex items-center justify-center font-mono-tabular font-extrabold text-xl shrink-0 ${style.chip}`}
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
    <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-gradient-to-br from-[#2e2417] via-[#1f1a14] to-[#181512] border border-[#e09f3e]/30 flex flex-col items-center justify-center gap-4">
      <KitengeBackdrop className="absolute inset-0 w-full h-full" opacity={0.16} />
      <div className="relative rounded-[2rem] bg-[#181512]/80 border border-[#e09f3e]/40 p-5 shadow-xl">
        <CountyCategoryIcon category={category} size={176} />
      </div>
      <p className="relative font-mono text-base uppercase tracking-[0.3em] text-[#e09f3e]">{category}</p>
      <KitengeBorderStrip className="absolute bottom-0 left-0 right-0" />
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
      className="w-full mx-auto rounded-3xl bg-[#201d1a] border border-[#f6f2ea]/10 p-3.5 shadow-xl"
      style={compact ? { maxWidth: '40vh' } : undefined}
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
  const currentPhase = roomState?.phase ?? null;
  const playerCount = roomState?.players.length ?? 0;
  const modalOpen = ageGateOpen || reportOpen || recapOpen;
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
      if (!isNextKey(info)) return;
      if (Date.now() - phaseChangedAt.current < ignoreKeysForMs(currentPhase)) return;
      const action = primaryActionForPhase(currentPhase, playerCount);
      if (!action) return;
      e.preventDefault();
      soundFx.startPartyBeat();
      sendMessage({ type: `host:${action}`, hostSecret } as Parameters<typeof sendMessage>[0]);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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
        headers: { 'Content-Type': 'application/json' },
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
  const formatMeta = prompt ? FORMAT_META[prompt.format] : null;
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

  return (
    <div
      className={`${
        isScrollLockedPhase ? 'h-dvh overflow-hidden' : 'min-h-screen'
      } relative bg-[#13110f] text-[#f6f2ea] tv-safe-zone flex flex-col justify-between gap-4`}
    >
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          aria-hidden="true"
          className="ambiance-orb-primary absolute -top-32 -left-24 w-[42rem] h-[42rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(224,159,62,0.16) 0%, rgba(224,159,62,0) 70%)',
          }}
        />
        <div
          aria-hidden="true"
          className="ambiance-orb-secondary absolute -bottom-36 -right-24 w-[40rem] h-[40rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(45,147,108,0.14) 0%, rgba(45,147,108,0) 70%)',
          }}
        />
        <KitengeBackdrop opacity={0.05} />
      </div>

      {hypeBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-6 py-2.5 rounded-2xl bg-[#e09f3e] text-[#13110f] font-display font-extrabold text-2xl tracking-wide shadow-2xl score-pop-anim">
          {hypeBanner}
        </div>
      )}

      {showIntroOverlay && prompt && (
        <Suspense fallback={null}>
          <RoundIntroCard
            roundKey={`${roomState.roundIndex}-${prompt.id}`}
            roundNumber={roomState.roundIndex + 1}
            totalRounds={roomState.totalRounds}
            format={prompt.format}
            isDoublePoints={roomState.isDoublePoints}
          />
        </Suspense>
      )}

      {/* Compact TV Safe-Zone Header */}
      <header className="relative z-10 flex items-center justify-between gap-6 pb-3 border-b border-[#f6f2ea]/10 shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={onExitHome}
            className="min-h-[42px] px-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-xs font-medium text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Exit
          </button>
          <BrandLogo size="md" />
        </div>

        <div className="hidden sm:flex items-center gap-3 text-sm text-[#a89f91]">
          <span className="capitalize">{roomState.mode.replace('_', ' ')}</span>
          <span aria-hidden="true">·</span>
          <span className="capitalize">{roomState.energy} energy</span>
          {roomState.phase !== 'LOBBY' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-[#f6f2ea]">
                Round {roomState.roundIndex + 1}/{roomState.totalRounds}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-sm font-mono-tabular">
            <span className="text-[#a89f91] mr-2">CODE</span>
            <span className="text-[#e09f3e] font-bold tracking-widest">{roomState.code}</span>
          </div>
          <button
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
            title="Full screen (F)"
            className={`min-h-[2.6rem] min-w-[2.6rem] flex items-center justify-center rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#f6f2ea] ${FOCUS_RING}`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={handleToggleVoice}
            aria-label={voiceEnabled ? 'Turn off voice countdown' : 'Turn on voice countdown'}
            title="Spoken Countdown"
            className={`min-h-[2.6rem] min-w-[2.6rem] px-2.5 flex items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
              voiceEnabled && !muted
                ? 'bg-[#e09f3e]/15 border-[#e09f3e]/40 text-[#e09f3e]'
                : 'bg-[#201d1a] border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#f6f2ea]'
            } ${FOCUS_RING}`}
          >
            {voiceEnabled && !muted ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </button>
          <button
            onClick={handleToggleBeat}
            aria-label={beatEnabled ? 'Turn off party beat' : 'Turn on party beat'}
            title="Party Beat (B)"
            className={`min-h-[2.6rem] min-w-[2.6rem] px-2.5 flex items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
              beatEnabled && !muted
                ? 'bg-[#e09f3e]/15 border-[#e09f3e]/40 text-[#e09f3e]'
                : 'bg-[#201d1a] border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#f6f2ea]'
            } ${FOCUS_RING}`}
          >
            <Music className="w-4 h-4" />
            <span className="hidden xl:inline">{beatEnabled && !muted ? 'Beat On' : 'Beat Off'}</span>
          </button>
          <button
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title="Mute (M)"
            className={`min-h-[2.6rem] min-w-[2.6rem] flex items-center justify-center rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#f6f2ea] ${FOCUS_RING}`}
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

      {/* LOBBY PHASE */}
      {roomState.phase === 'LOBBY' && (
        <main className="flex-1 grid lg:grid-cols-12 gap-8 items-start py-2">
          {/* Left: Join Code + QR + Vibe Controls */}
          <div className="lg:col-span-5 bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="p-3 bg-[#f6f2ea] rounded-xl shrink-0">
                <QRCodeSVG
                  value={joinUrl}
                  size={256}
                  bgColor="#f6f2ea"
                  fgColor="#13110f"
                  className="w-[11rem] h-[11rem]"
                />
              </div>
              <div className="space-y-2 text-center sm:text-left">
                <p className="text-xs font-medium text-[#e09f3e]">Scan or enter code on your phone</p>
                <p className="text-5xl font-bold font-mono-tabular tracking-[0.18em] text-[#f6f2ea]">
                  {roomState.code}
                </p>
                <p className="text-sm text-[#a89f91] break-all">{joinUrl}</p>
              </div>
            </div>

            <KitengeBorderStrip className="rounded-full overflow-hidden" />

            {/* Live Config Controls */}
            <div className="space-y-4">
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
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                      roomState.mode === m
                        ? 'bg-[#e09f3e] text-[#13110f]'
                        : 'bg-[#13110f] text-[#a89f91] hover:text-[#f6f2ea]'
                    }`}
                  >
                    {m.replace('_', ' ')}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['chill', 'lit', 'savage'] as EnergyLevel[]).map((en) => (
                  <button
                    key={en}
                    onClick={() => handleSelectEnergy(en)}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                      roomState.energy === en
                        ? 'bg-[#2a2622] text-[#e09f3e] border border-[#e09f3e]/50'
                        : 'bg-[#13110f] text-[#a89f91] hover:text-[#f6f2ea]'
                    }`}
                  >
                    {en}
                  </button>
                ))}
              </div>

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
                    className={`min-h-[38px] px-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      normalizeLanguageMix(roomState.languageMix) === l.id
                        ? 'bg-[#2d936c]/20 text-[#2d936c] border border-[#2d936c]/50'
                        : 'bg-[#13110f] text-[#a89f91] hover:text-[#f6f2ea]'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>

              {(() => {
                const toolsExpanded = lobbyToolsOpen || aiDraftPrompts.length > 0 || Boolean(aiError);
                const activeToolSummary = [
                  roomState.musicTheme !== 'all' ? roomState.musicTheme : null,
                  roomState.musicEra !== 'all' ? roomState.musicEra : null,
                  roomState.customDeckCount > 0 ? `${roomState.customDeckCount} AI ready` : null,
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
                        <span className="truncate">Music Filters &amp; AI Custom Round</span>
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
                            <option value="all">Music: Mix everything</option>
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
                            <option value="all">Era: Mix everything</option>
                            {MUSIC_ERAS.map((era) => (
                              <option key={era} value={era}>
                                {era}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Optional AI Custom Round Generator */}
                        <form onSubmit={handleGenerateAiRound} className="pt-3 border-t border-[#f6f2ea]/10 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#e09f3e] flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5" />
                              Optional AI Custom Round
                            </span>
                            {roomState.customDeckCount > 0 && (
                              <span className="text-xs font-mono-tabular text-[#2d936c]">
                                {roomState.customDeckCount} custom prompts ready
                              </span>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={80}
                              value={aiTopic}
                              onChange={(e) => setAiTopic(e.target.value)}
                              placeholder='e.g. "2000s Nairobi nostalgia" or "Our first date"'
                              className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                            />
                            <select
                              value={aiFormat}
                              onChange={(e) => setAiFormat(e.target.value as typeof aiFormat)}
                              className="min-h-[42px] px-2.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea]"
                              aria-label="AI round style"
                            >
                              <option value="mixed">Mixed</option>
                              <option value="kitendawili">Riddles &amp; Methali</option>
                              <option value="sheng_bluff">Sheng Bluff</option>
                              <option value="pub_nostalgia">Pub Nostalgia</option>
                              <option value="icebreaker">Icebreakers</option>
                            </select>
                          </div>

                          {aiError && (
                            <div className="p-3 rounded-xl bg-[#c83e37]/15 border border-[#c83e37]/40 flex items-center justify-between gap-3">
                              <p className="text-xs text-[#f6f2ea]">{aiError}</p>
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
                            </div>
                          )}
                          {aiMessage && <p className="text-xs text-[#2d936c]">{aiMessage}</p>}

                          <button
                            type="submit"
                            disabled={aiLoading || !aiTopic.trim()}
                            className="w-full min-h-[42px] px-4 rounded-xl bg-[#2a2622] border border-[#f6f2ea]/15 text-xs font-semibold text-[#f6f2ea] hover:bg-[#332e29] disabled:opacity-50 whitespace-nowrap"
                          >
                            {aiLoading ? 'Generating East African Prompts...' : 'Generate Draft Prompts'}
                          </button>
                        </form>

                        {/* Host Draft Preview & Approval List */}
                        {aiDraftPrompts.length > 0 && (
                          <div className="pt-3 border-t border-[#f6f2ea]/10 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#e09f3e]">
                                Host Preview ({aiDraftPrompts.length} drafts — not on TV yet)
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
                                      {FORMAT_META[draft.format]?.label ?? draft.format} · {draft.tier}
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
                                  : `Approve & Add ${aiDraftPrompts.length} to Room`}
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
          </div>

          {/* Right: Players Grid & Start Button */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6 bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 sm:p-8 min-h-[420px]">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold font-display text-[#f6f2ea]">
                    Players in the Room ({roomState.players.length})
                  </h2>
                  <p className="text-sm text-[#a89f91]">
                    {roomState.mode === 'couples'
                      ? roomState.spiceActive
                        ? 'Couples (2 max) · Both partners opted into Spice Dial cards'
                        : 'Couples (2 max) · Both partners can toggle Spice Dial on their phones'
                      : roomState.mode === 'squad'
                      ? 'Squad (up to 8 players) · Everyone joins free from any phone browser'
                      : 'Big Room (up to 8 stage players + audience crowd mode)'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => sendMessage({ type: 'host:toggle_team_mode', hostSecret })}
                    className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      roomState.teamMode?.enabled
                        ? 'bg-[#e09f3e]/20 border-[#e09f3e]/60 text-[#e09f3e]'
                        : 'bg-[#13110f] border-[#f6f2ea]/15 text-[#a89f91] hover:text-[#f6f2ea]'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    {roomState.teamMode?.enabled ? 'Teams: ON' : 'Team vs Team'}
                  </button>
                  {roomState.teamMode?.enabled && roomState.players.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => sendMessage({ type: 'host:shuffle_teams', hostSecret })}
                      className="min-h-[42px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs font-semibold text-[#f6f2ea] hover:border-[#e09f3e]/60 flex items-center gap-1.5"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      Shuffle
                    </button>
                  )}
                </div>
              </div>

              {roomState.teamMode?.enabled && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="px-4 py-2.5 rounded-xl bg-[#e09f3e]/12 border border-[#e09f3e]/40 flex items-center justify-between">
                    <span className="text-sm font-bold text-[#e09f3e]">{roomState.teamMode.names.A}</span>
                    <span className="text-xs font-mono-tabular text-[#f6f2ea]">
                      {Object.values(roomState.teamMode.assignments).filter((t) => t === 'A').length} players
                    </span>
                  </div>
                  <div className="px-4 py-2.5 rounded-xl bg-[#1b9aaa]/15 border border-[#1b9aaa]/45 flex items-center justify-between">
                    <span className="text-sm font-bold text-[#5bd1df]">{roomState.teamMode.names.B}</span>
                    <span className="text-xs font-mono-tabular text-[#f6f2ea]">
                      {Object.values(roomState.teamMode.assignments).filter((t) => t === 'B').length} players
                    </span>
                  </div>
                </div>
              )}

              {roomState.players.length === 0 ? (
                <div className="py-16 text-center space-y-2 border border-dashed border-[#f6f2ea]/15 rounded-xl">
                  <p className="text-2xl font-semibold text-[#f6f2ea]">Waiting for the first player</p>
                  <p className="text-lg text-[#a89f91]">
                    Scan the QR code or open this site on a phone and enter code{' '}
                    <span className="font-mono-tabular text-[#e09f3e]">{roomState.code}</span>
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {roomState.players.map((p) => {
                    const team = roomState.teamMode?.assignments[p.id];
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center gap-3 p-3.5 rounded-xl bg-[#13110f] border ${
                          roomState.teamMode?.enabled
                            ? team === 'B'
                              ? 'border-[#1b9aaa]/55'
                              : 'border-[#e09f3e]/55'
                            : 'border-[#f6f2ea]/10'
                        }`}
                      >
                        <AvatarMark avatarId={p.avatarId} size={48} />
                        <div className="min-w-0 flex-1">
                          <p className="text-lg font-semibold text-[#f6f2ea] truncate">{p.name}</p>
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
                              className={`text-xs font-semibold hover:underline ${
                                team === 'B' ? 'text-[#5bd1df]' : 'text-[#e09f3e]'
                              }`}
                            >
                              {team === 'B' ? roomState.teamMode.names.B : roomState.teamMode.names.A} · Swap
                            </button>
                          ) : (
                            <p className="text-sm text-[#a89f91]">
                              {p.connected ? (p.spiceOptIn ? 'Ready · Spice On' : 'Ready') : 'Reconnecting'}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#f6f2ea]/10">
              <div className="text-xs text-[#a89f91]">
                {roomState.totalRounds} rounds · {roomState.communityRiddlesCount} community riddles active
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <button
                  onClick={() => {
                    soundFx.startPartyBeat();
                    sendMessage({ type: 'host:start_game', hostSecret });
                  }}
                  disabled={roomState.players.length < 1}
                  className={`min-h-[3.5rem] px-10 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-lg flex items-center gap-2.5 hover:bg-[#ebb156] transition-colors disabled:opacity-40 whitespace-nowrap ${FOCUS_RING}`}
                >
                  <Play className="w-5 h-5 fill-current" />
                  Start Game Night
                </button>
                {roomState.players.length >= 1 && <KeyHint phase={roomState.phase} />}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* TEGA RITUAL (Kitendawili! -> Tega!) */}
      {roomState.phase === 'TEGA_RITUAL' && (
        <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-8 py-8">
          <p className="text-lg font-semibold text-[#e09f3e]">
            Round {roomState.roundIndex + 1} · Kitendawili Call &amp; Response
          </p>
          <h1 className="text-6xl sm:text-8xl font-extrabold font-display text-[#f6f2ea]">
            “Kitendawili!”
          </h1>
          <p className="text-2xl text-[#a89f91] max-w-[44rem] leading-relaxed">
            Shout <span className="text-[#f6f2ea] font-bold">“TEGA!”</span> in the room and tap{' '}
            <span className="text-[#e09f3e] font-semibold">Tega!</span> on your phone to unlock the riddle.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {roomState.players.map((p) => {
              const ready = roomState.tegaReadyIds.includes(p.id);
              return <PlayerStatusChip key={p.id} player={{ ...p, hasResponded: ready }} />;
            })}
          </div>
          <div className="font-mono-tabular text-2xl text-[#2d936c]">
            {roomState.tegaReadyIds.length} / {roomState.players.length} phones ready · {secondsLeft}s
          </div>
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => sendMessage({ type: 'host:open_riddle', hostSecret })}
              className={`min-h-[3.25rem] px-8 py-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/20 text-base font-semibold text-[#f6f2ea] hover:bg-[#2a2622] whitespace-nowrap ${FOCUS_RING}`}
            >
              Open Riddle Now
            </button>
            <KeyHint phase={roomState.phase} />
          </div>
        </main>
      )}

      {/* BLUFF WRITE PHASE (Sheng Dictionary) */}
      {roomState.phase === 'BLUFF_WRITE' && prompt && (
        <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-6 py-4 max-w-[64rem] mx-auto w-full">
          <div className="text-lg text-[#e09f3e] font-semibold">
            {formatMeta?.label} · Phase A: Write a Bluff (300 pts real / 150 pts per fool)
            {prompt.isAiGenerated && (
              <span className="ml-2 text-sm text-[#a89f91] font-normal">· AI generated</span>
            )}
          </div>
          <h1 className={`${getTvPromptFontClass(prompt.prompt)} font-bold font-display text-[#f6f2ea] leading-tight`}>
            {prompt.prompt}
          </h1>
          <p className="text-xl text-[#a89f91]">
            Look at your phones and type a fake but believable meaning (max 80 chars)!
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {roomState.players.map((p) => (
              <PlayerStatusChip key={p.id} player={p} doneLabel="Submitted" waitLabel="Writing" />
            ))}
          </div>
          <div className="flex items-center gap-6">
            <span className="font-mono-tabular text-5xl font-extrabold text-[#e09f3e]">{secondsLeft}s</span>
            <div className="flex flex-col items-center gap-1.5">
              <button
                onClick={() => sendMessage({ type: 'host:skip_prompt', hostSecret })}
                className={`min-h-[2.75rem] px-5 py-2 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/20 text-sm font-semibold text-[#a89f91] hover:text-[#f6f2ea] whitespace-nowrap ${FOCUS_RING}`}
              >
                Skip to Voting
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
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg text-[#a89f91]">
                <span className="text-[#e09f3e] font-bold">
                  {formatMeta?.label}
                  {prompt.category ? ` · ${prompt.category}` : ''}
                </span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">
                  {prompt.format === 'sheng_bluff' && roomState.bluffChoices.length > 0
                    ? 'Phase B: Spot the Truth (300 pts)'
                    : `${prompt.tier} (${TIER_POINTS[prompt.tier]} pts)`}
                </span>
                {roomState.isDoublePoints && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#c83e37] font-bold">2× Final Comeback Round</span>
                  </>
                )}
                {prompt.isAiGenerated && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-sm text-[#a89f91]">AI generated</span>
                  </>
                )}
              </div>
              <span
                className={`font-mono-tabular text-5xl font-extrabold leading-none ${
                  secondsLeft <= 5 ? 'text-[#c83e37] animate-pulse' : 'text-[#e09f3e]'
                }`}
              >
                {secondsLeft}
                <span className="text-2xl">s</span>
              </span>
            </div>

            <div className="h-3 w-full bg-[#201d1a] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  secondsLeft <= 5 ? 'bg-[#c83e37]' : 'bg-[#e09f3e]'
                }`}
                style={{ width: `${timerPct}%` }}
              />
            </div>
          </div>

          <FitToHeight>
          <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] gap-10 items-center">
            <div className="hidden lg:block">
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
                <p className="text-sm font-semibold text-[#e09f3e] flex items-center gap-1.5">
                  <Heart className="w-4 h-4" /> Mutual Spice Dial Prompt · Zero-penalty skip available
                </p>
              )}

              {prompt.format === 'county_clash' && prompt.category && (
                <div className="inline-flex self-center lg:self-start items-center gap-3 px-4 py-2 rounded-2xl bg-[#201d1a]/90 border border-[#e09f3e]/30">
                  <Suspense fallback={null}>
                    <CountyCategoryIcon category={prompt.category} size={40} />
                  </Suspense>
                  <p className="text-sm uppercase tracking-wider text-[#e09f3e] font-semibold">
                    County Clash · {prompt.category}
                    {countyLandmark ? ' · Landmark clue' : ''}
                  </p>
                </div>
              )}

              <h1 className={`${getTvPromptFontClass(prompt.prompt)} font-bold font-display text-[#f6f2ea] leading-tight`}>
                {prompt.prompt}
              </h1>
              {prompt.credit && (
                <p className="text-base text-[#a89f91]">Submitted by {prompt.credit}</p>
              )}

              {prompt.format === 'sheng_bluff' && roomState.bluffChoices.length > 0 ? (
                <OptionGrid options={roomState.bluffChoices.map((b) => b.text)} />
              ) : prompt.options && prompt.options.length > 0 ? (
                <OptionGrid options={prompt.options} />
              ) : prompt.format === 'una_uhakika' && prompt.twistKind === 'closest_guess' ? (
                <div className="space-y-2">
                  <p className="text-4xl font-extrabold font-display text-[#e09f3e]">
                    Type your best guess on your phone!
                  </p>
                  <p className="text-xl text-[#a89f91]">
                    {prompt.unit ? `Your answer is in ${prompt.unit}. ` : ''}Closest wins, and near misses still earn points.
                  </p>
                </div>
              ) : (
                <p className="text-2xl text-[#a89f91]">Tap your pick on your phone now!</p>
              )}
            </div>
          </div>
          </FitToHeight>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#f6f2ea]/10 shrink-0">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              {roomState.players.map((p) => (
                <PlayerStatusChip key={p.id} player={p} compact={roomState.players.length > 5} />
              ))}
              <span className="font-mono-tabular text-base text-[#a89f91] ml-1">
                {roomState.players.filter((p) => p.hasResponded).length}/{roomState.players.length} answered
              </span>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:pause_timer', hostSecret })}
                  className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                    roomState.isPaused
                      ? 'bg-[#e09f3e] text-[#13110f] border-[#e09f3e]'
                      : 'bg-[#201d1a] text-[#f6f2ea] border-[#f6f2ea]/20 hover:border-[#e09f3e]/60'
                  }`}
                >
                  {roomState.isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
                  {roomState.isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:extend_timer', hostSecret, ms: 10000 })}
                  className="min-h-[44px] px-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/20 text-xs font-mono-tabular font-bold text-[#f6f2ea] hover:border-[#e09f3e]/60 whitespace-nowrap"
                >
                  +10s
                </button>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:trigger_hype', hostSecret, kind: 'cheer' })}
                  aria-label="Play crowd cheer"
                  title="Crowd Cheer"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#201d1a] border border-[#f6f2ea]/20 text-[#e09f3e] hover:bg-[#e09f3e]/15 flex items-center justify-center"
                >
                  <PartyPopper className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:trigger_hype', hostSecret, kind: 'horn' })}
                  aria-label="Play airhorn hype"
                  title="Airhorn"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#201d1a] border border-[#f6f2ea]/20 text-[#f26419] hover:bg-[#f26419]/15 flex items-center justify-center"
                >
                  <Megaphone className="w-4 h-4" />
                </button>
                <button
                  onClick={() => sendMessage({ type: 'host:skip_prompt', hostSecret })}
                  className={`min-h-[44px] px-5 py-2 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/20 text-sm font-semibold text-[#a89f91] hover:text-[#f6f2ea] whitespace-nowrap ${FOCUS_RING}`}
                >
                  Reveal Early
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
                <div className="bg-[#201d1a] border border-[#2d936c]/50 rounded-3xl p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#2d936c] font-semibold">
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5" /> The answer
                      {roomState.reveal.category && (
                        <span className="ml-1 text-[#e09f3e]">
                          · {roomState.reveal.countyName ? `${roomState.reveal.countyName} · ` : ''}
                          {roomState.reveal.category}
                        </span>
                      )}
                      {prompt.isAiGenerated && (
                        <span className="ml-2 text-xs font-normal text-[#a89f91]">· AI generated</span>
                      )}
                    </span>
                    {roomState.reveal.coupleMatched !== undefined && (
                      <span>
                        {roomState.reveal.coupleMatched ? 'Couple Sync Match!' : 'Different Picks. Talk It Out!'}
                      </span>
                    )}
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

                  <p className="text-xl text-[#a89f91] leading-relaxed">{roomState.reveal.culturalNote}</p>

                  {roomState.reveal.adaptiveHint && (
                    <p className="text-base text-[#e09f3e] font-medium">{roomState.reveal.adaptiveHint}</p>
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
                        } rounded-2xl border ${
                          b.isReal ? 'bg-[#2d936c]/15 border-[#2d936c]' : 'bg-[#201d1a] border-[#f6f2ea]/10'
                        }`}
                      >
                        <div className="text-lg font-semibold text-[#f6f2ea] leading-snug">{b.text}</div>
                        <div className="text-sm text-[#a89f91] mt-1.5">
                          {b.isReal ? 'True Meaning' : `Bluff by ${b.authorName}`} ·{' '}
                          <span className="font-mono-tabular">{b.voterIds?.length ?? 0} votes</span>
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
                        className={`p-4 rounded-2xl border ${
                          vt.isWinner ? 'bg-[#e09f3e]/15 border-[#e09f3e]' : 'bg-[#201d1a] border-[#f6f2ea]/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-semibold text-lg text-[#f6f2ea]">{vt.label}</span>
                          <span className="font-mono-tabular text-base text-[#e09f3e] shrink-0">{vt.count} votes</span>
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
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-[#a89f91]">
                    Points this round
                  </h3>
                  {roomState.reveal.winners.length > 0 ? (
                    <div className={roomState.reveal.winners.length > 4 ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
                      {roomState.reveal.winners.slice(0, 8).map((w, idx) => {
                        const who = roomState.players.find((p) => p.id === w.playerId);
                        return (
                          <div
                            key={`${w.playerId}-${idx}`}
                            className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10"
                          >
                            {who && <AvatarMark avatarId={who.avatarId} size={32} />}
                            <div className="min-w-0 flex-1">
                              <p className="text-lg font-semibold text-[#f6f2ea] truncate leading-tight">{w.name}</p>
                              <p className="text-sm text-[#a89f91] truncate leading-tight">{w.reason}</p>
                            </div>
                            <span className="font-mono-tabular text-2xl font-extrabold text-[#2d936c] shrink-0">
                              +{w.points}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-lg text-[#a89f91]">Nobody scored this time. On to the next one!</p>
                  )}
                </div>
              </div>
            </div>
          </FitToHeight>

          <div className="flex items-center justify-between gap-4 pt-1 shrink-0">
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className={`min-h-[2.75rem] px-4 py-2 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-sm font-semibold text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-2 whitespace-nowrap ${FOCUS_RING}`}
            >
              <Flag className="w-4 h-4 text-[#e09f3e]" />
              {reportedQuestionIds[prompt.id] ? 'Reported ✓' : 'Report this question'}
            </button>

            <div className="flex flex-col items-end gap-1.5">
              <button
                autoFocus
                onClick={() => sendMessage({ type: 'host:next_step', hostSecret })}
                className={`min-h-[3.5rem] px-10 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-lg flex items-center gap-2.5 hover:bg-[#ebb156] whitespace-nowrap ${FOCUS_RING}`}
              >
                {roomState.roundIndex + 1 >= roomState.totalRounds ? 'See Final Podium' : 'View Standings'}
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
        return (
          <main className="relative z-10 flex-1 min-h-0 flex flex-col gap-4 max-w-[72rem] mx-auto w-full py-2">
            {topScore > 0 && (
              <CelebrationConfetti variant="scoreboard" triggerKey={`sb-${roomState.roundIndex}`} />
            )}
            <div className="flex items-end justify-between gap-4 shrink-0">
              <h2 className="text-5xl font-extrabold font-display text-[#f6f2ea]">Live Standings</h2>
              <span className="text-lg text-[#a89f91] font-mono-tabular">
                Next: Round {roomState.roundIndex + 2}/{roomState.totalRounds}
                {roomState.roundIndex + 2 === roomState.totalRounds ? ' (2× Comeback!)' : ''}
              </span>
            </div>

            {roomState.teamMode?.enabled && (
              <div className="grid grid-cols-2 gap-4 shrink-0">
                <div className="px-5 py-3.5 rounded-2xl bg-[#e09f3e]/14 border border-[#e09f3e]/50 flex items-center justify-between">
                  <span className="text-xl font-display font-bold text-[#e09f3e]">{roomState.teamMode.names.A}</span>
                  <span className="font-mono-tabular text-3xl font-extrabold text-[#f6f2ea]">{roomState.teamMode.scores.A}</span>
                </div>
                <div className="px-5 py-3.5 rounded-2xl bg-[#1b9aaa]/16 border border-[#1b9aaa]/55 flex items-center justify-between">
                  <span className="text-xl font-display font-bold text-[#5bd1df]">{roomState.teamMode.names.B}</span>
                  <span className="font-mono-tabular text-3xl font-extrabold text-[#f6f2ea]">{roomState.teamMode.scores.B}</span>
                </div>
              </div>
            )}

            <FitToHeight>
              <div className={`flex flex-col ${dense ? 'gap-2' : 'gap-3'}`}>
                {ranked.map(({ player: p, rank }) => (
                  <div
                    key={p.id}
                    className={`relative overflow-hidden rounded-2xl border transition-all ${
                      rank === 1 && topScore > 0
                        ? 'bg-[#201d1a] border-[#e09f3e]/75 leader-pulse-glow'
                        : 'bg-[#201d1a] border-[#f6f2ea]/10'
                    }`}
                  >
                    <div
                      className={`absolute inset-y-0 left-0 transition-[width] duration-700 ${
                        rank === 1 && topScore > 0 ? 'bg-[#e09f3e]/25' : 'bg-[#1b9aaa]/15'
                      }`}
                      style={{ width: `${scoreBarPercent(p.score, topScore)}%` }}
                      aria-hidden="true"
                    />
                    <div className={`relative flex items-center gap-5 px-5 ${dense ? 'py-1.5' : 'py-3.5'}`}>
                      <span className="w-12 flex items-center justify-center font-mono-tabular text-3xl font-extrabold text-[#e09f3e] shrink-0">
                        {rank === 1 && topScore > 0 ? <Crown className="w-8 h-8" aria-label="Leader" /> : rank}
                      </span>
                      <AvatarMark avatarId={p.avatarId} size={dense ? 40 : 56} />
                      <div className="min-w-0 flex-1">
                        <p className={`${dense ? 'text-xl' : 'text-2xl'} font-bold text-[#f6f2ea] truncate leading-tight`}>
                          {p.name}
                        </p>
                        <p className="text-base text-[#a89f91] leading-tight">
                          Streak {p.streak} · {p.stats.correctCount} correct
                        </p>
                      </div>
                      {p.lastPointsDelta > 0 && (
                        <span className="score-pop-anim font-mono-tabular text-xl font-bold text-[#2d936c] shrink-0">
                          +{p.lastPointsDelta}
                        </span>
                      )}
                      <span
                        className={`font-mono-tabular ${dense ? 'text-3xl' : 'text-4xl'} font-extrabold text-[#f6f2ea] min-w-[5.5rem] text-right shrink-0`}
                      >
                        {p.score}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </FitToHeight>

            <div className="flex justify-end shrink-0">
              <div className="flex flex-col items-end gap-1.5">
                <button
                  autoFocus
                  onClick={() => {
                    soundFx.startPartyBeat();
                    sendMessage({ type: 'host:next_step', hostSecret });
                  }}
                  className={`min-h-[3.5rem] px-10 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-lg hover:bg-[#ebb156] whitespace-nowrap ${FOCUS_RING}`}
                >
                  Launch Next Round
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
            <div className="text-center space-y-2 p-6 rounded-3xl bg-gradient-to-b from-[#e09f3e]/18 via-[#201d1a]/95 to-[#201d1a]/95 border border-[#e09f3e] winner-golden-aura">
              <Crown className="w-9 h-9 text-[#e09f3e] mx-auto crown-float-anim" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#e09f3e]">Game Night Complete</p>
              <h1 className="text-4xl sm:text-6xl font-extrabold font-display text-[#f6f2ea]">
                {roomState.teamMode?.enabled
                  ? roomState.teamMode.scores.A === roomState.teamMode.scores.B
                    ? `${roomState.teamMode.names.A} & ${roomState.teamMode.names.B} Tie!`
                    : `${
                        roomState.teamMode.scores.A > roomState.teamMode.scores.B
                          ? roomState.teamMode.names.A
                          : roomState.teamMode.names.B
                      } Wins!`
                  : championHeadline(champions, 'takes the crown!')}
              </h1>
              {roomState.teamMode?.enabled && (
                <p className="font-mono-tabular text-lg text-[#f6f2ea]/85 pt-1">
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
                  <div key={aw.key} className="p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1">
                    <p className="text-xs text-[#a89f91]">{aw.title}</p>
                    <p className="text-xl font-bold font-display text-[#f6f2ea]">{aw.name}</p>
                    <p className="text-xs text-[#e09f3e]">{aw.detail}</p>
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
                    className={`relative flex items-center justify-between p-4 rounded-xl border transition-all ${
                      isWinner
                        ? 'bg-gradient-to-r from-[#e09f3e]/20 via-[#201d1a] to-[#e09f3e]/10 border-[#e09f3e] winner-golden-aura'
                        : 'bg-[#201d1a] border-[#f6f2ea]/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isWinner ? (
                        <Crown
                          className="w-5 h-5 text-[#e09f3e] shrink-0 crown-float-anim"
                          aria-label="Winner"
                        />
                      ) : (
                        <span className="font-mono-tabular font-bold text-[#e09f3e]">#{ranks[i]}</span>
                      )}
                      <AvatarMark avatarId={p.avatarId} size={36} />
                      <span className="font-semibold text-[#f6f2ea] truncate">{p.name}</span>
                    </div>
                    <span className="font-mono-tabular font-bold text-[#f6f2ea] shrink-0">
                      {p.score} pts
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={() => setRecapOpen(true)}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#2d936c] text-[#f6f2ea] font-semibold text-sm flex items-center gap-2 hover:bg-[#36a87d] whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" />
                Share Score &amp; Quote to WhatsApp
              </button>
              <button
                onClick={() => {
                  soundFx.startPartyBeat();
                  sendMessage({ type: 'host:play_again', hostSecret });
                }}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-semibold text-sm flex items-center gap-2 hover:bg-[#ebb156] whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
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
        contextLabel="Savage Energy"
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
