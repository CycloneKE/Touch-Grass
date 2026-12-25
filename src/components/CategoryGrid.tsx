import type { ReactNode } from 'react';
import { Check } from './icons';
import { moodVars } from '../lib/mood';
import { ROUND_PHOTOS } from '../shared/gamePhotos';
import { ROUND_MOOD } from '../shared/moods';
import { EVENT_CATEGORIES } from '../shared/events';
import { formatLabel, type LanguageMix, type RoundFormat } from '../shared/types';

interface CategoryGridProps {
  chosen: RoundFormat[];
  onChange: (next: RoundFormat[]) => void;
  languageMix: LanguageMix;
  /** A couples event: the icebreakers are questions about the two of them. */
  forTwo?: boolean;
  /** An extra tile in front of the categories. */
  lead?: ReactNode;
}

/** Every category as a picture that switches on or off. */
export function CategoryGrid({ chosen, onChange, languageMix, forTwo = false, lead }: CategoryGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {lead}
      {EVENT_CATEGORIES.map((format) => {
        const on = chosen.includes(format);
        const photo = ROUND_PHOTOS[format];
        return (
          <button
            key={format}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? chosen.filter((f) => f !== format) : [...chosen, format])}
            className={`relative p-1.5 rounded-xl flex flex-col cursor-pointer ${
              on ? 'bg-pick ring-4 ring-gold' : 'bg-well text-soft'
            }`}
          >
            <span
              className={`block w-full h-[4.6rem] rounded-lg overflow-hidden ${on ? 'mood-card' : ''}`}
              style={moodVars(ROUND_MOOD[format])}
            >
              <img
                src={photo.src}
                alt=""
                decoding="async"
                className={`cutout w-full h-full object-contain p-1 ${on ? '' : 'opacity-50'}`}
              />
            </span>
            <span className="flex-1 min-h-[2.4rem] px-1 flex items-center justify-center text-center text-base font-bold leading-tight">
              {forTwo && format === 'icebreaker'
                ? languageMix === 'swahili' ? 'Sisi wawili' : 'The two of us'
                : formatLabel(format, languageMix)}
            </span>
            {on && (
              <span className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-ink text-paper flex items-center justify-center">
                <Check className="w-4 h-4" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
