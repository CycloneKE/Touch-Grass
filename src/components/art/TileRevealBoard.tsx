import { useEffect, useRef } from 'react';
import { Eye, Layers } from '../icons';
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

const SHUTTERS = [
  { bg: '#ffc629', fg: '#15211b' },
  { bg: '#1f5fc4', fg: '#fffdf7' },
  { bg: '#d9342b', fg: '#fffdf7' },
  { bg: '#0f7f57', fg: '#fffdf7' },
  { bg: '#ee6c1a', fg: '#15211b' },
];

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
      <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-raised">
        {/* Underlying artwork (zero-text billboard or cartoon prop) */}
        <PubNostalgiaMedia
          artId={artId}
          languageMix={languageMix}
          hideFrame
          className="w-full h-full"
        />

        {/* Tactile 3x3 cover grid */}
        <div
          className="absolute inset-0 grid grid-cols-3 grid-rows-3 gap-[2px] p-[2px] bg-ground/40"
          role="group"
          aria-label={isSw ? 'Ubao wa kufichua picha kwa vigae' : '3 by 3 tile reveal board'}
        >
          {Array.from({ length: totalTiles }, (_, idx) => {
            const isOpen = revealedSet.has(idx);
            const canClick = interactive && !isOpen && Boolean(onRevealTile);
            const label = isSw ? `Fungua kigae ${idx + 1}` : `Reveal tile ${idx + 1}`;

            // Painted shutters in the four answer colours, one block per tile.
            const paint = SHUTTERS[idx % SHUTTERS.length];
            const tileStyle = { backgroundColor: paint.bg, color: paint.fg } as const;

            if (canClick) {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onRevealTile?.(idx)}
                  aria-label={label}
                  style={tileStyle}
                  className="group relative min-h-[44px] w-full h-full flex flex-col items-center justify-center rounded-sm transition-[opacity,transform,border-color] duration-200 motion-reduce:transition-none hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
                >
                  <span
                    className={`font-display tabular-nums transition-transform duration-150 group-hover:scale-110 ${
                      compact ? 'text-lg' : 'text-2xl sm:text-3xl'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  {!compact && (
                    <span className="mt-0.5 text-[10px] font-semibold">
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
                className={`relative w-full h-full flex flex-col items-center justify-center rounded-sm transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
                  isOpen
                    ? 'opacity-0 scale-90 pointer-events-none'
                    : 'opacity-100 scale-100'
                }`}
              >
                <span
                  className={`font-display tabular-nums ${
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
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-soft tabular-nums">
            <Layers className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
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
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-panel hover:bg-raised border border-accent/40 text-accent font-semibold tracking-wide transition-colors cursor-pointer"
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
