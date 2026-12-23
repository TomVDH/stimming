/* ---------- shapes: paths of [x, y, z] in divisions ---------- */
import { clamp, TAU } from '../util.ts';
import { type Knot, type Shape, type Vec2 } from '../types.ts';
import { KNOT_AMP, N } from './space.ts';
import { now } from '../main.ts';
export function poly(n: number, rot = Math.PI / 2): Vec2[] {
  return Array.from({ length: n }, (_, i) => { const a = rot + i * TAU / n; return [Math.cos(a), Math.sin(a)]; });
}
export function curve<T>(n: number, fn: (u: number) => T): T[] { return Array.from({ length: n }, (_, i) => fn(TAU * i / n)); }
export const dist = (a: number[], b: number[]) => Math.hypot(...a.map((v, d) => b[d] - v));
// Arc-length resampling along a path; a closed path wraps to its start.
export function resample(pts: number[][], n: number, closed: boolean) {
  const m = pts.length, segs = closed ? m : m - 1, cum = [0];
  for (let i = 0; i < segs; i++) cum.push(cum[i] + dist(pts[i], pts[(i + 1) % m]));
  const total = cum[segs], out: number[][] = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const at = closed ? (k / n) * total : (k / (n - 1)) * total;
    while (j < segs - 1 && cum[j + 1] < at) j++;
    const a = pts[j], b = pts[(j + 1) % m], t = clamp((at - cum[j]) / Math.max(cum[j + 1] - cum[j], 1e-9));
    out.push(a.map((v, d) => v + (b[d] - v) * t));
  }
  return { pts: out, perim: total };
}
// The beam slows through each turn, so corners and stroke ends burn bright.
// DWELL is the extra path, in divisions, spent per radian of turn.
export const DWELL = 0.45;
export function turnAt(a: number[], b: number[], c: number[]) {
  const u = b.map((v, d) => v - a[d]), w = c.map((v, d) => v - b[d]);
  const lu = Math.hypot(...u), lw = Math.hypot(...w);
  if (lu < 1e-9 || lw < 1e-9) return 0;
  return Math.acos(clamp(u.reduce((s, v, d) => s + v * w[d], 0) / (lu * lw), -1, 1));
}
export function retime({ pts, perim }: { pts: number[][]; perim: number }) {
  const n = pts.length, ds = perim / n, turn = new Float32Array(n), cum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) turn[i] = turnAt(pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n]);
  for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + ds + DWELL * (turn[i] + turn[(i + 1) % n]) / 2;
  const loop = new Float32Array(N * 3), total = cum[n];
  let j = 0;
  for (let k = 0; k < N; k++) {
    const at = (k / N) * total;
    while (j < n - 1 && cum[j + 1] < at) j++;
    const t = clamp((at - cum[j]) / Math.max(cum[j + 1] - cum[j], 1e-9)), a = pts[j], b = pts[(j + 1) % n];
    for (let d = 0; d < 3; d++) loop[3 * k + d] = a[d] + (b[d] - a[d]) * t;
  }
  return { loop, perim };
}
// A stroke closes when its end comes back near its start.
export const pathLen = (pts: Vec2[]) => pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1], p) : 0), 0);
// The knot path length over one base cycle, in divisions.
export function knotPerim(k: Knot) {
  let s = 0, px = 0, py = 0;
  for (let i = 0; i <= 2000; i++) {
    const u = TAU * i / 2000, x = KNOT_AMP * Math.sin(k.a * u + Math.PI / 4), y = KNOT_AMP * Math.sin(k.b * u);
    if (i) s += Math.hypot(x - px, y - py);
    px = x; py = y;
  }
  return s;
}

