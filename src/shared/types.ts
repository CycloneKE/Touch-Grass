import type { RankedRoom } from './groups.ts';
import type { PodiumState } from './podium.ts';
import type { CoupleRoundState } from './coupleRounds.ts';

export type PlayMode = 'couples' | 'squad' | 'big_room';
export type OccasionType = 'couples' | 'squad' | 'family' | 'icebreaker' | 'pub';
export type EnergyLevel = 'chill' | 'lit' | 'savage';
export type LanguageMix = 'english' | 'swahili';

export function normalizeLanguageMix(raw: unknown): LanguageMix {
  return raw === 'swahili' ? 'swahili' : 'english';
}

export type DifficultyTier = 'rahisi' | 'kati' | 'ngumu';

/**
 * How hard the host wants the game. Separate from EnergyLevel, which is about mood
 * and how personal the questions get.
 *  - easy:  mostly easy questions, never a hard one
 *  - mixed: starts gently and gets harder towards the double-points finale
 *  - hard:  never an easy question, hard ones first in line
 */
export type DifficultyPreference = 'easy' | 'mixed' | 'hard';

export const DIFFICULTY_LABELS: Record<DifficultyPreference, string> = {
  easy: 'Easy',
  mixed: 'Mixed',
  hard: 'Hard',
};

export function normalizeDifficulty(raw: unknown): DifficultyPreference {
  return raw === 'easy' || raw === 'hard' ? raw : 'mixed';
}

export type RoundFormat =
  | 'kitendawili'
  | 'sheng_bluff'
  | 'kcpe_revenge'
  | 'matatu_madness'
  | 'mama_mboga'
  | 'name_the_jam'
  | 'county_clash'
  | 'una_uhakika'
  | 'music_history'
  | 'roots'
  | 'made_in_africa'
  | 'think_twice'
  | 'bluff_facts'
  | 'pub_nostalgia'
  | 'guess_reference'
  | 'football'
  | 'sports'
  | 'movies'
  | 'pop_culture'
  | 'online_life'
  | 'icebreaker';

/**
 * The three flavours of the "Una Uhakika?" (Are you sure?) twist round:
 *  - trap: an easy-looking Kenya question where the obvious answer is wrong
 *  - myth_fact: players call a popular belief Kweli (fact) or Uongo (myth)
 *  - closest_guess: players type a number; the nearest guess wins
 */
export type TwistKind = 'trap' | 'myth_fact' | 'closest_guess';

export type IcebreakerSubType =
  | 'know_me'
  | 'couple_match'
  | 'most_likely'
  | 'would_you_rather'
  | 'dare_story';

export const MUSIC_THEMES = [
  'Gengetone',
  'Sheng Hip-Hop',
  'Kapuka',
  'Benga and Ohangla',
  'Kenya by Region',
  'Kenyan Love Songs',
  'Gospel',
  'Bongo Flava',
  'Afrobeats (Nigeria and Ghana)',
  'Amapiano (South Africa)',
  'Congolese Rhumba',
  'Global Hits',
] as const;

export type MusicTheme = (typeof MUSIC_THEMES)[number];

export const MUSIC_ERAS = [
  'Classics (before 2000)',
  '2000s',
  '2010s',
  '2020s',
] as const;

export type MusicEra = (typeof MUSIC_ERAS)[number];

/** 'kenya' = songs from Kenya only, any style. */
export type MusicThemeFilter = 'all' | 'kenya' | MusicTheme;
/** Playtests loved the local content, so games start with Kenyan songs. Hosts can still pick 'all'. */
export const DEFAULT_MUSIC_THEME: MusicThemeFilter = 'kenya';

export function isMusicThemeFilter(value: unknown): value is MusicThemeFilter {
  return value === 'all' || value === 'kenya' || MUSIC_THEMES.includes(value as MusicTheme);
}
export type MusicEraFilter = 'all' | MusicEra;

export interface SongCatalogItem {
  id: string;
  title: string;
  artist: string;
  year: number;
  country: string;
  regionGroup: 'kenya' | 'africa' | 'global';
  theme: MusicTheme;
  era: MusicEra;
  clue: string;
  options: string[]; // index 0 is the correct answer matching clue
  culturalNote: string;
  source: string;
  reviewed: boolean;
  reviewerNote: string;
  /** Set when someone rewrites the song in the admin page, so app updates keep their version. */
  editedInAdmin?: boolean;
}

export const COUNTY_FACT_CATEGORIES = [
  'History',
  'Geography',
  'Tourism',
  'Economy',
  'Culture and Food',
] as const;

