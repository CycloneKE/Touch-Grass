import { BRAND_NAME } from '../shared/brand';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Play,
  RotateCcw,
  Share2,
  Trophy,
  Users,
  XCircle,
} from '../components/icons';
import { AvatarMark } from '../components/AvatarMark';
import { BrandLogo } from '../components/BrandMark';
import { NewTitles } from '../components/NewTitles';
import { ReferencePhoto } from '../components/art/ReferencePhoto';
import { useAuth } from '../lib/authContext';
import { soundFx } from '../lib/soundFx';
import { recordTopicAnswer } from '../lib/topicTitles';
import { useMood } from '../lib/mood';
import { getQuestions, noQuestionsMessage } from '../lib/questions';
import { useRememberShown } from '../lib/recentPrompts';
import { REFERENCE_QUESTIONS as QUESTIONS_PER_GAME } from '../shared/onePhone';
import {
  formatPromptAnswer,
  formatPromptCulturalNote,
  formatPromptOptions,
  formatPromptText,
} from '../shared/promptText';
import {
  AVATAR_OPTIONS,
  TIER_POINTS,
  type LanguageMix,
  type PromptItem,
} from '../shared/types';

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
  points: number;
}

const STORAGE_BEST_KEY = 'tg_reference_best_v1';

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

interface ReferenceRoundViewProps {
  initialLang?: LanguageMix;
  onExitHome: () => void;
}

