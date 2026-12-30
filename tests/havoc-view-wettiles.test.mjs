import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWetTiles } from '../havoc/src/view/wettiles.ts';

const N = 25, cells = N - 1;
const full = new Uint32Array(cells * cells * 6).map((_, i) => i);
const grid = () => new Float32Array(N * N * 4);
const pour = (d, x, z, depth = 1) => { d[(z * N + x) * 4 + 1] = depth; };

test('a dry grid draws nothing; a full one draws every cell once', () => {
  const t = createWetTiles(N, full, 0.01), d = grid(), out = new Uint32Array(full.length);
  assert.equal(t.update(d, 0, N - 1), false);
  assert.equal(t.write(out), 0);
  for (let i = 0; i < N * N; i++) d[i * 4 + 1] = 2;
  assert.equal(t.update(d, 0, N - 1), true);
  assert.equal(t.write(out), full.length);
  assert.deepEqual([...out].sort((a, b) => a - b), [...full]);
});

test('every cell that touches a wet vertex, or its neighbour, draws', () => {
  for (const [x, z] of [[0, 0], [8, 8], [7, 9], [16, 3], [24, 24], [12, 17]]) {
    const t = createWetTiles(N, full, 0.01), d = grid(), out = new Uint32Array(full.length);
    pour(d, x, z);
    // Only the changed row is named, as the solver does.
    t.update(d, z, z);
    const drawn = new Set(out.subarray(0, t.write(out)));
    for (let cz = Math.max(0, z - 2); cz <= Math.min(cells - 1, z + 1); cz++) for (let cx = Math.max(0, x - 2); cx <= Math.min(cells - 1, x + 1); cx++) {
      assert.ok(drawn.has((cz * cells + cx) * 6), `water at ${x},${z}: cell ${cx},${cz}`);
    }
  }
});

test('water that leaves takes its tiles along; still water changes nothing', () => {
  const t = createWetTiles(N, full, 0.01), d = grid();
  pour(d, 4, 4);
  assert.equal(t.update(d, 4, 4), true);
  assert.equal(t.update(d, 4, 4), false);
  pour(d, 4, 4, 0);
  assert.equal(t.update(d, 4, 4), true);
  assert.ok(t.wet.every((v) => v === 0));
});
