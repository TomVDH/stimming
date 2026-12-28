// The city square as it is today: trees, planted beds, cycle paths, road paint and terraces, and the trees round the station. Pure: no three.js here.
// The cycle paths, the zebras and one bed are on the map. The other beds, the trees and the terraces are placed by eye after Street View (April 2026).
import { fine, nearest, path, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BEHIND, BLOCK, MORE, PILLAR, SQUARE, STREET } from './dims.ts';
import { PLAZAS, ROADS } from './map.ts';
import { LANES, LIGHTS } from './streets.ts';
import { ZEBRAS } from './zebras.ts';

const { x0, back } = BLOCK;
/** The cycle paths on the city side, by their middle, and half the width of each. */
const PATHS: { line: Point[]; half: number }[] = [
  { line: [[-148.1, -91.6], [-123.7, -94.2], [-113.6, -95.3], [-107.1, -96.6], [-103.3, -97.8], [-98.5, -100.1], [-92.4, -104], [-83, -110.9]], half: 1.2 },
  { line: [[-103.3, -97.8], [-114.3, -92.1], [-121.5, -89.6]], half: 1.2 },
  { line: [[-67.8, -108.1], [-58.8, -108], [-46.2, -107.9], [-40.8, -107.7], [-36.4, -106.7]], half: 1.2 },
  { line: [[-83, -110.9], [-80.7, -112.6], [-76.3, -117.2], [-73, -121.9], [-71.9, -124.2], [-71.2, -126.1], [-70.7, -131.2], [-71.4, -159.5], [-71.6, -170], [-74, -262]], half: 0.8 },
  { line: [[-58.8, -108], [-58.7, -124.2], [-58.5, -128.9], [-57.6, -132.4], [-58, -167.6], [-60, -221], [-61.5, -262]], half: 0.8 },
  { line: [[-36.4, -106.7], [-28.7, -114.8], [-22.4, -121.7], [-15.3, -129], [6.7, -148.7], [30.9, -169.7], [51, -188], [70, -205], [100, -232], [133, -262]], half: 0.8 },
  { line: [[-25.4, -101.6], [-23.4, -106.3], [-21.3, -109.7], [-18.6, -112.7], [-14.3, -116.9], [-8.1, -123], [1.8, -132], [22.6, -150.4], [45.2, -170.1], [149.6, -262]], half: 0.8 },
];
const onPlaza = (p: Point) => PLAZAS.some(l => within(p, l));
/** The part of each path that lies on the block or behind it, in short pieces. */
export const CYCLES = PATHS.map(({ line, half }) => ({ half, line: fine(line, 1).filter(p => p[0] > x0 + 0.2 && p[1] > back - BEHIND - 4) }));
/** A path's height: it lies on the paving, and level over a road. */
export const pathY = (x: number, z: number) => (onPlaza([x, z]) ? STREET.walk - 0.05 : 0) + 0.045;
export const offCycles = (p: Point) => Math.min(...CYCLES.map(c => nearest(c.line, p).d - c.half));
/** How far a point lies past the kerb of the nearest street. The way by the office lies under the paving, so it does not count. */
const OPEN = ROADS.filter(l => !l.some(p => p[0] < -110 && p[1] < -96));
export const offStreets = (p: Point) => Math.min(...OPEN.map(l => nearest(l, p).d)) - 3.4;

/** The planted beds. The first one is on the map. */
export const BEDS: Point[][] = [
  [[-111.6, -109.8], [-111.5, -97.2], [-106.2, -98.8], [-101.4, -101], [-96.6, -103.9], [-98.5, -105.4], [-101.1, -107], [-104.1, -108.3], [-107.3, -109.2]],
  [[-111, -91.6], [-104.4, -91.2], [-95.8, -96.4], [-98.4, -98.2], [-102.6, -96], [-108.5, -93]],
  [[-77.6, -91.4], [-76.6, -87], [-72.4, -86.8], [-71.2, -90], [-71.4, -98], [-69.4, -102.5], [-69.6, -104.6], [-73.6, -100.6]],
  [[-54.8, -87.2], [-51.2, -89.2], [-47.6, -94.4], [-41, -101.6], [-43.4, -105.2], [-54.4, -105], [-56.2, -101], [-54.4, -97]],
];
/** Boxes of rusty steel with plants: the middle, and the size along x and z. */
export const PLANTERS: [x: number, z: number, long: number, wide: number][] = [[-39.6, -111.6, 2.4, 1.1], [-45.4, -111.6, 2.4, 1.1], [-51.2, -111.6, 2.4, 1.1], [-6.6, -101.5, 1.1, 2.2], [-6.9, -106, 1.1, 2.2], [-7.2, -110.5, 1.1, 2.2]];
/** The water jets in the basin: a tall row between two low ones. turn runs along the basin, so the wave does too. */
const [JX0, JX1, JZ0, JZ1] = SQUARE.water, JETS_WIDE = 9;
export const JETS = [2.2, (JZ1 - JZ0) / 2, JZ1 - JZ0 - 2.2].flatMap((dz, k) => Array.from({ length: JETS_WIDE }, (_, i) => ({ x: JX0 + 2 + (JX1 - JX0 - 4) * i / (JETS_WIDE - 1), y: STREET.walk - 0.03, z: JZ0 + dz, high: k === 1 ? 2.6 : 1.4, turn: i / JETS_WIDE + (k === 1 ? 0 : 0.12) })));
/** The terraces before the houses: x from and to, then z. */
export const TERRACES = [[-52.8, -46.6, -129.4, -124.6], [-45.2, -39.4, -129.4, -124.6], [-38, -31.6, -129.4, -124.6]] as const;

