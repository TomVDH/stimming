import test from 'node:test';
import assert from 'node:assert/strict';
import { BUS, lamp, lengthOf, LIGHTS, LONG, makeTraffic, PATHS, pose } from '../transit/src/traffic.ts';
import { DOOR } from '../transit/src/dims.ts';
import { makeRail } from '../transit/src/rail.ts';

const DT = 1 / 30;

test('each path is one smooth line', () => {
  for (const [id, p] of Object.entries(PATHS)) for (let s = -5; s < lengthOf(p) + 5; s += 0.5) {
    const a = pose(id, s), b = pose(id, s + 0.5);
    assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 0.5) < 0.01, `${id} ${s}`);
    assert.ok(a.dx * b.dx + a.dz * b.dz > 0.99, `${id} ${s}`);
  }
});

test('one group at most has a light that is not red', () => {
  for (let t = 0; t < 200; t += 0.1) assert.ok(Object.keys(LIGHTS.green).filter(g => lamp(g, t) !== 'red').length <= 1, `${t}`);
});

test('ten minutes: no vehicle touches another, none runs a red light, all move on', () => {
  const T = makeTraffic(), R = makeRail(), far = T.all.map(() => 0), last = T.all.map(a => [a.path, a.s]);
  for (let i = 0; i < 600 / DT; i++) {
    T.step(DT);
    R.step(DT, T);
    T.all.forEach((a, k) => {
      const p = PATHS[a.path];
      if (!a.out && last[k][0] === a.path && a.s > last[k][1]) {
        far[k] += a.s - last[k][1];
        if (last[k][1] < p.line && a.s >= p.line) assert.notEqual(lamp(p.group, T.t), 'red', `${a.path} at ${T.t}`);
      }
      last[k] = [a.path, a.s];
    });
    if (i % 10) continue;
    // Each body is a row of points; two bodies keep 1.8 m between their points.
    const rows = T.all.map(a => a.out ? [] : Array.from({ length: Math.ceil(a.long) }, (_, n) => pose(a.path, a.s - 0.9 - n * (a.long - 1.8) / (Math.ceil(a.long) - 1))));
    for (let a = 0; a < rows.length; a++) for (let b = a + 1; b < rows.length; b++) for (const p of rows[a]) for (const q of rows[b]) {
      if (Math.hypot(p.x - q.x, p.z - q.z) < 1.8) assert.fail(`${T.all[a].path} ${T.all[a].kind} and ${T.all[b].path} ${T.all[b].kind} at ${T.t.toFixed(1)} s, x ${p.x.toFixed(1)} z ${p.z.toFixed(1)}`);
    }
  }
  far.forEach((d, k) => assert.ok(d > 400, `${T.all[k].path} ${T.all[k].kind} went ${d.toFixed(0)} m`));
});

test('five minutes: a bus opens its doors at its stop only and shuts them before it moves', () => {
  const T = makeTraffic(), buses = T.all.filter(a => a.kind in BUS.doors), opened = new Set();
  for (let i = 0; i < 300 / DT; i++) {
    const was = buses.map(a => a.door);
    T.step(DT);
    buses.forEach((a, k) => {
      assert.ok(Math.abs(a.door - was[k]) <= DT / DOOR.time + 1e-9);
      if (a.v > 0 || a.out) assert.ok(a.door < 1e-9, `${a.kind} moves with door ${a.door}`);
      if (a.door === 1) opened.add(a.path);
    });
  }
  assert.deepEqual([...opened].sort(), ['eastKerb', 'westKerb']);
  T.all.filter(a => !(a.kind in BUS.doors)).forEach(a => assert.equal(a.door, 0));
});

test('the doors of a bus keep clear of its wheels, its bellows and its ends', () => {
  const axles = [BUS.front - BUS.axle, BUS.front + BUS.axle];
  for (const [kind, doors] of Object.entries(BUS.doors)) for (const d of doors) {
    assert.ok(d - 0.62 > 0.6 && d + 0.62 < LONG[kind] - 0.2, `${kind} ${d}`);
    for (const x of kind === 'bendy' ? [...axles, BUS.last] : axles) assert.ok(Math.abs(d - x) > 0.62 + 0.54, `${kind} ${d} and the wheel at ${x}`);
    if (kind === 'bendy') assert.ok(Math.abs(d - BUS.joint) > 0.62 + BUS.fold, `${d} and the bellows`);
  }
});
