import { FORMAT_META, type RoundFormat } from '../../shared/types';

interface FormatIllustrationProps {
  format: RoundFormat;
  className?: string;
}

const CREAM = '#f6f2ea';
const INK = '#13110f';
const ORANGE = '#f26419';

/** One colour per round, so rounds are easy to tell apart at a glance. */
export const ROUND_HUES: Record<RoundFormat, string> = {
  kitendawili: '#e09f3e',
  sheng_bluff: '#f26419',
  kcpe_revenge: '#4cc38a',
  matatu_madness: '#ffd166',
  mama_mboga: '#ef6351',
  name_the_jam: '#2ec4d6',
  county_clash: '#b5e655',
  pub_nostalgia: '#6aa5ff',
  una_uhakika: '#a78bfa',
  music_history: '#38bdf8',
  roots: '#34d399',
  made_in_africa: '#f59e0b',
  think_twice: '#facc15',
  bluff_facts: '#fb7185',
  icebreaker: '#ff7a9a',
};

const FORMAT_ALT_TEXT: Record<RoundFormat, string> = {
  kitendawili: 'Riddles icon: a fire under a crescent moon',
  sheng_bluff: 'Fake Meanings icon: two speech bubbles',
  kcpe_revenge: 'Back to School icon: an open exercise book',
  matatu_madness: 'On the Road icon: the front of a matatu',
  mama_mboga: 'Food and Kitchen icon: a steaming sufuria',
  name_the_jam: 'Name the Song icon: a music note',
  county_clash: 'Know Your Counties icon: a map pin',
  pub_nostalgia: 'Throwback TV icon: an old television with antennae',
  una_uhakika: 'Are You Sure icon: a question mark',
  music_history: 'Kenyan Music History icon: a vinyl record',
  roots: 'Where We Come From icon: a tree with deep roots',
  made_in_africa: 'Made in Africa icon: a shop with a striped awning',
  think_twice: 'Work It Out icon: a light bulb',
  bluff_facts: 'Fool Your Friends icon: a mask',
  icebreaker: 'Icebreakers icon: a heart with a sparkle',
};

/**
 * Round icon: one bold, flat symbol per round on a soft tinted circle.
 * Drawn in a 64-unit box and centred in a 240 x 150 tile.
 */
