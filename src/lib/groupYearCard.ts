import type { GroupYear } from '../shared/groups';
import { MOODS } from '../shared/moods';
import { formatLabel } from '../shared/types';
import { disc, fitted, glass, glow, HEIGHT, INNER, label, MARGIN, SOFT, TEXT, title, WIDTH } from './dailyCard';
import { drawLogo } from './drawLogo';

const longDate = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const monthOnly = (month: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });

export interface YearFact {
  label: string;
  value: string;
  detail: string;
}

/** What the page and the picture both say about the year. */
export function yearFacts(y: GroupYear): YearFact[] {
  return [
    ...(y.best ? [{ label: 'Best at', value: formatLabel(y.best.format), detail: `${y.best.percent}% right` }] : []),
    ...(y.worst ? [{ label: 'Worst at', value: formatLabel(y.worst.format), detail: `${y.worst.percent}% right` }] : []),
    { label: 'Best night', value: longDate(y.bestNight.day), detail: `${y.bestNight.points} points` },
    { label: 'Right answers', value: y.right.toLocaleString('en-GB'), detail: `${y.percent}% of all questions` },
  ];
}

export const yearTitle = (y: GroupYear) => (y.soFar ? `Our ${y.year} so far` : `Our ${y.year}`);

/** "Champions of March and June", or null. */
export function championLine(y: GroupYear): string | null {
  if (y.won.length === 0) return null;
  if (y.won.length > 3) return `Champions of ${y.won.length} months`;
  const months = y.won.map(monthOnly);
  const last = months.pop();
  return `Champions of ${months.length > 0 ? `${months.join(', ')} and ` : ''}${last}`;
}

/** The picture a group shares about its year. */
export async function renderGroupYearCard(name: string, y: GroupYear): Promise<HTMLCanvasElement | null> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // A canvas does not wait for a font. Without this the picture could fall back to another one.
  await Promise.all([title(60), label(60)].map((font) => document.fonts.load(font))).catch(() => undefined);

  const { base, lights } = MOODS.win;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  glow(ctx, WIDTH, 0, 1000, lights[1], 0.62);
  glow(ctx, 0, HEIGHT, 1000, lights[0], 0.58);
  disc(ctx, 60, 60, 290, lights[1], 0.3);
  disc(ctx, WIDTH - 130, HEIGHT + 90, 440, lights[0], 0.34);

  ctx.textBaseline = 'alphabetic';
  drawLogo(ctx, MARGIN, 132, 54, 620);

  ctx.fillStyle = SOFT;
  ctx.font = label(44);
  ctx.fillText(yearTitle(y), MARGIN, 262);
  ctx.fillStyle = TEXT;
  fitted(ctx, name, title, 92, INNER);
  ctx.fillText(name, MARGIN, 362);
  const nights = `${y.nights} quiz nights`;
  fitted(ctx, nights, title, 128, INNER);
  ctx.fillText(nights, MARGIN, 520);
  const champions = championLine(y);
  if (champions) {
    ctx.fillStyle = '#ffd0b6';
    fitted(ctx, champions, label, 46, INNER);
    ctx.fillText(champions, MARGIN, 600);
  }

  const gap = 24;
  const w = (INNER - gap) / 2;
  const h = 236;
  yearFacts(y).forEach((fact, i) => {
    const x = MARGIN + (i % 2) * (w + gap);
    const top = 660 + Math.floor(i / 2) * (h + gap);
    glass(ctx, x, top, w, h, 32);
    ctx.fillStyle = SOFT;
    ctx.font = label(34);
    ctx.fillText(fact.label, x + 36, top + 64);
    ctx.fillStyle = TEXT;
    fitted(ctx, fact.value, title, 52, w - 72);
    ctx.fillText(fact.value, x + 36, top + 136);
    ctx.fillStyle = SOFT;
    ctx.font = label(34);
    ctx.fillText(fact.detail, x + 36, top + 194);
  });

  ctx.fillStyle = TEXT;
  const address = `${window.location.host}/groups`;
  fitted(ctx, address, (size) => `800 ${size}px "Archivo", sans-serif`, 40, INNER);
  ctx.fillText(address, MARGIN, HEIGHT - 70);
  return canvas;
}

/** Opens the phone's share sheet with the picture, or saves it where there is none. */
export async function shareGroupYear(name: string, y: GroupYear): Promise<'shared' | 'saved'> {
  const canvas = await renderGroupYearCard(name, y);
  const blob = await new Promise<Blob | null>((resolve) => (canvas ? canvas.toBlob(resolve, 'image/png') : resolve(null)));
  if (!blob) throw new Error('This browser could not make the picture. Try another browser.');
  const file = new File([blob], `our-${y.year}-quiz-nights.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (err) {
      // Closing the share sheet is not a fault.
      if (err instanceof Error && err.name === 'AbortError') return 'shared';
    }
  }
  const link = document.createElement('a');
  link.download = file.name;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return 'saved';
}
