import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRotatedLabelY,
  getRotatedPinOffset,
  normalizeRotation,
  rotateComponentAngle,
} from './componentTransform';

test('normalizeRotation and rotateComponentAngle snap and wrap quarter-turn angles cleanly', () => {
  assert.equal(normalizeRotation(undefined), 0);
  assert.equal(normalizeRotation(0), 0);
  assert.equal(normalizeRotation(90), 90);
  assert.equal(normalizeRotation(360), 0);
  assert.equal(normalizeRotation(450), 90);
  assert.equal(normalizeRotation(-90), 270);
  assert.equal(normalizeRotation(-180), 180);

  let angle: number | undefined = undefined;
  angle = rotateComponentAngle(angle, 90);
  assert.equal(angle, 90);
  angle = rotateComponentAngle(angle, 90);
  assert.equal(angle, 180);
  angle = rotateComponentAngle(angle, 90);
  assert.equal(angle, 270);
  angle = rotateComponentAngle(angle, 90);
  assert.equal(angle, 0);

  assert.equal(rotateComponentAngle(0, -90), 270);
  assert.equal(rotateComponentAngle(270, -90), 180);
});

test('getRotatedPinOffset accurately rotates pins clockwise around component center in SVG space', () => {
  // Rectangular resistor: width 120, height 52 => center (60, 26)
  // Left pin at (8, 26) => dx = -52, dy = 0
  const w = 120;
  const h = 52;
  const p0 = getRotatedPinOffset(8, 26, w, h, 0);
  assert.deepEqual(p0, { x: 8, y: 26 });

  // 90° CW: left pin moves to TOP center (60, 26 - 52) = (60, -26)
  const p90 = getRotatedPinOffset(8, 26, w, h, 90);
  assert.deepEqual(p90, { x: 60, y: -26 });

  // 180°: left pin moves to RIGHT center (112, 26)
  const p180 = getRotatedPinOffset(8, 26, w, h, 180);
  assert.deepEqual(p180, { x: 112, y: 26 });

  // 270° CW: left pin moves to BOTTOM center (60, 78)
  const p270 = getRotatedPinOffset(8, 26, w, h, 270);
  assert.deepEqual(p270, { x: 60, y: 78 });

  // Bottom-center pin on transistor (width 104, height 96, center 52, 48), pin at (52, 86) => dy = +38
  // At 90° CW, bottom pin rotates to LEFT (52 - 38, 48) = (14, 48)
  const tx90 = getRotatedPinOffset(52, 86, 104, 96, 90);
  assert.deepEqual(tx90, { x: 14, y: 48 });
});

test('getRotatedLabelY places component label cleanly below rotated body and rotated pin pads', () => {
  const resistorSpec = {
    width: 120,
    height: 52,
    pins: [
      { x: 8, y: 26 },
      { x: 112, y: 26 },
    ],
  };

  const y0 = getRotatedLabelY(resistorSpec, 0);
  const y90 = getRotatedLabelY(resistorSpec, 90);
  assert.ok(y0 >= 68, 'horizontal label clears body height');
  assert.ok(y90 >= 97, 'vertical 90-deg label clears rotated bottom pin at y=78 + 19');
});
