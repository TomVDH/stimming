// Commercial–Broadway: the pure sizes. What stands on the map must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, CAR, columns, crossings, DOWN, edges, free, ground, HALL, ledgeAt, LOWER, lower, lowerRail, nearest, path, street, trench, UPPER, WAY, within } from '../transit/src/broadway/dims.ts';
import { BUILDINGS, DECKS, ROADS, STATION, TRACKS } from '../transit/src/broadway/map.ts';
import { clearToDoor, GATES, makePlace } from '../transit/src/broadway/people.ts';
import { CLIMBS, FLOORS, pastKerb, ROUTES as PATHS } from '../transit/src/broadway/routes.ts';
import { BANK, SHRUBS, STREET, undergrowth, weeds } from '../transit/src/broadway/green.ts';
import { OVER, ZEBRAS } from '../transit/src/broadway/zebras.ts';
import { bays, FENCE, FENCES, SHORT } from '../transit/src/broadway/fence.ts';
import { COLUMN, COLUMNS, LIFT, ROOF, roofAt, ROOFS, SCREEN, SCREENS, step, STEPS, stepZ, WALL } from '../transit/src/broadway/lower.ts';
import { LINES, makeTrains, place, shown } from '../transit/src/broadway/trains.ts';
import { makeFreight, most, onLine as onRails, place as freightPlace, rail as freightRail, SPEED, stack, WAY as FREIGHT } from '../transit/src/broadway/freight.ts';
import { BOX, COACH } from '../shared/vehicles/sizes.ts';
import { backOf, CORNER, IDS, KERB, ON, poleOf, pose, ROUTES, SHIFT, WAYS } from '../transit/src/broadway/lanes.ts';
import { CROSSINGS, HOLDERS, LINES as WIRES, onLine, reach, SPANS, TURN, WIRE } from '../transit/src/broadway/wires.ts';
import { savedSky, SKIES } from '../transit/src/skies.ts';
import { ARM, BACK, INSIDE, STREET as LAMPS } from '../transit/src/broadway/lamps.ts';
import { GATE, LANES, ROWS } from '../transit/src/broadway/gates.ts';
import { LONG as CAR_LONG } from '../shared/vehicles/sizes.js';
import { BAYS, BLOCKS, GROUND, ISLANDS, MASTS, PARKED, PLANTS } from '../transit/src/broadway/carpark.ts';
import { BIKES, BOXES, FRONT as TENTH_FRONT, grid, LOBBY, MACHINES, PIERS, TENTH } from '../transit/src/broadway/south.ts';
import { LOW, STORE } from '../transit/src/broadway/store.ts';
import { at as before, FOOT, FRONT } from '../transit/src/broadway/theatre.ts';
import * as centre from '../transit/src/broadway/centre.ts';
import * as northeast from '../transit/src/broadway/northeast.ts';
import * as northwest from '../transit/src/broadway/northwest.ts';
import * as southeast from '../transit/src/broadway/southeast.ts';
import * as roofs from '../transit/src/broadway/roofs.ts';
import * as frames from '../transit/src/broadway/frames.ts';
import * as north from '../transit/src/broadway/north.ts';
import { DOWNTOWN } from '../transit/src/broadway/downtown.ts';
import { NORTH_SHORE } from '../transit/src/broadway/ridge.ts';
import { PANEL, SHELTERS, SOLID, through } from '../transit/src/broadway/shelters.ts';
import { carsAt, MOST, peopleAt } from '../transit/src/broadway/busy.ts';
import { HOURS, hourOf, savedHour } from '../transit/src/hours.ts';
import { FLEET, KINDS, lamp, LIGHTS, makeTraffic } from '../transit/src/broadway/traffic.ts';

const HOLDERS_COUNT = HOLDERS.length;
const onBlock = ([x, z]) => x > BLOCK.x0 && x < BLOCK.x1 && z > BLOCK.back && z < BLOCK.front;
// How far a point lies past the nearest kerb: less than 0 is on a street.
const kerb = p => Math.min(...ROADS.map(r => nearest(r.line, p).d - r.wide / 2));
const walk = function* (line, step = 2) { const p = path(line); for (let s = 0; s <= p.long; s += step) { const q = p.at(s); if (onBlock([q.x, q.z])) yield [q.x, q.z]; } };

test('the trench is as deep and as wide as the city measured it', () => {
  for (let x = LOWER.x0; x <= LOWER.x1; x += 5) {
    const t = trench(x), wide = t.south - t.north, floor = t.floorSouth - t.floorNorth, deep = street(x, t.south) - t.floor;
    assert.ok(wide > 46 && wide < 53, `${wide} m across at ${x}`);
    assert.ok(floor > 25 && floor < 30, `${floor} m floor at ${x}`);
    assert.ok(deep > 17 && deep < 20, `${deep} m deep at ${x}`);
  }
  assert.ok(Math.abs(street(0, -20)) < 1);
});

test('the ground runs on without a cliff over the banks', () => {
  for (let x = BLOCK.x0; x <= BLOCK.x1; x += 9) for (let z = BLOCK.back; z < BLOCK.front; z += 0.5) if (z > ledgeAt(x) || z + 0.5 < ledgeAt(x)) assert.ok(Math.abs(ground(x, z + 0.5) - ground(x, z)) < 5, `${x}, ${z}`);
});

test('the lower tracks lie on the floor, clear of the platform and of each other', () => {
  for (const line of [TRACKS.lowerNorth, TRACKS.lowerSouth, TRACKS.freight]) for (const [x, z] of walk(line)) {
    const t = trench(x), over = line === TRACKS.freight ? freightRail(x) - t.floor : lowerRail(x) - t.ledge;
    assert.ok(line === TRACKS.freight ? z - 1.6 > ledgeAt(x) + 0.6 : z < ledgeAt(x) - CAR.wide / 2 - 0.3, `${x}, ${z} is on the wrong side of the wall`);
    assert.ok(z > t.floorNorth - 0.5 && z < t.floorSouth + 0.5, `${x}, ${z} is off the floor`);
    assert.ok(over > 0.18 && over < 1.95, `the rail is ${over} m over the floor at ${x}`);
  }
  for (const [x, z] of walk(TRACKS.lowerSouth)) assert.ok(nearest(TRACKS.freight, [x, z]).d > 4, `${x}`);
  for (const line of [TRACKS.lowerNorth, TRACKS.lowerSouth]) for (const [x, z] of walk(line)) if (x > LOWER.x0 && x < LOWER.x1) {
    const gap = Math.max(edges(x).north - z, z - edges(x).south);
    assert.ok(gap > CAR.wide / 2 - 0.2 && gap < CAR.wide / 2 + 0.3, `${gap} m from the platform at ${x}`);
  }
});

test('the tracks bend like rails, with no corner', () => {
  for (const [id, line] of Object.entries(TRACKS)) for (let i = 2; i < line.length; i++) {
    const [a, b] = [1, 0].map(k => Math.atan2(line[i - k][1] - line[i - k - 1][1], line[i - k][0] - line[i - k - 1][0])), turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
    assert.ok(turn < 0.035, `${id} turns ${turn} at ${line[i - 1]}`);
  }
});

test('the guideway clears the streets, and no column stands on a street, a track or a bridge', () => {
  for (const line of [TRACKS.upperWest, TRACKS.upperEast]) {
    for (const p of walk(line)) for (const r of ROADS) if (nearest(r.line, p).d < r.wide / 2) assert.ok(WAY.under - street(...p) > 4.5, `${p}`);
    const all = columns(line);
    assert.ok(all.length > 5);
    for (const { x, z } of all) assert.ok(free([x, z]), `${x}, ${z}`);
    all.slice(1).forEach((c, i) => assert.ok(Math.hypot(c.x - all[i].x, c.z - all[i].z) < 50));
  }
});

test('a train at an upper platform stands beside it, and never in it', () => {
  for (const [line, edge] of [[TRACKS.upperWest, STATION.island], [TRACKS.upperEast, STATION.island], [TRACKS.upperEast, STATION.outer]]) {
    const near = [...walk(line)].map(p => nearest([...edge, edge[0]], p).d).filter(d => d < 3);
    assert.ok(near.length > 30 && near.every(d => d > CAR.wide / 2 - 0.25), `${Math.min(...near)}`);
  }
});

test('the stairs go from the hall to the lower platform', () => {
  assert.equal(DOWN.x1, HALL.x1);
  assert.ok(Math.abs(DOWN.y2 - lower(DOWN.x2)) < 0.1 && DOWN.x2 < LOWER.x1);
  assert.ok(DOWN.z - DOWN.w / 2 > edges(DOWN.x2).north + 1.5 && DOWN.z + DOWN.w / 2 < edges(DOWN.x2).south - 1.5);
});

