import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxDistance } from '../havoc/src/view/crops.ts';

test('the crop box distance is 0 inside and straight outside', () => {
  const lo = { x: 0, y: 0, z: 0 }, hi = { x: 10, y: 5, z: 10 };
  assert.equal(boxDistance({ x: 5, y: 2, z: 5 }, lo, hi), 0);
  assert.equal(boxDistance({ x: 5, y: 105, z: 5 }, lo, hi), 100);
  assert.equal(boxDistance({ x: 13, y: 9, z: 5 }, lo, hi), 5);
});
