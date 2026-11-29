import test from 'node:test';
import assert from 'node:assert/strict';
import { getBoardById } from '../data/boards';
import { BUILTIN_MISSIONS } from '../data/missions';
import { evaluateCircuit } from './circuitSimulator';
import { analyzeBreadboardPowerRails, assignRailSockets } from './powerRailsAnalyzer';
import type { PlacedComponent, Wire } from '../types/hardware';

test('analyzes 5V and GND rail connectivity for Arduino Uno Ultrasonic Alarm mission', () => {
  const uno = getBoardById('arduino-uno');
  const mission = BUILTIN_MISSIONS.find((m) => m.boardId === 'arduino-uno');
  assert.ok(mission, 'Expected Arduino Uno starter mission');

  const simulation = evaluateCircuit({
    board: uno,
    components: mission.components,
    wires: mission.targetWires,
    isRunning: true,
    activeGpioPins: mission.activeGpioPins,
    steps: mission.steps,
  });

  const report = analyzeBreadboardPowerRails({
    board: uno,
    components: mission.components,
    wires: mission.targetWires,
    simulation,
  });

  assert.equal(report.v5Rail.label, '+5V');
  assert.equal(report.v5Rail.isEnergized, true);
  assert.equal(report.v5Rail.isShorted, false);
  assert.equal(report.gndRail.label, 'GND');
  assert.equal(report.gndRail.isEnergized, true);
  assert.ok(report.v5Rail.connectedNodes.some((n) => n.pinId === 'VCC'));
  assert.ok(report.gndRail.connectedComponentIds.length >= 2);
  assert.equal(report.hasAnyConnections, true);
});

test('propagates 5V and GND connectivity through a breadboard-rail 5-hole copper bus strip', () => {
  const uno = getBoardById('arduino-uno');
  const components: PlacedComponent[] = [
    { instanceId: 'bb_5v', typeId: 'breadboard-rail', label: '5V Strip', x: 340, y: 120, controlValue: 0 },
    { instanceId: 'bb_gnd', typeId: 'breadboard-rail', label: 'GND Strip', x: 340, y: 240, controlValue: 0 },
    { instanceId: 'us1', typeId: 'ultrasonic', label: 'HC-SR04', x: 520, y: 120, controlValue: 18 },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'bb_5v', pinId: 'P1' }, color: '#DC2626' },
    { id: 'w2', from: { nodeId: 'bb_5v', pinId: 'P4' }, to: { nodeId: 'us1', pinId: 'VCC' }, color: '#DC2626' },
    { id: 'w3', from: { nodeId: 'board', pinId: 'GND1' }, to: { nodeId: 'bb_gnd', pinId: 'P1' }, color: '#1E293B' },
    { id: 'w4', from: { nodeId: 'bb_gnd', pinId: 'P5' }, to: { nodeId: 'us1', pinId: 'GND' }, color: '#1E293B' },
  ];

  const simulation = evaluateCircuit({
    board: uno,
    components,
    wires,
    isRunning: true,
    activeGpioPins: [],
  });

  const report = analyzeBreadboardPowerRails({
    board: uno,
    components,
    wires,
    simulation,
  });

  assert.deepEqual(report.v5Rail.connectedComponentIds, ['us1']);
  assert.deepEqual(report.gndRail.connectedComponentIds, ['us1']);
  assert.equal(report.v5Rail.connectedNodes[0].pinId, 'VCC');
  assert.equal(report.gndRail.connectedNodes[0].pinId, 'GND');
});

test('marks both 5V and GND rails as shorted when directly shorted together', () => {
  const uno = getBoardById('arduino-uno');
  const components: PlacedComponent[] = [
    { instanceId: 'led1', typeId: 'led-red', label: 'Red LED', x: 500, y: 140, controlValue: 0 },
  ];
  const wires: Wire[] = [
    { id: 'short1', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#DC2626' },
  ];

  const simulation = evaluateCircuit({
    board: uno,
    components,
    wires,
    isRunning: true,
    activeGpioPins: [],
  });

  const report = analyzeBreadboardPowerRails({
    board: uno,
    components,
    wires,
    simulation,
  });

  assert.equal(report.v5Rail.isShorted, true);
  assert.equal(report.gndRail.isShorted, true);
  assert.equal(report.v5Rail.isEnergized, false);
  assert.equal(report.gndRail.isEnergized, false);
});

test('returns empty rail connections cleanly when no wires are placed', () => {
  const uno = getBoardById('arduino-uno');
  const components: PlacedComponent[] = [
    { instanceId: 'led1', typeId: 'led-red', label: 'Alert LED', x: 520, y: 140, controlValue: 0 },
  ];
  const simulation = evaluateCircuit({
    board: uno,
    components,
    wires: [],
    isRunning: false,
    activeGpioPins: [],
  });

  const report = analyzeBreadboardPowerRails({
    board: uno,
    components,
    wires: [],
    simulation,
  });

  assert.equal(report.hasAnyConnections, false);
  assert.equal(report.v5Rail.connectedNodes.length, 0);
  assert.equal(report.gndRail.connectedNodes.length, 0);
  assert.equal(report.v5Rail.isEnergized, false);
});

test('assignRailSockets maps component pins to distinct closest breadboard tie-points without collisions', () => {
  const sockets = [360, 380, 400, 420, 440, 480, 500, 520, 540, 560];
  // Two pins at identical X coordinate must still receive distinct adjacent sockets
  const assigned = assignRailSockets([505, 505, 382], sockets);
  assert.equal(assigned.length, 3);
  assert.equal(new Set(assigned).size, 3);
  assert.equal(assigned[2], 1); // 382 -> socket 380 (index 1)
});
