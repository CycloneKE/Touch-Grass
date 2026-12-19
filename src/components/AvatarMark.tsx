interface AvatarMarkProps {
  avatarId: string;
  size?: number;
  className?: string;
}

/** One flat shape. Coordinates are in a 64 x 64 box. */
type Shape =
  | { k: 'c'; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number }
  | { k: 'e'; cx: number; cy: number; rx: number; ry: number; fill?: string; stroke?: string; sw?: number }
  | { k: 'r'; x: number; y: number; w: number; h: number; rx: number; fill?: string; stroke?: string; sw?: number }
  | { k: 'p'; d: string; fill?: string; stroke?: string; sw?: number };

const AVATAR_LABELS: Record<string, string> = {
  simba: 'Simba the lion',
  nyati: 'Nyati the buffalo',
  tai: 'Tai the eagle',
  twiga: 'Twiga the giraffe',
  kifaru: 'Kifaru the rhino',
  chui: 'Chui the leopard',
  kobe: 'Kobe the tortoise',
  punda: 'Punda the zebra',
};

/**
 * The eight player animals, drawn as flat shapes with no outlines.
 * Used both for the on-screen avatar and for the shareable recap image, so the two always match.
 */
const AVATARS: Record<string, { hue: string; shapes: Shape[] }> = {
  simba: {
    hue: '#f26419',
    shapes: [
      {
        k: 'c',
        cx: 32,
        cy: 33,
        r: 21,
        fill: '#f26419'
      },
      {
        k: 'c',
        cx: 20,
        cy: 20,
        r: 5,
        fill: '#e09f3e'
      },
      {
        k: 'c',
        cx: 44,
        cy: 20,
        r: 5,
        fill: '#e09f3e'
      },
      {
        k: 'c',
        cx: 32,
        cy: 34,
        r: 14,
        fill: '#e09f3e'
      },
      {
        k: 'c',
        cx: 27,
        cy: 31,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'c',
        cx: 37,
        cy: 31,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'e',
        cx: 32,
        cy: 40,
        rx: 6,
        ry: 4.5,
        fill: '#f6d7a7'
      },
      {
        k: 'p',
        d: 'M29.5 37.5 H34.5 L32 40 Z',
        fill: '#13110f'
      }
    ]
  },
  nyati: {
    hue: '#c08457',
    shapes: [
      {
        k: 'p',
        d: 'M8 22 C10 12 22 12 26 20 C20 18 14 20 12 26 Z',
        fill: '#f6f2ea'
      },
      {
        k: 'p',
        d: 'M56 22 C54 12 42 12 38 20 C44 18 50 20 52 26 Z',
        fill: '#f6f2ea'
      },
      {
        k: 'r',
        x: 18,
        y: 17,
        w: 28,
        h: 34,
        rx: 12,
        fill: '#6b4a36'
      },
      {
        k: 'r',
        x: 22,
        y: 38,
        w: 20,
        h: 13,
        rx: 6.5,
        fill: '#8c6a52'
      },
      {
        k: 'c',
        cx: 26,
        cy: 30,
        r: 2.4,
        fill: '#f6f2ea'
      },
      {
        k: 'c',
        cx: 38,
        cy: 30,
        r: 2.4,
        fill: '#f6f2ea'
      },
      {
        k: 'c',
        cx: 28,
        cy: 44,
        r: 1.6,
        fill: '#13110f'
      },
      {
        k: 'c',
        cx: 36,
        cy: 44,
        r: 1.6,
        fill: '#13110f'
      }
    ]
  },
  tai: {
    hue: '#1b9aaa',
    shapes: [
      {
        k: 'p',
        d: 'M14 52 C14 34 20 16 32 14 C44 16 50 34 50 52 Z',
        fill: '#1b9aaa'
      },
      {
        k: 'c',
        cx: 32,
        cy: 28,
        r: 12,
        fill: '#f6f2ea'
      },
      {
        k: 'c',
        cx: 27,
        cy: 26,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'c',
        cx: 37,
        cy: 26,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'p',
        d: 'M28 31 H36 C36 36 34 40 31 42 C32 38 30 35 28 31 Z',
        fill: '#e09f3e'
      }
    ]
  },
  twiga: {
    hue: '#e09f3e',
    shapes: [
      {
        k: 'p',
        d: 'M24 18 V9 M40 18 V9',
        stroke: '#a0623a',
        sw: 3.5
      },
      {
        k: 'c',
        cx: 24,
        cy: 8,
        r: 3,
        fill: '#a0623a'
      },
      {
        k: 'c',
        cx: 40,
        cy: 8,
        r: 3,
        fill: '#a0623a'
      },
      {
        k: 'e',
        cx: 15,
        cy: 22,
        rx: 6,
        ry: 3.5,
        fill: '#e09f3e'
      },
      {
        k: 'e',
        cx: 49,
        cy: 22,
        rx: 6,
        ry: 3.5,
        fill: '#e09f3e'
      },
      {
        k: 'r',
        x: 19,
        y: 14,
        w: 26,
        h: 40,
        rx: 13,
        fill: '#e09f3e'
      },
      {
        k: 'c',
        cx: 25,
        cy: 20,
        r: 2.4,
        fill: '#a0623a'
      },
      {
        k: 'c',
        cx: 40,
        cy: 19,
        r: 2,
        fill: '#a0623a'
      },
      {
        k: 'c',
        cx: 22,
        cy: 34,
        r: 1.8,
        fill: '#a0623a'
      },
      {
        k: 'c',
        cx: 42,
        cy: 34,
        r: 1.8,
        fill: '#a0623a'
      },
      {
        k: 'c',
        cx: 27,
        cy: 28,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'c',
        cx: 37,
        cy: 28,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'r',
        x: 22,
        y: 38,
        w: 20,
        h: 14,
        rx: 7,
        fill: '#f6d7a7'
      },
      {
        k: 'c',
        cx: 28,
        cy: 44,
        r: 1.5,
        fill: '#13110f'
      },
      {
        k: 'c',
        cx: 36,
        cy: 44,
        r: 1.5,
        fill: '#13110f'
      }
    ]
  },
  kifaru: {
    hue: '#8d99ae',
    shapes: [
      {
        k: 'e',
        cx: 18,
        cy: 18,
        rx: 4,
        ry: 6,
        fill: '#8d99ae'
      },
      {
        k: 'e',
        cx: 46,
        cy: 18,
        rx: 4,
        ry: 6,
        fill: '#8d99ae'
      },
      {
        k: 'r',
        x: 16,
        y: 18,
        w: 32,
        h: 34,
        rx: 14,
        fill: '#8d99ae'
      },
      {
        k: 'p',
        d: 'M28 40 L32 22 L36 40 Z',
        fill: '#f6f2ea'
      },
      {
        k: 'c',
        cx: 24,
        cy: 30,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'c',
        cx: 40,
        cy: 30,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'r',
        x: 22,
        y: 42,
        w: 20,
        h: 10,
        rx: 5,
        fill: '#6c7689'
      }
    ]
  },
  chui: {
    hue: '#ffd166',
    shapes: [
      {
        k: 'c',
        cx: 19,
        cy: 19,
        r: 5.5,
        fill: '#ffd166'
      },
      {
        k: 'c',
        cx: 45,
        cy: 19,
        r: 5.5,
        fill: '#ffd166'
      },
      {
        k: 'c',
        cx: 32,
        cy: 34,
        r: 19,
        fill: '#ffd166'
      },
      {
        k: 'c',
        cx: 22,
        cy: 28,
        r: 2.4,
        fill: '#a0623a'
      },
      {
        k: 'c',
        cx: 42,
        cy: 28,
        r: 2.4,
        fill: '#a0623a'
      },
      {
        k: 'c',
        cx: 32,
        cy: 21,
        r: 2.4,
        fill: '#a0623a'
      },
      {
        k: 'c',
        cx: 20,
        cy: 40,
        r: 2,
        fill: '#a0623a'
      },
      {
        k: 'c',
        cx: 44,
        cy: 40,
        r: 2,
        fill: '#a0623a'
      },
      {
        k: 'c',
        cx: 27,
        cy: 33,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'c',
        cx: 37,
        cy: 33,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'e',
        cx: 32,
        cy: 42,
        rx: 6,
        ry: 4.5,
        fill: '#f6f2ea'
      },
      {
        k: 'p',
        d: 'M29.5 39.5 H34.5 L32 42 Z',
        fill: '#13110f'
      }
    ]
  },
  kobe: {
    hue: '#4cc38a',
    shapes: [
      {
        k: 'c',
        cx: 50,
        cy: 38,
        r: 7,
        fill: '#9bc88a'
      },
      {
        k: 'c',
        cx: 52,
        cy: 36,
        r: 1.6,
        fill: '#13110f'
      },
      {
        k: 'p',
        d: 'M8 44 A22 22 0 0 1 48 44 Z',
        fill: '#4cc38a'
      },
      {
        k: 'p',
        d: 'M28 24 L36 30 L33 40 H23 L20 30 Z',
        fill: '#2d936c'
      },
      {
        k: 'r',
        x: 6,
        y: 43,
        w: 44,
        h: 5,
        rx: 2.5,
        fill: '#2d936c'
      },
      {
        k: 'r',
        x: 12,
        y: 47,
        w: 7,
        h: 6,
        rx: 3,
        fill: '#9bc88a'
      },
      {
        k: 'r',
        x: 37,
        y: 47,
        w: 7,
        h: 6,
        rx: 3,
        fill: '#9bc88a'
      }
    ]
  },
  punda: {
    hue: '#f6f2ea',
    shapes: [
      {
        k: 'e',
        cx: 20,
        cy: 16,
        rx: 4,
        ry: 8,
        fill: '#f6f2ea'
      },
      {
        k: 'e',
        cx: 44,
        cy: 16,
        rx: 4,
        ry: 8,
        fill: '#f6f2ea'
      },
      {
        k: 'r',
        x: 18,
        y: 14,
        w: 28,
        h: 40,
        rx: 14,
        fill: '#f6f2ea'
      },
      {
        k: 'p',
        d: 'M18 24 H27 M37 24 H46 M18 32 H25 M39 32 H46 M28 16 V22 M36 16 V22',
        stroke: '#13110f',
        sw: 3
      },
      {
        k: 'c',
        cx: 27,
        cy: 29,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'c',
        cx: 37,
        cy: 29,
        r: 2.2,
        fill: '#13110f'
      },
      {
        k: 'r',
        x: 22,
        y: 38,
        w: 20,
        h: 16,
        rx: 8,
        fill: '#3a3430'
      },
      {
        k: 'c',
        cx: 28,
        cy: 45,
        r: 1.6,
        fill: '#f6f2ea'
      },
      {
        k: 'c',
        cx: 36,
        cy: 45,
        r: 1.6,
        fill: '#f6f2ea'
      }
    ]
  }
};

