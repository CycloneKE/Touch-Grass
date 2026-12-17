import { AvatarMark } from '../AvatarMark';
import type { PlayerPublic } from '../../shared/types';

interface PodiumIllustrationProps {
  players: PlayerPublic[];
  className?: string;
}

/**
 * Illustrated 1st / 2nd / 3rd place podium with geometric kitenge confetti and winner animal avatars.
 * Respects prefers-reduced-motion via Tailwind / CSS rules.
 */
export function PodiumIllustration({ players, className = '' }: PodiumIllustrationProps) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const first = sorted[0];
  const second = sorted[1];
  const third = sorted[2];

  return (
    <div
      className={`relative rounded-2xl bg-[#181512] border border-[#e09f3e]/30 p-5 sm:p-6 overflow-hidden ${className}`}
      role="region"
      aria-label="Illustrated winner podium showing top three players"
    >
      {/* Decorative Geometric Confetti SVG Backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 180"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-80"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g>
          <polygon points="48,26 58,20 62,32" fill="#e09f3e" />
          <circle cx="114" cy="40" r="5" fill="#2d936c" />
          <rect x="172" y="18" width="10" height="10" rx="2" fill="#f26419" transform="rotate(20 177 23)" />
          <circle cx="242" cy="24" r="4.5" fill="#1b9aaa" />
          <polygon points="354,18 366,24 356,34" fill="#f26419" />
          <circle cx="426" cy="36" r="5" fill="#e09f3e" />
          <rect x="488" y="20" width="11" height="11" rx="2" fill="#2d936c" transform="rotate(-18 493 25)" />
          <circle cx="552" cy="44" r="5" fill="#1b9aaa" />
        </g>
      </svg>

      <div className="relative z-10 flex items-end justify-center gap-3 sm:gap-6 pt-4">
        {/* 2nd Place */}
        <div className="flex flex-col items-center w-24 sm:w-32">
          {second ? (
            <>
              <AvatarMark avatarId={second.avatarId} size={46} className="mb-2" />
              <p className="text-xs sm:text-sm font-bold text-[#f6f2ea] truncate max-w-full">
                {second.name}
              </p>
              <p className="text-[11px] font-mono-tabular text-[#a89f91] mb-2">{second.score} pts</p>
            </>
          ) : (
            <div className="h-16" />
          )}
          <div className="w-full h-20 rounded-t-xl bg-[#1b9aaa] border-2 border-[#13110f] flex flex-col items-center justify-center shadow-inner">
            <span className="font-mono-tabular font-extrabold text-xl text-[#f6f2ea]">2</span>
          </div>
        </div>

        {/* 1st Place Champion */}
        <div className="flex flex-col items-center w-28 sm:w-36 relative">
          {/* Illustrated Crown */}
          <svg
            width="38"
            height="24"
            viewBox="0 0 40 24"
            aria-hidden="true"
            className="mb-1.5 crown-float-anim"
            xmlns="http://www.w3.org/2000/svg"
          >
            <polygon
              points="4,22 2,6 13,14 20,2 27,14 38,6 36,22"
              fill="#e09f3e"
              stroke="#13110f"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
          {first && (
            <>
              <div className="mb-2 rounded-2xl p-0.5 ring-2 ring-[#e09f3e] winner-golden-aura">
                <AvatarMark avatarId={first.avatarId} size={58} />
              </div>
              <p className="text-sm sm:text-base font-extrabold text-[#e09f3e] truncate max-w-full">
                {first.name}
              </p>
              <p className="text-xs font-mono-tabular text-[#f6f2ea] mb-2">{first.score} pts</p>
            </>
          )}
          <div className="w-full h-28 rounded-t-xl bg-[#e09f3e] border-2 border-[#13110f] flex flex-col items-center justify-center winner-golden-aura">
            <span className="font-mono-tabular font-extrabold text-2xl text-[#13110f]">1</span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#13110f]/80">
              Champion
            </span>
          </div>
        </div>

        {/* 3rd Place */}
        <div className="flex flex-col items-center w-24 sm:w-32">
          {third ? (
            <>
              <AvatarMark avatarId={third.avatarId} size={42} className="mb-2" />
              <p className="text-xs sm:text-sm font-bold text-[#f6f2ea] truncate max-w-full">
                {third.name}
              </p>
              <p className="text-[11px] font-mono-tabular text-[#a89f91] mb-2">{third.score} pts</p>
            </>
          ) : (
            <div className="h-16" />
          )}
          <div className="w-full h-14 rounded-t-xl bg-[#f26419] border-2 border-[#13110f] flex flex-col items-center justify-center">
            <span className="font-mono-tabular font-extrabold text-lg text-[#13110f]">3</span>
          </div>
        </div>
      </div>
    </div>
  );
}
