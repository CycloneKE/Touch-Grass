import { useEffect, useRef } from 'react';
import { Eye, Layers } from 'lucide-react';
import {
  TILE_REVEAL_TOTAL_TILES,
  getTileRevealBonus,
} from '../../shared/pubNostalgiaArt';
import type { LanguageMix } from '../../shared/types';
import { soundFx } from '../../lib/soundFx';
import { PubNostalgiaMedia } from './PubNostalgiaMedia';

interface TileRevealBoardProps {
  artId: string;
  revealedIndices: number[];
  totalTiles?: number;
  revealAll?: boolean;
  multiplier?: number;
  languageMix?: LanguageMix;
  interactive?: boolean;
  onRevealTile?: (tileIndex: number) => void;
  onRevealNext?: () => void;
  compact?: boolean;
  showStatusBar?: boolean;
  className?: string;
}

export function TileRevealBoard({
  artId,
  revealedIndices,
  totalTiles = TILE_REVEAL_TOTAL_TILES,
  revealAll = false,
  multiplier = 1,
  languageMix = 'english',
  interactive = false,
  onRevealTile,
  onRevealNext,
  compact = false,
  showStatusBar = true,
  className = '',
}: TileRevealBoardProps) {
  const isSw = languageMix === 'swahili';
  const revealedSet = new Set(revealAll ? Array.from({ length: totalTiles }, (_, i) => i) : revealedIndices);
  const revealedCount = revealedSet.size;
  const hiddenCount = Math.max(0, totalTiles - revealedCount);
  const currentBonus = getTileRevealBonus(hiddenCount, multiplier);

  const prevCountRef = useRef<number>(revealedCount);
  const prevArtRef = useRef<string>(artId);

  useEffect(() => {
    if (prevArtRef.current !== artId) {
      prevArtRef.current = artId;
      prevCountRef.current = revealedCount;
      return;
    }
    if (revealedCount > prevCountRef.current) {
      soundFx.playTileFlip();
    }
    prevCountRef.current = revealedCount;
  }, [artId, revealedCount]);

  return (
    <div
      className={`flex flex-col gap-2.5 w-full ${className}`}
      style={compact ? { maxWidth: '17rem' } : undefined}
    >
      <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#181512] border border-[#f6f2ea]/15">
        {/* Underlying artwork (zero-text billboard or cartoon prop) */}
        <PubNostalgiaMedia
          artId={artId}
          languageMix={languageMix}
          hideFrame
          className="w-full h-full"
        />

        {/* Tactile 3x3 cover grid */}
        <div
          className="absolute inset-0 grid grid-cols-3 grid-rows-3 gap-[2px] p-[2px] bg-[#13110f]/40"
          role="group"
          aria-label={isSw ? 'Ubao wa kufichua picha kwa vigae' : '3 by 3 tile reveal board'}
        >
          {Array.from({ length: totalTiles }, (_, idx) => {
            const isOpen = revealedSet.has(idx);
            const canClick = interactive && !isOpen && Boolean(onRevealTile);
            const label = isSw ? `Fungua kigae ${idx + 1}` : `Reveal tile ${idx + 1}`;

            const tileStyle = {
              backgroundImage:
                'linear-gradient(135deg, rgba(224,159,62,0.08) 25%, transparent 25%), linear-gradient(225deg, rgba(224,159,62,0.08) 25%, transparent 25%), linear-gradient(45deg, rgba(45,147,108,0.07) 25%, transparent 25%), linear-gradient(315deg, rgba(246,242,234,0.03) 25%, #201d1a 25%)',
              backgroundSize: '18px 18px',
            } as const;

            if (canClick) {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onRevealTile?.(idx)}
                  aria-label={label}
                  style={tileStyle}
                  className="group relative min-h-[44px] w-full h-full flex flex-col items-center justify-center rounded-md border border-[#e09f3e]/35 text-[#f6f2ea] transition-[opacity,transform,border-color] duration-200 motion-reduce:transition-none hover:border-[#e09f3e]/80 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e09f3e] cursor-pointer"
                >
                  <span
                    className={`font-display font-extrabold text-[#e09f3e] tabular-nums transition-transform duration-150 group-hover:scale-110 ${
                      compact ? 'text-lg' : 'text-2xl sm:text-3xl'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  {!compact && (
                    <span className="mt-0.5 text-[10px] font-mono uppercase tracking-[0.16em] text-[#a89f91] opacity-75 group-hover:opacity-100">
                      {isSw ? 'Gusa' : 'Peek'}
                    </span>
                  )}
                </button>
              );
            }

            return (
              <div
                key={idx}
                aria-hidden={isOpen}
                style={tileStyle}
                className={`relative w-full h-full flex flex-col items-center justify-center rounded-md border border-[#e09f3e]/25 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
                  isOpen
                    ? 'opacity-0 scale-90 pointer-events-none'
                    : 'opacity-100 scale-100'
                }`}
              >
                <span
                  className={`font-display font-extrabold text-[#e09f3e]/90 tabular-nums ${
                    compact ? 'text-base' : 'text-2xl sm:text-3xl'
                  }`}
                >
                  {idx + 1}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {showStatusBar && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2 text-[#d6cec2] tabular-nums">
            <Layers className="w-3.5 h-3.5 text-[#e09f3e] shrink-0" aria-hidden="true" />
            <span>
              {revealAll
                ? isSw
                  ? `Picha kamili imefunguliwa (${totalTiles}/${totalTiles})`
                  : `Full image revealed (${totalTiles}/${totalTiles})`
                : isSw
                  ? `${revealedCount}/${totalTiles} zimefunguliwa · +${currentBonus} bonasi`
                  : `${revealedCount}/${totalTiles} revealed · +${currentBonus} bonus`}
            </span>
          </div>

          {interactive && !revealAll && onRevealNext && hiddenCount > 0 && (
            <button
              type="button"
              onClick={onRevealNext}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#201d1a] hover:bg-[#2a2622] border border-[#e09f3e]/40 text-[#e09f3e] font-semibold tracking-wide transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{isSw ? 'Fungua Kigae' : 'Reveal Next Tile'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
