// The Drive: the street from the map, its houses and park, its traffic and who walks there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { across, BLOCK, clear, gaps, ground, inset, kerbs, SOIL, stands, STREET, street, tiled, TOP } from '../transit/src/drive/dims.ts';
import { ART, corner, CORNERS, CROSSINGS, FENCE, fronts, LOTS, PARASOLS, PARK, PLACES, PLACES2, PLACES3, PLACES4, PLACES5, PLAZAS, STEPS, TERRACES, WAITS } from '../transit/src/drive/built.ts';
import { nearest, within } from '../transit/src/lines.ts';
import { CROSS, HOUSES, LANES as BACKS, POSTS, SIDE_POSTS } from '../transit/src/drive/map.ts';
import { past, PLANTERS, PLANTS } from '../transit/src/drive/green.ts';
import { BENCHES, BINS, BUSHES, DARK, EARTH, FLAG, LAWN, MEMORIAL, path, PATHS, PAVED, SHELTER, SLABS, STANDS, TABLES, WALL, WALLS } from '../transit/src/drive/park.ts';
import { BANNERS, BELLS, BESIDE, CLOTH, holds, LOW, POLES, ROAD, TIP } from '../transit/src/drive/lamps.ts';
import { BALLS, BULBS, forkOf, LIT_TREES, trunk } from '../transit/src/drive/lights.ts';
import { makeWalkers } from '../transit/src/drive/people.ts';
import { makeTraffic, spot } from '../transit/src/drive/traffic.ts';
import { HALT, lamp, LIT, MASTS, metres, onLane, poseOn, ROUND, SIDES, WAYS } from '../transit/src/drive/turns.ts';
import { LINES, SPANS } from '../transit/src/drive/wires.ts';

test('the strip runs from North Grandview Highway to William Street, with the cross streets in their order', () => {
  assert.ok(BLOCK.x1 > 1100 && BLOCK.x1 < 1200);
  assert.deepEqual(CROSS.map(c => c.name).filter(n => /1st|2nd|Graveley|Charles|William/.test(n)), ['East 2nd Avenue', 'East 1st Avenue', 'Graveley Street', 'Charles Street', 'William Street']);
  assert.ok(CROSS.every(c => c.west !== null || c.east !== null));
});

test('no house stands on the Drive, and each leaves a pavement', () => {
  assert.ok(HOUSES.length > 120);
  for (const { line, high } of HOUSES) {
    assert.ok(high >= 2.5 && high < 40);
    const near = Math.min(...line.map(p => Math.abs(p[1])));
    assert.ok(near > STREET.half + 1.5, `a house comes to ${near} m of the middle`);
    for (const [x, z] of line) assert.ok(x >= BLOCK.x0 && x <= BLOCK.x1 && z >= BLOCK.back && z <= BLOCK.front);
  }
});

test('the hill is the real one: 15 m up from the station to Grant Street, then down to William, with no step', () => {
  const sea = x => street(x) + 28, at = name => { const c = CROSS.find(q => q.name === name); return sea(c.west ?? c.east); };
  // The city's contour lines, and the heights between them.
  for (const [x, high] of [[40, 30.8], [200, 34.3], [440, 42.4], [680, 45.6], [860, 45.9], [980, 43.8], [1100, 39.8]]) assert.ok(Math.abs(sea(x) - high) < 0.5, `${sea(x)} m at ${x}`);
  assert.ok(at('Grant Street') - sea(20) > 14.5 && at('Grant Street') - at('William Street') > 7);
  for (let x = -45; x < BLOCK.x1 + 45; x++) {
    assert.ok(Math.abs(street(x + 1) - street(x)) < 0.055);
    assert.ok(Math.abs(ground(x, -11) - ground(x, 11)) < 1e-9);
    for (const z of [-60, -30, 30, 60]) { assert.ok(ground(x, z) >= 0.9, 'the rain takes lower land for a cellar'); assert.ok(Math.abs(ground(x + 1, z) - ground(x, z)) < 0.12); }
  }
});

