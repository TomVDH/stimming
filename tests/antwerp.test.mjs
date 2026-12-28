// Transit hub, Antwerp: the pure sizes. What comes from the map and what is a guess must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL, ARCHES, BASE, BLOCK, CHECKS, clear, CROSS, DEEP, DOME, DOWN, EAST, eastX, EASTROOMS, FLIGHTS, FLOOR, GARAGE, HALFWAY, HALL, HOUSE, ISLAND, LANDING, LANTERNS, LEVELS, LIFTS, NORTH_GLASS, RACKS, RIB, ROOMS, SHOPS, STAIR, STONE, STOPS, STREET, TOWERS, TUBE, tubeY, UNDER, VAULT, VOID, ZEBRAS } from '../transit/src/antwerp/dims.ts';
import { ACROSS, CROSSING, DRIVEN, GREENS, HIRE, HOUSES, ISLES, PLATFORMS, POLES, SHEDS, STANDS, STEPS, TRACKS, TRAMS, TREES, TUBES, ZOO } from '../transit/src/antwerp/map.ts';
import { inTunnel, LINES, makeTrains, place, shown, STOCK } from '../transit/src/antwerp/trains.ts';
import { HALF, joint as fold, LINES as TRAM_LINES, LONG, MIDS, placeOf, REACH, shown as seen } from '../transit/src/antwerp/trams.ts';
import { FLEET, ROUTES } from '../transit/src/antwerp/buses.ts';
import { CAR_WAYS, COUNT } from '../transit/src/antwerp/cars.ts';
import { RIDES } from '../transit/src/antwerp/cyclists.ts';
import { LANES, makeTraffic } from '../transit/src/antwerp/traffic.ts';
import { poseAt } from '../transit/src/ways.ts';
import { nearest, within } from '../transit/src/lines.ts';

const onBlock = ([x, z]) => x >= BLOCK.x0 - 0.01 && x <= BLOCK.x1 + 0.01 && z >= BLOCK.back - 0.01 && z <= BLOCK.front + 0.01;
const steps = (a, b, n) => Array.from({ length: Math.floor((b - a) / n) + 1 }, (_, i) => a + i * n);
/** Where a line crosses x. */
const zAt = (line, x) => line.flatMap((q, i) => { const p = line[i - 1]; return p && p[0] > x !== q[0] > x ? [p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])] : []; })[0];
const meet = (p, q) => p.a < q.b && p.b > q.a && p.c < q.d && p.d > q.c && p.low < q.high - 0.01 && p.high > q.low + 0.01;

test('the block is 440 by 110 m, as in the plan', () => {
  assert.equal(BLOCK.x1 - BLOCK.x0, 440);
  assert.equal(BLOCK.front - BLOCK.back, 110);
  for (const line of [...TRACKS.map(t => t.line), ...PLATFORMS.map(p => p.line), ...TUBES, ...ACROSS, ...TRAMS, ...HOUSES.map(h => h.line), ...SHEDS.map(h => h.line), TREES, ZOO]) for (const p of line) assert.ok(onBlock(p), `${p}`);
});

test('the levels lie in order, and the published depths hold', () => {
  const order = [BASE, LEVELS.deep.bed, FLOOR['-2'], FLOOR['-1.5'], LEVELS.low.bed, FLOOR['-1'], FLOOR['-0.5'], 0, LEVELS.up.bed, FLOOR[1], HALL.low, HALL.dip, HALL.crest, HALL.crown.ridge, DOME.foot + DOME.fan.ring, DOME.lantern.foot, DOME.lantern.top, DOME.lantern.cap, DOME.tip];
  order.slice(1).forEach((y, i) => assert.ok(y > order[i], `${order[i]} and ${y}`));
  assert.equal(FLOOR['-1'], -7);
  assert.equal(FLOOR['-2'], -18);
  assert.equal(TUBE.at[0][0], -20);
  assert.equal(DOME.tip, 75);
  assert.ok(Math.abs(HALL.crown.ridge - 43) < 1);
  assert.ok(Math.abs(HALL.x1 - HALL.x0 - 186) < 1);
  for (const { rail, platform } of Object.values(LEVELS)) assert.ok(Math.abs(platform - rail - 0.76) < 0.001);
});

