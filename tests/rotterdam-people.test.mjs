// Transit hub, Rotterdam Centraal: where people walk, and how they cross, board and get off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLIGHTS, PLATFORMS } from '../transit/src/rotterdam/dims.ts';
import { CLIMBS, FLOORS, WAYS } from '../transit/src/rotterdam/floors.ts';
import { PAVED } from '../transit/src/rotterdam/map.ts';
import { GATES, makePlace } from '../transit/src/rotterdam/people.ts';
import { makeTraffic } from '../transit/src/rotterdam/traffic.ts';
import { makeTrains } from '../transit/src/rotterdam/trains.ts';
import { ZEBRAS } from '../transit/src/rotterdam/zebras.ts';
import { within } from '../transit/src/lines.ts';

const road = (x, z) => PAVED.some(s => s.kind === 'road' && within([x, z], s.line) && !(s.holes ?? []).some(h => within([x, z], h)));

test('both ends of each crossing, stair and door lie free on their floors, and each gate does', () => {
  for (const [name, list] of [['crossing', ZEBRAS], ['stair', CLIMBS]]) list.forEach((c, i) => c.ends.forEach((f, k) => assert.ok(WAYS.free(f, ...(k ? c.b : c.a)), `${name} ${i} on ${f}`)));
  FLIGHTS.forEach((f, i) => { const d = Math.sign(f.x2 - f.x1); assert.ok(WAYS.free(`p${i >> 2}`, f.x1 - d * 1.3, f.z), `flight ${i}, top`); assert.ok(WAYS.free('hall', f.x2 + d * 1.3, f.z), `flight ${i}, foot`); });
  for (const g of GATES) assert.ok(WAYS.free(g.floor, g.x, g.z), `${g.floor} ${g.x}, ${g.z}`);
});

test('a way leads from each gate to each floor, and no way on foot runs over a road', () => {
  const on = Object.keys(FLOORS).map(floor => GATES.find(g => g.floor === floor) ?? { floor, x: ZEBRAS.find(z => z.ends.includes(floor))?.[ZEBRAS.find(z => z.ends.includes(floor)).ends[0] === floor ? 'a' : 'b'][0], z: ZEBRAS.find(z => z.ends.includes(floor))?.[ZEBRAS.find(z => z.ends.includes(floor)).ends[0] === floor ? 'a' : 'b'][1] }).filter(p => p.x !== undefined);
  assert.ok(on.length > 14, `${on.length}`);
  for (const a of GATES) for (const b of on) {
    if (a === b) continue;
    const way = WAYS.route(a, b);
    assert.ok(way, `from ${a.floor} ${a.x}, ${a.z} to ${b.floor}`);
    way.slice(1).forEach((q, i) => {
      const p = way[i];
      if (q.ride || q.climb || q.over !== undefined || q.y < -1 || q.y > 2) return;
      const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z));
      for (let k = 1; k < n; k++) { const x = p.x + (q.x - p.x) * k / n, z = p.z + (q.z - p.z) * k / n; assert.ok(!road(x, z), `${a.floor} to ${b.floor} at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
    });
  }
});

test('in two minutes people board, get off and cross, nobody is hit, and the cars still get through', () => {
  const t = makeTraffic(), r = makeTrains(), c = makePlace(1000, r.all, t.buses, t.trams, t.walks, 700), dt = 1 / 15, was = new Map(t.all.map(a => [a, a.out])), boards = new Set(), seen = new Set();
  let boarded = 0, over = 0, through = 0;
  assert.ok(c.stops.length === 20 && c.stops.every(s => s.doors.length), `${c.stops.length} stops`);
  for (let i = 0; i < 120 / dt; i++) {
    t.step(dt, c.all);
    r.step(dt);
    c.step(dt);
    for (const a of t.all) { if (a.out && !was.get(a) && a.kind === 'car') through++; was.set(a, a.out); }
    for (const p of c.all) { if (p.state === 'board' && !boards.has(p)) { boards.add(p); boarded++; seen.add(p.goal.floor); } else if (p.state !== 'board') boards.delete(p); assert.ok(Number.isFinite(p.x + p.y + p.z)); }
    over += t.walks.reduce((s, w) => s + w.on, 0) * dt;
    if (i % 5) continue;
    for (const a of t.all) if (!a.out && !a.route.deep && a.kind !== 'bike' && a.v > 1) for (let u = 0.4; u < a.long; u += 1.2) {
      const k = 2 * Math.min(a.route.long, Math.max(0, Math.round(a.s - u))), x = a.route.spots[k], z = a.route.spots[k + 1];
      for (const p of c.all) if (p.state === 'walk' && p.seen > 0.5 && Math.abs(p.y) < 1.2) assert.ok(Math.hypot(p.x - x, p.z - z) > 0.9, `${a.kind} ${a.path} drives into someone at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    }
  }
  assert.ok(boarded > 100, `${boarded} boarded`);
  assert.ok([...seen].some(f => f.startsWith('p')) && ['square', 'standB', 'standC', 'east', 'bus'].filter(f => seen.has(f)).length > 2, [...seen].join());
  assert.ok(over > 200, `${over.toFixed(0)} seconds on crossings`);
  assert.ok(through > 12, `${through} cars got through`);
});

test('people wait on the platforms clear of the edge', () => {
  const r = makeTrains(), t = makeTraffic(), c = makePlace(900, r.all, t.buses, t.trams, t.walks, 700);
  for (const p of c.all) if (p.state === 'wait' && /^p\d/.test(p.goal.floor)) { const q = PLATFORMS[+p.goal.floor[1]]; assert.ok(p.z > q.back + 0.3 && p.z < q.front - 0.3, `${p.goal.floor}: ${p.z}`); }
});
