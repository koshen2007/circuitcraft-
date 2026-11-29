import test from 'node:test';
import assert from 'node:assert/strict';
import { getBoardById } from '../data/boards';
import { getComponentSpec } from '../data/components';
import { evaluateCircuit } from './circuitSimulator';
import {
  analyzeCircuitConsoleIssues,
  diffSimulationConsoleEvents,
  getSimulationConsoleLabels,
} from './simulationConsoleEngine';
import type { PlacedComponent, Wire } from '../types/hardware';

test('logs clear SHORT_CIRCUIT error with fix hint in Hinglish and English', () => {
  const uno = getBoardById('arduino-uno-r4');
  const pwrPin = uno.pins.find((p) => p.role === 'power')!;
  const gndPin = uno.pins.find((p) => p.role === 'gnd')!;
  const shortWires: Wire[] = [
    {
      id: 'w-short',
      from: { nodeId: 'board', pinId: pwrPin.id },
      to: { nodeId: 'board', pinId: gndPin.id },
      color: '#EF4444',
    },
  ];
  const sim = evaluateCircuit({
    board: uno,
    components: [],
    wires: shortWires,
    steps: [],
    isRunning: true,
    activeGpioPins: [],
  });

  assert.equal(sim.shortCircuit, true);

  const hiIssues = analyzeCircuitConsoleIssues({
    board: uno,
    components: [],
    wires: shortWires,
    simulation: sim,
    lang: 'hinglish',
    timestamp: '10:00:01',
  });
  assert.equal(hiIssues[0]?.code, 'SHORT_CIRCUIT');
  assert.equal(hiIssues[0]?.severity, 'error');
  assert.match(hiIssues[0]?.detail ?? '', /GND/i);
  assert.ok(hiIssues[0]?.hint && hiIssues[0].hint.length > 10);

  const enIssues = analyzeCircuitConsoleIssues({
    board: uno,
    components: [],
    wires: shortWires,
    simulation: sim,
    lang: 'en',
    timestamp: '10:00:01',
  });
  assert.equal(enIssues[0]?.code, 'SHORT_CIRCUIT');
  assert.match(enIssues[0]?.title ?? '', /Short Circuit/i);
  assert.match(enIssues[0]?.detail ?? '', /damage the board/i);
});

test('warns about LED_OVERCURRENT when LED is wired without a series resistor', () => {
  const uno = getBoardById('arduino-uno-r4');
  const gpioPin = uno.pins.find((p) => p.role === 'gpio' || p.role === 'pwm')!;
  const gndPin = uno.pins.find((p) => p.role === 'gnd')!;
  const ledSpec = getComponentSpec('led-red');
  const anodePin = ledSpec.pins.find((p) => p.role !== 'gnd')!;
  const cathodePin = ledSpec.pins.find((p) => p.role === 'gnd')!;

  const components: PlacedComponent[] = [
    { instanceId: 'led1', typeId: 'led-red', label: 'Alert LED', x: 300, y: 120, controlValue: 0 },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { nodeId: 'board', pinId: gpioPin.id }, to: { nodeId: 'led1', pinId: anodePin.id }, color: '#EF4444' },
    { id: 'w2', from: { nodeId: 'led1', pinId: cathodePin.id }, to: { nodeId: 'board', pinId: gndPin.id }, color: '#1E293B' },
  ];
  const sim = evaluateCircuit({
    board: uno,
    components,
    wires,
    steps: [],
    isRunning: true,
    activeGpioPins: [gpioPin.id],
  });

  const issues = analyzeCircuitConsoleIssues({
    board: uno,
    components,
    wires,
    simulation: sim,
    lang: 'en',
    timestamp: '10:01:00',
  });
  const over = issues.find((e) => e.code === 'LED_OVERCURRENT');
  assert.ok(over, 'Expected LED_OVERCURRENT warning');
  assert.equal(over.severity, 'warning');
  assert.match(over.hint ?? '', /220Ω/i);
});

test('explains missing GND pin for beginner when LED cathode is disconnected', () => {
  const uno = getBoardById('arduino-uno-r4');
  const gpioPin = uno.pins.find((p) => p.role === 'gpio' || p.role === 'pwm')!;
  const ledSpec = getComponentSpec('led-red');
  const anodePin = ledSpec.pins.find((p) => p.role !== 'gnd')!;

  const components: PlacedComponent[] = [
    { instanceId: 'led1', typeId: 'led-red', label: 'Status LED', x: 300, y: 120, controlValue: 0 },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { nodeId: 'board', pinId: gpioPin.id }, to: { nodeId: 'led1', pinId: anodePin.id }, color: '#EF4444' },
  ];
  const sim = evaluateCircuit({
    board: uno,
    components,
    wires,
    steps: [],
    isRunning: true,
    activeGpioPins: [gpioPin.id],
  });

  const issues = analyzeCircuitConsoleIssues({
    board: uno,
    components,
    wires,
    simulation: sim,
    lang: 'hinglish',
    timestamp: '10:02:00',
  });
  const missingGnd = issues.find((e) => e.code === 'MISSING_GND');
  assert.ok(missingGnd, 'Expected MISSING_GND beginner error');
  assert.equal(missingGnd.severity, 'error');
  assert.match(missingGnd.title, /Status LED/i);
  assert.match(missingGnd.hint ?? '', /GND/i);
});

