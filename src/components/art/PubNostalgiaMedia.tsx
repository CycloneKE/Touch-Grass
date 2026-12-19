import { useEffect, useRef, useState } from 'react';
import { getNostalgiaArt, type NostalgiaArtId } from '../../shared/pubNostalgiaArt';
import type { LanguageMix } from '../../shared/types';
import { RESPONSIVE_IMAGE_SIZES } from '../../lib/imagePreload';

interface PubNostalgiaMediaProps {
  artId: string;
  languageMix?: LanguageMix;
  className?: string;
  compact?: boolean;
  hideFrame?: boolean;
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

    case 'reveal_svg_blueband_billboard':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="bb-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="65%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#eab308" />
            </linearGradient>
            <linearGradient id="bb-bread" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          {/* Roadside morning sky backdrop */}
          <rect width="400" height="300" fill="#1e293b" />
          {/* Steel billboard stanchion legs */}
          <rect x="116" y="238" width="18" height="62" fill="#475569" />
          <rect x="266" y="238" width="18" height="62" fill="#475569" />
          {/* Billboard steel frame */}
          <rect x="18" y="22" width="364" height="222" rx="10" fill="#334155" stroke="#0f172a" strokeWidth="4" />
          <rect x="28" y="32" width="344" height="202" rx="5" fill="url(#bb-sky)" />
          {/* Sunrise burst rays — zero text */}
          <polygon points="200,152 46,32 104,32" fill="#fef08a" fillOpacity="0.45" />
          <polygon points="200,152 174,32 226,32" fill="#fef08a" fillOpacity="0.45" />
          <polygon points="200,152 296,32 354,32" fill="#fef08a" fillOpacity="0.45" />
          <polygon points="200,152 372,82 372,138" fill="#fef08a" fillOpacity="0.35" />
          <polygon points="200,152 28,82 28,138" fill="#fef08a" fillOpacity="0.35" />
          {/* Classic royal-blue & golden-yellow spread tub */}
          <path d="M84 128 L208 128 L194 212 Q146 220 98 212 Z" fill="#facc15" stroke="#1e3a8a" strokeWidth="5" />
          <path d="M90 144 Q146 168 202 144 L196 186 Q146 206 96 186 Z" fill="#1d4ed8" />
          <rect x="74" y="110" width="144" height="24" rx="10" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="4" />
          <ellipse cx="146" cy="112" rx="68" ry="8" fill="#60a5fa" fillOpacity="0.45" />
          {/* Red ribbon accent wave */}
          <path d="M94 186 Q146 204 198 186 L195 198 Q146 216 97 198 Z" fill="#dc2626" />
          {/* Golden toasted bread slice with creamy yellow swirl */}
          <g transform="translate(268,148) rotate(8)">
            <path
              d="M-54 -44 C-66 -62, -32 -78, 0 -72 C32 -78, 66 -62, 54 -44 L48 56 Q0 68 -48 56 Z"
              fill="url(#bb-bread)"
              stroke="#92400e"
              strokeWidth="5"
            />
            <path
              d="M-38 -34 C-46 -46, -24 -58, 0 -54 C24 -58, 46 -46, 38 -34 L34 42 Q0 52 -34 42 Z"
              fill="#fef3c7"
            />
            <path
              d="M-24 -6 Q0 -26 24 -4 Q12 18 -14 14 Q-26 8 -24 -6 Z"
              fill="#facc15"
              stroke="#eab308"
              strokeWidth="2.5"
            />
          </g>
          {/* Billboard floodlight arms */}
          <rect x="86" y="14" width="18" height="10" rx="3" fill="#0f172a" />
          <rect x="296" y="14" width="18" height="10" rx="3" fill="#0f172a" />
        </svg>
      );

    case 'reveal_svg_tusker_billboard':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="tk-panel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#064e3b" />
              <stop offset="58%" stopColor="#022c22" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <linearGradient id="tk-bottle" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#78350f" />
              <stop offset="40%" stopColor="#d97706" />
              <stop offset="75%" stopColor="#92400e" />
              <stop offset="100%" stopColor="#451a03" />
            </linearGradient>
          </defs>
          {/* Dusk highway backdrop */}
          <rect width="400" height="300" fill="#181210" />
          <rect x="118" y="242" width="16" height="58" fill="#3f3f46" />
          <rect x="266" y="242" width="16" height="58" fill="#3f3f46" />
          {/* Steel frame */}
          <rect x="18" y="20" width="364" height="224" rx="10" fill="#27272a" stroke="#09090b" strokeWidth="4" />
          <rect x="28" y="30" width="344" height="204" rx="5" fill="url(#tk-panel)" />
          {/* Warm savanna sunset disc */}
          <circle cx="200" cy="182" r="78" fill="#f59e0b" fillOpacity="0.28" />
          <circle cx="200" cy="182" r="54" fill="#fbbf24" fillOpacity="0.22" />
          {/* Horizon hills */}
          <path d="M28 202 Q115 178 200 194 T372 192 L372 234 L28 234 Z" fill="#0f172a" fillOpacity="0.65" />
          {/* Acacia tree silhouettes */}
          <path d="M62 204 V178 M46 178 Q62 164 78 178 Z" stroke="#09090b" strokeWidth="4" fill="#09090b" />
          <path d="M336 204 V174 M316 174 Q336 158 356 174 Z" stroke="#09090b" strokeWidth="4" fill="#09090b" />
          {/* Twin iconic curved ivory elephant tusks */}
          <path
            d="M156 208 C92 188, 66 130, 88 64 C96 108, 118 158, 174 188 Z"
            fill="#fef3c7"
            stroke="#d97706"
            strokeWidth="3"
          />
          <path
            d="M244 208 C308 188, 334 130, 312 64 C304 108, 282 158, 226 188 Z"
            fill="#fef3c7"
            stroke="#d97706"
            strokeWidth="3"
          />
          {/* Chilled amber bottle silhouette with gold foil neck — zero text */}
          <rect x="188" y="48" width="24" height="44" rx="5" fill="#fbbf24" stroke="#78350f" strokeWidth="2.5" />
          <rect x="185" y="44" width="30" height="9" rx="3" fill="#eab308" />
          <path
            d="M188 92 L176 118 V208 Q200 218 224 208 V118 L212 92 Z"
            fill="url(#tk-bottle)"
            stroke="#fbbf24"
            strokeOpacity="0.65"
            strokeWidth="2.5"
          />
          {/* Blank gold-trimmed oval label emblem */}
          <ellipse cx="200" cy="154" rx="21" ry="26" fill="#fef3c7" stroke="#eab308" strokeWidth="3.5" />
          <ellipse cx="200" cy="154" rx="14" ry="18" fill="#d97706" fillOpacity="0.3" />
          {/* Condensation droplets */}
          <circle cx="184" cy="130" r="2.5" fill="#fef3c7" fillOpacity="0.8" />
          <circle cx="216" cy="176" r="3" fill="#fef3c7" fillOpacity="0.7" />
          <circle cx="188" cy="188" r="2" fill="#fef3c7" fillOpacity="0.75" />
        </svg>
      );

    case 'reveal_svg_dexter_button':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="dx-metal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
            <radialGradient id="dx-dome" cx="38%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#fca5a5" />
              <stop offset="35%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </radialGradient>
            <pattern id="dx-hazard" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="12" height="24" fill="#facc15" />
              <rect x="12" width="12" height="24" fill="#18181b" />
            </pattern>
          </defs>
          {/* High-tech retro laboratory wall */}
          <rect width="400" height="300" fill="#0f172a" />
          <path d="M0 60 H400 M0 120 H400 M0 180 H400 M80 0 V300 M160 0 V300 M240 0 V300 M320 0 V300" stroke="#38bdf8" strokeOpacity="0.14" strokeWidth="2" />
          {/* Background glowing lab coils */}
          <rect x="34" y="34" width="26" height="90" rx="13" fill="#22d3ee" fillOpacity="0.22" stroke="#22d3ee" strokeOpacity="0.5" strokeWidth="2" />
          <rect x="340" y="34" width="26" height="90" rx="13" fill="#22d3ee" fillOpacity="0.22" stroke="#22d3ee" strokeOpacity="0.5" strokeWidth="2" />
          {/* Angled metallic console pedestal */}
          <polygon points="36,280 86,158 314,158 364,280" fill="url(#dx-metal)" stroke="#09090b" strokeWidth="4" />
          <rect x="66" y="246" width="268" height="22" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="2" />
          <circle cx="96" cy="257" r="5" fill="#22c55e" />
          <circle cx="116" cy="257" r="5" fill="#eab308" />
          <circle cx="136" cy="257" r="5" fill="#38bdf8" />
          {/* Hazard yellow-and-black striped collar */}
          <ellipse cx="200" cy="196" rx="108" ry="44" fill="url(#dx-hazard)" stroke="#09090b" strokeWidth="5" />
          <ellipse cx="200" cy="192" rx="82" ry="30" fill="#18181b" stroke="#09090b" strokeWidth="4" />
          {/* Giant glowing glossy crimson dome button — zero text */}
          <path d="M126 190 A74 74 0 0 1 274 190 Z" fill="url(#dx-dome)" stroke="#450a0a" strokeWidth="4.5" />
          <ellipse cx="200" cy="190" rx="74" ry="18" fill="#991b1b" />
          {/* Specular cartoon gloss highlight */}
          <path d="M148 158 C156 134, 178 124, 198 124" fill="none" stroke="#ffffff" strokeOpacity="0.72" strokeWidth="10" strokeLinecap="round" />
          {/* Hovering gloved cartoon finger tip approaching temptation */}
          <path d="M274 78 C264 96, 248 112, 232 118 C222 122, 214 114, 218 104 C224 88, 242 66, 258 52 Z" fill="#f8fafc" stroke="#09090b" strokeWidth="3.5" />
          <path d="M254 46 L296 86 L342 36 L298 0 Z" fill="#c084fc" stroke="#09090b" strokeWidth="3.5" />
        </svg>
      );

    case 'reveal_svg_pokeball_prop':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <radialGradient id="pk-red" cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fca5a5" />
              <stop offset="30%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#991b1b" />
            </radialGradient>
            <radialGradient id="pk-white" cx="42%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="70%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#94a3b8" />
            </radialGradient>
            <linearGradient id="pk-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="62%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#065f46" />
            </linearGradient>
          </defs>
          {/* Twilight arena field */}
          <rect width="400" height="300" fill="url(#pk-sky)" />
          {/* Soft energy ring behind sphere */}
          <circle cx="200" cy="144" r="106" fill="#fef08a" fillOpacity="0.12" />
          <circle cx="200" cy="144" r="88" fill="#38bdf8" fillOpacity="0.1" />
          {/* Ground shadow & tall grass blades */}
          <ellipse cx="200" cy="242" rx="82" ry="18" fill="#020617" fillOpacity="0.55" />
          <path d="M24 280 L44 218 L60 280 M52 280 L76 202 L86 280 M312 280 L330 206 L348 280 M340 280 L368 220 L382 280" fill="#064e3b" stroke="#022c22" strokeWidth="2.5" />
          {/* Spherical red/white capture capsule */}
          <g transform="translate(200, 144)">
            {/* Upper crimson dome */}
            <path d="M-80 0 A80 80 0 0 1 80 0 Z" fill="url(#pk-red)" stroke="#09090b" strokeWidth="6" />
            {/* Lower crisp white dome */}
            <path d="M-80 0 A80 80 0 0 0 80 0 Z" fill="url(#pk-white)" stroke="#09090b" strokeWidth="6" />
            {/* Bold black equator band */}
            <rect x="-80" y="-11" width="160" height="22" fill="#09090b" />
            {/* Outer black ring & glowing white center release latch */}
            <circle cx="0" cy="0" r="28" fill="#09090b" />
            <circle cx="0" cy="0" r="19" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
            <circle cx="0" cy="0" r="11" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
            {/* Upper cartoon sheen highlight */}
            <ellipse cx="-32" cy="-38" rx="19" ry="10" transform="rotate(-32 -32 -38)" fill="#ffffff" fillOpacity="0.62" />
          </g>
        </svg>
      );

    case 'reveal_svg_nakumatt_billboard':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="nk-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e40af" />
              <stop offset="65%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="#181210" />
          <rect x="116" y="240" width="18" height="60" fill="#475569" />
          <rect x="266" y="240" width="18" height="60" fill="#475569" />
          <rect x="18" y="20" width="364" height="224" rx="10" fill="#334155" stroke="#09090b" strokeWidth="4" />
          <rect x="28" y="30" width="344" height="204" rx="5" fill="url(#nk-bg)" />
          {/* Red swoosh band — zero text */}
          <path d="M28 190 Q175 152 372 198 L372 234 L28 234 Z" fill="#dc2626" />
          <path d="M28 184 Q175 144 372 190 L372 198 Q175 152 28 190 Z" fill="#f8fafc" />
          {/* White silhouette elephant pushing red shopping trolley */}
          <g transform="translate(88, 66)">
            <ellipse cx="64" cy="64" rx="44" ry="34" fill="#f8fafc" />
            <circle cx="96" cy="48" r="24" fill="#f8fafc" />
            <ellipse cx="78" cy="46" rx="18" ry="22" fill="#e2e8f0" />
            <path d="M114 48 C134 52, 136 82, 122 92" fill="none" stroke="#f8fafc" strokeWidth="13" strokeLinecap="round" />
            <path d="M108 66 L124 72" stroke="#fde047" strokeWidth="5" strokeLinecap="round" />
            <rect x="34" y="88" width="16" height="32" rx="6" fill="#f8fafc" />
            <rect x="76" y="88" width="16" height="32" rx="6" fill="#f8fafc" />
            <circle cx="102" cy="42" r="3" fill="#0f172a" />
          </g>
          {/* Iconic wire shopping trolley */}
          <g transform="translate(226, 98)">
            <path d="M0 0 H18 L34 62 H92 L106 16 H26" fill="none" stroke="#fef08a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="36" y1="32" x2="100" y2="32" stroke="#fef08a" strokeWidth="3.5" />
            <line x1="42" y1="48" x2="96" y2="48" stroke="#fef08a" strokeWidth="3.5" />
            <circle cx="44" cy="78" r="9" fill="#0f172a" stroke="#f8fafc" strokeWidth="3" />
            <circle cx="84" cy="78" r="9" fill="#0f172a" stroke="#f8fafc" strokeWidth="3" />
          </g>
        </svg>
      );

    case 'reveal_svg_cocacola_billboard':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="cc-red" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="55%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </linearGradient>
            <linearGradient id="cc-glass" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1c0d0d" />
              <stop offset="35%" stopColor="#7f1d1d" />
              <stop offset="62%" stopColor="#291212" />
              <stop offset="100%" stopColor="#0f0707" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="#181210" />
          <rect x="116" y="240" width="18" height="60" fill="#475569" />
          <rect x="266" y="240" width="18" height="60" fill="#475569" />
          <rect x="18" y="20" width="364" height="224" rx="10" fill="#27272a" stroke="#09090b" strokeWidth="4" />
          <rect x="28" y="30" width="344" height="204" rx="5" fill="url(#cc-red)" />
          {/* Flowing white dynamic ribbon wave — zero text */}
          <path d="M28 164 Q126 112 214 158 T372 128 L372 152 Q298 186 206 176 T28 190 Z" fill="#ffffff" fillOpacity="0.95" />
          {/* Iconic contour glass bottle silhouette */}
          <g transform="translate(166, 42) rotate(12 34 90)">
            <rect x="23" y="0" width="22" height="10" rx="3" fill="#fde047" stroke="#7f1d1d" strokeWidth="2" />
            <path
              d="M25 10 L21 44 C10 66, 10 92, 16 116 C12 134, 14 166, 20 184 H48 C54 166, 56 134, 52 116 C58 92, 58 66, 47 44 L43 10 Z"
              fill="url(#cc-glass)"
              stroke="#fecaca"
              strokeWidth="2.5"
            />
            <rect x="17" y="100" width="34" height="22" rx="3" fill="#dc2626" />
            <path d="M18 112 Q34 104 50 112" stroke="#ffffff" strokeWidth="3" fill="none" />
            {/* Fizz highlight bubbles */}
            <circle cx="28" cy="68" r="2.5" fill="#fef2f2" fillOpacity="0.8" />
            <circle cx="42" cy="84" r="3" fill="#fef2f2" fillOpacity="0.7" />
            <circle cx="29" cy="142" r="2.5" fill="#fef2f2" fillOpacity="0.75" />
          </g>
          {/* Ice splash droplets */}
          <circle cx="96" cy="94" r="6" fill="#ffffff" fillOpacity="0.6" />
          <circle cx="118" cy="76" r="4" fill="#ffffff" fillOpacity="0.5" />
          <circle cx="296" cy="88" r="7" fill="#ffffff" fillOpacity="0.65" />
          <circle cx="318" cy="112" r="4" fill="#ffffff" fillOpacity="0.55" />
        </svg>
      );

    case 'reveal_svg_brookside_billboard':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="bk-hill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#16a34a" />
              <stop offset="100%" stopColor="#14532d" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="#181210" />
          <rect x="116" y="240" width="18" height="60" fill="#475569" />
          <rect x="266" y="240" width="18" height="60" fill="#475569" />
          <rect x="18" y="20" width="364" height="224" rx="10" fill="#334155" stroke="#09090b" strokeWidth="4" />
          {/* Fresh morning blue-sky billboard panel */}
          <rect x="28" y="30" width="344" height="204" rx="5" fill="#f8fafc" />
          {/* Top crimson brand bar */}
          <path d="M28 30 H372 V84 Q200 112 28 84 Z" fill="#dc2626" />
          {/* Rolling green highland pasture hills */}
          <path d="M28 168 Q130 132 230 172 T372 152 V234 H28 Z" fill="url(#bk-hill)" />
          {/* Classic gable-top red/white/green milk carton */}
          <g transform="translate(106, 76)">
            <polygon points="10,24 48,0 86,24" fill="#dc2626" stroke="#7f1d1d" strokeWidth="3" />
            <rect x="10" y="24" width="76" height="114" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="3" />
            <path d="M10 24 H86 V74 Q48 92 10 74 Z" fill="#dc2626" />
            <path d="M10 104 Q48 90 86 108 V138 H10 Z" fill="#16a34a" />
            <circle cx="48" cy="54" r="10" fill="#fef2f2" fillOpacity="0.9" />
          </g>
          {/* Tall splashing glass of fresh white milk */}
          <g transform="translate(232, 92)">
            <path d="M8 22 C16 -12, 34 6, 42 -6 C54 12, 74 -4, 72 22 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2.5" />
            <polygon points="6,24 72,24 62,118 16,118" fill="#ffffff" stroke="#94a3b8" strokeWidth="3" />
            <ellipse cx="39" cy="24" rx="33" ry="7" fill="#e2e8f0" />
            <circle cx="64" cy="4" r="5" fill="#ffffff" />
            <circle cx="14" cy="10" r="4" fill="#ffffff" />
          </g>
        </svg>
      );

    case 'reveal_svg_mystery_machine':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="mm-night" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="70%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#mm-night)" />
          {/* Spooky full moon & fog road */}
          <circle cx="322" cy="64" r="36" fill="#fef3c7" fillOpacity="0.88" />
          <rect x="0" y="226" width="400" height="74" fill="#18181b" />
          <line x1="0" y1="258" x2="400" y2="258" stroke="#fde047" strokeWidth="4" strokeDasharray="24 18" />
          {/* Iconic turquoise & lime-green groovy van — zero text */}
          <g transform="translate(52, 82)">
            {/* Body */}
            <path d="M18 134 V48 Q20 12 62 12 H242 Q272 14 282 54 L298 86 V134 Z" fill="#06b6d4" stroke="#09090b" strokeWidth="5" />
            {/* Lime wavy stripe */}
            <path d="M18 92 Q86 64 156 96 T298 86 V134 H18 Z" fill="#84cc16" stroke="#09090b" strokeWidth="3" />
            {/* Front windshield & cab windows */}
            <path d="M214 24 H246 L268 62 H214 Z" fill="#bae6fd" stroke="#09090b" strokeWidth="4" />
            <rect x="44" y="28" width="68" height="38" rx="6" fill="#bae6fd" stroke="#09090b" strokeWidth="4" />
            <rect x="128" y="28" width="70" height="38" rx="6" fill="#bae6fd" stroke="#09090b" strokeWidth="4" />
            {/* Iconic orange daisy flowers */}
            {[
              [82, 112],
              [162, 108],
              [240, 112],
            ].map(([cx, cy], i) => (
              <g key={i} transform={`translate(${cx}, ${cy})`}>
                <circle r="13" fill="#f97316" stroke="#09090b" strokeWidth="2.5" />
                <circle r="5" fill="#fde047" />
              </g>
            ))}
            {/* Spare wheel hub & headlights */}
            <circle cx="80" cy="138" r="26" fill="#18181b" stroke="#09090b" strokeWidth="4" />
            <circle cx="80" cy="138" r="14" fill="#f97316" stroke="#fef08a" strokeWidth="3" />
            <circle cx="232" cy="138" r="26" fill="#18181b" stroke="#09090b" strokeWidth="4" />
            <circle cx="232" cy="138" r="14" fill="#f97316" stroke="#fef08a" strokeWidth="3" />
            <rect x="288" y="96" width="14" height="16" rx="4" fill="#fef08a" stroke="#09090b" strokeWidth="2.5" />
          </g>
        </svg>
      );

    case 'reveal_svg_johnny_shades':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="jb-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#jb-bg)" />
          {/* Retro starburst rays behind shades */}
          <circle cx="200" cy="152" r="110" fill="#facc15" fillOpacity="0.16" />
          <circle cx="200" cy="152" r="78" fill="#facc15" fillOpacity="0.18" />
          {/* Classic flat-top black hair silhouette accent */}
          <path d="M98 118 L120 42 L288 46 L252 114 Z" fill="#facc15" stroke="#09090b" strokeWidth="5" />
          {/* Giant jet-black sunglasses */}
          <g transform="translate(60, 118)">
            <path d="M0 16 H280 L264 42 L236 92 Q200 108 164 88 L148 44 H132 L116 88 Q80 108 44 92 L16 42 Z" fill="#09090b" stroke="#f8fafc" strokeWidth="4" />
            {/* Crisp angled cartoon lens sheen */}
            <polygon points="36,28 74,28 52,78 28,74" fill="#38bdf8" fillOpacity="0.55" />
            <polygon points="168,28 206,28 184,78 160,74" fill="#38bdf8" fillOpacity="0.55" />
          </g>
          {/* Classic pocket comb angled below */}
          <g transform="translate(116, 224) rotate(-8)">
            <rect x="0" y="0" width="168" height="28" rx="6" fill="#09090b" stroke="#facc15" strokeWidth="3" />
            {Array.from({ length: 11 }).map((_, idx) => (
              <rect key={idx} x={14 + idx * 14} y="24" width="6" height="18" rx="2" fill="#09090b" stroke="#facc15" strokeWidth="1.5" />
            ))}
          </g>
        </svg>
      );

    case 'reveal_svg_courage_pc':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="cg-attic" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#31102f" />
            </linearGradient>
            <radialGradient id="cg-screen" cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="70%" stopColor="#15803d" />
              <stop offset="100%" stopColor="#052e16" />
            </radialGradient>
          </defs>
          <rect width="400" height="300" fill="url(#cg-attic)" />
          {/* Wooden attic rafters & floorboard */}
          <path d="M0 110 L110 0 M400 110 L290 0" stroke="#451a03" strokeWidth="22" />
          <rect x="0" y="238" width="400" height="62" fill="#78350f" stroke="#451a03" strokeWidth="4" />
          {/* Bulky beige 90s CRT monitor */}
          <g transform="translate(88, 48)">
            <rect x="0" y="0" width="224" height="168" rx="18" fill="#d6d3d1" stroke="#09090b" strokeWidth="5" />
            <rect x="20" y="18" width="184" height="122" rx="10" fill="url(#cg-screen)" stroke="#18181b" strokeWidth="4" />
            {/* Sarcastic half-lidded CRT eyebrows & glow lines */}
            <path d="M44 58 H180 M44 82 H164 M44 106 H134" stroke="#dcfce7" strokeWidth="5" strokeLinecap="round" strokeOpacity="0.82" />
            <rect x="176" y="148" width="16" height="8" rx="3" fill="#22c55e" />
            <rect x="78" y="168" width="68" height="22" fill="#a8a29e" stroke="#09090b" strokeWidth="4" />
            {/* Pink startled ears peeking from bottom corner */}
            <ellipse cx="-14" cy="186" rx="16" ry="10" transform="rotate(-24 -14 186)" fill="#f472b6" stroke="#09090b" strokeWidth="3.5" />
            <ellipse cx="238" cy="186" rx="16" ry="10" transform="rotate(24 238 186)" fill="#f472b6" stroke="#09090b" strokeWidth="3.5" />
          </g>
          {/* Retro keyboard */}
          <polygon points="74,268 106,238 294,238 326,268" fill="#e7e5e4" stroke="#09090b" strokeWidth="4" />
          <path d="M108 248 H292 M96 258 H304" stroke="#78716c" strokeWidth="4" strokeDasharray="12 6" />
        </svg>
      );
  }
}

export function PubNostalgiaMedia({
  artId,
  languageMix = 'english',
  className = '',
  compact = false,
  hideFrame = false,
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
      style={compact ? { maxWidth: '24rem' } : undefined}
    >
      <div
        className={
          hideFrame
            ? 'relative w-full h-full aspect-[4/3] overflow-hidden bg-[#181512]'
            : 'relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#181512] border border-[#f6f2ea]/12'
        }
      >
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
              <picture key={imageSrc} className="contents">
              {art.webpSrcSet && (
                <source type="image/webp" srcSet={art.webpSrcSet} sizes={RESPONSIVE_IMAGE_SIZES} />
              )}
              <img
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
              </picture>
            )}
          </>
        )}
      </div>
    </div>
  );
}
