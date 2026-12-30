import { BRAND_NAME } from '../shared/brand';
import crypto from 'node:crypto';
import type { WebSocket } from 'ws';
import { COUNTY_FACTS, mergeStoredCountyFacts } from '../shared/countyFacts.ts';
import {
  buildCuratedDeck,
  HELD_BACK,
  CURATED_DECK,
  formatPromptAnswer,
  formatPromptCulturalNote,
  formatPromptOptions,
  formatPromptText,
  RECENT_PROMPT_MEMORY,
  suitablePrompts,
} from '../shared/decks.ts';
import { getCuratedPackMeta, getPackPrompts, isValidPackId, packForMode, type PackId } from '../shared/curatedPacks.ts';
import { coupleRoundAt, coupleRoundsOf, isDoubleQuestion, roundLeaders, type CoupleRoundState } from '../shared/coupleRounds.ts';
import { describePartner, partnerHeadline } from '../shared/partnerQuestions.ts';
import { mergeSeen, noteSeen, withSameQuestions } from '../shared/repeats.ts';
import { DEFAULT_ROUNDS, EVENT_TEMPLATES, normalizeEventName, normalizeFormats, normalizeRounds } from '../shared/events.ts';
import {
  canBeRated,
  fitNextQuestion,
  guessChance,
  learnedTier,
  nextRoomLevel,
  targetShare,
  toughnessOf,
  WILDCARD_CHANCE,
  type RoundResult,
} from '../shared/questionRating.ts';
import { QuestionRatings } from './questionRatings.ts';
import { MUSIC_CATALOG, mergeStoredSongs, songWording } from '../shared/musicCatalog.ts';
import {
  buildFriendCode,
  normalizeRegionGroup,
  normalizeRegionLabel,
  sortLeaderboardEntries,
  type DailyLeaderboardEntry,
} from '../shared/leaderboard.ts';
import {
  DARE_TIMER_MS,
  guessesPartner,
  canVoteForSelf,
  icebreakerKind,
  pickPerformer,
  scoreIcebreaker,
  type IcebreakerVote,
} from '../shared/icebreakerRules.ts';
import { formatGuess, parseGuess, scoreClosestGuesses } from '../shared/twistScoring.ts';
import { FirestoreStore } from './firestoreStore.ts';
import { sameAnswer } from '../shared/answerMatch.ts';
import { RANKED_FORMATS, RANKED_ROUNDS, type NightResult, type RankedOutcome, type RankedRoom } from '../shared/groups.ts';
import { containsProfanity } from './moderation.ts';
import {
  normalizeOwnCategory,
  ownQuestionsToPrompts,
  roundsWithOwn,
  type OwnCategory,
} from '../shared/ownQuestions.ts';
import {
  PHONE_ACTIONS,
  AVATAR_OPTIONS,
  COUNTY_FACT_CATEGORIES,
  MUSIC_ERAS,
  MUSIC_THEMES,
  DEFAULT_MUSIC_THEME,
  isMusicThemeFilter,
  TIER_POINTS,
  isBluffFormat,
  normalizeDifficulty,
  normalizeLanguageMix,
  type AdminCommunityRiddleView,
  type BluffOptionPublic,
  type CommunityRiddlePublic,
  type CommunityRiddleRecord,
  type ContributorProfile,
  type CountyFactItem,
  type DifficultyPreference,
  type EnergyLevel,
  type GamePhase,
  type IcebreakerSubType,
  type LanguageMix,
  type MusicEraFilter,
  type MusicThemeFilter,
  type OccasionType,
  type PairGame,
  type PlayMode,
  type PartnerReveal,
  type PlayerPublic,
  type PromptItem,
  type PublicRoomState,
  type QuestionReportRecord,
  type RoundRevealSummary,
  type SongCatalogItem,
  type RoundFormat,
} from '../shared/types.ts';
import { podiumBuildUp, type PodiumStep } from '../shared/podium.ts';
import { nameKey, LEFT_ROOM_CLOSE_CODE, SEAT_MOVED_CLOSE_CODE, type NameMatch } from '../shared/playerNames';

export function validateContributorContact(raw: string): {
  valid: boolean;
  normalized: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, normalized: '' };

  // Kenyan phone number strictly in +254 format (+2547XXXXXXXX or +2541XXXXXXXX)
  const phoneCompact = trimmed.replace(/[\s()-]/g, '');
  if (/^\+254[17]\d{8}$/.test(phoneCompact)) {
    return { valid: true, normalized: phoneCompact };
  }

  // Standard email format
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return { valid: true, normalized: trimmed.toLowerCase() };
  }

  return { valid: false, normalized: '' };
}

function normalizeRiddleForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/\bkitendawili\b/g, '')
    .replace(/\btega\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenJaccard(a: string, b: string): number {
  const wordsA = new Set(a.split(' ').filter((w) => w.length >= 3));
  const wordsB = new Set(b.split(' ').filter((w) => w.length >= 3));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let intersection = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) intersection += 1;
  }
  const union = wordsA.size + wordsB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

interface InternalPlayer extends PlayerPublic {
  socket: WebSocket | null;
  reconnectToken: string;
  /** Wrong answers in a row this game. Lets the room ease off when somebody is stuck. */
  missesInARow?: number;
  /** When this player's socket last closed; cleared on reconnect. */
  disconnectedAt?: number;
  /** They pressed a button to leave, rather than losing the connection. */
  leftOnPurpose?: boolean;
}

interface SubmissionRecord {
  optionIndex?: number;
  textAnswer?: string;
  targetPlayerId?: string;
  /** Guess my answer only: what this player thinks their partner chose. */
  partnerGuess?: number;
  bluffOptionId?: string;
  /** Una Uhakika? closest-guess rounds: the number the player typed. */
  numericGuess?: number;
  skipped?: boolean;
  submittedAt: number;
}

interface InternalRoom {
  code: string;
  hostSecret: string;
  hostSocket: WebSocket | null;
  /** The player whose phone can run the game. */
  controllerId: string | null;
  /** 'auto': the first player in. 'picked': chosen by the host. 'off': shared screen only. */
  controlMode: 'auto' | 'picked' | 'off';
  /** Everyone plays on their own phone and there is no shared screen. */
  onPhones: boolean;
  /** Phones only: the player who made the room. They keep their place and can always take control back. */
  ownerId: string | null;
  /** Phones only: what two players play. With more, it is always the group game. */
  pairGame: PairGame;
  /** Phones only: the two games on offer. The one that suits the players is copied into the room. */
  phoneGames: Record<PairGame, PhoneGame> | null;
  mode: PlayMode;
  occasion: OccasionType;
  energy: EnergyLevel;
  difficulty: DifficultyPreference;
  languageMix: LanguageMix;
  musicTheme: MusicThemeFilter;
  musicEra: MusicEraFilter;
  packId: PackId;
  /** The host's own choice of categories. When set, it takes the place of the pack. */
  formats: RoundFormat[] | null;
  /** Questions the host wrote for this event. */
  own: OwnCategory | null;
  eventName: string;
  totalRounds: number;
  roundIndex: number;
  phase: GamePhase;
  /** The places to reveal before the winner, lowest first, and how many are out. Fixed when the game ends. */
  podiumSteps: PodiumStep[];
  podiumShown: number;
  deck: PromptItem[];
  customDeck: PromptItem[];
  shuffledOptions: string[];
  shuffledCorrectIndex: number;
  /** Couples: the second partner, when they have a question of their own this time, and its choices. */
  twin: { ownerId: string; firstId: string; prompt: PromptItem; options: string[]; correctIndex: number } | null;
  bluffTexts: Map<string, string>; // playerId -> fake meaning
  bluffOptionsInternal: Array<{
    id: string;
    text: string;
    authorId: string;
    authorName: string;
    isReal: boolean;
  }>;
  tegaReadyIds: Set<string>;
  /** Dares only: the player on the spot this round. */
  performerId: string | null;
  performerTurns: Map<string, number>;
  /** Couples only: every score as it stood when this round began. */
  scoreBeforeRound: Map<string, number>;
  players: Map<string, InternalPlayer>;
  submissions: Map<string, SubmissionRecord>;
  reveal: RoundRevealSummary | null;
  timerEndsAt: number | null;
  timerDurationMs: number;
  roundStartedAt: number;
  phaseTimeout: ReturnType<typeof setTimeout> | null;
  /** Everything that suits this game, for swapping in a question that fits the room better. */
  pool: PromptItem[];
  /** Shown lately on this host's screen, oldest first. Sent by the screen itself. */
  recentIds: string[];
  /** What the players' phones have shown before: question id, and how many questions ago. */
  phoneSeen: Map<string, number>;
  /** How well the room is doing. Never saved. */
  level: number;
  /** Rounds waiting to be added to the question totals when the game ends. */
  results: RoundResult[];
  aiGenerationCount: number;
  lastActivityAt: number;
  isPaused: boolean;
  pausedRemainingMs: number | null;
  /** While paused: when the pause began. */
  pausedAt: number | null;
  /** How long this question has been paused in all, so that a pause never costs speed points. */
  pausedTotalMs: number;
  teamModeEnabled: boolean;
  teamNames: { A: string; B: string };
  teamAssignments: Map<string, 'A' | 'B'>;
  hypeEvent: { id: number; kind: 'cheer' | 'horn' | 'buzzer'; label: string } | null;
  ranked: RankedGame | null;
  /** How many earlier games the scores already include. 0 when this game starts from zero. */
  gamesInScores: number;
}

/** A Ranked night as it is played. Forgotten with the room; only the totals reach the group. */
interface RankedGame extends RankedRoom, Omit<NightResult, 'players'> {
  answersBy: Map<string, number>;
}

const freshRankedGame = () => ({ outcome: null, right: 0, asked: 0, categories: {}, answersBy: new Map<string, number>() });

type PhoneGame = Pick<InternalRoom, 'mode' | 'occasion' | 'formats' | 'totalRounds'>;

/** Fewer than this and a game on phones has nobody to play against. */
const MIN_PHONE_PLAYERS = 2;

/** Rounds that need a group: with two players there is no majority and no audience. */
const GROUP_ONLY: Array<IcebreakerSubType | undefined> = ['most_likely', 'dare_story'];

/** Long enough to unlock a phone. Past this, the room stops waiting for a player who has gone. */
const DROPPED_PHONE_WAIT_MS = 60_000;

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(existing: Map<string, InternalRoom>): string {
  for (let attempt = 0; attempt < 40; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
    }
    if (!existing.has(code)) return code;
  }
  return `EA${Math.floor(10 + Math.random() * 89)}`;
}

/** What every Ranked night is played with, whatever the host's screen asked for. */
const RANKED_SETTINGS = {
  mode: 'big_room',
  occasion: 'squad',
  energy: 'lit',
  difficulty: 'mixed',
  musicTheme: DEFAULT_MUSIC_THEME,
  musicEra: 'all',
  packId: 'all_star',
  formats: RANKED_FORMATS,
  own: null,
  totalRounds: RANKED_ROUNDS,
  pairGame: 'quiz',
} satisfies Partial<InternalRoom>;

/** Only questions with one right answer to pick. */
function isRankedPrompt(prompt: PromptItem): boolean {
  return (prompt.options?.length ?? 0) >= 3 && typeof prompt.correctIndex === 'number' && !prompt.isAiGenerated;
}

/** A typed-number question from the Una Uhakika? twist round. */
function isClosestGuessPrompt(prompt: PromptItem | undefined): boolean {
  return (
    prompt?.format === 'una_uhakika' &&
    prompt.twistKind === 'closest_guess' &&
    typeof prompt.numericAnswer === 'number'
  );
}

function shuffleWithCorrectIndex(options: string[], correctIndex: number): {
  options: string[];
  correctIndex: number;
} {
  const tagged = options.map((text, idx) => ({ text, isCorrect: idx === correctIndex }));
  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  return {
    options: tagged.map((t) => t.text),
    correctIndex: tagged.findIndex((t) => t.isCorrect),
  };
}

/** Compares two typed answers without minding capitals, punctuation or a leading "a" or "the". */
function answerKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(a|an|the) /, '');
}

const RIDDLE_ANSWERS = [
  'Kivuli (A shadow)', 'Yai (An egg)', 'Mwezi (The moon)', 'Mshumaa (A candle)', 'Moshi (Smoke)', 'Njia (A path)',
  'Ulimi (The tongue)', 'Macho (The eyes)', 'Jina (A name)', 'Konokono (A snail)', 'Nyota (Stars)', 'Mvua (Rain)',
];

/** Three wrong answers for a community riddle: other well-known riddle answers, always the same for one riddle. */
function riddleDecoys(id: string, answer: string): string[] {
  const words = new Set(answer.toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 2 && w !== 'the'));
  const pool = RIDDLE_ANSWERS.filter((a) => !a.toLowerCase().split(/[^\p{L}]+/u).some((w) => words.has(w)));
  const start = [...id].reduce((n, c) => n + c.charCodeAt(0), 0);
  return [0, 4, 8].map((step) => pool[(start + step) % pool.length]);
}

/** Strangers may be first into a pub quiz. On phones there is no shared screen to pick anybody on. */
function needsHostToPick(room: InternalRoom): boolean {
  return room.occasion === 'pub' && !room.onPhones;
}

