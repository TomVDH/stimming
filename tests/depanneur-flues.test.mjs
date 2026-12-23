// The dépanneur's neighbours: which chimneys smoke.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAR_MAX, plumes } from '../depanneur/src/scene/flues.ts';
import { FLUE } from '../depanneur/src/measures.ts';

const near = [[-15.8, 8.8, -1.9], [-25.6, 9.2, -1.9], [-1.9, 8.8, -16.6]].map(([x, y, z]) => ({ x, y, z }));
const far = Array.from({ length: 200 }, (_, i) => ({ x: -(i * 37 % 100), y: 6.5, z: -12 - (i * 53 % 95) }));

test('every row house smokes, and some far ones', () => {
  const all = plumes(near, far);
  near.forEach((f, i) => assert.equal(all[i].x, f.x));
  assert.equal(all.length, near.length + FAR_MAX);
});

test('far plumes stand apart and inside the lens', () => {
  const all = plumes(near, far), mine = all.slice(near.length);
  for (const [i, p] of mine.entries()) {
    assert.ok(Math.hypot(p.x, p.z) <= 74);
    for (const q of [FLUE, ...near, ...mine.slice(0, i)]) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 9);
  }
});

test('a far plume is smaller and thinner than a near one', () => {
  const [a, b] = plumes([{ x: -10, y: 8, z: -2 }, { x: -10, y: 8, z: -70 }], []);
  assert.ok(b.size < a.size * .75 && b.k < a.k * .6);
  for (const p of plumes(near, far)) assert.ok(p.size > .25 && p.size < .85 && p.k > .2 && p.k < .75);
});

test('the same smoke comes each time', () => assert.deepEqual(plumes(near, far), plumes(near, far)));
