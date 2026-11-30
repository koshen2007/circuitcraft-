import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILTIN_BOARDS } from '../data/boards';
import { BUILTIN_MISSIONS } from '../data/missions';
import {
  buildSeoDocumentMeta,
  getBoardPath,
  getCanonicalUrl,
  getProjectPath,
  parseRoutePath,
  SEO_FAQS,
} from './seoRoutes';

test('parseRoutePath resolves home, board, project, and section URLs cleanly', () => {
  assert.deepEqual(parseRoutePath('/'), { kind: 'home' });
  assert.deepEqual(parseRoutePath('/index.html'), { kind: 'home' });
  assert.deepEqual(parseRoutePath('/boards/esp32-devkit'), {
    kind: 'board',
    boardId: 'esp32-devkit',
  });
  assert.deepEqual(parseRoutePath('/boards/arduino-uno/'), {
    kind: 'board',
    boardId: 'arduino-uno',
  });
  assert.deepEqual(parseRoutePath('/projects/mission-esp32-transistor-motor'), {
    kind: 'project',
    missionId: 'mission-esp32-transistor-motor',
  });
  assert.deepEqual(parseRoutePath('/compare/'), {
    kind: 'section',
    section: 'compare',
  });
  assert.deepEqual(parseRoutePath('/unknown-route'), { kind: 'home' });
});

test('buildSeoDocumentMeta generates unique canonical URLs and titles per board and mission', () => {
  const homeMeta = buildSeoDocumentMeta({ kind: 'home' }, BUILTIN_BOARDS, BUILTIN_MISSIONS);
  assert.match(homeMeta.title, /CircuitCraft/i);
  assert.match(homeMeta.title, /Circuit Craft/i);
  assert.equal(homeMeta.canonicalUrl, 'https://circuitcraft-self.vercel.app/');

  const espMeta = buildSeoDocumentMeta(
    { kind: 'board', boardId: 'esp32-devkit' },
    BUILTIN_BOARDS,
    BUILTIN_MISSIONS,
  );
  assert.match(espMeta.title, /ESP32-WROOM-32E/);
  assert.equal(espMeta.canonicalUrl, getCanonicalUrl(getBoardPath('esp32-devkit')));

  const mission = BUILTIN_MISSIONS[0];
  const missionMeta = buildSeoDocumentMeta(
    { kind: 'project', missionId: mission.id },
    BUILTIN_BOARDS,
    BUILTIN_MISSIONS,
  );
  assert.ok(missionMeta.title.includes(mission.title.en));
  assert.equal(missionMeta.canonicalUrl, getCanonicalUrl(getProjectPath(mission.id)));
});

test('SEO_FAQS stays non-empty and covers CircuitCraft brand variants', () => {
  assert.ok(SEO_FAQS.length >= 5);
  assert.match(SEO_FAQS[0].question, /Circuit Craft/i);
});