export class GameEngine {
  private firestore = new FirestoreStore();
  private rooms = new Map<string, InternalRoom>();
  /**
   * How long a player who disconnects in the LOBBY is kept before being
   * removed. Long enough to forgive a phone sleeping or a page reload, short
   * enough that abandoned tabs do not clutter the roster. After the game starts
   * nobody is removed: their score must survive a reconnect.
   */
  public lobbyGhostGraceMs = 45_000;
  /** Adds a finished Ranked night to its group. Set by the server. */
  public onRankedNight: (groupId: string, result: NightResult) => RankedOutcome | null =
    () => null;
  private contributors = new Map<string, ContributorProfile>();
  private songs: SongCatalogItem[] = MUSIC_CATALOG.map((s) => ({
    ...s,
    options: [...s.options],
  }));
  private countyFacts: CountyFactItem[] = COUNTY_FACTS.map((f) => ({ ...f }));
  private readonly ratings = new QuestionRatings(this.firestore);
  private communityRiddles: CommunityRiddleRecord[] = [
    {
      id: 'comm-1',
      riddle: 'Kitendawili! "Popoo mbili zavuka mto." (Two areca nuts cross a river.)',
      answer: 'Macho (Eyes)',
      culturalNote: 'Your two eyes look across any river without ever getting wet.',
      authorName: 'Amina H.',
      county: 'Lamu',
      contributorId: 'contrib-seed-1',
      originCommunity: 'Swahili coast',
      sourceTeacher: 'Grandmother in Lamu Old Town',
      consentConfirmed: true,
      consentTimestamp: Date.now() - 86400000,
      status: 'approved',
      createdAt: Date.now() - 86400000,
    },
    {
      id: 'comm-2',
      riddle: 'Kitendawili! "Dada yangu mkubwa halali usiku wala mchana."',
      answer: 'Mto wa maji (A flowing river)',
      culturalNote: 'Rivers flow tirelessly day and night across the highlands.',
      authorName: 'Kamau W.',
      county: 'Nyeri',
      contributorId: 'contrib-seed-2',
      originCommunity: 'Kikuyu',
      sourceTeacher: 'Evening elder riddles in Nyeri',
      consentConfirmed: true,
      consentTimestamp: Date.now() - 43200000,
      status: 'approved',
      createdAt: Date.now() - 43200000,
    },
  ];
  private questionReports: QuestionReportRecord[] = [];
  private dailyLeaderboard = new Map<string, DailyLeaderboardEntry>();

  constructor() {
    this.contributors.set('contrib-seed-1', {
      id: 'contrib-seed-1',
      deviceId: 'seed-device-lamu',
      displayName: 'Amina H.',
      county: 'Lamu',
      contact: '+254700000101',
      trustLevel: 'new',
      contactedVerified: true,
      internalNotes: 'Seeded coastal heritage contributor.',
      stats: { totalSubmitted: 1, approvedCount: 1, rejectedCount: 0, reportsCount: 0 },
      lastConsentAt: Date.now() - 86400000,
      createdAt: Date.now() - 86400000,
      updatedAt: Date.now() - 86400000,
    });
    this.contributors.set('contrib-seed-2', {
      id: 'contrib-seed-2',
      deviceId: 'seed-device-nyeri',
      displayName: 'Kamau W.',
      county: 'Nyeri',
      contact: '+254700000102',
      trustLevel: 'new',
      contactedVerified: true,
      internalNotes: 'Seeded highland heritage contributor.',
      stats: { totalSubmitted: 1, approvedCount: 1, rejectedCount: 0, reportsCount: 0 },
      lastConsentAt: Date.now() - 43200000,
      createdAt: Date.now() - 43200000,
      updatedAt: Date.now() - 43200000,
    });

    // Periodically clean up inactive rooms (> 45 mins)
    setInterval(() => {
      const cutoff = Date.now() - 45 * 60 * 1000;
      for (const [code, room] of this.rooms.entries()) {
        if (room.lastActivityAt < cutoff) {
          if (room.phaseTimeout) clearTimeout(room.phaseTimeout);
          this.settleRatings(room);
          this.rooms.delete(code);
        }
      }
    }, 5 * 60 * 1000);
  }

  public async initPersistence(): Promise<void> {
    const loaded = await this.firestore.bootstrapAndSeed({
      songs: this.songs,
      countyFacts: this.countyFacts,
      communityRiddles: this.communityRiddles,
      contributors: Array.from(this.contributors.values()),
      questionReports: this.questionReports,
    });
    if (!loaded) return;

    if (loaded.songs) {
      this.songs = mergeStoredSongs(MUSIC_CATALOG, loaded.songs);
    }
    if (loaded.countyFacts) {
      this.countyFacts = mergeStoredCountyFacts(COUNTY_FACTS, loaded.countyFacts);
    }
    if (loaded.communityRiddles) {
      this.communityRiddles = loaded.communityRiddles;
    }
    if (loaded.contributors) {
      this.contributors.clear();
      for (const c of loaded.contributors) {
        this.contributors.set(c.id, c);
      }
    }
    if (loaded.questionReports) {
      this.questionReports = loaded.questionReports;
    }
    if (loaded.dailyLeaderboard) {
      this.dailyLeaderboard.clear();
      for (const entry of loaded.dailyLeaderboard) {
        if (entry?.id) {
          this.dailyLeaderboard.set(entry.id, entry);
        }
      }
    }
  }

  public getPersistenceStatus() {
    return this.firestore.getStatus();
  }

  /** The database connection, shared with other server modules such as host accounts. */
  public getStore(): FirestoreStore {
    return this.firestore;
  }

  public createRoom(params?: {
    mode?: PlayMode;
    occasion?: OccasionType;
    energy?: EnergyLevel;
    difficulty?: DifficultyPreference;
    languageMix?: LanguageMix;
    musicTheme?: MusicThemeFilter;
    musicEra?: MusicEraFilter;
    packId?: PackId | string;
    formats?: unknown;
    own?: unknown;
    eventName?: unknown;
    totalRounds?: number;
    onPhones?: unknown;
    /** Makes this a Ranked night: the settings are then fixed. */
    group?: { id: string; name: string } | null;
  }): { code: string; hostSecret: string } {
    const code = generateRoomCode(this.rooms);
    const hostSecret = crypto.randomBytes(8).toString('hex');
    const mode = params?.mode ?? 'squad';
    const occasion = params?.occasion ?? (mode === 'couples' ? 'couples' : 'squad');
    const energy = params?.energy ?? 'lit';
    const languageMix = normalizeLanguageMix(params?.languageMix);
    const musicTheme =
      isMusicThemeFilter(params?.musicTheme) ? params.musicTheme : DEFAULT_MUSIC_THEME;
    const musicEra =
      params?.musicEra && (params.musicEra === 'all' || MUSIC_ERAS.includes(params.musicEra))
        ? params.musicEra
        : 'all';
    const packId: PackId = isValidPackId(params?.packId) ? params.packId : 'all_star';
    const totalRounds = normalizeRounds(params?.totalRounds);

    const own = normalizeOwnCategory(params?.own);

    const room: InternalRoom = {
      code,
      hostSecret,
      hostSocket: null,
      mode,
      occasion,
      energy,
      difficulty: normalizeDifficulty(params?.difficulty),
      languageMix,
      musicTheme,
      musicEra,
      packId,
      // An empty list means the host's own questions and nothing else.
      formats: normalizeFormats(params?.formats) ?? (own ? [] : null),
      own,
      eventName: normalizeEventName(params?.eventName),
      totalRounds,
      roundIndex: 0,
      phase: 'LOBBY',
      podiumSteps: [],
      podiumShown: 0,
      deck: [],
      customDeck: [],
      shuffledOptions: [],
      shuffledCorrectIndex: 0,
      twin: null,
      bluffTexts: new Map(),
      bluffOptionsInternal: [],
      tegaReadyIds: new Set(),
      performerId: null,
      performerTurns: new Map(),
      scoreBeforeRound: new Map(),
      players: new Map(),
      submissions: new Map(),
      reveal: null,
      timerEndsAt: null,
      timerDurationMs: 0,
      roundStartedAt: 0,
      phaseTimeout: null,
      pool: [],
      recentIds: [],
      phoneSeen: new Map(),
      level: 0,
      results: [],
      aiGenerationCount: 0,
      lastActivityAt: Date.now(),
      isPaused: false,
      pausedRemainingMs: null,
      pausedAt: null,
      pausedTotalMs: 0,
      teamModeEnabled: false,
      teamNames: { A: 'Team Simba', B: 'Team Nyati' },
      teamAssignments: new Map(),
      hypeEvent: null,
      controllerId: null,
      controlMode: 'auto',
      onPhones: params?.onPhones === true,
      ownerId: null,
      pairGame: mode === 'couples' ? 'couples' : 'quiz',
      phoneGames: null,
      ranked: null,
      gamesInScores: 0,
    };
    if (params?.group) {
      Object.assign(room, RANKED_SETTINGS, {
        eventName: params.group.name,
        ranked: { groupId: params.group.id, name: params.group.name, ...freshRankedGame() },
      });
    } else if (room.onPhones) {
      const chosen: PhoneGame = { mode, occasion, formats: room.formats, totalRounds };
      const date = EVENT_TEMPLATES.find((t) => t.mode === 'couples')!;
      room.phoneGames = {
        couples:
          mode === 'couples'
            ? chosen
            : { mode: 'couples', occasion: 'couples', formats: date.formats, totalRounds: date.totalRounds },
        // "big_room", so nobody who has the link is turned away.
        quiz:
          mode === 'couples'
            ? { mode: 'big_room', occasion: 'squad', formats: room.formats, totalRounds: DEFAULT_ROUNDS }
            : { ...chosen, mode: 'big_room' },
      };
      this.settlePhoneGame(room);
    }

    this.rooms.set(code, room);
    return { code, hostSecret };
  }

  public checkAndRecordRoomAiGeneration(
    code: string,
    hostSecret: string
  ): { ok: boolean; status: number; error?: string } {
    const room = this.rooms.get(String(code || '').toUpperCase().trim());
    if (!room) {
      return { ok: false, status: 404, error: 'Room not found.' };
    }
    if (!hostSecret || hostSecret !== room.hostSecret) {
      return { ok: false, status: 403, error: 'Valid room hostSecret is required for AI round generation.' };
    }
    if (room.ranked) {
      return { ok: false, status: 400, error: 'A Ranked night has the same questions for everybody, so none can be added.' };
    }
    if (room.aiGenerationCount >= 5) {
      return {
        ok: false,
        status: 429,
        error: 'Limit reached: maximum 5 AI round generations per room.',
      };
    }
    room.aiGenerationCount += 1;
    room.lastActivityAt = Date.now();
    return { ok: true, status: 200 };
  }

