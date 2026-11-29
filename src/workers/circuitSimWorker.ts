import { evaluateCircuit, type SimulationInput } from '../engine/circuitSimulator';
import type { SimulationResult } from '../types/hardware';

export interface CircuitWorkerRequest {
  requestId: number;
  input: SimulationInput;
}

export interface CircuitWorkerResponse {
  requestId: number;
  result: SimulationResult;
  durationMs: number;
}

const workerScope = self as unknown as {
  onmessage: ((ev: MessageEvent<CircuitWorkerRequest>) => void) | null;
  postMessage: (msg: CircuitWorkerResponse) => void;
};

workerScope.onmessage = (event: MessageEvent<CircuitWorkerRequest>) => {
  const { requestId, input } = event.data;
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const result = evaluateCircuit(input);
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  workerScope.postMessage({
    requestId,
    result,
    durationMs: Number((t1 - t0).toFixed(3)),
  });
};
