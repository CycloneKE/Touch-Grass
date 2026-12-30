import { isBluffFormat } from '../shared/types';
import { podiumBuildUp, podiumPlaces } from '../shared/podium';
import { carryingOnLine, gamesTogetherLine, keepScoresLabel, offersScoreChoice, startFreshLabel } from '../shared/playAgain';
import { joinNames, placeName, showPlaceLabel } from '../lib/podiumText';
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Crown,
  Dices,
  Eye,
  Flag,
  Heart,
  Music,
  Plus,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  Trash2,
  UserCircle2,
  Volume2,
  VolumeX,
} from '../components/icons';
import { AgeGateModal } from '../components/AgeGateModal';
import { AnswerOptionTile } from '../components/AnswerOptionTile';
import { AvatarMark } from '../components/AvatarMark';
import { PartnerGuessChoices } from '../components/PartnerGuessChoices';
import { PartnerReveals } from '../components/PartnerReveals';
import { IcebreakerRuleCard } from '../components/IcebreakerRuleCard';
import { BrandLogo } from '../components/BrandMark';
import { CelebrationConfetti } from '../components/CelebrationConfetti';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { matchCountyLandmark } from '../components/art/CountyClashArt';
import { CountyLandmarkMedia } from '../components/art/CountyLandmarkMedia';
import { RecapCardModal, championHeadline, computeAwards } from '../components/RecapCardModal';
import { ReportQuestionModal } from '../components/ReportQuestionModal';
import { useAuth } from '../lib/authContext';
import { hasConfirmed18Plus, mark18PlusConfirmed } from '../lib/deviceConsent';
import { generateEastAfricanNickname } from '../lib/nicknameGenerator';
import { soundFx } from '../lib/soundFx';
import { getUiCopy } from '../lib/uiCopy';
import {
  buildCuratedDeck,
  formatPromptAnswer,
  formatPromptCulturalNote,
  formatPromptOptions,
  formatPromptText,
} from '../shared/decks';
import { coupleRoundEnding, coupleRoundProgress } from '../lib/phoneHelpers';
import { DEFAULT_ROUNDS, MAX_ROUNDS } from '../shared/events';
import { describePartner, partnerHeadline } from '../shared/partnerQuestions';
import {
  COUPLE_ROUND_CHOICES,
  COUPLE_ROUND_SIZE,
  coupleRoundAt,
  coupleRoundsOf,
  coupleRoundTagline,
  coupleRoundTitle,
  DEFAULT_COUPLE_QUESTIONS,
  isDoubleQuestion,
  roundLeaders,
} from '../shared/coupleRounds';
import {
  canVoteForSelf,
  coupleRoundName,
  guessesPartner,
  icebreakerKind,
  icebreakerPoints,
  pickPerformer,
  scoreIcebreaker,
  verdictLabels,
  type IcebreakerVote,
} from '../shared/icebreakerRules';

const RoundFormatIllustration = lazy(() =>
  import('../components/art/RoundFormatCards').then((m) => ({ default: m.RoundFormatIllustration }))
);
const MusicGenreArt = lazy(() =>
  import('../components/art/MusicGenreArt').then((m) => ({ default: m.MusicGenreArt }))
);
const ReferencePhoto = lazy(() =>
  import('../components/art/ReferencePhoto').then((m) => ({ default: m.ReferencePhoto }))
);
const PodiumIllustration = lazy(() =>
  import('../components/art/PodiumIllustration').then((m) => ({ default: m.PodiumIllustration }))
);
import {
  AVATAR_OPTIONS,
  FORMAT_META,
  MUSIC_ERAS,
  MUSIC_THEMES,
  DEFAULT_MUSIC_THEME,
  TIER_POINTS,
  normalizeLanguageMix,
  type BluffOptionPublic,
  type CountyFactItem,
  DIFFICULTY_LABELS,
  ENERGY_LABELS,
  tierLabel,
  type DifficultyPreference,
  type EnergyLevel,
  type LanguageMix,
  type MusicEraFilter,
  type MusicThemeFilter,
  type OccasionType,
  type PlayMode,
  type PartnerReveal,
  type PlayerPublic,
  type PromptItem,
  type SongCatalogItem,
} from '../shared/types';

import { getCachedPackItems } from '../lib/offlinePackCache';
import { sameAnswer } from '../shared/answerMatch';
import { useMood } from '../lib/mood';
import { loadRecentPromptIds, useRememberShown } from '../lib/recentPrompts';
import { ROUND_MOOD } from '../shared/moods';
import {
  CURATED_PACKS,
  DEFAULT_PACK_ID,
  getCuratedPackMeta,
  getPackPrompts,
  packForMode,
  isValidPackId,
  type PackId,
} from '../shared/curatedPacks';
import { isRudeName, RUDE_NAME_MESSAGE } from '../shared/rudeWords';

