import type { CountyFactCategory } from '../../shared/types';
import type { CountyLandmarkId } from '../../shared/placePhotos';

export type { CountyLandmarkId };

interface LandmarkMeta {
  id: CountyLandmarkId;
  label: string;
}

const LANDMARK_LABELS: Record<CountyLandmarkId, string> = {
  mount_kenya: 'Snow-capped twin peaks of Mount Kenya',
  lake_victoria: 'Lake Victoria fishing dhow at sunset',
  fort_jesus: 'Coastal coral-stone bastions of Fort Jesus in Mombasa',
  maasai_mara: 'Acacia savanna and migration plains of Maasai Mara',
  lamu_dhow: 'Traditional Lamu lateen-sail dhow on Indian Ocean waters',
  kakamega_forest: 'Lush tropical canopy of Kakamega Forest',
  lake_turkana: 'Jade waters and volcanic shores of Lake Turkana',
  hells_gate: 'Towering red-rock Fischer’s Tower gorge in Hell’s Gate',
  thimlich_ohinga: 'Ancient dry-stone circular walls of Thimlich Ohinga',
  kericho_tea: 'Rolling emerald hills of Kericho tea plantations',
  lake_nakuru: 'Pink flamingos wading in Rift Valley Lake Nakuru',
  amboseli: 'Amboseli savanna elephants beneath Kilimanjaro snowcap',
  gedi_ruins: 'Ancient coastal stone arches of Gedi Ruins',
  nairobi_park: 'Giraffe silhouette against Nairobi skyline at Nairobi National Park',
  mount_elgon: 'Highland caves and caldera ridge of Mount Elgon',
};

/**
 * Matches a County Clash fact/question/answer/county string to one of 15 iconic illustrated landmarks.
 */
export function matchCountyLandmark(
  countyName?: string,
  questionText = '',
  answerText = ''
): LandmarkMeta | null {
  const county = (countyName ?? '').toLowerCase();
  const hay = `${county} ${questionText} ${answerText}`.toLowerCase();

  // Direct county matches for the 5 key landmark circuits so generic words never hijack them
  if (county.includes('migori') || hay.includes('thimlich') || hay.includes('migori')) {
    return { id: 'thimlich_ohinga', label: LANDMARK_LABELS.thimlich_ohinga };
  }
  if (county.includes('kericho') || hay.includes('kericho') || hay.includes('tea')) {
    return { id: 'kericho_tea', label: LANDMARK_LABELS.kericho_tea };
  }
  if (county.includes('kajiado') || hay.includes('amboseli') || hay.includes('kajiado') || hay.includes('kilimanjaro')) {
    return { id: 'amboseli', label: LANDMARK_LABELS.amboseli };
  }
  if (county.includes('kilifi') || hay.includes('gedi') || hay.includes('kilifi') || hay.includes('malindi') || hay.includes('watamu')) {
    return { id: 'gedi_ruins', label: LANDMARK_LABELS.gedi_ruins };
  }
  if (county.includes('nairobi') || hay.includes('nairobi') || hay.includes('karura')) {
    return { id: 'nairobi_park', label: LANDMARK_LABELS.nairobi_park };
  }

  if (hay.includes('mount kenya') || hay.includes('nyeri') || hay.includes('kirinyaga') || hay.includes('meru') || hay.includes('tharaka')) {
    return { id: 'mount_kenya', label: LANDMARK_LABELS.mount_kenya };
  }
  if (hay.includes('victoria') || hay.includes('kisumu') || hay.includes('siaya') || hay.includes('homa bay') || hay.includes('kisii')) {
    return { id: 'lake_victoria', label: LANDMARK_LABELS.lake_victoria };
  }
  if (hay.includes('fort jesus') || hay.includes('mombasa') || hay.includes('kwale') || hay.includes('diani')) {
    return { id: 'fort_jesus', label: LANDMARK_LABELS.fort_jesus };
  }
  if (hay.includes('mara') || hay.includes('narok') || hay.includes('samburu')) {
    return { id: 'maasai_mara', label: LANDMARK_LABELS.maasai_mara };
  }
  if (hay.includes('lamu') || hay.includes('dhow') || hay.includes('tana river')) {
    return { id: 'lamu_dhow', label: LANDMARK_LABELS.lamu_dhow };
  }
  if (hay.includes('kakamega') || hay.includes('vihiga') || hay.includes('nyandiwa') || hay.includes('forest')) {
    return { id: 'kakamega_forest', label: LANDMARK_LABELS.kakamega_forest };
  }
  if (hay.includes('turkana') || hay.includes('marsabit') || hay.includes('chalbi')) {
    return { id: 'lake_turkana', label: LANDMARK_LABELS.lake_turkana };
  }
  if (hay.includes('hell') || hay.includes('naivasha') || hay.includes('nyandarua') || hay.includes('rift')) {
    return { id: 'hells_gate', label: LANDMARK_LABELS.hells_gate };
  }
  if (hay.includes('bomet') || hay.includes('nandi') || hay.includes('nyamira')) {
    return { id: 'kericho_tea', label: LANDMARK_LABELS.kericho_tea };
  }
  if (hay.includes('nakuru') || hay.includes('bogoria') || hay.includes('baringo') || hay.includes('flamingo')) {
    return { id: 'lake_nakuru', label: LANDMARK_LABELS.lake_nakuru };
  }
  if (hay.includes('taita') || hay.includes('tsavo')) {
    return { id: 'amboseli', label: LANDMARK_LABELS.amboseli };
  }
  if (hay.includes('kiambu') || hay.includes('machakos')) {
    return { id: 'nairobi_park', label: LANDMARK_LABELS.nairobi_park };
  }
  if (hay.includes('elgon') || hay.includes('bungoma') || hay.includes('trans nzoia') || hay.includes('kitale') || hay.includes('uasin gishu')) {
    return { id: 'mount_elgon', label: LANDMARK_LABELS.mount_elgon };
  }
  return null;
}

