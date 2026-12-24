import type { MusicEra, MusicTheme } from '../../shared/types';

interface MusicGenreArtProps {
  theme?: MusicTheme | string;
  era?: MusicEra | string;
  className?: string;
}

const ERA_BAND: Record<string, { bg: string; fg: string; short: string }> = {
  'Classics (before 2000)': { bg: '#e09f3e', fg: '#13110f', short: 'Pre-2000 Classic' },
  '2000s': { bg: '#f26419', fg: '#13110f', short: '2000s Era' },
  '2010s': { bg: '#1b9aaa', fg: '#f6f2ea', short: '2010s Era' },
  '2020s': { bg: '#2d936c', fg: '#f6f2ea', short: '2020s Era' },
};

const THEME_ALT: Record<MusicTheme, string> = {
  Gengetone: 'Illustrated Gengetone soundcard with street graffiti wave shapes and booming speaker cones',
  'Sheng Hip-Hop': 'Illustrated Sheng Hip-Hop soundcard with retro boombox and studio microphone',
  Kapuka: 'Illustrated Kapuka soundcard with twin turntables and golden synth pulses',
  'Benga and Ohangla': 'Illustrated Benga and Ohangla soundcard with electric acoustic guitar strings and traditional drum',
  'Kenya by Region': 'Illustrated soundcard of Kenya from the coast to Mount Kenya, with a dhow, the mountain and a drum',
  'Kenyan Love Songs': 'Illustrated Kenyan Love Songs soundcard with acoustic guitar, heart, and desert rose petals',
  Gospel: 'Illustrated Gospel soundcard with joyful choir robes and radiant golden light beams',
  'Bongo Flava': 'Illustrated Bongo Flava soundcard with coastal palm silhouette and ocean drums',
  'Afrobeats (Nigeria and Ghana)': 'Illustrated Afrobeats soundcard with talking drum and bold brass horn',
  'Amapiano (South Africa)': 'Illustrated Amapiano soundcard with deep log drum slats and warm synth bars',
  'Congolese Rhumba': 'Illustrated Congolese Rhumba soundcard with brass horns and fluid dance silhouettes',
  'Global Hits': 'Illustrated Global Hits soundcard with gleaming vinyl record and geometric equaliser',
};

/**
 * Original illustrated genre artwork cards for Name the Jam (never real album covers or artists).
 * Includes a distinct era color band along the bottom edge.
 */
