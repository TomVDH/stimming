// Transit hub, Brussels: the cars and the trams in the streets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIMIT, makeTraffic, PARKED } from '../transit/src/brussels/cars.ts';
import { BLOCK, HALTS, STREETS, TRAMS, VIADUCT } from '../transit/src/brussels/map.ts';
import { GIVES, ROUTES } from '../transit/src/brussels/streets.ts';
import { place, STOCK } from '../transit/src/brussels/trains.ts';
import { LINES as TRAM_LINES, LONG as TRAM_LONG, MOVES as TRAM_MOVES } from '../transit/src/brussels/trams.ts';
import { nearest, within } from '../transit/src/lines.ts';
import { poseAt } from '../transit/src/ways.ts';

const onBlock = ([x, z]) => x > BLOCK.x0 && x < BLOCK.x1 && z > BLOCK.back && z < BLOCK.front;
// Two rows of points along the sides of a car, from its front to its rear.
const sides = (route, s, long, half = 0.85) => { const p = {}, out = []; for (let d = 0.3; d < long; d += 1) { poseAt(route, s - d, p); for (const v of [-half, half]) out.push([p.x - v * p.dz, p.z + v * p.dx]); } return out; };
const roads = STREETS.filter(s => s.kind === 'road' || s.kind === 'tram'), onRoad = p => roads.some(r => within(p, r.line) && !(r.holes ?? []).some(h => within(p, h)));

test('each way of the cars stays on the road, keeps to the right and takes no sharp bend', () => {
  assert.equal(ROUTES.length, 18);
  for (const r of ROUTES) {
    for (let s = 1; s < r.long; s++) for (const p of sides(r, s, 0.5)) if (onBlock(p)) assert.ok(onRoad(p), `${r.id} leaves the road at ${p}`);
    assert.ok(1 / Math.max(...r.bend) > 3, `${r.id}: ${1 / Math.max(...r.bend)} m`);
  }
  // On avenue Fonsny those to the north-east drive on the front side.
  const z = id => { const r = ROUTES.find(q => q.id === id), p = {}; for (let s = 0; s < r.long; s++) if (Math.abs(poseAt(r, s, p).x - 90) < 1) return p.z; };
  assert.ok(z('west to east') > z('east to west') + 6);
  for (const g of GIVES) assert.ok(ROUTES.some(r => r.gives.some(q => q.key === g.key)), `nobody gives way at ${g.key}`);
});

test('the cars pass clear of the bridge and the columns under it', () => {
  // Each row of columns stands on a strip between two roads.
  for (let z = -33; z < 24; z += 7) for (const x of [151.5, 161.7 - 0.017 * z]) for (const r of ROUTES) for (let s = 0; s <= r.long; s++) assert.ok(Math.hypot(r.spots[2 * s] - x, r.spots[2 * s + 1] - z) > 0.5 + 0.95, `${r.id} at ${x}, ${z}`);
});

test('the parked cars stand in their bays, clear of each other and of those who drive', () => {
  assert.ok(PARKED.length > 6);
  PARKED.forEach((a, i) => {
    for (const x of [-1.9, 0, 1.9]) assert.ok(onRoad([a.x + x, a.z]), `${a.x}`);
    for (const b of PARKED.slice(0, i)) assert.ok(Math.abs(a.x - b.x) > 5);
    for (const r of ROUTES) for (let s = 0; s <= r.long; s++) assert.ok(Math.abs(r.spots[2 * s] - a.x) > 2.4 || Math.abs(r.spots[2 * s + 1] - a.z) > 1.95, `${r.id} at ${a.x}`);
  });
});

// The corners and the sides of each part of a tram.
const tramSides = (a, half = 1.15) => STOCK.tram.cars.flatMap(({ long }, i) => { const p = place(a, i), out = []; for (let u = -long / 2; u <= long / 2 + 0.01; u += long / 8) for (const v of [-half, half]) out.push([p.x + u * p.dx - v * p.dz, p.z + u * p.dz + v * p.dx]); return out; });

