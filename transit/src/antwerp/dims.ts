// The place's heights and sizes, in metres. No three.js here. map.ts holds what comes from the map.
// Height 0 is the street before the station, 7.8 m over the sea.
// The heights over the ground come from the height model. Under the ground, "guess" marks each one with no source.
import type { Hole } from '../../../shared/diorama/flights.js';
import type { Point } from '../lines.ts';
import { nearest } from '../lines.ts';
import { ACROSS, BLOCK, STEPS } from './map.ts';
import type { Level } from './map.ts';

export { BLOCK };
/** The foot of the soil under the block. */
export const BASE = -24.4;
export const STREET = { road: 0.03, walk: 0.12, slab: -0.6 };

/** Each level with trains: the bed under the rails, the top of the rails, and the platforms 76 cm over them. slab is the thickness of the floor.
 * up is read from the height model outside the hall. The two others lie 7 m and 18 m under the street, as Wikipedia (EN) says. */
export const LEVELS: Record<Level, { bed: number; rail: number; platform: number; slab: number }> = {
  up: { bed: 4.5, rail: 4.74, platform: 5.5, slab: 0.9 },
  low: { bed: -8, rail: -7.76, platform: -7, slab: 0.9 },
  deep: { bed: -19, rail: -18.76, platform: -18, slab: 1 },
};
/** The height of each floor by the station's own number. The two half floors are guesses. */
export const FLOOR: Record<string, number> = { 1: 5.5, 0: 0, '-0.5': -3.5, '-1': -7, '-1.5': -12.5, '-2': -18 };

/** The tram station from north to south lies on two floors, one over the other. Astrid's lower one is 20 m down (Wikipedia NL). Diamant is the deepest station of all; 1 m more is a guess.
 * The tunnel falls between the two, from x a to x b. */
export const TUBE = { upper: -15, lower: -20, fall: 1, a: -145, b: 46, rail: 0.35, bed: 0.6 };
/** How far the tram tunnels have fallen at x. */
export const fall = (x: number) => -TUBE.fall * Math.min(1, Math.max(0, (x - TUBE.a) / (TUBE.b - TUBE.a)));
/** The trams from west to east, under the street. All guesses. */
export const EAST = { platform: -7.85, rail: -8.2, bed: -8.4, ceiling: -3.4, half: 5.4, wide: 8.2, from: -22 };
/** The middle between the two tracks from west to east, at z. */
export const eastX = (z: number) => ACROSS.reduce((s, l) => { const [a, b] = [l[0], l[l.length - 1]], t = (z - a[1]) / (b[1] - a[1]); return s + (a[0] + (b[0] - a[0]) * t) / 2; }, 0);

/** A room cut out of the soil, with its floor and its ceiling. */
export interface Room extends Hole { low: number; high: number }
const S = BLOCK.x1 + 1, N = BLOCK.x0 - 1, W = BLOCK.front + 1, E = BLOCK.back - 1;
/** The platforms of the two stacked tram stations, along x. The map has the middle of each stop, and Wikipedia the length of 90 m. */
export const STOPS = { astrid: [-248, -158], diamant: [105, 195] } as const;
/** The rooms under the street. The west and the south face cut through them, so they run out there. */
export const ROOMS = {
  low: { a: 64, b: S, c: -37, d: 16.6, low: -8.9, high: 0 },
  deep: { a: 56, b: S, c: -36, d: 16.6, low: -20, high: -8.9 },
  throat: { a: -6, b: 56, c: -33, d: 12, low: -20, high: -12.9 },
  tunnel: { a: N, b: -6, c: -21.6, d: -2.6, low: -20, high: -12.9 },
  diamant: { a: 46, b: S, c: 22.8, d: W, low: -23.4, high: -1 },
  tubes: { a: -150, b: 46, c: 25.2, d: W, low: -23.4, high: -10.4 },
  astrid: { a: N, b: -150, c: 20, d: W, low: -23.4, high: -10.4 },
  tickets: { a: -188, b: -160, c: -12, d: 18, low: -8.4, high: -3.4 },
  garage: { a: -126, b: -39, c: -43, d: 22, low: -7.4, high: -0.9 },
  passage: { a: -38, b: 46, c: 25.2, d: W, low: -5.4, high: -1 },
  /** The two ways down from the square, open to the sky: wide steps for people, and a ramp for cars. */
  steps: { a: -75.2, b: -38, c: 23.2, d: 27.3, low: -5.4, high: 1 },
  ramp: { a: -118.6, b: -97.7, c: 25.6, d: 29.8, low: -4.6, high: 1 },
} satisfies Record<string, Room>;
/** The tunnel from west to east, in short pieces, for it lies at a slant. */
export const EASTROOMS: Room[] = Array.from({ length: Math.ceil((W - E) / 8) }, (_, i) => {
  const c = E + i * 8, d = Math.min(W, c + 8), half = d > EAST.from ? EAST.wide : EAST.half, x = eastX((c + d) / 2);
  return { a: x - half, b: x + half, c, d, low: EAST.bed, high: EAST.ceiling };
});
export const ALL: Room[] = [...Object.values(ROOMS), ...EASTROOMS];
/** The garage's two floors under the square, a guess: its map has the ramp and the steps only. */
export const GARAGE = [-4, -7];

