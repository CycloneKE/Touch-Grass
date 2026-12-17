export type RiddleVisualKey =
  | 'eye'
  | 'pineapple'
  | 'river'
  | 'egg'
  | 'mushroom'
  | 'moon'
  | 'fire'
  | 'sun'
  | 'shadow'
  | 'wind'
  | 'rain'
  | 'drum'
  | 'needle'
  | 'pot'
  | 'maize'
  | 'star'
  | 'mountain'
  | 'shoes'
  | 'tree'
  | 'clock'
  | 'watermelon'
  | 'teeth'
  | 'medallion';

function matchRiddleVisualKey(answerText: string): { key: RiddleVisualKey; alt: string } {
  const hay = answerText.toLowerCase();
  if (/\b(eye|eyes|jicho|macho)\b/.test(hay)) return { key: 'eye', alt: 'Illustrated human eye between two eyelids' };
  if (/\b(pineapple|nanasi)\b/.test(hay)) return { key: 'pineapple', alt: 'Illustrated golden pineapple with spiky crown' };
  if (/\b(river|mto|stream|water)\b/.test(hay)) return { key: 'river', alt: 'Illustrated winding blue East African river' };
  if (/\b(egg|yai|mayai)\b/.test(hay)) return { key: 'egg', alt: 'Illustrated speckled egg sitting inside a woven nest' };
  if (/\b(mushroom|uyoga)\b/.test(hay)) return { key: 'mushroom', alt: 'Illustrated speckled mushroom under grass' };
  if (/\b(moon|mwezi)\b/.test(hay)) return { key: 'moon', alt: 'Illustrated golden crescent moon' };
  if (/\b(fire|moto|flame)\b/.test(hay)) return { key: 'fire', alt: 'Illustrated bright campfire flame' };
  if (/\b(sun|jua)\b/.test(hay)) return { key: 'sun', alt: 'Illustrated radiant golden savanna sun' };
  if (/\b(shadow|kivuli)\b/.test(hay)) return { key: 'shadow', alt: 'Illustrated figure casting a dark shadow across golden ground' };
  if (/\b(wind|upepo|breeze)\b/.test(hay)) return { key: 'wind', alt: 'Illustrated swirling breeze gusts' };
  if (/\b(rain|mvua|clouds)\b/.test(hay)) return { key: 'rain', alt: 'Illustrated raincloud pouring fresh drops' };
  if (/\b(drum|ngoma)\b/.test(hay)) return { key: 'drum', alt: 'Illustrated laced East African ngoma drum' };
  if (/\b(needle|sindano|thread)\b/.test(hay)) return { key: 'needle', alt: 'Illustrated sewing needle trailing golden thread' };
  if (/\b(pot|sufuria|chungu)\b/.test(hay)) return { key: 'pot', alt: 'Illustrated traditional clay cooking pot over embers' };
  if (/\b(maize|mahindi|corn)\b/.test(hay)) return { key: 'maize', alt: 'Illustrated golden maize cob wrapped in green husks' };
  if (/\b(star|nyota|stars)\b/.test(hay)) return { key: 'star', alt: 'Illustrated night sky stars' };
  if (/\b(mountain|mlima|kilimanjaro)\b/.test(hay)) return { key: 'mountain', alt: 'Illustrated mountain peak rising above mist' };
  if (/\b(shoe|shoes|kiatu|viatu|sandal)\b/.test(hay)) return { key: 'shoes', alt: 'Illustrated pair of sturdy walking shoes' };
  if (/\b(tree|mti|acacia|banana|mgomba|ndizi)\b/.test(hay)) return { key: 'tree', alt: 'Illustrated flat-topped East African acacia tree' };
  if (/\b(clock|watch|saa|time)\b/.test(hay)) return { key: 'clock', alt: 'Illustrated round clock face' };
  if (/\b(watermelon|tikiti)\b/.test(hay)) return { key: 'watermelon', alt: 'Illustrated green-skinned red watermelon slice with black seeds' };
  if (/\b(teeth|tooth|meno|jino)\b/.test(hay)) return { key: 'teeth', alt: 'Illustrated cheerful row of white teeth' };

  return {
    key: 'medallion',
    alt: 'Decorative East African kitenge and beadwork cultural medallion',
  };
}