test('each house stands on its land and under the top of the light', () => {
  for (const { line, high } of HOUSES) { const [least, most] = stands(line); assert.ok(most - least < Math.min(6, high), `${most - least} m of slope under a house of ${high} m`); assert.ok(least + high < TOP && least > SOIL - 4); }
});

test('the pavement stops at each cross street', () => {
  for (const side of ['west', 'east']) {
    const list = kerbs(side);
    for (const [a, b] of gaps(side)) assert.ok(list.every(([c, d]) => d <= a + 1e-9 || c >= b - 1e-9));
    assert.ok(list.every(([a, b]) => b > a));
  }
});

const P = () => ({ x: 0, z: 0, dx: 1, dz: 0 });
/** Points along the middle of a vehicle. */
const body = a => { const n = Math.max(2, Math.ceil(a.long / 1.6)); return Array.from({ length: n + 1 }, (_, i) => { const p = spot(a, 0.9 + (a.long - 1.8) * i / n, P()); return [p.x, p.z]; }); };
test('the traffic flows for ten minutes: nobody touches, nobody drives through red, and every way is used', () => {
  const T = makeTraffic(7, 76), used = new Set(), buses = T.all.filter(a => a.kind === 'trolleyBendy').map(a => ({ a, went: 0, was: a.s, stood: 0 })), before = new Map();
  const lines = LIT.map(c => ({ c, at: [1, 1, -1, -1].map(dir => metres(dir, dir > 0 ? c.north : c.south)) })), red = new Map(LIT.map(c => [c, 0]));
  assert.equal(buses.length, 4);
  for (let i = 0; i < 6000; i++) {
    T.step(0.1);
    for (const b of buses) {
      const d = (b.a.s - b.was + ROUND) % ROUND;
      b.went += d;
      b.was = b.a.s;
      if (b.a.rest > 0 && d === 0) { b.stood++; assert.ok((b.a.lane === 1 ? HALT.north : HALT.south).some(s => Math.abs(s - b.a.s) < 1), 'a bus stands away from its stop'); }
    }
    for (const c of LIT) red.set(c, lamp(c, 'drive', T.t) === 'red' ? red.get(c) + 0.1 : 0);
    for (const a of T.all) {
      if (a.side) used.add(a.side.id);
      const was = before.get(a);
      if (was && !a.side && was.lane === a.lane) for (const { c, at } of lines) if (was.s < at[a.lane] && a.s >= at[a.lane] && a.s - was.s < 5) assert.ok(red.get(c) < 1.5, `a ${a.kind} passes red at ${c.name}`);
      before.set(a, { s: a.s, lane: a.lane });
    }
    if (i % 5) continue;
    const on = T.all.filter(a => !a.out).map(a => ({ a, p: body(a) }));
    on.forEach((u, k) => { for (const v of on.slice(k + 1)) if (Math.hypot(u.p[0][0] - v.p[0][0], u.p[0][1] - v.p[0][1]) < 34) for (const p of u.p) for (const q of v.p) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.9, `${u.a.kind} and ${v.a.kind} touch at ${p.map(Math.round)}`); });
  }
  for (const w of SIDES) assert.ok(used.has(w.id), `nobody takes ${w.id}`);
  for (const b of buses) assert.ok(b.went > 2200 && b.stood > 300, `${b.went} m, ${b.stood} steps at a stop`);
});

test('cars keep right, on the Drive and on the side streets, and no way jumps', () => {
  WAYS.forEach((w, lane) => { const a = onLane(lane, 300, P()), b = onLane(lane, 310, P()); assert.equal(Math.sign(b.x - a.x), w.dir); assert.equal(Math.sign(a.z), w.dir); });
  for (const w of SIDES) {
    const start = poseOn(w.chain, 0, P()), end = poseOn(w.chain, w.chain.long, P());
    if (w.kind === 'out') assert.ok(Math.hypot(start.x - onLane(w.lane, w.at, P()).x, start.z - WAYS[w.lane].z) < 0.01, w.id);
    if (w.kind === 'in') assert.ok(Math.hypot(end.x - onLane(w.lane, w.at, P()).x, end.z - WAYS[w.lane].z) < 0.01, w.id);
    for (let s = 0; s < w.chain.long; s += 0.5) { const p = poseOn(w.chain, s, P()); for (const c of CORNERS) assert.ok(!within([p.x, p.z], corner(c, 0.5)), `${w.id} runs over a kerb at ${p.x}, ${p.z}`); for (const l of PLAZAS) assert.ok(!within([p.x, p.z], l), `${w.id} runs over a plaza at ${p.x}, ${p.z}`); }
  }
});