function ShapeEl({ s }: { s: Shape }) {
  const paint = {
    fill: s.fill ?? 'none',
    stroke: s.stroke,
    strokeWidth: s.sw,
    strokeLinecap: s.stroke ? ('round' as const) : undefined,
  };
  if (s.k === 'c') return <circle cx={s.cx} cy={s.cy} r={s.r} {...paint} />;
  if (s.k === 'e') return <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} {...paint} />;
  if (s.k === 'r') return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} {...paint} />;
  return <path d={s.d} {...paint} />;
}

export function AvatarMark({ avatarId, size = 40, className = '' }: AvatarMarkProps) {
  const avatar = AVATARS[avatarId] ?? AVATARS.simba;
  const label = AVATAR_LABELS[avatarId] ?? 'Player animal';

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
      <rect width="64" height="64" rx="16" fill="#201d1a" />
      <circle cx="32" cy="32" r="27" fill={avatar.hue} fillOpacity="0.14" />
      {avatar.shapes.map((s, i) => (
        <ShapeEl key={i} s={s} />
      ))}
    </svg>
  );
}

/**
 * Draws the same animal onto the recap image canvas, inside a circle of the given radius.
 */
export function renderAvatarOnCanvas(
  ctx: CanvasRenderingContext2D,
  avatarId: string,
  cx: number,
  cy: number,
  radius: number
) {
  const avatar = AVATARS[avatarId] ?? AVATARS.simba;
  const scale = (radius * 2) / 64;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#201d1a';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = avatar.hue;
  ctx.stroke();
  ctx.clip();

  ctx.translate(cx - radius, cy - radius);
  ctx.scale(scale, scale);
  for (const s of avatar.shapes) {
    let path: Path2D;
    if (s.k === 'c') {
      path = new Path2D();
      path.arc(s.cx, s.cy, s.r, 0, Math.PI * 2);
    } else if (s.k === 'e') {
      path = new Path2D();
      path.ellipse(s.cx, s.cy, s.rx, s.ry, 0, 0, Math.PI * 2);
    } else if (s.k === 'r') {
      path = new Path2D();
      path.roundRect(s.x, s.y, s.w, s.h, s.rx);
    } else {
      path = new Path2D(s.d);
    }
    if (s.fill) {
      ctx.fillStyle = s.fill;
      ctx.fill(path);
    }
    if (s.stroke) {
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = s.sw ?? 1;
      ctx.lineCap = 'round';
      ctx.stroke(path);
    }
  }
  ctx.restore();
}
