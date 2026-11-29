export type CelebrationKind = 'mission' | 'code';

export interface CelebrationEvent {
  id: number;
  kind: CelebrationKind;
  title: string;
  subtitle: string;
  xp: number;
}

export type ParticleShape = 'ribbon' | 'spark' | 'chip' | 'dot';

export interface CelebrationParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: ParticleShape;
  alpha: number;
  life: number;
  maxLife: number;
  wobblePhase: number;
  wobbleSpeed: number;
}

const MISSION_PALETTE = ['#38BDF8', '#10B981', '#F59E0B', '#FBBF24', '#F8FAFC', '#818CF8'];
const CODE_PALETTE = ['#22D3EE', '#A855F7', '#34D399', '#FACC15', '#38BDF8', '#F472B6'];
const SHAPES: ParticleShape[] = ['ribbon', 'ribbon', 'spark', 'chip', 'dot'];

export function getCelebrationPalette(kind: CelebrationKind): string[] {
  return kind === 'code' ? CODE_PALETTE : MISSION_PALETTE;
}

/**
 * Spawns celebratory hardware-themed confetti & spark particles across three emitters:
 * left cannon, right cannon, and an upper-center celebratory burst.
 */
export function createCelebrationParticles(
  width: number,
  height: number,
  kind: CelebrationKind,
  count = 90,
  rng: () => number = Math.random,
): CelebrationParticle[] {
  const safeW = Math.max(240, width);
  const safeH = Math.max(200, height);
  const palette = getCelebrationPalette(kind);
  const particles: CelebrationParticle[] = [];

  for (let i = 0; i < count; i++) {
    const emitterIdx = i % 3;
    let originX = safeW * 0.5;
    let originY = safeH * 0.24;
    let angle = rng() * Math.PI * 2;
    let speed = 130 + rng() * 260;

    if (emitterIdx === 0) {
      // Left angled cannon arcing up and right
      originX = safeW * 0.14;
      originY = safeH * 0.74;
      angle = -Math.PI * (0.23 + rng() * 0.22);
      speed = 320 + rng() * 280;
    } else if (emitterIdx === 1) {
      // Right angled cannon arcing up and left
      originX = safeW * 0.86;
      originY = safeH * 0.74;
      angle = -Math.PI * (0.55 + rng() * 0.22);
      speed = 320 + rng() * 280;
    } else {
      // Top-center radial firework pop
      originX = safeW * (0.36 + rng() * 0.28);
      originY = safeH * (0.18 + rng() * 0.14);
      angle = -Math.PI * 0.92 + rng() * Math.PI * 1.15;
      speed = 120 + rng() * 240;
    }

    const shape = SHAPES[Math.floor(rng() * SHAPES.length) % SHAPES.length];
    const baseSize = shape === 'ribbon' ? 10 + rng() * 7 : shape === 'chip' ? 7.5 + rng() * 4.5 : 5.5 + rng() * 4.5;
    const maxLife = 2.2 + rng() * 1.3;

    particles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      width: baseSize,
      height: shape === 'ribbon' ? baseSize * 0.48 : baseSize,
      color: palette[Math.floor(rng() * palette.length) % palette.length],
      rotation: rng() * Math.PI * 2,
      vRot: (rng() - 0.5) * 11,
      shape,
      alpha: 1,
      life: 0,
      maxLife,
      wobblePhase: rng() * Math.PI * 2,
      wobbleSpeed: 4 + rng() * 5,
    });
  }

  return particles;
}

/**
 * Advances particle physics by dtSeconds with gravity, air drag, flutter wobble,
 * rotation, and smooth tail fade-out. Returns only active particles.
 */
export function stepCelebrationParticles(
  particles: CelebrationParticle[],
  dtSeconds: number,
  gravity = 460,
): CelebrationParticle[] {
  const dt = Math.max(0, Math.min(0.05, dtSeconds));
  const drag = Math.pow(0.982, dt * 60);
  const next: CelebrationParticle[] = [];

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const life = p.life + dt;
    if (life >= p.maxLife) continue;

    const progress = life / p.maxLife;
    const alpha = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;
    if (alpha <= 0.015) continue;

    const wobblePhase = p.wobblePhase + p.wobbleSpeed * dt;
    const vx = p.vx * drag + Math.sin(wobblePhase) * 14 * dt;
    const vy = p.vy * drag + gravity * dt;

    next.push({
      ...p,
      x: p.x + vx * dt,
      y: p.y + vy * dt,
      vx,
      vy,
      rotation: p.rotation + p.vRot * dt,
      wobblePhase,
      life,
      alpha,
    });
  }

  return next;
}