export function ReferenceRoundView({
  initialLang = 'english',
  onExitHome,
}: ReferenceRoundViewProps) {
  useMood('memory');
  const { recordCompletedMatch } = useAuth();
  const [lang, setLang] = useState<LanguageMix>(initialLang);
  const [playStyle, setPlayStyle] = useState<PlayStyle>('solo');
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
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [soloBest, setSoloBest] = useState<number>(loadSoloBest);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [history, setHistory] = useState<RoundLogEntry[]>([]);
  const [copiedShare, setCopiedShare] = useState(false);

  const isSw = lang === 'swahili';

  const [deck, setDeck] = useState<PromptItem[]>([]);

  const currentPrompt = deck[roundIdx] ?? null;

  useRememberShown(stage === 'playing' ? currentPrompt?.id : null);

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

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const handleStartGame = async () => {
    if (loading) return;
    soundFx.playTap();
    setLoading(true);
    setLoadError(false);
    try {
      setDeck(await getQuestions({ game: 'reference' }));
    } catch {
      setLoadError(true);
      return;
    } finally {
      setLoading(false);
    }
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
    const points = isCorrect ? TIER_POINTS[currentPrompt.tier] : 0;

    setSelectedIdx(idx);

    // A phone that goes round the table cannot say whose answers these are.
    if (playStyle === 'solo') {
      recordTopicAnswer({ topic: 'guess_reference', questionId: currentPrompt.id, right: isCorrect });
    }

    if (isCorrect) soundFx.playCorrect();
    else soundFx.playWrong();

    setSeats((prev) =>
      prev.map((p, i) => {
        if (i !== activeSeatIdx) return p;
        return {
          ...p,
          score: p.score + points,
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
        points,
      },
    ]);
  };

  const handleAdvance = () => {
    soundFx.playTap();
    if (roundIdx + 1 < deck.length) {
      setRoundIdx((prev) => prev + 1);
      setSelectedIdx(null);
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
      packId: 'guess_reference',
      packTitle: 'Guess the Reference',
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
    const tileEmojis = history
      .map((h) => (h.isCorrect ? '🟩' : '🟥'))
      .join('');
    if (playStyle === 'hotseat') {
      const winner = rankedPlayers[0];
      return isSw
        ? `${BRAND_NAME} · Dokezo la Picha\nMshindi: ${winner.name} (${winner.score} pts)\n${tileEmojis}\nCheza sasa: ${window.location.origin}/reference`
        : `${BRAND_NAME} · Guess the Reference\nWinner: ${winner.name} (${winner.score} pts)\n${tileEmojis}\nPlay now: ${window.location.origin}/reference`;
    }
    return isSw
      ? `${BRAND_NAME} · Dokezo la Picha\nAlama: ${seats[0].score} pts (${correctCount}/${history.length} sahihi)\n${tileEmojis}\nShindana nami: ${window.location.origin}/reference`
      : `${BRAND_NAME} · Guess the Reference\nScore: ${seats[0].score} pts (${correctCount}/${history.length} right)\n${tileEmojis}\nBeat my score: ${window.location.origin}/reference`;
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

  return (
    <div className="min-h-screen text-fg flex flex-col">
      {/* Header */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4 px-5 py-4 border-b border-fg/10">
        <button
          type="button"
          onClick={onExitHome}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-fg transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">{isSw ? 'Nyumbani' : 'Home'}</span>
        </button>

        <BrandLogo size="sm" />

        <div className="flex items-center gap-1 rounded-lg bg-panel p-1 border border-fg/10">
          {(['english', 'swahili'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={`min-h-[36px] px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                lang === code
                  ? 'bg-gold text-ink'
                  : 'text-muted hover:text-fg'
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
              <h1 className="text-3xl sm:text-5xl font-display text-fg text-balance">
                {isSw ? 'Dokezo la Picha' : 'Guess the Reference'}
              </h1>
              <p className="text-sm sm:text-base text-muted leading-relaxed">
                {isSw
                  ? 'Soma dokezo, tazama picha, kisha taja katuni au tangazo.'
                  : 'Read the clue, look at the photo, then name the cartoon or the advert.'}
              </p>
            </div>

            <div className="bg-panel rounded-2xl p-6 space-y-6">
              {/* Play Style */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-muted">
                  {isSw ? 'Aina ya Mchezo' : 'Mode'}
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPlayStyle('solo')}
                    className={`min-h-[52px] px-4 py-3 rounded-xl border text-left transition-colors flex items-center gap-3 cursor-pointer ${
                      playStyle === 'solo'
                        ? 'bg-pick border-accent text-fg'
                        : 'bg-well border-fg/12 text-muted hover:text-fg'
                    }`}
                  >
                    <Eye className="w-4 h-4 text-good shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{isSw ? 'Peke yako' : 'On my own'}</div>
                      <div className="text-xs text-muted tabular-nums">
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
                        ? 'bg-pick border-accent text-fg'
                        : 'bg-well border-fg/12 text-muted hover:text-fg'
                    }`}
                  >
                    <Users className="w-4 h-4 text-accent shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">
                        {isSw ? 'Watu 2 hadi 4, simu moja' : '2 to 4 people, one phone'}
                      </div>
                      <div className="text-xs text-muted">
                        {isSw ? 'Pokezaneni simu kwa kila swali' : 'Pass the phone after each question'}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Hot-seat roster editor */}
              {playStyle === 'hotseat' && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted">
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
                              ? 'bg-gold border-accent text-ink'
                              : 'bg-well border-fg/12 text-muted hover:text-fg'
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
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-well border border-fg/12"
                      >
                        <button
                          type="button"
                          onClick={() => cycleAvatar(idx)}
                          title={isSw ? 'Badilisha mhusika' : 'Cycle avatar'}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-raised transition-colors cursor-pointer"
                        >
                          <AvatarMark avatarId={p.avatarId} size={32} />
                        </button>
                        <input
                          type="text"
                          value={p.name}
                          onChange={(e) => updateSeatName(idx, e.target.value)}
                          aria-label={`Player ${idx + 1} name`}
                          className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-fg focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {loadError && <p role="alert" className="text-sm font-semibold text-bad">{noQuestionsMessage(isSw)}</p>}

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleStartGame()}
              className="w-full min-h-[54px] px-6 rounded-xl bg-gold hover:bg-gold-hi text-ink font-extrabold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-5 h-5" />
              <span>{isSw ? `Anza, maswali ${QUESTIONS_PER_GAME}` : `Start, ${QUESTIONS_PER_GAME} questions`}</span>
            </button>
          </div>
        )}

        {/* PLAYING STAGE */}
        {stage === 'playing' && currentPrompt && (
          <div className="space-y-6">
            {/* Compact Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-fg/10">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs text-accent tabular-nums">
                  {roundIdx + 1} / {deck.length}
                </span>
              </div>

              <div className="flex items-center gap-4">
                {playStyle === 'hotseat' && (
                  <div className="flex items-center gap-2">
                    <AvatarMark avatarId={activePlayer.avatarId} size={26} />
                    <span className="text-sm font-bold text-fg">{activePlayer.name}</span>
                  </div>
                )}

                <span className="font-mono text-sm font-bold text-fg tabular-nums">
                  {activePlayer.score} {isSw ? 'pts' : 'pts'}
                </span>

              </div>
            </div>

            {/* Photo beside the clue and its answers */}
            <div className="grid lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)] gap-8 items-start">
              <div className="w-full max-w-lg mx-auto">
                <ReferencePhoto photoId={currentPrompt.pictureId!} languageMix={lang} />
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-muted tabular-nums">
                    {selectedIdx === null
                      ? isSw
                        ? `Pointi ${TIER_POINTS[currentPrompt.tier]}`
                        : `${TIER_POINTS[currentPrompt.tier]} points`
                      : isSw
                      ? 'Jibu'
                      : 'The answer'}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-question text-fg leading-snug text-balance">
                    {formatPromptText(currentPrompt, lang)}
                  </h2>
                </div>

                {/* 4 Convincing Choices */}
                <div className="grid sm:grid-cols-2 gap-3">
                  {shuffledChoices.options.map((optText, idx) => {
                    const isAnswered = selectedIdx !== null;
                    const isCorrectOpt = idx === shuffledChoices.correctIndex;
                    const isPickedOpt = idx === selectedIdx;

                    let cardClass =
                      'bg-panel border-transparent hover:border-gold';
                    if (isAnswered) {
                      if (isCorrectOpt) {
                        cardClass = 'bg-panel border-gold';
                      } else if (isPickedOpt) {
                        cardClass = 'bg-panel border-tomato';
                      } else {
                        cardClass = 'bg-panel border-fg/8 opacity-55';
                      }
                    }

                    return (
                      <button
                        key={`${currentPrompt.id}-${idx}`}
                        type="button"
                        data-answer
                        disabled={isAnswered}
                        onClick={() => handlePickOption(idx)}
                        className={`min-h-[64px] py-2.5 px-5 rounded-xl border-3 text-left flex items-center gap-3 transition-colors ${
                          isAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'
                        } ${cardClass}`}
                      >
                        <span className="text-sm sm:text-base font-semibold text-fg leading-snug flex-1">
                          {optText}
                        </span>
                        {isAnswered && isCorrectOpt && (
                          <CheckCircle2 className="w-5 h-5 text-good shrink-0" />
                        )}
                        {isAnswered && isPickedOpt && !isCorrectOpt && (
                          <XCircle className="w-5 h-5 text-bad shrink-0" />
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
                          ? 'bg-panel border-gold'
                          : 'bg-panel border-bad/45'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`text-sm font-display ${
                            won ? 'text-good' : 'text-bad'
                          }`}
                        >
                          {won
                            ? isSw
                              ? `Sahihi! +${last.points} pts`
                              : `Right! +${last.points} pts`
                            : isSw
                            ? `Si sahihi. Jibu ni ${formatPromptAnswer(currentPrompt, lang)}`
                            : `No, it was ${formatPromptAnswer(currentPrompt, lang)}`}
                        </span>
                      </div>

                      <p className="text-sm text-soft leading-relaxed">
                        {formatPromptCulturalNote(currentPrompt, lang)}
                      </p>

                      <button
                        type="button"
                        onClick={handleAdvance}
                        className="w-full min-h-[48px] px-5 rounded-xl bg-gold hover:bg-gold-hi text-ink font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <span>
                          {roundIdx + 1 < deck.length
                            ? isSw
                              ? 'Swali linalofuata'
                              : 'Next question'
                            : isSw
                            ? 'Tazama matokeo'
                            : 'See results'}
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
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-accent">
                <Trophy className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isNewRecord
                    ? isSw
                      ? 'Rekodi yako mpya!'
                      : 'Your best score yet!'
                    : isSw
                    ? 'Umemaliza'
                    : 'All done'}
                </span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-display text-fg">
                {playStyle === 'hotseat'
                  ? `${rankedPlayers[0].name} ${isSw ? 'ameshinda!' : 'wins!'}`
                  : `${seats[0].score} pts`}
              </h1>
              <p className="text-sm text-muted tabular-nums">
                {history.filter((h) => h.isCorrect).length}/{history.length} {isSw ? 'sahihi' : 'correct'}
              </p>
            </div>

            {playStyle === 'hotseat' && (
              <div className="grid sm:grid-cols-2 gap-3">
                {rankedPlayers.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-3 p-4 rounded-2xl border ${
                      idx === 0 && p.score === topScore
                        ? 'bg-pick border-accent/60'
                        : 'bg-panel border-fg/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-sm font-bold text-muted w-5 tabular-nums">
                        #{idx + 1}
                      </span>
                      <AvatarMark avatarId={p.avatarId} size={36} />
                      <div className="min-w-0">
                        <p className="text-base font-bold text-fg truncate">{p.name}</p>
                        <p className="text-xs text-muted tabular-nums">
                          {p.correct} {isSw ? 'sahihi' : 'right'}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xl font-extrabold text-accent tabular-nums">
                      {p.score}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {playStyle === 'solo' && <NewTitles lang={lang} />}

            {/* Breakdown rows */}
            <div className="bg-panel rounded-2xl divide-y divide-fg/8">
              {history.map((entry, idx) => (
                <div key={`${entry.prompt.id}-${idx}`} className="flex items-center gap-3.5 p-4">
                  <span className="shrink-0">
                    {entry.isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-good" />
                    ) : (
                      <XCircle className="w-5 h-5 text-bad" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-fg truncate">
                      {formatPromptAnswer(entry.prompt, lang)}
                    </p>
                    <p className="text-xs text-muted tabular-nums">
                      {playStyle === 'hotseat' ? entry.playerName : formatPromptText(entry.prompt, lang)}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                      entry.isCorrect ? 'text-good' : 'text-muted'
                    }`}
                  >
                    {entry.isCorrect ? `+${entry.points}` : '0'}
                  </span>
                </div>
              ))}
            </div>

            {loadError && <p role="alert" className="text-sm font-semibold text-bad">{noQuestionsMessage(isSw)}</p>}

            {/* Actions */}
            <div className="grid sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleStartGame()}
                className="min-h-[48px] px-5 rounded-xl bg-gold hover:bg-gold-hi text-ink font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isSw ? 'Cheza Tena' : 'Play Again'}</span>
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-5 rounded-xl bg-leaf hover:bg-leaf-deep text-paper font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Share2 className="w-4 h-4" />
                <span>{isSw ? 'Shiriki WhatsApp' : 'Share WhatsApp'}</span>
              </a>

              <button
                type="button"
                onClick={handleCopyShare}
                className="min-h-[48px] px-5 rounded-xl bg-panel hover:bg-raised border border-fg/15 text-fg font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{copiedShare ? (isSw ? 'Imenakiliwa!' : 'Copied!') : isSw ? 'Nakili Matokeo' : 'Copy Score'}</span>
              </button>
            </div>
          </div>
        )}
      </main>

      
    </div>
  );
}
