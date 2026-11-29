import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_BOARDS } from '../data/boards';
import { COMPONENT_CATALOG } from '../data/components';
import { BUILTIN_MISSIONS } from '../data/missions';
import { searchBoards, searchComponents } from './boardSearch';
import { evaluateCircuit } from './circuitSimulator';

test('fuzzy board search matches misspellings like audrino and rasberry', () => {
  const arduinoMatches = searchBoards(BUILTIN_BOARDS, 'audrino');
  assert.ok(arduinoMatches.length >= 1, 'should find Arduino boards for typo "audrino"');
  assert.ok(arduinoMatches[0].name.toLowerCase().includes('arduino'));

  const rpiMatches = searchBoards(BUILTIN_BOARDS, 'rasberry');
  assert.ok(rpiMatches.length >= 1, 'should find Raspberry Pi boards for typo "rasberry"');

  const moboMatches = searchBoards(BUILTIN_BOARDS, 'motherboard');
  assert.equal(moboMatches[0].id, 'pc-atx-motherboard');
});

test('component search locates NPN transistor and resistors', () => {
  const transistorMatches = searchComponents(COMPONENT_CATALOG, 'transister');
  assert.ok(transistorMatches.some((c) => c.typeId === 'transistor-npn'));
});

test('ESP32 NPN Transistor DC motor mission powers motor safely when wired', () => {
  const mission = BUILTIN_MISSIONS[0];
  const board = BUILTIN_BOARDS.find((b) => b.id === mission.boardId)!;

  const result = evaluateCircuit({
    board,
    components: mission.components,
    wires: mission.targetWires,
    isRunning: true,
    activeGpioPins: mission.activeGpioPins,
    steps: mission.steps,
  });

  assert.equal(result.shortCircuit, false);
  assert.equal(result.allStepsCompleted, true);
  assert.equal(result.componentStates['q_npn'].active, true);
  assert.equal(result.componentStates['m_dc'].active, true);
  assert.equal(result.componentStates['m_dc'].overcurrent, false);
  assert.ok(result.diagnostics.some((d) => d.severity === 'ok'));
});

test('ESP32 NPN Transistor shuts motor OFF when GPIO D13 is LOW', () => {
  const mission = BUILTIN_MISSIONS[0];
  const board = BUILTIN_BOARDS.find((b) => b.id === mission.boardId)!;

  const result = evaluateCircuit({
    board,
    components: mission.components,
    wires: mission.targetWires,
    isRunning: true,
    activeGpioPins: [], // D13 is LOW
    steps: mission.steps,
  });

  assert.equal(result.componentStates['q_npn'].active, false);
  assert.equal(result.componentStates['m_dc'].active, false);
});

