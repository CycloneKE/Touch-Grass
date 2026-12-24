import { useEffect, useRef } from 'react';

interface CelebrationConfettiProps {
  variant?: 'scoreboard' | 'victory';
  triggerKey?: string | number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  opacity: number;
  shape: 'rect' | 'diamond';
}

const PALETTE = ['#ffc629', '#d9342b', '#1f5fc4', '#ee6c1a', '#fffdf7'];

export function CelebrationConfetti({
  variant = 'scoreboard',
  triggerKey = 'default',
}: CelebrationConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = variant === 'victory' ? 110 : 48;
    const particles: Particle[] = [];

    const spawnBurst = (originX: number, originY: number, burstCount: number, upward = true) => {
      for (let i = 0; i < burstCount; i++) {
        const angle = upward
          ? -Math.PI / 2 + (Math.random() - 0.5) * 1.45
          : Math.random() * Math.PI * 2;
        const speed = upward ? 6 + Math.random() * 10 : 3 + Math.random() * 7;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 6 + Math.random() * 7,
          color: PALETTE[i % PALETTE.length],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.18,
          opacity: 1,
          shape: i % 3 === 0 ? 'diamond' : 'rect',
        });
      }
    };

    if (variant === 'victory') {
      spawnBurst(canvas.width * 0.22, canvas.height * 0.65, Math.floor(count * 0.4));
      spawnBurst(canvas.width * 0.78, canvas.height * 0.65, Math.floor(count * 0.4));
      spawnBurst(canvas.width * 0.5, canvas.height * 0.25, Math.floor(count * 0.25), false);
    } else {
      spawnBurst(canvas.width * 0.5, canvas.height * 0.22, count, false);
    }

    let secondBurstTimer: number | undefined;
    if (variant === 'victory') {
      secondBurstTimer = window.setTimeout(() => {
        if (!canvas) return;
        spawnBurst(canvas.width * 0.5, canvas.height * 0.55, 56, true);
      }, 950);
    }

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22; // gentle gravity
        p.vx *= 0.992;
        p.rotation += p.vr;
        if (p.y > canvas.height * 0.78) {
          p.opacity -= 0.025;
        } else {
          p.opacity -= 0.0045;
        }
        if (p.opacity <= 0) continue;

        alive += 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.6);
          ctx.lineTo(p.size * 0.6, 0);
          ctx.lineTo(0, p.size * 0.6);
          ctx.lineTo(-p.size * 0.6, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        }
        ctx.restore();
      }

      if (alive > 0) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      if (secondBurstTimer !== undefined) window.clearTimeout(secondBurstTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [variant, triggerKey]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-20"
    />
  );
}