/** One tree. red: its leaves are dark red. */
export interface Plant { x: number; z: number; high: number; red?: boolean }
const row = (from: number, upTo: number, step: number) => Array.from({ length: Math.ceil((upTo - from) / step) }, (_, i) => from + i * step);
const PLAZA: Point[] = [[-52, -120.6], [-43, -120.6], [-34, -120.6], [-26, -124.6], [-51, -114.6], [-42.5, -114.6], [-34.6, -114.4], [-118.6, -122], [-118.6, -112.4], [-109, -122.6], [-109, -114.4], [-99.4, -124.4], [-99.4, -114.2], [-90, -124.4], [-89.8, -113.4], [-80.6, -124.6]];
const REDS: Point[] = [[-108.4, -101.8], [-101.6, -104], [-103.2, -93.4], [-74.6, -90], [-71.8, -101.2], [-51, -95], [-46, -102]];
/** The trees of the place. */
export const TREES: Plant[] = [
  ...PLAZA.map(([x, z], i) => ({ x, z, high: 6.6 + i * 7 % 5 * 0.35 })), ...REDS.map(([x, z], i) => ({ x, z, high: 5.6 + i * 3 % 4 * 0.4, red: true })),
  ...row(x0 + 7, 92, 12).map(x => ({ x, z: 100.6, high: 6.8 + x * 7 % 2 })),
  ...row(16, 84, 11).flatMap(x => [{ x, z: -72, high: 9 + x * 5 % 2 }, ...(x < 80 ? [{ x: x + 5, z: -81, high: 8 + x * 3 % 2 }] : [])]),
  ...SQUARE.beds.flatMap(([u, v]) => row(u + 3, v, 8).map(x => ({ x, z: -61.8, high: 8 + Math.abs(x * 3 % 1.5) }))),
];

/** A line of road paint: its two ends and half its width. */
export type Stroke = [a: Point, b: Point, half: number];
const clear = (p: Point) => Math.hypot(p[0] + 99, p[1] + 86) > 13 && Math.hypot(p[0] + 45, p[1] + 90) > 9 && Math.hypot(p[0] + 12.5, p[1] + 91) > 9 && Math.hypot(p[0] + 13, p[1] + 120) > 11
  && ZEBRAS.slice(-4).every(z => nearest([[...z.a], [...z.b]], p).d > 4) && p[1] > back - BEHIND && p[0] < BLOCK.x1 + MORE && p[0] > x0 + 1;
/** Strokes of 2.5 m along the middle of the streets with two ways. */
const MIDDLES: Point[][] = [[[-101.5, -86.7], [-86.7, -95.5], [-81.1, -99.6], [-77, -103.6], [-73.4, -108.3], [-70.2, -113], [-68.1, -116.5], [-66.2, -120.6], [-65, -124.5], [-64.4, -129.6], [-64.5, -137.4], [-67.5, -244.6], [-67.9, -262]], [[-101.5, -84.6], [-85.7, -82.4], [-70.2, -82], [-62.1, -80.3], [-54.2, -81.5], [-50.3, -84.1]], [[-2.3, -90.9], [2.5, -92.1], [45.1, -92.5], [134, -93], [167, -93.4]], [[-33, -103.5], [-14.8, -122.8], [146.2, -264.7]], [[-138, -75], [-120.8, -78.2], [-109.8, -80.6]]];
const dashes = MIDDLES.flatMap(line => { const way = path(line); return row(1, way.long - 3, 6).map((s): Stroke => { const a = way.at(s), b = way.at(s + 2.5); return [[a.x, a.z], [b.x, b.z], 0.07]; }); }).filter(([a, b]) => clear(a) && clear(b));
/** A line across the lane where the cars wait for each light. */
const stops = LIGHTS.map(({ group }): Stroke => {
  const l = LANES.find(q => q.light?.group === group)!, k = 2 * (l.light!.at + 1), x = l.spots[k], z = l.spots[k + 1], dx = x - l.spots[k - 2], dz = z - l.spots[k - 1], wide = group === 'west' ? 3 : 1.5;
  return [[x - dz * wide, z + dx * wide], [x + dz * wide, z - dx * wide], 0.2];
});
export const STROKES: Stroke[] = [...dashes, ...stops];
/** The monument on the crossroads: the brick piers, by their middle and their height. */
export const PIERS: [x: number, z: number, high: number][] = [-5.4, -3.1, 3.1, 5.4].flatMap(u => [-4.4, 0, 4.4].filter(v => Math.abs(u) > 4 || v).map((v): [number, number, number] => [PILLAR[0] + u, PILLAR[1] + v, Math.abs(u) > 4 ? 5.4 : 6.4]));
