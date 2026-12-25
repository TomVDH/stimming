// The close-up body of the compact sedan of 2000. Units are metres.
// Its numbers come from the measured sheet: docs/plans/compact-sedan.mjs.
// x runs forward, y up, z to the car's right. The code builds the right half, then its mirror.
import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Path, Shape, SphereGeometry, TorusGeometry, CylinderGeometry, BoxGeometry, Vector2 } from 'three';
import { through } from './carbody.js';

type P = readonly number[];
/** What a face is made of: one of the car's materials, or a colour of its own. */
export type Coat = 'paint' | 'dark' | 'glass' | 'chrome' | 'tail' | 'plate' | 'tyre' | number;
interface V { p: number[]; n: number[]; u: number[] }
interface Tri { v: [V, V, V]; m: Coat; g: number }

const SILVER = 0xc3c8cb, PALE = 0xe9eded, GREY = 0x9aa3a6, AMBER = 0xd9811c, ORANGE = 0xc9530e, CLEAR = 0xc4cbcb, SEAT = 0x5d5a53, LINING = 0x8c887d;

const add = (a: P, b: P, s = 1) => a.map((v, i) => v + b[i] * s);
const mix = (a: P, b: P, t: number) => a.map((v, i) => v + (b[i] - v) * t);
const cross = (a: P, b: P) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: P) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A smooth line through points, n parts for each step. null starts a corner. */
function trace(points: (P | null)[], n = 4): number[][] {
  const runs: P[][] = [[]], out: number[][] = [];
  for (const p of points) if (p) runs[runs.length - 1].push(p); else runs.push([]);
  for (const r of runs.filter(q => q.length)) r.forEach((q, i) => {
    if (!i) { const last = out[out.length - 1]; if (!last || Math.hypot(last[0] - q[0], last[1] - q[1]) > 1e-6) out.push([...q]); return; }
    const a = r[Math.max(0, i - 2)], b = r[i - 1], e = r[Math.min(r.length - 1, i + 1)], m = r.length === 2 ? 1 : n;
    for (let j = 1; j <= m; j++) {
      const t = j / m, s = 1 - t;
      out.push(q.map((v, k) => s ** 3 * b[k] + 3 * s * s * t * (b[k] + (v - a[k]) / 6) + 3 * s * t * t * (v - (e[k] - b[k]) / 6) + t ** 3 * v));
    }
  });
  const [f, l] = [out[0], out[out.length - 1]];
  if (out.length > 2 && Math.hypot(f[0] - l[0], f[1] - l[1]) < 1e-6) out.pop();
  return out;
}

