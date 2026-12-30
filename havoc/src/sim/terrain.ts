// Heightfield on the FINE grid (2 m). Sea level is y = 0.
import { FINE, HALF, bilinear, gradient } from './grid.ts';
import { createNoise } from './noise.ts';
import { fexp, fatan2, fcos, fsin } from './fmath.ts';
import type { Out, Rect } from './grid.ts';
import type { Skeleton } from './skeleton.ts';
import type { Rng } from './rng.ts';
import type { Noise } from './noise.ts';

export interface Terrain {
  h: Float32Array;
  // Heights before any damage.
  base: Float32Array;
  // Cells the view has not drawn yet.
  dirty: Rect | null;
  // Cells the fluid bed has not taken yet.
  bedDirty: Rect | null;
  // Counts height changes, so each view can tell when to look again.
  version: number;
}

const N = FINE.n;
const CELL = FINE.cell;
const RAD2DEG = 57.29577951308232;
const sq = (v: number) => v * v;
const CARVE_REACH = 150;
// Valley walls rise at about 19 degrees from the channel edge.
const BANK_SLOPE = 0.35;
// The bank foot rounds over this many metres; the lip blends over LIP metres of height.
const TOE = 12, LIP = 2.5;
// Channel half-widths: the stream, the estuary start, and the mouth.
const HALF_W = [5, 14, 18];

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// Seabed profile, metres: a shallow shelf and a long slope to the deep floor.
// The two curves overlap, so the bed has no flat step.
const SHELF = 200, SHELF_DEPTH = 14, SLOPE = [70, 430], DEEP = 85;
const seaDepth = (d: number) => -SHELF_DEPTH * smooth(-SHELF * 0.2, SHELF, d) - (DEEP - SHELF_DEPTH) * smooth(SLOPE[0], SLOPE[1], d);
// The sea reaches into the river mouth as a funnel.
// Points upstream where it starts, and its half-width at the coast, in metres.
const INLET = { points: 12, half: 46 };
// Metres over which the coast and the funnel shoreline blend.
const COAST_BLEND = 60;
// A small isle sits in the mouth: distance seaward of the mouth, and radius.
const ISLE = { out: 26, r: 22, top: 1.8 };

export function buildTerrain(skel: Skeleton, rng: Rng): Terrain {
  const h = new Float32Array(N * N);
  const nz = createNoise(rng.fork('terrain'));
  const { volcano: vo, ridge: rg, plateau: pl } = skel;
  const ca = fcos(rg.angle), sa = fsin(rg.angle);

  function land(x: number, z: number, dc: number) {
    const rise = 2 + 0.018 * Math.max(dc, 0);
    const [wx, wz] = nz.warp(x, z, 60, 1 / 400);
    const roll = 12 * nz.fbm(wx / 350, wz / 350, 4) * smooth(0, 200, dc);
    const hw = smooth(-250, -450, z);
    const hills = hw > 0 ? hw * 60 * (0.55 + 0.45 * nz.fbm(x / 480 + 11, z / 480 - 7, 5)) : 0;
    const ax = x - rg.x, az = z - rg.z;
    const along = ax * ca + az * sa, across = -ax * sa + az * ca;
    const ridge = rg.h * fexp(-(along * along) / (2 * 160 * 160) - (across * across) / (2 * 45 * 45));
    return Math.max(0.3, rise + roll + hills + ridge);
  }

  // The volcano amplitude tops the local land up to the target peak.
  const volAmp = vo.h - land(vo.x, vo.z, skel.coastZ(vo.x) - vo.z);
  const inletDist = inletField(skel);

  for (let ix = 0; ix < N; ix++) {
    const x = FINE.cx(ix);
    const cz = skel.coastZ(x);
    for (let iz = 0; iz < N; iz++) {
      const z = FINE.cz(iz);
      // Coast and river funnel blend into one rounded shoreline.
      const dc = smin(cz - z, inletDist(x, z), COAST_BLEND);
      let v;
      if (dc < 0) {
        // A shallow shelf for the harbour eases into deep water.
        const d = -dc;
        v = seaDepth(d);
      } else {
        v = land(x, z, dc);
        const dv = Math.sqrt(sq(x - vo.x) + sq(z - vo.z));
        const g = dv / (0.42 * vo.r);
        v += volAmp * fexp(-g * g);
        const dp = Math.sqrt(sq(x - pl.x) + sq(z - pl.z));
        v += (pl.h - v) * smooth(pl.r + 60, pl.r, dp);
        v *= smooth(0, 80, dc);
      }
      h[iz * N + ix] = v;
    }
  }

  carveRiver(h, skel);
  raiseIsle(h, skel, nz);
  return { h, base: h.slice(), dirty: null, bedDirty: null, version: 0 };
}

