// Transit hub, Mechelen: the pure sizes. What stands on the map, and what the plan for 2030 adds, must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BEHIND, BLOCK, BOXES, BUSES, DECK, edges, feet, flights, from, HALL, holeOver, LOW, middle, MORE, offSlant, PARK, PILLAR, RACKS, RAILS, ROAD, ROADS, roadY, ROOMS, SLANT, SLANT_WIDE, SQUARE, stops, STREET, WAVE, waveAt, WELL } from '../transit/src/mechelen/dims.ts';
import { HOUSES, PLATFORMS, ROOF, TANGENT, TOWN, TOWN_TREES, TRACKS } from '../transit/src/mechelen/map.ts';
import { LINES, makeTrains, place, shown, STOCK, stopOf } from '../transit/src/mechelen/trains.ts';
import { makeBuses } from '../transit/src/mechelen/buses.ts';
import { bay, ROUTES } from '../transit/src/mechelen/lanes.ts';
import { TRAINS } from '../shared/vehicles/sizes.js';
import { poseOn } from '../shared/trafficsim.js';
import { makeCars } from '../transit/src/mechelen/cars.ts';
import { LANES } from '../transit/src/mechelen/streets.ts';
import { poseAt } from '../transit/src/ways.ts';
import { makeCyclists } from '../transit/src/mechelen/cyclists.ts';
import { offPaths, PATHS, RAMP, RIDES } from '../transit/src/mechelen/paths.ts';
import { BEDS, CYCLES, JETS, offCycles, offStreets, PIERS, PLANTERS, STROKES, TERRACES, TREES } from '../transit/src/mechelen/green.ts';
import { POSTS, STRIPS } from '../transit/src/mechelen/lamps.ts';
import { lookOf, LOOKS, townLook } from '../transit/src/mechelen/houses.ts';
import { BEAM, footAt, HOLDS, MASTS, mastsAt, pieces, trackZ, WIRE } from '../transit/src/mechelen/wires.ts';
import { modelFor, ROWS } from '../transit/src/mechelen/bikes.ts';
import { COLUMNS } from '../transit/src/mechelen/columns.ts';
import { BOARDS, footOf, ROAD_SIGNS, SCREENS, sidesOf } from '../transit/src/mechelen/signs.ts';
import { fine, nearest, within } from '../transit/src/lines.ts';

const onBlock = ([x, z]) => x >= BLOCK.x0 && x <= BLOCK.x1 && z >= BLOCK.back && z <= BLOCK.front;
/** The block with the town behind it and past its right end. */
const inTown = ([x, z]) => x >= BLOCK.x0 && x <= BLOCK.x1 + 46 && z >= BLOCK.back - 96;
const steps = (a, b, n) => Array.from({ length: Math.floor((b - a) / n) + 1 }, (_, i) => a + i * n);

test('the block is 275 by 273 m, with the whole city square', () => {
  assert.equal(BLOCK.x1 - BLOCK.x0, 275);
  assert.equal(BLOCK.front - BLOCK.back, 273);
});

test('twelve tracks cross the block in order, with no sharp bend', () => {
  assert.equal(TRACKS.length, 12);
  for (const [i, t] of TRACKS.entries()) {
    assert.ok(t[0][0] < BLOCK.x0 && t[t.length - 1][0] > BLOCK.x1);
    if (i) t.forEach((p, k) => assert.ok(p[1] - TRACKS[i - 1][k][1] > 3.1, `tracks ${i} and ${i + 1} at ${p[0]}`));
    t.slice(2).forEach((p, k) => assert.ok(Math.abs(p[1] - 2 * t[k + 1][1] + t[k][1]) < 1.7, `track ${i + 1} at ${p[0]}`));
  }
});

test('no line has two points in one place where the left face cuts it', () => {
  for (const l of [...TRACKS, ...TANGENT, ...PLATFORMS.map(p => p.rows.map(r => [r[0], r[1]]))].map(from)) l.slice(1).forEach((p, i) => assert.ok(Math.hypot(p[0] - l[i][0], p[1] - l[i][1]) > 1e-6, `${p}`));
});

test('each track has its platform beside it, and a train clears every platform', () => {
  assert.deepEqual(PLATFORMS.flatMap(p => p.tracks.split(', ').map(Number)), Array.from({ length: 12 }, (_, i) => i + 1));
  const half = BOXES.train.wide / 2;
  for (const row of PLATFORMS) for (const x of steps(Math.max(BLOCK.x0, row.rows[0][0]), BLOCK.x1, 5)) {
    const { back, front } = edges(row, x);
    assert.ok(front - back > 3.5, `platform ${row.tracks} is ${front - back} m wide at ${x}`);
    for (const [i, t] of TRACKS.entries()) {
      const k = t.findIndex(p => p[0] >= x), [a, b] = [t[k - 1], t[k]], z = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]), off = Math.max(back - z, z - front);
      assert.ok(off > half - 0.05, `track ${i + 1} is ${off} m from platform ${row.tracks} at ${x}`);
      if (row.tracks.split(', ').includes(String(i + 1))) assert.ok(off < 1.8, `platform ${row.tracks} is ${off} m from its track at ${x}`);
    }
  }
});

