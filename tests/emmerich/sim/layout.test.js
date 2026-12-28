import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, hashWorld } from '../../../emmerich/src/sim/world.js';
import { createRng } from '../../../emmerich/src/sim/rng.js';
import { slopeDeg, heightAt } from '../../../emmerich/src/sim/terrain.js';
import { depthAt } from '../../../emmerich/src/sim/water.js';
import { distToPolyline, obbOverlap, pointInPoly, segToPoly, insideObb, isConvex, DECOR, YARD_STYLES } from '../../../emmerich/src/sim/layout.js';
import { polysOverlap, cornersOf } from '../../../emmerich/src/sim/yards.js';

const COUNTS = { house: 56, shop: 4, church: 1, pub: 1, barn: 3, windmill: 1, lighthouse: 1 };

const seeds = ['havoc-1', ...Array.from({ length: 20 }, (_, i) => `seed-${createRng('seeds').fork(String(i)).u32()}`), '', '🐄✓', 'x'.repeat(1000)];

function onRoad(L, x, z, margin = 0) {
  return L.roads.some((r) => distToPolyline(r.pts, x, z) < r.w / 2 + margin);
}

function polyArea(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i].x * q.z - q.x * p[i].z; }
  return a / 2;
}

// Fields form a quilt: convex patches of many sizes, stitched edge to edge.
function checkQuilt(L, where) {
  const areas = L.fields.map((f) => Math.abs(polyArea(f.poly)));
  for (const [i, f] of L.fields.entries()) {
    assert.ok(areas[i] >= 900, `${where}: field ${f.id} is only ${areas[i].toFixed(0)} m2`);
    const n = f.poly.length, sign = Math.sign(polyArea(f.poly));
    for (let k = 0; k < n; k++) {
      const a = f.poly[k], b = f.poly[(k + 1) % n], c = f.poly[(k + 2) % n];
      const cross = (b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x);
      assert.ok(cross * sign >= -1e-6, `${where}: field ${f.id} is not convex`);
    }
  }
  const mean = areas.reduce((s, a) => s + a, 0) / areas.length;
  const cv = Math.sqrt(areas.reduce((s, a) => s + (a - mean) ** 2, 0) / areas.length) / mean;
  assert.ok(cv > 0.35, `${where}: field sizes too even (cv ${cv.toFixed(2)})`);
  const near = (f, g) => g.poly.some((p) => f.poly.some((a, k) => {
    const b = f.poly[(k + 1) % f.poly.length];
    return distToPolyline([a, b], p.x, p.z) < 5;
  }));
  const stitched = L.fields.filter((f) => L.fields.some((g) => g !== f && near(f, g))).length;
  assert.ok(stitched >= 0.65 * L.fields.length, `${where}: only ${stitched} of ${L.fields.length} fields touch a neighbour`);
}

// The upstream river is a ribbon, so the solver depth misses it.
function riverClear(river, x, z, margin) {
  for (let i = 0; i < river.length - 1; i++) {
    const a = river[i], b = river[i + 1];
    if (distToPolyline([a, b], x, z) < Math.max(a.w, b.w) / 2 + margin) return false;
  }
  return true;
}

