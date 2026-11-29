import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createAssemblyState,
  createQuizState,
  getActiveQuizTargetId,
  getAssemblyProgress,
  placePartOnFootprint,
  revealQuizHint,
  selectTrayPart,
  skipQuizPart,
  submitQuizClick,
} from './boardQuizEngine';

describe('boardQuizEngine — Find the Part quiz', () => {
  it('tracks first-try accuracy and advances through all parts', () => {
    let state = createQuizState(['mcu', 'usb', 'crystal']);
    assert.equal(getActiveQuizTargetId(state), 'mcu');
    assert.equal(state.completed, false);

    // Correct on first try
    state = submitQuizClick(state, 'mcu');
    assert.equal(state.firstTryCount, 1);
    assert.equal(state.lastFeedback, 'correct');
    assert.equal(getActiveQuizTargetId(state), 'usb');

    // Wrong click then correct does not award first-try point
    state = submitQuizClick(state, 'crystal');
    assert.equal(state.lastFeedback, 'wrong');
    assert.equal(state.wrongClicksOnCurrent, 1);
    state = submitQuizClick(state, 'usb');
    assert.equal(state.firstTryCount, 1);
    assert.equal(getActiveQuizTargetId(state), 'crystal');

    // Hint used then correct does not award first-try point
    state = revealQuizHint(state);
    assert.equal(state.hintVisible, true);
    state = submitQuizClick(state, 'crystal');
    assert.equal(state.completed, true);
    assert.equal(state.firstTryCount, 1);
    assert.equal(getActiveQuizTargetId(state), null);
  });

  it('supports skipping a part cleanly', () => {
    let state = createQuizState(['p1', 'p2']);
    state = skipQuizPart(state);
    assert.equal(getActiveQuizTargetId(state), 'p2');
    state = skipQuizPart(state);
    assert.equal(state.completed, true);
  });
});

describe('boardQuizEngine — Assemble it teardown & reassembly', () => {
  it('validates matching footprints, records mistakes, and auto-advances selection', () => {
    let state = createAssemblyState(['mcu', 'usb', 'cap']);
    assert.equal(state.selectedTrayPartId, 'mcu');
    assert.deepEqual(getAssemblyProgress(state), { placed: 0, total: 3, percent: 0 });

    // Wrong footprint increments mistakes
    state = placePartOnFootprint(state, 'usb');
    assert.equal(state.mistakes, 1);
    assert.equal(state.wrongFootprintId, 'usb');
    assert.equal(state.placedPartIds.length, 0);

    // Switch tray selection and place correctly
    state = selectTrayPart(state, 'usb');
    state = placePartOnFootprint(state, 'usb');
    assert.deepEqual(state.placedPartIds, ['usb']);
    assert.equal(state.selectedTrayPartId, 'mcu');
    assert.equal(state.wrongFootprintId, null);

    // Place remaining parts
    state = placePartOnFootprint(state, 'mcu');
    state = placePartOnFootprint(state, 'cap');
    assert.equal(state.completed, true);
    assert.deepEqual(getAssemblyProgress(state), { placed: 3, total: 3, percent: 100 });
  });
});
