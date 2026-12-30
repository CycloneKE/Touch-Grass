/**
 * The symbol of the logo: three blades of grass and the sun. It is kept apart from the name
 * (brand.ts), so a new name does not need a new symbol.
 *
 * The same shapes and colours are written out in public/icon.svg, from which the app icons are
 * made: open docs/app-icons.html to make them again.
 */
export const SYMBOL = {
  /** The square around the drawing, as an SVG viewBox: left, top, size, size. */
  left: 11,
  top: 9,
  size: 44,
  blades: [
    { d: 'M29 52C20 46 15 36 14 24C22 31 27 41 29 52Z', colour: '#2fb07f' },
    { d: 'M35 52C44 46 49 36 50 24C42 31 37 41 35 52Z', colour: '#2fb07f' },
    { d: 'M32 52C26 40 27 24 32 10C37 24 38 40 32 52Z', colour: '#7be3b0' },
  ],
  sun: { x: 47, y: 15, r: 5.5, colour: '#ff8247' },
};
