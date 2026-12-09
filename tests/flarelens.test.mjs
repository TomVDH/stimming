// Tests for the pure helpers in shared/flarelens.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLARE } from '../shared/flare.js';
import { FLARE_LENS, FLARE_PSEUDO, lensSpikeCount, lensStarCount, LENS_PAIR } from '../shared/flarelens.js';

test('spikes: an even blade count keeps its lobes, an odd one doubles them, round has none', () => {
  assert.deepEqual([0, 2, 3, 5, 6, 8, 9].map(lensSpikeCount), [0, 0, 6, 10, 6, 8, 18]);
});

test('the star filter maps its pick to 0, 4, 6 or 8 lobes and clamps', () => {
  assert.deepEqual([0, 1, 2, 3, 9, -1].map(lensStarCount), [0, 4, 6, 8, 8, 0]);
});

test('the pair is Fog horn red and green', () => {
  assert.ok(LENS_PAIR[0][0] > LENS_PAIR[0][1] && LENS_PAIR[1][1] > LENS_PAIR[1][0]);
});

test('the lens GLSL builds on flare.js and declares no uniforms', () => {
  for (const name of ['FL_COOL', 'FL_ORANGE', 'FL_VEIL']) assert.ok(FLARE.includes(name) && FLARE_LENS.includes(name));
  assert.ok(!/\buniform\b/.test(FLARE_LENS + FLARE_PSEUDO));
  assert.ok(FLARE_LENS.includes('vec3 flLens(') && FLARE_PSEUDO.includes('vec3 flcPseudo('));
});