// Back gardens: behind houses, clear of roads, plots, fields, water and each other.
// Frontage strips: plots run back from the road, share side lines and vary in depth.
function checkYards(w, where) {
  const L = w.layout;
  const houses = L.buildings.filter((b) => b.kind === 'house');
  assert.ok(L.yards.length >= 0.6 * houses.length, `${where}: ${L.yards.length} yards for ${houses.length} houses`);
  assert.ok(new Set(L.yards.map((y) => y.style)).size >= 3, `${where}: yard styles too alike`);
  const depths = L.yards.map((y) => y.depth);
  assert.ok(Math.max(...depths) >= 1.8 * Math.min(...depths), `${where}: plot depths too even`);
  let sharing = 0;
  for (const [i, y] of L.yards.entries()) {
    assert.ok(YARD_STYLES.includes(y.style), y.style);
    assert.ok(isConvex(y.poly), `${where}: yard ${i} is not convex`);
    const own = L.buildings[y.house];
    assert.ok(pointInPoly(y.poly, own.x, own.z), `${where}: yard ${i} misses its house`);
    for (const r of L.roads) for (let k = 0; k < r.pts.length - 1; k++) {
      assert.ok(segToPoly(r.pts[k], r.pts[k + 1], y.poly) >= r.w / 2 + 0.25, `${where}: yard ${i} touches road ${r.id}`);
    }
    for (const b of L.buildings) if (b !== own) assert.ok(!polysOverlap(cornersOf(b), y.poly, 0), `${where}: yard ${i} overlaps ${b.kind} ${b.id}`);
    for (const [j, o] of L.yards.entries()) if (j > i) assert.ok(!polysOverlap(y.poly, o.poly, -0.05), `${where}: yards ${i} and ${j} overlap`);
    if (L.yards.some((o) => o !== y && y.poly.some((p) => o.poly.some((q) => Math.abs(p.x - q.x) + Math.abs(p.z - q.z) < 0.1)))) sharing++;
    for (const f of L.fields) for (const p of y.poly) assert.ok(!pointInPoly(f.poly, p.x, p.z), `${where}: yard ${i} corner in field ${f.id}`);
    for (const p of y.poly) assert.ok(depthAt(w.fluid, p.x, p.z) <= 0.05, `${where}: yard ${i} in water`);
    for (const d of y.items) {
      assert.ok(DECOR.includes(d.kind), d.kind);
      assert.ok(pointInPoly(y.poly, d.x, d.z), `${where}: ${d.kind} outside yard ${i}`);
      assert.ok(!insideObb(own, d.x, d.z, 0.5), `${where}: ${d.kind} inside house ${own.id}`);
    }
  }
  assert.ok(sharing >= 0.3 * L.yards.length, `${where}: only ${sharing} of ${L.yards.length} plots share a side`);
  assert.ok(L.yards.reduce((n, y) => n + y.items.length, 0) >= L.yards.length, `${where}: yards are bare`);
  assert.ok(L.fences.length + L.yardHedges.length > 0, `${where}: no boundaries`);
}

