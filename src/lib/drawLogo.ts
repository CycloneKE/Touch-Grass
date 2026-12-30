import { BRAND_NAME } from '../shared/brand';
import { SYMBOL } from '../shared/brandSymbol';

/**
 * Draws the logo on a picture that players share. `baseline` is where the letters stand and
 * `size` is their height in pixels. The caller sets nothing: font and colours come from here.
 */
export function drawLogo(ctx: CanvasRenderingContext2D, x: number, baseline: number, size: number, maxWidth: number) {
  const font = (s: number) => `800 semi-expanded ${s}px "Archivo", sans-serif`;
  let s = size;
  ctx.font = font(s);
  // The symbol is 1.4 letters tall, with a gap of 0.3: the same as on the screens.
  while (s > 20 && ctx.measureText(BRAND_NAME).width + s * 1.7 > maxWidth) {
    s -= 2;
    ctx.font = font(s);
  }

  ctx.save();
  // Letters are about 0.7 of their size tall, and the symbol is centred on them.
  ctx.translate(x, baseline - s * 0.35 - s * 0.7);
  ctx.scale((s * 1.4) / SYMBOL.size, (s * 1.4) / SYMBOL.size);
  ctx.translate(-SYMBOL.left, -SYMBOL.top);
  for (const blade of SYMBOL.blades) {
    ctx.fillStyle = blade.colour;
    ctx.fill(new Path2D(blade.d));
  }
  ctx.fillStyle = SYMBOL.sun.colour;
  ctx.beginPath();
  ctx.arc(SYMBOL.sun.x, SYMBOL.sun.y, SYMBOL.sun.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#ffd0b6';
  ctx.fillText(BRAND_NAME, x + s * 1.7, baseline);
}
