import { useEffect, useRef, useState } from 'react';
import { getNostalgiaArt, type NostalgiaArtId } from '../../shared/pubNostalgiaArt';
import type { LanguageMix } from '../../shared/types';

interface PubNostalgiaMediaProps {
  artId: string;
  languageMix?: LanguageMix;
  className?: string;
  compact?: boolean;
}

function HandcraftedCharacterSvg({ id }: { id: NostalgiaArtId }) {
  switch (id) {
    case 'svg_dexter_rival':
      return (
        <svg viewBox="0 0 400 280" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="md-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1b1428" />
              <stop offset="100%" stopColor="#0f0c16" />
            </linearGradient>
          </defs>
          <rect width="400" height="280" fill="url(#md-bg)" />
          {/* Lab grid lines */}
          <path
            d="M0 70 H400 M0 140 H400 M0 210 H400 M100 0 V280 M200 0 V280 M300 0 V280"
            stroke="#9333ea"
            strokeOpacity="0.16"
            strokeWidth="1.5"
          />
          {/* Glowing purple triangle floor aura */}
          <polygon points="200,32 332,248 68,248" fill="#581c87" fillOpacity="0.32" stroke="#c084fc" strokeOpacity="0.45" strokeWidth="2.5" />
          {/* High-collared black cape */}
          <path d="M120 260 L142 150 L200 172 L258 150 L280 260 Z" fill="#18181b" stroke="#f6f2ea" strokeOpacity="0.35" strokeWidth="3" />
          {/* Black turtleneck */}
          <rect x="172" y="160" width="56" height="96" rx="12" fill="#27272a" stroke="#e4e4e7" strokeWidth="2.5" />
          {/* Face */}
          <ellipse cx="200" cy="118" rx="44" ry="48" fill="#fde6d2" stroke="#13110f" strokeWidth="3.5" />
          {/* Signature jagged bowl-cut black bangs */}
          <path
            d="M150 108 C150 64, 250 64, 250 108 L244 96 L232 108 L218 93 L200 110 L182 93 L168 108 L156 96 Z"
            fill="#09090b"
            stroke="#09090b"
            strokeWidth="2.5"
          />
          {/* Thick square black glasses */}
          <rect x="160" y="106" width="35" height="26" rx="4" fill="#e0f2fe" fillOpacity="0.88" stroke="#09090b" strokeWidth="4.5" />
          <rect x="205" y="106" width="35" height="26" rx="4" fill="#e0f2fe" fillOpacity="0.88" stroke="#09090b" strokeWidth="4.5" />
          <line x1="195" y1="118" x2="205" y2="118" stroke="#09090b" strokeWidth="4.5" />
          {/* Scheming pupils & grin */}
          <circle cx="179" cy="119" r="4" fill="#09090b" />
          <circle cx="221" cy="119" r="4" fill="#09090b" />
          <path d="M184 146 Q202 155 220 142" fill="none" stroke="#09090b" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'svg_spongebob_house':
      return (
        <svg viewBox="0 0 400 280" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="sb-sea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0e7490" />
              <stop offset="100%" stopColor="#083344" />
            </linearGradient>
          </defs>
          <rect width="400" height="280" fill="url(#sb-sea)" />
          {/* Ocean floor sand */}
          <path d="M0 225 Q120 205 230 225 T400 220 L400 280 L0 280 Z" fill="#e7c98f" />
          {/* Far left pink rock dome */}
          <path d="M18 228 A42 36 0 0 1 102 228 Z" fill="#7c2d12" stroke="#13110f" strokeWidth="3" />
          {/* Center-left grey Easter Island moai house */}
          <path d="M126 226 L134 114 L188 114 L196 226 Z" fill="#475569" stroke="#13110f" strokeWidth="3" />
          <rect x="148" y="136" width="26" height="34" rx="8" fill="#334155" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="144" cy="148" r="8" fill="#94a3b8" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="178" cy="148" r="8" fill="#94a3b8" stroke="#13110f" strokeWidth="2.5" />
          <path d="M150 226 V190 A11 11 0 0 1 172 190 V226 Z" fill="#78350f" stroke="#13110f" strokeWidth="2.5" />
          {/* Right iconic orange pineapple home */}
          <path d="M266 94 L250 48 L272 68 L282 36 L296 70 L320 48 L302 94 Z" fill="#16a34a" stroke="#13110f" strokeWidth="3" />
          <ellipse cx="286" cy="166" rx="48" ry="64" fill="#ea580c" stroke="#13110f" strokeWidth="3.5" />
          <path d="M250 132 L322 196 M244 166 L312 222 M258 112 L326 170 M322 132 L250 196 M328 166 L260 222" stroke="#9a3412" strokeWidth="2" />
          {/* Chimney & porthole window & arched door */}
          <rect x="326" y="114" width="14" height="28" rx="3" fill="#94a3b8" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="292" cy="140" r="14" fill="#bae6fd" stroke="#64748b" strokeWidth="5" />
          <path d="M270 228 V190 A16 16 0 0 1 302 190 V228 Z" fill="#64748b" stroke="#13110f" strokeWidth="3" />
          {/* Floating bubbles */}
          <circle cx="65" cy="65" r="11" fill="none" stroke="#bae6fd" strokeOpacity="0.6" strokeWidth="2" />
          <circle cx="88" cy="42" r="6" fill="none" stroke="#bae6fd" strokeOpacity="0.6" strokeWidth="2" />
          <circle cx="352" cy="64" r="9" fill="none" stroke="#bae6fd" strokeOpacity="0.6" strokeWidth="2" />
        </svg>
      );

    case 'svg_kim_gadget':
      return (
        <svg viewBox="0 0 400 280" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="kp-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="400" height="280" fill="url(#kp-bg)" />
          {/* Ginger hair silhouette in background */}
          <path d="M40 280 C40 160, 110 80, 180 75 C135 125, 130 210, 145 280 Z" fill="#ea580c" fillOpacity="0.28" />
          {/* Sleek black spy glove holding yellow communicator */}
          <path d="M118 280 L132 190 L210 198 L195 280 Z" fill="#18181b" stroke="#f6f2ea" strokeOpacity="0.3" strokeWidth="3" />
          {/* Glowing pocket mission communicator */}
          <rect x="148" y="64" width="128" height="162" rx="18" fill="#eab308" stroke="#13110f" strokeWidth="4" />
          <rect x="164" y="82" width="96" height="78" rx="8" fill="#a3e635" stroke="#13110f" strokeWidth="3" />
          {/* Radar waveform & signal alert pulse */}
          <polyline
            points="172,124 190,124 200,98 214,142 224,114 236,124 252,124"
            fill="none"
            stroke="#14532d"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Keypad buttons */}
          <circle cx="182" cy="184" r="8" fill="#dc2626" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="212" cy="184" r="8" fill="#2563eb" stroke="#13110f" strokeWidth="2.5" />
          <circle cx="242" cy="184" r="8" fill="#16a34a" stroke="#13110f" strokeWidth="2.5" />
          <rect x="176" y="202" width="72" height="10" rx="5" fill="#13110f" fillOpacity="0.5" />
          {/* Antenna */}
          <rect x="252" y="34" width="10" height="34" rx="4" fill="#eab308" stroke="#13110f" strokeWidth="3" />
          <circle cx="257" cy="30" r="9" fill="#ef4444" stroke="#13110f" strokeWidth="3" />
        </svg>
      );

    case 'svg_tommy_pickles':
      return (
        <svg viewBox="0 0 400 280" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="ru-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#312e81" />
            </linearGradient>
          </defs>
          <rect width="400" height="280" fill="url(#ru-bg)" />
          {/* Playroom stars */}
          <circle cx="72" cy="58" r="5" fill="#fde047" fillOpacity="0.65" />
          <circle cx="328" cy="68" r="6" fill="#fde047" fillOpacity="0.65" />
          <circle cx="348" cy="194" r="4" fill="#fde047" fillOpacity="0.5" />
          {/* Baby-blue shirt */}
          <path d="M126 112 L166 96 Q200 112 234 96 L274 112 L288 158 L256 168 L250 154 L250 202 L150 202 L150 154 L144 168 L112 158 Z" fill="#60a5fa" stroke="#13110f" strokeWidth="3.5" />
          {/* White diaper with safety pin */}
          <path d="M148 196 H252 L240 248 Q200 264 160 248 Z" fill="#f8fafc" stroke="#13110f" strokeWidth="3.5" />
          <circle cx="228" cy="216" r="8" fill="#fbbf24" stroke="#13110f" strokeWidth="2.5" />
          {/* Iconic Red Toy Screwdriver angled heroically */}
          <g transform="translate(200, 148) rotate(-28)">
            <rect x="-16" y="-76" width="32" height="58" rx="10" fill="#dc2626" stroke="#13110f" strokeWidth="3.5" />
            <rect x="-6" y="-18" width="12" height="72" rx="4" fill="#cbd5e1" stroke="#13110f" strokeWidth="3" />
            <polygon points="-9,54 9,54 5,68 -5,68" fill="#94a3b8" stroke="#13110f" strokeWidth="2.5" />
          </g>
        </svg>
      );

    case 'svg_samurai_villain':
      return (
        <svg viewBox="0 0 400 280" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="sj-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7f1d1d" />
              <stop offset="100%" stopColor="#1c1917" />
            </linearGradient>
          </defs>
          <rect width="400" height="280" fill="url(#sj-sky)" />
          {/* Looming shadow demon silhouette on the right */}
          <path
            d="M210 280 L215 110 C190 95 170 72 182 32 C202 58 228 60 245 48 C252 24 276 20 296 36 C286 64 316 58 338 30 C346 68 328 96 306 112 L348 280 Z"
            fill="#09090b"
          />
          {/* Glowing flaming eyebrows + crimson demon eyes */}
          <path d="M224 72 L248 84 L232 90 Z" fill="#16a34a" />
          <path d="M300 72 L276 84 L292 90 Z" fill="#16a34a" />
          <ellipse cx="242" cy="96" rx="11" ry="6" fill="#ef4444" />
          <ellipse cx="282" cy="96" rx="11" ry="6" fill="#ef4444" />
          <path d="M240 120 Q262 134 286 118" fill="none" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
          {/* White-robed samurai silhouette on foreground left */}
          <path d="M74 280 L92 172 L138 172 L162 280 Z" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" />
          <circle cx="115" cy="146" r="20" fill="#f6f2ea" stroke="#13110f" strokeWidth="3" />
          {/* Topknot */}
          <rect x="108" y="114" width="12" height="16" rx="4" fill="#13110f" />
          {/* Conical straw hat & katana */}
          <polygon points="72,138 158,138 115,112" fill="#e09f3e" stroke="#13110f" strokeWidth="3" />
          <line x1="138" y1="205" x2="218" y2="112" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round" />
          <line x1="130" y1="196" x2="148" y2="214" stroke="#e09f3e" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );

    case 'svg_danny_portal':
      return (
        <svg viewBox="0 0 400 280" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <radialGradient id="dp-glow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="65%" stopColor="#15803d" />
              <stop offset="100%" stopColor="#09090b" />
            </radialGradient>
          </defs>
          <rect width="400" height="280" fill="#09090b" />
          {/* Glowing ecto-portal arch */}
          <ellipse cx="200" cy="146" rx="134" ry="112" fill="url(#dp-glow)" stroke="#86efac" strokeWidth="4" />
          <ellipse cx="200" cy="146" rx="108" ry="88" fill="#052e16" fillOpacity="0.6" stroke="#bbf7d0" strokeWidth="2.5" strokeDasharray="10 8" />
          {/* White ghost hair & hero silhouette */}
          <path d="M150 250 L162 152 L238 152 L250 250 Z" fill="#18181b" stroke="#f8fafc" strokeWidth="3.5" />
          <path d="M168 156 H232 L226 196 H174 Z" fill="#f8fafc" />
          <circle cx="200" cy="112" r="32" fill="#e2e8f0" stroke="#13110f" strokeWidth="3" />
          {/* Swept white hair */}
          <path d="M166 108 C164 66, 240 60, 236 104 L224 88 L206 94 L190 84 Z" fill="#f8fafc" stroke="#13110f" strokeWidth="2.5" />
          {/* Glowing green spectral eyes & glowing hands */}
          <ellipse cx="188" cy="114" rx="7" ry="4.5" fill="#22c55e" />
          <ellipse cx="212" cy="114" rx="7" ry="4.5" fill="#22c55e" />
          <circle cx="136" cy="186" r="16" fill="#4ade80" fillOpacity="0.7" />
          <circle cx="264" cy="186" r="16" fill="#4ade80" fillOpacity="0.7" />
        </svg>
      );
  }
}

export function PubNostalgiaMedia({
  artId,
  languageMix = 'english',
  className = '',
  compact = false,
}: PubNostalgiaMediaProps) {
  const art = getNostalgiaArt(artId);
  const imageSrc = art?.kind === 'image' ? art.imageUrl ?? '' : '';
  const altText = art
    ? languageMix === 'swahili'
      ? art.swahiliAlt
      : art.alt
    : 'Childhood cartoon clue';

  const imgRef = useRef<HTMLImageElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>(
    imageSrc ? 'loading' : 'failed'
  );

  useEffect(() => {
    if (!imageSrc) {
      setStatus('failed');
      return;
    }
    const el = imgRef.current;
    if (el && el.complete) {
      setStatus(el.naturalWidth > 0 ? 'loaded' : 'failed');
      return;
    }
    setStatus('loading');
  }, [artId, imageSrc]);

  if (!art) return null;

  return (
    <div
      className={`flex flex-col ${className}`}
      style={compact ? { maxWidth: '16rem' } : undefined}
    >
      <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#181512] border border-[#f6f2ea]/12">
        {art.kind === 'svg' ? (
          <HandcraftedCharacterSvg id={art.id} />
        ) : (
          <>
            {status !== 'loaded' && (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-4 text-center bg-gradient-to-br from-[#231d17] to-[#13110f]">
                <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#e09f3e]">
                  {languageMix === 'swahili' ? art.swahiliClueLabel : art.clueLabel}
                </span>
                <p className="text-xs text-[#a89f91] leading-relaxed max-w-[22ch]">
                  {altText}
                </p>
              </div>
            )}
            {status !== 'failed' && imageSrc && (
              <img
                key={imageSrc}
                ref={imgRef}
                src={imageSrc}
                alt={altText}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth > 0) {
                    setStatus('loaded');
                  } else {
                    setStatus('failed');
                  }
                }}
                onError={() => setStatus('failed')}
                className={`inset-0 w-full h-full object-cover transition-opacity duration-200 ${
                  status === 'loaded' ? 'relative opacity-100' : 'absolute opacity-0 pointer-events-none'
                }`}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
