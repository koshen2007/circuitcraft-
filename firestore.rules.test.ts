import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules includes rules_version 2 and default-deny safety net first', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  const safetyIdx = rulesText.indexOf('match /{document=**}');
  const usersIdx = rulesText.indexOf('match /users/{userId}');
  assert.ok(safetyIdx > 0 && safetyIdx < usersIdx, 'Global deny-all must precede collection rules');
  assert.match(rulesText, /allow read, write: if false;/);
});

test('Dirty Dozen security gates are enforced across /users and /projects', () => {
  // 1-3: Verified owner gates & blanket list denied on /users
  assert.match(rulesText, /function isVerifiedUser\(\)/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /allow list: if false;/);

  // 4-5: Strict hasAll + hasOnly preventing shadow/ghost field injection & UID spoofing
  assert.match(rulesText, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesText, /data\.uid == request\.auth\.uid/);
  assert.match(rulesText, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);

  // 6: Temporal integrity & immutable createdAt/ownerId/uid
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rulesText, /incoming\(\)\.uid == existing\(\)\.uid/);
  assert.match(rulesText, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);

  // 7-8: Strict enum & numeric bounds on lang, theme, arcade score/wave
  assert.match(rulesText, /data\.bestArcadeScore >= 0/);
  assert.match(rulesText, /data\.bestArcadeScore <= 1000000/);

  // 9: Path variable ID poisoning guard
  assert.match(rulesText, /function isValidId\(id\)/);
  assert.match(rulesText, /isValidId\(projectId\)/);

  // 10: Master Gate parent existence check on /projects
  assert.match(rulesText, /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/);

  // 11-12: Secure list query on /projects without get()/exists(), plus volumetric array/string bounds
  assert.match(rulesText, /allow list: if isVerifiedUser\(\)\s*&& isOwner\(userId\)\s*&& resource\.data\.ownerId == request\.auth\.uid;/);
  assert.match(rulesText, /isValidMapList\(data\.components, 40\)/);
  assert.match(rulesText, /isValidMapList\(data\.wires, 100\)/);
  assert.match(rulesText, /isValidString\(data\.codeSnippet, 0, 8000\)/);
});
