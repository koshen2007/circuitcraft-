import { useEffect, useRef, useState } from 'react';
import { evaluateCircuit, type SimulationInput } from '../engine/circuitSimulator';
import {
  createSimulationScheduler,
  isLatestSimulationResponse,
  stabilizeSimulationResult,
  type SimulationScheduler,
} from '../engine/simulationScheduler';
import type { SimulationResult } from '../types/hardware';
import type {
  CircuitWorkerRequest,
  CircuitWorkerResponse,
} from '../workers/circuitSimWorker';

export interface UseCircuitSimulationWorkerOptions {
  /** Debounce delay (ms) for rapid wire/component edits (default 45ms). */
  debounceMs?: number;
  /** Throttle ceiling (ms) for continuous edits like sensor sliders (default 95ms). */
  maxWaitMs?: number;
}

export interface CircuitSimWorkerStats {
  workerActive: boolean;
  jobsDispatched: number;
  jobsCompleted: number;
  coalescedUpdates: number;
  lastDurationMs: number;
}

/**
 * Offloads `evaluateCircuit` to a dedicated ES-module Web Worker with:
 * - Adaptive debounce + throttle scheduling so rapid wire/component/slider edits never lag the main thread.
 * - Immediate execution for discrete Run/Stop and board-switch actions.
 * - Sequence-ID stale-response rejection so fast edits never regress to older worker output.
 * - Reference stabilization (`stabilizeSimulationResult`) so React.memo components skip re-renders
 *   when simulation pulses leave their slice of state unchanged.
 */
export function useCircuitSimulationWorker(
  input: SimulationInput,
  options?: UseCircuitSimulationWorkerOptions,
): SimulationResult {
  const debounceMs = options?.debounceMs ?? 45;
  const maxWaitMs = options?.maxWaitMs ?? 95;

  // Synchronous initial snapshot so first paint is complete with zero blank flash
  const [simulation, setSimulation] = useState<SimulationResult>(() => evaluateCircuit(input));

  const workerRef = useRef<Worker | null>(null);
  const schedulerRef = useRef<SimulationScheduler<SimulationInput> | null>(null);
  const latestRequestIdRef = useRef<number>(0);
  const prevBoardIdRef = useRef<string>(input.board.id);
  const prevIsRunningRef = useRef<boolean>(input.isRunning);
  const isFirstEffectRef = useRef<boolean>(true);
  const statsRef = useRef<CircuitSimWorkerStats>({
    workerActive: false,
    jobsDispatched: 0,
    jobsCompleted: 0,
    coalescedUpdates: 0,
    lastDurationMs: 0,
  });

  const publishStats = () => {
    if (typeof window !== 'undefined') {
      (window as unknown as { __CIRCUIT_SIM_WORKER_STATS__?: CircuitSimWorkerStats }).__CIRCUIT_SIM_WORKER_STATS__ = {
        ...statsRef.current,
        coalescedUpdates: schedulerRef.current?.getCoalescedCount() ?? statsRef.current.coalescedUpdates,
      };
    }
  };

  // Mount Web Worker & scheduler once
  useEffect(() => {
    let worker: Worker | null = null;
    if (typeof Worker !== 'undefined') {
      try {
        worker = new Worker(new URL('../workers/circuitSimWorker.ts', import.meta.url), {
          type: 'module',
        });
        statsRef.current.workerActive = true;

        worker.onmessage = (event: MessageEvent<CircuitWorkerResponse>) => {
          const { requestId, result, durationMs } = event.data;
          if (!isLatestSimulationResponse(requestId, latestRequestIdRef.current)) {
            return;
          }
          statsRef.current.jobsCompleted += 1;
          statsRef.current.lastDurationMs = durationMs;
          publishStats();
          setSimulation((prev) => stabilizeSimulationResult(prev, result));
        };

        worker.onerror = () => {
          // Graceful fallback to main-thread async evaluation if worker fails to boot
          statsRef.current.workerActive = false;
          worker?.terminate();
          worker = null;
          workerRef.current = null;
          publishStats();
        };
      } catch {
        worker = null;
        statsRef.current.workerActive = false;
      }
    }

    workerRef.current = worker;

    const scheduler = createSimulationScheduler<SimulationInput>(
      (payload) => {
        const requestId = ++latestRequestIdRef.current;
        statsRef.current.jobsDispatched += 1;
        publishStats();

        const activeWorker = workerRef.current;
        if (activeWorker) {
          const message: CircuitWorkerRequest = { requestId, input: payload };
          activeWorker.postMessage(message);
        } else {
          const t0 = performance.now();
          const result = evaluateCircuit(payload);
          const durationMs = Number((performance.now() - t0).toFixed(3));
          if (isLatestSimulationResponse(requestId, latestRequestIdRef.current)) {
            statsRef.current.jobsCompleted += 1;
            statsRef.current.lastDurationMs = durationMs;
            publishStats();
            setSimulation((prev) => stabilizeSimulationResult(prev, result));
          }
        }
      },
      { debounceMs, maxWaitMs },
    );

    schedulerRef.current = scheduler;
    publishStats();

    return () => {
      scheduler.cancel();
      schedulerRef.current = null;
      if (worker) {
        worker.terminate();
      }
      workerRef.current = null;
      statsRef.current.workerActive = false;
    };
  }, [debounceMs, maxWaitMs]);

  // Schedule off-thread evaluation whenever electrical topology, wires, active GPIOs, or run state change
  useEffect(() => {
    if (isFirstEffectRef.current) {
      isFirstEffectRef.current = false;
      prevBoardIdRef.current = input.board.id;
      prevIsRunningRef.current = input.isRunning;
      return;
    }

    const scheduler = schedulerRef.current;
    if (!scheduler) return;

    const boardChanged = prevBoardIdRef.current !== input.board.id;
    const runToggled = prevIsRunningRef.current !== input.isRunning;
    prevBoardIdRef.current = input.board.id;
    prevIsRunningRef.current = input.isRunning;

    scheduler.schedule(input, {
      immediate: boardChanged || runToggled,
    });
  }, [
    input.board,
    input.components,
    input.wires,
    input.isRunning,
    input.activeGpioPins,
    input.steps,
  ]);

  return simulation;
}