test('each bridge spans the whole trench', () => {
  for (const [name, deck] of Object.entries(DECKS)) for (const z of [-30, -45, -60, -68]) assert.equal(crossings(deck, z).length, 2, `${name} at ${z}`);
});

test('no building stands in the trench, on a big street or in the station', () => {
  for (const { line } of BUILDINGS) for (const p of line) {
    const t = trench(p[0]);
    assert.ok(p[1] > t.south || p[1] < t.north, `${p}`);
    assert.ok(!Object.values(STATION).slice(0, 2).some(s => within(p, s)), `${p}`);
  }
});

test('each train keeps right, and its doors open to its platform only', () => {
  const sides = Object.fromEntries(LINES.map(l => [l.id, [l.right, l.left]]));
  assert.deepEqual(sides, { upperEast: [true, true], upperWest: [false, true], lowerSouth: [false, true], lowerNorth: [false, true] });
});

test('a train at its stop stands along its platform', () => {
  for (const track of LINES) {
    const train = { track, state: 'stand', s: track.stop }, spots = track.fleet.mids.map((_, i) => place(train, i));
    if (track.id.startsWith('lower')) for (const p of spots) assert.ok(p.x - 9 > LOWER.x0 && p.x + 9 < LOWER.x1, `${track.id} at ${p.x}`);
    else for (const p of spots) assert.ok(nearest([...STATION.island, STATION.island[0]], [p.x, p.z]).d < 2.2, `${track.id} at ${p.x}, ${p.z}`);
    const floor = spots[0].y + track.fleet.floor;
    assert.ok(Math.abs(floor - (track.id.startsWith('lower') ? lower(spots[0].x) : UPPER)) < 0.01);
  }
});

test('trains run at real speed, stop, open their doors only at a stop, and come back', () => {
  const trains = makeTrains(), seen = new Map(LINES.map(l => [l, new Set()])), dt = 1 / 30;
  const was = trains.all.map(a => ({ s: a.s, v: a.v, state: a.state }));
  for (let t = 0; t < 400; t += dt) {
    trains.step(dt);
    trains.all.forEach((a, i) => {
      const b = was[i];
      seen.get(a.track).add(a.state);
      assert.ok(a.v <= 14 && a.v >= 0);
      if (a.state === b.state && a.state !== 'away') {
        assert.ok(a.s >= b.s - 1e-9 && a.s - b.s <= 14 * dt + 1e-9, `${a.track.id} jumps`);
        assert.ok(a.v - b.v < 1.05 * dt && b.v - a.v < 1.3 * dt, `${a.track.id}: ${(a.v - b.v) / dt} m/s2`);
      }
      if (a.door > 0) assert.ok(a.state === 'stand' && a.s === a.track.stop, `${a.track.id} opens a door on the way`);
      Object.assign(b, { s: a.s, v: a.v, state: a.state });
    });
  }
  for (const [l, states] of seen) assert.equal(states.size, 4, l.id);
});

test('a train is off the block before it goes away, and the cars keep their distance', () => {
  for (const track of LINES) {
    for (const s of [0, track.way.long + track.fleet.long]) track.fleet.mids.forEach((_, i) => { const p = place({ track, s }, i); if (shown({ track, state: 'out', s }, i)) assert.ok(!onBlock([p.x, p.z]), `${track.id} at ${s}`); });
    for (let s = track.fleet.long; s < track.way.long; s += 3) for (let i = 1; i < track.fleet.mids.length; i++) {
      const a = place({ track, s }, i - 1), b = place({ track, s }, i), d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      assert.ok(Math.abs(d - (track.id.startsWith('lower') ? 12.7 : 17.02)) < 0.25, `${track.id}: ${d} m between two cars at ${s}`);
    }
  }
});

test('a freight train is longer than the line, never stops, clears the hall, and comes back both ways', () => {
  const { train, step } = makeFreight(), ways = new Set(), seen = new Set(), dt = 0.25;
  let runs = 0, gap = 0, was = train.s;
  assert.ok(train.wait <= 0 && train.s > 0, 'the place opens with a train');
  for (let t = 0; t < 7200; t += dt) {
    step(dt);
    if (train.wait > 0) { gap += dt; was = -1; continue; }
    if (train.s < was || was < 0) { runs++; assert.ok(!runs || gap > 60, `${gap} s between two trains`); gap = 0; ways.add(train.dir); } else assert.ok(Math.abs(train.s - was - SPEED * dt) < 1e-6, 'it stopped');
    was = train.s;
    assert.ok(train.long > FREIGHT.long, `${train.long} m`);
    assert.equal(train.cars[0].body, 'dieselLoco');
    const here = train.cars.filter(c => onRails(train, c)), count = {};
    for (const c of here) { seen.add(c.body); count[c.body] = (count[c.body] ?? 0) + 1; }
    for (const [body, n] of Object.entries(count)) assert.ok(n <= most(body), `${n} of ${body}`);
    for (let i = 1; i < here.length; i++) assert.ok(here[i].mid - here[i - 1].mid >= (here[i].long + here[i - 1].long) / 2, 'two cars touch');
  }
  assert.ok(runs > 14 && runs < 40, `${runs} trains in two hours`);
  assert.equal(ways.size, 2);
  assert.deepEqual([...seen].sort(), ['dieselLoco', 'hopper', 'tankCar', 'wellCar']);
  // Two containers high, and still under the hall and both bridges.
  for (const [x] of walk(TRACKS.freight)) assert.ok(freightRail(x) + stack(1) + BOX.high < -8, `${x}`);
  const { dx, dy, dz } = freightPlace({ s: 200, dir: -1, wait: 0 }, { mid: 20, long: 17 });
  assert.ok(dx < 0 && Math.abs(Math.hypot(dx, dy, dz) - 1) < 1e-9);
});

test('each lane lies on its street and runs on without a jump', () => {
  const p = {}, q = {};
  for (const id of IDS) {
    const w = WAYS[id];
    // The way behind the trench has no lights.
    if (id !== 'layover') assert.ok(w.line > 80 && w.clear > w.line + 8 && w.clear < w.long, `${id}: ${w.line}, ${w.clear}, ${w.long}`);
    // The fast bus comes to it from the Drive's bridge, and leaves it on Broadway.
    pose(id, 0, p); assert.ok(id === 'layover' || !onBlock([p.x, p.z]), `${id} starts on the block`);
    pose(id, w.long, p); assert.ok(id === 'layover' || !onBlock([p.x, p.z]), `${id} ends on the block`);
    for (let s = 0; s + 0.5 < w.long; s += 0.5) {
      pose(id, s, p); pose(id, s + 0.5, q);
      assert.ok(Math.abs(Math.hypot(q.x - p.x, q.z - p.z) - 0.5) < 0.02 && p.dx * q.dx + p.dz * q.dz > 0.99, `${id} jumps at ${s}`);
      // The rounded kerbs and the wedges at the split widen the map's streets.
      const wedge = p.x > -2 && p.x < 26 && p.z > -22 && p.z < 24, behind = id === 'layover' && p.z < trench(p.x).north && kerb([p.x, p.z]) > -0.8, corner = Math.hypot(p.x - CORNER[0], p.z - CORNER[1]) < 21;
      if (onBlock([p.x, p.z]) && behind) assert.ok(p.z < north.SOUTH_KERB(p.x) - 1.5 && (p.z > north.MIDDLE + north.HALF + 1.4 || p.x < north.ISLANDS[0][0]), `${id} leaves the road at ${p.x}, ${p.z}`);
      else if (onBlock([p.x, p.z]) && !wedge && !corner) assert.ok(kerb([p.x, p.z]) < -0.8, `${id} leaves the street at ${p.x}, ${p.z}`);
    }
  }
});

test('the poles of the lights stand off the road and out of the buildings', () => {
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const p = poleOf(u, v);
    assert.ok(kerb(p) > 1 && !BUILDINGS.some(b => within(p, b.line)), `${p}`);
    // The kerb is round: the pole lies inside the bend.
    assert.ok(Math.hypot(...backOf(u, v).map(d => KERB.bend - d)) < KERB.bend - 0.5);
  }
});

test('one group at a time has green', () => {
  for (let t = 0; t < 200; t += 0.5) assert.ok(LIGHTS.turns.filter(g => lamp(g, t) !== 'red').length <= 1);
});

