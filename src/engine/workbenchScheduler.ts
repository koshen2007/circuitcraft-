import { getComponentSpec } from '../data/components';
import { getRotatedPinOffset } from './componentTransform';
import type {
  BoardSpec,
  CodeTimelineFrame,
  PlacedComponent,
  Wire,
  WireStyle,
} from '../types/hardware';

/** Frozen shared empty array so React.memo children never see freshly allocated `[]` props. */
export const EMPTY_STRING_ARRAY: readonly string[] = Object.freeze([]);

export interface PinPoint {
  x: number;
  y: number;
}

export interface RenderedWireGeometry {
  wire: Wire;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  pathD: string;
}

/**
 * Pure SVG path builder for routed jumper wires.
 * Extracted into engine so wire geometry can be memoized and unit-tested cleanly.
 */
export function buildWirePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  index: number,
  wireStyle: WireStyle,
): string {
  if (wireStyle === 'straight') {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }
  if (wireStyle === 'orthogonal') {
    const laneOffset = ((index % 5) - 2) * 10;
    const midX = (x1 + x2) / 2 + laneOffset;
    return `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
  }
  const dx = Math.abs(x2 - x1);
  const sag = Math.min(54, Math.max(18, dx * 0.2)) + ((index % 3) - 1) * 9;
  const cx1 = x1 + (x2 - x1) * 0.35;
  const cy1 = y1 + sag;
  const cx2 = x1 + (x2 - x1) * 0.65;
  const cy2 = y2 + sag;
  return `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
}

/**
 * Computes absolute canvas pin coordinates for the active board and all placed components,
 * factoring in each component's current position and rotation angle.
 */
export function computePinPositionMap(
  board: BoardSpec,
  components: readonly PlacedComponent[],
  boardX: number,
  boardY: number,
): Map<string, PinPoint> {
  const map = new Map<string, PinPoint>();
  for (const p of board.pins) {
    map.set(`board:${p.id}`, { x: boardX + p.x, y: boardY + p.y });
  }
  for (const c of components) {
    const spec = getComponentSpec(c.typeId);
    for (const p of spec.pins) {
      const rotated = getRotatedPinOffset(p.x, p.y, spec.width, spec.height, c.rotation);
      map.set(`${c.instanceId}:${p.id}`, { x: c.x + rotated.x, y: c.y + rotated.y });
    }
  }
  return map;
}

/**
 * Precomputes SVG path geometry for all valid routed wires in one memoizable pass.
 */
export function computeRenderedWires(
  wires: readonly Wire[],
  pinPositionMap: ReadonlyMap<string, PinPoint>,
  wireStyle: WireStyle,
): RenderedWireGeometry[] {
  const result: RenderedWireGeometry[] = [];
  for (let idx = 0; idx < wires.length; idx += 1) {
    const wire = wires[idx];
    const p1 = pinPositionMap.get(`${wire.from.nodeId}:${wire.from.pinId}`);
    const p2 = pinPositionMap.get(`${wire.to.nodeId}:${wire.to.pinId}`);
    if (!p1 || !p2) continue;
    result.push({
      wire,
      x1: p1.x,
      y1: p1.y,
      x2: p2.x,
      y2: p2.y,
      pathD: buildWirePath(p1.x, p1.y, p2.x, p2.y, idx, wireStyle),
    });
  }
  return result;
}

/**
 * Structural comparator checking only electrically relevant component fields.
 * Layout-only mutations (`x`, `y`, `rotation`, `label`) return `false` so dragging
 * or rotating components never triggers full circuit physics recomputation.
 */
export function haveElectricalComponentPropsChanged(
  prev: readonly PlacedComponent[],
  next: readonly PlacedComponent[],
): boolean {
  if (prev === next) return false;
  if (prev.length !== next.length) return true;
  for (let i = 0; i < prev.length; i += 1) {
    const a = prev[i];
    const b = next[i];
    if (
      a.instanceId !== b.instanceId ||
      a.typeId !== b.typeId ||
      a.controlValue !== b.controlValue
    ) {
      return true;
    }
  }
  return false;
}

/** Fast order-insensitive string array equality check to skip redundant GPIO state commits. */
export function arePinListsEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  if (a.length === 0) return true;
  const setA = new Set(a);
  for (let i = 0; i < b.length; i += 1) {
    if (!setA.has(b[i])) return false;
  }
  return true;
}

/**
 * Applies a code timeline frame's HIGH and LOW pin commands to the current GPIO list,
 * returning the exact previous array reference when the resulting pin set is unchanged.
 */
export function applyTimelineFramePins(
  prevPins: string[],
  frame: Pick<CodeTimelineFrame, 'highPins' | 'lowPins'>,
): string[] {
  const nextSet = new Set(prevPins);
  for (const pin of frame.highPins) nextSet.add(pin);
  for (const pin of frame.lowPins) nextSet.delete(pin);
  if (nextSet.size === prevPins.length) {
    let unchanged = true;
    for (let i = 0; i < prevPins.length; i += 1) {
      if (!nextSet.has(prevPins[i])) {
        unchanged = false;
        break;
      }
    }
    if (unchanged) return prevPins;
  }
  return Array.from(nextSet);
}

export interface TimelineClockState {
  frameIndex: number;
  elapsedMs: number;
  initialized: boolean;
}

export interface TimelineClockAdvanceResult {
  nextState: TimelineClockState;
  changed: boolean;
  activeFrame: CodeTimelineFrame | null;
}

const MAX_CLOCK_DELTA_MS = 100;
const MIN_FRAME_DELAY_MS = 16;

export function createTimelineClock(): TimelineClockState {
  return {
    frameIndex: 0,
    elapsedMs: 0,
    initialized: false,
  };
}

/**
 * Pure requestAnimationFrame accumulator clock for steady 60fps simulation timelines.
 * Clamps large dt spikes (e.g. after tab switches) and preserves fractional remainder
 * across frame boundaries so blink/PWM periods do not drift over time.
 */
export function advanceTimelineClock(
  state: TimelineClockState,
  deltaMs: number,
  timeline: readonly CodeTimelineFrame[],
): TimelineClockAdvanceResult {
  if (timeline.length === 0) {
    return { nextState: state, changed: false, activeFrame: null };
  }

  // Emit frame 0 immediately on the first rAF tick when starting playback
  if (!state.initialized) {
    const safeIndex = ((state.frameIndex % timeline.length) + timeline.length) % timeline.length;
    return {
      nextState: {
        frameIndex: safeIndex,
        elapsedMs: 0,
        initialized: true,
      },
      changed: true,
      activeFrame: timeline[safeIndex],
    };
  }

  const clampedDelta = Math.max(0, Math.min(MAX_CLOCK_DELTA_MS, deltaMs));
  let frameIndex = ((state.frameIndex % timeline.length) + timeline.length) % timeline.length;
  let elapsedMs = state.elapsedMs + clampedDelta;
  let changed = false;

  // Guard loop against degenerate zero-delay frames
  let iterations = 0;
  while (iterations < timeline.length + 1) {
    const currentDelay = Math.max(MIN_FRAME_DELAY_MS, timeline[frameIndex].delayMs);
    if (elapsedMs < currentDelay) break;
    elapsedMs -= currentDelay;
    frameIndex = (frameIndex + 1) % timeline.length;
    changed = true;
    iterations += 1;
  }

  return {
    nextState: {
      frameIndex,
      elapsedMs,
      initialized: true,
    },
    changed,
    activeFrame: changed ? timeline[frameIndex] : null,
  };
}
