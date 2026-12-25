import test from 'node:test';
import assert from 'node:assert/strict';
import { GIVE, lengthOf, PATHS, PEOPLE, pose, POSTS, RING_SIGNS, STOP, TRAM_LIGHTS, WAYS } from '../transit/src/lanes.ts';
import { BUS, lamp, LIGHTS, LONG, makeTraffic, walk } from '../transit/src/traffic.ts';
import { AVENUE, BAYS, BUS_LANE, DOOR, LANES, LEFT, LINE, RING, SQUARE, STRIP } from '../transit/src/dims.ts';
import { makeRail } from '../transit/src/rail.ts';

const DT = 1 / 30;

test('each path and each track is one smooth line', () => {
  for (const [id, p] of Object.entries(WAYS)) for (let s = -5; s < lengthOf(p) + 5; s += 0.5) {
    const a = pose(id, s), b = pose(id, s + 0.5);
    assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 0.5) < 0.01, `${id} ${s}`);
    assert.ok(a.dx * b.dx + a.dz * b.dz > 0.99, `${id} ${s}`);
  }
});

test('at the roundabout each path keeps to the road, and passes its middle in a lane', () => {
  // A car needs 0.95 m on each side of its path.
  const half = 0.95, inside = (v, [a, b]) => v < a - half && v > b + half;
  for (const [id, p] of Object.entries(PATHS)) for (let s = 0; s < lengthOf(p); s += 0.25) {
    const { x, z } = pose(id, s), dx = Math.abs(x - RING.x), d = Math.hypot(dx, z - RING.z);
    if (z > -76 || d > 40) continue;
    assert.ok(d > RING.island + half, `${id} on the island at ${s}`);
    const road = d < RING.out - half || dx < RING.half - half || (inside(z, SQUARE.busOut) || inside(z, SQUARE.busIn));
    // The kerbs are round where an arm meets the ring.
    const corner = dx < RING.half + 4 && Math.abs(z - RING.z) < 20;
    assert.ok(road || corner, `${id} off the road at x ${x.toFixed(1)} z ${z.toFixed(1)}`);
    if (Math.abs(z - RING.z) < 0.1) assert.ok(Math.min(Math.abs(d - RING.inner), Math.abs(d - RING.outer)) < 0.05, `${id} passes at ${d.toFixed(1)} m`);
  }
  assert.ok(LEFT.in.kerb < SQUARE.busOut[0] - half && LEFT.out.kerb > SQUARE.busIn[1] + half);
});

test('each post with traffic lights stands past its stop line, before the junction, clear of all vehicles', () => {
  const past = { east: POSTS.east[0] - STOP.east, west: STOP.west - POSTS.west[0], north: STOP.north - POSTS.north[1], south: POSTS.south[1] - STOP.south };
  for (const [id, d] of Object.entries(past)) assert.ok(d > 0.1 && d < 1, `${id} ${d.toFixed(2)}`);
  const [K0, K1] = AVENUE.kerb, [R0, R1] = STRIP.road;
  for (const [id, [x, z]] of Object.entries(POSTS)) {
    assert.ok((x < K0 || x > K1) && (z > R0 || z < R1), `${id} on the road`);
    // Half a bus and the post's plinth.
    for (const w of Object.keys(WAYS)) for (let s = 0; s < lengthOf(WAYS[w]); s += 0.25) { const p = pose(w, s); assert.ok(Math.hypot(p.x - x, p.z - z) > 1.75, `${w} at the ${id} post`); }
  }
});