test('cars and buses keep right, stop at red, never touch, and use every way', () => {
  const road = makeTraffic(), used = new Set(), p = {}, dt = 1 / 30, body = a => [0.1, 0.5, 0.9].map(f => { pose(a.path, a.s - a.long * f, p); return [p.x, p.z]; });
  assert.deepEqual([...new Set(road.all.map(a => a.kind))].sort(), [...KINDS, ...Object.keys(FLEET)].sort());
  let on = 0, n = 0;
  for (let i = 0; i < 12000; i++) {
    const was = road.all.map(a => ({ s: a.s, out: a.out, path: a.path }));
    road.step(dt);
    const live = road.all.filter(a => !a.out);
    on += live.filter(a => !a.route).length; n++;
    road.all.forEach((a, k) => {
      // Who gives up a right turn takes the way straight on.
      if (a.out || was[k].out || a.path !== was[k].path) return;
      used.add(a.path);
      const w = WAYS[a.path];
      assert.ok(a.s >= was[k].s && a.v < 15, `${a.path} at ${a.v} m/s`);
      assert.ok(a.a > -6, `${a.path} brakes at ${a.a}`);
      if (was[k].s <= w.line && a.s > w.line) assert.notEqual(lamp(w.group, road.t), 'red', `${a.path} runs a red light`);
    });
    if (i % 10) continue;
    const all = live.map(body);
    for (let x = 0; x < all.length; x++) for (let y = 0; y < x; y++) for (const g of all[x]) for (const h of all[y]) assert.ok(Math.hypot(g[0] - h[0], g[1] - h[1]) > 1.9, `${live[x].path} and ${live[y].path} touch`);
  }
  assert.equal(used.size, IDS.length);
  assert.ok(on / n > 30 && on / n <= 40, `${on / n} cars`);
});

test('each bus stops at its stop, opens its doors only there, and every route runs', () => {
  const road = makeTraffic(), seen = new Set(), opened = new Set(), shut = new Map();
  for (let i = 0; i < 6000; i++) {
    road.step(1 / 20);
    for (const a of road.all) {
      if (!a.route || a.out) { shut.delete(a); continue; }
      const { way, bus, halt } = ROUTES[a.route];
      assert.ok(a.path === way && a.kind === bus);
      seen.add(a.route);
      if (a.door > 0) { opened.add(a.route); assert.ok(a.v < 0.8 && Math.abs(a.s - halt) < 1.2, `${a.route} opens at ${a.s - halt} m from its stop`); }
      if (!a.served) assert.ok(a.s < halt + 0.7, `${a.route} misses its stop`);
    }
  }
  assert.equal(seen.size, Object.keys(ROUTES).length);
  // The bus behind the trench keeps its doors shut.
  assert.ok(opened.size === seen.size - 1 && !opened.has('waits'));
});

test('the fast bus goes on from the Drive to the road behind the trench and back to Broadway, and never jumps', () => {
  const road = makeTraffic(), p = {}, q = {}, last = new Map(), went = new Set();
  let rests = 0, n = 0;
  for (let i = 0; i < 12000; i++) {
    road.step(1 / 20);
    let still = 0;
    for (const a of road.all) {
      if (a.kind !== 'rapid') continue;
      if (a.out) { last.delete(a); continue; }
      const spots = [0, a.long / 2, a.long].map(d => { pose(a.path, a.s - d, p); return [p.x, p.z]; }), was = last.get(a);
      if (was) spots.forEach(([x, z], k) => assert.ok(Math.hypot(x - was.spots[k][0], z - was.spots[k][1]) < 0.85, `${was.route} to ${a.route} jumps`));
      if (was && was.route !== a.route) went.add(`${was.route} ${a.route}`);
      if (a.route === 'waits' && a.v < 0.1) still++;
      last.set(a, { spots, route: a.route });
    }
    n++; rests += still > 0;
    assert.ok(still < 5, `${still} buses in the row`);
  }
  assert.deepEqual([...went].sort(), ['ends waits', 'waits starts']);
  assert.ok(rests / n > 0.4, `${rests / n}`);
  // A trolleybus never meets it on the bridge to Broadway.
  assert.ok(WAYS.layover.joins[0].from > ROUTES.waits.halt + 60 && Object.values(SHIFT.layover).some(v => v > 0));
  pose('layover', ROUTES.waits.halt, q);
  assert.ok(q.dx > 0.999 && q.z - 1.3 - north.MIDDLE > north.HALF && north.SOUTH_KERB(q.x) - q.z > 1.6);
});

test('a stop lies on the block, and a bus at a stop past the corner is clear of the crossing', () => {
  const p = {};
  for (const [id, { way, bus, halt }] of Object.entries(ROUTES)) {
    pose(way, halt, p);
    const { line, clear } = WAYS[way], long = bus === 'trolley' ? COACH.solo.long : COACH.bendy.long;
    assert.ok(onBlock([p.x, p.z]), id);
    assert.ok(halt < line - 2 || halt - long > clear, `${id}: ${halt}, ${line}, ${clear}`);
  }
});

test('the posts stand off the road, and the wires clear the buses, the guideway and the lights', () => {
  for (const p of HOLDERS) assert.ok(kerb(p) > 0.4 && !BUILDINGS.some(b => within(p, b.line)), `${p}`);
  assert.ok(SPANS.length > 14);
  for (const line of [...Object.values(WIRES), TURN]) for (let s = Math.ceil(line.from); s < line.upTo; s++) {
    const { x, z } = line.at[s], high = line.y[s] - street(x, z), over = Math.min(...[TRACKS.upperWest, TRACKS.upperEast].map(l => nearest(l, [x, z]).d));
    assert.ok(high > COACH.pole.pivot + 0.8 && high <= WIRE.high + 1e-9, `${line.way}: ${high} m at ${s}`);
    if (over < 6) assert.ok(WAY.under - line.y[s] > 0.4, `${line.way} at ${s}`);
  }
  // Two pairs cross in four points, and four routes cross each other. The left turn adds its own.
  assert.ok(CROSSINGS.length >= 16);
});

test('the poles of a trolleybus reach its wires all along its way', () => {
  const p = {}, tip = [0, 0, 0], near = [0, 0, 0];
  for (const { way, bus } of Object.values(ROUTES)) {
    const line = WIRES[way], back = bus === 'trolley' ? COACH.solo.pole : COACH.bendy.pole;
    if (bus === 'rapid') { continue; }
    for (let s = 40; s < WAYS[way].long - 2; s += 1.5) {
      pose(way, s - back, p);
      const foot = [p.x, street(p.x, p.z) + COACH.pole.pivot, p.z];
      reach(line, s - back, foot, tip);
      assert.ok(Math.abs(Math.hypot(...tip.map((v, i) => v - foot[i])) - COACH.pole.long) < 0.02, `${way} at ${s}`);
      const least = Math.min(...Array.from({ length: 30 }, (_, i) => { onLine(line, s - back - i * 0.4, 0, near); return Math.hypot(...near.map((v, k) => v - tip[k])); }));
      assert.ok(least < 0.21, `${way}: ${least} m from the wire at ${s}`);
      // The poles lean to the side by a few degrees at most.
      assert.ok(((tip[0] - p.x) * p.dx + (tip[2] - p.z) * p.dz) / COACH.pole.long < -0.85, `${way} at ${s}`);
    }
  }
});

test('ways that share a lane know each other there', () => {
  assert.ok(Math.abs(ON.eastInner.eastLeft[10] - 10) < 1);
  assert.ok(Number.isNaN(ON.eastInner.westInner[100]));
  assert.ok(Number.isNaN(ON.eastInner.eastOuter[60]));
});

test('people come free at each end of the stairs, the crossings and the gates, and every floor joins every other', () => {
  const { free, route } = PATHS, spots = [...CLIMBS, ...ZEBRAS].flatMap(({ a, b, ends }) => [[ends[0], ...a], [ends[1], ...b]]);
  for (const [floor, x, z] of [...spots, ...GATES.map(g => [g.floor, g.x, g.z])]) assert.ok(free(floor, x, z), `${floor} ${x}, ${z}`);
  const some = Object.fromEntries(spots.map(([floor, x, z]) => [floor, { floor, x, z }]));
  some.lower = { floor: 'lower', x: 20, z: LOWER.mid };
  assert.equal(Object.keys(some).length, Object.keys(FLOORS).length);
  for (const a of Object.values(some)) for (const b of Object.values(some)) if (a !== b) assert.ok(route(a, b), `no way from ${a.floor} to ${b.floor}`);
});

