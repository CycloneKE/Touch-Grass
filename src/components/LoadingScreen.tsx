import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { AnimatedBrandMark } from './BrandMark';

interface LoadingScreenProps {
  /** Signals that real startup readiness checks (e.g. auth state) have completed. */
  ready: boolean;
  /** Minimum ms to let the unhurried logo bloom and sunrise play before auto-exiting. */
  minDurationMs?: number;
  /** Safety timeout so slow networks never trap the user on the loader. */
  maxDurationMs?: number;
  /** Short, plain-language subtitle shown below the wordmark. */
  label?: string;
}

interface PollenParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hue: 'gold' | 'emerald';
  life?: number;
  maxLife?: number;
  phase: number;
}

// Warm East African pentatonic frequencies for optional tap chimes (muted by default)
const CHIME_NOTES = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33];

function playSoftChime(step: number, ctxRef: { current: AudioContext | null }) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const freq = CHIME_NOTES[step % CHIME_NOTES.length];
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, now);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.2);
    overtone.stop(now + 1.2);
  } catch {
    // Ignore audio errors on restricted browsers
  }
}

/**
 * Full-viewport interactive launch screen featuring the living Touch Grass emblem,
 * parallax savanna horizon, floating dawn motes, and optional tap-to-chime grass rustles.
 */