test('the roof has the length of the one that stands, and lets a train and its wires pass', () => {
  assert.ok(Math.abs(WAVE.x1 - WAVE.x0 - (ROOF.x1 - ROOF.x0)) < 1.5);
  assert.equal(feet().length, 4);
  for (const x of feet()) assert.ok(Math.abs(waveAt(x) - WAVE.trough) < 0.01);
  assert.ok(DECK.platform + WAVE.trough - WAVE.thick - DECK.rail > 6);
  assert.ok(Math.abs(WAVE.crest - 13) < 0.6);
});

test('the levels stand clear of each other', () => {
  assert.ok(Math.abs(DECK.platform - DECK.rail - 0.76) < 0.001);
  assert.ok(DECK.ceiling - STREET.road > BOXES.bus.high + 0.6);
  assert.ok(STREET.slab - LOW.floor > 2.5);
  assert.ok(ROAD.ceiling - ROAD.floor > 4.4);
  for (const [i, y] of PARK.floors.entries()) assert.ok((i ? PARK.floors[i - 1] - PARK.slab : STREET.slab) - y > 2.4);
  // Past the hall the climbing road keeps its height under the deck.
  for (const x of steps(HALL.x1, BLOCK.x1, 5)) assert.ok(DECK.ceiling - roadY(x) > 5);
});

test('the Tangent lies in its rooms, under the bypass', () => {
  assert.equal(TANGENT.length, 2);
  for (const line of ROADS) for (const [x, z] of line) if (x <= BLOCK.x1) assert.ok(z - ROAD.half > ROOMS.tunnel.c - 0.3 && z + ROAD.half < ROOMS.tunnel.d + 0.4, `${x}, ${z}`);
  for (const [x, z] of ROADS[0]) assert.ok(z < edges(PLATFORMS[7], x).front, `${x}, ${z}`);
});

test('the stairs climb at 30 degrees from the hall, stay on their platform, and miss the road and the well', () => {
  assert.equal(flights().length, 16);
  flights().forEach((f, i) => {
    const row = PLATFORMS[i >> 1], hole = holeOver(f);
    assert.ok(Math.abs(Math.atan2(f.y1 - f.y2, Math.abs(f.x1 - f.x2)) - Math.PI / 6) < 0.001);
    for (const x of [hole.a, hole.b]) { const { back, front } = edges(row, x); assert.ok(hole.c > back + 0.4 && hole.d < front - 0.4, `platform ${row.tracks} at ${x}`); }
    for (const x of feet()) assert.ok(x < Math.min(f.x1, f.x2) - 1 || x > Math.max(f.x1, f.x2) + 1, `a foot of the roof stands in the stairs at ${x}`);
    for (const x of [f.x1, f.x2]) assert.ok(offSlant([x, f.z], 1) && (x < WELL.a || x > WELL.b));
    assert.ok(Math.max(f.x1, f.x2) < HALL.x1);
  });
});

test('17 bus stops stand on the car park, clear of each other and of the lanes', () => {
  assert.equal(stops().length, 17);
  const { long, wide, turn, step, lanes } = BUSES, deep = long / 2 * Math.abs(Math.sin(turn)) + wide / 2 * Math.cos(turn), half = BOXES.bus.wide / 2;
  for (const [x, z] of stops()) {
    assert.ok(onBlock([x - long / 2 - 1, z]) && x + long / 2 + 1 < BUSES.right, `${x}`);
    assert.ok(z - deep > lanes.away + half && z + deep < lanes.front - half);
  }
  // A bus fits between two stops, across them.
  assert.ok(step * Math.abs(Math.sin(turn)) - wide > BOXES.bus.wide + 0.1);
});

test('the slanted road runs from the city side to the bus station', () => {
  assert.ok(SLANT[0][1] < HALL.back && SLANT[SLANT.length - 1][1] < BUSES.lanes.back);
  for (const p of fine(SLANT, 4)) assert.ok(onBlock(p));
  assert.ok(nearest(SLANT, [WELL.a, WELL.d]).d > SLANT_WIDE);
});

test('each way of a bus is one smooth line, on the road and clear of the trench, the well and the stairs', () => {
  assert.equal(ROUTES.length, 17 * 4);
  const p = {}, [low, high] = BUSES.lane;
  for (const { line, halt, stop, gives } of ROUTES) {
    line.segs.forEach((g, i) => {
      if (!i) return;
      poseOn({ segs: [line.segs[i - 1]] }, g.s, p);
      assert.ok(Math.hypot(p.x - g.x, p.z - g.z) < 0.02 && Math.hypot(p.dx - g.dx, p.dz - g.dz) < 0.01, `stop ${stop}, piece ${i}`);
      if (g.r) assert.ok(g.r >= 8.5, `a bend of ${g.r} m`);
    });
    // The middle of a standing bus lies at the middle of its stop.
    poseOn(line, halt - 5, p);
    assert.ok(Math.hypot(p.x - bay(stop)[0], p.z - bay(stop)[1]) < 0.02 && Math.abs(Math.atan2(p.dz, p.dx) - BUSES.turn) < 0.001);
    assert.ok(gives.every((g, i) => !i || g.s > gives[i - 1].s));
    for (let s = 0; s < line.long; s += 2) {
      poseOn(line, s, p);
      if (!onBlock([p.x, p.z])) continue;
      const q = [p.x, p.z];
      if (p.z > 70.5) assert.ok(p.z > low + 1.2 && p.z < high + 1.5 && p.x > BLOCK.x0 + 1.3, `${q}`);
      assert.ok(q[0] < ROOMS.trench.a || q[1] > ROOMS.trench.d + 1.3, `over the trench at ${q}`);
      assert.ok(q[0] < WELL.a - 2 || q[0] > WELL.b + 2 || q[1] < WELL.c - 2 || q[1] > WELL.d + 2);
      for (const f of flights()) assert.ok(Math.abs(q[1] - f.z) > 3 || q[0] < Math.min(f.x1, f.x2) - 1.5 || q[0] > Math.max(f.x1, f.x2) + 1.5, `the stairs at ${q}`);
    }
  }
});