test('the fare gates shut both stations off, and everybody goes in and out through a lane of the own way', () => {
  for (const r of ROWS) {
    assert.ok(r.boxes[0] - GATE.wide / 2 > r.ends[0] && r.boxes[r.boxes.length - 1] + GATE.wide / 2 < r.ends[1], `a row does not fit at ${r.mid}`);
    for (const { a, b } of r.lanes) assert.ok(PATHS.free(r.floor, ...a) && PATHS.free(r.floor, ...b), `${a}`);
  }
  const paid = [['lower', 20, LOWER.mid], ['east', 15.3, 56.4], ['west', -10, 33]].map(([floor, x, z]) => ({ floor, x, z })), outside = GATES, used = new Set();
  const through = (a, b, ways) => { const way = PATHS.route(a, b), lanes = way.filter(p => p.lane !== undefined); assert.equal(lanes.length, 1, `${a.floor} to ${b.floor}`); used.add(lanes[0].lane); assert.ok(ways.includes(LANES[lanes[0].lane].way)); };
  for (let i = 0; i < 30; i++) for (const a of outside) for (const b of paid) { through(a, b, ['in', 'both']); through(b, a, ['out', 'both']); }
  assert.ok(used.size > LANES.length * 0.6, `${used.size} lanes in use`);
});

test('the store fills the station houses as far as the trench, and no way, gate, tree or post stands in it', () => {
  const store = p => STORE.some(l => within(p, l));
  // The stairs start beside it, and end on the floor over it.
  for (const p of [...CLIMBS.map(c => c.a), ...LANES.flatMap(l => [l.a, l.b])]) assert.ok(!store(p), `${p}`);
  for (const p of [...HOLDERS, ...STREET.map(t => [t.x, t.z]), ...BANK.map(t => [t.x, t.z]), ...INSIDE.filter(l => l.y < 8).map(l => [l.x, l.z])]) assert.ok(!store(p), `${p}`);
  for (const l of STORE) for (const p of l) assert.ok(kerb(p) > 3, `${p} leaves no pavement`);
  // From Broadway nobody walks into a house: the store is there.
  for (const [x, z] of [[-16.5, -3], [-24.7, 3]]) assert.ok(store([x, z]) && !LOW.east.concat(LOW.west).some(p => Math.hypot(p[0] - x, p[1] - z) < 3), `${x}, ${z}`);
});

test('people reach every stop and every end of a pavement from every other', () => {
  for (const a of GATES) for (const b of GATES) if (a !== b) assert.ok(PATHS.route(a, b), `no way from ${a.floor} ${a.x}, ${a.z} to ${b.floor} ${b.x}, ${b.z}`);
  const road = makeTraffic(), crowd = makePlace(60, makeTrains().all, road);
  for (const s of crowd.stops) for (const a of GATES) assert.ok(PATHS.route(a, crowd.place(s)), `no way from ${a.floor} to ${s.floor}`);
});

test('the south lobby has its own way to both platforms, and the market stands clear of it', () => {
  for (const [e, up, u, v] of [[-20, 'west', -19, 60], [-6.5, 'east', -5, 40]]) {
    const [x, z] = grid(e, 1.5), [tx, tz] = grid(u, v), to = { floor: up, x: tx, z: tz }, way = PATHS.route({ floor: 'market', x, z }, to);
    assert.ok(way && way.every(p => p.floor === 'market' || p.floor === up), `${up}: ${way?.map(p => p.floor)}`);
    assert.equal(way.filter(p => p.lane !== undefined).length, 1);
  }
  const [x, z] = grid(LOBBY.west + 2, LOBBY.back - 2);
  assert.ok(PATHS.route({ floor: 'market', x, z }, GATES[7]).some(p => p.lane !== undefined), 'the lobby leaks');
  for (const p of PIERS) assert.ok(!BOXES.some(b => within(p, b)));
  for (const b of BOXES) for (const p of b) assert.ok(kerb(p) > 3, `${p}`);
});

test('the door on 10th Avenue leads through its own gates and up its own stairs to the old platform', () => {
  const at = (e, n) => { const [x, z] = grid(e, n); return { floor: 'market', x, z }; }, street10 = at(-16, TENTH.front + 1.6), [px, pz] = grid(-19, 66), up = { floor: 'west', x: px, z: pz };
  const row = ROWS[ROWS.length - 1], own = new Set(row.lanes.map(l => l.id));
  for (const [a, b] of [[street10, up], [up, street10]]) {
    const way = PATHS.route(a, b), lanes = way.filter(p => p.lane !== undefined);
    assert.ok(lanes.length === 1 && own.has(lanes[0].lane) && way.length < 16, `${lanes.map(l => l.lane)}`);
    assert.ok(way.every(p => p.floor === 'market' || p.floor === 'west'));
  }
  // Nobody gets in past the pier or through the shut rooms. From the lobby the way leads over the platform.
  const inside = at(-20.5, 60);
  assert.ok(PATHS.route(at(-20, LOBBY.back - 3), inside).some(q => q.floor === 'west'));
  for (const p of [at(-26, 60), GATES[8]]) assert.ok(PATHS.route(p, inside).some(q => q.lane !== undefined), `the hall leaks to ${p.x}, ${p.z}`);
  for (const l of [BIKES, ...TENTH_FRONT, ...MACHINES]) for (const [x, z] of l) assert.ok(x > BLOCK.x0 && z < BLOCK.front - 1 && !PATHS.free('market', x, z), `${x}, ${z}`);
  assert.ok(TENTH.open[1] - TENTH.open[0] > 7 && TENTH.row < TENTH.front - 2 && TENTH.high < TENTH.beam[0]);
  assert.ok(GATES[8].floor === 'market' && Math.hypot(GATES[8].x - street10.x, GATES[8].z - street10.z) > 40);
});

test('each parked car stands in its own bay on the asphalt, clear of the islands, the posts and the trees', () => {
  assert.ok(PARKED.length > 25 && PARKED.length < 0.8 * BAYS.length, `${PARKED.length} of ${BAYS.length}`);
  PARKED.forEach((c, i) => {
    for (const a of [-0.5, 0.5]) for (const s of [-1, 1]) {
      const p = [c.x + c.dx * a * CAR_LONG[c.kind] - c.dz * s, c.z + c.dz * a * CAR_LONG[c.kind] + c.dx * s];
      assert.ok(within(p, GROUND) && BLOCKS.some(l => nearest([...l, l[0]], p).d < 0.7 || within(p, l)), `${c.kind} at ${p}`);
      assert.ok(!ISLANDS.some(l => within(p, l)), `${c.kind} on an island at ${p}`);
    }
    for (const [x, z] of [...MASTS, ...PLANTS.filter(q => q.kind !== 'laurel').map(q => [q.x, q.z])]) {
      const u = (x - c.x) * c.dx + (z - c.z) * c.dz, v = (z - c.z) * c.dx - (x - c.x) * c.dz;
      assert.ok(Math.abs(u) > CAR_LONG[c.kind] / 2 + 0.1 || Math.abs(v) > 1.05, `${c.kind} hits a post or a tree at ${x}, ${z}`);
    }
    for (const o of PARKED.slice(i + 1)) assert.ok(Math.hypot(o.x - c.x, o.z - c.z) > 2.4);
  });
});

test('nobody walks through a cabinet or a paddle', () => {
  const road = makeTraffic(), trains = makeTrains(), crowd = makePlace(600, trains.all, road);
  let passed = 0;
  for (let i = 0; i < 1500; i++) {
    road.step(1 / 20); trains.step(1 / 20); crowd.step(1 / 20);
    for (const a of crowd.all) if (a.state === 'walk') for (const { floor, mid, across: [u, v], inward: [p, q], ends } of ROWS) {
      const x = a.x - mid[0], z = a.z - mid[1], o = x * u + z * v, next = a.way[a.next];
      if (next.floor !== floor || Math.abs(x * p + z * q) > GATE.long / 2 || o < ends[0] || o > ends[1]) continue;
      passed++;
      const lane = LANES[next.lane];
      assert.ok(lane, `no lane at ${a.x}, ${a.z}`);
      assert.ok(Math.abs((a.x - lane.mid[0]) * u + (a.z - lane.mid[1]) * v) < lane.w / 2, `beside the lane at ${a.x}, ${a.z}`);
    }
  }
  assert.ok(passed > 500, `${passed}`);
});

test('each crossing lies before the stop line, and only cars that turn right share its green', () => {
  for (const [id, over] of Object.entries(OVER)) {
    // No crossing lies behind the trench.
    if (id === 'layover') { assert.equal(over.length, 0); continue; }
    assert.equal(over.length, 2, id);
    assert.ok(over[0].at > WAYS[id].line, id);
    assert.equal(over.some(c => c.beside), id.endsWith('Right'), id);
  }
});

