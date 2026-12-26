// shaderbench/drag.js: one pointer drag for the cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dragOn } from '../shaderbench/drag.js';

const canvas = () => {
  const on = {};
  return { on, addEventListener: (t, f) => { on[t] = f; }, setPointerCapture: () => {} };
};
const at = (id, x, y) => ({ pointerId: id, clientX: x, clientY: y });

test('a held pointer gives its steps', () => {
  const c = canvas(), got = [];
  dragOn(c, (dx, dy) => got.push([dx, dy]));
  c.on.pointermove(at(1, 5, 5));
  c.on.pointerdown(at(1, 10, 10));
  c.on.pointermove(at(1, 14, 7));
  c.on.pointermove(at(1, 20, 7));
  assert.deepEqual(got, [[4, -3], [6, 0]]);
});

test('a release ends the drag, and a second pointer does not move it', () => {
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    const c = canvas(), got = [];
    dragOn(c, dx => got.push(dx));
    c.on.pointerdown(at(1, 0, 0));
    c.on.pointermove(at(2, 9, 9));
    c.on[end](at(1, 0, 0));
    c.on.pointermove(at(1, 30, 0));
    assert.deepEqual(got, [], end);
  }
});

test('a pointer the browser no longer tracks still drags', () => {
  const c = canvas(), got = [];
  c.setPointerCapture = () => { throw new Error('gone'); };
  dragOn(c, dx => got.push(dx));
  c.on.pointerdown(at(1, 0, 0));
  c.on.pointermove(at(1, 3, 0));
  assert.deepEqual(got, [3]);
});
