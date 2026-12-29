import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MORPH_S, morphOf, morphWeight, blendAt, retarget, settle, nextPick, isStale, blendShape, leading } from '../../../emmerich/src/view/aqua/seamorph.js';

const T = MORPH_S * 1000;
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} vs ${b}`);

test('a morph eases from 0 to 1 over MORPH_S and then settles', () => {
  const M = retarget(morphOf('calm'), 'stormy', 0);
  near(morphWeight(M, 0), 0, 'start');
  near(morphWeight(M, T / 2), 0.5, 'middle');
  near(morphWeight(M, T), 1, 'end');
  assert.equal(settle(M, T - 1), M);
  const done = settle(M, T);
  assert.deepEqual(done.from, { stormy: 1 });
  assert.equal(done.to, null);
});

test('a change mid-morph starts from the blend on screen', () => {
  const a = retarget(morphOf('calm'), 'stormy', 0);
  const shown = blendAt(a, T / 4);
  const b = retarget(a, 'soup', T / 4);
  assert.equal(b.to, 'soup');
  // The first frame of the new morph shows the same sea.
  const now = blendAt(b, T / 4);
  for (const n of Object.keys(shown)) near(now[n] ?? 0, shown[n], n);
  near(Object.values(now).reduce((s, w) => s + w, 0), 1, 'sum');
});

test('the nearer state leads the blend', () => {
  const M = retarget(morphOf('calm'), 'stormy', 0);
  assert.equal(leading(M, T * 0.3), 'calm');
  assert.equal(leading(M, T * 0.7), 'stormy');
});

test('a pick of the sea already on screen does not morph', () => {
  const M = retarget(morphOf('calm'), 'calm', 0);
  assert.equal(M.to, null);
  assert.deepEqual(M.from, { calm: 1 });
});

test('a load under an older ticket is stale', () => {
  const a = nextPick(morphOf('calm')), t1 = a.pick;
  const b = nextPick(a);
  assert.ok(isStale(b, t1));
  assert.ok(!isStale(b, b.pick));
});

test('blendShape mixes numbers and arrays by weight', () => {
  const shapes = { a: { amp: [1, 2, 3], soft: 50, name: 'x' }, b: { amp: [3, 2, 1], soft: 4, name: 'y' } };
  const s = blendShape(shapes, { a: 0.25, b: 0.75 });
  assert.deepEqual(s.amp, [2.5, 2, 1.5]);
  near(s.soft, 15.5, 'soft');
  assert.equal(s.name, undefined);
});