test('each way of the trams keeps to its tracks, and clears its platforms, the columns and the tunnel mouth', () => {
  const cols = []; for (let z = -84; z < 22; z += 8) for (const x of [-17.6, -3.4]) if (TRAMS.every(t => nearest(t, [x, z]).d > 2.2)) cols.push([x, z, 0.55]);
  for (let z = -33; z < 24; z += 7) cols.push([151.5, z, 0.5], [161.7 - 0.017 * z, z, 0.5]);
  for (const l of Object.values(TRAM_LINES)) for (let s = TRAM_LONG + 1; s < l.long - 1; s += 2) for (const p of tramSides({ track: l.track, kind: 'tram', s })) {
    // The wall at the end of the mouth hides what lies behind it.
    if (!onBlock(p) || p[0] > 18 && p[0] < 120 && p[1] < -45) continue;
    assert.ok(!within(p, VIADUCT.east), `${l.id} runs into the wall at ${p}`);
    for (const h of HALTS) assert.ok(!within(p, h), `${l.id} hits its platform at ${p}`);
    for (const [x, z, r] of cols) assert.ok(Math.hypot(p[0] - x, p[1] - z) > r + 0.1, `${l.id} hits a column at ${x}, ${z}`);
  }
  // Two tracks foul each other only where the map joins or crosses them.
  assert.deepEqual([...TRAM_LINES.in.fouls].sort(), ['home', 'loop']);
  assert.equal(TRAM_LINES.out.fouls.size, 0);
  // A tram at its stop stands beside its platform for its whole length.
  for (const id of ['in', 'out']) { const l = TRAM_LINES[id]; for (const s of [l.halt - 1, l.halt - TRAM_LONG + 1]) { const p = poseAt(l, s, {}); assert.ok(HALTS.some(h => nearest([...h, h[0]], [p.x, p.z]).d < 1.6), `${id} at ${p.x}, ${p.z}`); } }
});

for (const seed of [7, 19]) test(`the cars and the trams keep to 30 km/h, never touch and never get stuck (seed ${seed})`, () => {
  const road = makeTraffic(seed), dt = 1 / 30, all = [...road.cars, ...road.trams], waits = all.map(() => 0), runs = {}, tram = a => a.kind === 'tram';
  for (let i = 0; i < 30 * 900; i++) {
    const was = all.map(a => [a.s, a.out, a.path]);
    road.step(dt);
    all.forEach((a, k) => {
      const gone = a.out && !was[k][1];
      if (gone || a.path !== was[k][2] && !was[k][1]) runs[was[k][2]] = (runs[was[k][2]] ?? 0) + 1;
      // A tram that turns back starts its new way where it stands.
      if (a.out || was[k][1] || a.path !== was[k][2]) { waits[k] = 0; return; }
      assert.ok(a.s >= was[k][0] && a.s - was[k][0] < LIMIT * 1.1 * dt, `${a.path} jumps`);
      waits[k] = a.v < 0.05 ? waits[k] + dt : 0;
      assert.ok(waits[k] < (tram(a) ? 120 : 200), `one stands for ${waits[k]} s on ${a.path}`);
      if (tram(a) && a.door > 0) assert.ok(a.v < 0.05, `${a.path} drives with open doors`);
    });
    if (i % 10) continue;
    const on = all.filter(a => !a.out).map(a => ({ a, m: tram(a) ? tramSides(a) : sides(a.route, a.s, a.long) }));
    on.forEach(({ a, m }, k) => { for (let j = 0; j < k; j++) { const o = on[j], big = tram(a) || tram(o.a); if (Math.hypot(m[0][0] - o.m[0][0], m[0][1] - o.m[0][1]) < (big ? 46 : 14)) for (const p of m) if (onBlock(p) && !(p[0] > 18 && p[0] < 120 && p[1] < -45)) for (const [u, v] of o.m) assert.ok(Math.hypot(p[0] - u, p[1] - v) > (big ? 0.1 : 0.3), `${a.path} touches ${o.a.path} at ${p}`); } });
  }
  for (const r of [...ROUTES, ...Object.values(TRAM_LINES)]) assert.ok(runs[r.id] > 0, `nobody drives ${r.id}`);
  assert.ok(TRAM_MOVES.top <= LIMIT);
});
