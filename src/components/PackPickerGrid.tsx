import { useState } from 'react';
import {
  Beer,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  Flame,
  Heart,
  LayoutGrid,
  MapPin,
  Sparkles,
  Trophy,
  WifiOff,
} from 'lucide-react';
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
  tile_reveal_2000s: getPackItemCount('tile_reveal_2000s'),
  sheng_street: getPackItemCount('sheng_street'),
  swahili_vitendawili: getPackItemCount('swahili_vitendawili'),
  county_clash_47: getPackItemCount('county_clash_47'),
  icebreakers_squad: getPackItemCount('icebreakers_squad'),
  music_history: getPackItemCount('music_history'),
  roots: getPackItemCount('roots'),
  made_in_africa: getPackItemCount('made_in_africa'),
  big_brain: getPackItemCount('big_brain'),
  bluff_night: getPackItemCount('bluff_night'),
};

function renderPackIcon(iconKey: CuratedPackMeta['iconKey'], color: string) {
  const props = { className: 'w-5 h-5 shrink-0', style: { color } };
  switch (iconKey) {
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'beer':
      return <Beer {...props} />;
    case 'trophy':
      return <Trophy {...props} />;
    case 'layout_grid':
      return <LayoutGrid {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'book_open':
      return <BookOpen {...props} />;
    case 'map_pin':
      return <MapPin {...props} />;
    case 'heart':
      return <Heart {...props} />;
  }
}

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
          <p className="text-xs font-medium text-[#e09f3e] flex items-center gap-1.5">
            <WifiOff className="w-3.5 h-3.5" />
            <span>Curated Packs · Offline-Ready for Pub Wi-Fi</span>
          </p>
          <h3 className="text-2xl font-bold font-display text-[#f6f2ea]">
            Choose a Pack
          </h3>
        </div>
        <p className="text-xs text-[#a89f91]">
          {cachedIds.size} of {CURATED_PACKS.length} packs ready offline on this device
        </p>
      </div>

      {cacheNotice && (
        <p role="status" className="text-xs font-medium text-[#2d936c]">
          {cacheNotice}
        </p>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {CURATED_PACKS.map((pack) => {
          const isSelected = selectedPackId === pack.id;
          const isCached = cachedIds.has(pack.id);
          const count = PACK_COUNTS[pack.id];
          const title = getPackLocalizedTitle(pack, localeMode);
          const tagline = getPackLocalizedTagline(pack, localeMode);

          return (
            <div
              key={pack.id}
              className={`rounded-2xl p-4 flex flex-col justify-between gap-4 border transition-colors ${
                isSelected
                  ? 'bg-[#25211c] border-[#e09f3e] ring-1 ring-[#e09f3e]/50'
                  : 'bg-[#201d1a] border-[#f6f2ea]/10 hover:border-[#f6f2ea]/25'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectPack(pack)}
                className="text-left space-y-2.5 flex-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e09f3e] rounded-xl"
                aria-pressed={isSelected}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#13110f] border border-[#f6f2ea]/10"
                  >
                    {renderPackIcon(pack.iconKey, pack.accentHex)}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular text-[#a89f91]">
                    <span>{count} cards</span>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[#e09f3e]" aria-hidden="true" />
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <h4 className="text-sm font-bold font-display text-[#f6f2ea] leading-snug">
                    {title}
                  </h4>
                  <p className="text-xs text-[#a89f91] leading-relaxed">{tagline}</p>
                </div>

                <div className="text-[11px] text-[#a89f91] flex items-center gap-1.5">
                  <span className="font-mono-tabular text-[#e09f3e]">
                    {pack.primaryLocale}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>~{pack.approxSizeKb} KB</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleToggleOffline(pack)}
                className={`w-full min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isCached
                    ? 'bg-[#2d936c]/15 border-[#2d936c]/50 text-[#2d936c] hover:bg-[#2d936c]/25'
                    : 'bg-[#13110f] border-[#f6f2ea]/12 text-[#a89f91] hover:text-[#f6f2ea] hover:border-[#e09f3e]/40'
                }`}
              >
                {isCached ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Ready Offline</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>Download for Offline</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
