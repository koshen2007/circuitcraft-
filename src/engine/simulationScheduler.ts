import type {
  ComponentSimState,
  DiagnosticAlert,
  SimulationResult,
} from '../types/hardware';

export interface SimulationScheduleOptions {
  /** Debounce quiet window for rapid edits (wires/components/sliders). */
  debounceMs: number;
  /** Maximum wait before forcing a throttled evaluation during continuous edits. */
  maxWaitMs: number;
  /** Optional clock override for deterministic unit testing. */
  now?: () => number;
  /** Optional timer overrides for deterministic unit testing. */
  setTimer?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimer?: (id: ReturnType<typeof setTimeout>) => void;
}

export interface SimulationScheduler<T> {
  /** Schedule a payload. Pass immediate=true for discrete Run/Stop or board switch actions. */
  schedule: (payload: T, options?: { immediate?: boolean }) => void;
  /** Flush any pending payload immediately. */
  flush: () => void;
  /** Cancel any pending scheduled payload (call on unmount). */
  cancel: () => void;
  /** Count of coalesced/skipped intermediate updates for telemetry & testing. */
  getCoalescedCount: () => number;
}

/**
 * Adaptive Debounce + Throttle Scheduler for circuit simulation updates.
 * - Bursts of rapid edits (adding/removing wires, sliding sensors) coalesce within `debounceMs`.
 * - Continuous drags/streams are guaranteed to fire at least every `maxWaitMs` (throttle guarantee)
 *   so live UI feedback stays crisp without flooding the Web Worker or blocking the main thread.
 * - Explicit discrete transitions (`immediate: true`, e.g., Run/Stop or board switch) execute immediately.
 */
export function createSimulationScheduler<T>(
  onDispatch: (payload: T) => void,
  options: SimulationScheduleOptions,
): SimulationScheduler<T> {
  const {
    debounceMs,
    maxWaitMs,
    now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = (id) => clearTimeout(id),
  } = options;

  let timerId: ReturnType<typeof setTimeout> | null = null;
  let pendingPayload: T | null = null;
  let hasPending = false;
  let firstPendingAtMs = 0;
  let coalescedCount = 0;

  const clearPendingTimer = () => {
    if (timerId !== null) {
      clearTimer(timerId);
      timerId = null;
    }
  };

  const dispatchNow = (payload: T) => {
    clearPendingTimer();
    pendingPayload = null;
    hasPending = false;
    firstPendingAtMs = 0;
    onDispatch(payload);
  };

  const flush = () => {
    if (!hasPending) return;
    const payload = pendingPayload as T;
    dispatchNow(payload);
  };

  const schedule = (payload: T, opts?: { immediate?: boolean }) => {
    if (opts?.immediate || debounceMs <= 0) {
      if (hasPending) {
        coalescedCount += 1;
      }
      dispatchNow(payload);
      return;
    }

    const tNow = now();
    if (hasPending) {
      coalescedCount += 1;
    } else {
      firstPendingAtMs = tNow;
    }
    pendingPayload = payload;
    hasPending = true;

    const elapsed = tNow - firstPendingAtMs;
    const remainingMaxWait = Math.max(0, maxWaitMs - elapsed);

    if (remainingMaxWait === 0) {
      dispatchNow(payload);
      return;
    }

    clearPendingTimer();
    const waitMs = Math.min(debounceMs, remainingMaxWait);
    timerId = setTimer(() => {
      flush();
    }, waitMs);
  };

  const cancel = () => {
    clearPendingTimer();
    pendingPayload = null;
    hasPending = false;
    firstPendingAtMs = 0;
  };

  return {
    schedule,
    flush,
    cancel,
    getCoalescedCount: () => coalescedCount,
  };
}

/**
 * Drops stale out-of-order Web Worker responses so rapid circuit edits
 * can never overwrite newer simulation state with older computations.
 */
export function isLatestSimulationResponse(
  responseRequestId: number,
  latestRequestedId: number,
): boolean {
  return responseRequestId >= latestRequestedId;
}

function areStringArraysEqual(a: string[], b: string[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function areDiagnosticsEqual(a: DiagnosticAlert[], b: DiagnosticAlert[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (
      a[i].severity !== b[i].severity ||
      a[i].code !== b[i].code ||
      a[i].message !== b[i].message
    ) {
      return false;
    }
  }
  return true;
}

function areComponentSimStatesEqual(
  a: ComponentSimState | undefined,
  b: ComponentSimState | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.instanceId === b.instanceId &&
    a.powered === b.powered &&
    a.active === b.active &&
    a.overcurrent === b.overcurrent &&
    a.outputValue === b.outputValue &&
    a.displayText === b.displayText
  );
}

/**
 * Structural reference stabilizer for Web Worker SimulationResult payloads.
 * Structured cloning from a Web Worker allocates fresh objects on every postMessage;
 * this function preserves unchanged sub-object references (and returns `prev` verbatim
 * if nothing changed) so React.memo on CircuitWorkbenchCanvas, SvgComponentGraphic,
 * MemoizedWireItem, and SimulationConsole skips unnecessary re-renders during pulses!
 */
export function stabilizeSimulationResult(
  prev: SimulationResult | null,
  next: SimulationResult,
): SimulationResult {
  if (!prev) return next;

  const sameRunning = prev.isRunning === next.isRunning;
  const sameShort = prev.shortCircuit === next.shortCircuit;
  const sameAllSteps = prev.allStepsCompleted === next.allStepsCompleted;
  const sameRails = areStringArraysEqual(prev.poweredRails, next.poweredRails);
  const sameWires = areStringArraysEqual(prev.activeWireIds, next.activeWireIds);
  const sameSteps = areStringArraysEqual(prev.completedStepIds, next.completedStepIds);
  const sameDiags = areDiagnosticsEqual(prev.diagnostics, next.diagnostics);

  const prevKeys = Object.keys(prev.componentStates);
  const nextKeys = Object.keys(next.componentStates);
  let allComponentsSame = prevKeys.length === nextKeys.length;

  const stabilizedStates: Record<string, ComponentSimState> = {};
  for (const key of nextKeys) {
    const prevSt = prev.componentStates[key];
    const nextSt = next.componentStates[key];
    if (areComponentSimStatesEqual(prevSt, nextSt) && prevSt) {
      stabilizedStates[key] = prevSt;
    } else {
      stabilizedStates[key] = nextSt;
      allComponentsSame = false;
    }
  }

  if (
    sameRunning &&
    sameShort &&
    sameAllSteps &&
    sameRails &&
    sameWires &&
    sameSteps &&
    sameDiags &&
    allComponentsSame
  ) {
    return prev;
  }

  return {
    isRunning: next.isRunning,
    shortCircuit: next.shortCircuit,
    allStepsCompleted: next.allStepsCompleted,
    poweredRails: sameRails ? prev.poweredRails : next.poweredRails,
    activeWireIds: sameWires ? prev.activeWireIds : next.activeWireIds,
    completedStepIds: sameSteps ? prev.completedStepIds : next.completedStepIds,
    diagnostics: sameDiags ? prev.diagnostics : next.diagnostics,
    componentStates: allComponentsSame ? prev.componentStates : stabilizedStates,
  };
}