export type CountyFactCategory = (typeof COUNTY_FACT_CATEGORIES)[number];

export interface CountyFactItem {
  id: string;
  countyCode: string;
  county: string;
  category: CountyFactCategory;
  fact: string;
  questionPrompt: string;
  answer: string;
  answerGroup: string; // groups compatible distractors from other counties
  culturalNote: string;
  source: string;
  confidence: 'high' | 'medium';
  reviewed: boolean;
  reviewerNote?: string;
}

export const RIDDLE_ORIGIN_OPTIONS = [
  'Kikuyu',
  'Luo',
  'Swahili coast',
  'Kamba',
  'Luhya',
  'Kalenjin',
  'Maasai',
  'Mijikenda',
  'Somali',
  'Other',
] as const;

export type RiddleOriginCommunity = (typeof RIDDLE_ORIGIN_OPTIONS)[number];
export type ContributorTrustLevel = 'new' | 'trusted' | 'banned';

export interface ContributorProfile {
  id: string;
  deviceId: string;
  displayName: string;
  county: string;
  contact: string; // private +254 phone or email, never exposed publicly
  trustLevel: ContributorTrustLevel;
  contactedVerified: boolean;
  internalNotes: string;
  stats: {
    totalSubmitted: number;
    approvedCount: number;
    rejectedCount: number;
    reportsCount: number;
  };
  lastConsentAt: number;
  createdAt: number;
  updatedAt: number;
}

/** How a question should land. The dealer uses it so that a game does not stay on one note. */
export type QuestionMood = 'funny' | 'surprising' | 'moving' | 'proud';

export interface PromptItem {
  id: string;
  format: RoundFormat;
  tier: DifficultyTier;
  modes: PlayMode[];
  occasions: OccasionType[];
  energies: EnergyLevel[];
  prompt: string;
  shengPrompt?: string;
  englishPrompt?: string;
  swahiliPrompt?: string;
  options?: string[];
  swahiliOptions?: string[];
  correctIndex?: number;
  answer: string;
  swahiliAnswer?: string;
  acceptedKeywords?: string[];
  culturalNote: string;
  swahiliCulturalNote?: string;
  icebreakerSubType?: IcebreakerSubType;
  isSpicy?: boolean;
  credit?: string;
  isAiGenerated?: boolean;
  reviewed?: boolean;
  reviewerNote?: string;
  /** 1 (Very Hard) to 5 (Very Easy) rating of how easy this prompt is to answer correctly. */
  easinessScore?: 1 | 2 | 3 | 4 | 5;
  mood?: QuestionMood;
  /** sheng_bluff only: the word being asked about, when the prompt does not have it in quotes. */
  slangWord?: string;
  category?: string;
  countyName?: string;
  /** guess_reference only: the photo hint, a key of REFERENCE_PHOTOS. */
  pictureId?: string;
  musicTheme?: MusicTheme;
  musicEra?: MusicEra;
  /** Una Uhakika? only: which twist this question uses. */
  twistKind?: TwistKind;
  /** Set on a host's own question: what they called their category. Shown instead of the round name. */
  ownCategory?: string;
  /**
   * Couples only: the other partner's question. The first partner in the room gets this item and
   * the second gets the twin: the same kind of question, just as hard, but a different one.
   */
  twin?: PromptItem;
  /** closest_guess only: the true value players are guessing. */
  numericAnswer?: number;
  /** closest_guess only: what the number measures, e.g. "metres" or "km". */
  unit?: string;
  /**
   * closest_guess only: the yardstick for "within 10%" and "within 25%".
   * Leave unset to use the true value itself. Year questions set this to 30,
   * so "within 10%" means within 3 years instead of within 190 years.
   */
  scoreScale?: number;
}

export type RiddleModerationStatus = 'pending' | 'approved' | 'rejected';

export interface CommunityRiddleRecord {
  id: string;
  riddle: string;
  answer: string;
  culturalNote: string;
  authorName: string;
  county: string;
  contributorId?: string;
  originCommunity?: string;
  sourceTeacher?: string;
  consentConfirmed?: boolean;
  consentTimestamp?: number;
  status: RiddleModerationStatus;
  createdAt: number;
}

export interface CommunityRiddlePublic {
  id: string;
  riddle: string;
  culturalNote: string;
  authorName: string;
  county: string;
  originCommunity?: string;
  createdAt: number;
}

