// Transit hub, Brussels: where people can walk, and that they board, get off and cross with no harm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUS } from '../shared/vehicles/sizes.js';
import { lookOut, makeWalks, partsOf } from '../transit/src/crossings.ts';
import { ROUTES as BUSES } from '../transit/src/brussels/buses.ts';
import { MOST, peopleAt, trafficAt } from '../transit/src/brussels/busy.ts';
import { CLIMB, DECK, DEEP, freePost, HALLS, island, lowOf, REFUGE, STAIRS, STREET, UPS } from '../transit/src/brussels/dims.ts';
import { CLIMBS, FLOORS, WAYS } from '../transit/src/brussels/floors.ts';
import { BLOCK, HALTS, PLATFORMS, STREETS, TRACKS } from '../transit/src/brussels/map.ts';
import { GATES, makePlace, PEOPLE, standers } from '../transit/src/brussels/people.ts';
import { makeTraffic } from '../transit/src/brussels/traffic.ts';
import { makeTrains } from '../transit/src/brussels/trains.ts';
import { ZEBRAS } from '../transit/src/brussels/zebras.ts';
import { nearest, within } from '../transit/src/lines.ts';
import { poseAt } from '../transit/src/ways.ts';

const onBlock = ([x, z]) => x > BLOCK.x0 && x < BLOCK.x1 && z > BLOCK.back && z < BLOCK.front;
const place = (count, want, seed) => { const T = makeTrains(), R = makeTraffic(7); return { T, R, P: makePlace(count, T.all, R.buses, R.trams, R.walks, want, seed) }; };
// The floors leave room to their edges, so this much past the line is still on the floor.
const near = (id, x, z) => [-0.5, 0, 0.5].some(a => [-0.5, 0, 0.5].some(b => FLOORS[id].inside(x + a, z + b)));

test('those who only stand have a floor under them', () => {
  for (const p of standers(60)) { assert.ok(onBlock([p.x, p.z]), `${p.x}, ${p.z}`); assert.ok([DECK.platform, DEEP.upper, DEEP.lower, lowOf('upper'), lowOf('lower')].some(y => Math.abs(y - p.y) < 0.01), `${p.y}`); }
});

test('the stairs to the platforms fit: 30 degrees at most, clear of the tracks and the columns, with room for a head', () => {
  assert.equal(UPS.length, 9);
  assert.ok(Math.atan2(DECK.platform - STREET.walk, CLIMB.top - CLIMB.foot) < 30.5 * Math.PI / 180);
  for (const { i, z, hole } of UPS) {
    for (const [x, u] of [[hole.a, hole.c], [hole.b, hole.c], [hole.b, hole.d], [hole.a, hole.d]]) { assert.ok(within([x, u], PLATFORMS[i].line), `platform ${PLATFORMS[i].tracks} at ${x}, ${u}`); for (const t of TRACKS) assert.ok(nearest(t, [x, u]).d > 1.8); }
    // Where the hole starts, a person on the steps still fits under the deck.
    const step = STREET.walk + (hole.a - CLIMB.foot) / (CLIMB.top - CLIMB.foot) * (DECK.platform - STREET.walk);
    assert.ok(DECK.ceiling - step > 2, `${DECK.ceiling - step} m`);
    assert.ok(!freePost((CLIMB.top + CLIMB.foot) / 2, z));
  }
  // The stairs from the square come down in their shaft.
  const { street } = STAIRS, shaft = HALLS[2];
  assert.ok(street.x - street.w / 2 > shaft.a && street.x + street.w / 2 < shaft.b && street.z0 > shaft.c && street.z1 < shaft.d);
  for (const l of ['upper', 'lower']) assert.equal(island(l).metro.length, 4);
});

