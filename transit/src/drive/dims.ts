// The strip's heights and sizes, in metres. No three.js here. map.ts holds what comes from the map.
import { BLOCK, CROSS, HOUSES } from './map.ts';

export { BLOCK };
/** The foot of the soil, and the top of a road over the ground. */
export const BASE = -4, ROAD = 0.06;
/** The street: half its roadway, the far side of its pavement, and the pavement's height. */
export const STREET = { half: 7.6, pave: 11.6, kerb: 0.15 };
/** The lanes of the street, by their middle. Cars keep right: east of the middle they drive north. */
export const LANES = { inner: 1.8, outer: 5.2 };
/** The roads run on past the block by this much, and fade there. */
export const MORE = 45;
/** Where the pavement is cut by a cross street, on one side of the Drive: from x to x. */
export const gaps = (side: 'west' | 'east'): [number, number][] => CROSS.flatMap(c => c[side] === null ? [] : [[c[side]! - c.wide / 2, c[side]! + c.wide / 2] as [number, number]]).sort((a, b) => a[0] - b[0]);
/** How far from the middle of the Drive the nearest house stands, on one side between two places. */
export function clear(side: 'west' | 'east', a: number, b: number): number {
  const s = side === 'east' ? 1 : -1;
  return Math.min(...HOUSES.filter(({ line }) => line[0][1] * s > 0 && line.some(p => p[0] > a) && line.some(p => p[0] < b)).flatMap(({ line }) => line.map(p => p[1] * s)));
}
/** The pieces between the gaps. */
export function kerbs(side: 'west' | 'east'): [number, number][] {
  const out: [number, number][] = [];
  let from = BLOCK.x0;
  for (const [a, b] of gaps(side)) { if (a > from) out.push([from, a]); from = Math.max(from, b); }
  if (from < BLOCK.x1) out.push([from, BLOCK.x1]);
  return out;
}
