import { useEffect, useRef, useState } from 'react';
import { getPlacePhoto, type CountyLandmarkId } from '../../shared/placePhotos';
import { CountyLandmarkArt } from './CountyClashArt';
import { RESPONSIVE_IMAGE_SIZES } from '../../lib/imagePreload';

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
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>(
    imageSrc ? 'loading' : 'failed'
  );

  // Reset state whenever the active landmark or photo URL changes
  useEffect(() => {
    if (!imageSrc) {
      setStatus('failed');
      return;
    }
    const imgEl = imgRef.current;
    if (imgEl && imgEl.complete) {
      setStatus(imgEl.naturalWidth > 0 ? 'loaded' : 'failed');
      return;
    }
    setStatus('loading');
  }, [landmarkId, imageSrc]);

  return (
    <div className={`flex flex-col ${className}`}>
      <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-[#181512]">
        {/* The drawing shows straight away and stays until the photo arrives, however slowly; only a real load error keeps it for good. The frame has a fixed aspect ratio, so nothing below it shifts. */}
        {status !== 'loaded' && (
          <div className="w-full h-full flex items-center justify-center">
            <CountyLandmarkArt
              landmarkId={landmarkId}
              alt={altText}
              className="w-full h-full"
            />
          </div>
        )}

        {status !== 'failed' && imageSrc && (
          <picture key={imageSrc} className="contents">
          {!srcOverride && photo?.webpSrcSet && (
            <source type="image/webp" srcSet={photo.webpSrcSet} sizes={RESPONSIVE_IMAGE_SIZES} />
          )}
          <img
            ref={imgRef}
            src={imageSrc}
            alt={altText}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={(e) => {
              if (e.currentTarget.naturalWidth > 0) {
                setStatus('loaded');
              } else {
                setStatus('failed');
              }
            }}
            onError={() => setStatus('failed')}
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
          className={`mt-1 text-[0.7rem] leading-tight text-[#a89f91] ${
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
            className="underline hover:text-[#f6f2ea]"
          >
            {photo.licence}
          </a>
        </p>
      )}
    </div>
  );
}
