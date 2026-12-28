// The trolley wires over Broadway and the Drive: the posts, the cross wires between them, and the line over each way. Pure: no three.js here.
// The posts are the city's own lamp posts. The map says which streets have wires.
import type { Pose } from '../../../shared/trafficsim.js';
import { COACH } from '../../../shared/vehicles/sizes.js';
import { nearest, street, WAY } from './dims.ts';
import { BROADWAY, DRIVE, pose, ROUTES, WAYS, WEST } from './lanes.ts';
import type { WayId } from './lanes.ts';
import { POSTS, ROADS, TRACKS } from './map.ts';
import type { Point } from './map.ts';

export type Spot = [x: number, y: number, z: number];
/** The wires' height over the street, half the space of a pair, how far a pair lies to the left of its lane's middle, and how deep it hangs between two cross wires. */
export const WIRE = { high: COACH.pole.wire, apart: COACH.pole.apart, off: -0.7, sag: 0.12, clear: 0.55, post: 8.4, span: 7.6 };
const BIG = ROADS.filter(r => r.kind === 'primary' || r.kind === 'secondary'), UPPER = [TRACKS.upperWest, TRACKS.upperEast];
/** The nearest point of a line. */
function foot(line: readonly Point[], [x, z]: Point): Point {
  let best: Point = line[0], least = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], u = b[0] - a[0], v = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))), p: Point = [a[0] + u * t, a[1] + v * t], d = Math.hypot(p[0] - x, p[1] - z);
    if (d < least) { least = d; best = p; }
  }
  return best;
}
/** The place itself, or the nearest one that lies far metres past the kerb where the map puts it on a big street. */
export function offRoad(p: Point, far: number): Point {
  let q = p;
  for (const { line, wide } of BIG) {
    const f = foot(line, q), d = Math.hypot(q[0] - f[0], q[1] - f[1]), want = wide / 2 + far;
    if (d < want && d > 0.1) q = [f[0] + (q[0] - f[0]) * want / d, f[1] + (q[1] - f[1]) * want / d];
  }
  return q;
}
/** The posts. One that the map puts on the road moves out to the kerb. */
export const HOLDERS: readonly Point[] = POSTS.map(p => offRoad(p, 0.6));
/** How far the guideway overhead pushes the wires down. */
function drop(x: number, z: number) {
  const d = Math.min(...UPPER.map(l => nearest(l, [x, z]).d)), t = Math.min(1, Math.max(0, (26 - d) / 16));
  return Math.max(0, WIRE.high + WIRE.clear - (WAY.under - street(x, z))) * t * t * (3 - 2 * t);
}
/** Where the pieces a to b and c to d cross, as a share of the first, or -1. */
function cross(a: Point, b: Point, c: Point, d: Point) {
  const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]], w = [c[0] - a[0], c[1] - a[1]], n = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(n) < 1e-9) return -1;
  const t = (w[0] * v[1] - w[1] * v[0]) / n, h = (w[0] * u[1] - w[1] * u[0]) / n;
  return t >= 0 && t <= 1 && h >= 0 && h <= 1 ? t : -1;
}
/** The pairs of posts with a cross wire: each the nearest one over the street from the other. */
export const SPANS: readonly (readonly [Point, Point])[] = (() => {
  const mids = [BROADWAY, DRIVE, WEST], over = (a: Point, b: Point) => mids.some(l => l.some((q, i) => i > 0 && cross(l[i - 1], q, a, b) >= 0));
  const best = HOLDERS.map(p => HOLDERS.reduce<Point | null>((m, q) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); return q !== p && d < 32 && over(p, q) && (!m || d < Math.hypot(p[0] - m[0], p[1] - m[1])) ? q : m; }, null));
  return HOLDERS.flatMap((p, i) => { const q = best[i]; return q && best[HOLDERS.indexOf(q)] === p && HOLDERS.indexOf(q) > i ? [[p, q] as const] : []; });
})();