export function RoundFormatIllustration({ format, className = '' }: FormatIllustrationProps) {
  const alt = FORMAT_ALT_TEXT[format] || FORMAT_META[format]?.label || format;
  const hue = ROUND_HUES[format] ?? '#e09f3e';

  return (
    <svg
      viewBox="0 0 240 150"
      role="img"
      aria-label={alt}
      className={`w-full h-auto block ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="240" height="150" rx="16" fill="#1b1815" />
      <circle cx="120" cy="75" r="64" fill={hue} fillOpacity="0.13" />
      <g transform="translate(75 30) scale(1.4)">
      {format === 'kitendawili' && (
        <>
          <path d="M50 4 A9 9 0 1 0 59 14 A7 7 0 1 1 50 4 Z" fill={CREAM}/>
          <path d="M30 6 C16 22 10 34 12 44 C14 54 22 60 32 60 C42 60 50 54 50 44 C50 34 44 28 38 22 C38 30 35 34 31 33 C27 32 26 26 30 6 Z" fill={hue}/>
          <path d="M31 36 C24 42 23 50 26 54 C28 57 36 57 38 53 C40 48 37 44 34 41 C34 44 32 45 31 36 Z" fill={CREAM}/>
        </>
      )}
      {format === 'sheng_bluff' && (
        <>
          <path d="M8 12 H40 A6 6 0 0 1 46 18 V34 A6 6 0 0 1 40 40 H20 L12 47 V40 H8 A6 6 0 0 1 2 34 V18 A6 6 0 0 1 8 12 Z" fill={hue}/>
          <path d="M26 24 H56 A6 6 0 0 1 62 30 V46 A6 6 0 0 1 56 52 H52 V59 L44 52 H26 A6 6 0 0 1 20 46 V30 A6 6 0 0 1 26 24 Z" fill={CREAM}/>
          <circle cx="33" cy="38" r="3.2" fill={INK}/><circle cx="41" cy="38" r="3.2" fill={INK}/><circle cx="49" cy="38" r="3.2" fill={INK}/>
        </>
      )}
      {format === 'kcpe_revenge' && (
        <>
          <path d="M4 16 C14 12 24 12 32 18 V54 C24 48 14 48 4 52 Z" fill={hue}/>
          <path d="M60 16 C50 12 40 12 32 18 V54 C40 48 50 48 60 52 Z" fill={CREAM}/>
          <path d="M39 26 H53 M39 33 H53 M39 40 H48" stroke={INK} strokeOpacity=".55" strokeWidth="3" strokeLinecap="round"/>
        </>
      )}
      {format === 'matatu_madness' && (
        <>
          <rect x="8" y="6" width="48" height="46" rx="10" fill={hue}/>
          <rect x="18" y="9" width="28" height="5" rx="2.5" fill={INK} fillOpacity=".6"/>
          <rect x="13" y="17" width="38" height="14" rx="4" fill={INK}/>
          <rect x="8" y="34" width="48" height="4" fill={ORANGE}/>
          <circle cx="17" cy="44" r="3.6" fill={CREAM}/><circle cx="47" cy="44" r="3.6" fill={CREAM}/>
          <rect x="26" y="42" width="12" height="5" rx="2.5" fill={INK} fillOpacity=".35"/>
          <rect x="12" y="50" width="10" height="9" rx="3" fill={hue}/><rect x="42" y="50" width="10" height="9" rx="3" fill={hue}/>
        </>
      )}
      {format === 'mama_mboga' && (
        <>
          <path d="M22 6 C18 10 26 12 22 18 M32 4 C28 9 36 11 32 18 M42 6 C38 10 46 12 42 18" stroke={CREAM} strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" fill="none"/>
          <rect x="2" y="26" width="60" height="7" rx="3.5" fill={CREAM}/>
          <path d="M8 33 H56 V44 A12 12 0 0 1 44 56 H20 A12 12 0 0 1 8 44 Z" fill={hue}/>
        </>
      )}
      {format === 'name_the_jam' && (
        <>
          <path d="M24 46 V12 L56 6 V40" stroke={CREAM} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" fill="none"/>
          <ellipse cx="16" cy="47" rx="10" ry="8" fill={hue}/><ellipse cx="48" cy="41" rx="10" ry="8" fill={hue}/>
        </>
      )}
      {format === 'county_clash' && (
        <>
          <ellipse cx="32" cy="58" rx="14" ry="3.5" fill={CREAM} fillOpacity=".25"/>
          <path d="M32 58 C20 44 12 34 12 24 A20 20 0 0 1 52 24 C52 34 44 44 32 58 Z" fill={hue}/>
          <circle cx="32" cy="24" r="8" fill={CREAM}/>
        </>
      )}
      {format === 'pub_nostalgia' && (
        <>
          <path d="M22 4 L32 16 L44 2" stroke={CREAM} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          <rect x="4" y="16" width="56" height="40" rx="10" fill={hue}/>
          <rect x="11" y="23" width="32" height="26" rx="6" fill={INK}/>
          <circle cx="51" cy="28" r="3.5" fill={INK}/><circle cx="51" cy="40" r="3.5" fill={INK}/>
        </>
      )}
      {format === 'una_uhakika' && (
        <>
          <circle cx="32" cy="32" r="28" fill={hue}/>
          <path d="M23 24 A9 9 0 1 1 36 32 C33 34 32 36 32 40" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none"/>
          <circle cx="32" cy="49" r="3.8" fill={INK}/>
        </>
      )}
      {format === 'music_history' && (
        <>
          <circle cx="32" cy="32" r="28" fill={hue}/>
          <circle cx="32" cy="32" r="21" stroke={INK} strokeOpacity=".45" strokeWidth="2" fill="none"/>
          <circle cx="32" cy="32" r="15" stroke={INK} strokeOpacity=".45" strokeWidth="2" fill="none"/>
          <circle cx="32" cy="32" r="9" fill={CREAM}/><circle cx="32" cy="32" r="2.5" fill={INK}/>
        </>
      )}
      {format === 'roots' && (
        <>
          <path d="M8 26 C8 12 20 4 32 4 C44 4 56 12 56 26 C56 32 48 34 32 34 C16 34 8 32 8 26 Z" fill={hue}/>
          <path d="M32 26 V44 M32 30 L22 22 M32 32 L42 22" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none"/>
          <path d="M32 40 V60 M32 42 C28 50 18 50 12 58 M32 42 C36 50 46 50 52 58" stroke={CREAM} strokeWidth="4" strokeLinecap="round" fill="none"/>
        </>
      )}
      {format === 'made_in_africa' && (
        <>
          <rect x="10" y="26" width="44" height="32" rx="3" fill={CREAM}/>
          <path d="M8 8 H56 L60 26 H4 Z" fill={hue}/>
          <path d="M20 8 L17 26 M32 8 V26 M44 8 L47 26" stroke={INK} strokeWidth="4"/>
          <rect x="16" y="36" width="14" height="22" fill={INK}/><rect x="36" y="36" width="12" height="10" fill={hue}/>
        </>
      )}
      {format === 'think_twice' && (
        <>
          <path d="M32 4 A20 20 0 0 1 43 41 V46 H21 V41 A20 20 0 0 1 32 4 Z" fill={hue}/>
          <path d="M26 26 L32 32 L38 26 M32 32 V44" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          <rect x="22" y="49" width="20" height="4" rx="2" fill={CREAM}/><rect x="25" y="55" width="14" height="4" rx="2" fill={CREAM}/>
        </>
      )}
      {format === 'bluff_facts' && (
        <>
          <path d="M6 12 C22 20 42 20 58 12 V30 C58 46 46 56 32 60 C18 56 6 46 6 30 Z" fill={hue}/>
          <path d="M15 28 Q21 22 27 28 M37 28 Q43 22 49 28" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none"/>
          <path d="M20 40 Q32 51 44 40" stroke={CREAM} strokeWidth="4" strokeLinecap="round" fill="none"/>
        </>
      )}
      {format === 'icebreaker' && (
        <>
          <path d="M32 56 C14 44 4 34 4 22 A13 13 0 0 1 32 16 A13 13 0 0 1 60 22 C60 34 50 44 32 56 Z" fill={hue}/>
          <path d="M46 4 L48.5 10 L55 12 L48.5 14 L46 20 L43.5 14 L37 12 L43.5 10 Z" fill={CREAM}/>
        </>
      )}
      </g>
    </svg>
  );
}