// The outline from above at its widest height: from the middle of the nose, along the right side, to the middle of the tail.
const PLAN = trace([[2.182, 0], [2.172, 0.2], [2.148, 0.36], [2.103, 0.5], [2.038, 0.62], [1.95, 0.718], [1.84, 0.785], [1.7, 0.826], [1.55, 0.842], [1.3, 0.8475], [0.6, 0.8475], [0, 0.8475], [-0.6, 0.8475], [-1.3, 0.8475], [-1.6, 0.845], [-1.85, 0.832], [-2.02, 0.804], [-2.14, 0.752], [-2.212, 0.675], [-2.256, 0.56], [-2.285, 0.38], [-2.3, 0.18], [-2.305, 0]], 8);
const LENGTHS = PLAN.reduce<number[]>((o, p, i) => { o.push(i ? o[i - 1] + Math.hypot(p[0] - PLAN[i - 1][0], p[1] - PLAN[i - 1][1]) : 0); return o; }, []);
const TOTAL = LENGTHS[LENGTHS.length - 1];
/** The outline at a length s from the nose: x, z and the way out. */
function plan(s: number) {
  const i = Math.min(PLAN.length - 2, Math.max(0, LENGTHS.findIndex(l => l > s) - 1)), k = s >= TOTAL ? PLAN.length - 2 : i;
  const a = PLAN[k], b = PLAN[k + 1], t = (s - LENGTHS[k]) / (LENGTHS[k + 1] - LENGTHS[k]);
  const way = (j: number) => { const p = PLAN[Math.max(0, j - 1)], q = PLAN[Math.min(PLAN.length - 1, j + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return j === 0 ? [1, 0] : j === PLAN.length - 1 ? [-1, 0] : [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; };
  const n = mix(way(k), way(k + 1), t), l = Math.hypot(n[0], n[1]);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, nx: n[0] / l, nz: n[1] / l };
}
// How far the wall stands in from the outline at a height, on the nose, on the side and on the tail.
const NOSE = through([[0.2, 0.12], [0.235, 0.105], [0.265, 0.096], [0.31, 0.05], [0.39, 0.011], [0.46, 0], [0.52, 0.007], [0.55, 0.036], [0.568, 0.1], [0.585, 0.112], [0.63, 0.11], [0.69, 0.121], [0.72, 0.145], [0.77, 0.19]]);
const SIDE = through([[0.2, 0.047], [0.235, 0.034], [0.29, 0.021], [0.38, 0.0045], [0.5, 0], [0.66, 0.0005], [0.735, 0.0055], [0.785, 0.0145], [0.85, 0.018]]);
const TAIL = through([[0.26, 0.135], [0.287, 0.12], [0.31, 0.095], [0.35, 0.045], [0.42, 0.01], [0.5, 0], [0.575, 0.005], [0.612, 0.022], [0.632, 0.09], [0.645, 0.1], [0.72, 0.104], [0.8, 0.104], [0.93, 0.114], [0.985, 0.128], [1.005, 0.145], [1.03, 0.2]]);
const CREASE = through([[2.1, 0.683], [1.9, 0.7], [1.75, 0.728], [1.6, 0.742], [1.4, 0.757], [1, 0.775], [0.5, 0.79], [0.1, 0.803], [-0.3, 0.82], [-0.8, 0.832], [-1.2, 0.84], [-1.98, 0.842], [-2.3, 0.842]]);
const TOP = through([[2.045, 0.712], [1.98, 0.744], [1.8, 0.792], [1.5, 0.84], [1.18, 0.876], [0.95, 0.893], [0.72, 0.89], [-0.3, 0.916], [-1.22, 0.931], [-1.4, 0.968], [-1.6, 1.014], [-1.8, 1.031], [-2, 1.031], [-2.1, 1.02], [-2.165, 1.003]]);
const SHOULDER = through([[2.1, 0.09], [1.8, 0.078], [0.9, 0.073], [-1.2, 0.075], [-1.6, 0.105], [-2.2, 0.125]]);
// The rows of the wall, from the lower edge to the shoulder: heights on the nose and on the tail.
const NOSE_ROWS = [0.235, 0.265, 0.31, 0.36, 0.43, 0.52, 0.55, 0.568, 0.6, 0.64, 0.683], TAIL_ROWS = [0.287, 0.31, 0.35, 0.4, 0.47, 0.575, 0.612, 0.634, 0.68, 0.75, 0.842];
const RISE = [0.4, 0.7, 0.9, 1];
const ARCH = { r: 0.352, y: 0.298, x: 1.31 };
/** The wall at a length s and a row j. */
function wallAt(s: number, j: number) {
  const { x, z, nx, nz } = plan(s), f = step(0.12, 0.8, nx), r = step(0.12, 0.8, -nx), e = 1 - f - r, crease = CREASE(x), line = x > 0 ? 0.584 : 0.61;
  const side = [Math.abs(x) > 1.6 ? 0.24 : 0.2, 0.275, 0.33, 0.4, 0.49, 0.528, line - 0.012, line, 0.66, crease - 0.05, crease];
  let y: number, d: number;
  if (j <= 10) {
    y = f * NOSE_ROWS[j] + r * TAIL_ROWS[j] + e * side[j];
    d = f * NOSE(NOSE_ROWS[j]) + r * TAIL(TAIL_ROWS[j]) + e * SIDE(side[j]);
  } else {
    // Over the crease the wall turns in to the shoulder.
    const t = RISE[j - 11], low = f * NOSE_ROWS[10] + r * TAIL_ROWS[10] + e * crease, probe = x - nx * (f * 0.14 + r * 0.14), top = TOP(probe);
    y = low + (top - low) * t;
    d = f * NOSE(y) + r * TAIL(y) + e * (SIDE(crease) + (SHOULDER(x) - SIDE(crease)) * (0.25 * t + 0.75 * t ** 3));
  }
  // The wheel arches flare.
  for (const a of [ARCH.x, -ARCH.x]) { const q = Math.hypot(x - a, y - ARCH.y); d -= e * 0.013 * Math.exp(-(((q - 0.365) / 0.05) ** 2)) * step(0.3, 0.45, y); }
  return [x - nx * d, y, Math.max(0, z - nz * d)];
}
const ROWS = 14;

/** Builds a car's near parts. Each entry is a coat and its triangles, not indexed. The wheels are apart. */
export function compactBody(): [Coat, BufferGeometry][] {
  let tris: Tri[] = [];
  const quad = (a: V, b: V, c: V, d: V, m: Coat, g: number) => { tris.push({ v: [a, b, c], m, g }, { v: [a, c, d], m, g }); };
  const vert = (p: number[], u: number[] = [0, 0]): V => ({ p, n: [0, 0, 0], u });
  /** A net of points as faces. The faces look out when rows run up and columns run from nose to tail. */
  const net = (rows: V[][], m: Coat, g: number) => { for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[i].length - 1; j++) quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1], m, g); };
  /** How far along a line each of its points stands, 0 to 1. */
  const shares = (l: number[][]) => { const o = l.reduce<number[]>((q, p, i) => { q.push(i ? q[i - 1] + Math.hypot(...p.map((v, k) => v - l[i - 1][k])) : 0); return q; }, []); return o.map(v => v / o[o.length - 1]); };
  /** A patch between four edges: a and c run the same way, b and d join their ends. side: the edge that sets the spacing. */
  const patch = (a: number[][], c: number[][], b: number[][], d: number[][], side: number[][], lift: (u: number, v: number) => number = () => 0, us = shares(side), vs = shares(a)) => Array.from({ length: b.length }, (_, i) => Array.from({ length: a.length }, (_, j) => {
    const u = us[i], v = vs[j], p = mix(a[j], c[j], u).map((q, k) => q + (d[i][k] + (b[i][k] - d[i][k]) * v) - ((a[0][k] * (1 - v) + a[a.length - 1][k] * v) * (1 - u) + (c[0][k] * (1 - v) + c[c.length - 1][k] * v) * u));
    p[1] += lift(u, v);
    return vert(p);
  }));

  /** Evens out a patch near one corner, where its rows would fold. */
  const relax = (g: V[][], ci: number, cj: number) => { for (let k = 0; k < 14; k++) for (let i = 1; i < g.length - 1; i++) for (let j = 1; j < g[0].length - 1; j++) { const w = 0.6 * Math.max(0, 1 - Math.hypot(i - ci, j - cj) / 7); if (w > 0) g[i][j].p = mix(g[i][j].p, mix(mix(g[i - 1][j].p, g[i + 1][j].p, 0.5), mix(g[i][j - 1].p, g[i][j + 1].p, 0.5), 0.5), w); } };

  // The wall. Its columns stand close together at the corners and at the arches.
  const at: number[] = [];
  const sOf = (x: number) => { const i = PLAN.findIndex(p => p[0] <= x); return LENGTHS[i - 1] + (LENGTHS[i] - LENGTHS[i - 1]) * (PLAN[i - 1][0] - x) / (PLAN[i - 1][0] - PLAN[i][0]); };
  const COLS = 9, corner = sOf(1.95), tail = sOf(-2.14);
  for (let i = 0; i < COLS; i++) at.push(corner * i / COLS);
  const sides = [1.95, 1.89, 1.82, 1.74, 1.67, 1.6, 1.53, 1.45, 1.36, 1.27, 1.18, 1.1, 1.02, 0.95, 0.8, 0.55, 0.28, 0, -0.3, -0.6, -0.85, -0.96, -1.03, -1.11, -1.18, -1.25, -1.35, -1.45, -1.53, -1.6, -1.67, -1.75, -1.85, -1.94, -2.02, -2.09, -2.14];
  sides.forEach(x => at.push(sOf(x)));
  for (let i = 1; i <= COLS; i++) at.push(tail + (TOTAL - tail) * i / COLS);
  const wall = at.map(s => Array.from({ length: ROWS + 1 }, (_, j) => { const p = wallAt(s, j); return vert(p, [s, p[1]]); }));
  net(wall, 'paint', 0);
  const rim = wall.map(c => c[ROWS].p), I = (x: number) => COLS + sides.indexOf(x), cowlAt = I(0.8), beltEnd = I(-1.25), rearCorner = I(-2.14);

  // The glasshouse stands on a loop: the cowl, the belt, and the foot of the rear window.
  const even = (points: number[][], n: number) => { const l = points.reduce<number[]>((o, p, i) => { o.push(i ? o[i - 1] + Math.hypot(...p.map((v, k) => v - points[i - 1][k])) : 0); return o; }, []), all = l[l.length - 1]; return Array.from({ length: n + 1 }, (_, i) => { const s = all * i / n, k = Math.max(1, l.findIndex(v => v >= s - 1e-9)); return mix(points[k - 1], points[k], (s - l[k - 1]) / (l[k] - l[k - 1])); }); };
  const cowl = even([...trace([[0.99, 0.914, 0], [0.975, 0.913, 0.25], [0.93, 0.909, 0.48], [0.865, 0.901, 0.66]], 4), rim[cowlAt]], COLS);
  const foot = even(trace([rim[beltEnd].map((v, k) => (k === 2 ? 0.75 : v)), [-1.4, 0.977, 0.738], [-1.55, 1.026, 0.7], [-1.67, 1.047, 0.6], [-1.76, 1.052, 0.4], [-1.815, 1.054, 0.18], [-1.825, 1.054, 0]], 4), COLS);
  const belt = Array.from({ length: beltEnd - cowlAt + 1 }, (_, i) => { const p = rim[cowlAt + i]; return [p[0], p[1], i === 0 ? p[2] : 0.75]; });
  // The bonnet and the boot lid. Two soft folds run along the bonnet.
  const mid = (list: number[][], side: number[][]) => { const f = through(list.map(p => [p[0], p[1]])), a = list[0][0], b = list[list.length - 1][0]; return shares(side).map(t => { const x = a + (b - a) * t; return [x, f(x), 0]; }); };
  const bonnetSide = rim.slice(COLS, cowlAt + 1), nose = [rim[0][0], rim[0][1]];
  const bonnet = patch(rim.slice(0, COLS + 1), cowl, bonnetSide, mid([nose, [1.98, 0.757], [1.78, 0.809], [1.5, 0.861], [1.18, 0.9], [0.99, 0.914]], bonnetSide), bonnetSide, (u, v) => {
    const fold = 0.46 + 0.28 * u;
    return 0.012 * (1 - step(fold - 0.09, fold + 0.05, v)) * step(0, 0.12, u) * (1 - step(0.85, 1, u));
  });
  relax(bonnet, 0, COLS);
  net(bonnet, 'paint', 0);
  const bootSide = rim.slice(beltEnd, rearCorner + 1), end = rim[rim.length - 1];
  const boot = patch(foot, rim.slice(rearCorner), mid([[-1.825, 1.054], [-2, 1.047], [-2.1, 1.037], [end[0], end[1]]], bootSide), bootSide, bootSide);
  relax(boot, boot.length - 1, 0);
  net(boot, 'paint', 0);
  // The ledge under the side windows.
  for (let i = 0; i < belt.length - 1; i++) quad(vert(rim[cowlAt + i]), vert(rim[cowlAt + i + 1]), vert(belt[i + 1]), vert(belt[i]), 'paint', 0);

  const header = even(trace([[0.212, 1.336, 0], [0.205, 1.336, 0.25], [0.175, 1.33, 0.46], [0.13, 1.318, 0.552]], 4), COLS), last = [-1.075, 1.306, 0.535];
  const rail = belt.map((_, i) => { const t = i / (belt.length - 1), x = header[COLS][0] + (last[0] - header[COLS][0]) * t; return [x, 1.318 + (1.306 - 1.318) * t + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.552 + (last[2] - 0.552) * t + 0.012 * Math.sin(Math.PI * t)]; });
  rail[belt.length - 1] = last;
  const rearHead = even(trace([last, [-1.11, 1.328, 0.45], [-1.122, 1.345, 0.25], [-1.125, 1.349, 0]], 4), COLS);
  const base = [...cowl, ...belt.slice(1), ...foot.slice(1)], head = [...header, ...rail.slice(1), ...rearHead.slice(1)], UP = 6;
  const house = base.map((b, i) => Array.from({ length: UP + 1 }, (_, j) => { const t = j / UP, p = mix(b, head[i], t), bulge = 0.012 * Math.sin(Math.PI * t); const q = [...p]; if (i <= COLS) q[0] += bulge; else if (i >= base.length - COLS - 1) q[0] -= bulge * 0.7; else q[2] += bulge; if (b[2] === 0) q[2] = 0; return vert(q); }));
  const part = (i: number) => (i < COLS ? 1 : i >= base.length - 1 - COLS ? 3 : 2);
  for (let i = 0; i < house.length - 1; i++) net([house[i], house[i + 1]], 'paint', part(i));
  const roof = patch(header, [...rearHead].reverse(), rail, mid([[0.212, 1.336], [0.05, 1.366], [-0.15, 1.383], [-0.45, 1.391], [-0.8, 1.384], [-1.125, 1.349]], rail), rail, (u, v) => 0.028 * (1 - (2 * v - 1) ** 2) * v ** 2 * Math.min(1, 6 * u, 6 * (1 - u)));
  net(roof, 'paint', 4);

  // Smooth normals: a corner takes the faces of its group that turn less than 63 degrees from it.
  const key = (p: P) => p.map(v => Math.round(v * 1e4)).join();
  function smooth(list: Tri[]) {
    const near = new Map<string, { n: number[]; a: number[]; g: number }[]>();
    for (const t of list) { const f = cross(add(t.v[1].p, t.v[0].p, -1), add(t.v[2].p, t.v[0].p, -1)), n = unit(f); for (const { p } of t.v) { const k = key(p); (near.get(k) ?? near.set(k, []).get(k)!).push({ n, a: f, g: t.g }); } }
    for (const t of list) {
      const n = unit(cross(add(t.v[1].p, t.v[0].p, -1), add(t.v[2].p, t.v[0].p, -1)));
      t.v = t.v.map(v => { let s = [0, 0, 0]; for (const q of near.get(key(v.p))!) if (q.g === t.g && dot(q.n, n) > 0.45) s = add(s, q.a); if (v.p[2] < 1e-5) s[2] = 0; return { ...v, n: unit(s) }; }) as [V, V, V];
    }
  }
  tris = tris.filter(({ v: [a, b, c] }) => Math.hypot(...cross(add(b.p, a.p, -1), add(c.p, a.p, -1))) > 1e-9);
  // Every face looks away from a line through the middle of the car.
  for (const t of tris) {
    const [a, b, c] = t.v.map(v => v.p), m = add(add(a, b), c).map(v => v / 3), out = [m[0] - Math.min(1.7, Math.max(-1.8, m[0])), m[1] - 0.6, m[2]];
    if (dot(cross(add(b, a, -1), add(c, a, -1)), out) < 0) t.v = [t.v[2], t.v[1], t.v[0]];
  }
  smooth(tris);

  // Cuts the faces along an outline. Faces inside take a new coat; null takes them away.
  type Flat = (v: V) => number[];
  const xy: Flat = v => [v.p[0], v.p[1]], zy: Flat = v => [v.p[2], v.p[1]], sy: Flat = v => v.u;
  const inside = (q: P, o: P[]) => { let odd = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if (o[i][1] > q[1] !== o[j][1] > q[1] && q[0] < (o[j][0] - o[i][0]) * (q[1] - o[i][1]) / (o[j][1] - o[i][1]) + o[i][0]) odd = !odd; return odd; };
  const lerp = (a: V, b: V, t: number): V => ({ p: mix(a.p, b.p, t), n: unit(mix(a.n, b.n, t)), u: mix(a.u, b.u, t) });
  function cut(outline: P[], flat: Flat, pick: (t: Tri) => boolean, coat: Coat | null, sink = 0, way: P = [0, 0, 0]): Tri[] {
    const xs = outline.map(q => q[0]), ys = outline.map(q => q[1]), box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], out: Tri[] = [], taken: Tri[] = [];
    for (const t of tris) {
      const q = t.v.map(flat);
      if (!pick(t) || q.every(p => p[0] < box[0]) || q.every(p => p[0] > box[1]) || q.every(p => p[1] < box[2]) || q.every(p => p[1] > box[3])) { out.push(t); continue; }
      let parts: [V, V, V][] = [t.v];
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i], b = outline[(i + 1) % outline.length], dx = b[0] - a[0], dy = b[1] - a[1], long = Math.hypot(dx, dy);
        if (long < 1e-7) continue;
        const next: [V, V, V][] = [];
        for (const f of parts) {
          const e = f.map(flat), h = e.map(p => (dx * (p[1] - a[1]) - dy * (p[0] - a[0])) / long), along = e.map(p => (dx * (p[0] - a[0]) + dy * (p[1] - a[1])) / long);
          // The segment has to pass through the face.
          const hits: number[] = [];
          for (let k = 0; k < 3; k++) { const m = (k + 1) % 3; if (h[k] > 1e-7 !== h[m] > 1e-7) hits.push(along[k] + (along[m] - along[k]) * h[k] / (h[k] - h[m])); }
          if (hits.length < 2 || Math.max(...hits) < 1e-7 || Math.min(...hits) > long - 1e-7 || Math.max(...h) < 1e-6 || Math.min(...h) > -1e-6) { next.push(f); continue; }
          const up: V[] = [], down: V[] = [];
          for (let k = 0; k < 3; k++) {
            const m = (k + 1) % 3;
            if (h[k] >= -1e-7) up.push(f[k]);
            if (h[k] <= 1e-7) down.push(f[k]);
            if (h[k] > 1e-7 && h[m] < -1e-7 || h[k] < -1e-7 && h[m] > 1e-7) { const w = lerp(f[k], f[m], h[k] / (h[k] - h[m])); up.push(w); down.push(w); }
          }
          for (const s of [up, down]) for (let k = 1; k < s.length - 1; k++) next.push([s[0], s[k], s[k + 1]]);
        }
        parts = next;
      }
      for (const f of parts) {
        const e = f.map(flat), into = inside([(e[0][0] + e[1][0] + e[2][0]) / 3, (e[0][1] + e[1][1] + e[2][1]) / 3], outline);
        if (!into) out.push({ ...t, v: f }); else if (coat !== null) { const n = { v: sink ? f.map(v => ({ ...v, p: add(v.p, way, sink) })) as [V, V, V] : f, m: coat, g: t.g }; out.push(n); taken.push(n); }
      }
    }
    tris = out;
    return taken;
  }
  /** The skin at a place: seen from the side, from the front or from the rear. */
  type View = 'side' | 'front' | 'rear';
  const AXIS = { side: [0, 1, 2, 1], front: [2, 1, 0, 1], rear: [2, 1, 0, -1] } as const;
  let skin: Tri[] = [];
  function on(view: View, a: number, b: number): { p: number[]; n: number[] } | null {
    const [i, j, k, s] = AXIS[view];
    let best: { p: number[]; n: number[] } | null = null;
    for (const { v: [p, q, r] } of skin) {
      const d = (q.p[j] - r.p[j]) * (p.p[i] - r.p[i]) + (r.p[i] - q.p[i]) * (p.p[j] - r.p[j]);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((q.p[j] - r.p[j]) * (a - r.p[i]) + (r.p[i] - q.p[i]) * (b - r.p[j])) / d, w = ((r.p[j] - p.p[j]) * (a - r.p[i]) + (p.p[i] - r.p[i]) * (b - r.p[j])) / d;
      if (u < -1e-4 || w < -1e-4 || u + w > 1.0001) continue;
      const depth = u * p.p[k] + w * q.p[k] + (1 - u - w) * r.p[k];
      if (!best || depth * s > best.p[k] * s) { const at3 = [0, 0, 0]; at3[i] = a; at3[j] = b; at3[k] = depth; best = { p: at3, n: unit(add(add(p.n.map(v => v * u), q.n, w), r.n, 1 - u - w)) }; }
    }
    return best;
  }
  const extra: Tri[] = [];
  const face = (a: number[], b: number[], c: number[], d: number[], m: Coat, list = extra, n?: number[][]) => { const f = unit(cross(add(b, a, -1), add(c, a, -1))), N = n ?? [f, f, f, f], v = (p: number[], k: number): V => ({ p, n: N[k], u: [0, 0] }); list.push({ v: [v(a, 0), v(b, 1), v(c, 2)], m, g: 9 }, { v: [v(a, 0), v(c, 2), v(d, 3)], m, g: 9 }); };
  /** A thin line that lies on the skin. high: it stands out this far, with sloped edges. */
  function ribbon(view: View, path: P[], width: number, coat: Coat, { off = 0.003, high = 0, list = extra, shut = false } = {}) {
    const pts: { l: number[]; r: number[]; n: number[] }[] = [], fine = high ? 0.3 : 0.07;
    // Short steps keep the line on a curved skin.
    path = path.flatMap((q, i) => { const b = path[i + 1] ?? (shut ? path[0] : null); if (!b) return [q]; const m = Math.max(1, Math.ceil(Math.hypot(b[0] - q[0], b[1] - q[1]) / fine)); return Array.from({ length: m }, (_, j) => mix(q, b, j / m)); });
    path.forEach((q, i) => {
      const a = path[shut ? (i - 1 + path.length) % path.length : Math.max(0, i - 1)], b = path[shut ? (i + 1) % path.length : Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ox = -(b[1] - a[1]) / l * width / 2, oy = (b[0] - a[0]) / l * width / 2;
      const m = on(view, q[0], q[1]), L = on(view, q[0] + ox, q[1] + oy) ?? m, R = on(view, q[0] - ox, q[1] - oy) ?? m;
      if (m && L && R) pts.push({ l: add(L.p, L.n, off), r: add(R.p, R.n, off), n: m.n });
    });
    if (shut && pts.length) pts.push(pts[0]);
    const put = (a: number[], b: number[], c: number[], d: number[], n: number[], m: number[]) => (dot(cross(add(b, a, -1), add(c, a, -1)), n) > 0 ? face(a, b, c, d, coat, list, high ? undefined : [n, n, m, m]) : face(d, c, b, a, coat, list, high ? undefined : [m, m, n, n]));
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      if (!high) { put(p.l, p.r, q.r, q.l, p.n, q.n); continue; }
      const raise = (o: typeof p, t: number) => add(mix(o.l, o.r, t), o.n, high), [a, b, c, d] = [raise(p, 0.22), raise(p, 0.78), raise(q, 0.78), raise(q, 0.22)];
      put(a, b, c, d, p.n, q.n); put(p.l, a, d, q.l, add(p.n, add(p.l, p.r, -1), 20), q.n); put(b, p.r, q.r, c, add(p.n, add(p.r, p.l, -1), 20), q.n);
    }
    if (high && !shut) for (const [o, s] of [[pts[0], -1], [pts[pts.length - 1], 1]] as const) { const other = s < 0 ? pts[1] : pts[pts.length - 2], a = add(mix(o.l, o.r, 0.22), o.n, high), b = add(mix(o.l, o.r, 0.78), o.n, high), out = add(o.l, other.l, -1); if (dot(cross(add(o.r, o.l, -1), add(b, o.l, -1)), out) > 0) face(o.l, o.r, b, a, coat, list); else face(a, b, o.r, o.l, coat, list); }
  }
  const FRONT = (t: Tri) => t.g === 0 && t.v.every(v => v.p[0] > 1.6) && t.v[0].n[0] > 0.12, REAR = (t: Tri) => t.g === 0 && t.v.every(v => v.p[0] < -1.7) && t.v[0].n[0] < -0.12, FLANK = (t: Tri) => t.g === 0 && t.v[0].n[2] > 0.4;
  const HOUSE = (g: number) => (t: Tri) => t.g === g;
  skin = tris;

  // The arches: a hole, a lip that turns in, and a dark well.
  for (const x of [ARCH.x, -ARCH.x]) {
    const n = 18, ring = (r: number) => [[x + r, x > 0 ? 0.242 : 0.2], ...Array.from({ length: n - 1 }, (_, i) => { const a = Math.PI * i / (n - 2); return [x + r * Math.cos(a), ARCH.y + r * Math.sin(a)]; }), [x - r, x > 0 ? 0.2 : 0.245]];
    const hole = [[x + ARCH.r, -1], ...ring(ARCH.r).slice(1, -1), [x - ARCH.r, -1]], edge = ring(ARCH.r).map(q => on('side', q[0], q[1])?.p ?? [q[0], q[1], 0.82]);
    cut(hole, xy, t => t.g === 0 && t.v[0].n[2] > 0.2 && t.v.every(v => Math.abs(v.p[0] - x) < 0.7), null);
    for (let i = 0; i < n; i++) {
      const [a, b] = [edge[i], edge[i + 1]], deep = (p: number[], z: number, r = 1) => [x + (p[0] - x) * r, ARCH.y + (p[1] - ARCH.y) * r, z];
      face(a, b, deep(b, b[2] - 0.03, 0.985), deep(a, a[2] - 0.03, 0.985), 'paint');
      face(deep(a, a[2] - 0.03, 0.985), deep(b, b[2] - 0.03, 0.985), deep(b, 0.5, 0.985), deep(a, 0.5, 0.985), 'dark');
      face(deep(a, 0.5, 0.985), deep(b, 0.5, 0.985), [x, 0.2, 0.5], [x, 0.2, 0.5], 'dark');
    }
  }
  skin = tris;

  // The side glass in its dark frame, the windscreen and the rear window.
  const frame = trace([[0.715, 0.886], [0.45, 1.115], [0.2, 1.255], [0, 1.303], [-0.3, 1.325], [-0.6, 1.325], [-0.82, 1.306], [-0.97, 1.258], [-1.12, 1.152], [-1.205, 1.05], [-1.232, 0.99], [-1.222, 0.934], null, [-0.3, 0.92], [0.715, 0.886]], 2);
  cut(frame, xy, HOUSE(2), 'dark');
  const panes = [
    [[0.63, 0.908], [0.43, 1.085], [0.2, 1.218], [0.02, 1.272], [-0.28, 1.296], null, [-0.28, 1.296], [-0.205, 0.93], null, [-0.205, 0.93], [0.63, 0.908]],
    [[-0.405, 1.298], [-0.6, 1.298], [-0.8, 1.28], [-0.965, 1.225], null, [-0.965, 1.225], [-0.965, 0.945], null, [-0.965, 0.945], [-0.36, 0.934], null, [-0.36, 0.934], [-0.405, 1.298]],
    [[-0.995, 1.208], [-1.1, 1.13], [-1.17, 1.04], [-1.19, 0.99], [-1.182, 0.953], null, [-1.182, 0.953], [-0.995, 0.946], null, [-0.995, 0.946], [-0.995, 1.208]],
  ].map(p => trace(p, 2));
  for (const p of panes) cut(p, xy, HOUSE(2), 'glass');
  const both = (p: (P | null)[], n = 3) => { const half = trace(p, n); return [...half, ...[...half].reverse().map(([z, y]) => [-z - 1e-4, y])]; };
  cut(both([[0, 1.333], [0.3, 1.33], [0.45, 1.32], [0.505, 1.295], [0.58, 1.15], [0.7, 0.93], null, [0.7, 0.9], [0, 0.88]]), zy, HOUSE(1), 'dark');
  cut(both([[0, 1.312], [0.3, 1.309], [0.43, 1.3], [0.468, 1.28], [0.54, 1.14], [0.645, 0.945], null, [0.645, 0.935], [0.4, 0.935], [0, 0.94]]), zy, HOUSE(1), 'glass');
  cut(both([[0, 1.338], [0.3, 1.335], [0.43, 1.325], [0.48, 1.295], [0.545, 1.18], [0.592, 1.09], [0.58, 1.064], null, [0.55, 1.055], [0, 1.04]]), zy, HOUSE(3), 'dark');
  cut(both([[0, 1.32], [0.3, 1.317], [0.41, 1.308], [0.455, 1.28], [0.518, 1.17], [0.56, 1.095], [0.55, 1.078], null, [0.52, 1.074], [0, 1.072]]), zy, HOUSE(3), 'glass');
  // The same pillars seen from inside.
  const size = ({ v: [a, b, c] }: Tri) => Math.hypot(...cross(add(b.p, a.p, -1), add(c.p, a.p, -1))) / 2;
  for (const t of tris.filter(q => q.g >= 1 && q.g <= 3 && q.m !== 'glass' && size(q) > 1.2e-4)) extra.push({ v: [2, 1, 0].map(k => ({ ...t.v[k], p: add(t.v[k].p, t.v[k].n, -0.02), n: t.v[k].n.map(v => -v) })) as [V, V, V], m: 0x3a3a37, g: 9 });
  const thin = roof.filter((_, i) => i % 3 === 0 || i === roof.length - 1).map(q => [0, 3, 6, COLS].map(j => add(q[j].p, [0, -0.03, 0])));
  for (let i = 0; i < thin.length - 1; i++) for (let j = 0; j < 3; j++) { const [a, b, c, d] = [thin[i][j], thin[i + 1][j], thin[i + 1][j + 1], thin[i][j + 1]], n = [0, -1, 0]; if (cross(add(b, a, -1), add(c, a, -1))[1] < 0) face(a, b, c, d, LINING, extra, [n, n, n, n]); else face(d, c, b, a, LINING, extra, [n, n, n, n]); }

  // Lengths along the wall for places read from the front, from the rear or from the side.
  const seek = (test: (p: number[]) => number, y: number, from: number, to: number) => { let a = from, b = to; const f = (s: number) => { const c = Array.from({ length: ROWS + 1 }, (_, j) => wallAt(s, j)), k = Math.max(1, c.findIndex(p => p[1] >= y)); return test(k < 1 ? c[ROWS] : mix(c[k - 1], c[k], Math.min(1, (y - c[k - 1][1]) / (c[k][1] - c[k - 1][1])))); }; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return (a + b) / 2; };
  const fromFront = (z: number, y: number) => seek(p => p[2] - z, y, 0, sOf(1.72)), fromRear = (z: number, y: number) => seek(p => z - p[2], y, sOf(-1.85), TOTAL), fromSide = (x: number, y: number) => seek(p => x - p[0], y, 0, TOTAL);

  // The headlamp, traced square-on in millimetres from its inner end.
  const s0 = fromFront(0.347, 0.6), s1 = fromSide(1.7, 0.62), lampAt = ([u, v]: P) => [s0 + (s1 - s0) * u / 534, 0.566 + v * 0.00092];
  const lens: (P | null)[] = [[46, 98], [114, 107], [205, 119], [295, 128], [363, 133], [431, 134], [476, 133], [501, 129], [517, 119], [525, 103], [530, 70], [534, 25], null, [534, 24], [476, 19], [386, 11], [295, 6], [159, 1], [0, 0], null, [0, 1], [46, 98]];
  const shape = (p: (P | null)[], n = 2) => trace(p, n).map(lampAt), LAMP = (t: Tri) => t.g === 0 && t.v.every(v => v.p[0] > 1.5 && v.p[0] < 2.12) && t.v[0].u[0] > 0;
  const grow = (o: number[][], w: number) => o.map((q, i) => { const a = o[(i - 1 + o.length) % o.length], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * w, q[1] + (b[0] - a[0]) / l * w]; });
  const rimOf = shape(lens);
  cut(grow(rimOf, 0.005), sy, LAMP, 'dark');
  cut(rimOf, sy, LAMP, GREY);
  cut(shape([[46, 98], [94, 105], [71, 77], [56, 50], [48, 25], [50, 1], null, [0, 0], [46, 98]]), sy, LAMP, PALE);
  const hollow = (list: Tri[], [cx, cy]: P, r: number, deep: number) => { for (const t of list) t.v = t.v.map(v => { const across = unit(cross([0, 1, 0], v.n)), a = (v.u[0] - cx) / r, b = (v.u[1] - cy) / r; return { ...v, n: unit(add(add(v.n, across, a * deep), [0, 1, 0], -b * deep)) }; }) as [V, V, V]; };
  const chamber = cut(shape([[94, 105], [191, 117], null, [191, 117], [162, 88], [145, 54], [147, 27], [157, 1], null, [50, 1], [48, 25], [56, 50], [71, 77], [94, 105]]), sy, LAMP, 'chrome');
  hollow(chamber, lampAt([110, 50]), 0.09, 0.9);
  const bowl = cut(shape([[191, 117], [311, 129], null, [311, 129], [338, 97], [349, 59], [343, 25], [329, 8], null, [157, 1], [147, 27], [145, 54], [162, 88], [191, 117]]), sy, LAMP, 'chrome');
  hollow(bowl, lampAt([250, 62]), 0.11, 1.1);
  const ball = (cx: number, cy: number, r: number) => Array.from({ length: 12 }, (_, i) => [cx + r * Math.cos(i / 6 * Math.PI), cy + r * Math.sin(i / 6 * Math.PI)]);
  cut(ball(302, 75, 27).map(lampAt), sy, LAMP, 0x5e686c);
  hollow(cut(ball(302, 75, 22).map(lampAt), sy, LAMP, 0xa9b3b6), lampAt([302, 75]), 0.022, -0.9);
  cut(shape([[402, 126], [454, 125], [497, 121], [506, 114], [510, 100], [517, 45], [516, 33], [510, 28], [454, 22], [406, 18], [397, 21], [394, 29], [395, 70], [397, 117], [402, 126]], 1), sy, LAMP, 0xf0b25a);
  cut(shape([[405, 121], [454, 120], [494, 116], [501, 110], [505, 98], [511, 48], [510, 38], [504, 33], [454, 27], [408, 23], [402, 27], [400, 35], [401, 70], [402, 114], [405, 121]], 1), sy, LAMP, AMBER);

  // The grille, the bumper's openings and its amber lamps. The openings lie deeper than the skin.
  const NOSEFACE = (t: Tri) => FRONT(t) && t.v.every(v => v.p[2] < 0.76), BACK: P = [-1, 0, 0];
  const opening = (view: View, o: P[], pick: (t: Tri) => boolean, coat: Coat, deep: number, wallCoat: Coat, way: P) => {
    const pts = o.map(q => on(view, Math.abs(q[0]), q[1])?.p.map((v, k) => (k === 2 ? q[0] : v)) ?? null);
    cut(o, zy, pick, coat, deep, way);
    for (let i = 0; i < o.length; i++) { const a = pts[i], b = pts[(i + 1) % o.length]; if (!a || !b || a[2] < -1e-3 && b[2] < -1e-3) continue; const A = add(a, way, deep), B = add(b, way, deep), mid3 = mix(a, b, 0.5), centre = [mid3[0], o.reduce((s, q) => s + q[1], 0) / o.length, 0.1]; if (dot(cross(add(b, a, -1), add(A, a, -1)), add(centre, mid3, -1)) > 0) face(a, b, B, A, wallCoat); else face(A, B, b, a, wallCoat); }
  };
  cut(both([[0, 0.668], [0.317, 0.668], null, [0.317, 0.668], [0.302, 0.61], [0.284, 0.57], [0.26, 0.552], null, [0.26, 0.552], [0, 0.55]]), zy, NOSEFACE, SILVER);
  opening('front', both([[0, 0.655], [0.3, 0.655], null, [0.3, 0.655], [0.286, 0.605], [0.27, 0.575], [0.252, 0.564], null, [0.252, 0.564], [0, 0.563]]), NOSEFACE, 'dark', 0.03, SILVER, BACK);
  opening('front', both([[0, 0.416], [0.71, 0.424], null, [0.71, 0.424], [0.684, 0.378], null, [0.684, 0.378], [0.36, 0.363], [0, 0.361]], 2), NOSEFACE, 'dark', 0.035, 'paint', BACK);
  cut(trace([[0.362, 0.413], [0.55, 0.417], [0.704, 0.4225], null, [0.704, 0.4225], [0.681, 0.3795], null, [0.681, 0.3795], [0.55, 0.371], [0.362, 0.3655], null, [0.362, 0.3655], [0.362, 0.413]], 2), zy, t => t.m === 'dark' && NOSEFACE(t), ORANGE, -0.028, BACK);
  opening('front', both([[0, 0.335], [0.5, 0.336], null, [0.5, 0.336], [0.46, 0.295], [0.42, 0.278], null, [0.42, 0.278], [0, 0.274]]), NOSEFACE, 'dark', 0.05, 'paint', BACK);

  // The tail lamps run from the plate, over the edge of the boot lid, round the corner to the side.
  const R = (z: number, y: number) => [fromRear(z, y), y], Q = (x: number, y: number) => [fromSide(x, y), y];
  const LAMPR = (t: Tri) => t.g === 0 && t.v.every(v => v.p[0] < -1.75) && t.v[0].u[0] > 0;
  const upper = [R(0.322, 0.872), R(0.37, 0.872), R(0.405, 0.876), R(0.44, 0.888), R(0.49, 0.912), R(0.54, 0.928), R(0.6, 0.931), R(0.68, 0.931), Q(-2.05, 0.93), Q(-2.02, 0.92), Q(-1.985, 0.868), Q(-1.957, 0.782)];
  const lowerEdge = [Q(-1.945, 0.735), Q(-1.952, 0.716), Q(-1.975, 0.71)], red = [...trace(upper, 2), R(0.309, 0.782)], white = [Q(-1.957, 0.782), ...trace(lowerEdge, 2), R(0.7, 0.71), R(0.298, 0.71), R(0.309, 0.782)];
  const whole = [...trace(upper, 2), ...trace(lowerEdge, 2), R(0.7, 0.71), R(0.298, 0.71)];
  cut(grow(whole, -0.005), sy, LAMPR, 'dark');
  cut(red, sy, LAMPR, 'tail');
  cut(white, sy, LAMPR, CLEAR);
  cut([Q(-2.02, 0.895), Q(-1.99, 0.84), Q(-1.975, 0.8), Q(-2.075, 0.8), Q(-2.075, 0.895)], sy, LAMPR, 0x8f1a12);
  // The number plate stands in a recess of the boot lid.
  opening('rear', both([[0, 0.872], [0.29, 0.872], null, [0.29, 0.872], [0.273, 0.72], [0.26, 0.675], [0.225, 0.664], null, [0.225, 0.664], [0, 0.664]]), t => REAR(t) && t.v.every(v => v.p[2] < 0.42), 'paint', 0.028, 'paint', [1, 0, 0]);

  // Door gaps, the fuel flap and the lines of the bumpers.
  const GAP = 0.006, ink = (view: View, p: (P | null)[], w = GAP, list = extra) => ribbon(view, trace(p, 3), w, 'dark', { list });
  ink('side', [[0.735, 0.88], [0.77, 0.8], [0.798, 0.66], [0.8, 0.45], [0.785, 0.35], [0.76, 0.278]]);
  ink('side', [[-0.28, 0.913], [-0.262, 0.78], [-0.246, 0.62], [-0.246, 0.4], [-0.26, 0.278]]);
  ink('side', [[-1.205, 0.928], [-1.235, 0.83], [-1.235, 0.74], [-1.21, 0.685], [-1.1, 0.632], [-0.975, 0.51], [-0.93, 0.38], [-0.925, 0.278]]);
  ink('side', [[1.69, 0.584], [1.6, 0.586], [1.51, 0.592]], 0.004); ink('side', [[-1.5, 0.602], [-1.54, 0.612], [-1.8, 0.611], [-1.96, 0.614]], 0.004);
  ink('side', [[-1.985, 0.704], [-1.985, 0.62]], 0.004);
  ink('front', [[0, 0.7], [0.3, 0.702], [0.4, 0.703], [0.5, 0.708], [0.58, 0.718], [0.63, 0.738], [0.65, 0.762], [0.655, 0.775]], 0.005);
  ink('rear', [[0.585, 0.64], [0.6, 0.7]], 0.005); ink('rear', [[0.6, 0.71], [0.632, 0.931]], 0.007); ink('rear', [[0.632, 0.931], [0.638, 0.972]], 0.006); ink('rear', [[0, 0.639], [0.3, 0.639], [0.6, 0.64], [0.74, 0.638]], 0.006);
  // Along the top, the gaps of the bonnet and of the boot lid follow the wings.
  const over = (points: P[], w: number) => { const top = tris.filter(t => t.g === 0 && t.v[0].n[1] > 0.15), y = (x: number, z: number) => { let best = 0; for (const { v: [p, q, r] } of top) { const d = (q.p[2] - r.p[2]) * (p.p[0] - r.p[0]) + (r.p[0] - q.p[0]) * (p.p[2] - r.p[2]); if (Math.abs(d) < 1e-12) continue; const a = ((q.p[2] - r.p[2]) * (x - r.p[0]) + (r.p[0] - q.p[0]) * (z - r.p[2])) / d, b = ((r.p[2] - p.p[2]) * (x - r.p[0]) + (p.p[0] - r.p[0]) * (z - r.p[2])) / d; if (a >= -1e-4 && b >= -1e-4 && a + b <= 1.0001) best = Math.max(best, a * p.p[1] + b * q.p[1] + (1 - a - b) * r.p[1]); } return best; };
    const pts = trace(points, 4).map(([x, z]) => [[x, y(x, z - w / 2) + 0.0015, z - w / 2], [x, y(x, z + w / 2) + 0.0015, z + w / 2]]).filter(q => q[0][1] > 0.1 && q[1][1] > 0.1); for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [d, c] = pts[i + 1], n = [0, 1, 0]; if (cross(add(b, a, -1), add(c, a, -1))[1] > 0) face(a, b, c, d, 'dark', extra, [n, n, n, n]); else face(d, c, b, a, 'dark', extra, [n, n, n, n]); } };
  over([[0.84, 0.715], [1.2, 0.71], [1.5, 0.697], [1.7, 0.677], [1.8, 0.66], [1.822, 0.656]], 0.006);
  over([[-1.63, 0.665], [-1.8, 0.662], [-1.95, 0.655], [-2.09, 0.645], [-2.106, 0.643]], 0.006);

  // The bright line round the side glass, the rub strips, and the bar of the grille.
  ribbon('side', frame, 0.012, SILVER, { off: 0.004, shut: true });
  for (const [a, b] of [[0.932, 0.806], [0.787, -0.238], [-0.254, -0.932]]) ribbon('side', Array.from({ length: Math.ceil((a - b) / 0.3) + 1 }, (_, i, l = Math.ceil((a - b) / 0.3)) => [a + (b - a) * i / l, 0.508]), 0.04, 'paint', { off: 0, high: 0.012 });
  const bar = on('front', 0, 0.6)!.p[0];
  // The bar follows the curve of the nose, so both its ends meet the frame.
  const run = [0, 1, 2, 3, 4].map(i => [on('front', 0.0725 * i, 0.6)!.p[0] - 0.001, 0.0725 * i]);
  for (let i = 0; i < 4; i++) {
    const [[a, y], [b, z]] = [run[i], run[i + 1]], out = unit([z - y, 0, a - b]), at = (x: number, h: number, w: number, deep = 0) => [x - deep, h, w];
    const side = (p: number[][], n: number[]) => { const [e, f, g, h] = dot(cross(add(p[1], p[0], -1), add(p[2], p[0], -1)), n) < 0 ? [...p].reverse() : p; face(e, f, g, h, SILVER, extra, [n, n, n, n]); };
    side([at(a, 0.6025, y), at(b, 0.6025, z), at(b, 0.6155, z), at(a, 0.6155, y)], out);
    for (const [h, up] of [[0.6155, 1], [0.6025, -1]]) side([at(a, h, y), at(b, h, z), at(b, h, z, 0.014), at(a, h, y, 0.014)], [0, up, 0]);
  }
  extra.push(...solid(new CylinderGeometry(0.034, 0.036, 0.02, 20).rotateZ(-Math.PI / 2).translate(bar + 0.004, 0.609, 0), SILVER, true));
  // The door handles lie in dark hollows.
  for (const [x, y] of [[-0.1, 0.765], [-1.07, 0.783]]) {
    const oval = Array.from({ length: 14 }, (_, i) => { const a = i / 7 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [x + 0.083 * Math.sign(c) * Math.abs(c) ** 0.75, y + 0.034 * Math.sign(s) * Math.abs(s) ** 0.75]; });
    cut(oval, xy, FLANK, 'dark');
    ribbon('side', [[x + 0.07, y + 0.012], [x, y + 0.013], [x - 0.07, y + 0.012]], 0.03, 'paint', { off: 0, high: 0.014 });
  }
  // The dark sills between the wheels.
  cut([[0.953, 0.19], [0.953, 0.274], [-0.945, 0.27], [-0.945, 0.19]], xy, FLANK, 'dark');

  // Mirrors, each on a short foot.
  const cup = new SphereGeometry(1, 14, 8), cp = cup.attributes.position;
  for (let i = 0; i < cp.count; i++) { const f = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e; cp.setXYZ(i, Math.max(-0.45, f(cp.getX(i), 0.9)) * 0.085, f(cp.getY(i), 0.7) * 0.066, f(cp.getZ(i), 0.72) * 0.1); }
  cup.computeVertexNormals();
  extra.push(...solid(cup.translate(0.475, 0.985, 0.885), 'paint'), ...solid(new BoxGeometry(0.1, 0.03, 0.1).translate(0.49, 0.93, 0.79), 'dark'), ...solid(new BoxGeometry(0.004, 0.092, 0.155).translate(0.4355, 0.985, 0.885), 0x59646a));

  // The cabin: a tub, a dash, seats and a shelf.
  const boxes: [number, number, number, number, number, number, Coat][] = [[1.9, 0.02, 1.4, -0.3, 0.42, 0, 'dark'], [0.34, 0.2, 1.3, 0.66, 0.79, 0, 0x2c2c2a], [0.42, 0.02, 1.24, -1.42, 0.92, 0, 0x34332f], [1.86, 0.45, 0.03, 0, 0.67, 0.71, 0x55524a]];
  for (const [a, b, c, x, y, z, m] of boxes) extra.push(...solid(new BoxGeometry(a, b, c).translate(x, y, z), m, z === 0));
  const seat = (points: number[][], z: number, w: number) => { const g = new ExtrudeGeometry(new Shape(trace(points, 2).map(([x, y]) => new Vector2(x, y))), { depth: w - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 1, curveSegments: 4 }); return solid(g.translate(0, 0, z - (w - 0.06) / 2), SEAT, z === 0); };
  extra.push(...seat([[0.32, 0.6], [0.28, 0.7], [-0.06, 0.68], [-0.15, 0.92], [-0.2, 1.12], [-0.28, 1.13], [-0.3, 0.95], [-0.24, 0.55]], 0.36, 0.5), ...seat([[-0.195, 1.14], [-0.2, 1.235], [-0.25, 1.245], [-0.285, 1.2], [-0.28, 1.14]], 0.36, 0.26));
  extra.push(...seat([[-0.5, 0.6], [-0.52, 0.7], [-0.86, 0.69], [-1.0, 0.98], [-1.06, 1.08], [-1.14, 1.06], [-1.2, 0.9], [-1.1, 0.55]], 0, 1.3));
  // The driver sits on the left. The wipers rest to one side. So these parts have no mirror image.
  const single: Tri[] = [...solid(new TorusGeometry(0.17, 0.013, 6, 22).rotateY(Math.PI / 2).rotateZ(0.4).translate(0.4, 0.93, -0.36), 'dark', true), ...solid(new CylinderGeometry(0.028, 0.028, 0.16, 12).rotateZ(Math.PI / 2).translate(-2.19, 0.262, 0.386), GREY, true)];
  const half = tris;
  const wiper = (a: P, b: P) => { const at3 = (q: P) => { const s = Math.sign(q[0]) || 1, h = on('front', Math.abs(q[0]), q[1])!; return { p: [h.p[0], h.p[1], h.p[2] * s], n: [h.n[0], h.n[1], h.n[2] * s] }; }; const pts = Array.from({ length: 7 }, (_, i) => at3([a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6 + 0.012 * Math.sin(Math.PI * i / 6)])); for (let i = 0; i < 6; i++) { const [p, q] = [pts[i], pts[i + 1]], u = [0, 0.012, 0], l = (o: typeof p, d: number, e: number) => add(add(o.p, o.n, d), u, e), A = l(p, 0.016, 0), B = l(q, 0.016, 0), C = l(q, 0.012, 1), D = l(p, 0.012, 1); if (dot(cross(add(B, A, -1), add(C, A, -1)), p.n) > 0) face(A, B, C, D, 'dark', single); else face(D, C, B, A, 'dark', single); } };
  skin = half.filter(t => t.g === 1);
  wiper([0.62, 0.93], [0.03, 0.937]); wiper([-0.02, 0.93], [-0.6, 0.937]);
  // The fuel flap is on the left only: it goes in after the mirror image.
  skin = half.filter(FLANK);
  const flap: Tri[] = [];
  ribbon('side', trace([[-1.43, 0.87], [-1.55, 0.87], [-1.582, 0.84], [-1.586, 0.74], [-1.565, 0.71], [-1.46, 0.708], [-1.425, 0.735], [-1.41, 0.84], [-1.43, 0.87]], 2), 0.005, 'dark', { list: flap, shut: true });
  // Plates and the floor.
  single.push(...solid(new BoxGeometry(0.008, 0.152, 0.305).translate(2.19, 0.43, 0), 'plate', true), ...solid(new BoxGeometry(0.008, 0.152, 0.305).translate(-2.181, 0.768, 0), 'plate', true), ...solid(new BoxGeometry(3.7, 0.02, 1).translate(-0.05, 0.28, 0), 'dark', true));

  // The mirror image, then one geometry for each coat.
  const flip = (t: Tri): Tri => ({ ...t, v: [2, 1, 0].map(k => { const { p, n, u } = t.v[k]; return { p: [p[0], p[1], -p[2]], n: [n[0], n[1], -n[2]], u }; }) as [V, V, V] });
  const right = [...tris, ...extra.filter(t => t.g !== 7)], all = [...right, ...right.map(flip), ...extra.filter(t => t.g === 7), ...single, ...flap.map(flip)];
  return pack(all);
}
/** A ready geometry as faces. whole: it stands on both sides already. */
function solid(g: BufferGeometry, m: Coat, whole = false): Tri[] {
  const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, out: Tri[] = [];
  for (let i = 0; i < p.count; i += 3) out.push({ v: [0, 1, 2].map(k => ({ p: [p.getX(i + k), p.getY(i + k), p.getZ(i + k)], n: [n.getX(i + k), n.getY(i + k), n.getZ(i + k)], u: [0, 0] })) as [V, V, V], m, g: whole ? 7 : 9 });
  return out;
}
function pack(all: Tri[]): [Coat, BufferGeometry][] {
  const lists = new Map<Coat, Tri[]>();
  for (const t of all) (lists.get(t.m) ?? lists.set(t.m, []).get(t.m)!).push(t);
  return [...lists].map(([m, list]) => {
    const g = new BufferGeometry(), f = (k: 'p' | 'n') => new Float32BufferAttribute(list.flatMap(t => t.v.flatMap(v => v[k])), 3);
    g.setAttribute('position', f('p'));
    g.setAttribute('normal', f('n'));
    g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(list.length * 6), 2));
    return [m, g];
  });
}