/** A pair of wires: a point for each metre of its way, with the way's heading there. hung holds the lengths under a cross wire. */
export interface Line { way: WayId; from: number; upTo: number; at: Pose[]; y: number[]; hung: number[] }
function lineOver(way: WayId, from = 0, upTo = WAYS[way].long, bend: (s: number, p: Pose) => void = () => {}): Line {
  const at: Pose[] = [], p: Pose = { x: 0, z: 0, dx: 1, dz: 0 };
  for (let s = 0; s <= Math.ceil(WAYS[way].long); s++) {
    pose(way, s, p);
    const q = { ...p, x: p.x - p.dz * WIRE.off, z: p.z + p.dx * WIRE.off };
    bend(s, q);
    at.push(q);
  }
  const hung: number[] = [];
  for (let s = Math.max(1, Math.ceil(from)); s < at.length && s <= upTo; s++) for (const [a, b] of SPANS) if (cross([at[s - 1].x, at[s - 1].z], [at[s].x, at[s].z], a, b) >= 0) hung.push(s);
  const y = at.map((q, s) => {
    const i = hung.findIndex(h => h > s), a = i > 0 ? hung[i - 1] : NaN, t = (s - a) / (hung[i] - a), deep = Math.min(1, ((hung[i] - a) / 33) ** 2) * WIRE.sag;
    return street(q.x, q.z) + WIRE.high - drop(q.x, q.z) - (i > 0 ? 4 * deep * t * (1 - t) : 0);
  });
  return { way, from, upTo, at, y, hung };
}
/** Writes the point of a line at s metres on its way to out. side is 0 for the middle, and -1 or 1 for the left or the right wire. */
export function onLine({ at, y }: Line, s: number, side: number, out: Spot): Spot {
  const u = Math.min(at.length - 1.001, Math.max(0, s)), i = Math.floor(u), t = u - i, p = at[i], q = at[i + 1], mix = (a: number, b: number) => a + (b - a) * t, o = side * WIRE.apart;
  out[0] = mix(p.x - p.dz * o, q.x - q.dz * o);
  out[1] = mix(y[i], y[i + 1]);
  out[2] = mix(p.z + p.dx * o, q.z + q.dx * o);
  return out;
}
const trolleys = Object.values(ROUTES).filter(r => r.bus !== 'rapid').map(r => r.way);
/** The line over each trolley route. */
export const LINES = Object.fromEntries(trolleys.map(way => [way, lineOver(way)])) as Partial<Record<WayId, Line>>;
/** The line over the left turn. It leaves the line of its street before the corner, and meets the Drive's line past it. */
export const TURN = (() => {
  const own = WAYS.eastLeftBus, [away, over] = [own.line - 46, own.line - 14], kerb = LINES.eastKerb!, shift = nearestOn(kerb, away) - away;
  let end = own.clear;
  const line = lineOver('eastLeftBus', away, own.long, (s, p) => {
    if (s > over || s < away) return;
    const t = (s - away) / (over - away), k = t * t * (3 - 2 * t), q = kerb.at[Math.round(s + shift)];
    p.x = q.x + (p.x - q.x) * k;
    p.z = q.z + (p.z - q.z) * k;
  });
  const north = LINES.northBus!;
  while (end < own.long && Math.min(...north.at.map(q => Math.hypot(q.x - line.at[Math.round(end)].x, q.z - line.at[Math.round(end)].z))) > 0.6) end++;
  line.upTo = Math.round(end);
  line.hung = line.hung.filter(s => s <= end);
  return line;
})();
/** The length on a line's way that lies nearest to the left turn's way at s. */
function nearestOn(line: Line, s: number) {
  const p = pose('eastLeftBus', s, { x: 0, z: 0, dx: 1, dz: 0 });
  return line.at.reduce((m, q, i) => Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(line.at[m].x - p.x, line.at[m].z - p.z) ? i : m, 0);
}
/** Where two lines cross: the point, and the heading of the first. */
export const CROSSINGS: { x: number; y: number; z: number; dx: number; dz: number }[] = (() => {
  const all = [...Object.values(LINES) as Line[], TURN], out: { x: number; y: number; z: number; dx: number; dz: number }[] = [], p: Spot = [0, 0, 0];
  const strand = (l: Line, side: number) => { const pts: Point[] = []; for (let s = Math.ceil(l.from); s <= Math.min(l.upTo, l.at.length - 1); s++) { onLine(l, s, side, p); pts.push([p[0], p[2]]); } return pts; };
  all.forEach((a, i) => { for (const b of all.slice(i + 1)) for (const m of [-1, 1]) for (const n of [-1, 1]) {
    const q = strand(a, m), r = strand(b, n);
    for (let j = 1; j < q.length; j++) for (let k = 1; k < r.length; k++) {
      if (Math.hypot(q[j][0] - r[k][0], q[j][1] - r[k][1]) > 3) continue;
      const t = cross(q[j - 1], q[j], r[k - 1], r[k]);
      if (t < 0) continue;
      const s = Math.ceil(a.from) + j - 1, h = a.at[s];
      out.push({ x: q[j - 1][0] + (q[j][0] - q[j - 1][0]) * t, y: a.y[s], z: q[j - 1][1] + (q[j][1] - q[j - 1][1]) * t, dx: h.dx, dz: h.dz });
    }
  } });
  return out;
})();

/** The angles of a pair of poles: out gets the point of the wires that they reach from their foot on the roof. s is about the foot's place on the way. */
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
