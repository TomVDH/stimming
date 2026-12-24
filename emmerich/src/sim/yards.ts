// Frontage plots: each house owns a strip from its road back, with a garden behind the house.
// Neighbours split the frontage at the midpoint, so plots share side lines.
import { fsin, fcos } from './fmath.ts';
import { heightAt, slopeDeg } from './terrain.ts';
import { depthAt } from './water.ts';
import { HALF } from './grid.ts';
import { segToPoly, pointInPoly, distToSegment, isConvex, insideObb } from './layout.ts';
import type { Point } from './grid.ts';
import type { Building, LayoutPlan, Line, Obb } from './layout.ts';
import type { Rng } from './rng.ts';
import type { Terrain } from './terrain.ts';
import type { Fluid } from './water.ts';

export interface YardItem extends Point {
  kind: string;
  yaw: number;
  s: number;
  tone: number;
}

export interface Yard {
  id: number;
  // The id of the house that owns the plot.
  house: number;
  style: string;
  edge: string;
  // Front left, front right, back right, back left.
  poly: Point[];
  depth: number;
  width: number;
  items: YardItem[];
}

export interface YardPlan {
  yards: Yard[];
  fences: Line[];
  hedges: Line[];
  walls: Line[];
}

type Weights = [string, number][];
// A point on a road, with its left normal.
interface TrackPoint extends Point { nx: number; nz: number }
// A house on its road: arc position, side, distance and road index.
interface Frontage { b: Building; s: number; side: number; dc: number; ri: number }

export const YARD_STYLES = ['lawn', 'veg', 'flowers', 'gravel', 'wild'];
export const DECOR = ['shed', 'greenhouse', 'bench', 'birdbath', 'gnome', 'trampoline', 'washline', 'picnic', 'compost', 'butt', 'bins', 'flowers', 'pots', 'beehive', 'logs'];

// Decor that suits each garden style, with pick weights.
const STYLE_DECOR: Record<string, Weights> = {
  lawn: [['bench', 3], ['birdbath', 2], ['gnome', 2], ['trampoline', 1], ['washline', 3], ['picnic', 2], ['shed', 2]],
  veg: [['shed', 3], ['greenhouse', 3], ['compost', 3], ['butt', 2], ['logs', 1]],
  flowers: [['flowers', 6], ['bench', 2], ['birdbath', 2], ['gnome', 2], ['pots', 2]],
  gravel: [['pots', 3], ['bins', 3], ['butt', 2], ['shed', 2], ['bench', 1]],
  wild: [['beehive', 3], ['logs', 3], ['compost', 2], ['flowers', 2]],
};
// Footprint diameter of each decor kind, in metres.
const SIZE: Record<string, number> = { shed: 2.8, greenhouse: 3.2, bench: 1.7, birdbath: 0.9, gnome: 0.5, trampoline: 3.2, washline: 4.2, picnic: 2.2, compost: 1.3, butt: 0.9, bins: 1.3, flowers: 1.4, pots: 1.1, beehive: 0.9, logs: 1.5 };
// Garden length behind the house, in metres, by depth class.
const DEPTH: Record<string, [number, number]> = { short: [4, 8], medium: [10, 18], long: [20, 34] };

function pick(rng: Rng, table: Weights) {
  const total = table.reduce((s, [, w]) => s + w, 0);
  let u = rng.float() * total;
  for (const [k, w] of table) { if (u < w) return k; u -= w; }
  return table[table.length - 1][0];
}

const axes = (r: Obb) => [[fcos(r.yaw), -fsin(r.yaw)], [fsin(r.yaw), fcos(r.yaw)]];
export const cornersOf = (o: Obb): Point[] => {
  const [[ux, uz], [vx, vz]] = axes(o);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: o.x + ux * a * o.w / 2 + vx * b * o.d / 2, z: o.z + uz * a * o.w / 2 + vz * b * o.d / 2 }));
};
const len = (dx: number, dz: number) => Math.sqrt(dx * dx + dz * dz);

// Separating-axis test for convex polygons; margin is the gap they must keep.
// A small negative margin lets polygons share an edge.
export function polysOverlap(a: Point[], b: Point[], margin = 0) {
  for (const P of [a, b]) {
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length];
      const l = len(q.x - p.x, q.z - p.z) || 1, nx = -(q.z - p.z) / l, nz = (q.x - p.x) / l;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const v of a) { const d = v.x * nx + v.z * nz; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
      for (const v of b) { const d = v.x * nx + v.z * nz; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
      if (a1 + margin <= b0 || b1 + margin <= a0) return false;
    }
  }
  return true;
}

