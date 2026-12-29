// Trolley wires for any place: the cross wires between posts, the pair of wires over a way, and where the poles of a bus reach it. Pure: no three.js here.
import type { Pose } from '../../shared/trafficsim.js';
import { COACH } from '../../shared/vehicles/sizes.js';
import type { Point } from './lines.ts';

export type Spot = [x: number, y: number, z: number];
/** The wires' height over the street, half the space of a pair, how far a pair lies to the left of its lane's middle, how deep it hangs between two cross wires, and the heights of a post and of its cross wire. */
export const WIRE = { high: COACH.pole.wire, apart: COACH.pole.apart, off: -0.7, sag: 0.12, post: 8.4, span: 7.6 };
/** Where the pieces a to b and c to d cross, as a share of the first, or -1. */
export function cross(a: Point, b: Point, c: Point, d: Point): number {
  const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]], w = [c[0] - a[0], c[1] - a[1]], n = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(n) < 1e-9) return -1;
  const t = (w[0] * v[1] - w[1] * v[0]) / n, h = (w[0] * u[1] - w[1] * u[0]) / n;
  return t >= 0 && t <= 1 && h >= 0 && h <= 1 ? t : -1;
}
/** A cross wire from one post to another. */
export type Span = readonly [Point, Point];
/** The pairs of posts with a cross wire: each is the nearest one over a street from the other. mids are the streets' middle lines. */
export function spansOver(posts: readonly Point[], mids: readonly (readonly Point[])[], far = 32): Span[] {
  const long = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]), over = (a: Point, b: Point) => mids.some(l => l.some((q, i) => i > 0 && cross(l[i - 1], q, a, b) >= 0));
  const best = posts.map(p => posts.reduce<Point | null>((m, q) => q !== p && long(p, q) < far && over(p, q) && (!m || long(p, q) < long(p, m)) ? q : m, null));
  return posts.flatMap((p, i) => { const q = best[i], k = q ? posts.indexOf(q) : -1; return q && k > i && best[k] === p ? [[p, q] as const] : []; });
}

/** A pair of wires: a point for each metre of its way, with the way's heading there. It is drawn between from and upTo. hung holds the lengths under a cross wire. */
export interface Line { from: number; upTo: number; at: Pose[]; y: number[]; hung: number[] }
/** Hangs a line over a way of long metres. pose reads the way, and street gives the road's height. */
export function lineOver({ long, pose, street, spans, from = 0, upTo = long }: { long: number; pose: (s: number, out: Pose) => Pose; street: (x: number, z: number) => number; spans: readonly Span[]; from?: number; upTo?: number }): Line {
  const at = Array.from({ length: Math.ceil(long) + 1 }, (_, s): Pose => { const p = pose(s, { x: 0, z: 0, dx: 1, dz: 0 }); return { ...p, x: p.x - p.dz * WIRE.off, z: p.z + p.dx * WIRE.off }; }), hung: number[] = [];
  // A cross wire right over a metre point counts once.
  for (let s = Math.max(1, Math.ceil(from)); s < at.length && s <= upTo; s++) if (hung[hung.length - 1] !== s - 1 && spans.some(([a, b]) => cross([at[s - 1].x, at[s - 1].z], [at[s].x, at[s].z], a, b) >= 0)) hung.push(s);
  const y = at.map((q, s) => {
    const i = hung.findIndex(h => h > s), a = i > 0 ? hung[i - 1] : NaN, t = (s - a) / (hung[i] - a), deep = Math.min(1, ((hung[i] - a) / 33) ** 2) * WIRE.sag;
    return street(q.x, q.z) + WIRE.high - (i > 0 ? 4 * deep * t * (1 - t) : 0);
  });
  return { from, upTo, at, y, hung };
}
/** Writes the point of a line at s metres on its way to out. side is 0 for the middle, and -1 or 1 for the left or the right wire. */
export function onLine({ at, y }: Line, s: number, side: number, out: Spot): Spot {
  const u = Math.min(at.length - 1.001, Math.max(0, s)), i = Math.floor(u), t = u - i, p = at[i], q = at[i + 1], mix = (a: number, b: number) => a + (b - a) * t, o = side * WIRE.apart;
  out[0] = mix(p.x - p.dz * o, q.x - q.dz * o);
  out[1] = mix(y[i], y[i + 1]);
  out[2] = mix(p.z + p.dx * o, q.z + q.dx * o);
  return out;
}
/** Where two lines cross: the point, and the heading of the first. */
export interface Plate { x: number; y: number; z: number; dx: number; dz: number }
export function platesOf(lines: readonly Line[]): Plate[] {
  const strand = (l: Line, side: number) => { const pts: Point[] = [], p: Spot = [0, 0, 0]; for (let s = Math.ceil(l.from); s <= Math.min(l.upTo, l.at.length - 1); s++) { onLine(l, s, side, p); pts.push([p[0], p[2]]); } return pts; }, out: Plate[] = [];
  lines.forEach((a, i) => { for (const b of lines.slice(i + 1)) for (const m of [-1, 1]) for (const n of [-1, 1]) {
    const q = strand(a, m), r = strand(b, n);
    for (let j = 1; j < q.length; j++) for (let k = 1; k < r.length; k++) {
      if (Math.hypot(q[j][0] - r[k][0], q[j][1] - r[k][1]) > 3) continue;
      const t = cross(q[j - 1], q[j], r[k - 1], r[k]), s = Math.ceil(a.from) + j - 1, h = a.at[s];
      if (t >= 0) out.push({ x: q[j - 1][0] + (q[j][0] - q[j - 1][0]) * t, y: a.y[s], z: q[j - 1][1] + (q[j][1] - q[j - 1][1]) * t, dx: h.dx, dz: h.dz });
    }
  } });
  return out;
}
/** Writes the point of the wires that a pair of poles reaches to out. The foot on the roof is at x, y and z, about s metres along the way. */
export function reach(line: Line, s: number, [x, y, z]: Spot, out: Spot): Spot {
  const { long } = COACH.pole;
  let back = Math.sqrt(long * long - 4);
  // The lane is nearly straight over one pole's length, so a few steps find the point.
  for (let i = 0; i < 4; i++) {
    onLine(line, s - back, 0, out);
    back += long - Math.hypot(out[0] - x, out[1] - y, out[2] - z);
  }
  return onLine(line, s - back, 0, out);
}
