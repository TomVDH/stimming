// Who stands in the place, to show its size. No three.js here.
import { edges, HALL, lower, LOWER, street, UPPER } from './dims.ts';
import { KERB, square } from './lanes.ts';
import { STATION } from './map.ts';
import type { Point } from './map.ts';

export interface Stander { x: number; y: number; z: number; dx: number; dz: number; size: number; build: number; pose: number; seed: number; ph: number; gait: number; state: 'wait'; seen: number }
const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
const on = (line: readonly Point[], u: number, v: number): Point => { const m = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return m(m(line[0], line[1], u), m(line[3], line[2], u), v); };
/** Puts count people on both stations and on the pavements at the corner. */
export function standers(count: number): Stander[] {
  return Array.from({ length: count }, (_, i) => {
    const u = part(i, 1), v = part(i, 2), way = part(i, 3) * Math.PI * 2, where = i % 5;
    let x: number, y: number, z: number;
    if (where < 2) { [x, z] = on(where ? STATION.outer : STATION.island, 0.04 + 0.92 * u, 0.15 + 0.7 * v); y = UPPER; } else if (where === 2) {
      x = LOWER.x0 + 3 + u * 84; z = v < 0.5 ? edges(x).north + 1.1 : edges(x).south - 1.1; y = lower(x);
    } else if (where === 3) { x = HALL.x0 + 1.5 + u * 11; z = -30 - v * 34; y = HALL.y; } else {
      // The pavement along the Drive, south of the corner.
      [x, z] = square(KERB.drive + 0.8 + v * 1.8, KERB.broadway + 5 + u * 32); y = street(x, z);
    }
    return { x, y, z, dx: Math.cos(way), dz: Math.sin(way), size: 0.92 + 0.12 * part(i, 4), build: i % 3, pose: [0, 0, 1, 2, 0][Math.floor(part(i, 5) * 5)], seed: part(i, 6), ph: 0, gait: 0, state: 'wait', seen: 1 };
  });
}
