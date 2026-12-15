import { useEffect, useRef, useState } from 'react';
import { getPlacePhoto, type CountyLandmarkId } from '../../shared/placePhotos';
import { CountyLandmarkArt } from './CountyClashArt';

interface CountyLandmarkMediaProps {
  landmarkId: CountyLandmarkId;
  alt?: string;
  className?: string;
  showCaption?: boolean;
  timeoutMs?: number;
  srcOverride?: string;
}

export function CountyLandmarkMedia({
  landmarkId,
  alt,
  className = '',
  showCaption = true,
  timeoutMs = 6000,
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

  // Silent fallback after 6 seconds if the image has not finished loading
  useEffect(() => {
    if (status !== 'loading' || !imageSrc) return;
    const timer = window.setTimeout(() => {
      setStatus((prev) => (prev === 'loading' ? 'failed' : prev));
    }, timeoutMs);
    return () => window.clearTimeout(timer);
  }, [status, imageSrc, timeoutMs]);

  return (
    <div className={`flex flex-col ${className}`}>
      <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-[#181512]">
        {/* Existing SVG illustration renders immediately while loading and serves as automatic fallback */}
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
          <img
            key={imageSrc}
            ref={imgRef}
            src={imageSrc}
            alt={altText}
            loading="lazy"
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
            className={`inset-0 w-full h-full object-cover transition-opacity duration-200 ${
              status === 'loaded' ? 'relative opacity-100' : 'absolute opacity-0 pointer-events-none'
            }`}
          />
        )}
      </div>

      {showCaption && status === 'loaded' && photo && (
        <p className="mt-1 text-[10px] leading-tight text-[#a89f91]">
          Photo: {photo.creator},{' '}
          <a
            href={photo.licenceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-[#f6f2ea]"
          >
            {photo.licence}
          </a>
        </p>
      )}
    </div>
  );
}