test('the wires follow the hill between the posts, over both lanes of the buses', () => {
  assert.ok(SPANS.length > 25, `${SPANS.length} cross wires`);
  for (const [a, b] of SPANS) assert.ok(Math.sign(a[1]) !== Math.sign(b[1]) && Math.abs(a[1]) > STREET.half && Math.abs(b[1]) > STREET.half);
  for (const line of LINES) {
    assert.ok(line.hung.length > 25);
    line.at.forEach((p, s) => assert.ok(Math.abs(line.y[s] - ground(p.x, p.z) - 5.5) < 0.6, `${line.y[s] - ground(p.x, p.z)} m over the road at ${p.x}`));
  }
});

test('the walkers stay on their pavement, and only those near the view show', () => {
  const { crowd, step } = makeWalkers(4);
  for (let i = 0; i < 4000; i++) step(0.25, 500, 100);
  assert.ok(crowd.all.length > 400);
  for (const p of crowd.all) {
    const side = p.z > 0 ? 'east' : 'west';
    assert.ok(Math.abs(p.z) > STREET.half && Math.abs(p.z) < STREET.pave);
    const piece = kerbs(side).find(([a, b]) => p.x >= a && p.x <= b);
    assert.ok(piece && Math.abs(p.z) < clear(side, ...piece) - 0.4, 'a walker is in a house');
    assert.ok(Math.abs(p.y - street(p.x) - STREET.kerb) < 1e-9);
    assert.equal(p.state !== 'away', Math.abs(p.x - 500) < 100);
  }
});

const mid = l => [0, 1].map(k => l.reduce((s, p) => s + p[k], 0) / l.length);
const size = l => Math.abs(l.reduce((s, [x, z], i) => { const [u, w] = l[(i + 1) % l.length]; return s + x * w - u * z; }, 0)) / 2;
test('the street: the corners, the highway and the car parks keep off the houses', () => {
  const houses = HOUSES.map(h => h.line);
  assert.ok(houses.length > 20);
  assert.equal(CORNERS.length, 46, 'East 7th, McSpadden and Kitchener on one side, the others on both');
  for (const c of CORNERS) {
    assert.ok(c.walk > 1.2, `a pavement of ${c.walk} m at ${c.x}`);
    for (const p of corner(c)) for (const l of houses) assert.ok(!within(p, inset(l, 1.5)), `a corner at ${c.x} runs into a house`);
  }
  for (const l of [...PLAZAS, ...LOTS.map(q => q.ground)]) for (const p of l) for (const h of houses) assert.ok(!within(p, inset(h, 1.2)), `${p} lies in a house`);
  for (const { ground: g, bays } of LOTS) for (const [a, b] of bays) assert.ok(within(mid([a, b]), g));
  for (const { line } of FENCE) for (const [x, z] of line) assert.ok(z > STREET.pave && x > 190 && x < 216);
});

test('the street: cars wait before each crossing, and each crossing lies on the road', () => {
  assert.ok(CROSSINGS.length >= 4);
  const straight = CROSSINGS.filter(([a, b]) => Math.abs(a[0] - b[0]) < 1);
  assert.equal(straight.length, 11, 'two at each corner with lights, and one at Grant, where the other lies at an angle');
  for (const [a, b] of straight) assert.ok(Math.abs(a[1]) < STREET.half && Math.abs(b[1]) < STREET.half && Math.abs(b[1] - a[1]) > 12);
  for (const { x, from, to } of WAITS) assert.ok(straight.every(([a]) => Math.abs(a[0] - x) > 2.4) && Math.sign(from) === Math.sign(to));
  assert.equal(CROSSINGS.filter(([a, b]) => Math.abs(a[1] - b[1]) < 1 && a[0] > 600).length, 2, 'two over East 1st');
  // The paint of a crossing lies between its two lines.
  for (const { line } of ART) for (const p of line) assert.ok(CROSSINGS.some(([a, b]) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]) < 1.8 && Math.hypot(p[0] - (a[0] + b[0]) / 2, p[1] - (a[1] + b[1]) / 2) < 8), `${p}`);
});

