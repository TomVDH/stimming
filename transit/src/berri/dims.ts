// The place's heights and sizes, in metres. No three.js here. map.ts holds what comes from the map.
// Height 0 is the corner of rue Berri and boulevard De Maisonneuve. x runs down rue Berri to the south-east, and z to the south-west, to the viewer.
import { beside, nearest, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, GREEN, HOUSES, LAND, ORANGE, ROADS, YELLOW } from './map.ts';

export { BLOCK };
/** The foot of the soil. */
export const BASE = -31;
/** The three lines. platform is its published depth. The other heights are guesses: the rails, the floor under them, and the ceiling. */
export const LEVELS = {
  orange: { platform: -10.7, rail: -11.8, bed: -12.2, ceiling: -7.3 },
  green: { platform: -16.8, rail: -17.9, bed: -18.3, ceiling: -13 },
  yellow: { platform: -27.4, rail: -28.5, bed: -28.9, ceiling: -22.9 },
} as const;
export type Line = keyof typeof LEVELS;
/** The hall over the orange line: its floor, its ceiling, and its sides. The sides are read off a plan without a scale. */
export const HALL = { floor: -6.8, ceiling: -2.4, x0: -29, x1: 28, z0: -43, z1: 9 };
/** The two streets over the station. They stay, as bridges, when the ground sinks. */
export const BERRI = { z0: -33, z1: -3 }, MAISON = { x0: -15, x1: 12.5 };
/** The rooms of the platforms, 152 m long. Their width is a guess. The yellow room opens at the front face. */
export const ROOMS = {
  orange: { x0: -110, x1: 42, z0: -25.5, z1: -8.4 },
  green: { x0: MAISON.x0, x1: MAISON.x1, z0: -50, z1: 102 },
  yellow: { x0: -77, x1: 75, z0: 92.5, z1: 109.5 },
} as const;
/** Half the width of a tunnel, and its height over its floor. */
export const TUNNEL = { half: 3.7, high: 4.9 };
/** The corridors over the green line, to rue Saint-Denis and past rue Saint-Hubert: a guess. */
export const CORRIDOR = { x0: -14.5, x1: -9, high: 3.2 };
/** Where the ground lies when it has sunk: before the station, and behind it. */
export const SUNK = { front: LEVELS.yellow.ceiling, back: LEVELS.green.bed };
/** From the middle of a line to each of its tracks, and to the edge of its platforms. */
export const TRACK = 1.5, EDGE = 2.85;
/** A road lies a little over the ground. */
export const ROAD = 0.08;
/** The church tower: its middle, half its width, its shoulders and its top, from the city's height model. */
export const SPIRE = { x: 64, z: 87, half: 5, shoulder: 50, top: 79.6 };
/** The sizes of the plain trains and cars. */
export const BOXES = { metro: { long: 16.64, wide: 2.51, high: 3.71, gap: 0.33 }, car: { long: 4.4, wide: 1.8, high: 1.5 } } as const;

/** The height of the ground at a point, as if no house stood on it. */
export function ground(x: number, z: number): number {
  const { dx, dz, high } = LAND, u = Math.min(high[0].length - 1.001, Math.max(0, (x - BLOCK.x0) / dx)), v = Math.min(high.length - 1.001, Math.max(0, (z - BLOCK.back) / dz)), i = Math.floor(u), k = Math.floor(v), s = u - i, t = v - k;
  return (high[k][i] * (1 - s) + high[k][i + 1] * s) * (1 - t) + (high[k + 1][i] * (1 - s) + high[k + 1][i + 1] * s) * t;
}
/** What the ground at a point does: it stays, it sinks when the view comes from the front, or when it comes from the back. */
export type Sinks = 'solid' | 'front' | 'earth';
export const sinks = (x: number, z: number): Sinks => x > MAISON.x0 && x < MAISON.x1 || z > BERRI.z0 && z < BERRI.z1 ? 'solid' : z > BERRI.z0 ? 'front' : 'earth';

