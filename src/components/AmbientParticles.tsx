import { useEffect, useRef } from 'react';

type ParticleKind = 'mote' | 'orb' | 'spark';

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseAlpha: number;
  phase: number;
  phaseSpeed: number;
  rotation: number;
  rotationSpeed: number;
  tint: 'cyan' | 'blue' | 'white';
}

function createParticle(width: number, height: number, kind: ParticleKind): Particle {
  const tints: Particle['tint'][] = ['cyan', 'white', 'blue'];
  const tint = tints[Math.floor(Math.random() * tints.length)];

  if (kind === 'orb') {
    return {
      kind,
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0.06 + Math.random() * 0.1,
      vy: -(0.08 + Math.random() * 0.12),
      size: 16 + Math.random() * 18,
      baseAlpha: 0.08 + Math.random() * 0.05,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.005 + Math.random() * 0.006,
      rotation: 0,
      rotationSpeed: 0,
      tint: tint === 'white' ? 'cyan' : tint,
    };
  }

  if (kind === 'spark') {
    return {
      kind,
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0.08 + Math.random() * 0.16,
      vy: -(0.14 + Math.random() * 0.2),
      size: 3 + Math.random() * 2.5,
      baseAlpha: 0.1 + Math.random() * 0.09,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.012 + Math.random() * 0.014,
      rotation: Math.random() * Math.PI,
      rotationSpeed: (Math.random() - 0.5) * 0.006,
      tint: tint === 'blue' ? 'cyan' : tint,
    };
  }

  return {
    kind: 'mote',
    x: Math.random() * width,
    y: Math.random() * height,
    vx: 0.05 + Math.random() * 0.14,
    vy: -(0.12 + Math.random() * 0.22),
    size: 0.9 + Math.random() * 1.3,
    baseAlpha: 0.08 + Math.random() * 0.11,
    phase: Math.random() * Math.PI * 2,
    phaseSpeed: 0.008 + Math.random() * 0.012,
    rotation: 0,
    rotationSpeed: 0,
    tint,
  };
}

function getRgb(tint: Particle['tint']): string {
  if (tint === 'cyan') return '81, 196, 229';
  if (tint === 'blue') return '50, 125, 187';
  return '235, 245, 255';
}

export function AmbientParticles() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const isCompact = width < 768;
    const particles: Particle[] = [
      ...Array.from({ length: isCompact ? 16 : 26 }, () => createParticle(width, height, 'mote')),
      ...Array.from({ length: isCompact ? 4 : 6 }, () => createParticle(width, height, 'orb')),
      ...Array.from({ length: isCompact ? 5 : 8 }, () => createParticle(width, height, 'spark')),
    ];

    let rafId = 0;
    let paused = document.hidden;

    const drawParticle = (p: Particle, alpha: number) => {
      const rgb = getRgb(p.tint);

      if (p.kind === 'orb') {
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        grad.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(${rgb}, ${(alpha * 0.4).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (p.kind === 'spark') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-p.size, 0);
        ctx.lineTo(p.size, 0);
        ctx.moveTo(0, -p.size);
        ctx.lineTo(0, p.size);
        ctx.stroke();
        ctx.fillStyle = `rgba(${rgb}, ${Math.min(0.2, alpha * 1.15).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    };

    const tick = () => {
      if (paused) return;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.phase += p.phaseSpeed;
        p.rotation += p.rotationSpeed;

        const pad = p.kind === 'orb' ? p.size * 2 : 16;
        if (p.y < -pad) {
          p.y = height + pad;
          p.x = Math.random() * width;
        }
        if (p.x > width + pad) {
          p.x = -pad;
        }

        const wave = 0.8 + 0.2 * Math.sin(p.phase);
        const alpha = Math.max(0.08, Math.min(0.2, p.baseAlpha * wave));
        drawParticle(p, alpha);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      paused = document.hidden;
      if (!paused) {
        if (rafId) window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        if (rafId) window.cancelAnimationFrame(rafId);
        ctx.clearRect(0, 0, width, height);
      } else if (!document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery.addEventListener('change', onMotionChange);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15]"
    />
  );
}