test('14 tracks: 6 up, 4 low and 4 deep, and only two run on to the north', () => {
  const count = level => TRACKS.filter(t => t.level === level).length;
  assert.deepEqual([count('up'), count('low'), count('deep')], [6, 4, 4]);
  assert.deepEqual(TRACKS.filter(t => t.line[0][0] < BLOCK.x0 + 1).map(t => t.track), [22, 23]);
  for (const { track, line } of TRACKS) assert.ok(line[line.length - 1][0] > BLOCK.x1 - 1, `track ${track} reaches the south face`);
});

test('two tracks cross between 22 and 23 in the tunnel, and join both with no kink', () => {
  const [a, b] = [22, 23].map(n => TRACKS.find(t => t.track === n).line), ends = l => [l[0], l[l.length - 1]];
  for (const [line, from, to] of [[CROSSING[0], a, b], [CROSSING[1], b, a]]) {
    const [p, q] = ends(line);
    assert.ok(Math.abs(p[1] - zAt(from, p[0])) < 0.05 && Math.abs(q[1] - zAt(to, q[0])) < 0.05, `${p}, ${q}`);
    const turn = line.slice(1).map((r, i) => Math.atan2(r[1] - line[i][1], r[0] - line[i][0]));
    turn.slice(1).forEach((t, i) => assert.ok(Math.abs(t - turn[i]) < 0.04, `${line[i + 1]}: ${t - turn[i]}`));
  }
  // They meet in the middle.
  assert.ok(Math.abs(zAt(CROSSING[0], -52.8) - zAt(CROSSING[1], -52.8)) < 0.3);
});

test('a train clears its platforms, and two trains clear each other', () => {
  for (const x of steps(110, 220, 10)) for (const level of ['up', 'low', 'deep']) {
    const zs = TRACKS.filter(t => t.level === level).map(t => zAt(t.line, x)).sort((a, b) => a - b);
    zs.slice(1).forEach((z, i) => assert.ok(z - zs[i] > 3, `${level} at ${x}: ${zs}`));
    for (const p of PLATFORMS.filter(p => p.level === level)) for (const z of zs) {
      assert.ok(!within([x, z], p.line), `${p.tracks} at ${x}`);
      assert.ok(nearest([...p.line, p.line[0]], [x, z]).d > 1.45, `${p.tracks} at ${x}: ${nearest([...p.line, p.line[0]], [x, z]).d}`);
    }
  }
});

test('every track lies in its room, with space for a train to its walls', () => {
  const rooms = { low: [ROOMS.low], deep: [ROOMS.deep, ROOMS.throat, ROOMS.tunnel] };
  for (const { track, level, line } of TRACKS) if (level !== 'up') for (const x of steps(Math.ceil(line[0][0]) + 1, 224, 5)) {
    const z = zAt(line, x);
    assert.ok(rooms[level].some(r => r.a <= x && r.b >= x && r.c < z - 1.7 && r.d > z + 1.7), `track ${track} at ${x}, ${z}`);
  }
  TUBES.forEach(line => { for (const x of steps(-214, 224, 6)) { const z = zAt(line, x); assert.ok([ROOMS.astrid, ROOMS.tubes, ROOMS.diamant].some(r => r.a <= x && r.b >= x && r.c < z - 1.5), `${x}, ${z}`); } });
});

test('no opening cuts a track, and each one lies over the one below', () => {
  for (const [level, hole] of [['up', VOID.up], ['low', VOID.low]]) for (const { level: l, track, line } of TRACKS) if (l === level) for (const x of steps(hole.a + 1, hole.b - 1, 4)) {
    const z = zAt(line, x);
    if (z !== undefined) assert.ok(z < hole.c - 1.45 || z > hole.d + 1.45, `track ${track} at ${x}: ${z}`);
  }
  for (const [p, q] of [[VOID.up, VOID.street], [VOID.street, VOID.low]]) assert.ok(Math.min(p.d, q.d) - Math.max(p.c, q.c) > 17 && Math.min(p.b, q.b) - Math.max(p.a, q.a) > 65);
});