/** Whom to thank for a riddle, without the riddle. */
export type RiddleCredit = Pick<CommunityRiddlePublic, 'id' | 'authorName' | 'county' | 'originCommunity'>;

export interface AdminCommunityRiddleView extends CommunityRiddleRecord {
  contributor: ContributorProfile | null;
  duplicateWarning: string | null;
}

export interface QuestionReportRecord {
  id: string;
  questionId: string;
  format: string;
  promptText: string;
  reason: string;
  source: 'tv_host' | 'pass_and_play' | 'phone';
  roomCode?: string;
  status: 'open' | 'resolved';
  createdAt: number;
}

export type GamePhase =
  | 'LOBBY'
  | 'TEGA_RITUAL'
  | 'BLUFF_WRITE'
  | 'QUESTION_ACTIVE'
  | 'ROUND_REVEAL'
  | 'SCOREBOARD'
  /** Third place, then second. The winner comes with GAME_OVER. */
  | 'PODIUM'
  | 'GAME_OVER';

export interface PlayerPublic {
  id: string;
  name: string;
  avatarId: string;
  score: number;
  streak: number;
  connected: boolean;
  spiceOptIn: boolean;
  hasResponded: boolean;
  isAudience?: boolean;
  lastPointsDelta: number;
  stats: {
    correctCount: number;
    riddlesSolved: number;
    bluffsFooled: number;
    skippedCount: number;
    fastestAnswerMs: number | null;
    /** Couples only: how often this player guessed their partner's answer, out of how many tries. */
    partnerRight?: number;
    partnerGuesses?: number;
    /** Couples only: how many rounds this player has taken alone. */
    roundsWon?: number;
  };
}

export interface BluffOptionPublic {
  id: string;
  text: string;
  isOwn?: boolean;
  authorId?: string;
  authorName?: string;
  isReal?: boolean;
  voterIds?: string[];
}

/** When each partner had a question of their own: how one of them went. */
export interface PartnerReveal {
  playerId: string;
  name: string;
  question: string;
  /** Guess my answer: what this partner chose. Head to head: the right answer. */
  answer: string;
  /** What the guesser guessed, or what this partner answered. */
  detail: string;
  right: boolean;
  note: string;
}

export interface RoundRevealSummary {
  correctAnswer: string;
  culturalNote: string;
  category?: string;
  countyName?: string;
  winners: { playerId: string; name: string; points: number; reason: string }[];
  /** `detail` replaces the vote count and names where counting votes would say nothing. */
  voteTallies?: { label: string; count: number; voterNames: string[]; isWinner?: boolean; detail?: string; chooserId?: string }[];
  coupleMatched?: boolean;
  /** Set when the two partners had different questions. Takes the place of the tallies. */
  partners?: PartnerReveal[];
  bluffOptions?: BluffOptionPublic[];
  adaptiveHint?: string;
}

/** What the phone in control may do. Everything else stays on the shared screen. */
export const PHONE_ACTIONS = [
  'start_game',
  'open_riddle',
  'skip_prompt',
  'next_step',
  'play_again',
  'clear_scores',
  'pause_timer',
  'extend_timer',
  'update_config',
  'set_controller',
] as const;
export type PhoneAction = (typeof PHONE_ACTIONS)[number];

/** What two people on their own phones can play. */
export type PairGame = 'couples' | 'quiz';

