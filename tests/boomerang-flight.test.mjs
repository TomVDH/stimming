// Boomerang: the flight loop, the catch window and the flick.
import test from 'node:test';
import assert from 'node:assert/strict';
import { attempt, catchable, drift, FLIGHT, launch, nextWind, step, throwFrom, velocity } from '../boomerang/src/flight.ts';

const DT = 1 / 240;
const EYE = 1.7;
// Flies one throw and records the way home.
function fly(heading, speed) {
  const b = launch(heading, speed);
  let near = Infinity, top = 0, window = 0;
  for (let i = 0; i < 20 / DT && b.mode !== 'rest'; i++) {
    step(b, DT);
    top = Math.max(top, b.y);
    if (b.turned > Math.PI && b.turned < Math.PI * 2.5) near = Math.min(near, Math.hypot(b.x, b.y - FLIGHT.hand, b.z));
    if (catchable(b, EYE)) window += DT;
  }
  return { b, near, top, window };
}

test('an ideal throw with no wind returns within 2 m of the start', () => {
  const r = fly(0, FLIGHT.ideal);
  assert.ok(r.near < 2, `near ${r.near}`);
});

test('the loop climbs, and every heading comes home', () => {
  for (const h of [-0.8, 0, 0.8]) {
    const r = fly(h, FLIGHT.ideal);
    assert.ok(r.top > 3.5 && r.top < 8, `top ${r.top}`);
    assert.ok(r.near < 2);
  }
});

test('a normal flick gives a catch window of 0.15 s or more', () => {
  for (const flick of [1.6, 2.5, 4]) {
    const t = throwFrom(0, -flick);
    const r = fly(t.heading, t.speed);
    assert.ok(r.window > 0.15, `flick ${flick} window ${r.window}`);
  }
});

test('a weak throw and a wild throw cannot be caught', () => {
  assert.equal(fly(0, 10.5).window, 0);
  assert.equal(fly(0, 17).window, 0);
});

test('a missed boomerang lands and comes to rest', () => {
  const r = fly(0, FLIGHT.ideal);
  assert.equal(r.b.mode, 'rest');
});

test('no catch at the moment of the throw', () => {
  assert.equal(catchable(launch(0, FLIGHT.ideal), EYE), false);
});

test('only a forward flick throws', () => {
  assert.equal(throwFrom(0, 3), null);
  assert.equal(throwFrom(0, -0.2), null);
  assert.ok(throwFrom(1, -3).heading > 0);
});

test('the flick speed uses the last 80 ms only', () => {
  const s = [{ x: 0, y: 900, t: 0 }, { x: 0, y: 500, t: 940 }, { x: 0, y: 300, t: 1000 }];
  assert.ok(Math.abs(velocity(s, 1000).y + 200 / 0.06) < 1);
  assert.equal(velocity(s, 1200).y, 0);
});

// The miss distance from the eye on the way home, over the ground.
function pass(wind, aim) {
  const b = launch(aim, FLIGHT.ideal, drift(wind, 0, aim, 'light'));
  while (b.mode === 'air' && b.turned < Math.PI * 2) step(b, DT);
  return Math.hypot(b.x, b.z);
}

test('a wind pushes the return aside, and aim into it brings it back', () => {
  for (const level of [1, 2, 3]) {
    for (const side of [1, -1]) {
      const wind = { side, level };
      const straight = pass(wind, 0);
      const into = pass(wind, -side * [0, 0.265, 0.458, 0.65][level]);
      assert.ok(straight > 1, `straight ${straight}`);
      assert.ok(into < 0.4, `into ${into}`);
    }
  }
});

test('no wind gives no drift', () => {
  assert.deepEqual(drift({ side: 1, level: 0 }, 1, 0.5, 'off'), { x: 0, z: 0, gust: 0 });
});

test('each wind kind gives its own levels', () => {
  const last = { side: 1, level: 1 };
  assert.equal(nextWind('off', last, () => 0.5).level, 0);
  assert.equal(nextWind('light', last, () => 0.9).level, 1);
  assert.equal(nextWind('light', last, () => 0.9).side, 1);
  assert.equal(nextWind('gusty', last, () => 0.99).level, 3);
  assert.equal(nextWind('gusty', last, () => 0).level, 1);
});

test('a tap says why it fails', () => {
  const seen = new Set();
  const b = launch(0, FLIGHT.ideal);
  assert.equal(attempt(b, EYE), 'far');
  while (b.mode === 'air') { step(b, DT); seen.add(attempt(b, EYE)); }
  for (const r of ['far', 'early', 'catch', 'late']) assert.ok(seen.has(r), r);
  const high = launch(0, 15);
  const calls = new Set();
  while (high.mode === 'air' && high.turned < Math.PI * 2.2) { step(high, DT); calls.add(attempt(high, EYE)); }
  assert.ok(calls.has('high'));
  assert.ok(!calls.has('catch'));
});
