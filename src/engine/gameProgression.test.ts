import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_BOARDS } from '../data/boards';
import { BUILTIN_MISSIONS } from '../data/missions';
import {
  BOARD_FAMILY_FILTERS,
  MASTERY_TIERS,
  computePlayerRank,
  filterCampaignLevels,
  getBoardFamilyKey,
  getMissionMasteryTier,
  getMissionSkills,
} from './gameProgression';
import type { BoardFamilyFilter, MasteryTier } from '../types/hardware';

test('campaign has >= 16 missions spanning all 4 mastery tiers and all 5 board families', () => {
  assert.ok(BUILTIN_MISSIONS.length >= 16, `Expected at least 16 missions, got ${BUILTIN_MISSIONS.length}`);

  const tiers: MasteryTier[] = ['super-beginner', 'builder', 'pro', 'master'];
  for (const tier of tiers) {
    const levels = filterCampaignLevels(BUILTIN_MISSIONS, 'all', tier);
    assert.ok(levels.length >= 2, `Tier ${tier} should have at least 2 levels, got ${levels.length}`);
  }

  const families: Exclude<BoardFamilyFilter, 'all'>[] = ['esp', 'arduino', 'raspberry', 'stm32', 'ai-pc'];
  for (const family of families) {
    const levels = filterCampaignLevels(BUILTIN_MISSIONS, family, 'all');
    assert.ok(levels.length >= 1, `Board family ${family} should have at least 1 campaign level`);
  }

  assert.equal(MASTERY_TIERS.length, 4);
  assert.equal(BOARD_FAMILY_FILTERS.length, 6);
});

test('every mission resolves to a valid board, family, mastery tier, and hardware + coding skill badge', () => {
  for (const mission of BUILTIN_MISSIONS) {
    const board = BUILTIN_BOARDS.find((b) => b.id === mission.boardId);
    assert.ok(board, `Mission ${mission.id} references unknown board ${mission.boardId}`);

    const family = getBoardFamilyKey(mission.boardId);
    assert.ok(['esp', 'arduino', 'raspberry', 'stm32', 'ai-pc'].includes(family));

    const tier = getMissionMasteryTier(mission);
    assert.ok(['super-beginner', 'builder', 'pro', 'master'].includes(tier));

    const skills = getMissionSkills(mission);
    assert.ok(skills.hardware.trim().length >= 3, `Mission ${mission.id} missing hardware skill`);
    assert.ok(skills.coding.trim().length >= 2, `Mission ${mission.id} missing coding skill`);
  }
});

test('filterCampaignLevels sorts missions by mastery tier then level ascending', () => {
  const all = filterCampaignLevels(BUILTIN_MISSIONS, 'all', 'all');
  assert.equal(all.length, BUILTIN_MISSIONS.length);

  const tierOrder: Record<MasteryTier, number> = {
    'super-beginner': 0,
    builder: 1,
    pro: 2,
    master: 3,
  };
  for (let i = 1; i < all.length; i++) {
    const prevTier = tierOrder[getMissionMasteryTier(all[i - 1])];
    const currTier = tierOrder[getMissionMasteryTier(all[i])];
    assert.ok(currTier >= prevTier, 'Missions should be ordered by ascending mastery tier');
    if (currTier === prevTier) {
      assert.ok(all[i].level >= all[i - 1].level, 'Missions within the same tier should sort by level ascending');
    }
  }
});

test('computePlayerRank progresses cleanly across all 4 rank brackets', () => {
  const r1 = computePlayerRank(0);
  assert.equal(r1.levelNum, 1);
  assert.equal(r1.progressPct, 0);

  const r2 = computePlayerRank(350);
  assert.equal(r2.levelNum, 2);
  assert.ok(r2.progressPct > 0 && r2.progressPct < 100);

  const r3 = computePlayerRank(900);
  assert.equal(r3.levelNum, 3);
  assert.ok(r3.progressPct > 0 && r3.progressPct < 100);

  const r4 = computePlayerRank(1600);
  assert.equal(r4.levelNum, 4);
  assert.equal(r4.progressPct, 100);
});

test('modernized current-generation board specs replace legacy names while preserving stable board IDs', () => {
  const uno = BUILTIN_BOARDS.find((b) => b.id === 'arduino-uno');
  const rpi = BUILTIN_BOARDS.find((b) => b.id === 'raspberry-pi-4');
  const pico = BUILTIN_BOARDS.find((b) => b.id === 'raspberry-pi-pico');
  const stm32 = BUILTIN_BOARDS.find((b) => b.id === 'stm32-bluepill');

  assert.ok(uno && uno.name.includes('Uno R4'));
  assert.ok(rpi && rpi.name.includes('Raspberry Pi 5'));
  assert.ok(pico && pico.name.includes('Pico 2 W'));
  assert.ok(stm32 && stm32.name.includes('STM32F4'));
});
