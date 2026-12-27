// The cycle paths: beside the slanted road, along the front, and from the station street down to the bicycles. Pure: no three.js here.
// The project shows cyclists on the slanted road and a level for bicycles. Where the paths and the ramp lie is a guess.
import { beside, fine, nearest } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, LOW, MORE, SLANT_AT, SLANT_WIDE, WELL } from './dims.ts';
import { lane } from './streets.ts';
import type { Lane } from './streets.ts';

/** The ramp down the well: the middle of it, its width, and the z of its top and its foot. */
export const RAMP = { x: 37.75, wide: 3.5, top: WELL.c, foot: 0.8 };
/** Turns each corner of a line into an arc of radius r, or a smaller one on a short piece. */
export function round(line: readonly Point[], r: number): Point[] {
  return line.flatMap((p, i) => {
    const a = line[i - 1], b = line[i + 1];
    if (!a || !b) return [p];
    const u = Math.hypot(p[0] - a[0], p[1] - a[1]), v = Math.hypot(b[0] - p[0], b[1] - p[1]), [ax, az, bx, bz] = [(p[0] - a[0]) / u, (p[1] - a[1]) / u, (b[0] - p[0]) / v, (b[1] - p[1]) / v];
    const turn = Math.atan2(ax * bz - az * bx, ax * bx + az * bz), cut = Math.min(r * Math.tan(Math.abs(turn) / 2), u / 2, v / 2), wide = cut / Math.tan(Math.abs(turn) / 2), side = Math.sign(turn);
    if (Math.abs(turn) < 0.02) return [p];
    // The arc's middle lies beside the point where the arc starts.
    const sx = p[0] - ax * cut, sz = p[1] - az * cut, mx = sx - az * wide * side, mz = sz + ax * wide * side, n = Math.max(3, Math.ceil(Math.abs(turn) * wide));
    return Array.from({ length: n + 1 }, (_, k): Point => { const t = turn * k / n, c = Math.cos(t), s = Math.sin(t), dx = sx - mx, dz = sz - mz; return [mx + dx * c - dz * s, mz + dx * s + dz * c]; });
  });
}
const { x: PX, z: PZ, dx: DX, dz: DZ, level } = SLANT_AT, SIDE = SLANT_WIDE / 2 - 1, WEST = BLOCK.x0 - 5, EAST = BLOCK.x1 + MORE + 2;
/** The point at height z on the path beside the slanted road. */
const beyond = (z: number): Point => { const t = (z - PZ - SIDE * DX) / DZ; return [PX - SIDE * DZ + t * DX, z]; };
/** Each path: its middle, how far its two lanes lie from it, half its width, and the height of its surface. */
export const PATHS = {
  // It leaves the slanted road before the buses turn, and goes on between the station and their first lane.
  slant: { line: round([[WEST, level + SIDE], beyond(level + SIDE), beyond(46), [-9, 65.5], [WEST, 65.5]], 9), off: 0.5, half: 1, y: 0.03 },
  front: { line: [[WEST, 105.8], [EAST, 105.8]] as Point[], off: 0.7, half: 1.4, y: 0.12 },
  park: { line: round([[EAST, -87.9], [88, -87.9], [88, -56], [RAMP.x, -56], [RAMP.x, RAMP.top]], 6), off: 0.9, half: 1.5, y: 0.12 },
} as const;
/** How far a point lies from the nearest path, or from the ramp and the way below it. */
const BELOW: Point[] = [[RAMP.x, RAMP.top], [RAMP.x, 2], [2, 2]];
export const offPaths = (p: Point) => Math.min(...[...Object.values(PATHS).map(({ line }) => line), BELOW].map(l => nearest(l, p).d));

export type Share = keyof typeof PATHS;
/** One way of a cyclist. ys is its height at each metre. The rider walks between the two lengths of walk. inside: it starts or ends by the racks. */
export interface Ride extends Lane { path: Share; ys: Float32Array; walk: [number, number]; inside: 'start' | 'end' | null }
const TOP = 5.2, FOOT = 2;
function ride(id: string, kind: Share, share: number, line: readonly Point[], more: Partial<Ride> = {}): Ride {
  const l = lane(id, 'cycle', share, TOP, beside(fine(line, 2), PATHS[kind].off));
  return { ...l, path: kind, ys: new Float32Array(l.long + 1).fill(PATHS[kind].y), walk: [Infinity, -Infinity], inside: null, ...more };
}
const back = (l: readonly Point[]) => [...l].reverse();
/** The middles of the ways between the racks that riders use, by x. */
const AISLES = [30.3, 16.3, 2.3];
/** Gives a way through the well its heights, and the part where the rider walks. */
function sink(r: Ride, inside: 'start' | 'end'): Ride {
  const n = r.long + 1, top = PATHS.park.y, at = (s: number) => [r.spots[2 * s], r.spots[2 * s + 1]], order = Array.from({ length: n }, (_, i) => inside === 'end' ? i : n - 1 - i), first = order.find(s => { const [x, z] = at(s); return z > RAMP.top && Math.abs(x - RAMP.x) < 2; })!;
  let low = false;
  for (const s of order) {
    if (inside === 'end' ? s < first : s > first) continue;
    const t = (at(s)[1] - RAMP.top) / (RAMP.foot - RAMP.top);
    low ||= t >= 1;
    r.ys[s] = low ? LOW.floor + 0.01 : top + (LOW.floor + 0.01 - top) * Math.max(0, t);
  }
  r.walk = inside === 'end' ? [first - 2, r.long] : [0, first + 2];
  r.inside = inside;
  return r;
}
const parks = AISLES.flatMap((x, i) => {
  const line = [...PATHS.park.line.slice(0, -1), ...round([[RAMP.x, -40], [RAMP.x, FOOT], [x, FOOT], [x, -8]], 1.6).slice(1)], out = sink(ride(`from the racks ${i + 1}`, 'park', 5, back(line)), 'start');
  // One who comes out crosses the lane of those who go in.
  let s = 0;
  while (out.spots[2 * s + 1] < -0.6) s++;
  out.gives.push({ key: 'racks', s, clear: 7 });
  return [sink(ride(`to the racks ${i + 1}`, 'park', 5, line), 'end'), out];
});
/** All the ways of the cyclists. */
export const RIDES: Ride[] = [
  ride('under the station', 'slant', 17, PATHS.slant.line), ride('to the square', 'slant', 17, back(PATHS.slant.line)),
  ride('front to the right', 'front', 18, PATHS.front.line), ride('front to the left', 'front', 18, back(PATHS.front.line)), ...parks,
];
