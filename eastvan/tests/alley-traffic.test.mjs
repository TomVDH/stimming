// Tests for the alley's traffic: the lanes from Blender, and the drivers on them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Vector3 } from 'three';
import { KINDS, POOL, busyAt, makeFlow, poseAt } from '../alley-traffic.js';

const raw = gunzipSync(readFileSync(new URL('../data/alley.bin.gz', import.meta.url))), head = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)));

test('five streets cross the alley, each with a lane both ways', () => {
  assert.deepEqual(head.streets.map(s => s.far), [94, 184, 249, 415, 519]);
  assert.deepEqual(head.streets.filter(s => s.drive).map(s => s.far), [184]);
  for (const { far, lanes } of head.streets) {
    assert.equal(lanes.length, 2);
    // The middle of each lane lies in the alley, at the street's distance from the eye.
    for (const l of lanes) assert.ok(Math.abs(Math.hypot(l[24][0], l[24][2]) - far) < 2.5);
    const [a, b] = lanes.map(l => new Vector3(...l.at(-1)).sub(new Vector3(...l[0])).normalize());
    assert.ok(a.dot(b) < -0.99, 'the lanes run against each other');
  }
});

test('the parked cars stand on their wheels, apart from each other', () => {
  const spots = Object.entries(head.places).filter(([k]) => k.startsWith('parked ')).map(([, p]) => p);
  assert.equal(spots.length, 14);
  for (const [i, a] of spots.entries()) {
    assert.ok(a.up[1] > 0.95);
    for (const b of spots.slice(i + 1)) assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) > 5.2);
  }
});

test('the picture opens with a car in view on the first street', () => {
  const { lanes } = makeFlow(head.streets);
  assert.ok(lanes.filter(l => l.far === 94).some(l => l.cars.some(c => Math.abs(c.s - c.long / 2 - l.long / 2) < 1.3)));
});

test('ten minutes of traffic: no car meets another, no copy serves two cars, and one bus runs on Commercial Diversion', () => {
  const flow = makeFlow(head.streets);
  let buses = 0, cars = 0, had = false;
  for (let t = 0; t < 600; t += 0.25) {
    flow.run(0.25);
    const used = new Set();
    let bus = 0;
    for (const { cars: list, far } of flow.lanes) {
      cars = Math.max(cars, list.length);
      list.forEach((c, i) => {
        assert.ok(Number.isFinite(c.s) && c.v >= 0 && c.v < 15.5);
        if (i) assert.ok(list[i - 1].s - list[i - 1].long > c.s, 'a gap stays');
        if (c.kind === 'coach') { bus++; assert.equal(far, 184); return; }
        const key = `${c.kind} ${c.slot}`;
        assert.ok(KINDS.includes(c.kind) && c.slot < POOL && !used.has(key));
        used.add(key);
      });
    }
    assert.ok(bus < 2);
    if (bus && !had) buses++;
    had = bus > 0;
  }
  assert.ok(buses >= 2 && buses <= 4, String(buses));
  assert.ok(cars > 1);
});

test('the same seed gives the same traffic, and a car moves smoothly along its lane', () => {
  const told = f => JSON.stringify(f.lanes.map(l => l.cars.map(c => [c.kind, c.s])));
  const [a, b] = [makeFlow(head.streets, 7), makeFlow(head.streets, 7)];
  a.run(30); b.run(30);
  assert.equal(told(a), told(b));
  const lane = a.lanes[0], p = new Vector3(), q = new Vector3(), way = new Vector3();
  for (let s = 0.5; s < lane.long; s += 0.5) {
    poseAt(lane, s - 0.5, p, way); poseAt(lane, s, q, way);
    assert.ok(Math.abs(p.distanceTo(q) - 0.5) < 0.02 && Math.abs(way.length() - 1) < 1e-9);
  }
});

test('an hour of traffic at the evening peak has real numbers and real speeds', () => {
  const flow = makeFlow(head.streets), met = {}, speeds = {}, known = new Set();
  for (let t = 0; t < 3600; t += 0.5) {
    flow.run(0.5);
    for (const { cars, far } of flow.lanes) for (const c of cars) {
      if (c.kind === 'coach' || known.has(c)) continue;
      if (c.s < 40) continue;
      known.add(c);
      met[far] = (met[far] ?? 0) + 1;
      (speeds[far] ??= []).push(c.v * 3.6);
    }
  }
  const mean = far => speeds[far].reduce((s, v) => s + v, 0) / speeds[far].length;
  // Commercial Diversion is a main road; the others are quiet local streets.
  assert.ok(met[184] > 550 && met[184] < 1100, String(met[184]));
  assert.ok(mean(184) > 41 && mean(184) < 54, String(mean(184)));
  for (const far of [94, 249, 415, 519]) {
    assert.ok(met[far] > 20 && met[far] < 95, `${far}: ${met[far]}`);
    assert.ok(mean(far) > 26 && mean(far) < 36, `${far}: ${mean(far)}`);
  }
});

test('the streets are quiet at night and full at the evening peak', () => {
  assert.equal(busyAt(17), 1);
  assert.ok(busyAt(3) < 0.1 && busyAt(22.4) < 0.4 && busyAt(13) > 0.6);
  assert.ok(Math.abs(busyAt(23.999) - busyAt(0)) < 0.01);
});
