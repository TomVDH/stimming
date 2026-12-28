// Transit hub, Vancouver Waterfront: the street. The lanes, the lights, the traffic, the wires, the ways of the people and the crowd.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, feet, LEDGE, moored, PIER, PLATFORM, SLIPS, street, toTrack, WALK, YARD } from '../transit/src/waterfront/dims.ts';
import { COACH, HALL, HOUSES, LOTS, METRO, PIER as RAFT, STATION as HOUSE, TOWERS, TREES } from '../transit/src/waterfront/map.ts';
import { INSIDE, MASTS as YARDS, PARKS, POSTS, ROADSIDE, SQUARE, STREET } from '../transit/src/waterfront/lamps.ts';
import { CORDOVA, HALF, IDS, KERBS, kerbArc, LANES, MASTS, OVER, pose, ROUTES as BUSES, SEYMOUR, STOPS } from '../transit/src/waterfront/lanes.ts';
import { FLEET, HALT, lamp, LIGHTS, makeTraffic, timeLeft } from '../transit/src/waterfront/traffic.ts';
import { HOLDERS, LINES, pastKerb } from '../transit/src/waterfront/wires.ts';
import { kerbAt, signAt } from '../transit/src/waterfront/stops.ts';
import { BAYS, PARKED } from '../transit/src/waterfront/parking.ts';
import { CLIMBS, FLOORS, ROUTES } from '../transit/src/waterfront/floors.ts';
import { ZEBRAS } from '../transit/src/waterfront/zebras.ts';
import { GATES, makePlace } from '../transit/src/waterfront/people.ts';
import { carsAt, MOST, peopleAt } from '../transit/src/waterfront/busy.ts';
import { commuterDoors, makeCommuter, metroDoors, OPENS, standsAt, TURN } from '../transit/src/waterfront/trains.ts';
import { aboard, FIRST, HOME, openFor, PERIOD, STAY } from '../transit/src/waterfront/ferry.ts';
import { nearest, within } from '../transit/src/lines.ts';
import { WIRE } from '../transit/src/trolley.ts';

const P = () => ({ x: 0, z: 0, dx: 1, dz: 0 }), onBlock = p => p.x > BLOCK.x0 && p.x < BLOCK.x1 && p.z < BLOCK.front;

test('each lane lies on the road, and clear of the houses', () => {
  for (const id of IDS) {
    const l = LANES[id], p = P();
    for (let s = 0; s < l.long; s++) {
      pose(l, s, p);
      if (!onBlock(p)) continue;
      if (l.place === 'harbour') { assert.equal(l.y(p.x, p.z), YARD + 0.08); continue; }
      // Half a car fits on the road, or on the part inside the round kerbs.
      const kerb = pastKerb([p.x, p.z]), round = KERBS.some(side => { const { corner, arc } = kerbArc(side); return within([p.x, p.z], [corner, ...arc]); });
      assert.ok(kerb < -0.9 || round || Math.hypot(p.x - 20.5, p.z - 97.2) < 14, `${id} at ${s}: ${kerb}`);
      for (const h of [HOUSE, ...TOWERS.map(t => t.line)]) assert.ok(!within([p.x, p.z], h) && nearest([...h, h[0]], [p.x, p.z]).d > 1.4, `${id} at ${s}`);
    }
  }
});

test('one street has green at a time, and people know how long theirs lasts', () => {
  const seen = { cordova: 0, seymour: 0 };
  for (let t = 0; t < 142; t += 0.5) {
    const now = LIGHTS.turns.map(g => lamp(g, t));
    assert.ok(now.filter(l => l !== 'red').length <= 1, `${t}: ${now}`);
    for (const g of LIGHTS.turns) { if (lamp(g, t) === 'green') { seen[g]++; assert.ok(timeLeft(g, t) > LIGHTS.yellow + LIGHTS.clear); } else assert.equal(timeLeft(g, t), 0); }
  }
  assert.ok(seen.cordova && seen.seymour);
  // A slow person gets over Cordova Street in one green.
  for (const { a, b } of ZEBRAS) assert.ok(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8 + 3 < LIGHTS.green.seymour, `${a}`);
});