// Arc-length view of a road polyline.
function track(pts: Point[]) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + len(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const total = cum[cum.length - 1];
  return {
    total,
    // Nearest arc position, distance and side for a point.
    project(x: number, z: number) {
      let best = { d: Infinity, s: 0, side: 1 };
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
        const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / l2));
        const px = a.x + dx * t, pz = a.z + dz * t, d = len(x - px, z - pz);
        if (d < best.d) best = { d, s: cum[i] + t * (cum[i + 1] - cum[i]), side: dx * (z - pz) - dz * (x - px) >= 0 ? 1 : -1 };
      }
      return best;
    },
    // Point and left normal at arc position s.
    at(s: number) {
      const c = Math.min(total, Math.max(0, s));
      let i = 0;
      while (i < pts.length - 2 && cum[i + 1] < c) i++;
      const a = pts[i], b = pts[i + 1], l = cum[i + 1] - cum[i] || 1, t = (c - cum[i]) / l;
      const dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: -dz, nz: dx };
    },
  };
}

// Point at (u along the frontage, v back from the road) inside quad A B C D.
export function bilerp(q: Point[], u: number, v: number) {
  const [A, B, C, D] = q;
  const fx = A.x + (B.x - A.x) * u, fz = A.z + (B.z - A.z) * u;
  const bx = D.x + (C.x - D.x) * u, bz = D.z + (C.z - D.z) * u;
  return { x: fx + (bx - fx) * v, z: fz + (bz - fz) * v };
}

export function planYards(plan: LayoutPlan, terrain: Terrain, fluid: Fluid, rng: Rng): YardPlan {
  const yr = rng.fork('yards');
  const { roads, buildings } = plan;
  const tracks = roads.map((r) => track(r.pts));
  const yards: Yard[] = [], fences: Line[] = [], hedges: Line[] = [], walls: Line[] = [];

  // Each house joins the road and side it fronts.
  const groups = new Map<number, Frontage[]>();
  for (const b of buildings) {
    if (b.kind !== 'house') continue;
    let best = { ...tracks[0].project(b.x, b.z), ri: 0 };
    tracks.forEach((T, ri) => { const p = T.project(b.x, b.z); if (p.d < best.d) best = { ...p, ri }; });
    const key = best.ri * 2 + (best.side > 0 ? 1 : 0);
    const group = groups.get(key) ?? [];
    groups.set(key, group);
    group.push({ b, s: best.s, side: best.side, dc: best.d, ri: best.ri });
  }

  const fits = (q: Point[], own: Building) => {
    if (!isConvex(q) || q.some((p) => Math.abs(p.x) > HALF - 6 || Math.abs(p.z) > HALF - 6)) return false;
    // Road ends clamp the frontage, which can slide a plot off its house.
    if (!pointInPoly(q, own.x, own.z)) return false;
    if (plan.green && polysOverlap(cornersOf(plan.green), q, 0.5)) return false;
    for (const r of roads) for (let k = 0; k < r.pts.length - 1; k++) if (segToPoly(r.pts[k], r.pts[k + 1], q) < r.w / 2 + 0.3) return false;
    if (buildings.some((b) => b !== own && polysOverlap(cornersOf(b), q, 0.3))) return false;
    if (yards.some((y) => polysOverlap(y.poly, q, -0.05))) return false;
    // The samples include the corners, so no corner sits in water.
    for (let u = 0; u < 1.01; u += 0.25) {
      for (let v = 0; v < 1.01; v += 0.25) {
        const p = bilerp(q, u, v);
        if (depthAt(fluid, p.x, p.z) > 0.02 || heightAt(terrain, p.x, p.z) < 0.4 || slopeDeg(terrain, p.x, p.z) > 16) return false;
      }
    }
    return true;
  };

  for (const [, group] of [...groups].sort((a, b) => a[0] - b[0])) {
    const list = group.sort((a, b) => a.s - b.s);
    const T = tracks[list[0].ri], f0 = roads[list[0].ri].w / 2 + 0.6, side = list[0].side;
    const quad = (sL: number, sR: number, depth: number) => {
      const L = T.at(sL), R = T.at(sR);
      const o = (P: TrackPoint, d: number) => ({ x: P.x + side * P.nx * d, z: P.z + side * P.nz * d });
      return [o(L, f0), o(R, f0), o(R, f0 + depth), o(L, f0 + depth)];
    };
    const made = list.map((h, k) => {
      const half = h.b.w / 2;
      // Neighbours split the frontage halfway, so their side lines meet.
      let sL = h.s - half - yr.range(1.5, 4), sR = h.s + half + yr.range(1.5, 4);
      // Close neighbours always meet at the midpoint; far ones keep a gap.
      const prev = list[k - 1], next = list[k + 1];
      if (prev && h.s - prev.s < half + prev.b.w / 2 + 12) sL = (prev.s + h.s) / 2;
      else if (prev) sL = Math.max(sL, (prev.s + h.s) / 2);
      if (next && next.s - h.s < half + next.b.w / 2 + 12) sR = (h.s + next.s) / 2;
      else if (next) sR = Math.min(sR, (h.s + next.s) / 2);
      const style = pick(yr, [['lawn', 4], ['veg', 2], ['flowers', 2], ['gravel', 1], ['wild', 1]]);
      const edge = pick(yr, [['hedge', 4], ['fence', 4], ['wall', 2]]);
      const [g0, g1] = DEPTH[pick(yr, [['short', 3], ['medium', 4], ['long', 3]])];
      const houseBack = h.dc + h.b.d / 2 - f0;
      // Plots that would hit something shrink in 3 m steps, then narrow to the house.
      const want = houseBack + yr.range(g0, g1);
      for (const [a, b] of [[sL, sR], [h.s - half - 0.8, h.s + half + 0.8]]) {
        for (let depth = want; depth >= houseBack + 1.5; depth -= 3) {
          const q = quad(a, b, depth);
          if (!fits(q, h.b)) continue;
          const y: Yard = { id: yards.length, house: h.b.id, style, edge, poly: q, depth, width: b - a, items: [] };
          placeDecor(y, h, houseBack, yr);
          yards.push(y);
          return y;
        }
      }
      return null;
    });

    // Boundaries: a back line each, and one line per side; a shared side runs to the deeper plot.
    const near = (p: Point, q: Point) => Math.abs(p.x - q.x) + Math.abs(p.z - q.z) < 0.05;
    const add = (y: Yard, p: Point, q: Point) => (y.edge === 'hedge' ? hedges : y.edge === 'wall' ? walls : fences).push({ ax: p.x, az: p.z, bx: q.x, bz: q.z });
    made.forEach((y, k) => {
      if (!y) return;
      const [A, B, C, D] = y.poly;
      add(y, D, C);
      const prev = made[k - 1];
      if (prev && near(prev.poly[1], A)) {
        const deep = prev.depth > y.depth ? prev : y;
        add(deep, A, deep === y ? D : prev.poly[2]);
      } else add(y, A, D);
      const next = made[k + 1];
      if (!(next && near(next.poly[0], B))) add(y, B, C);
    });
  }
  return { yards, fences, hedges, walls };
}

