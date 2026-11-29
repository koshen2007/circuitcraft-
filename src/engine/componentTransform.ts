export type QuarterTurnRotation = 0 | 90 | 180 | 270;

/**
 * Normalizes any degree value to a clean clockwise quarter-turn angle: 0, 90, 180, or 270.
 */
export function normalizeRotation(deg?: number): QuarterTurnRotation {
  if (!deg || !Number.isFinite(deg)) return 0;
  const snapped = Math.round(deg / 90) * 90;
  const mod = ((snapped % 360) + 360) % 360;
  if (mod === 90 || mod === 180 || mod === 270) return mod;
  return 0;
}

/**
 * Increments a component's rotation angle by deltaDeg (default +90° clockwise).
 */
export function rotateComponentAngle(current?: number, deltaDeg = 90): QuarterTurnRotation {
  return normalizeRotation(normalizeRotation(current) + deltaDeg);
}

/**
 * Transforms a local pin coordinate (pinX, pinY) clockwise around the component center (width/2, height/2),
 * matching SVG's `rotate(deg, cx, cy)` coordinate space (+X right, +Y down).
 */
export function getRotatedPinOffset(
  pinX: number,
  pinY: number,
  width: number,
  height: number,
  rotationDeg?: number,
): { x: number; y: number } {
  const rot = normalizeRotation(rotationDeg);
  if (rot === 0) return { x: pinX, y: pinY };

  const cx = width / 2;
  const cy = height / 2;
  const dx = pinX - cx;
  const dy = pinY - cy;

  if (rot === 90) {
    return { x: cx - dy, y: cy + dx };
  }
  if (rot === 180) {
    return { x: cx - dx, y: cy - dy };
  }
  // 270° clockwise
  return { x: cx + dy, y: cy - dx };
}

/**
 * Computes an upright Y position for a component's footer label that stays cleanly below
 * both the rotated component body bounds and all rotated pin pads.
 */
export function getRotatedLabelY(
  spec: { width: number; height: number; pins: Array<{ x: number; y: number }> },
  rotationDeg?: number,
): number {
  const rot = normalizeRotation(rotationDeg);
  const cy = spec.height / 2;
  const bodyBottom =
    rot === 90 || rot === 270 ? cy + spec.width / 2 : spec.height;

  let maxPinY = 0;
  for (const p of spec.pins) {
    const pt = getRotatedPinOffset(p.x, p.y, spec.width, spec.height, rot);
    if (pt.y > maxPinY) maxPinY = pt.y;
  }

  return Math.max(bodyBottom + 16, maxPinY + 19);
}
