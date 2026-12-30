// Who stands in the place, to show its size. No three.js here.
import type { Person } from '../../../shared/diorama/crowd.js';
import { nearest, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, CITY, climb, ground, RAIL, toRoad, toTrack } from './dims.ts';
import { CATHEDRAL, DECK, ENTRANCE, HOUSES, LAWNS, PLATFORMS, SHEDS, STOPS, TERRACE, WELLS } from './map.ts';

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
/** How far a point lies outside an outline. It is 0 inside. */
const off = (p: Point, l: readonly Point[]) => within(p, l) ? 0 : nearest([...l, l[0]], p).d;
const WALLS = [CATHEDRAL, ENTRANCE, ...LAWNS, ...HOUSES.map(h => h.line), ...SHEDS];
/** True where a person can stand under the sky: off the roads and the houses, and not at an edge. */
export const open = (p: Point) => Math.abs(p[0] + 80) < 229 && p[1] > BLOCK.back + 1 && p[1] < BLOCK.front - 1 && toRoad(p) > 0.8
  && WALLS.every(l => off(p, l) > 0.8) && DECK.every(l => off(p, l) > 1.2) && (climb(p) !== null || TERRACE.every(l => nearest([...l, l[0]], p).d > 0.9));
/** Where a person may stand, and how high: the square, the stairs, the terrace, the platforms, the quay and the Stadtbahn. */
const PLACES: { box: [number, number, number, number]; y: (p: Point) => number; free: (p: Point) => boolean }[] = [
  { box: [40, 122, -24, 64], y: ground, free: open },
  { box: [27, 97, -40, -24], y: ground, free: p => climb(p) !== null && open(p) },
  { box: [-65, 149, -154, -36], y: ground, free: p => open(p) && ground(p) > 4 },
  { box: [-150, 60, -90, 64], y: p => RAIL + PLATFORMS.find(l => within(p, l.line))!.high, free: p => PLATFORMS.some(l => within(p, l.line) && nearest([...l.line, l.line[0]], p).d > 0.9) && toTrack(p) > 2.2 && WELLS.every(l => off(p, l) > 0.5) },
  { box: [-277, -265, -154, 64], y: ground, free: open },
  { box: [79, 149, -63, -35], y: () => CITY.platform, free: p => STOPS.some(l => within(p, l) && nearest([...l, l[0]], p).d > 0.8) },
];
const SHARE = [0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 4, 5];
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