test('the street: each upper part stands on its house', () => {
  for (const { at, low, line, high } of STEPS) {
    const house = HOUSES.find(h => within(at, h.line));
    assert.ok(house && high > low + 1 && size(line) < size(house.line));
    for (const p of inset(line, 0.4)) assert.ok(within(p, house.line), `${p}`);
  }
});

test('the street: each house on the Drive has its own look, and its front faces the street', () => {
  const list = HOUSES, on = list.filter(({ line }) => Math.min(...line.map(p => Math.abs(p[1]))) < STREET.pave + 5);
  const places = [...Object.values(PLACES), ...Object.values(PLACES2), ...Object.values(PLACES3), ...Object.values(PLACES4), ...Object.values(PLACES5)];
  assert.equal(places.length, 109);
  for (const at of places) assert.equal(list.filter(h => within(at, h.line)).length, 1, `${at}`);
  for (const { line } of on) assert.equal(places.filter(at => within(at, line)).length, 1, `the house at ${mid(line)}`);
  for (const { line } of list) for (const { name, left, right } of fronts(line)) {
    const m = mid([left, right]), long = Math.hypot(right[0] - left[0], right[1] - left[1]), out = [m[0] - (right[1] - left[1]) / long * 0.3, m[1] + (right[0] - left[0]) / long * 0.3];
    assert.ok(!within(out, line), `the ${name} at ${m} faces inward`);
    if (name === 'front') assert.ok(Math.abs(out[1]) < Math.abs(m[1]), `${m}`);
  }
});

test('the street: the street trees stand on the pavement, off the houses and the posts, and nobody walks through one', () => {
  const on = PLANTS.filter(p => p.street);
  assert.ok(on.length > 55 && PLANTS.length > 85, `${on.length} of ${PLANTS.length}`);
  for (const { x, z, high, wide } of PLANTS) { assert.ok(high >= 3 && high < 24 && wide < 12.1); for (const h of HOUSES) assert.ok(!within([x, z], h.line), `${x}, ${z}`); }
  for (const { x, z } of on) {
    assert.ok(Math.abs(z) > STREET.half + 0.9 && Math.abs(z) < STREET.pave - 1, `${z}`);
    for (const p of POSTS) assert.ok(Math.hypot(p[0] - x, p[1] - z) > 1.1, `a tree at a post at ${x}`);
    for (const c of CROSS) { const at = z < 0 ? c.west : c.east; if (at !== null && !c.open) assert.ok(Math.abs(at - x) > c.wide / 2 + 0.6, `a tree on ${c.name}`); }
  }
  const { crowd, step } = makeWalkers(4);
  for (let i = 0; i < 600; i++) { step(0.25, 584, 590); for (const p of crowd.all) for (const t of on) assert.ok(Math.hypot(p.x - t.x, p.z - t.z) > 0.45, `a walker in the tree at ${t.x}`); }
});

test('the street: nobody walks through a terrace or a box with a bush', () => {
  const { crowd, step } = makeWalkers(4);
  for (const t of TERRACES) assert.ok(Math.abs(past((t.from + t.to) / 2, t.side * 11.2)) === t.far, `${t.from}`);
  assert.equal(past(330, 11.2), 11.2);
  assert.equal(PLANTERS.length, 46);
  for (let i = 0; i < 600; i++) {
    step(0.25, 584, 590);
    for (const p of crowd.all) {
      for (const t of TERRACES) if (p.z * t.side > 0 && p.x > t.from && p.x < t.to) assert.ok(Math.abs(p.z) < t.far + 0.35, `a walker at ${p.x}, ${p.z}`);
      for (const [x, z] of [...PLANTERS, ...PARASOLS]) assert.ok(Math.abs(p.x - x) > 0.4 || Math.abs(p.z - z) > 0.4, `a walker in the box at ${x}`);
    }
  }
});

