import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShift, stateAt, clockText } from '../depanneur/src/night/shift.ts';
import { visitsAt } from '../depanneur/src/night/visits.ts';

test('a busier last half-hour, then the clerk closes alone', () => {
  const occupied = hour => Array.from({ length: 30 }, (_, i) => visitsAt(hour + (i + .5) / 60).customer).filter(Boolean).length;
  assert.ok(occupied(22.5) > occupied(21));
  assert.equal(visitsAt(23).customer, null);
  assert.ok(visitsAt(23).clerk);
  assert.deepEqual(visitsAt(23 + 2 / 60), { clerk: null, customer: null });
  assert.deepEqual(visitsAt(24.5), { clerk: null, customer: null });
});

test('customers clear both racks and the counter on the way to the till', () => {
  const builds = new Set();
  for (let tick = 0; tick < 120 * 20; tick++) {
    const { customer: p, clerk } = visitsAt(21 + tick / 1200);
    if (!p) continue;
    assert.ok(p.x + p.z < -1.9 && p.z > -5.9);
    assert.ok(p.x < -1.75 || p.z > -2.95, 'inside the counter');
    for (const z of [-2.05, -4.04]) assert.ok(p.x > -2.14 || Math.abs(p.z - z) > .45, 'inside a rack');
    if (p.frame === 15) {
      assert.ok(clerk.x > -.67 && p.x < -1.59 && Math.abs(p.z - clerk.z) < .85);
      builds.add(p.row);
    }
  }
  assert.equal(builds.size, 5);
});

test('closing time and the three rows', () => {
  assert.equal(stateAt(22.99).sign, true);
  assert.equal(stateAt(23.01).sign, false);
  assert.equal(stateAt(23.01).fridge, false);
  assert.deepEqual(stateAt(23).rows, [true, true, false]);
  assert.deepEqual(stateAt(23 + 1/60).rows, [true, false, false]);
  assert.deepEqual(stateAt(23 + 2/60).rows, [false, false, false]);
});

test('eight minutes to half past midnight, with no catch-up after sleep', () => {
  const shift = createShift();
  shift.step(3600);
  assert.ok(Math.abs(shift.hour - 21 - 3.5/4800) < 1e-10);
  for (let i = 1; i < 4800; i++) shift.step(0.1);
  assert.equal(shift.hour, 24.5);
  assert.equal(clockText(shift.hour), '00:30');
  shift.set(24);
  assert.equal(clockText(shift.hour), '00:00');
  shift.set(21);
  assert.equal(stateAt(shift.hour).fridge, true);
});
