// Transit hub, Mechelen: where people can walk, and that they board, get off and cross with no harm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, BUSES, edges, flights, LOW } from '../transit/src/mechelen/dims.ts';
import { PLATFORMS } from '../transit/src/mechelen/map.ts';
import { FLOORS, ROUTES as WAYS } from '../transit/src/mechelen/floors.ts';
import { MOST, peopleAt, trafficAt } from '../transit/src/mechelen/busy.ts';
import { GATES, makePlace, standers } from '../transit/src/mechelen/people.ts';
import { lookOut, makeWalks, partsOf } from '../transit/src/crossings.ts';
import { look } from '../transit/src/sight.ts';
import { ZEBRAS } from '../transit/src/mechelen/zebras.ts';
import { makeTrains } from '../transit/src/mechelen/trains.ts';
import { makeBuses } from '../transit/src/mechelen/buses.ts';
import { ROUTES } from '../transit/src/mechelen/lanes.ts';
import { makeCars } from '../transit/src/mechelen/cars.ts';
import { makeCyclists } from '../transit/src/mechelen/cyclists.ts';
import { poseAt } from '../transit/src/ways.ts';

const onBlock = ([x, z]) => x >= BLOCK.x0 && x <= BLOCK.x1 && z >= BLOCK.back && z <= BLOCK.front;
// The floors leave room to their edges, so this much past the line is still on the floor.
const near = (id, x, z) => [-0.35, 0, 0.35].some(a => [-0.35, 0, 0.35].some(b => FLOORS[id].inside(x + a, z + b)));

test('those who only stand have a floor under them', () => {
  for (const p of standers(24)) { assert.ok(onBlock([p.x, p.z]), `${p.x}, ${p.z}`); assert.equal(p.y, LOW.floor); }
});

test('a way leads from each place to each other place, and every crossing, stair and gate has room to stand', () => {
  const T = makeTrains(), walks = makeWalks(ZEBRAS.length), B = makeBuses(5, walks), { stops: goals, place: spot } = makePlace(0, T.all, B.all, walks, 0);
  assert.equal(goals.length, 12 + BUSES.count);
  for (const { a, b, ends } of ZEBRAS) { assert.ok(WAYS.free(ends[0], ...a), `${ends[0]} at ${a}`); assert.ok(WAYS.free(ends[1], ...b), `${ends[1]} at ${b}`); }
  for (const g of GATES) assert.ok(WAYS.free(g.floor, g.x, g.z), `${g.floor} at ${g.x}, ${g.z}`);
  // Each flight has two knots, and they come first.
  WAYS.knots.slice(0, 2 * flights().length).forEach(k => assert.ok(WAYS.free(k.floor, k.x, k.z), `${k.floor} at ${k.x}, ${k.z}`));
  const spots = [...goals.map(g => { const q = spot(g); assert.ok(WAYS.free(q.floor, q.x, q.z), `a place at ${q.floor}`); return q; }), ...GATES];
  for (const a of spots) for (const b of spots) assert.ok(WAYS.route(a, b), `${a.floor} to ${b.floor}`);
  // The doors of a train lie at the edge of the platform.
  for (const g of goals.slice(0, 12)) for (const [x, z] of g.doors) { const row = PLATFORMS[+g.floor.slice(1)], { back, front } = edges(row, x); assert.ok(Math.min(Math.abs(z - back), Math.abs(z - front)) < 0.6, `${g.floor}: a door ${z}, edges ${back} ${front}`); }
});

test('a bus at its stop leaves the crossing before it free', () => {
  for (const r of ROUTES) for (const { at, past } of partsOf(ZEBRAS, r.spots)) assert.ok(at > r.halt + 0.2 || past < r.halt - 12, `stop ${r.stop}: ${at} to ${past}, halt ${r.halt}`);
});

for (const seed of [11, 3]) test(`people walk, board and get off, and no bus or car meets them (seed ${seed})`, () => {
  const walks = makeWalks(ZEBRAS.length), T = makeTrains(), B = makeBuses(5, walks), C = makeCars(11, walks), Y = makeCyclists(), P = makePlace(525, T.all, B.all, walks, 420, seed), dt = 1 / 30, p0 = {};
  const rolling = [...B.all, ...C.all], board = { p: 0, s: 0 }, waits = new Map(), stood = B.all.map(() => 0), doors = B.all.map(() => 0);
  for (let n = 0; n < 270 / dt; n++) {
    const was = P.all.map(p => p.state), open = B.all.map(b => b.door > 0);
    T.step(dt); lookOut(walks, rolling, dt); B.step(dt); C.step(dt); Y.step(dt, P.all); P.step(dt);
    P.all.forEach((p, i) => {
      if (p.state === 'board' && was[i] === 'wait') board[p.goal.floor[0]]++;
      const over = p.state === 'walk' ? p.way[p.next].over : undefined;
      // The waits differ by chance: the longest one was 74 s in twelve runs.
      if (over !== undefined && !p.gone) { waits.set(p, (waits.get(p) ?? 0) + dt); assert.ok(waits.get(p) < 100, `somebody waits at crossing ${over}`); } else waits.delete(p);
    });
    B.all.forEach((b, i) => { if (b.door > 0 && !open[i]) doors[i]++; stood[i] = b.out || b.v > 0.05 || b.still ? 0 : stood[i] + dt; assert.ok(stood[i] < 150, `a bus waits at ${b.s} for stop ${b.route.stop}`); });
    if (n % 15) continue;
    const walk = P.all.filter(p => p.state !== 'away' && p.state !== 'board' && Math.abs(p.y) < 0.6);
    for (const a of rolling) if (!a.out && a.v > 0.2) for (let d = 0; d < a.long; d += 1) {
      poseAt({ spots: a.route.spots, long: a.route.spots.length / 2 - 1, round: false }, Math.max(0, a.s - d), p0);
      if (a.route.place && a.route.place !== 'square') break;
      for (const p of walk) assert.ok(Math.hypot(p.x - p0.x, p.z - p0.z) > 1, `somebody stands before a vehicle at ${p.x}, ${p.z}`);
    }
    for (const p of walk) if (p.state === 'wait') assert.ok(near(p.goal.floor, p.x, p.z), `off ${p.goal.floor} at ${p.x}, ${p.z}`);
  }
  assert.ok(board.p > 150 && board.s > 40, `${board.p} board trains and ${board.s} buses`);
  // Every bus that came in after the start opened its doors too.
  assert.ok(doors.reduce((a, b) => a + b) > 5, `${doors} times the doors opened`);
});

