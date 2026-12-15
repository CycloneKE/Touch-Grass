import { useId } from 'react';

/**
 * Landing page hero illustration:
 * Diverse illustrated East African friends gathered around a living room TV holding phones,
 * with a generic Nairobi skyline silhouette and a colourful matatu in the background.
 * Pure inline SVG, thick outlines, warm savanna/kitenge palette, zero real faces or logos.
 */
export function HeroIllustration({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');

  return (
    <svg
      viewBox="0 0 640 420"
      role="img"
      aria-label="Illustration of friends gathered around a shared living room TV holding phones, with Nairobi skyline towers and a colourful Kenyan matatu behind the window"
      className={`w-full h-auto block ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b2632" />
          <stop offset="55%" stopColor="#f26419" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#e09f3e" />
        </linearGradient>
        <pattern id={`kanga-rug-${uid}`} width="32" height="32" patternUnits="userSpaceOnUse">
          <rect width="32" height="32" fill="#2b241d" />
          <path d="M16 2 L30 16 L16 30 L2 16 Z" fill="none" stroke="#e09f3e" strokeOpacity="0.45" strokeWidth="2" />
          <circle cx="16" cy="16" r="3.5" fill="#2d936c" opacity="0.75" />
        </pattern>
      </defs>

      {/* Outer Living Room Frame */}
      <rect x="8" y="8" width="624" height="404" rx="28" fill="#1a1714" stroke="#f6f2ea" strokeOpacity="0.14" strokeWidth="3" />

      {/* Panoramic Window showing Nairobi sunset skyline + Matatu */}
      <rect x="34" y="28" width="572" height="196" rx="18" fill={`url(#sky-${uid})`} stroke="#13110f" strokeWidth="4" />

      {/* Warm Setting Sun */}
      <circle cx="495" cy="96" r="36" fill="#ffd166" opacity="0.9" />
      <circle cx="495" cy="96" r="46" fill="#ffd166" opacity="0.2" />

      {/* Distant Acacia Silhouettes */}
      <path d="M55 182 V154 M38 154 Q55 138 72 154 Z" stroke="#13110f" strokeWidth="3.5" fill="#13110f" />
      <path d="M578 182 V158 M560 158 Q578 144 596 158 Z" stroke="#13110f" strokeWidth="3" fill="#13110f" />

      {/* Generic Nairobi Skyline Silhouette (Towers + Cylindrical Tower + Pyramid Spire) */}
      <g fill="#201d1a" stroke="#13110f" strokeWidth="2.5">
        <rect x="68" y="128" width="32" height="58" rx="2" />
        <rect x="104" y="96" width="38" height="90" rx="2" />
        <rect x="148" y="114" width="28" height="72" rx="2" />
        {/* Iconic cylindrical conference tower + spire silhouette */}
        <rect x="184" y="88" width="34" height="98" rx="3" />
        <polygon points="184,88 201,62 218,88" fill="#2a2622" />
        <line x1="201" y1="62" x2="201" y2="46" stroke="#e09f3e" strokeWidth="3" />
        <rect x="226" y="106" width="30" height="80" rx="2" />
        <rect x="262" y="132" width="36" height="54" rx="2" />
        <rect x="420" y="122" width="34" height="64" rx="2" />
        <rect x="460" y="102" width="30" height="84" rx="2" />
        <rect x="524" y="126" width="34" height="60" rx="2" />
      </g>
      {/* Lit building windows */}
      <g fill="#e09f3e" opacity="0.75">
        <rect x="112" y="106" width="6" height="6" />
        <rect x="124" y="106" width="6" height="6" />
        <rect x="112" y="120" width="6" height="6" />
        <rect x="193" y="100" width="5" height="5" />
        <rect x="204" y="100" width="5" height="5" />
        <rect x="193" y="114" width="5" height="5" />
        <rect x="468" y="114" width="6" height="6" />
      </g>

      {/* Nairobi Street Strip + Colourful Matatu Passing Window */}
      <rect x="34" y="180" width="572" height="44" fill="#13110f" />
      <line x1="48" y1="202" x2="592" y2="202" stroke="#e09f3e" strokeDasharray="16 14" strokeWidth="2.5" opacity="0.6" />

      <g transform="translate(310, 145)">
        {/* Matatu body */}
        <rect x="0" y="8" width="106" height="42" rx="10" fill="#f26419" stroke="#13110f" strokeWidth="3.5" />
        {/* Roof & graffiti stripe */}
        <path d="M12 24 L38 14 L64 24 L90 14 L104 22 V32 H2 Z" fill="#1b9aaa" stroke="#13110f" strokeWidth="2" />
        <polygon points="8,32 100,32 94,42 12,42" fill="#e09f3e" />
        {/* Windows */}
        <rect x="10" y="13" width="22" height="13" rx="3" fill="#f6f2ea" stroke="#13110f" strokeWidth="2" />
        <rect x="37" y="13" width="24" height="13" rx="3" fill="#f6f2ea" stroke="#13110f" strokeWidth="2" />
        <rect x="66" y="13" width="28" height="13" rx="3" fill="#f6f2ea" stroke="#13110f" strokeWidth="2" />
        {/* Headlight & wheels */}
        <circle cx="101" cy="36" r="3.5" fill="#ffd166" />
        <circle cx="24" cy="50" r="9.5" fill="#201d1a" stroke="#f6f2ea" strokeWidth="2.5" />
        <circle cx="24" cy="50" r="3.5" fill="#e09f3e" />
        <circle cx="82" cy="50" r="9.5" fill="#201d1a" stroke="#f6f2ea" strokeWidth="2.5" />
        <circle cx="82" cy="50" r="3.5" fill="#e09f3e" />
      </g>

      {/* Window Frame Mullions */}
      <line x1="220" y1="28" x2="220" y2="224" stroke="#13110f" strokeWidth="4" />
      <line x1="420" y1="28" x2="420" y2="224" stroke="#13110f" strokeWidth="4" />

      {/* Kitenge Living Room Floor Rug */}
      <ellipse cx="320" cy="360" rx="250" ry="38" fill={`url(#kanga-rug-${uid})`} stroke="#e09f3e" strokeWidth="3" />

      {/* Shared Living Room TV on Stand (Center Focal Point) */}
      <g transform="translate(198, 92)">
        {/* TV Legs / Console */}
        <rect x="52" y="144" width="140" height="14" rx="5" fill="#3a2f26" stroke="#13110f" strokeWidth="3" />
        <line x1="84" y1="158" x2="76" y2="178" stroke="#13110f" strokeWidth="4" strokeLinecap="round" />
        <line x1="160" y1="158" x2="168" y2="178" stroke="#13110f" strokeWidth="4" strokeLinecap="round" />

        {/* Outer TV Bezel */}
        <rect x="12" y="12" width="220" height="132" rx="14" fill="#13110f" stroke="#f6f2ea" strokeWidth="3" />
        {/* TV Glow Screen */}
        <rect x="22" y="22" width="200" height="112" rx="8" fill="#201d1a" stroke="#e09f3e" strokeWidth="2" />
        {/* TV Game Prompt UI Mock inside Illustration */}
        <rect x="34" y="32" width="84" height="14" rx="4" fill="#e09f3e" />
        <text x="41" y="42" fill="#13110f" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
          KITENDAWILI!
        </text>
        <rect x="166" y="32" width="44" height="14" rx="4" fill="#2d936c" />
        <text x="174" y="42" fill="#f6f2ea" fontSize="8.5" fontWeight="700" fontFamily="monospace">
          TEGA!
        </text>
        <rect x="34" y="56" width="176" height="10" rx="3" fill="#f6f2ea" opacity="0.85" />
        <rect x="52" y="72" width="140" height="8" rx="3" fill="#a89f91" opacity="0.65" />
        {/* 2x2 Option tiles on TV */}
        <rect x="34" y="90" width="84" height="16" rx="4" fill="#2d936c" opacity="0.85" />
        <rect x="126" y="90" width="84" height="16" rx="4" fill="#1b9aaa" opacity="0.85" />
        <rect x="34" y="111" width="84" height="16" rx="4" fill="#f26419" opacity="0.85" />
        <rect x="126" y="111" width="84" height="16" rx="4" fill="#e09f3e" opacity="0.85" />
      </g>

      {/* Four Diverse Illustrated Friends with Phones (Generic Silhouettes & Kitenge Clothing) */}
      {/* Friend 1 (Far Left, standing/leaning in Sunset Orange top, holding teal phone) */}
      <g transform="translate(68, 198)">
        <circle cx="44" cy="36" r="24" fill="#5c3824" stroke="#13110f" strokeWidth="4" />
        {/* Natural curly crown hair */}
        <path d="M22 32 C18 10, 42 2, 62 12 C72 18, 70 30, 65 36 C60 22, 30 20, 22 32 Z" fill="#13110f" />
        {/* Expressive smile arc */}
        <path d="M38 44 Q45 50 52 43" fill="none" stroke="#f6f2ea" strokeWidth="2.5" strokeLinecap="round" />
        {/* Kitenge shirt */}
        <path d="M12 132 C12 82, 26 64, 44 64 C62 64, 78 82, 78 132 Z" fill="#f26419" stroke="#13110f" strokeWidth="4" />
        <path d="M26 84 L44 100 L62 84" fill="none" stroke="#e09f3e" strokeWidth="4" />
        {/* Raised hand holding glowing phone */}
        <path d="M68 92 L92 78" stroke="#5c3824" strokeWidth="10" strokeLinecap="round" />
        <rect x="86" y="54" width="22" height="34" rx="5" fill="#1b9aaa" stroke="#13110f" strokeWidth="3" />
        <rect x="90" y="59" width="14" height="22" rx="2" fill="#f6f2ea" />
      </g>

      {/* Friend 2 (Left Sofa, Acacia Green jacket & glasses, holding gold phone) */}
      <g transform="translate(174, 240)">
        <circle cx="42" cy="32" r="22" fill="#8b5a3c" stroke="#13110f" strokeWidth="4" />
        <path d="M22 26 C22 10, 62 10, 62 26 Z" fill="#13110f" />
        {/* Glasses */}
        <rect x="28" y="25" width="12" height="9" rx="3" fill="none" stroke="#e09f3e" strokeWidth="2.5" />
        <rect x="44" y="25" width="12" height="9" rx="3" fill="none" stroke="#e09f3e" strokeWidth="2.5" />
        <path d="M36 42 Q43 47 50 42" fill="none" stroke="#13110f" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M10 124 C10 76, 24 58, 42 58 C60 58, 76 76, 76 124 Z" fill="#2d936c" stroke="#13110f" strokeWidth="4" />
        <circle cx="42" cy="78" r="7" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
        {/* Phone */}
        <rect x="54" y="80" width="24" height="36" rx="5" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
        <rect x="58" y="85" width="16" height="24" rx="2" fill="#13110f" />
        <circle cx="66" cy="96" r="4" fill="#2d936c" />
      </g>

      {/* Friend 3 (Right Sofa, Headwrap & Indian Ocean Teal dress, holding orange phone) */}
      <g transform="translate(376, 236)">
        {/* Headwrap */}
        <path d="M22 24 C20 4, 66 4, 64 26 L56 32 L26 32 Z" fill="#e09f3e" stroke="#13110f" strokeWidth="3.5" />
        <circle cx="43" cy="36" r="22" fill="#472818" stroke="#13110f" strokeWidth="4" />
        <path d="M36 44 Q43 50 50 44" fill="none" stroke="#f6f2ea" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M12 128 C12 80, 26 62, 43 62 C62 62, 76 80, 76 128 Z" fill="#1b9aaa" stroke="#13110f" strokeWidth="4" />
        <path d="M26 74 Q43 86 60 74" fill="none" stroke="#f26419" strokeWidth="4" />
        {/* Phone */}
        <rect x="8" y="80" width="24" height="36" rx="5" fill="#f26419" stroke="#13110f" strokeWidth="3" />
        <rect x="12" y="85" width="16" height="24" rx="2" fill="#f6f2ea" />
      </g>

      {/* Friend 4 (Far Right, Savanna Gold sweater, cheering with phone) */}
      <g transform="translate(486, 196)">
        <circle cx="44" cy="36" r="24" fill="#704328" stroke="#13110f" strokeWidth="4" />
        <path d="M24 24 C28 8, 60 8, 64 24 Z" fill="#13110f" />
        <path d="M36 44 Q44 50 52 44" fill="none" stroke="#f6f2ea" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M12 134 C12 84, 26 64, 44 64 C62 64, 78 84, 78 134 Z" fill="#e09f3e" stroke="#13110f" strokeWidth="4" />
        <polygon points="30,86 44,104 58,86" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
        {/* Phone in hand */}
        <path d="M20 96 L-2 80" stroke="#704328" strokeWidth="10" strokeLinecap="round" />
        <rect x="-18" y="54" width="22" height="34" rx="5" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
        <rect x="-14" y="59" width="14" height="22" rx="2" fill="#f6f2ea" />
      </g>

      {/* Subtle Signal Waves Linking Phones to TV */}
      <g fill="none" stroke="#e09f3e" strokeWidth="2.5" strokeLinecap="round" opacity="0.7">
        <path d="M174 246 Q188 214 214 202" strokeDasharray="5 5" />
        <path d="M468 250 Q456 218 426 202" strokeDasharray="5 5" />
      </g>
    </svg>
  );
}
