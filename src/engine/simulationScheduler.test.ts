import test from 'node:test';
import assert from 'node:assert/strict';
import type { SimulationResult } from '../types/hardware';
import {
  createSimulationScheduler,
  isLatestSimulationResponse,
  stabilizeSimulationResult,
} from './simulationScheduler';

function createFakeClock() {
  let currentMs = 0;
  let nextId = 1;
  const timers = new Map<number, { fireAt: number; fn: () => void }>();

  return {
    now: () => currentMs,
    setTimer: (fn: () => void, ms: number) => {
      const id = nextId++;
      timers.set(id, { fireAt: currentMs + Math.max(0, ms), fn });
      return id as unknown as ReturnType<typeof setTimeout>;
    },
    clearTimer: (id: ReturnType<typeof setTimeout>) => {
      timers.delete(id as unknown as number);
    },
    advanceBy: (ms: number) => {
      const target = currentMs + ms;
      while (true) {
        let earliestId: number | null = null;
        let earliestAt = Infinity;
        for (const [id, entry] of timers.entries()) {
          if (entry.fireAt <= target && entry.fireAt < earliestAt) {
            earliestAt = entry.fireAt;
            earliestId = id;
          }
        }
        if (earliestId === null) break;
        const entry = timers.get(earliestId)!;
        timers.delete(earliestId);
        currentMs = entry.fireAt;
        entry.fn();
      }
      currentMs = target;
    },
  };
}

test('debounces rapid wire/component edit bursts into a single worker dispatch', () => {
  const clock = createFakeClock();
  const dispatched: number[] = [];
  const scheduler = createSimulationScheduler<number>((v) => dispatched.push(v), {
    debounceMs: 45,
    maxWaitMs: 110,
    now: clock.now,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
  });

  // 6 rapid edits spaced 10ms apart
  for (let i = 1; i <= 6; i++) {
    scheduler.schedule(i);
    clock.advanceBy(10);
  }
  assert.equal(dispatched.length, 0, 'Should still be debouncing rapid edits');

  // Quiet period expires
  clock.advanceBy(50);
  assert.deepEqual(dispatched, [6], 'Should dispatch only the latest payload after debounce');
  assert.equal(scheduler.getCoalescedCount(), 5);
});

test('enforces maxWaitMs throttle guarantee during continuous slider drags', () => {
  const clock = createFakeClock();
  const dispatched: number[] = [];
  const scheduler = createSimulationScheduler<number>((v) => dispatched.push(v), {
    debounceMs: 45,
    maxWaitMs: 100,
    now: clock.now,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
  });

  // Continuous slider updates every 20ms for 240ms
  for (let i = 1; i <= 12; i++) {
    scheduler.schedule(i);
    clock.advanceBy(20);
  }
  clock.advanceBy(60);

  assert.ok(dispatched.length >= 2, `Expected throttled dispatches during drag, got ${dispatched.length}`);
  assert.equal(dispatched[dispatched.length - 1], 12, 'Must always converge on final slider value');
});

test('dispatches immediate=true actions synchronously and cancels pending debounce', () => {
  const clock = createFakeClock();
  const dispatched: string[] = [];
  const scheduler = createSimulationScheduler<string>((v) => dispatched.push(v), {
    debounceMs: 50,
    maxWaitMs: 120,
    now: clock.now,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
  });

  scheduler.schedule('edit-1');
  clock.advanceBy(15);
  scheduler.schedule('toggle-run', { immediate: true });
  clock.advanceBy(100);

  assert.deepEqual(dispatched, ['toggle-run']);
});

test('isLatestSimulationResponse rejects out-of-order stale worker replies', () => {
  assert.equal(isLatestSimulationResponse(5, 5), true);
  assert.equal(isLatestSimulationResponse(6, 5), true);
  assert.equal(isLatestSimulationResponse(4, 5), false);
});

test('stabilizeSimulationResult preserves references to avoid unnecessary React.memo re-renders', () => {
  const base: SimulationResult = {
    isRunning: true,
    shortCircuit: false,
    poweredRails: ['5V', '3.3V'],
    activeWireIds: ['w1', 'w2'],
    completedStepIds: ['s1'],
    allStepsCompleted: false,
    diagnostics: [{ severity: 'ok', code: 'CIRCUIT_OK', message: 'Healthy' }],
    componentStates: {
      led1: { instanceId: 'led1', powered: true, active: true, overcurrent: false, displayText: 'LIT' },
      buz1: { instanceId: 'buz1', powered: true, active: false, overcurrent: false, displayText: 'OFF' },
    },
  };

  // Identical cloned worker response returns exact previous SimulationResult reference!
  const cloned: SimulationResult = JSON.parse(JSON.stringify(base));
  const unchanged = stabilizeSimulationResult(base, cloned);
  assert.strictEqual(unchanged, base);

  // When only buz1 changes during a simulation pulse, led1 keeps its exact object reference!
  const pulseUpdate: SimulationResult = JSON.parse(JSON.stringify(base));
  pulseUpdate.componentStates.buz1.active = true;
  pulseUpdate.componentStates.buz1.displayText = 'BEEP!';

  const stabilized = stabilizeSimulationResult(base, pulseUpdate);
  assert.notStrictEqual(stabilized, base);
  assert.strictEqual(stabilized.componentStates.led1, base.componentStates.led1);
  assert.strictEqual(stabilized.activeWireIds, base.activeWireIds);
  assert.strictEqual(stabilized.diagnostics, base.diagnostics);
  assert.equal(stabilized.componentStates.buz1.active, true);
});