export function MusicGenreArt({ theme = 'Global Hits', era = '2010s', className = '' }: MusicGenreArtProps) {
  const safeTheme = (Object.keys(THEME_ALT).find(
    (k) => k.toLowerCase() === String(theme).toLowerCase()
  ) ?? 'Global Hits') as MusicTheme;

  const eraStyle = ERA_BAND[String(era)] ?? { bg: '#e09f3e', fg: '#13110f', short: String(era || 'Mix') };
  const alt = `${THEME_ALT[safeTheme]} (${eraStyle.short})`;
  // The band is 204 units wide. Drop bracketed notes ("(Nigeria and Ghana)") and
  // squeeze anything still too long so the label is never cut off at the edges.
  const bandLabel = `${safeTheme.replace(/\s*\(.*\)\s*$/, '')} · ${eraStyle.short}`.toUpperCase();
  const fitProps = bandLabel.length > 24 ? { textLength: 188, lengthAdjust: 'spacingAndGlyphs' as const } : {};

  return (
    <svg
      viewBox="0 0 220 132"
      role="img"
      aria-label={alt}
      className={`w-full h-auto block ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="3" y="3" width="214" height="126" rx="16" fill="#181512" stroke="#f6f2ea" strokeOpacity="0.16" strokeWidth="2.5" />

      {/* Inner artwork backdrop */}
      <rect x="8" y="8" width="204" height="90" rx="12" fill="#201b24" />

      {safeTheme === 'Gengetone' && (
        <g>
          <polygon points="8,76 58,28 112,68 164,22 212,64 212,98 8,98" fill="#f26419" opacity="0.28" />
          <rect x="38" y="24" width="44" height="58" rx="8" fill="#201d1a" stroke="#e09f3e" strokeWidth="3" />
          <circle cx="60" cy="44" r="10" fill="#f26419" stroke="#13110f" strokeWidth="2" />
          <circle cx="60" cy="68" r="13" fill="#1b9aaa" stroke="#13110f" strokeWidth="2" />
          <rect x="138" y="24" width="44" height="58" rx="8" fill="#201d1a" stroke="#e09f3e" strokeWidth="3" />
          <circle cx="160" cy="44" r="10" fill="#f26419" stroke="#13110f" strokeWidth="2" />
          <circle cx="160" cy="68" r="13" fill="#1b9aaa" stroke="#13110f" strokeWidth="2" />
          <path d="M94 52 Q110 34 126 52 M94 68 Q110 50 126 68" fill="none" stroke="#e09f3e" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {safeTheme === 'Sheng Hip-Hop' && (
        <g>
          <rect x="34" y="30" width="106" height="56" rx="8" fill="#2d936c" stroke="#13110f" strokeWidth="3.5" />
          <rect x="64" y="18" width="46" height="12" rx="4" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="56" cy="58" r="14" fill="#13110f" stroke="#f6f2ea" strokeWidth="2.5" />
          <circle cx="118" cy="58" r="14" fill="#13110f" stroke="#f6f2ea" strokeWidth="2.5" />
          <rect x="78" y="48" width="18" height="14" rx="2" fill="#f26419" />
          {/* Microphone */}
          <rect x="164" y="24" width="18" height="32" rx="9" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <line x1="173" y1="56" x2="173" y2="86" stroke="#f6f2ea" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {safeTheme === 'Kapuka' && (
        <g>
          {/* Retro Kapuka Synthwave Turntable */}
          <rect x="32" y="24" width="156" height="62" rx="10" fill="#1b2632" stroke="#1b9aaa" strokeWidth="3" />
          <circle cx="72" cy="55" r="22" fill="#13110f" stroke="#e09f3e" strokeWidth="3" />
          <circle cx="72" cy="55" r="7" fill="#f26419" />
          <circle cx="144" cy="55" r="22" fill="#13110f" stroke="#e09f3e" strokeWidth="3" />
          <circle cx="144" cy="55" r="7" fill="#2d936c" />
          <rect x="102" y="38" width="16" height="34" rx="3" fill="#e09f3e" />
        </g>
      )}

      {safeTheme === 'Benga and Ohangla' && (
        <g>
          {/* Acoustic/Benga Guitar + Ohangla Drum */}
          <ellipse cx="76" cy="58" rx="26" ry="20" fill="#f26419" stroke="#13110f" strokeWidth="3" />
          <circle cx="76" cy="58" r="8" fill="#13110f" />
          <rect x="98" y="52" width="54" height="10" rx="3" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="154,28 192,36 186,80 158,84" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
          <path d="M158 34 L184 74 M186 38 L160 76" stroke="#f6f2ea" strokeWidth="2" />
        </g>
      )}

      {safeTheme === 'Kenya by Region' && (
        <g>
          {/* Coast dhow, Mount Kenya, drum */}
          <path d="M14 82 Q28 76 42 82 T70 82" fill="none" stroke="#1b9aaa" strokeWidth="4" strokeLinecap="round" />
          <polygon points="22,68 64,68 56,78 30,78" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="42,24 42,64 68,64" fill="#f6f2ea" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="74,82 110,28 146,82" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
          <polygon points="110,28 98,46 106,43 111,49 116,43 122,46" fill="#f6f2ea" stroke="#13110f" strokeWidth="2" />
          <polygon points="156,40 200,40 192,82 164,82" fill="#c83e37" stroke="#13110f" strokeWidth="3" />
          <ellipse cx="178" cy="40" rx="22" ry="7" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
          <path d="M160 48 L172 80 L178 48 L184 80 L196 48" fill="none" stroke="#f6f2ea" strokeWidth="2" />
        </g>
      )}

      {safeTheme === 'Kenyan Love Songs' && (
        <g>
          <path
            d="M72 44 C72 28, 46 26, 46 44 C46 62, 72 78, 72 78 C72 78, 98 62, 98 44 C98 26, 72 28, 72 44 Z"
            fill="#c83e37"
            stroke="#13110f"
            strokeWidth="3"
          />
          <circle cx="146" cy="48" r="22" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <circle cx="146" cy="48" r="10" fill="#f26419" />
          <path d="M126 78 Q146 66 166 78" fill="none" stroke="#2d936c" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {safeTheme === 'Gospel' && (
        <g>
          <polygon points="110,12 44,96 176,96" fill="#e09f3e" opacity="0.22" />
          <circle cx="76" cy="42" r="10" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />
          <path d="M58 92 C60 64, 92 64, 94 92 Z" fill="#1b9aaa" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="110" cy="36" r="11" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
          <path d="M90 92 C92 58, 128 58, 130 92 Z" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="144" cy="42" r="10" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <path d="M126 92 C128 64, 160 64, 162 92 Z" fill="#1b9aaa" stroke="#13110f" strokeWidth="2.5" />
        </g>
      )}

      {safeTheme === 'Bongo Flava' && (
        <g>
          <rect x="8" y="64" width="204" height="34" fill="#1b9aaa" />
          <circle cx="152" cy="46" r="18" fill="#e09f3e" />
          <path d="M54 88 Q46 54 62 34" fill="none" stroke="#13110f" strokeWidth="6" strokeLinecap="round" />
          <path d="M62 34 Q42 26 32 40 M62 34 Q64 16 84 26 M62 34 Q82 32 90 48" fill="none" stroke="#2d936c" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="118" cy="70" rx="18" ry="12" fill="#f26419" stroke="#13110f" strokeWidth="3" />
        </g>
      )}

      {safeTheme === 'Afrobeats (Nigeria and Ghana)' && (
        <g>
          {/* Talking Drum + Brass Horn */}
          <path d="M50 28 H94 L82 54 L94 82 H50 L62 54 Z" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <line x1="54" y1="30" x2="54" y2="80" stroke="#f26419" strokeWidth="2.5" />
          <line x1="90" y1="30" x2="90" y2="80" stroke="#f26419" strokeWidth="2.5" />
          <polygon points="122,52 178,24 178,80" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
          <circle cx="178" cy="52" r="10" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
        </g>
      )}

      {safeTheme === 'Amapiano (South Africa)' && (
        <g>
          {/* Log Drum Slats + Piano Keys */}
          <rect x="34" y="26" width="152" height="24" rx="5" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" />
          <rect x="48" y="26" width="10" height="14" fill="#13110f" />
          <rect x="74" y="26" width="10" height="14" fill="#13110f" />
          <rect x="114" y="26" width="10" height="14" fill="#13110f" />
          <rect x="140" y="26" width="10" height="14" fill="#13110f" />
          <rect x="166" y="26" width="10" height="14" fill="#13110f" />
          <rect x="44" y="60" width="132" height="26" rx="8" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
          <line x1="76" y1="60" x2="76" y2="86" stroke="#e09f3e" strokeWidth="3" />
          <line x1="112" y1="60" x2="112" y2="86" stroke="#e09f3e" strokeWidth="3" />
          <line x1="146" y1="60" x2="146" y2="86" stroke="#e09f3e" strokeWidth="3" />
        </g>
      )}

      {safeTheme === 'Congolese Rhumba' && (
        <g>
          <polygon points="36,52 88,24 88,80" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <circle cx="130" cy="40" r="10" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />
          <path d="M116 88 Q130 56 146 88" fill="#1b9aaa" stroke="#13110f" strokeWidth="3" />
          <circle cx="164" cy="44" r="10" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <path d="M150 88 Q164 60 178 88" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
        </g>
      )}

      {safeTheme === 'Global Hits' && (
        <g>
          {/* Gleaming Vinyl Record + Equaliser Bars */}
          <circle cx="80" cy="53" r="32" fill="#13110f" stroke="#e09f3e" strokeWidth="3" />
          <circle cx="80" cy="53" r="20" fill="none" stroke="#f6f2ea" strokeOpacity="0.25" strokeWidth="2" />
          <circle cx="80" cy="53" r="10" fill="#f26419" stroke="#f6f2ea" strokeWidth="2" />
          <rect x="132" y="54" width="12" height="32" rx="3" fill="#2d936c" />
          <rect x="150" y="34" width="12" height="52" rx="3" fill="#e09f3e" />
          <rect x="168" y="44" width="12" height="42" rx="3" fill="#1b9aaa" />
          <rect x="186" y="28" width="12" height="58" rx="3" fill="#f26419" />
        </g>
      )}

      {/* Distinct Era Color Band along the Bottom */}
      <rect x="8" y="102" width="204" height="22" rx="8" fill={eraStyle.bg} />
      <text
        x="110"
        y="117"
        textAnchor="middle"
        fill={eraStyle.fg}
        fontSize="11"
        fontWeight="800"
        fontFamily="sans-serif"
        {...fitProps}
      >
        {bandLabel}
      </text>
    </svg>
  );
}
