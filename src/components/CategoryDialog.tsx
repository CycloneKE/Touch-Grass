import { useState } from 'react';
import { CategoryGrid } from './CategoryGrid';
import { describeMix, playsInRounds } from '../shared/events';
import type { LanguageMix, PlayMode, RoundFormat } from '../shared/types';

interface CategoryDialogProps {
  initial: RoundFormat[];
  totalRounds: number;
  /** How many questions of their own the host brought. They are played whatever is chosen here. */
  ownCount?: number;
  languageMix: LanguageMix;
  mode: PlayMode;
  onSave: (formats: RoundFormat[]) => void;
  onClose: () => void;
}

/** Change what an open room will play, before the game starts. */
export function CategoryDialog({ initial, totalRounds, ownCount, languageMix, mode, onSave, onClose }: CategoryDialogProps) {
  const [chosen, setChosen] = useState<RoundFormat[]>(initial);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-dialog-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto mood-curtain tv-safe-zone"
    >
      <div className="max-w-[72rem] mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 id="category-dialog-title" className="text-4xl font-display">Choose the categories</h2>
            <p aria-live="polite" className="text-lg text-soft">{describeMix(totalRounds, chosen.length, ownCount, playsInRounds(mode, chosen))}</p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              data-tv-close
              onClick={onClose}
              className="min-h-[3.25rem] px-6 rounded-xl bg-raised text-lg font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              data-tv-primary
              autoFocus
              disabled={chosen.length === 0}
              onClick={() => onSave(chosen)}
              className="min-h-[3.25rem] px-8 rounded-xl bg-gold text-ink text-lg font-bold cursor-pointer disabled:opacity-40"
            >
              Use these
            </button>
          </div>
        </div>
        <CategoryGrid chosen={chosen} onChange={setChosen} languageMix={languageMix} />
      </div>
    </div>
  );
}