/** The middle of each line. */
export const MIDDLE: Record<Line, Point[]> = { orange: ORANGE[0].map(([x, z]): Point => [x, z + nearestGap(x) / 2]), green: GREEN, yellow: YELLOW };
function nearestGap(x: number): number { return zAt(ORANGE[1], x) - zAt(ORANGE[0], x); }
/** Where a line that runs along x lies at x. */
export function zAt(line: readonly Point[], x: number): number {
  const i = Math.min(line.length - 1, Math.max(1, line.findIndex(p => p[0] >= x))), [a, b] = [line[i - 1], line[i]];
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
}
/** Where a line that runs along z lies at z. */
export const xAt = (line: readonly Point[], z: number) => zAt(line.map(([a, b]): Point => [b, a]), z);
/** The six tracks. */
export const TRACKS: { line: Line; way: Point[] }[] = (Object.keys(LEVELS) as Line[]).flatMap(line => [-1, 1].map(s => ({ line, way: beside(MIDDLE[line], s * TRACK).map(([x, z]): Point => [Math.min(BLOCK.x1, Math.max(BLOCK.x0, x)), Math.min(BLOCK.front, Math.max(BLOCK.back, z))]) })));
/** Numbers from a to b in even steps, with the extra ones between them. */
export function steps(a: number, b: number, step: number, extra: readonly number[] = []): number[] {
  const n = Math.max(1, Math.round((b - a) / step)), all = [...Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), ...extra.filter(v => v > a && v < b)].sort((p, q) => p - q);
  // An extra edge wins over an even one beside it.
  return all.filter((v, i) => extra.includes(v) || i === 0 || i === all.length - 1 || Math.min(v - all[i - 1], all[i + 1] - v) > 0.6 || !extra.includes(all[i - 1]) && !extra.includes(all[i + 1])).filter((v, i, l) => !i || v - l[i - 1] > 1e-6);
}
/** The six platforms: each lies between its track and the wall of the room. */
export const PLATFORMS: { line: Line; outline: Point[] }[] = (Object.keys(LEVELS) as Line[]).flatMap(line => {
  const r = ROOMS[line], along = line === 'green', [a, b] = along ? [r.z0, r.z1] : [r.x0, r.x1], at = steps(a, b, 8), mid = (s: number) => along ? xAt(MIDDLE.green, s) : zAt(MIDDLE[line], s);
  return ([-1, 1] as const).map(side => {
    const wall = along ? side < 0 ? r.x0 : r.x1 : side < 0 ? r.z0 : r.z1, p = (s: number, off: number): Point => along ? [off, s] : [s, off];
    return { line, outline: [...at.map(s => p(s, mid(s) + side * EDGE)), p(b, wall), p(a, wall)] };
  });
});

