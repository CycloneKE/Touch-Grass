import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  LayoutGrid,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { AvatarMark } from '../components/AvatarMark';
import { BrandLogo } from '../components/BrandMark';
import { KitengeBorderStrip } from '../components/art/EastAfricanPatterns';
import { TileRevealBoard } from '../components/art/TileRevealBoard';
import { useAuth } from '../lib/authContext';
import { OPTION_STYLES } from '../lib/optionStyles';
import { soundFx } from '../lib/soundFx';
import { PUB_NOSTALGIA_DECK } from '../shared/pubNostalgiaDeck';
import {
  TILE_REVEAL_INITIAL_OPEN,
  TILE_REVEAL_INTERVAL_MS,
  TILE_REVEAL_TOTAL_TILES,
  buildTileRevealOrder,
  getTileRevealBonus,
} from '../shared/pubNostalgiaArt';
import {
  formatPromptAnswer,
  formatPromptCulturalNote,
  formatPromptOptions,
  formatPromptText,
} from '../shared/decks';
import {
  AVATAR_OPTIONS,
  TIER_POINTS,
  type LanguageMix,
  type PromptItem,
} from '../shared/types';

type GroupFilter = 'all' | 'kenyan_billboard' | 'cartoon_prop';
type PlayStyle = 'solo' | 'hotseat';
type Stage = 'setup' | 'playing' | 'summary';

interface SeatPlayer {
  id: string;
  name: string;
  avatarId: string;
  score: number;
  correct: number;
  streak: number;
}

interface RoundLogEntry {
  prompt: PromptItem;
  playerName: string;
  pickedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  tilesUsed: number;
  basePts: number;
  bonusPts: number;
  totalPts: number;
}