/** The openings in the station's floors, one over the other, so that daylight falls to the lowest tracks. */
export const VOID = {
  up: { a: 66, b: 177, c: -19.6, d: -0.3 },
  street: { a: 65, b: 174.5, c: -21.9, d: -1 },
  low: { a: 104.5, b: 176, c: -20.1, d: 0.1 },
} satisfies Record<string, Hole>;
/** The landing under the first steps down, and the deck over the lowest tracks. */
export const LANDING = { a: 74.8, b: 77.6, c: -21.9, d: -1 }, HALFWAY = { a: 108.7, b: 126.6, c: -30.5, d: 11.5 };
export interface Way { x1: number; y1: number; x2: number; y2: number; z: number; w: number }
/** The stairs and escalators of the map. The upper end comes first. Those up to the hall are guesses: the map has only their ends. */
export const FLIGHTS: Way[] = [
  ...STEPS.filter(s => s.to < 1).map(({ from, to, low, high, moves }): Way => ({ x1: high[0], y1: FLOOR[to], x2: low[0], y2: FLOOR[from], z: (low[1] + high[1]) / 2, w: moves ? 1.3 : 2 })),
  ...[20, -41].map((z): Way => ({ x1: 51, y1: FLOOR[1], x2: 41.5, y2: 0, z, w: 2.6 })),
];
/** The hole that a flight needs in the floor at its upper end. */
export function holeOver(f: Way): Hole {
  const end = f.x1 + (f.x2 - f.x1) * 0.75;
  return { a: Math.min(f.x1, end), b: Math.max(f.x1, end), c: f.z - f.w / 2 - 0.1, d: f.z + f.w / 2 + 0.1 };
}
/** The holes over the flights that end on the floor at y. A flight inside an opening needs none. */
export const holesAt = (y: number, open: Hole) => FLIGHTS.filter(f => f.y1 === y && !(Math.min(f.x1, f.x2) > open.a - 1 && Math.max(f.x1, f.x2) < open.b + 1 && f.z > open.c && f.z < open.d)).map(holeOver);

/** The train hall, read from the height model. mid is the line under its ridge, and bay the space from arch to arch: the glass walls dip every 12 m.
 * wall is half the width between the tall glass walls, side the outer edge of the low roof beside them, and roof the arch from the edge to the raised crown: how far out, how high. */
export const HALL = {
  x0: 32.5, x1: 218.5, mid: -10.3, first: 44.5, bay: 12, wall: 32.7, side: 36.4, dip: 23, crest: 28.3, low: 10,
  roof: [[27, 28.4], [24, 29.7], [20, 31.7], [16, 33.6], [12, 35.1], [8, 36.2], [5.2, 36.8]] as [number, number][], crown: { half: 5.2, foot: 36.8, eave: 40, ridge: 42.4 },
};
/** Where the arches stand. */
export const ARCHES = [HALL.x0, ...Array.from({ length: Math.floor((HALL.x1 - HALL.first) / HALL.bay) + 1 }, (_, i) => HALL.first + i * HALL.bay), HALL.x1];

/** The stone building, read from the height model: rectangles as x from and to, then z. */
export const HOUSE = {
  eaves: 27.6, top: 34, court: 25,
  west: [-25.4, 32.4, 10, 28], east: [-25.4, 32.4, -48.8, -31], north: [-25.4, -14.4, -32, 11], inner: [-15, 32.4, -31.5, 10.5],
  porch: { rect: [-30.2, -17, -16.2, -4.6], eaves: 32, top: 37 },
  gable: { rect: [-5.8, 8.3, 24, 29.6], eaves: 30, top: 34 },
} as const;
/** The dome: its middle, half the width of its square foot, and the curve of one face: half its width, then its height. */
export const DOME = {
  x: 1.4, z: -10.4, half: 13.4, foot: 45.5, tip: 75,
  curve: [[13.7, 45.5], [13.3, 47.6], [12.4, 49.7], [11, 51.5], [9.3, 53.4], [7.4, 55.3], [5.6, 57], [4.1, 58.4], [3.6, 59.4]] as [number, number][],
  lantern: { r: 3.2, top: 65.5, cap: 70 }, fan: { r: 9.4, y: 34.6 },
};
/** The towers: x, z, radius, the wall's top and the tip. The two wide ones stand at the square. */
export const TOWERS: { x: number; z: number; r: number; top: number; tip: number }[] = [
  { x: -28.2, z: -27.2, r: 6, top: 28.5, tip: 47 }, { x: -28.2, z: 5.4, r: 6, top: 28.5, tip: 47 },
  { x: 29.6, z: 25.2, r: 2.5, top: 37, tip: 46 }, { x: 29.8, z: -46.2, r: 2.5, top: 34, tip: 40 }, { x: 29.6, z: 10.4, r: 2.5, top: 34, tip: 40 }, { x: 29.8, z: -32.2, r: 2.5, top: 34, tip: 40 },
  { x: -7.6, z: 26, r: 1.8, top: 36, tip: 43 }, { x: 10.1, z: 26, r: 1.8, top: 36, tip: 43 }, { x: -6, z: -47, r: 1.8, top: 35, tip: 41 }, { x: 9, z: -46.8, r: 1.8, top: 35, tip: 41 },
];
/** The shops under the tracks, west and east of the walk through the station: x from and to, then z. After the map of the rooms. */
export const SHOPS: [number, number, number, number][] = [
  [76, 103, 8, 16.4], [109, 127, 4.6, 16.4], [134, 152, 2.8, 16.4], [159, 177, 0.7, 16.4], [184, 201, 4, 16.4],
  [86, 119, -41.2, -31], [126, 177, -41.2, -29], [184, 201, -41.2, -33.6],
];
/** True where a point lies clear of a line by this much. */
export const clear = (line: readonly Point[], p: Point, by: number) => nearest(line, p).d > by;