test('people keep to the floors, cross while their light allows it, meet no moving car, board and get off', () => {
  const road = makeTraffic(), trains = makeTrains(), crowd = makePlace(430, trains.all, road), p = {}, seen = { board: 0, over: 0, left: 0 }, dt = 1 / 20;
  const streets = new Set(['station', 'shops', 'south', 'market']), was = new Map();
  for (let i = 0; i < 4000; i++) {
    road.step(dt); trains.step(dt); crowd.step(dt);
    for (const a of crowd.all) {
      const next = a.way[a.next], over = a.state === 'walk' ? next?.over : undefined;
      if (over !== undefined && a.gone && !was.get(a)) { seen.over++; assert.equal(lamp(ZEBRAS[over].group, road.t), 'green', 'steps out at red'); }
      was.set(a, over !== undefined && a.gone > 0);
      if (a.state === 'board') seen.board++;
    }
    if (i % 10) continue;
    for (const a of crowd.all) {
      if (a.state === 'away') continue;
      const next = a.way[a.next], over = a.state === 'walk' ? next?.over : undefined;
      // A person who steps aside for another one may stand 0.2 m nearer to a post.
      if (a.state === 'wait') assert.ok([[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].some(([u, v]) => PATHS.free(a.goal.floor, a.x + u, a.z + v)) && Math.abs(a.y - PATHS.heightOf(a.goal.floor, a.x, a.z)) < 0.01, `${a.goal.floor} ${a.x}, ${a.z}`);
      if (a.state === 'walk' && over === undefined && streets.has(next.floor) && !next.climb && !next.ride && a.next > 2) {
        seen.left++;
        assert.ok(Math.abs(a.y - PATHS.heightOf(next.floor, a.x, a.z)) < 0.05 || a.way[a.next - 1].over !== undefined || a.way[a.next - 1].climb, `${next.floor}: ${a.y} at ${a.x}, ${a.z}`);
        // A step aside from a crossing may still be over the kerb.
        if (a.way[a.next - 1].over === undefined) assert.ok(pastKerb([a.x, a.z]) > -2, `${next.floor} on the road at ${a.x}, ${a.z}`);
      }
      if (over === undefined || !a.gone) continue;
      for (const c of road.all) if (!c.out && c.v > 0.5) for (let f = 0.5; f < c.long; f += 1) {
        pose(c.path, c.s - f, p);
        assert.ok(Math.hypot(a.x - p.x, a.z - p.z) > 0.9, `${c.path} hits a person on crossing ${over}`);
      }
    }
  }
  assert.ok(seen.board > 50 && seen.over > 40 && seen.left > 1000, JSON.stringify(seen));
});

test('the trees stand off the road, the tracks and the buildings, and nothing grows on a bridge', () => {
  const tracks = [TRACKS.lowerNorth, TRACKS.lowerSouth, TRACKS.freight], deck = p => Object.values(DECKS).some(d => within(p, d));
  assert.ok(STREET.length > 90 && BANK.length > 30 && SHRUBS.length > 80);
  for (const { x, z, foot, high, back } of STREET) {
    assert.ok(onBlock([x, z]) && high > 2 && Math.abs(foot - street(x, z)) < 0.01, `${x}, ${z}`);
    if (back) assert.ok(z < trench(x).north, `${x}, ${z}`); else assert.ok(pastKerb([x, z]) > 0.8 && !BUILDINGS.some(b => within([x, z], b.line)), `${x}, ${z}`);
  }
  for (const { x, z } of [...BANK, ...SHRUBS]) assert.ok(tracks.every(t => nearest(t, [x, z]).d > 2.4) && !deck([x, z]), `${x}, ${z}`);
  for (const { x, z, nx, ny, nz } of [...undergrowth(false, 20), ...undergrowth(true, 20), ...weeds()]) {
    assert.ok(tracks.every(t => nearest(t, [x, z]).d > 1.4), `${x}, ${z}`);
    assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-6);
  }
});

test('the strip behind the trench has a road in two halves, houses in their gardens, and nothing on the road or over the trench', () => {
  const { BOXES, BUSHES, EDGE, FRONT: fences, fromHouse, GARDEN, HALF, HOUSES, ISLANDS, LANES: lanes, MIDDLE, NORTH_KERB, PATH, SOUTH_KERB, WALK } = north, back = BLOCK.back;
  for (let x = north.TURN_IN.x; x <= north.TURN_OUT.x; x += 2) {
    const line = [trench(x).north, PATH[1], PATH[0], SOUTH_KERB(x), NORTH_KERB(x), WALK[1], WALK[0], EDGE, back];
    assert.ok(line.every((z, i) => !i || z < line[i - 1] - 0.2 || i === 1), `${x}: ${line}`);
    // Each half has room for a bus or a car.
    assert.ok(SOUTH_KERB(x) - (MIDDLE + HALF) > 3 && MIDDLE - HALF - NORTH_KERB(x) > 2.6, `${x}`);
  }
  assert.ok(HOUSES.length > 10 && HOUSES.some(h => h.flat) && HOUSES.filter(h => !h.flat).length > 6);
  for (const { line, eaves, ridge, flat } of HOUSES) {
    for (const [x, z] of line) assert.ok(z < EDGE + 2.6 && z > back - 0.1 && x > BLOCK.x0 - 0.1 && x < BLOCK.x1 + 0.1, `${x}, ${z}`);
    assert.ok(eaves > 2 && (flat ? ridge === eaves : ridge > eaves + 1), `${eaves} and ${ridge}`);
  }
  const lane = p => Math.min(...lanes.map(r => nearest(r.line, p).d - r.wide / 2));
  assert.ok(GARDEN.length > 30 && BUSHES.length > 80);
  for (const { x, z, high, kind } of [...GARDEN, ...BUSHES]) {
    assert.ok(fromHouse([x, z]) > 0.8 && lane([x, z]) > 0.7 && z < trench(x).north && z > back, `${kind} at ${x}, ${z}`);
    assert.ok(z > SOUTH_KERB(x) + 2 || z < WALK[0], `${kind} on the road at ${x}, ${z}`);
    assert.ok(high < 17 && high > 0.6);
  }
  for (const [a, b] of BOXES) assert.ok(ISLANDS.some(([c, d]) => a > c && b < d), `${a}`);
  for (const { from, to } of fences) for (let x = from; x <= to; x += 1) assert.ok(lane([x, EDGE]) > 0.2, `a fence shuts a lane at ${x}`);
});

test('the mountains stand from the north-west to the north-east, as high as they are there', () => {
  const { from, step, bands } = NORTH_SHORE, count = bands[0].rise.length, top = a => Math.max(...bands.map(b => b.rise[Math.round((a - from) / step)])) / 100;
  assert.ok(bands.every((b, i) => b.rise.length === count && (!i || b.km > bands[i - 1].km)));
  // The peak behind the end of the Drive is 1231 m high and 13.8 km away.
  assert.ok(top(357) > 4.3 && top(357) < 5.2, `${top(357)}`);
  // The strait lies to the west.
  assert.ok(top(287) < 0.6 && top(325) > 3);
  // The peak to the north-east is 1449 m high and 17 km away. The valley to the east is flat.
  assert.ok(top(360 + 32) > 4 && top(360 + 32) < 5, `${top(392)}`);
  assert.ok(top(from + (count - 1) * step) < 0.6);
  // No step stands where the two squares of the height map meet.
  for (let a = 360; a < 390; a += step) assert.ok(Math.abs(top(a) - top(a + step)) < 0.35, `${a}`);
});

test('downtown stands to the north-west, with its towers apart from each other', () => {
  const { km, rise, from, step } = DOWNTOWN, high = rise.flatMap((v, i) => v > 120 ? [from + i * step] : []);
  assert.ok(km > 3.5 && km < 5.5 && Math.max(...rise) > 200 && Math.max(...rise) < 280);
  assert.ok(high[0] > 283 && high[high.length - 1] < 313 && rise[0] < 20 && rise[rise.length - 1] < 20);
  assert.ok(rise.filter((v, i) => i && Math.abs(v - rise[i - 1]) > 30).length > 25);
});

test('the lamps behind the trench stand beside their road, clear of the trees, and hang over the road', () => {
  assert.equal(BACK.length, 16);
  for (const { post: [x, z], z: z1, y } of BACK) {
    const south = north.SOUTH_KERB(x), far = north.NORTH_KERB(x);
    assert.ok(z > south + 0.3 || z < far - 0.3, `${x}, ${z} stands on the road`);
    assert.ok(z1 < south + 0.2 && z1 > far - 0.2, `${x}, ${z1} hangs off the road`);
    assert.ok(z < trench(x).north && y > street(x, z) + 6);
    assert.ok(STREET.every(t => Math.hypot(t.x - x, t.z - z) > 1.6) && north.fromHouse([x, z]) > 1, `${x}, ${z} stands in a tree or a house`);
    assert.ok(north.LANES.every(r => nearest(r.line, [x, z]).d > r.wide / 2), `${x}, ${z} stands in a lane`);
  }
});

