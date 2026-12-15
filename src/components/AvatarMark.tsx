interface AvatarMarkProps {
  avatarId: string;
  size?: number;
  className?: string;
}

const AVATAR_ACCESSIBLE_LABELS: Record<string, string> = {
  simba: 'Simba the Lion illustrated emblem',
  nyati: 'Nyati the Buffalo illustrated emblem',
  tai: 'Tai the Eagle illustrated emblem',
  twiga: 'Twiga the Giraffe illustrated emblem',
  kifaru: 'Kifaru the Rhino illustrated emblem',
  chui: 'Chui the Leopard illustrated emblem',
  kobe: 'Kobe the Tortoise illustrated emblem',
  punda: 'Punda the Zebra illustrated emblem',
};

/**
 * Thick-outlined modern East African illustrated animal emblems (all 8 animals)
 * with beadwork collar details and crisp SVG legibility at small phone sizes and large TV screens.
 */
export function AvatarMark({ avatarId, size = 40, className = '' }: AvatarMarkProps) {
  const label = AVATAR_ACCESSIBLE_LABELS[avatarId] ?? 'Touch Grass player animal emblem';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={label}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Badge Ground */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#201d1a" stroke="#e09f3e" strokeOpacity="0.45" strokeWidth="2.5" />

      {avatarId === 'simba' && (
        <g>
          {/* Scalloped Mane + Lion Face */}
          <circle cx="32" cy="32" r="22" fill="#f26419" stroke="#13110f" strokeWidth="3" strokeDasharray="7 3" />
          <circle cx="32" cy="32" r="15" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="21" cy="20" r="4.5" fill="#e09f3e" stroke="#13110f" strokeWidth="2" />
          <circle cx="43" cy="20" r="4.5" fill="#e09f3e" stroke="#13110f" strokeWidth="2" />
          <circle cx="26" cy="29" r="2.3" fill="#13110f" />
          <circle cx="38" cy="29" r="2.3" fill="#13110f" />
          <polygon points="29,34 35,34 32,38" fill="#13110f" />
          <path d="M27 40 Q32 43 37 40" fill="none" stroke="#13110f" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {avatarId === 'nyati' && (
        <g>
          {/* Curved Buffalo Horns + Sturdy Head */}
          <path d="M12 22 C10 10, 26 14, 30 22" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" strokeLinecap="round" />
          <path d="M52 22 C54 10, 38 14, 34 22" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" strokeLinecap="round" />
          <rect x="20" y="20" width="24" height="28" rx="9" fill="#3a2f29" stroke="#13110f" strokeWidth="3" />
          <ellipse cx="32" cy="41" rx="10" ry="6" fill="#201d1a" stroke="#13110f" strokeWidth="2" />
          <circle cx="26" cy="29" r="2.2" fill="#e09f3e" />
          <circle cx="38" cy="29" r="2.2" fill="#e09f3e" />
          <path d="M28 45 Q32 50 36 45" fill="none" stroke="#e09f3e" strokeWidth="2.5" />
        </g>
      )}

      {avatarId === 'tai' && (
        <g>
          {/* Crowned Eagle */}
          <path d="M16 26 L32 14 L48 26 L44 48 H20 Z" fill="#1b9aaa" stroke="#13110f" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="32" cy="29" r="11" fill="#f6f2ea" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="28,31 36,31 32,41" fill="#e09f3e" stroke="#13110f" strokeWidth="2" />
          <circle cx="26" cy="26" r="2.2" fill="#13110f" />
          <circle cx="38" cy="26" r="2.2" fill="#13110f" />
          <path d="M24 18 L32 12 L40 18" fill="none" stroke="#f26419" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {avatarId === 'twiga' && (
        <g>
          {/* Giraffe Ossicones + Spotted Face */}
          <line x1="25" y1="12" x2="27" y2="22" stroke="#13110f" strokeWidth="3" strokeLinecap="round" />
          <line x1="39" y1="12" x2="37" y2="22" stroke="#13110f" strokeWidth="3" strokeLinecap="round" />
          <circle cx="25" cy="11" r="3" fill="#f26419" stroke="#13110f" strokeWidth="2" />
          <circle cx="39" cy="11" r="3" fill="#f26419" stroke="#13110f" strokeWidth="2" />
          <polygon points="22,22 42,22 39,50 25,50" fill="#e09f3e" stroke="#13110f" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="28" cy="29" r="2.2" fill="#13110f" />
          <circle cx="36" cy="29" r="2.2" fill="#13110f" />
          <circle cx="27" cy="38" r="2.5" fill="#8b4e24" />
          <circle cx="36" cy="41" r="2" fill="#8b4e24" />
          <ellipse cx="32" cy="46" rx="7" ry="4.5" fill="#f26419" stroke="#13110f" strokeWidth="2" />
        </g>
      )}

      {avatarId === 'kifaru' && (
        <g>
          {/* Rhino Face + Dual Horns */}
          <rect x="16" y="20" width="32" height="28" rx="10" fill="#7c878e" stroke="#13110f" strokeWidth="3" />
          <polygon points="32,12 26,34 38,34" fill="#f6f2ea" stroke="#13110f" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="32,34 28,44 36,44" fill="#e09f3e" stroke="#13110f" strokeWidth="2" />
          <circle cx="23" cy="28" r="2.2" fill="#13110f" />
          <circle cx="41" cy="28" r="2.2" fill="#13110f" />
        </g>
      )}

      {avatarId === 'chui' && (
        <g>
          {/* Leopard Head + Rosettes */}
          <circle cx="19" cy="19" r="5" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="45" cy="19" r="5" fill="#e09f3e" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="32" cy="34" r="16" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <circle cx="23" cy="25" r="2.5" fill="none" stroke="#13110f" strokeWidth="2" />
          <circle cx="41" cy="25" r="2.5" fill="none" stroke="#13110f" strokeWidth="2" />
          <circle cx="26" cy="33" r="2.4" fill="#13110f" />
          <circle cx="38" cy="33" r="2.4" fill="#13110f" />
          <polygon points="29,39 35,39 32,43" fill="#f26419" stroke="#13110f" strokeWidth="1.5" />
        </g>
      )}

      {avatarId === 'kobe' && (
        <g>
          {/* Geometric Kamba/Savanna Tortoise Shell */}
          <path d="M12 42 C12 20, 52 20, 52 42 Z" fill="#2d936c" stroke="#13110f" strokeWidth="3" />
          <polygon points="32,24 42,32 38,42 26,42 22,32" fill="#e09f3e" stroke="#13110f" strokeWidth="2" />
          <circle cx="52" cy="39" r="6.5" fill="#3bb283" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="54" cy="37" r="1.6" fill="#13110f" />
          <rect x="18" y="42" width="7" height="7" rx="2" fill="#3bb283" stroke="#13110f" strokeWidth="2" />
          <rect x="38" y="42" width="7" height="7" rx="2" fill="#3bb283" stroke="#13110f" strokeWidth="2" />
        </g>
      )}

      {avatarId === 'punda' && (
        <g>
          {/* Zebra Striped Head */}
          <polygon points="20,16 26,24 18,26" fill="#f6f2ea" stroke="#13110f" strokeWidth="2.5" />
          <polygon points="44,16 38,24 46,26" fill="#f6f2ea" stroke="#13110f" strokeWidth="2.5" />
          <rect x="20" y="21" width="24" height="28" rx="9" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" />
          <path d="M21 27 H29 M35 27 H43 M21 34 H28 M36 34 H43" stroke="#13110f" strokeWidth="3" strokeLinecap="round" />
          <circle cx="26" cy="31" r="2.1" fill="#1b9aaa" />
          <circle cx="38" cy="31" r="2.1" fill="#1b9aaa" />
          <ellipse cx="32" cy="43" rx="8" ry="5" fill="#201d1a" />
        </g>
      )}

      {/* Subtle Beadwork Collar Accent */}
      <circle cx="24" cy="56" r="2" fill="#f26419" />
      <circle cx="32" cy="56" r="2" fill="#e09f3e" />
      <circle cx="40" cy="56" r="2" fill="#2d936c" />
    </svg>
  );
}

/**
 * Helper to draw geometric East African animal emblem onto the 1080x1920 PNG Recap Canvas.
 */
export function renderAvatarOnCanvas(
  ctx: CanvasRenderingContext2D,
  avatarId: string,
  cx: number,
  cy: number,
  radius: number
) {
  const palette: Record<string, string> = {
    simba: '#e09f3e',
    nyati: '#c83e37',
    tai: '#1b9aaa',
    twiga: '#f26419',
    kifaru: '#7c878e',
    chui: '#e09f3e',
    kobe: '#2d936c',
    punda: '#f6f2ea',
  };
  const accent = palette[avatarId] ?? '#e09f3e';

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#201d1a';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.stroke();

  // Inner geometric animal crest diamond + eyes
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.56);
  ctx.lineTo(cx + radius * 0.5, cy);
  ctx.lineTo(cx, cy + radius * 0.56);
  ctx.lineTo(cx - radius * 0.5, cy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#13110f';
  ctx.beginPath();
  ctx.arc(cx - radius * 0.16, cy - radius * 0.08, radius * 0.09, 0, Math.PI * 2);
  ctx.arc(cx + radius * 0.16, cy - radius * 0.08, radius * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
