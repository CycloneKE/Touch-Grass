import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Flag,
  Heart,
  Plus,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AgeGateModal } from '../components/AgeGateModal';
import { AvatarMark } from '../components/AvatarMark';
import { KitengeBorderStrip } from '../components/art/EastAfricanPatterns';
import { matchCountyLandmark } from '../components/art/CountyClashArt';
import { RecapCardModal, computeAwards } from '../components/RecapCardModal';
import { ReportQuestionModal } from '../components/ReportQuestionModal';
import { hasConfirmed18Plus, mark18PlusConfirmed } from '../lib/deviceConsent';
import { soundFx } from '../lib/soundFx';
import { buildCuratedDeck, formatPromptText } from '../shared/decks';

const RoundFormatIllustration = lazy(() =>
  import('../components/art/RoundFormatCards').then((m) => ({ default: m.RoundFormatIllustration }))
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
  AVATAR_OPTIONS,
  FORMAT_META,
  MUSIC_ERAS,
  MUSIC_THEMES,
  TIER_POINTS,
  type BluffOptionPublic,
  type CountyFactItem,
  type EnergyLevel,
  type LanguageMix,
  type MusicEraFilter,
  type MusicThemeFilter,
  type OccasionType,
  type PlayMode,
  type PlayerPublic,
  type PromptItem,
  type SongCatalogItem,
} from '../shared/types';

interface LitePassAndPlayViewProps {
  initialConfig: {
    mode: PlayMode;
    occasion: OccasionType;
    energy: EnergyLevel;
    languageMix: LanguageMix;
    musicTheme?: MusicThemeFilter;
    musicEra?: MusicEraFilter;
  };
  onExitHome: () => void;
}

type LocalStage =
  | 'SETUP'
  | 'TEGA_WAIT'
  | 'PASS_CURTAIN'
  | 'PLAYER_TURN'
  | 'ROUND_REVEAL'
  | 'GAME_OVER';

type BluffSubPhase = 'write' | 'vote' | null;

function shuffleOptions(item: PromptItem): { options: string[]; correctIndex: number } {
  const opts = item.options ?? ['Completed (+150 pts)', 'Skip (Zero Penalty)'];
  if (typeof item.correctIndex !== 'number') {
    return { options: [...opts], correctIndex: 0 };
  }
  // Una Uhakika? myth-or-fact keeps "Kweli" above "Uongo" every time.
  if (item.twistKind === 'myth_fact') {
    return { options: [...opts], correctIndex: item.correctIndex };
  }
  const tagged = opts.map((text, i) => ({ text, isCorrect: i === item.correctIndex }));
  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  return {
    options: tagged.map((t) => t.text),
    correctIndex: tagged.findIndex((t) => t.isCorrect),
  };
}