test('a lamp hangs over the road from each post, and the others hang under a roof with room for people', () => {
  assert.equal(LAMPS.length, HOLDERS_COUNT);
  for (const { post, x, y, z } of LAMPS) {
    assert.ok(Math.abs(Math.hypot(x - post[0], z - post[1]) - ARM) < 1e-9);
    assert.ok(kerb([x, z]) < kerb(post) - 1.5, `${x}, ${z} does not reach over the road`);
    assert.ok(y - street(x, z) > 7.5 && y - street(x, z) < 10, `${y} at ${x}, ${z}`);
  }
  assert.ok(INSIDE.length > 60 && INSIDE.length < 140, `${INSIDE.length} lamps`);
  for (const { x, y, z, power } of INSIDE) {
    const over = x > DOWN.x1 && x < DOWN.x2 && Math.abs(z - DOWN.z) < DOWN.w / 2;
    const floors = [lower(x), HALL.y, street(x, z), UPPER, ...(over ? [step(x)] : [])].filter(f => f < y - 2);
    assert.ok(floors.length && y - Math.max(...floors) < 6.5, `${y} at ${x}, ${z}`);
    assert.ok(power > 0 && power < 1);
  }
});

test('the lower roofs clear the people, the trains and the hall, and the furniture stands on the platform', () => {
  ROOFS.forEach(({ from, to }, i) => {
    for (let x = from; x <= to; x += 0.5) for (let off = -ROOF.wide; off <= ROOF.wide; off += 0.5) {
      const y = roofAt(x, off, i), z = LOWER.mid + off, floor = x > DOWN.x1 && x < DOWN.x2 && Math.abs(off) < DOWN.w / 2 ? step(x) : !i && x < HALL.x1 ? HALL.y : lower(x);
      if (x > LOWER.x0 && x < LOWER.x1 && z > edges(x).north && z < edges(x).south) assert.ok(y - floor > 2.6, `${y - floor} m of room at ${x}, ${z}`);
      else assert.ok(y > lowerRail(x) + CAR.high + 0.1, `a train hits the roof at ${x}, ${z}`);
    }
  });
  const items = [...COLUMNS.filter(c => c.foot === 'platform').map(c => [c.x, c.z, COLUMN]), ...SCREENS.flatMap(x => [-1, 1].map(s => [x + s * SCREEN.long / 2, LOWER.mid, SCREEN.wing]))];
  for (const [x, z, r] of items) assert.ok(z - r > edges(x).north + 1.4 && z + r < edges(x).south - 1.4, `${x}, ${z} is at the edge`);
  assert.ok(LIFT.x0 > LOWER.x0 + 1 && LIFT.x1 < HALL.x0 && LOWER.mid - LIFT.half > edges(LIFT.x0).north + 2);
  // Both bridges and the hall clear the lower trains.
  for (const line of [TRACKS.lowerNorth, TRACKS.lowerSouth]) for (const [x, z] of walk(line)) {
    const top = lowerRail(x) + CAR.high + 0.5;
    if (Object.values(DECKS).some(d => within([x, z], d))) assert.ok(top < street(x, z) - 1.6, `a train hits a bridge at ${x}, ${z}`);
    if (x > HALL.x0 && x < HALL.x1) assert.ok(top < HALL.y - 0.8);
  }
  // The low wall stands between two tracks, and the steps stand clear of the north one.
  for (let x = WALL.from; x <= WALL.to; x += 3) {
    for (const id of ['lowerSouth', 'freight']) assert.ok(nearest(TRACKS[id], [x, ledgeAt(x)]).d > CAR.wide / 2 + 0.35, `${id} at ${x}`);
    for (let r = 0; r < STEPS.rows; r++) { const h = 0.5 + r * STEPS.step; assert.ok(nearest(TRACKS.lowerNorth, [x, stepZ(x, h) + 0.28]).d > CAR.wide / 2 + 0.2, `step ${r} at ${x}`); }
  }
});

test('a fence or a wall closes the trench beside each bridge, clear of columns, lamps and trees', () => {
  for (const { line } of FENCES) {
    for (const [a, b] of bays(line)) assert.ok(Math.hypot(b[0] - a[0], b[1] - a[1]) < FENCE.bay * 1.3);
    for (const [x, z] of [...[TRACKS.upperWest, TRACKS.upperEast].flatMap(columns).map(c => [c.x, c.z]), ...HOLDERS, ...[...BANK, ...STREET].map(t => [t.x, t.z])]) assert.ok(nearest(line, [x, z]).d > 0.45, `${x}, ${z} stands in the fence`);
  }
  // Nobody can walk from the pavement to the bank.
  for (const line of [FENCES[0].line, FENCES[1].line, SHORT]) for (const [x, z] of line) if (z > -30 && x > BLOCK.x0) assert.ok(trench(x).south - z < 1.6, `${x}, ${z} is off the edge`);
  assert.ok(SHORT[0][0] < STORE[0][1][0] + 0.3 && Math.abs(FENCES[0].line.at(-1)[0] - HALL.x0) < 0.3);
});

test('the theatre stands in its houses, and its sign hangs over the pavement, clear of trees and posts', () => {
  for (const s of [0.3, FRONT.mid, FRONT.wide - 0.3]) assert.ok(BUILDINGS.some(b => within(before(s, -1), b.line)) && !BUILDINGS.some(b => within(before(s, 0.5), b.line)), `${s}`);
  assert.ok(kerb(before(FRONT.mid, FRONT.sign)) > 1, 'the sign hangs over the road');
  for (const [x, z] of [...HOLDERS, ...STREET.map(t => [t.x, t.z])]) for (let s = 0; s <= FRONT.wide; s += 0.5) assert.ok(Math.hypot(x - before(s, 1.5)[0], z - before(s, 1.5)[1]) > 0.7, `${x}, ${z}`);
  assert.ok(Math.abs(FOOT - street(...before(0, 0))) < 0.5 && Math.abs(FOOT - street(...before(FRONT.wide, 0))) < 0.5);
});

test('the centre on the corner fills its own houses, and its canopies hang over the pavement, clear of trees and posts', () => {
  const { at, CANOPY, END, GREY, HALL, LOWS, PARTS_OF_IT, quad, RAW, TOWER } = centre, own = PARTS_OF_IT.map(i => BUILDINGS[i].line), in_ = p => own.some(l => within(p, l));
  for (let w = 0.3; w < GREY.w[1]; w += 0.5) assert.ok(in_(at(w, 0.3)), `${w} on Broadway`);
  for (let n = 0.3; n < 40; n += 0.5) assert.ok(in_(at(0.3, n)), `${n} on the Drive`);
  assert.ok(LOWS.n[1] === TOWER.n[0] && TOWER.n[1] === RAW.n[0] && LOWS.w[1] === HALL.w[0]);
  assert.ok(Math.abs(at(0, END)[1] - BLOCK.front) < 0.01 && END > RAW.n[0] + 3, `${END}`);
  for (const [, z] of quad(RAW.w, RAW.n)) assert.ok(z <= BLOCK.front + 0.01, `${z}`);
  // The grey part ends where the theatre begins.
  assert.ok(Math.hypot(at(GREY.w[1], 0)[0] - before(0, 0)[0], at(GREY.w[1], 0)[1] - before(0, 0)[1]) < 0.1);
  const edge = [...Array.from({ length: 54 }, (_, i) => at(i / 2, -CANOPY.out)), ...Array.from({ length: 86 }, (_, i) => at(-CANOPY.out, i / 2))], thin = [...HOLDERS, ...STREET.map(t => [t.x, t.z])];
  for (const p of edge) {
    assert.ok(kerb(p) > 0.5, `the canopy hangs over the road at ${p}`);
    for (const [x, z] of thin) assert.ok(Math.hypot(x - p[0], z - p[1]) > 0.25, `${x}, ${z}`);
  }
});