/**
 * Illustrated reveal card for Kitendawili riddle answers (22 common answers + decorative kitenge fallback).
 */
export function RiddleAnswerArt({
  answer,
  size = 104,
  className = '',
}: {
  answer: string;
  size?: number;
  className?: string;
}) {
  const { key, alt } = matchRiddleVisualKey(answer);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 112 112"
      role="img"
      aria-label={alt}
      className={`shrink-0 ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="4" y="4" width="104" height="104" rx="22" fill="#181512" stroke="#e09f3e" strokeWidth="3" />

      {key === 'eye' && (
        <g>
          <path d="M16 56 Q56 24 96 56 Q56 88 16 56 Z" fill="#f6f2ea" stroke="#13110f" strokeWidth="3.5" />
          <circle cx="56" cy="56" r="15" fill="#1b9aaa" stroke="#13110f" strokeWidth="3" />
          <circle cx="56" cy="56" r="7" fill="#13110f" />
          <circle cx="60" cy="52" r="3" fill="#f6f2ea" />
        </g>
      )}

      {key === 'pineapple' && (
        <g>
          <polygon points="56,14 42,38 70,38" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="36,24 48,42 60,34" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="76,24 64,42 52,34" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <ellipse cx="56" cy="68" rx="24" ry="28" fill="#e09f3e" stroke="#13110f" strokeWidth="3.5" />
          <path d="M40 54 L72 82 M40 82 L72 54" stroke="#f26419" strokeWidth="3" />
        </g>
      )}

      {key === 'egg' && (
        <g>
          <ellipse cx="56" cy="82" rx="34" ry="12" fill="#8b5a3c" stroke="#13110f" strokeWidth="3" />
          <path d="M36 58 C36 28, 76 28, 76 58 C76 76, 68 84, 56 84 C44 84, 36 76, 36 58 Z" fill="#f6f2ea" stroke="#13110f" strokeWidth="3.5" />
          <circle cx="48" cy="48" r="3" fill="#e09f3e" />
          <circle cx="64" cy="60" r="2.5" fill="#e09f3e" />
        </g>
      )}

      {key === 'watermelon' && (
        <g>
          <path d="M18 66 A38 38 0 0 0 94 66 Z" fill="#2d936c" stroke="#13110f" strokeWidth="3.5" />
          <path d="M25 66 A31 31 0 0 0 87 66 Z" fill="#c83e37" stroke="#f6f2ea" strokeWidth="2.5" />
          <circle cx="42" cy="74" r="2.5" fill="#13110f" />
          <circle cx="56" cy="80" r="2.5" fill="#13110f" />
          <circle cx="70" cy="74" r="2.5" fill="#13110f" />
        </g>
      )}

      {key === 'teeth' && (
        <g>
          <path d="M22 44 Q56 26 90 44 Q90 80 56 84 Q22 80 22 44 Z" fill="#c83e37" stroke="#13110f" strokeWidth="3.5" />
          <rect x="30" y="42" width="12" height="15" rx="3" fill="#f6f2ea" stroke="#13110f" strokeWidth="2" />
          <rect x="43" y="40" width="13" height="17" rx="3" fill="#f6f2ea" stroke="#13110f" strokeWidth="2" />
          <rect x="57" y="40" width="13" height="17" rx="3" fill="#f6f2ea" stroke="#13110f" strokeWidth="2" />
          <rect x="71" y="42" width="11" height="15" rx="3" fill="#f6f2ea" stroke="#13110f" strokeWidth="2" />
        </g>
      )}

      {key === 'shadow' && (
        <g>
          <circle cx="38" cy="36" r="11" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
          <rect x="31" y="48" width="14" height="30" rx="6" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />
          <ellipse cx="68" cy="84" rx="28" ry="8" fill="#13110f" stroke="#a89f91" strokeOpacity="0.4" strokeWidth="2" />
          <polygon points="36,78 90,82 84,88 32,84" fill="#13110f" />
        </g>
      )}

      {key === 'river' && (
        <g>
          <rect x="12" y="14" width="88" height="84" rx="14" fill="#2d936c" opacity="0.35" />
          <path d="M72 16 C42 36, 86 58, 38 96" fill="none" stroke="#1b9aaa" strokeWidth="22" strokeLinecap="round" />
          <path d="M72 16 C42 36, 86 58, 38 96" fill="none" stroke="#f6f2ea" strokeOpacity="0.45" strokeWidth="3" strokeDasharray="8 8" strokeLinecap="round" />
        </g>
      )}

      {key === 'mushroom' && (
        <g>
          <rect x="46" y="54" width="20" height="36" rx="6" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" />
          <path d="M22 58 C22 26, 90 26, 90 58 Z" fill="#f26419" stroke="#13110f" strokeWidth="3.5" />
          <circle cx="42" cy="42" r="5" fill="#f6f2ea" />
          <circle cx="68" cy="46" r="4" fill="#f6f2ea" />
          <circle cx="56" cy="34" r="4" fill="#e09f3e" />
        </g>
      )}

      {key === 'moon' && (
        <g>
          <path d="M68 24 A32 32 0 1 0 88 76 A24 24 0 1 1 68 24 Z" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <circle cx="76" cy="38" r="3" fill="#f6f2ea" />
          <circle cx="84" cy="54" r="2.5" fill="#f6f2ea" />
        </g>
      )}

      {key === 'fire' && (
        <g>
          <path d="M56 18 C32 46, 30 88, 56 90 C82 88, 80 46, 56 18 Z" fill="#f26419" stroke="#13110f" strokeWidth="3.5" />
          <path d="M56 42 C42 60, 44 84, 56 84 C68 84, 70 60, 56 42 Z" fill="#ffd166" />
        </g>
      )}

      {key === 'sun' && (
        <g>
          <circle cx="56" cy="56" r="22" fill="#e09f3e" stroke="#f26419" strokeWidth="4" />
          <path d="M56 16 V26 M56 86 V96 M16 56 H26 M86 56 H96 M28 28 L35 35 M77 77 L84 84 M84 28 L77 35 M35 77 L28 84" stroke="#ffd166" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {key === 'wind' && (
        <g fill="none" stroke="#1b9aaa" strokeWidth="5" strokeLinecap="round">
          <path d="M20 40 H72 C84 40 84 24 70 24 C62 24 60 30 62 34" />
          <path d="M16 58 H84 C94 58 94 72 82 72 C74 72 72 66 74 63" stroke="#e09f3e" />
          <path d="M26 76 H64" />
        </g>
      )}

      {key === 'rain' && (
        <g>
          <path d="M34 54 H78 A14 14 0 0 0 78 28 A18 18 0 0 0 42 26 A14 14 0 0 0 34 54 Z" fill="#a89f91" stroke="#13110f" strokeWidth="3" />
          <line x1="38" y1="64" x2="32" y2="82" stroke="#1b9aaa" strokeWidth="4" strokeLinecap="round" />
          <line x1="56" y1="64" x2="50" y2="86" stroke="#1b9aaa" strokeWidth="4" strokeLinecap="round" />
          <line x1="74" y1="64" x2="68" y2="82" stroke="#1b9aaa" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {key === 'drum' && (
        <g>
          <polygon points="32,26 80,26 70,86 42,86" fill="#f26419" stroke="#13110f" strokeWidth="3.5" />
          <ellipse cx="56" cy="26" rx="24" ry="8" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" />
          <path d="M36 30 L46 82 M76 30 L66 82 M56 34 V86" stroke="#e09f3e" strokeWidth="3" />
        </g>
      )}

      {key === 'needle' && (
        <g>
          <path d="M24 88 Q56 94 72 64 Q82 46 66 42" fill="none" stroke="#e09f3e" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="30" y1="82" x2="84" y2="24" stroke="#f6f2ea" strokeWidth="5" strokeLinecap="round" />
          <circle cx="80" cy="28" r="4" fill="#181512" stroke="#f6f2ea" strokeWidth="2.5" />
        </g>
      )}

      {key === 'pot' && (
        <g>
          <ellipse cx="56" cy="64" rx="28" ry="22" fill="#f26419" stroke="#13110f" strokeWidth="3.5" />
          <rect x="38" y="34" width="36" height="10" rx="4" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <path d="M44 26 Q42 18 48 16 M64 26 Q62 18 68 16" fill="none" stroke="#f6f2ea" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {key === 'maize' && (
        <g>
          <ellipse cx="56" cy="52" rx="16" ry="30" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <path d="M34 52 Q36 88 56 90 Q46 66 42 52 Z" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <path d="M78 52 Q76 88 56 90 Q66 66 70 52 Z" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
        </g>
      )}

      {key === 'star' && (
        <g>
          <polygon points="56,18 65,42 90,44 70,60 76,86 56,72 36,86 42,60 22,44 47,42" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <circle cx="26" cy="24" r="3" fill="#f6f2ea" />
          <circle cx="88" cy="78" r="3" fill="#1b9aaa" />
        </g>
      )}

      {key === 'mountain' && (
        <g>
          <polygon points="16,88 56,24 96,88" fill="#2d936c" stroke="#13110f" strokeWidth="3.5" />
          <polygon points="41,48 56,24 71,48 56,42" fill="#f6f2ea" />
        </g>
      )}

      {key === 'shoes' && (
        <g>
          <path d="M20 68 H68 L62 46 H42 L34 58 H20 Z" fill="#f26419" stroke="#13110f" strokeWidth="3" />
          <rect x="20" y="68" width="48" height="8" rx="3" fill="#f6f2ea" stroke="#13110f" strokeWidth="2.5" />
          <path d="M44 48 H88 L84 28 H64 L58 38 H44 Z" fill="#1b9aaa" stroke="#13110f" strokeWidth="3" />
          <rect x="44" y="48" width="44" height="7" rx="3" fill="#f6f2ea" stroke="#13110f" strokeWidth="2.5" />
        </g>
      )}

      {key === 'tree' && (
        <g>
          <path d="M56 90 V48" stroke="#8b5a3c" strokeWidth="7" strokeLinecap="round" />
          <ellipse cx="56" cy="40" rx="36" ry="14" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
          <ellipse cx="68" cy="48" rx="22" ry="9" fill="#3bb283" stroke="#13110f" strokeWidth="2.5" />
        </g>
      )}

      {key === 'clock' && (
        <g>
          <circle cx="56" cy="56" r="32" fill="#f6f2ea" stroke="#13110f" strokeWidth="4" />
          <circle cx="56" cy="56" r="4" fill="#f26419" />
          <line x1="56" y1="56" x2="56" y2="34" stroke="#13110f" strokeWidth="4" strokeLinecap="round" />
          <line x1="56" y1="56" x2="74" y2="62" stroke="#f26419" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {key === 'medallion' && (
        <g>
          <circle cx="56" cy="56" r="36" fill="none" stroke="#e09f3e" strokeWidth="5" />
          <polygon points="56,22 90,56 56,90 22,56" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
          <polygon points="56,34 78,56 56,78 34,56" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="56" cy="56" r="10" fill="#1b9aaa" stroke="#f6f2ea" strokeWidth="2.5" />
        </g>
      )}
    </svg>
  );
}