const CATEGORY_LABELS: Record<CountyFactCategory, string> = {
  History: 'County Clash History icon showing a traditional scroll and East African shield',
  Geography: 'County Clash Geography icon showing mountains and a lake',
  Tourism: 'County Clash Tourism icon showing safari binoculars and an acacia tree',
  Economy: 'County Clash Economy icon showing a tea leaf, maize cob, and tilapia fish',
  'Culture and Food': 'County Clash Culture and Food icon showing a clay cooking pot and colourful beadwork',
};

export function CountyCategoryIcon({
  category,
  size = 44,
  className = '',
}: {
  category: string;
  size?: number;
  className?: string;
}) {
  const cat = (Object.keys(CATEGORY_LABELS).find(
    (k) => k.toLowerCase() === category.toLowerCase()
  ) ?? 'Geography') as CountyFactCategory;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={CATEGORY_LABELS[cat]}
      className={`shrink-0 ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="3" y="3" width="58" height="58" rx="14" fill="#201d1a" stroke="#e09f3e" strokeWidth="2.5" />

      {cat === 'History' && (
        <g>
          {/* Traditional Shield + Scroll */}
          <path d="M22 14 C14 24, 14 40, 22 50 C30 40, 30 24, 22 14 Z" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />
          <path d="M22 18 V46" stroke="#f6f2ea" strokeWidth="2" />
          <rect x="31" y="18" width="20" height="28" rx="3" fill="#f6f2ea" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="41" cy="18" r="4" fill="#e09f3e" stroke="#13110f" strokeWidth="2" />
          <line x1="35" y1="28" x2="47" y2="28" stroke="#13110f" strokeWidth="2" />
          <line x1="35" y1="35" x2="45" y2="35" stroke="#13110f" strokeWidth="2" />
        </g>
      )}

      {cat === 'Geography' && (
        <g>
          {/* Twin Mountain Peaks & Lake */}
          <polygon points="10,42 26,18 42,42" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="28,42 42,22 55,42" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="22,24 26,18 30,24" fill="#f6f2ea" />
          <path d="M10 47 Q22 43 32 47 T54 47" fill="none" stroke="#1b9aaa" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}

      {cat === 'Tourism' && (
        <g>
          {/* Acacia + Binoculars */}
          <path d="M46 46 V30" stroke="#e09f3e" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="46" cy="27" rx="12" ry="6" fill="#2d936c" stroke="#13110f" strokeWidth="2" />
          <rect x="12" y="26" width="10" height="20" rx="4" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />
          <rect x="24" y="26" width="10" height="20" rx="4" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="17" cy="46" r="5" fill="#1b9aaa" stroke="#13110f" strokeWidth="2" />
          <circle cx="29" cy="46" r="5" fill="#1b9aaa" stroke="#13110f" strokeWidth="2" />
        </g>
      )}

      {cat === 'Economy' && (
        <g>
          {/* Tea Leaf, Maize Cob, Fish */}
          <path d="M12 34 C14 18, 28 16, 30 28 C22 34, 16 36, 12 34 Z" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <ellipse cx="44" cy="24" rx="7" ry="12" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
          <path d="M16 48 Q30 38 46 48 Q30 56 16 48 Z" fill="#1b9aaa" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="46,48 54,42 54,54" fill="#1b9aaa" stroke="#13110f" strokeWidth="2" />
        </g>
      )}

      {cat === 'Culture and Food' && (
        <g>
          {/* Clay Cooking Pot + Bead Necklace */}
          <ellipse cx="32" cy="40" rx="16" ry="12" fill="#f26419" stroke="#13110f" strokeWidth="2.5" />
          <rect x="22" y="26" width="20" height="5" rx="2" fill="#e09f3e" stroke="#13110f" strokeWidth="2" />
          <path d="M14 18 Q32 25 50 18" fill="none" stroke="#1b9aaa" strokeWidth="2.5" />
          <circle cx="20" cy="20" r="2.5" fill="#e09f3e" />
          <circle cx="32" cy="22" r="2.5" fill="#2d936c" />
          <circle cx="44" cy="20" r="2.5" fill="#f6f2ea" />
        </g>
      )}
    </svg>
  );
}

export function CountyLandmarkArt({
  landmarkId,
  alt,
  className = '',
}: {
  landmarkId: CountyLandmarkId;
  alt?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 160 100"
      role="img"
      aria-label={alt ?? LANDMARK_LABELS[landmarkId]}
      className={`w-full h-auto block ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="3" y="3" width="154" height="94" rx="14" fill="#181512" stroke="#e09f3e" strokeOpacity="0.45" strokeWidth="2.5" />

      {landmarkId === 'mount_kenya' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#1d2c3b" />
          <circle cx="128" cy="26" r="11" fill="#e09f3e" />
          <polygon points="16,90 62,24 108,90" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
          <polygon points="62,90 102,32 144,90" fill="#237556" stroke="#13110f" strokeWidth="3" />
          <polygon points="50,41 62,24 74,41 62,36" fill="#f6f2ea" />
          <polygon points="91,48 102,32 113,48" fill="#f6f2ea" />
        </g>
      )}

      {landmarkId === 'lake_victoria' && (
        <g>
          <rect x="7" y="7" width="146" height="52" rx="10" fill="#f26419" opacity="0.85" />
          <circle cx="80" cy="48" r="18" fill="#ffd166" />
          <rect x="7" y="54" width="146" height="39" fill="#1b9aaa" stroke="#13110f" strokeWidth="2.5" />
          <path d="M46 66 H104 L94 78 H54 Z" fill="#3a281c" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="74,26 74,64 100,56" fill="#f6f2ea" stroke="#13110f" strokeWidth="2.5" />
        </g>
      )}

      {landmarkId === 'fort_jesus' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#1b9aaa" opacity="0.3" />
          <rect x="7" y="72" width="146" height="21" fill="#1b9aaa" />
          <path d="M24 72 V34 H44 V42 H58 V34 H94 V42 H110 V34 H132 V72 Z" fill="#c99b66" stroke="#13110f" strokeWidth="3" />
          <rect x="68" y="50" width="18" height="22" rx="8" fill="#13110f" />
        </g>
      )}

      {landmarkId === 'maasai_mara' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#f26419" opacity="0.7" />
          <circle cx="118" cy="30" r="14" fill="#ffd166" />
          <rect x="7" y="64" width="146" height="29" fill="#e09f3e" />
          <path d="M52 68 V40" stroke="#13110f" strokeWidth="4" />
          <ellipse cx="52" cy="36" rx="28" ry="10" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <ellipse cx="102" cy="70" rx="8" ry="5" fill="#13110f" />
          <ellipse cx="122" cy="74" rx="8" ry="5" fill="#13110f" />
        </g>
      )}

      {landmarkId === 'lamu_dhow' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#1d2f3a" />
          <rect x="7" y="62" width="146" height="31" fill="#1b9aaa" />
          <path d="M36 68 H118 L104 82 H48 Z" fill="#7c4e2a" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="78,16 42,60 110,54" fill="#f6f2ea" stroke="#13110f" strokeWidth="2.5" />
        </g>
      )}

      {landmarkId === 'kakamega_forest' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#152b20" />
          <rect x="38" y="50" width="10" height="42" fill="#5c3824" />
          <rect x="108" y="46" width="12" height="46" fill="#5c3824" />
          <circle cx="44" cy="40" r="24" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
          <circle cx="80" cy="32" r="26" fill="#3bb283" stroke="#13110f" strokeWidth="3" />
          <circle cx="116" cy="42" r="22" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
        </g>
      )}

      {landmarkId === 'lake_turkana' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#e09f3e" opacity="0.35" />
          <polygon points="10,64 44,34 78,64" fill="#8f4c2c" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="88,64 124,38 152,64" fill="#70381e" stroke="#13110f" strokeWidth="2.5" />
          <rect x="7" y="62" width="146" height="31" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <path d="M24 76 Q52 70 80 76 T136 76" fill="none" stroke="#1b9aaa" strokeWidth="3" />
        </g>
      )}

      {landmarkId === 'hells_gate' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#241914" />
          <polygon points="14,90 44,24 68,90" fill="#c83e37" stroke="#13110f" strokeWidth="2.5" />
          <rect x="72" y="18" width="18" height="72" rx="4" fill="#f26419" stroke="#13110f" strokeWidth="3" />
          <polygon points="100,90 124,30 148,90" fill="#c83e37" stroke="#13110f" strokeWidth="2.5" />
        </g>
      )}

      {landmarkId === 'thimlich_ohinga' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#1e241b" />
          <circle cx="128" cy="24" r="9" fill="#e09f3e" opacity="0.85" />
          {/* Inner & outer dry-stone circular walls */}
          <path d="M18 82 C18 42, 142 42, 142 82 Z" fill="#8d8376" stroke="#13110f" strokeWidth="3" />
          <path d="M36 82 C36 56, 124 56, 124 82 Z" fill="#a89f91" stroke="#13110f" strokeWidth="2.5" />
          {/* Stone wall coursing lines */}
          <path d="M26 68 H64 M96 68 H134 M32 58 H128" stroke="#13110f" strokeWidth="2" strokeDasharray="8 4" />
          {/* Low stone lintel entrance */}
          <rect x="66" y="62" width="28" height="20" rx="4" fill="#13110f" />
          <rect x="60" y="56" width="40" height="7" rx="2" fill="#c7b8a1" stroke="#13110f" strokeWidth="2" />
          <rect x="7" y="80" width="146" height="13" fill="#2d936c" />
        </g>
      )}

      {landmarkId === 'kericho_tea' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#182722" />
          <circle cx="126" cy="24" r="10" fill="#e09f3e" />
          {/* Shade tree */}
          <path d="M36 52 V32" stroke="#5c3824" strokeWidth="4" />
          <ellipse cx="36" cy="28" rx="18" ry="8" fill="#1f6b4e" stroke="#13110f" strokeWidth="2.5" />
          {/* Terraced emerald tea rows */}
          <path d="M7 52 Q52 36 100 52 T153 46 V93 H7 Z" fill="#1f7a57" stroke="#13110f" strokeWidth="2.5" />
          <path d="M7 64 Q58 48 106 64 T153 60 V93 H7 Z" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <path d="M7 76 Q52 64 102 78 T153 74 V93 H7 Z" fill="#3bb283" stroke="#13110f" strokeWidth="2.5" />
          {/* Tea leaf plucking path lines */}
          <path d="M14 70 Q58 58 104 70 M18 82 Q60 72 110 84" fill="none" stroke="#a7e3c5" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="6 4" />
        </g>
      )}

      {landmarkId === 'lake_nakuru' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#1d222b" />
          <rect x="7" y="58" width="146" height="35" fill="#1b9aaa" />
          {/* Stylised Pink Flamingos */}
          <path d="M52 74 V52 Q52 40 60 40" fill="none" stroke="#ff7aa2" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="48" cy="54" rx="10" ry="6" fill="#ff7aa2" stroke="#13110f" strokeWidth="2" />
          <path d="M104 76 V54 Q104 42 112 42" fill="none" stroke="#ff7aa2" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="100" cy="56" rx="10" ry="6" fill="#ff7aa2" stroke="#13110f" strokeWidth="2" />
        </g>
      )}

      {landmarkId === 'amboseli' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#f26419" opacity="0.6" />
          <circle cx="132" cy="24" r="10" fill="#ffd166" />
          {/* Broad flat-topped Kilimanjaro volcano silhouette with snowcap */}
          <path d="M24 70 L66 24 H104 L144 70 Z" fill="#3d352e" stroke="#13110f" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M56 36 L66 24 H104 L114 36 L98 33 L85 38 L72 33 Z" fill="#f6f2ea" />
          {/* Golden Amboseli plain */}
          <rect x="7" y="68" width="146" height="25" fill="#e09f3e" />
          {/* Recognisable Elephant with ear, curved trunk & white tusks */}
          <ellipse cx="46" cy="64" rx="15" ry="11" fill="#201d1a" stroke="#13110f" strokeWidth="2" />
          <circle cx="62" cy="60" r="8" fill="#201d1a" />
          <ellipse cx="55" cy="59" rx="5" ry="7" fill="#3a332d" />
          <rect x="35" y="70" width="6" height="14" rx="2" fill="#201d1a" />
          <rect x="49" y="70" width="6" height="14" rx="2" fill="#201d1a" />
          <path d="M68 62 Q76 68 72 78" fill="none" stroke="#201d1a" strokeWidth="4" strokeLinecap="round" />
          <path d="M65 65 Q73 67 76 63" fill="none" stroke="#f6f2ea" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {landmarkId === 'gedi_ruins' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#18291e" />
          {/* Coral-rag Swahili ruined arch & broken pillar */}
          <path d="M28 84 V36 H112 V84 H92 V56 A22 22 0 0 0 48 56 V84 Z" fill="#c7b8a1" stroke="#13110f" strokeWidth="3" />
          <path d="M118 84 V46 H134 V84 Z" fill="#b4a38a" stroke="#13110f" strokeWidth="2.5" />
          {/* Coastal fig roots & foliage draping over stone ruins */}
          <path d="M40 36 C44 52, 34 66, 36 84 M96 36 C94 50, 104 64, 102 84" fill="none" stroke="#5c3824" strokeWidth="4" strokeLinecap="round" />
          <circle cx="38" cy="30" r="14" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="118" cy="32" r="13" fill="#2d936c" stroke="#13110f" strokeWidth="2.5" />
          <rect x="7" y="82" width="146" height="11" fill="#2d936c" />
        </g>
      )}

      {landmarkId === 'nairobi_park' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#f26419" opacity="0.68" />
          <circle cx="126" cy="24" r="10" fill="#ffd166" />
          {/* Nairobi City Skyline behind Park */}
          <rect x="16" y="34" width="14" height="36" fill="#201d1a" />
          <polygon points="34,70 34,20 44,14 54,20 54,70" fill="#201d1a" />
          <rect x="58" y="28" width="14" height="42" fill="#201d1a" />
          <rect x="76" y="38" width="12" height="32" fill="#201d1a" />
          <line x1="44" y1="8" x2="44" y2="16" stroke="#201d1a" strokeWidth="2.5" />
          {/* Savanna Park Foreground */}
          <rect x="7" y="68" width="146" height="25" fill="#e09f3e" />
          {/* Giraffe Foreground */}
          <ellipse cx="108" cy="64" rx="11" ry="6" fill="#13110f" />
          <path d="M100 68 L98 84 M114 68 L116 84" stroke="#13110f" strokeWidth="4" strokeLinecap="round" />
          <path d="M114 62 L123 32 L131 31" stroke="#13110f" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="127" cy="31" r="4" fill="#13110f" />
        </g>
      )}

      {landmarkId === 'mount_elgon' && (
        <g>
          <rect x="7" y="7" width="146" height="86" rx="10" fill="#1b2520" />
          <path d="M14 88 L46 34 L114 34 L146 88 Z" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
          <ellipse cx="80" cy="68" rx="18" ry="14" fill="#13110f" />
          <circle cx="122" cy="24" r="9" fill="#e09f3e" />
        </g>
      )}
    </svg>
  );
}
