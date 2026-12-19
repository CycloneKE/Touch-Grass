import type {
  DifficultyTier,
  EnergyLevel,
  IcebreakerSubType,
  MusicEra,
  MusicTheme,
  OccasionType,
  PlayMode,
  PromptItem,
  RoundFormat,
  TwistKind,
} from './types.ts';

/**
 * Exact volumetric boundaries mirrored verbatim from firebase-blueprint.json.
 * Keep this object and firestore.rules in strict lockstep.
 */
export const CONTENT_SCHEMA_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  optionalIdPattern: /^[a-zA-Z0-9_-]*$/,
  slugPattern: /^[a-z0-9-]+$/,
  countryCodePattern: /^[A-Z]{2}$/,
  idMaxLength: 128,
  localeMinLength: 2,
  localeMaxLength: 16,
  localeNameMaxLength: 48,
  regionNameMaxLength: 64,
  originCommunityMaxLength: 40,
  promptPreviewMaxLength: 160,
  answerPreviewMaxLength: 80,
  promptMinLength: 1,
  promptMaxLength: 420,
  submissionPromptMinLength: 6,
  alternatePhrasingMaxLength: 280,
  answerMaxLength: 180,
  hintMaxLength: 200,
  culturalNoteMaxLength: 480,
  riddleCallMaxLength: 80,
  pronunciationGuideMaxLength: 200,
  reviewerNoteMaxLength: 260,
  sourceAttributionMaxLength: 200,
  revisionSummaryMaxLength: 280,
  mediaUrlMaxLength: 320,
  mediaCreditMaxLength: 120,
  mediaLicenseNameMaxLength: 80,
  mediaLicenseUrlMaxLength: 240,
  maxFallbackChain: 4,
  maxPrimaryCountries: 10,
  maxAvailableLocales: 20,
  maxCountryCodes: 10,
  maxRegionCodes: 12,
  maxModes: 3,
  maxOccasions: 5,
  maxEnergies: 3,
  maxTags: 10,
  maxOptions: 6,
  maxSubmissionOptions: 4,
  maxAcceptedKeywords: 20,
  maxNativeNamesKeys: 12,
  maxDefaultLocales: 6,
} as const;

export type ContentKind = 'trivia' | 'riddle' | 'icebreaker';
export type ContentStatus = 'draft' | 'in_review' | 'published' | 'archived';
export type TranslationStatus =
  | 'machine_draft'
  | 'community_suggested'
  | 'native_reviewed'
  | 'verified';
export type TextScript = 'Latn' | 'Ethi' | 'Arab';
export type TextDirection = 'ltr' | 'rtl';
export type PackStatus = 'draft' | 'published' | 'archived';
export type PackRoundSlot = 'any' | 'opener' | 'mid' | 'finale' | 'tiebreaker';
export type MediaKind = 'image' | 'svg' | 'audio';
export type MediaAspectRatio = '16:9' | '4:3' | '1:1' | '3:4';
export type MediaRevealGroup = 'none' | 'kenyan_billboard' | 'cartoon_prop' | 'landmark';
export type SubmissionType = 'new_item' | 'translation';
export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

/** Regional East African BCP-47 (and custom x-sheng) locale codes. */
export type RegionalLocaleCode =
  | 'en'
  | 'sw'
  | 'sw-KE'
  | 'sw-TZ'
  | 'x-sheng'
  | 'lg'
  | 'ki'
  | 'luo'
  | 'kam'
  | 'luy'
  | 'kln'
  | 'mas'
  | 'so'
  | 'rw'
  | 'am';

export interface SupportedLocaleDoc {
  locale: RegionalLocaleCode | string;
  nameEn: string;
  nativeName: string;
  script: TextScript;
  direction: TextDirection;
  /** Ordered BCP-47 fallback chain ending in 'en' (max 4 entries). */
  fallbackChain: string[];
  primaryCountries: string[];
  isActive: boolean;
  isBeta: boolean;
  displayOrder: number;
  updatedAt: string;
}

export interface RegionTaxonomyDoc {
  code: string;
  parentCode?: string;
  level: 'region' | 'country' | 'county';
  nameEn: string;
  nativeNames?: Record<string, string>;
  defaultLocales: string[];
  isActive: boolean;
  updatedAt: string;
}

