import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../../../emmerich/src/sim/rng.js';
import { createNoise } from '../../../emmerich/src/sim/noise.js';

test('n2 stays in [-1, 1] and is not flat', () => {
  const n = createNoise(createRng('noise'));
  let lo = 1;
  let hi = -1;
  for (let i = 0; i < 10000; i++) {
    const v = n.n2(i * 0.173, i * 0.091);
    assert.ok(v >= -1 && v <= 1);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  assert.ok(hi - lo > 1);
});

test('n2 is continuous', () => {
  const n = createNoise(createRng('noise'));
  for (let i = 0; i < 1000; i++) {
    const x = i * 0.37;
    const z = i * 0.11;
    assert.ok(Math.abs(n.n2(x, z) - n.n2(x + 1e-3, z)) < 0.01);
  }
});

test('the same seed gives the same field', () => {
  const a = createNoise(createRng('noise'));
  const b = createNoise(createRng('noise'));
  for (let i = 0; i < 100; i++) assert.equal(a.n2(i * 1.3, -i * 0.7), b.n2(i * 1.3, -i * 0.7));
  assert.notEqual(a.n2(0.37, 1.91), createNoise(createRng('other')).n2(0.37, 1.91));
});

test('fbm stays in [-1, 1]; warp moves the point', () => {
  const n = createNoise(createRng('noise'));
  for (let i = 0; i < 1000; i++) {
    const v = n.fbm(i * 0.05, i * 0.03, 5);
    assert.ok(v >= -1 && v <= 1);
  }
  const [wx, wz] = n.warp(10, 20, 5, 0.1);
  assert.ok(Number.isFinite(wx) && Number.isFinite(wz) && (wx !== 10 || wz !== 20));
});
