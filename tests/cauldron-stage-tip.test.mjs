// Soup cauldron, three.js build: the tipped pot's frame.
// Run: node --test tests/cauldron-stage-tip.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { tipFrame, tipPoint, PIVOT } from '../cauldron/src/scene/stage.ts';

test('upright, nothing moves', () => {
  const f = tipFrame(0);
  assert.deepEqual(f.shift.map(v => +v.toFixed(9)), [0, 0, 0]);
});
test('the pivot stays put and the tipped pot leans toward the viewer', () => {
  assert.deepEqual(tipPoint(PIVOT, 0.5), PIVOT);
  const f = tipFrame(0.5);
  assert.ok(f.shift[2] > 0.5, `${f.shift}`);
  // The front lip comes down, so the soup can run out over it.
  assert.ok(f.lip[1] < tipFrame(0).lip[1] - 0.3, `${f.lip}`);
});