export interface PublicRoomState {
  code: string;
  /** Everyone plays on their own phone and there is no shared screen. */
  onPhones: boolean;
  /** A Ranked night for a group's board. Null in every other game. */
  ranked: RankedRoom | null;
  /** Phones only: the player who made the room. */
  ownerId: string | null;
  pairGame: PairGame;
  /** The player whose phone can run the game, or null when only the shared screen can. */
  controllerId: string | null;
  mode: PlayMode;
  occasion: OccasionType;
  energy: EnergyLevel;
  difficulty: DifficultyPreference;
  languageMix: LanguageMix;
  musicTheme: MusicThemeFilter;
  musicEra: MusicEraFilter;
  packId: string;
  /** The host's own choice of categories, or null when the room plays its pack. */
  formats: RoundFormat[] | null;
  /** The questions the host wrote for this event: name and number only. */
  ownCategory: { name: string; count: number } | null;
  /** What the host called this event, or empty. */
  eventName: string;
  totalRounds: number;
  /** The length the host chose. A game can come out longer, or shorter when questions run out. */
  gameLength: number;
  roundIndex: number;
  phase: GamePhase;
  /** How many earlier games the scores already include. 0 when this game started from zero. */
  gamesInScores: number;
  /** Set only during PODIUM. */
  podium: PodiumState | null;
  isDoublePoints: boolean;
  /** Couples only: which round this question belongs to. Null in every other game. */
  coupleRound: CoupleRoundState | null;
  /** Couples only, on the scores after a round: the names of whoever took it. */
  roundWinners: string[] | null;
  spiceActive: boolean;
  timerEndsAt: number | null;
  timerDurationMs: number;
  players: PlayerPublic[];
  tegaReadyIds: string[];
  currentPrompt: {
    id: string;
    format: RoundFormat;
    tier: DifficultyTier;
    prompt: string;
    options?: string[];
    icebreakerSubType?: IcebreakerSubType;
    /** Dares only: the player on the spot. */
    performerId?: string;
    isSpicy?: boolean;
    credit?: string;
    isAiGenerated?: boolean;
    category?: string;
    countyName?: string;
    pictureId?: string;
    ownCategory?: string;
    musicTheme?: MusicTheme;
    musicEra?: MusicEra;
    twistKind?: TwistKind;
    /** closest_guess only: unit label shown beside the number box. */
    unit?: string;
  } | null;
  /**
   * Couples only, when each partner has a question of their own. A phone gets its own question as
   * `currentPrompt` and the other one here. The shared screen gets the first partner's, then this.
   */
  partnerPrompt: { id: string; prompt: string; options: string[]; pictureId?: string; category?: string } | null;
  /** Whose question is whose: the first partner, then the second. */
  promptOwners: string[] | null;
  bluffChoices: BluffOptionPublic[];
  /** Sent to a phone only: what the game has received from it this round. The phone trusts this, not the tap. */
  received?: { bluff: boolean; answer: boolean };
  reveal: RoundRevealSummary | null;
  customDeckCount: number;
  communityRiddlesCount: number;
  isPaused?: boolean;
  teamMode?: {
    enabled: boolean;
    names: { A: string; B: string };
    assignments: Record<string, 'A' | 'B'>;
    scores: { A: number; B: number };
  } | null;
  hypeEvent?: { id: number; kind: 'cheer' | 'horn' | 'buzzer'; label: string } | null;
}

export interface AvatarOption {
  id: string;
  label: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: 'simba', label: 'Simba' },
  { id: 'nyati', label: 'Nyati' },
  { id: 'tai', label: 'Tai' },
  { id: 'twiga', label: 'Twiga' },
  { id: 'kifaru', label: 'Kifaru' },
  { id: 'chui', label: 'Chui' },
  { id: 'kobe', label: 'Kobe' },
  { id: 'punda', label: 'Punda' },
];

/** Rounds where players write a fake answer first, then hunt for the real one. */
export function isBluffFormat(format: RoundFormat | undefined): boolean {
  return format === 'sheng_bluff' || format === 'bluff_facts';
}

/**
 * What each round is called on screen. Plain English names a first-time player
 * understands without explanation; the internal ids above stay as they were.
 */
export const FORMAT_META: Record<
  RoundFormat,
  { label: string; labelSw: string; tagline: string; shortTag: string }
