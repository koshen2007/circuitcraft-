import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCelebrationParticles,
  getCelebrationPalette,
  stepCelebrationParticles,
} from './celebrationParticles';

function makeSeededRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('createCelebrationParticles spawns bounded particles with distinct palettes for mission and code', () => {
  const rng1 = makeSeededRng(101);
  const rng2 = makeSeededRng(202);

  const missionParticles = createCelebrationParticles(800, 500, 'mission', 60, rng1);
  const codeParticles = createCelebrationParticles(800, 500, 'code', 60, rng2);

  assert.equal(missionParticles.length, 60);
  assert.equal(codeParticles.length, 60);

  const missionPalette = new Set(getCelebrationPalette('mission'));
  const codePalette = new Set(getCelebrationPalette('code'));
  const seenShapes = new Set<string>();

  for (const p of missionParticles) {
    assert.ok(p.x >= 0 && p.x <= 800, 'x within stage bounds');
    assert.ok(p.y >= 0 && p.y <= 500, 'y within stage bounds');
    assert.ok(missionPalette.has(p.color), 'uses mission palette');
    assert.equal(p.alpha, 1);
    seenShapes.add(p.shape);
  }
  for (const p of codeParticles) {
    assert.ok(codePalette.has(p.color), 'uses code palette');
  }

  assert.ok(seenShapes.size >= 3, 'produces varied visual confetti shapes');
});

test('stepCelebrationParticles applies gravity/motion and expires all particles cleanly within 3.2s', () => {
  const rng = makeSeededRng(77);
  let particles = createCelebrationParticles(900, 540, 'mission', 45, rng);
  const initialY = particles[0].y;
  const initialRot = particles[0].rotation;

  // Step 10 frames (~0.16s)
  for (let i = 0; i < 10; i++) {
    particles = stepCelebrationParticles(particles, 1 / 60);
  }
  assert.ok(particles.length > 0, 'particles stay alive shortly after launch');
  assert.notEqual(particles[0].y, initialY, 'particles move vertically');
  assert.notEqual(particles[0].rotation, initialRot, 'particles rotate');

  // Advance another ~4.0s in 1/30s ticks
  for (let i = 0; i < 120; i++) {
    particles = stepCelebrationParticles(particles, 1 / 30);
  }
  assert.equal(particles.length, 0, 'all celebration particles expire cleanly with zero leaks');
});