for (const seed of [5, 33]) test(`the buses keep moving, never touch, and open their doors only at a stop (seed ${seed})`, () => {
  const { all, step } = makeBuses(seed), dt = 1 / 30, p = {}, waits = all.map(() => 0), opened = all.map(() => 0), came = all.map(() => false), count = { served: 0, west: 0, east: 0 };
  // Points round the outline of a bus.
  const round = a => { const out = []; for (let s = 0.4; s < a.long; s += 1.6) { poseOn(a.route.line, a.s - s, p); for (const v of [-1.2, 1.2]) out.push([p.x - v * p.dz, p.z + v * p.dx]); } return out; };
  for (let n = 0; n < 700 / dt; n++) {
    const was = all.map(a => [a.served, a.s, a.out]);
    step(dt);
    all.forEach((a, i) => {
      if (a.door > 0) assert.ok(a.v === 0 && Math.abs(a.s - a.route.halt) < 0.6, 'a bus drives with open doors');
      if (a.out) came[i] = true;
      if (a.door === 1) opened[i] += dt;
      if (a.served && !was[i][0]) {
        count.served++;
        count[a.route.to]++;
        // Those that stand here when the place opens have a part of their time left.
        if (came[i]) assert.ok(opened[i] > 15, `a bus left stop ${a.route.stop} after ${opened[i]} s with open doors`);
        opened[i] = 0;
      }
      if (!a.out && !was[i][2]) assert.ok(a.s >= was[i][1] && a.s - was[i][1] < 9.5 * dt, 'a bus jumps');
      waits[i] = a.out || a.v > 0.1 || a.still ? 0 : waits[i] + dt;
      assert.ok(waits[i] < 200, `a bus waits for ${waits[i]} s at ${a.s} on the way ${a.route.from} ${a.route.stop} ${a.route.to}`);
    });
    if (n % 15) continue;
    const on = all.filter(a => !a.out), marks = on.map(round);
    // No two buses have the same stop.
    assert.equal(new Set(on.filter(a => !a.served).map(a => a.route.stop)).size, on.filter(a => !a.served).length);
    marks.forEach((m, i) => { for (let j = 0; j < i; j++) for (const [x, z] of m) for (const [u, v] of marks[j]) assert.ok(Math.hypot(x - u, z - v) > 0.05, `two buses touch at ${x}, ${z}`); });
  }
  assert.ok(count.served > 40 && count.west > 8 && count.east > 8, JSON.stringify(count));
});

test('a bus stopped just short of the mark opens, serves and leaves', () => {
  const { all, step } = makeBuses(33), bus = all[3];
  for (const other of all) if (other !== bus) Object.assign(other, { out: true, wait: 100 });
  Object.assign(bus, { s: bus.route.halt - 0.19, door: 0, wait: 35 });
  const at = bus.s;
  for (let i = 0; i < 30 * 30; i++) {
    step(1 / 30);
    assert.equal(bus.s, at);
    if (i > 60) assert.equal(bus.door, 1);
  }
  for (let i = 0; i < 10 * 30; i++) step(1 / 30);
  assert.ok(bus.served && bus.s > at && bus.door === 0);
});

test('each lane for cars is a gentle line on its own road', () => {
  const p = {};
  for (const l of LANES) {
    assert.ok(l.bend.every(b => b < (l.place === 'park' ? 0.3 : 0.16)), `${l.id} has a bend of ${1 / Math.max(...l.bend)} m`);
    for (let s = 0; s <= l.long; s += 2) {
      const { x, z } = poseAt(l, s, p);
      if (!onBlock([x, z])) continue;
      if (l.place === 'tunnel') assert.ok(ROADS.some(r => nearest(r, [x, z]).d < ROAD.half - 0.9), `${l.id} at ${x}, ${z}`);
      if (l.place === 'square') { assert.ok(z < -68 && !HOUSES.some(h => within([x, z], h.line)), `${l.id} at ${x}, ${z}`); assert.ok(Math.hypot(x - PILLAR[0], z - PILLAR[1]) > 6.5, `the pillar at ${x}, ${z}`); }
      if (l.place === 'park') assert.ok(z > PARK.z0 + 1.5 && z < BLOCK.front - 5 && x < PARK.x1 - 2);
    }
    if (l.light) assert.ok(l.light.at > 20 && l.light.at < l.long - 20);
  }
  // The four lanes of the tunnel come out at the height that the deck leaves free.
  assert.equal(LANES.filter(l => l.place === 'tunnel').length, 4);
});

