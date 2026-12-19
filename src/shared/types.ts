export type PlayMode = 'couples' | 'squad' | 'big_room';
export type OccasionType = 'couples' | 'squad' | 'family' | 'icebreaker' | 'pub';
export type EnergyLevel = 'chill' | 'lit' | 'savage';
export type LanguageMix = 'english' | 'swahili';

export function normalizeLanguageMix(raw: unknown): LanguageMix {
  return raw === 'swahili' ? 'swahili' : 'english';
}

export type DifficultyTier = 'rahisi' | 'kati' | 'ngumu';

export type RoundFormat =
  | 'kitendawili'
  | 'sheng_bluff'
  | 'kcpe_revenge'
  | 'matatu_madness'
  | 'mama_mboga'
  | 'name_the_jam'
  | 'county_clash'
  | 'una_uhakika'
  | 'pub_nostalgia'
  | 'icebreaker';

/**
 * The three flavours of the "Una Uhakika?" (Are you sure?) twist round:
 *  - trap: an easy-looking Kenya question where the obvious answer is wrong
 *  - myth_fact: players call a popular belief Kweli (fact) or Uongo (myth)
 *  - closest_guess: players type a number; the nearest guess wins
 */
export type TwistKind = 'trap' | 'myth_fact' | 'closest_guess';

export type IcebreakerSubType =
  | 'couple_match'
  | 'most_likely'
  | 'would_you_rather'
  | 'dare_story';

export const MUSIC_THEMES = [
  'Gengetone',
  'Sheng Hip-Hop',
  'Kapuka',
  'Benga and Ohangla',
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

export type MusicThemeFilter = 'all' | MusicTheme;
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
  /** 1 (Hardcore) to 5 (Very Easy) rating of how easy this prompt is to answer correctly. */
  easinessScore?: 1 | 2 | 3 | 4 | 5;
  category?: string;
  countyName?: string;
  nostalgiaArtId?: string;
  /** True when this pub_nostalgia card is played as a 3x3 tile-by-tile image reveal mini-round. */
  tileReveal?: boolean;
  tileRevealGroup?: 'kenyan_billboard' | 'cartoon_prop';
  musicTheme?: MusicTheme;
  musicEra?: MusicEra;
  /** Una Uhakika? only: which twist this question uses. */
  twistKind?: TwistKind;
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
  source: 'tv_host' | 'pass_and_play';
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

export interface RoundRevealSummary {
  correctAnswer: string;
  culturalNote: string;
  category?: string;
  countyName?: string;
  winners: { playerId: string; name: string; points: number; reason: string }[];
  voteTallies?: { label: string; count: number; voterNames: string[]; isWinner?: boolean }[];
  coupleMatched?: boolean;
  bluffOptions?: BluffOptionPublic[];
  adaptiveHint?: string;
}

export interface PublicRoomState {
  code: string;
  mode: PlayMode;
  occasion: OccasionType;
  energy: EnergyLevel;
  languageMix: LanguageMix;
  musicTheme: MusicThemeFilter;
  musicEra: MusicEraFilter;
  totalRounds: number;
  roundIndex: number;
  phase: GamePhase;
  isDoublePoints: boolean;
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
    isSpicy?: boolean;
    credit?: string;
    isAiGenerated?: boolean;
    category?: string;
    countyName?: string;
    nostalgiaArtId?: string;
    tileReveal?: boolean;
    tileRevealGroup?: 'kenyan_billboard' | 'cartoon_prop';
    musicTheme?: MusicTheme;
    musicEra?: MusicEra;
    twistKind?: TwistKind;
    /** closest_guess only: unit label shown beside the number box. */
    unit?: string;
  } | null;
  tileRevealState: {
    totalTiles: number;
    revealedIndices: number[];
    nextRevealAt: number | null;
  } | null;
  bluffChoices: BluffOptionPublic[];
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
  accent: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: 'simba', label: 'Simba', accent: '#E09F3E' },
  { id: 'nyati', label: 'Nyati', accent: '#2D936C' },
  { id: 'tai', label: 'Tai', accent: '#D97757' },
  { id: 'twiga', label: 'Twiga', accent: '#C89B3C' },
  { id: 'kifaru', label: 'Kifaru', accent: '#8E9AAF' },
  { id: 'chui', label: 'Chui', accent: '#C83E37' },
  { id: 'kobe', label: 'Kobe', accent: '#4EA8DE' },
  { id: 'punda', label: 'Punda', accent: '#B5838D' },
];

export const FORMAT_META: Record<
  RoundFormat,
  { label: string; tagline: string; shortTag: string }
> = {
  kitendawili: {
    label: 'Kitendawili & Methali',
    tagline: 'Advanced Swahili riddles and deep methali wisdom with razor-close decoys',
    shortTag: 'Riddle',
  },
  sheng_bluff: {
    label: 'Sheng Dictionary',
    tagline: 'Deep native Kenyan Sheng—bluff street meanings & catch out the crew',
    shortTag: 'Bluff',
  },
  kcpe_revenge: {
    label: 'KCPE & KCSE Revenge',
    tagline: 'Sharp primary & high-school exam questions with tricky near-miss choices',
    shortTag: 'Exam',
  },
  matatu_madness: {
    label: 'Matatu Madness',
    tagline: 'Real Nairobi routes, sacco lore & commuter street smarts',
    shortTag: 'Transit',
  },
  mama_mboga: {
    label: 'Mama Mboga Market',
    tagline: 'Kenyan kitchen secrets, market realities & regional food debates',
    shortTag: 'Market',
  },
  name_the_jam: {
    label: 'Name the Jam',
    tagline: 'Kenyan, African & global hits across 11 themes and 4 eras—described in words',
    shortTag: 'Music',
  },
  county_clash: {
    label: 'County Clash',
    tagline: 'All 47 counties across History, Geography, Tourism, Economy & Food',
    shortTag: 'Geography',
  },
  una_uhakika: {
    label: 'Una Uhakika?',
    tagline: 'Easy-looking Kenya questions with a catch: traps, myths and closest guesses',
    shortTag: 'Twist',
  },
  pub_nostalgia: {
    label: 'Pub Nostalgia',
    tagline: 'Classic Kenyan TV, adverts, Cartoon Network, Disney & Nickelodeon showdowns',
    shortTag: 'Pub Quiz',
  },
  icebreaker: {
    label: 'Vibe Check & Thubutu',
    tagline: 'Real Kenyan conversations on love, family, friendship, money & bold dares',
    shortTag: 'Icebreaker',
  },
};

export const TIER_POINTS: Record<DifficultyTier, number> = {
  rahisi: 100,
  kati: 200,
  ngumu: 300,
};