interface LitePassAndPlayViewProps {
  initialConfig: {
    mode: PlayMode;
    occasion: OccasionType;
    energy: EnergyLevel;
    difficulty?: DifficultyPreference;
    languageMix: LanguageMix;
    packId?: PackId;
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
  | 'PODIUM'
  | 'GAME_OVER';

type BluffSubPhase = 'write' | 'vote' | null;

const MIN_PLAYERS: Record<PlayMode, number> = { couples: 2, squad: 3, big_room: 3 };
/** The last one is the marathon. */
const QUESTION_CHOICES = [7, DEFAULT_ROUNDS, 20, MAX_ROUNDS];
const DEFAULT_SQUAD_NAMES = ['Wanjiku', 'Otieno', 'Amina'];
const SAVED_GAME_KEY = 'tg_lite_game_v1';
const SAVED_GAME_MAX_AGE_MS = 6 * 60 * 60 * 1000;

/** Points for one correct answer in this round, before the 2x final-round multiplier. */
function pointsPerCorrect(prompt: PromptItem, forTwo: boolean): number {
  if (isBluffFormat(prompt.format)) return 300;
  const kind = icebreakerKind(prompt);
  if (kind) return icebreakerPoints(kind, TIER_POINTS[prompt.tier], forTwo);
  return TIER_POINTS[prompt.tier];
}

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

/** Returns a message if the list of names cannot start a game, otherwise null. */
function validatePlayerNames(names: string[], minPlayers: number): string | null {
  if (names.some((n) => !n.trim())) return 'Every player needs a name. Fill in or remove the empty one.';
  if (names.some(isRudeName)) return RUDE_NAME_MESSAGE;
  const seen = new Set<string>();
  for (const name of names) {
    const key = normalizeText(name);
    if (seen.has(key)) return `Two players are both called "${name.trim()}". Give each player a different name.`;
    seen.add(key);
  }
  if (names.length < minPlayers) {
    return `This mode needs at least ${minPlayers} players. Add ${minPlayers - names.length} more.`;
  }
  return null;
}

interface SavedLiteGame {
  savedAt: number;
  mode: PlayMode;
  occasion: OccasionType;
  energy: EnergyLevel;
  languageMix: LanguageMix;
  musicTheme: MusicThemeFilter;
  musicEra: MusicEraFilter;
  spiceConsent: boolean;
  playerNames: string[];
  stage: LocalStage;
  players: PlayerPublic[];
  deck: PromptItem[];
  roundIdx: number;
  turnPlayerIdx: number;
  shuffledOpts: string[];
  shuffledCorrect: number;
  turnPicks: Record<string, { optionIndex?: number; targetId?: string; bluffOptionId?: string; skipped?: boolean; guessIndex?: number }>;
  bluffSubPhase: BluffSubPhase;
  localBluffTexts: Record<string, string>;
  localBluffChoices: BluffOptionPublic[];
  localBluffReveal: BluffOptionPublic[] | null;
  /** Couples only: every score as it stood when this round began. */
  scoreBeforeRound?: Record<string, number>;
  /** Couples only: the second partner's choices, when they have a question of their own. */
  twinChoices?: { options: string[]; correctIndex: number } | null;
  carried?: CarriedScores | null;
}

/** Points brought from earlier games in this sitting, in the order of the players' names. */
interface CarriedScores {
  games: number;
  scores: number[];
}

function loadSavedGame(): SavedLiteGame | null {
  try {
    const raw = window.sessionStorage.getItem(SAVED_GAME_KEY);
    if (!raw) return null;
    const g = JSON.parse(raw) as SavedLiteGame;
    if (!g || typeof g.savedAt !== 'number' || Date.now() - g.savedAt > SAVED_GAME_MAX_AGE_MS) return null;
    if ((g.stage === 'SETUP' && !g.carried) || g.stage === 'GAME_OVER') return null;
    if (!Array.isArray(g.players) || !Array.isArray(g.deck) || g.deck.length === 0) return null;
    // A refresh in the middle of a private turn must not show the prompt to whoever is holding the screen.
    if (g.stage === 'PLAYER_TURN') g.stage = 'PASS_CURTAIN';
    return g;
  } catch {
    return null;
  }
}

function shuffleOptions(item: PromptItem, mix: LanguageMix): { options: string[]; correctIndex: number } {
  const fallback =
    normalizeLanguageMix(mix) === 'swahili'
      ? ['Nimekamilisha (+150 pts)', 'Ruka (Bila Adhabu)']
      : ['Done it (+150 pts)', 'Skip (no penalty)'];
  const opts = formatPromptOptions(item, mix) ?? fallback;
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
  // A refresh must not wipe a game in progress: pick it up from this tab's session storage.
  const [saved] = useState<SavedLiteGame | null>(loadSavedGame);
  const [resumedNotice, setResumedNotice] = useState(saved !== null);
  // The welcome-back banner belongs to the screen the player came back to; it goes once play moves on.
  const [resumeKey] = useState(saved ? `${saved.stage}-${saved.roundIdx}-${saved.turnPlayerIdx}` : null);

  /** Guess my answer: the choice of whoever holds the phone, until they have guessed their partner's. */
  const [ownChoice, setOwnChoice] = useState<number | null>(null);
  const [mode, setMode] = useState<PlayMode>(saved?.mode ?? initialConfig.mode);
  const [occasion] = useState<OccasionType>(saved?.occasion ?? initialConfig.occasion);
  const [energy, setEnergy] = useState<EnergyLevel>(saved?.energy ?? initialConfig.energy);
  const [difficulty, setDifficulty] = useState<DifficultyPreference>(initialConfig.difficulty ?? 'mixed');
  const [languageMix, setLanguageMix] = useState<LanguageMix>(
    normalizeLanguageMix(saved?.languageMix ?? initialConfig.languageMix)
  );
  const [musicTheme, setMusicTheme] = useState<MusicThemeFilter>(saved?.musicTheme ?? initialConfig.musicTheme ?? DEFAULT_MUSIC_THEME);
  const [musicEra, setMusicEra] = useState<MusicEraFilter>(saved?.musicEra ?? initialConfig.musicEra ?? 'all');
  const [liveSongs, setLiveSongs] = useState<SongCatalogItem[] | undefined>(undefined);
  const [liveCountyFacts, setLiveCountyFacts] = useState<CountyFactItem[] | undefined>(undefined);
  const [spiceConsent, setSpiceConsent] = useState(saved?.spiceConsent ?? false);

  const [packId, setPackId] = useState<PackId>(
    isValidPackId(initialConfig.packId) ? initialConfig.packId : DEFAULT_PACK_ID
  );
  const activePackMeta = getCuratedPackMeta(packId);
  const { activeUser, openAuthModal, recordCompletedMatch } = useAuth();
  const [playerNames, setPlayerNames] = useState<string[]>(
    saved?.playerNames ??
      (initialConfig.mode === 'couples' ? ['Partner 1', 'Partner 2'] : DEFAULT_SQUAD_NAMES)
  );
  const [newName, setNewName] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);
  const [bluffError, setBluffError] = useState<string | null>(null);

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
  const [reportTwin, setReportTwin] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});

  // Active game state
  const [stage, setStage] = useState<LocalStage>(saved?.stage ?? 'SETUP');
  const [players, setPlayers] = useState<PlayerPublic[]>(saved?.players ?? []);
  const [deck, setDeck] = useState<PromptItem[]>(saved?.deck ?? []);
  const [roundIdx, setRoundIdx] = useState(saved?.roundIdx ?? 0);
  const [turnPlayerIdx, setTurnPlayerIdx] = useState(saved?.turnPlayerIdx ?? 0);
  const [shuffledOpts, setShuffledOpts] = useState<string[]>(saved?.shuffledOpts ?? []);
  const [shuffledCorrect, setShuffledCorrect] = useState(saved?.shuffledCorrect ?? 0);
  const [turnPicks, setTurnPicks] = useState<
    Record<string, { optionIndex?: number; targetId?: string; bluffOptionId?: string; skipped?: boolean; guessIndex?: number }>
  >(saved?.turnPicks ?? {});

  /** Set when the players chose to go on with their scores. Null when a game starts from zero. */
  const [carried, setCarried] = useState<CarriedScores | null>(saved?.carried ?? null);

  /** Couples only: how many questions the next game has. */
  const [coupleQuestions, setCoupleQuestions] = useState(DEFAULT_COUPLE_QUESTIONS);
  /** Friends: how many questions the next game has. */
  const [questionCount, setQuestionCount] = useState(DEFAULT_ROUNDS);
  const [twinChoices, setTwinChoices] = useState<{ options: string[]; correctIndex: number } | null>(saved?.twinChoices ?? null);
  const [scoreBeforeRound, setScoreBeforeRound] = useState<Record<string, number>>(saved?.scoreBeforeRound ?? {});

  // Fibbage-style Sheng Bluff state in Pass & Play (when players.length >= 3)
  const [bluffSubPhase, setBluffSubPhase] = useState<BluffSubPhase>(saved?.bluffSubPhase ?? null);
  const [localBluffInput, setLocalBluffInput] = useState('');
  const [localBluffTexts, setLocalBluffTexts] = useState<Record<string, string>>(saved?.localBluffTexts ?? {});
  const [localBluffChoices, setLocalBluffChoices] = useState<BluffOptionPublic[]>(saved?.localBluffChoices ?? []);
  const [localBluffReveal, setLocalBluffReveal] = useState<BluffOptionPublic[] | null>(saved?.localBluffReveal ?? null);

  /** How many places of the podium are out. The winner comes with the last screen. */
  const [podiumShown, setPodiumShown] = useState(1);
  const podiumPressedAt = useRef(0);
  const [recapOpen, setRecapOpen] = useState(false);
  const [muted, setMuted] = useState(() => soundFx.isMuted());
  const [beatEnabled, setBeatEnabled] = useState(() => soundFx.isPartyBeatEnabled());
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
      soundFx.stopPartyBeat();
    };
  }, []);

  const copy = getUiCopy(languageMix);
  const currentPrompt = deck[roundIdx] ?? null;
  useRememberShown(stage !== 'SETUP' ? currentPrompt?.id : null, currentPrompt?.twin?.id);
  useMood(
    stage === 'GAME_OVER' || stage === 'PODIUM' ? 'win' : stage !== 'SETUP' && currentPrompt ? ROUND_MOOD[currentPrompt.format] : 'dusk'
  );

  const coupleGame = coupleRoundsOf(deck, mode);
  const coupleRound = coupleRoundAt(coupleGame, roundIdx);
  const isDouble = deck.length > 0 && isDoubleQuestion(coupleGame, roundIdx, deck.length);
  /** Set on the answer screen of a round's last question. */
  const roundEnding =
    coupleRound && coupleRound.question === coupleRound.questions
      ? coupleRoundEnding(
          { coupleRound, roundWinners: roundLeaders(players, new Map(Object.entries(scoreBeforeRound))).map((p) => p.name) },
          languageMix === 'swahili'
        )
      : null;

  // Keep the game in this tab's session storage so a refresh resumes it.
  useEffect(() => {
    try {
      if ((stage === 'SETUP' && !carried) || stage === 'GAME_OVER') {
        window.sessionStorage.removeItem(SAVED_GAME_KEY);
        return;
      }
      const snapshot: SavedLiteGame = {
        savedAt: Date.now(),
        mode,
        occasion,
        energy,
        languageMix,
        musicTheme,
        musicEra,
        spiceConsent,
        playerNames,
        stage,
        players,
        deck,
        roundIdx,
        turnPlayerIdx,
        shuffledOpts,
        shuffledCorrect,
        turnPicks,
        bluffSubPhase,
        localBluffTexts,
        localBluffChoices,
        localBluffReveal,
        scoreBeforeRound,
        twinChoices,
        carried,
      };
      window.sessionStorage.setItem(SAVED_GAME_KEY, JSON.stringify(snapshot));
    } catch {
      // Storage full or blocked: the game still works, it just cannot resume after a refresh.
    }
  }, [
    stage, mode, occasion, energy, languageMix, musicTheme, musicEra, spiceConsent, playerNames, players, deck,
    roundIdx, turnPlayerIdx, shuffledOpts, shuffledCorrect, turnPicks, bluffSubPhase, localBluffTexts,
    localBluffChoices, localBluffReveal, scoreBeforeRound, twinChoices, carried,
  ]);

  const podiumSteps = stage === 'ROUND_REVEAL' || stage === 'PODIUM' ? podiumBuildUp(players, mode) : [];
  /** After the last question the scores would give the winner away. */
  const totalsHidden = roundIdx + 1 >= deck.length && podiumSteps.length > 0;
  const showNextPlace = () => {
    // A double tap must not skip a place.
    if (Date.now() - podiumPressedAt.current < 1000) return;
    podiumPressedAt.current = Date.now();
    if (podiumShown < podiumSteps.length) {
      soundFx.playScoreboardFanfare();
      setPodiumShown(podiumShown + 1);
    } else {
      soundFx.playVictory();
      setStage('GAME_OVER');
    }
  };

  const handleExit = () => {
    soundFx.stopPartyBeat();
    try {
      window.sessionStorage.removeItem(SAVED_GAME_KEY);
    } catch {
      // ignore
    }
    onExitHome();
  };

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const maxAllowed = mode === 'couples' ? 2 : 8;
    const clean = newName.trim().slice(0, 18);
    if (playerNames.length >= maxAllowed) return;
    if (!clean) {
      setSetupError('Type a name before pressing Add.');
      return;
    }
    if (isRudeName(clean)) {
      setSetupError(RUDE_NAME_MESSAGE);
      return;
    }
    if (playerNames.some((n) => normalizeText(n) === normalizeText(clean))) {
      setSetupError(`"${clean}" is already in the game. Use a different name.`);
      return;
    }
    setSetupError(null);
    setPlayerNames((prev) => [...prev, clean]);
    setCarried((prev) => prev && { ...prev, scores: [...prev.scores, 0] });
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

  /** How often each player has been put on the spot in this game. */
  const dareTurnsRef = useRef(new Map<string, number>());

  const prepareRound = (
    nextDeck: PromptItem[],
    idx: number,
    currentPlayers: PlayerPublic[] = players,
    activeLanguageMix: LanguageMix = languageMix
  ) => {
    const item = nextDeck[idx];
    if (!item) {
      if (podiumBuildUp(currentPlayers, mode).length > 0) {
        soundFx.playScoreboardFanfare();
        podiumPressedAt.current = Date.now();
        setPodiumShown(1);
        setStage('PODIUM');
      } else {
        soundFx.playVictory();
        setStage('GAME_OVER');
      }
      // The profile keeps single games, so points from earlier ones are left out.
      const top = currentPlayers
        .map((p, i) => ({ stats: p.stats, score: p.score - (carried?.scores[i] ?? 0) }))
        .sort((a, b) => b.score - a.score)[0];
      void recordCompletedMatch({
        mode: 'pass_and_play',
        packId,
        packTitle: activePackMeta.titleEn,
        locale: languageMix === 'swahili' ? 'sw-KE' : activePackMeta.primaryLocale,
        score: top?.score ?? 0,
        rank: 1,
        playerCount: Math.max(1, currentPlayers.length),
        correctCount: Math.min(top?.stats.correctCount ?? 0, nextDeck.length),
        answeredCount: nextDeck.length,
        isWin: true,
        durationSeconds: 0,
      });
      return;
    }
    if (idx > 0) {
      soundFx.playTransition();
    }
    const { options, correctIndex } = shuffleOptions(item, activeLanguageMix);
    setShuffledOpts(options);
    setShuffledCorrect(correctIndex);
    setTwinChoices(item.twin && currentPlayers.length === 2 ? shuffleOptions(item.twin, activeLanguageMix) : null);
    setTurnPicks({});
    if (idx === 0) dareTurnsRef.current.clear();
    const performer =
      icebreakerKind(item) === 'dare_story' ? pickPerformer(currentPlayers, dareTurnsRef.current) : undefined;
    if (performer) {
      dareTurnsRef.current.set(performer.id, (dareTurnsRef.current.get(performer.id) ?? 0) + 1);
    }
    setTurnPlayerIdx(performer ? currentPlayers.findIndex((p) => p.id === performer.id) : 0);
    setRoundIdx(idx);
    if (coupleRoundAt(coupleRoundsOf(nextDeck, mode), idx)?.question === 1) {
      setScoreBeforeRound(Object.fromEntries(currentPlayers.map((p) => [p.id, p.score])));
    }
    setLocalBluffInput('');
    setLocalBluffTexts({});
    setLocalBluffChoices([]);
    setLocalBluffReveal(null);

    if (item.format === 'kitendawili') {
      setBluffSubPhase(null);
      setStage('TEGA_WAIT');
    } else if (isBluffFormat(item.format) && currentPlayers.length >= 3) {
      setBluffSubPhase('write');
      setStage('PASS_CURTAIN');
    } else if (performer) {
      // Nothing is secret in a dare, so there is no phone to pass around.
      setBluffSubPhase(null);
      setStage('PLAYER_TURN');
    } else {
      setBluffSubPhase(null);
      setStage('PASS_CURTAIN');
    }
  };

  const playAgain = (keepScores: boolean) => {
    setSetupError(null);
    setResumedNotice(false);
    setCarried(keepScores ? { games: (carried?.games ?? 0) + 1, scores: players.map((p) => p.score) } : null);
    setStage('SETUP');
  };

  const handleStartLocalGame = () => {
    const problem = validatePlayerNames(playerNames, MIN_PLAYERS[mode]);
    if (problem) {
      setSetupError(problem);
      return;
    }
    setSetupError(null);
    setResumedNotice(false);
    const initialPlayers: PlayerPublic[] = playerNames.map((name, i) => ({
      id: `local-${i}`,
      name: name.trim(),
      avatarId: AVATAR_OPTIONS[i % AVATAR_OPTIONS.length].id,
      score: carried?.scores[i] ?? 0,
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

    const offlinePackItems =
      packId !== 'all_star'
        ? (packForMode(packId, mode) === packId ? getCachedPackItems(packId) : null) ?? getPackPrompts(packForMode(packId, mode))
        : getCachedPackItems('all_star') ?? undefined;

    const generatedDeck = buildCuratedDeck({
      mode,
      occasion: mode === 'couples' ? 'couples' : occasion === 'couples' ? 'squad' : occasion,
      energy,
      difficulty,
      totalRounds: mode === 'couples' ? coupleQuestions : questionCount,
      spiceEnabled: spiceConsent,
      extraPrompts: aiCustomPrompts,
      musicTheme,
      musicEra,
      songCatalog: liveSongs,
      countyFacts: liveCountyFacts,
      packItems: offlinePackItems,
      recentIds: loadRecentPromptIds(),
    });

    soundFx.playJoin();
    soundFx.startPartyBeat();
    setPlayers(initialPlayers);
    setDeck(generatedDeck);
    prepareRound(generatedDeck, 0, initialPlayers);
  };

  /** Two partners can each have a question. The second player's is the twin. */
  function questionFor(playerIdx: number) {
    return twinChoices && currentPrompt?.twin && playerIdx === 1
      ? { prompt: currentPrompt.twin, ...twinChoices }
      : { prompt: currentPrompt!, options: shuffledOpts, correctIndex: shuffledCorrect };
  }

  function partnerReveals(): PartnerReveal[] | null {
    if (!twinChoices || !currentPrompt?.twin) return null;
    return players.map((p, i) =>
      describePartner({
        playerId: p.id,
        name: p.name,
        ...questionFor(i),
        answer: turnPicks[p.id],
        tallies: icebreakerResult?.tallies,
        mix: languageMix,
      })
    );
  }

  /** In a dare the player holding the phone performs, and the whole room gives one verdict. */
  function scoreLocalIcebreaker(picks: typeof turnPicks) {
    const kind = icebreakerKind(currentPrompt);
    if (!currentPrompt || !kind) return null;
    const performer = kind === 'dare_story' ? players[turnPlayerIdx] : undefined;
    const votes: IcebreakerVote[] = [];
    for (const [id, pick] of Object.entries(picks)) {
      if (pick.skipped) continue;
      votes.push({
        voterId: id,
        voterName: players.find((p) => p.id === id)?.name ?? '',
        optionIndex: pick.optionIndex,
        targetId: pick.targetId,
        guessIndex: pick.guessIndex,
      });
    }
    return scoreIcebreaker({
      kind,
      votes,
      options: shuffledOpts,
      optionsOf: (id) => questionFor(players.findIndex((p) => p.id === id)).options,
      nameOf: (id) => players.find((p) => p.id === id)?.name ?? '',
      performer,
      performerPassed: Boolean(performer && picks[performer.id]?.skipped),
      tierPoints: TIER_POINTS[currentPrompt.tier],
      multiplier: isDouble ? 2 : 1,
      sw: languageMix === 'swahili',
      forTwo: mode === 'couples',
    });
  }

  const resolveLocalRound = (finalPicks: typeof turnPicks) => {
    if (!currentPrompt) return;
    const multiplier = isDouble ? 2 : 1;
    const basePts = pointsPerCorrect(currentPrompt, mode === 'couples') * multiplier;

    const updated = players.map((p) => ({
      ...p,
      lastPointsDelta: 0,
      stats: { ...p.stats },
    }));

    if (isBluffFormat(currentPrompt.format) && localBluffChoices.length > 0) {
      const voterMap = new Map<string, string[]>();
      localBluffChoices.forEach((opt) => voterMap.set(opt.id, []));

      updated.forEach((p) => {
        const pk = finalPicks[p.id];
        if (!pk || pk.skipped || !pk.bluffOptionId) return;
        const chosen = localBluffChoices.find((o) => o.id === pk.bluffOptionId);
        if (!chosen) return;
        voterMap.get(chosen.id)?.push(p.id);

        if (chosen.isReal) {
          const pts = basePts;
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
    } else if (currentPrompt.format === 'icebreaker') {
      const result = scoreLocalIcebreaker(finalPicks);
      updated.forEach((p) => {
        if (finalPicks[p.id]?.skipped) p.stats.skippedCount += 1;
        const guess = result?.guesses?.find((g) => g.playerId === p.id);
        if (guess) {
          p.stats.partnerGuesses = (p.stats.partnerGuesses ?? 0) + 1;
          if (guess.right) {
            p.stats.partnerRight = (p.stats.partnerRight ?? 0) + 1;
            p.stats.correctCount += 1;
            p.streak += 1;
          } else {
            p.streak = 0;
          }
        }
        const award = result?.awards.find((a) => a.playerId === p.id);
        if (!award) return;
        p.score += award.points;
        p.lastPointsDelta = award.points;
        if (result?.coupleMatched) {
          p.streak += 1;
          p.stats.correctCount += 1;
        }
      });
    } else {
      updated.forEach((p) => {
        const pk = finalPicks[p.id];
        if (!pk || pk.skipped) return;
        if (pk.optionIndex === questionFor(updated.indexOf(p)).correctIndex) {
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

    if (coupleRound && coupleRound.question === coupleRound.questions) {
      const best = roundLeaders(updated, new Map(Object.entries(scoreBeforeRound)));
      if (best.length === 1) best[0].stats.roundsWon = (best[0].stats.roundsWon ?? 0) + 1;
    }

    if (updated.some((p) => p.lastPointsDelta > 0)) {
      soundFx.playCorrect();
    } else {
      soundFx.playWrong();
    }
    setPlayers(updated);
    setStage('ROUND_REVEAL');
  };

  const handleSubmitLocalBluff = (e: React.FormEvent) => {
    e.preventDefault();
    const activePlayer = players[turnPlayerIdx];
    const clean = localBluffInput.trim().slice(0, 80);
    if (!activePlayer || !clean || !currentPrompt) return;

    const realAnswer = formatPromptAnswer(currentPrompt, languageMix);
    const cleanKey = normalizeText(clean);
    // Either language counts: a player may write in the one the question is not in.
    if (
      sameAnswer(realAnswer, clean) ||
      sameAnswer(formatPromptAnswer(currentPrompt, languageMix === 'swahili' ? 'english' : 'swahili'), clean)
    ) {
      setBluffError(copy.bluffTooCloseError);
      return;
    }
    const duplicateOf = players.find(
      (p) => p.id !== activePlayer.id && localBluffTexts[p.id] && normalizeText(localBluffTexts[p.id]) === cleanKey
    );
    if (duplicateOf) {
      setBluffError(copy.bluffDuplicateError);
      return;
    }
    setBluffError(null);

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
          text: realAnswer,
          authorId: 'system',
          authorName: 'Real answer',
          isReal: true,
        },
      ];
      players.forEach((p) => {
        const text = nextTexts[p.id];
        if (text && text.toLowerCase() !== realAnswer.toLowerCase()) {
          options.push({
            id: `bluff-${p.id}`,
            text,
            authorId: p.id,
            authorName: p.name,
            isReal: false,
          });
        }
      });
      // Top up with written decoys so there are always at least four answers to choose from
      (formatPromptOptions(currentPrompt, languageMix) ?? []).slice(1).forEach((text, i) => {
        if (options.length >= 4 || options.some((o) => sameAnswer(o.text, text))) return;
        options.push({ id: `decoy-${i}`, text, authorId: 'decoy', authorName: 'The game', isReal: false });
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
    guessIndex?: number;
    skipped?: boolean;
  }) => {
    const activePlayer = players[turnPlayerIdx];
    if (!activePlayer) return;
    setOwnChoice(null);
    soundFx.playTap();
    const nextPicks = { ...turnPicks, [activePlayer.id]: pick };
    setTurnPicks(nextPicks);

    if (!isDare && turnPlayerIdx + 1 < players.length) {
      setTurnPlayerIdx(turnPlayerIdx + 1);
      setStage('PASS_CURTAIN');
    } else {
      resolveLocalRound(nextPicks);
    }
  };

  const localKind = icebreakerKind(currentPrompt);
  const isGuessing = guessesPartner(localKind, mode === 'couples');
  /** The question of whoever holds the phone. */
  const turnPrompt = currentPrompt && questionFor(turnPlayerIdx).prompt;
  const reported = currentPrompt && (reportTwin ? questionFor(1).prompt : currentPrompt);
  /** The question on screen: with a question each, step two of a guess shows the partner's. */
  const shownQuestion = currentPrompt && questionFor(isGuessing && ownChoice !== null ? 1 - turnPlayerIdx : turnPlayerIdx);
  const isDare = localKind === 'dare_story';
  const icebreakerResult = stage === 'ROUND_REVEAL' ? scoreLocalIcebreaker(turnPicks) : null;
  const partners = stage === 'ROUND_REVEAL' ? partnerReveals() : null;

  return (
    <div className="min-h-screen text-fg flex flex-col max-w-2xl mx-auto p-5 sm:p-8 justify-between gap-6">
      <header className="flex items-center justify-between gap-3 pb-4 border-b border-fg/10">
        <button
          onClick={handleExit}
          className="min-h-[42px] px-3 rounded-xl bg-panel text-xs font-medium text-muted hover:text-fg flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Exit
        </button>
        <BrandLogo size="sm" nameMayHide />
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-sm font-bold tabular-nums text-accent whitespace-nowrap mr-1 ${stage === 'SETUP' ? 'hidden sm:inline' : ''}`}>
            {stage === 'SETUP' ? copy.singleDeviceLabel : coupleRound ? `${languageMix === 'swahili' ? 'Raundi' : 'Round'} ${coupleRound.number}/${coupleRound.total}` : `${roundIdx + 1}/${deck.length}`}
          </span>
          <button
            type="button"
            onClick={() => setBeatEnabled(soundFx.togglePartyBeat())}
            aria-label={beatEnabled ? 'Turn off party beat' : 'Turn on party beat'}
            title="Party Beat"
            className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border transition-colors ${
              beatEnabled && !muted
                ? 'bg-pick border-accent/40 text-accent'
                : 'bg-panel border-fg/10 text-muted hover:text-fg'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMuted(soundFx.toggleMute())}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title="Mute"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-panel text-muted hover:text-fg"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {resumedNotice && resumeKey === `${stage}-${roundIdx}-${turnPlayerIdx}` && (
        <p className="p-3 rounded-xl bg-leaf/15 border border-good/40 text-xs text-fg flex items-center justify-between gap-3">
          <span>Welcome back. Your game was picked up where you left off.</span>
          <button
            type="button"
            onClick={() => setResumedNotice(false)}
            className="min-h-[44px] px-3 text-muted font-semibold"
          >
            Dismiss
          </button>
        </p>
      )}

      {/* SETUP */}
      {stage === 'SETUP' && (
        <main className="space-y-6 my-auto">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-display">Pass one device around</h1>
            <p className="text-sm text-muted">
              Privacy curtains hide each person’s bluff and pick before passing the phone or laptop.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-panel space-y-2.5">
              <span className="text-xs text-muted block">Mode</span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'couples', label: 'Couples (2)' },
                    { id: 'squad', label: 'Friends (3 to 8)' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMode(m.id);
                      // Another mode has other players, so their points do not belong to it.
                      if (m.id !== mode) setCarried(null);
                      setPackId((id) => packForMode(id, m.id));
                      setSetupError(null);
                      if (m.id === 'couples') {
                        setPlayerNames(['Partner 1', 'Partner 2']);
                      } else {
                        // Squad needs 3 to 8 players: keep who is there and top up with defaults.
                        setPlayerNames((prev) => {
                          const kept = prev.filter((n) => !/^Partner \d$/.test(n));
                          if (kept.length >= 3) return kept;
                          const fill = DEFAULT_SQUAD_NAMES.filter((n) => !kept.includes(n));
                          return [...kept, ...fill].slice(0, Math.max(3, kept.length));
                        });
                      }
                    }}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold ${
                      mode === m.id ? 'bg-gold text-ink' : 'bg-well text-muted'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              {mode === 'couples' && (
                <>
                  <span className="text-xs text-muted block">Rounds, {COUPLE_ROUND_SIZE} questions each</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {COUPLE_ROUND_CHOICES.map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={coupleQuestions === n * COUPLE_ROUND_SIZE}
                        onClick={() => setCoupleQuestions(n * COUPLE_ROUND_SIZE)}
                        className={`min-h-[42px] rounded-xl text-xs font-semibold ${
                          coupleQuestions === n * COUPLE_ROUND_SIZE ? 'bg-gold text-ink' : 'bg-well text-muted'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {mode !== 'couples' && (
                <>
                  <span className="text-xs text-muted block">Questions (50 is the marathon)</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {QUESTION_CHOICES.map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={questionCount === n}
                        onClick={() => setQuestionCount(n)}
                        className={`min-h-[42px] rounded-xl text-xs font-semibold ${
                          questionCount === n ? 'bg-gold text-ink' : 'bg-well text-muted'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-panel space-y-2.5">
              <span className="text-xs text-muted block">Difficulty</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['easy', 'mixed', 'hard'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    aria-pressed={difficulty === d}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold ${
                      difficulty === d ? 'bg-gold text-ink' : 'bg-well text-muted'
                    }`}
                  >
                    {DIFFICULTY_LABELS[d]}
                  </button>
                ))}
              </div>
              <span className="text-xs text-muted block">Mood</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['chill', 'lit', 'savage'] as EnergyLevel[]).map((en) => (
                  <button
                    key={en}
                    type="button"
                    onClick={() => handleSelectEnergy(en)}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold ${
                      energy === en ? 'bg-gold text-ink' : 'bg-well text-muted'
                    }`}
                  >
                    {ENERGY_LABELS[en]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-panel space-y-2.5">
            <label htmlFor="local-categories" className="text-xs text-muted block">Categories</label>
            <select
              id="local-categories"
              value={packId}
              onChange={(e) => setPackId(e.target.value as PackId)}
              className="w-full min-h-[44px] px-2.5 rounded-xl bg-well border border-fg/15 text-sm font-semibold text-fg"
            >
              {CURATED_PACKS.filter((p) => packForMode(p.id, mode) === p.id).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.titleEn}
                </option>
              ))}
            </select>
          </div>

          <div className="p-4 rounded-2xl bg-panel space-y-2.5">
            <span className="text-xs text-muted block">Language</span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'english', label: 'English' },
                  { id: 'swahili', label: 'Kiswahili' },
                ] as { id: LanguageMix; label: string }[]
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLanguageMix(lang.id)}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold ${
                    normalizeLanguageMix(languageMix) === lang.id
                      ? 'bg-gold text-ink'
                      : 'bg-well text-muted'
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
                className="min-h-[40px] px-2.5 rounded-xl bg-well border border-fg/15 text-xs text-fg"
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
                value={musicEra}
                onChange={(e) => setMusicEra(e.target.value as MusicEraFilter)}
                className="min-h-[40px] px-2.5 rounded-xl bg-well border border-fg/15 text-xs text-fg"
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
                  ? 'bg-pick border-accent text-fg'
                  : 'bg-panel border-fg/15 text-muted'
              }`}
            >
              <span className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-accent" /> Spicy questions (both must agree)
              </span>
              <span>{spiceConsent ? 'Enabled by Both' : 'Off (Standard)'}</span>
            </button>
          )}

          {/* Local Players */}
          <div className="p-5 rounded-2xl bg-panel space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted">
                Players ({playerNames.length}/{mode === 'couples' ? 2 : 8})
              </span>
              <button
                type="button"
                onClick={() => {
                  if (activeUser && playerNames[0] !== activeUser.displayName.slice(0, 18)) {
                    setSetupError(null);
                    setPlayerNames((prev) => [
                      activeUser.displayName.slice(0, 18),
                      ...prev.slice(1),
                    ]);
                  } else {
                    openAuthModal();
                  }
                }}
                className="text-xs font-semibold text-accent hover:underline flex items-center gap-1.5"
              >
                <UserCircle2 className="w-3.5 h-3.5" />
                {activeUser
                  ? playerNames[0] === activeUser.displayName.slice(0, 18)
                    ? `${activeUser.providerLabel} Profile`
                    : `Fill Player 1 (${activeUser.displayName.slice(0, 18)})`
                  : 'Sign in · Google / Social'}
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {playerNames.map((name, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-well border border-fg/10"
                >
                  <AvatarMark avatarId={AVATAR_OPTIONS[idx % AVATAR_OPTIONS.length].id} size={40} />
                  <input
                    type="text"
                    value={name}
                    maxLength={18}
                    aria-label={`Player ${idx + 1} name`}
                    onChange={(e) => {
                      setSetupError(null);
                      setPlayerNames((prev) => prev.map((n, i) => (i === idx ? e.target.value : n)));
                    }}
                    className="flex-1 min-w-0 bg-transparent text-sm font-medium focus:outline-none"
                  />
                  {carried && <span className="text-sm font-bold tabular-nums shrink-0">{carried.scores[idx] ?? 0}</span>}
                  {playerNames.length > MIN_PLAYERS[mode] && (
                    <button
                      type="button"
                      onClick={() => {
                        setSetupError(null);
                        setPlayerNames((prev) => prev.filter((_, i) => i !== idx));
                        setCarried((prev) => prev && { ...prev, scores: prev.scores.filter((_, i) => i !== idx) });
                      }}
                      className="-mr-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-muted hover:text-bad"
                      aria-label={`Remove ${name.trim() || 'player'}`}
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
                  maxLength={18}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    setSetupError(null);
                  }}
                  placeholder="Add player or squad name..."
                  className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-well border border-fg/15 text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playTap();
                    setSetupError(null);
                    setNewName(
                      generateEastAfricanNickname({ exclude: [...playerNames, newName] })
                    );
                  }}
                  title="Generate random East African team nickname"
                  aria-label="Generate random East African team nickname"
                  className="min-h-[42px] min-w-[42px] px-3 rounded-xl bg-well border border-fg/15 text-accent hover:border-accent flex items-center justify-center shrink-0"
                >
                  <Dices className="w-4 h-4" />
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl bg-raised border border-fg/15 text-xs font-semibold flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
            )}
          </div>

          {/* Optional AI Round */}
          <div className="p-4 rounded-2xl bg-panel space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-accent font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Optional AI Custom Prompts
              </span>
              {aiCustomPrompts.length > 0 && (
                <span className="text-good">{aiCustomPrompts.length} approved</span>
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
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-well border border-fg/15 text-xs"
              />
              <button
                type="button"
                onClick={() => handleGenerateAi()}
                disabled={aiLoading || !aiTopic.trim()}
                className="min-h-[42px] px-4 rounded-xl bg-raised border border-fg/15 text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
              >
                {aiLoading ? 'Generating...' : 'Generate Drafts'}
              </button>
            </div>
            {aiError && (
              <div className="p-3 rounded-xl bg-tomato/15 border border-bad/40 flex items-center justify-between gap-3">
                <p className="text-xs text-fg">{aiError}</p>
                <button
                  type="button"
                  disabled={aiLoading || !(lastAiTopic || aiTopic.trim())}
                  onClick={() => handleGenerateAi(lastAiTopic || aiTopic)}
                  className="min-h-[34px] px-3 rounded-lg bg-tomato text-paper text-xs font-semibold hover:opacity-90 disabled:opacity-50 shrink-0 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Retry
                </button>
              </div>
            )}
            {aiNotice && <p className="text-xs text-good">{aiNotice}</p>}

            {aiDraftPrompts.length > 0 && (
              <div className="pt-3 border-t border-fg/10 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-accent">
                    Preview ({aiDraftPrompts.length} drafts — review before adding)
                  </span>
                  <button
                    type="button"
                    disabled={aiLoading || !lastAiTopic}
                    onClick={() => handleGenerateAi(lastAiTopic)}
                    className="text-xs font-semibold text-muted hover:text-fg flex items-center gap-1 disabled:opacity-50"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Regenerate
                  </button>
                </div>

                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {aiDraftPrompts.map((draft) => (
                    <div
                      key={draft.id}
                      className="p-3 rounded-xl bg-well border border-fg/15 flex items-start justify-between gap-2.5"
                    >
                      <div className="space-y-1 min-w-0">
                        <span className="text-xs font-semibold text-accent">
                          {FORMAT_META[draft.format]?.label ?? draft.format} · {tierLabel(draft.tier)}
                        </span>
                        <p className="text-xs font-medium leading-snug">{draft.prompt}</p>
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
                        className="p-1.5 text-muted hover:text-bad shrink-0"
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
                    className="min-h-[40px] px-3 rounded-xl bg-well border border-fg/15 text-xs font-semibold text-muted"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={handleApproveAiDrafts}
                    className="flex-1 min-h-[40px] px-4 rounded-xl bg-leaf text-paper text-xs font-bold"
                  >
                    Approve &amp; Add {aiDraftPrompts.length} to Game
                  </button>
                </div>
              </div>
            )}
          </div>

          {setupError && (
            <p
              role="alert"
              className="p-3 rounded-xl bg-tomato/15 border border-bad/50 text-sm text-fg font-medium"
            >
              {setupError}
            </p>
          )}

          {carried && (
            <div className="p-4 rounded-2xl bg-panel flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold">{carryingOnLine(carried.games, languageMix === 'swahili')}</p>
              <button
                type="button"
                onClick={() => setCarried(null)}
                className="min-h-[44px] px-4 rounded-xl bg-well text-sm font-semibold text-fg"
              >
                {startFreshLabel(languageMix === 'swahili')}
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleStartLocalGame}
              className="flex-1 min-h-[54px] rounded-xl bg-gold text-ink font-bold text-base"
            >
              {mode === 'couples'
                ? `Start ${coupleQuestions / COUPLE_ROUND_SIZE}-Round Pass & Play`
                : `Start ${questionCount}-Question Pass & Play`}
            </button>
            <PWAInstallButton className="min-h-[54px] px-5" />
          </div>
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
          <p className="text-xs font-semibold text-accent">{copy.tegaKicker}</p>
          <h1 className="text-5xl font-display">{copy.tegaHeadline}</h1>
          <p className="text-base text-muted">{copy.tegaDescLocal}</p>
          <button
            onClick={() => {
              soundFx.playTap();
              setStage('PASS_CURTAIN');
            }}
            className="w-full min-h-[64px] rounded-2xl bg-gold text-ink font-display text-2xl active:scale-[0.98] transition-transform"
          >
            {copy.tegaOpenLocalBtn}
          </button>
        </main>
      )}

      {/* PRIVACY CURTAIN */}
      {stage === 'PASS_CURTAIN' && players[turnPlayerIdx] && (
        <main className="my-auto p-7 rounded-2xl bg-panel text-center space-y-5">
          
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
            <p className="text-xs font-semibold text-accent">
              {bluffSubPhase === 'write'
                ? copy.bluffWritePhaseKicker
                : bluffSubPhase === 'vote'
                ? copy.bluffVotePhaseKicker
                : copy.passScreenKicker}
            </p>
            <h2 className="text-3xl font-display">
              {copy.playersTurn(players[turnPlayerIdx].name)}
            </h2>
            <p className="text-sm text-muted">
              {bluffSubPhase === 'write'
                ? copy.bluffWriteLookAway(players[turnPlayerIdx].name)
                : copy.standardLookAway(players[turnPlayerIdx].name)}
            </p>
          </div>
          <button
            onClick={() => {
              soundFx.playTap();
              setStage('PLAYER_TURN');
            }}
            className="w-full min-h-[54px] rounded-xl bg-gold text-ink font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Eye className="w-4 h-4" />
            {copy.showPromptBtn(players[turnPlayerIdx].name)}
          </button>
        </main>
      )}

      {/* PLAYER TURN */}
      {stage === 'PLAYER_TURN' && currentPrompt && turnPrompt && players[turnPlayerIdx] && (
        <main className="flex-1 flex flex-col justify-between gap-5 py-2">
          <div className="space-y-3">
            {coupleRound && (
              <p className="text-sm font-semibold text-soft">{coupleRoundProgress(coupleRound, languageMix === 'swahili')}</p>
            )}
            {coupleRound?.question === 1 && (turnPlayerIdx === 0 || isDare) && (
              <div className="p-4 rounded-xl bg-panel">
                <p className="text-xl font-display">{coupleRoundTitle(coupleRound.kind, languageMix === 'swahili')}</p>
                <p className="text-sm text-soft">{coupleRoundTagline(coupleRound.kind, languageMix === 'swahili')}</p>
              </div>
            )}
            <div className="flex items-center justify-between text-xs text-muted">
              <span className="text-accent font-semibold">
                {mode === 'couples' && localKind
                  ? coupleRoundName(localKind, languageMix === 'swahili')
                  : FORMAT_META[currentPrompt.format].label}
                {turnPrompt.category ? ` · ${turnPrompt.category}` : ''}
                {currentPrompt.isAiGenerated && (
                  <span className="ml-2 text-xs font-normal text-muted">· {copy.aiGeneratedTag}</span>
                )}
              </span>
              <span className="capitalize">
                {bluffSubPhase === 'write'
                  ? copy.writeFakeMeaningTag
                  : bluffSubPhase === 'vote'
                  ? `${copy.spotTruthTag} (${pointsPerCorrect(currentPrompt, mode === 'couples') * (isDouble ? 2 : 1)} ${copy.ptsUnit}${isDouble ? `, ${copy.doubleFinalTag}` : ''})`
                  : `${currentPrompt.format === 'icebreaker' ? (mode === 'couples' ? '' : `${copy.vibeCheckTag} · `) : `${tierLabel(currentPrompt.tier, languageMix)} · `}${
                      pointsPerCorrect(currentPrompt, mode === 'couples') * (isDouble ? 2 : 1)
                    } ${copy.ptsUnit}${isDouble ? ` (${copy.doubleFinalTag})` : ''}`}
              </span>
            </div>

            {turnPrompt.pictureId && (
              <Suspense fallback={null}>
                <div className="w-full max-w-sm rounded-xl overflow-hidden">
                  <ReferencePhoto photoId={turnPrompt.pictureId} languageMix={languageMix} />
                </div>
              </Suspense>
            )}

            {(currentPrompt.format === 'county_clash' || currentPrompt.format === 'name_the_jam') && (() => {
              const landmark =
                currentPrompt.format === 'county_clash'
                  ? matchCountyLandmark(turnPrompt.countyName, turnPrompt.id)
                  : null;
              return (
                <Suspense fallback={null}>
                  {currentPrompt.format === 'county_clash' && turnPrompt.category && (
                    <div className="flex items-center gap-3">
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
                        theme={turnPrompt.musicTheme ?? turnPrompt.category}
                        era={turnPrompt.musicEra}
                      />
                    </div>
                  )}
                </Suspense>
              );
            })()}

            {isDare && (
              <p className="flex items-center gap-3 text-xl font-display text-accent">
                <AvatarMark avatarId={players[turnPlayerIdx].avatarId} size={40} />
                {copy.onTheSpotOther(players[turnPlayerIdx].name)}
              </p>
            )}

            {twinChoices && (
              <p className="text-sm font-semibold text-soft">
                {isGuessing && ownChoice !== null
                  ? copy.couplePartnerQuestion(players[1 - turnPlayerIdx]?.name ?? '')
                  : copy.coupleYourQuestion}
              </p>
            )}
            <h2 className="text-2xl font-question leading-snug">
              {formatPromptText(shownQuestion!.prompt, languageMix)}
            </h2>

            {localKind && (
              <IcebreakerRuleCard
                kind={localKind}
                tier={currentPrompt.tier}
                multiplier={isDouble ? 2 : 1}
                languageMix={languageMix}
                performerName={players[turnPlayerIdx].name}
                forTwo={mode === 'couples'}
              />
            )}
          </div>

          {bluffSubPhase === 'write' ? (
            <form onSubmit={handleSubmitLocalBluff} className="mt-auto space-y-3">
              <div className="space-y-1.5">
                <textarea
                  rows={3}
                  maxLength={80}
                  required
                  value={localBluffInput}
                  onChange={(e) => {
                    setLocalBluffInput(e.target.value);
                    setBluffError(null);
                  }}
                  placeholder={copy.bluffPlaceholder}
                  className="w-full p-4 rounded-xl bg-panel text-base text-fg focus:outline-none focus:border-accent"
                />
                <div className="text-right text-xs font-mono-tabular text-muted">
                  {localBluffInput.length}/80
                </div>
                {bluffError && (
                  <p role="alert" className="text-sm text-bad font-medium">
                    {bluffError}
                  </p>
                )}
              </div>
              <button
                type="submit"
                className="w-full min-h-[52px] rounded-xl bg-gold text-ink font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                <Send className="w-4 h-4" />
                {copy.saveBluffPassBtn}
              </button>
            </form>
          ) : bluffSubPhase === 'vote' && localBluffChoices.length > 0 ? (
            <div className="space-y-2.5 mt-auto">
              {localBluffChoices.map((b, idx) => {
                const isOwn = b.authorId === players[turnPlayerIdx].id;
                return (
                  <AnswerOptionTile
                    key={b.id}
                    text={b.text}
                    disabled={isOwn}
                    badgeText={isOwn ? copy.bluffYourOwnBadge : undefined}
                    onClick={() => {
                      if (isOwn) return;
                      submitCurrentPlayerPick({ bluffOptionId: b.id });
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5 mt-auto">
              {isDare && (
                <p className="text-sm text-muted">{mode === 'couples'
                    ? copy.onTheSpotPartner(players[1 - turnPlayerIdx]?.name ?? '')
                    : copy.askRoomVerdict(players[turnPlayerIdx].name)}</p>
              )}
              {isGuessing ? (
                <PartnerGuessChoices
                  options={questionFor(turnPlayerIdx).options}
                  partnerOptions={questionFor(1 - turnPlayerIdx).options}
                  partnerName={players[1 - turnPlayerIdx]?.name ?? ''}
                  ownChoice={ownChoice}
                  onOwnChoice={(idx) => {
                    soundFx.playTap();
                    setOwnChoice(idx);
                  }}
                  onGuess={(guess) => submitCurrentPlayerPick({ optionIndex: ownChoice ?? undefined, guessIndex: guess })}
                  languageMix={languageMix}
                />
              ) : localKind === 'most_likely' ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {players
                    .filter((_, i) => i !== turnPlayerIdx || canVoteForSelf(players.length))
                    .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => submitCurrentPlayerPick({ targetId: p.id })}
                      className="min-h-[54px] px-3 rounded-xl bg-panel flex items-center gap-2.5 hover:border-accent active:scale-[0.98] transition-transform"
                    >
                      <AvatarMark avatarId={p.avatarId} size={28} />
                      <span className="text-sm font-semibold truncate">{p.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                (isDare ? verdictLabels(languageMix === 'swahili') : questionFor(turnPlayerIdx).options).map((opt, idx) => (
                  <AnswerOptionTile
                    key={idx}
                    text={opt}
                    onClick={() => submitCurrentPlayerPick({ optionIndex: idx })}
                  />
                ))
              )}

              {currentPrompt.format === 'icebreaker' && (
                <button
                  onClick={() => submitCurrentPlayerPick({ skipped: true })}
                  className="w-full min-h-[44px] text-xs font-semibold text-muted hover:text-fg"
                >
                  {isDare ? copy.passDareBtn : copy.skipPromptZeroPenalty}
                </button>
              )}
            </div>
          )}
        </main>
      )}

      {/* ROUND REVEAL */}
      {stage === 'ROUND_REVEAL' && currentPrompt && (
        <main className="my-auto space-y-5">
          {partners ? (
            <div className="space-y-3">
              <h2 className="text-2xl font-display">
                {icebreakerResult?.headline ?? partnerHeadline(partners, languageMix === 'swahili')}
              </h2>
              <PartnerReveals partners={partners} languageMix={languageMix} />
            </div>
          ) : (
          <div className="p-6 rounded-2xl bg-panel border-3 border-good flex items-start justify-between gap-4">
            <div className="space-y-2.5 min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-good">
                  {icebreakerResult ? (mode === 'couples' ? copy.coupleResultLabel : copy.theResultLabel) : copy.answerCulturalNoteLabel}
                  {currentPrompt.category && (
                    <span className="ml-1 text-accent">
                      · {currentPrompt.countyName ? `${currentPrompt.countyName} · ` : ''}
                      {currentPrompt.category}
                    </span>
                  )}
                </p>
                {currentPrompt.isAiGenerated && (
                  <span className="text-xs text-muted">{copy.aiGeneratedTag}</span>
                )}
              </div>
              {icebreakerResult ? (
                <>
                  <h2 className="text-2xl font-display">{icebreakerResult.headline}</h2>
                  {!isDare && (
                    <ul className="text-sm text-muted space-y-0.5">
                      {icebreakerResult.tallies.map((t) => (
                        <li key={t.label}>
                          {t.label}
                          {t.detail ? (
                            <> · {t.detail}</>
                          ) : (
                            <>
                              : <span className="font-mono-tabular">{t.count}</span> {copy.voteWord(t.count)} (
                              {t.voterNames.join(', ')})
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <h2 className="text-2xl font-display">
                  {formatPromptAnswer(currentPrompt, languageMix)}
                </h2>
              )}
              <p className="text-sm text-muted leading-relaxed">
                {formatPromptCulturalNote(currentPrompt, languageMix)}
              </p>
            </div>
            <Suspense fallback={null}>
              {currentPrompt.format === 'county_clash' && (() => {
                const landmark = matchCountyLandmark(currentPrompt.countyName, currentPrompt.id);
                return (
                  <div className="flex items-start gap-2.5 shrink-0">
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
              {currentPrompt.pictureId && (
                <div className="w-36 sm:w-44 rounded-xl overflow-hidden shrink-0 hidden sm:block">
                  <ReferencePhoto photoId={currentPrompt.pictureId} languageMix={languageMix} />
                </div>
              )}
            </Suspense>
          </div>
          )}

          {localBluffReveal && (
            <div className="grid sm:grid-cols-2 gap-2.5">
              {localBluffReveal.map((b) => (
                <div
                  key={b.id}
                  className={`p-3.5 rounded-xl border ${
                    b.isReal
                      ? 'bg-leaf/15 border-good'
                      : 'bg-panel border-fg/10'
                  }`}
                >
                  <div className="text-sm font-semibold">{b.text}</div>
                  <div className="text-xs text-muted mt-1">
                    {b.isReal ? copy.trueMeaningLabel : copy.bluffByLabel(b.authorName ?? 'Player')} ·{' '}
                    <span className="font-mono-tabular">
                      {b.voterIds?.length ?? 0} {copy.voteWord(b.voterIds?.length ?? 0)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {roundEnding && (
            <div className="p-4 rounded-xl bg-pick text-fg" role="status">
              <p className="text-2xl font-display">{roundEnding.result}</p>
              {roundEnding.next && <p className="text-sm">{roundEnding.next}</p>}
            </div>
          )}

          <div className="space-y-2">
            {(totalsHidden ? players : [...players].sort((a, b) => b.score - a.score))
              .map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-panel"
                >
                  <div className="flex items-center gap-3">
                    <AvatarMark avatarId={p.avatarId} size={30} />
                    <span className="text-sm font-semibold">{p.name}</span>
                  </div>
                  <div className="font-mono-tabular text-sm">
                    {!totalsHidden && <span className="font-bold">{p.score} {copy.ptsUnit}</span>}
                    {(p.lastPointsDelta > 0 || totalsHidden) && (
                      <span className={`ml-2 ${p.lastPointsDelta > 0 ? 'text-good' : 'text-muted'}`}>+{p.lastPointsDelta}</span>
                    )}
                  </div>
                </div>
              ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => {
                setReportTwin(false);
                setReportOpen(true);
              }}
              className="min-h-[48px] px-4 rounded-xl bg-panel text-xs font-semibold text-muted hover:text-fg flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Flag className="w-3.5 h-3.5 text-accent" />
              {reportedIds[currentPrompt.id] ? copy.reportedDoneBtn : copy.reportQuestionBtn}
              {partners ? ` (${partners[0].name})` : ''}
            </button>
            {partners && currentPrompt.twin && (
              <button
                type="button"
                onClick={() => {
                  setReportTwin(true);
                  setReportOpen(true);
                }}
                className="min-h-[48px] px-4 rounded-xl bg-panel text-xs font-semibold text-muted hover:text-fg flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Flag className="w-3.5 h-3.5 text-accent" />
                {reportedIds[currentPrompt.twin.id] ? copy.reportedDoneBtn : copy.reportQuestionBtn} ({partners[1].name})
              </button>
            )}
            <button
              onClick={() => prepareRound(deck, roundIdx + 1)}
              className="flex-1 min-h-[52px] rounded-xl bg-gold text-ink font-bold text-base"
            >
              {roundIdx + 1 >= deck.length
                ? copy.seeFinalRecapBtn
                : coupleRound && !roundEnding
                  ? languageMix === 'swahili' ? 'Swali linalofuata' : 'Next question'
                  : copy.nextRoundBtn}
            </button>
          </div>
        </main>
      )}

      {/* PODIUM: third, then second. The next press shows the winner. */}
      {stage === 'PODIUM' && podiumSteps.length > 0 && (() => {
        const shown = podiumSteps.slice(0, podiumShown);
        const latest = shown[shown.length - 1];
        const sw = languageMix === 'swahili';
        return (
          <main className="my-auto space-y-6">
            <div key={latest.place} role="status" className="text-center space-y-1">
              <p className="text-lg font-semibold text-muted">{placeName(latest.place, sw)}</p>
              <h1 className="text-4xl font-display score-pop-anim">{joinNames(latest.players.map((p) => p.name), sw)}</h1>
            </div>
            <Suspense fallback={null}>
              <PodiumIllustration places={shown} revealing sw={languageMix === 'swahili'} />
            </Suspense>
            <button
              type="button"
              data-tv-primary={`podium-${podiumShown}`}
              onClick={showNextPlace}
              className="w-full min-h-[52px] rounded-xl bg-gold text-ink font-bold text-base"
            >
              {showPlaceLabel(podiumSteps[podiumShown]?.place ?? 1, sw)}
            </button>
          </main>
        );
      })()}

      {/* GAME OVER */}
      {stage === 'GAME_OVER' && (() => {
        const { champions, sorted, ranks, awards } = computeAwards(players);
        return (
          <main className="my-auto space-y-6">
            <CelebrationConfetti variant="victory" triggerKey={`local-go-${deck.length}`} />
            <div className="text-center space-y-2 p-5 rounded-2xl bg-panel border border-accent winner-golden-aura">
              <Crown className="w-8 h-8 text-accent mx-auto" aria-hidden="true" />
              <p className="text-xs font-semibold text-accent">{copy.passPlayComplete}</p>
              <h1 className="text-4xl font-display">
                {championHeadline(champions)}
              </h1>
              {carried && <p className="text-sm text-muted">{gamesTogetherLine(carried.games, languageMix === 'swahili')}</p>}
            </div>

            <Suspense fallback={null}>
              <PodiumIllustration places={podiumPlaces(players)} sw={languageMix === 'swahili'} />
            </Suspense>

            {awards.length > 0 && (
              <div className={`grid gap-3 ${({ 1: 'sm:grid-cols-1', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3' } as Record<number, string>)[awards.length]}`}>
                {awards.map((aw) => (
                  <div key={aw.key} className="p-4 rounded-xl bg-panel space-y-1">
                    <p className="text-xs text-muted">{aw.title}</p>
                    <p className="text-base font-display">{aw.name}</p>
                    <p className="text-xs text-accent">{aw.detail}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              {sorted.map((p, i) => {
                const isWinner = ranks[i] === 1 && p.score > 0;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                      isWinner
                        ? 'bg-panel border-accent winner-golden-aura'
                        : 'bg-panel border-fg/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isWinner ? (
                        <Crown
                          className="w-5 h-5 text-accent shrink-0"
                          aria-label="Winner"
                        />
                      ) : (
                        <span className="font-mono-tabular font-bold text-accent">#{ranks[i]}</span>
                      )}
                      <AvatarMark avatarId={p.avatarId} size={34} />
                      <span className="font-semibold truncate">{p.name}</span>
                    </div>
                    <span className="font-mono-tabular font-bold shrink-0">
                      {p.score} {copy.ptsUnit}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <button
                onClick={() => setRecapOpen(true)}
                className="min-h-[48px] rounded-xl bg-leaf text-paper font-semibold text-sm flex items-center justify-center gap-2"
              >
                <Share2 className="w-4 h-4" />
                {copy.downloadRecapBtn}
              </button>
              <button
                onClick={() => playAgain(offersScoreChoice({ players }))}
                className="min-h-[48px] rounded-xl bg-gold text-ink font-semibold text-sm flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                {offersScoreChoice({ players }) ? keepScoresLabel(languageMix === 'swahili') : copy.playAgainBtn}
              </button>
              {offersScoreChoice({ players }) && (
                <button
                  onClick={() => playAgain(false)}
                  className="sm:col-span-2 min-h-[48px] rounded-xl bg-well text-sm font-semibold text-fg"
                >
                  {startFreshLabel(languageMix === 'swahili')}
                </button>
              )}
            </div>

            <RecapCardModal
              open={recapOpen}
              onClose={() => setRecapOpen(false)}
              roomCode="LITE"
              mode={mode}
              players={players}
              languageMix={languageMix}
            />
          </main>
        );
      })()}

      <AgeGateModal
        open={ageGateTarget !== null}
        contextLabel={ageGateTarget === 'spice' ? 'Spicy questions' : 'No-limits questions'}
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
          questionId={reported.id}
          format={reported.format}
          promptText={formatPromptText(reported, languageMix)}
          source="pass_and_play"
          onClose={() => setReportOpen(false)}
          onReported={() =>
            setReportedIds((prev) => ({
              ...prev,
              [reported.id]: true,
            }))
          }
        />
      )}
    </div>
  );
}
