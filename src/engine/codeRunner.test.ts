import assert from 'node:assert/strict';
import test from 'node:test';
import { getBoardById } from '../data/boards';
import { CODE_CHALLENGES, runHardwareCode } from './codeRunner';

const esp32 = getBoardById('esp32-devkit');
const arduino = getBoardById('arduino-uno');

test('C++ digitalWrite and Serial.println drive GPIO pins and pass Level 1 challenge', () => {
  const challenge = CODE_CHALLENGES[0];
  const res = runHardwareCode('cpp', challenge.starterCode.cpp, arduino, challenge, 'en');
  assert.equal(res.success, true);
  assert.ok(res.highPins.includes('D13'), `Expected D13 HIGH, got ${res.highPins.join(',')}`);
  assert.ok(res.logs.some((l) => l.includes('LED ON')));
  assert.equal(res.passedChallenge, true);
});

test('Embedded C with if-condition triggers smart fan pin only when condition is true', () => {
  const challenge = CODE_CHALLENGES[1];
  const passRes = runHardwareCode('c', challenge.starterCode.c, esp32, challenge, 'en');
  assert.equal(passRes.success, true);
  assert.ok(passRes.highPins.includes('D18'));
  assert.equal(passRes.passedChallenge, true);

  const lowTempCode = `int main() {\n  int temp = 22;\n  if (temp > 30) {\n    gpio_write(18, 1);\n    printf("FAN ON\\n");\n  }\n}`;
  const skipRes = runHardwareCode('c', lowTempCode, esp32, challenge, 'en');
  assert.equal(skipRes.success, true);
  assert.equal(skipRes.highPins.length, 0);
  assert.equal(skipRes.passedChallenge, false);
});

test('Python for-loop executes repeated logs and sets PWM throttle on drone ESC pin', () => {
  const challenge = CODE_CHALLENGES[2];
  const res = runHardwareCode('python', challenge.starterCode.python, esp32, challenge, 'hinglish');
  assert.equal(res.success, true);
  assert.equal(res.logs.length, 3);
  assert.equal(res.pwmValues['D18'], 210);
  assert.equal(res.passedChallenge, true);
});

test('Syntax error on unbalanced parentheses returns clean error without crashing', () => {
  const res = runHardwareCode('cpp', 'digitalWrite(13, HIGH;', arduino, CODE_CHALLENGES[0], 'en');
  assert.equal(res.success, false);
  assert.ok(res.errors.length > 0);
  assert.equal(res.passedChallenge, false);
});

test('C++ delay() and Python time.sleep() generate multi-frame blink timelines and pass Level 5', () => {
  const level5 = CODE_CHALLENGES.find((c) => c.id === 'code-ch-5-live-blink')!;
  assert.ok(level5, 'Level 5 live blink challenge should exist');

  const cppRes = runHardwareCode('cpp', level5.starterCode.cpp, arduino, level5, 'en');
  assert.equal(cppRes.success, true);
  assert.equal(cppRes.passedChallenge, true);
  assert.ok(cppRes.timeline && cppRes.timeline.length >= 2, 'Expected >=2 timeline frames for C++ delay()');
  assert.ok(cppRes.timeline![0].highPins.includes('D13'), 'Frame 0 should have D13 HIGH');
  assert.equal(cppRes.timeline![1].highPins.includes('D13'), false, 'Frame 1 should have D13 LOW');

  const pyRes = runHardwareCode('python', level5.starterCode.python, esp32, level5, 'hinglish');
  assert.equal(pyRes.success, true);
  assert.equal(pyRes.passedChallenge, true);
  assert.ok(pyRes.timeline && pyRes.timeline.length >= 2, 'Expected >=2 timeline frames for Python time.sleep()');
});

