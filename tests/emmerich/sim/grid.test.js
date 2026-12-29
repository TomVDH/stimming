import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FINE, FLUID, COARSE, HALF, bilinear, gradient, stampDisc } from '../../../emmerich/src/sim/grid.js';

test('grid constants and cell centres', () => {
  assert.equal(HALF, 768);
  assert.deepEqual([FINE.n, FINE.cell, FLUID.n, FLUID.cell, COARSE.n, COARSE.cell], [768, 2, 384, 4, 96, 16]);
  assert.equal(FINE.cx(0), -767);
  assert.equal(FINE.toIx(-767), 0);
  assert.equal(FLUID.cx(383), 766);
  assert.equal(FINE.idx(3, 2), 2 * 768 + 3);
  assert.equal(FINE.toIx(-9999), 0);
  assert.equal(FINE.toIz(9999), 767);
});

test('bilinear is exact on a linear field', () => {
  const s = COARSE;
  const arr = new Float32Array(s.n * s.n);
  for (let iz = 0; iz < s.n; iz++) for (let ix = 0; ix < s.n; ix++) arr[s.idx(ix, iz)] = 2 * s.cx(ix) + 3 * s.cz(iz);
  for (let i = 0; i < 200; i++) {
    const x = -700 + i * 7;
    const z = 690 - i * 6.5;
    assert.ok(Math.abs(bilinear(s, arr, x, z) - (2 * x + 3 * z)) < 1e-2, `${x} ${z}`);
  }
  const g = gradient(s, arr, 10, 20, new Float32Array(2));
  assert.ok(Math.abs(g[0] - 2) < 1e-4 && Math.abs(g[1] - 3) < 1e-4);
});

test('stampDisc max touches only cells inside r', () => {
  const s = COARSE;
  const arr = new Float32Array(s.n * s.n);
  const rect = stampDisc(s, arr, 100, -50, 40, 7, 'max');
  assert.ok(rect);
  for (let iz = 0; iz < s.n; iz++) {
    for (let ix = 0; ix < s.n; ix++) {
      const d = Math.hypot(s.cx(ix) - 100, s.cz(iz) + 50);
      assert.equal(arr[s.idx(ix, iz)], d <= 40 ? 7 : 0);
    }
  }
  assert.equal(stampDisc(s, arr, 5000, 5000, 10, 1, 'set'), null);
});
