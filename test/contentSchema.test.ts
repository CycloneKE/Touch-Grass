import { readFileSync } from 'node:fs';
import {
  CONTENT_SCHEMA_LIMITS,
  EAST_AFRICAN_LOCALES,
  EAST_AFRICAN_REGIONS,
  buildFallbackChain,
  contentRecordToPromptItem,
  resolveLocalizedContent,
  validateContentItemPayload,
  validateTranslationPayload,
  type ContentItemDoc,
  type ContentTranslationDoc,
} from '../src/shared/contentSchema.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) {
    passed++;
    console.log('  ok:', msg);
  } else {
    failed++;
    console.error('  FAIL:', msg);
  }
}

console.log('# Multilingual East African Content Schema');

// 1. Locale & region registries
const localeCodes = new Set(EAST_AFRICAN_LOCALES.map((l) => l.locale));
ok(localeCodes.size === EAST_AFRICAN_LOCALES.length, 'all EAST_AFRICAN_LOCALES codes are unique');
ok(
  EAST_AFRICAN_LOCALES.every(
    (l) =>
      l.fallbackChain.length >= 1 &&
      l.fallbackChain.length <= CONTENT_SCHEMA_LIMITS.maxFallbackChain &&
      l.fallbackChain[l.fallbackChain.length - 1] === 'en' &&
      l.primaryCountries.length >= 1 &&
      l.primaryCountries.length <= CONTENT_SCHEMA_LIMITS.maxPrimaryCountries
  ),
  'every regional locale defines a bounded fallback chain ending in en'
);
ok(
  EAST_AFRICAN_REGIONS.some((r) => r.code === 'EA' && r.level === 'region') &&
    ['KE', 'TZ', 'UG', 'RW', 'ET', 'SO'].every((code) =>
      EAST_AFRICAN_REGIONS.some((r) => r.code === code)
    ),
  'region taxonomy covers East Africa and key regional countries'
);

// 2. Fallback chain resolution
ok(
  buildFallbackChain('x-sheng').join('>') === 'x-sheng>sw-KE>sw>en',
  'x-sheng falls back through sw-KE -> sw -> en'
);
ok(
  buildFallbackChain('sw-TZ').join('>') === 'sw-TZ>sw>en',
  'sw-TZ falls back through sw -> en'
);
ok(
  buildFallbackChain('ki').join('>') === 'ki>sw-KE>sw>en',
  'Kikuyu (ki) falls back through sw-KE -> sw -> en'
);
ok(
  buildFallbackChain('ach-UG').join('>') === 'ach-UG>ach>en',
  'unknown regional dialect synthesizes base-language -> en fallback'
);

// 3. Multi-language lookup & dual-language adapter
const sampleRiddle: ContentItemDoc = {
  id: 'rid-sw-uyoga-001',
  kind: 'riddle',
  format: 'kitendawili',
  status: 'published',
  tier: 'rahisi',
  easinessScore: 5,
  defaultLocale: 'sw',
  availableLocales: ['sw', 'en'],
  countryCodes: ['KE', 'TZ', 'UG'],
  regionCodes: ['EA'],
  originCommunity: 'Swahili coast',
  modes: ['couples', 'squad', 'big_room'],
  occasions: ['family', 'squad'],
  energies: ['chill', 'lit'],
  tags: ['classic', 'nature'],
  isSpicy: false,
  requiresAgeGate: false,
  canonicalPromptPreview: 'Nyumba yangu ina nguzo moja tu.',
  canonicalAnswerPreview: 'Uyoga',
  correctOptionIndex: 0,
  riddleMeta: {
    tradition: 'Swahili coast',
    riddleType: 'kitendawili',
    hasCallResponse: true,
    literalEnglishOrigin: 'My house has only one pillar.',
  },
  schemaVersion: 1,
  version: 1,
  createdByUid: 'admin_1',
  updatedByUid: 'admin_1',
  createdAt: '2026-12-19T00:00:00Z',
  updatedAt: '2026-12-19T00:00:00Z',
};