for (const seed of [11, 4]) test(`the cars keep moving, stop at red and never touch (seed ${seed})`, () => {
  const cars = makeCars(seed), dt = 1 / 30, p = {}, waits = cars.all.map(() => 0), runs = {};
  const round = a => { const out = []; for (let s = 0.3; s < a.long; s += 1.2) { poseAt(a.route, a.s - s, p); for (const v of [-0.85, 0.85]) out.push([p.x - v * p.dz, p.z + v * p.dx]); } return out; };
  for (let n = 0; n < 400 / dt; n++) {
    const was = cars.all.map(a => [a.s, a.out]);
    cars.step(dt);
    cars.all.forEach((a, i) => {
      if (a.out && !was[i][1]) runs[a.path] = (runs[a.path] ?? 0) + 1;
      if (a.out || was[i][1]) return;
      const { light } = a.route;
      if (light && was[i][0] < light.at && a.s >= light.at) assert.notEqual(cars.lamp(light.group), 'red', `a car runs a red light on ${a.path}`);
      waits[i] = a.v > 0.1 ? 0 : waits[i] + dt;
      assert.ok(waits[i] < 90, `a car waits on ${a.path} at ${a.s}`);
    });
    if (n % 12) continue;
    for (const place of ['tunnel', 'square']) {
      const on = cars.all.filter(a => !a.out && a.place === place && onBlock([poseAt(a.route, a.s - a.long / 2, p).x, p.z])).map(round);
      on.forEach((m, i) => { for (let j = 0; j < i; j++) for (const [x, z] of m) for (const [u, v] of on[j]) assert.ok(Math.hypot(x - u, z - v) > 0.1, `two cars touch at ${x}, ${z}`); });
    }
  }
  for (const l of LANES) if (!l.round) assert.ok(runs[l.id] > 3, `${l.id}: ${runs[l.id]} cars`);
});

test('the cycle paths keep clear of the buses, the houses and the stairs, and the ramp leads down the well', () => {
  const lanes = ROUTES.flatMap(r => Array.from({ length: r.spots.length / 2 }, (_, i) => [r.spots[2 * i], r.spots[2 * i + 1]])).filter(onBlock);
  for (const r of RIDES) for (let s = 0; s <= r.long; s++) {
    const p = [r.spots[2 * s], r.spots[2 * s + 1]], y = r.ys[s];
    if (s) assert.ok(Math.abs(y - r.ys[s - 1]) < 0.14, `${r.id} jumps at ${s} m`);
    if (!onBlock(p)) continue;
    assert.ok(r.bend[s] < 0.5, `${r.id} has a bend of ${1 / r.bend[s]} m`);
    if (y > -0.1) {
      assert.ok(lanes.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 2.1), `${r.id} meets a bus at ${p}`);
      assert.ok(!HOUSES.some(h => within(p, h.line)), `${r.id} in a house`);
      assert.ok(LANES.filter(l => l.place === 'square').every(l => { for (let k = 0; k <= l.long; k += 2) if (Math.hypot(l.spots[2 * k] - p[0], l.spots[2 * k + 1] - p[1]) < 1.7) return false; return true; }), `${r.id} meets a car at ${p}`);
    }
    if (y > -3) for (const f of flights()) assert.ok(Math.abs(p[1] - f.z) > f.w / 2 + 0.5 || p[0] < Math.min(f.x1, f.x2) - 1 || p[0] > Math.max(f.x1, f.x2) + 1, `${r.id} on the stairs at ${p}`);
  }
  assert.ok(RAMP.x - RAMP.wide / 2 > WELL.a && RAMP.x + RAMP.wide / 2 < WELL.b && RAMP.top === WELL.c);
  // One in eight, and level ground before the stairs.
  assert.ok((RAMP.foot - RAMP.top) / (PATHS.park.y - LOW.floor) > 7.5);
  assert.ok(WELL.d - 0.5 - 21 * 0.32 - RAMP.foot > 5);
});

for (const seed of [23, 5]) test(`the cyclists keep moving, never touch, and walk on the ramp (seed ${seed})`, () => {
  const { all, step } = makeCyclists(seed), dt = 1 / 30, waits = all.map(() => 0), runs = {};
  const at = (a, back) => { const s = Math.max(0, Math.min(a.route.long - 0.001, a.s - back)), i = Math.floor(s), t = s - i, p = a.route.spots; return [p[2 * i] + (p[2 * i + 2] - p[2 * i]) * t, p[2 * i + 1] + (p[2 * i + 3] - p[2 * i + 1]) * t]; };
  for (let n = 0; n < 600 / dt; n++) {
    const was = all.map(a => a.out);
    step(dt);
    all.forEach((a, i) => {
      if (a.out && !was[i]) runs[a.route.path] = (runs[a.route.path] ?? 0) + 1;
      waits[i] = a.out || a.v > 0.05 ? 0 : waits[i] + dt;
      assert.ok(waits[i] < 30, `a cyclist waits on ${a.route.id} at ${a.s}`);
      if (!a.out && a.route.ys[Math.floor(a.s - 0.9)] < -0.1) assert.ok(a.walks && a.v < 1.6, `${a.route.id} rides on the ramp`);
    });
    if (n % 10) continue;
    const on = all.filter(a => !a.out);
    on.forEach((a, i) => on.slice(0, i).forEach(b => { if (a.route.path === b.route.path) for (const u of [0.1, 0.9, 1.7]) for (const v of [0.1, 0.9, 1.7]) { const [x, z] = at(a, u), [p, q] = at(b, v); assert.ok(Math.hypot(x - p, z - q) > 0.6, `two cyclists touch on ${a.route.id} at ${a.s}`); } }));
  }
  for (const id of Object.keys(PATHS)) assert.ok(runs[id] > 10, `${id}: ${runs[id]} cyclists`);
});