test('the bank and the health centre fill their own houses, with no part over the road or in a tree', () => {
  const { at, BANK, BAYS, CLINIC, LONG, OPENINGS, PARTS_OF_IT, quad, RED, UPPER } = northwest, [bank, clinic] = PARTS_OF_IT.map(i => BUILDINGS[i].line);
  for (let w = 0.3; w < BANK.w; w += 0.5) assert.ok(within(at(w, 0.3), bank), `${w} on Broadway`);
  for (let n = 0.3; n < BANK.n; n += 0.5) assert.ok(within(at(0.4, n), bank), `${n} on the Drive`);
  // The openings lie in order, with a pier between them, and end before the wall does.
  for (const [list, end] of [[OPENINGS.broadway, BANK.w], [OPENINGS.drive, BANK.n]]) list.forEach((o, i) => { assert.ok(o.to > o.from && o.from > (list[i - 1]?.to ?? 0) + 0.3 && o.to < end - 0.2, `${o.from}`); });
  for (const [[first, step, wide, count], end] of [[UPPER.broadway, BANK.w], [UPPER.drive, BANK.n]]) assert.ok(first + (count - 1) * step + wide < end - 0.1);
  // The health centre begins at the bank and ends at the block's edge.
  assert.ok(Math.hypot(clinic[0][0] - at(BANK.w, 0)[0], clinic[0][1] - at(BANK.w, 0)[1]) < 0.1 && Math.abs(at(BANK.w + LONG, 0)[0] - BLOCK.x0) < 0.1);
  assert.ok(BAYS.every((b, i) => b.from > (BAYS[i - 1]?.to ?? 0) + 0.5) && BAYS[4].to < LONG - 0.3);
  for (const [x] of quad([BANK.w, BANK.w + 80], [0, BANK.n])) assert.ok(x >= BLOCK.x0 - 0.01);
  const edge = [...Array.from({ length: 80 }, (_, i) => at(BANK.w + LONG * i / 80, -CLINIC.out)), ...Array.from({ length: 20 }, (_, i) => at(RED.w * i / 20, -RED.out)), ...Array.from({ length: 20 }, (_, i) => at(-RED.out, RED.n * i / 20))];
  for (const p of edge) {
    assert.ok(kerb(p) > 0.5, `a roof hangs over the road at ${p}`);
    for (const [x, z] of [...HOLDERS, ...STREET.map(t => [t.x, t.z])]) assert.ok(Math.hypot(x - p[0], z - p[1]) > 0.25, `${x}, ${z}`);
  }
  // Two people pass each other on the pavement round the bank.
  for (let w = 1; w < BANK.w; w++) assert.ok(kerb(at(w, 0)) > 3 && kerb(at(0, w)) > 3, `${w}`);
});

test('the brick house has bays and piers by turns on both streets, and its canopy hangs clear of the road, the trees and the posts', () => {
  const { along, BAYS, CORNER, EAST, HIGH, NORTH, OUT, PART, SIDES } = northeast, line = BUILDINGS[PART].line;
  for (const [end, side, bays] of [[EAST, SIDES.broadway, BAYS.broadway], [NORTH, SIDES.drive, BAYS.drive]]) {
    bays.forEach((b, i) => assert.ok(b.to - b.from > 2 && b.from >= (bays[i - 1]?.to ?? -1) + 0.9, `${b.from}`));
    assert.ok(bays.at(-1).to <= side + 1e-6 && bays[0].kind === 'corner');
    const out = Math.sign(kerb(along(CORNER, end, 5, 1)) - kerb(along(CORNER, end, 5, -1))) * -OUT.canopy;
    for (let s = 0; s <= side; s += 0.5) {
      const p = along(CORNER, end, s, out);
      assert.ok(!within(p, line) && kerb(p) > 0.5, `the canopy hangs over the road at ${p}`);
      for (const [x, z] of [...HOLDERS, ...STREET.map(t => [t.x, t.z])]) assert.ok(Math.hypot(x - p[0], z - p[1]) > 0.25, `${x}, ${z}`);
    }
  }
  const { sill, glass, strip, canopy, panels, windows, brick, top } = HIGH, up = [sill, glass, strip, canopy, panels, windows, brick, top];
  assert.ok(up.every((y, i) => !i || y > up[i - 1]));
});

test('the closed bank has deep bays between concrete, and its fence stands clear of the road, the trees and the posts, with room to walk past', () => {
  const { at, BACK, BROADWAY, CLOSED, DRIVE, FENCE, HIGH, LANE, LONG, PART, SIGN, WALLS, WIDE } = southeast, line = BUILDINGS[PART].line;
  for (const [bays, end] of [[[BROADWAY.corner, BROADWAY.doors, BROADWAY.end], WIDE], [[DRIVE.corner, DRIVE.window, DRIVE.shop], LONG]]) bays.forEach(({ front: [a, b], glass: [c, d] }, i) => {
    assert.ok(a >= (bays[i - 1]?.front[1] ?? -1.9) + 1.9 && b <= end + 1e-6 && c >= a && d <= b && d - c > 2, `${a} to ${b}`);
  });
  assert.ok(SIGN.from > DRIVE.window.front[1] && LANE.glass < LANE.bay && LANE.bay < LONG && BACK < 2);
  const loop = [...line, line[0]];
  for (const p of WALLS) assert.ok(within(p, line) || nearest(loop, p).d < 0.2, `${p}`);
  const { foot, board: [b0, b1], glass, edge, top } = HIGH, up = [0.7, b0, b1, glass, edge, top];
  assert.ok(up.every((y, i) => !i || y > up[i - 1]) && Math.abs(foot - street(...at(0, 0))) < 1e-9);
  for (const p of walk(FENCE.line, 0.5)) {
    assert.ok(kerb(p) > 2, `the fence leaves no room at ${p}`);
    for (const [x, z] of [...HOLDERS, ...STREET.map(t => [t.x, t.z])]) assert.ok(Math.hypot(x - p[0], z - p[1]) > 1.5, `${x}, ${z}`);
  }
  // Nobody walks inside the fence.
  const road = makeTraffic(), trains = makeTrains(), crowd = makePlace(600, trains.all, road);
  for (let i = 0; i < 600; i++) {
    road.step(1 / 20); trains.step(1 / 20); crowd.step(1 / 20);
    for (const a of crowd.all) if (a.state === 'walk' && a.way[a.next].floor === 'market') assert.ok(!within([a.x, a.z], CLOSED), `${a.x}, ${a.z}`);
  }
});

test('the wing stands on five masts, clear of the brick house, the trains and the gates, and the old hall has headroom where people walk', () => {
  const { BEAMS, HALL_ROOF, hallAt, hallHigh, HEADROOM, lowEnd, MAST, MASTS: masts, WING, wingAt, wingHigh } = roofs, house = BUILDINGS[northeast.PART].line, top = northeast.HIGH.foot + northeast.HIGH.top;
  assert.equal(masts.length, 5);
  masts.forEach(({ at: [x, z], struts }, i) => {
    if (i) { const [a, b] = masts[i - 1].at; assert.ok(Math.abs(Math.hypot(x - a, z - b) - 7.5) < 0.3, `mast ${i}`); }
    assert.ok(nearest([...house, house[0]], [x, z]).d > MAST.foot + 2 && !within([x, z], house) && kerb([x, z]) > 3);
    assert.ok(nearest(TRACKS.upperWest, [x, z]).d > WAY.half + MAST.foot + 2, `mast ${i} at the track`);
    for (const { lanes } of ROWS) for (const l of lanes) for (const p of [l.a, l.mid, l.b]) assert.ok(Math.hypot(p[0] - x, p[1] - z) > MAST.foot + l.w / 2 + 0.2, `mast ${i} in a gate`);
    for (const s of struts) assert.ok(BEAMS.includes(s.u) && s.v > 0 && s.v < 1);
  });
  for (let v = 0; v <= 1; v += 0.05) for (let u = 0; u <= 1; u += 0.05) {
    const p = wingAt(u, v), under = wingHigh(u) - WING.thick - 0.34;
    if (within(p, house)) assert.ok(under > top, `the wing cuts the brick house at ${p}`);
    if (nearest(TRACKS.upperWest, p).d < CAR.wide / 2 + 0.3) assert.ok(under > WAY.rail + CAR.high + 1, `a train hits the wing at ${p}`);
    // Its tip hangs over the kerb, high over the lamps and the wires.
    if (kerb(p) < 1 || HOLDERS.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 3)) assert.ok(under - street(...p) > 11.5, `${p}`);
  }
  for (let s = 0; s <= HALL_ROOF.end; s += 0.5) {
    assert.ok(hallHigh(s) > UPPER && hallHigh(s) <= HALL_ROOF.top);
    if (s < HEADROOM) assert.ok(hallHigh(s) - 0.3 > UPPER + 2.2 && !lowEnd(hallAt(0.5, s)), `${s}`); else if (s > HEADROOM) assert.ok(lowEnd(hallAt(0.5, s)));
  }
});