export function LitePassAndPlayView({ initialConfig, onExitHome }: LitePassAndPlayViewProps) {
  const [mode, setMode] = useState<PlayMode>(initialConfig.mode);
  const [energy, setEnergy] = useState<EnergyLevel>(initialConfig.energy);
  const [languageMix, setLanguageMix] = useState<LanguageMix>(initialConfig.languageMix);
  const [musicTheme, setMusicTheme] = useState<MusicThemeFilter>(initialConfig.musicTheme ?? 'all');
  const [musicEra, setMusicEra] = useState<MusicEraFilter>(initialConfig.musicEra ?? 'all');
  const [liveSongs, setLiveSongs] = useState<SongCatalogItem[] | undefined>(undefined);
  const [liveCountyFacts, setLiveCountyFacts] = useState<CountyFactItem[] | undefined>(undefined);
  const [spiceConsent, setSpiceConsent] = useState(false);

  const [playerNames, setPlayerNames] = useState<string[]>(
    initialConfig.mode === 'couples' ? ['Partner 1', 'Partner 2'] : ['Wanjiku', 'Otieno', 'Amina']
  );
  const [newName, setNewName] = useState('');

  // Optional AI custom round (preview + host approval required)
  const [aiTopic, setAiTopic] = useState('');
  const [lastAiTopic, setLastAiTopic] = useState('');
  const [aiDraftPrompts, setAiDraftPrompts] = useState<PromptItem[]>([]);
  const [aiCustomPrompts, setAiCustomPrompts] = useState<PromptItem[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Content safety: 18+ age gate & question report dialog
  const [ageGateTarget, setAgeGateTarget] = useState<'savage' | 'spice' | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});

  // Active game state
  const [stage, setStage] = useState<LocalStage>('SETUP');
  const [players, setPlayers] = useState<PlayerPublic[]>([]);
  const [deck, setDeck] = useState<PromptItem[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [turnPlayerIdx, setTurnPlayerIdx] = useState(0);
  const [shuffledOpts, setShuffledOpts] = useState<string[]>([]);
  const [shuffledCorrect, setShuffledCorrect] = useState(0);
  const [turnPicks, setTurnPicks] = useState<
    Record<string, { optionIndex?: number; targetId?: string; bluffOptionId?: string; skipped?: boolean }>
  >({});

  // Fibbage-style Sheng Bluff state in Pass & Play (when players.length >= 3)
  const [bluffSubPhase, setBluffSubPhase] = useState<BluffSubPhase>(null);
  const [localBluffInput, setLocalBluffInput] = useState('');
  const [localBluffTexts, setLocalBluffTexts] = useState<Record<string, string>>({});
  const [localBluffChoices, setLocalBluffChoices] = useState<BluffOptionPublic[]>([]);
  const [localBluffReveal, setLocalBluffReveal] = useState<BluffOptionPublic[] | null>(null);

  const [recapOpen, setRecapOpen] = useState(false);
  const aiAbortRef = useRef<AbortController | null>(null);
  const localRoomCredsRef = useRef<{ roomCode: string; hostSecret: string } | null>(null);

  useEffect(() => {
    fetch('/api/content/catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.songs) setLiveSongs(data.songs);
        if (data?.countyFacts) setLiveCountyFacts(data.countyFacts);
      })
      .catch(() => {});
    return () => {
      aiAbortRef.current?.abort();
    };
  }, []);

  const currentPrompt = deck[roundIdx] ?? null;
  const isDouble = deck.length > 0 && roundIdx === deck.length - 1;

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const maxAllowed = mode === 'couples' ? 2 : 8;
    const clean = newName.trim().slice(0, 18);
    if (!clean || playerNames.length >= maxAllowed) return;
    setPlayerNames((prev) => [...prev, clean]);
    setNewName('');
  };

  const handleGenerateAi = async (topicOverride?: string) => {
    const activeTopic = (topicOverride ?? aiTopic).trim().slice(0, 80);
    if (!activeTopic) return;

    aiAbortRef.current?.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;
    let didTimeout = false;
    const timeoutId = window.setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, 20_000);

    setLastAiTopic(activeTopic);
    setAiLoading(true);
    setAiError(null);
    setAiNotice(null);

    try {
      if (!localRoomCredsRef.current) {
        const roomRes = await fetch('/api/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode,
            occasion: mode === 'couples' ? 'couples' : 'squad',
            energy,
            languageMix,
            totalRounds: 7,
          }),
        });
        const roomData = await roomRes.json().catch(() => null);
        if (!roomRes.ok || !roomData?.code || !roomData?.hostSecret) {
          throw new Error('Could not initialize AI session. Please tap Retry.');
        }
        localRoomCredsRef.current = {
          roomCode: roomData.code,
          hostSecret: roomData.hostSecret,
        };
      }

      const res = await fetch('/api/ai/generate-round', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          roomCode: localRoomCredsRef.current.roomCode,
          hostSecret: localRoomCredsRef.current.hostSecret,
          topic: activeTopic,
          mode,
          occasion: mode === 'couples' ? 'couples' : 'squad',
          energy,
          languageMix,
          format: 'mixed',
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
      setAiNotice('Review these draft questions and answers before adding them.');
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

  const handleApproveAiDrafts = () => {
    if (aiDraftPrompts.length === 0) return;
    setAiCustomPrompts((prev) => [...aiDraftPrompts, ...prev]);
    setAiNotice(`Approved ${aiDraftPrompts.length} AI generated prompts for this session.`);
    setAiDraftPrompts([]);
    setAiTopic('');
  };

  const handleSelectEnergy = (nextEnergy: EnergyLevel) => {
    if (nextEnergy === 'savage' && !hasConfirmed18Plus()) {
      setAgeGateTarget('savage');
      return;
    }
    setEnergy(nextEnergy);
  };

  const handleToggleSpice = () => {
    if (!spiceConsent && !hasConfirmed18Plus()) {
      setAgeGateTarget('spice');
      return;
    }
    setSpiceConsent((s) => !s);
  };

  const prepareRound = (nextDeck: PromptItem[], idx: number, currentPlayers: PlayerPublic[] = players) => {
    const item = nextDeck[idx];
    if (!item) {
      soundFx.playVictory();
      setStage('GAME_OVER');
      return;
    }
    const { options, correctIndex } = shuffleOptions(item);
    setShuffledOpts(options);
    setShuffledCorrect(correctIndex);
    setTurnPicks({});
    setTurnPlayerIdx(0);
    setRoundIdx(idx);
    setLocalBluffInput('');
    setLocalBluffTexts({});
    setLocalBluffChoices([]);
    setLocalBluffReveal(null);

    if (item.format === 'kitendawili') {
      setBluffSubPhase(null);
      setStage('TEGA_WAIT');
    } else if (item.format === 'sheng_bluff' && currentPlayers.length >= 3) {
      setBluffSubPhase('write');
      setStage('PASS_CURTAIN');
    } else {
      setBluffSubPhase(null);
      setStage('PASS_CURTAIN');
    }
  };

  const handleStartLocalGame = () => {
    const initialPlayers: PlayerPublic[] = playerNames.map((name, i) => ({
      id: `local-${i}`,
      name,
      avatarId: AVATAR_OPTIONS[i % AVATAR_OPTIONS.length].id,
      score: 0,
      streak: 0,
      connected: true,
      spiceOptIn: spiceConsent,
      hasResponded: false,
      lastPointsDelta: 0,
      stats: {
        correctCount: 0,
        riddlesSolved: 0,
        bluffsFooled: 0,
        skippedCount: 0,
        fastestAnswerMs: null,
      },
    }));

    const generatedDeck = buildCuratedDeck({
      mode,
      occasion: mode === 'couples' ? 'couples' : 'squad',
      energy,
      totalRounds: 7,
      spiceEnabled: spiceConsent,
      extraPrompts: aiCustomPrompts,
      musicTheme,
      musicEra,
      songCatalog: liveSongs,
      countyFacts: liveCountyFacts,
    });

    soundFx.playJoin();
    setPlayers(initialPlayers);
    setDeck(generatedDeck);
    prepareRound(generatedDeck, 0, initialPlayers);
  };

  const resolveLocalRound = (finalPicks: typeof turnPicks) => {
    if (!currentPrompt) return;
    const multiplier = isDouble ? 2 : 1;
    const basePts = TIER_POINTS[currentPrompt.tier] * multiplier;

    const updated = players.map((p) => ({
      ...p,
      lastPointsDelta: 0,
      stats: { ...p.stats },
    }));

    if (currentPrompt.format === 'sheng_bluff' && localBluffChoices.length > 0) {
      const voterMap = new Map<string, string[]>();
      localBluffChoices.forEach((opt) => voterMap.set(opt.id, []));

      updated.forEach((p) => {
        const pk = finalPicks[p.id];
        if (!pk || pk.skipped || !pk.bluffOptionId) return;
        const chosen = localBluffChoices.find((o) => o.id === pk.bluffOptionId);
        if (!chosen) return;
        voterMap.get(chosen.id)?.push(p.id);

        if (chosen.isReal) {
          const pts = 300 * multiplier;
          p.score += pts;
          p.streak += 1;
          p.lastPointsDelta += pts;
          p.stats.correctCount += 1;
        } else if (chosen.authorId && chosen.authorId !== p.id) {
          const author = updated.find((a) => a.id === chosen.authorId);
          if (author) {
            const foolPts = 150 * multiplier;
            author.score += foolPts;
            author.lastPointsDelta += foolPts;
            author.stats.bluffsFooled += 1;
          }
          p.streak = 0;
        }
      });

      setLocalBluffReveal(
        localBluffChoices.map((opt) => ({
          ...opt,
          voterIds: voterMap.get(opt.id) ?? [],
        }))
      );
    } else if (currentPrompt.format === 'icebreaker' && currentPrompt.icebreakerSubType === 'couple_match') {
      const picks = updated.map((p) => finalPicks[p.id]).filter((pk) => pk && !pk.skipped);
      const allMatch = picks.length >= 2 && picks.every((pk) => pk.optionIndex === picks[0].optionIndex);
      updated.forEach((p) => {
        const pk = finalPicks[p.id];
        if (!pk || pk.skipped) return;
        const pts = allMatch ? basePts : 50 * multiplier;
        p.score += pts;
        p.lastPointsDelta = pts;
        if (allMatch) {
          p.streak += 1;
          p.stats.correctCount += 1;
        }
      });
    } else if (currentPrompt.format === 'icebreaker' && currentPrompt.icebreakerSubType === 'most_likely') {
      const tally = new Map<string, number>();
      Object.values(finalPicks).forEach((pk) => {
        if (pk.targetId) tally.set(pk.targetId, (tally.get(pk.targetId) ?? 0) + 1);
      });
      let bestId = '';
      let maxV = 0;
      for (const [id, c] of tally.entries()) {
        if (c > maxV) {
          maxV = c;
          bestId = id;
        }
      }
      const winner = updated.find((p) => p.id === bestId);
      if (winner) {
        const pts = 150 * multiplier;
        winner.score += pts;
        winner.lastPointsDelta = pts;
      }
    } else if (currentPrompt.format === 'icebreaker') {
      updated.forEach((p) => {
        const pk = finalPicks[p.id];
        if (!pk || pk.skipped) {
          p.stats.skippedCount += 1;
          return;
        }
        const optText = typeof pk.optionIndex === 'number' ? shuffledOpts[pk.optionIndex] ?? '' : '';
        if (optText.toLowerCase().includes('skip')) {
          p.stats.skippedCount += 1;
          return;
        }
        const pts = 120 * multiplier;
        p.score += pts;
        p.lastPointsDelta = pts;
      });
    } else {
      updated.forEach((p) => {
        const pk = finalPicks[p.id];
        if (!pk || pk.skipped) return;
        if (pk.optionIndex === shuffledCorrect) {
          const pts = basePts;
          p.score += pts;
          p.streak += 1;
          p.lastPointsDelta = pts;
          p.stats.correctCount += 1;
          if (currentPrompt.format === 'kitendawili') {
            p.stats.riddlesSolved += 1;
          }
        } else {
          p.streak = 0;
        }
      });
    }

    soundFx.playReveal();
    setPlayers(updated);
    setStage('ROUND_REVEAL');
  };

  const handleSubmitLocalBluff = (e: React.FormEvent) => {
    e.preventDefault();
    const activePlayer = players[turnPlayerIdx];
    const clean = localBluffInput.trim().slice(0, 80);
    if (!activePlayer || !clean || !currentPrompt) return;

    soundFx.playTap();
    const nextTexts = { ...localBluffTexts, [activePlayer.id]: clean };
    setLocalBluffTexts(nextTexts);
    setLocalBluffInput('');

    if (turnPlayerIdx + 1 < players.length) {
      setTurnPlayerIdx(turnPlayerIdx + 1);
      setStage('PASS_CURTAIN');
    } else {
      // Build shuffled Fibbage choices from real answer + player bluffs
      const options: BluffOptionPublic[] = [
        {
          id: 'real-meaning',
          text: currentPrompt.answer,
          authorId: 'system',
          authorName: 'Real Sheng Meaning',
          isReal: true,
        },
      ];
      players.forEach((p) => {
        const text = nextTexts[p.id];
        if (text && text.toLowerCase() !== currentPrompt.answer.toLowerCase()) {
          options.push({
            id: `bluff-${p.id}`,
            text,
            authorId: p.id,
            authorName: p.name,
            isReal: false,
          });
        }
      });
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      setLocalBluffChoices(options);
      setBluffSubPhase('vote');
      setTurnPlayerIdx(0);
      setStage('PASS_CURTAIN');
    }
  };

  const submitCurrentPlayerPick = (pick: {
    optionIndex?: number;
    targetId?: string;
    bluffOptionId?: string;
    skipped?: boolean;
  }) => {
    const activePlayer = players[turnPlayerIdx];
    if (!activePlayer) return;
    soundFx.playTap();
    const nextPicks = { ...turnPicks, [activePlayer.id]: pick };
    setTurnPicks(nextPicks);

    if (turnPlayerIdx + 1 < players.length) {
      setTurnPlayerIdx(turnPlayerIdx + 1);
      setStage('PASS_CURTAIN');
    } else {
      resolveLocalRound(nextPicks);
    }
  };

  const coupleMatchedLocal = useMemo(() => {
    if (currentPrompt?.icebreakerSubType !== 'couple_match') return undefined;
    const activePicks = Object.values(turnPicks).filter((p) => !p.skipped);
    return activePicks.length >= 2 && activePicks.every((p) => p.optionIndex === activePicks[0].optionIndex);
  }, [currentPrompt, turnPicks]);

  return (
    <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] flex flex-col max-w-2xl mx-auto p-5 sm:p-8 justify-between gap-6">
      <header className="flex items-center justify-between gap-4 pb-4 border-b border-[#f6f2ea]/10">
        <button
          onClick={onExitHome}
          className="min-h-[42px] px-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-xs font-medium text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1.5 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Exit
        </button>
        <span className="text-base font-bold font-display">Touch Grass · Lite Pass &amp; Play</span>
        <span className="text-xs font-mono-tabular text-[#e09f3e]">
          {stage === 'SETUP' ? 'Single device' : `${roundIdx + 1}/${deck.length}`}
        </span>
      </header>

      {/* SETUP */}
      {stage === 'SETUP' && (
        <main className="space-y-6 my-auto">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#e09f3e]">Single-Screen Offline Friendly</p>
            <h1 className="text-3xl font-extrabold font-display">Pass one device around</h1>
            <p className="text-sm text-[#a89f91]">
              Privacy curtains hide each person’s bluff and pick before passing the phone or laptop.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-2.5">
              <span className="text-xs text-[#a89f91] block">Mode</span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'couples', label: 'Couples (2)' },
                    { id: 'squad', label: 'Squad (3–8)' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMode(m.id);
                      if (m.id === 'couples') {
                        setPlayerNames(['Partner 1', 'Partner 2']);
                      }
                    }}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold ${
                      mode === m.id ? 'bg-[#e09f3e] text-[#13110f]' : 'bg-[#13110f] text-[#a89f91]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-2.5">
              <span className="text-xs text-[#a89f91] block">Energy</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['chill', 'lit', 'savage'] as EnergyLevel[]).map((en) => (
                  <button
                    key={en}
                    type="button"
                    onClick={() => handleSelectEnergy(en)}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold capitalize ${
                      energy === en ? 'bg-[#2a2622] text-[#e09f3e] border border-[#e09f3e]/50' : 'bg-[#13110f] text-[#a89f91]'
                    }`}
                  >
                    {en}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-2.5">
            <span className="text-xs text-[#a89f91] block">Language Mix</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'sheng_swahili_en', label: 'Sheng Mix' },
                  { id: 'swahili_en', label: 'Swahili+EN' },
                  { id: 'english', label: 'English' },
                ] as { id: LanguageMix; label: string }[]
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLanguageMix(lang.id)}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold ${
                    languageMix === lang.id
                      ? 'bg-[#2d936c]/20 text-[#2d936c] border border-[#2d936c]/50'
                      : 'bg-[#13110f] text-[#a89f91]'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <select
                aria-label="Music Theme"
                value={musicTheme}
                onChange={(e) => setMusicTheme(e.target.value as MusicThemeFilter)}
                className="min-h-[40px] px-2.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea]"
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
                value={musicEra}
                onChange={(e) => setMusicEra(e.target.value as MusicEraFilter)}
                className="min-h-[40px] px-2.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs text-[#f6f2ea]"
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

          {mode === 'couples' && (
            <button
              type="button"
              onClick={handleToggleSpice}
              className={`w-full min-h-[48px] px-4 rounded-xl border text-sm font-semibold flex items-center justify-between ${
                spiceConsent
                  ? 'bg-[#e09f3e]/15 border-[#e09f3e] text-[#f6f2ea]'
                  : 'bg-[#201d1a] border-[#f6f2ea]/15 text-[#a89f91]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-[#e09f3e]" /> Mutual Spice Dial Opt-In
              </span>
              <span>{spiceConsent ? 'Enabled by Both' : 'Off (Standard)'}</span>
            </button>
          )}

          {/* Local Players */}
          <div className="p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-4">
            <span className="text-xs text-[#a89f91] block">
              Players ({playerNames.length}/{mode === 'couples' ? 2 : 8})
            </span>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {playerNames.map((name, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#13110f] border border-[#f6f2ea]/10"
                >
                  <AvatarMark avatarId={AVATAR_OPTIONS[idx % AVATAR_OPTIONS.length].id} size={28} />
                  <input
                    type="text"
                    value={name}
                    maxLength={18}
                    onChange={(e) =>
                      setPlayerNames((prev) => prev.map((n, i) => (i === idx ? e.target.value : n)))
                    }
                    className="flex-1 bg-transparent text-sm font-medium focus:outline-none"
                  />
                  {playerNames.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setPlayerNames((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[#a89f91] hover:text-[#c83e37]"
                      aria-label="Remove player"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {playerNames.length < (mode === 'couples' ? 2 : 8) && (
              <form onSubmit={handleAddPlayer} className="flex gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Add player name..."
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl bg-[#2a2622] border border-[#f6f2ea]/15 text-xs font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
            )}
          </div>

          {/* Optional AI Round */}
          <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#e09f3e] font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Optional AI Custom Prompts
              </span>
              {aiCustomPrompts.length > 0 && (
                <span className="text-[#2d936c]">{aiCustomPrompts.length} approved</span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={80}
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleGenerateAi();
                  }
                }}
                placeholder='Topic e.g. "Mombasa road trip"'
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs"
              />
              <button
                type="button"
                onClick={() => handleGenerateAi()}
                disabled={aiLoading || !aiTopic.trim()}
                className="min-h-[42px] px-4 rounded-xl bg-[#2a2622] border border-[#f6f2ea]/15 text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
              >
                {aiLoading ? 'Generating...' : 'Generate Drafts'}
              </button>
            </div>
            {aiError && (
              <div className="p-3 rounded-xl bg-[#c83e37]/15 border border-[#c83e37]/40 flex items-center justify-between gap-3">
                <p className="text-xs text-[#f6f2ea]">{aiError}</p>
                <button
                  type="button"
                  disabled={aiLoading || !(lastAiTopic || aiTopic.trim())}
                  onClick={() => handleGenerateAi(lastAiTopic || aiTopic)}
                  className="min-h-[34px] px-3 rounded-lg bg-[#c83e37] text-[#f6f2ea] text-xs font-semibold hover:opacity-90 disabled:opacity-50 shrink-0 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Retry
                </button>
              </div>
            )}
            {aiNotice && <p className="text-xs text-[#2d936c]">{aiNotice}</p>}

            {aiDraftPrompts.length > 0 && (
              <div className="pt-3 border-t border-[#f6f2ea]/10 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#e09f3e]">
                    Preview ({aiDraftPrompts.length} drafts — review before adding)
                  </span>
                  <button
                    type="button"
                    disabled={aiLoading || !lastAiTopic}
                    onClick={() => handleGenerateAi(lastAiTopic)}
                    className="text-xs font-semibold text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1 disabled:opacity-50"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Regenerate
                  </button>
                </div>

                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {aiDraftPrompts.map((draft) => (
                    <div
                      key={draft.id}
                      className="p-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 flex items-start justify-between gap-2.5"
                    >
                      <div className="space-y-1 min-w-0">
                        <span className="text-[11px] font-semibold text-[#e09f3e]">
                          {FORMAT_META[draft.format]?.label ?? draft.format} · {draft.tier}
                        </span>
                        <p className="text-xs font-medium leading-snug">{draft.prompt}</p>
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
                        className="p-1.5 text-[#a89f91] hover:text-[#c83e37] shrink-0"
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
                    className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs font-semibold text-[#a89f91]"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={handleApproveAiDrafts}
                    className="flex-1 min-h-[40px] px-4 rounded-xl bg-[#2d936c] text-[#f6f2ea] text-xs font-bold"
                  >
                    Approve &amp; Add {aiDraftPrompts.length} to Game
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleStartLocalGame}
            className="w-full min-h-[54px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base"
          >
            Start 7-Round Pass &amp; Play
          </button>
        </main>
      )}

      {/* TEGA RITUAL */}
      {stage === 'TEGA_WAIT' && (
        <main className="my-auto text-center space-y-6 py-8">
          <div className="max-w-xs mx-auto rounded-2xl overflow-hidden">
            <Suspense fallback={null}>
              <RoundFormatIllustration format="kitendawili" />
            </Suspense>
          </div>
          <p className="text-xs font-semibold text-[#e09f3e]">Kitendawili Call &amp; Response</p>
          <h1 className="text-5xl font-extrabold font-display">“Kitendawili!”</h1>
          <p className="text-base text-[#a89f91]">
            Everyone in the room shouts “Tega!”—then tap below to reveal the riddle.
          </p>
          <button
            onClick={() => {
              soundFx.playTap();
              setStage('PASS_CURTAIN');
            }}
            className="w-full min-h-[64px] rounded-2xl bg-[#e09f3e] text-[#13110f] font-extrabold font-display text-2xl"
          >
            TEGA! Open Riddle
          </button>
        </main>
      )}

      {/* PRIVACY CURTAIN */}
      {stage === 'PASS_CURTAIN' && players[turnPlayerIdx] && (
        <main className="my-auto p-7 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/15 text-center space-y-5">
          <KitengeBorderStrip className="rounded-full overflow-hidden" />
          {currentPrompt && turnPlayerIdx === 0 && (
            <div className="max-w-[220px] mx-auto rounded-xl overflow-hidden">
              <Suspense fallback={null}>
                <RoundFormatIllustration format={currentPrompt.format} />
              </Suspense>
            </div>
          )}
          <div className="flex justify-center">
            <AvatarMark avatarId={players[turnPlayerIdx].avatarId} size={56} />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#e09f3e]">
              {bluffSubPhase === 'write'
                ? 'Sheng Dictionary · Phase A: Write Your Bluff'
                : bluffSubPhase === 'vote'
                ? 'Sheng Dictionary · Phase B: Spot the Real Meaning'
                : 'Pass the Screen'}
            </p>
            <h2 className="text-3xl font-extrabold font-display">
              {players[turnPlayerIdx].name}’s Turn
            </h2>
            <p className="text-sm text-[#a89f91]">
              {bluffSubPhase === 'write'
                ? `Other players look away while ${players[turnPlayerIdx].name} types a fake Sheng meaning.`
                : `Other players look away while ${players[turnPlayerIdx].name} locks in their pick.`}
            </p>
          </div>
          <button
            onClick={() => {
              soundFx.playTap();
              setStage('PLAYER_TURN');
            }}
            className="w-full min-h-[54px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base flex items-center justify-center gap-2"
          >
            <Eye className="w-4 h-4" />
            I’m {players[turnPlayerIdx].name} — Show Prompt
          </button>
        </main>
      )}

      {/* PLAYER TURN */}
      {stage === 'PLAYER_TURN' && currentPrompt && players[turnPlayerIdx] && (
        <main className="flex-1 flex flex-col justify-between gap-5 py-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-[#a89f91]">
              <span className="text-[#e09f3e] font-semibold">
                {FORMAT_META[currentPrompt.format].label}
                {currentPrompt.category ? ` · ${currentPrompt.category}` : ''}
                {currentPrompt.isAiGenerated && (
                  <span className="ml-2 text-[11px] font-normal text-[#a89f91]">· AI generated</span>
                )}
              </span>
              <span className="capitalize">
                {bluffSubPhase === 'write'
                  ? 'Write Fake Meaning'
                  : bluffSubPhase === 'vote'
                  ? `Spot Truth (300 pts${isDouble ? ' × 2' : ''})`
                  : `${currentPrompt.tier} · ${TIER_POINTS[currentPrompt.tier] * (isDouble ? 2 : 1)} pts${
                      isDouble ? ' (2× Final)' : ''
                    }`}
              </span>
            </div>

            {(currentPrompt.format === 'county_clash' || currentPrompt.format === 'name_the_jam') && (() => {
              const landmark =
                currentPrompt.format === 'county_clash'
                  ? matchCountyLandmark(currentPrompt.countyName, currentPrompt.prompt, currentPrompt.answer)
                  : null;
              return (
                <Suspense fallback={null}>
                  {currentPrompt.format === 'county_clash' && currentPrompt.category && (
                    <div className="flex items-center gap-3">
                      <CountyCategoryIcon category={currentPrompt.category} size={38} />
                      {landmark && (
                        <div className="w-28 sm:w-36 shrink-0">
                          <CountyLandmarkMedia landmarkId={landmark.id} alt={landmark.label} />
                        </div>
                      )}
                    </div>
                  )}
                  {currentPrompt.format === 'name_the_jam' && (
                    <div className="w-48 rounded-xl overflow-hidden">
                      <MusicGenreArt
                        theme={currentPrompt.musicTheme ?? currentPrompt.category}
                        era={currentPrompt.musicEra}
                      />
                    </div>
                  )}
                </Suspense>
              );
            })()}

            <h2 className="text-2xl font-bold font-display leading-snug">
              {formatPromptText(currentPrompt, languageMix)}
            </h2>
          </div>

          {bluffSubPhase === 'write' ? (
            <form onSubmit={handleSubmitLocalBluff} className="mt-auto space-y-3">
              <div className="space-y-1.5">
                <textarea
                  rows={3}
                  maxLength={80}
                  required
                  value={localBluffInput}
                  onChange={(e) => setLocalBluffInput(e.target.value)}
                  placeholder="Write a fake but believable meaning (max 80 chars)..."
                  className="w-full p-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-base text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                />
                <div className="text-right text-[11px] font-mono-tabular text-[#a89f91]">
                  {localBluffInput.length}/80
                </div>
              </div>
              <button
                type="submit"
                className="w-full min-h-[52px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                Save Bluff &amp; Pass
              </button>
            </form>
          ) : bluffSubPhase === 'vote' && localBluffChoices.length > 0 ? (
            <div className="space-y-2.5 mt-auto">
              {localBluffChoices.map((b, idx) => {
                const isOwn = b.authorId === players[turnPlayerIdx].id;
                return (
                  <button
                    key={b.id}
                    disabled={isOwn}
                    onClick={() => {
                      if (isOwn) return;
                      submitCurrentPlayerPick({ bluffOptionId: b.id });
                    }}
                    className={`w-full min-h-[56px] p-4 rounded-xl border text-left flex items-start justify-between gap-3 ${
                      isOwn
                        ? 'bg-[#1a1714] border-[#f6f2ea]/10 opacity-55 cursor-not-allowed'
                        : 'bg-[#201d1a] border-[#f6f2ea]/15 hover:border-[#e09f3e]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="font-mono-tabular font-bold text-[#e09f3e]">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span className="text-sm font-medium">{b.text}</span>
                    </div>
                    {isOwn && <span className="text-[11px] text-[#a89f91] shrink-0">Your bluff</span>}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5 mt-auto">
              {currentPrompt.icebreakerSubType === 'most_likely' ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {players.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => submitCurrentPlayerPick({ targetId: p.id })}
                      className="min-h-[54px] px-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 flex items-center gap-2.5 hover:border-[#e09f3e]"
                    >
                      <AvatarMark avatarId={p.avatarId} size={28} />
                      <span className="text-sm font-semibold truncate">{p.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                shuffledOpts.map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={() => submitCurrentPlayerPick({ optionIndex: idx })}
                    className="w-full min-h-[56px] p-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-left flex items-start gap-3 hover:border-[#e09f3e]"
                  >
                    <span className="font-mono-tabular font-bold text-[#e09f3e]">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="text-sm font-medium">{opt}</span>
                  </button>
                ))
              )}

              {currentPrompt.format === 'icebreaker' && (
                <button
                  onClick={() => submitCurrentPlayerPick({ skipped: true })}
                  className="w-full min-h-[44px] text-xs font-semibold text-[#a89f91]"
                >
                  Skip (Zero Penalty)
                </button>
              )}
            </div>
          )}
        </main>
      )}

      {/* ROUND REVEAL */}
      {stage === 'ROUND_REVEAL' && currentPrompt && (
        <main className="my-auto space-y-5">
          <div className="p-6 rounded-2xl bg-[#201d1a] border border-[#2d936c]/50 flex items-start justify-between gap-4">
            <div className="space-y-2.5 min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#2d936c]">
                  {coupleMatchedLocal !== undefined
                    ? coupleMatchedLocal
                      ? 'Couple Sync Match!'
                      : 'Different Picks — Talk It Out!'
                    : 'Answer & Cultural Note'}
                  {currentPrompt.category && (
                    <span className="ml-1 text-[#e09f3e]">
                      · {currentPrompt.countyName ? `${currentPrompt.countyName} · ` : ''}
                      {currentPrompt.category}
                    </span>
                  )}
                </p>
                {currentPrompt.isAiGenerated && (
                  <span className="text-[11px] text-[#a89f91]">AI generated</span>
                )}
              </div>
              <h2 className="text-2xl font-extrabold font-display">{currentPrompt.answer}</h2>
              <p className="text-sm text-[#a89f91] leading-relaxed">{currentPrompt.culturalNote}</p>
            </div>
            <Suspense fallback={null}>
              {currentPrompt.format === 'kitendawili' && (
                <RiddleAnswerArt answer={currentPrompt.answer} size={88} />
              )}
              {currentPrompt.format === 'county_clash' && (() => {
                const landmark = matchCountyLandmark(
                  currentPrompt.countyName,
                  currentPrompt.prompt,
                  currentPrompt.answer
                );
                return (
                  <div className="flex items-start gap-2.5 shrink-0">
                    {currentPrompt.category && (
                      <CountyCategoryIcon category={currentPrompt.category} size={42} />
                    )}
                    {landmark && (
                      <div className="w-24 sm:w-36 shrink-0">
                        <CountyLandmarkMedia landmarkId={landmark.id} alt={landmark.label} />
                      </div>
                    )}
                  </div>
                );
              })()}
              {currentPrompt.format === 'name_the_jam' && (
                <div className="w-36 rounded-xl overflow-hidden shrink-0 hidden sm:block">
                  <MusicGenreArt
                    theme={currentPrompt.musicTheme ?? currentPrompt.category}
                    era={currentPrompt.musicEra}
                  />
                </div>
              )}
            </Suspense>
          </div>

          {localBluffReveal && (
            <div className="grid sm:grid-cols-2 gap-2.5">
              {localBluffReveal.map((b) => (
                <div
                  key={b.id}
                  className={`p-3.5 rounded-xl border ${
                    b.isReal
                      ? 'bg-[#2d936c]/15 border-[#2d936c]'
                      : 'bg-[#201d1a] border-[#f6f2ea]/10'
                  }`}
                >
                  <div className="text-sm font-semibold">{b.text}</div>
                  <div className="text-xs text-[#a89f91] mt-1">
                    {b.isReal ? 'True Meaning' : `Bluff by ${b.authorName}`} ·{' '}
                    <span className="font-mono-tabular">{b.voterIds?.length ?? 0} votes</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            {[...players]
              .sort((a, b) => b.score - a.score)
              .map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10"
                >
                  <div className="flex items-center gap-3">
                    <AvatarMark avatarId={p.avatarId} size={30} />
                    <span className="text-sm font-semibold">{p.name}</span>
                  </div>
                  <div className="font-mono-tabular text-sm">
                    <span className="font-bold">{p.score} pts</span>
                    {p.lastPointsDelta > 0 && (
                      <span className="text-[#2d936c] ml-2">+{p.lastPointsDelta}</span>
                    )}
                  </div>
                </div>
              ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="min-h-[48px] px-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#a89f91] hover:text-[#f6f2ea] flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Flag className="w-3.5 h-3.5 text-[#e09f3e]" />
              {reportedIds[currentPrompt.id] ? 'Reported ✓' : 'Report this question'}
            </button>
            <button
              onClick={() => prepareRound(deck, roundIdx + 1)}
              className="flex-1 min-h-[52px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base"
            >
              {roundIdx + 1 >= deck.length ? 'See Final Recap' : 'Next Round'}
            </button>
          </div>
        </main>
      )}

      {/* GAME OVER */}
      {stage === 'GAME_OVER' && (() => {
        const { champion, riddleMaster, shengBoss, fastest, sorted } = computeAwards(players);
        return (
          <main className="my-auto space-y-6">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold text-[#e09f3e]">Pass &amp; Play Complete</p>
              <h1 className="text-4xl font-extrabold font-display">
                {champion?.name} Wins!
              </h1>
            </div>

            <Suspense fallback={null}>
              <PodiumIllustration players={players} />
            </Suspense>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1">
                <p className="text-xs text-[#a89f91]">Riddle Master</p>
                <p className="text-base font-bold font-display">{riddleMaster?.name ?? '—'}</p>
                <p className="text-xs text-[#e09f3e]">
                  {riddleMaster?.stats.riddlesSolved ?? 0} vitendawili solved
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1">
                <p className="text-xs text-[#a89f91]">Sheng Boss</p>
                <p className="text-base font-bold font-display">{shengBoss?.name ?? '—'}</p>
                <p className="text-xs text-[#e09f3e]">
                  {shengBoss?.stats.bluffsFooled ?? 0} friends fooled
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-1">
                <p className="text-xs text-[#a89f91]">Fastest Finger</p>
                <p className="text-base font-bold font-display">{fastest?.name ?? '—'}</p>
                <p className="text-xs text-[#e09f3e]">
                  {fastest?.stats.correctCount ?? 0} spots nailed
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {sorted.map((p, i) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular font-bold text-[#e09f3e]">#{i + 1}</span>
                    <AvatarMark avatarId={p.avatarId} size={34} />
                    <span className="font-semibold">{p.name}</span>
                  </div>
                  <span className="font-mono-tabular font-bold">{p.score} pts</span>
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <button
                onClick={() => setRecapOpen(true)}
                className="min-h-[48px] rounded-xl bg-[#2d936c] text-[#f6f2ea] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <Share2 className="w-4 h-4" />
                Download Recap Card
              </button>
              <button
                onClick={() => setStage('SETUP')}
                className="min-h-[48px] rounded-xl bg-[#e09f3e] text-[#13110f] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
            </div>

            <RecapCardModal
              open={recapOpen}
              onClose={() => setRecapOpen(false)}
              roomCode="LITE"
              mode={mode}
              players={players}
            />
          </main>
        );
      })()}

      <AgeGateModal
        open={ageGateTarget !== null}
        contextLabel={ageGateTarget === 'spice' ? 'Couples Spice Dial' : 'Savage Energy'}
        onCancel={() => setAgeGateTarget(null)}
        onConfirm={() => {
          mark18PlusConfirmed();
          if (ageGateTarget === 'savage') setEnergy('savage');
          if (ageGateTarget === 'spice') setSpiceConsent(true);
          setAgeGateTarget(null);
        }}
      />

      {currentPrompt && (
        <ReportQuestionModal
          open={reportOpen}
          questionId={currentPrompt.id}
          format={currentPrompt.format}
          promptText={formatPromptText(currentPrompt, languageMix)}
          source="pass_and_play"
          onClose={() => setReportOpen(false)}
          onReported={() =>
            setReportedIds((prev) => ({
              ...prev,
              [currentPrompt.id]: true,
            }))
          }
        />
      )}
    </div>
  );
}
