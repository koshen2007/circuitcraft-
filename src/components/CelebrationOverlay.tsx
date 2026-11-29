import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Trophy } from 'lucide-react';
import {
  createCelebrationParticles,
  stepCelebrationParticles,
  type CelebrationEvent,
  type CelebrationParticle,
} from '../engine/celebrationParticles';

interface CelebrationOverlayProps {
  event: CelebrationEvent | null;
  onComplete: (eventId: number) => void;
}

function drawParticle(ctx: CanvasRenderingContext2D, p: CelebrationParticle) {
  ctx.save();
  ctx.globalAlpha = p.alpha;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.fillStyle = p.color;

  if (p.shape === 'ribbon') {
    const tilt = Math.cos(p.wobblePhase * 1.4);
    ctx.scale(1, Math.max(0.28, Math.abs(tilt)));
    ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
  } else if (p.shape === 'chip') {
    // Mini IC microchip silhouette with gold pins
    ctx.fillRect(-p.width / 2, -p.width / 2, p.width, p.width);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-p.width / 2, -p.width / 2, p.width, p.width);
  } else if (p.shape === 'spark') {
    // 4-point circuit star spark
    const r = p.width * 0.72;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.28, -r * 0.28);
    ctx.lineTo(r, 0);
    ctx.lineTo(r * 0.28, r * 0.28);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.28, r * 0.28);
    ctx.lineTo(-r, 0);
    ctx.lineTo(-r * 0.28, -r * 0.28);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, p.width * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({ event, onComplete }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [bannerVisible, setBannerVisible] = useState(false);

  useEffect(() => {
    if (!event) {
      setBannerVisible(false);
      return;
    }

    setBannerVisible(true);
    const eventId = event.id;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(300, Math.round(rect.width));
    const height = Math.max(240, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let particles = createCelebrationParticles(width, height, event.kind, prefersReducedMotion ? 42 : 96);

    if (prefersReducedMotion) {
      // Single graceful static celebratory frame without rapid motion
      particles = stepCelebrationParticles(particles, 0.28);
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) drawParticle(ctx, p);
      const fadeTimer = window.setTimeout(() => setBannerVisible(false), 2600);
      const endTimer = window.setTimeout(() => {
        ctx.clearRect(0, 0, width, height);
        onCompleteRef.current(eventId);
      }, 3100);
      return () => {
        window.clearTimeout(fadeTimer);
        window.clearTimeout(endTimer);
      };
    }

    // Immediately render first burst frame so particles are visible on frame 0
    particles = stepCelebrationParticles(particles, 0.03);
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i++) {
      drawParticle(ctx, particles[i]);
    }

    let rafId = 0;
    let lastTime = performance.now();
    let cancelled = false;

    const fadeTimer = window.setTimeout(() => {
      if (!cancelled) setBannerVisible(false);
    }, 3050);

    const hardStopTimer = window.setTimeout(() => {
      if (!cancelled) {
        cancelled = true;
        window.cancelAnimationFrame(rafId);
        ctx.clearRect(0, 0, width, height);
        onCompleteRef.current(eventId);
      }
    }, 4000);

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;

      particles = stepCelebrationParticles(particles, dt);
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        drawParticle(ctx, particles[i]);
      }

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        cancelled = true;
        window.clearTimeout(hardStopTimer);
        window.clearTimeout(fadeTimer);
        setBannerVisible(false);
        onCompleteRef.current(eventId);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hardStopTimer);
      ctx.clearRect(0, 0, width, height);
    };
  }, [event]);

  if (!event) return null;

  const isCode = event.kind === 'code';

  return (
    <div
      ref={containerRef}
      data-testid="celebration-overlay"
      data-celebration-kind={event.kind}
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        data-testid="celebration-canvas"
        className="w-full h-full block"
      />

      {/* Non-blocking Floating Celebration Ribbon positioned cleanly below the stage toolbar */}
      <div
        data-testid="celebration-banner"
        className={`absolute top-16 left-1/2 -translate-x-1/2 transition-all duration-300 ${
          bannerVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-2 scale-95'
        }`}
      >
        <div
          className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border backdrop-blur-md shadow-2xl ${
            isCode
              ? 'bg-[#0F2143]/95 dark:bg-[#0B0D12]/95 border-[#5294FF]/60 shadow-[#0F2143]/30'
              : 'bg-[#0F2143]/95 dark:bg-[#0B0D12]/95 border-[#26C485]/60 shadow-[#0F2143]/30'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isCode
                ? 'bg-[#5294FF]/20 text-[#7EB0FF] border border-[#5294FF]/40'
                : 'bg-[#26C485]/20 text-[#6EE7B7] border border-[#26C485]/40'
            }`}
          >
            {isCode ? <Sparkles className="w-4 h-4" /> : <Trophy className="w-4 h-4" />}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#FAF7F0] whitespace-nowrap">
                {event.title}
              </span>
              {event.xp > 0 && (
                <span className="font-mono text-[11px] font-bold text-[#F5C678] whitespace-nowrap">
                  +{event.xp} XP
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#C8D4E8] truncate max-w-[260px] sm:max-w-[360px]">
              {event.subtitle}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
