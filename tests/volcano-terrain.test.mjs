// Volcano's ground (volcano/terrain.js): cone.bin decodes, and the cone joins the plain without a step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { CONE, EYE, height, normalAt, RIM_H } from '../volcano/terrain.js';
import { GRID, plain } from '../volcano/land.js';

test('the cone file holds the whole grid and stays small', () => {
  assert.equal(CONE.length, GRID.w * GRID.h);
  assert.ok(statSync(new URL('../volcano/cone.bin', import.meta.url)).size < 400e3);
});

test('the summit stands 2.1 to 2.2 km up with a crater in it', () => {
  assert.ok(RIM_H > 2080 && RIM_H < 2220, `rim ${RIM_H}`);
  assert.ok(height(0, 0) < RIM_H - 15, 'the crater is a bowl');
  assert.ok(EYE[1] > 50 && EYE[1] < 60, `eye ${EYE[1]}`);
});

test('no wall stands where the file ends', () => {
  for (let a = 0; a < 6.283; a += 0.02) for (const r of [5650, 5690, 5710, 5750]) {
    const c = Math.cos(a), s = Math.sin(a);
    assert.ok(Math.abs(height(c * (r + 6), s * (r + 6)) - height(c * (r - 6), s * (r - 6))) < 14, `at ${r} m, ${a.toFixed(2)}`);
  }
  for (let x = -5000; x <= 5000; x += 50) assert.ok(Math.abs(height(x, GRID.z0 - 1) - height(x, GRID.z0 + 1)) < 12, `behind, x ${x}`);
  assert.equal(height(9000, 3000), plain(9000, 3000));
});

test('ash and rock keep a slope that can stand', () => {
  let steep = 0, n = 0;
  for (let a = 0.2; a < 2.9; a += 0.03) for (let r = 300; r < 4500; r += 60) { n++; if (normalAt(Math.cos(a) * r, Math.sin(a) * r, 12)[1] < 0.6) steep++; }
  assert.ok(steep / n < 0.01, `${steep} of ${n}`);
});