test('a way leads from each place to each other place, and every crossing, stair and gate has room to stand', () => {
  const { P } = place(0, 0, 11);
  for (const { a, b, ends } of [...ZEBRAS, ...CLIMBS]) { assert.ok(WAYS.free(ends[0], ...a), `${ends[0]} at ${a}`); assert.ok(WAYS.free(ends[1], ...b), `${ends[1]} at ${b}`); }
  for (const g of GATES) assert.ok(WAYS.free(g.floor, g.x, g.z), `${g.floor} at ${g.x}, ${g.z}`);
  assert.equal(P.stops.length, 18 + 4 + 2 + 6);
  const spots = [...P.stops.map(s => { assert.ok(s.doors.length, `no door at ${s.floor}`); const q = P.place(s); assert.ok(WAYS.free(q.floor, q.x, q.z), `a place at ${q.floor}`); return q; }), ...GATES];
  for (const a of spots) for (const b of spots) if (a.floor !== b.floor) assert.ok(WAYS.route(a, b), `${a.floor} to ${b.floor}`);
});

test('each crossing lies over a road, and a bus at its stop leaves it free', () => {
  const roads = STREETS.filter(s => s.kind === 'road' || s.kind === 'tram');
  for (const { a, b } of ZEBRAS) { const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; assert.ok(roads.some(r => within(mid, r.line)) || roads.some(r => nearest([...r.line, r.line[0]], mid).d < 1.5), `${mid}`); for (const p of [a, b]) if (![REFUGE, ...HALTS].some(l => within(p, l))) assert.ok(!roads.some(r => within(p, r.line)), `somebody waits in the road at ${p}`); }
  for (const r of BUSES) for (const { at, past } of partsOf(ZEBRAS, r.spots)) assert.ok(at > r.halt + 0.2 || past < r.halt - 12, `${r.id}: ${at} to ${past}, halt ${r.halt}`);
});

test('people board at the actual doors when a bus stops short', () => {
  const { R, P } = place(0, 0, 11), bus = R.buses[0];
  const routes = BUSES.filter(r => r.id !== 'station');
  assert.equal(routes.length, 6);
  for (const [i, route] of routes.entries()) {
    const stop = P.stops.at(i - routes.length), mark = stop.doors;
    for (const kind of ['bus', 'bendy']) {
      const s = route.halt - 0.55;
      Object.assign(bus, { route, path: route.id, s, kind, out: false, still: true, door: 1, wait: 20 });
      assert.ok(stop.stands() > 0);
      const expected = [];
      for (const d of BUS.doors[kind]) {
        const rear = d > BUS.joint;
        const from = rear ? BUS.joint : BUS.front - BUS.axle, to = rear ? BUS.last : BUS.front + BUS.axle;
        const a = poseAt(route, s - from, {}), b = poseAt(route, s - to, {});
        const angle = Math.atan2(a.z - b.z, a.x - b.x), dx = Math.cos(angle), dz = Math.sin(angle);
        const u = (from + to) / 2 - d, x = (a.x + b.x) / 2 + u * dx - dz * 1.35, z = (a.z + b.z) / 2 + u * dz + dx * 1.35;
        if (FLOORS[stop.floor].inside(x - dz * 1.9, z + dx * 1.9)) expected.push([x, z]);
      }
      assert.ok(expected.length >= 2);
      assert.equal(stop.doors.length, expected.length);
      stop.doors.forEach(([x, z], j) => assert.ok(Math.hypot(expected[j][0] - x, expected[j][1] - z) < 1e-5, route.id));
      bus.door = 0;
      assert.equal(stop.stands(), 0);
      assert.equal(stop.doors, mark);
    }
  }
});

test('at a crossing a car lets people go after a few seconds, and people let a tram go first', () => {
  const walk = makeWalks(1), car = { s: 0, v: 8, long: 4, out: false, parts: [{ i: 0, at: 30, past: 34 }] }, tram = { ...car, rail: true };
  lookOut(walk, [{ ...car, s: 20 }], 0.1);
  assert.ok(!walk[0].go);
  lookOut(walk, [], 0.1);
  assert.ok(walk[0].go && walk[0].tram === Infinity);
  lookOut(walk, [tram], 0.1);
  assert.ok(walk[0].tram < 4);
  // One at its stop goes nowhere yet, and it waits for those on its tracks.
  lookOut(walk, [{ ...tram, v: 0, still: true }], 0.1);
  assert.equal(walk[0].tram, Infinity);
});