test('the posts for people and trams stand clear of all vehicles', () => {
  for (const { x, z, own } of [...PEOPLE, ...TRAM_LIGHTS]) {
    if (!own) continue;
    // Half a bus or a tram, and the post.
    for (const w of Object.keys(WAYS)) for (let s = 0; s < lengthOf(WAYS[w]); s += 0.25) { const p = pose(w, s), d = Math.hypot(p.x - x, p.z - z); assert.ok(d > 1.6, `${w} at the post ${x.toFixed(1)}, ${z.toFixed(1)}: ${d.toFixed(2)}`); }
    for (const line of Object.values(LINE)) assert.ok(Math.abs(z - line) > 1.6, `a tram at the post ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});

test('each arm of the ring has its signs on both sides, clear of all vehicles', () => {
  assert.equal(RING_SIGNS.length, 8);
  for (const { x, z, dx, dz } of RING_SIGNS) {
    // The ring lies ahead of the drivers who read them.
    assert.ok((RING.x - x) * dx + (RING.z - z) * dz > RING.out + 2);
    for (const w of Object.keys(WAYS)) for (let s = 0; s < lengthOf(WAYS[w]); s += 0.25) { const p = pose(w, s), d = Math.hypot(p.x - x, p.z - z); assert.ok(d > 1.7, `${w} at the sign ${x.toFixed(1)}, ${z.toFixed(1)}: ${d.toFixed(2)}`); }
  }
});

test('no car drives in a bus lane, and every bus on the main road does', () => {
  const T = makeTraffic(), [a, b] = [BUS_LANE.right[0] + 6, BUS_LANE.left[1]];
  let buses = 0;
  for (let i = 0; i < 300 / DT; i++) {
    T.step(DT);
    if (i % 5) continue;
    for (const v of T.all) if (!v.out) {
      const { x, z, dx } = pose(v.path, v.s), bus = v.kind === 'bus' || v.kind === 'bendy', right = Math.abs(z - LANES.right.kerb) < 1.6 && x > a && dx > 0.9, left = Math.abs(z - LANES.left.kerb) < 1.6 && x > b && dx < -0.9;
      if (right || left) { assert.ok(bus, `${v.kind} on ${v.path} at ${x.toFixed(1)}`); buses++; }
    }
  }
  assert.ok(buses > 200);
});

test('people get a green light each round, and time to get over before the cars come', () => {
  const round = Object.values(LIGHTS.green).reduce((s, g) => s + g + LIGHTS.yellow + LIGHTS.clear, 0), other = { main: ['avenue', 'avenueLeft'], avenue: ['main', 'mainLeft'] };
  // At 1.5 m a second, each road is over in this time.
  const wide = { main: (AVENUE.kerb[1] - AVENUE.kerb[0]) / 1.5, avenue: (STRIP.road[0] - STRIP.road[1]) / 1.5 };
  for (const [group, cars] of Object.entries(other)) {
    let on = 0;
    for (let t = 0; t < round; t += 0.1) if (walk(group, t)) {
      on += 0.1;
      for (let d = 0; d < wide[group]; d += 0.5) for (const c of cars) assert.notEqual(lamp(c, t + d), 'green', `${group} at ${t.toFixed(1)}: ${c} after ${d} s`);
    }
    assert.ok(on > 6, `${group}: ${on.toFixed(1)} s`);
  }
});

test('ten minutes: cars use the left road both ways, and some wait at each arm of the ring', () => {
  const T = makeTraffic(), waits = new Set(), done = new Set();
  for (let i = 0; i < 600 / DT; i++) {
    const was = T.all.map(a => a.s);
    T.step(DT);
    T.all.forEach((a, k) => {
      // A vehicle that left the road starts again.
      if (a.s < was[k]) done.add(a.path);
      const d = GIVE[a.path] - a.s;
      if (!a.out && a.v < 0.05 && d > 0 && d < 1.5) waits.add(PATHS[a.path].arm);
    });
  }
  for (const id of ['leftKerb', 'leftBack', 'southOut', 'eastOut']) assert.ok(done.has(id), id);
  assert.deepEqual([...waits].sort(), ['E', 'N', 'S', 'W']);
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

test('no two vehicles come out of the dark in the same place', () => {
  const T = makeTraffic();
  // All of them reach the end of their way in one step, so all come in together.
  for (const a of T.all) a.s = lengthOf(PATHS[a.path]) + a.long + 1;
  for (let i = 0; i < 5; i++) T.step(DT);
  const now = T.all.filter(a => !a.out);
  assert.ok(now.length > 8);
  for (const a of now) for (const b of now) if (a !== b) {
    const p = pose(a.path, 0), q = pose(b.path, 0);
    assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 2, `${a.path} and ${b.path}`);
  }
});

test('at the square six buses stop in their bays, with the front at the pole', () => {
  const T = makeTraffic(), seen = new Map();
  for (let i = 0; i < 600 / DT; i++) {
    T.step(DT);
    for (const a of T.all) if (PATHS[a.path].stop && a.door === 1) seen.set(a.path, pose(a.path, a.s));
  }
  for (const [kerb, lane, dir] of [['near', LEFT.in.kerb, 1], ['far', LEFT.out.kerb, -1]]) BAYS[kerb].forEach((bay, i) => {
    const at = seen.get(`${kerb}${i + 1}`);
    assert.ok(at, `${kerb} ${i + 1}`);
    assert.ok(Math.abs(at.x - bay.front) < 0.7 && Math.abs(at.z - lane) < 0.01 && at.dx === dir, `${kerb} ${i + 1} at ${at.x.toFixed(1)}`);
    // The bays keep clear of the crossings for people.
    for (const c of [...SQUARE.cross, SQUARE.short]) assert.ok(c + 1.7 < Math.min(bay.front, bay.front - dir * bay.long) || c - 1.7 > Math.max(bay.front, bay.front - dir * bay.long), `crossing ${c}`);
  });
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
  assert.deepEqual([...opened].sort(), ['eastKerb', 'far1', 'far2', 'far3', 'near1', 'near2', 'near3', 'westKerb']);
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

test('the rare car is one car, moves no other car to another kind, and drives on a quiet night too', () => {
  const plain = makeTraffic(7, 8), rare = makeTraffic(7, 8, 'compact'), one = rare.all.filter(a => a.kind === 'compact');
  assert.equal(one.length, 1);
  assert.equal(rare.all.filter((a, i) => a.kind !== plain.all[i].kind).length, 1);
  // The buses take new colours as they come in, so only the cars compare.
  const paints = t => t.all.filter(a => a.kind !== 'bus' && a.kind !== 'bendy').map(a => a.paint);
  assert.deepEqual(paints(rare), paints(plain));
  assert.ok(!one[0].out);
});