// Decor sits behind the house, clear of the boundary and of each other.
function placeDecor(y: Yard, h: Frontage, houseBack: number, yr: Rng) {
  const vHouse = (houseBack + 0.8) / y.depth;
  const want = yr.int(2, 6);
  for (let n = 0; n < want; n++) {
    const kind = pick(yr, STYLE_DECOR[y.style]);
    const s = SIZE[kind], mu = (s / 2 + 0.6) / y.width, mv = (s / 2 + 0.6) / y.depth;
    for (let tries = 0; tries < 8; tries++) {
      const u = yr.range(mu, 1 - mu), v = yr.range(vHouse + mv, 1 - mv);
      // Too small a garden leaves an empty range; nothing goes in.
      if (mu >= 0.5 || vHouse + mv >= 1 - mv) break;
      const p = bilerp(y.poly, u, v);
      // A skewed plot can still put a back-garden point under the house.
      if (insideObb(h.b, p.x, p.z, s / 2 + 0.5)) continue;
      if (y.items.some((o) => len(o.x - p.x, o.z - p.z) < (s + SIZE[o.kind]) / 2 + 0.3)) continue;
      const square = kind === 'washline' || kind === 'bench' || kind === 'shed' || kind === 'greenhouse';
      const turn = square ? (yr.float() < 0.5 ? 0 : Math.PI / 2) : yr.range(0, Math.PI * 2);
      y.items.push({ kind, x: p.x, z: p.z, yaw: h.b.yaw + turn, s: yr.range(0.9, 1.1), tone: yr.float() });
      break;
    }
  }
}

export function inYard(yards: Yard[], x: number, z: number, m = 0) {
  return yards.some((y) => pointInPoly(y.poly, x, z) || (m > 0 && y.poly.some((p, i) => {
    const q = y.poly[(i + 1) % 4];
    return distToSegment(p.x, p.z, q.x, q.z, x, z) < m;
  })));
}
