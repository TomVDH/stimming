// Soup cauldron, three.js build: the tint queue and the pot's mean colour.
// Run: node --test tests/cauldron-tint.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTint, lab } from '../cauldron/src/sim/tint.ts';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
const broth = lab([0.56, 0.1, 78]);

test('reset gives fresh broth', () => {
  const t = createTint();
  t.reset();
  assert.deepEqual(t.mean(), [...broth, 1]);
  near(t.thick(), 0);
});

test('a tint lump raises weight and thickness', () => {
  const t = createTint();
  t.emit({ x: 0, z: 0, r: 0.1, mass: 1, tint: [0.6, 0.2, 30], type: 0 });
  near(t.mean()[3], 2);
  near(t.thick(), 0.32);
  const q = t.take(16)[0];
  near(q.amount, 1 / 0.01);
});

test('take returns at most n, in order', () => {
  const t = createTint();
  for (let i = 0; i < 20; i++) t.emit({ x: i, z: 0, r: 0.1, mass: 0.1, tint: null, type: 1 });
  const a = t.take(16), b = t.take(16);
  assert.equal(a.length, 16);
  assert.equal(b.length, 4);
  assert.equal(a[0].x, 0);
  assert.equal(b[0].x, 16);
});

test('fat leaves the mean alone', () => {
  const t = createTint();
  t.emit({ x: 0, z: 0, r: 0.1, mass: 0.5, tint: null, type: 1 });
  assert.deepEqual(t.mean(), [...broth, 1]);
  near(t.take(1)[0].amount, 0.5);
});