> = {
  kitendawili: {
    label: 'Riddles',
    labelSw: 'Vitendawili',
    tagline: 'The riddles and proverbs we all grew up with',
    shortTag: 'Riddle',
  },
  sheng_bluff: {
    label: 'Fake Meanings',
    labelSw: 'Maana Feki',
    tagline: 'Everyone writes a fake meaning for a slang word. Spot the real one',
    shortTag: 'Bluff',
  },
  kcpe_revenge: {
    label: 'Back to School',
    labelSw: 'Turudi Shule',
    tagline: 'Primary and high school questions. How much do you remember?',
    shortTag: 'School',
  },
  matatu_madness: {
    label: 'On the Road',
    labelSw: 'Barabarani',
    tagline: 'Matatus, routes, stages and getting around town',
    shortTag: 'Road',
  },
  mama_mboga: {
    label: 'Food & Kitchen',
    labelSw: 'Chakula',
    tagline: 'What we cook, what we eat and what it costs at the market',
    shortTag: 'Food',
  },
  name_the_jam: {
    label: 'Name the Song',
    labelSw: 'Taja Wimbo',
    tagline: 'Kenyan, African and international hits, described in words',
    shortTag: 'Music',
  },
  county_clash: {
    label: 'Know Your Counties',
    labelSw: 'Jua Kaunti Yako',
    tagline: 'All 47 counties: places, history, food and what they are known for',
    shortTag: 'Counties',
  },
  una_uhakika: {
    label: 'Are You Sure?',
    labelSw: 'Una Uhakika?',
    tagline: 'Questions that look easy until you answer them',
    shortTag: 'Trick',
  },
  music_history: {
    label: 'Kenyan Music History',
    labelSw: 'Historia ya Muziki',
    tagline: 'Coast to lakeside, taarab to genge: the stories behind the songs',
    shortTag: 'Music history',
  },
  roots: {
    label: 'Where We Come From',
    labelSw: 'Asili Yetu',
    tagline: 'How the languages, communities and names of East Africa began',
    shortTag: 'Roots',
  },
  made_in_africa: {
    label: 'Made in Africa',
    labelSw: 'Bidhaa za Afrika',
    tagline: 'The companies behind the brands: who started them, where, and what the name means',
    shortTag: 'Brands',
  },
  think_twice: {
    label: 'Work It Out',
    labelSw: 'Tumia Akili',
    tagline: 'Short puzzles where your first answer is usually wrong',
    shortTag: 'Puzzle',
  },
  bluff_facts: {
    label: 'Fool Your Friends',
    labelSw: 'Danganya Wenzako',
    tagline: 'A true story that sounds made up. Write a fake answer and catch people with it',
    shortTag: 'Bluff',
  },
  guess_reference: {
    label: 'Guess the Reference',
    labelSw: 'Dokezo la Picha',
    tagline: 'A clue and a photo. Name the cartoon or the advert',
    shortTag: 'Reference',
  },
  pub_nostalgia: {
    label: 'Throwback TV',
    labelSw: 'Vipindi vya Zamani',
    tagline: 'Old Kenyan TV, adverts and the cartoons we grew up on',
    shortTag: 'Throwback',
  },
  football: {
    label: 'Football',
    labelSw: 'Soka',
    tagline: 'Harambee Stars, the Premier League, Champions League nights and the World Cup',
    shortTag: 'Football',
  },
  sports: {
    label: 'Sports Legends',
    labelSw: 'Magwiji wa Michezo',
    tagline: 'Olympic champions, marathon records, rugby, boxing and the Safari Rally',
    shortTag: 'Sports',
  },
  movies: {
    label: 'Movies & Series',
    labelSw: 'Filamu na Misururu',
    tagline: 'Kenyan films, Netflix hits, Hollywood and anime',
    shortTag: 'Movies',
  },
  pop_culture: {
    label: 'Pop Culture',
    labelSw: 'Mastaa na Mitindo',
    tagline: 'The stars, songs, sneakers and moments everyone was talking about',
    shortTag: 'Pop culture',
  },
  online_life: {
    label: 'Online & Gaming',
    labelSw: 'Mtandaoni na Gemu',
    tagline: 'Memes, TikTok sayings, apps and the games on your phone',
    shortTag: 'Online',
  },
  icebreaker: {
    label: 'Icebreakers',
    labelSw: 'Tujuane',
    tagline: 'Read the room: score by guessing what the others will pick',
    shortTag: 'Icebreaker',
  },
};

/** The round name in the room's language. */
export function formatLabel(format: RoundFormat, mix?: LanguageMix | string): string {
  const meta = FORMAT_META[format];
  if (!meta) return String(format);
  return normalizeLanguageMix(mix) === 'swahili' ? meta.labelSw : meta.label;
}

/** Difficulty in words people use. The ids (rahisi, kati, ngumu) are internal only. */
export const TIER_LABELS: Record<DifficultyTier, { en: string; sw: string }> = {
  rahisi: { en: 'Easy', sw: 'Rahisi' },
  kati: { en: 'Medium', sw: 'Wastani' },
  ngumu: { en: 'Hard', sw: 'Ngumu' },
};

export function tierLabel(tier: DifficultyTier, mix?: LanguageMix | string): string {
  const t = TIER_LABELS[tier];
  if (!t) return String(tier);
  return normalizeLanguageMix(mix) === 'swahili' ? t.sw : t.en;
}

/** How wild the questions get, in plain words. The ids stay chill, lit and savage. */
export const ENERGY_LABELS: Record<EnergyLevel, string> = {
  chill: 'Relaxed',
  lit: 'Lively',
  savage: 'No limits (18+)',
};

export const MODE_LABELS: Record<PlayMode, string> = {
  couples: 'Couples',
  squad: 'Friends',
  big_room: 'Big group',
};

export const TIER_POINTS: Record<DifficultyTier, number> = {
  rahisi: 100,
  kati: 200,
  ngumu: 300,
};