test('the park: all of it lies between the Drive, its two side streets and the edge of the strip, and nothing stands in the way', () => {
  const [x0, x1] = [PARK.x0, PARK.x1], hut = HOUSES.find(h => within([1127, -23], h.line)).line, ways = PATHS.map(path), walls = WALLS.flat();
  for (const line of [LAWN, EARTH, ...PAVED, ...DARK, ...ways]) for (const [x, z] of line) assert.ok(x > x0 && x < x1 && z <= -STREET.pave + 0.01 && z >= BLOCK.back, `${x}, ${z}`);
  // Each side street keeps its pavement, and the lawn begins behind it.
  for (const c of CORNERS.filter(q => q.b < 0 && q.x > x0 - 1 && q.x < x1 + 1 && (q.x < 1090) === (q.a > 0))) assert.equal(c.walk, 2.4);
  for (const l of ways) for (const p of l) assert.ok(!within(p, hut), `a path in the hut at ${p}`);
  for (const l of PAVED) for (const p of l) assert.ok(!within(p, inset(hut, 1.2)), `paving in the hut at ${p}`);
  const things = [MEMORIAL, FLAG, ...TABLES, ...BENCHES.map(b => b.at), ...BINS];
  for (const [i, p] of things.entries()) {
    assert.ok(within(p, LAWN) && !within(p, hut), `${p}`);
    for (const l of ways) assert.ok(!within(p, l), `${p} stands on a path`);
    for (const w of walls) assert.ok(Math.hypot(p[0] - w[0], p[1] - w[1]) > WALL.half + 0.4, `${p} stands in a wall`);
    for (const q of things.slice(i + 1)) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.75, `${p} and ${q}`);
  }
  for (const p of PLANTS.filter(q => q.z < 0 && q.x > x0 && q.x < x1)) {
    const at = [p.x, p.z];
    assert.ok(!ways.some(l => within(at, l)) && !within(at, hut), `a tree on a path or in the hut at ${at}`);
    if (!p.street) assert.ok(!PAVED.some(l => within(at, l)), `a tree in the paving at ${at}`);
    for (const q of [...walls, ...things]) assert.ok(Math.hypot(p.x - q[0], p.z - q[1]) > 0.9, `a tree at ${at} stands in something`);
    assert.ok(p.x < SHELTER.x0 - 0.7 || p.x > SHELTER.x1 + 0.7 || p.z < SHELTER.z0 - 0.7 || p.z > SHELTER.z1 + 0.7, `a tree in the shelter at ${at}`);
    assert.ok(p.x > STANDS.x + 1 || p.z > STANDS.from || p.z < STANDS.to, `a tree in the bicycles at ${at}`);
  }
  for (const [x, z, , wide] of BUSHES) assert.ok(within([x, z], LAWN) && !within([x, z], inset(hut, -wide / 2)), `a bush at ${x}, ${z}`);
  for (const { at } of SLABS) assert.ok(within(at, EARTH), `${at}`);
  assert.ok(SHELTER.z1 < -STREET.pave);
});

