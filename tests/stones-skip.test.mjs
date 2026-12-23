// Skipping stones: the skip rule, the speed loss and the flick reading.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLAT, launch, skipsOff, step, STONES } from '../stones/src/skip.ts';
import { aimAt, flick } from '../stones/src/flick.ts';

const deg = d => d * Math.PI / 180;
const run = (f, dt, stone = FLAT) => {
  const touches = [];
  for (let i = 0; i < 4000 && !f.sunk; i++) touches.push(...step(f, stone, dt));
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

test('flat skips most, round hops highest, heavy stays lowest', () => {
  // The top height of the first hop, from the up speed after one touch.
  const throwOf = stone => {
    const f = launch({ speed: 18, pitch: deg(4), heading: 0 }, 0, 0.64, 0);
    let hop = 0;
    for (let i = 0; i < 4000 && !f.sunk; i++) {
      step(f, stone, 1 / 240);
      if (f.skips === 1) hop = Math.max(hop, f.y);
    }
    return { skips: f.skips, hop, far: -f.z };
  };
  const { flat, round, heavy } = Object.fromEntries(Object.entries(STONES).map(([id, s]) => [id, throwOf(s)]));
  assert.ok(flat.skips > heavy.skips && heavy.skips > round.skips, JSON.stringify({ flat, round, heavy }));
  assert.ok(round.skips >= 2);
  assert.ok(round.hop > flat.hop && flat.hop > heavy.hop);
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

// A 1000 px tall stage.
const path = (x1, y1, x2, y2, ms = 80) => [
  { t: 0, x: x1, y: y1 }, { t: ms / 2, x: (x1 + x2) / 2, y: (y1 + y2) / 2 }, { t: ms, x: x2, y: y2 },
];

test('the flick speed sets the stone speed', () => {
  const slow = flick(path(500, 860, 500, 740), 1000, 0);
  const fast = flick(path(500, 940, 500, 700), 1000, 0);
  assert.ok(fast.speed > slow.speed);
});

test('where you let go does not change the launch angle', () => {
  const low = flick(path(500, 940, 500, 700), 1000, 0);
  const high = flick(path(500, 300, 500, 60), 1000, 0);
  assert.equal(low.pitch, high.pitch);
  const f = launch(high, 0, 0.6, 0);
  run(f, 1 / 60);
  assert.ok(f.skips >= 8);
});

test('the aim follows the pointer, at most 35 degrees', () => {
  assert.equal(aimAt(500, 1000, 800, 48), 0);
  // The lens puts 45 degrees this far from the centre.
  const focal = 400 / Math.tan(deg(24));
  assert.ok(Math.abs(aimAt(500 + focal * Math.tan(deg(10)), 1000, 800, 48) - deg(10)) < 1e-9);
  assert.ok(Math.abs(aimAt(-4000, 1000, 800, 48) + deg(35)) < 1e-9);
});

test('the lean of the flick does not turn the stone', () => {
  const t = flick(path(400, 940, 600, 700), 1000, deg(12));
  assert.equal(t.heading, deg(12));
});

test('a hold before release, or a backward flick, throws nothing', () => {
  const held = [...path(500, 900, 500, 700), { t: 400, x: 500, y: 700 }];
  assert.equal(flick(held, 1000, 0), null);
  assert.equal(flick(path(500, 700, 500, 940), 1000, 0), null);
});