// Signed distance to the river funnel, as if its water were sea.
// Far from the mouth it returns a large value, so the coast alone rules.
function inletField(skel: Skeleton) {
  const { river } = skel, last = river.length - 1, p0 = last - INLET.points;
  const reach = INLET.half + 120;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let k = p0; k <= last; k++) {
    x0 = Math.min(x0, river[k].x); x1 = Math.max(x1, river[k].x);
    z0 = Math.min(z0, river[k].z); z1 = Math.max(z1, river[k].z);
  }
  return (x: number, z: number) => {
    if (x < x0 - reach || x > x1 + reach || z < z0 - reach || z > z1 + reach) return 1e9;
    let best = 1e9, bp = 0;
    for (let k = p0; k < last; k++) {
      const a = river[k], b = river[k + 1], ex = b.x - a.x, ez = b.z - a.z;
      const u = Math.min(1, Math.max(0, ((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez)));
      const dx = x - a.x - u * ex, dz = z - a.z - u * ez, d = Math.sqrt(dx * dx + dz * dz);
      if (d < best) { best = d; bp = k + u; }
    }
    if (best > reach) return 1e9;
    // The funnel opens toward the sea and fades in from upstream.
    const open = smooth(p0, last, bp);
    return best - INLET.half * open * open + 400 * (1 - smooth(p0, p0 + INLET.points / 2, bp));
  };
}

// Polynomial smooth minimum: rounds the crease where two fields meet.
function smin(a: number, b: number, k: number) {
  const t = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - t * t * k * 0.25;
}

// Raises a small sandy isle with a grassy top just off the mouth.
function raiseIsle(h: Float32Array, skel: Skeleton, nz: Noise) {
  const { river } = skel, m = river[river.length - 1], up = river[river.length - 4];
  const len = Math.sqrt(sq(m.x - up.x) + sq(m.z - up.z)) || 1;
  const cx = m.x + ((m.x - up.x) / len) * ISLE.out, cz = m.z + ((m.z - up.z) / len) * ISLE.out;
  skel.isle = { x: cx, z: cz, r: ISLE.r };
  const R = ISLE.r * 1.6;
  for (let iz = FINE.toIz(cz - R); iz <= FINE.toIz(cz + R); iz++) {
    for (let ix = FINE.toIx(cx - R); ix <= FINE.toIx(cx + R); ix++) {
      const x = FINE.cx(ix), z = FINE.cz(iz);
      // Noise bends the outline, so the isle is not a circle.
      const d = Math.sqrt(sq(x - cx) + sq(z - cz)) * (1 + 0.28 * nz.n2(x / 14, z / 14));
      const top = ISLE.top - (ISLE.top + 6) * smooth(ISLE.r * 0.25, R, d);
      const i = iz * N + ix;
      if (top > h[i]) h[i] = top;
    }
  }
}

// Rasterises the river polyline, then carves a monotone bed and V-shaped banks.
function carveRiver(h: Float32Array, skel: Skeleton) {
  const { river, estuaryStart } = skel;
  const bed = river.map((p) => bilinear(FINE, h, p.x, p.z) - 1.5);
  for (let i = 1; i < bed.length; i++) {
    if (i >= estuaryStart) bed[i] = -2.5;
    bed[i] = Math.min(bed[i], bed[i - 1]);
  }
  // A ramp into the estuary avoids a step in the bed.
  const r0 = Math.max(0, estuaryStart - 8);
  for (let i = r0; i < estuaryStart; i++) bed[i] = Math.min(bed[i], bed[r0] + (-2.5 - bed[r0]) * (i - r0) / 8);

  const dist = new Float32Array(N * N).fill(1e9);
  const param = new Float32Array(N * N);
  for (let s = 0; s < river.length - 1; s++) {
    const a = river[s], b = river[s + 1];
    const ex = b.x - a.x, ez = b.z - a.z, len2 = ex * ex + ez * ez;
    const x0 = FINE.toIx(Math.min(a.x, b.x) - CARVE_REACH), x1 = FINE.toIx(Math.max(a.x, b.x) + CARVE_REACH);
    const z0 = FINE.toIz(Math.min(a.z, b.z) - CARVE_REACH), z1 = FINE.toIz(Math.max(a.z, b.z) + CARVE_REACH);
    for (let iz = z0; iz <= z1; iz++) {
      for (let ix = x0; ix <= x1; ix++) {
        const px = FINE.cx(ix) - a.x, pz = FINE.cz(iz) - a.z;
        const u = Math.min(1, Math.max(0, (px * ex + pz * ez) / len2));
        const dx = px - u * ex, dz = pz - u * ez;
        const d = Math.sqrt(dx * dx + dz * dz);
        const i = iz * N + ix;
        if (d < dist[i]) { dist[i] = d; param[i] = s + u; }
      }
    }
  }

  const eS = skel.estuaryStart, last = river.length - 1;
  for (let i = 0; i < N * N; i++) {
    const d = dist[i];
    if (d > CARVE_REACH) continue;
    const p = param[i], s = Math.min(Math.floor(p), bed.length - 2), u = p - s;
    const b = bed[s] + (bed[s + 1] - bed[s]) * u;
    // The channel widens smoothly into a trumpet at the mouth.
    const half = HALF_W[0] + (HALF_W[1] - HALF_W[0]) * smooth(eS - 8, eS, p) + (HALF_W[2] - HALF_W[1]) * smooth(eS, last, p);
    const e = Math.max(0, d - half);
    const carved = b + BANK_SLOPE * (e < TOE ? (e * e) / (2 * TOE) : e - TOE / 2);
    // A smooth minimum rounds the lip where the bank meets the land.
    // The channel floor keeps a plain minimum, so the bed stays monotone.
    const h0 = h[i], gap = Math.abs(carved - h0);
    const lip = gap < LIP ? sq(LIP - gap) / (4 * LIP) : 0;
    h[i] = Math.min(carved, h0) - lip * smooth(0, 4, e);
  }
}