const STORAGE_BEST_KEY = 'tg_tile_reveal_best_v1';
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function loadSoloBest(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(STORAGE_BEST_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

function saveSoloBest(score: number) {
  if (typeof window === 'undefined') return;
  try {
    const prev = loadSoloBest();
    if (score > prev) {
      window.localStorage.setItem(STORAGE_BEST_KEY, String(Math.floor(score)));
    }
  } catch {
    // ignore storage errors
  }
}

function seededShuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let s = h >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface TileRevealMiniRoundViewProps {
  initialLang?: LanguageMix;
  initialGroup?: GroupFilter;
  onExitHome: () => void;
}

export function TileRevealMiniRoundView({
  initialLang = 'english',
  initialGroup = 'all',
  onExitHome,
}: TileRevealMiniRoundViewProps) {
  const { recordCompletedMatch } = useAuth();
  const [lang, setLang] = useState<LanguageMix>(initialLang);
  const [groupFilter, setGroupFilter] = useState<GroupFilter>(initialGroup);
  const [playStyle, setPlayStyle] = useState<PlayStyle>('solo');
  const [autoRevealEnabled, setAutoRevealEnabled] = useState(true);
  const [stage, setStage] = useState<Stage>('setup');

  // Hot-seat players setup (2 to 4 players)
  const [seatCount, setSeatCount] = useState<number>(2);
  const [seats, setSeats] = useState<SeatPlayer[]>([
    { id: 'p1', name: 'Amina', avatarId: 'simba', score: 0, correct: 0, streak: 0 },
    { id: 'p2', name: 'Brian', avatarId: 'nyati', score: 0, correct: 0, streak: 0 },
    { id: 'p3', name: 'Chebet', avatarId: 'tai', score: 0, correct: 0, streak: 0 },
    { id: 'p4', name: 'Davi', avatarId: 'twiga', score: 0, correct: 0, streak: 0 },
  ]);

  // Active run state
  const [sessionSeed, setSessionSeed] = useState<string>(() => `tr-${Date.now()}`);
  const [roundIdx, setRoundIdx] = useState(0);
  const [revealedTiles, setRevealedTiles] = useState<number[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [soloBest, setSoloBest] = useState<number>(loadSoloBest);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [history, setHistory] = useState<RoundLogEntry[]>([]);
  const [countdownSec, setCountdownSec] = useState<number>(Math.ceil(TILE_REVEAL_INTERVAL_MS / 1000));
  const [copiedShare, setCopiedShare] = useState(false);

  const isSw = lang === 'swahili';

  const allTilePrompts = useMemo(
    () => PUB_NOSTALGIA_DECK.filter((p) => p.tileReveal && p.nostalgiaArtId),
    []
  );

  const groupCounts = useMemo(
    () => ({
      all: allTilePrompts.length,
      kenyan_billboard: allTilePrompts.filter((p) => p.tileRevealGroup === 'kenyan_billboard').length,
      cartoon_prop: allTilePrompts.filter((p) => p.tileRevealGroup === 'cartoon_prop').length,
    }),
    [allTilePrompts]
  );

  const deck = useMemo(() => {
    const filtered =
      groupFilter === 'all'
        ? allTilePrompts
        : allTilePrompts.filter((p) => p.tileRevealGroup === groupFilter);
    return seededShuffle(filtered, sessionSeed);
  }, [allTilePrompts, groupFilter, sessionSeed]);

  const currentPrompt = deck[roundIdx] ?? null;

  const revealOrder = useMemo(() => {
    if (!currentPrompt) return [];
    return buildTileRevealOrder(`${sessionSeed}-${roundIdx}-${currentPrompt.id}`);
  }, [currentPrompt, roundIdx, sessionSeed]);

  const activeSeatIdx = playStyle === 'hotseat' ? roundIdx % seatCount : 0;
  const activePlayers = seats.slice(0, playStyle === 'hotseat' ? seatCount : 1);
  const activePlayer = activePlayers[activeSeatIdx] ?? seats[0];

  const shuffledChoices = useMemo(() => {
    if (!currentPrompt) return { options: [] as string[], correctIndex: 0 };
    const rawOpts = formatPromptOptions(currentPrompt, lang) ?? [];
    const correctOrig = typeof currentPrompt.correctIndex === 'number' ? currentPrompt.correctIndex : 0;
    const tagged = rawOpts.map((text, idx) => ({ text, isCorrect: idx === correctOrig }));
    const mixed = seededShuffle(tagged, `${sessionSeed}-opts-${currentPrompt.id}`);
    return {
      options: mixed.map((item) => item.text),
      correctIndex: Math.max(0, mixed.findIndex((item) => item.isCorrect)),
    };
  }, [currentPrompt, lang, sessionSeed]);

  // Reset open tiles whenever round changes
  useEffect(() => {
    if (stage !== 'playing' || !currentPrompt) return;
    setRevealedTiles(revealOrder.slice(0, TILE_REVEAL_INITIAL_OPEN));
    setSelectedIdx(null);
    setCountdownSec(Math.ceil(TILE_REVEAL_INTERVAL_MS / 1000));
  }, [stage, currentPrompt, revealOrder]);

  const revealNextTile = useCallback(() => {
    setRevealedTiles((prev) => {
      if (prev.length >= TILE_REVEAL_TOTAL_TILES) return prev;
      const next = revealOrder.find((idx) => !prev.includes(idx));
      if (typeof next !== 'number') return prev;
      return [...prev, next];
    });
    setCountdownSec(Math.ceil(TILE_REVEAL_INTERVAL_MS / 1000));
  }, [revealOrder]);

  const revealSpecificTile = useCallback((tileIndex: number) => {
    setRevealedTiles((prev) => {
      if (prev.includes(tileIndex) || tileIndex < 0 || tileIndex >= TILE_REVEAL_TOTAL_TILES) {
        return prev;
      }
      return [...prev, tileIndex];
    });
    setCountdownSec(Math.ceil(TILE_REVEAL_INTERVAL_MS / 1000));
  }, []);

  // Optional auto-reveal timer during active guessing
  useEffect(() => {
    if (stage !== 'playing' || !autoRevealEnabled || selectedIdx !== null) return;
    if (revealedTiles.length >= TILE_REVEAL_TOTAL_TILES - 1) return;

    const tick = setInterval(() => {
      setCountdownSec((prev) => {
        if (prev <= 1) {
          revealNextTile();
          return Math.ceil(TILE_REVEAL_INTERVAL_MS / 1000);
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(tick);
  }, [stage, autoRevealEnabled, selectedIdx, revealedTiles.length, revealNextTile]);

  const handleStartGame = () => {
    soundFx.playTap();
    setSessionSeed(`tr-${Date.now()}-${Math.floor(Math.random() * 10000)}`);
    setSeats((prev) =>
      prev.map((p) => ({ ...p, score: 0, correct: 0, streak: 0 }))
    );
    setRoundIdx(0);
    setHistory([]);
    setSelectedIdx(null);
    setIsNewRecord(false);
    setStage('playing');
  };

  const handlePickOption = (idx: number) => {
    if (!currentPrompt || selectedIdx !== null) return;
    const isCorrect = idx === shuffledChoices.correctIndex;
    const tilesUsed = revealedTiles.length;
    const hiddenTiles = Math.max(0, TILE_REVEAL_TOTAL_TILES - tilesUsed);
    const basePts = isCorrect ? TIER_POINTS[currentPrompt.tier] : 0;
    const bonusPts = isCorrect ? getTileRevealBonus(hiddenTiles, 1) : 0;
    const totalPts = basePts + bonusPts;

    setSelectedIdx(idx);
    setRevealedTiles(Array.from({ length: TILE_REVEAL_TOTAL_TILES }, (_, i) => i));

    if (isCorrect) soundFx.playCorrect();
    else soundFx.playWrong();

    setSeats((prev) =>
      prev.map((p, i) => {
        if (i !== activeSeatIdx) return p;
        return {
          ...p,
          score: p.score + totalPts,
          correct: p.correct + (isCorrect ? 1 : 0),
          streak: isCorrect ? p.streak + 1 : 0,
        };
      })
    );

    setHistory((prev) => [
      ...prev,
      {
        prompt: currentPrompt,
        playerName: activePlayer.name,
        pickedIndex: idx,
        correctIndex: shuffledChoices.correctIndex,
        isCorrect,
        tilesUsed,
        basePts,
        bonusPts,
        totalPts,
      },
    ]);
  };

  const handleAdvance = () => {
    soundFx.playTap();
    if (roundIdx + 1 < deck.length) {
      setRoundIdx((prev) => prev + 1);
      return;
    }
    if (playStyle === 'solo') {
      const finalScore = seats[0].score;
      if (finalScore > soloBest) {
        setIsNewRecord(true);
        setSoloBest(finalScore);
        saveSoloBest(finalScore);
      }
    }
    setStage('summary');

    const active = playStyle === 'solo' ? [seats[0]] : seats.slice(0, seatCount);
    const ranked = [...active].sort((a, b) => b.score - a.score);
    const top = ranked[0];
    const totalCorrect = active.reduce((sum, p) => sum + p.correct, 0);
    void recordCompletedMatch({
      mode: 'tile_reveal',
      packId: 'tile_reveal_2000s',
      packTitle: '2000s Cartoons & Billboards',
      locale: lang === 'swahili' ? 'sw-KE' : 'en',
      score: top?.score ?? 0,
      rank: 1,
      playerCount: active.length,
      correctCount: Math.min(totalCorrect, deck.length),
      answeredCount: deck.length,
      isWin: playStyle === 'solo' ? totalCorrect >= Math.ceil(deck.length * 0.5) : true,
      durationSeconds: 0,
    });
  };

  const cycleAvatar = (seatIndex: number) => {
    setSeats((prev) =>
      prev.map((p, i) => {
        if (i !== seatIndex) return p;
        const currIdx = AVATAR_OPTIONS.findIndex((a) => a.id === p.avatarId);
        const nextAvatar = AVATAR_OPTIONS[(currIdx + 1) % AVATAR_OPTIONS.length];
        return { ...p, avatarId: nextAvatar.id };
      })
    );
  };

  const updateSeatName = (seatIndex: number, name: string) => {
    setSeats((prev) =>
      prev.map((p, i) => (i === seatIndex ? { ...p, name: name.slice(0, 18) } : p))
    );
  };

  const rankedPlayers = [...activePlayers].sort((a, b) => b.score - a.score);
  const topScore = rankedPlayers[0]?.score ?? 0;

  const shareText = useMemo(() => {
    const correctCount = history.filter((h) => h.isCorrect).length;
    const avgTiles =
      history.length > 0
        ? (history.reduce((acc, h) => acc + h.tilesUsed, 0) / history.length).toFixed(1)
        : '0';
    const tileEmojis = history
      .map((h) => (h.isCorrect ? (h.tilesUsed <= 4 ? '🟩' : '🟨') : '🟥'))
      .join('');
    if (playStyle === 'hotseat') {
      const winner = rankedPlayers[0];
      return isSw
        ? `Touch Grass · Mzunguko wa Vigae (Pub Nostalgia)\nMshindi: ${winner.name} (${winner.score} pts)\n${tileEmojis}\nCheza sasa: ${window.location.origin}/tile-reveal`
        : `Touch Grass · Pub Nostalgia Tile Reveal\nWinner: ${winner.name} (${winner.score} pts)\n${tileEmojis}\nPlay now: ${window.location.origin}/tile-reveal`;
    }
    return isSw
      ? `Touch Grass · Mzunguko wa Vigae (Pub Nostalgia)\nAlama: ${seats[0].score} pts (${correctCount}/${history.length} sahihi · wastani vigae ${avgTiles}/9)\n${tileEmojis}\nShindana nami: ${window.location.origin}/tile-reveal`
      : `Touch Grass · Pub Nostalgia Tile Reveal\nScore: ${seats[0].score} pts (${correctCount}/${history.length} right · avg ${avgTiles}/9 tiles)\n${tileEmojis}\nBeat my score: ${window.location.origin}/tile-reveal`;
  }, [history, isSw, playStyle, rankedPlayers, seats]);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      // ignore
    }
  };

  const hiddenNow = Math.max(0, TILE_REVEAL_TOTAL_TILES - revealedTiles.length);
  const potentialBonus = getTileRevealBonus(hiddenNow, 1);

  return (
    <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] flex flex-col">
      {/* Header */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4 px-5 py-4 border-b border-[#f6f2ea]/10">
        <button
          type="button"
          onClick={onExitHome}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-[#a89f91] hover:text-[#f6f2ea] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">{isSw ? 'Nyumbani' : 'Home'}</span>
        </button>

        <BrandLogo size="sm" />

        <div className="flex items-center gap-1 rounded-lg bg-[#201d1a] p-1 border border-[#f6f2ea]/10">
          {(['english', 'swahili'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={`min-h-[36px] px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                lang === code
                  ? 'bg-[#e09f3e] text-[#13110f]'
                  : 'text-[#a89f91] hover:text-[#f6f2ea]'
              }`}
            >
              {code === 'english' ? 'EN' : 'SW'}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-5 py-8 sm:py-10 flex flex-col">
        {/* SETUP STAGE */}
        {stage === 'setup' && (
          <div className="max-w-2xl w-full mx-auto space-y-8">
            <div className="space-y-3 text-center">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-[#e09f3e]">
                <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                <span>{isSw ? 'Pub Nostalgia · Mchezo wa Vigae' : 'Pub Nostalgia · Image-Reveal Mini-Round'}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight text-[#f6f2ea] text-balance">
                {isSw
                  ? 'Bainisha mabango ya 2000s na vifaa vya katuni'
                  : 'Guess 2000s Kenyan billboards & cartoon props'}
              </h1>
              <p className="text-sm sm:text-base text-[#a89f91] leading-relaxed">
                {isSw
                  ? 'Kila picha huanza na vigae 2 tu vikiwa wazi. Kadiri unavyojibu mapema kabla ya kufungua vigae vingine, ndivyo unavyopata bonasi kubwa ya Eagle-Eye (+40 pts kwa kila kigae kilichofichwa).'
                  : 'Every puzzle opens with just 2 corner tiles revealed. Guess early before the remaining tiles flip to rack up the +40 pts Eagle-Eye bonus for every tile still covered.'}
              </p>
            </div>

            <div className="bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl p-6 space-y-6">
              {/* Category Filter */}
              <div className="space-y-2.5">
                <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#a89f91]">
                  {isSw ? 'Chagua Kundi la Picha' : 'Puzzle Set'}
                </p>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: 'all' as const,
                        label: isSw ? 'Zote' : 'All Puzzles',
                        count: groupCounts.all,
                      },
                      {
                        id: 'kenyan_billboard' as const,
                        label: isSw ? 'Mabango ya 2000s' : '2000s Billboards',
                        count: groupCounts.kenyan_billboard,
                      },
                      {
                        id: 'cartoon_prop' as const,
                        label: isSw ? 'Vifaa vya Katuni' : 'Cartoon Props',
                        count: groupCounts.cartoon_prop,
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setGroupFilter(opt.id)}
                      className={`min-h-[48px] px-4 py-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        groupFilter === opt.id
                          ? 'bg-[#e09f3e]/15 border-[#e09f3e] text-[#f6f2ea]'
                          : 'bg-[#13110f] border-[#f6f2ea]/12 text-[#a89f91] hover:text-[#f6f2ea]'
                      }`}
                    >
                      <span className="text-sm font-semibold">{opt.label}</span>
                      <span className="font-mono text-xs tabular-nums text-[#e09f3e]">{opt.count}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Play Style */}
              <div className="space-y-2.5">
                <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#a89f91]">
                  {isSw ? 'Aina ya Mchezo' : 'Mode'}
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPlayStyle('solo')}
                    className={`min-h-[52px] px-4 py-3 rounded-xl border text-left transition-colors flex items-center gap-3 cursor-pointer ${
                      playStyle === 'solo'
                        ? 'bg-[#2d936c]/15 border-[#2d936c] text-[#f6f2ea]'
                        : 'bg-[#13110f] border-[#f6f2ea]/12 text-[#a89f91] hover:text-[#f6f2ea]'
                    }`}
                  >
                    <Eye className="w-4 h-4 text-[#2d936c] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{isSw ? 'Mchezo wa Peke Yako' : 'Solo Run'}</div>
                      <div className="text-xs text-[#a89f91] tabular-nums">
                        {soloBest > 0
                          ? isSw
                            ? `Rekodi yako: ${soloBest} pts`
                            : `Personal best: ${soloBest} pts`
                          : isSw
                          ? 'Weka rekodi yako ya kwanza'
                          : 'Set your first high score'}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlayStyle('hotseat')}
                    className={`min-h-[52px] px-4 py-3 rounded-xl border text-left transition-colors flex items-center gap-3 cursor-pointer ${
                      playStyle === 'hotseat'
                        ? 'bg-[#e09f3e]/15 border-[#e09f3e] text-[#f6f2ea]'
                        : 'bg-[#13110f] border-[#f6f2ea]/12 text-[#a89f91] hover:text-[#f6f2ea]'
                    }`}
                  >
                    <Users className="w-4 h-4 text-[#e09f3e] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">
                        {isSw ? 'Wachezaji 2–4 (Simu Moja)' : '2–4 Players Hot-Seat'}
                      </div>
                      <div className="text-xs text-[#a89f91]">
                        {isSw ? 'Badilishaneni zamu kwa kila picha' : 'Take turns guessing each puzzle'}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Hot-seat roster editor */}
              {playStyle === 'hotseat' && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#a89f91]">
                      {isSw ? 'Idadi ya Wachezaji' : 'Player Count'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[2, 3, 4].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setSeatCount(cnt)}
                          className={`min-w-[44px] min-h-[38px] rounded-lg border text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                            seatCount === cnt
                              ? 'bg-[#e09f3e] border-[#e09f3e] text-[#13110f]'
                              : 'bg-[#13110f] border-[#f6f2ea]/12 text-[#a89f91] hover:text-[#f6f2ea]'
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {seats.slice(0, seatCount).map((p, idx) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-[#13110f] border border-[#f6f2ea]/12"
                      >
                        <button
                          type="button"
                          onClick={() => cycleAvatar(idx)}
                          title={isSw ? 'Badilisha mhusika' : 'Cycle avatar'}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[#201d1a] transition-colors cursor-pointer"
                        >
                          <AvatarMark avatarId={p.avatarId} size={32} />
                        </button>
                        <input
                          type="text"
                          value={p.name}
                          onChange={(e) => updateSeatName(idx, e.target.value)}
                          aria-label={`Player ${idx + 1} name`}
                          className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-[#f6f2ea] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Auto-reveal setting */}
              <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#f6f2ea]/10">
                <div>
                  <p className="text-sm font-semibold text-[#f6f2ea]">
                    {isSw ? 'Fungua vigae kiotomatiki' : 'Auto-reveal timer'}
                  </p>
                  <p className="text-xs text-[#a89f91]">
                    {isSw
                      ? 'Kigae kipya hufunguka kila sekunde 3.2 (unaweza pia kugusa mwenyewe).'
                      : 'Flips one tile every 3.2 seconds. You can also tap any covered tile directly.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoRevealEnabled((v) => !v)}
                  className={`min-h-[44px] px-4 rounded-xl border text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                    autoRevealEnabled
                      ? 'bg-[#2d936c]/20 border-[#2d936c] text-[#f6f2ea]'
                      : 'bg-[#13110f] border-[#f6f2ea]/15 text-[#a89f91]'
                  }`}
                >
                  {autoRevealEnabled ? (isSw ? 'Washa' : 'On') : isSw ? 'Zima' : 'Off'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartGame}
              className="w-full min-h-[54px] px-6 rounded-xl bg-[#e09f3e] hover:bg-[#ebb156] text-[#13110f] font-extrabold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-5 h-5" />
              <span>{isSw ? `Anza (${deck.length} Picha)` : `Start Mini-Round (${deck.length} Puzzles)`}</span>
            </button>
          </div>
        )}

        {/* PLAYING STAGE */}
        {stage === 'playing' && currentPrompt && (
          <div className="space-y-6">
            {/* Compact Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#f6f2ea]/10">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#e09f3e] tabular-nums">
                  {roundIdx + 1} / {deck.length}
                </span>
                <span className="text-xs text-[#a89f91]">
                  {currentPrompt.tileRevealGroup === 'kenyan_billboard'
                    ? isSw
                      ? 'Bango la Kenya 2000s'
                      : '2000s Kenyan Billboard'
                    : isSw
                    ? 'Kifaa cha Katuni'
                    : 'Cartoon Prop'}
                </span>
              </div>

              <div className="flex items-center gap-4">
                {playStyle === 'hotseat' && (
                  <div className="flex items-center gap-2">
                    <AvatarMark avatarId={activePlayer.avatarId} size={26} />
                    <span className="text-sm font-bold text-[#f6f2ea]">{activePlayer.name}</span>
                  </div>
                )}

                <span className="font-mono text-sm font-bold text-[#f6f2ea] tabular-nums">
                  {activePlayer.score} {isSw ? 'pts' : 'pts'}
                </span>

                {selectedIdx === null && revealedTiles.length < TILE_REVEAL_TOTAL_TILES - 1 && (
                  <button
                    type="button"
                    onClick={() => setAutoRevealEnabled((v) => !v)}
                    className="min-h-[40px] px-3 rounded-lg bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-mono text-[#d6cec2] hover:border-[#e09f3e]/60 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {autoRevealEnabled ? (
                      <>
                        <Pause className="w-3.5 h-3.5 text-[#e09f3e]" />
                        <span className="tabular-nums">{countdownSec}s</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 text-[#a89f91]" />
                        <span>{isSw ? 'Auto' : 'Auto'}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Split Stage: Interactive 3x3 Board + Prompt/Choices */}
            <div className="grid lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)] gap-8 items-start">
              <div className="w-full max-w-lg mx-auto">
                <TileRevealBoard
                  artId={currentPrompt.nostalgiaArtId!}
                  revealedIndices={revealedTiles}
                  revealAll={selectedIdx !== null}
                  languageMix={lang}
                  interactive={selectedIdx === null}
                  onRevealTile={revealSpecificTile}
                  onRevealNext={revealNextTile}
                />
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#a89f91] tabular-nums">
                    {selectedIdx === null
                      ? isSw
                        ? `${TIER_POINTS[currentPrompt.tier]} msingi + ${potentialBonus} bonasi ya Eagle-Eye`
                        : `${TIER_POINTS[currentPrompt.tier]} base + ${potentialBonus} Eagle-Eye bonus`
                      : isSw
                      ? 'Maelezo ya Picha'
                      : 'Answer Breakdown'}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#f6f2ea] leading-snug text-balance">
                    {formatPromptText(currentPrompt, lang)}
                  </h2>
                </div>

                {/* 4 Convincing Choices */}
                <div className="grid sm:grid-cols-2 gap-3">
                  {shuffledChoices.options.map((optText, idx) => {
                    const style = OPTION_STYLES[idx % OPTION_STYLES.length];
                    const isAnswered = selectedIdx !== null;
                    const isCorrectOpt = idx === shuffledChoices.correctIndex;
                    const isPickedOpt = idx === selectedIdx;

                    let cardClass =
                      'bg-[#201d1a] border-[#f6f2ea]/12 hover:border-[#e09f3e]/65';
                    if (isAnswered) {
                      if (isCorrectOpt) {
                        cardClass = 'bg-[#2d936c]/20 border-[#2d936c]';
                      } else if (isPickedOpt) {
                        cardClass = 'bg-[#c83e37]/20 border-[#c83e37]';
                      } else {
                        cardClass = 'bg-[#201d1a]/55 border-[#f6f2ea]/8 opacity-55';
                      }
                    }

                    return (
                      <button
                        key={`${currentPrompt.id}-${idx}`}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handlePickOption(idx)}
                        className={`min-h-[64px] p-4 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                          isAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'
                        } ${cardClass}`}
                      >
                        <span
                          className={`w-8 h-8 rounded-lg font-mono text-xs font-extrabold flex items-center justify-center shrink-0 ${style.chip}`}
                        >
                          {OPTION_LETTERS[idx] ?? idx + 1}
                        </span>
                        <span className="text-sm sm:text-base font-semibold text-[#f6f2ea] leading-snug flex-1">
                          {optText}
                        </span>
                        {isAnswered && isCorrectOpt && (
                          <CheckCircle2 className="w-5 h-5 text-[#2d936c] shrink-0" />
                        )}
                        {isAnswered && isPickedOpt && !isCorrectOpt && (
                          <XCircle className="w-5 h-5 text-[#c83e37] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Instant Reveal Card */}
                {selectedIdx !== null && (() => {
                  const last = history[history.length - 1];
                  const won = last?.isCorrect ?? false;
                  return (
                    <div
                      className={`p-5 rounded-2xl border space-y-3 ${
                        won
                          ? 'bg-[#2d936c]/12 border-[#2d936c]/55'
                          : 'bg-[#201d1a] border-[#c83e37]/45'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`text-sm font-extrabold font-display ${
                            won ? 'text-[#2d936c]' : 'text-[#c83e37]'
                          }`}
                        >
                          {won
                            ? isSw
                              ? `Sahihi! +${last.totalPts} pts`
                              : `Nailed it! +${last.totalPts} pts`
                            : isSw
                            ? `Si sahihi — jibu ni ${formatPromptAnswer(currentPrompt, lang)}`
                            : `Missed — it was ${formatPromptAnswer(currentPrompt, lang)}`}
                        </span>
                        {won && last && (
                          <span className="font-mono text-xs text-[#e09f3e] tabular-nums">
                            {last.basePts} + {last.bonusPts} {isSw ? 'Eagle-Eye' : 'Eagle-Eye'} ({last.tilesUsed}/9)
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-[#d6cec2] leading-relaxed">
                        {formatPromptCulturalNote(currentPrompt, lang)}
                      </p>

                      <button
                        type="button"
                        onClick={handleAdvance}
                        className="w-full min-h-[48px] px-5 rounded-xl bg-[#e09f3e] hover:bg-[#ebb156] text-[#13110f] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <span>
                          {roundIdx + 1 < deck.length
                            ? isSw
                              ? 'Picha Inayofuata'
                              : 'Next Puzzle'
                            : isSw
                            ? 'Tazama Matokeo'
                            : 'See Results'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* SUMMARY STAGE */}
        {stage === 'summary' && (
          <div className="max-w-3xl w-full mx-auto space-y-8">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-[#e09f3e]">
                <Trophy className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isNewRecord
                    ? isSw
                      ? 'Rekodi Mpya ya Peke Yako!'
                      : 'New Personal Best!'
                    : isSw
                    ? 'Mzunguko Umekamilika'
                    : 'Mini-Round Complete'}
                </span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-extrabold font-display text-[#f6f2ea]">
                {playStyle === 'hotseat'
                  ? `${rankedPlayers[0].name} ${isSw ? 'Ameshinda!' : 'Takes the Crown!'}`
                  : `${seats[0].score} pts`}
              </h1>
              <p className="text-sm text-[#a89f91] tabular-nums">
                {isSw
                  ? `${history.filter((h) => h.isCorrect).length}/${history.length} sahihi · Bonasi ya Eagle-Eye: +${history.reduce((a, b) => a + b.bonusPts, 0)} pts`
                  : `${history.filter((h) => h.isCorrect).length}/${history.length} correct · Eagle-Eye bonus: +${history.reduce((a, b) => a + b.bonusPts, 0)} pts`}
              </p>
            </div>

            {playStyle === 'hotseat' && (
              <div className="grid sm:grid-cols-2 gap-3">
                {rankedPlayers.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-3 p-4 rounded-2xl border ${
                      idx === 0 && p.score === topScore
                        ? 'bg-[#e09f3e]/12 border-[#e09f3e]/60'
                        : 'bg-[#201d1a] border-[#f6f2ea]/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-sm font-bold text-[#a89f91] w-5 tabular-nums">
                        #{idx + 1}
                      </span>
                      <AvatarMark avatarId={p.avatarId} size={36} />
                      <div className="min-w-0">
                        <p className="text-base font-bold text-[#f6f2ea] truncate">{p.name}</p>
                        <p className="text-xs text-[#a89f91] tabular-nums">
                          {p.correct} {isSw ? 'sahihi' : 'right'}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xl font-extrabold text-[#e09f3e] tabular-nums">
                      {p.score}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Breakdown rows */}
            <div className="bg-[#201d1a] border border-[#f6f2ea]/10 rounded-2xl divide-y divide-[#f6f2ea]/8">
              {history.map((entry, idx) => (
                <div key={`${entry.prompt.id}-${idx}`} className="flex items-center gap-3.5 p-4">
                  <span className="shrink-0">
                    {entry.isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-[#2d936c]" />
                    ) : (
                      <XCircle className="w-5 h-5 text-[#c83e37]" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#f6f2ea] truncate">
                      {formatPromptAnswer(entry.prompt, lang)}
                    </p>
                    <p className="text-xs text-[#a89f91] tabular-nums">
                      {playStyle === 'hotseat' ? `${entry.playerName} · ` : ''}
                      {isSw
                        ? `Vigae ${entry.tilesUsed}/9 vilifunguka`
                        : `${entry.tilesUsed}/9 tiles opened`}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                      entry.isCorrect ? 'text-[#2d936c]' : 'text-[#a89f91]'
                    }`}
                  >
                    {entry.isCorrect ? `+${entry.totalPts}` : '0'}
                  </span>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="grid sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={handleStartGame}
                className="min-h-[48px] px-5 rounded-xl bg-[#e09f3e] hover:bg-[#ebb156] text-[#13110f] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isSw ? 'Cheza Tena' : 'Play Again'}</span>
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-5 rounded-xl bg-[#2d936c] hover:bg-[#35a97d] text-[#f6f2ea] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Share2 className="w-4 h-4" />
                <span>{isSw ? 'Shiriki WhatsApp' : 'Share WhatsApp'}</span>
              </a>

              <button
                type="button"
                onClick={handleCopyShare}
                className="min-h-[48px] px-5 rounded-xl bg-[#201d1a] hover:bg-[#2a2622] border border-[#f6f2ea]/15 text-[#f6f2ea] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{copiedShare ? (isSw ? 'Imenakiliwa!' : 'Copied!') : isSw ? 'Nakili Matokeo' : 'Copy Score'}</span>
              </button>
            </div>
          </div>
        )}
      </main>

      <KitengeBorderStrip className="mt-auto" />
    </div>
  );
}
