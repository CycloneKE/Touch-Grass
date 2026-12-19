import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Dices,
  RotateCcw,
  Share2,
  Swords,
} from 'lucide-react';
import { AnswerOptionTile } from '../components/AnswerOptionTile';
import { AvatarMark } from '../components/AvatarMark';
import { BrandLogo } from '../components/BrandMark';
import { CelebrationConfetti } from '../components/CelebrationConfetti';
import { KitengeBackdrop, KitengeBorderStrip } from '../components/art/EastAfricanPatterns';
import {
  DUEL_DECK_META,
  DUEL_QUESTION_COUNT,
  buildDuelQuestions,
  buildDuelShareUrl,
  createDuelSeed,
  decodeDuelPayload,
  formatDuelShareText,
  getLocalizedDuelQuestion,
  type DuelChallengePayload,
  type DuelDeckId,
} from '../lib/duelChallenge';
import { useAuth } from '../lib/authContext';
import { generateEastAfricanNickname } from '../lib/nicknameGenerator';
import { soundFx } from '../lib/soundFx';
import {
  TILE_REVEAL_INITIAL_OPEN,
  TILE_REVEAL_INTERVAL_MS,
  TILE_REVEAL_TOTAL_TILES,
  buildTileRevealOrder,
  getTileRevealBonus,
} from '../shared/pubNostalgiaArt';
import { AVATAR_OPTIONS, type LanguageMix } from '../shared/types';

const TileRevealBoard = lazy(() =>
  import('../components/art/TileRevealBoard').then((m) => ({ default: m.TileRevealBoard }))
);
const PubNostalgiaMedia = lazy(() =>
  import('../components/art/PubNostalgiaMedia').then((m) => ({ default: m.PubNostalgiaMedia }))
);

interface FriendDuelViewProps {
  onBack: () => void;
}

type DuelStage = 'setup' | 'playing' | 'summary';