test('detects LED overcurrent warning when wired without a 220 ohm resistor', () => {
  const board = BUILTIN_BOARDS.find((b) => b.id === 'esp32-devkit')!;
  const result = evaluateCircuit({
    board,
    components: [
      { instanceId: 'led1', typeId: 'led-red', label: 'Red LED', x: 400, y: 150, controlValue: 0 },
    ],
    wires: [
      { id: 'w1', from: { nodeId: 'board', pinId: 'D2' }, to: { nodeId: 'led1', pinId: 'A' }, color: '#DC2626' },
      { id: 'w2', from: { nodeId: 'led1', pinId: 'K' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
    ],
    isRunning: true,
    activeGpioPins: ['D2'],
  });

  assert.equal(result.componentStates['led1'].active, true);
  assert.equal(result.componentStates['led1'].overcurrent, true);
  assert.ok(result.diagnostics.some((d) => d.code === 'LED_OVERCURRENT'));
});

test('detects short circuit when 5V is connected directly to GND', () => {
  const board = BUILTIN_BOARDS.find((b) => b.id === 'arduino-uno')!;
  const result = evaluateCircuit({
    board,
    components: [],
    wires: [
      { id: 'w_short', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#DC2626' },
    ],
    isRunning: true,
    activeGpioPins: [],
  });

  assert.equal(result.shortCircuit, true);
  assert.ok(result.diagnostics.some((d) => d.code === 'SHORT_CIRCUIT'));
});

test('ultrasonic distance alarm triggers buzzer only when distance < 25 cm', () => {
  const mission = BUILTIN_MISSIONS.find((m) => m.id === 'mission-arduino-ultrasonic-alarm')!;
  const board = BUILTIN_BOARDS.find((b) => b.id === mission.boardId)!;

  const nearResult = evaluateCircuit({
    board,
    components: mission.components.map((c) => (c.instanceId === 'us1' ? { ...c, controlValue: 15 } : c)),
    wires: mission.targetWires,
    isRunning: true,
    activeGpioPins: mission.activeGpioPins,
  });
  assert.equal(nearResult.componentStates['buz1'].active, true);

  const farResult = evaluateCircuit({
    board,
    components: mission.components.map((c) => (c.instanceId === 'us1' ? { ...c, controlValue: 60 } : c)),
    wires: mission.targetWires,
    isRunning: true,
    activeGpioPins: mission.activeGpioPins,
  });
  assert.equal(farResult.componentStates['buz1'].active, false);
});

test('Drone 30A ESC + 3S LiPo + BLDC motor spins when wired and armed with throttle > 0', () => {
  const mission = BUILTIN_MISSIONS.find((m) => m.id === 'mission-esp32-quadcopter-drone')!;
  const board = BUILTIN_BOARDS.find((b) => b.id === mission.boardId)!;

  const result = evaluateCircuit({
    board,
    components: mission.components,
    wires: mission.targetWires,
    isRunning: true,
    activeGpioPins: mission.activeGpioPins,
    steps: mission.steps,
  });

  assert.equal(result.shortCircuit, false);
  assert.equal(result.allStepsCompleted, true);
  assert.equal(result.componentStates['bat_lipo'].active, true);
  assert.equal(result.componentStates['esc1'].active, true);
  assert.equal(result.componentStates['bldc1'].active, true);
  assert.ok((result.componentStates['bldc1'].outputValue ?? 0) > 10000);
});

test('RC Car L298N driver spins TT Gear Wheel when 4xAA battery and RF receiver are active', () => {
  const mission = BUILTIN_MISSIONS.find((m) => m.id === 'mission-rc-car-l298n')!;
  const board = BUILTIN_BOARDS.find((b) => b.id === mission.boardId)!;

  const onRes = evaluateCircuit({
    board,
    components: mission.components,
    wires: mission.targetWires,
    isRunning: true,
    activeGpioPins: mission.activeGpioPins,
    steps: mission.steps,
  });
  assert.equal(onRes.allStepsCompleted, true);
  assert.equal(onRes.componentStates['l298'].active, true);
  assert.equal(onRes.componentStates['wheel1'].active, true);

  // Turning RF remote OFF stops the RC car drive
  const offRes = evaluateCircuit({
    board,
    components: mission.components.map((c) => (c.instanceId === 'rc_rx' ? { ...c, controlValue: 0 } : c)),
    wires: mission.targetWires,
    isRunning: true,
    activeGpioPins: mission.activeGpioPins,
  });
  assert.equal(offRes.componentStates['wheel1'].active, false);
});

test('Smart Cooling Fan uses 9V battery + TIP122 Darlington + DHT11 temperature threshold', () => {
  const mission = BUILTIN_MISSIONS.find((m) => m.id === 'mission-smart-cooling-fan')!;
  const board = BUILTIN_BOARDS.find((b) => b.id === mission.boardId)!;

  const hotRes = evaluateCircuit({
    board,
    components: mission.components.map((c) => (c.instanceId === 'dht_fan' ? { ...c, controlValue: 38 } : c)),
    wires: mission.targetWires,
    isRunning: true,
    activeGpioPins: mission.activeGpioPins,
    steps: mission.steps,
  });
  assert.equal(hotRes.allStepsCompleted, true);
  assert.equal(hotRes.componentStates['q_tip'].active, true);
  assert.equal(hotRes.componentStates['fan1'].active, true);

  const coolRes = evaluateCircuit({
    board,
    components: mission.components.map((c) => (c.instanceId === 'dht_fan' ? { ...c, controlValue: 22 } : c)),
    wires: mission.targetWires,
    isRunning: true,
    activeGpioPins: mission.activeGpioPins,
  });
  assert.equal(coolRes.componentStates['fan1'].active, false);
});

test('PNP high-side transistor turns ON when Base is pulled LOW and Emitter is on +V', () => {
  const board = BUILTIN_BOARDS.find((b) => b.id === 'arduino-uno')!;
  const res = evaluateCircuit({
    board,
    components: [
      { instanceId: 'q_pnp', typeId: 'transistor-pnp', label: 'PNP BC557', x: 300, y: 120, controlValue: 0 },
      { instanceId: 'r1', typeId: 'resistor-220', label: '220Ω', x: 420, y: 120, controlValue: 0 },
      { instanceId: 'led1', typeId: 'led-green', label: 'Green LED', x: 540, y: 120, controlValue: 0 },
    ],
    wires: [
      { id: 'w1', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'q_pnp', pinId: 'E' }, color: '#DC2626' },
      { id: 'w2', from: { nodeId: 'board', pinId: 'D7' }, to: { nodeId: 'q_pnp', pinId: 'B' }, color: '#2563EB' },
      { id: 'w3', from: { nodeId: 'q_pnp', pinId: 'C' }, to: { nodeId: 'r1', pinId: 'T1' }, color: '#16A34A' },
      { id: 'w4', from: { nodeId: 'r1', pinId: 'T2' }, to: { nodeId: 'led1', pinId: 'A' }, color: '#16A34A' },
      { id: 'w5', from: { nodeId: 'led1', pinId: 'K' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
    ],
    isRunning: true,
    activeGpioPins: [], // D7 is LOW -> PNP conducts!
  });
  assert.equal(res.componentStates['q_pnp'].active, true);
  assert.equal(res.componentStates['led1'].active, true);
});

test('5-Pin Breadboard Bus Strip distributes 5V across P1..P5 to power multiple loads', () => {
  const board = BUILTIN_BOARDS.find((b) => b.id === 'arduino-uno')!;
  const res = evaluateCircuit({
    board,
    components: [
      { instanceId: 'rail1', typeId: 'breadboard-rail', label: 'Bus Strip', x: 260, y: 120, controlValue: 0 },
      { instanceId: 'r1', typeId: 'resistor-220', label: '220Ω A', x: 400, y: 100, controlValue: 0 },
      { instanceId: 'led1', typeId: 'led-red', label: 'LED A', x: 520, y: 100, controlValue: 0 },
      { instanceId: 'bulb1', typeId: 'ac-bulb', label: 'Lamp Bulb', x: 520, y: 220, controlValue: 0 },
    ],
    wires: [
      { id: 'w1', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'rail1', pinId: 'P1' }, color: '#DC2626' },
      { id: 'w2', from: { nodeId: 'rail1', pinId: 'P2' }, to: { nodeId: 'r1', pinId: 'T1' }, color: '#EA580C' },
      { id: 'w3', from: { nodeId: 'r1', pinId: 'T2' }, to: { nodeId: 'led1', pinId: 'A' }, color: '#EA580C' },
      { id: 'w4', from: { nodeId: 'led1', pinId: 'K' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
      { id: 'w5', from: { nodeId: 'rail1', pinId: 'P4' }, to: { nodeId: 'bulb1', pinId: 'L' }, color: '#D97706' },
      { id: 'w6', from: { nodeId: 'bulb1', pinId: 'N' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
    ],
    isRunning: true,
    activeGpioPins: [],
  });

  assert.equal(res.shortCircuit, false);
  assert.equal(res.componentStates['rail1'].active, true);
  assert.equal(res.componentStates['led1'].active, true);
  assert.equal(res.componentStates['bulb1'].active, true);
});

test('16x2 I2C LCD and 7-Segment LED digit render active readouts when powered', () => {
  const board = BUILTIN_BOARDS.find((b) => b.id === 'arduino-uno')!;
  const res = evaluateCircuit({
    board,
    components: [
      { instanceId: 'lcd1', typeId: 'lcd-16x2', label: '16x2 LCD', x: 300, y: 100, controlValue: 0 },
      { instanceId: 'seg1', typeId: 'seven-segment', label: '7-Seg', x: 500, y: 100, controlValue: 8 },
    ],
    wires: [
      { id: 'w1', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'lcd1', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'w2', from: { nodeId: 'board', pinId: 'GND1' }, to: { nodeId: 'lcd1', pinId: 'GND' }, color: '#1E293B' },
      { id: 'w3', from: { nodeId: 'board', pinId: 'A4' }, to: { nodeId: 'lcd1', pinId: 'SDA' }, color: '#0284C7' },
      { id: 'w4', from: { nodeId: 'board', pinId: 'A5' }, to: { nodeId: 'lcd1', pinId: 'SCL' }, color: '#7C3AED' },
      { id: 'w5', from: { nodeId: 'board', pinId: 'D13' }, to: { nodeId: 'seg1', pinId: 'VCC' }, color: '#16A34A' },
      { id: 'w6', from: { nodeId: 'seg1', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
    ],
    isRunning: true,
    activeGpioPins: ['D13'],
  });

  assert.equal(res.componentStates['lcd1'].active, true);
  assert.ok(res.componentStates['lcd1'].displayText?.includes('OK'));
  assert.equal(res.componentStates['seg1'].active, true);
  assert.equal(res.componentStates['seg1'].outputValue, 8);
});


