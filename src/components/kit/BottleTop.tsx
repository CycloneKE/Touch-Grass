import type { ReactNode } from 'react';

/** The crimped edge of a soda bottle top: 21 teeth, like a real one. Drawn in a 100 x 100 box. */
const CRIMP = (() => {
  const teeth = 21;
  const steps = teeth * 8;
  const points: string[] = [];
  for (let i = 0; i < steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    const radius = 47.2 + 2.6 * Math.cos(angle * teeth);
    points.push(`${(50 + radius * Math.sin(angle)).toFixed(2)},${(50 - radius * Math.cos(angle)).toFixed(2)}`);
  }
  return `M${points.join('L')}Z`;
})();

interface BottleTopProps {
  /** The painted colour of the top. */
  paint: string;
  /** Darker shade of the same paint, used for the crimped skirt. */
  shade: string;
  /** What is printed on the face, drawn in a 100 x 100 box. */
  children?: ReactNode;
  size?: number;
  className?: string;
  label?: string;
}

/**
 * A soda bottle top, the piece Kenyans use to play draughts. It marks the answer
 * choices and carries each player's animal.
 */
export function BottleTop({ paint, shade, children, size, className = '', label }: BottleTopProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={CRIMP} fill={shade} />
      <circle cx="50" cy="50" r="42" fill={paint} />
      {children}
      {/* Light falls from the top left onto the pressed rim. */}
      <path d="M15.5 40 A36 36 0 0 1 40 15.5" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** Paint for answers A to D, shared by the TV and the phones. */
export const OPTION_PAINT = [
  { paint: '#ffb930', shade: '#c98310', text: '#1a1420' },
  { paint: '#2f6fdd', shade: '#1d4a9c', text: '#ffffff' },
  { paint: '#dd4336', shade: '#9a281f', text: '#ffffff' },
  { paint: '#12835d', shade: '#0a573e', text: '#ffffff' },
];

/** Bottle top printed with an answer letter. */
export function LetterTop({
  index,
  size,
  className = '',
  dimmed = false,
}: {
  index: number;
  size?: number;
  className?: string;
  dimmed?: boolean;
}) {
  const p = dimmed
    ? { paint: '#6d7280', shade: '#4c505c', text: '#ffffff' }
    : OPTION_PAINT[index % OPTION_PAINT.length];
  return (
    <BottleTop paint={p.paint} shade={p.shade} size={size} className={className}>
      <text
        x="50"
        y="51"
        textAnchor="middle"
        dominantBaseline="central"
        fill={p.text}
        fontFamily="Archivo, sans-serif"
        fontWeight="800"
        fontSize="48"
      >
        {String.fromCharCode(65 + index)}
      </text>
    </BottleTop>
  );
}
