import { PLACE_PHOTOS_LIST } from '../shared/placePhotos';
import { NOSTALGIA_ART_CATALOG } from '../shared/pubNostalgiaArt';

/**
 * Tells the browser how wide a question picture is drawn, so it picks the right file:
 * the small copy on a phone (still sharp, even on high-density screens), the large one on a TV or laptop.
 */
export const RESPONSIVE_IMAGE_SIZES = '(min-width: 1024px) 60vw, 260px';

const started = new Set<string>();

function supportsWebp(): boolean {
  try {
    return document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

/** Starts downloading pictures in the background, so they show at once when their question comes up. */
export function preloadPictures(items: { imageUrl?: string; webpSrcSet?: string }[]): void {
  if (typeof window === 'undefined') return;
  const webp = supportsWebp();
  for (const item of items) {
    if (!item.imageUrl) continue;
    const key = item.webpSrcSet && webp ? item.webpSrcSet : item.imageUrl;
    if (started.has(key)) continue;
    started.add(key);
    const img = new Image();
    img.decoding = 'async';
    if (webp && item.webpSrcSet) {
      img.sizes = RESPONSIVE_IMAGE_SIZES;
      img.srcset = item.webpSrcSet;
    }
    img.src = item.imageUrl;
  }
}

/** The pictures a round of this kind can show. */
export function picturesForFormat(format: string | undefined): { imageUrl?: string; webpSrcSet?: string }[] {
  if (format === 'county_clash') return PLACE_PHOTOS_LIST;
  if (format === 'pub_nostalgia') return Object.values(NOSTALGIA_ART_CATALOG).filter((a) => a.kind === 'image');
  return [];
}
