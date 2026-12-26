import { useState } from 'react';
import { Check, CheckCircle2, Download } from './icons';
import { RoundFormatIllustration } from './art/RoundFormatCards';
import type { RoundFormat } from '../shared/types';
import {
  cachePackOffline,
  formatBytesCompact,
  getAllCachedPackIds,
  removeCachedPack,
} from '../lib/offlinePackCache';
import {
  CURATED_PACKS,
  getPackItemCount,
  getPackLocalizedTagline,
  getPackLocalizedTitle,
  type CuratedPackMeta,
  type DisplayLocaleMode,
  type PackId,
} from '../shared/curatedPacks';

interface PackPickerGridProps {
  selectedPackId: PackId;
  onSelectPack: (pack: CuratedPackMeta) => void;
  localeMode: DisplayLocaleMode;
}

const PACK_COUNTS: Record<PackId, number> = {
  all_star: getPackItemCount('all_star'),
  pub_night: getPackItemCount('pub_night'),
  sports_classics: getPackItemCount('sports_classics'),
  guess_reference: getPackItemCount('guess_reference'),
  sheng_street: getPackItemCount('sheng_street'),
  swahili_vitendawili: getPackItemCount('swahili_vitendawili'),
  county_clash_47: getPackItemCount('county_clash_47'),
  just_us_two: getPackItemCount('just_us_two'),
  icebreakers_squad: getPackItemCount('icebreakers_squad'),
  music_history: getPackItemCount('music_history'),
  roots: getPackItemCount('roots'),
  made_in_africa: getPackItemCount('made_in_africa'),
  big_brain: getPackItemCount('big_brain'),
  bluff_night: getPackItemCount('bluff_night'),
  football: getPackItemCount('football'),
  movies: getPackItemCount('movies'),
  pop_culture: getPackItemCount('pop_culture'),
  online_life: getPackItemCount('online_life'),
};

/** The round picture that stands for each pack. */
const PACK_COVER: Record<PackId, RoundFormat> = {
  all_star: 'matatu_madness',
  pub_night: 'pub_nostalgia',
  sports_classics: 'una_uhakika',
  guess_reference: 'guess_reference',
  sheng_street: 'sheng_bluff',
  swahili_vitendawili: 'kitendawili',
  county_clash_47: 'county_clash',
  just_us_two: 'icebreaker',
  icebreakers_squad: 'icebreaker',
  music_history: 'music_history',
  roots: 'roots',
  made_in_africa: 'made_in_africa',
  big_brain: 'think_twice',
  bluff_night: 'bluff_facts',
  football: 'football',
  movies: 'movies',
  pop_culture: 'pop_culture',
  online_life: 'online_life',
};

export function PackPickerGrid({
  selectedPackId,
  onSelectPack,
  localeMode,
}: PackPickerGridProps) {
  const [cachedIds, setCachedIds] = useState<Set<PackId>>(
    () => new Set(getAllCachedPackIds())
  );
  const [cacheNotice, setCacheNotice] = useState<string | null>(null);

  const handleToggleOffline = (pack: CuratedPackMeta) => {
    setCacheNotice(null);
    if (cachedIds.has(pack.id)) {
      removeCachedPack(pack.id);
      setCachedIds((prev) => {
        const next = new Set(prev);
        next.delete(pack.id);
        return next;
      });
      setCacheNotice(`Removed ${pack.titleEn} from offline cache.`);
      return;
    }

    const res = cachePackOffline(pack.id);
    if (!res.ok) {
      setCacheNotice(res.error);
      return;
    }
    setCachedIds((prev) => {
      const next = new Set(prev);
      next.add(pack.id);
      return next;
    });
    setCacheNotice(
      `${pack.titleEn} saved offline (${res.summary.itemCount} cards · ${formatBytesCompact(res.summary.byteSize)}).`
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-2xl font-display text-fg">
            Choose a pack
          </h3>
        </div>
        <p className="text-sm text-soft">
          Save a pack to play it without internet. {cachedIds.size} of {CURATED_PACKS.length} saved.
        </p>
      </div>

      {cacheNotice && (
        <p role="status" className="text-xs font-medium text-good">
          {cacheNotice}
        </p>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {CURATED_PACKS.map((pack) => {
          const isSelected = selectedPackId === pack.id;
          const isCached = cachedIds.has(pack.id);
          const count = PACK_COUNTS[pack.id];
          const title = getPackLocalizedTitle(pack, localeMode);
          const tagline = getPackLocalizedTagline(pack, localeMode);

          return (
            <div
              key={pack.id}
              className={`rounded-xl bg-panel p-2 flex flex-col ${isSelected ? 'ring-4 ring-gold' : ''}`}
            >
              <button
                type="button"
                onClick={() => onSelectPack(pack)}
                className="text-left flex-1 cursor-pointer rounded-lg"
                aria-pressed={isSelected}
              >
                <RoundFormatIllustration format={PACK_COVER[pack.id]} className="!aspect-[16/9]" />
                <span className="block px-2 pt-3 space-y-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-base sm:text-lg font-display leading-tight min-w-0 break-words">{title}</span>
                    {isSelected && <Check className="w-5 h-5 shrink-0" aria-hidden="true" />}
                  </span>
                  <span className="block text-sm text-muted leading-snug">{tagline}</span>
                </span>
              </button>

              <div className="flex items-center justify-between gap-2 px-2 pt-2">
                <span className="hidden sm:inline text-sm text-muted tabular-nums">{count} cards</span>
                <button
                  type="button"
                  onClick={() => handleToggleOffline(pack)}
                  aria-label={isCached ? `Remove ${pack.titleEn} from this device` : `Save ${pack.titleEn} for offline play`}
                  className={`min-h-[44px] px-2 -mr-2 rounded-lg text-sm font-bold flex items-center gap-1.5 cursor-pointer hover:bg-raised ${
                    isCached ? 'text-good' : 'text-fg'
                  }`}
                >
                  {isCached ? <CheckCircle2 className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                  {isCached ? 'Saved' : 'Save offline'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
