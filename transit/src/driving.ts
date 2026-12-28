// How all drive in the streets: each follows the one ahead, and waits before a junction until its way is free. Pure: no three.js here.
import { block, follow } from '../../shared/trafficsim.js';
import type { Ahead, Moves, Pose } from '../../shared/trafficsim.js';
import { look } from './sight.ts';
import { paceAt, poseAt } from './ways.ts';
import type { Spots } from './ways.ts';
import { heed } from './crossings.ts';
import type { Walk } from './crossings.ts';
import { lineOf } from './junctions.ts';
import type { Passer } from './junctions.ts';

/** The limit where a way has no other one: 30 km/h. */
export const LIMIT = 30 / 3.6;
/** One who drives. A way may have its own limit, top. */
export interface Drives extends Passer { route: Spots & Passer['route'] & { top?: number }; path: string }
const fore: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, aft = { ...fore };
/** The body and its doors follow the same two axles. */
export function onAxles(route: Spots, s: number, mid: number, axle: number, out: Pose) {
  poseAt(route, s - mid + axle, fore);
  poseAt(route, s - mid - axle, aft);
  const d = Math.hypot(fore.x - aft.x, fore.z - aft.z);
  out.x = (fore.x + aft.x) / 2;
  out.z = (fore.z + aft.z) / 2;
  out.dx = (fore.x - aft.x) / d;
  out.dz = (fore.z - aft.z) / d;
  return (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
}
/** Seconds that a driver thinks ahead, and metres, when it comes to a junction. */
const AHEAD = 1.5, NEAR = 5;
/** Moves one on by dt seconds. met are all that it may meet, and room is how near to its way another one is in the way. stop is where the front halts next. t is the time, and walks are the crossings now. */
export function drive(a: Drives, met: readonly Passer[], ahead: Ahead, k: Moves, room: number, t: number, dt: number, next: () => number, walks: readonly Walk[], stop = Infinity) {
  look(a, met, ahead, { sight: 45, near: room, step: 1.4 });
  // The crossings come first: only another vehicle, and not a line, keeps one off a crossing.
  heed({ s: a.s, v: a.v, long: a.long, out: false, parts: a.route.parts, rail: a.long > 20 }, walks, ahead);
  const line = lineOf(a);
  // It asks in time to drive on without a brake. Only the first one at a line asks, and nobody asks before its own stop.
  if (a.asked < 0 && line < a.v * a.v / (1.6 * k.b) + a.v * AHEAD + NEAR && ahead.gap > line && stop > a.s + line) a.asked = t;
  if (line < Infinity) block(ahead, Math.max(0.05, line + 0.6));
  if (stop < Infinity) block(ahead, stop - a.s);
  follow(a, ahead, k, paceAt(a.route, a.s, a.route.top ?? LIMIT, k, a.keen), dt, next);
}