test('diffs real-time component state changes when ultrasonic sensor distance crosses alert threshold', () => {
  const uno = getBoardById('arduino-uno-r4');
  const pwrPin = uno.pins.find((p) => p.role === 'power')!;
  const gndPin = uno.pins.find((p) => p.role === 'gnd')!;
  const gpios = uno.pins.filter((p) => p.role === 'gpio' || p.role === 'pwm');

  const makeComps = (distanceCm: number): PlacedComponent[] => [
    { instanceId: 'us1', typeId: 'ultrasonic', label: 'HC-SR04', x: 280, y: 80, controlValue: distanceCm },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { nodeId: 'board', pinId: pwrPin.id }, to: { nodeId: 'us1', pinId: 'VCC' }, color: '#EF4444' },
    { id: 'w2', from: { nodeId: 'board', pinId: gndPin.id }, to: { nodeId: 'us1', pinId: 'GND' }, color: '#1E293B' },
    { id: 'w3', from: { nodeId: 'board', pinId: gpios[0].id }, to: { nodeId: 'us1', pinId: 'TRIG' }, color: '#3B82F6' },
    { id: 'w4', from: { nodeId: 'board', pinId: gpios[1].id }, to: { nodeId: 'us1', pinId: 'ECHO' }, color: '#10B981' },
  ];

  const simFar = evaluateCircuit({
    board: uno,
    components: makeComps(60),
    wires,
    steps: [],
    isRunning: true,
    activeGpioPins: [gpios[0].id],
  });
  const step1 = diffSimulationConsoleEvents({
    prevSim: null,
    nextSim: simFar,
    prevIssueKeys: new Set(),
    board: uno,
    components: makeComps(60),
    wires,
    lang: 'en',
    timestamp: '10:03:00',
    seqStart: 1,
  });
  assert.ok(step1.newEntries.some((e) => e.code === 'SIM_STARTED'));

  const simNear = evaluateCircuit({
    board: uno,
    components: makeComps(15),
    wires,
    steps: [],
    isRunning: true,
    activeGpioPins: [gpios[0].id],
  });
  const step2 = diffSimulationConsoleEvents({
    prevSim: simFar,
    nextSim: simNear,
    prevIssueKeys: step1.nextIssueKeys,
    board: uno,
    components: makeComps(15),
    wires,
    lang: 'en',
    timestamp: '10:03:05',
    seqStart: 20,
  });

  const compEvent = step2.newEntries.find((e) => e.componentId === 'us1');
  assert.ok(compEvent, 'Expected live state change event for HC-SR04');
  assert.match(compEvent.title, /15/i);
});

test('flags 3.3V logic voltage advisory when ESP32 is wired to a 5V ultrasonic sensor', () => {
  const esp32 = getBoardById('esp32-devkit');
  const pwrPin = esp32.pins.find((p) => p.role === 'power')!;
  const gndPin = esp32.pins.find((p) => p.role === 'gnd')!;
  const components: PlacedComponent[] = [
    { instanceId: 'us1', typeId: 'ultrasonic', label: 'HC-SR04', x: 280, y: 80, controlValue: 20 },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { nodeId: 'board', pinId: pwrPin.id }, to: { nodeId: 'us1', pinId: 'VCC' }, color: '#EF4444' },
    { id: 'w2', from: { nodeId: 'board', pinId: gndPin.id }, to: { nodeId: 'us1', pinId: 'GND' }, color: '#1E293B' },
  ];
  const sim = evaluateCircuit({
    board: esp32,
    components,
    wires,
    steps: [],
    isRunning: true,
    activeGpioPins: [],
  });

  const issues = analyzeCircuitConsoleIssues({
    board: esp32,
    components,
    wires,
    simulation: sim,
    lang: 'en',
    timestamp: '10:04:00',
  });
  assert.ok(issues.some((e) => e.code === 'LOGIC_VOLTAGE_3V3'));
});

test('returns localized UI labels for Hinglish, English, and Hindi', () => {
  const hi = getSimulationConsoleLabels('hi');
  const en = getSimulationConsoleLabels('en');
  const hinglish = getSimulationConsoleLabels('hinglish');
  assert.equal(en.title, 'Simulation Console');
  assert.equal(hi.title, 'सिमुलेशन कंसोल');
  assert.match(hinglish.emptyStandby, /Run Simulation/i);
});
