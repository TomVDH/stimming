// Far lights: the front, and how a light twinkles with distance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FARLIGHTS_FX, LAMP_COLOURS, twinkleSpread } from '../shared/farlights-fx.js';
import { DEV_ROWS } from '../shared/devrows.js';

test('a light twinkles more with distance, and never without end', () => {
  const at = [0, 500, 1000, 3000, 8000, 60000].map(m => twinkleSpread(m));
  assert.equal(at[0], 0);
  for (let i = 1; i < at.length; i++) assert.ok(at[i] > at[i - 1]);
  assert.ok(at[2] > 0.1 && at[2] < 0.25 && at.at(-1) < 0.8);
  assert.equal(twinkleSpread(3000, 0), 0);
});

test('each lamp colour has a brightest channel of 1', () => {
  for (const [k, c] of Object.entries(LAMP_COLOURS)) assert.equal(Math.max(...c), 1, k);
});

test('the front stands in the Dev rows, and each knob has a place in a section', () => {
  assert.equal(DEV_ROWS.farlights, FARLIGHTS_FX);
  assert.deepEqual(FARLIGHTS_FX.sections.flatMap(s => s[1]).sort(), Object.keys(FARLIGHTS_FX.defaults).sort());
});
