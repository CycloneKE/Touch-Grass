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
        className={`relative p-1.5 rounded-xl flex flex-col min-w-0 cursor-pointer ${
          on ? 'bg-pick ring-4 ring-gold' : 'bg-well text-soft'
        }`}
      >
        <span
          className={`block w-full h-[4rem] rounded-lg overflow-hidden ${on ? 'mood-card' : ''}`}
          style={moodVars(ROUND_MOOD[format])}
        >
          <img
            src={photo.src}
            alt=""
            decoding="async"
            className={`cutout w-full h-full object-contain p-1 ${on ? '' : 'opacity-50'}`}
          />
        </span>
        <span className="flex-1 w-full min-h-[2.5rem] flex items-center justify-center text-center text-sm sm:text-base font-bold leading-tight sm:leading-tight">
          {labelOf(format)}
        </span>
        {on && (
          <span className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-ink text-paper flex items-center justify-center">
            <Check className="w-4 h-4" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-4 lg:space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-lg text-soft">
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
          <div className={`grid grid-cols-3 gap-3 ${group.formats.length > 5 ? 'sm:grid-cols-6' : 'sm:grid-cols-5'}`}>{group.formats.map(tile)}</div>
        </section>
      ))}
    </div>
  );
}
