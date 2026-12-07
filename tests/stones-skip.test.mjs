// Skipping stones: the skip rule, the speed loss and the flick reading.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLAT, launch, skipsOff, step } from '../stones/src/skip.ts';
import { flick } from '../stones/src/flick.ts';

const deg = d => d * Math.PI / 180;
const run = (f, dt) => {
  const touches = [];
  for (let i = 0; i < 4000 && !f.sunk; i++) touches.push(...step(f, FLAT, dt));
  return touches;
};

test('a skip needs speed over 2.5 and an entry under 20 degrees', () => {
  assert.equal(skipsOff(10, 10 * Math.tan(deg(19))), true);
  assert.equal(skipsOff(10, 10 * Math.tan(deg(21))), false);
  assert.equal(skipsOff(2.4, 0.1), false);
});

test('a skip keeps 0.85 of the speed and lifts at 0.55', () => {
  const f = { x: 0, y: 0.001, z: 0, vx: 0, vy: -1, vz: -10, skips: 0, sunk: false };
  const [t] = step(f, FLAT, 0.0012);
  assert.equal(t.skip, true);
  assert.ok(Math.abs(f.vz + 8.5) < 1e-9);
  const down = Math.sqrt(1 + 2 * 9.8 * 0.001);
  const after = 0.0012 - (down - 1) / 9.8;
  assert.ok(Math.abs(f.vy - (down * 0.55 - 9.8 * after)) < 1e-9);
});

test('a fast flat throw skips several times, then sinks', () => {
  const f = launch({ speed: 15, pitch: 0, heading: 0 }, 0, 0.6, 0);
  const touches = run(f, 1 / 60);
  assert.ok(f.skips >= 8);
  assert.equal(touches.at(-1).skip, false);
  assert.equal(touches.length, f.skips + 1);
  assert.deepEqual(touches.slice(0, -1).map(t => t.n), Array.from({ length: f.skips }, (_, i) => i + 1));
});

test('a lob sinks at once', () => {
  const f = launch({ speed: 12, pitch: deg(28), heading: 0 }, 0, 0.6, 0);
  run(f, 1 / 60);
  assert.equal(f.skips, 0);
});

test('the frame rate does not change the count', () => {
  const a = launch({ speed: 14, pitch: deg(5), heading: 0 }, 0, 0.6, 0);
  const b = launch({ speed: 14, pitch: deg(5), heading: 0 }, 0, 0.6, 0);
  run(a, 1 / 20);
  run(b, 1 / 240);
  assert.equal(a.skips, b.skips);
  assert.ok(Math.abs(a.z - b.z) < 1e-6);
});

// A 1000 px tall stage; the press is at y 700.
const press = { x: 500, y: 700 };
const path = (x1, y1, x2, y2, ms = 80) => [
  { t: 0, x: x1, y: y1 }, { t: ms / 2, x: (x1 + x2) / 2, y: (y1 + y2) / 2 }, { t: ms, x: x2, y: y2 },
];

test('the flick speed sets the stone speed', () => {
  const slow = flick(path(500, 860, 500, 740), press, 1000);
  const fast = flick(path(500, 940, 500, 700), press, 1000);
  assert.ok(fast.speed > slow.speed);
});

test('a low release throws flat; a high release lobs, at most 30 degrees', () => {
  assert.equal(flick(path(500, 940, 500, 700), press, 1000).pitch, 0);
  assert.ok(Math.abs(flick(path(500, 640, 500, 400), press, 1000).pitch - deg(22.5)) < 1e-9);
  assert.ok(Math.abs(flick(path(500, 300, 500, 60), press, 1000).pitch - deg(30)) < 1e-9);
});

test('the sideways part sets the heading', () => {
  assert.ok(flick(path(450, 940, 550, 700), press, 1000).heading > 0);
  assert.ok(flick(path(550, 940, 450, 700), press, 1000).heading < 0);
});

test('a hold before release, or a backward flick, throws nothing', () => {
  const held = [...path(500, 900, 500, 700), { t: 400, x: 500, y: 700 }];
  assert.equal(flick(held, press, 1000), null);
  assert.equal(flick(path(500, 700, 500, 940), press, 1000), null);
});