test('trees, beds, boxes and terraces stand clear of the streets, the cycle paths and the houses', () => {
  const clear = (what, p, by) => { assert.ok(onBlock(p), `${what} at ${p}`); assert.ok(offStreets(p) > by, `${what} on a street at ${p}`); assert.ok(offCycles(p) > by, `${what} on a cycle path at ${p}`); assert.ok(!HOUSES.some(h => within(p, h.line)), `${what} in a house at ${p}`); };
  for (const { x, z } of TREES) { clear('a tree', [x, z], 0.35); assert.ok(!TERRACES.some(([a, b, c, d]) => x > a - 0.4 && x < b + 0.4 && z > c - 0.4 && z < d + 0.4), `a tree on a terrace at ${x}, ${z}`); }
  for (const l of BEDS) for (const p of fine([...l, l[0]], 1)) clear('a bed', p, 0);
  for (const [x, z, a, b] of PLANTERS) for (const u of [-a / 2, a / 2]) for (const v of [-b / 2, b / 2]) clear('a box', [x + u, z + v], 0.1);
  for (const [a, b, c, d] of TERRACES) for (const p of [[a, c], [b, c], [a, d], [b, d]]) clear('a terrace', p, 0.3);
  for (const [x, z] of PIERS) clear('a pier', [x, z], 0.8);
  // The paths lie beside the streets, but for one that crosses the short street. The paint lies on the streets.
  for (const { line, half } of CYCLES) for (const p of line) { assert.ok(offStreets(p) > half - 0.45 || Math.hypot(p[0] + 14, p[1] + 117) < 6, `a cycle path on a street at ${p}`); assert.ok(!HOUSES.some(h => within(p, h.line)), `a cycle path in a house at ${p}`); }
  for (const [a, b] of STROKES) for (const p of [a, b]) assert.ok(offStreets(p) < 0.3, `paint beside a street at ${p}`);
});

test('lamp posts stand clear of streets, buses, trains, stairs and trees, and strips hang under a ceiling with room for a head', () => {
  const lanes = ROUTES.flatMap(r => Array.from({ length: r.spots.length / 2 }, (_, i) => [r.spots[2 * i], r.spots[2 * i + 1]])).filter(onBlock);
  assert.ok(POSTS.length > 120 && STRIPS.length > 300);
  for (const { x, z, foot, high, dx, dz, reach } of POSTS) {
    assert.ok(onBlock([x, z]));
    if (foot > 5) {
      // The heads hang over the platform, and not over a train.
      const row = PLATFORMS.find(r => { const { back, front } = edges(r, x); return z > back && z < front; }), { back, front } = edges(row, x);
      for (const s of [-1, 1]) assert.ok(z + s * dz * reach > back + 0.5 && z + s * dz * reach < front - 0.5, `a lamp over the track at ${x}, ${z}`);
      for (const f of flights()) if (Math.abs(f.z - z) < 2) { const h = holeOver(f); assert.ok(x < h.a - 1 || x > h.b + 1, `a post on the stairs at ${x}`); }
      for (const f of feet()) assert.ok(Math.abs(x - f) > 3.2, `a post in the roof's foot at ${x}`);
      assert.ok(x < WAVE.x0 || x > WAVE.x1 || foot + high < DECK.platform + waveAt(x) - WAVE.thick, `a post through the roof at ${x}`);
    } else {
      assert.ok(offStreets([x, z]) > 0.4, `a post on a street at ${x}, ${z}`);
      assert.ok(lanes.every(q => Math.hypot(q[0] - x, q[1] - z) > 1.35), `a bus meets a post at ${x}, ${z}`);
      assert.ok(TREES.every(t => Math.hypot(t.x - x, t.z - z) > 1.5) && !HOUSES.some(h => within([x, z], h.line)), `a post in a tree or a house at ${x}, ${z}`);
    }
  }
  const floors = [0, LOW.floor, ROAD.floor, ...PARK.floors];
  for (const { x, y } of STRIPS) { assert.ok(x > BLOCK.x0 && x < HALL.x1 + 1); assert.ok(floors.some(f => y - f > 2.2 && y - f < 4.8), `a strip at ${y}`); }
});

