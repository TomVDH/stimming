// Who stands in the place, to show its size. No three.js here.
import type { Person } from '../../../shared/diorama/crowd.js';
import { nearest, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BERRI, BLOCK, COLUMNS, ground, HALL, houseAt, LEVELS, MAISON, PLATFORMS, ROOMS, sinks, toRoad } from './dims.ts';

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
const clear = (p: Point) => COLUMNS.every(c => Math.max(Math.abs(c.x - p[0]), Math.abs(c.z - p[1])) > 0.95);
const platform = (line: keyof typeof ROOMS) => { const { x0, x1, z0, z1 } = ROOMS[line], y = LEVELS[line].platform; return { box: [x0 + 1, x1 - 1, z0 + 1, z1 - 1], y: () => y, free: (p: Point) => clear(p) && PLATFORMS.some(l => l.line === line && within(p, l.outline) && nearest([...l.outline, l.outline[0]], p).d > 0.7) } as const; };
/** True on the pavement of a street that stays when the ground sinks. */
export const open = (p: Point) => sinks(...p) === 'solid' && toRoad(p) > 0.6 && !houseAt(p);
const street = { y: (p: Point) => ground(...p), free: open };
/** Where a person may stand, and how high: the platforms, the hall, and the two streets over the station. */
const PLACES: { box: readonly [number, number, number, number]; y: (p: Point) => number; free: (p: Point) => boolean }[] = [
  platform('orange'), platform('green'), platform('yellow'),
  { box: [HALL.x0 + 1, HALL.x1 - 1, HALL.z0 + 1, HALL.z1 - 1], y: () => HALL.floor, free: p => clear(p) && Math.hypot(p[0] - (HALL.x0 + HALL.x1) / 2, p[1] - (HALL.z0 + HALL.z1) / 2) > 3 },
  { box: [BLOCK.x0 + 1, BLOCK.x1 - 1, BERRI.z0 + 1, BERRI.z1 - 1], ...street }, { box: [MAISON.x0 + 1, MAISON.x1 - 1, BLOCK.back + 1, BLOCK.front - 1], ...street },
];
const SHARE = [0, 0, 1, 1, 2, 2, 3, 3, 4, 5];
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
