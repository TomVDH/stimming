import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGridSpec } from '../../../emmerich/src/sim/grid.js';
import { createFluid } from '../../../emmerich/src/sim/water.js';
import { packWater } from '../../../emmerich/src/view/waterpack.js';

// A 32 x 32 fluid on a ramp, wet in the low half, with some flux.
function ramp() {
  const n = 32;
  const bed = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) bed[iz * n + ix] = ix - 16;
  const f = createFluid(makeGridSpec(n, 4), bed, { sponge: false });
  for (let i = 0; i < n * n; i++) f.d[i] = Math.max(0, -f.bed[i]);
  for (let k = 0; k < f.qx.length; k++) f.qx[k] = (k % 7) * 0.1;
  return f;
}

test('packWater by rows matches a full pack inside the rows and leaves the rest', () => {
  const f = ramp(), n = f.n;
  const full = packWater(f, new Float32Array(n * n * 4));
  const part = packWater(f, new Float32Array(n * n * 4).fill(-7), 10, 12);
  for (let i = 0; i < n * n * 4; i++) {
    const row = Math.floor(i / 4 / n);
    if (row >= 10 && row <= 12) assert.equal(part[i], full[i], `index ${i}`);
    else assert.equal(part[i], -7, `index ${i}`);
  }
});

test('packWater sinks dry cells by 0.5 m and zeroes their velocity', () => {
  const f = ramp(), n = f.n;
  const out = packWater(f, new Float32Array(n * n * 4));
  const i = 5 * n + 30;
  assert.equal(f.d[i], 0);
  assert.equal(out[i * 4], f.bed[i] - 0.5);
  assert.equal(out[i * 4 + 2], 0);
  assert.equal(out[i * 4 + 3], 0);
});
