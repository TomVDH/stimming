// volnoise-tsl.ts lays the cube out in slices with a one-texel border.
import test from 'node:test';
import assert from 'node:assert/strict';
import { volAtlas } from '../shared/volnoise-tsl.js';

test('the atlas holds every slice with its border', () => {
  for (const n of [32, 64, 96]) {
    const L = volAtlas(n);
    assert.equal(L.tile, n + 2);
    assert.ok(L.cols * L.rows >= n);
    assert.equal(L.w, L.tile * L.cols);
    assert.equal(L.h, L.tile * L.rows);
  }
  assert.deepEqual(volAtlas(64), { tile: 66, cols: 8, rows: 8, w: 528, h: 528 });
});
