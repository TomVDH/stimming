import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShadowHold, IDLE_EVERY } from '../../../emmerich/src/view/shadowhold.js';

const still = () => ({ view: new Array(16).fill(1), proj: new Array(16).fill(2), sun: [0, 1, 0], busy: false });

test('the first frame always draws the shadow map', () => {
  const hold = createShadowHold();
  assert.equal(hold.due(still()), true);
});

test('a still scene draws the map once every IDLE_EVERY frames', () => {
  const hold = createShadowHold();
  hold.due(still());
  const draws = Array.from({ length: IDLE_EVERY * 4 }, () => hold.due(still())).filter(Boolean).length;
  assert.equal(draws, 4);
});

test('a camera move draws the map on that frame', () => {
  const hold = createShadowHold();
  hold.due(still());
  const moved = still();
  moved.view[12] += 0.01;
  assert.equal(hold.due(moved), true);
  assert.equal(hold.due(moved), false);
});

test('a lens change draws the map', () => {
  const hold = createShadowHold();
  hold.due(still());
  const zoom = still();
  zoom.proj[0] += 0.001;
  assert.equal(hold.due(zoom), true);
});

test('a sun move draws the map', () => {
  const hold = createShadowHold();
  hold.due(still());
  assert.equal(hold.due({ ...still(), sun: [0.001, 1, 0] }), true);
});

test('busy frames (havoc, fast time) draw the map every frame', () => {
  const hold = createShadowHold();
  const busy = { ...still(), busy: true };
  assert.deepEqual([hold.due(busy), hold.due(busy), hold.due(busy)], [true, true, true]);
});

test('dirty() draws the map on the next frame', () => {
  const hold = createShadowHold();
  hold.due(still());
  hold.due(still());
  hold.dirty();
  assert.equal(hold.due(still()), true);
});

test('drift under the tolerance counts as still', () => {
  const hold = createShadowHold();
  hold.due(still());
  const drift = still();
  drift.view[12] += 1e-7;
  assert.equal(hold.due(drift), false);
});
