import { AVATAR_OPTIONS } from '../shared/types';

interface AvatarMarkProps {
  avatarId: string;
  size?: number;
  className?: string;
}

function animalFor(avatarId: string) {
  return AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];
}

/** Each animal is one drawing with its own colour, bold enough to recognise beside a name. */
function avatarSrc(avatarId: string): string {
  return `/game/animals/${animalFor(avatarId).id}.svg`;
}

/** A player's animal, on a rounded square of that animal's colour. */
export function AvatarMark({ avatarId, size = 40, className = '' }: AvatarMarkProps) {
  return (
    <img
      src={avatarSrc(avatarId)}
      alt={animalFor(avatarId).label}
      width={size}
      height={size}
      draggable={false}
      className={`shrink-0 ${className}`}
    />
  );
}

const loaded = new Map<string, HTMLImageElement>();

/** Loads the animals, so the shareable result image can draw them straight away. */
export function preloadAvatars(avatarIds: string[]): Promise<void> {
  const jobs = avatarIds.map((id) => {
    const src = avatarSrc(id);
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
 * Draws the same animal onto the recap image canvas, centred on the given point.
 * Call preloadAvatars first; an animal that has not loaded is left out.
 */
export function renderAvatarOnCanvas(
  ctx: CanvasRenderingContext2D,
  avatarId: string,
  cx: number,
  cy: number,
  radius: number
) {
  const img = loaded.get(avatarSrc(avatarId));
  if (img) ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
}
