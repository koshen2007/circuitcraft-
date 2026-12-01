import assert from 'node:assert/strict';
import test from 'node:test';
import { getBoardById } from '../data/boards';
import {
  buildBillOfMaterials,
  createSavedProject,
  formatBomText,
  loadSavedProjects,
  loadWorkbenchDraft,
  parseImportedProjectJson,
  persistSavedProjects,
  persistWorkbenchDraft,
} from './projectStorage';

test('buildBillOfMaterials aggregates duplicate components, includes wires, and computes totals', () => {
  const board = getBoardById('arduino-uno');
  const bom = buildBillOfMaterials(
    board,
    [
      { instanceId: 'l1', typeId: 'led-red', label: 'LED 1', x: 100, y: 100, controlValue: 0 },
      { instanceId: 'l2', typeId: 'led-red', label: 'LED 2', x: 200, y: 100, controlValue: 0 },
      { instanceId: 'r1', typeId: 'breadboard-rail', label: 'Bus Strip', x: 300, y: 100, controlValue: 0 },
    ],
    [
      { id: 'w1', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'r1', pinId: 'P1' }, color: '#DC2626' },
      { id: 'w2', from: { nodeId: 'r1', pinId: 'P2' }, to: { nodeId: 'l1', pinId: 'A' }, color: '#EA580C' },
    ],
  );

  assert.equal(bom.items[0].name, board.name);
  const ledRow = bom.items.find((i) => i.name.includes('Red LED'));
  assert.equal(ledRow?.quantity, 2);
  const wireRow = bom.items.find((i) => i.category === 'Wiring');
  assert.equal(wireRow?.quantity, 2);
  assert.ok(bom.totalInr > 550);
  assert.ok(bom.totalUsd > 6);

  const text = formatBomText(board, [], []);
  assert.ok(text.includes(board.name));
  assert.ok(text.includes('Estimated Total'));
});

test('createSavedProject, persistSavedProjects, and loadSavedProjects round-trip via storage', () => {
  const memory = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memory.set(k, v);
    },
  };

  const board = getBoardById('esp32-devkit');
  const project = createSavedProject({
    name: '  Smart Lamp  ',
    board,
    components: [{ instanceId: 'b1', typeId: 'ac-bulb', label: 'Lamp', x: 320, y: 140, controlValue: 0 }],
    wires: [],
    activeGpioPins: ['D13'],
    codeLanguage: 'cpp',
    codeSnippet: 'digitalWrite(13, HIGH);',
  });

  assert.equal(project.name, 'Smart Lamp');
  assert.equal(project.boardId, 'esp32-devkit');

  persistSavedProjects([project], mockStorage);
  const loaded = loadSavedProjects(mockStorage);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].name, 'Smart Lamp');
  assert.equal(loaded[0].components.length, 1);
});

test('persistWorkbenchDraft and loadWorkbenchDraft preserve live circuit state across reloads', () => {
  const memory = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memory.set(k, v);
    },
  };

  persistWorkbenchDraft(
    {
      boardId: 'esp32-devkit',
      missionId: null,
      components: [{ instanceId: 'led1', typeId: 'led-red', label: 'Alert', x: 400, y: 120, controlValue: 0 }],
      wires: [{ id: 'w1', from: { nodeId: 'board', pinId: 'D13' }, to: { nodeId: 'led1', pinId: 'A' }, color: '#1E56C5' }],
      activeGpioPins: ['D13'],
      codeLanguage: 'Arduino C++',
      codeSnippet: 'digitalWrite(13, HIGH);',
      updatedAt: 1700000000000,
    },
    mockStorage,
  );

  const restored = loadWorkbenchDraft(mockStorage);
  assert.ok(restored);
  assert.equal(restored.boardId, 'esp32-devkit');
  assert.equal(restored.wires.length, 1);
  assert.equal(restored.components[0].label, 'Alert');

  const parsedBackup = parseImportedProjectJson(
    JSON.stringify({
      boardId: 'arduino-uno',
      boardName: 'Arduino Uno R4 WiFi',
      missionTitle: 'Restored Blink',
      components: [],
      wires: [],
      activeGpioPins: ['D13'],
    }),
  );
  assert.ok(parsedBackup);
  assert.equal(parsedBackup.name, 'Restored Blink');
  assert.equal(parseImportedProjectJson('not-json'), null);
});
