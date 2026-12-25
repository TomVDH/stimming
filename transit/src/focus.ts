// What a close view looks at: the point on a floor under the pointer. No three.js here.
import { BLOCK, FLOOR, SQUARE_BACK, STRIP, SUBWAY } from './dims.ts';

export interface Point { x: number; y: number; z: number }
// The floors that a ray can meet, each with its near and far z. All of them span the block in x.
const FLOORS = [
  [FLOOR.station, ...STRIP.station], [FLOOR.road, BLOCK.front, SQUARE_BACK], [FLOOR.concourse, BLOCK.front, BLOCK.back], ...(SUBWAY ? [[FLOOR.subB, BLOCK.front, BLOCK.back]] : []),
] as const;
/** The first floor point on the ray from a through b, or null when the ray meets no floor. */
export function floorHit(a: Point, b: Point): Point | null {
  let first = Infinity;
  for (const [y, near, far] of FLOORS) {
    const t = (y - a.y) / (b.y - a.y), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
    if (t > 0 && t < first && x > BLOCK.x0 && x < BLOCK.x1 && z < near && z > far) first = t;
  }
  return first === Infinity ? null : { x: a.x + (b.x - a.x) * first, y: a.y + (b.y - a.y) * first, z: a.z + (b.z - a.z) * first };
}
/** How much of the look-at point is the block's own, for a zoom: 1 from the first view on, 0 at the closest. */
export const share = (zoom: number, near: number) => Math.min(1, Math.max(0, (zoom - near) / (1 - near)));
/**
 * The focus for a zoom from one value to another that keeps hit still on the screen.
 * base is the block's own look-at point, and focus the present one.
 */
export function refocus(hit: Point, base: Point, focus: Point, from: number, to: number, near: number): Point {
  const w0 = share(from, near), w1 = share(to, near), f = to / from;
  if (w1 === 1) return { ...focus };
  const on = (k: 'x' | 'y' | 'z') => (hit[k] + f * (focus[k] + (base[k] - focus[k]) * w0 - hit[k]) - base[k] * w1) / (1 - w1);
  return { x: on('x'), y: on('y'), z: on('z') };
}
