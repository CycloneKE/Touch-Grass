import { MOODS } from '../shared/moods';
import { normalizeLanguageMix, type LanguageMix } from '../shared/types';
import { drawLogo } from './drawLogo';
import { getDailyQuip, type DailyAttemptResult } from './dailyChallenge';

export const WIDTH = 1080;
export const HEIGHT = 1350;
export const MARGIN = 76;
export const INNER = WIDTH - MARGIN * 2;

const GOLD = '#ff8247';
const INK = '#1a1420';
export const TEXT = '#ffffff';
export const SOFT = 'rgba(255, 255, 255, 0.93)';

/** The same cuts of Archivo as the screens: wide for titles, narrow for sentences. */
export const title = (size: number) => `800 semi-expanded ${size}px "Archivo", sans-serif`;
const sentence = (size: number) => `800 semi-condensed ${size}px "Archivo", sans-serif`;
export const label = (size: number) => `600 ${size}px "Archivo", sans-serif`;

/** "#1c6ea4" at 60% becomes "rgba(28, 110, 164, 0.6)". */
function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, hex: string, alpha: number) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, withAlpha(hex, alpha));
  light.addColorStop(1, withAlpha(hex, 0));
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export function disc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, hex: string, alpha: number) {
  ctx.fillStyle = withAlpha(hex, alpha);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function roundedBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function glass(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  roundedBox(ctx, x, y, w, h, r);
  ctx.fillStyle = withAlpha(MOODS.dusk.base, 0.6);
  ctx.fill();
  const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.08)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0.13)');
  ctx.fillStyle = sheen;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** A tick or a cross, so the result does not depend on colour. */
/** A tick or a cross. `size` is 1 on a box 110 wide or more. */
function mark(ctx: CanvasRenderingContext2D, x: number, y: number, right: boolean, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.strokeStyle = right ? INK : TEXT;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (right) {
    ctx.moveTo(-24, 2);
    ctx.lineTo(-7, 19);
    ctx.lineTo(25, -17);
  } else {
    ctx.moveTo(-18, -18);
    ctx.lineTo(18, 18);
    ctx.moveTo(18, -18);
    ctx.lineTo(-18, 18);
  }
  ctx.stroke();
  ctx.restore();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return line ? [...lines, line] : lines;
}

/** Shrinks the text until it fits, so a long name or date never runs off the picture. */
export function fitted(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (size: number) => string,
  size: number,
  width: number
) {
  let s = size;
  ctx.font = font(s);
  while (s > 20 && ctx.measureText(text).width > width) {
    s -= 2;
    ctx.font = font(s);
  }
}

/** "2026-12-27" as "27 December 2026". */
function readableDate(dateKey: string, isSwahili: boolean): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(isSwahili ? 'sw-KE' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** The picture a player shares after the daily quiz. */
export async function renderDailyCard({
  attempt,
  streak,
  playerName,
  languageMix,
}: {
  attempt: DailyAttemptResult;
  streak: number;
  /** Left out for someone who is not signed in. */
  playerName?: string;
  languageMix: LanguageMix;
}): Promise<HTMLCanvasElement | null> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // A canvas does not wait for a font. Without this the picture could fall back to another one.
  await Promise.all(
    [title(60), sentence(60), label(60)].map((font) => document.fonts.load(font))
  ).catch(() => undefined);

  const isSwahili = normalizeLanguageMix(languageMix) === 'swahili';
  const { base, lights } = MOODS.dusk;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  glow(ctx, WIDTH, 0, 1000, lights[1], 0.62);
  glow(ctx, 0, HEIGHT, 1000, lights[0], 0.58);
  disc(ctx, 60, 60, 290, lights[1], 0.3);
  disc(ctx, WIDTH - 130, HEIGHT + 90, 440, lights[0], 0.34);

  ctx.textBaseline = 'alphabetic';
  drawLogo(ctx, MARGIN, 132, 54, 560);

  const date = readableDate(attempt.dateKey, isSwahili);
  ctx.textAlign = 'right';
  ctx.fillStyle = SOFT;
  ctx.font = label(32);
  ctx.fillText(date, WIDTH - MARGIN, 130);
  ctx.textAlign = 'left';

  const quizName = isSwahili
    ? `Changamoto ya leo ${attempt.challengeNumber}`
    : `Daily quiz ${attempt.challengeNumber}`;
  const heading = playerName ? `${playerName} · ${quizName}` : quizName;
  fitted(ctx, heading, label, 44, INNER);
  ctx.fillText(heading, MARGIN, 290);

  ctx.fillStyle = TEXT;
  const result = `${attempt.correctCount} ${isSwahili ? 'kati ya' : 'out of'} ${attempt.totalQuestions}`;
  fitted(ctx, result, title, 136, INNER);
  ctx.fillText(result, MARGIN, 432);
  ctx.font = label(50);
  const points = attempt.score.toLocaleString('en-GB');
  ctx.fillText(isSwahili ? `Alama ${points}` : `${points} points`, MARGIN, 516);

  const gap = attempt.answers.length > 7 ? 12 : 20;
  const count = attempt.answers.length;
  const tile = (INNER - gap * (count - 1)) / count;
  const corner = Math.min(26, tile / 4);
  attempt.answers.forEach((answer, i) => {
    const x = MARGIN + i * (tile + gap);
    const y = 590;
    if (answer.isCorrect) {
      roundedBox(ctx, x, y, tile, tile, corner);
      ctx.fillStyle = GOLD;
      ctx.fill();
    } else {
      glass(ctx, x, y, tile, tile, corner);
    }
    mark(ctx, x + tile / 2, y + tile / 2, answer.isCorrect, Math.min(1, tile / 110));
  });

  const quip = getDailyQuip(attempt.correctCount, attempt.totalQuestions, streak, languageMix);
  ctx.font = sentence(54);
  const lines = wrap(ctx, quip, INNER - 96);
  const boxTop = 590 + tile + 56;
  glass(ctx, MARGIN, boxTop, INNER, 92 + lines.length * 66, 40);
  ctx.fillStyle = TEXT;
  lines.forEach((line, i) => ctx.fillText(line, MARGIN + 48, boxTop + 96 + i * 66));

  ctx.fillStyle = SOFT;
  ctx.font = label(36);
  ctx.fillText(
    isSwahili ? 'Zamu yako: maswali kumi magumu kila siku.' : 'Your turn: ten hard questions every day.',
    MARGIN,
    HEIGHT - 112
  );
  ctx.fillStyle = TEXT;
  fitted(ctx, window.location.host, (size) => `800 ${size}px "Archivo", sans-serif`, 40, INNER);
  ctx.fillText(window.location.host, MARGIN, HEIGHT - 58);

  return canvas;
}