test('ten minutes of traffic: nobody drives into another, and all buses come and stop', () => {
  const road = makeTraffic(5, 22, null, MOST.cars), p = P(), stops = {}, used = new Set();
  let most = 0;
  for (let i = 0; i < 6000; i++) {
    const was = road.all.map(a => a.s);
    road.step(0.1);
    const on = road.all.filter(a => !a.out);
    road.all.forEach((a, k) => { if (!a.out && was[k] >= 0) assert.ok(a.s - was[k] < 1.5 && a.s >= was[k] - 1e-6, `${a.kind} jumps`); });
    for (const a of on) { used.add(a.path); if (a.wait > 0) stops[a.line] = (stops[a.line] ?? 0) + 0.1; if (a.door > 0) assert.ok(a.v < 1, 'a door is open on the way'); }
    most = Math.max(most, on.filter(a => !a.line).length);
    if (i % 5) continue;
    const spots = on.map(a => Array.from({ length: Math.ceil((a.long - 0.9) / 1.2) }, (_, n) => { pose(a.route, a.s - 0.9 - 1.2 * n, p); return [p.x, p.z]; }));
    for (let a = 0; a < on.length; a++) for (let b = a + 1; b < on.length; b++) if (on[a].place === on[b].place) assert.ok(!spots[a].some(u => spots[b].some(v => Math.hypot(u[0] - v[0], u[1] - v[1]) < 1.75)), `${on[a].kind} on ${on[a].path} and ${on[b].kind} on ${on[b].path} at ${(i / 10).toFixed(1)}`);
  }
  assert.equal(used.size, IDS.length);
  assert.ok(most >= 20 && most <= 22, `${most}`);
  for (const [id, r] of Object.entries(BUSES)) if (r.stop) assert.ok(stops[id] > HALT.time * 2, `${id}: ${stops[id]}`);
  assert.equal(road.buses.length, FLEET.trolley + FLEET.trolleyBendy);
  // Fewer cars at night.
  road.want = carsAt(3);
  for (let i = 0; i < 1500; i++) road.step(0.1);
  assert.ok(road.all.filter(a => !a.out && !a.line).length <= carsAt(3) + 1);
});

test('the buses stop beside the kerb, before the old station', () => {
  for (const id of STOPS) for (const d of [0.4, 4, 8, 14]) {
    const { x, z } = kerbAt(id, d);
    assert.ok(Math.abs(pastKerb([x, z])) < 0.1 && FLOORS.station.inside(x, z - 0.6), `${id}: ${x}, ${z}`);
  }
  for (const p of [...STOPS.map(id => { const { x, z } = signAt(id); return [x, z]; }), ...HOLDERS, ...MASTS]) assert.ok(pastKerb(p) > 0.3, `${p} stands on the road`);
});

test('a line hangs over each lane of the trolleybuses, within reach of the poles', () => {
  const p = P();
  for (const id of Object.values(BUSES).map(r => r.lane)) {
    const line = LINES[id];
    assert.ok(line.hung.length >= 4, `${id}: ${line.hung.length}`);
    for (let s = Math.ceil(line.from); s < line.upTo; s++) { pose(LANES[id], s, p); assert.ok(Math.hypot(line.at[s].x - p.x, line.at[s].z - p.z) < 1 && Math.abs(line.y[s] - street(p.x, p.z) - WIRE.high) < 0.35, `${id} at ${s}`); assert.ok(onBlock(line.at[s])); }
  }
});

test('the parked cars stand in their car parks, and touch no other bay', () => {
  assert.ok(PARKED.length > 80 && PARKED.length < BAYS.length);
  for (const [i, a] of BAYS.entries()) {
    assert.ok(LOTS.some(l => within([a.x, a.z], l)));
    for (const b of BAYS.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2.7, `${a.x}, ${a.z}`);
  }
});

test('every way of the people stays on its floor, and leads from each gate to each other one', () => {
  for (const c of CLIMBS) [c.a, c.b].forEach((p, k) => assert.ok(ROUTES.free(c.ends[k], ...p), `${c.ends[k]}: ${p}`));
  for (const z of ZEBRAS) [z.a, z.b].forEach((p, k) => assert.ok(ROUTES.free(z.ends[k], ...p), `${z.ends[k]}: ${p}`));
  ROUTES.knots.forEach((k, i) => k.near.forEach(n => {
    if (n.climb || n.over !== undefined || n.to < i) return;
    const q = ROUTES.knots[n.to], d = Math.hypot(q.x - k.x, q.z - k.z);
    for (let s = 0; s <= d; s += 0.5) assert.ok(ROUTES.clear(k.floor, k.x + (q.x - k.x) * s / d, k.z + (q.z - k.z) * s / d), `${k.floor}: from ${k.x}, ${k.z} to ${q.x}, ${q.z}`);
  }));
  const pier = [{ floor: 'pier', x: 95, z: -140 }, { floor: 'pier', x: 66, z: -150 }, { floor: 'coach', x: 100, z: 21.5 }];
  for (const a of GATES) { assert.ok(ROUTES.free(a.floor, a.x, a.z), `${a.x}, ${a.z}`); for (const b of [...GATES, ...pier]) if (a !== b) assert.ok(ROUTES.route(a, b), `${a.floor} to ${b.floor}`); }
});

test('the doors lie beside their platform, and are open when the clocks say so', () => {
  for (const on of [false, true]) { const doors = metroDoors(on); assert.ok(doors.length >= 4, `${doors.length}`); }
  for (const k of [0, 1]) assert.equal(commuterDoors(k).length % 2, 0);
  const all = Array.from({ length: Math.floor(TURN * 2) }, (_, i) => standsAt(i / 2));
  assert.ok(all.some(s => s.off > 10) && all.some(s => s.on > 10) && all.some(s => !s.on && !s.off));
  assert.ok(openFor(30).off > 0 && !openFor(30).on && openFor(120).on > 0 && !openFor(120).off && !openFor(STAY).on && !openFor(PERIOD / 2).on);
  assert.ok(aboard(-10) === 1 && aboard(70) < 0.3 && aboard(STAY) === 1);
});

