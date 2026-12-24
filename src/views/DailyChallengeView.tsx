import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Crown,
  Download,
  Eye,
  EyeOff,
  Flame,
  MessageCircle,
  RotateCcw,
  Search,
  Trophy,
} from '../components/icons';
import { AvatarMark } from '../components/AvatarMark';
import { BrandLogo } from '../components/BrandMark';
import { DailyLeaderboardPanel } from '../components/DailyLeaderboardPanel';
import { PubNostalgiaMedia } from '../components/art/PubNostalgiaMedia';
import { TileRevealBoard } from '../components/art/TileRevealBoard';
import {
  TILE_REVEAL_INITIAL_OPEN,
  TILE_REVEAL_TOTAL_TILES,
  buildTileRevealOrder,
  getTileRevealBonus,
} from '../shared/pubNostalgiaArt';
import { useAuth } from '../lib/authContext';
import {
  applyCompletedDailyAttempt,
  buildDailyChallenge,
  buildDailyEmojiGrid,
  buildDailyWhatsAppHref,
  formatDailyShareText,
  getChallengeNumber,
  getDailyQuip,
  getEffectiveStreak,
  getLocalDateKey,
  getLocalizedDailyQuestion,
  loadDailyStorage,
  pointsForEasiness,
  saveDailyStorage,
  type DailyAnswerRecord,
  type DailyAttemptResult,
  type DailyChallengeStorage,
  type DailyQuestionItem,
} from '../lib/dailyChallenge';
import { LetterTop } from '../components/kit/BottleTop';
import { soundFx } from '../lib/soundFx';
import {
  CURATED_DECK,
  EASINESS_RATING_META,
  getPromptEasiness,
  getShengDictionaryWords,
  type EasinessRatingInfo,
} from '../shared/decks';
import { TWIST_DECK } from '../shared/twistDeck';
import { PUB_NOSTALGIA_DECK } from '../shared/pubNostalgiaDeck';
import { FORMAT_META, normalizeLanguageMix, type LanguageMix } from '../shared/types';

interface DailyChallengeViewProps {
  onExitHome: () => void;
  initialLang?: LanguageMix;
  initialTab?: 'daily' | 'leaderboard' | 'kamusi';
  initialFriendCode?: string;
}