const swTrans: ContentTranslationDoc = {
  locale: 'sw',
  prompt: 'Nyumba yangu ina nguzo moja tu.',
  riddleCall: 'Kitendawili!',
  riddleResponse: 'Tega!',
  options: ['Uyoga', 'Mwavuli', 'Mti', 'Meza'],
  answer: 'Uyoga',
  acceptedKeywords: ['uyoga', 'mushroom'],
  culturalNote: 'Kitendawili maarufu Afrika Mashariki.',
  translationStatus: 'verified',
  isCanonical: true,
  containsSlang: false,
  regionSpecific: false,
  updatedAt: '2026-12-19T00:00:00Z',
};

const enTrans: ContentTranslationDoc = {
  locale: 'en',
  baseLocale: 'sw',
  prompt: 'My house has only one pillar.',
  riddleCall: 'Riddle!',
  riddleResponse: 'Bring it on!',
  options: ['Mushroom', 'Umbrella', 'Tree', 'Table'],
  answer: 'Mushroom',
  acceptedKeywords: ['mushroom', 'uyoga'],
  culturalNote: 'Compares a mushroom stem to the single central post of a house.',
  translationStatus: 'native_reviewed',
  isCanonical: false,
  containsSlang: false,
  regionSpecific: false,
  updatedAt: '2026-12-19T00:00:00Z',
};

const resolvedDialect = resolveLocalizedContent(sampleRiddle, [swTrans, enTrans], 'sw-KE', 'en');
ok(
  resolvedDialect?.resolvedLocale === 'sw' &&
    resolvedDialect.isFallback === true &&
    resolvedDialect.secondary?.locale === 'en',
  'sw-KE resolves cleanly to sw with optional English secondary translation'
);

const promptItem = contentRecordToPromptItem(sampleRiddle, resolvedDialect!, enTrans);
ok(
  promptItem.id === 'rid-sw-uyoga-001' &&
    promptItem.correctIndex === 0 &&
    promptItem.swahiliPrompt === swTrans.prompt &&
    promptItem.englishPrompt === enTrans.prompt &&
    promptItem.options?.length === 4,
  'contentRecordToPromptItem maps multilingual record cleanly to runtime PromptItem'
);

// 4. Validation guards (matching blueprint & Firestore rules)
ok(
  validateContentItemPayload(sampleRiddle).length === 0,
  'valid riddle ContentItem passes validation'
);
ok(
  validateTranslationPayload(swTrans, sampleRiddle.correctOptionIndex).length === 0,
  'valid Swahili translation passes validation'
);
ok(
  validateContentItemPayload({ ...sampleRiddle, riddleMeta: undefined }).length > 0,
  'riddle item without riddleMeta is rejected'
);
ok(
  validateContentItemPayload({ ...sampleRiddle, countryCodes: ['kenya'] }).length > 0,
  'non-ISO-2 countryCode is rejected'
);
ok(
  validateContentItemPayload({
    ...sampleRiddle,
    availableLocales: Array.from({ length: 25 }, (_, i) => `l${i}`),
  }).length > 0,
  'availableLocales exceeding max 20 is rejected'
);
ok(
  validateTranslationPayload({ ...swTrans, options: ['OnlyOne'] }, 2).length > 0,
  'translation whose options length misses correctOptionIndex is rejected'
);

// 5. Blueprint & indexes JSON integrity
const blueprint = JSON.parse(readFileSync('firebase-blueprint.json', 'utf8'));
const indexes = JSON.parse(readFileSync('firestore.indexes.json', 'utf8'));
const expectedPaths = [
  '/supported_locales/{locale}',
  '/regions/{regionCode}',
  '/content_media/{mediaId}',
  '/content_items/{itemId}',
  '/content_items/{itemId}/translations/{locale}',
  '/content_items/{itemId}/revisions/{revisionId}',
  '/content_packs/{packId}',
  '/content_packs/{packId}/items/{itemId}',
  '/content_submissions/{submissionId}',
  '/content_metrics/{itemId}',
  '/users/{userId}',
  '/community_riddles/{riddleId}',
];
ok(
  expectedPaths.every((p) => Boolean(blueprint.firestore?.[p])),
  'firebase-blueprint.json declares all new and legacy Firestore collection paths'
);
ok(
  Array.isArray(indexes.indexes) && indexes.indexes.length >= 8,
  `firestore.indexes.json defines ${indexes.indexes.length} composite indexes`
);

console.log(`\nCONTENT SCHEMA: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
console.log('ALL GREEN');
