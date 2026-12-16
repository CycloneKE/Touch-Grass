import { Suspense, lazy, useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import { AgeGateModal } from '../components/AgeGateModal';
import { AvatarMark } from '../components/AvatarMark';
import { KitengeBackdrop, KitengeBorderStrip } from '../components/art/EastAfricanPatterns';
import { matchCountyLandmark } from '../components/art/CountyClashArt';
import { RecapCardModal, computeAwards } from '../components/RecapCardModal';
import { ReportQuestionModal } from '../components/ReportQuestionModal';
import { hasConfirmed18Plus, mark18PlusConfirmed } from '../lib/deviceConsent';
import { soundFx } from '../lib/soundFx';
import { useRoomSocket } from '../lib/useRoomSocket';

const RoundIntroCard = lazy(() =>
  import('../components/art/RoundIntroCard').then((m) => ({ default: m.RoundIntroCard }))
);
const CountyCategoryIcon = lazy(() =>
  import('../components/art/CountyClashArt').then((m) => ({ default: m.CountyCategoryIcon }))
);
const CountyLandmarkMedia = lazy(() =>
  import('../components/art/CountyLandmarkMedia').then((m) => ({ default: m.CountyLandmarkMedia }))
);
const MusicGenreArt = lazy(() =>
  import('../components/art/MusicGenreArt').then((m) => ({ default: m.MusicGenreArt }))
);
const RiddleAnswerArt = lazy(() =>
  import('../components/art/RiddleAnswerArt').then((m) => ({ default: m.RiddleAnswerArt }))
);
const PodiumIllustration = lazy(() =>
  import('../components/art/PodiumIllustration').then((m) => ({ default: m.PodiumIllustration }))
);
import {
  FORMAT_META,
  MUSIC_ERAS,
  MUSIC_THEMES,
  TIER_POINTS,
  type EnergyLevel,
  type LanguageMix,
  type MusicEraFilter,
  type MusicThemeFilter,
  type OccasionType,
  type PlayMode,
  type PromptItem,
} from '../shared/types';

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
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [recapOpen, setRecapOpen] = useState(false);

  // AI Custom Round Generator state (preview -> host approval required)
  const [aiTopic, setAiTopic] = useState('');
  const [aiFormat, setAiFormat] = useState<'mixed' | 'kitendawili' | 'sheng_bluff' | 'icebreaker'>('mixed');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiApproving, setAiApproving] = useState(false);
  const [aiDraftPrompts, setAiDraftPrompts] = useState<PromptItem[]>([]);
  const [lastAiConfig, setLastAiConfig] = useState<{
    topic: string;
    format: 'mixed' | 'kitendawili' | 'sheng_bluff' | 'icebreaker';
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
  const aiAbortRef = useRef<AbortController | null>(null);

  const joinUrl = `${window.location.origin}/?join=${roomCode}`;

  useEffect(() => {
    return () => {
      aiAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!roomState) return;
    if (roomState.players.length > prevPlayerCount.current) {
      soundFx.playJoin();
    }
    prevPlayerCount.current = roomState.players.length;

    if (prevPhase.current !== roomState.phase) {
      if (roomState.phase === 'ROUND_REVEAL') soundFx.playReveal();
      if (roomState.phase === 'GAME_OVER') soundFx.playVictory();
      prevPhase.current = roomState.phase;
    }
  }, [roomState]);

  useEffect(() => {
    if (!roomState?.timerEndsAt) {
      setSecondsLeft(0);
      return;
    }
    const updateTimer = () => {
      const rem = Math.max(0, Math.ceil((roomState.timerEndsAt! - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem > 0 && rem <= 5 && rem !== lastTickSec.current && roomState.phase === 'QUESTION_ACTIVE') {
        lastTickSec.current = rem;
        soundFx.playTick();
      }
    };
    updateTimer();
    const interval = setInterval(updateTimer, 250);
    return () => clearInterval(interval);
  }, [roomState?.timerEndsAt, roomState?.phase]);

  const handleToggleMute = () => {
    const next = soundFx.toggleMute();
    setMuted(next);
  };

  const requestAiDrafts = async (
    topicText: string,
    formatChoice: 'mixed' | 'kitendawili' | 'sheng_bluff' | 'icebreaker'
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
      ? matchCountyLandmark(
          prompt.countyName ?? roomState.reveal?.countyName,
          prompt.prompt,
          roomState.reveal?.correctAnswer ?? ''
        )
      : null;

  return (
    <div
      className={`${
        isScrollLockedPhase ? 'h-dvh overflow-hidden' : 'min-h-screen'
      } relative bg-[#13110f] text-[#f6f2ea] tv-safe-zone flex flex-col justify-between gap-4`}
    >
      <div className="fixed inset-0 pointer-events-none z-0">
        <KitengeBackdrop opacity={0.05} />
      </div>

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
          <span className="text-xl font-bold font-display tracking-tight whitespace-nowrap shrink-0">
            Touch Grass
          </span>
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
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#f6f2ea]"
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
                <QRCodeSVG value={joinUrl} size={136} bgColor="#f6f2ea" fgColor="#13110f" />
              </div>
              <div className="space-y-2 text-center sm:text-left">
                <p className="text-xs font-medium text-[#e09f3e]">Scan or enter code on your phone</p>
                <p className="text-5xl font-bold font-mono-tabular tracking-[0.18em] text-[#f6f2ea]">
                  {roomState.code}
                </p>
                <p className="text-xs text-[#a89f91] break-all">{joinUrl}</p>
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

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'sheng_swahili_en', label: 'Sheng Mix' },
                    { id: 'swahili_en', label: 'Swahili+EN' },
                    { id: 'english', label: 'English' },
                  ] as { id: LanguageMix; label: string }[]
                ).map((l) => (
                  <button
                    key={l.id}
                    onClick={() => sendMessage({ type: 'host:update_config', hostSecret, languageMix: l.id })}
                    className={`min-h-[38px] px-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      roomState.languageMix === l.id
                        ? 'bg-[#2d936c]/20 text-[#2d936c] border border-[#2d936c]/50'
                        : 'bg-[#13110f] text-[#a89f91] hover:text-[#f6f2ea]'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>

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
            </div>

            {/* Optional AI Custom Round Generator */}
            <form onSubmit={handleGenerateAiRound} className="pt-4 border-t border-[#f6f2ea]/10 space-y-3">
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
                  <option value="kitendawili">Riddles</option>
                  <option value="sheng_bluff">Sheng</option>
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
              <div className="pt-4 border-t border-[#f6f2ea]/10 space-y-3">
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

          {/* Right: Players Grid & Start Button */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6 bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 sm:p-8 min-h-[420px]">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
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
              </div>

              {roomState.players.length === 0 ? (
                <div className="py-16 text-center space-y-2 border border-dashed border-[#f6f2ea]/15 rounded-xl">
                  <p className="text-lg font-semibold text-[#f6f2ea]">Waiting for the first player</p>
                  <p className="text-sm text-[#a89f91]">
                    Scan the QR code or open this site on a phone and enter code{' '}
                    <span className="font-mono-tabular text-[#e09f3e]">{roomState.code}</span>
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {roomState.players.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/10"
                    >
                      <AvatarMark avatarId={p.avatarId} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#f6f2ea] truncate">{p.name}</p>
                        <p className="text-xs text-[#a89f91]">
                          {p.connected ? (p.spiceOptIn ? 'Ready · Spice On' : 'Ready') : 'Reconnecting'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#f6f2ea]/10">
              <div className="text-xs text-[#a89f91]">
                {roomState.totalRounds} rounds · {roomState.communityRiddlesCount} community riddles active
              </div>
              <button
                onClick={() => sendMessage({ type: 'host:start_game', hostSecret })}
                disabled={roomState.players.length < 1}
                className="min-h-[52px] px-8 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base flex items-center gap-2 hover:bg-[#ebb156] transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Game Night
              </button>
            </div>
          </div>
        </main>
      )}

      {/* TEGA RITUAL (Kitendawili! -> Tega!) */}
      {roomState.phase === 'TEGA_RITUAL' && (
        <main className="flex-1 flex flex-col items-center justify-center text-center space-y-8 py-12">
          <p className="text-sm font-semibold text-[#e09f3e]">
            Round {roomState.roundIndex + 1} · Kitendawili Call &amp; Response
          </p>
          <h1 className="text-5xl sm:text-7xl font-extrabold font-display text-[#f6f2ea]">
            “Kitendawili!”
          </h1>
          <p className="text-xl text-[#a89f91] max-w-xl">
            Shout <span className="text-[#f6f2ea] font-bold">“TEGA!”</span> in the room and tap{' '}
            <span className="text-[#e09f3e] font-semibold">Tega!</span> on your phone to unlock the riddle.
          </p>
          <div className="font-mono-tabular text-lg text-[#2d936c]">
            {roomState.tegaReadyIds.length} / {roomState.players.length} phones ready · {secondsLeft}s
          </div>
          <button
            onClick={() => sendMessage({ type: 'host:open_riddle', hostSecret })}
            className="min-h-[48px] px-6 py-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-sm font-semibold text-[#f6f2ea] hover:bg-[#2a2622] whitespace-nowrap"
          >
            Open Riddle Now
          </button>
        </main>
      )}

      {/* BLUFF WRITE PHASE (Sheng Dictionary) */}
      {roomState.phase === 'BLUFF_WRITE' && prompt && (
        <main className="flex-1 min-h-0 flex flex-col items-center justify-center text-center space-y-5 py-4 max-w-4xl mx-auto w-full">
          <div className="text-sm text-[#e09f3e] font-medium">
            {formatMeta?.label} · Phase A: Write a Bluff (300 pts real / 150 pts per fool)
            {prompt.isAiGenerated && (
              <span className="ml-2 text-[11px] text-[#a89f91] font-normal">· AI generated</span>
            )}
          </div>
          <h1 className={`${getTvPromptFontClass(prompt.prompt)} font-bold font-display text-[#f6f2ea] leading-tight`}>
            {prompt.prompt}
          </h1>
          <p className="text-base sm:text-lg text-[#a89f91]">
            Look at your phones and type a fake but believable meaning (max 80 chars)!
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {roomState.players.map((p) => (
              <div
                key={p.id}
                className={`px-4 py-2 rounded-xl border text-sm font-medium ${
                  p.hasResponded
                    ? 'bg-[#2d936c]/20 border-[#2d936c] text-[#f6f2ea]'
                    : 'bg-[#201d1a] border-[#f6f2ea]/10 text-[#a89f91]'
                }`}
              >
                {p.name} {p.hasResponded ? '· Submitted' : '· Writing...'}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono-tabular text-2xl font-bold text-[#e09f3e]">{secondsLeft}s</span>
            <button
              onClick={() => sendMessage({ type: 'host:skip_prompt', hostSecret })}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#a89f91] hover:text-[#f6f2ea] whitespace-nowrap"
            >
              Skip to Voting
            </button>
          </div>
        </main>
      )}

      {/* QUESTION ACTIVE PHASE */}
      {roomState.phase === 'QUESTION_ACTIVE' && prompt && (
        <main className="flex-1 min-h-0 flex flex-col justify-between gap-4 max-w-6xl mx-auto w-full py-2">
          <div className="space-y-2.5 shrink-0">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-3 text-[#a89f91]">
                <span className="text-[#e09f3e] font-semibold">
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
                    <span className="text-[11px] text-[#a89f91]">AI generated</span>
                  </>
                )}
              </div>
              <span
                className={`font-mono-tabular text-2xl font-bold ${
                  secondsLeft <= 5 ? 'text-[#c83e37]' : 'text-[#e09f3e]'
                }`}
              >
                {secondsLeft}s
              </span>
            </div>

            <div className="h-2 w-full bg-[#201d1a] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  secondsLeft <= 5 ? 'bg-[#c83e37]' : 'bg-[#e09f3e]'
                }`}
                style={{ width: `${timerPct}%` }}
              />
            </div>
          </div>

          <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-center gap-4 text-center">
            {prompt.isSpicy && (
              <p className="text-xs font-semibold text-[#e09f3e] flex items-center justify-center gap-1.5">
                <Heart className="w-3.5 h-3.5" /> Mutual Spice Dial Prompt · Zero-penalty skip available
              </p>
            )}

            {/* Format-specific East African visual artwork */}
            {(prompt.format === 'county_clash' || prompt.format === 'name_the_jam') && (
              <div className="flex items-center justify-center gap-4">
                <Suspense fallback={null}>
                  {prompt.format === 'county_clash' && prompt.category && (
                    <div className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-[#201d1a]/90 border border-[#e09f3e]/30">
                      <CountyCategoryIcon category={prompt.category} size={42} />
                      <div className="text-left">
                        <p className="text-[11px] uppercase tracking-wider text-[#e09f3e] font-semibold">
                          County Clash · {prompt.category}
                        </p>
                        {countyLandmark && (
                          <p className="text-xs text-[#a89f91]">Landmark Clue</p>
                        )}
                      </div>
                      {countyLandmark && (
                        <div className="w-28 sm:w-44 shrink-0">
                          <CountyLandmarkMedia landmarkId={countyLandmark.id} alt={countyLandmark.label} />
                        </div>
                      )}
                    </div>
                  )}
                  {prompt.format === 'name_the_jam' && (
                    <div className="w-52 rounded-2xl overflow-hidden shadow-md">
                      <MusicGenreArt
                        theme={prompt.musicTheme ?? prompt.category}
                        era={prompt.musicEra}
                      />
                    </div>
                  )}
                </Suspense>
              </div>
            )}

            <h1 className={`${getTvPromptFontClass(prompt.prompt)} font-bold font-display text-[#f6f2ea] leading-tight`}>
              {prompt.prompt}
            </h1>
            {prompt.credit && (
              <p className="text-xs sm:text-sm text-[#a89f91]">Submitted by {prompt.credit}</p>
            )}

            {/* Show Options on TV in strict 2x2 grid for 720p/1080p fit */}
            {prompt.format === 'sheng_bluff' && roomState.bluffChoices.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 text-left">
                {roomState.bluffChoices.map((b, i) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/15 flex items-start gap-3"
                  >
                    <span className="font-mono-tabular font-bold text-[#e09f3e] text-base sm:text-lg shrink-0">
                      {String.fromCharCode(65 + i)}.
                    </span>
                    <span className="text-base sm:text-lg lg:text-xl font-medium text-[#f6f2ea] leading-snug line-clamp-3">
                      {b.text}
                    </span>
                  </div>
                ))}
              </div>
            ) : prompt.options && prompt.options.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 text-left">
                {prompt.options.map((opt, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/15 flex items-start gap-3"
                  >
                    <span className="font-mono-tabular font-bold text-[#e09f3e] text-base sm:text-lg shrink-0">
                      {String.fromCharCode(65 + i)}.
                    </span>
                    <span className="text-base sm:text-lg lg:text-xl font-medium text-[#f6f2ea] leading-snug line-clamp-3">
                      {opt}
                    </span>
                  </div>
                ))}
              </div>
            ) : prompt.format === 'una_uhakika' && prompt.twistKind === 'closest_guess' ? (
              <div className="space-y-1">
                <p className="text-2xl sm:text-3xl font-extrabold font-display text-[#e09f3e]">
                  Type your best guess on your phone!
                </p>
                <p className="text-base text-[#a89f91]">
                  {prompt.unit ? `Your answer is in ${prompt.unit}. ` : ''}Closest wins, and near misses still earn points.
                </p>
              </div>
            ) : (
              <p className="text-lg text-[#a89f91]">Tap your pick on your phone now!</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#f6f2ea]/10 shrink-0">
            <div className="flex flex-wrap gap-2">
              {roomState.players.map((p) => (
                <span
                  key={p.id}
                  className={`text-xs font-medium px-3 py-1 rounded-lg border ${
                    p.hasResponded
                      ? 'bg-[#2d936c]/20 border-[#2d936c] text-[#f6f2ea]'
                      : 'bg-[#201d1a] border-[#f6f2ea]/10 text-[#a89f91]'
                  }`}
                >
                  {p.name} {p.hasResponded ? '✓' : '...'}
                </span>
              ))}
            </div>
            <button
              onClick={() => sendMessage({ type: 'host:skip_prompt', hostSecret })}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#a89f91] hover:text-[#f6f2ea] whitespace-nowrap"
            >
              Reveal Early
            </button>
          </div>
        </main>
      )}

      {/* ROUND REVEAL */}
      {roomState.phase === 'ROUND_REVEAL' && roomState.reveal && prompt && (
        <main className="relative z-10 flex-1 min-h-0 flex flex-col justify-between gap-3 max-w-5xl mx-auto w-full py-2">
          <div className="bg-[#201d1a] border border-[#2d936c]/50 rounded-2xl p-4 sm:p-5 flex items-start justify-between gap-5 shrink-0">
            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex items-center justify-between text-xs text-[#2d936c] font-semibold">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Round Answer &amp; Cultural Note
                  {roomState.reveal.category && (
                    <span className="ml-1 text-[#e09f3e]">
                      · {roomState.reveal.countyName ? `${roomState.reveal.countyName} · ` : ''}
                      {roomState.reveal.category}
                    </span>
                  )}
                  {prompt.isAiGenerated && (
                    <span className="ml-2 text-[11px] font-normal text-[#a89f91]">· AI generated</span>
                  )}
                </span>
                {roomState.reveal.coupleMatched !== undefined && (
                  <span>
                    {roomState.reveal.coupleMatched ? 'Couple Sync Match!' : 'Different Picks — Talk It Out!'}
                  </span>
                )}
              </div>

              <h2 className={`${getTvPromptFontClass(roomState.reveal.correctAnswer)} font-extrabold font-display text-[#f6f2ea]`}>
                {roomState.reveal.correctAnswer}
              </h2>

              <p className="text-sm sm:text-base text-[#a89f91] leading-snug">
                {roomState.reveal.culturalNote}
              </p>

              {roomState.reveal.adaptiveHint && (
                <p className="text-xs text-[#e09f3e] font-medium">
                  {roomState.reveal.adaptiveHint}
                </p>
              )}
            </div>

            <Suspense fallback={null}>
              {prompt.format === 'kitendawili' && (
                <RiddleAnswerArt answer={roomState.reveal.correctAnswer} size={96} />
              )}
              {prompt.format === 'county_clash' && (
                <div className="flex items-center gap-2.5 shrink-0">
                  {roomState.reveal.category && (
                    <CountyCategoryIcon category={roomState.reveal.category} size={52} />
                  )}
                  {countyLandmark && (
                    <div className="w-36 sm:w-48 shrink-0">
                      <CountyLandmarkMedia landmarkId={countyLandmark.id} alt={countyLandmark.label} />
                    </div>
                  )}
                </div>
              )}
              {prompt.format === 'name_the_jam' && (
                <div className="w-44 rounded-xl overflow-hidden shrink-0 hidden sm:block">
                  <MusicGenreArt
                    theme={prompt.musicTheme ?? prompt.category}
                    era={prompt.musicEra}
                  />
                </div>
              )}
            </Suspense>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1">
            {/* Bluff Reveal or Vote Tallies or Winners */}
            {roomState.reveal.bluffOptions && (
              <div className="grid grid-cols-2 gap-2.5">
                {roomState.reveal.bluffOptions.map((b) => (
                  <div
                    key={b.id}
                    className={`p-3 rounded-xl border ${
                      b.isReal
                        ? 'bg-[#2d936c]/15 border-[#2d936c]'
                        : 'bg-[#201d1a] border-[#f6f2ea]/10'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#f6f2ea] leading-snug">{b.text}</div>
                    <div className="text-xs text-[#a89f91] mt-1">
                      {b.isReal ? 'True Meaning' : `Bluff by ${b.authorName}`} ·{' '}
                      <span className="font-mono-tabular">{b.voterIds?.length ?? 0} votes</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {roomState.reveal.voteTallies && roomState.reveal.voteTallies.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                {roomState.reveal.voteTallies.map((vt, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border ${
                      vt.isWinner
                        ? 'bg-[#e09f3e]/15 border-[#e09f3e]'
                        : 'bg-[#201d1a] border-[#f6f2ea]/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#f6f2ea]">{vt.label}</span>
                      <span className="font-mono-tabular text-xs text-[#e09f3e] shrink-0">{vt.count} votes</span>
                    </div>
                    <p className="text-xs text-[#a89f91] mt-1">{vt.voterNames.join(', ')}</p>
                  </div>
                ))}
              </div>
            )}

            {roomState.reveal.winners.length > 0 && (
              <div className="flex flex-wrap gap-2.5">
                {roomState.reveal.winners.slice(0, 6).map((w, idx) => (
                  <div
                    key={`${w.playerId}-${idx}`}
                    className="px-3.5 py-2 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-sm"
                  >
                    <span className="font-semibold text-[#f6f2ea]">{w.name}</span>{' '}
                    <span className="font-mono-tabular text-[#2d936c] font-bold">+{w.points}</span>{' '}
                    <span className="text-xs text-[#a89f91]">· {w.reason}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 shrink-0">
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Flag className="w-3.5 h-3.5 text-[#e09f3e]" />
              {reportedQuestionIds[prompt.id] ? 'Reported ✓' : 'Report this question'}
            </button>

            <button
              onClick={() => sendMessage({ type: 'host:next_step', hostSecret })}
              className="min-h-[52px] px-8 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base flex items-center gap-2 hover:bg-[#ebb156] whitespace-nowrap"
            >
              {roomState.roundIndex + 1 >= roomState.totalRounds ? 'See Final Podium' : 'View Standings'}
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </main>
      )}

      {/* SCOREBOARD */}
      {roomState.phase === 'SCOREBOARD' && (
        <main className="flex-1 min-h-0 max-w-5xl mx-auto w-full flex flex-col justify-between gap-4 py-2">
          <div className="flex items-center justify-between shrink-0">
            <h2 className="text-3xl font-bold font-display text-[#f6f2ea]">Live Standings</h2>
            <span className="text-sm text-[#a89f91] font-mono-tabular">
              Next: Round {roomState.roundIndex + 2}/{roomState.totalRounds}
              {roomState.roundIndex + 2 === roomState.totalRounds ? ' (2× Comeback!)' : ''}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 flex-1 min-h-0 overflow-y-auto content-start pr-1">
            {roomState.players.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-tabular text-lg font-bold text-[#e09f3e] w-6 shrink-0">
                    {idx + 1}
                  </span>
                  <AvatarMark avatarId={p.avatarId} size={38} />
                  <div className="min-w-0">
                    <p className="text-base font-bold text-[#f6f2ea] truncate">{p.name}</p>
                    <p className="text-xs text-[#a89f91]">
                      Streak {p.streak} · {p.stats.correctCount} correct
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <p className="text-xl font-bold font-mono-tabular text-[#f6f2ea]">{p.score}</p>
                  {p.lastPointsDelta > 0 && (
                    <p className="text-xs font-mono-tabular text-[#2d936c]">+{p.lastPointsDelta}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end shrink-0">
            <button
              onClick={() => sendMessage({ type: 'host:next_step', hostSecret })}
              className="min-h-[52px] px-8 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base hover:bg-[#ebb156] whitespace-nowrap"
            >
              Launch Next Round
            </button>
          </div>
        </main>
      )}

      {/* GAME OVER */}
      {roomState.phase === 'GAME_OVER' && (() => {
        const { champion, riddleMaster, shengBoss, fastest, sorted } = computeAwards(roomState.players);
        return (
          <main className="relative z-10 flex-1 max-w-5xl mx-auto w-full flex flex-col justify-center space-y-6 py-4">
            <div className="text-center space-y-2">
              <p className="text-sm font-semibold text-[#e09f3e]">Game Night Complete</p>
              <h1 className="text-4xl sm:text-6xl font-extrabold font-display text-[#f6f2ea]">
                {champion ? `${champion.name} takes the crown!` : 'Final Podium'}
              </h1>
            </div>

            <Suspense fallback={null}>
              <PodiumIllustration players={roomState.players} />
            </Suspense>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1">
                <p className="text-xs text-[#a89f91]">Riddle Master</p>
                <p className="text-xl font-bold font-display text-[#f6f2ea]">
                  {riddleMaster?.name ?? '—'}
                </p>
                <p className="text-xs text-[#e09f3e]">
                  {riddleMaster?.stats.riddlesSolved ?? 0} vitendawili solved
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1">
                <p className="text-xs text-[#a89f91]">Sheng Boss</p>
                <p className="text-xl font-bold font-display text-[#f6f2ea]">
                  {shengBoss?.name ?? '—'}
                </p>
                <p className="text-xs text-[#e09f3e]">
                  {shengBoss?.stats.bluffsFooled ?? 0} friends fooled
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1">
                <p className="text-xs text-[#a89f91]">Fastest Finger</p>
                <p className="text-xl font-bold font-display text-[#f6f2ea]">{fastest?.name ?? '—'}</p>
                <p className="text-xs text-[#e09f3e]">
                  {fastest?.stats.fastestAnswerMs
                    ? `${(fastest.stats.fastestAnswerMs / 1000).toFixed(1)}s reaction`
                    : 'Steady hands'}
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {sorted.map((p, i) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular font-bold text-[#e09f3e]">#{i + 1}</span>
                    <AvatarMark avatarId={p.avatarId} size={36} />
                    <span className="font-semibold text-[#f6f2ea]">{p.name}</span>
                  </div>
                  <span className="font-mono-tabular font-bold text-[#f6f2ea]">{p.score} pts</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={() => setRecapOpen(true)}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#2d936c] text-[#f6f2ea] font-semibold text-sm flex items-center gap-2 hover:bg-[#36a87d] whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" />
                Download WhatsApp Status Recap
              </button>
              <button
                onClick={() => sendMessage({ type: 'host:play_again', hostSecret })}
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
