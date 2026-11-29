import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canRunBackgroundThumbnailWork,
  createAdaptiveDprState,
  stepAdaptiveDpr,
} from './hero3dPerf';

test('createAdaptiveDprState caps high-DPI screens at 1.5x and locks software WebGL at 1.0x', () => {
  const sw = createAdaptiveDprState(2, true);
  assert.equal(sw.currentDpr, 1);
  assert.equal(sw.maxDpr, 1);

  const retina = createAdaptiveDprState(3, false);
  assert.equal(retina.currentDpr, 1.5);
  assert.equal(retina.maxDpr, 1.5);
  assert.equal(retina.minDpr, 0.85);
});

test('stepAdaptiveDpr steps down DPR after 3 consecutive slow frames and ignores tab-switch spikes', () => {
  let state = createAdaptiveDprState(2, false);

  // Huge 500ms tab-switch spike should be ignored
  const spike = stepAdaptiveDpr(state, 500);
  assert.equal(spike.dprChanged, false);
  assert.equal(spike.nextState.currentDpr, 1.5);

  // 3 slow frames (>26ms) lower DPR smoothly from 1.5 -> 1.25
  for (let i = 0; i < 2; i += 1) {
    const res = stepAdaptiveDpr(state, 36);
    assert.equal(res.dprChanged, false);
    state = res.nextState;
  }
  const third = stepAdaptiveDpr(state, 40);
  assert.equal(third.dprChanged, true);
  assert.equal(third.nextState.currentDpr, 1.25);
  state = third.nextState;

  // Sustained fast frames (<14ms) gently recover DPR
  let recovered = false;
  for (let i = 0; i < 45; i += 1) {
    const res = stepAdaptiveDpr(state, 10);
    state = res.nextState;
    if (res.dprChanged) recovered = true;
  }
  assert.equal(recovered, true);
  assert.ok(state.currentDpr > 1.25);
});

test('canRunBackgroundThumbnailWork blocks during active 3D orbit, recent scroll/move, or hidden tab', () => {
  assert.equal(
    canRunBackgroundThumbnailWork({
      nowMs: 2000,
      lastUserActivityMs: 1000,
      isHero3DInteracting: true,
      isDocumentHidden: false,
    }),
    false,
  );

  assert.equal(
    canRunBackgroundThumbnailWork({
      nowMs: 1500,
      lastUserActivityMs: 1000,
      isHero3DInteracting: false,
      isDocumentHidden: false,
    }),
    false,
  );

  assert.equal(
    canRunBackgroundThumbnailWork({
      nowMs: 2000,
      lastUserActivityMs: 1000,
      isHero3DInteracting: false,
      isDocumentHidden: true,
    }),
    false,
  );

  assert.equal(
    canRunBackgroundThumbnailWork({
      nowMs: 2000,
      lastUserActivityMs: 1000,
      isHero3DInteracting: false,
      isDocumentHidden: false,
    }),
    true,
  );
});
