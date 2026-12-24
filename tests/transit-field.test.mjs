import test from 'node:test';
import assert from 'node:assert/strict';
import { makeField, thicken } from '../transit/src/field.ts';

const CELL = 0.5, LO = [-20, -10, -20], SIZE = [40, 24, 40];
const BLOCKS = [{ lo: [-15, -1, -15], hi: [15, 0, 15], tone: 2 }, { lo: [2, 0, 2], hi: [3, 6, 3], tone: 5 }];
const sd = ({ lo, hi }, p) => {
  const d = p.map((v, i) => Math.max(lo[i] - v, v - hi[i])), most = Math.max(...d);
  return most <= 0 ? most : Math.hypot(...d.map(v => Math.max(v, 0)));
};

test('the field is exact near a box, and never too long farther out', () => {
  const F = makeField(BLOCKS, LO, SIZE, CELL), [nx, ny, nz] = F.n;
  for (let k = 0; k < nz; k += 3) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i += 3) {
    const p = [i, j, k].map((v, a) => F.lo[a] + (v + 0.5) * CELL), want = Math.min(...BLOCKS.map(b => sd(b, p))), got = F.dist[i + nx * (j + ny * k)];
    if (want < CELL * 3) assert.ok(Math.abs(got - want) < 1e-5, `${p}: ${got} for ${want}`);
    assert.ok(got <= want + 1e-5, `${p}: ${got} over ${want}`);
    assert.ok(got > 0 === want > 0);
  }
});

test('a cell at a box has the tone of that box', () => {
  const F = makeField(BLOCKS, LO, SIZE, CELL), at = p => { const [i, j, k] = p.map((v, a) => Math.floor((v - F.lo[a]) / CELL)); return F.tone[i + F.n[0] * (j + F.n[1] * k)]; };
  assert.equal(at([-10, 0.1, -10]), 2);
  assert.equal(at([2.5, 4, 2.5]), 5);
});

test('no straight line slips through a thin slab or wall', () => {
  const thin = [{ lo: [-15, 3.07, -15], hi: [15, 3.32, 15], tone: 0 }, { lo: [5.11, 3, -15], hi: [5.36, 12, 15], tone: 0 }];
  const F = makeField(thin.map(b => thicken(b, CELL * 1.4)), LO, SIZE, CELL), at = (i, j, k) => F.dist[i + F.n[0] * (j + F.n[1] * k)], k = F.n[2] >> 1;
  for (let i = 12; i < F.n[0] - 12; i++) assert.ok(F.dist.some((d, c) => c % F.n[0] === i && Math.floor(c / F.n[0]) % F.n[1] < 28 && Math.floor(c / F.n[0] / F.n[1]) === k && d < 0));
  assert.ok(Array.from({ length: F.n[0] }, (_, i) => at(i, 36, k)).some(d => d < 0));
  assert.equal(thicken(thin[0], 1).hi[1], 3.32);
});
