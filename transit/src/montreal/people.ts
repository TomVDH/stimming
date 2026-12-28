// Who stands in the place, to show its size. No three.js here.
import type { Person } from '../../../shared/diorama/crowd.js';
import { nearest, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, ground, HALL, inHall, inWell, layer, NAVE, OUTLINES, PLATFORM, platformAt, RAIL, toRoad, VIADUCT } from './dims.ts';

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
/** How far a point lies outside an outline. It is 0 inside. */
const off = (p: Point, l: readonly Point[]) => within(p, l) ? 0 : nearest([...l, l[0]], p).d;
/** True where a person can stand under the sky: off the roads, the houses and the viaduct, and not on the soil that sinks. */
export const open = (p: Point) => p[0] > BLOCK.x0 + 1 && p[0] < BLOCK.x1 - 1 && p[1] > BLOCK.back + 1 && p[1] < BLOCK.front - 1 && ['lid', 'low'].includes(layer(...p)) && !inHall(...p)
  && toRoad(p) > 0.6 && toRoad(p) < 7 && OUTLINES.every(l => off(p, l) > 0.6) && off(p, VIADUCT) > 1;
const street = (p: Point) => ground(...p);
/** Where a person may stand, and how high: the platforms, the hall, the streets at the top, and those at the foot. */
const PLACES: { box: [number, number, number, number]; y: (p: Point) => number; free: (p: Point) => boolean }[] = [
  { box: [-270, 203, 0, 104], y: () => RAIL + PLATFORM, free: p => { const l = platformAt(p)?.line; return !!l && nearest([...l, l[0]], p).d > 0.8 && !inWell(...p, 0.4); } },
  { box: [NAVE.x0 + 1, NAVE.x1 - 1, NAVE.z0 + 1, NAVE.z1 - 1], y: () => HALL.floor, free: p => !inWell(...p, 0.6) },
  { box: [-46, 204, -23, 106], y: street, free: open },
  { box: [-274, -174, -79, 106], y: street, free: open },
];
const SHARE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3];
/** Puts up to count people in the place. */
export function standers(count: number): Person[] {
  return Array.from({ length: count }, (_, i) => {
    const { box: [a, b, c, d], y, free } = PLACES[SHARE[i % SHARE.length]], way = part(i, 3) * Math.PI * 2;
    for (let t = 0; t < 80; t++) {
      const p: Point = [a + (b - a) * part(i, 11 + t), c + (d - c) * part(i, 131 + t)];
      if (free(p)) return [{ x: p[0], y: y(p), z: p[1], dx: Math.cos(way), dz: Math.sin(way), size: 0.92 + 0.12 * part(i, 4), build: i % 3, pose: [0, 0, 1, 2, 0][Math.floor(part(i, 5) * 5)], seed: part(i, 6), ph: 0, gait: 0, state: 'wait', seen: 1 } as unknown as Person];
    }
    return [];
  }).flat();
}