const onRoad = p => DRIVEN.some(l => within(p, l)) && !ISLES.some(l => within(p, l));
const middle = l => [l.reduce((s, p) => s + p[0], 0) / l.length, l.reduce((s, p) => s + p[1], 0) / l.length];
test('the trams run on the road, and nothing that stands is in it', () => {
  // Kerbs from the air picture are good to half a metre, so a rail keeps 0.4 m.
  for (const l of TRAMS) for (const p of l) if (Math.abs(p[0]) < 214 && p[1] < 38 && p[1] > -70) assert.ok([[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([a, b]) => onRoad([p[0] + a, p[1] + b])), `${p}`);
  const [a, b, c, d] = STONE;
  for (const p of [...TREES, ...LANTERNS, ...RACKS.flatMap(([x0, x1, z]) => [[x0, z], [x1, z]]), [a, c], [b, d]]) assert.ok(!onRoad(p), `${p}`);
  for (const l of [...GREENS, ...HOUSES.map(h => h.line)]) for (const p of l) assert.ok(!onRoad(p), `${p}`);
  for (const { high, line } of SHEDS) assert.ok(!onRoad(middle(line)) || STANDS.some(l => within(middle(line), l)), `${high} ${line[0]}`);
  for (const l of [...STANDS, ISLAND]) for (const t of TRAMS) for (const p of l) assert.ok(nearest(t, p).d > HALF + 0.08, `${p}`);
  assert.ok(STREET.road < 0 && STREET.stand > 0 && -STREET.crust < STREET.road);
});

test('each crossing lies on the road, and its two ends on a pavement', () => {
  for (const { a, b } of ZEBRAS) {
    assert.ok(onRoad([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), `${a}`);
    for (const p of [a, b]) assert.ok(!onRoad(p) || [...STANDS, ISLAND].some(l => nearest([...l, l[0]], p).d < 1) || Math.min(...[...DRIVEN, ...ISLES].map(l => nearest([...l, l[0]], p).d)) < 1.2, `${p}`);
  }
  for (const l of CHECKS) assert.ok(onRoad(middle(l)));
});

test('each stair of the tram stations lies in rooms from its head to its foot, and ends on a floor', () => {
  const rooms = [...ALL], floors = [0, -4, -5, -10, DOWN.y1, DOWN.y2, ...TUBE.at.flat()];
  for (const { x1, y1, x2, y2, z, w } of UNDER) {
    assert.ok(floors.includes(y1) && floors.includes(y2), `${y1}, ${y2}`);
    assert.ok(Math.atan2(y1 - y2, Math.abs(x1 - x2)) * 180 / Math.PI < 34, `${x1}`);
    for (const t of steps(0.05, 0.98, 0.05)) for (const s of [-1, 1]) {
      const p = { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t + 1, z: z + s * w / 2 };
      assert.ok(rooms.some(r => p.x > r.a && p.x < r.b && p.z > r.c && p.z < r.d && p.y > r.low && p.y < r.high + 1), JSON.stringify(p));
    }
    // It keeps clear of the trams on the way down.
    for (const i of [0, 1]) for (const t of steps(0, 1, 0.05)) {
      const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, at = zAt(TUBES[i], x), rail = tubeY(i, x);
      if (y < rail + 3.6 && y + 2.1 > rail) assert.ok(Math.abs(at - z) > w / 2 + HALF, `${x}: ${at}, ${z}`);
    }
  }
});

test('rooms that are not joined do not cut each other', () => {
  const { low, deep, throat, tunnel, diamant, tubes, astrid, tickets, garage, passage } = ROOMS;
  for (const [p, q] of [[low, diamant], [deep, diamant], [throat, tubes], [tunnel, tubes], [tunnel, astrid], [garage, tubes], [garage, tunnel], [garage, passage], [tickets, astrid], [tickets, tunnel], [garage, tickets], [passage, tubes], [ROOMS.halls, tunnel], [ROOMS.entry, tunnel], [ROOMS.below, tunnel], [ROOMS.below, garage], [ROOMS.halls, garage], [ROOMS.way, tubes]]) assert.ok(!meet(p, q), JSON.stringify([p, q]));
  for (const r of EASTROOMS) for (const q of [astrid, tunnel, garage]) assert.ok(!meet(r, q), JSON.stringify([r, q]));
  for (const r of ALL) assert.ok(r.low > BASE && r.high > r.low);
  assert.ok(GARAGE[1] > ROOMS.garage.low && GARAGE[0] < ROOMS.garage.high - 2);
});

test('the tram tunnels leave room for a tram, and the two change places without touching', () => {
  // A tram is 2.65 m wide, and its wire hangs REACH over the rails.
  for (const x of steps(-215, 225, 1)) {
    const apart = tubeY(0, x) - tubeY(1, x), beside = zAt(TUBES[0], x) - zAt(TUBES[1], x);
    if (x > TUBE.a && x < TUBE.b) assert.ok(Math.abs(apart) > REACH || beside > 2 * HALF + 0.3, `${x}: ${apart}, ${beside}`); else assert.ok(Math.abs(apart) - 0.25 - TUBE.bed > REACH, `${x}: ${apart}`);
  }
  // At Astrid the way to the south lies on top, and at Diamant the way to the north.
  assert.ok(tubeY(1, -200) > tubeY(0, -200) && tubeY(0, 150) > tubeY(1, 150));
  for (const [p, q] of TUBE.at) assert.ok(Math.abs(p - q) / (TUBE.b - TUBE.a) < 0.07);
  assert.ok(ROOMS.tubes.high - tubeY(1, -100) > REACH && EAST.ceiling - EAST.rail > REACH && DOWN.y2 - 0.35 - tubeY(1, -200) > REACH);
  assert.ok(EAST.bed - 0.4 > ROOMS.astrid.high);
  for (const z of steps(-70, 38, 6)) assert.ok(ACROSS.every(l => Math.abs(l.reduce((m, p) => Math.abs(p[1] - z) < Math.abs(m[1] - z) ? p : m)[0]) < 215) && Math.abs(eastX(z) + 190) < 14);
  for (const [a, b] of Object.values(STOPS)) assert.equal(b - a, 90);
});

test('each flight lands on two floors, and none is a ladder', () => {
  assert.equal(STEPS.length, 31);
  const heights = Object.values(FLOOR);
  for (const { x1, y1, x2, y2 } of FLIGHTS) {
    assert.ok(heights.includes(y1) && heights.includes(y2) && y1 > y2);
    assert.ok(Math.atan2(y1 - y2, Math.abs(x1 - x2)) * 180 / Math.PI < 51, `${x1}, ${x2}: ${y1} to ${y2}`);
  }
  for (const f of FLIGHTS.filter(f => f.y2 === FLOOR['-1.5'] || f.y1 === FLOOR['-1.5'])) { const x = f.y2 === FLOOR['-1.5'] ? f.x2 : f.x1; assert.ok(x > HALFWAY.a - 0.6 && x < HALFWAY.b + 0.7, `${x}`); }
  for (const f of FLIGHTS.filter(f => f.y1 === FLOOR['-0.5'])) assert.ok(f.x1 > LANDING.a && f.x1 < LANDING.b + 0.1);
});

test('the arches stand every 12 m, and the building and its towers stay on their plot', () => {
  for (const [i, x] of ARCHES.slice(1, -1).entries()) assert.equal(x, HALL.first + 12 * i);
  assert.ok(ARCHES[ARCHES.length - 2] < HALL.x1 - 3);
  for (const { x, z, r } of TOWERS) assert.ok(x - r > -36 && x + r < 33.5 && z - r > -50 && z + r < 29.8, `${x}, ${z}`);
  assert.ok(DOME.x - DOME.half > HOUSE.inner[0] && DOME.z + DOME.half < HOUSE.inner[3]);
  for (const [a, b, c, d] of SHOPS) assert.ok(a < b && c < d && (c > VOID.street.d || d < VOID.street.c));
  // Trees keep off the tram tracks.
  for (const p of TREES) assert.ok(TRAMS.every(l => clear(l, p, 1.5)), `${p}`);
});

test('the hall under the dome is a cross of rooms that join, and its stair ends at the tracks', () => {
  const { square, ...arms } = CROSS;
  for (const [name, r] of Object.entries(arms)) assert.ok(r.a < square.b && r.b > square.a && r.c < square.d && r.d > square.c, name);
  assert.ok(VAULT.r * 2 < square.b - square.a && VAULT.spring + VAULT.r < HOUSE.court);
  assert.ok(STAIR.foot > square.a && STAIR.head < arms.south.b && STAIR.half < VAULT.r);
  const climb = Math.atan2(LEVELS.up.platform, STAIR.head - STAIR.foot) * 180 / Math.PI;
  assert.ok(climb > 22 && climb < 32, `${climb}`);
});

test('the great arches stand on the deck, clear of every train, and carry the roof', () => {
  RIB.slice(1).forEach(([d, y], i) => assert.ok(d < RIB[i][0] && y > RIB[i][1]));
  for (const [d, y] of RIB) { const p = HALL.roof.findIndex(([v]) => v <= d), q = p > 0 ? HALL.roof[p - 1] : null; if (q) assert.ok(y < q[1] + (HALL.roof[p][1] - q[1]) * (q[0] - d) / (q[0] - HALL.roof[p][0]) + 0.01, `${d}`); }
  // A train is 2.9 m wide and 4.3 m high over its rails.
  const inside = RIB.filter(([, y]) => y < LEVELS.up.rail + 4.3).map(([d]) => d - DEEP), tight = Math.min(...inside);
  for (const { level, line, track } of TRACKS) if (level === 'up') for (const x of ARCHES.slice(3, -2)) { const z = zAt(line, x); assert.ok(Math.abs(z - HALL.mid) + 1.45 < tight, `track ${track} at ${x}: ${z}`); }
  assert.ok(Math.abs(NORTH_GLASS.y + NORTH_GLASS.outer - HALL.crown.foot) < 0.5);
});

test('each lift stands at the edge of the opening, off every track', () => {
  for (const [x, z, low, high] of LIFTS) for (const { line, track, level } of TRACKS) { if (LEVELS[level].rail < low - 1 || LEVELS[level].rail > high) continue; const at = zAt(line, x); if (at !== undefined) assert.ok(Math.abs(at - z) > 3, `track ${track} at ${x}: ${at}, ${z}`); }
});

const boxes = a => STOCK[a.kind].cars.flatMap((c, i) => shown(a, i) ? [{ ...place(a, i), half: c.long / 2 }] : []);

test('ten tracks have a dead end, and four share a tunnel in pairs', () => {
  assert.equal(LINES.filter(l => l.dead).length, 10);
  assert.deepEqual(LINES.filter(l => l.tunnel).map(l => l.n), [21, 22, 23, 24]);
  // Trains keep left: those to the north use the two west tracks, and those to the south the two east ones.
  for (const l of LINES.filter(l => !l.dead)) { const a = l.way.at(l.way.long * 0.3).x, b = l.way.at(l.way.long * 0.7).x; assert.equal(b < a, l.n < 23, `track ${l.n}`); }
});

test('a train stops short of the buffers, beside its platform, and its doors open there', () => {
  for (const l of LINES) for (const k of l.runs) {
    const a = { track: l, kind: k, state: 'stand', s: l.stop(k) }, own = PLATFORMS.find(p => p.tracks.split(', ').includes(String(l.n))), head = l.way.at(a.s).x;
    if (l.dead) assert.ok(head > l.way.at(l.way.long).x + 3 && head < l.way.at(l.way.long).x + 3.5, `track ${l.n}`);
    const cars = STOCK[k].cars.map((c, i) => [c, place(a, i)]).filter(([c, p]) => p.x + c.long / 2 < BLOCK.x1 && p.x - c.long / 2 > 90);
    assert.ok(cars.length > 1, `${k} on ${l.n}`);
    for (const [c, p] of cars) for (const d of c.doors) {
      // A point in front of the door lies on the platform, on the side that the timetable names. The right of a way to dx, dz is -dz, dx.
      const f = c.back ? -1 : 1, s = l.right ? 1 : -1, q = [p.x + p.dx * d * f - p.dz * s * 2.4, p.z + p.dz * d * f + p.dx * s * 2.4];
      assert.ok(within(q, own.line), `${k} on ${l.n}: ${q}`);
    }
  }
});

test('for two hours the trains run without a jump, never touch, and use the tunnel one at a time', () => {
  const T = makeTrains(), was = new Map(), seen = new Set(), dt = 0.1;
  let most = 0;
  for (let t = 0; t < 7200; t += dt) {
    T.step(dt);
    for (const a of T.all) {
      const b = was.get(a);
      if (b && b.state === a.state && a.state !== 'away') assert.ok(Math.abs(a.s - b.s) <= 14.01 * dt && Math.abs(a.v - b.v) <= 0.75 * dt + 0.4, `track ${a.track.n} at ${t}: ${b.s} to ${a.s}, ${b.v} to ${a.v}`);
      if (a.door > 0) assert.equal(a.state, 'stand');
      if (a.state === 'stand') seen.add(`${a.kind} ${a.track.n}`);
      was.set(a, { state: a.state, s: a.s, v: a.v });
    }
    for (const pair of [[21, 22], [23, 24]]) assert.ok(T.all.filter(a => pair.includes(a.track.n) && inTunnel(a)).length < 2, `tunnel ${pair} at ${t}`);
    // A look at every fourth second is enough to see two trains that touch.
    if (Math.round(t * 10) % 40) continue;
    const cars = T.all.map(boxes);
    most = Math.max(most, cars.flat().length);
    cars.forEach((p, i) => cars.slice(i + 1).forEach((q, j) => { if (T.all[i].track.level === T.all[i + 1 + j].track.level) for (const a of p) for (const b of q) if (Math.abs(a.x - b.x) < a.half + b.half - 1) { const x = (Math.max(a.x - a.half, b.x - b.half) + Math.min(a.x + a.half, b.x + b.half)) / 2, z = c => c.z + c.dz / c.dx * (x - c.x); assert.ok(Math.abs(z(a) - z(b)) > 2.9, `tracks ${T.all[i].track.n} and ${T.all[i + 1 + j].track.n} at ${t}: ${z(a)}, ${z(b)}`); } }));
  }
  for (const l of LINES) for (const k of l.runs) assert.ok(seen.has(`${k} ${l.n}`), `${k} on track ${l.n}`);
  assert.ok(most < 75, `${most} cars at once`);
});

test('each tram stops beside a platform on its right, with its doors on it', () => {
  const { east, west, loop, north, south, out, home } = TRAM_LINES;
  // The two in the street stop at their own platform, and the one of the loop beside the pavement.
  for (const [l, k] of [[east, 1], [west, 0]]) for (const i of [0, 1, 3, 4]) { const p = placeOf({ route: l, s: l.stops[0].s }, i); assert.ok(within([p.x - p.dz * 2, p.z + p.dx * 2], STANDS[k]), `${l.id} ${i}: ${p.x}, ${p.z}`); }
  for (const i of [0, 1, 3, 4]) { const p = placeOf({ route: loop, s: loop.stops[0].s }, i); assert.ok(!onRoad([p.x - p.dz * 2.6, p.z + p.dx * 2.6]), `loop ${i}`); }
  // Below, the whole tram stands along a platform.
  for (const l of [north, south]) l.stops.forEach(({ s }) => { const xs = [0, 4].map(i => placeOf({ route: l, s }, i).x); assert.ok(Object.values(STOPS).some(([a, b]) => xs.every(x => x > a + 2 && x < b - 2)), `${l.id}: ${xs}`); });
  for (const l of [out, home]) for (const i of [0, 4]) assert.ok(placeOf({ route: l, s: l.stops[0].s }, i).z > EAST.from, l.id);
  // North is to the left of the block, and west to the front.
  const way = l => { const p = placeOf({ route: l, s: l.stops[0].s }, 2); return [Math.round(p.dx), Math.round(p.dz)]; };
  assert.deepEqual([north, south, east, west, out, home].map(way).map(String), ['-1,0', '1,0', '0,-1', '0,1', '0,-1', '0,1']);
});

test('for half an hour the trams run without a jump, never touch, and each line comes round', () => {
  const world = makeTraffic(), T = world.trams, was = new Map(), done = new Map(), dt = 0.1;
  let most = 0;
  for (let t = 0; t < 1800; t += dt) {
    world.step(dt);
    for (const a of T.all) {
      const b = was.get(a);
      if (b && !b.out && !a.out && b.route === a.route) assert.ok(a.s >= b.s - 1e-6 && a.s - b.s < 1.4, `${a.route.id} at ${t}: ${b.s} to ${a.s}`);
      if (b && !b.out && a.out) done.set(b.route.id, (done.get(b.route.id) ?? 0) + 1);
      if (a.door > 0) assert.ok(a.v === 0, `${a.route.id} at ${t}`);
      was.set(a, { out: a.out, s: a.s, route: a.route });
    }
    if (Math.round(t * 10) % 20) continue;
    // Each part as a row of points along its middle. Two trams on one height keep their width between them. Past the block nobody sees them.
    const on = T.all.filter(a => !a.out), spots = on.map(a => MIDS.flatMap((_, i) => { const p = placeOf(a, i); return [-2.4, -0.8, 0.8, 2.4].map(d => ({ x: p.x + p.dx * d, y: p.y, z: p.z + p.dz * d })); }).filter(p => Math.abs(p.z + 16) < 58));
    most = Math.max(most, on.filter(a => MIDS.some((_, i) => seen(a, i))).length);
    spots.forEach((p, i) => spots.slice(i + 1).forEach((q, j) => { for (const a of p) for (const b of q) if (Math.abs(a.y - b.y) < REACH) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2 * HALF - 0.05, `${on[i].route.id} and ${on[i + 1 + j].route.id} at ${t}: ${a.x}, ${a.z}`); }));
  }
  for (const id of Object.keys(TRAM_LINES)) assert.ok(done.get(id) > 3, `${id}: ${done.get(id)}`);
  assert.ok(most <= 12, `${most}`);
  assert.ok(Math.abs(LONG - 32) < 0.2 && fold({ route: TRAM_LINES.north, s: 300 }, 0));
});

/** The middle and the way of a bus's bodies, as points along each one. */
const busSpots = a => {
  const P = { x: 0, z: 0, dx: 1, dz: 0 }, Q = { ...P }, body = (from, to, f, r) => { poseAt(a.route, a.s - f, P); poseAt(a.route, a.s - r, Q); const d = Math.hypot(P.x - Q.x, P.z - Q.z), u = (P.x - Q.x) / d, v = (P.z - Q.z) / d; return Array.from({ length: Math.ceil((to - from) / 1.5) + 1 }, (_, i) => { const s = f - Math.min(to, from + i * 1.5); return { x: P.x + u * s, z: P.z + v * s, dx: u, dz: v }; }); };
  if (a.route.id.startsWith('bike')) { const p = [0.35, 0.9, 1.45].map(d => poseAt(a.route, a.s - d, { x: 0, z: 0, dx: 1, dz: 0 })); return p; }
  if (a.route.id.startsWith('car')) return body(0.5, (a.long ?? 4.6) - 0.5, 0.9, 3.6);
  return a.kind === 'bus' ? body(0.4, 11.6, 2.7, 8.6) : [...body(0.4, 10.2, 2.7, 8.6), ...body(10.6, 17.6, 10.25, 14.6)];
};
test('buses and cars keep to the road, and a bus stops with its doors at a pole', () => {
  for (const r of [...ROUTES, ...CAR_WAYS]) {
    const car = r.id.startsWith('car'), half = car ? 0.9 : 1.15;
    for (let s = 20; s < r.long; s += 1) for (const kind of car ? ['hatch'] : ['bus', 'bendy']) for (const p of busSpots({ route: r, s, kind })) for (const w of [-half, half]) {
      const q = [p.x - p.dz * w, p.z + p.dx * w];
      // The ramp to the car park has walls of its own.
      if (r.id === 'carPark' && q[0] > ROOMS.ramp.a - 1 && q[1] > ROOMS.ramp.c - 1) { assert.ok(q[1] > ROOMS.ramp.c + 0.2 && q[1] < ROOMS.ramp.d - 0.2, `${q}`); continue; }
      // The kerbs are good to half a metre.
      if (onBlock([p.x, p.z]) && Math.abs(q[0]) < 214 && q[1] < 38 && q[1] > -70 && !onRoad(q)) { const d = Math.min(...[...DRIVEN, ...ISLES].map(l => nearest([...l, l[0]], q).d)); assert.ok(d < 0.45, `${r.id} at ${s}: ${q}, ${d}`); }
      assert.ok(!STANDS.some(l => within(q, l)) && !within(q, ISLAND), `${r.id} at ${s}: ${q}`);
    }
    if (car || r.halt === Infinity) continue;
    const p = busSpots({ route: r, s: r.halt, kind: 'bus' })[1], right = POLES.map(([x, z]) => [(x - p.x) * -p.dz + (z - p.z) * p.dx, Math.hypot(x - p.x, z - p.z)]).sort((a, b) => a[1] - b[1])[0];
    assert.ok(right[0] > 0 && right[1] < 10, `${r.id}: ${right}`);
  }
});

test('the cyclists keep to the pavement and the paths, clear of what stands there', () => {
  for (const r of RIDES) {
    let over = 0;
    for (let s = 0; s <= r.long; s++) {
      const p = [r.spots[2 * s], r.spots[2 * s + 1]], down = r.ys[s] < -0.3;
      if (!onBlock(p)) continue;
      // On the road only where a pass has it.
      if (onRoad(p) && !down) { over++; const d = Math.min(...[...DRIVEN, ...ISLES].map(l => nearest([...l, l[0]], p).d)); assert.ok(d < 0.6 || r.passes.some(q => s > q.from - 4 && s < q.upTo + 8) || r.id === 'bikeWest' && (p[1] < -36 || p[1] > 26), `${r.id} at ${s}: ${p}`); }
      if (down) { assert.ok(p[1] > ROOMS.steps.c + 0.4 && p[1] < ROOMS.steps.d - 0.4 && r.inside, `${p}`); continue; }
      for (const t of [...TREES, ...LANTERNS]) assert.ok(Math.hypot(t[0] - p[0], t[1] - p[1]) > 0.75, `${r.id} at ${s} and the tree at ${t}`);
      for (const w of [ROOMS.way, ROOMS.ramp, ROOMS.entry, ROOMS.steps]) assert.ok(p[0] < w.a - 0.35 || p[0] > w.b + 0.35 || p[1] < w.c - 0.35 || p[1] > w.d + 0.35 || w === ROOMS.steps && r.inside && p[0] < w.a + 4 && p[1] > w.c + 0.4 && p[1] < w.d - 0.4, `${r.id} at ${s}: ${p}`);
      for (const l of [...HIRE, ...SHEDS.map(h => h.line), ...HOUSES.map(h => h.line)]) assert.ok(!within(p, l), `${r.id} at ${s}: ${p}`);
    }
    assert.ok(over < 60, `${r.id}: ${over}`);
  }
});

test('for half an hour trams, buses, cars and cyclists share the streets: nobody touches, nobody is stuck, and each way comes round', () => {
  const T = makeTraffic(5), dt = 0.1, done = new Map(), was = new Map(), still = new Map();
  let most = 0;
  for (let t = 0; t < 1800; t += dt) {
    T.step(dt);
    const all = [...T.trams.all.filter(a => ['east', 'west', 'loop'].includes(a.route.id)), ...T.buses.all, ...T.cars.all, ...T.cyclists.all];
    for (const a of all) {
      const b = was.get(a);
      if (b && !b.out && a.out) done.set(b.id, (done.get(b.id) ?? 0) + 1);
      was.set(a, { out: a.out, id: a.route.id });
      still.set(a, a.out || a.v > 0.2 ? 0 : (still.get(a) ?? 0) + dt);
      assert.ok(still.get(a) < 260, `${a.route.id} stands at ${a.s} from ${t - 260} on`);
    }
    if (Math.round(t * 10) % 10) continue;
    const on = all.filter(a => !a.out), spots = on.map(a => a.kind || a.route.id.startsWith('bike') ? busSpots(a) : MIDS.flatMap((_, i) => { const p = placeOf(a, i); return [-2.4, -0.8, 0.8, 2.4].map(d => ({ x: p.x + p.dx * d, z: p.z + p.dz * d })); }));
    most = Math.max(most, on.length);
    // Two middles keep half of both widths between them.
    spots.forEach((p, i) => spots.slice(i + 1).forEach((q, j) => { const b = on[i + 1 + j], half = a => a.route.id.startsWith('bike') ? 0.3 : a.route.id.startsWith('car') ? 0.93 : a.kind ? 1.275 : HALF, room = half(on[i]) + half(b); for (const u of p) for (const v of q) assert.ok(Math.hypot(u.x - v.x, u.z - v.z) > room - 0.1, `${on[i].route.id} and ${b.route.id} at ${t.toFixed(1)}: ${u.x}, ${u.z}`); }));
  }
  for (const l of LANES) assert.ok(done.get(l.id) > 2, `${l.id}: ${done.get(l.id)}`);
  assert.ok(T.cars.all.length === COUNT);
  assert.ok(FLEET.length >= T.buses.all.filter(a => !a.out).length && most < 56, `${most}`);
});
