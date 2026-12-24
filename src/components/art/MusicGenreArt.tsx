import type { MusicEra, MusicTheme } from '../../shared/types';

interface MusicGenreArtProps {
  theme?: MusicTheme | string;
  era?: MusicEra | string;
  className?: string;
}

/** Card, cassette-label stripe and ink for each kind of music. */
const TAPE: Record<string, { card: string; stripe: string }> = {
  Gengetone: { card: '#d9342b', stripe: '#ffc629' },
  'Sheng Hip-Hop': { card: '#ffc629', stripe: '#15211b' },
  Kapuka: { card: '#1f5fc4', stripe: '#ee6c1a' },
  'Benga and Ohangla': { card: '#ee6c1a', stripe: '#0f7f57' },
  'Kenya by Region': { card: '#0f7f57', stripe: '#d9342b' },
  'Kenyan Love Songs': { card: '#f0a5b4', stripe: '#d9342b' },
  Gospel: { card: '#a9d2ff', stripe: '#1f5fc4' },
  'Bongo Flava': { card: '#1f5fc4', stripe: '#ffc629' },
  'Afrobeats (Nigeria and Ghana)': { card: '#0f7f57', stripe: '#ffc629' },
  'Amapiano (South Africa)': { card: '#ffc629', stripe: '#1f5fc4' },
  'Congolese Rhumba': { card: '#a9d2ff', stripe: '#d9342b' },
  'Global Hits': { card: '#ee6c1a', stripe: '#1f5fc4' },
};

const ERA_SHORT: Record<string, string> = { 'Classics (before 2000)': 'Before 2000' };

/**
 * A cassette with the kind of music and its years written on the label, for Name the Song.
 * It never shows album covers or artists, so the picture gives nothing away.
 */
export function MusicGenreArt({ theme = 'Global Hits', era = '2010s', className = '' }: MusicGenreArtProps) {
  const name =
    Object.keys(TAPE).find((k) => k.toLowerCase() === String(theme).toLowerCase()) ?? 'Global Hits';
  const { card, stripe } = TAPE[name];
  const label = name.replace(/\s*\(.*\)\s*$/, '');
  const years = ERA_SHORT[String(era)] ?? String(era || 'Mix');
  const spokes = [0, 60, 120, 180, 240, 300];

  return (
    <svg
      viewBox="0 0 320 200"
      role="img"
      aria-label={`Cassette labelled ${label}, ${years}`}
      className={`w-full h-auto block rounded-lg ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="320" height="200" fill={card} />
      {/* Shadow on the card, then the shell */}
      <rect x="42" y="32" width="244" height="152" rx="9" fill="#000" fillOpacity="0.22" />
      <rect x="38" y="25" width="244" height="152" rx="9" fill="#26292b" />
      <path d="M47 25.8 H273 A8 8 0 0 1 281.2 34" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.4" />
      {/* Paper label */}
      <rect x="51" y="37" width="218" height="104" rx="5" fill="#fbf6e6" />
      <rect x="51" y="73" width="218" height="52" fill={stripe} />
      <text
        x="62"
        y="62"
        fontFamily='"Bowlby One", "Arial Black", sans-serif'
        fontSize="19"
        fill="#15211b"
        {...(label.length > 15 ? { textLength: 196, lengthAdjust: 'spacingAndGlyphs' as const } : {})}
      >
        {label}
      </text>
      <text x="62" y="137" fontFamily="Archivo, sans-serif" fontWeight="700" fontSize="10.5" fill="#15211b">
        {years}
      </text>
      <text x="258" y="137" textAnchor="end" fontFamily="Archivo, sans-serif" fontWeight="700" fontSize="10.5" fill="#15211b">
        Side A
      </text>
      {/* Window and reels: more tape on the left reel, as when a side has just started */}
      <rect x="94" y="79" width="132" height="40" rx="20" fill="#26292b" />
      <rect x="138" y="84" width="44" height="30" rx="2" fill="#4a3a30" />
      <path d="M138 84 H158 A34 34 0 0 1 158 114 H138 Z" fill="#17110d" />
      {[115, 205].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="99" r="14" fill="#fbf6e6" />
          <circle cx={cx} cy="99" r="8.5" fill="#26292b" />
          {spokes.map((a) => (
            <rect key={a} x={cx - 1.6} y="86.5" width="3.2" height="6.5" fill="#fbf6e6" transform={`rotate(${a} ${cx} 99)`} />
          ))}
        </g>
      ))}
      {/* Raised foot with its holes, and the four corner screws */}
      <path d="M86 177 L93 150 H227 L234 177 Z" fill="#323638" />
      <path d="M93 150 H227" stroke="#fff" strokeOpacity="0.2" strokeWidth="1.2" />
      {[112, 208].map((cx) => (
        <circle key={cx} cx={cx} cy="166" r="4.4" fill={card} />
      ))}
      {[138, 182].map((cx) => (
        <rect key={cx} x={cx - 3.4} y="163" width="6.8" height="6.8" rx="1" fill={card} />
      ))}
      {[[46, 33], [274, 33], [46, 169], [274, 169]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="3.3" fill="#8b9092" />
          <path d={`M${x - 2} ${y - 1.2} L${x + 2} ${y + 1.2}`} stroke="#26292b" strokeWidth="1" />
        </g>
      ))}
    </svg>
  );
}
