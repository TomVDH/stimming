import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ART, QUARTIER, SLOTS, TABAGERIE, fitPrint } from '../depanneur/src/posters.ts';

test('the sets fill every slot and clearing a slot removes its light mask', () => {
  for (const set of [QUARTIER, TABAGERIE]) {
    assert.equal(set.length, SLOTS.length);
    assert.ok(set.every(id => id in ART));
  }
  assert.equal(fitPrint([0, 1, .4, .44, 6], 'empty'), null);
});

test('every print fits both tall and wide panes without clipping, stretching or shifting', () => {
  for (const slot of [[-5.82, 1.9, .72, 1, 0], [5.52, 2.09, .95, .79, 5]]) {
    const [cx, cy, width, height] = slot;
    for (const [id, [, , , sw, sh]] of Object.entries(ART)) {
      const { x, y, w, h } = fitPrint(slot, id);
      assert.ok(w <= width + 1e-8 && h <= height + 1e-8);
      assert.ok(Math.abs(x + w / 2 - cx) < 1e-8 && Math.abs(y + h / 2 - cy) < 1e-8);
      assert.ok(Math.abs(w / h - sw / sh) < 1e-8);
    }
  }
});
