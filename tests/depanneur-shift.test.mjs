import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DARK, OPEN, createShift, stateAt, clockText } from '../depanneur/src/night/shift.ts';
import { doorCrossed, visitsAt } from '../depanneur/src/night/visits.ts';
import { turnAt } from '../depanneur/src/night/traffic.ts';
import { walksAt } from '../depanneur/src/night/walks.ts';

test('the chime follows customer changes, including a shared doorway at 22:36', () => {
  const shift = createShift();
  let rings = 0;
  while (shift.hour < 24.5) {
    const before = shift.hour;
    shift.step(.093);
    const changed = visitsAt(before).customer?.row !== visitsAt(shift.hour).customer?.row;
    const ring = doorCrossed(before, shift.hour);
    assert.equal(ring, changed, clockText(shift.hour));
    if (ring) rings++;
  }
  assert.equal(rings, 21);
  assert.ok(doorCrossed(22.5999, 22.6));
  assert.ok(!doorCrossed(22.6, 22.6001));
  assert.ok(!doorCrossed(23, 21));
});

test('both turns sweep the door before the red reflection crosses the road', () => {
  for (const front of [true, false]) {
    assert.equal(turnAt(-1, front), null);
    let last, crossed = false;
    for (let i = 1; i < 120; i++) {
      const at = turnAt(i / 10, front);
      if (last) assert.ok(Math.hypot(at.x - last.x, at.z - last.z) < .37);
      // Closest approach of the beam axis to the middle of the door.
      const reach = (-.95 - at.x) * at.dx + (-.95 - at.z) * at.dz;
      if (reach > 0 && Math.hypot(at.x + reach * at.dx + .95, at.z + reach * at.dz + .95) < .6) {
        assert.ok(at.white > .9 && !at.red);
        crossed = true;
      }
      if (at.red > 0) assert.ok(crossed);
      last = at;
    }
    assert.ok(crossed);
    assert.ok(turnAt(9, front).red > .9);
    assert.equal(last.white + last.red, 0);
    assert.equal(turnAt(13, front), null);
  }
});

test('the driver creeps before accelerating and straightens after a small correction', () => {
  const travel = t => {
    const a = turnAt(t, true), b = turnAt(t + .45, true);
    return Math.hypot(b.x - a.x, b.z - a.z);
  };
  assert.ok(travel(1) > 1 && travel(2.68) < .16 && travel(5) > 1.5);
  for (const front of [true, false]) {
    const across = front ? 'dz' : 'dx';
    assert.ok(turnAt(6.55, front)[across] > .02);
    assert.ok(Math.abs(turnAt(8, front)[across]) < 1e-6);
    for (let i = 1; i < 120; i++) {
      const { white, red } = turnAt(i / 10, front);
      assert.equal(white * red, 0);
    }
  }
});

test('customers keep their coat across the threshold and walkers pass without overlap', () => {
  let visits = 0, lastCustomer;
  const arrivals = new Set(), departures = new Set(), durations = new Set();
  const direction = p => p.x < -8 ? 'front' : p.z < -8 ? 'side' : p.x > 9 ? 'east' : 'south';
  let start = -1;
  let previous = {};
  for (let tick = 0; tick < 210 * 30; tick++) {
    const minute = tick / 30, hour = 21 + minute / 60;
    const { customer } = visitsAt(hour);
    const street = walksAt(hour);
    const { arriving, leaving, passing } = street;
    for (const [key, p] of Object.entries(street)) {
      const old = previous[key];
      if (old && p) assert.ok(Math.hypot(old.x - p.x, old.z - p.z) < .15, `${key} jumped at ${minute}`);
      if (p && customer) assert.notEqual(p.row, customer.row, `same coat inside and out at ${minute}`);
    }
    previous = street;
    if (customer?.row !== lastCustomer) {
      if (lastCustomer) {
        assert.equal(walksAt(hour + .8 / 60).leaving.row, lastCustomer);
        durations.add(Math.round(minute - start));
      }
      if (customer) {
        if (tick) assert.equal(walksAt(hour - .5 / 60).arriving.row, customer.row);
        if (tick) start = minute;
        visits++;
      }
    }
    if (arriving?.step === 0) arrivals.add(direction(arriving));
    if (leaving && leaving.opacity < 1 && leaving.step > 2) departures.add(direction(leaving));
    lastCustomer = customer?.row;
    for (const [a, b] of [[arriving, leaving], [arriving, passing], [passing, leaving]]) {
      if (a && b) {
        assert.notEqual(a.row, b.row, `same coat twice at ${minute}`);
        assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .45, `overlap at ${minute}`);
      }
    }
    if (minute > 126) assert.ok(!arriving && !leaving);
  }
  assert.equal(visits, 13);
  assert.equal(arrivals.size, 4);
  assert.equal(departures.size, 4);
  assert.ok(durations.size >= 3);
  assert.ok(walksAt(24).passing);
});

test('a busier last half-hour, then the clerk closes alone', () => {
  const occupied = hour => Array.from({ length: 30 }, (_, i) => visitsAt(hour + (i + .5) / 60).customer).filter(Boolean).length;
  assert.ok(occupied(22.5) > occupied(21));
  assert.equal(visitsAt(23).customer, null);
  assert.ok(visitsAt(23).clerk);
  assert.ok(visitsAt(23 + 6 / 60).clerk);
  assert.deepEqual(visitsAt(OPEN + DARK / 60), { clerk: null, customer: null });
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

test('at closing the card turns, then each light goes off in its turn', () => {
  const at = minute => stateAt(23 + minute / 60), all = s => [s.fridge, s.neon, s.sign, ...s.rows];
  assert.deepEqual(all(at(-.01)), [1, 1, 1, 1, 1, 1]);
  assert.ok(at(-.01).open && at(-.01).card === 0 && !at(0).open);
  // The minute when each one is dark: fridge, card, neon, box, back, middle and front.
  const dark = [s => s.fridge, s => 1 - s.card, s => s.neon, s => s.sign, s => s.rows[2], s => s.rows[1], s => s.rows[0]].map(light => {
    let minute = -.1;
    while (light(at(minute)) > .001 && minute < 9) minute += .01;
    return minute;
  });
  assert.deepEqual(dark, [...dark].sort((a, b) => a - b));
  assert.ok(Math.abs(OPEN * 60 + DARK - 23 * 60 - dark.at(-1)) < .05);
  assert.deepEqual(all(stateAt(24.5)), [0, 0, 0, 0, 0, 0]);
  assert.equal(stateAt(24.5).card, 1);
});

test('no light at closing blinks more than three times a second', () => {
  // One toy minute takes 480 / 210 seconds.
  const long = 480 / 210, step = 1 / 240;
  for (const light of [s => s.neon, s => s.sign, s => s.rows[0]]) {
    const dips = [];
    for (let t = 0, last = 1, low = false; t < 8 * long; t += step) {
      const v = light(stateAt(23 + t / long / 60));
      if (v < last - .1 && !low) { dips.push(t); low = true; } else if (v > last + .1) low = false;
      last = v;
    }
    assert.ok(dips.length >= 1 && dips.length <= 3);
    for (let i = 3; i < dips.length; i++) assert.ok(dips[i] - dips[i - 3] > 1);
  }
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
  assert.equal(stateAt(shift.hour).fridge, 1);
});
