import {
  CURATED_PACKS,
  getPackPrompts,
  type PackId,
} from '../shared/curatedPacks';
import type { PromptItem } from '../shared/types';

export const OFFLINE_PACK_STORAGE_PREFIX = 'tg_offline_pack_v1_';
export const OFFLINE_PACK_INDEX_KEY = 'tg_offline_pack_index_v1';
export const OFFLINE_PACK_CACHE_VERSION = 10;

export interface CachedPackRecord {
  packId: PackId;
  version: number;
  cachedAt: number;
  itemCount: number;
  byteSize: number;
  items: PromptItem[];
}

export interface CachedPackSummary {
  packId: PackId;
  version: number;
  cachedAt: number;
  itemCount: number;
  byteSize: number;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function getSafeStorage(override?: StorageLike): StorageLike | null {
  if (override) return override;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function estimateBytes(serialized: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(serialized).byteLength;
  }
  return serialized.length * 2;
}

function readIndex(storage: StorageLike | null): Record<string, CachedPackSummary> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(OFFLINE_PACK_INDEX_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, CachedPackSummary>;
  } catch {
    return {};
  }
}

function writeIndex(storage: StorageLike, index: Record<string, CachedPackSummary>): void {
  storage.setItem(OFFLINE_PACK_INDEX_KEY, JSON.stringify(index));
}

export function cachePackOffline(
  packId: PackId,
  customItems?: PromptItem[],
  storageOverride?: StorageLike
): { ok: true; summary: CachedPackSummary } | { ok: false; error: string } {
  const storage = getSafeStorage(storageOverride);
  if (!storage) {
    return { ok: false, error: 'Offline storage is unavailable on this device.' };
  }

  const items = customItems ?? getPackPrompts(packId);
  const cachedAt = Date.now();
  const payloadBase = {
    packId,
    version: OFFLINE_PACK_CACHE_VERSION,
    cachedAt,
    itemCount: items.length,
    items,
  };
  const serialized = JSON.stringify(payloadBase);
  const byteSize = estimateBytes(serialized);
  const fullRecord: CachedPackRecord = { ...payloadBase, byteSize };

  try {
    storage.setItem(`${OFFLINE_PACK_STORAGE_PREFIX}${packId}`, JSON.stringify(fullRecord));
    const index = readIndex(storage);
    const summary: CachedPackSummary = {
      packId,
      version: OFFLINE_PACK_CACHE_VERSION,
      cachedAt,
      itemCount: items.length,
      byteSize,
    };
    index[packId] = summary;
    writeIndex(storage, index);
    return { ok: true, summary };
  } catch {
    return {
      ok: false,
      error: 'Storage is almost full. Remove another offline pack and try again.',
    };
  }
}

export function removeCachedPack(packId: PackId, storageOverride?: StorageLike): void {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return;
  try {
    storage.removeItem(`${OFFLINE_PACK_STORAGE_PREFIX}${packId}`);
    const index = readIndex(storage);
    delete index[packId];
    writeIndex(storage, index);
  } catch {
    // Ignore storage removal errors
  }
}

export function getCachedPackItems(
  packId: PackId,
  storageOverride?: StorageLike
): PromptItem[] | null {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${OFFLINE_PACK_STORAGE_PREFIX}${packId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedPackRecord>;
    if (
      parsed.version !== OFFLINE_PACK_CACHE_VERSION ||
      !Array.isArray(parsed.items) ||
      parsed.items.length === 0
    ) {
      return null;
    }
    return parsed.items;
  } catch {
    return null;
  }
}

export function getCachedPackSummary(
  packId: PackId,
  storageOverride?: StorageLike
): CachedPackSummary | null {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return null;
  const index = readIndex(storage);
  const entry = index[packId];
  if (!entry || entry.version !== OFFLINE_PACK_CACHE_VERSION) return null;
  return entry;
}

export function isPackCached(packId: PackId, storageOverride?: StorageLike): boolean {
  return getCachedPackSummary(packId, storageOverride) !== null;
}

export function getAllCachedPackSummaries(storageOverride?: StorageLike): CachedPackSummary[] {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return [];
  const index = readIndex(storage);
  return CURATED_PACKS.map((p) => index[p.id]).filter(
    (entry): entry is CachedPackSummary =>
      Boolean(entry) && entry.version === OFFLINE_PACK_CACHE_VERSION
  );
}

export function getAllCachedPackIds(storageOverride?: StorageLike): PackId[] {
  return getAllCachedPackSummaries(storageOverride).map((s) => s.packId);
}

export function getTotalCachedBytes(storageOverride?: StorageLike): number {
  return getAllCachedPackSummaries(storageOverride).reduce((sum, s) => sum + s.byteSize, 0);
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}
