import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, hashWorld } from '../../../emmerich/src/sim/world.js';
import { heightAt, slopeDeg, stampCrater } from '../../../emmerich/src/sim/terrain.js';
import { FINE } from '../../../emmerich/src/sim/grid.js';
import { createRng } from '../../../emmerich/src/sim/rng.js';

const w = buildWorld('havoc-1');
const { skeleton: s, terrain: t } = w;

// Walks the river polyline and returns points every `step` metres.
function riverSamples(river, step) {
  const out = [];
  for (let i = 0; i < river.length - 1; i++) {
    const a = river[i], b = river[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    for (let d = 0; d < len; d += step) out.push({ x: a.x + (b.x - a.x) * d / len, z: a.z + (b.z - a.z) * d / len });
  }
  out.push(river[river.length - 1]);
  return out;
}

test('the south edge row is deep sea', () => {
  const iz = FINE.n - 1;
  for (let ix = 0; ix < FINE.n; ix++) assert.ok(t.h[FINE.idx(ix, iz)] <= -20, `ix ${ix}: ${t.h[FINE.idx(ix, iz)]}`);
});

test('the river bed falls toward the sea', () => {
  const pts = riverSamples(s.river, 8);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = heightAt(t, pts[i].x, pts[i].z), b = heightAt(t, pts[i + 1].x, pts[i + 1].z);
    assert.ok(b <= a + 0.05, `rise at sample ${i}: ${a.toFixed(3)} -> ${b.toFixed(3)}`);
  }
});

test('the estuary by the plateau is below sea level', () => {
  let best = null, bestD = Infinity;
  for (const p of s.river) {
    const d = Math.hypot(p.x - s.plateau.x, p.z - s.plateau.z);
    if (d < bestD) { bestD = d; best = p; }
  }
  assert.ok(heightAt(t, best.x, best.z) < -1);
});

test('the village plateau is nearly flat', () => {
  const r = createRng('plateau-probe');
  for (let i = 0; i < 20; i++) {
    const a = r.range(0, 2 * Math.PI), d = r.range(0, 0.8 * s.plateau.r);
    const x = s.plateau.x + d * Math.cos(a), z = s.plateau.z + d * Math.sin(a);
    assert.ok(slopeDeg(t, x, z) < 5, `slope at ${x.toFixed(0)}, ${z.toFixed(0)}: ${slopeDeg(t, x, z)}`);
  }
});

test('the volcano hill peaks between 140 and 180 m', () => {
  let max = -Infinity;
  for (let iz = 0; iz < FINE.n; iz++) {
    for (let ix = 0; ix < FINE.n; ix++) {
      if (Math.hypot(FINE.cx(ix) - s.volcano.x, FINE.cz(iz) - s.volcano.z) <= s.volcano.r) max = Math.max(max, t.h[FINE.idx(ix, iz)]);
    }
  }
  assert.ok(max >= 140 && max <= 180, `peak ${max}`);
});

test('land covers 70 to 82 percent of the slab', () => {
  let land = 0;
  for (const v of t.h) if (v > 0) land++;
  const f = land / t.h.length;
  assert.ok(f >= 0.7 && f <= 0.82, `land fraction ${f}`);
});

test('a crater keeps its volume in the rim', () => {
  const t2 = buildWorld('havoc-1').terrain;
  const sum = () => t2.h.reduce((a, v) => a + v, 0) * FINE.cell * FINE.cell;
  const before = sum();
  const rect = stampCrater(t2, 0, -200, 30, 6);
  // Bowl volume of depth * (1 - (d/r)^2) over a disc is pi r^2 depth / 2.
  const bowl = Math.PI * 30 * 30 * 6 / 2;
  assert.ok(rect && Math.abs(sum() - before) < 0.05 * bowl, `drift ${sum() - before}`);
  assert.ok(t2.dirty);
});

test('the terrain is deterministic per seed', () => {
  assert.equal(hashWorld(buildWorld('havoc-1')).parts.terrain, hashWorld(w).parts.terrain);
  assert.notEqual(hashWorld(buildWorld('havoc-2')).parts.terrain, hashWorld(w).parts.terrain);
});
