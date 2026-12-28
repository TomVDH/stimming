// Who stands in the place, to show its size. No three.js here.
import type { Person } from '../../../shared/diorama/crowd.js';
import { nearest, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, DAM, METRO_ISLES, METRO_Y, PLATFORMS, STEPS, WALK, wellOf, WELLS } from './dims.ts';
import { BOLLARDS, ENTRY, HOUSE, OFFICE, PAVED, STANDS, TRAMS } from './map.ts';
import { BUS_STOPS, ROAD_SIGNS, SPANS } from './streets.ts';

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
const by = (l: readonly Point[], p: Point) => nearest([...l, l[0]], p).d, THIN: Point[] = [...BOLLARDS, ...SPANS.flat(), ...[...ROAD_SIGNS, ...BUS_STOPS].map((s): Point => [s.x, s.z])], HOLES = STEPS.filter(s => s.high === 0).map(wellOf);
/** True where a person can stand in the open: on the pale stone of the square, and off the tram tracks. */
export const paved = (p: Point) => p[1] > 40 && p[1] < BLOCK.front - 1 && !within(p, HOUSE) && by(HOUSE, p) > 0.8 && !within(p, OFFICE.line) && by(OFFICE.line, p) > 0.8 && !within(p, ENTRY) && by(ENTRY, p) > 0.8
  && PAVED.every(s => !within(p, s.line)) && TRAMS.every(l => nearest(l, p).d > 1.9) && STANDS.every(l => !within(p, l)) && HOLES.every(l => !within(p, l) && by(l, p) > 0.6) && THIN.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.6)
  // The Weena's tunnel lies open on both sides, and columns stand under the hall's two feet.
  && !(p[1] > 197 && p[1] < 226 && (p[0] < 108 || p[0] > 241)) && Math.hypot(p[0] - 124.5, p[1] - 112) > 3 && Math.hypot(p[0] - 203.4, p[1] - 142) > 4;
/** True inside the hall, clear of the shops, the ramp and the stairs. */
export const inHall = (p: Point) => within(p, HOUSE) && p[1] > 62 && by(HOUSE, p) > 0.8 && HOLES.every(l => !within(p, l) && by(l, p) > 0.6);
/** Where a person may stand, and how high: the square, the hall, the platforms and the metro. */
const PLACES: { box: [number, number, number, number]; y: number; free: (p: Point) => boolean }[] = [
  { box: [105, 238, 40, BLOCK.front], y: 0, free: paved },
  { box: [125, 206, 62, 114], y: 0, free: inHall },
  { box: [BLOCK.x0 + 1, BLOCK.x1 - 1, -110, 27], y: DAM.platform, free: p => PLATFORMS.some(q => p[0] > q.x0 + 1 && p[0] < q.x1 - 1 && p[1] > q.back + 0.9 && p[1] < q.front - 0.9) && WELLS.every(l => !within(p, l) && by(l, p) > 0.6) && !(p[0] > WALK.x1 - 0.5 && p[0] < WALK.foot + 1) },
  { box: [92, 202, 60, 125], y: METRO_Y.platform, free: p => METRO_ISLES.some(l => within(p, l) && by(l, p) > 0.8) && STEPS.every(({ a, b, wide }) => nearest([a, b], p).d > wide / 2 + 0.6) },
];
const SHARE = [0, 0, 0, 1, 1, 2, 2, 2, 2, 3];
/** Puts up to count people in the place. */
export function standers(count: number): Person[] {
  return Array.from({ length: count }, (_, i) => {
    const { box: [a, b, c, d], y, free } = PLACES[SHARE[i % SHARE.length]], way = part(i, 3) * Math.PI * 2;
    for (let t = 0; t < 80; t++) {
      const p: Point = [a + (b - a) * part(i, 11 + t), c + (d - c) * part(i, 131 + t)];
      if (free(p)) return [{ x: p[0], y, z: p[1], dx: Math.cos(way), dz: Math.sin(way), size: 0.92 + 0.12 * part(i, 4), build: i % 3, pose: [0, 0, 1, 2, 0][Math.floor(part(i, 5) * 5)], seed: part(i, 6), ph: 0, gait: 0, state: 'wait', seen: 1 } as unknown as Person];
    }
    return [];
  }).flat();
}