test('each look belongs to a house, and its floors fit the height from the map', () => {
  for (const i of Object.keys(LOOKS)) assert.ok(HOUSES[i], `look ${i}`);
  HOUSES.forEach((_, i) => assert.ok(lookOf(i).bays > 0));
  // A street floor of 3.4 m, then the floors, then the roof.
  for (const [i, { storeys, roof, rise = 3 }] of Object.entries(LOOKS)) if (storeys) { const floor = (HOUSES[i].high - (roof === 'flat' ? 0 : rise) - 3.65) / storeys; assert.ok(floor > 2.2 && floor < 4.8, `house ${i}: ${floor} m for a floor`); }
});

test('the houses stand behind the square, with a height from the surface picture', () => {
  assert.ok(HOUSES.length > 15);
  for (const { high, line } of HOUSES) { assert.ok(high > 2.5 && high < 22); assert.ok(line.some(onBlock)); for (const p of line) assert.ok(inTown(p) && p[1] < -100); }
});

test('the town behind stands clear of the block, of its streets and of the houses, and the traffic runs out in the dark', () => {
  assert.ok(TOWN.length > 60 && TOWN_TREES.length > 15);
  for (const [i, { high, line }] of TOWN.entries()) {
    assert.ok(high >= 2.5 && high < 22);
    // A sliver of a house may lie on the block's edge.
    for (const p of line) assert.ok(inTown(p) && (p[1] < BLOCK.back + 2 || p[0] > BLOCK.x1 - 2), `${p}`);
    const { storeys, bays, roof } = townLook(i, high, 12);
    assert.ok(storeys * 2.4 < high && bays > 0 && (roof === 'flat' || high > 7));
  }
  for (const [x, z] of TOWN_TREES) assert.ok(inTown([x, z]) && offStreets([x, z]) > 0.5 && ![...HOUSES, ...TOWN].some(h => within([x, z], h.line)), `a tree at ${x}, ${z}`);
  for (const { line } of CYCLES) for (const p of line) assert.ok(!TOWN.some(h => within(p, h.line)), `a cycle path in a house at ${p}`);
  // A car comes and goes where the fade hides most of it.
  for (const l of LANES.filter(q => q.place === 'square')) for (const k of [0, 2 * l.long]) { const x = l.spots[k], z = l.spots[k + 1]; assert.ok(x < BLOCK.x0 || x > BLOCK.x1 + MORE - 4 || z < BLOCK.back - BEHIND, `${l.id} ends at ${x}, ${z}`); }
});

test('trains keep left, and each opens its doors to its own platform', () => {
  for (const { n, way, mid, right } of LINES) {
    const p = way.at(mid), q = way.at(mid + 5), row = PLATFORMS.find(r => r.tracks.split(', ').includes(String(n)));
    assert.equal(q.x > p.x, n % 2 === 1, `track ${n}`);
    // The right of the way lies at +z for a train that goes to the right.
    const side = Math.sign(middle(row, p.x) - p.z) * Math.sign(q.x - p.x);
    assert.equal(side > 0, right, `track ${n}`);
  }
});

test('the white, the red and the blue high-speed train each pass on both tracks, and never stop', () => {
  const T = makeTrains(), seen = new Map(), dt = 1 / 10;
  for (let n = 0; n < 3600 / dt; n++) {
    T.step(dt);
    for (const a of T.all) {
      if (!a.kind.startsWith('hst') || a.state === 'away') continue;
      assert.ok(a.state === 'out' && a.v > 27, `${a.kind} on track ${a.track.n} at ${a.v} m/s`);
      // All of the train has passed.
      if (a.s - STOCK[a.kind].long > a.track.way.long - 5) seen.set(`${a.kind} ${a.track.n}`, true);
    }
  }
  for (const k of ['hst', 'hstRed', 'hstBlue']) for (const n of [11, 12]) assert.ok(seen.has(`${k} ${n}`), `${k} on track ${n}`);
  assert.ok(STOCK.hstBlue.long > 398 && STOCK.hstBlue.long < 400);
});

test('the bodies of the red high-speed train keep their joints shut in the bends', () => {
  const { cars } = STOCK.hstRed, end = (p, x, back) => { const f = back ? -1 : 1; return [p.x + f * x * p.dx, p.z + f * x * p.dz]; };
  for (const track of LINES.filter(l => l.runs.includes('hstRed'))) for (let s = 210; s < track.way.long; s += 3) {
    const at = cars.map((_, i) => place({ track, kind: 'hstRed', s }, i));
    for (let i = 1; i + 2 < cars.length; i++) {
      // The bogie at the joint belongs to both bodies.
      const rear = end(at[i], cars[i].bogies[cars[i].back ? 0 : 1], cars[i].back), front = end(at[i + 1], cars[i + 1].bogies[cars[i + 1].back ? 1 : 0], cars[i + 1].back), d = Math.hypot(rear[0] - front[0], rear[1] - front[1]);
      assert.ok(d < 0.05, `track ${track.n}, joint ${i} at ${s} m: ${d}`);
    }
  }
});

