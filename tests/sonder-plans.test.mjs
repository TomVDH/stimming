import test from 'node:test';
import assert from 'node:assert/strict';
import { vanLayout, vanPlans, VAN_TOWERS } from '../shared/megacity/vancouver.js';

test('every window of every tower looks into a room of its floor plan', () => {
  for (const kind of Object.keys(VAN_TOWERS)) for (const seed of [1, 2, 3]) {
    const L = vanLayout(kind, seed), P = vanPlans(L, seed);
    for (const face of L.faces) for (let f = 0; f < face.floors; f++) face.cols.forEach((col, i) => {
      const k = (f * L.cols + face.col0 + i) * 4;
      assert.ok(P[k] < col.at && col.at < P[k + 1] && P[k + 2] > 0, `${kind} ${seed} f${f} c${face.col0 + i}`);
      assert.ok(P[k + 3] >= 0 && P[k + 3] % 1024 < L.cols);
    });
  }
});