function EasinessMeter({
  easiness,
  lang,
}: {
  easiness: EasinessRatingInfo;
  lang: LanguageMix;
}) {
  const isSwahili = lang === 'swahili';
  const label = isSwahili ? easiness.labelSw : easiness.labelEn;
  const activeColor =
    easiness.score >= 4
      ? 'bg-leaf'
      : easiness.score === 3
      ? 'bg-gold'
      : 'bg-hot';

  return (
    <div
      className="inline-flex items-center gap-2 text-xs text-muted"
      title={isSwahili ? easiness.hintSw : easiness.hintEn}
    >
      <span className="flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`inline-block w-2 h-2.5 rounded-sm ${
              n <= easiness.score ? activeColor : 'bg-fg/15'
            }`}
          />
        ))}
      </span>
      <span className="font-mono-tabular font-semibold text-fg">
        {easiness.score}/5
      </span>
      <span>{label}</span>
    </div>
  );
}

function renderDailyCanvas({
  attempt,
  streak,
  bestStreak,
  playerName,
  languageMix,
}: {
  attempt: DailyAttemptResult;
  streak: number;
  bestStreak: number;
  playerName: string;
  languageMix: LanguageMix;
}): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isSw = languageMix === 'swahili';
  ctx.fillStyle = '#13110F';
  ctx.fillRect(0, 0, 1080, 1350);

  // Kitenge top & bottom bands
  ctx.fillStyle = '#E09F3E';
  ctx.fillRect(64, 68, 952, 10);
  ctx.fillStyle = '#2D936C';
  ctx.fillRect(64, 82, 476, 6);
  ctx.fillStyle = '#F26419';
  ctx.fillRect(540, 82, 476, 6);
  ctx.fillStyle = '#E09F3E';
  ctx.fillRect(64, 1272, 952, 10);

  ctx.fillStyle = '#E09F3E';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    isSw
      ? `TOUCH GRASS · CHANGAMOTO YA LEO #${attempt.challengeNumber}`
      : `TOUCH GRASS · DAILY CHALLENGE #${attempt.challengeNumber}`,
    64,
    152
  );

  ctx.fillStyle = '#F6F2EA';
  ctx.font = '800 66px "Bricolage Grotesque", sans-serif';
  ctx.fillText(`${attempt.correctCount}/${attempt.totalQuestions} · ${attempt.score} ${isSw ? 'alama' : 'pts'}`, 64, 238);

  ctx.fillStyle = '#A89F91';
  ctx.font = '500 28px "JetBrains Mono", monospace';
  ctx.fillText(`${attempt.dateKey} · ${playerName}`, 64, 294);

  // Streak strip
  ctx.fillStyle = '#201D1A';
  ctx.fillRect(64, 340, 952, 148);
  ctx.strokeStyle = 'rgba(224,159,62,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 340, 952, 148);

  ctx.fillStyle = '#A89F91';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(isSw ? 'MFULULIZO WA SASA' : 'CURRENT STREAK', 100, 392);
  ctx.fillText(isSw ? 'MFULULIZO BORA' : 'BEST STREAK', 440, 392);
  ctx.fillText('SHENG / TRIVIA', 740, 392);

  ctx.fillStyle = '#E09F3E';
  ctx.font = '800 44px "JetBrains Mono", monospace';
  ctx.fillText(`${streak}d`, 100, 452);
  ctx.fillStyle = '#2D936C';
  ctx.fillText(`${bestStreak}d`, 440, 452);
  ctx.fillStyle = '#F6F2EA';
  ctx.fillText(
    `${attempt.shengCorrect}/${attempt.shengTotal} · ${attempt.triviaCorrect}/${attempt.triviaTotal}`,
    740,
    452
  );

  // 6 Answer Tiles across center
  const tileSize = 132;
  const gap = 24;
  const startX = 64 + (952 - (tileSize * 6 + gap * 5)) / 2;
  attempt.answers.forEach((ans, idx) => {
    const x = startX + idx * (tileSize + gap);
    const y = 556;
    ctx.fillStyle = !ans.isCorrect
      ? '#C83E37'
      : ans.kind === 'sheng'
      ? '#2D936C'
      : '#E09F3E';
    ctx.fillRect(x, y, tileSize, tileSize);

    ctx.fillStyle = ans.isCorrect && ans.kind === 'trivia' ? '#13110F' : '#F6F2EA';
    ctx.textAlign = 'center';
    ctx.font = '800 32px "JetBrains Mono", monospace';
    ctx.fillText(`${ans.easinessScore}/5`, x + tileSize / 2, y + 66);
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(ans.kind === 'sheng' ? 'SHENG' : 'TRIVIA', x + tileSize / 2, y + 102);
  });
  ctx.textAlign = 'left';

  // Quip
  ctx.fillStyle = '#201D1A';
  ctx.fillRect(64, 758, 952, 180);
  ctx.fillStyle = '#2D936C';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(isSw ? 'KAULI YA LEO' : 'DAILY VERDICT', 100, 808);
  ctx.fillStyle = '#F6F2EA';
  ctx.font = 'italic 600 28px "Plus Jakarta Sans", sans-serif';
  const quip = getDailyQuip(attempt.correctCount, attempt.totalQuestions, streak, languageMix);
  const words = quip.split(' ');
  const line1: string[] = [];
  const line2: string[] = [];
  for (const w of words) {
    if (ctx.measureText([...line1, w].join(' ')).width < 880 && line2.length === 0) {
      line1.push(w);
    } else {
      line2.push(w);
    }
  }
  ctx.fillText(line1.join(' '), 100, 862);
  if (line2.length > 0) ctx.fillText(line2.join(' '), 100, 904);

  // Word list summary
  ctx.fillStyle = '#A89F91';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(isSw ? 'MANENO YA SHENG LEO' : 'TODAY’S SHENG WORDS', 64, 1006);
  const shengAnswers = attempt.answers.filter((a) => a.kind === 'sheng');
  shengAnswers.forEach((a, i) => {
    const y = 1062 + i * 52;
    ctx.fillStyle = a.isCorrect ? '#2D936C' : '#C83E37';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(a.isCorrect ? '✓' : '✕', 64, y);
    ctx.fillStyle = '#F6F2EA';
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(a.wordTag || 'Sheng', 114, y);
    ctx.fillStyle = '#A89F91';
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.fillText(`${a.easinessScore}/5 easiness`, 380, y);
  });

  ctx.fillStyle = '#A89F91';
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Play the Daily Solo Challenge · Touch Grass', 64, 1244);

  return canvas;
}

function buildBonusQuestionPool(): DailyQuestionItem[] {
  const raw = [...CURATED_DECK, ...PUB_NOSTALGIA_DECK, ...TWIST_DECK].filter(
    (item) =>
      item.format !== 'icebreaker' &&
      item.twistKind !== 'closest_guess' &&
      item.options &&
      item.options.length >= 2 &&
      item.swahiliOptions &&
      item.swahiliOptions.length === item.options.length
  );
  const shuffled = [...raw].sort(() => Math.random() - 0.5).slice(0, 6);
  return shuffled.map((prompt, idx) => {
    const baseCorrect = typeof prompt.correctIndex === 'number' ? prompt.correctIndex : 0;
    const indices = (prompt.options ?? []).map((_, i) => i);
    const optionOrder =
      prompt.twistKind === 'myth_fact' ? indices : [...indices].sort(() => Math.random() - 0.5);
    const easiness = getPromptEasiness(prompt);
    const isSheng = prompt.format === 'sheng_bluff';
    return {
      id: prompt.id,
      orderIndex: idx,
      kind: isSheng ? 'sheng' : 'trivia',
      formatLabel: FORMAT_META[prompt.format]?.label ?? prompt.format,
      wordTag: isSheng ? prompt.prompt.match(/"([^"]{2,24})"/)?.[1] : undefined,
      easiness,
      pointsWorth: pointsForEasiness(easiness.score),
      sourcePrompt: prompt,
      optionOrder,
      correctDisplayIndex: Math.max(0, optionOrder.indexOf(baseCorrect)),
      credit: prompt.credit,
    };
  });
}

