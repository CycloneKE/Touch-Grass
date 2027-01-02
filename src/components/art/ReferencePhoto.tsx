import { RESPONSIVE_IMAGE_SIZES } from '../../lib/imagePreload';
import { usePictureRetry } from '../../lib/usePictureRetry';
import { REFERENCE_PHOTOS } from '../../shared/referencePhotos';
import type { LanguageMix } from '../../shared/types';

interface ReferencePhotoProps {
  photoId: string;
  languageMix?: LanguageMix;
}

/** The photo hint in a Guess the Reference question. */
export function ReferencePhoto({ photoId, languageMix = 'english' }: ReferencePhotoProps) {
  const photo = REFERENCE_PHOTOS[photoId];
  const { status, imgKey, onLoad, onError } = usePictureRetry(photo?.imageUrl ?? '');
  const isSw = languageMix === 'swahili';

  return (
    <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-raised">
      {photo && status !== 'failed' ? (
        <img
          key={imgKey}
          src={photo.imageUrl}
          srcSet={photo.webpSrcSet}
          sizes={RESPONSIVE_IMAGE_SIZES}
          alt={isSw ? photo.swahiliAlt : photo.alt}
          decoding="async"
          onLoad={onLoad}
          onError={onError}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm font-semibold text-soft">
          {isSw ? 'Picha haikupakia. Angalia mtandao wako.' : 'The photo did not load. Check your connection.'}
        </p>
      )}
    </div>
  );
}
