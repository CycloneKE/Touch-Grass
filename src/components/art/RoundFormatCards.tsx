import { FORMAT_META, type RoundFormat } from '../../shared/types';
import { moodVars } from '../../lib/mood';
import { usePictureRetry } from '../../lib/usePictureRetry';
import { ROUND_PHOTOS } from '../../shared/gamePhotos';
import { ROUND_MOOD } from '../../shared/moods';

interface FormatIllustrationProps {
  format: RoundFormat;
  className?: string;
}

/** Round picture: one real object, cut out of its photograph and lit in the colours of its round. */
export function RoundFormatIllustration({ format, className = '' }: FormatIllustrationProps) {
  const photo = ROUND_PHOTOS[format];
  const { status, imgKey, onLoad, onError } = usePictureRetry(photo.src);
  return (
    <div
      className={`mood-card relative w-full aspect-[16/10] rounded-lg overflow-hidden ${className}`}
      style={moodVars(ROUND_MOOD[format])}
    >
      <img
        key={imgKey}
        src={photo.src}
        alt={`${FORMAT_META[format]?.label ?? format}: ${photo.alt}`}
        decoding="async"
        onLoad={onLoad}
        onError={onError}
        className={`cutout absolute inset-0 w-full h-full ${status === 'failed' ? 'invisible' : ''}`}
        style={{ objectFit: 'contain', objectPosition: photo.position ?? 'center', padding: photo.inset ?? '6%' }}
      />
    </div>
  );
}
