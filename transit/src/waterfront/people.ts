// Who stands in the place, to show its size. No three.js here.
import type { Person } from '../../../shared/diorama/crowd.js';
import { nearest, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, PIER, PLATFORM, PLAZA, STAIRS, street, wall } from './dims.ts';
import { COACH, LOTS, METRO, PIER as RAFT, PLAZA as DECK, ROADS, STATION, TERMINAL, TOWERS } from './map.ts';

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
/** True where a person can stand in the street: on a pavement, and in no house. */
export const paved = (p: Point) => p[1] < BLOCK.front - 1 && p[1] > wall(p[0]).top + 1 && ROADS.every(r => nearest(r.line, p).d > r.wide / 2 + 0.6)
  && [STATION, LOTS[0], ...TOWERS.map(t => t.line)].every(l => !within(p, l) && nearest([...l, l[0]], p).d > 0.7);
const stairs = (p: Point) => STAIRS.some(({ a, b, wide }) => nearest([a, b], p).d < wide / 2 + 0.5);
/** Where a person may stand, and how high: the street, the two platforms, the plaza and the pier. */
const PLACES: { box: [number, number, number, number]; y: (x: number, z: number) => number; free: (p: Point) => boolean }[] = [
  { box: [BLOCK.x0, 98, 55, BLOCK.front], y: street, free: paved },
  { box: [-64, -30, 22, 32], y: () => PLATFORM.metro, free: p => within(p, METRO) && nearest([...METRO, METRO[0]], p).d > 0.8 && !stairs(p) },
  { box: [-64, 109, 9, 25], y: () => PLATFORM.coach, free: p => within(p, COACH) && nearest([...COACH, COACH[0]], p).d > 0.8 && !stairs(p) },
  { box: [-64, -29, -51, 47], y: () => PLAZA.top, free: p => within(p, DECK) && nearest([...DECK, DECK[0]], p).d > 1 },
  { box: [36, 144, -192, -80], y: () => PIER.deck, free: p => within(p, RAFT) && !within(p, TERMINAL) && nearest([...RAFT, RAFT[0]], p).d > 0.8 && nearest([...TERMINAL, TERMINAL[0]], p).d > 0.8 },
];
const SHARE = [0, 0, 0, 0, 1, 1, 2, 2, 2, 3];
/** Puts up to count people in the place. */
export function standers(count: number): Person[] {
  return Array.from({ length: count }, (_, i) => {
    const { box: [a, b, c, d], y, free } = PLACES[SHARE[i % SHARE.length]], way = part(i, 3) * Math.PI * 2;
    for (let t = 0; t < 80; t++) {
      const p: Point = [a + (b - a) * part(i, 11 + t), c + (d - c) * part(i, 131 + t)];
      if (free(p)) return [{ x: p[0], y: y(...p), z: p[1], dx: Math.cos(way), dz: Math.sin(way), size: 0.92 + 0.12 * part(i, 4), build: i % 3, pose: [0, 0, 1, 2, 0][Math.floor(part(i, 5) * 5)], seed: part(i, 6), ph: 0, gait: 0, state: 'wait', seen: 1 } as unknown as Person];
    }
    return [];
  }).flat();
}
