// The strip north of the trench: a path and bushes along its edge, a road in two halves with a planted strip between them, and gardens with houses. Pure: no three.js here.
// The houses' outlines and the street trees are the city's. The road, the hedges and the kind of planting are read from Street View (December 2020 and July 2024). The garden trees' places are a guess.
import { BLOCK, nearest, street, trench, within } from './dims.ts';
import { STREET } from './green.ts';
import type { Kind, Plant } from './green.ts';
import { NORTH, ROADS } from './map.ts';
import type { Point } from './map.ts';

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The rounded ends of the strip's ground, where the buses turn in from the Drive and out to Broadway: the middle of each bend, and its radius. */
export const TURN_IN = { x: -113.6, z: -78.7, r: 5.3 }, TURN_OUT = { x: 103, z: -79.6, r: 7 };
/** The strip's ground begins here, beside the Drive. */
export const START = TURN_IN.x - TURN_IN.r;
const bend = (x: number, { x: at, z, r }: typeof TURN_IN) => z - Math.sqrt(Math.max(0, r * r - (x - at) ** 2));
/** The road's two kerbs. The south one steps in where the trees do, and the north one near the lane. */
export const SOUTH_KERB = (x: number) => x < TURN_IN.x ? bend(x, TURN_IN) : x > TURN_OUT.x ? bend(x, TURN_OUT) : -84 - 2.6 * smooth(38, 52, x), NORTH_KERB = (x: number) => -96.8 + 2 * smooth(-86, -92, x);
/** The planted strip between the road's halves: its ends along x, and its half width round MIDDLE. Two gaps let cars and people over. */
export const MIDDLE = -91, ISLANDS: readonly [number, number][] = [[-31, -3], [0.5, 63], [78.5, BLOCK.x1]], HALF = 1.15;
/** The path beside the bushes, and the pavement in front of the gardens. */
export const PATH = [-80.7, -78.4], WALK = [-100.9, -99.2];
/** The lanes that lead into the gardens' side. */
export const LANES = ROADS.filter(r => r.kind === 'service' && r.line.some(p => p[1] < -98)).concat(ROADS.filter(r => r.line.every(p => p[1] < -110)));
const lane = (p: Point) => Math.min(...LANES.map(r => nearest(r.line, p).d - r.wide / 2));

