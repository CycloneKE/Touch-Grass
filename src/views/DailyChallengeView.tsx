import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Crown,
  Download,
  Flame,
  MessageCircle,
  RotateCcw,
  Trophy,
} from '../components/icons';
import { AvatarMark } from '../components/AvatarMark';
import { BrandLogo } from '../components/BrandMark';
import { NewTitles } from '../components/NewTitles';
import { InstallCard } from '../components/PWAInstallButton';
import { DayCompared, WeeklyBoardPanel } from '../components/WeeklyBoardPanel';
import { ReferencePhoto } from '../components/art/ReferencePhoto';
import { useAuth } from '../lib/authContext';
import {
  answersFor,
  applyCompletedDailyAttempt,
  buildDailyEmojiGrid,
  buildDailyWhatsAppHref,
  fetchDailyTurn,
  formatDailyShareText,
  getChallengeNumber,
  getDailyQuip,
  getEffectiveStreak,
  getQuizDay,
  isStreakForgiven,
  QUIZ_REFUSED,
  loadDailyRun,
  loadDailyStorage,
  saveDailyRun,
  saveDailyStorage,
  type DailyAttemptResult,
  type DailyChallengeStorage,
} from '../lib/dailyChallenge';
import { renderDailyCard } from '../lib/dailyCard';
import { soundFx } from '../lib/soundFx';
import { useMood } from '../lib/mood';
import { useWeeklyBoard } from '../lib/weeklyBoard';
import { getQuestions, noQuestionsMessage } from '../lib/questions';
import { recordTopicAnswer } from '../lib/topicTitles';
import { useRememberShown } from '../lib/recentPrompts';
import { toDailyQuestion, type DailyQuestion, type DailyTurn } from '../shared/daily';
import { EASINESS_RATING_META, type EasinessRatingInfo } from '../shared/promptText';
import { normalizeLanguageMix, type LanguageMix } from '../shared/types';

interface DailyChallengeViewProps {
  onExitHome: () => void;
  initialLang?: LanguageMix;
  initialTab?: 'daily' | 'leaderboard';
}