const union = (a: Rect | null, r: Rect) => (a
  ? { x0: Math.min(a.x0, r.x0), z0: Math.min(a.z0, r.z0), x1: Math.max(a.x1, r.x1), z1: Math.max(a.z1, r.z1) }
  : { ...r });

// The view and the fluid bed each clear their own rect.
function markDirty(t: Terrain, rect: Rect | null) {
  if (!rect) return rect;
  t.version++;
  t.dirty = union(t.dirty, rect);
  t.bedDirty = union(t.bedDirty, rect);
  return rect;
}

export const heightAt = (t: Terrain, x: number, z: number) => bilinear(FINE, t.h, x, z);

const g2 = new Float32Array(2);
export function normalAt(t: Terrain, x: number, z: number, out: Out) {
  gradient(FINE, t.h, x, z, g2);
  const nx = -g2[0], nz = -g2[1], len = Math.sqrt(nx * nx + 1 + nz * nz);
  out[0] = nx / len; out[1] = 1 / len; out[2] = nz / len;
  return out;
}

export function slopeDeg(t: Terrain, x: number, z: number) {
  gradient(FINE, t.h, x, z, g2);
  return fatan2(Math.sqrt(g2[0] * g2[0] + g2[1] * g2[1]), 1) * RAD2DEG;
}

// Visits cells within reach and returns their rect, or null.
function forDisc(x: number, z: number, reach: number, fn: (i: number, d: number) => void) {
  const x0 = FINE.toIx(x - reach), x1 = FINE.toIx(x + reach), z0 = FINE.toIz(z - reach), z1 = FINE.toIz(z + reach);
  let any = false;
  for (let iz = z0; iz <= z1; iz++) {
    for (let ix = x0; ix <= x1; ix++) {
      const dx = FINE.cx(ix) - x, dz = FINE.cz(iz) - z;
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d <= reach) { fn(iz * N + ix, d); any = true; }
    }
  }
  return any ? { x0, z0, x1, z1 } : null;
}

// The rim gets exactly the volume the bowl loses.
export function stampCrater(t: Terrain, x: number, z: number, r: number, depth: number, rim = true) {
  let bowl = 0;
  let weight = 0;
  const bump = (d: number) => (d > r && d < 1.6 * r ? fsin(Math.PI * (d - r) / (0.6 * r)) : 0);
  forDisc(x, z, 1.6 * r, (_i, d) => {
    if (d < r) bowl += depth * (1 - sq(d / r));
    else weight += bump(d);
  });
  const rimAmp = rim && weight > 0 ? bowl / weight : 0;
  return markDirty(t, forDisc(x, z, 1.6 * r, (i, d) => {
    if (d < r) t.h[i] -= depth * (1 - sq(d / r));
    else t.h[i] += rimAmp * bump(d);
  }));
}

export function raise(t: Terrain, x: number, z: number, r: number, dh: number) {
  return markDirty(t, forDisc(x, z, r, (i, d) => {
    const f = 1 - sq(d / r);
    t.h[i] += dh * f * f;
  }));
}
