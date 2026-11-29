import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_BOARDS } from '../data/boards';
import type { CodeTimelineFrame, PlacedComponent, Wire } from '../types/hardware';
import {
  advanceTimelineClock,
  applyTimelineFramePins,
  arePinListsEqual,
  buildWirePath,
  computePinPositionMap,
  computeRenderedWires,
  createTimelineClock,
  EMPTY_STRING_ARRAY,
  haveElectricalComponentPropsChanged,
} from './workbenchScheduler';

test('EMPTY_STRING_ARRAY is frozen and empty', () => {
  assert.equal(EMPTY_STRING_ARRAY.length, 0);
  assert.equal(Object.isFrozen(EMPTY_STRING_ARRAY), true);
});

test('buildWirePath produces valid SVG paths for straight, orthogonal, and curved styles', () => {
  assert.equal(buildWirePath(10, 20, 110, 80, 0, 'straight'), 'M 10 20 L 110 80');
  assert.equal(
    buildWirePath(10, 20, 110, 80, 2, 'orthogonal'),
    'M 10 20 L 60 20 L 60 80 L 110 80',
  );
  const curved = buildWirePath(10, 20, 210, 20, 1, 'curved');
  assert.ok(curved.startsWith('M 10 20 C '));
  assert.ok(curved.endsWith('210 20'));
});

test('computePinPositionMap and computeRenderedWires track component rotation accurately', () => {
  const board = BUILTIN_BOARDS[0];
  const compA: PlacedComponent = {
    instanceId: 'led1',
    typeId: 'led-red',
    label: 'LED 1',
    x: 400,
    y: 120,
    rotation: 0,
    controlValue: 0,
  };
  const compB: PlacedComponent = { ...compA, rotation: 90 };

  const map0 = computePinPositionMap(board, [compA], 44, 42);
  const map90 = computePinPositionMap(board, [compB], 44, 42);

  const pin0 = map0.get('led1:A');
  const pin90 = map90.get('led1:A');
  assert.ok(pin0 && pin90);
  assert.notDeepEqual(pin0, pin90);

  const firstPin = board.pins[0];
  const wires: Wire[] = [
    {
      id: 'w1',
      from: { nodeId: 'board', pinId: firstPin.id },
      to: { nodeId: 'led1', pinId: 'A' },
      color: '#1E56C5',
    },
    {
      id: 'w-missing',
      from: { nodeId: 'board', pinId: 'NON_EXISTENT' },
      to: { nodeId: 'led1', pinId: 'A' },
      color: '#475569',
    },
  ];

  const rendered = computeRenderedWires(wires, map90, 'curved');
  assert.equal(rendered.length, 1);
  assert.equal(rendered[0].wire.id, 'w1');
  assert.equal(rendered[0].x2, pin90.x);
  assert.equal(rendered[0].y2, pin90.y);
});

test('haveElectricalComponentPropsChanged ignores layout-only drag/rotate updates', () => {
  const initial: PlacedComponent[] = [
    { instanceId: 'r1', typeId: 'resistor-220', label: 'R1', x: 350, y: 120, rotation: 0, controlValue: 0 },
    { instanceId: 'btn1', typeId: 'buzzer', label: 'BTN', x: 500, y: 140, rotation: 0, controlValue: 0 },
  ];

  // Dragging & rotating should NOT trigger electrical re-evaluation
  const draggedAndRotated: PlacedComponent[] = [
    { ...initial[0], x: 420, y: 195, rotation: 90 },
    { ...initial[1], x: 580, y: 210, rotation: 180, label: 'Start Button' },
  ];
  assert.equal(haveElectricalComponentPropsChanged(initial, draggedAndRotated), false);

  // Toggling button controlValue MUST trigger electrical re-evaluation
  const pressed: PlacedComponent[] = [
    initial[0],
    { ...initial[1], controlValue: 1 },
  ];
  assert.equal(haveElectricalComponentPropsChanged(initial, pressed), true);

  // Adding or removing a component MUST trigger electrical re-evaluation
  assert.equal(haveElectricalComponentPropsChanged(initial, [initial[0]]), true);
});

test('arePinListsEqual and applyTimelineFramePins preserve reference when pin set is unchanged', () => {
  assert.equal(arePinListsEqual(['D13', 'D2'], ['D2', 'D13']), true);
  assert.equal(arePinListsEqual(['D13'], ['D12']), false);

  const prev = ['D13', 'D7'];
  const sameResult = applyTimelineFramePins(prev, { highPins: ['D13'], lowPins: ['D4'] });
  assert.equal(sameResult, prev);

  const changedResult = applyTimelineFramePins(prev, { highPins: ['D9'], lowPins: ['D7'] });
  assert.notEqual(changedResult, prev);
  assert.equal(arePinListsEqual(changedResult, ['D13', 'D9']), true);
});

test('advanceTimelineClock paces frames smoothly at 60fps without drift and clamps huge dt spikes', () => {
  const timeline: CodeTimelineFrame[] = [
    { highPins: ['D13'], lowPins: [], pwmValues: {}, delayMs: 100, label: 'LED ON' },
    { highPins: [], lowPins: ['D13'], pwmValues: {}, delayMs: 100, label: 'LED OFF' },
  ];

  let clock = createTimelineClock();

  // First rAF tick immediately activates frame 0
  const initStep = advanceTimelineClock(clock, 0, timeline);
  assert.equal(initStep.changed, true);
  assert.equal(initStep.activeFrame?.highPins[0], 'D13');
  clock = initStep.nextState;

  // 5 frames at 60fps (~16.67ms each = 83.35ms) -> still on frame 0
  for (let i = 0; i < 5; i += 1) {
    const tick = advanceTimelineClock(clock, 16.67, timeline);
    assert.equal(tick.changed, false);
    assert.equal(tick.activeFrame, null);
    clock = tick.nextState;
  }

  // 6th frame crosses 100ms threshold -> switches cleanly to frame 1 with ~0.02ms remainder preserved
  const flip1 = advanceTimelineClock(clock, 16.67, timeline);
  assert.equal(flip1.changed, true);
  assert.equal(flip1.nextState.frameIndex, 1);
  assert.equal(flip1.activeFrame?.lowPins[0], 'D13');
  assert.ok(flip1.nextState.elapsedMs < 1);
  clock = flip1.nextState;

  // Simulate browser tab blur producing a huge 5000ms delta -> clamped to 100ms (single clean flip, no storm)
  const clamped = advanceTimelineClock(clock, 5000, timeline);
  assert.equal(clamped.changed, true);
  assert.equal(clamped.nextState.frameIndex, 0);
  assert.ok(clamped.nextState.elapsedMs < 1);
});