/** One wheel round its own middle, its axle along z, its face to +z: five wide spokes with a groove in each, nuts and a cap. */
export function compactWheel(r = 0.298): [Coat, BufferGeometry][] {
  const q = r * 0.675, w = 0.0975, out: Tri[] = [], P = (rad: number, a: number) => new Vector2(rad * q * Math.cos(a), rad * q * Math.sin(a));
  const disc = new Shape(Array.from({ length: 30 }, (_, i) => P(0.97, i / 15 * Math.PI)));
  for (let i = 0; i < 5; i++) {
    const a = (i + 0.5) / 5 * 2 * Math.PI + Math.PI / 2;
    disc.holes.push(new Path([P(0.42, a - 0.28), P(0.375, a - 0.1), P(0.375, a + 0.1), P(0.42, a + 0.28), P(0.84, a + 0.41), P(0.885, a + 0.36), P(0.9, a), P(0.885, a - 0.36), P(0.84, a - 0.41)]));
  }
  const face = new ExtrudeGeometry(disc, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.005, bevelOffset: -0.005, bevelSegments: 1, curveSegments: 1 }), fp = face.attributes.position;
  face.translate(0, 0, w - 0.027);
  // The front is flat, but it shades like a shallow dish.
  const fn = face.attributes.normal;
  for (let i = 0; i < fn.count; i++) if (fn.getZ(i) > 0.9) { const n = unit([-0.024 * fp.getX(i) / q ** 2, -0.024 * fp.getY(i) / q ** 2, 1]); fn.setXYZ(i, n[0], n[1], n[2]); }
  // The back of the disc never shows.
  out.push(...solid(face, SILVER).filter(t => t.v[0].n[2] > -0.5));
  out.push(...solid(new LatheGeometry([[q * 0.95, w - 0.03], [q * 0.965, w - 0.012], [q * 1.0, w - 0.004], [q * 1.02, w - 0.012]].map(([a, b]) => new Vector2(a, b)), 28).rotateX(Math.PI / 2), PALE));
  out.push(...solid(new CylinderGeometry(q * 0.96, q * 0.96, 0.004, 24).rotateX(Math.PI / 2).translate(0, 0, w - 0.1), 'dark').filter(t => t.v[0].n[2] > 0.5));
  out.push(...solid(new CylinderGeometry(q * 0.6, q * 0.6, 0.02, 20).rotateX(Math.PI / 2).translate(0, 0, w - 0.085), 0x4b5053).filter(t => t.v[0].n[2] > -0.5));
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * Math.PI + Math.PI / 2; out.push(...solid(new BoxGeometry(q * 0.42, 0.007, 0.002).translate(q * 0.63, 0, 0).rotateY(-0.05).rotateZ(a).translate(0, 0, w - 0.0085), 0x6d7376).filter(t => t.v[0].n[2] > 0.5)); }
  for (let i = 0; i < 4; i++) { const p = P(0.245, (i + 0.5) / 2 * Math.PI); out.push(...solid(new CylinderGeometry(0.0105, 0.0125, 0.02, 6).rotateX(Math.PI / 2).translate(p.x, p.y, w - 0.016), 0x33383a).filter(t => t.v[0].n[2] > -0.5)); }
  out.push(...solid(new CylinderGeometry(0.024, 0.027, 0.018, 16).rotateX(Math.PI / 2).translate(0, 0, w - 0.014), SILVER).filter(t => t.v[0].n[2] > -0.5));
  const t = [[q * 1.0, -w], [r - 0.03, -w], [r - 0.004, -w + 0.02], [r, -w + 0.045], [r, w - 0.045], [r - 0.004, w - 0.02], [r - 0.028, w], [q * 1.12, w - 0.002], [q * 1.0, w - 0.012]];
  out.push(...solid(new LatheGeometry(t.map(([a, b]) => new Vector2(a, b)), 28).rotateX(Math.PI / 2), 'tyre'));
  return pack(out);
}
