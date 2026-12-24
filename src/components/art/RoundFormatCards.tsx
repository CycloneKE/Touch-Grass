import { FORMAT_META, type RoundFormat } from '../../shared/types';
import { ROUND_PHOTOS } from '../../shared/gamePhotos';

interface FormatIllustrationProps {
  format: RoundFormat;
  className?: string;
}

/** Round picture: one real object, cut out of its photograph and laid on a flat painted card. */
export function RoundFormatIllustration({ format, className = '' }: FormatIllustrationProps) {
  const photo = ROUND_PHOTOS[format];
  return (
    <div
      className={`relative w-full aspect-[16/10] rounded-lg overflow-hidden ${className}`}
      style={{ backgroundColor: photo.paint }}
    >
      <img
        src={photo.src}
        alt={`${FORMAT_META[format]?.label ?? format}: ${photo.alt}`}
        decoding="async"
        className="cutout absolute inset-0 w-full h-full"
        style={{ objectFit: 'contain', objectPosition: photo.position ?? 'center', padding: photo.inset ?? '6%' }}
      />
    </div>
  );
}
