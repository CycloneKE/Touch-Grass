import { FORMAT_META, type RoundFormat } from '../../shared/types';

interface FormatIllustrationProps {
  format: RoundFormat;
  className?: string;
}

const FORMAT_ALT_TEXT: Record<RoundFormat, string> = {
  kitendawili:
    'Illustrated grandmother storyteller seated under an acacia tree at night beside a warm glowing campfire',
  sheng_bluff:
    'Bold matatu-art graffiti speech bubbles exchanging Kenyan slang phrases',
  kcpe_revenge:
    'Classic primary school desk, green chalkboard, and ruled exercise book',
  matatu_madness:
    'Colourful Kenyan graffiti matatu minibus with geometric patterns and bold outlines',
  mama_mboga:
    'East African market vegetable kiosk stocked with sukuma wiki greens, tomatoes, and onions',
  name_the_jam:
    'Sound system speaker stacks booming bass waves beside silhouetted dancers',
  county_clash:
    'Stylised Kenya map outline decorated with mountain, coastal, and wildlife landmark badges',
  pub_nostalgia:
    'Retro wooden living-room television with rabbit-ear antennae glowing warm amber beside a classic pub soda glass and cassette tape',
  una_uhakika:
    'Big golden question mark between a green Kweli tick tag and a red Uongo cross tag, with a hand-drawn number guess underneath',
  icebreaker:
    'Two glowing hearts alongside a bold illustrated party game die',
};

/**
 * Hand-coded inline SVG artwork for each of the 10 Touch Grass round formats.
 * Bold East African flat illustration with thick outlines and warm palette.
 */