// A shape is one closed 3D loop, an offset on the face, and its birth time.
export function makeShape(path: number[][], { off = [0, 0], flat = false }: { off?: Vec2; flat?: boolean } = {}): Shape {
  return { ...retime(resample(path, 2 * N, true)), off, flat, grow0: now() };
}
// A flat outline becomes a solid: a front face, a back face, and struts at the corners.
// An open stroke becomes a ribbon: out along the front, back along the rear.
export function extrude(outline: number[][], closed: boolean): Shape {
  const { pts } = resample(outline, 240, closed), m = pts.length;
  const cx = pts.reduce((s, p) => s + p[0], 0) / m, cy = pts.reduce((s, p) => s + p[1], 0) / m;
  const rms = Math.sqrt(pts.reduce((s, p) => s + (p[0] - cx) ** 2 + (p[1] - cy) ** 2, 0) / m);
  const d = Math.max(0.6, 0.38 * rms);
  // A corner is a sharp turn over a short window, and a local peak.
  const ang = (i: number) => turnAt(pts[(i - 3 + m) % m], pts[i], pts[(i + 3) % m]);
  let struts: number[] = [];
  for (let i = closed ? 0 : 3; i < (closed ? m : m - 3); i++) {
    const t = ang(i);
    if (t > 0.6 && t >= ang((i + 1) % m) && t >= ang((i - 1 + m) % m) && (!struts.length || i - struts[struts.length - 1] > 6)) struts.push(i);
  }
  // A smooth outline gets evenly spaced struts instead.
  if (struts.length < 3) struts = closed ? Array.from({ length: 8 }, (_, k) => Math.floor((k * m) / 8)) : [Math.floor(m / 3), Math.floor((2 * m) / 3)];
  const at = new Set(struts), F = (p: number[]) => [p[0] - cx, p[1] - cy, d], B = (p: number[]) => [p[0] - cx, p[1] - cy, -d];
  const path: number[][] = [];
  if (closed) {
    const s0 = struts[0];
    for (let k = 0; k <= m; k++) { const p = pts[(s0 + k) % m]; path.push(F(p)); if (k > 0 && k < m && at.has((s0 + k) % m)) path.push(B(p), F(p)); }
    for (let k = 0; k <= m; k++) path.push(B(pts[(s0 + k) % m]));
  } else {
    for (let i = 0; i < m; i++) { const p = pts[i]; path.push(F(p)); if (at.has(i)) path.push(B(p), F(p)); }
    for (let i = m - 1; i >= 0; i--) path.push(B(pts[i]));
  }
  return makeShape(path, { off: [cx, cy] });
}
// While the pen moves, the open stroke plays flat, out and back.
export function flatStroke(pts: Vec2[]): Shape {
  const path = pts.concat(pts.slice(1, -1).reverse()).map(p => [p[0], p[1], 0]);
  return makeShape(path, { flat: true });
}
export function fromStroke(pts: Vec2[]): Shape {
  const a = pts[0], b = pts[pts.length - 1], gap = dist(a, b);
  const closed = pts.length > 3 && gap < Math.max(0.5, 0.12 * pathLen(pts));
  return extrude(closed && gap < 0.2 ? pts.slice(0, -1) : pts, closed);
}
export const PRESETS = [
  // A cube; the walk covers all twelve edges.
  () => {
    const v = [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]].map(p => p.map(c => c * 2));
    return makeShape([0, 1, 2, 3, 0, 4, 5, 6, 7, 4, 5, 1, 2, 6, 7, 3].map(i => v[i]));
  },
  // A five-point star, pushed out into a prism.
  () => extrude(poly(10).map((p, i) => [p[0] * (i % 2 ? 1.6 : 4), p[1] * (i % 2 ? 1.6 : 4)]), true),
  // A trefoil knot.
  () => makeShape(curve(480, u => [1.2 * (Math.sin(u) + 2 * Math.sin(2 * u)), 1.2 * (Math.cos(u) - 2 * Math.cos(2 * u)), -1.2 * Math.sin(3 * u)])),
  // A coil spring with a rod down its middle.
  () => {
    const path = Array.from({ length: 560 }, (_, i) => { const u = i / 559, a = TAU * 7 * u; return [2.2 * Math.cos(a), -3.4 + 6.8 * u, 2.2 * Math.sin(a)]; });
    return makeShape(path.concat([[0, 3.4, 0], [0, -3.4, 0]]));
  },
  // A heart, pushed out.
  () => extrude(curve(240, u => [0.22 * 16 * Math.sin(u) ** 3, 0.21 * (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) + 0.5]), true),
  // A square pyramid; the walk covers all eight edges.
  () => {
    const b = [[-2.2, -1.8, -2.2], [2.2, -1.8, -2.2], [2.2, -1.8, 2.2], [-2.2, -1.8, 2.2]], A = [0, 2.8, 0];
    return makeShape([b[0], b[1], b[2], b[3], b[0], A, b[1], b[2], A, b[3]]);
  },
  // A lightning bolt, as a ribbon.
  () => extrude([[-1.2, 4.2], [1.6, 0.8], [-0.9, 0.4], [2.2, -4.2]], false),
];
