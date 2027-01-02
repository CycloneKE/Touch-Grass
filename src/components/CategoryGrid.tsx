import { Check } from './icons';
import { moodVars } from '../lib/mood';
import { CATEGORY_GROUPS } from '../shared/categoryGroups';
import { ROUND_PHOTOS } from '../shared/gamePhotos';
import { ROUND_MOOD } from '../shared/moods';
import { EVENT_CATEGORIES, nameCategories } from '../shared/events';
import { formatLabel, type LanguageMix, type RoundFormat } from '../shared/types';

interface CategoryGridProps {
  chosen: RoundFormat[];
  onChange: (next: RoundFormat[]) => void;
  languageMix: LanguageMix;
  /** A couples event: the icebreakers are questions about the two of them. */
  forTwo?: boolean;
}

/** Every category as a picture that switches on or off, in named rows. */
export function CategoryGrid({ chosen, onChange, languageMix, forTwo = false }: CategoryGridProps) {
  const labelOf = (format: RoundFormat) =>
    forTwo && format === 'icebreaker'
      ? languageMix === 'swahili' ? 'Sisi wawili' : 'The two of us'
      : formatLabel(format, languageMix);
  const tile = (format: RoundFormat) => {
    const on = chosen.includes(format);
    const photo = ROUND_PHOTOS[format];
    return (
      <button
        key={format}
        type="button"
        aria-pressed={on}
        onClick={() => onChange(on ? chosen.filter((f) => f !== format) : [...chosen, format])}
        className={`relative p-1 sm:p-1.5 pb-1.5 lg:pb-1 rounded-xl sm:rounded-2xl bg-panel flex flex-col min-w-0 cursor-pointer ${
          on ? 'ring-4 ring-gold' : ''
        }`}
      >
        <span className="mood-card block w-full h-16 sm:h-24 lg:h-[3.9rem] rounded-lg sm:rounded-xl overflow-hidden" style={moodVars(ROUND_MOOD[format])}>
          <img src={photo.src} alt="" decoding="async" className="cutout w-full h-full object-contain p-1.5 lg:p-1" />
        </span>
        <span className="flex-1 w-full min-h-[2.4rem] flex flex-col items-center justify-center text-center pt-1 lg:pt-0.5">
          <span className="text-sm sm:text-base lg:text-sm xl:text-base font-bold leading-tight">{labelOf(format)}</span>
        </span>
        {on && (
          <span className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gold text-ink flex items-center justify-center">
            <Check className="w-4 h-4" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-4 lg:space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm sm:text-lg text-soft">
          {chosen.length === 0
            ? 'Press a picture to add it.'
            : `Chosen: ${nameCategories(chosen, labelOf)}.${chosen.length > 1 ? ' To play just one, press Clear all, then that one.' : ''}`}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={chosen.length === EVENT_CATEGORIES.length}
            onClick={() => onChange(EVENT_CATEGORIES)}
            className="min-h-[2.75rem] px-4 rounded-lg bg-raised text-base font-bold cursor-pointer disabled:opacity-40"
          >
            Choose all
          </button>
          <button
            type="button"
            disabled={chosen.length === 0}
            onClick={() => onChange([])}
            className="min-h-[2.75rem] px-4 rounded-lg bg-raised text-base font-bold cursor-pointer disabled:opacity-40"
          >
            Clear all
          </button>
        </div>
      </div>
      {CATEGORY_GROUPS.map((group) => (
        <section
          key={group.title}
          aria-label={group.title}
          className="grid lg:grid-cols-[6.5rem_minmax(0,1fr)] gap-2 lg:gap-3 lg:items-center"
        >
          <h2 className="text-lg font-display leading-tight">{group.title}</h2>
          <div className={`grid grid-cols-3 gap-2 sm:gap-3 ${group.formats.length > 5 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'}`}>{group.formats.map(tile)}</div>
        </section>
      ))}
    </div>
  );
}
