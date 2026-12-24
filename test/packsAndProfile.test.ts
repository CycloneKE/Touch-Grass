import assert from 'node:assert/strict';
import {
  CURATED_PACKS,
  getPackPrompts,
  resolvePromptForLocale,
} from '../src/shared/curatedPacks.ts';
import {
  cachePackOffline,
  formatBytesCompact,
  getAllCachedPackIds,
  getCachedPackItems,
  isPackCached,
  removeCachedPack,
} from '../src/lib/offlinePackCache.ts';
import {
  MAX_LOCAL_MATCH_HISTORY,
  computeProfileStats,
  loadLocalMatchHistory,
  sanitizeMatchInput,
  saveLocalMatchRecord,
} from '../src/lib/matchHistory.ts';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

// 1. All 11 curated packs return non-empty deterministic arrays
assert.equal(CURATED_PACKS.length, 12, 'Expected 12 curated packs');
for (const pack of CURATED_PACKS) {
  const first = getPackPrompts(pack.id);
  const second = getPackPrompts(pack.id);
  assert.ok(first.length > 0, `Pack "${pack.id}" should not be empty`);
  assert.equal(first.length, second.length, `Pack "${pack.id}" should be deterministic`);
  assert.deepEqual(
    first.map((p) => p.id),
    second.map((p) => p.id),
    `Pack "${pack.id}" order should be deterministic`
  );
}

// 2. resolvePromptForLocale fallback behavior for x-sheng, swahili, english
const shengSample = getPackPrompts('sheng_street')[0];
assert.ok(shengSample, 'sheng_street pack must have a sample item');
const shengResolved = resolvePromptForLocale(shengSample, 'x-sheng');
assert.deepEqual(shengResolved.fallbackChainUsed, ['x-sheng', 'sw-KE', 'sw', 'en']);
assert.ok(shengResolved.promptText.length > 0, 'x-sheng promptText must be populated');
assert.ok(
  typeof shengResolved.englishNote === 'string' && shengResolved.englishNote.length > 0,
  'x-sheng mode must include an English note'
);

const riddleSample = getPackPrompts('swahili_vitendawili')[0];
assert.ok(riddleSample, 'swahili_vitendawili pack must have a sample item');
const swResolved = resolvePromptForLocale(riddleSample, 'swahili');
assert.deepEqual(swResolved.fallbackChainUsed, ['sw-KE', 'sw', 'en']);
assert.ok(swResolved.promptText.length > 0);

const enResolved = resolvePromptForLocale(riddleSample, 'english');
assert.equal(enResolved.resolvedLocale, 'en');
assert.deepEqual(enResolved.fallbackChainUsed, ['en']);

// 3. Offline pack cache lifecycle using in-memory StorageLike mock
const packStorage = createMemoryStorage();
assert.equal(isPackCached('sports_classics', packStorage), false);
const cacheRes = cachePackOffline('sports_classics', undefined, packStorage);
assert.equal(cacheRes.ok, true);
assert.equal(isPackCached('sports_classics', packStorage), true);
const cachedItems = getCachedPackItems('sports_classics', packStorage);
assert.ok(Array.isArray(cachedItems) && cachedItems.length > 0);
assert.deepEqual(getAllCachedPackIds(packStorage), ['sports_classics']);
assert.equal(formatBytesCompact(512), '512 B');
assert.equal(formatBytesCompact(2048), '2 KB');
assert.equal(formatBytesCompact(1024 * 1024 * 1.5), '1.5 MB');
removeCachedPack('sports_classics', packStorage);
assert.equal(isPackCached('sports_classics', packStorage), false);
assert.equal(getCachedPackItems('sports_classics', packStorage), null);
assert.deepEqual(getAllCachedPackIds(packStorage), []);

// 4. Match history sanitization, local cap, and profile stats calculation
const sanitized = sanitizeMatchInput({
  mode: 'daily_solo',
  packId: 'Sheng Street!',
  packTitle: '  Sheng & Street Talk  ',
  locale: 'x-sheng',
  score: 1200.4,
  rank: 99,
  playerCount: 4,
  correctCount: 15,
  answeredCount: 10,
  isWin: true,
  durationSeconds: 95.8,
});
assert.equal(sanitized.rank, 4, 'rank must clamp to playerCount');
assert.equal(sanitized.correctCount, 10, 'correctCount must clamp to answeredCount');
assert.equal(sanitized.score, 1200);
assert.equal(sanitized.durationSeconds, 96);

const matchStorage = createMemoryStorage();
for (let i = 0; i < MAX_LOCAL_MATCH_HISTORY + 5; i++) {
  saveLocalMatchRecord(
    {
      mode: i % 2 === 0 ? 'daily_solo' : 'tile_reveal',
      packId: i % 3 === 0 ? 'sheng_street' : 'sports_classics',
      packTitle: i % 3 === 0 ? 'Sheng & Street Talk' : 'Kenyan Sports Classics',
      locale: i % 3 === 0 ? 'x-sheng' : 'en',
      score: 100 + i * 10,
      rank: 1,
      playerCount: 2,
      correctCount: 4,
      answeredCount: 5,
      isWin: i % 2 === 0,
      durationSeconds: 60,
    },
    { id: `match_${i}`, createdAtMs: 1_700_000_000_000 + i * 1000, storage: matchStorage }
  );
}
const storedHistory = loadLocalMatchHistory(matchStorage);
assert.equal(
  storedHistory.length,
  MAX_LOCAL_MATCH_HISTORY,
  `Local match history must be capped at ${MAX_LOCAL_MATCH_HISTORY}`
);

const stats = computeProfileStats(storedHistory, undefined, { current: 4, best: 4 });
assert.equal(stats.gamesPlayed, MAX_LOCAL_MATCH_HISTORY);
assert.equal(stats.accuracyPct, 80);
assert.equal(stats.favoritePackId, 'sports_classics');
assert.ok(stats.bestScore >= 300);
assert.equal(stats.winRate, 50);

const unlockedIds = new Set(stats.badges.filter((b) => b.unlocked).map((b) => b.id));
assert.ok(unlockedIds.has('first_round'));
assert.ok(unlockedIds.has('sheng_boss'));
assert.ok(unlockedIds.has('sports_legend'));
assert.ok(unlockedIds.has('nostalgia_eye'));
assert.ok(unlockedIds.has('streak_keeper'));
assert.ok(unlockedIds.has('sharpshooter'));

console.log('✅ packsAndProfile tests passed');
