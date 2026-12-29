// Reflection probe: the front, and the box that puts near walls at their place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REFLECTPROBE_FX, boxExit } from '../shared/reflectprobe-fx.js';
import { DEV_ROWS } from '../shared/devrows.js';

const LO = [-4, -1, -3], HI = [4, 10, 3];

test('a ray leaves the box at the nearest wall on its way', () => {
  assert.equal(boxExit([0, 0, 0], [1, 0, 0], LO, HI), 4);
  assert.equal(boxExit([3, 0, 0], [-1, 0, 0], LO, HI), 7);
  assert.equal(boxExit([0, 0, 0], [0, -1, 0], LO, HI), 1);
  const k = Math.SQRT1_2;
  assert.ok(Math.abs(boxExit([0, 0, 0], [k, 0, k], LO, HI) - 3 / k) < 1e-9);
});

test('a point outside the box never sends its ray back', () => {
  assert.equal(boxExit([5, 0, 0], [1, 0, 0], LO, HI), 0);
});

test('the front stands in the Dev rows, and each knob has a place in a section', () => {
  assert.equal(DEV_ROWS.reflectprobe, REFLECTPROBE_FX);
  assert.deepEqual(REFLECTPROBE_FX.sections.flatMap(s => s[1]).sort(), Object.keys(REFLECTPROBE_FX.defaults).sort());
});