function check(seed) {
  const w = buildWorld(seed);
  const L = w.layout;
  const where = `seed "${seed.slice(0, 20)}"`;
  const count = (k) => L.buildings.filter((b) => b.kind === k).length;
  for (const [k, n] of Object.entries(COUNTS)) assert.equal(count(k), n, `${where}: ${k} count`);
  assert.equal(L.market.stalls.length, 8, `${where}: stalls`);
  assert.equal(L.harbor.boats.length, 14, `${where}: boats`);
  assert.equal(L.harbor.piers.length, 3, `${where}: piers`);
  const town = L.buildings.filter((b) => b.kind === 'house' && b.town);
  assert.equal(town.length, 16, `${where}: seaside town houses`);
  assert.ok(L.fields.length >= 40 && L.fields.length <= 110, `${where}: ${L.fields.length} fields`);
  checkQuilt(L, where);
  checkYards(w, where);
  assert.ok(L.pastures.length >= 4, `${where}: pastures`);
  assert.ok(L.trees.length >= 200 && L.trees.length <= 400, `${where}: ${L.trees.length} trees`);

  const B = L.buildings;
  for (let i = 0; i < B.length; i++) {
    for (let j = i + 1; j < B.length; j++) assert.ok(!obbOverlap(B[i], B[j], 1), `${where}: ${B[i].kind} ${i} overlaps ${B[j].kind} ${j}`);
    assert.ok(slopeDeg(w.terrain, B[i].x, B[i].z) < 8, `${where}: ${B[i].kind} ${i} slope ${slopeDeg(w.terrain, B[i].x, B[i].z)}`);
    if (B[i].kind === 'house') {
      const d = Math.min(...L.roads.map((r) => distToPolyline(r.pts, B[i].x, B[i].z)));
      assert.ok(d <= 60, `${where}: house ${i} is ${d} m from a road`);
    }
  }

  // Roads meet only at shared vertices, so the graph can turn at every junction.
  const segs = L.roads.flatMap((r) => r.pts.slice(1).map((q, i) => [r.pts[i], q]));
  const o = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  let crossings = 0;
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const [a, b] = segs[i], [c, d] = segs[j];
    if (o(a, b, c) * o(a, b, d) < -1e-6 && o(c, d, a) * o(c, d, b) < -1e-6) crossings++;
  }
  assert.equal(crossings, 0, `${where}: ${crossings} road crossings without a junction`);

  // Every road node reaches every other.
  const { nodes, edges } = L.roadGraph;
  const adj = nodes.map(() => []);
  for (const e of edges) { adj[e.a].push(e.b); adj[e.b].push(e.a); }
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length) for (const n of adj[queue.pop()]) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  assert.equal(seen.size, nodes.length, `${where}: road graph connected`);

  // Exact: no road segment comes within half its width of a field, and no vertex lies inside.
  for (const f of L.fields) {
    for (const r of L.roads) {
      for (let i = 0; i < r.pts.length - 1; i++) {
        const p = r.pts[i], q = r.pts[i + 1];
        assert.ok(!pointInPoly(f.poly, p.x, p.z), `${where}: road ${r.id} vertex inside field ${f.id}`);
        assert.ok(segToPoly(p, q, f.poly) >= r.w / 2, `${where}: road ${r.id} enters field ${f.id}`);
      }
    }
  }
  for (const f of L.fields) {
    const xs = f.poly.map((p) => p.x), zs = f.poly.map((p) => p.z);
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 6) {
      for (let z = Math.min(...zs); z <= Math.max(...zs); z += 6) {
        if (!pointInPoly(f.poly, x, z)) continue;
        assert.ok(!onRoad(L, x, z), `${where}: field ${f.id} covers a road at ${x}, ${z}`);
        assert.ok(depthAt(w.fluid, x, z) <= 0.1, `${where}: field ${f.id} covers water at ${x}, ${z}`);
        assert.ok(riverClear(w.skeleton.river, x, z, 3), `${where}: field ${f.id} covers the river at ${x}, ${z}`);
        assert.ok(!B.some((b) => obbOverlap(b, { x, z, w: 0.1, d: 0.1, yaw: 0 }, 0)), `${where}: field ${f.id} covers a building`);
      }
    }
  }

  for (const t of L.trees) {
    assert.ok(!onRoad(L, t.x, t.z), `${where}: tree on road`);
    assert.ok(depthAt(w.fluid, t.x, t.z) <= 0.05 && heightAt(w.terrain, t.x, t.z) > 0.2, `${where}: tree in water`);
    assert.ok(!B.some((b) => obbOverlap(b, { x: t.x, z: t.z, w: 2, d: 2, yaw: 0 }, 1)), `${where}: tree on a plot`);
  }
  for (const b of L.harbor.boats) assert.ok(depthAt(w.fluid, b.x, b.z) > 1.5, `${where}: boat in shallow water`);

  for (const k of ['church', 'pub']) {
    const b = B.find((x) => x.kind === k);
    assert.ok(Math.hypot(b.x - L.market.x, b.z - L.market.z) <= 80, `${where}: ${k} far from the square`);
  }
  return w;
}

test('havoc-1 meets every layout rule', () => { check('havoc-1'); });

test('20 seeds and three odd seeds meet every layout rule', () => {
  for (const s of seeds.slice(1)) check(s);
});

test('layout is deterministic and part of the world hash', () => {
  const a = hashWorld(buildWorld('havoc-1')).parts.layout;
  assert.ok(Number.isInteger(a));
  assert.equal(hashWorld(buildWorld('havoc-1')).parts.layout, a);
  assert.notEqual(hashWorld(buildWorld('havoc-2')).parts.layout, a);
});

test('named points exist', () => {
  const p = buildWorld('havoc-1').layout.points;
  for (const k of ['plateau', 'square', 'pasture', 'coast', 'harbor']) assert.ok(Number.isFinite(p[k].x) && Number.isFinite(p[k].z), k);
});