export function RoundFormatIllustration({ format, className = '' }: FormatIllustrationProps) {
  const alt = FORMAT_ALT_TEXT[format] || FORMAT_META[format]?.label || format;

  return (
    <svg
      viewBox="0 0 240 150"
      role="img"
      aria-label={alt}
      className={`w-full h-auto block ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="4" y="4" width="232" height="142" rx="16" fill="#181512" stroke="#f6f2ea" strokeOpacity="0.14" strokeWidth="2.5" />

      {format === 'kitendawili' && (
        <g>
          {/* Night Sky + Stars + Crescent Moon */}
          <rect x="8" y="8" width="224" height="134" rx="12" fill="#18202c" />
          <path d="M188 26 A14 14 0 1 0 202 44 A11 11 0 1 1 188 26 Z" fill="#e09f3e" />
          <circle cx="42" cy="30" r="2.5" fill="#f6f2ea" />
          <circle cx="88" cy="22" r="2" fill="#e09f3e" />
          <circle cx="152" cy="34" r="2" fill="#f6f2ea" />

          {/* Acacia Tree Silhouette */}
          <path d="M58 118 V70 C58 58 64 50 74 42" stroke="#13110f" strokeWidth="8" fill="none" strokeLinecap="round" />
          <ellipse cx="66" cy="40" rx="52" ry="16" fill="#2d936c" stroke="#13110f" strokeWidth="3.5" />
          <ellipse cx="90" cy="48" rx="34" ry="11" fill="#1f6b4e" stroke="#13110f" strokeWidth="3" />

          {/* Ground */}
          <path d="M8 114 Q120 104 232 114 V142 H8 Z" fill="#2b2118" stroke="#13110f" strokeWidth="3" />

          {/* Grandmother Storyteller in Kitenge Shawl */}
          <circle cx="98" cy="84" r="11" fill="#6e4228" stroke="#13110f" strokeWidth="3" />
          <path d="M87 82 C88 70, 108 70, 109 82 Z" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />
          <path d="M80 122 C80 98, 90 94, 98 94 C108 94, 118 100, 118 122 Z" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <path d="M84 106 L112 106" stroke="#1b9aaa" strokeWidth="4" />

          {/* Glowing Campfire */}
          <ellipse cx="158" cy="122" rx="20" ry="6" fill="#13110f" />
          <path d="M144 120 L172 114 M144 114 L172 120" stroke="#5c3824" strokeWidth="5" strokeLinecap="round" />
          <path d="M158 84 C146 98, 146 116, 158 116 C170 116, 172 98, 158 84 Z" fill="#f26419" stroke="#13110f" strokeWidth="3" />
          <path d="M158 96 C152 104, 153 114, 158 114 C164 114, 165 104, 158 96 Z" fill="#ffd166" />
        </g>
      )}

      {format === 'sheng_bluff' && (
        <g>
          <rect x="8" y="8" width="224" height="134" rx="12" fill="#1e1922" />
          {/* Diagonal spray stripes */}
          <path d="M16 120 L70 16 M180 134 L224 44" stroke="#e09f3e" strokeOpacity="0.18" strokeWidth="14" />

          {/* Left Orange Speech Bubble */}
          <path
            d="M24 26 H124 A14 14 0 0 1 138 40 V74 A14 14 0 0 1 124 88 H64 L42 106 L48 88 H24 A14 14 0 0 1 10 74 V40 A14 14 0 0 1 24 26 Z"
            fill="#f26419"
            stroke="#13110f"
            strokeWidth="4"
          />
          <text x="30" y="64" fill="#13110f" fontSize="18" fontWeight="900" fontFamily="sans-serif">
            RADA?!
          </text>

          {/* Right Teal Speech Bubble */}
          <path
            d="M114 58 H212 A14 14 0 0 1 226 72 V104 A14 14 0 0 1 212 118 H194 L204 134 L176 118 H114 A14 14 0 0 1 100 104 V72 A14 14 0 0 1 114 58 Z"
            fill="#1b9aaa"
            stroke="#13110f"
            strokeWidth="4"
          />
          <text x="118" y="95" fill="#f6f2ea" fontSize="16" fontWeight="900" fontFamily="sans-serif">
            KUOMOKA
          </text>

          {/* Graffiti Spark Stars */}
          <polygon points="172,20 176,30 186,32 178,38 180,48 172,42 164,48 166,38 158,32 168,30" fill="#e09f3e" stroke="#13110f" strokeWidth="2" />
        </g>
      )}

      {format === 'kcpe_revenge' && (
        <g>
          <rect x="8" y="8" width="224" height="134" rx="12" fill="#241e19" />
          {/* Classroom Green Chalkboard */}
          <rect x="26" y="16" width="188" height="72" rx="6" fill="#1b4d3e" stroke="#e09f3e" strokeWidth="4" />
          <text x="42" y="44" fill="#f6f2ea" fontSize="15" fontWeight="800" fontFamily="monospace">
            KCPE 400+
          </text>
          <line x1="42" y1="54" x2="152" y2="54" stroke="#f6f2ea" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
          <line x1="42" y1="68" x2="122" y2="68" stroke="#e09f3e" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
          <rect x="168" y="76" width="26" height="6" rx="2" fill="#f6f2ea" />

          {/* Wooden School Desk + Ruled Exercise Book */}
          <polygon points="34,104 206,104 218,136 22,136" fill="#b8763e" stroke="#13110f" strokeWidth="3.5" />
          <rect x="74" y="100" width="66" height="32" rx="3" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" transform="rotate(-4 107 116)" />
          <rect x="82" y="108" width="46" height="5" rx="1.5" fill="#1b9aaa" transform="rotate(-4 107 116)" />
          <line x1="82" y1="120" x2="128" y2="120" stroke="#a89f91" strokeWidth="2" transform="rotate(-4 107 116)" />
          {/* Yellow Pencil */}
          <path d="M158 106 L186 126" stroke="#e09f3e" strokeWidth="6" strokeLinecap="round" />
          <circle cx="187" cy="127" r="2.5" fill="#13110f" />
        </g>
      )}

      {format === 'matatu_madness' && (
        <g>
          <rect x="8" y="8" width="224" height="134" rx="12" fill="#1c2228" />
          {/* Sunset stripe */}
          <rect x="8" y="78" width="224" height="32" fill="#e09f3e" opacity="0.22" />
          {/* Asphalt road */}
          <rect x="8" y="110" width="224" height="32" fill="#13110f" />
          <line x1="20" y1="126" x2="220" y2="126" stroke="#e09f3e" strokeDasharray="18 12" strokeWidth="3" />

          {/* Graffiti Nganya Matatu */}
          <g transform="translate(30, 34)">
            <rect x="0" y="12" width="176" height="68" rx="16" fill="#f26419" stroke="#13110f" strokeWidth="4" />
            {/* Bold Zigzag Matatu Art */}
            <polygon points="4,52 38,38 72,56 108,36 144,54 172,42 172,72 4,72" fill="#1b9aaa" stroke="#13110f" strokeWidth="2.5" />
            <polygon points="12,62 166,62 158,74 16,74" fill="#e09f3e" />
            {/* Windows */}
            <rect x="16" y="20" width="38" height="22" rx="4" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" />
            <rect x="62" y="20" width="42" height="22" rx="4" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" />
            <rect x="112" y="20" width="48" height="22" rx="4" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" />
            {/* Roof carrier */}
            <rect x="34" y="4" width="96" height="8" rx="4" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
            {/* Headlight + Wheels */}
            <circle cx="168" cy="58" r="5" fill="#ffd166" stroke="#13110f" strokeWidth="2" />
            <circle cx="42" cy="82" r="15" fill="#201d1a" stroke="#f6f2ea" strokeWidth="3" />
            <circle cx="42" cy="82" r="6" fill="#e09f3e" />
            <circle cx="136" cy="82" r="15" fill="#201d1a" stroke="#f6f2ea" strokeWidth="3" />
            <circle cx="136" cy="82" r="6" fill="#e09f3e" />
          </g>
        </g>
      )}

      {format === 'mama_mboga' && (
        <g>
          <rect x="8" y="8" width="224" height="134" rx="12" fill="#201b16" />
          {/* Striped Kiosk Canopy */}
          <path d="M22 20 H218 L226 48 H14 Z" fill="#2d936c" stroke="#13110f" strokeWidth="3.5" />
          <path d="M54 20 L48 48 H84 L90 20 Z M126 20 L122 48 H158 L162 20 Z M194 20 L192 48 H222 L216 20 Z" fill="#e09f3e" />

          {/* Wooden Stall Counter */}
          <rect x="24" y="96" width="192" height="40" rx="6" fill="#7c4e2a" stroke="#13110f" strokeWidth="3.5" />
          <rect x="36" y="48" width="8" height="48" fill="#5c3824" />
          <rect x="196" y="48" width="8" height="48" fill="#5c3824" />

          {/* Sukuma Wiki Greens Basin */}
          <ellipse cx="66" cy="94" rx="28" ry="11" fill="#1b9aaa" stroke="#13110f" strokeWidth="3" />
          <circle cx="54" cy="84" r="11" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="68" cy="80" r="12" fill="#3bb283" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="78" cy="86" r="10" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />

          {/* Red Tomatoes Pyramid */}
          <ellipse cx="122" cy="94" rx="26" ry="10" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <circle cx="110" cy="87" r="8" fill="#e63946" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="122" cy="87" r="8" fill="#e63946" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="134" cy="87" r="8" fill="#e63946" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="122" cy="76" r="8" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />

          {/* Purple Onions Pile */}
          <ellipse cx="176" cy="94" rx="24" ry="10" fill="#a89f91" stroke="#13110f" strokeWidth="3" />
          <circle cx="168" cy="86" r="8" fill="#9b4d7c" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="183" cy="86" r="8" fill="#b56595" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="176" cy="77" r="7" fill="#9b4d7c" stroke="#13110f" strokeWidth="2.5" />
        </g>
      )}

      {format === 'name_the_jam' && (
        <g>
          <rect x="8" y="8" width="224" height="134" rx="12" fill="#181520" />
          {/* Left & Right Sound System Speakers */}
          <rect x="20" y="24" width="48" height="96" rx="8" fill="#2b2622" stroke="#13110f" strokeWidth="3.5" />
          <circle cx="44" cy="50" r="14" fill="#13110f" stroke="#e09f3e" strokeWidth="3" />
          <circle cx="44" cy="50" r="5" fill="#f26419" />
          <circle cx="44" cy="92" r="18" fill="#13110f" stroke="#1b9aaa" strokeWidth="3" />
          <circle cx="44" cy="92" r="6" fill="#e09f3e" />

          <rect x="172" y="24" width="48" height="96" rx="8" fill="#2b2622" stroke="#13110f" strokeWidth="3.5" />
          <circle cx="196" cy="50" r="14" fill="#13110f" stroke="#e09f3e" strokeWidth="3" />
          <circle cx="196" cy="50" r="5" fill="#f26419" />
          <circle cx="196" cy="92" r="18" fill="#13110f" stroke="#1b9aaa" strokeWidth="3" />
          <circle cx="196" cy="92" r="6" fill="#e09f3e" />

          {/* Sound Waves + Music Notes */}
          <path d="M76 58 Q88 74 76 90 M164 58 Q152 74 164 90" fill="none" stroke="#e09f3e" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M110 34 V56 M110 34 L134 28 V50" fill="none" stroke="#f26419" strokeWidth="4" strokeLinecap="round" />
          <circle cx="104" cy="58" r="6" fill="#f26419" />
          <circle cx="128" cy="52" r="6" fill="#e09f3e" />

          {/* Dancing Crowd Silhouettes */}
          <g fill="#2d936c" stroke="#13110f" strokeWidth="2.5">
            <circle cx="96" cy="84" r="9" />
            <path d="M80 134 C82 104 90 96 96 96 C104 96 112 104 114 134 Z" />
          </g>
          <g fill="#f26419" stroke="#13110f" strokeWidth="2.5">
            <circle cx="122" cy="80" r="9" />
            <path d="M106 134 C108 100 116 92 122 92 C128 92 138 100 138 134 Z" />
          </g>
          <g fill="#1b9aaa" stroke="#13110f" strokeWidth="2.5">
            <circle cx="146" cy="86" r="8" />
            <path d="M132 134 C134 106 140 98 146 98 C152 98 160 106 160 134 Z" />
          </g>
        </g>
      )}

      {format === 'county_clash' && (
        <g>
          <rect x="8" y="8" width="224" height="134" rx="12" fill="#17211d" />
          {/* Subtle Indian Ocean & Lake Victoria water accents */}
          <path
            d="M160 88 L150 108 L142 124 L135 132 L156 132 L176 102 L172 86 Z"
            fill="#1b9aaa"
            opacity="0.35"
          />
          <path
            d="M66 78 C66 90, 74 98, 82 96 L87 85 L76 78 Z"
            fill="#1b9aaa"
            opacity="0.7"
          />

          {/* Recognisable Stylised Kenya Outline: NW Turkana wedge, NE Mandera corner, SE Coast, Tanzania diagonal, West Lake Victoria notch */}
          <path
            d="M82 22 L92 16 L104 30 L132 32 L162 34 L154 52 L164 68 L160 88 L150 108 L142 124 L135 132 L114 112 L80 94 L87 85 L76 78 L79 60 L85 42 Z"
            fill="#e09f3e"
            stroke="#13110f"
            strokeWidth="4"
            strokeLinejoin="round"
          />

          {/* Lake Turkana NW wedge accent & SE coastal trim */}
          <path
            d="M91 21 L95 40"
            stroke="#1b9aaa"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M159 89 L149 108 L141 124 L135 131"
            fill="none"
            stroke="#1b9aaa"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* 3 Small Landmark Dots (North/Turkana-Rift, Central/Nairobi Highlands, Coast) */}
          <circle cx="98" cy="48" r="4.5" fill="#2d936c" stroke="#13110f" strokeWidth="2.2" />
          <circle cx="116" cy="78" r="4.5" fill="#f26419" stroke="#13110f" strokeWidth="2.2" />
          <circle cx="143" cy="116" r="4.5" fill="#1b9aaa" stroke="#13110f" strokeWidth="2.2" />
        </g>
      )}

      {format === 'pub_nostalgia' && (
        <g>
          <rect x="8" y="8" width="224" height="134" rx="12" fill="#201916" />
          {/* Warm Bar Counter */}
          <rect x="8" y="114" width="224" height="28" fill="#13110f" />
          <line x1="16" y1="114" x2="224" y2="114" stroke="#e09f3e" strokeOpacity="0.45" strokeWidth="2.5" />

          {/* Rabbit-ear TV Antennae */}
          <path d="M98 34 L74 14 M98 34 L126 14" stroke="#a89f91" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="74" cy="14" r="3" fill="#e09f3e" />
          <circle cx="126" cy="14" r="3" fill="#e09f3e" />

          {/* Retro CRT Wooden TV Cabinet */}
          <rect x="34" y="34" width="124" height="82" rx="12" fill="#7c4e2a" stroke="#13110f" strokeWidth="4" />
          <rect x="44" y="44" width="84" height="62" rx="10" fill="#1b9aaa" stroke="#13110f" strokeWidth="3" />
          {/* Glowing Retro Screen Bars + Star */}
          <path d="M48 56 H124" stroke="#ffd166" strokeOpacity="0.45" strokeWidth="4" />
          <path d="M48 72 H124" stroke="#f26419" strokeOpacity="0.4" strokeWidth="4" />
          <polygon
            points="86,52 91,64 104,65 94,74 97,87 86,80 75,87 78,74 68,65 81,64"
            fill="#ffd166"
            stroke="#13110f"
            strokeWidth="2.5"
          />
          {/* TV Tuning Dials */}
          <circle cx="142" cy="58" r="6" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="142" cy="76" r="6" fill="#f6f2ea" stroke="#13110f" strokeWidth="2.5" />
          <path d="M136 92 H148 M136 98 H148" stroke="#13110f" strokeWidth="2.5" strokeLinecap="round" />

          {/* Tall Pub Glass + Lemon Slice + Retro Badge */}
          <polygon points="174,56 206,56 201,114 179,114" fill="#f26419" stroke="#13110f" strokeWidth="3.5" />
          <rect x="174" y="56" width="32" height="10" fill="#ffd166" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="206" cy="56" r="9" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <path d="M192 56 L202 36" stroke="#f6f2ea" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {format === 'una_uhakika' && (
        <g>
          <rect x="8" y="8" width="224" height="134" rx="12" fill="#1a1c22" />
          {/* Kweli (fact) tag, tilted left */}
          <g transform="translate(22, 30) rotate(-8)">
            <rect x="0" y="0" width="66" height="30" rx="8" fill="#2d936c" stroke="#13110f" strokeWidth="3.5" />
            <path d="M12 16 L19 23 L32 9" fill="none" stroke="#f6f2ea" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <text x="38" y="20" fill="#f6f2ea" fontSize="10" fontWeight="800" fontFamily="monospace">KWELI</text>
          </g>
          {/* Uongo (myth) tag, tilted right */}
          <g transform="translate(150, 62) rotate(7)">
            <rect x="0" y="0" width="68" height="30" rx="8" fill="#c83e37" stroke="#13110f" strokeWidth="3.5" />
            <path d="M12 9 L24 23 M24 9 L12 23" fill="none" stroke="#f6f2ea" strokeWidth="4" strokeLinecap="round" />
            <text x="30" y="20" fill="#f6f2ea" fontSize="10" fontWeight="800" fontFamily="monospace">UONGO</text>
          </g>
          {/* Big golden question mark */}
          <circle cx="120" cy="64" r="34" fill="#e09f3e" stroke="#13110f" strokeWidth="4" />
          <text x="120" y="82" textAnchor="middle" fill="#13110f" fontSize="52" fontWeight="900" fontFamily="serif">?</text>
          {/* Closest-guess number strip */}
          <rect x="52" y="108" width="136" height="26" rx="7" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" />
          <text x="120" y="126" textAnchor="middle" fill="#13110f" fontSize="14" fontWeight="800" fontFamily="monospace">5,199 m ?</text>
        </g>
      )}

      {format === 'icebreaker' && (
        <g>
          <rect x="8" y="8" width="224" height="134" rx="12" fill="#221719" />
          {/* Two Overlapping Hearts */}
          <path
            d="M78 52 C78 36, 54 34, 54 52 C54 68, 78 84, 78 84 C78 84, 102 68, 102 52 C102 34, 78 36, 78 52 Z"
            fill="#f26419"
            stroke="#13110f"
            strokeWidth="3.5"
          />
          <path
            d="M114 66 C114 52, 92 50, 92 66 C92 80, 114 94, 114 94 C114 94, 136 80, 136 66 C136 50, 114 52, 114 66 Z"
            fill="#e09f3e"
            stroke="#13110f"
            strokeWidth="3.5"
          />

          {/* Bold Tilted Party Die */}
          <g transform="translate(148, 44) rotate(10)">
            <rect x="0" y="0" width="54" height="54" rx="12" fill="#f6f2ea" stroke="#13110f" strokeWidth="4" />
            <circle cx="15" cy="15" r="4.5" fill="#13110f" />
            <circle cx="39" cy="15" r="4.5" fill="#13110f" />
            <circle cx="27" cy="27" r="4.5" fill="#f26419" />
            <circle cx="15" cy="39" r="4.5" fill="#13110f" />
            <circle cx="39" cy="39" r="4.5" fill="#13110f" />
          </g>
        </g>
      )}
    </svg>
  );
}
