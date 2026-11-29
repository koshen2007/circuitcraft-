import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveInitialTheme, toggleAppTheme } from './theme';

test('resolveInitialTheme defaults to light Studio Paper theme when unset or invalid', () => {
  assert.equal(resolveInitialTheme(null), 'light');
  assert.equal(resolveInitialTheme(undefined), 'light');
  assert.equal(resolveInitialTheme('sepia'), 'light');
});

test('resolveInitialTheme honors saved dark or light preference', () => {
  assert.equal(resolveInitialTheme('dark'), 'dark');
  assert.equal(resolveInitialTheme('light'), 'light');
});

test('toggleAppTheme switches cleanly between light and dark', () => {
  assert.equal(toggleAppTheme('light'), 'dark');
  assert.equal(toggleAppTheme('dark'), 'light');
});