export function LoadingScreen({
  ready,
  minDurationMs = 3800,
  maxDurationMs = 6800,
  label = 'Getting your table ready',
}: LoadingScreenProps) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [isPlayingWithGrass, setIsPlayingWithGrass] = useState(false);
  const [gustKey, setGustKey] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<PollenParticle[]>([]);
  const pointerWorldRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const logoWrapRef = useRef<HTMLButtonElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const engageTimerRef = useRef<number | null>(null);

  const canEnter = ready || minElapsed;
  const shouldExit = dismissed || (!isPlayingWithGrass && ((minElapsed && ready) || timedOut));

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinElapsed(true), minDurationMs);
    const maxTimer = window.setTimeout(() => setTimedOut(true), maxDurationMs);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, [minDurationMs, maxDurationMs]);

  useEffect(() => {
    if (!shouldExit) return;
    const unmountTimer = window.setTimeout(() => setMounted(false), 680);
    return () => window.clearTimeout(unmountTimer);
  }, [shouldExit]);

  useEffect(() => {
    return () => {
      if (engageTimerRef.current !== null) {
        window.clearTimeout(engageTimerRef.current);
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const holdScreenWhileInteracting = useCallback(() => {
    setIsPlayingWithGrass(true);
    if (engageTimerRef.current !== null) {
      window.clearTimeout(engageTimerRef.current);
    }
    // Resume gentle auto-exit after 4.2s of idle time
    engageTimerRef.current = window.setTimeout(() => {
      setIsPlayingWithGrass(false);
    }, 4200);
  }, []);

  const spawnBurst = useCallback((cx: number, cy: number, count = 18) => {
    const list = particlesRef.current;
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84 + (Math.random() - 0.5) * 0.5;
      const speed = 1.2 + Math.random() * 2.8;
      list.push({
        x: cx + (Math.random() - 0.5) * 38,
        y: cy + (Math.random() - 0.5) * 26,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        radius: 1.4 + Math.random() * 2.6,
        alpha: 0.9,
        hue: i % 3 === 0 ? 'emerald' : 'gold',
        life: 0,
        maxLife: 65 + Math.random() * 55,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }, []);

  // Subtle ambient savanna pollen / firefly canvas
  useEffect(() => {
    if (!mounted || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // Seed gentle floating dawn motes
    const ambientCount = Math.min(28, Math.max(16, Math.floor(width / 54)));
    particlesRef.current = Array.from({ length: ambientCount }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.14 - Math.random() * 0.28,
      radius: 1.1 + Math.random() * 2.1,
      alpha: 0.16 + Math.random() * 0.34,
      hue: idx % 3 === 0 ? 'emerald' : 'gold',
      phase: Math.random() * Math.PI * 2,
    }));

    let tick = 0;
    const render = () => {
      tick += 0.018;
      ctx.clearRect(0, 0, width, height);

      const pw = pointerWorldRef.current;
      const list = particlesRef.current;

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];

        if (p.maxLife !== undefined && p.life !== undefined) {
          p.life += 1;
          if (p.life >= p.maxLife) {
            list.splice(i, 1);
            continue;
          }
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.975;
          p.vy = p.vy * 0.975 + 0.012;
          const progress = p.life / p.maxLife;
          const a = p.alpha * (1 - progress) * (1 - progress);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * (1 - progress * 0.35), 0, Math.PI * 2);
          ctx.fillStyle =
            p.hue === 'gold'
              ? `rgba(235, 177, 86, ${a.toFixed(3)})`
              : `rgba(95, 211, 154, ${a.toFixed(3)})`;
          ctx.fill();
          continue;
        }

        // Gentle drift + subtle pointer breeze push
        p.x += p.vx + Math.sin(tick + p.phase) * 0.18;
        p.y += p.vy;

        if (pw.active) {
          const dx = p.x - pw.x;
          const dy = p.y - pw.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 180 * 180 && distSq > 4) {
            const force = (1 - Math.sqrt(distSq) / 180) * 0.24;
            p.x += (dx / Math.sqrt(distSq)) * force * 2.2;
            p.y += (dy / Math.sqrt(distSq)) * force * 1.4;
          }
        }

        if (p.y < -12) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 10;
        if (p.x > width + 12) p.x = -10;

        const twinkle = 0.72 + Math.sin(tick * 1.7 + p.phase) * 0.28;
        const a = p.alpha * twinkle;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle =
          p.hue === 'gold'
            ? `rgba(224, 159, 62, ${a.toFixed(3)})`
            : `rgba(95, 211, 154, ${a.toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [mounted, reducedMotion]);

  const handleEnter = useCallback(() => {
    if (engageTimerRef.current !== null) {
      window.clearTimeout(engageTimerRef.current);
    }
    setDismissed(true);
  }, []);

  useEffect(() => {
    if (!canEnter || shouldExit) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        handleEnter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canEnter, shouldExit, handleEnter]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    setPointer({ x: nx, y: ny });
    pointerWorldRef.current = { x: e.clientX, y: e.clientY, active: true };
  };

  const handlePointerLeave = () => {
    pointerWorldRef.current.active = false;
    setPointer({ x: 0, y: 0 });
  };

  const handleLogoInteract = () => {
    const nextKey = gustKey + 1;
    setGustKey(nextKey);
    holdScreenWhileInteracting();

    if (soundOn) {
      playSoftChime(nextKey - 1, audioCtxRef);
    }

    if (!reducedMotion && logoWrapRef.current) {
      const rect = logoWrapRef.current.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.48, 20);
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    holdScreenWhileInteracting();
    if (next) {
      playSoftChime(gustKey, audioCtxRef);
    }
  };

  if (!mounted) return null;

  const tiltX = reducedMotion ? 0 : -pointer.y * 10;
  const tiltY = reducedMotion ? 0 : pointer.x * 11;
  const glowLeft = 50 + pointer.x * 14;
  const glowTop = 44 + pointer.y * 10;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Touch Grass"
      aria-hidden={shouldExit || undefined}
      data-tv-scope={shouldExit ? undefined : ''}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#13110f] select-none transition-[opacity,transform] duration-[650ms] ease-out ${
        shouldExit ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Dynamic cursor-reactive dawn glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute h-[560px] w-[560px] rounded-full blur-[130px] transition-transform duration-700 ease-out"
          style={{
            left: `${glowLeft}%`,
            top: `${glowTop}%`,
            transform: 'translate(-50%, -50%)',
            background:
              'radial-gradient(circle, rgba(224,159,62,0.18) 0%, rgba(45,147,108,0.18) 46%, transparent 74%)',
          }}
        />
        <div
          className="ambiance-orb-secondary absolute bottom-[12%] left-[22%] h-[320px] w-[320px] rounded-full blur-[120px]"
          style={{
            background: 'radial-gradient(circle, rgba(95,211,154,0.14) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Floating firefly / golden pollen canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Quiet sound toggle in the top-right corner */}
      <button
        type="button"
        onClick={toggleSound}
        aria-label={soundOn ? 'Mute grass chime' : 'Enable grass chime'}
        className="absolute top-5 right-5 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#f6f2ea]/15 bg-[#201d1a]/75 text-[#a89f91] backdrop-blur-sm transition-colors hover:border-[#e09f3e]/50 hover:text-[#f6f2ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e09f3e]"
      >
        {soundOn ? <Volume2 className="h-4 w-4 text-[#e09f3e]" /> : <VolumeX className="h-4 w-4" />}
      </button>

      {/* Main interactive stage */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div style={{ perspective: '900px' }}>
          <button
            ref={logoWrapRef}
            type="button"
            onClick={handleLogoInteract}
            aria-label="Tap the Touch Grass logo to rustle the grass"
            className="group relative mb-7 flex cursor-pointer items-center justify-center rounded-[28px] p-2 focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#e09f3e]"
            style={{
              transform: `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`,
              transformStyle: 'preserve-3d',
              transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Soft contact halo beneath the floating tile */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2 h-8 w-28 rounded-full bg-[#2d936c]/25 blur-xl transition-opacity duration-500 group-hover:bg-[#e09f3e]/30"
            />
            <AnimatedBrandMark
              size={124}
              interactiveOffset={reducedMotion ? undefined : pointer}
              gustKey={gustKey}
            />
          </button>
        </div>

        <p className="tg-logo-wordmark font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#f6f2ea]">
          Touch Grass
        </p>

        <p className="tg-logo-subline mt-3 text-sm font-medium tracking-wide text-[#a89f91]">
          {gustKey > 0 ? 'Keep tapping the breeze · ready when you are' : `${label} · tap or move across the grass`}
        </p>

        {/* Minimal hairline sweep bar */}
        <div
          aria-hidden="true"
          className="tg-logo-subline mt-6 h-[2px] w-44 overflow-hidden rounded-full bg-[#f6f2ea]/12"
        >
          <div className="tg-loader-bar h-full w-1/2 rounded-full bg-gradient-to-r from-[#2d936c] via-[#5fd39a] to-[#e09f3e]" />
        </div>

        {/* Clean single action to enter immediately once ready (or linger and play) */}
        <div className="mt-7 flex h-12 items-center justify-center">
          <button
            type="button"
            data-tv-primary
            onClick={handleEnter}
            disabled={!canEnter}
            className={`min-h-[44px] whitespace-nowrap rounded-full px-7 py-2.5 text-sm font-semibold tracking-wide transition-all duration-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e09f3e] ${
              canEnter
                ? 'cursor-pointer border border-[#e09f3e]/60 bg-[#e09f3e] text-[#13110f] opacity-100 translate-y-0 shadow-[0_10px_30px_-10px_rgba(224,159,62,0.55)] hover:bg-[#ebb156]'
                : 'pointer-events-none opacity-0 translate-y-2'
            }`}
          >
            Enter Touch Grass
          </button>
        </div>
      </div>

      {/* Layered Rift Valley savanna horizon with pointer parallax */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[28vh] min-h-[140px] max-h-[260px] overflow-hidden"
      >
        {/* Distant warm ridge */}
        <svg
          viewBox="0 0 1440 260"
          preserveAspectRatio="none"
          className="absolute inset-x-[-4%] bottom-0 h-full w-[108%] transition-transform duration-700 ease-out"
          style={{
            transform: reducedMotion
              ? undefined
              : `translate3d(${(-pointer.x * 12).toFixed(1)}px, ${(pointer.y * 4).toFixed(1)}px, 0)`,
          }}
        >
          <path
            d="M0 165 C220 98 410 185 680 128 C930 74 1180 156 1440 108 L1440 260 L0 260 Z"
            fill="#1b1815"
          />
        </svg>

        {/* Closer deep green savanna ridge + acacia silhouette */}
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="absolute inset-x-[-6%] bottom-0 h-[72%] w-[112%] transition-transform duration-500 ease-out"
          style={{
            transform: reducedMotion
              ? undefined
              : `translate3d(${(-pointer.x * 24).toFixed(1)}px, ${(pointer.y * 6).toFixed(1)}px, 0)`,
          }}
        >
          <path
            d="M0 120 C260 64 490 140 760 102 C1020 66 1240 126 1440 88 L1440 220 L0 220 Z"
            fill="#14231c"
          />
          {/* Minimalist acacia silhouette */}
          <g transform="translate(1090, 52)" fill="#14231c">
            <rect x="44" y="34" width="6" height="44" rx="2" />
            <path d="M46 42 L26 24 M48 40 L70 22" stroke="#14231c" strokeWidth="4" strokeLinecap="round" />
            <ellipse cx="47" cy="20" rx="46" ry="11" />
            <ellipse cx="22" cy="23" rx="22" ry="7" />
            <ellipse cx="74" cy="22" rx="24" ry="8" />
          </g>
        </svg>

        {/* Subtle Kanga geometric accent resting along the bottom */}
        <div className="kanga-divider absolute bottom-4 left-1/2 -translate-x-1/2 max-w-[260px] opacity-35" />
      </div>
    </div>
  );
}
