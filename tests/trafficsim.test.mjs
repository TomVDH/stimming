import test from 'node:test';
import assert from 'node:assert/strict';
import { bendTop, canStop, chance, comeIn, follow, lampAt, pen, poseOn, sharedLane } from '../shared/trafficsim.ts';

const CAR = { top: 14, a: 2, b: 2.4, side: 2.9 };
const car = (s, v = 0) => ({ s, v, a: 0, keen: 1, think: 0, long: 4.5 });

test('a pen draws one smooth line, and a pose runs on past both ends', () => {
  const p = pen(0, 0, 1, 0);
  p.to(20);
  p.bend(1, 10);
  p.square();
  p.to(40);
  const c = p.chain();
  for (let s = -5; s < c.long + 5; s += 0.5) {
    const a = poseOn(c, s, {}), b = poseOn(c, s + 0.5, {});
    assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 0.5) < 0.01, `${s}`);
  }
  assert.ok(Math.abs(poseOn(c, c.long, {}).x - 30) < 1e-9);
});

test('two paths share a lane until they part', () => {
  const a = pen(0, 0, 1, 0), b = pen(0, 0, 1, 0);
  a.to(100);
  b.to(50);
  b.bend(1, 10);
  b.square();
  b.to(60);
  const lane = sharedLane(a.chain(), b.chain(), 0, 0);
  assert.equal(lane.from, -Infinity);
  assert.ok(lane.upTo > 52 && lane.upTo < 60, `${lane.upTo}`);
});

test('a row of cars stops behind a line with a gap, and none touches the next', () => {
  const row = [car(0, 12), car(-20, 12), car(-40, 12)], rnd = chance(5);
  for (let i = 0; i < 1800; i++) row.forEach((a, k) => {
    const lead = row[k - 1], ahead = lead ? { gap: lead.s - lead.long - a.s, v: lead.v } : { gap: 101 - a.s, v: 0 };
    assert.ok(ahead.gap > 0.5, `${k} at ${i}`);
    follow(a, ahead, CAR, CAR.top, 1 / 30, rnd);
  });
  for (const a of row) assert.ok(a.v < 0.05);
  assert.ok(row[0].s > 97 && row[0].s < 100.5, `${row[0].s}`);
});

test('a driver slows for a bend, comes in no faster than the space allows, and knows its brakes', () => {
  const bend = [{ s: 30, x: 0, z: 0, dx: 1, dz: 0, long: 10, r: 6, turn: 1 }];
  assert.ok(bendTop(car(29), bend, CAR, 14) < 5);
  assert.equal(bendTop(car(60), bend, CAR, 14), 14);
  assert.ok(comeIn({ gap: 9, v: 0 }, CAR) < comeIn({ gap: 60, v: 0 }, CAR));
  assert.ok(canStop(10, 40, 3, 0.5) && !canStop(10, 10, 3, 0.5));
});

test('one group at most has a light that is not red', () => {
  const plan = { turns: ['a', 'b'], green: { a: 5, b: 7 }, yellow: 3, clear: 2 };
  for (let t = 0; t < 60; t += 0.1) assert.ok(['a', 'b'].filter(g => lampAt(plan, g, t) !== 'red').length <= 1);
});