  public getRoomSummary(code: string) {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) return null;
    return {
      code: room.code,
      mode: room.mode,
      occasion: room.occasion,
      energy: room.energy,
      phase: room.phase,
      playerCount: room.players.size,
    };
  }

  public approveAiPromptsForRoom(
    code: string,
    hostSecret: string,
    prompts: PromptItem[]
  ): { ok: boolean; error?: string; count?: number } {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) return { ok: false, error: 'Room not found.' };
    if (!hostSecret || hostSecret !== room.hostSecret) {
      return { ok: false, error: 'Invalid host credentials.' };
    }
    if (room.ranked) return { ok: false, error: 'Questions cannot be added to a Ranked night.' };
    const sanitized: PromptItem[] = prompts.slice(0, 6).map((p, idx) => ({
      id: typeof p.id === 'string' && p.id ? p.id : `ai-${Date.now()}-${idx}`,
      format: p.format,
      tier: p.tier || 'kati',
      modes: Array.isArray(p.modes) && p.modes.length > 0 ? p.modes : [room.mode],
      occasions: Array.isArray(p.occasions) && p.occasions.length > 0 ? p.occasions : [room.occasion],
      energies: Array.isArray(p.energies) && p.energies.length > 0 ? p.energies : [room.energy],
      prompt: String(p.prompt || '').slice(0, 220),
      options: Array.isArray(p.options) ? p.options.slice(0, 4).map((o) => String(o).slice(0, 120)) : [],
      correctIndex: typeof p.correctIndex === 'number' ? p.correctIndex : 0,
      answer: String(p.answer || (p.options?.[0] ?? '')).slice(0, 140),
      culturalNote: String(p.culturalNote || '').slice(0, 240),
      icebreakerSubType: p.icebreakerSubType,
      isAiGenerated: true,
      reviewed: true,
    }));
    room.customDeck = [...sanitized, ...room.customDeck];
    room.lastActivityAt = Date.now();
    this.broadcastRoomState(room);
    return { ok: true, count: sanitized.length };
  }

  private findDuplicateWarning(riddleText: string, excludeId?: string): string | null {
    const normNew = normalizeRiddleForMatch(riddleText);
    if (!normNew || normNew.length < 6) return null;

    for (const curated of CURATED_DECK) {
      if (curated.format !== 'kitendawili') continue;
      const normCur = normalizeRiddleForMatch(curated.prompt);
      if (!normCur) continue;
      const sim = tokenJaccard(normNew, normCur);
      const contains =
        normNew.length >= 12 &&
        normCur.length >= 12 &&
        (normCur.includes(normNew) || normNew.includes(normCur));
      if (normNew === normCur || contains || sim >= 0.55) {
        return `Close match with curated riddle (${curated.id}): "${curated.prompt}"`;
      }
    }

    for (const existing of this.communityRiddles) {
      if (existing.id === excludeId) continue;
      const normEx = normalizeRiddleForMatch(existing.riddle);
      if (!normEx) continue;
      const sim = tokenJaccard(normNew, normEx);
      const contains =
        normNew.length >= 12 &&
        normEx.length >= 12 &&
        (normEx.includes(normNew) || normNew.includes(normEx));
      if (normNew === normEx || contains || sim >= 0.55) {
        return `Close match with ${existing.status} riddle (${existing.id}) by ${existing.authorName}: "${existing.riddle}"`;
      }
    }

    return null;
  }

  private findOrCreateContributor(input: {
    deviceId: string;
    displayName: string;
    county: string;
    normalizedContact: string;
    consentTimestamp: number;
  }): ContributorProfile {
    const cleanDevice = input.deviceId.trim().slice(0, 64);
    for (const c of this.contributors.values()) {
      if (
        (cleanDevice && c.deviceId === cleanDevice) ||
        c.contact.toLowerCase() === input.normalizedContact.toLowerCase()
      ) {
        return c;
      }
    }

    const id = `contrib-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const created: ContributorProfile = {
      id,
      deviceId: cleanDevice || `anon-${id}`,
      displayName: input.displayName,
      county: input.county,
      contact: input.normalizedContact,
      trustLevel: 'new',
      contactedVerified: false,
      internalNotes: '',
      stats: {
        totalSubmitted: 0,
        approvedCount: 0,
        rejectedCount: 0,
        reportsCount: 0,
      },
      lastConsentAt: input.consentTimestamp,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    this.contributors.set(id, created);
    void this.firestore.saveContributor(created);
    return created;
  }

  private recalculateContributorTrust(contributor: ContributorProfile) {
    let approved = 0;
    let rejected = 0;
    for (const r of this.communityRiddles) {
      if (r.contributorId !== contributor.id) continue;
      if (r.status === 'approved') approved += 1;
      else if (r.status === 'rejected') rejected += 1;
    }
    contributor.stats.approvedCount = approved;
    contributor.stats.rejectedCount = rejected;
    if (contributor.trustLevel !== 'banned') {
      contributor.trustLevel = approved >= 5 && rejected === 0 ? 'trusted' : 'new';
    }
    contributor.updatedAt = Date.now();
  }

  public listCommunityRiddles(): CommunityRiddlePublic[] {
    return this.communityRiddles
      .filter((r) => r.status === 'approved')
      .map((r) => ({
        id: r.id,
        riddle: r.riddle,
        culturalNote: r.culturalNote,
        authorName: r.authorName,
        county: r.county,
        originCommunity: r.originCommunity,
        createdAt: r.createdAt,
      }));
  }

  public listAllCommunityRiddlesForAdmin(): AdminCommunityRiddleView[] {
    const statusOrder = { pending: 0, approved: 1, rejected: 2 };
    return [...this.communityRiddles]
      .map((r) => {
        const contributor = r.contributorId ? this.contributors.get(r.contributorId) ?? null : null;
        return {
          ...r,
          contributor: contributor
            ? { ...contributor, stats: { ...contributor.stats } }
            : null,
          duplicateWarning: r.status === 'pending' ? this.findDuplicateWarning(r.riddle, r.id) : null,
        };
      })
      .sort((a, b) => {
        if (statusOrder[a.status] !== statusOrder[b.status]) {
          return statusOrder[a.status] - statusOrder[b.status];
        }
        // Within pending queue, Trusted contributors appear first with a badge
        if (a.status === 'pending') {
          const aTrusted = a.contributor?.trustLevel === 'trusted' ? 0 : 1;
          const bTrusted = b.contributor?.trustLevel === 'trusted' ? 0 : 1;
          if (aTrusted !== bTrusted) return aTrusted - bTrusted;
        }
        return b.createdAt - a.createdAt;
      });
  }

  public submitCommunityRiddle(input: {
    riddle: string;
    answer: string;
    culturalNote: string;
    authorName: string;
    county: string;
    deviceId: string;
    normalizedContact: string;
    originCommunity?: string;
    sourceTeacher?: string;
    consentConfirmed: boolean;
    consentTimestamp?: number;
  }): { blocked: boolean; riddle?: CommunityRiddlePublic } {
    const now = input.consentTimestamp ?? Date.now();
    const contributor = this.findOrCreateContributor({
      deviceId: input.deviceId,
      displayName: input.authorName || 'Guest',
      county: input.county || 'Kenya',
      normalizedContact: input.normalizedContact,
      consentTimestamp: now,
    });

    // Silently block banned contributors without alerting them or exposing queue state
    if (contributor.trustLevel === 'banned') {
      return { blocked: true };
    }

    contributor.displayName = input.authorName || contributor.displayName;
    contributor.county = input.county || contributor.county;
    contributor.contact = input.normalizedContact;
    contributor.lastConsentAt = now;
    contributor.stats.totalSubmitted += 1;
    contributor.updatedAt = Date.now();

    const record: CommunityRiddleRecord = {
      id: `comm-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      riddle: input.riddle.startsWith('Kitendawili')
        ? input.riddle
        : `Kitendawili! "${input.riddle}"`,
      answer: input.answer,
      culturalNote: input.culturalNote || `Submitted by a ${BRAND_NAME} community contributor.`,
      authorName: input.authorName || 'Guest',
      county: input.county || 'Kenya',
      contributorId: contributor.id,
      originCommunity: input.originCommunity || undefined,
      sourceTeacher: input.sourceTeacher || undefined,
      consentConfirmed: input.consentConfirmed,
      consentTimestamp: now,
      status: 'pending',
      createdAt: Date.now(),
    };
    this.communityRiddles.unshift(record);
    void this.firestore.saveContributor(contributor);
    void this.firestore.saveCommunityRiddle(record);
    return {
      blocked: false,
      riddle: {
        id: record.id,
        riddle: record.riddle,
        culturalNote: record.culturalNote,
        authorName: record.authorName,
        county: record.county,
        originCommunity: record.originCommunity,
        createdAt: record.createdAt,
      },
    };
  }

  public moderateCommunityRiddle(
    id: string,
    status: 'approved' | 'rejected'
  ): CommunityRiddleRecord | null {
    const found = this.communityRiddles.find((r) => r.id === id);
    if (!found) return null;
    found.status = status;
    void this.firestore.saveCommunityRiddle(found);
    if (found.contributorId) {
      const contributor = this.contributors.get(found.contributorId);
      if (contributor) {
        this.recalculateContributorTrust(contributor);
        void this.firestore.saveContributor(contributor);
      }
    }
    return found;
  }

  public updateContributorAdminDetails(
    contributorId: string,
    patch: { contactedVerified?: boolean; internalNotes?: string }
  ): ContributorProfile | null {
    const contributor = this.contributors.get(contributorId);
    if (!contributor) return null;
    if (typeof patch.contactedVerified === 'boolean') {
      contributor.contactedVerified = patch.contactedVerified;
    }
    if (typeof patch.internalNotes === 'string') {
      contributor.internalNotes = patch.internalNotes.slice(0, 600);
    }
    contributor.updatedAt = Date.now();
    void this.firestore.saveContributor(contributor);
    return { ...contributor, stats: { ...contributor.stats } };
  }

  public setContributorBanned(contributorId: string, banned: boolean): ContributorProfile | null {
    const contributor = this.contributors.get(contributorId);
    if (!contributor) return null;
    if (banned) {
      contributor.trustLevel = 'banned';
    } else {
      contributor.trustLevel = 'new';
      this.recalculateContributorTrust(contributor);
    }
    contributor.updatedAt = Date.now();
    void this.firestore.saveContributor(contributor);
    return { ...contributor, stats: { ...contributor.stats } };
  }

  public submitQuestionReport(input: {
    questionId: string;
    format: string;
    promptText: string;
    reason: string;
    source: 'tv_host' | 'pass_and_play' | 'phone';
    roomCode?: string;
  }): QuestionReportRecord {
    const record: QuestionReportRecord = {
      id: `rep-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      questionId: input.questionId.slice(0, 80),
      format: input.format.slice(0, 40),
      promptText: input.promptText.slice(0, 220),
      reason: input.reason.slice(0, 240),
      source: input.source,
      roomCode: input.roomCode ? input.roomCode.slice(0, 12) : undefined,
      status: 'open',
      createdAt: Date.now(),
    };
    this.questionReports.unshift(record);
    void this.firestore.saveQuestionReport(record);

    // Track reports against the community riddle contributor if applicable
    const riddle = this.communityRiddles.find((r) => r.id === input.questionId);
    if (riddle?.contributorId) {
      const contributor = this.contributors.get(riddle.contributorId);
      if (contributor) {
        contributor.stats.reportsCount += 1;
        contributor.updatedAt = Date.now();
        void this.firestore.saveContributor(contributor);
      }
    }

    return record;
  }

  public listQuestionReports(): QuestionReportRecord[] {
    return [...this.questionReports].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      return b.createdAt - a.createdAt;
    });
  }

  public resolveQuestionReport(id: string): QuestionReportRecord | null {
    const found = this.questionReports.find((r) => r.id === id);
    if (!found) return null;
    found.status = 'resolved';
    void this.firestore.saveQuestionReport(found);
    return found;
  }

  public listDailyLeaderboard(todayKey?: string): DailyLeaderboardEntry[] {
    const effectiveToday =
      todayKey && /^\d{4}-\d{2}-\d{2}$/.test(todayKey)
        ? todayKey
        : new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(new Date());
    return sortLeaderboardEntries(
      Array.from(this.dailyLeaderboard.values()),
      'streak',
      effectiveToday
    );
  }

  public upsertDailyLeaderboardEntry(input: {
    ownerKey: string;
    displayName: unknown;
    avatarId: unknown;
    regionGroup: unknown;
    regionLabel: unknown;
    currentStreak: unknown;
    bestStreak: unknown;
    totalDaysPlayed: unknown;
    lastCompletedDate: unknown;
    lastScore: unknown;
    lastCorrectCount: unknown;
    lastTotalQuestions: unknown;
  }): { entry?: DailyLeaderboardEntry; error?: string } {
    const rawName = typeof input.displayName === 'string' ? input.displayName.trim().slice(0, 24) : '';
    if (rawName.length < 2) {
      return { error: 'Enter a display name of at least 2 characters.' };
    }

    const regionLabel = normalizeRegionLabel(input.regionLabel, normalizeRegionGroup(input.regionGroup));
    const regionGroup = normalizeRegionGroup(input.regionGroup, regionLabel);

    if (containsProfanity(rawName, regionLabel)) {
      return { error: 'Please keep leaderboard names and regions clean and respectful.' };
    }

    const dateStr = typeof input.lastCompletedDate === 'string' ? input.lastCompletedDate.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return { error: 'Complete today’s Daily Challenge before posting to the leaderboard.' };
    }

    const totalQuestionsRaw = Number(input.lastTotalQuestions);
    const lastTotalQuestions = Number.isFinite(totalQuestionsRaw)
      ? Math.min(12, Math.max(1, Math.round(totalQuestionsRaw)))
      : 6;

    const correctRaw = Number(input.lastCorrectCount);
    const lastCorrectCount = Number.isFinite(correctRaw)
      ? Math.min(lastTotalQuestions, Math.max(0, Math.round(correctRaw)))
      : 0;

    const scoreRaw = Number(input.lastScore);
    const lastScore = Number.isFinite(scoreRaw)
      ? Math.min(2000, Math.max(0, Math.round(scoreRaw)))
      : 0;

    const streakRaw = Number(input.currentStreak);
    const currentStreak = Number.isFinite(streakRaw)
      ? Math.min(3650, Math.max(0, Math.round(streakRaw)))
      : 0;

    const bestRaw = Number(input.bestStreak);
    const bestStreak = Math.max(
      currentStreak,
      Number.isFinite(bestRaw) ? Math.min(3650, Math.max(0, Math.round(bestRaw))) : currentStreak
    );

    const daysRaw = Number(input.totalDaysPlayed);
    const totalDaysPlayed = Number.isFinite(daysRaw)
      ? Math.min(3650, Math.max(1, Math.round(daysRaw)))
      : 1;

    const avatarId =
      typeof input.avatarId === 'string' && AVATAR_OPTIONS.some((a) => a.id === input.avatarId)
        ? input.avatarId
        : 'simba';

    const id = `dl_${crypto.createHash('sha256').update(input.ownerKey).digest('hex').slice(0, 20)}`;
    const existing = this.dailyLeaderboard.get(id);
    const friendCode = existing?.friendCode || buildFriendCode(id);

    const entry: DailyLeaderboardEntry = {
      id,
      friendCode,
      displayName: rawName,
      avatarId,
      regionGroup,
      regionLabel,
      currentStreak,
      bestStreak,
      totalDaysPlayed,
      lastCompletedDate: dateStr,
      lastScore,
      lastCorrectCount,
      lastTotalQuestions,
      updatedAt: Date.now(),
    };

    this.dailyLeaderboard.set(id, entry);
    void this.firestore.saveDailyLeaderboardEntry(entry);
    return { entry };
  }

  public listAdminContent() {
    const byTheme: Record<string, number> = {};
    for (const t of MUSIC_THEMES) byTheme[t] = 0;
    const byEra: Record<string, number> = {};
    for (const e of MUSIC_ERAS) byEra[e] = 0;
    for (const s of this.songs) {
      byTheme[s.theme] = (byTheme[s.theme] ?? 0) + 1;
      byEra[s.era] = (byEra[s.era] ?? 0) + 1;
    }

    const byCategory: Record<string, number> = {};
    for (const c of COUNTY_FACT_CATEGORIES) byCategory[c] = 0;
    for (const f of this.countyFacts) {
      byCategory[f.category] = (byCategory[f.category] ?? 0) + 1;
    }

    return {
      songs: this.songs,
      countyFacts: this.countyFacts,
      summary: {
        totalSongs: this.songs.length,
        reviewedSongs: this.songs.filter((s) => s.reviewed).length,
        byTheme,
        byEra,
        totalCountyFacts: this.countyFacts.length,
        reviewedCountyFacts: this.countyFacts.filter((f) => f.reviewed).length,
        uniqueCounties: new Set(this.countyFacts.map((f) => f.countyCode)).size,
        byCategory,
      },
    };
  }

  public getPublicCatalogs() {
    return {
      songs: this.songs.map(({ reviewerNote: _rn, source: _src, reviewed: _rev, ...gameplay }) => gameplay),
      countyFacts: this.countyFacts.map(
        ({ reviewerNote: _rn, source: _src, confidence: _conf, reviewed: _rev, ...gameplay }) => gameplay
      ),
    };
  }

  public updateSongAdmin(
    id: string,
    patch: Partial<
      Pick<
        SongCatalogItem,
        | 'title'
        | 'artist'
        | 'year'
        | 'country'
        | 'theme'
        | 'era'
        | 'clue'
        | 'options'
        | 'culturalNote'
        | 'source'
        | 'reviewed'
        | 'reviewerNote'
      >
    >
  ): SongCatalogItem | null {
    const song = this.songs.find((s) => s.id === id);
    if (!song) return null;
    const before = songWording(song);
    if (typeof patch.title === 'string' && patch.title.trim()) song.title = patch.title.trim().slice(0, 120);
    if (typeof patch.artist === 'string' && patch.artist.trim()) song.artist = patch.artist.trim().slice(0, 120);
    if (typeof patch.year === 'number' && Number.isFinite(patch.year)) song.year = Math.round(patch.year);
    if (typeof patch.country === 'string' && patch.country.trim()) song.country = patch.country.trim().slice(0, 60);
    if (patch.theme && MUSIC_THEMES.includes(patch.theme)) song.theme = patch.theme;
    if (patch.era && MUSIC_ERAS.includes(patch.era)) song.era = patch.era;
    if (typeof patch.clue === 'string' && patch.clue.trim()) song.clue = patch.clue.trim().slice(0, 320);
    if (Array.isArray(patch.options) && patch.options.length >= 2) {
      song.options = patch.options.slice(0, 4).map((o) => String(o).trim().slice(0, 120));
    }
    if (typeof patch.culturalNote === 'string') song.culturalNote = patch.culturalNote.trim().slice(0, 320);
    if (typeof patch.source === 'string') song.source = patch.source.trim().slice(0, 180);
    if (typeof patch.reviewed === 'boolean') song.reviewed = patch.reviewed;
    if (typeof patch.reviewerNote === 'string') song.reviewerNote = patch.reviewerNote.trim().slice(0, 240);
    if (songWording(song) !== before) song.editedInAdmin = true;
    void this.firestore.saveSong(song);
    return song;
  }

  public updateCountyFactAdmin(
    id: string,
    patch: Partial<
      Pick<
        CountyFactItem,
        | 'category'
        | 'fact'
        | 'questionPrompt'
        | 'answer'
        | 'culturalNote'
        | 'source'
        | 'confidence'
        | 'reviewed'
        | 'reviewerNote'
      >
    >
  ): CountyFactItem | null {
    const fact = this.countyFacts.find((f) => f.id === id);
    if (!fact) return null;
    if (patch.category && COUNTY_FACT_CATEGORIES.includes(patch.category)) fact.category = patch.category;
    if (typeof patch.fact === 'string' && patch.fact.trim()) fact.fact = patch.fact.trim().slice(0, 320);
    if (typeof patch.questionPrompt === 'string' && patch.questionPrompt.trim()) {
      fact.questionPrompt = patch.questionPrompt.trim().slice(0, 320);
    }
    if (typeof patch.answer === 'string' && patch.answer.trim()) fact.answer = patch.answer.trim().slice(0, 120);
    if (typeof patch.culturalNote === 'string') fact.culturalNote = patch.culturalNote.trim().slice(0, 320);
    if (typeof patch.source === 'string') fact.source = patch.source.trim().slice(0, 180);
    if (patch.confidence === 'high' || patch.confidence === 'medium') fact.confidence = patch.confidence;
    if (typeof patch.reviewed === 'boolean') fact.reviewed = patch.reviewed;
    if (typeof patch.reviewerNote === 'string') fact.reviewerNote = patch.reviewerNote.trim().slice(0, 240);
    void this.firestore.saveCountyFact(fact);
    return fact;
  }

  public approveAllHighConfidenceCountyFacts(): { updatedCount: number } {
    let updatedCount = 0;
    for (const fact of this.countyFacts) {
      if (fact.confidence === 'high' && !fact.reviewed) {
        fact.reviewed = true;
        updatedCount += 1;
        void this.firestore.saveCountyFact(fact);
      }
    }
    return { updatedCount };
  }

  public handleSocketMessage(ws: WebSocket, raw: string) {
    let msg: { type: string; [key: string]: unknown };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    const code = typeof msg.roomCode === 'string' ? msg.roomCode.toUpperCase().trim() : '';
    const room = this.rooms.get(code);
    if (!room) {
      ws.send(JSON.stringify({ type: 'error', message: 'Room not found. Check the 4-letter code.', roomGone: true }));
      return;
    }

    room.lastActivityAt = Date.now();

    switch (msg.type) {
      case 'host:attach': {
        if (msg.hostSecret !== room.hostSecret) {
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid host credentials.' }));
          return;
        }
        room.hostSocket = ws;
        this.sendStateToSocket(room, ws);
        break;
      }

      case 'host:remember': {
        // The shared screen knows what was shown lately. Sent in the lobby, so a
        // game started from a phone avoids repeats as well.
        if (msg.hostSecret !== room.hostSecret) return;
        this.setRecentIds(room, msg.recentIds);
        break;
      }

      case 'player:remember': {
        // Each phone knows what it has shown in earlier games, wherever those were hosted.
        const player = this.findVerifiedPlayer(room, ws, undefined, undefined);
        if (player) noteSeen(room.phoneSeen, this.cleanIds(msg.recentIds) ?? []);
        break;
      }

      case 'host:set_controller': {
        if (msg.hostSecret !== room.hostSecret) return;
        if (msg.playerId === null) {
          room.controlMode = 'off';
          room.controllerId = null;
        } else {
          const picked = room.players.get(String(msg.playerId));
          if (!picked || !picked.connected) return;
          room.controlMode = 'picked';
          room.controllerId = picked.id;
        }
        this.broadcastRoomState(room);
        break;
      }

      case 'player:control': {
        const player = this.findVerifiedPlayer(
          room,
          ws,
          msg.playerId as string | undefined,
          msg.reconnectToken as string | undefined
        );
        if (!player || player.id !== room.controllerId) return;
        // A press meant for the last screen must not act on this one.
        if (msg.phase !== room.phase || msg.roundIndex !== room.roundIndex) return;
        const action = PHONE_ACTIONS.find((a) => a === msg.action);
        if (!action) return;
        if (action === 'update_config' && room.phoneGames && (msg.pairGame === 'couples' || msg.pairGame === 'quiz')) {
          room.pairGame = msg.pairGame;
        }
        this.handleSocketMessage(
          ws,
          JSON.stringify({
            type: `host:${action}`,
            roomCode: room.code,
            hostSecret: room.hostSecret,
            podiumShown: msg.podiumShown,
            keepScores: msg.keepScores,
            // Only these settings can be changed from a phone.
            ...(action === 'update_config'
              ? { difficulty: msg.difficulty, languageMix: msg.languageMix }
              : {}),
            ...(action === 'set_controller' && typeof msg.targetPlayerId === 'string'
              ? { playerId: msg.targetPlayerId }
              : {}),
          })
        );
        break;
      }

      case 'player:take_control': {
        const player = this.findVerifiedPlayer(
          room,
          ws,
          msg.playerId as string | undefined,
          msg.reconnectToken as string | undefined
        );
        if (!player || !this.canTakeControl(room, player)) return;
        room.controllerId = player.id;
        this.broadcastRoomState(room);
        break;
      }

      case 'host:update_config': {
        if (msg.hostSecret !== room.hostSecret || room.phase !== 'LOBBY') return;
        if (room.ranked) {
          // Every group plays the same game. Only the language is theirs to choose.
          if (msg.languageMix) room.languageMix = normalizeLanguageMix(msg.languageMix);
          this.broadcastRoomState(room);
          break;
        }
        if (msg.mode) room.mode = msg.mode as PlayMode;
        if (msg.occasion) room.occasion = msg.occasion as OccasionType;
        if (msg.energy) room.energy = msg.energy as EnergyLevel;
        if (msg.difficulty) room.difficulty = normalizeDifficulty(msg.difficulty);
        if (msg.languageMix) room.languageMix = normalizeLanguageMix(msg.languageMix);
        if (typeof msg.musicTheme === 'string') {
          room.musicTheme =
            isMusicThemeFilter(msg.musicTheme) ? msg.musicTheme : DEFAULT_MUSIC_THEME;
        }
        if (typeof msg.musicEra === 'string') {
          room.musicEra =
            msg.musicEra === 'all' || MUSIC_ERAS.includes(msg.musicEra as (typeof MUSIC_ERAS)[number])
              ? (msg.musicEra as MusicEraFilter)
              : 'all';
        }
        const formats = normalizeFormats(msg.formats);
        if (formats) room.formats = formats;
        if (typeof msg.totalRounds === 'number') {
          room.totalRounds = normalizeRounds(msg.totalRounds);
        }
        this.broadcastRoomState(room);
        break;
      }

      case 'player:join': {
        const requestedId = typeof msg.playerId === 'string' ? msg.playerId : '';
        const providedToken = typeof msg.reconnectToken === 'string' ? msg.reconnectToken : '';
        const rawName = typeof msg.name === 'string' ? msg.name.trim().slice(0, 18) : '';
        // We chose this name, not the player, so a clash is ours to settle.
        const nameWasReplaced = Boolean(rawName) && containsProfanity(rawName);
        const cleanName = nameWasReplaced ? this.freeName(room, 'Sunny Guest') : rawName;
        const avatarId =
          typeof msg.avatarId === 'string' && AVATAR_OPTIONS.some((a) => a.id === msg.avatarId)
            ? msg.avatarId
            : this.leastUsedEmblem(room);

        // Verified reconnect using private reconnectToken only
        if (requestedId && room.players.has(requestedId)) {
          const existing = room.players.get(requestedId)!;
          if (!providedToken || providedToken !== existing.reconnectToken) {
            ws.send(
              JSON.stringify({
                type: 'error',
                message: 'Reconnect token missing or invalid. Please re-enter with your nickname.',
              })
            );
            return;
          }
          this.seatPlayer(room, existing, ws);
          return;
        }

        // A socket that already owns a player must never create a second one
        // (guards against a client sending player:join twice on one connection).
        for (const existing of room.players.values()) {
          if (existing.socket === ws) {
            ws.send(
              JSON.stringify({
                type: 'player:assigned',
                playerId: existing.id,
                reconnectToken: existing.reconnectToken,
              })
            );
            this.broadcastRoomState(room);
            return;
          }
        }

        if (!cleanName) {
          ws.send(JSON.stringify({ type: 'error', message: 'Enter a nickname to join the room.' }));
          return;
        }

        // Same name as somebody who dropped out: probably that person coming back
        // in another browser, which cannot know their token. Ask, never assume,
        // because two people can share a first name.
        const namesakes = Array.from(room.players.values()).filter(
          (p) => nameKey(p.name) === nameKey(cleanName)
        );
        const dropped = namesakes.find((p) => !p.connected);
        if (dropped && !nameWasReplaced) {
          if (msg.claimSeat === true) {
            this.seatPlayer(room, dropped, ws);
          } else {
            this.sendNameMatch(ws, dropped, 'dropped');
          }
          return;
        }

        // Room mode player capacity enforcement. Only CONNECTED players count:
        // a phone that dropped (app switch, reload, link opened in a second
        // browser) leaves a ghost behind, and counting ghosts locked real
        // guests out of squads and couples. A verified reconnect (above)
        // never reaches this check, so a dropped player can always return.
        const connectedCount = Array.from(room.players.values()).filter((p) => p.connected).length;
        // On phones, a third person only changes which game it will be, until it starts. After
        // that both places are kept, because a locked phone must find its partner still there.
        const couplesFull = !room.onPhones
          ? connectedCount >= 2
          : room.phase !== 'LOBBY' && room.players.size >= 2;
        if (room.mode === 'couples' && couplesFull) {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'Room is full (Couples mode holds 2 players max).',
            })
          );
          return;
        }
        if (room.mode === 'squad' && connectedCount >= 8) {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'Room is full (Squad mode holds 8 players max).',
            })
          );
          return;
        }

        const playing = namesakes.find((p) => p.connected);
        if (playing && !nameWasReplaced) {
          this.sendNameMatch(ws, playing, 'playing');
          return;
        }

        const stagePlayerCount = Array.from(room.players.values()).filter((p) => p.connected && !p.isAudience).length;
        const isAudience = room.mode === 'big_room' && stagePlayerCount >= 8;
        const playerId = `p-${crypto.randomBytes(4).toString('hex')}`;
        const reconnectToken = crypto.randomBytes(16).toString('hex');
        const newPlayer: InternalPlayer = {
          id: playerId,
          reconnectToken,
          name: cleanName,
          avatarId,
          score: 0,
          streak: 0,
          connected: true,
          spiceOptIn: false,
          hasResponded: false,
          isAudience,
          lastPointsDelta: 0,
          stats: {
            correctCount: 0,
            riddlesSolved: 0,
            bluffsFooled: 0,
            skippedCount: 0,
            fastestAnswerMs: null,
          },
          socket: ws,
        };
        room.players.set(playerId, newPlayer);
        if (room.onPhones && !room.ownerId && msg.hostSecret === room.hostSecret) {
          room.ownerId = playerId;
          room.controllerId = playerId;
        }
        if (!room.teamAssignments.has(playerId)) {
          let countA = 0;
          let countB = 0;
          for (const p of room.players.values()) {
            if (!p.connected || p.isAudience || p.id === playerId) continue;
            if (room.teamAssignments.get(p.id) === 'B') countB += 1;
            else countA += 1;
          }
          room.teamAssignments.set(playerId, countA <= countB ? 'A' : 'B');
        }
        ws.send(JSON.stringify({ type: 'player:assigned', playerId, reconnectToken }));
        this.broadcastRoomState(room);
        break;
      }

      case 'player:toggle_spice': {
        const player = this.findVerifiedPlayer(
          room,
          ws,
          msg.playerId as string | undefined,
          msg.reconnectToken as string | undefined
        );
        if (!player) return;
        player.spiceOptIn = !player.spiceOptIn;
        this.broadcastRoomState(room);
        break;
      }

      case 'host:start_game': {
        if (msg.hostSecret !== room.hostSecret) return;
        // Someone must actually be connected to play. Checked BEFORE removing
        // anyone, so a refused start never costs a dropped player their seat.
        const connectedPlayers = Array.from(room.players.values()).filter((p) => p.connected);
        if (connectedPlayers.length < 1) {
          ws.send(JSON.stringify({ type: 'error', message: 'Need at least 1 connected player in the room.' }));
          return;
        }
        if (room.onPhones && connectedPlayers.length < MIN_PHONE_PLAYERS) {
          ws.send(JSON.stringify({ type: 'error', message: 'Wait for one more person to join.' }));
          return;
        }
        // Leave dropped guests behind. Without this a guest who left during the
        // lobby grace period would sit in the game's roster and scoreboard.
        // Somebody whose points carry on keeps their place, unless they pressed Leave.
        // Lobby only: once a game is under way nobody is removed, so scores
        // survive a reconnect. A guest whose phone merely slept can still
        // rejoin mid-game, as a new player.
        if (room.phase === 'LOBBY') {
          for (const [id, p] of Array.from(room.players.entries())) {
            if (!p.connected && !this.keepsPlaceInLobby(room, p)) {
              room.players.delete(id);
              room.tegaReadyIds.delete(id);
            }
          }
        }
        this.setRecentIds(room, msg.recentIds);
        this.settlePhoneGame(room);
        this.startNewGame(room);
        break;
      }

      case 'player:tega_ready': {
        if (room.phase !== 'TEGA_RITUAL') return;
        const player = this.findVerifiedPlayer(
          room,
          ws,
          msg.playerId as string | undefined,
          msg.reconnectToken as string | undefined
        );
        if (!player) return;
        room.tegaReadyIds.add(player.id);
        const activeCount = this.getActivePlayers(room).length;
        if (room.tegaReadyIds.size >= Math.max(1, Math.ceil(activeCount * 0.6))) {
          this.enterQuestionActive(room);
        } else {
          this.broadcastRoomState(room);
        }
        break;
      }

      case 'host:open_riddle': {
        if (msg.hostSecret !== room.hostSecret || room.phase !== 'TEGA_RITUAL') return;
        this.enterQuestionActive(room);
        break;
      }

      case 'player:submit_bluff': {
        if (room.phase !== 'BLUFF_WRITE' || this.isForAnotherQuestion(room, msg)) return;
        const player = this.findVerifiedPlayer(
          room,
          ws,
          msg.playerId as string | undefined,
          msg.reconnectToken as string | undefined
        );
        if (!player || player.isAudience) return;
        const rawBluff = typeof msg.text === 'string' ? msg.text.trim().slice(0, 80) : '';
        if (!rawBluff) return;
        const bluffText = containsProfanity(rawBluff)
          ? 'Showing up late with mandazi to make peace'
          : rawBluff;
        const bluffKey = answerKey(bluffText);
        const bluffPrompt = room.deck[room.roundIndex];
        // Either language counts: a player may write in the one the question is not in.
        const realAnswers = bluffPrompt
          ? [formatPromptAnswer(bluffPrompt, 'english'), formatPromptAnswer(bluffPrompt, 'swahili')]
          : [];
        if (realAnswers.some((answer) => sameAnswer(answer, bluffText))) {
          ws.send(JSON.stringify({ type: 'error', message: 'That is too close to the real answer. Write a fake one.' }));
          return;
        }
        if ([...room.bluffTexts].some(([id, text]) => id !== player.id && answerKey(text) === bluffKey)) {
          ws.send(JSON.stringify({ type: 'error', message: 'Someone already wrote that. Try something else.' }));
          return;
        }
        // Idempotent overwrite if player submits again before phase closes
        room.bluffTexts.set(player.id, bluffText);
        player.hasResponded = true;

        if (this.everyoneResponded(room)) {
          this.buildBluffChoicesAndStartVote(room);
        } else {
          this.broadcastRoomState(room);
        }
        break;
      }

      case 'player:submit_answer': {
        if (room.phase !== 'QUESTION_ACTIVE' || this.isForAnotherQuestion(room, msg)) return;
        const player = this.findVerifiedPlayer(
          room,
          ws,
          msg.playerId as string | undefined,
          msg.reconnectToken as string | undefined
        );
        if (!player) return;
        // Idempotent guard: ignore duplicate answer in same round
        if (room.submissions.has(player.id)) return;

        const activePrompt = room.deck[room.roundIndex];
        if (
          isBluffFormat(activePrompt?.format) &&
          room.bluffOptionsInternal.length > 0 &&
          !msg.skipped
        ) {
          const chosen = room.bluffOptionsInternal.find((o) => o.id === msg.bluffOptionId);
          if (!chosen) return;
          if (chosen.authorId === player.id) {
            ws.send(JSON.stringify({ type: 'error', message: 'You cannot vote for your own bluff!' }));
            return;
          }
        }

        const breaker = icebreakerKind(activePrompt);
        const isPerformer = player.id === room.performerId;
        if (breaker === 'dare_story' && !msg.skipped) {
          if (isPerformer || (msg.optionIndex !== 0 && msg.optionIndex !== 1)) return;
        }
        if (breaker === 'most_likely' && !msg.skipped) {
          if (typeof msg.targetPlayerId !== 'string' || !room.players.has(msg.targetPlayerId)) return;
          if (msg.targetPlayerId === player.id && !canVoteForSelf(this.getActivePlayers(room).length)) {
            ws.send(JSON.stringify({ type: 'error', message: 'You cannot vote for yourself. Pick somebody else.' }));
            return;
          }
        }

        // Choices sent as numbers must be real choices. A guess may be missing, an answer may not.
        const isChoice = (raw: unknown, options: string[]): raw is number =>
          Number.isInteger(raw) && options[raw as number] !== undefined;
        const mine = this.questionOf(room, player.id).options;
        const partners = room.twin ? this.questionOf(room, player.id === room.twin.ownerId ? room.twin.firstId : room.twin.ownerId).options : mine;
        const guessing = guessesPartner(breaker, room.mode === 'couples');
        if (guessing && !msg.skipped && !isChoice(msg.optionIndex, mine)) return;

        let numericGuess: number | undefined;
        if (isClosestGuessPrompt(activePrompt) && !msg.skipped) {
          const parsed = parseGuess(msg.numericGuess);
          if (parsed === null) {
            ws.send(JSON.stringify({ type: 'error', message: 'Type a number, for example 1,250.' }));
            return;
          }
          numericGuess = parsed;
        }

        room.submissions.set(player.id, {
          numericGuess,
          optionIndex: typeof msg.optionIndex === 'number' ? msg.optionIndex : undefined,
          textAnswer: typeof msg.textAnswer === 'string' ? msg.textAnswer.trim() : undefined,
          targetPlayerId: typeof msg.targetPlayerId === 'string' ? msg.targetPlayerId : undefined,
          partnerGuess: guessing && isChoice(msg.partnerGuess, partners) ? msg.partnerGuess : undefined,
          bluffOptionId: typeof msg.bluffOptionId === 'string' ? msg.bluffOptionId : undefined,
          skipped: Boolean(msg.skipped),
          submittedAt: this.playClock(room),
        });
        player.hasResponded = true;

        const performerPassed = isPerformer && Boolean(msg.skipped);
        if (performerPassed || this.everyoneResponded(room)) {
          this.resolveActiveRound(room);
        } else {
          this.broadcastRoomState(room);
        }
        break;
      }

      case 'host:skip_prompt': {
        if (msg.hostSecret !== room.hostSecret) return;
        if (room.phase === 'BLUFF_WRITE') {
          this.buildBluffChoicesAndStartVote(room);
        } else if (room.phase === 'QUESTION_ACTIVE') {
          this.resolveActiveRound(room);
        }
        break;
      }

      case 'host:next_step': {
        if (msg.hostSecret !== room.hostSecret) return;
        // The TV and a phone pressed together: the second press must not skip a place.
        if (room.phase === 'PODIUM' && typeof msg.podiumShown === 'number' && msg.podiumShown !== room.podiumShown) return;
        if (room.phase === 'ROUND_REVEAL') {
          const round = this.coupleRound(room);
          if (round && round.question < round.questions) {
            // Scores wait for the end of the round, so its questions follow each other quickly.
            room.roundIndex += 1;
            this.startRound(room);
          } else if (room.roundIndex + 1 >= room.deck.length) {
            this.clearRoomTimer(room);
            this.settleRatings(room);
            room.podiumSteps = podiumBuildUp(Array.from(room.players.values()), room.mode);
            room.podiumShown = Math.min(1, room.podiumSteps.length);
            room.phase = room.podiumShown > 0 ? 'PODIUM' : 'GAME_OVER';
            this.broadcastRoomState(room);
          } else {
            this.clearRoomTimer(room);
            room.phase = 'SCOREBOARD';
            this.broadcastRoomState(room);
          }
        } else if (room.phase === 'SCOREBOARD') {
          room.roundIndex += 1;
          this.startRound(room);
        } else if (room.phase === 'PODIUM') {
          if (room.podiumShown < room.podiumSteps.length) room.podiumShown += 1;
          else room.phase = 'GAME_OVER';
          this.broadcastRoomState(room);
        }
        break;
      }

      case 'host:play_again': {
        // Only from the final screen: a second press must not count the same game twice.
        if (msg.hostSecret !== room.hostSecret || room.phase !== 'GAME_OVER') return;
        this.clearRoomTimer(room);
        // A Ranked night never carries points over, whatever the screen asks for.
        const keepScores = msg.keepScores === true && !room.ranked;
        room.gamesInScores = keepScores ? room.gamesInScores + 1 : 0;
        for (const p of room.players.values()) {
          if (!keepScores) p.score = 0;
          p.streak = 0;
          p.hasResponded = false;
          p.lastPointsDelta = 0;
          p.stats = {
            correctCount: 0,
            riddlesSolved: 0,
            bluffsFooled: 0,
            skippedCount: 0,
            fastestAnswerMs: null,
          };
        }
        room.roundIndex = 0;
        this.settleRatings(room);
        room.reveal = null;
        this.endPause(room);
        room.phase = 'LOBBY';
        this.broadcastRoomState(room);
        break;
      }

      case 'host:clear_scores': {
        // A change of mind after choosing to carry on with the scores.
        if (msg.hostSecret !== room.hostSecret || room.phase !== 'LOBBY') return;
        room.gamesInScores = 0;
        for (const p of room.players.values()) p.score = 0;
        this.broadcastRoomState(room);
        break;
      }

      case 'host:toggle_team_mode': {
        if (msg.hostSecret !== room.hostSecret) return;
        room.teamModeEnabled = !room.teamModeEnabled;
        if (room.teamModeEnabled) {
          this.ensureBalancedTeamAssignments(room);
        }
        this.broadcastRoomState(room);
        break;
      }

      case 'host:assign_team': {
        if (msg.hostSecret !== room.hostSecret) return;
        const targetId = typeof msg.playerId === 'string' ? msg.playerId : '';
        const team = msg.team === 'B' ? 'B' : msg.team === 'A' ? 'A' : null;
        if (!room.players.has(targetId)) return;
        const current = room.teamAssignments.get(targetId) ?? 'A';
        room.teamAssignments.set(targetId, team ?? (current === 'A' ? 'B' : 'A'));
        this.broadcastRoomState(room);
        break;
      }

      case 'host:shuffle_teams': {
        if (msg.hostSecret !== room.hostSecret) return;
        const activeIds = Array.from(room.players.values())
          .filter((p) => p.connected && !p.isAudience)
          .map((p) => p.id);
        for (let i = activeIds.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [activeIds[i], activeIds[j]] = [activeIds[j], activeIds[i]];
        }
        activeIds.forEach((id, idx) => {
          room.teamAssignments.set(id, idx % 2 === 0 ? 'A' : 'B');
        });
        this.broadcastRoomState(room);
        break;
      }

      case 'host:rename_team': {
        if (msg.hostSecret !== room.hostSecret) return;
        const team = msg.team === 'B' ? 'B' : 'A';
        const raw = typeof msg.name === 'string' ? msg.name.trim().slice(0, 18) : '';
        if (raw) {
          room.teamNames[team] = raw;
          this.broadcastRoomState(room);
        }
        break;
      }

      case 'host:pause_timer': {
        if (msg.hostSecret !== room.hostSecret) return;
        if (room.phase !== 'QUESTION_ACTIVE' && room.phase !== 'BLUFF_WRITE') return;
        if (!room.isPaused) {
          room.isPaused = true;
          room.pausedAt = Date.now();
          room.pausedRemainingMs = room.timerEndsAt ? Math.max(1000, room.timerEndsAt - Date.now()) : 10000;
          this.clearRoomTimer(room);
          room.timerEndsAt = null;
          this.broadcastRoomState(room);
        } else {
          const remainingMs = Math.max(1500, room.pausedRemainingMs ?? 10000);
          this.endPause(room);
          this.scheduleActiveTimer(room, remainingMs);
          this.broadcastRoomState(room);
        }
        break;
      }

      case 'host:extend_timer': {
        if (msg.hostSecret !== room.hostSecret) return;
        if (room.phase !== 'QUESTION_ACTIVE' && room.phase !== 'BLUFF_WRITE') return;
        const extraMs = Math.min(30000, Math.max(5000, Number(msg.ms) || 10000));
        if (room.isPaused) {
          room.pausedRemainingMs = Math.min(90000, (room.pausedRemainingMs ?? 10000) + extraMs);
        } else if (room.timerEndsAt) {
          const nextRemaining = Math.min(90000, Math.max(2000, room.timerEndsAt - Date.now() + extraMs));
          room.timerDurationMs = Math.max(room.timerDurationMs, nextRemaining);
          this.scheduleActiveTimer(room, nextRemaining);
        }
        this.broadcastRoomState(room);
        break;
      }

      case 'host:trigger_hype': {
        if (msg.hostSecret !== room.hostSecret) return;
        const kind =
          msg.kind === 'horn' ? 'horn' : msg.kind === 'buzzer' ? 'buzzer' : 'cheer';
        const label =
          kind === 'horn'
            ? 'Air horn'
            : kind === 'buzzer'
              ? 'Time is up'
              : 'Cheer';
        room.hypeEvent = {
          id: (room.hypeEvent?.id ?? 0) + 1,
          kind,
          label,
        };
        this.broadcastRoomState(room);
        break;
      }
    }
  }

  /** Give a player's place, with its marks, to this connection. */
  private seatPlayer(room: InternalRoom, player: InternalPlayer, ws: WebSocket) {
    const previous = player.socket;
    player.socket = ws;
    player.connected = true;
    player.disconnectedAt = undefined;
    ws.send(
      JSON.stringify({
        type: 'player:assigned',
        playerId: player.id,
        reconnectToken: player.reconnectToken,
      })
    );
    this.broadcastRoomState(room);
    // Tell an older page it was replaced, or it would sit there frozen.
    if (previous && previous !== ws) previous.close(SEAT_MOVED_CLOSE_CODE, 'Opened on another page');
  }

  private sendNameMatch(ws: WebSocket, player: InternalPlayer, status: NameMatch['status']) {
    const nameMatch: NameMatch = {
      status,
      name: player.name,
      avatarId: player.avatarId,
      score: player.score,
    };
    ws.send(
      JSON.stringify({
        type: 'error',
        message: `There is already a player called ${player.name} in this game. Choose a different name.`,
        nameMatch,
      })
    );
  }

  private freeName(room: InternalRoom, base: string): string {
    const taken = new Set(Array.from(room.players.values(), (p) => nameKey(p.name)));
    let name = base;
    for (let n = 2; taken.has(nameKey(name)); n += 1) name = `${base} ${n}`;
    return name;
  }

  public handleSocketClose(ws: WebSocket, closeCode?: number) {
    const leftOnPurpose = closeCode === LEFT_ROOM_CLOSE_CODE;
    for (const room of this.rooms.values()) {
      if (room.hostSocket === ws) {
        room.hostSocket = null;
      }
      let changed = false;
      for (const player of room.players.values()) {
        if (player.socket === ws) {
          player.socket = null;
          player.connected = false;
          player.disconnectedAt = Date.now();
          player.leftOnPurpose = leftOnPurpose;
          changed = true;
          if (room.phase === 'LOBBY') {
            const timer = setTimeout(
              () => this.pruneLobbyGhost(room.code, player.id),
              this.lobbyGhostGraceMs + 5
            );
            timer.unref?.();
          }
        }
      }
      if (!changed) continue;
      if (leftOnPurpose && this.everyoneResponded(room)) {
        // They were the last one the room was waiting for.
        if (room.phase === 'BLUFF_WRITE') this.buildBluffChoicesAndStartVote(room);
        else if (room.phase === 'QUESTION_ACTIVE') this.resolveActiveRound(room);
        else this.broadcastRoomState(room);
      } else {
        this.broadcastRoomState(room);
      }
    }
  }

  /**
   * Remove a player who disconnected in the lobby and never came back. Checks
   * the time of the LATEST disconnect, so a player who dropped, returned and
   * dropped again is not removed by the first drop's timer.
   */
  private pruneLobbyGhost(roomCode: string, playerId: string) {
    const room = this.rooms.get(roomCode);
    if (!room || room.phase !== 'LOBBY') return;
    const player = room.players.get(playerId);
    if (!player || this.keepsPlaceInLobby(room, player) || player.connected || player.disconnectedAt === undefined) return;
    if (Date.now() - player.disconnectedAt < this.lobbyGhostGraceMs) return;
    room.players.delete(playerId);
    room.tegaReadyIds.delete(playerId);
    this.broadcastRoomState(room);
  }

  /** Who is not cleared away when their phone drops out between games. */
  private keepsPlaceInLobby(room: InternalRoom, player: InternalPlayer): boolean {
    // Whoever made the room leaves this page to send the link.
    if (player.id === room.ownerId) return true;
    if (room.gamesInScores === 0 || player.score === 0 || player.leftOnPurpose) return false;
    // A couple is two people: a new partner takes the place of one who has gone.
    return room.mode !== 'couples' || room.players.size <= 2;
  }

  private findVerifiedPlayer(
    room: InternalRoom,
    ws: WebSocket,
    playerId?: string,
    reconnectToken?: string
  ): InternalPlayer | undefined {
    // 1. Socket bound directly to an authenticated player
    for (const p of room.players.values()) {
      if (p.socket === ws) {
        if (reconnectToken && reconnectToken !== p.reconnectToken) {
          return undefined;
        }
        return p;
      }
    }
    // 2. Fallback only when BOTH playerId and matching private reconnectToken are supplied
    if (playerId && reconnectToken && room.players.has(playerId)) {
      const p = room.players.get(playerId)!;
      if (p.reconnectToken === reconnectToken) {
        p.socket = ws;
        p.connected = true;
        p.disconnectedAt = undefined;
        return p;
      }
    }
    return undefined;
  }

  private setRecentIds(room: InternalRoom, raw: unknown) {
    room.recentIds = this.cleanIds(raw) ?? room.recentIds;
  }

  private cleanIds(raw: unknown): string[] | null {
    if (!Array.isArray(raw)) return null;
    return raw
      .filter((id): id is string => typeof id === 'string' && id.length <= 80)
      .slice(-RECENT_PROMPT_MEMORY);
  }

  /** The phone in control has gone, so another player in the room may carry on. */
  private canTakeControl(room: InternalRoom, player: InternalPlayer): boolean {
    if (player.id === room.ownerId) return true;
    if (needsHostToPick(room) || room.controlMode === 'off' || player.isAudience) return false;
    const holder = room.controllerId ? room.players.get(room.controllerId) : undefined;
    return !holder?.connected;
  }

  /**
   * Keeps somebody's phone in control: the first player in, unless the host chose.
   * In a pub strangers may join first, so nobody gets control until the host
   * picks them on the shared screen. A phone that drops out keeps its place.
   */
  private settleController(room: InternalRoom) {
    const holder = room.controllerId ? room.players.get(room.controllerId) : undefined;
    const allowed = !needsHostToPick(room) || room.controlMode === 'picked';
    if (holder && allowed) return;
    room.controllerId = null;
    if (needsHostToPick(room) || room.controlMode === 'off') return;
    const first = Array.from(room.players.values()).find((p) => p.connected && !p.isAudience);
    if (first) {
      room.controllerId = first.id;
      room.controlMode = 'auto';
    }
  }

  /** On phones, the number of players decides the game, until it starts. */
  private settlePhoneGame(room: InternalRoom) {
    if (!room.phoneGames || room.phase !== 'LOBBY') return;
    const two = this.getActivePlayers(room).length <= MIN_PHONE_PLAYERS;
    Object.assign(room, room.phoneGames[two ? room.pairGame : 'quiz']);
  }

  private getActivePlayers(room: InternalRoom): InternalPlayer[] {
    return Array.from(room.players.values()).filter((p) => p.connected);
  }

  /**
   * Whether the round can move on before its time is up. A phone that dropped out a moment
   * ago is usually locked or changing network, so it is still waited for.
   */
  private everyoneResponded(room: InternalRoom): boolean {
    const mayAnswer = (p: InternalPlayer) => room.phase !== 'BLUFF_WRITE' || !p.isAudience;
    if (!this.getActivePlayers(room).some(mayAnswer)) return false;
    return Array.from(room.players.values()).every((p) => {
      if (!mayAnswer(p) || p.hasResponded) return true;
      if (p.connected) return false;
      if (p.leftOnPurpose) return true;
      return Date.now() - (p.disconnectedAt ?? 0) >= DROPPED_PHONE_WAIT_MS;
    });
  }

  /** An answer that was held up on its way must not count for a later question. */
  private isForAnotherQuestion(room: InternalRoom, msg: Record<string, unknown>): boolean {
    if (typeof msg.promptId !== 'string') return false;
    return msg.promptId !== room.deck[room.roundIndex]?.id && msg.promptId !== room.twin?.prompt.id;
  }

  private isSpiceEnabled(room: InternalRoom): boolean {
    const players = Array.from(room.players.values());
    if (room.mode === 'couples') {
      const optedIn = players.filter((p) => p.spiceOptIn).length;
      return players.length >= 2 ? optedIn >= 2 : optedIn >= 1;
    }
    return room.energy === 'savage';
  }

  private startNewGame(room: InternalRoom) {
    this.clearRoomTimer(room);
    for (const p of room.players.values()) {
      if (room.gamesInScores === 0) p.score = 0;
      p.streak = 0;
      p.lastPointsDelta = 0;
      p.hasResponded = false;
    }
    room.roundIndex = 0;
    if (room.ranked) Object.assign(room.ranked, freshRankedGame());
    this.settleRatings(room);
    room.recentIds = mergeSeen(room.recentIds, room.phoneSeen).slice(-RECENT_PROMPT_MEMORY);
    room.performerTurns.clear();

    // Approved community riddles join the full mix and the riddle pack, not packs about something else
    const packTakesRiddles = !room.ranked && (room.formats ?? getCuratedPackMeta(room.packId).formats).includes('kitendawili');
    const approvedRiddles = packTakesRiddles
      ? this.communityRiddles.filter((cr) => cr.status === 'approved')
      : [];
    const communityPrompts: PromptItem[] = approvedRiddles.slice(0, 2).map((cr) => ({
      id: cr.id,
      format: 'kitendawili',
      tier: 'kati',
      modes: ['couples', 'squad', 'big_room'],
      occasions: ['couples', 'squad', 'family', 'pub'],
      energies: ['chill', 'lit'],
      prompt: cr.riddle,
      options: [cr.answer, ...riddleDecoys(cr.id, cr.answer)],
      correctIndex: 0,
      answer: cr.answer,
      acceptedKeywords: [cr.answer.toLowerCase()],
      culturalNote: cr.culturalNote,
      credit: `${cr.authorName} · ${cr.county}`,
      reviewed: true,
    }));

    const quizForTwo =
      room.onPhones && room.mode !== 'couples' && this.getActivePlayers(room).length <= MIN_PHONE_PLAYERS;
    const deal = {
      accept: room.ranked ? isRankedPrompt : quizForTwo ? (item: PromptItem) => !GROUP_ONLY.includes(icebreakerKind(item)) : undefined,
      mode: room.mode,
      occasion: room.occasion,
      energy: room.energy,
      difficulty: room.difficulty,
      totalRounds: this.plannedRounds(room),
      ownPrompts: ownQuestionsToPrompts(room.own),
      spiceEnabled: this.isSpiceEnabled(room),
      extraPrompts: [...room.customDeck, ...communityPrompts],
      musicTheme: room.musicTheme,
      musicEra: room.musicEra,
      songCatalog: this.songs,
      countyFacts: this.countyFacts,
      formats: room.formats,
      packItems: room.packId !== 'all_star' ? getPackPrompts(packForMode(room.packId, room.mode)) : undefined,
      recentIds: room.recentIds,
      tierOf: (item: PromptItem) => learnedTier(item, this.ratings.get(item.id)),
    };
    room.deck = buildCuratedDeck(deal);
    room.pool = suitablePrompts(deal);
    this.rememberShown(room, room.deck.slice(0, 1));

    this.startRound(room);
  }

  private rememberShown(room: InternalRoom, prompts: PromptItem[]) {
    const ids = prompts.filter((p) => !p.ownCategory).flatMap((p) => (p.twin ? [p.id, p.twin.id] : [p.id]));
    room.recentIds = [...room.recentIds.filter((id) => !ids.includes(id)), ...ids].slice(-RECENT_PROMPT_MEMORY);
  }

  /**
   * Notes how the room did, then makes sure the next question suits it. Only the next one is
   * changed; later ones wait until more is known.
   */
  private learnFromRound(room: InternalRoom, prompt: PromptItem, right: number) {
    if (room.twin) this.learnFromTwins(room, prompt, room.twin);
    let answers = 0;
    let passes = 0;
    const answered = new Set<string>();
    for (const [playerId, sub] of room.submissions) {
      if (sub.skipped) passes += 1;
      else {
        answers += 1;
        answered.add(playerId);
      }
    }

    let struggled = false;
    if (canBeRated(prompt) && !room.twin) {
      // In a bluffing round the choices are what the players wrote, less their own.
      const choices = isBluffFormat(prompt.format) ? room.bluffOptionsInternal.length - 1 : 0;
      const guess = choices > 1 ? 1 / choices : guessChance(prompt);
      const result: RoundResult = { prompt, answers, right, passes, guess };
      room.level = nextRoomLevel(room.level, room.results.length, result, toughnessOf(prompt, this.ratings.get(prompt.id)));
      room.results.push(result);
      struggled = answers > 0 && right / answers < 0.35;
    }
    if (prompt.format !== 'icebreaker') {
      for (const id of answered) {
        const player = room.players.get(id);
        if (player) player.missesInARow = player.streak > 0 ? 0 : (player.missesInARow ?? 0) + 1;
      }
    }

    const next = room.roundIndex + 1;
    const planned = room.deck[next];
    if (!planned) return;
    // Keep some surprise, but never straight after a round that went badly. Partners' questions
    // are dealt as an equal pair, so those stay as they are.
    // A Ranked night is not fitted to the room, or strong groups would get harder questions.
    if (!room.ranked && !planned.twin && (struggled || Math.random() >= WILDCARD_CHANCE)) {
      const stuck = this.getActivePlayers(room).some((p) => !p.isAudience && (p.missesInARow ?? 0) >= 3);
      room.deck[next] = fitNextQuestion({
        planned,
        pool: room.pool,
        others: room.deck.filter((_, i) => i !== next),
        // A new question is only swapped for another new one.
        avoid: new Set(withSameQuestions([...(room.recentIds.includes(planned.id) ? room.recentIds.slice(-HELD_BACK) : room.recentIds), ...room.deck.flatMap((d) => (d.twin ? [d.id, d.twin.id] : [d.id]))])),
        level: room.level,
        target: targetShare(room.difficulty, next / Math.max(1, room.deck.length - 1), stuck),
        difficulty: room.difficulty,
        totalsOf: this.ratings.get,
      });
    }
    this.rememberShown(room, [room.deck[next]]);
  }

  /** Two partners, two questions: each question learns only from the partner who had it. */
  private learnFromTwins(room: InternalRoom, prompt: PromptItem, twin: NonNullable<InternalRoom['twin']>) {
    for (const [playerId, item, correctIndex] of [
      [twin.firstId, prompt, room.shuffledCorrectIndex],
      [twin.ownerId, twin.prompt, twin.correctIndex],
    ] as const) {
      const sub = room.submissions.get(playerId);
      if (!sub || !canBeRated(item)) continue;
      const result: RoundResult = {
        prompt: item,
        answers: sub.skipped ? 0 : 1,
        right: !sub.skipped && sub.optionIndex === correctIndex ? 1 : 0,
        passes: sub.skipped ? 1 : 0,
        guess: guessChance(item),
      };
      room.level = nextRoomLevel(room.level, room.results.length, result, toughnessOf(item, this.ratings.get(item.id)));
      room.results.push(result);
    }
  }

  /** Adds a finished game to the question totals and forgets how the room did. */
  private settleRatings(room: InternalRoom) {
    for (const result of room.results) this.ratings.record(result, room.level);
    room.results = [];
    room.level = 0;
    for (const p of room.players.values()) p.missesInARow = 0;
  }

  /** Reads the saved totals the first time, then saves anything new. */
  public syncRatings(): Promise<void> {
    return this.ratings.sync();
  }

  /** For shutdown: count the games still being played, then save. */
  public async saveRatingsNow(): Promise<void> {
    for (const room of this.rooms.values()) this.settleRatings(room);
    await this.ratings.sync();
  }

  private ratedPrompts(): PromptItem[] {
    const community = this.communityRiddles.map((r) => ({ id: r.id, prompt: r.riddle, answer: r.answer, format: 'kitendawili', tier: 'kati' }) as PromptItem);
    return [...getPackPrompts('all_star'), ...community];
  }

  public getRatingsReport() {
    return this.ratings.report(this.ratedPrompts());
  }

  /** An admin looked: either the answer is right, or it was corrected and the count starts again. */
  public markQuestionChecked(id: string, corrected: boolean): boolean {
    const prompt = this.ratedPrompts().find((p) => p.id === id);
    if (!prompt) return false;
    if (corrected) this.ratings.reset(prompt);
    else this.ratings.markRight(id);
    void this.ratings.sync();
    return true;
  }

  /** For a player who chose no animal: the first one the fewest people in the room have. */
  private leastUsedEmblem(room: InternalRoom): string {
    const used = (id: string) => Array.from(room.players.values()).filter((p) => p.avatarId === id).length;
    return AVATAR_OPTIONS.reduce((best, a) => (used(a.id) < used(best.id) ? a : best)).id;
  }

  private plannedRounds(room: InternalRoom): number {
    return roundsWithOwn(room.totalRounds, room.formats?.length ?? 1, room.own?.questions.length ?? 0);
  }

  /** Which round of a couples game is being played. Null in every other game. */
  private coupleRound(room: InternalRoom): CoupleRoundState | null {
    return coupleRoundAt(coupleRoundsOf(room.deck, room.mode), room.roundIndex);
  }

  private roundWinners(room: InternalRoom): InternalPlayer[] {
    return roundLeaders(Array.from(room.players.values()).filter((p) => !p.isAudience), room.scoreBeforeRound);
  }

  private isDouble(room: InternalRoom): boolean {
    return room.deck.length > 0 && isDoubleQuestion(coupleRoundsOf(room.deck, room.mode), room.roundIndex, room.deck.length);
  }

  /** The question, choices and right answer for this player. Only partners can have different ones. */
  private questionOf(room: InternalRoom, playerId: string | undefined) {
    if (room.twin && playerId === room.twin.ownerId) return room.twin;
    return { prompt: room.deck[room.roundIndex], options: room.shuffledOptions, correctIndex: room.shuffledCorrectIndex };
  }

  /** What to show about each partner's own question once it is over. */
  private partnerReveals(room: InternalRoom, tallies: RoundRevealSummary['voteTallies']): PartnerReveal[] | undefined {
    const twin = room.twin;
    if (!twin) return undefined;
    return [twin.firstId, twin.ownerId].map((id) =>
      describePartner({
        playerId: id,
        name: room.players.get(id)?.name ?? '',
        ...this.questionOf(room, id),
        answer: room.submissions.get(id),
        tallies,
        mix: room.languageMix,
      })
    );
  }

  private startRound(room: InternalRoom) {
    this.clearRoomTimer(room);
    this.endPause(room);
    const prompt = room.deck[room.roundIndex];
    if (this.coupleRound(room)?.question === 1) {
      room.scoreBeforeRound = new Map(Array.from(room.players.values()).map((p) => [p.id, p.score]));
    }
    if (!prompt) {
      room.phase = 'GAME_OVER';
      this.broadcastRoomState(room);
      return;
    }

    room.submissions.clear();
    room.bluffTexts.clear();
    room.bluffOptionsInternal = [];
    room.tegaReadyIds.clear();
    room.reveal = null;
    room.performerId = null;
    for (const p of room.players.values()) {
      p.hasResponded = false;
      p.lastPointsDelta = 0;
    }

    // Prepare shuffled options for multiple-choice trivia
    const localizedOptions = formatPromptOptions(prompt, room.languageMix);
    if (isClosestGuessPrompt(prompt)) {
      // Typed-number round: phones show a number box, so there are no answer buttons.
      room.shuffledOptions = [];
      room.shuffledCorrectIndex = 0;
    } else if (prompt.twistKind === 'myth_fact' && localizedOptions) {
      // Keep "Kweli" above "Uongo" every time so players learn where each one is.
      room.shuffledOptions = [...localizedOptions];
      room.shuffledCorrectIndex = typeof prompt.correctIndex === 'number' ? prompt.correctIndex : 0;
    } else if (localizedOptions && typeof prompt.correctIndex === 'number') {
      const shuffled = shuffleWithCorrectIndex(localizedOptions, prompt.correctIndex);
      room.shuffledOptions = shuffled.options;
      room.shuffledCorrectIndex = shuffled.correctIndex;
    } else {
      room.shuffledOptions = localizedOptions ? [...localizedOptions] : [];
      room.shuffledCorrectIndex = 0;
    }

    room.twin = null;
    const [first, second] = Array.from(room.players.values()).filter((p) => p.connected && !p.isAudience);
    if (prompt.twin && first && second) {
      const options = formatPromptOptions(prompt.twin, room.languageMix) ?? [];
      const inOrder = prompt.twin.twistKind === 'myth_fact' || typeof prompt.twin.correctIndex !== 'number';
      const choices = inOrder
        ? { options: [...options], correctIndex: prompt.twin.correctIndex ?? 0 }
        : shuffleWithCorrectIndex(options, prompt.twin.correctIndex!);
      room.twin = { ownerId: second.id, firstId: first.id, prompt: prompt.twin, ...choices };
    }

    // Ritual opening for Kitendawili riddles!
    if (prompt.format === 'kitendawili') {
      room.phase = 'TEGA_RITUAL';
      room.timerDurationMs = 12000;
      room.timerEndsAt = Date.now() + room.timerDurationMs;
      room.phaseTimeout = setTimeout(() => {
        if (room.phase === 'TEGA_RITUAL') {
          this.enterQuestionActive(room);
        }
      }, room.timerDurationMs);
      this.broadcastRoomState(room);
      return;
    }

    // Bluff writing phase for Sheng Dictionary when >= 3 active non-audience players (otherwise fallback to multiple choice)
    const activeNonAudience = this.getActivePlayers(room).filter((p) => !p.isAudience);
    if (isBluffFormat(prompt.format) && activeNonAudience.length >= 3) {
      room.phase = 'BLUFF_WRITE';
      room.timerDurationMs = 28000;
      room.timerEndsAt = Date.now() + room.timerDurationMs;
      room.phaseTimeout = setTimeout(() => {
        if (room.phase === 'BLUFF_WRITE') {
          this.buildBluffChoicesAndStartVote(room);
        }
      }, room.timerDurationMs);
      this.broadcastRoomState(room);
      return;
    }

    this.enterQuestionActive(room);
  }

  private enterQuestionActive(room: InternalRoom) {
    this.clearRoomTimer(room);
    this.endPause(room);
    for (const p of room.players.values()) {
      p.hasResponded = false;
    }
    room.submissions.clear();
    room.phase = 'QUESTION_ACTIVE';
    room.roundStartedAt = Date.now();
    room.pausedTotalMs = 0;
    const prompt = room.deck[room.roundIndex];
    if (icebreakerKind(prompt) === 'dare_story') {
      const performer = pickPerformer(
        this.getActivePlayers(room).filter((p) => !p.isAudience),
        room.performerTurns
      );
      if (performer) {
        room.performerId = performer.id;
        room.performerTurns.set(performer.id, (room.performerTurns.get(performer.id) ?? 0) + 1);
        // The performer does not vote, so the round never waits for them. They can still pass.
        performer.hasResponded = true;
      }
    }
    room.timerDurationMs =
      prompt?.format === 'think_twice'
        ? 45000
        : icebreakerKind(prompt) === 'dare_story'
        ? DARE_TIMER_MS
        : guessesPartner(icebreakerKind(prompt), room.mode === 'couples')
        ? 45000
        : prompt?.format === 'icebreaker'
        ? 35000
        : 25000;
    room.timerEndsAt = Date.now() + room.timerDurationMs;

    room.phaseTimeout = setTimeout(() => {
      if (room.phase === 'QUESTION_ACTIVE') {
        this.resolveActiveRound(room);
      }
    }, room.timerDurationMs);

    this.broadcastRoomState(room);
  }

  private buildBluffChoicesAndStartVote(room: InternalRoom) {
    this.clearRoomTimer(room);
    const prompt = room.deck[room.roundIndex];
    if (!prompt) return;

    const realAnswer = formatPromptAnswer(prompt, room.languageMix);
    const options: InternalRoom['bluffOptionsInternal'] = [
      {
        id: 'real-meaning',
        text: realAnswer,
        authorId: 'system',
        authorName: 'Real answer',
        isReal: true,
      },
    ];

    for (const [playerId, text] of room.bluffTexts.entries()) {
      const player = room.players.get(playerId);
      if (!player) continue;
      // Avoid exact duplicate of real answer
      if (text.toLowerCase() === realAnswer.toLowerCase()) continue;
      options.push({
        id: `bluff-${playerId}`,
        text,
        authorId: playerId,
        authorName: player.name,
        isReal: false,
      });
    }

    // Top up with written decoys so there are always at least four answers to choose from
    const localizedOptions = formatPromptOptions(prompt, room.languageMix);
    if (options.length < 4 && localizedOptions) {
      for (let i = 1; i < localizedOptions.length && options.length < 4; i++) {
        if (options.some((o) => sameAnswer(o.text, localizedOptions[i]))) continue;
        options.push({
          id: `decoy-${i}`,
          text: localizedOptions[i],
          authorId: 'decoy',
          authorName: 'The game',
          isReal: false,
        });
      }
    }

    // Shuffle options
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }

    room.bluffOptionsInternal = options;
    this.enterQuestionActive(room);
  }

  private resolveActiveRound(room: InternalRoom) {
    this.clearRoomTimer(room);
    this.endPause(room);
    const prompt = room.deck[room.roundIndex];
    if (!prompt) return;

    const multiplier = this.isDouble(room) ? 2 : 1;
    const basePoints = TIER_POINTS[prompt.tier] * multiplier;
    const winners: RoundRevealSummary['winners'] = [];
    let voteTallies: RoundRevealSummary['voteTallies'] = undefined;
    let coupleMatched: boolean | undefined = undefined;
    let icebreakerHeadline: string | undefined = undefined;
    let bluffReveal: BluffOptionPublic[] | undefined = undefined;
    let correctResponders = 0;

    if (isBluffFormat(prompt.format) && room.bluffOptionsInternal.length > 0) {
      const voterMap = new Map<string, string[]>();
      for (const opt of room.bluffOptionsInternal) {
        voterMap.set(opt.id, []);
      }

      for (const [playerId, sub] of room.submissions.entries()) {
        const player = room.players.get(playerId);
        if (!player) continue;
        if (sub.skipped) {
          player.stats.skippedCount += 1;
          continue;
        }
        const chosen = room.bluffOptionsInternal.find((o) => o.id === sub.bluffOptionId);
        if (!chosen) continue;
        voterMap.get(chosen.id)?.push(playerId);

        if (chosen.isReal) {
          correctResponders += 1;
          const pts = 300 * multiplier;
          player.score += pts;
          player.streak += 1;
          player.lastPointsDelta += pts;
          player.stats.correctCount += 1;
          winners.push({ playerId, name: player.name, points: pts, reason: 'Picked the real answer' });
        } else if (chosen.authorId !== 'decoy' && chosen.authorId !== playerId) {
          // Author fooled another player!
          const author = room.players.get(chosen.authorId);
          if (author) {
            const foolPts = 150 * multiplier;
            author.score += foolPts;
            author.lastPointsDelta += foolPts;
            author.stats.bluffsFooled += 1;
            winners.push({
              playerId: author.id,
              name: author.name,
              points: foolPts,
              reason: `Fooled ${player.name}`,
            });
          }
          player.streak = 0;
        }
      }

      bluffReveal = room.bluffOptionsInternal.map((opt) => ({
        id: opt.id,
        text: opt.text,
        authorId: opt.authorId,
        authorName: opt.authorName,
        isReal: opt.isReal,
        voterIds: voterMap.get(opt.id) ?? [],
      }));
    } else if (prompt.format === 'icebreaker') {
      const kind = icebreakerKind(prompt) as IcebreakerSubType;
      const performer = room.performerId ? room.players.get(room.performerId) : undefined;
      const votes: IcebreakerVote[] = [];
      for (const [pid, sub] of room.submissions.entries()) {
        const player = room.players.get(pid);
        if (!player) continue;
        if (sub.skipped) {
          player.stats.skippedCount += 1;
          continue;
        }
        votes.push({
          voterId: pid,
          voterName: player.name,
          optionIndex: sub.optionIndex,
          targetId: sub.targetPlayerId,
          guessIndex: sub.partnerGuess,
        });
      }
      const result = scoreIcebreaker({
        kind,
        votes,
        options: room.shuffledOptions,
        optionsOf: (id) => this.questionOf(room, id).options,
        nameOf: (id) => room.players.get(id)?.name ?? 'Player',
        performer,
        performerPassed: Boolean(room.performerId && room.submissions.get(room.performerId)?.skipped),
        tierPoints: TIER_POINTS[prompt.tier],
        multiplier,
        sw: room.languageMix === 'swahili',
        forTwo: room.mode === 'couples',
      });
      for (const guess of result.guesses ?? []) {
        const player = room.players.get(guess.playerId);
        if (!player) continue;
        player.stats.partnerGuesses = (player.stats.partnerGuesses ?? 0) + 1;
        if (guess.right) {
          player.stats.partnerRight = (player.stats.partnerRight ?? 0) + 1;
          player.stats.correctCount += 1;
          player.streak += 1;
        } else {
          player.streak = 0;
        }
      }
      for (const award of result.awards) {
        const player = room.players.get(award.playerId);
        if (!player) continue;
        player.score += award.points;
        player.lastPointsDelta = award.points;
        if (result.coupleMatched) {
          player.streak += 1;
          player.stats.correctCount += 1;
        }
        winners.push({ ...award, name: player.name });
      }
      voteTallies = result.tallies;
      coupleMatched = result.coupleMatched;
      icebreakerHeadline = result.headline;
    } else if (isClosestGuessPrompt(prompt)) {
      // Una Uhakika? closest guess: nearest number wins, near misses earn partial points.
      const guessEntries: { playerId: string; guess: number; submittedAt: number }[] = [];
      for (const [playerId, sub] of room.submissions.entries()) {
        const player = room.players.get(playerId);
        if (!player) continue;
        if (sub.skipped || typeof sub.numericGuess !== 'number') {
          player.stats.skippedCount += 1;
          continue;
        }
        guessEntries.push({ playerId, guess: sub.numericGuess, submittedAt: sub.submittedAt });
      }

      const target = prompt.numericAnswer as number;
      const unitSuffix = prompt.unit ? ` ${prompt.unit}` : '';
      const results = scoreClosestGuesses(guessEntries, target, basePoints, prompt.scoreScale);
      const tallyMap = new Map<number, string[]>();

      for (const r of results) {
        const player = room.players.get(r.playerId);
        if (!player) continue;
        const entry = guessEntries.find((g) => g.playerId === r.playerId);
        const elapsedMs = Math.max(200, (entry?.submittedAt ?? room.roundStartedAt) - room.roundStartedAt);

        if (r.counted) {
          correctResponders += 1;
          player.streak += 1;
          player.stats.correctCount += 1;
          if (player.stats.fastestAnswerMs === null || elapsedMs < player.stats.fastestAnswerMs) {
            player.stats.fastestAnswerMs = elapsedMs;
          }
        } else {
          player.streak = 0;
        }

        if (r.points > 0) {
          player.score += r.points;
          player.lastPointsDelta = r.points;
          winners.push({
            playerId: r.playerId,
            name: player.name,
            points: r.points,
            reason: `${r.reason} (${formatGuess(r.guess)}${unitSuffix})`,
          });
        }

        if (!tallyMap.has(r.guess)) tallyMap.set(r.guess, []);
        tallyMap.get(r.guess)!.push(player.name);
      }

      const bestDiff = results.length > 0 ? Math.min(...results.map((r) => r.diff)) : null;
      voteTallies = Array.from(tallyMap.entries())
        .sort((a, b) => Math.abs(a[0] - target) - Math.abs(b[0] - target))
        .map(([value, voterNames]) => ({
          label: `Guessed ${formatGuess(value)}${unitSuffix}`,
          count: voterNames.length,
          voterNames,
          isWinner: bestDiff !== null && Math.abs(value - target) === bestDiff,
        }));
    } else {
      // Standard multiple-choice / kitendawili
      for (const [playerId, sub] of room.submissions.entries()) {
        const player = room.players.get(playerId);
        if (!player) continue;
        if (sub.skipped) {
          player.stats.skippedCount += 1;
          continue;
        }
        const elapsedMs = Math.max(200, sub.submittedAt - room.roundStartedAt);
        const own = this.questionOf(room, playerId);
        let isCorrect = false;
        if (typeof sub.optionIndex === 'number') {
          isCorrect = sub.optionIndex === own.correctIndex;
        } else if (sub.textAnswer && own.prompt.acceptedKeywords) {
          const norm = sub.textAnswer.toLowerCase();
          isCorrect = own.prompt.acceptedKeywords.some((kw) => norm.includes(kw));
        }

        if (isCorrect) {
          correctResponders += 1;
          const speedBonus = Math.max(0, Math.round(((room.timerDurationMs - elapsedMs) / room.timerDurationMs) * 80)) * multiplier;
          const streakBonus = player.streak >= 2 ? 50 * multiplier : 0;
          const pts = basePoints + speedBonus + streakBonus;
          player.score += pts;
          player.streak += 1;
          player.lastPointsDelta = pts;
          player.stats.correctCount += 1;
          if (prompt.format === 'kitendawili') {
            player.stats.riddlesSolved += 1;
          }
          if (player.stats.fastestAnswerMs === null || elapsedMs < player.stats.fastestAnswerMs) {
            player.stats.fastestAnswerMs = elapsedMs;
          }
          const reasonParts: string[] = [];
          if (speedBonus >= 40) reasonParts.push(`Fast answer (+${speedBonus})`);
          winners.push({
            playerId,
            name: player.name,
            points: pts,
            reason: reasonParts.length > 0 ? reasonParts.join(' · ') : 'Correct',
          });
        } else {
          player.streak = 0;
        }
      }
    }

    const round = this.coupleRound(room);
    if (round && round.question === round.questions) {
      const best = this.roundWinners(room);
      if (best.length === 1) best[0].stats.roundsWon = (best[0].stats.roundsWon ?? 0) + 1;
    }

    if (room.ranked) this.countRankedRound(room, room.ranked, prompt.format, correctResponders);
    this.learnFromRound(room, prompt, correctResponders);

    room.phase = 'ROUND_REVEAL';
    room.timerEndsAt = null;
    const partners = this.partnerReveals(room, voteTallies);
    room.reveal = {
      correctAnswer: icebreakerHeadline ?? (partners ? partnerHeadline(partners, room.languageMix === 'swahili') : formatPromptAnswer(prompt, room.languageMix)),
      partners,
      culturalNote: formatPromptCulturalNote(prompt, room.languageMix),
      category: prompt.category,
      countyName: prompt.countyName,
      winners: winners.sort((a, b) => b.points - a.points),
      voteTallies,
      coupleMatched,
      bluffOptions: bluffReveal,
    };

    this.broadcastRoomState(room);
  }

  /** Everybody in the room counts, so passing or saying nothing cannot raise a group's score. */
  private countRankedRound(room: InternalRoom, ranked: RankedGame, format: RoundFormat, right: number) {
    let asked = 0;
    for (const p of room.players.values()) {
      const sub = room.submissions.get(p.id);
      if (sub || p.connected) asked += 1;
      if (sub && !sub.skipped) ranked.answersBy.set(p.id, (ranked.answersBy.get(p.id) ?? 0) + 1);
    }
    ranked.right += right;
    ranked.asked += asked;
    const before = ranked.categories[format] ?? { right: 0, asked: 0 };
    ranked.categories[format] = { right: before.right + right, asked: before.asked + asked };
    if (room.roundIndex + 1 < room.deck.length) return;
    const players = [...ranked.answersBy.values()].filter((n) => n >= room.deck.length / 2).length;
    ranked.outcome = this.onRankedNight(ranked.groupId, { players, right: ranked.right, asked: ranked.asked, categories: ranked.categories });
  }

  /** A pause belongs to the question it was pressed on. */
  private endPause(room: InternalRoom) {
    if (room.pausedAt !== null) room.pausedTotalMs += Date.now() - room.pausedAt;
    room.isPaused = false;
    room.pausedRemainingMs = null;
    room.pausedAt = null;
  }

  /** The time now, with the pauses taken out: it stands still while the question is paused. */
  private playClock(room: InternalRoom): number {
    return (room.pausedAt ?? Date.now()) - room.pausedTotalMs;
  }

  private clearRoomTimer(room: InternalRoom) {
    if (room.phaseTimeout) {
      clearTimeout(room.phaseTimeout);
      room.phaseTimeout = null;
    }
  }

  private ensureBalancedTeamAssignments(room: InternalRoom) {
    const active = Array.from(room.players.values()).filter((p) => p.connected && !p.isAudience);
    let countA = 0;
    let countB = 0;
    for (const p of active) {
      const assigned = room.teamAssignments.get(p.id);
      if (assigned === 'A') countA += 1;
      else if (assigned === 'B') countB += 1;
    }
    for (const p of active) {
      if (!room.teamAssignments.has(p.id)) {
        if (countA <= countB) {
          room.teamAssignments.set(p.id, 'A');
          countA += 1;
        } else {
          room.teamAssignments.set(p.id, 'B');
          countB += 1;
        }
      }
    }
  }

  private scheduleActiveTimer(room: InternalRoom, remainingMs: number) {
    this.clearRoomTimer(room);
    room.timerEndsAt = Date.now() + remainingMs;
    room.phaseTimeout = setTimeout(() => {
      if (room.phase === 'BLUFF_WRITE') {
        this.buildBluffChoicesAndStartVote(room);
      } else if (room.phase === 'QUESTION_ACTIVE') {
        this.resolveActiveRound(room);
      }
    }, remainingMs);
  }

  private toPublicState(room: InternalRoom, viewerPlayerId?: string): PublicRoomState {
    // Each partner's phone gets that partner's question. The shared screen gets both.
    const { prompt, options: ownOptions } = this.questionOf(room, viewerPlayerId);
    const other = room.twin && this.questionOf(room, viewerPlayerId === room.twin.ownerId ? room.twin.firstId : room.twin.ownerId);
    const showOptions = room.phase === 'QUESTION_ACTIVE' || room.phase === 'ROUND_REVEAL';
    const players: PlayerPublic[] = Array.from(room.players.values())
      .map((p) => ({
        id: p.id,
        name: p.name,
        avatarId: p.avatarId,
        score: p.score,
        streak: p.streak,
        connected: p.connected,
        spiceOptIn: p.spiceOptIn,
        hasResponded: p.hasResponded,
        isAudience: p.isAudience,
        lastPointsDelta: p.lastPointsDelta,
        stats: p.stats,
      }))
      .sort((a, b) => b.score - a.score);

    const bluffChoices: BluffOptionPublic[] =
      room.phase === 'QUESTION_ACTIVE' && isBluffFormat(prompt?.format)
        ? room.bluffOptionsInternal.map((b) => ({
            id: b.id,
            text: b.text,
            isOwn: viewerPlayerId ? b.authorId === viewerPlayerId : false,
          }))
        : [];

    return {
      code: room.code,
      mode: room.mode,
      occasion: room.occasion,
      energy: room.energy,
      difficulty: room.difficulty,
      languageMix: room.languageMix,
      musicTheme: room.musicTheme,
      musicEra: room.musicEra,
      packId: room.packId,
      formats: room.formats,
      ownCategory: room.own ? { name: room.own.name, count: room.own.questions.length } : null,
      eventName: room.eventName,
      totalRounds: room.deck.length > 0 ? room.deck.length : this.plannedRounds(room),
      roundIndex: room.roundIndex,
      phase: room.phase,
      gamesInScores: room.gamesInScores,
      podium:
        room.phase === 'PODIUM'
          ? {
              shown: room.podiumSteps.slice(0, room.podiumShown),
              next: room.podiumSteps[room.podiumShown]?.place ?? 1,
            }
          : null,
      isDoublePoints: room.phase !== 'LOBBY' && this.isDouble(room),
      coupleRound: room.phase === 'LOBBY' ? null : this.coupleRound(room),
      roundWinners:
        room.phase === 'SCOREBOARD' && this.coupleRound(room) ? this.roundWinners(room).map((p) => p.name) : null,
      spiceActive: this.isSpiceEnabled(room),
      timerEndsAt: room.timerEndsAt,
      timerDurationMs: room.timerDurationMs,
      players,
      tegaReadyIds: Array.from(room.tegaReadyIds),
      currentPrompt: prompt
        ? {
            id: prompt.id,
            format: prompt.format,
            tier: prompt.tier,
            prompt: formatPromptText(prompt, room.languageMix),
            options:
              icebreakerKind(prompt) !== 'dare_story' &&
              showOptions
                ? ownOptions
                : undefined,
            icebreakerSubType: icebreakerKind(prompt),
            performerId: room.performerId ?? undefined,
            isSpicy: prompt.isSpicy,
            credit: prompt.credit,
            isAiGenerated: prompt.isAiGenerated,
            category: prompt.category,
            countyName: prompt.countyName,
            pictureId: prompt.pictureId,
            ownCategory: prompt.ownCategory,
            musicTheme: prompt.musicTheme,
            musicEra: prompt.musicEra,
            twistKind: prompt.twistKind,
            unit: isClosestGuessPrompt(prompt) ? prompt.unit : undefined,
          }
        : null,
      partnerPrompt:
        other && room.phase !== 'LOBBY'
          ? {
              id: other.prompt.id,
              prompt: formatPromptText(other.prompt, room.languageMix),
              options: showOptions ? other.options : [],
              pictureId: other.prompt.pictureId,
              category: other.prompt.category,
            }
          : null,
      promptOwners: room.twin ? [room.twin.firstId, room.twin.ownerId] : null,
      bluffChoices,
      received: viewerPlayerId
        ? { bluff: room.bluffTexts.has(viewerPlayerId), answer: room.submissions.has(viewerPlayerId) }
        : undefined,
      reveal: room.phase === 'ROUND_REVEAL' ? room.reveal : null,
      customDeckCount: room.customDeck.length,
      communityRiddlesCount: this.communityRiddles.filter((r) => r.status === 'approved').length,
      isPaused: room.isPaused,
      teamMode: (() => {
        if (!room.teamModeEnabled) return null;
        const assignments: Record<string, 'A' | 'B'> = {};
        let scoreA = 0;
        let scoreB = 0;
        for (const p of room.players.values()) {
          const team = room.teamAssignments.get(p.id) ?? 'A';
          assignments[p.id] = team;
          if (!p.isAudience) {
            if (team === 'B') scoreB += p.score;
            else scoreA += p.score;
          }
        }
        return {
          enabled: true,
          names: { ...room.teamNames },
          assignments,
          scores: { A: scoreA, B: scoreB },
        };
      })(),
      hypeEvent: room.hypeEvent,
      controllerId: room.controllerId,
      onPhones: room.onPhones,
      ranked: room.ranked && { groupId: room.ranked.groupId, name: room.ranked.name, outcome: room.ranked.outcome },
      ownerId: room.ownerId,
      pairGame: room.pairGame,
    };
  }

  private sendStateToSocket(room: InternalRoom, ws: WebSocket, viewerPlayerId?: string) {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify({ type: 'room:state', state: this.toPublicState(room, viewerPlayerId) }));
    }
  }

  private broadcastRoomState(room: InternalRoom) {
    this.settlePhoneGame(room);
    this.settleController(room);
    if (room.hostSocket && room.hostSocket.readyState === room.hostSocket.OPEN) {
      this.sendStateToSocket(room, room.hostSocket);
    }
    for (const player of room.players.values()) {
      if (player.socket && player.socket.readyState === player.socket.OPEN) {
        this.sendStateToSocket(room, player.socket, player.id);
      }
    }
  }
}