/** A room in the soil: a box of air. */
export interface Air { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
const { x0, x1, back, front } = BLOCK, { orange: O, green: G, yellow: Y } = LEVELS;
const tunnel = (line: Line, a: number, b: number): Air => {
  const { bed } = LEVELS[line], { half, high } = TUNNEL, m = (a + b) / 2, along = line === 'green', c = along ? xAt(MIDDLE.green, m) : zAt(MIDDLE[line], m), y = { y0: bed, y1: bed + high };
  return along ? { x0: c - half, x1: c + half, z0: a, z1: b, ...y } : { x0: a, x1: b, z0: c - half, z1: c + half, ...y };
};
/** All the air under the ground. */
export const AIR: Air[] = [
  { ...ROOMS.orange, y0: O.bed, y1: O.ceiling },
  // The corridor over the orange platforms, and the hall.
  { ...ROOMS.orange, y0: HALL.floor, y1: HALL.ceiling },
  { x0: HALL.x0, x1: HALL.x1, z0: HALL.z0, z1: HALL.z1, y0: HALL.floor, y1: HALL.ceiling },
  // The green room rises to the street at both its ends. Its middle lies under the hall and the orange line.
  { ...ROOMS.green, y0: G.bed, y1: G.ceiling },
  { ...ROOMS.green, z1: ROOMS.orange.z0, y0: G.ceiling, y1: O.ceiling },
  { ...ROOMS.green, z0: ROOMS.orange.z1, y0: G.ceiling, y1: O.ceiling },
  { ...ROOMS.green, z1: HALL.z0, y0: O.ceiling, y1: HALL.ceiling },
  { ...ROOMS.green, z0: HALL.z1, y0: O.ceiling, y1: HALL.ceiling },
  // The front face cuts the yellow room open.
  { ...ROOMS.yellow, z1: front, y0: Y.bed, y1: Y.ceiling },
  tunnel('orange', x0, ROOMS.orange.x0), tunnel('orange', ROOMS.orange.x1, x1),
  tunnel('green', back, ROOMS.green.z0), tunnel('green', ROOMS.green.z1, front),
  tunnel('yellow', x0, ROOMS.yellow.x0), tunnel('yellow', ROOMS.yellow.x1, x1),
  ...[[back, ROOMS.green.z0], [ROOMS.green.z1, front]].map(([a, b]): Air => ({ x0: CORRIDOR.x0, x1: CORRIDOR.x1, z0: a, z1: b, y0: HALL.floor, y1: HALL.floor + CORRIDOR.high })),
];
/** The edges of the tiles that the soil goes by. Each wall of a room lies on one. */
export const TILES = {
  x: steps(x0, x1, 5, [MAISON.x0, MAISON.x1, ...AIR.flatMap(r => [r.x0, r.x1])].filter((v, i, l) => l.indexOf(v) === i)),
  z: steps(back, front, 5, [BERRI.z0, BERRI.z1, ...AIR.flatMap(r => [r.z0, r.z1])].filter((v, i, l) => l.indexOf(v) === i)),
};
/** A piece of soil over a tile. high is Infinity where it reaches the ground. */
export interface Soil { low: number; high: number; sinks: Sinks }
/** The soil over a point, from the bottom up, without the air of the rooms. */
export function soilAt(x: number, z: number): Soil[] {
  const kind = sinks(x, z), foot = kind === 'front' ? SUNK.front : SUNK.back;
  let all: Soil[] = kind === 'solid' ? [{ low: BASE, high: Infinity, sinks: 'solid' }] : [{ low: BASE, high: foot, sinks: 'solid' }, { low: foot, high: Infinity, sinks: kind }];
  // Under rue Berri the soil beside the orange room sinks too, so that the room shows. The street stays over it.
  const o = ROOMS.orange;
  if (z > BERRI.z0 && z < BERRI.z1 && x > o.x0 && x < o.x1 && (z < o.z0 || z > o.z1)) all = [{ low: BASE, high: O.bed, sinks: 'solid' }, { low: O.bed, high: HALL.ceiling, sinks: z > o.z1 ? 'front' : 'earth' }, { low: HALL.ceiling, high: Infinity, sinks: 'solid' }];
  // The hall reaches past the two streets. Its floor stays there, and what lies over it and under it sinks.
  if (kind !== 'solid' && x > HALL.x0 && x < HALL.x1 && z > HALL.z0 && z < HALL.z1) all = [{ low: BASE, high: foot, sinks: 'solid' }, { low: foot, high: O.ceiling, sinks: kind }, { low: O.ceiling, high: HALL.floor, sinks: 'solid' }, { low: HALL.floor, high: Infinity, sinks: kind }];
  for (const r of AIR) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) all = all.flatMap(s => [{ ...s, high: Math.min(s.high, r.y0) }, { ...s, low: Math.max(s.low, r.y1) }].filter(p => p.high - p.low > 1e-6));
  return all;
}

/** How far a point lies from the edge of the nearest road. It is below 0 on a road. */
export const toRoad = (p: Point) => Math.min(...ROADS.map(r => nearest(r.line, p).d - r.wide / 2));
/** The house over a point. */
export const houseAt = (p: Point) => HOUSES.find(h => within(p, h.line));
/** The columns that hold the two streets over the station, each with its foot and its top. */
export const COLUMNS: { x: number; z: number; low: number; high: number }[] = [
  ...steps(ROOMS.orange.x0 + 4, ROOMS.orange.x1 - 3, 12).filter(x => x < MAISON.x0 - 1 || x > MAISON.x1 + 1).flatMap(x => [BERRI.z0 + 1, BERRI.z1 - 1].map(z => ({ x, z, low: O.bed, high: HALL.ceiling }))),
  // The parts of the hall past the streets.
  ...([[HALL.z1 - 1, SUNK.front], [HALL.z0 + 1, SUNK.back]] as const).flatMap(([z, low]) => [HALL.x0 + 1, HALL.x1 - 1].map(x => ({ x, z, low, high: O.ceiling }))),
  ...[...steps(HALL.z1 + 4, ROOMS.green.z1 - 4, 12), HALL.z0 - 3].flatMap(z => [MAISON.x0 + 0.8, MAISON.x1 - 0.8].map(x => ({ x, z, low: G.platform, high: HALL.ceiling }))),
];