export function FriendDuelView({ onBack }: FriendDuelViewProps) {
  const { recordCompletedMatch } = useAuth();
  const incomingDuel = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return decodeDuelPayload(params.get('d'));
  }, []);

  const [languageMix, setLanguageMix] = useState<LanguageMix>('english');
  const [deckId, setDeckId] = useState<DuelDeckId>(incomingDuel?.deckId ?? 'mixed');
  const [playerName, setPlayerName] = useState('');
  const [avatarId, setAvatarId] = useState(AVATAR_OPTIONS[0].id);

  const [stage, setStage] = useState<DuelStage>('setup');
  const [activeSeed, setActiveSeed] = useState<string>(incomingDuel?.seed ?? createDuelSeed());
  const [activeDeckId, setActiveDeckId] = useState<DuelDeckId>(incomingDuel?.deckId ?? 'mixed');
  const [activeOpponent, setActiveOpponent] = useState<DuelChallengePayload | null>(incomingDuel);

  const questions = useMemo(
    () => buildDuelQuestions(activeSeed, activeDeckId),
    [activeSeed, activeDeckId]
  );

  const [qIndex, setQIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [questionStartedAt, setQuestionStartedAt] = useState<number>(Date.now());
  const [revealedTiles, setRevealedTiles] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);

  const currentQuestion = questions[qIndex] ?? null;
  const isTileReveal = Boolean(currentQuestion?.prompt.tileReveal && currentQuestion?.prompt.nostalgiaArtId);
  const revealOrder = useMemo(
    () =>
      currentQuestion && isTileReveal
        ? buildTileRevealOrder(`${activeSeed}-${currentQuestion.prompt.id}`)
        : [],
    [activeSeed, currentQuestion, isTileReveal]
  );

  useEffect(() => {
    if (stage !== 'playing' || !isTileReveal) {
      setRevealedTiles([]);
      return;
    }
    setRevealedTiles(revealOrder.slice(0, TILE_REVEAL_INITIAL_OPEN));
  }, [stage, qIndex, isTileReveal, revealOrder]);

  useEffect(() => {
    if (stage !== 'playing' || !isTileReveal || selectedIdx !== null) return;
    if (revealedTiles.length >= TILE_REVEAL_TOTAL_TILES - 1) return;
    const id = window.setTimeout(() => {
      const next = revealOrder.find((idx) => !revealedTiles.includes(idx));
      if (typeof next === 'number') {
        soundFx.playTileFlip();
        setRevealedTiles((prev) => [...prev, next]);
      }
    }, TILE_REVEAL_INTERVAL_MS);
    return () => window.clearTimeout(id);
  }, [stage, isTileReveal, selectedIdx, revealedTiles, revealOrder]);

  const handleStartDuel = (opts?: { isRematch?: boolean }) => {
    const cleanName = playerName.trim() || generateEastAfricanNickname();
    setPlayerName(cleanName);
    if (opts?.isRematch) {
      setActiveSeed(createDuelSeed());
      setActiveOpponent(null);
    } else if (incomingDuel && activeOpponent) {
      setActiveSeed(incomingDuel.seed);
      setActiveDeckId(incomingDuel.deckId);
    } else {
      setActiveSeed(createDuelSeed());
      setActiveDeckId(deckId);
      setActiveOpponent(null);
    }
    setQIndex(0);
    setSelectedIdx(null);
    setScore(0);
    setAnswers([]);
    setQuestionStartedAt(Date.now());
    soundFx.playTransition();
    setStage('playing');
  };

  const handlePickOption = (idx: number) => {
    if (!currentQuestion || selectedIdx !== null) return;
    setSelectedIdx(idx);
    const isCorrect = idx === currentQuestion.correctDisplayIndex;
    const elapsedSec = (Date.now() - questionStartedAt) / 1000;
    const speedBonus = Math.max(0, Math.round((15 - elapsedSec) * 8));
    const hiddenTiles = isTileReveal ? Math.max(0, TILE_REVEAL_TOTAL_TILES - revealedTiles.length) : 0;
    const tileBonus = isTileReveal ? getTileRevealBonus(hiddenTiles, 1) : 0;
    const earned = isCorrect ? 150 + speedBonus + tileBonus : 0;

    if (isCorrect) {
      soundFx.playCorrect();
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([20, 35, 20]);
      }
    } else {
      soundFx.playWrong();
    }

    if (isTileReveal) {
      setRevealedTiles([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    }

    setScore((prev) => prev + earned);
    setAnswers((prev) => [...prev, isCorrect ? 1 : 0]);
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= questions.length) {
      setStage('summary');
      const wonOrCreated = !activeOpponent || score >= activeOpponent.creatorScore;
      if (wonOrCreated) soundFx.playCrowdCheer();
      else soundFx.playScoreboardFanfare();

      const correctCount = answers.reduce((sum, v) => sum + v, 0);
      const packMap: Record<DuelDeckId, { id: string; title: string }> = {
        mixed: { id: 'all_star', title: 'Friend Duel Mix' },
        sports: { id: 'sports_classics', title: 'Kenyan Sports Classics' },
        nostalgia_reveal: { id: 'tile_reveal_2000s', title: '2000s Cartoons & Billboards' },
        sheng: { id: 'sheng_street', title: 'Sheng & Street Talk' },
      };
      const duelPack = packMap[activeDeckId] ?? packMap.mixed;
      void recordCompletedMatch({
        mode: 'friend_duel',
        packId: duelPack.id,
        packTitle: duelPack.title,
        locale: languageMix === 'swahili' ? 'sw-KE' : 'en',
        score,
        rank: wonOrCreated ? 1 : 2,
        playerCount: activeOpponent ? 2 : 1,
        correctCount,
        answeredCount: questions.length,
        isWin: wonOrCreated,
        durationSeconds: 0,
      });
      return;
    }
    setQIndex((prev) => prev + 1);
    setSelectedIdx(null);
    setQuestionStartedAt(Date.now());
    soundFx.playTap();
  };

  const myPayload: DuelChallengePayload = {
    v: 1,
    seed: activeSeed,
    deckId: activeDeckId,
    creatorName: playerName.trim() || 'Challenger',
    creatorAvatar: avatarId,
    creatorScore: score,
    answers,
  };

  const shareUrl = buildDuelShareUrl(window.location.origin, myPayload);
  const shareText = formatDuelShareText({ payload: myPayload, url: shareUrl, languageMix });
  const waHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      soundFx.playTap();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const didWin = activeOpponent ? score > activeOpponent.creatorScore : false;
  const didTie = activeOpponent ? score === activeOpponent.creatorScore : false;

  return (
    <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] relative flex flex-col">
      <div className="fixed inset-0 pointer-events-none z-0">
        <KitengeBackdrop opacity={0.045} />
      </div>

      <header className="relative z-10 sticky top-0 bg-[#13110f]/90 backdrop-blur-md border-b border-[#f6f2ea]/10">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#f6f2ea]"
              aria-label="Back to home"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <BrandLogo size="sm" />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLanguageMix((l) => (l === 'english' ? 'swahili' : 'english'))}
              className="min-h-[40px] px-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#e09f3e]"
            >
              {languageMix === 'english' ? 'SW' : 'EN'}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-3xl w-full mx-auto px-4 py-6 sm:py-8 flex flex-col">
        {stage === 'setup' && (
          <div className="space-y-6 my-auto">
            <KitengeBorderStrip className="rounded-full overflow-hidden" />

            <div className="space-y-2 text-center">
              <p className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.2em] text-[#e09f3e]">
                <Swords className="w-3.5 h-3.5" />
                {languageMix === 'swahili' ? 'Pambano la Marafiki' : 'Async Friend Duel'}
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight">
                {activeOpponent
                  ? languageMix === 'swahili'
                    ? `Mshinde ${activeOpponent.creatorName}!`
                    : `Beat ${activeOpponent.creatorName}!`
                  : languageMix === 'swahili'
                    ? 'Tuma Changamoto'
                    : 'Challenge a Friend'}
              </h1>
              <p className="text-sm sm:text-base text-[#a89f91] max-w-md mx-auto">
                {activeOpponent
                  ? languageMix === 'swahili'
                    ? `${activeOpponent.creatorName} alipata ${activeOpponent.creatorScore} pts kwenye maswali 6 ya ${DUEL_DECK_META[activeOpponent.deckId].swLabel}. Cheza sasa!`
                    : `${activeOpponent.creatorName} scored ${activeOpponent.creatorScore} pts on 6 ${DUEL_DECK_META[activeOpponent.deckId].label} questions. Exact same deck!`
                  : languageMix === 'swahili'
                    ? 'Cheza maswali 6 ya haraka, kisha tuma link ya WhatsApp marafiki wajaribu kukushinda.'
                    : 'Play 6 fast rounds, then share a WhatsApp link so friends play the exact same questions.'}
              </p>
            </div>

            {activeOpponent && (
              <div className="p-4 rounded-2xl bg-[#201d1a] border border-[#e09f3e]/40 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarMark avatarId={activeOpponent.creatorAvatar} size={44} />
                  <div className="min-w-0">
                    <p className="font-bold text-[#f6f2ea] truncate">{activeOpponent.creatorName}</p>
                    <p className="text-xs text-[#a89f91]">
                      {DUEL_DECK_META[activeOpponent.deckId].label} · {activeOpponent.answers.filter(Boolean).length}/
                      {DUEL_QUESTION_COUNT}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono-tabular text-2xl font-extrabold text-[#e09f3e]">
                    {activeOpponent.creatorScore}
                  </p>
                  <p className="text-[11px] uppercase tracking-wider text-[#a89f91]">to beat</p>
                </div>
              </div>
            )}

            <div className="p-5 sm:p-6 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-wider text-[#a89f91]">
                  {languageMix === 'swahili' ? 'Jina Lako' : 'Your Name'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={18}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder={languageMix === 'swahili' ? 'Mfano: Wazito wa Rongai' : 'e.g. Wazito wa Rongai'}
                    className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-[#f6f2ea] placeholder:text-[#a89f91]/60 focus:outline-none focus:border-[#e09f3e]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playTap();
                      setPlayerName(generateEastAfricanNickname({ exclude: [playerName] }));
                    }}
                    className="min-h-[48px] px-3.5 rounded-xl bg-[#13110f] border border-[#e09f3e]/45 text-[#e09f3e] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#e09f3e]/10"
                    title="Random East African nickname"
                  >
                    <Dices className="w-4 h-4" />
                    <span className="hidden sm:inline">Random</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-mono uppercase tracking-wider text-[#a89f91]">
                  {languageMix === 'swahili' ? 'Chagua Mnyama' : 'Pick Avatar'}
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {AVATAR_OPTIONS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => {
                        soundFx.playTap();
                        setAvatarId(av.id);
                      }}
                      className={`min-h-[48px] p-1.5 rounded-xl border flex flex-col items-center justify-center transition-all ${
                        avatarId === av.id
                          ? 'bg-[#e09f3e]/18 border-[#e09f3e]'
                          : 'bg-[#13110f] border-[#f6f2ea]/10 hover:border-[#f6f2ea]/30'
                      }`}
                    >
                      <AvatarMark avatarId={av.id} size={28} />
                    </button>
                  ))}
                </div>
              </div>

              {!activeOpponent && (
                <div className="space-y-2">
                  <p className="text-xs font-mono uppercase tracking-wider text-[#a89f91]">
                    {languageMix === 'swahili' ? 'Chagua Mada' : 'Choose Duel Deck'}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {(Object.keys(DUEL_DECK_META) as DuelDeckId[]).map((id) => {
                      const meta = DUEL_DECK_META[id];
                      const active = deckId === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            soundFx.playTap();
                            setDeckId(id);
                          }}
                          className={`p-3.5 rounded-xl border text-left transition-colors ${
                            active
                              ? 'bg-[#e09f3e]/15 border-[#e09f3e] text-[#f6f2ea]'
                              : 'bg-[#13110f] border-[#f6f2ea]/10 text-[#a89f91] hover:text-[#f6f2ea]'
                          }`}
                        >
                          <p className="font-bold text-sm text-[#f6f2ea]">
                            {languageMix === 'swahili' ? meta.swLabel : meta.label}
                          </p>
                          <p className="text-xs text-[#a89f91] mt-0.5">
                            {languageMix === 'swahili' ? meta.swDescription : meta.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => handleStartDuel()}
                className="w-full min-h-[54px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base hover:bg-[#ebb156] flex items-center justify-center gap-2 transition-colors"
              >
                <Swords className="w-5 h-5" />
                {activeOpponent
                  ? languageMix === 'swahili'
                    ? 'Kubali Pambano'
                    : 'Accept Duel'
                  : languageMix === 'swahili'
                    ? 'Anza Maswali 6'
                    : 'Start 6-Question Duel'}
              </button>
            </div>
          </div>
        )}

        {stage === 'playing' && currentQuestion && (() => {
          const loc = getLocalizedDuelQuestion(currentQuestion, languageMix);
          const oppResult = activeOpponent?.answers[qIndex];
          return (
            <div className="space-y-5 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#e09f3e]">
                    {qIndex + 1}/{questions.length} · {currentQuestion.prompt.category || 'Duel'}
                  </p>
                  <p className="font-mono-tabular text-lg font-extrabold text-[#f6f2ea]">{score} pts</p>
                </div>
                {activeOpponent && (
                  <div className="text-right text-xs text-[#a89f91]">
                    <p className="font-semibold text-[#f6f2ea]">{activeOpponent.creatorName}</p>
                    <p>
                      {oppResult === 1 ? '✓ Got it right' : oppResult === 0 ? '✗ Missed' : 'Ghost target'}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-1.5">
                {questions.map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 flex-1 rounded-full ${
                      idx < answers.length
                        ? answers[idx]
                          ? 'bg-[#2d936c]'
                          : 'bg-[#c83e37]'
                        : idx === qIndex
                          ? 'bg-[#e09f3e]'
                          : 'bg-[#f6f2ea]/12'
                    }`}
                  />
                ))}
              </div>

              {isTileReveal && currentQuestion.prompt.nostalgiaArtId && (
                <div className="max-w-md mx-auto w-full">
                  <Suspense fallback={null}>
                    <TileRevealBoard
                      artId={currentQuestion.prompt.nostalgiaArtId}
                      revealedIndices={revealedTiles}
                      revealAll={selectedIdx !== null}
                      interactive={selectedIdx === null}
                      languageMix={languageMix}
                      onRevealTile={(tileIdx) => {
                        if (selectedIdx !== null || revealedTiles.includes(tileIdx)) return;
                        setRevealedTiles((prev) => [...prev, tileIdx]);
                      }}
                    />
                  </Suspense>
                </div>
              )}

              {!isTileReveal && currentQuestion.prompt.nostalgiaArtId && (
                <div className="max-w-xs mx-auto w-full">
                  <Suspense fallback={null}>
                    <PubNostalgiaMedia
                      artId={currentQuestion.prompt.nostalgiaArtId}
                      languageMix={languageMix}
                    />
                  </Suspense>
                </div>
              )}

              <h2 className="text-xl sm:text-3xl font-bold font-display leading-snug text-[#f6f2ea]">
                {loc.text}
              </h2>

              <div className="grid sm:grid-cols-2 gap-3">
                {loc.options.map((opt, idx) => {
                  const isPicked = selectedIdx === idx;
                  const isCorrect = idx === currentQuestion.correctDisplayIndex;
                  const badge =
                    selectedIdx === null
                      ? undefined
                      : isCorrect
                        ? '✓'
                        : isPicked
                          ? '✗'
                          : undefined;
                  return (
                    <div
                      key={`${currentQuestion.prompt.id}-${idx}`}
                      className={`rounded-xl transition-all ${
                        selectedIdx === null
                          ? ''
                          : isCorrect
                            ? 'ring-2 ring-[#2d936c]'
                            : isPicked
                              ? 'ring-2 ring-[#c83e37]'
                              : 'opacity-55'
                      }`}
                    >
                      <AnswerOptionTile
                        index={idx}
                        text={opt}
                        disabled={selectedIdx !== null}
                        badgeText={badge}
                        onClick={() => handlePickOption(idx)}
                      />
                    </div>
                  );
                })}
              </div>

              {selectedIdx !== null && (
                <div className="mt-auto p-4 sm:p-5 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/15 space-y-3">
                  <p className="text-sm font-bold text-[#e09f3e]">
                    {selectedIdx === currentQuestion.correctDisplayIndex
                      ? languageMix === 'swahili'
                        ? 'Sawa kabisa!'
                        : 'Spot on!'
                      : `${languageMix === 'swahili' ? 'Jibu' : 'Answer'}: ${loc.answer}`}
                  </p>
                  <p className="text-sm text-[#a89f91] leading-relaxed">{loc.note}</p>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="w-full min-h-[50px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold hover:bg-[#ebb156]"
                  >
                    {qIndex + 1 >= questions.length
                      ? languageMix === 'swahili'
                        ? 'Tazama Matokeo'
                        : 'See Duel Result'
                      : languageMix === 'swahili'
                        ? 'Swali Linalofuata'
                        : 'Next Question'}
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {stage === 'summary' && (
          <div className="space-y-6 my-auto">
            {(didWin || !activeOpponent) && (
              <CelebrationConfetti variant="victory" triggerKey={`duel-${activeSeed}-${score}`} />
            )}

            <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-[#e09f3e]/16 via-[#201d1a] to-[#201d1a] border border-[#e09f3e]/60 text-center space-y-3 winner-golden-aura">
              <Crown className="w-10 h-10 text-[#e09f3e] mx-auto crown-float-anim" aria-hidden="true" />
              <h1 className="text-3xl sm:text-5xl font-extrabold font-display">
                {activeOpponent
                  ? didWin
                    ? languageMix === 'swahili'
                      ? 'Umeshinda Pambano!'
                      : 'You Won the Duel!'
                    : didTie
                      ? languageMix === 'swahili'
                        ? 'Mmetoka Sare!'
                        : 'Dead Heat Tie!'
                      : `${activeOpponent.creatorName} Wins!`
                  : languageMix === 'swahili'
                    ? 'Changamoto Iko Tayari!'
                    : 'Challenge Ready!'}
              </h1>
              <p className="text-lg font-mono-tabular text-[#e09f3e] font-bold">
                {score} pts · {answers.filter(Boolean).length}/{DUEL_QUESTION_COUNT} correct
              </p>

              {activeOpponent && (
                <div className="grid grid-cols-2 gap-3 pt-2 max-w-sm mx-auto">
                  <div className="p-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15">
                    <p className="text-xs text-[#a89f91] truncate">{playerName}</p>
                    <p className="font-mono-tabular text-2xl font-extrabold text-[#f6f2ea]">{score}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15">
                    <p className="text-xs text-[#a89f91] truncate">{activeOpponent.creatorName}</p>
                    <p className="font-mono-tabular text-2xl font-extrabold text-[#e09f3e]">
                      {activeOpponent.creatorScore}
                    </p>
                  </div>
                </div>
              )}

              <p className="text-2xl tracking-widest pt-1" aria-label="Round results">
                {answers.map((ok) => (ok ? '🟩' : '🟥')).join('')}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[54px] px-5 rounded-xl bg-[#25D366] text-[#0b1f13] font-bold flex items-center justify-center gap-2 hover:brightness-105"
              >
                <Share2 className="w-4 h-4" />
                {activeOpponent
                  ? languageMix === 'swahili'
                    ? 'Tuma Rematch WhatsApp'
                    : 'Send Rematch on WhatsApp'
                  : languageMix === 'swahili'
                    ? 'Tuma Link WhatsApp'
                    : 'Challenge Friends on WhatsApp'}
              </a>

              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[54px] px-5 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/20 text-[#f6f2ea] font-semibold flex items-center justify-center gap-2 hover:border-[#e09f3e]"
              >
                {copied ? <Check className="w-4 h-4 text-[#2d936c]" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Link Copied!' : 'Copy Challenge Link'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleStartDuel({ isRematch: true })}
              className="w-full min-h-[48px] rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm font-semibold text-[#a89f91] hover:text-[#f6f2ea] flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              {languageMix === 'swahili' ? 'Pambano Jipya' : 'Start Fresh Duel'}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