/** Bars and a number that rise with difficulty, like the points do. */
function DifficultyMeter({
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
              n <= easiness.difficulty ? activeColor : 'bg-fg/15'
            }`}
          />
        ))}
      </span>
      <span className="font-mono-tabular font-semibold text-fg">
        {isSwahili ? 'Ugumu' : 'Difficulty'} {easiness.difficulty}/5
      </span>
      <span>{label}</span>
    </div>
  );
}

/** A question and, once it is answered, its answer, in one language. */
function wordsOf(q: DailyQuestion, lang: LanguageMix) {
  const key = lang === 'swahili' ? 'sw' : 'en';
  return {
    prompt: q.text[key],
    options: q.options[key],
    answer: q.reveal?.answer[key] ?? '',
    culturalNote: q.reveal?.note[key] ?? '',
  };
}

/** Practice is not the same for everyone, so it skips what this device has shown lately. */
async function buildBonusQuestions(): Promise<DailyQuestion[]> {
  const prompts = await getQuestions({ game: 'practice' });
  return prompts.map((prompt) => {
    const indices = (prompt.options ?? []).map((_, i) => i);
    const order = prompt.twistKind === 'myth_fact' ? indices : [...indices].sort(() => Math.random() - 0.5);
    return toDailyQuestion(prompt, order, true);
  });
}

export function DailyChallengeView({
  onExitHome,
  initialLang = 'english',
  initialTab = 'daily',
}: DailyChallengeViewProps) {
  useMood('think');
  const { activeUser, recordCompletedMatch } = useAuth();
  const [lang, setLang] = useState<LanguageMix>(normalizeLanguageMix(initialLang));
  const [activeTab, setActiveTab] = useState<'daily' | 'leaderboard'>(initialTab);

  const [todayKey, setTodayKey] = useState(getQuizDay);
  const challengeNumber = useMemo(() => getChallengeNumber(todayKey), [todayKey]);

  const [storage, setStorage] = useState<DailyChallengeStorage>(() => loadDailyStorage());
  const savedToday = storage.history[todayKey] ?? null;
  const weekly = useWeeklyBoard(storage.history, todayKey);

  // Today's quiz comes from the server one question at a time, and each answer after the choice.
  const [turn, setTurn] = useState<DailyTurn | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [checking, setChecking] = useState(false);
  /** The choices made so far, in today's run or in practice. */
  const [picks, setPicks] = useState<number[]>([]);
  const [questionIdx, setQuestionIdx] = useState(0);
  const dailyQuestions = useMemo(() => (turn ? [...turn.answered, ...(turn.next ? [turn.next] : [])] : []), [turn]);

  const [isBonusPractice, setIsBonusPractice] = useState(false);
  const [bonusQuestions, setBonusQuestions] = useState<DailyQuestion[]>([]);
  const [bonusResult, setBonusResult] = useState<DailyAttemptResult | null>(null);

  // Share UI state
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const isSwahili = lang === 'swahili';
  const effectiveStreak = getEffectiveStreak(storage, todayKey);
  const activeQuestions = isBonusPractice ? bonusQuestions : dailyQuestions;
  const activeAttempt = isBonusPractice ? bonusResult : savedToday;
  const totalQuestions = isBonusPractice ? bonusQuestions.length : turn?.total ?? 0;
  const currentQ = activeQuestions[questionIdx];
  const selectedIdx = currentQ ? picks[questionIdx] ?? null : null;
  const runAnswers = useMemo(() => answersFor(activeQuestions, picks), [activeQuestions, picks]);
  const runScore = runAnswers.reduce((sum, a) => sum + a.pointsEarned, 0);
  const runCombo = runAnswers.length - 1 - runAnswers.map((a) => a.isCorrect).lastIndexOf(false);
  useRememberShown(activeTab === 'daily' && !activeAttempt ? currentQ?.id : null);
  // An app update can change today's questions after someone has played. Their score stays, but
  // the list of answers would then describe questions they never saw.
  const canReviewAnswers = Boolean(
    activeAttempt &&
      activeQuestions.length === activeAttempt.answers.length &&
      activeQuestions.every((q, i) => q.reveal && activeAttempt.answers[i].questionId === q.id)
  );

  /** Opens today's quiz where the player left it, or their answers if they have finished. */
  const openToday = useCallback(() => {
    const done = loadDailyStorage().history[todayKey];
    let made = done ? done.answers.map((a) => a.selectedIndex) : loadDailyRun(todayKey);
    setLoadFailed(false);
    fetchDailyTurn(todayKey, made)
      // The questions may have changed since the choices were made. Then the run starts again.
      .catch((err: Error) => {
        if (done || made.length === 0 || err.message !== QUIZ_REFUSED) throw err;
        made = [];
        return fetchDailyTurn(todayKey, made);
      })
      .then((next) => {
        setTurn(next);
        if (done) return;
        setPicks(made);
        setQuestionIdx(Math.min(made.length, next.total - 1));
      })
      .catch(() => setLoadFailed(true));
  }, [todayKey]);
  useEffect(openToday, [openToday]);

  const handleSelectOption = async (idx: number) => {
    if (!currentQ || selectedIdx !== null || checking || activeAttempt) return;
    soundFx.playTap();
    const made = [...picks, idx];
    let answered: DailyQuestion | undefined = currentQ;
    if (!isBonusPractice) {
      setChecking(true);
      setLoadFailed(false);
      try {
        const next = await fetchDailyTurn(todayKey, made);
        answered = next.answered[questionIdx];
        saveDailyRun(todayKey, made);
        setTurn(next);
      } catch {
        setLoadFailed(true);
        return;
      } finally {
        setChecking(false);
      }
    }
    setPicks(made);

    const isCorrect = idx === answered.reveal?.correct;
    if (isCorrect) soundFx.playCorrect();
    else soundFx.playWrong();
    if (answered.topic) recordTopicAnswer({ topic: answered.topic, questionId: answered.id, right: isCorrect });
  };

  const handleAdvanceQuestion = () => {
    if (selectedIdx === null) return;
    if (questionIdx + 1 < totalQuestions) {
      soundFx.playTransition();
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
      totalQuestions,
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

  // An installed game can stay open overnight, so coming back to it moves on to the new day's
  // questions, unless a run is under way.
  const midRun = !activeAttempt && (isBonusPractice || checking || picks.length > 0);
  useEffect(() => {
    if (midRun) return;
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || getQuizDay() === todayKey) return;
      setIsBonusPractice(false);
      setBonusResult(null);
      setQuestionIdx(0);
      setPicks([]);
      setTurn(null);
      setTodayKey(getQuizDay());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [midRun, todayKey]);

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

  const handleStartBonusPractice = async () => {
    setShareNote(null);
    try {
      setBonusQuestions(await buildBonusQuestions());
    } catch {
      setShareNote(noQuestionsMessage(isSwahili));
      return;
    }
    setBonusResult(null);
    setIsBonusPractice(true);
    setQuestionIdx(0);
    setPicks([]);
    soundFx.playTransition();
  };

  const handleExitBonusToDaily = () => {
    setIsBonusPractice(false);
    setBonusResult(null);
    setPicks([]);
    openToday();
  };

  const shareOrigin = typeof window !== 'undefined' ? `${window.location.origin}/daily` : undefined;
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

  const handleSaveCardPng = async () => {
    if (!activeAttempt) return;
    const canvas = await renderDailyCard({
      attempt: activeAttempt,
      streak: effectiveStreak,
      playerName: activeUser?.displayName,
      languageMix: lang,
    });
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `touch-grass-daily-${activeAttempt.dateKey}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="min-h-screen text-fg flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="screen-head max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 sm:px-6 py-2 sm:py-4">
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
            {isSwahili ? 'Orodha ya wiki' : 'Weekly board'}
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

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-10 flex-1 space-y-4 sm:space-y-8">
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
                  ? 'Orodha ya wiki hii'
                  : 'This week’s board'
                : isBonusPractice
                ? isSwahili
                  ? 'Mazoezi ya Ziada ya Sheng na Maarifa'
                  : 'Bonus Solo Practice Run'
                : isSwahili
                ? 'Maswali ya Kenya ya leo'
                : 'Today’s Kenya quiz'}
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

            <div className="flex items-center gap-1.5" title={isSwahili ? 'Siku ulizocheza bila kukosa mbili mfululizo' : 'Days played without missing two in a row'}>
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

        {activeTab === 'daily' && !isBonusPractice && effectiveStreak > 0 && (savedToday || isStreakForgiven(storage, todayKey)) && (
          <p className="text-base text-soft">
            {savedToday
              ? isSwahili
                ? 'Ukikosa siku moja, mfululizo wako unabaki. Unaanza upya ukikosa siku mbili mfululizo.'
                : 'Your streak survives a missed day. It only starts again after two in a row.'
              : isSwahili
              ? `Hukucheza jana, na ni sawa. Mfululizo wako wa ${effectiveStreak} unaendelea ukicheza leo.`
              : `You missed yesterday, and that is fine. Your streak of ${effectiveStreak} carries on when you play today.`}
          </p>
        )}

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
                      className={`w-14 h-14 rounded-2xl bg-well border border-accent/40 flex items-center justify-center shrink-0 ${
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
                  <div className="bg-well border border-fg/10 rounded-xl p-4 space-y-2 shrink-0">
                    <div
                      className={`text-2xl tracking-wider text-center mx-auto ${activeAttempt.totalQuestions > 6 ? 'max-w-[11rem]' : ''}`}
                      aria-label="Result grid"
                    >
                      {buildDailyEmojiGrid(activeAttempt.answers)}
                    </div>
                    {activeAttempt.shengTotal > 0 && <div className="text-xs font-mono-tabular text-muted text-center">
                      Sheng {activeAttempt.shengCorrect}/{activeAttempt.shengTotal} ·{' '}
                      {isSwahili ? 'Maarifa' : 'Trivia'} {activeAttempt.triviaCorrect}/
                      {activeAttempt.triviaTotal}
                    </div>}
                  </div>
                </div>

                {/* Share Actions */}
                <div className="pt-4 border-t border-fg/10 flex flex-wrap items-center gap-3">
                  <a
                    href={buildDailyWhatsAppHref(shareText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-leaf text-paper font-semibold text-sm flex items-center gap-2 hover:bg-leaf-deep transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {isSwahili ? 'Shiriki WhatsApp' : 'Share to WhatsApp'}
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyShare}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-well border border-fg/15 text-sm font-semibold text-fg hover:border-accent/60 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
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
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-well border border-fg/15 text-sm font-semibold text-fg hover:border-accent/60 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4 text-accent" />
                    {isSwahili ? 'Pakua Kadi PNG' : 'Save Card PNG'}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleStartBonusPractice()}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-gold text-ink font-semibold text-sm hover:bg-gold-hi transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {isSwahili ? 'Cheza Mazoezi ya Ziada' : 'Play Bonus Practice'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('leaderboard')}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-well border border-accent/50 text-sm font-semibold text-accent hover:bg-pick transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Trophy className="w-4 h-4" />
                    {isSwahili ? 'Orodha ya wiki' : 'Weekly board'}
                  </button>

                  {isBonusPractice && savedToday && (
                    <button
                      type="button"
                      onClick={handleExitBonusToDaily}
                      className="min-h-[46px] px-4 py-2.5 rounded-xl bg-well border border-fg/15 text-sm font-semibold text-muted hover:text-fg transition-colors whitespace-nowrap shrink-0"
                    >
                      {isSwahili ? 'Rudi kwa Matokeo ya Leo' : 'Back to Official Daily'}
                    </button>
                  )}
                </div>

                {!isBonusPractice && <DayCompared counts={weekly.board?.today} right={activeAttempt.correctCount} isSwahili={isSwahili} />}

                {shareNote && <p className="text-xs text-accent">{shareNote}</p>}
              </div>

              <NewTitles key={isBonusPractice ? 'practice' : 'daily'} lang={lang} />

              <InstallCard lang={lang} />

              {/* Question-by-question breakdown with difficulty */}
              {canReviewAnswers && <div className="space-y-3">
                <h3 className="text-base font-display text-fg">
                  {isSwahili
                    ? 'Uhakiki wa Maswali na Viwango vya Ugumu'
                    : 'Your answers and how hard each was'}
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  {activeQuestions.map((q, idx) => {
                    const ans = activeAttempt.answers[idx];
                    const loc = wordsOf(q, lang);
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

                        {q.pictureId && (
                          <div className="w-40 max-w-full">
                            <ReferencePhoto photoId={q.pictureId} languageMix={lang} />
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
                          <DifficultyMeter easiness={EASINESS_RATING_META[q.easiness]} lang={lang} />
                          {q.credit?.includes(' · ') && (
                            <span className="text-xs text-muted truncate">{q.credit}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>}
            </section>
          ) : currentQ ? (
            /* ACTIVE SOLO QUESTION GAMEPLAY */
            <section className="space-y-6">
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>
                    {isSwahili
                      ? `Swali ${questionIdx + 1} kati ya ${totalQuestions}`
                      : `Question ${questionIdx + 1} of ${totalQuestions}`}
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
                <div className="flex gap-1.5" aria-hidden="true">
                  {Array.from({ length: totalQuestions }, (_, idx) => {
                    const ans = runAnswers[idx];
                    const barColor = ans
                      ? ans.isCorrect
                        ? 'bg-leaf'
                        : 'bg-tomato'
                      : idx === questionIdx
                      ? 'bg-gold'
                      : 'bg-fg/10';
                    return <div key={idx} className={`h-2 flex-1 rounded-full ${barColor}`} />;
                  })}
                </div>
              </div>

              {/* Active Question Card */}
              {(() => {
                const loc = wordsOf(currentQ, lang);
                const answered = selectedIdx !== null;
                const gotCorrect = selectedIdx === currentQ.reveal?.correct;

                return (
                  <div className="bg-panel rounded-2xl p-6 sm:p-8 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <DifficultyMeter easiness={EASINESS_RATING_META[currentQ.easiness]} lang={lang} />
                      <div className="text-xs font-mono-tabular text-muted">
                        {isSwahili ? 'Thamani' : 'Worth'}{' '}
                        <span className="text-fg font-semibold">
                          +{currentQ.pointsWorth} pts
                        </span>
                        {currentQ.credit?.includes(' · ') ? ` · ${currentQ.credit}` : ''}
                      </div>
                    </div>

                    {currentQ.pictureId && (
                      <div className="w-full max-w-md">
                        <ReferencePhoto photoId={currentQ.pictureId} languageMix={lang} />
                      </div>
                    )}

                    <h2 className="text-2xl sm:text-3xl font-question text-fg leading-snug text-balance">
                      {loc.prompt}
                    </h2>

                    <div className="grid sm:grid-cols-2 gap-3">
                      {loc.options.map((optionText, idx) => {
                        const isThisCorrect = idx === currentQ.reveal?.correct;
                        const isThisPicked = idx === selectedIdx;

                        let borderClass = 'bg-well border-transparent hover:border-accent';
                        if (answered) {
                          if (isThisCorrect) {
                            borderClass = 'bg-leaf/20 border-good';
                          } else if (isThisPicked) {
                            borderClass = 'bg-tomato/20 border-bad';
                          } else {
                            borderClass = 'bg-well/60 border-fg/10 opacity-55';
                          }
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            data-answer
                            disabled={answered || checking}
                            onClick={() => void handleSelectOption(idx)}
                            className={`min-h-[64px] py-2.5 px-5 rounded-xl border-2 text-left transition-colors flex items-center gap-3.5 ${borderClass}`}
                          >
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

                    {loadFailed && !isBonusPractice && (
                      <p role="alert" className="text-sm font-semibold text-bad">
                        {isSwahili
                          ? 'Jibu lako halikufika. Angalia mtandao wako, kisha ubonyeze tena.'
                          : 'Your answer did not get through. Check your connection and tap it again.'}
                      </p>
                    )}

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
                          {questionIdx + 1 < totalQuestions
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
          ) : loadFailed ? (
            <section className="bg-panel rounded-2xl p-6 sm:p-8 space-y-4">
              <p role="alert" className="text-lg font-semibold text-fg">
                {isSwahili
                  ? 'Maswali ya leo yanahitaji intaneti. Angalia mtandao wako, kisha ujaribu tena.'
                  : 'Today’s questions need the internet. Check your connection and try again.'}
              </p>
              <button
                type="button"
                onClick={openToday}
                className="min-h-[48px] px-5 rounded-xl bg-gold text-ink font-semibold text-sm"
              >
                {isSwahili ? 'Jaribu tena' : 'Try again'}
              </button>
            </section>
          ) : (
            <p role="status" className="text-sm text-muted">
              {isSwahili ? 'Inaleta maswali...' : 'Getting the questions...'}
            </p>
          )
        ) : (
          <WeeklyBoardPanel
            weekly={weekly}
            isSwahili={isSwahili}
            playedToday={Boolean(savedToday)}
            onPlay={() => {
              handleExitBonusToDaily();
              setActiveTab('daily');
            }}
          />
        )}
      </main>
    </div>
  );
}
