import test from 'node:test';
import assert from 'node:assert/strict';
import { dayAt } from '../shared/daytime.js';
import { readFileSync } from 'node:fs';

// time.ts needs a renderer, so the hours come from its text.
const HOURS = Object.fromEntries([...readFileSync(new URL('../transit/src/time.ts', import.meta.url), 'utf8').match(/HOURS = \{([^}]*)\}/)[1].matchAll(/(\w+): ([\d.]+)/g)].map(m => [m[1], +m[2]]));

test('the afternoon keeps the height of the sun that the hub was built in', () => {
  const built = 47 / Math.hypot(36, 47, 86);
  assert.ok(Math.abs(dayAt(HOURS.afternoon).key[1] - built) < 0.01);
});
test('the hours run through the day, and only dusk and night are dark', () => {
  const all = Object.values(HOURS);
  assert.deepEqual([...all].sort((a, b) => a - b), all);
  for (const [k, h] of Object.entries(HOURS)) assert.equal(dayAt(h).night > 0.5, k === 'dusk' || k === 'night', k);
});
