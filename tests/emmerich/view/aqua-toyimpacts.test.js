import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fieldUV } from '../../../emmerich/src/view/aqua/impact.js';
import { createSleep, rimWidth, HOLD } from '../../../emmerich/src/view/aqua/impact.js';
import { RIPPLE_WINDOW, DEBRIS, createLimiter, waterHits, ringOf, wetDepth, drainHits } from '../../../emmerich/src/view/aqua/toyimpacts.js';
import { HALF } from '../../../emmerich/src/sim/grid.js';

test('the ripple window maps the whole slab onto 0 to 1', () => {
  assert.equal(RIPPLE_WINDOW.size, 2 * HALF);
  assert.deepEqual(fieldUV(-HALF, -HALF, RIPPLE_WINDOW), [0, 0]);
  assert.deepEqual(fieldUV(HALF, HALF, RIPPLE_WINDOW), [1, 1]);
  assert.deepEqual(fieldUV(0, 0, RIPPLE_WINDOW), [0.5, 0.5]);
  // A moved window maps its centre to the middle.
  assert.deepEqual(fieldUV(100, -50, { size: 1200, centre: { x: 100, z: -50 } }), [0.5, 0.5]);
  const [u] = fieldUV(HALF + 10, 0, RIPPLE_WINDOW);
  assert.ok(u > 1);
});

const sea = (x) => (x > 0 ? 20 : 0);

test('only fresh hits in water make rings, each once', () => {
  const seen = new WeakSet();
  const events = [
    { type: 'blast', tick: 100, a: 100, x: 300, z: 0 },
    { type: 'blast', tick: 100, a: 60, x: -300, z: 0 },
    { type: 'blast', tick: 80, a: 60, x: 300, z: 10 },
    { type: 'meteor.impact', tick: 100, a: 100, x: 300, z: 0 },
    { type: 'debris.splash', tick: 100, a: 1.2, x: 400, z: 0 },
    { type: 'debris.splash', tick: 100, a: 0.2, x: 400, z: 0 },
  ];
  const hits = waterHits(events, { seen, tick: 101, depthOf: sea });
  assert.deepEqual(hits.map((h) => [h.x, h.debris]), [[300, false], [400, true]]);
  assert.equal(hits[0].R, 50);
  // A second look finds nothing new.
  assert.equal(waterHits(events, { seen, tick: 102, depthOf: sea }).length, 0);
});

test('a hit at the shore counts when water lies within half its radius', () => {
  assert.equal(wetDepth(sea, -10, 0, 40), 20);
  assert.equal(wetDepth(sea, -30, 0, 40), 0);
});

test('every ring is at least three texels wide', () => {
  const r = ringOf({ type: 'debris.splash', a: DEBRIS.minSize });
  assert.ok(r.R >= (3 * RIPPLE_WINDOW.size) / 512);
  assert.equal(ringOf({ type: 'debris.splash', a: DEBRIS.minSize / 2 }), null);
  assert.equal(ringOf({ type: 'shell.fired', a: 10 }), null);
});

test('the limiter allows a burst, then its rate', () => {
  const L = createLimiter(10, 3);
  assert.deepEqual([L.take(0), L.take(0), L.take(0), L.take(0)], [true, true, true, false]);
  // A tenth of a second earns one more.
  assert.equal(L.take(0.1), true);
  assert.equal(L.take(0.1), false);
  // A long wait refills only up to the burst.
  assert.deepEqual([L.take(5), L.take(5), L.take(5), L.take(5)], [true, true, true, false]);
  L.reset();
  assert.equal(L.take(5), true);
});

test('a field woken only by wakes steps, then clears once and sleeps', () => {
  const s = createSleep();
  // A fresh field has nothing to do: it clears once, then rests.
  assert.equal(s.tick(0.1, false), 'clear');
  assert.equal(s.tick(0.1, false), 'rest');
  // A wake mark wakes it, even from sleep.
  s.wake(HOLD.wake);
  assert.equal(s.idle, false);
  assert.equal(s.tick(1, true), 'step');
  // The marks die; the hold keeps it stepping.
  assert.equal(s.tick(HOLD.wake - 2, false), 'step');
  assert.equal(s.tick(2, false), 'clear');
  assert.equal(s.idle, true);
  assert.equal(s.tick(1, false), 'rest');
});

test('the wake hold lets a wake fade below 0.1 % before the clear', () => {
  // The step keeps 0.9985 of the height, 60 steps a second.
  assert.ok(0.9985 ** (60 * HOLD.wake) < 1e-3);
});

test('the soft rim crest is never under 1.5 texels', () => {
  const dx = RIPPLE_WINDOW.size / 512;
  assert.equal(rimWidth(50, dx), 0.18);
  assert.ok(Math.abs(rimWidth(9, dx) * 9 - 1.5 * dx) < 1e-9);
});

test('hits over the frame budget carry over to the next frame', () => {
  const q = [1, 2, 3, 4, 5].map((k) => ({ k, debris: k === 2 }));
  const got = [];
  // The debris hit is refused and dropped; three others stamp.
  assert.equal(drainHits(q, 3, (h) => !h.debris, (h) => got.push(h.k)), 3);
  assert.deepEqual(got, [1, 3, 4]);
  assert.deepEqual(q.map((h) => h.k), [5]);
  drainHits(q, 3, () => true, (h) => got.push(h.k));
  assert.deepEqual(got, [1, 3, 4, 5]);
  assert.equal(q.length, 0);
});

test('waterHits appends to the queue it is given', () => {
  const q = [{ k: 0 }];
  const out = waterHits([{ type: 'blast', tick: 1, a: 60, x: 100, z: 0 }], { seen: new WeakSet(), tick: 1, depthOf: () => 5 }, q);
  assert.equal(out, q);
  assert.equal(q.length, 2);
});
