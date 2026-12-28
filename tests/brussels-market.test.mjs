// Transit hub, Brussels: the Sunday market (transit/src/brussels/market.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { nearest, within } from '../transit/src/lines.ts';
import { FLOORS, WAYS } from '../transit/src/brussels/floors.ts';
import { POSTS } from '../transit/src/brussels/lamps.ts';
import { TREES } from '../transit/src/brussels/map.ts';
import { corners, FRONTS, LEGS, makeBuyers, SELLERS, STALLS } from '../transit/src/brussels/market.ts';
import { GATES } from '../transit/src/brussels/people.ts';

test('the stalls stand on the square, clear of each other, of the trunks and of the posts', () => {
  assert.ok(STALLS.length > 30, `${STALLS.length} stalls`);
  STALLS.forEach((s, i) => {
    for (const p of corners(s)) assert.ok(FLOORS.front.inside(...p), `off the square at ${p}`);
    for (const p of [...TREES.map(t => t.at), ...POSTS.map(p => [p.x, p.z])]) assert.ok(!within(p, corners(s, 0.05)), `a trunk or a post in a stall at ${p}`);
    for (const o of STALLS.slice(0, i)) for (const p of corners(o)) assert.ok(!within(p, corners(s)), `two stalls meet at ${p}`);
  });
  for (const kind of ['fruit', 'clothes', 'flowers', 'things']) assert.ok(STALLS.some(s => s.goods === kind), kind);
});

test('the ways over the square stay free, so nobody of any day walks through a stall', () => {
  const spots = [...GATES, { floor: 'front', x: -7.9, z: -20 }, { floor: 'mid', x: 20, z: 53 }, { floor: 'station', x: -45, z: 10 }, { floor: 'upperMetro', x: -20, z: 20 }, { floor: 'north', x: 20, z: -100 }];
  let legs = 0;
  for (const a of spots) for (const b of spots) {
    const way = a === b ? null : WAYS.route(a, b);
    for (let i = 1; way && i < way.length; i++) if (way[i].floor === 'front' && way[i - 1].floor === 'front' && way[i].climb === undefined && Math.max(way[i].x, way[i - 1].x) > 8) {
      legs++;
      for (let t = 0; t <= 1; t += 0.02) { const p = [way[i - 1].x + (way[i].x - way[i - 1].x) * t, way[i - 1].z + (way[i].z - way[i - 1].z) * t]; for (const s of STALLS) assert.ok(!within(p, corners(s, 0.7)), `a way runs into a stall at ${p}`); }
    }
  }
  assert.ok(legs > 20, `${legs} legs`);
  for (const s of STALLS) for (const c of corners(s)) for (const l of LEGS) assert.ok(nearest(l, c).d > 1, `${c}`);
});

test('the buyers go from counter to counter, and walk through no stall', () => {
  const B = makeBuyers(170), dt = 1 / 30, moved = new Set();
  assert.ok(B.all.length > 150 && FRONTS.length > 200);
  for (let i = 0; i < 30 * 180; i++) {
    const was = B.all.map(p => [p.x, p.z]);
    B.step(dt);
    B.all.forEach((p, k) => { const d = Math.hypot(p.x - was[k][0], p.z - was[k][1]); assert.ok(d < 0.08, `a jump of ${d} m`); if (d > 0) moved.add(k); });
    if (i % 15) continue;
    for (const p of B.all) for (const s of STALLS) assert.ok(!within([p.x, p.z], corners(s, 0.05)), `a buyer in a stall at ${p.x}, ${p.z}`);
  }
  assert.ok(moved.size > 0.95 * B.all.length, `${moved.size} walked`);
  for (const p of SELLERS) assert.ok(STALLS.some(s => within([p.x, p.z], corners(s))), 'a seller stands outside');
});
