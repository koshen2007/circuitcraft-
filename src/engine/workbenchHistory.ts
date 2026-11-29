import type { PlacedComponent, Wire } from '../types/hardware';

export interface WorkbenchSnapshot {
  components: PlacedComponent[];
  wires: Wire[];
}

export interface WorkbenchHistoryStack {
  past: WorkbenchSnapshot[];
  future: WorkbenchSnapshot[];
}

export function cloneWorkbenchSnapshot(snap: WorkbenchSnapshot): WorkbenchSnapshot {
  return {
    components: snap.components.map((c) => ({ ...c })),
    wires: snap.wires.map((w) => ({
      ...w,
      from: { ...w.from },
      to: { ...w.to },
    })),
  };
}

function snapshotsEqual(a: WorkbenchSnapshot, b: WorkbenchSnapshot): boolean {
  return (
    JSON.stringify(a.components) === JSON.stringify(b.components) &&
    JSON.stringify(a.wires) === JSON.stringify(b.wires)
  );
}

export function createEmptyHistoryStack(): WorkbenchHistoryStack {
  return { past: [], future: [] };
}

/** Pushes the current snapshot onto past before mutating workbench state, clearing redo future. */
export function recordHistorySnapshot(
  stack: WorkbenchHistoryStack,
  before: WorkbenchSnapshot,
  maxDepth = 40,
): WorkbenchHistoryStack {
  const cloned = cloneWorkbenchSnapshot(before);
  const top = stack.past[stack.past.length - 1];
  if (top && snapshotsEqual(top, cloned)) {
    return stack.future.length === 0 ? stack : { ...stack, future: [] };
  }
  const nextPast = [...stack.past, cloned];
  return {
    past: nextPast.length > maxDepth ? nextPast.slice(nextPast.length - maxDepth) : nextPast,
    future: [],
  };
}

/** Pops the previous snapshot from past and moves the current state into future. */
export function applyHistoryUndo(
  stack: WorkbenchHistoryStack,
  current: WorkbenchSnapshot,
): { nextStack: WorkbenchHistoryStack; restored: WorkbenchSnapshot | null } {
  if (stack.past.length === 0) {
    return { nextStack: stack, restored: null };
  }
  const previous = stack.past[stack.past.length - 1];
  return {
    nextStack: {
      past: stack.past.slice(0, -1),
      future: [cloneWorkbenchSnapshot(current), ...stack.future],
    },
    restored: cloneWorkbenchSnapshot(previous),
  };
}

/** Reapplies the next snapshot from future and pushes current state back into past. */
export function applyHistoryRedo(
  stack: WorkbenchHistoryStack,
  current: WorkbenchSnapshot,
): { nextStack: WorkbenchHistoryStack; restored: WorkbenchSnapshot | null } {
  if (stack.future.length === 0) {
    return { nextStack: stack, restored: null };
  }
  const [nextSnap, ...restFuture] = stack.future;
  return {
    nextStack: {
      past: [...stack.past, cloneWorkbenchSnapshot(current)],
      future: restFuture,
    },
    restored: cloneWorkbenchSnapshot(nextSnap),
  };
}