test('people walk before a vehicle that stands at the line, and wait for one that drives', () => {
  const step = car => { const walks = makeWalks(1); walks[0].asks = true; lookOut(walks, [{ long: 12, out: false, parts: [{ i: 0, at: 20, past: 24 }], ...car }], 0.1); return walks[0].go; };
  assert.ok(step({ s: 19, v: 0 }), 'it stands a metre before the line');
  assert.ok(step({ s: 15, v: 0 }));
  assert.ok(!step({ s: 19, v: 2 }) && !step({ s: 10, v: 5 }), 'it drives');
  assert.ok(!step({ s: 21, v: 0 }), 'it stands on the crossing');
  assert.ok(step({ s: 19, v: 0, leaves: 'waits' }) && !step({ s: 19, v: 0, leaves: 'starts' }), 'a bus says that it leaves its stop');
});

test('people who cross in a long row let a vehicle go, and go on when others hold it', () => {
  const walks = makeWalks(1), [w] = walks, car = { s: 19, v: 0, long: 12, out: false, parts: [{ i: 0, at: 20, past: 24 }] };
  let t = 0;
  for (w.on = 5; t < 60 && (w.go || !t); t += 0.1) lookOut(walks, [car], 0.1);
  assert.ok(t > 5 && t < 15, `after ${t} s`);
  // The road is free now, and it does not start.
  for (w.on = 0, t = 0; t < 60 && (!w.go || !t); t += 0.1) lookOut(walks, [car], 0.1);
  assert.ok(t > 3 && t < 6, `it gets ${t} s`);
});

test('one who joins claims the lane before it, and stops nobody who is on it already', () => {
  const spots = Float32Array.from({ length: 202 }, (_, k) => k % 2 ? 0 : k / 2), way = { spots, gives: [] }, at = (s, more) => ({ route: way, s, v: 0, long: 5, out: false, passed: 0, ...more }), eyes = { sight: 30, near: 2.3, step: 2 }, seen = (a, b) => { const ahead = { gap: 0, v: 0 }; look(a, [a, b], ahead, eyes); return ahead; };
  const side = Float32Array.from({ length: 202 }, (_, k) => k % 2 ? Math.max(0, 30 - k / 2 + 0.5) : 50), joins = { route: { spots: side, gives: [] }, s: 20, v: 3, long: 5, out: false, passed: 1 };
  assert.ok(seen(at(35), joins).gap > 100);
  const claimed = seen(at(35), { ...joins, claim: 34 });
  assert.ok(claimed.gap < 15 && claimed.v === 0);
  assert.ok(seen(at(50), { ...joins, claim: 34 }).gap > 100);
});

test('the night is quiet, the rush hour is the busiest, and no hour asks for more than there is', () => {
  let most = 0;
  for (let h = 0; h < 24; h += 0.1) { most = Math.max(most, peopleAt(h)); assert.ok(peopleAt(h) >= 20 && trafficAt(h) > 0.15 && trafficAt(h) <= 1, `${h} h`); }
  assert.ok(most <= MOST && most > 0.95 * MOST, `${most} people`);
  assert.ok(peopleAt(3) < 60 && peopleAt(8.3) > 1.5 * peopleAt(12.5) && trafficAt(3) < 0.3 && trafficAt(8.3) === 1);
});

test('with less to do, fewer cars, buses and cyclists come, and the tracks stay empty for longer', () => {
  const count = busy => {
    const T = makeTrains(), walks = makeWalks(ZEBRAS.length), B = makeBuses(5, walks), C = makeCars(11, walks), Y = makeCyclists(), all = [T, B, C, Y], sum = [0, 0, 0, 0];
    for (const q of all) q.busy = busy;
    for (let n = 0; n < 4500; n++) { for (const q of all) q.step(0.1); if (n > 2400) all.forEach((q, i) => { sum[i] += q.all.filter(a => i ? !a.out : a.state !== 'away').length; }); }
    return sum;
  };
  const full = count(1), quiet = count(0.2);
  full.forEach((v, i) => assert.ok(quiet[i] > 0 && quiet[i] < 0.75 * v, `${i}: ${quiet[i]} of ${v}`));
});
