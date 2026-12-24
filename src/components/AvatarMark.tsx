import { useId } from 'react';
import { ANIMAL_PHOTOS, type AnimalPhoto } from '../shared/gamePhotos';
import { BottleTop } from './kit/BottleTop';

interface AvatarMarkProps {
  avatarId: string;
  size?: number;
  className?: string;
}

function animalFor(avatarId: string): AnimalPhoto {
  return ANIMAL_PHOTOS[avatarId] ?? ANIMAL_PHOTOS.simba;
}

/** A player's animal: the head cut out of a real photograph, on a painted bottle top. */
export function AvatarMark({ avatarId, size = 40, className = '' }: AvatarMarkProps) {
  const clip = useId().replace(/:/g, '');
  const animal = animalFor(avatarId);
  return (
    <BottleTop paint={animal.paint} shade={animal.shade} size={size} className={className} label={animal.label}>
      <clipPath id={clip}>
        <circle cx="50" cy="50" r="42" />
      </clipPath>
      <image
        href={animal.src}
        x="8"
        y="8"
        width="84"
        height="84"
        preserveAspectRatio="xMidYMid meet"
        clipPath={`url(#${clip})`}
      />
    </BottleTop>
  );
}

const loaded = new Map<string, HTMLImageElement>();

/** Loads the animal pictures, so the shareable result image can draw them straight away. */
export function preloadAvatars(avatarIds: string[]): Promise<void> {
  const jobs = avatarIds.map((id) => {
    const { src } = animalFor(id);
    if (loaded.has(src)) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        loaded.set(src, img);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = src;
    });
  });
  return Promise.all(jobs).then(() => undefined);
}

/**
 * Draws the same animal onto the recap image canvas, inside a circle of the given radius.
 * Call preloadAvatars first; an animal that has not loaded shows as a plain painted top.
 */
export function renderAvatarOnCanvas(
  ctx: CanvasRenderingContext2D,
  avatarId: string,
  cx: number,
  cy: number,
  radius: number
) {
  const animal = animalFor(avatarId);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = animal.shade;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.9, 0, Math.PI * 2);
  ctx.fillStyle = animal.paint;
  ctx.fill();
  ctx.clip();
  const img = loaded.get(animal.src);
  if (img) {
    const box = radius * 1.8;
    const scale = Math.min(box / img.naturalWidth, box / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  }
  ctx.restore();
}