export interface ContentMediaDoc {
  id: string;
  kind: MediaKind;
  publicUrl: string;
  storagePath?: string;
  aspectRatio: MediaAspectRatio;
  tileRevealGroup: MediaRevealGroup;
  creatorCredit: string;
  licenseName: string;
  licenseUrl?: string;
  altTextByLocale?: Record<string, string>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TriviaMeta {
  answerType: 'multiple_choice' | 'closest_guess' | 'myth_fact' | 'open_text';
  category?: string;
  countyName?: string;
  twistKind?: TwistKind;
  numericAnswer?: number;
  unit?: string;
  scoreScale?: number;
  musicTheme?: MusicTheme;
  musicEra?: MusicEra;
  tileReveal?: boolean;
  tileRevealGroup?: 'kenyan_billboard' | 'cartoon_prop';
}

export interface RiddleMeta {
  tradition: string; // e.g., 'Swahili coast', 'Kikuyu', 'Luo', 'Luganda'
  riddleType: 'kitendawili' | 'methali' | 'proverb_completion' | 'oral_puzzle';
  hasCallResponse: boolean;
  oralSource?: string;
  literalEnglishOrigin?: string;
}

export interface IcebreakerMeta {
  subType: IcebreakerSubType;
  minPlayers: number;
  maxPlayers: number;
  estimatedSeconds: number;
  requiresPartnerSync: boolean;
  followUpAllowed: boolean;
}

export interface ContentItemDoc {
  id: string;
  kind: ContentKind;
  format: RoundFormat;
  status: ContentStatus;
  tier: DifficultyTier;
  easinessScore: 1 | 2 | 3 | 4 | 5;
  defaultLocale: string;
  /** Published locale tags available in translations/{locale}. */
  availableLocales: string[];
  countryCodes: string[];
  regionCodes: string[];
  originCommunity?: string;
  modes: PlayMode[];
  occasions: OccasionType[];
  energies: EnergyLevel[];
  tags: string[];
  isSpicy: boolean;
  requiresAgeGate: boolean;
  canonicalPromptPreview: string;
  canonicalAnswerPreview?: string;
  /** 0-based index shared across aligned translations, or -1 for open/icebreaker items. */
  correctOptionIndex: number;
  mediaId?: string;
  sourceAttribution?: string;
  contributorId?: string;
  triviaMeta?: TriviaMeta;
  riddleMeta?: RiddleMeta;
  icebreakerMeta?: IcebreakerMeta;
  schemaVersion: number;
  version: number;
  createdByUid: string;
  updatedByUid: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface ContentTranslationDoc {
  locale: string;
  baseLocale?: string;
  prompt: string;
  alternatePhrasing?: string;
  options: string[];
  answer?: string;
  acceptedKeywords: string[];
  hint?: string;
  culturalNote: string;
  riddleCall?: string;
  riddleResponse?: string;
  pronunciationGuide?: string;
  translationStatus: TranslationStatus;
  isCanonical: boolean;
  containsSlang: boolean;
  regionSpecific: boolean;
  translatorUid?: string;
  reviewedByUid?: string;
  reviewerNote?: string;
  updatedAt: string;
}

export interface ContentRevisionDoc {
  id: string;
  version: number;
  changeType: 'create' | 'edit_metadata' | 'edit_translation' | 'status_change' | 'archive';
  locale?: string;
  summary: string;
  editorUid: string;
  createdAt: string;
}

export interface ContentPackDoc {
  id: string;
  slug: string;
  status: PackStatus;
  defaultLocale: string;
  titleByLocale: Record<string, string>;
  descriptionByLocale: Record<string, string>;
  countryScope: string[];
  availableLocales: string[];
  coverMediaId?: string;
  isFeatured: boolean;
  isSeasonal: boolean;
  displayOrder: number;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContentPackItemDoc {
  itemId: string;
  sortOrder: number;
  weight: number;
  roundSlot: PackRoundSlot;
  addedAt: string;
}

export interface ContentSubmissionDoc {
  id: string;
  submissionType: SubmissionType;
  targetItemId?: string;
  kind: ContentKind;
  locale: string;
  countryCode: string;
  originCommunity?: string;
  prompt: string;
  answer?: string;
  options: string[];
  culturalNote: string;
  sourceNote?: string;
  consentConfirmed: boolean;
  submitterUid: string;
  contributorId?: string;
  status: SubmissionStatus;
  moderatorNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContentMetricsDoc {
  itemId: string;
  playCount: number;
  correctCount: number;
  skipCount: number;
  reportCount: number;
  observedEasiness?: number;
  updatedAt: string;
}

/**
 * Canonical registry of East African regional languages supported by the schema.
 * Ready to seed directly into /supported_locales/{locale}.
 */
export const EAST_AFRICAN_LOCALES: readonly Omit<SupportedLocaleDoc, 'updatedAt'>[] = [
  {
    locale: 'en',
    nameEn: 'English',
    nativeName: 'English',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['en'],
    primaryCountries: ['KE', 'UG', 'TZ', 'RW', 'SS'],
    isActive: true,
    isBeta: false,
    displayOrder: 1,
  },
  {
    locale: 'sw',
    nameEn: 'Swahili (Kiswahili)',
    nativeName: 'Kiswahili',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['sw', 'en'],
    primaryCountries: ['KE', 'TZ', 'UG', 'RW', 'BI', 'CD'],
    isActive: true,
    isBeta: false,
    displayOrder: 2,
  },
  {
    locale: 'sw-KE',
    nameEn: 'Kenyan Swahili',
    nativeName: 'Kiswahili (Kenya)',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['sw-KE', 'sw', 'en'],
    primaryCountries: ['KE'],
    isActive: true,
    isBeta: false,
    displayOrder: 3,
  },
  {
    locale: 'sw-TZ',
    nameEn: 'Tanzanian Swahili',
    nativeName: 'Kiswahili (Tanzania)',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['sw-TZ', 'sw', 'en'],
    primaryCountries: ['TZ'],
    isActive: true,
    isBeta: true,
    displayOrder: 4,
  },
  {
    locale: 'x-sheng',
    nameEn: 'Sheng (Nairobi Urban Slang)',
    nativeName: 'Sheng',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['x-sheng', 'sw-KE', 'sw', 'en'],
    primaryCountries: ['KE'],
    isActive: true,
    isBeta: false,
    displayOrder: 5,
  },
  {
    locale: 'lg',
    nameEn: 'Luganda',
    nativeName: 'Oluganda',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['lg', 'en'],
    primaryCountries: ['UG'],
    isActive: true,
    isBeta: true,
    displayOrder: 6,
  },
  {
    locale: 'ki',
    nameEn: 'Kikuyu',
    nativeName: 'Gĩkũyũ',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['ki', 'sw-KE', 'sw', 'en'],
    primaryCountries: ['KE'],
    isActive: true,
    isBeta: true,
    displayOrder: 7,
  },
  {
    locale: 'luo',
    nameEn: 'Dholuo',
    nativeName: 'Dholuo',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['luo', 'sw-KE', 'sw', 'en'],
    primaryCountries: ['KE', 'TZ'],
    isActive: true,
    isBeta: true,
    displayOrder: 8,
  },
  {
    locale: 'kam',
    nameEn: 'Kamba',
    nativeName: 'Kikamba',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['kam', 'sw-KE', 'sw', 'en'],
    primaryCountries: ['KE'],
    isActive: true,
    isBeta: true,
    displayOrder: 9,
  },
  {
    locale: 'luy',
    nameEn: 'Luhya',
    nativeName: 'Luluhya',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['luy', 'sw-KE', 'sw', 'en'],
    primaryCountries: ['KE', 'UG'],
    isActive: true,
    isBeta: true,
    displayOrder: 10,
  },
  {
    locale: 'kln',
    nameEn: 'Kalenjin',
    nativeName: 'Kalenjin',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['kln', 'sw-KE', 'sw', 'en'],
    primaryCountries: ['KE'],
    isActive: true,
    isBeta: true,
    displayOrder: 11,
  },
  {
    locale: 'mas',
    nameEn: 'Maasai (Maa)',
    nativeName: 'Ol Maa',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['mas', 'sw', 'en'],
    primaryCountries: ['KE', 'TZ'],
    isActive: true,
    isBeta: true,
    displayOrder: 12,
  },
  {
    locale: 'so',
    nameEn: 'Somali',
    nativeName: 'Af Soomaali',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['so', 'sw-KE', 'en'],
    primaryCountries: ['SO', 'KE', 'ET'],
    isActive: true,
    isBeta: true,
    displayOrder: 13,
  },
  {
    locale: 'rw',
    nameEn: 'Kinyarwanda',
    nativeName: 'Ikinyarwanda',
    script: 'Latn',
    direction: 'ltr',
    fallbackChain: ['rw', 'sw', 'en'],
    primaryCountries: ['RW', 'UG', 'CD'],
    isActive: true,
    isBeta: true,
    displayOrder: 14,
  },
  {
    locale: 'am',
    nameEn: 'Amharic',
    nativeName: 'አማርኛ',
    script: 'Ethi',
    direction: 'ltr',
    fallbackChain: ['am', 'en'],
    primaryCountries: ['ET'],
    isActive: false,
    isBeta: true,
    displayOrder: 15,
  },
];

export const EAST_AFRICAN_REGIONS: readonly Omit<RegionTaxonomyDoc, 'updatedAt'>[] = [
  { code: 'EA', level: 'region', nameEn: 'East Africa', defaultLocales: ['en', 'sw'], isActive: true },
  {
    code: 'KE',
    parentCode: 'EA',
    level: 'country',
    nameEn: 'Kenya',
    nativeNames: { sw: 'Kenya', 'x-sheng': '+254' },
    defaultLocales: ['en', 'sw-KE', 'x-sheng'],
    isActive: true,
  },
  {
    code: 'TZ',
    parentCode: 'EA',
    level: 'country',
    nameEn: 'Tanzania',
    nativeNames: { sw: 'Tanzania' },
    defaultLocales: ['sw-TZ', 'sw', 'en'],
    isActive: true,
  },
  {
    code: 'UG',
    parentCode: 'EA',
    level: 'country',
    nameEn: 'Uganda',
    nativeNames: { lg: 'Yuganda', sw: 'Uganda' },
    defaultLocales: ['en', 'lg', 'sw'],
    isActive: true,
  },
  {
    code: 'RW',
    parentCode: 'EA',
    level: 'country',
    nameEn: 'Rwanda',
    nativeNames: { rw: 'U Rwanda', sw: 'Rwanda' },
    defaultLocales: ['rw', 'en', 'sw'],
    isActive: true,
  },
  {
    code: 'BI',
    parentCode: 'EA',
    level: 'country',
    nameEn: 'Burundi',
    nativeNames: { sw: 'Burundi' },
    defaultLocales: ['sw', 'en'],
    isActive: true,
  },
  {
    code: 'SS',
    parentCode: 'EA',
    level: 'country',
    nameEn: 'South Sudan',
    defaultLocales: ['en', 'sw'],
    isActive: true,
  },
  {
    code: 'ET',
    parentCode: 'EA',
    level: 'country',
    nameEn: 'Ethiopia',
    nativeNames: { am: 'ኢትዮጵያ' },
    defaultLocales: ['am', 'en', 'so'],
    isActive: true,
  },
  {
    code: 'SO',
    parentCode: 'EA',
    level: 'country',
    nameEn: 'Somalia',
    nativeNames: { so: 'Soomaaliya' },
    defaultLocales: ['so', 'en'],
    isActive: true,
  },
];

const LOCALE_MAP = new Map<string, Omit<SupportedLocaleDoc, 'updatedAt'>>(
  EAST_AFRICAN_LOCALES.map((entry) => [entry.locale.toLowerCase(), entry])
);

/**
 * Computes an ordered BCP-47 fallback chain for any requested locale.
 * Example: 'x-sheng' -> ['x-sheng', 'sw-KE', 'sw', 'en']
 */
export function buildFallbackChain(requestedLocale: string): string[] {
  const cleaned = requestedLocale.trim();
  const known = LOCALE_MAP.get(cleaned.toLowerCase());
  if (known) return [...known.fallbackChain];

  const chain: string[] = [];
  if (cleaned) chain.push(cleaned);
  const parts = cleaned.split('-');
  if (parts.length > 1 && parts[0]) {
    chain.push(parts[0].toLowerCase());
  }
  if (!chain.includes('en')) chain.push('en');
  return chain.slice(0, CONTENT_SCHEMA_LIMITS.maxFallbackChain);
}

export interface ResolvedContentTranslation {
  requestedLocale: string;
  resolvedLocale: string;
  isFallback: boolean;
  primary: ContentTranslationDoc;
  secondary?: ContentTranslationDoc;
}

/**
 * Resolves the best available translation document using the locale's fallback chain.
 * Supports optional dual-language mode (e.g., Sheng prompt with English subtitle).
 */
export function resolveLocalizedContent(
  item: Pick<ContentItemDoc, 'defaultLocale'>,
  translations: Record<string, ContentTranslationDoc> | ContentTranslationDoc[],
  preferredLocale: string,
  secondaryLocale?: string
): ResolvedContentTranslation | null {
  const byLocale = new Map<string, ContentTranslationDoc>();
  if (Array.isArray(translations)) {
    for (const t of translations) {
      byLocale.set(t.locale, t);
    }
  } else {
    for (const [k, v] of Object.entries(translations)) {
      byLocale.set(k, v);
    }
  }

  const chain = [
    ...buildFallbackChain(preferredLocale),
    item.defaultLocale,
    'en',
  ];
  const seen = new Set<string>();
  let primary: ContentTranslationDoc | undefined;
  let resolvedLocale = preferredLocale;

  for (const candidate of chain) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);
    const match = byLocale.get(candidate);
    if (match) {
      primary = match;
      resolvedLocale = candidate;
      break;
    }
  }