for (const seed of [11, 3]) test(`people walk, board and get off, and nothing that drives meets them (seed ${seed})`, () => {
  const { T, R, P } = place(Math.round(PEOPLE * 1.25), PEOPLE, seed), dt = 1 / 30, p0 = {}, all = [...R.cars, ...R.buses, ...R.trams], board = {}, waits = new Map(), stood = all.map(() => 0);
  for (let n = 0; n < 240 / dt; n++) {
    const was = P.all.map(p => p.state);
    T.step(dt); R.step(dt); P.step(dt);
    P.all.forEach((p, i) => {
      if (p.state === 'board' && was[i] === 'wait') board[p.goal.floor] = (board[p.goal.floor] ?? 0) + 1;
      const over = p.state === 'walk' ? p.way[p.next].over : undefined;
      if (over !== undefined && !p.gone) { waits.set(p, (waits.get(p) ?? 0) + dt); assert.ok(waits.get(p) < 180, `somebody waits at crossing ${over}`); } else waits.delete(p);
    });
    all.forEach((a, i) => { stood[i] = a.out || a.v > 0.05 || a.still ? 0 : stood[i] + dt; assert.ok(stood[i] < 200, `one stands for ${stood[i]} s on ${a.path}`); });
    if (n % 15) continue;
    const walk = P.all.filter(p => p.state !== 'away' && p.state !== 'board' && Math.abs(p.y) < 0.6);
    for (const a of all) if (!a.out && a.v > 0.2) for (let d = 0; d < a.long; d += 1) { poseAt(a.route, Math.max(0, a.s - d), p0); for (const p of walk) if (Math.abs(p.x - p0.x) < 1 && Math.abs(p.z - p0.z) < 1) assert.ok(Math.hypot(p.x - p0.x, p.z - p0.z) > 1, `somebody stands before ${a.path} at ${p.x}, ${p.z}`); }
    for (const p of walk) if (p.state === 'wait') assert.ok(near(p.goal.floor, p.x, p.z), `off ${p.goal.floor} at ${p.x}, ${p.z}`);
  }
  const sum = f => Object.entries(board).reduce((s, [k, n]) => s + (f(k) ? n : 0), 0);
  assert.ok(sum(k => k[0] === 'p') > 120 && sum(k => /^(upper|lower)/.test(k)) > 50 && sum(k => k === 'south' || k === 'front') > 30 && board.station > 10, JSON.stringify(board));
});

test('the night is quiet, the rush hour is the busiest, and no hour asks for more than there is', () => {
  let most = 0;
  for (let h = 0; h < 24; h += 0.1) { most = Math.max(most, peopleAt(h)); assert.ok(peopleAt(h) >= 30 && trafficAt(h) > 0.15 && trafficAt(h) <= 1, `${h} h`); }
  assert.ok(most <= MOST && most > 0.95 * MOST, `${most} people`);
  assert.ok(peopleAt(3) < 70 && peopleAt(8.3) > 1.25 * peopleAt(12.5) && trafficAt(3) < 0.3 && trafficAt(8.3) === 1);
  assert.ok(Math.abs(peopleAt(12.5) - PEOPLE) < 10);
});

test('with less to do, fewer cars, buses and trams come, and the tracks stay empty for longer', () => {
  const count = busy => {
    const T = makeTrains(), R = makeTraffic(7), sum = [0, 0, 0, 0];
    T.busy = busy;
    R.busy(busy);
    for (let n = 0; n < 4500; n++) { T.step(0.1); R.step(0.1); if (n > 2400) [T.all, R.cars, R.buses, R.trams].forEach((l, i) => { sum[i] += l.filter(a => i ? !a.out : a.state !== 'away').length; }); }
    return sum;
  };
  const full = count(1), quiet = count(0.2);
  full.forEach((v, i) => assert.ok(quiet[i] > 0 && quiet[i] < 0.8 * v, `${i}: ${quiet[i]} of ${v}`));
});
