// Transit hub, Rotterdam Centraal: all that drives in the streets, and what stands still there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, METRO_ISLES, METRO_Y, PARK, STREET, TUBE_LINES, tubeY } from '../transit/src/rotterdam/dims.ts';
import { CANOPIES, PAVED, STANDS, TRAMS } from '../transit/src/rotterdam/map.ts';
import { PARKED, RACKED } from '../transit/src/rotterdam/parked.ts';
import { TRAM_LONG, makeTraffic } from '../transit/src/rotterdam/traffic.ts';
import { makeTrains, METRO_LINES, place, STOCK, stopOf } from '../transit/src/rotterdam/trains.ts';
import { BUSES, CARS, RIDES, TRAM_ROUTES } from '../transit/src/rotterdam/ways.ts';
import { nearest, within } from '../transit/src/lines.ts';
import { poseAt } from '../transit/src/ways.ts';

const on = (kinds, p) => PAVED.some(s => kinds.includes(s.kind) && within(p, s.line) && !(s.holes ?? []).some(h => within(p, h)));
const spots = r => Array.from({ length: r.long + 1 }, (_, s) => [r.spots[2 * s], r.spots[2 * s + 1]]);
const inside = ([x, z]) => x > BLOCK.x0 + 1 && x < BLOCK.x1 - 1 && z > 30 && z < BLOCK.front - 1;

test('cars and buses drive on the road, and a bus stops beside its pavement', () => {
  for (const r of [...CARS.filter(c => !c.deep), ...BUSES]) for (const p of spots(r).filter(inside)) assert.ok(on(['road', 'cycle'], p), `${r.kind} ${r.id} at ${p}`);
  for (const r of CARS.filter(c => c.deep)) for (const p of spots(r).filter(inside)) assert.ok(TUBE_LINES.some(l => within(p, l)), `${r.id} at ${p}`);
  for (const r of BUSES) for (const s of r.halts) {
    const at = poseAt(r, s - 6, { x: 0, z: 0, dx: 1, dz: 0 }), kerb = [1.6, 2, 2.4, 2.8, 3.2].find(d => !on(['road'], [at.x - at.dz * d, at.z + at.dx * d]));
    assert.ok(kerb, `${r.id}: no kerb on the right at ${at.x}, ${at.z}`);
  }
});

test('a tram stays on the rails, and its stop lies along a platform on the right', () => {
  for (const r of TRAM_ROUTES) {
    for (const p of spots(r).filter(p => inside(p) && p[1] > 80)) assert.ok(TRAMS.some(l => nearest(l, p).d < 0.35), `${r.id} at ${p}`);
    for (const s of r.halts) for (const back of [3, 12, TRAM_LONG - 4]) { const at = poseAt(r, s - back, { x: 0, z: 0, dx: 1, dz: 0 }); assert.ok(STANDS.concat(CANOPIES).some(l => [1.9, 2.4, 2.9].some(d => within([at.x - at.dz * d, at.z + at.dx * d], l))), `${r.id}: no platform ${back} m from the front`); }
  }
});

test('cyclists ride on the cycle path or the stone, and the ramp leads down to the bicycle park', () => {
  for (const r of RIDES) for (const p of spots(r).filter(inside)) assert.ok(!on(['road'], p) || r.passes.some(q => { const s = nearest(spots(r), p).s; return s > q.from - 3 && s < q.upTo + 3; }), `${r.id} rides on the road at ${p}`);
  const down = RIDES.find(r => r.inside === 'end'), end = spots(down).at(-1);
  assert.ok(Math.abs(down.y(...end) - PARK.floor) < 0.3, `${down.y(...end)}`);
  assert.equal(down.y(130, 210), STREET.cycle);
  assert.ok(tubeY(200) < -5);
});

test('for five minutes all get through: nobody drives into another one, and nobody waits for ever', () => {
  const t = makeTraffic(), P = { x: 0, z: 0, dx: 1, dz: 0 }, Q = { ...P }, half = { car: 0.9, bus: 1.25, tram: 1.2, bike: 0.3 }, dt = 1 / 15, stood = new Map(), was = new Map(), ways = new Set();
  let through = 0, longest = 0;
  for (let i = 0; i < 300 / dt; i++) {
    t.step(dt);
    for (const a of t.all) {
      if (was.get(a) === false && a.out) through++;
      was.set(a, a.out);
      if (!a.out) ways.add(a.route.id + a.kind);
      stood.set(a, a.out || a.still || a.v > 0.2 ? 0 : (stood.get(a) ?? 0) + dt);
      longest = Math.max(longest, stood.get(a));
    }
    if (i % 20) continue;
    const here = t.all.filter(a => !a.out);
    here.forEach((a, k) => { for (const b of here.slice(k + 1)) {
      if (!!a.route.deep !== !!b.route.deep) continue;
      for (let u = a.s - 0.3; u > a.s - a.long; u -= 1.2) { poseAt(a.route, u, P); if (!inside([P.x, P.z])) continue; for (let v = b.s - 0.3; v > b.s - b.long; v -= 1.2) { poseAt(b.route, v, Q); assert.ok(Math.hypot(P.x - Q.x, P.z - Q.z) > half[a.kind] + half[b.kind] - 0.1, `${a.kind} ${a.path} and ${b.kind} ${b.path} at ${P.x.toFixed(1)}, ${P.z.toFixed(1)}`); } }
    } });
  }
  assert.ok(through > 100, `${through} got through`);
  assert.ok(longest < 120, `one waited ${longest.toFixed(0)} s`);
  assert.ok(ways.size > 20, `${ways.size} ways used`);
});

test('the bicycles stand clear of the roads, and the parked cars in their places', () => {
  assert.ok(RACKED.flat().length > 400);
  for (const b of RACKED.flat()) assert.ok(!on(['road'], [b.x, b.z]), `${b.x}, ${b.z}`);
  assert.ok(PARKED.length >= 4);
  for (const c of PARKED) for (const d of [-2, 2]) assert.ok(on(['road'], [c.x + d, c.z]), `${c.x}`);
});

test('the metro keeps right and stops beside its platforms', () => {
  assert.deepEqual(METRO_LINES.map(l => l.east), [false, true]);
  for (const track of METRO_LINES) {
    assert.equal(track.y, METRO_Y.rail);
    const a = { track, kind: 'metro', s: stopOf({ track, kind: 'metro' }) };
    STOCK.metro.cars.forEach((_, i) => { const p = place(a, i); assert.ok(METRO_ISLES.some(l => within([p.x + p.dz * 2.2, p.z - p.dx * 2.2], l)), `car ${i} at ${p.x}, ${p.z}`); });
  }
  const m = makeTrains(11, METRO_LINES);
  let doors = 0;
  for (let i = 0; i < 3000; i++) { m.step(0.1); if (m.all.some(a => a.door === 1)) doors++; }
  assert.ok(doors > 200);
});