  if (!primary) {
    const first = byLocale.values().next().value;
    if (!first) return null;
    primary = first;
    resolvedLocale = first.locale;
  }

  let secondary: ContentTranslationDoc | undefined;
  if (secondaryLocale && secondaryLocale !== resolvedLocale) {
    for (const candidate of buildFallbackChain(secondaryLocale)) {
      const match = byLocale.get(candidate);
      if (match && match.locale !== resolvedLocale) {
        secondary = match;
        break;
      }
    }
  }

  return {
    requestedLocale: preferredLocale,
    resolvedLocale,
    isFallback: resolvedLocale !== preferredLocale,
    primary,
    secondary,
  };
}

/**
 * Adapts a multilingual ContentItemDoc + resolved translation into the runtime PromptItem
 * consumed by TvHostView, PhoneControllerView, FriendDuelView, and DailyChallengeView.
 */
export function contentRecordToPromptItem(
  item: ContentItemDoc,
  resolved: ResolvedContentTranslation,
  englishFallback?: ContentTranslationDoc
): PromptItem {
  const primary = resolved.primary;
  const fallback = englishFallback ?? (resolved.secondary?.locale === 'en' ? resolved.secondary : undefined);

  return {
    id: item.id,
    format: item.format,
    tier: item.tier,
    modes: [...item.modes],
    occasions: [...item.occasions],
    energies: [...item.energies],
    prompt: fallback?.prompt ?? primary.prompt,
    englishPrompt: fallback?.prompt ?? (primary.locale === 'en' ? primary.prompt : undefined),
    swahiliPrompt: primary.locale.startsWith('sw') ? primary.prompt : undefined,
    shengPrompt: primary.locale === 'x-sheng' ? primary.prompt : undefined,
    options: primary.options.length > 0 ? [...primary.options] : undefined,
    swahiliOptions:
      primary.locale.startsWith('sw') && primary.options.length > 0
        ? [...primary.options]
        : undefined,
    correctIndex: item.correctOptionIndex >= 0 ? item.correctOptionIndex : undefined,
    answer: primary.answer ?? item.canonicalAnswerPreview ?? '',
    swahiliAnswer: primary.locale.startsWith('sw') ? primary.answer : undefined,
    acceptedKeywords:
      primary.acceptedKeywords.length > 0 ? [...primary.acceptedKeywords] : undefined,
    culturalNote: primary.culturalNote,
    swahiliCulturalNote: primary.locale.startsWith('sw') ? primary.culturalNote : undefined,
    icebreakerSubType: item.icebreakerMeta?.subType,
    isSpicy: item.isSpicy,
    credit: item.sourceAttribution,
    easinessScore: item.easinessScore,
    category: item.triviaMeta?.category,
    countyName: item.triviaMeta?.countyName,
    nostalgiaArtId: item.mediaId,
    tileReveal: item.triviaMeta?.tileReveal,
    tileRevealGroup: item.triviaMeta?.tileRevealGroup,
    musicTheme: item.triviaMeta?.musicTheme,
    musicEra: item.triviaMeta?.musicEra,
    twistKind: item.triviaMeta?.twistKind,
    numericAnswer: item.triviaMeta?.numericAnswer,
    unit: item.triviaMeta?.unit,
    scoreScale: item.triviaMeta?.scoreScale,
  };
}

/** Validates a ContentItem payload against blueprint limits before writing to Firestore. */
export function validateContentItemPayload(item: ContentItemDoc): string[] {
  const errors: string[] = [];
  const L = CONTENT_SCHEMA_LIMITS;

  if (!L.idPattern.test(item.id) || item.id.length > L.idMaxLength) {
    errors.push('Invalid item id.');
  }
  if (!['trivia', 'riddle', 'icebreaker'].includes(item.kind)) {
    errors.push('kind must be trivia, riddle, or icebreaker.');
  }
  if (item.easinessScore < 1 || item.easinessScore > 5 || !Number.isInteger(item.easinessScore)) {
    errors.push('easinessScore must be an integer between 1 and 5.');
  }
  if (item.availableLocales.length === 0 || item.availableLocales.length > L.maxAvailableLocales) {
    errors.push(`availableLocales must contain 1–${L.maxAvailableLocales} locale codes.`);
  }
  if (item.countryCodes.length === 0 || item.countryCodes.length > L.maxCountryCodes) {
    errors.push(`countryCodes must contain 1–${L.maxCountryCodes} ISO-2 codes.`);
  }
  if (item.countryCodes.some((c) => !L.countryCodePattern.test(c))) {
    errors.push('All countryCodes must be uppercase ISO-3166 alpha-2 (e.g., KE, TZ, UG).');
  }
  if (item.regionCodes.length > L.maxRegionCodes) {
    errors.push(`regionCodes exceeds max ${L.maxRegionCodes}.`);
  }
  if (item.tags.length > L.maxTags) {
    errors.push(`tags exceeds max ${L.maxTags}.`);
  }
  if (item.modes.length === 0 || item.modes.length > L.maxModes) {
    errors.push('modes must have 1–3 play modes.');
  }
  if (item.canonicalPromptPreview.length < 1 || item.canonicalPromptPreview.length > L.promptPreviewMaxLength) {
    errors.push(`canonicalPromptPreview must be 1–${L.promptPreviewMaxLength} characters.`);
  }
  if (item.correctOptionIndex < -1 || item.correctOptionIndex >= L.maxOptions) {
    errors.push('correctOptionIndex must be -1 or a valid 0-based option index.');
  }
  if (item.kind === 'riddle' && !item.riddleMeta) {
    errors.push('riddle items require riddleMeta.');
  }
  if (item.kind === 'icebreaker' && !item.icebreakerMeta) {
    errors.push('icebreaker items require icebreakerMeta.');
  }
  if (item.kind === 'trivia' && !item.triviaMeta) {
    errors.push('trivia items require triviaMeta.');
  }
  return errors;
}

/** Validates a ContentTranslation payload against blueprint limits before writing. */
export function validateTranslationPayload(
  t: ContentTranslationDoc,
  correctOptionIndex = -1
): string[] {
  const errors: string[] = [];
  const L = CONTENT_SCHEMA_LIMITS;

  if (!L.idPattern.test(t.locale) || t.locale.length < L.localeMinLength || t.locale.length > L.localeMaxLength) {
    errors.push('Invalid locale code.');
  }
  if (t.prompt.trim().length < L.promptMinLength || t.prompt.length > L.promptMaxLength) {
    errors.push(`prompt must be ${L.promptMinLength}–${L.promptMaxLength} characters.`);
  }
  if (t.options.length > L.maxOptions) {
    errors.push(`options exceeds max ${L.maxOptions}.`);
  }
  if (correctOptionIndex >= 0 && t.options.length > 0 && correctOptionIndex >= t.options.length) {
    errors.push('options array does not cover parent correctOptionIndex.');
  }
  if (t.acceptedKeywords.length > L.maxAcceptedKeywords) {
    errors.push(`acceptedKeywords exceeds max ${L.maxAcceptedKeywords}.`);
  }
  if (t.culturalNote.length > L.culturalNoteMaxLength) {
    errors.push(`culturalNote exceeds max ${L.culturalNoteMaxLength} characters.`);
  }
  if (t.riddleCall && t.riddleCall.length > L.riddleCallMaxLength) {
    errors.push(`riddleCall exceeds max ${L.riddleCallMaxLength} characters.`);
  }
  return errors;
}
