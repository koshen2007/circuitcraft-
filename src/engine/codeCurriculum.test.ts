import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_BOARDS } from '../data/boards';
import { BUILTIN_MISSIONS } from '../data/missions';
import { getBoardTeardownHotspots } from '../data/teardownData';
import { evaluateCircuit } from './circuitSimulator';
import {
  BEGINNER_CODE_DICTIONARY,
  BEGINNER_CODE_LESSONS,
  VISUAL_RECIPE_PRESETS,
  compileVisualBlocksToCode,
  explainCodeLine,
} from './codeCurriculum';
import { runHardwareCode } from './codeRunner';
import type { CodeLangId } from '../types/hardware';

test('compileVisualBlocksToCode produces runnable C, C++, and Python code for all recipes', () => {
  const langs: CodeLangId[] = ['c', 'cpp', 'python'];
  const testBoard = BUILTIN_BOARDS[0];
  for (const recipe of VISUAL_RECIPE_PRESETS) {
    for (const lang of langs) {
      const code = compileVisualBlocksToCode(recipe.blocks, lang);
      assert.ok(code.trim().length > 10, `${recipe.id} (${lang}) should generate non-empty code`);
      const exec = runHardwareCode(lang, code, testBoard);
      assert.equal(exec.success, true, `${recipe.id} (${lang}) should execute cleanly without syntax errors`);
      assert.equal(exec.errors.length, 0, `${recipe.id} (${lang}) should have zero runtime errors`);
    }
  }
});

test('all beginner interactive lessons have valid choices and runnable starter code across C, C++, Python', () => {
  assert.ok(BEGINNER_CODE_LESSONS.length >= 4);
  const langs: CodeLangId[] = ['c', 'cpp', 'python'];
  const testBoard = BUILTIN_BOARDS[0];
  for (const lesson of BEGINNER_CODE_LESSONS) {
    for (const lang of langs) {
      assert.ok(
        lesson.choices[lang].includes(lesson.correctAnswer[lang]),
        `${lesson.id} (${lang}) correctAnswer must be present in choices`,
      );
      assert.ok(
        lesson.template[lang].includes('___'),
        `${lesson.id} (${lang}) template must contain ___ placeholder`,
      );
      const exec = runHardwareCode(lang, lesson.runnableCode[lang], testBoard);
      assert.equal(exec.success, true, `${lesson.id} (${lang}) runnableCode should run cleanly`);
      assert.equal(exec.errors.length, 0);
    }
  }
});

test('explainCodeLine returns distinct Hinglish and English beginner explanations for core constructs', () => {
  const samples = [
    'int main() {',
    'digitalWrite(13, HIGH);',
    'delay(600);',
    'if (temp > 30) {',
    'printf("READY\\n");',
    'while (1) {',
    'analogWrite(9, 200);',
  ];
  for (const line of samples) {
    const hi = explainCodeLine(line, 'hinglish');
    const en = explainCodeLine(line, 'en');
    assert.ok(hi.length > 15, `Hinglish explanation for ${line} should be informative`);
    assert.ok(en.length > 15, `English explanation for ${line} should be informative`);
    assert.notEqual(hi, en, `Hinglish and English explanations for ${line} should differ`);
  }
  assert.ok(!explainCodeLine('int main() {', 'hinglish').toLowerCase().includes('variable'));
  assert.ok(BEGINNER_CODE_DICTIONARY.length >= 6);
});

test('getBoardTeardownHotspots covers all 15 built-in boards with valid coordinates and layers', () => {
  assert.ok(BUILTIN_BOARDS.length >= 15, 'Should have at least 15 built-in boards including AI/Camera/Gaming');
  const validLayers = new Set(['shield', 'silicon', 'traces', 'base']);

  for (const board of BUILTIN_BOARDS) {
    const spots = getBoardTeardownHotspots(board);
    assert.ok(spots.length >= 4, `${board.id} should have at least 4 teardown hotspots`);
    for (const spot of spots) {
      assert.ok(validLayers.has(spot.layer), `Invalid layer ${spot.layer} on ${board.id}`);
      assert.ok(spot.xPct >= 0 && spot.xPct <= 100);
      assert.ok(spot.yPct >= 0 && spot.yPct <= 100);
      assert.ok(spot.whatIsIt.hinglish.length > 10);
      assert.ok(spot.whatIsIt.en.length > 10);
    }
  }
});

test('all 10 built-in real-world projects evaluate without short circuits and complete all steps when wired', () => {
  assert.ok(BUILTIN_MISSIONS.length >= 10, 'Should include at least 10 built-in projects');
  for (const mission of BUILTIN_MISSIONS) {
    const board = BUILTIN_BOARDS.find((b) => b.id === mission.boardId);
    assert.ok(board, `Board ${mission.boardId} missing for mission ${mission.id}`);
    const result = evaluateCircuit({
      board,
      components: mission.components,
      wires: mission.targetWires,
      isRunning: true,
      activeGpioPins: mission.activeGpioPins,
      steps: mission.steps,
    });
    assert.equal(result.shortCircuit, false, `Mission ${mission.id} should not short-circuit`);
    assert.equal(result.allStepsCompleted, true, `Mission ${mission.id} should complete all wiring steps`);
  }
});