test('the lamps: each pole of the Drive has two, and the poles beside it stand off the roads, the houses and the trees', () => {
  assert.equal(ROAD.length, POLES.length);
  assert.equal(BELLS.length, POLES.length);
  assert.ok(POLES.length > 80 && BESIDE.length + LOW.length > 60 && BESIDE.length + LOW.length <= SIDE_POSTS.length);
  for (const l of ROAD) { const z = l.z + l.dz * l.reach; assert.ok(Math.abs(z) < STREET.half && Math.abs(z) > 5, `a lamp at ${l.x} hangs at ${z}`); }
  // A bell hangs over the heads of the walkers, and clear of the houses.
  for (const l of BELLS) { const p = [l.x, l.z + l.dz * l.reach]; assert.ok(l.high > 3 && Math.abs(p[1]) < STREET.pave && HOUSES.every(h => !within(p, h.line)), `${p}`); }
  // Two banners hang over the heads of all, under the wires, and clear of the buses.
  assert.equal(BANNERS.length, POLES.length);
  assert.ok(CLOTH.low > 4 && CLOTH.high < TIP && BANNERS.every(b => Math.abs(b.z) - CLOTH.far > 7.2), 'a banner hangs into the lane');
  assert.ok(BANNERS.some(b => b.italian) && BANNERS.some(b => !b.italian));
  for (const l of [...BESIDE, ...LOW]) {
    const p = [l.x, l.z], end = [l.x + l.dx * l.reach, l.z + l.dz * l.reach];
    assert.ok(Math.abs(l.z) > STREET.pave && Math.abs(l.z) < BLOCK.front && l.x > 0 && l.x < BLOCK.x1, `${p}`);
    for (const h of HOUSES) assert.ok(!within(p, h.line) && !within(end, h.line), `a pole in a house at ${p}`);
    for (const line of BACKS) assert.ok(nearest(line, p).d > 2.9, `a pole in a lane at ${p}`);
    for (const { west, east, wide, open } of CROSS) { const x = l.z < 0 ? west : east; if (x !== null && !open) assert.ok(Math.abs(l.x - x) > wide / 2 + 0.3, `a pole on a road at ${p}`); }
    for (const t of PLANTS) assert.ok(Math.hypot(t.x - l.x, t.z - l.z) > 1, `a pole in a tree at ${p}`);
    for (const line of PATHS) assert.ok(!within(p, path(line)), `a pole on a path at ${p}`);
    if (l.own) for (const m of MASTS) assert.ok(Math.hypot(m.at[0] - l.x, m.at[1] - l.z) > 1.4, `two poles at ${p}`); else assert.ok(holds(MASTS.find(m => Math.hypot(m.at[0] - l.x, m.at[1] - l.z) < 0.01).at));
  }
  assert.ok(LOW.filter(l => within([l.x, l.z], LAWN)).length >= 4, 'the park has lamps');
});

test('the small lights: the strings lie round the trunks, up to the fork, and the balls hang over the heads', () => {
  const all = [...BULBS.front, ...BULBS.back];
  assert.ok(LIT_TREES.length > 100 && all.length > 10000 && all.length < 25000, `${all.length} bulbs`);
  for (const [x, y, z] of BULBS.front) assert.ok(z > 0 && y > 0 && x > 0);
  for (const p of LIT_TREES) {
    const own = all.filter(b => Math.hypot(b[0] - p.x, b[2] - p.z) < 0.4 && b[1] < p.foot + forkOf(p));
    assert.ok(own.length > 10, `${own.length} bulbs at ${p.x}`);
    for (const [x, y, z] of own) { const d = Math.hypot(x - p.x, z - p.z); assert.ok(d > trunk(p, y - p.foot) && d < 0.4); }
  }
  assert.ok(BALLS.length >= 30);
  for (const b of BALLS) { assert.ok(b.y - b.r > b.tree.foot + 2.1, `a ball at ${b.x}`); assert.ok(Math.abs(b.z) - b.r > STREET.half, `a ball over the road at ${b.x}`); }
});

test('the other side of the street: the view crosses, keeps its place along the street, and comes back', () => {
  const sin = a => Math.sin(a * Math.PI / 180), cos = a => Math.cos(a * Math.PI / 180);
  for (const az of [38, -160, 0, 90, 179, 400, -725]) {
    const turn = across(az), to = az + turn;
    assert.ok(Math.abs(turn) <= 180);
    assert.ok(Math.abs(sin(to) - sin(az)) < 1e-9 && Math.abs(cos(to) + cos(az)) < 1e-9, `${az}`);
    assert.ok(Math.abs(cos(to + across(to)) - cos(az)) < 1e-9);
  }
});

test('a sheet of ground keeps its size when it is cut into tiles', () => {
  for (const l of [...PLAZAS, ...LOTS.map(q => q.ground), corner(CORNERS[3])]) {
    const all = tiled(l), sum = all.reduce((s, q) => s + size(q), 0);
    assert.ok(Math.abs(sum - size(l)) < 0.01 * size(l) + 0.1, `${sum} m2 of ${size(l)}`);
  }
});
