import { Check } from './icons';
import { ROUND_PHOTOS } from '../shared/gamePhotos';
import { EVENT_CATEGORIES } from '../shared/events';
import { formatLabel, type LanguageMix, type RoundFormat } from '../shared/types';

interface CategoryGridProps {
  chosen: RoundFormat[];
  onChange: (next: RoundFormat[]) => void;
  languageMix: LanguageMix;
}

/** Every category as a picture that switches on or off. */
export function CategoryGrid({ chosen, onChange, languageMix }: CategoryGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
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
              on ? 'bg-panel ring-4 ring-gold' : 'bg-raised text-fg'
            }`}
          >
            <span
              className="block w-full h-[4.6rem] rounded-lg overflow-hidden"
              style={{ backgroundColor: on ? photo.paint : 'rgb(4 38 27 / 0.28)' }}
            >
              <img
                src={photo.src}
                alt=""
                decoding="async"
                className={`cutout w-full h-full object-contain p-1 ${on ? '' : 'opacity-50'}`}
              />
            </span>
            <span className="flex-1 min-h-[2.4rem] px-1 flex items-center justify-center text-center text-base font-bold leading-tight">
              {formatLabel(format, languageMix)}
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