/** One house: its walls' corners from the street's left, its eaves and its ridge over the ground, and its look. flat has no ridge. */
export interface House { line: Point[]; foot: number; eaves: number; ridge: number; flat: boolean; look: number }
/** The rectangle round an outline, along its longest side. The first side is the one nearest to the street, seen from there. */
function square(line: readonly Point[]): Point[] {
  const [a, b] = line.map((p, i): [Point, Point] => [p, line[(i + 1) % line.length]]).reduce((m, s) => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) > Math.hypot(m[1][0] - m[0][0], m[1][1] - m[0][1]) ? s : m), long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  const s = line.map(p => p[0] * u[0] + p[1] * u[1]), d = line.map(p => p[1] * u[0] - p[0] * u[1]), at = (i: number, j: number): Point => [i * u[0] - j * u[1], i * u[1] + j * u[0]], [s0, s1] = [Math.min(...s), Math.max(...s)];
  let [d0, d1] = [Math.min(...d), Math.max(...d)];
  // Where the outline has a corner less, the house is narrower on the side of the street.
  const share = Math.abs(line.reduce((sum, p, i) => { const q = line[(i + 1) % line.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2 / ((s1 - s0) * (d1 - d0));
  if (share < 0.9) { if (u[0] > 0) d1 = d0 + (d1 - d0) * share; else d0 = d1 - (d1 - d0) * share; }
  const box = [at(s0, d1), at(s1, d1), at(s1, d0), at(s0, d0)], south = box.map((p, i) => p[1] + box[(i + 1) % 4][1]), first = south.indexOf(Math.max(...south));
  return [0, 1, 2, 3].map(i => box[(first + i) % 4]);
}
const cut = (line: readonly Point[]) => line.some(([x, z]) => z < BLOCK.back + 0.3 || x > BLOCK.x1 - 0.3 || x < BLOCK.x0 + 0.3);
/** The houses. A pitched one that the block's edge would cut is left out. */
export const HOUSES: readonly House[] = NORTH.flatMap(({ high, pitched, line }, look): House[] => {
  if (pitched && cut(line)) return [];
  const own = pitched ? square(line) : line, foot = Math.min(...own.map(p => street(...p))), wide = pitched ? Math.min(Math.hypot(own[1][0] - own[0][0], own[1][1] - own[0][1]), Math.hypot(own[2][0] - own[1][0], own[2][1] - own[1][1])) : 0, rise = Math.min(high * 0.42, wide * 0.36);
  return [{ line: own, foot, eaves: high - rise, ridge: high, flat: !pitched, look }];
});
const outlines = HOUSES.map(h => [...h.line, h.line[0]]);
/** How far a point lies from the nearest house, and 0 in one. */
export const fromHouse = (p: Point) => Math.min(...outlines.map(l => within(p, l) ? 0 : nearest(l, p).d));

/** What closes the gardens to the street, from one end to the other along x. */
export type Edging = 'hedge' | 'red' | 'dark' | 'low' | 'open';
export const FRONT: readonly { from: number; to: number; kind: Edging }[] = [
  { from: -79.5, to: -66, kind: 'red' }, { from: -65, to: -53.5, kind: 'hedge' }, { from: -52, to: -41, kind: 'hedge' }, { from: -39.5, to: -31.5, kind: 'dark' }, { from: -30, to: 12, kind: 'open' },
  { from: 13.5, to: 26, kind: 'low' }, { from: 28, to: 41, kind: 'hedge' }, { from: 43, to: 63, kind: 'low' }, { from: 87, to: 105, kind: 'hedge' },
];
/** The line that they stand on. */
export const EDGE = -101.5;
/** The low clipped hedges on the planted strip, by x. */
export const BOXES: readonly [number, number][] = [[-29, -23], [-8.5, -4.5], [3, 12], [18, 25], [31, 47], [52, 61], [80, 92], [98, 108]];

const dice = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
/** The tall trees in the gardens, thick between the houses. */
export const GARDEN: readonly Plant[] = (() => {
  const next = dice(83), out: Plant[] = [];
  for (let i = 0; i < 2600 && out.length < 48; i++) {
    const x = BLOCK.x0 + 6 + next() * (BLOCK.x1 - BLOCK.x0 - 12), z = -103.2 - next() * (-BLOCK.back - 106), kind: Kind = next() < 0.62 ? 'round' : next() < 0.6 ? 'cone' : 'spread', high = kind === 'cone' ? 10 + 6 * next() : kind === 'round' ? 9 + 5 * next() : 5 + 3 * next(), r = high * (kind === 'cone' ? 0.21 : kind === 'round' ? 0.36 : 0.47);
    // The wood is thickest where no house stands on the street.
    if (next() > (x > -32 && x < 18 ? 1 : 0.45) || fromHouse([x, z]) < 0.62 * r + 0.8 || lane([x, z]) < 1.2 || z - r * 0.4 < BLOCK.back) continue;
    if (out.some(p => Math.hypot(p.x - x, p.z - z) < 0.3 * (p.high + high)) || STREET.some(p => Math.hypot(p.x - x, p.z - z) < 2.6)) continue;
    out.push({ x, z, foot: street(x, z), high, kind, back: true });
  }
  return out;
})();
/** The bushes along the trench's edge, and those in the open gardens. */
export const BUSHES: readonly Plant[] = (() => {
  const next = dice(89), out: Plant[] = [], put = (x: number, z: number, high: number) => { if (lane([x, z]) > 0.8 && fromHouse([x, z]) > 0.9) out.push({ x, z, foot: street(x, z) - 0.1, high, kind: 'laurel', back: true }); };
  for (let x = START + 1.8; x < BLOCK.x1 - 1.5; x += 1.5 + 0.9 * next()) if (Math.sin(x * 0.21) + Math.sin(x * 0.083 + 2) > -1.1) put(x, Math.min(trench(x).north - 0.75, PATH[1] + 1.4), 0.9 + 1.1 * next());
  for (let x = -30; x < 12; x += 1.7 + next()) put(x, EDGE - 0.6 - 1.6 * next(), 0.8 + 1.3 * next());
  for (const { from, to, kind } of FRONT) if (kind === 'low') for (let x = from + 1; x < to; x += 2 + 2 * next()) put(x, EDGE - 1.2 - 0.8 * next(), 0.7 + 0.8 * next());
  return out;
})();
