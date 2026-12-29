// A way for road vehicles as points, one for each metre, for any place on a map. Pure: no three.js here.
import type { Moves, Pose } from '../../shared/trafficsim.js';
import { path } from './lines.ts';
import type { Point } from './lines.ts';

/** The points of a way: x, then z. long is its length, and bend how the way turns there, as one over the radius. */
export interface Spots { spots: Float32Array; long: number; bend: Float32Array }
/** Measures a line, metre by metre. */
export function spotsOn(line: readonly Point[]): Spots {
  const way = path(line), n = Math.floor(way.long) + 1, spots = new Float32Array(2 * n), bend = new Float32Array(n);
  for (let s = 0; s < n; s++) { const p = way.at(s); spots[2 * s] = p.x; spots[2 * s + 1] = p.z; }
  // How much the way turns in 6 m.
  for (let s = 0; s < n; s++) {
    const a = 2 * Math.max(0, s - 3), b = 2 * s, c = 2 * Math.min(n - 1, s + 3), u = Math.atan2(spots[b + 1] - spots[a + 1], spots[b] - spots[a]), v = Math.atan2(spots[c + 1] - spots[b + 1], spots[c] - spots[b]);
    bend[s] = s < 3 || s > n - 4 ? 0 : Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) / 3;
  }
  return { spots, long: n - 1, bend };
}
/** Reads the point and the heading at s metres. It runs straight on past both ends, or round. */
export function poseAt({ spots, long, round = false }: { spots: Float32Array; long: number; round?: boolean }, s: number, out: Pose): Pose {
  if (round) s = (s % long + long) % long;
  const i = Math.min(long - 1, Math.max(0, Math.floor(s))), k = 2 * i, dx = spots[k + 2] - spots[k], dz = spots[k + 3] - spots[k + 1], t = s - i, d = Math.hypot(dx, dz) || 1;
  return Object.assign(out, { x: spots[k] + dx * t, z: spots[k + 1] + dz * t, dx: dx / d, dz: dz / d });
}
/** The speed that a driver takes at s: the road's top speed, and less before a bend. keen is the driver, about 1. */
export function paceAt({ bend }: Spots, s: number, top: number, k: Moves, keen: number): number {
  const i = Math.max(0, Math.floor(s));
  let v = top * keen;
  for (let d = -2; d < 26; d += 2) { const b = bend[i + d]; if (b > 0.004) v = Math.min(v, Math.sqrt(k.side * keen / b + 1.5 * k.b * Math.max(0, d))); }
  return v;
}