export function DailyChallengeView({
  onExitHome,
  initialLang = 'english',
  initialTab = 'daily',
  initialFriendCode,
}: DailyChallengeViewProps) {
  const { activeUser, recordCompletedMatch } = useAuth();
  const [lang, setLang] = useState<LanguageMix>(normalizeLanguageMix(initialLang));
  const [activeTab, setActiveTab] = useState<'daily' | 'leaderboard' | 'kamusi'>(initialTab);

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const challengeNumber = useMemo(() => getChallengeNumber(todayKey), [todayKey]);
  const dailyQuestions = useMemo(() => buildDailyChallenge(todayKey), [todayKey]);

  const [storage, setStorage] = useState<DailyChallengeStorage>(() => loadDailyStorage());
  const savedToday = storage.history[todayKey] ?? null;

  // Gameplay state for today's run (or bonus practice run)
  const [isBonusPractice, setIsBonusPractice] = useState(false);
  const [bonusQuestions, setBonusQuestions] = useState<DailyQuestionItem[]>([]);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [runAnswers, setRunAnswers] = useState<DailyAnswerRecord[]>([]);
  const [runScore, setRunScore] = useState(0);
  const [runCombo, setRunCombo] = useState(0);
  const [bonusResult, setBonusResult] = useState<DailyAttemptResult | null>(null);

  // Share UI state
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  // Kamusi guide filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [easinessFilter, setEasinessFilter] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);
  const [hideMeanings, setHideMeanings] = useState(false);
  const [revealedWordIds, setRevealedWordIds] = useState<Record<string, boolean>>({});
  const [dailyRevealedTiles, setDailyRevealedTiles] = useState<number[]>([]);

  const isSwahili = lang === 'swahili';
  const effectiveStreak = getEffectiveStreak(storage, todayKey);
  const activeQuestions = isBonusPractice ? bonusQuestions : dailyQuestions;
  const activeAttempt = isBonusPractice ? bonusResult : savedToday;
  const currentQ = activeQuestions[questionIdx];

  const currentTileOrder = useMemo(() => {
    if (!currentQ?.sourcePrompt.tileReveal || !currentQ.sourcePrompt.nostalgiaArtId) return [];
    return buildTileRevealOrder(`daily-${todayKey}-${currentQ.id}`);
  }, [currentQ?.id, currentQ?.sourcePrompt.tileReveal, currentQ?.sourcePrompt.nostalgiaArtId, todayKey]);

  useEffect(() => {
    if (currentQ?.sourcePrompt.tileReveal && currentQ.sourcePrompt.nostalgiaArtId) {
      setDailyRevealedTiles(currentTileOrder.slice(0, TILE_REVEAL_INITIAL_OPEN));
    } else {
      setDailyRevealedTiles([]);
    }
  }, [currentQ?.id, currentQ?.sourcePrompt.tileReveal, currentQ?.sourcePrompt.nostalgiaArtId, currentTileOrder]);

  const allShengWords = useMemo(() => getShengDictionaryWords(), []);
  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allShengWords
      .filter((entry) => {
        if (easinessFilter !== 0 && entry.easiness.score !== easinessFilter) return false;
        if (!q) return true;
        return (
          entry.word.toLowerCase().includes(q) ||
          entry.meaningEn.toLowerCase().includes(q) ||
          entry.meaningSw.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.easiness.score - a.easiness.score || a.word.localeCompare(b.word));
  }, [allShengWords, easinessFilter, searchQuery]);

  const handleSelectOption = (idx: number) => {
    if (!currentQ || selectedIdx !== null || activeAttempt) return;
    soundFx.playTap();
    setSelectedIdx(idx);

    const isCorrect = idx === currentQ.correctDisplayIndex;
    const nextCombo = isCorrect ? runCombo + 1 : 0;
    const streakBonus = isCorrect && nextCombo >= 2 ? (nextCombo - 1) * 25 : 0;
    const tileBonus =
      isCorrect && currentQ.sourcePrompt.tileReveal && currentQ.sourcePrompt.nostalgiaArtId
        ? getTileRevealBonus(Math.max(0, TILE_REVEAL_TOTAL_TILES - dailyRevealedTiles.length), 1)
        : 0;
    const earned = isCorrect ? currentQ.pointsWorth + streakBonus + tileBonus : 0;
    if (currentQ.sourcePrompt.tileReveal && currentQ.sourcePrompt.nostalgiaArtId) {
      setDailyRevealedTiles(Array.from({ length: TILE_REVEAL_TOTAL_TILES }, (_, i) => i));
    }

    if (isCorrect) {
      soundFx.playCorrect();
    } else {
      soundFx.playWrong();
    }

    setRunCombo(nextCombo);
    setRunScore((prev) => prev + earned);
    setRunAnswers((prev) => [
      ...prev,
      {
        questionId: currentQ.id,
        kind: currentQ.kind,
        wordTag: currentQ.wordTag,
        easinessScore: currentQ.easiness.score,
        selectedIndex: idx,
        correctIndex: currentQ.correctDisplayIndex,
        isCorrect,
        pointsEarned: earned,
      },
    ]);
  };

  const handleAdvanceQuestion = () => {
    if (selectedIdx === null) return;
    if (questionIdx + 1 < activeQuestions.length) {
      soundFx.playTransition();
      setSelectedIdx(null);
      setQuestionIdx((prev) => prev + 1);
      return;
    }

    // Complete run
    const shengRecords = runAnswers.filter((a) => a.kind === 'sheng');
    const triviaRecords = runAnswers.filter((a) => a.kind === 'trivia');
    const completed: DailyAttemptResult = {
      dateKey: todayKey,
      challengeNumber,
      completedAt: Date.now(),
      score: runScore,
      correctCount: runAnswers.filter((a) => a.isCorrect).length,
      totalQuestions: activeQuestions.length,
      shengCorrect: shengRecords.filter((a) => a.isCorrect).length,
      shengTotal: shengRecords.length,
      triviaCorrect: triviaRecords.filter((a) => a.isCorrect).length,
      triviaTotal: triviaRecords.length,
      answers: runAnswers,
    };

    soundFx.playVictory();

    if (isBonusPractice) {
      setBonusResult(completed);
    } else {
      const updated = applyCompletedDailyAttempt(storage, completed);
      saveDailyStorage(updated);
      setStorage(updated);
    }

    void recordCompletedMatch({
      mode: 'daily_solo',
      packId: 'sheng_street',
      packTitle: isBonusPractice ? 'Daily Solo (Practice)' : 'Daily Sheng & Trivia',
      locale: lang === 'swahili' ? 'sw-KE' : 'en',
      score: completed.score,
      rank: 1,
      playerCount: 1,
      correctCount: completed.correctCount,
      answeredCount: completed.totalQuestions,
      isWin: completed.correctCount >= Math.ceil(completed.totalQuestions * 0.6),
      durationSeconds: 0,
    });
  };

  // Keyboard support (Enter/Space to advance after answering)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeTab !== 'daily' || activeAttempt || selectedIdx === null) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvanceQuestion();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleStartBonusPractice = () => {
    const pool = buildBonusQuestionPool();
    setBonusQuestions(pool);
    setBonusResult(null);
    setIsBonusPractice(true);
    setQuestionIdx(0);
    setSelectedIdx(null);
    setRunAnswers([]);
    setRunScore(0);
    setRunCombo(0);
    soundFx.playTransition();
  };

  const handleExitBonusToDaily = () => {
    setIsBonusPractice(false);
    setBonusResult(null);
    setQuestionIdx(0);
    setSelectedIdx(null);
    setRunAnswers([]);
    setRunScore(0);
    setRunCombo(0);
  };

  const shareOrigin = typeof window !== 'undefined' ? `${window.location.origin}/?daily=1` : undefined;
  const shareText = activeAttempt
    ? formatDailyShareText({
        attempt: activeAttempt,
        streak: effectiveStreak,
        bestStreak: storage.bestStreak,
        languageMix: lang,
        shareUrl: shareOrigin,
      })
    : '';

  const handleCopyShare = async () => {
    if (!shareText) return;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setShareNote(null);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setShareNote(
        isSwahili
          ? 'Imeshindwa kunakili—tumia kitufe cha WhatsApp.'
          : 'Could not copy automatically—use the WhatsApp button.'
      );
    }
  };

  const handleSaveCardPng = () => {
    if (!activeAttempt) return;
    const canvas = renderDailyCanvas({
      attempt: activeAttempt,
      streak: effectiveStreak,
      bestStreak: storage.bestStreak,
      playerName: activeUser?.displayName || 'Solo Player',
      languageMix: lang,
    });
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `touch-grass-daily-${activeAttempt.dateKey}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="min-h-screen bg-ground text-fg flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-4 border-b border-fg/10">
        <button
          type="button"
          onClick={onExitHome}
          className="flex items-center gap-3 text-sm font-semibold text-muted hover:text-fg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4 text-accent" />
          <BrandLogo size="sm" />
        </button>

        <nav
          aria-label="Daily Solo Navigation"
          className="flex items-center gap-1 p-1 bg-panel rounded-xl"
        >
          <button
            type="button"
            onClick={() => setActiveTab('daily')}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'daily'
                ? 'bg-gold text-ink'
                : 'text-muted hover:text-fg'
            }`}
          >
            {isSwahili ? 'Changamoto' : 'Daily Challenge'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'leaderboard'
                ? 'bg-gold text-ink'
                : 'text-muted hover:text-fg'
            }`}
          >
            {isSwahili ? 'Orodha' : 'Leaderboard'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kamusi')}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'kamusi'
                ? 'bg-gold text-ink'
                : 'text-muted hover:text-fg'
            }`}
          >
            {isSwahili
              ? `Maneno ya mtaani (${allShengWords.length})`
              : `Slang words (${allShengWords.length})`}
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'english' ? 'swahili' : 'english'))}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-panel text-xs font-semibold text-fg hover:border-accent/60 transition-colors whitespace-nowrap shrink-0"
          >
            {lang === 'english' ? 'English · Switch Swahili' : 'Kiswahili · Switch English'}
          </button>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-6 py-8 sm:py-10 flex-1 space-y-8">
        {/* Top Streak & Player Bar */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-fg/10">
          <div className="space-y-1">
            <p className="text-xs font-medium text-accent">
              {isSwahili
                ? `Mfululizo wa Kila Siku · Toleo #${challengeNumber} · ${todayKey}`
                : `Daily Solo Edition #${challengeNumber} · ${todayKey}`}
            </p>
            <h1 className="text-2xl sm:text-3xl font-display text-fg">
              {activeTab === 'leaderboard'
                ? isSwahili
                  ? 'Orodha ya Kila Siku · Kenya na Diaspora'
                  : 'Global Daily Streak Leaderboard'
                : activeTab === 'kamusi'
                ? isSwahili
                  ? 'Maneno ya mtaani na yanavyojulikana'
                  : 'Slang words and how well-known they are'
                : isBonusPractice
                ? isSwahili
                  ? 'Mazoezi ya Ziada ya Sheng na Maarifa'
                  : 'Bonus Solo Practice Run'
                : isSwahili
                ? 'Sheng na Maarifa ya Kenya ya Leo'
                : 'Today’s Solo Sheng & Trivia Challenge'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm">
            {activeUser && (
              <div className="flex items-center gap-2 pr-2 border-r border-fg/10">
                <AvatarMark avatarId={activeUser.avatarId} size={28} />
                <span className="font-semibold text-fg max-w-[120px] truncate">
                  {activeUser.displayName}
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5" title="Consecutive days played">
              <Flame className="w-4 h-4 text-hot" />
              <span className="font-mono-tabular font-bold text-fg">
                {effectiveStreak}
              </span>
              <span className="text-xs text-muted">
                {isSwahili ? 'Siku Mfululizo' : 'Day Streak'}
              </span>
            </div>

            <span className="text-fg/20" aria-hidden="true">·</span>

            <div className="flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-accent" />
              <span className="font-mono-tabular font-bold text-fg">
                {storage.bestStreak}
              </span>
              <span className="text-xs text-muted">
                {isSwahili ? 'Rekodi Bora' : 'Best'}
              </span>
            </div>

            <span className="text-fg/20" aria-hidden="true">·</span>

            <div className="flex items-center gap-1.5">
              <span className="font-mono-tabular font-bold text-good">
                {storage.totalDaysPlayed}
              </span>
              <span className="text-xs text-muted">
                {isSwahili ? 'Imechezwa' : 'Played'}
              </span>
            </div>
          </div>
        </section>

        {activeTab === 'daily' ? (
          activeAttempt ? (
            /* COMPLETED DAILY / BONUS RESULTS VIEW */
            <section className="space-y-8">
              <div
                className={`bg-panel border rounded-2xl p-6 sm:p-8 space-y-6 ${
                  activeAttempt.correctCount === activeAttempt.totalQuestions
                    ? 'border-accent/60 winner-golden-aura'
                    : 'border-fg/15'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-ground border border-accent/40 flex items-center justify-center shrink-0 ${
                        activeAttempt.correctCount === activeAttempt.totalQuestions
                          ? ''
                          : ''
                      }`}
                    >
                      <Crown className="w-7 h-7 text-accent" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-good">
                        {isBonusPractice
                          ? isSwahili
                            ? 'Mazoezi Yamekamilika'
                            : 'Bonus Practice Complete'
                          : isSwahili
                          ? `Matokeo Rasmi ya Leo #${activeAttempt.challengeNumber}`
                          : `Official Daily Results #${activeAttempt.challengeNumber}`}
                      </p>
                      <h2 className="text-3xl sm:text-4xl font-display font-mono-tabular text-fg">
                        {activeAttempt.correctCount}/{activeAttempt.totalQuestions}{' '}
                        <span className="text-xl sm:text-2xl text-accent font-bold">
                          ({activeAttempt.score.toLocaleString()} {isSwahili ? 'alama' : 'pts'})
                        </span>
                      </h2>
                      <p className="text-sm italic text-muted">
                        “
                        {getDailyQuip(
                          activeAttempt.correctCount,
                          activeAttempt.totalQuestions,
                          effectiveStreak,
                          lang
                        )}
                        ”
                      </p>
                    </div>
                  </div>

                  {/* Emoji Result Grid */}
                  <div className="bg-ground border border-fg/10 rounded-xl p-4 space-y-2 shrink-0">
                    <div className="text-2xl tracking-wider text-center" aria-label="Result grid">
                      {buildDailyEmojiGrid(activeAttempt.answers)}
                    </div>
                    <div className="text-xs font-mono-tabular text-muted text-center">
                      Sheng {activeAttempt.shengCorrect}/{activeAttempt.shengTotal} ·{' '}
                      {isSwahili ? 'Maarifa' : 'Trivia'} {activeAttempt.triviaCorrect}/
                      {activeAttempt.triviaTotal}
                    </div>
                  </div>
                </div>

                {/* Share Actions */}
                <div className="pt-4 border-t border-fg/10 flex flex-wrap items-center gap-3">
                  <a
                    href={buildDailyWhatsAppHref(shareText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-leaf text-paper font-semibold text-sm flex items-center gap-2 hover:bg-leaf-hi transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {isSwahili ? 'Shiriki WhatsApp' : 'Share to WhatsApp'}
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyShare}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-ground border border-fg/15 text-sm font-semibold text-fg hover:border-accent/60 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-good" />
                        {isSwahili ? 'Imenakiliwa!' : 'Copied Grid!'}
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-accent" />
                        {isSwahili ? 'Nakili Matokeo' : 'Copy Emoji Grid'}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveCardPng}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-ground border border-fg/15 text-sm font-semibold text-fg hover:border-accent/60 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4 text-accent" />
                    {isSwahili ? 'Pakua Kadi PNG' : 'Save Card PNG'}
                  </button>

                  <button
                    type="button"
                    onClick={handleStartBonusPractice}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-gold text-ink font-semibold text-sm hover:bg-gold-hi transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {isSwahili ? 'Cheza Mazoezi ya Ziada' : 'Play Bonus Practice'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('leaderboard')}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-ground border border-accent/50 text-sm font-semibold text-accent hover:bg-pick transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Trophy className="w-4 h-4" />
                    {isSwahili ? 'Tuma Kwenye Orodha' : 'Post to Global Leaderboard'}
                  </button>

                  {isBonusPractice && savedToday && (
                    <button
                      type="button"
                      onClick={handleExitBonusToDaily}
                      className="min-h-[46px] px-4 py-2.5 rounded-xl bg-ground border border-fg/15 text-sm font-semibold text-muted hover:text-fg transition-colors whitespace-nowrap shrink-0"
                    >
                      {isSwahili ? 'Rudi kwa Matokeo ya Leo' : 'Back to Official Daily'}
                    </button>
                  )}
                </div>

                {shareNote && <p className="text-xs text-accent">{shareNote}</p>}
              </div>

              {/* Question-by-question breakdown with Easiness Rating */}
              <div className="space-y-3">
                <h3 className="text-base font-display text-fg">
                  {isSwahili
                    ? 'Uhakiki wa Maswali na Viwango vya Urahisi'
                    : 'Round Breakdown & Easiness Ratings'}
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  {activeQuestions.map((q, idx) => {
                    const ans = activeAttempt.answers[idx];
                    const loc = getLocalizedDailyQuestion(q, lang);
                    const isRight = ans?.isCorrect;
                    return (
                      <div
                        key={q.id}
                        className="bg-panel rounded-2xl p-5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs text-muted">
                            {String(idx + 1).padStart(2, '0')}.{' '}
                            {q.wordTag ? `Sheng: ${q.wordTag}` : q.formatLabel}
                          </span>
                          <span
                            className={`text-xs font-mono-tabular font-semibold ${
                              isRight ? 'text-good' : 'text-bad'
                            }`}
                          >
                            {isRight
                              ? `${isSwahili ? 'Sahihi' : 'Correct'} · +${ans?.pointsEarned ?? 0}`
                              : isSwahili
                              ? 'Ulikosa'
                              : 'Missed'}
                          </span>
                        </div>

                        {q.sourcePrompt.nostalgiaArtId && (
                          <div className="w-40 max-w-full">
                            <PubNostalgiaMedia
                              artId={q.sourcePrompt.nostalgiaArtId}
                              languageMix={lang}
                              compact
                            />
                          </div>
                        )}

                        <p className="text-sm font-semibold text-fg leading-snug">
                          {loc.prompt}
                        </p>

                        <p className="text-sm text-accent font-semibold">
                          {isSwahili ? 'Jibu: ' : 'Answer: '}
                          {loc.answer}
                        </p>

                        <p className="text-xs text-muted leading-relaxed">{loc.culturalNote}</p>

                        <div className="pt-2 border-t border-fg/10 flex items-center justify-between gap-2">
                          <EasinessMeter easiness={q.easiness} lang={lang} />
                          {q.credit?.includes(' · ') && (
                            <span className="text-[11px] text-muted truncate">{q.credit}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          ) : currentQ ? (
            /* ACTIVE SOLO QUESTION GAMEPLAY */
            <section className="space-y-6">
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>
                    {isSwahili
                      ? `Swali ${questionIdx + 1} kati ya ${activeQuestions.length}`
                      : `Question ${questionIdx + 1} of ${activeQuestions.length}`}
                    {' · '}
                    <span className="text-fg font-semibold">
                      {currentQ.wordTag ? `Sheng: ${currentQ.wordTag}` : currentQ.formatLabel}
                    </span>
                  </span>
                  <span className="font-mono-tabular text-accent font-semibold">
                    {isSwahili ? 'Alama:' : 'Score:'} {runScore.toLocaleString()}
                    {runCombo >= 2
                      ? ` · ${runCombo}x ${isSwahili ? 'Mfululizo' : 'Combo'}`
                      : ''}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
                  {activeQuestions.map((q, idx) => {
                    const ans = runAnswers[idx];
                    const barColor = ans
                      ? ans.isCorrect
                        ? 'bg-leaf'
                        : 'bg-tomato'
                      : idx === questionIdx
                      ? 'bg-gold'
                      : 'bg-fg/10';
                    return <div key={q.id} className={`h-2 rounded-full ${barColor}`} />;
                  })}
                </div>
              </div>

              {/* Active Question Card */}
              {(() => {
                const loc = getLocalizedDailyQuestion(currentQ, lang);
                const answered = selectedIdx !== null;
                const gotCorrect = selectedIdx === currentQ.correctDisplayIndex;

                return (
                  <div className="bg-panel rounded-2xl p-6 sm:p-8 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <EasinessMeter easiness={currentQ.easiness} lang={lang} />
                      <div className="text-xs font-mono-tabular text-muted">
                        {isSwahili ? 'Thamani' : 'Worth'}{' '}
                        <span className="text-fg font-semibold">
                          +{currentQ.pointsWorth} pts
                        </span>
                        {currentQ.credit?.includes(' · ') ? ` · ${currentQ.credit}` : ''}
                      </div>
                    </div>

                    {currentQ.sourcePrompt.nostalgiaArtId && (
                      <div className="w-full max-w-md">
                        {currentQ.sourcePrompt.tileReveal ? (
                          <TileRevealBoard
                            artId={currentQ.sourcePrompt.nostalgiaArtId}
                            revealedIndices={dailyRevealedTiles}
                            revealAll={answered}
                            languageMix={lang}
                            interactive={!answered}
                            onRevealTile={(tileIndex) =>
                              setDailyRevealedTiles((prev) =>
                                prev.includes(tileIndex) ? prev : [...prev, tileIndex]
                              )
                            }
                            onRevealNext={() =>
                              setDailyRevealedTiles((prev) => {
                                const next = currentTileOrder.find((idx) => !prev.includes(idx));
                                return typeof next === 'number' ? [...prev, next] : prev;
                              })
                            }
                          />
                        ) : (
                          <PubNostalgiaMedia
                            artId={currentQ.sourcePrompt.nostalgiaArtId}
                            languageMix={lang}
                          />
                        )}
                      </div>
                    )}

                    <h2 className="text-2xl sm:text-3xl font-question text-fg leading-snug text-balance">
                      {loc.prompt}
                    </h2>

                    <div className="grid sm:grid-cols-2 gap-3">
                      {loc.options.map((optionText, idx) => {
                        const isThisCorrect = idx === currentQ.correctDisplayIndex;
                        const isThisPicked = idx === selectedIdx;

                        let borderClass = 'bg-ground border-transparent hover:border-accent';
                        if (answered) {
                          if (isThisCorrect) {
                            borderClass = 'bg-leaf/20 border-good';
                          } else if (isThisPicked) {
                            borderClass = 'bg-tomato/20 border-bad';
                          } else {
                            borderClass = 'bg-ground/60 border-fg/10 opacity-55';
                          }
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={answered}
                            onClick={() => handleSelectOption(idx)}
                            className={`min-h-[64px] py-2.5 pl-2.5 pr-4 rounded-xl border-2 text-left transition-colors flex items-center gap-3.5 ${borderClass}`}
                          >
                            <LetterTop index={idx} size={42} />
                            <span className="text-sm sm:text-base font-medium text-fg flex-1">
                              {optionText}
                            </span>
                            {answered && isThisCorrect && (
                              <span className="text-xs font-semibold text-good shrink-0">
                                {isSwahili ? 'Sahihi' : 'Correct'}
                              </span>
                            )}
                            {answered && isThisPicked && !isThisCorrect && (
                              <span className="text-xs font-semibold text-bad shrink-0">
                                {isSwahili ? 'Kosa' : 'Missed'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {answered && (
                      <div className="pt-5 border-t border-fg/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5 max-w-2xl">
                          <p
                            className={`text-sm font-bold ${
                              gotCorrect ? 'text-good' : 'text-bad'
                            }`}
                          >
                            {gotCorrect
                              ? isSwahili
                                ? 'Sawa kabisa! Umepata.'
                                : 'Spot on!'
                              : isSwahili
                              ? `Jibu sahihi ni: ${loc.answer}`
                              : `Correct answer: ${loc.answer}`}
                          </p>
                          <p className="text-sm text-muted leading-relaxed">
                            {loc.culturalNote}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleAdvanceQuestion}
                          className="min-h-[48px] px-5 py-3 rounded-xl bg-gold text-ink font-semibold text-sm flex items-center justify-center gap-2 hover:bg-gold-hi transition-colors whitespace-nowrap shrink-0"
                        >
                          {questionIdx + 1 < activeQuestions.length
                            ? isSwahili
                              ? 'Swali Linalofuata'
                              : 'Next Question'
                            : isSwahili
                            ? 'Ona Matokeo ya Leo'
                            : 'See Final Results'}
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </section>
          ) : null
        ) : activeTab === 'leaderboard' ? (
          <DailyLeaderboardPanel
            lang={lang}
            todayKey={todayKey}
            currentStreak={effectiveStreak}
            bestStreak={storage.bestStreak}
            totalDaysPlayed={storage.totalDaysPlayed}
            savedToday={savedToday}
            defaultDisplayName={activeUser?.displayName || ''}
            defaultAvatarId={activeUser?.avatarId || 'simba'}
            initialFriendCode={initialFriendCode}
            onPlayTodayDaily={() => {
              handleExitBonusToDaily();
              setActiveTab('daily');
            }}
          />
        ) : (
          /* TAB 3: SHENG KAMUSI & EASINESS RATINGS BROWSER (ALL RATED WORDS) */
          <section className="space-y-6">
            {/* Search & Easiness Filters */}
            <div className="bg-panel rounded-2xl p-5 space-y-4">
              <div className="grid md:grid-cols-12 gap-3 items-center">
                <div className="md:col-span-9 relative">
                  <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isSwahili
                        ? 'Tafuta neno la Sheng au maana...'
                        : 'Search Sheng word or meaning...'
                    }
                    className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-ground border border-fg/15 text-sm text-fg placeholder:text-muted/50 focus:outline-none focus:border-accent"
                  />
                </div>

                <div className="md:col-span-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setHideMeanings((prev) => !prev);
                      setRevealedWordIds({});
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-ground border border-fg/15 text-xs font-semibold text-fg hover:border-accent/60 flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    {hideMeanings ? (
                      <>
                        <Eye className="w-4 h-4 text-good" />
                        {isSwahili ? 'Onyesha Maana Zote' : 'Show All Meanings'}
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-4 h-4 text-accent" />
                        {isSwahili ? 'Fanya Jaribio la Kujipima' : 'Quiz Mode: Hide Meanings'}
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Easiness Level Filter Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-fg/10">
                <span className="text-xs text-muted mr-2">
                  {isSwahili ? 'Urahisi wa Kupata:' : 'Easiness to get right:'}
                </span>
                <button
                  type="button"
                  onClick={() => setEasinessFilter(0)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    easinessFilter === 0
                      ? 'bg-gold text-ink'
                      : 'bg-ground text-muted hover:text-fg'
                  }`}
                >
                  {isSwahili ? `Zote (${allShengWords.length})` : `All (${allShengWords.length})`}
                </button>
                {([5, 4, 3, 2, 1] as const).map((score) => {
                  const meta = EASINESS_RATING_META[score];
                  const count = allShengWords.filter((w) => w.easiness.score === score).length;
                  return (
                    <button
                      key={score}
                      type="button"
                      onClick={() => setEasinessFilter(score)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        easinessFilter === score
                          ? 'bg-gold text-ink'
                          : 'bg-ground text-muted hover:text-fg'
                      }`}
                    >
                      {score}/5 {isSwahili ? meta.labelSw : meta.labelEn} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Word Cards Grid */}
            {filteredWords.length === 0 ? (
              <div className="bg-panel rounded-2xl p-8 text-center text-sm text-muted">
                {isSwahili
                  ? 'Hakuna neno la Sheng linalolingana na kichujio chako.'
                  : 'No Sheng words matched your current filter.'}
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {filteredWords.map((entry) => {
                  const isHidden = hideMeanings && !revealedWordIds[entry.id];
                  return (
                    <div
                      key={entry.id}
                      className="bg-panel rounded-2xl p-5 space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-xl font-display text-fg">
                            {entry.word}
                          </h3>
                          <EasinessMeter easiness={entry.easiness} lang={lang} />
                        </div>

                        {isHidden ? (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedWordIds((prev) => ({ ...prev, [entry.id]: true }))
                            }
                            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-ground border border-accent/40 text-xs font-semibold text-accent hover:bg-pick transition-colors"
                          >
                            {isSwahili ? 'Bonyeza kuona maana halisi' : 'Tap to reveal meaning'}
                          </button>
                        ) : (
                          <>
                            <p className="text-sm font-semibold text-accent">
                              {isSwahili ? entry.meaningSw : entry.meaningEn}
                            </p>
                            <p className="text-xs text-muted leading-relaxed">
                              {isSwahili ? entry.noteSw : entry.noteEn}
                            </p>
                          </>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-fg/10 flex items-center justify-end text-[11px] text-muted">
                        <span className="font-mono-tabular">
                          +{pointsForEasiness(entry.easiness.score)} pts
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