test('each shelter stands on its pavement beside its bus, clear of trees, posts and walls, and nobody boards through its glass', () => {
  assert.deepEqual([...new Set(SHELTERS.map(s => s.route))].sort(), ['north', 'south', 'west']);
  for (const { at, back, long, roof, route, walls, posts, ads } of SHELTERS) {
    for (let s = 0; s <= long; s += 0.25) {
      assert.ok(Math.abs(pastKerb(at(s, 0)) - back) < 0.25, `${route} ${s}`);
      for (const d of [-roof.behind, 0, roof.ahead]) {
        const p = at(s, d);
        assert.ok(pastKerb(p) > 0.9 && !BUILDINGS.some(b => within(p, b.line) || nearest([...b.line, b.line[0]], p).d < 2), `${route} at ${p}`);
        for (const [x, z] of [...HOLDERS, ...STREET.map(t => [t.x, t.z])]) assert.ok(Math.hypot(x - p[0], z - p[1]) > 0.8, `${route} meets ${x}, ${z}`);
      }
    }
    // The left end lies ahead, as the street sees it.
    const { way, halt } = ROUTES[route], p = pose(way, halt, {}), [a, b] = [at(0, 0), at(long, 0)];
    assert.ok((a[0] - b[0]) * p.dx + (a[1] - b[1]) * p.dz > long * 0.99, `${route} is turned round`);
    for (const s of [...walls.flat(), ...posts, ...ads.map(o => o - PANEL.thick / 2), ...ads.map(o => o + PANEL.thick / 2)]) assert.ok(s >= 0 && s <= long);
  }
  const crowd = makePlace(600, makeTrains().all, makeTraffic()), all = [...SOLID.station, ...SOLID.south];
  let near = 0;
  for (const s of crowd.stops) for (let i = 0; i < 150; i++) {
    const q = crowd.place(s);
    assert.ok(!all.some(l => within([q.x, q.z], l)) && clearToDoor(q.floor, q.x, q.z), `${q.x}, ${q.z}`);
    if (SHELTERS.some(({ at, long, back, roof }) => within([q.x, q.z], [at(0, 0), at(long, 0), at(long, roof.ahead), at(0, roof.ahead)]))) near++;
  }
  assert.ok(near > 30, `${near} wait under a roof`);
  const { at, walls: [[a, b]] } = SHELTERS[0];
  assert.ok(through(at((a + b) / 2, -1), at((a + b) / 2, 2)) && !through(at((a + b) / 2, 1), at((a + b) / 2, 2)));
});

test('the white frames stand outside the floors, clear of the trains, and the hoops hang clear of the houses beside them', () => {
  const { BRIDGE, EAST_BRIDGE, EAST_HALL, HALL: hall, HALL_LINE, HOOP, HOOPS, LATTICE, OLD, PLAIN, sideOf, TRUSSES, TUBES, WALL } = frames;
  const at = ([a, b], s, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + u[0] * s - u[1] * d, a[1] + u[1] * s + u[0] * d]; }, long = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const floors = [EAST_BRIDGE, EAST_HALL, STATION.overWest, STATION.outer, STATION.island];
  for (const w of [...TRUSSES, ...PLAIN, LATTICE]) {
    assert.ok(floors.some(f => within(at(w, long(w) / 2, -0.1), f)) && !floors.some(f => within(at(w, long(w) / 2, 0.2), f)), `${w} faces in`);
    for (let s = 0; s <= long(w); s += 1) for (const t of [TRACKS.upperWest, TRACKS.upperEast]) assert.ok(nearest(t, at(w, s, 0.24)).d > CAR.wide / 2 + 0.1, `a train hits the frame at ${at(w, s, 0)}`);
  }
  assert.deepEqual(sideOf([[0, 0], [1, 0], [1, 1], [0, 1]], 2), [[0, 1], [1, 1]]);
  // The old platform's wall stands past its west track, and its roof covers the track and the platform.
  for (let s = 0; s <= OLD.long; s += 1) assert.ok(nearest(TRACKS.upperWest, at(WALL, s, 0)).d > CAR.wide / 2 + 0.3, `${s}`);
  for (const p of STATION.island) assert.ok(nearest(WALL, p).d < OLD.deep + 0.3);
  assert.ok(OLD.glass - 0.2 > WAY.rail + CAR.high - 0.4 && OLD.roof - 0.2 > WAY.rail + CAR.high + 0.5 && OLD.sill > WAY.deck);
  assert.equal(HOOPS.length, 9);
  for (const s of HOOPS) for (const [d, y] of HOOP) {
    const p = at(WALL, s, d);
    assert.ok(!BUILDINGS.some(b => within(p, b.line) || nearest([...b.line, b.line[0]], p).d < 0.8), `a hoop hits a house at ${p}`);
    // It holds the guideway's beam, and passes over the roof.
    if (d < -0.9) assert.ok(y - TUBES.deep > OLD.ridge, `${d}, ${y}`);
    assert.ok(y >= WAY.under && y - street(...p) > 5, `${y}`);
  }
  assert.ok(hall.foot < UPPER && hall.middle < hall.west && hall.west > OLD.ridge + 0.3 && hall.west > WAY.rail + CAR.high + 1 && BRIDGE.roof - UPPER > 2.7);
  assert.ok(nearest([HALL_LINE[0], HALL_LINE[3]], STATION.island[2]).d < 1.2, 'the hall ends over the old platform');
});

test('the rush hours fill the block, and the night empties it', () => {
  assert.ok(peopleAt(HOURS.rush) > 2.5 * peopleAt(HOURS.noon) && peopleAt(HOURS.night) < 60 && peopleAt(HOURS.afternoon) > 300);
  assert.ok(carsAt(HOURS.rush) > carsAt(HOURS.noon) && carsAt(HOURS.night) < 10);
  for (let h = 0; h < 24; h += 0.05) assert.ok(peopleAt(h) <= MOST.people && carsAt(h) <= MOST.cars, `${h}`);
});

test('in the rush hour the traffic still flows, and nobody walks before a moving car', () => {
  const road = makeTraffic(5, carsAt(HOURS.rush), null, MOST.cars), trains = makeTrains(), crowd = makePlace(MOST.people, trains.all, road, peopleAt(HOURS.rush)), p = { x: 0, z: 0, dx: 1, dz: 0 }, dt = 0.05;
  const here = () => crowd.all.filter(q => q.state !== 'away').length, on = () => road.all.filter(a => !a.out && !a.route).length;
  let v = 0, n = 0;
  for (let i = 0; i < 180 / dt; i++) {
    road.step(dt); trains.step(dt); crowd.step(dt);
    if (i % 20) continue;
    const live = road.all.filter(a => !a.out), walkers = crowd.all.filter(q => q.state === 'walk' && q.gone && q.way[q.next]?.over !== undefined);
    v += live.reduce((s, a) => s + a.v, 0) / live.length;
    n++;
    for (const a of live) if (a.v > 0.5) for (let u = 0; u < a.long; u++) { pose(a.path, a.s - u, p); assert.ok(!walkers.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.9), `${a.path} at ${a.s}`); }
  }
  assert.ok(v / n > 2.5, `${v / n} m/s`);
  assert.ok(Math.abs(here() - peopleAt(HOURS.rush)) < 200, `${here()} people`);
  // The night comes: the cars drive off, and the people go.
  road.want = carsAt(HOURS.night);
  crowd.busy(peopleAt(HOURS.night), 'fade');
  for (let i = 0; i < 150 / dt; i++) { road.step(dt); trains.step(dt); crowd.step(dt); }
  assert.ok(here() < 120 && on() < 16, `${here()} people and ${on()} cars at night`);
});

test('each place opens at its own saved hour, and in the slow day without one', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), kept = { 'stimming.broadway.hour': 'dusk', 'stimming.other.hour': 'tea' };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => kept[k] ?? null } });
  try { assert.deepEqual(['broadway', 'transit', 'other'].map(savedHour), ['dusk', 'day', 'day']); } finally { if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage; }
  assert.equal(hourOf('day'), HOURS.afternoon);
});

test('each place opens in its own saved weather, and dry without one', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), kept = { 'stimming.broadway.sky': 'storm', 'stimming.other.sky': 'snow' };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => kept[k] ?? null } });
  try {
    assert.equal(savedSky('broadway'), 'storm');
    assert.equal(savedSky('transit'), 'dry');
    assert.equal(savedSky('other'), 'dry');
  } finally { if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage; }
  assert.equal(SKIES.dry, 0);
  assert.ok(SKIES.light < SKIES.rain && SKIES.rain < SKIES.storm);
});