test('five minutes of people: they walk, board and get off, and nobody walks over the ferry', () => {
  let metro = OPENS, ferry = -FIRST;
  const commuter = makeCommuter(), road = makeTraffic(5, 20, null, MOST.cars), boards = new Set();
  commuter.set(16.13);
  const crowd = makePlace(500, { metro: () => metro, ferry: () => ferry, commuter, road }), [mx, mz] = moored(SLIPS[HOME]), [u, v] = SLIPS[HOME].way;
  let left = 0;
  for (let i = 0; i < 300 * 15; i++) {
    const dt = 1 / 15;
    metro += dt; ferry += dt;
    commuter.step(dt); road.step(dt); crowd.step(dt);
    for (const p of crowd.all) {
      if (p.state === 'board') { boards.add(p.goal.floor); continue; }
      if (p.state === 'away' || i % 15) continue;
      assert.ok(Number.isFinite(p.x + p.y + p.z));
      const off = Math.abs((p.z - mz) * u - (p.x - mx) * v), along = Math.abs((p.x - mx) * u + (p.z - mz) * v);
      // Who gets off starts a step inside its door.
      if (p.y < -11 && along < 17) assert.ok(off > LEDGE.from - (ferry > 5 && ferry < 78 ? 1.6 : 0.6), `on the ferry at ${p.x}, ${p.z}`);
      if (p.y < -11 && off > LEDGE.from - 1 && off < LEDGE.to && ferry > 10 && ferry < 70 && (p.x - mx) * -v + (p.z - mz) * u < 0) left++;
    }
  }
  assert.ok(boards.has('station') && boards.has('metro') && boards.has('pier') && boards.has('coach'), `${[...boards]}`);
  assert.ok(left > 20, `${left}`);
});

test('the hours ask for no more than the most', () => {
  for (let h = 0; h < 24; h += 0.1) assert.ok(peopleAt(h) <= MOST.people && carsAt(h) <= MOST.cars && peopleAt(h) > 0, `${h}`);
  assert.ok(peopleAt(8.3) > 2 * peopleAt(6) && carsAt(17.4) > carsAt(23));
});

test('each lamp post stands on the block, clear of roads, tracks, bays, trees and houses', () => {
  const lanes = IDS.flatMap(id => { const l = LANES[id], p = P(); return Array.from({ length: Math.floor(l.long) }, (_, s) => { pose(l, s, p); return [p.x, p.z]; }); });
  assert.ok(STREET.length > 14 && ROADSIDE.length > 5 && YARDS.length > 5 && PARKS.length > 9 && SQUARE.length > 7);
  for (const { x, z, foot, high, dx, dz, reach } of POSTS) {
    const at = `a post at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    assert.ok(onBlock({ x, z }) && onBlock({ x: x + dx * reach, z: z + dz * reach }), at);
    assert.ok(lanes.every(q => Math.hypot(q[0] - x, q[1] - z) > 1.5), `${at} on a lane`);
    for (const h of [HOUSE, ...TOWERS.map(t => t.line), ...HOUSES.map(h => h.line)]) assert.ok(!within([x, z], h), `${at} in a house`);
    assert.ok(TREES.every(t => Math.hypot(t[0] - x, t[1] - z) > 1), `${at} in a tree`);
    if (foot === YARD) {
      assert.ok(toTrack([x, z]) > 2.6, `${at} on a track`);
      assert.ok(feet().every(f => Math.hypot(f.x - x, f.z - z) > 3), `${at} in the walkway's feet`);
      assert.ok(nearest(WALK.line, [x, z]).d > WALK.wide / 2 + 1 || foot + high < WALK.floor - 0.4, `${at} in the walkway`);
    }
    for (const b of BAYS) { const u = (x - b.x) * b.dx + (z - b.z) * b.dz, v = (z - b.z) * b.dx - (x - b.x) * b.dz; assert.ok(Math.abs(u) > 2.8 || Math.abs(v) > 1.4, `${at} in a bay`); }
  }
});

test('a street lamp hangs over the road and the wires, and a lamp under a roof leaves room for people', () => {
  for (const { x, z, dx, dz, reach, high } of STREET) { assert.ok(pastKerb([x + dx * reach, z + dz * reach]) < pastKerb([x, z]) - 2); assert.ok(high > WIRE.post); }
  assert.ok(INSIDE.length > 100 && INSIDE.length < 160, `${INSIDE.length} lamps`);
  for (const { x, y, z } of INSIDE) {
    // The floor under a lamp is the highest one that lies under it.
    const under = [within([x, z], RAFT) && PIER.deck, within([x, z], METRO) && PLATFORM.metro, within([x, z], COACH) && PLATFORM.coach, (within([x, z], HALL) || nearest(WALK.line, [x, z]).d < WALK.wide / 2) && WALK.floor, z > 60 && street(x, z)].filter(f => typeof f === 'number' && f < y);
    assert.ok(under.length && y - Math.max(...under) > 2.4, `a lamp at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`);
  }
});