test('trains run at real speed, stop under the roof, open their doors only at a stop, and come back', () => {
  const { all, step } = makeTrains(), dt = 1 / 30, seen = LINES.map(() => ({ runs: 0, stops: 0, passes: 0 }));
  for (const a of all) if (a.state === 'stand') assert.ok(shown(a, 0) && shown(a, STOCK[a.kind].cars.length - 1), `track ${a.track.n}`);
  for (let t = 0; t < 1500; t += dt) {
    const was = all.map(a => ({ s: a.s, v: a.v, state: a.state }));
    step(dt);
    all.forEach((a, i) => {
      const { top, pull, stand, long } = STOCK[a.kind], b = was[i];
      assert.ok(a.v <= top + 1e-6);
      if (a.door > 0) assert.ok(a.state === 'stand' && a.v === 0, `track ${a.track.n} drives with open doors`);
      if (b.state === a.state && a.state !== 'away') {
        assert.ok(a.s >= b.s && a.s - b.s <= top * dt + 1e-6, `track ${a.track.n} jumps`);
        // Nobody falls over.
        assert.ok(Math.abs(a.v - b.v) <= (pull + 0.15) * dt + 1e-6, `track ${a.track.n} jerks at ${a.s}: ${b.v} to ${a.v}`);
      }
      if (b.state !== 'stand' && a.state === 'stand') {
        seen[i].stops++;
        assert.equal(a.s, stopOf(a));
        for (const s of [a.s, a.s - long]) { const { x } = a.track.way.at(s); assert.ok(x > BLOCK.x0 + 3 && x < BLOCK.x1 - 3, `track ${a.track.n} stops with an end at ${x}`); }
      }
      if (b.state === 'away' && a.state !== 'away') { seen[i].runs++; if (!stand) seen[i].passes++; }
    });
  }
  seen.forEach((s, i) => { assert.ok(s.runs >= 6, `track ${i + 1}: ${s.runs} trains in 25 minutes`); assert.ok(s.stops > 2); });
  assert.ok(seen[10].passes > 2 && seen[11].passes > 2);
});

test('the cars of a train keep their distance, follow the rails, and clear every platform', () => {
  for (const track of LINES) for (const kind of track.runs) {
    const { cars, long } = STOCK[kind];
    for (let s = long; s < track.way.long; s += 7) {
      const a = { track, kind, state: 'out', s }, spots = cars.map((_, i) => place(a, i));
      spots.forEach((p, i) => {
        if (i) { const d = Math.hypot(p.x - spots[i - 1].x, p.z - spots[i - 1].z), want = (cars[i].long + cars[i - 1].long) / 2 + STOCK[kind].gap; assert.ok(Math.abs(d - want) < 0.12, `${kind} on track ${track.n}: ${d} for ${want}`); }
        if (p.x < BLOCK.x0 || p.x > BLOCK.x1) return;
        // The body, at both ends and in the middle.
        for (const u of [-1, 0, 1]) for (const v of [-1, 1]) {
          const x = p.x + u * cars[i].long / 2 * p.dx - v * 1.42 * p.dz, z = p.z + u * cars[i].long / 2 * p.dz + v * 1.42 * p.dx;
          // Past the cut nothing shows.
          if (x < BLOCK.x0 || x > BLOCK.x1) continue;
          for (const row of PLATFORMS) if (x > row.rows[0][0]) { const e = edges(row, x); assert.ok(z < e.back + 0.06 || z > e.front - 0.06, `${kind} on track ${track.n} cuts platform ${row.tracks} at ${x}`); }
        }
      });
    }
  }
});

test('the wires hang at the height that the trains are made for, over the middle of each track, and under the roof', () => {
  for (const k of Object.keys(STOCK)) assert.ok(Math.abs(DECK.rail + TRAINS[k].wire - WIRE.y) < 1e-9, k);
  RAILS.forEach((line, t) => {
    const all = pieces(t);
    all.forEach((p, i) => {
      for (const q of [p.a, p.b]) assert.ok(nearest(line, q).d < 0.05, `track ${t + 1} at ${q}`);
      assert.ok(p.ya > 0.25 && p.ya <= WIRE.rise && p.yb > 0.25, `track ${t + 1}: the carrier is ${p.ya} m over the wire`);
      if (i) assert.ok(Math.hypot(p.a[0] - all[i - 1].b[0], p.a[1] - all[i - 1].b[1]) < 0.01 && Math.abs(p.ya - all[i - 1].yb) < 0.01);
    });
  });
  for (const x of feet()) assert.ok(BEAM.roof[0] > WIRE.y + WIRE.rise && BEAM.roof[1] < DECK.platform + waveAt(x) - WAVE.thick, `the beam at ${x}`);
  HOLDS.slice(1).forEach((h, i) => assert.ok(h.x - HOLDS[i].x < 60, `from ${HOLDS[i].x} to ${h.x}`));
});

test('a mast stands clear of the trains, the lamps and the roof', () => {
  for (const x of MASTS) {
    assert.ok(x < WAVE.x0 - 1 || x > WAVE.x1 + 1);
    mastsAt(x).forEach((z, i) => {
      RAILS.forEach((_, t) => assert.ok(Math.abs(z - trackZ(t, x)) > BOXES.train.wide / 2 + 0.6, `mast ${i} at ${x}, track ${t + 1}`));
      const { back, front } = edges(PLATFORMS[i], x);
      if (footAt(i, x) === DECK.platform) assert.ok(z > back + 1 && z < front - 1);
      assert.ok(POSTS.every(p => Math.hypot(p.x - x, p.z - z) > 2), `mast ${i} at ${x}`);
    });
  }
});

