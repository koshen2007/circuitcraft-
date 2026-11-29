import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyHistoryRedo,
  applyHistoryUndo,
  createEmptyHistoryStack,
  recordHistorySnapshot,
  type WorkbenchSnapshot,
} from './workbenchHistory.ts';

function makeSnap(compCount: number, wireCount: number): WorkbenchSnapshot {
  return {
    components: Array.from({ length: compCount }, (_, i) => ({
      instanceId: `c_${i}`,
      typeId: 'led-red',
      label: `LED ${i}`,
      x: 350 + i * 20,
      y: 120,
      rotation: 0,
      controlValue: 0,
    })),
    wires: Array.from({ length: wireCount }, (_, i) => ({
      id: `w_${i}`,
      from: { nodeId: 'board', pinId: 'D2' },
      to: { nodeId: `c_${i}`, pinId: 'A' },
      color: '#1E56C5',
    })),
  };
}

test('workbenchHistory records undo snapshots, avoids identical duplicates, and supports undo/redo', () => {
  const s0 = makeSnap(1, 0);
  const s1 = makeSnap(2, 0);
  const s2 = makeSnap(2, 1);

  let stack = createEmptyHistoryStack();
  stack = recordHistorySnapshot(stack, s0);
  stack = recordHistorySnapshot(stack, makeSnap(1, 0)); // identical duplicate ignored
  assert.equal(stack.past.length, 1);

  stack = recordHistorySnapshot(stack, s1);
  assert.equal(stack.past.length, 2);

  // Undo from s2 -> restores s1 and puts s2 in future
  const u1 = applyHistoryUndo(stack, s2);
  assert.equal(u1.restored?.components.length, 2);
  assert.equal(u1.restored?.wires.length, 0);
  assert.equal(u1.nextStack.past.length, 1);
  assert.equal(u1.nextStack.future.length, 1);

  // Undo again -> restores s0
  const u2 = applyHistoryUndo(u1.nextStack, u1.restored!);
  assert.equal(u2.restored?.components.length, 1);
  assert.equal(u2.nextStack.past.length, 0);
  assert.equal(u2.nextStack.future.length, 2);

  // Redo -> restores s1
  const r1 = applyHistoryRedo(u2.nextStack, u2.restored!);
  assert.equal(r1.restored?.components.length, 2);
  assert.equal(r1.restored?.wires.length, 0);
  assert.equal(r1.nextStack.past.length, 1);

  // Recording a new snapshot clears redo future
  const afterNewEdit = recordHistorySnapshot(r1.nextStack, s1);
  assert.equal(afterNewEdit.future.length, 0);
});

test('workbenchHistory caps past stack to maxDepth', () => {
  let stack = createEmptyHistoryStack();
  for (let i = 0; i < 10; i += 1) {
    stack = recordHistorySnapshot(stack, makeSnap(i, 0), 5);
  }
  assert.equal(stack.past.length, 5);
  assert.equal(stack.past[0].components.length, 5);
  assert.equal(stack.past[4].components.length, 9);
});
