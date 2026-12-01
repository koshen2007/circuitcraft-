import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLOUD_LIMITS,
  mergeSavedProjects,
  mergeUserCloudProgress,
  sanitizeFirestoreId,
  sanitizeSavedProjectPayload,
  sanitizeUserProfilePayload,
} from './cloudSync';
import type { SavedCircuitProject } from '../types/hardware';

test('sanitizeFirestoreId strips unsafe characters and enforces max 128 chars', () => {
  const clean = sanitizeFirestoreId('bad/id..with$chars!' + 'a'.repeat(200));
  assert.ok(CLOUD_LIMITS.ID_PATTERN.test(clean));
  assert.ok(clean.length <= 128);
});

test('sanitizeUserProfilePayload clamps strings, deduplicates lists, and enforces enum & score bounds', () => {
  const profile = sanitizeUserProfilePayload({
    uid: 'user-123',
    displayName: 'A'.repeat(120),
    photoURL: 'https://example.com/' + 'x'.repeat(600),
    preferredLang: 'invalid-lang' as never,
    preferredTheme: 'neon' as never,
    completedMissionIds: ['m1', 'm1', 'm2'],
    completedCodeIds: Array.from({ length: 100 }, (_, i) => `c${i}`),
    bestArcadeScore: 99_999_999,
    bestArcadeWave: -5,
  });

  assert.equal(profile.displayName.length, CLOUD_LIMITS.MAX_DISPLAY_NAME);
  assert.equal(profile.photoURL.length, CLOUD_LIMITS.MAX_PHOTO_URL);
  assert.equal(profile.preferredLang, 'hinglish');
  assert.equal(profile.preferredTheme, 'light');
  assert.deepEqual(profile.completedMissionIds, ['m1', 'm2']);
  assert.equal(profile.completedCodeIds.length, CLOUD_LIMITS.MAX_CODE_IDS);
  assert.equal(profile.bestArcadeScore, CLOUD_LIMITS.MAX_ARCADE_SCORE);
  assert.equal(profile.bestArcadeWave, 0);
});

test('sanitizeSavedProjectPayload enforces blueprint array/string caps and binds ownerId', () => {
  const raw: SavedCircuitProject = {
    id: 'proj-01',
    name: 'My Super Long Circuit Name '.repeat(10),
    boardId: 'arduino-uno',
    boardName: 'Arduino Uno R4 WiFi',
    components: Array.from({ length: 60 }, (_, i) => ({
      instanceId: `c_${i}`,
      typeId: 'led-red',
      label: 'LED',
      x: 100,
      y: 100,
      controlValue: 0,
    })),
    wires: [],
    activeGpioPins: ['D13', 'D13', 'D9'],
    codeLanguage: 'Arduino C++',
    codeSnippet: 'x'.repeat(12000),
    savedAt: 1700000000000,
  };
  const clean = sanitizeSavedProjectPayload(raw, 'owner_abc');
  assert.equal(clean.ownerId, 'owner_abc');
  assert.ok(clean.name.length <= CLOUD_LIMITS.MAX_PROJECT_NAME);
  assert.equal(clean.components.length, CLOUD_LIMITS.MAX_COMPONENTS);
  assert.deepEqual(clean.activeGpioPins, ['D13', 'D9']);
  assert.equal(clean.codeSnippet.length, CLOUD_LIMITS.MAX_CODE_SNIPPET);
});

test('mergeUserCloudProgress and mergeSavedProjects preserve union of local and remote data', () => {
  const merged = mergeUserCloudProgress(
    {
      completedMissionIds: ['m1', 'm2'],
      completedCodeIds: ['c1'],
      bestArcadeScore: 4200,
      bestArcadeWave: 3,
      preferredLang: 'hinglish',
      preferredTheme: 'dark',
    },
    {
      uid: 'u1',
      displayName: 'Old Name',
      photoURL: '',
      preferredLang: 'en',
      preferredTheme: 'light',
      completedMissionIds: ['m2', 'm3'],
      completedCodeIds: ['c2'],
      bestArcadeScore: 3100,
      bestArcadeWave: 4,
    },
    { uid: 'u1', displayName: 'Koshen', photoURL: 'https://img.test/p.png' },
  );

  assert.deepEqual(merged.completedMissionIds.sort(), ['m1', 'm2', 'm3']);
  assert.deepEqual(merged.completedCodeIds.sort(), ['c1', 'c2']);
  assert.equal(merged.bestArcadeScore, 4200);
  assert.equal(merged.bestArcadeWave, 4);
  assert.equal(merged.displayName, 'Koshen');

  const projects = mergeSavedProjects(
    [{ id: 'p1', name: 'Local', boardId: 'arduino-uno', boardName: 'Uno', components: [], wires: [], activeGpioPins: [], codeLanguage: 'C++', codeSnippet: '', savedAt: 100 }],
    [
      { id: 'p1', name: 'Remote Newer', boardId: 'arduino-uno', boardName: 'Uno', components: [], wires: [], activeGpioPins: [], codeLanguage: 'C++', codeSnippet: '', savedAt: 200 },
      { id: 'p2', name: 'Remote 2', boardId: 'esp32-devkit', boardName: 'ESP32', components: [], wires: [], activeGpioPins: [], codeLanguage: 'C++', codeSnippet: '', savedAt: 150 },
    ],
  );
  assert.equal(projects.length, 2);
  assert.equal(projects[0].name, 'Remote Newer');
  assert.equal(projects[1].id, 'p2');
});

test('Supabase Auth UUIDs pass unchanged through user and project payload sanitizers', () => {
  const uuid = 'a8b9c1d2-3e4f-4567-89ab-cdef01234567';
  const prof = sanitizeUserProfilePayload({
    uid: uuid,
    displayName: 'Circuit Maker',
    completedMissionIds: ['m1'],
  });
  assert.equal(prof.uid, uuid);

  const proj = sanitizeSavedProjectPayload(
    {
      id: 'proj_supabase_01',
      name: 'LED Blink',
      boardId: 'arduino-uno',
      boardName: 'Arduino Uno R4 WiFi',
      components: [],
      wires: [],
      activeGpioPins: ['D13'],
      codeLanguage: 'Arduino C++',
      codeSnippet: 'void setup() {}',
      savedAt: 1733000000000,
    },
    uuid,
  );
  assert.equal(proj.ownerId, uuid);
  assert.equal(proj.id, 'proj_supabase_01');
});
