import { getPlacePhoto, type CountyLandmarkId } from '../../shared/placePhotos';
import { RESPONSIVE_IMAGE_SIZES } from '../../lib/imagePreload';
import { usePictureRetry } from '../../lib/usePictureRetry';

interface CountyLandmarkMediaProps {
  landmarkId: CountyLandmarkId;
  alt?: string;
  className?: string;
  showCaption?: boolean;
  srcOverride?: string;
}

export function CountyLandmarkMedia({
  landmarkId,
  alt,
  className = '',
  showCaption = true,
  srcOverride,
}: CountyLandmarkMediaProps) {
  const photo = getPlacePhoto(landmarkId);
  const imageSrc = srcOverride ?? photo?.imageUrl ?? '';
  const altText = alt ?? photo?.alt ?? 'East African landmark';
  const { status, imgKey, onLoad, onError } = usePictureRetry(imageSrc);

  return (
    <div className={`flex flex-col ${className}`}>
      <div className="relative w-full aspect-[16/10] rounded-lg overflow-hidden">
        {/* A plain painted card holds the space while the photo loads; if it cannot load, the place is named in words. The frame has a fixed aspect ratio, so nothing below it shifts. */}
        {status !== 'loaded' && (
          <div className="w-full h-full flex items-center justify-center bg-sky text-paper p-6 text-center text-lg font-semibold">
            {status === 'failed' ? altText : null}
          </div>
        )}

        {status !== 'failed' && imageSrc && (
          <picture key={imgKey} className="contents">
          {!srcOverride && photo?.webpSrcSet && (
            <source type="image/webp" srcSet={photo.webpSrcSet} sizes={RESPONSIVE_IMAGE_SIZES} />
          )}
          <img
            src={imageSrc}
            alt={altText}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={onLoad}
            onError={onError}
            style={photo?.focus ? { objectPosition: photo.focus } : undefined}
            className={`inset-0 w-full h-full object-cover transition-opacity duration-200 ${
              status === 'loaded' ? 'relative opacity-100' : 'absolute opacity-0 pointer-events-none'
            }`}
          />
          </picture>
        )}
      </div>

      {showCaption && photo && (
        <p
          className={`mt-1 text-xs leading-tight text-muted ${
            status === 'loaded' ? '' : 'invisible'
          }`}
          aria-hidden={status !== 'loaded'}
        >
          Photo: {photo.creator},{' '}
          <a
            href={photo.licenceUrl}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={status === 'loaded' ? 0 : -1}
            className="underline hover:text-fg"
          >
            {photo.licence}
          </a>
        </p>
      )}
    </div>
  );
}