test('the racks have about the 5,000 places of the plan, and each bicycle stands in one, clear of the columns', () => {
  const places = ROWS.reduce((sum, r) => sum + r.places, 0), all = ROWS.flatMap(r => r.bikes);
  assert.ok(places > 4800 && places < 5600, `${places} places`);
  assert.ok(all.length > 0.7 * places && all.length < 0.85 * places, `${all.length} bicycles`);
  for (const { x, y, z } of all) {
    assert.ok(RACKS.some(([a, b, c, d]) => x - 0.9 >= a && x + 0.9 <= b && z > c && z < d), `${x}, ${z}`);
    assert.ok(y >= LOW.floor && y < LOW.floor + 0.4);
  }
  for (const q of COLUMNS.filter(c => c.y < 0)) for (const [a, b, c, d] of RACKS) assert.ok(q.x + q.r < a || q.x - q.r > b || q.z + q.r < c || q.z - q.r > d, `column ${q.x}, ${q.z}`);
});

test('few bicycles are drawn in the first view, and none that an eye on a platform cannot see', () => {
  const shown = eye => ROWS.map(r => modelFor(r, eye));
  assert.deepEqual(shown({ x: -260, y: 110, z: 220 }).filter(Boolean), ['far', 'far', 'far']);
  assert.ok(shown({ x: -42, y: 10, z: -21 }).slice(0, 18).every(k => !k));
  assert.ok(shown({ x: -145, y: -2, z: -10 }).slice(0, 3).every(k => k === 'near'));
  assert.ok(shown({ x: 40, y: 3, z: 0 }).includes('near'));
});

test('each track has its number over its own side of the platform, and each bus stop its own', () => {
  for (let n = 1; n <= 12; n++) {
    const own = BOARDS.filter(b => b.back && b.marks.includes(n) && b.y > DECK.platform), i = PLATFORMS.findIndex(p => p.tracks.split(', ').includes(String(n)));
    assert.ok(own.length >= 4, `track ${n}: ${own.length}`);
    for (const b of own) {
      assert.ok(Math.sign(trackZ(n - 1, b.x) - middle(PLATFORMS[i], b.x)) === Math.sign(b.z - middle(PLATFORMS[i], b.x)), `track ${n} at ${b.x}`);
      // A reader of the front looks to the left of the block, so a track of higher z lies on the left.
      assert.equal(b.marks[0] === 'left', b.z > middle(PLATFORMS[i], b.x));
    }
  }
  assert.deepEqual(PLATFORMS.flatMap((_, i) => sidesOf(i).filter(Boolean)), Array.from({ length: 12 }, (_, i) => i + 1));
  stops().forEach(([x, z], i) => assert.equal(BOARDS.filter(b => Math.hypot(b.x - x, b.z - z) < 0.2 && b.marks[1] === i + 1).length, 2, `stop ${i + 1}`));
});

test('every board hangs over the heads and under its ceiling, clear of the trains, the stairs and the columns', () => {
  for (const b of [...BOARDS, ...SCREENS]) {
    const up = b.y > DECK.platform, floor = up ? DECK.platform : 0;
    assert.ok(b.y - b.high / 2 > floor + 2.3, `${b.x}, ${b.z}`);
    if (up) RAILS.forEach((_, t) => assert.ok(Math.abs(b.z - trackZ(t, b.x)) > b.wide / 2 + BOXES.train.wide / 2, `${b.x}, ${b.z}`));
    else {
      assert.ok(b.y + b.high / 2 < DECK.ceiling - 0.06, `${b.x}, ${b.z}`);
      for (const q of COLUMNS.filter(c => !c.y)) assert.ok(Math.hypot(q.x - b.x, q.z - b.z) > q.r + b.wide / 2 || Math.abs((q.x - b.x) * b.dx + (q.z - b.z) * b.dz) > q.r + 0.1, `${b.x}, ${b.z}: a column`);
    }
  }
});

test('the road signs stand off the roads, the cycle paths and the crossings', () => {
  assert.ok(ROAD_SIGNS.filter(s => s.kind === 'crossing').length >= 6);
  for (const s of ROAD_SIGNS) {
    if (s.kind === 'stop') { assert.equal(footOf(s), 0.15); continue; }
    assert.ok(offStreets([s.x, s.z]) > 0.3 && offCycles([s.x, s.z]) > 0.3 && offPaths([s.x, s.z]) > 1.7 && offSlant([s.x, s.z], 0.3), `${s.kind} at ${s.x}, ${s.z}`);
    for (const l of LANES.filter(q => q.place === 'square')) for (let i = 0; i <= l.long; i++) assert.ok(Math.hypot(l.spots[2 * i] - s.x, l.spots[2 * i + 1] - s.z) > 1.4, `a car at ${s.x}, ${s.z}`);
  }
});

test('the water jets stand in the basin, clear of its edge', () => {
  const [a, b, c, d] = SQUARE.water;
  assert.equal(JETS.length, 27);
  for (const j of JETS) assert.ok(j.x > a + 1.5 && j.x < b - 1.5 && j.z > c + 1.5 && j.z < d - 1.5 && j.high < 3 && j.y > 0 && j.y < 0.2, `${j.x}, ${j.z}`);
});
