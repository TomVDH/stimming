import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCKS } from '../depanneur/src/scene/blocks-data.ts';

const rings = BLOCKS.map(([, ...f]) => Array.from({ length: f.length / 2 }, (_, i) => [f[2 * i] / 10, f[2 * i + 1] / 10]));

test('every house is a closed ring that turns the same way', () => {
  assert.ok(rings.length > 10);
  for (const [k, r] of rings.entries()) {
    assert.ok(Number.isInteger(BLOCKS[k][0]) && BLOCKS[k][0] > 0);
    assert.ok(r.length >= 3);
    assert.ok(r.reduce((n, p, i) => { const q = r[(i + 1) % r.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0) > 0);
  }
});

test('no real house stands in the streets or in the toy\'s own row', () => {
  for (const [x, z] of rings.flat()) {
    assert.ok(x <= .01 && z <= .01, 'street');
    assert.ok(!(x > -40 && z > -9.6), 'front row');
    assert.ok(!(x > -6.5 && z > -40), 'side row');
  }
});

test('avenue du Parc stays open after the block', () => {
  for (const [x, z] of rings.flat()) assert.ok(!(z < -41.1 && z > -64), `${x} ${z}`);
});
