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
/** A road lies one kerb under the pavements, which are at 0. crust is the thickness of the paving, and stand the height of a tram platform. */
export const STREET = { road: -0.12, crust: 0.14, stand: 0.16, slab: -0.6 };

/** Each level with trains: the bed under the rails, the top of the rails, and the platforms 76 cm over them. slab is the thickness of the floor.
 * up is read from the height model outside the hall. The two others lie 7 m and 18 m under the street, as Wikipedia (EN) says. */
export const LEVELS: Record<Level, { bed: number; rail: number; platform: number; slab: number }> = {
  up: { bed: 4.5, rail: 4.74, platform: 5.5, slab: 0.9 },
  low: { bed: -8, rail: -7.76, platform: -7, slab: 0.9 },
  deep: { bed: -19, rail: -18.76, platform: -18, slab: 1 },
};
/** The height of each floor by the station's own number. The two half floors are guesses. */
export const FLOOR: Record<string, number> = { 1: 5.5, 0: 0, '-0.5': -3.5, '-1': -7, '-1.5': -12.5, '-2': -18 };

/** The two tunnels from north to south, by their platforms' heights at Astrid and at Diamant. The first one runs to the north and the second to the south, in the order of TUBES.
 * They change places: at Astrid the way to the south lies on top, and at Diamant the way to the north (Wikipedia NL). Astrid's lower one is 20 m down (the same). Diamant is the deepest station of all; 1 m more is a guess.
 * Between x a and b the one climbs and the other goes down, side by side. Where they change is a guess. */
export const TUBE = { at: [[-20, -16], [-15, -21]], a: 14, b: 104, rail: 0.35, bed: 0.6 } as const;
/** The height of a tunnel's platforms at x. The rails lie TUBE.rail lower. */
export const floorOf = (i: number, x: number) => { const [p, q] = TUBE.at[i], t = Math.min(1, Math.max(0, (x - TUBE.a) / (TUBE.b - TUBE.a))); return p + (q - p) * t; };
export const tubeY = (i: number, x: number) => floorOf(i, x) - TUBE.rail;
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
  /** The hall of Astrid under the platforms of the trams from west to east. It runs on over the tunnel to the south, to the front. */
  halls: { a: -207, b: -177, c: 2, d: W, low: -11.5, high: -8.8 },
  /** The stairs under the glass house on the green, down to the ticket hall. */
  entry: { a: -177, b: -167.4, c: -17.4, d: -11.6, low: -8.4, high: 1 }, below: { a: -167.4, b: -160, c: -17.4, d: -11.6, low: -8.4, high: -2.6 },
  /** The stairs from the pavement of Pelikaanstraat down to Diamant. */
  way: { a: 48.4, b: 57.6, c: 25.6, d: 28.2, low: -5.4, high: 1 },
  /** The stairs under the other glass house, down to the bicycles. */
  bikes: { a: -137.4, b: -131.4, c: 6.4, d: 12.8, low: -7.4, high: 1 },
  garage: { a: -140, b: -39, c: -43, d: 22, low: -7.4, high: -0.9 },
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

/** The stairs of the two tram stations that run along x, the upper end first. The map has only the way in and the platforms, so all of them are guesses. */
export const UNDER: Way[] = [
  { x1: -176.4, y1: 0, x2: -162.8, y2: EAST.platform, z: -14.5, w: 3.6 },
  { x1: -191, y1: -11, x2: -184.1, y2: TUBE.at[1][0], z: 35.5, w: 2.4 }, { x1: -191, y1: -11, x2: -175.4, y2: TUBE.at[0][0], z: 21.6, w: 2.4 },
  { x1: 57.4, y1: 0, x2: 48.7, y2: -5, z: 26.9, w: 2.2 }, { x1: 121, y1: -5, x2: 129.7, y2: -10, z: 34.5, w: 2.6 },
  { x1: 142, y1: -10, x2: 152.4, y2: TUBE.at[0][1], z: 25.6, w: 2.6 }, { x1: 159, y1: -10, x2: 178.1, y2: TUBE.at[1][1], z: 36.4, w: 2.4 },
  { x1: -137.1, y1: 0, x2: -130.2, y2: -4, z: 9.6, w: 4 },
];
/** The two flights from the platforms of the trams from west to east down to the hall. They run along z. side is the platform: 1 to the south. */
export const DOWN = { z1: 4, z2: 9.7, y1: EAST.platform, y2: -11, off: 6, w: 1.9 };
/** The openings in the station's floors, one over the other, so that daylight falls to the lowest tracks. */
export const VOID = {
  up: { a: 47, b: 177, c: -19.6, d: -0.3 },
  street: { a: 65, b: 174.5, c: -21.9, d: -1 },
  low: { a: 104.5, b: 176, c: -20.1, d: 0 },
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

/** The train hall, read from the height model, with its shapes after photographs. mid is the line under its ridge, and bay the space from arch to arch: the glass walls dip every 12 m.
 * wall is half the width between the tall glass walls, and side the outer edge of the low roof beside them. Over each bay the wall's top is round, from dip to crest.
 * roof is the clear vault from the long beam to the raised crown: how far out, how high. */
export const HALL = {
  x0: 32.5, x1: 218.5, mid: -10.3, first: 44.5, bay: 12, wall: 32.7, side: 36.4, dip: 23, crest: 28.3, low: 10,
  roof: [[24.2, 28.6], [21, 31.1], [17, 33.2], [13, 34.8], [9, 36], [5.2, 36.8]] as [number, number][], crown: { half: 5.2, foot: 36.8, eave: 40, ridge: 42.4 },
};
/** The outer line of a great arch: how far out from the hall's middle, how high. It stands on the outer platform, between the trains and the glass wall. DEEP is its thickness. */
export const RIB: [number, number][] = [[32, 4.5], [31.9, 8.5], [31.3, 12.5], [30.1, 16.5], [28.3, 20.3], [25.9, 23.8], [23, 26.8], [19.6, 29.4], [15.9, 31.5], [12.2, 33.2], [8.6, 34.5], [5, 35.3]], DEEP = 0.95;
/** The glass front over the trains at the south end: its foot. The glass fan at the north end: its middle's height, and the rings of iron. */
export const SOUTH_GLASS = { foot: 11.4, step: 2.2 }, NORTH_GLASS = { y: 15.8, outer: 21, inner: 14 };
/** Where the arches stand. */
export const ARCHES = [HALL.x0, ...Array.from({ length: Math.floor((HALL.x1 - HALL.first) / HALL.bay) + 1 }, (_, i) => HALL.first + i * HALL.bay), HALL.x1];

/** A rectangle: x from and to, then z. */
export type Rect = readonly [x0: number, x1: number, z0: number, z1: number];
/** The stone building. Its outline comes from the map, its roofs from the height model, and the heights of its floors are read from photographs.
 * band parts the arcade from the floors over it. The roof is steep from eaves to knee, and flatter to top. */
export const HOUSE = {
  band: 11.4, eaves: 25.6, knee: 31, top: 33.8, court: 25,
  west: [-25.4, 32.4, 10.4, 28] as Rect, east: [-25.4, 32.4, -48.8, -31.2] as Rect, north: [-25.4, -14.4, -32, 11.2] as Rect, inner: [-15, 32.4, -31.5, 10.5] as Rect,
  /** The middle of the front: five bays between the two round towers, with a tall glass wall. Their edges along z, from the east. */
  centre: { x: -30.2, z0: -20.9, z1: -0.1, bays: [-20.9, -17.5, -12.8, -8.2, -3.5, -0.1], glass: [17, 28.2] as const, top: 30.4, hood: [30.4, 35, 37.6] as const },
  /** The great gates on the west and the east side: half the width of the block, the arch in it, and how far the screen behind stands back. */
  gate: { mid: 1.2, half: 11.3, out: 1.7, arch: 5.9, spring: 19.4, ring: 1.9, top: 32, attic: 35.6, back: 5.2 },
};
/** The domed hall in the building: a square under the dome with four arms, as holes in the stone. The south arm has a glass roof and leads up to the tracks. */
export const CROSS = {
  square: { a: -12, b: 14.8, c: -23.8, d: 3 }, north: { a: -28.6, b: -11, c: -19.6, d: -1.2 }, south: { a: 14, b: 32.5, c: -21.6, d: 0.8 }, west: { a: -8, b: 10.4, c: 2, d: 28.1 }, east: { a: -8, b: 10.4, c: -48.9, d: -23 },
} satisfies Record<string, Hole>;
/** The arches under the dome: the springing and the radius. The wide stair: its foot, its head, and half its width. */
export const VAULT = { spring: 15.4, r: 9.2 }, STAIR = { foot: 7, head: 18.6, half: 4.6, steps: 32 };
/** The dome: its middle and half the width of its square foot. curve is one face: half its width, then its height. In each side stands a half-round window over a row of lights. */
export const DOME = {
  x: 1.4, z: -10.4, half: 13.4, foot: 37, tip: 75, ribs: 7,
  curve: [[13.4, 37], [13.35, 42], [12.8, 46.8], [11.4, 50.5], [9.5, 53.4], [7.5, 55.6], [5.6, 57.4], [4.3, 58.7], [3.8, 59.6]] as [number, number][],
  fan: { r: 9.2, ring: 12.7, out: 0.9 }, lights: { foot: 31, count: 5 },
  lantern: { r: 3.1, foot: 59.6, top: 65.4, cap: 70.4 },
};
/** The towers. wide: the two at the square, with eight sides. slim: at the corner beside the tracks, with an open belfry. small: the others. x, z, radius, the wall's top, and the tip. */
export const TOWERS: { kind: 'wide' | 'slim' | 'small'; x: number; z: number; r: number; top: number; tip: number }[] = [
  { kind: 'wide', x: -28.2, z: -27.1, r: 6.2, top: 30, tip: 48 }, { kind: 'wide', x: -28.2, z: 5.3, r: 6.2, top: 30, tip: 48 },
  { kind: 'slim', x: 29.4, z: 25, r: 2.7, top: 32, tip: 46.5 }, { kind: 'slim', x: 29.4, z: 11.6, r: 2.4, top: 33, tip: 42 }, { kind: 'slim', x: 29.4, z: -45.8, r: 2.7, top: 32, tip: 42 }, { kind: 'slim', x: 29.4, z: -32.4, r: 2.4, top: 33, tip: 42 },
  { kind: 'small', x: -7.8, z: 27, r: 2.1, top: 37.6, tip: 46 }, { kind: 'small', x: 10.2, z: 27, r: 2.1, top: 37.6, tip: 46 }, { kind: 'small', x: -7.8, z: -47.4, r: 2.1, top: 37.6, tip: 46 }, { kind: 'small', x: 10.2, z: -47.4, r: 2.1, top: 37.6, tip: 46 },
];
/** The lifts by the opening: x and z of the middle, and the levels from and to. The map has the last one 3.5 m nearer to a track. */
export const LIFTS: [x: number, z: number, low: number, high: number][] = [[61, -1.9, -18, 9.6], [61, -18, -18, 9.6], [215.6, 2, -18, 3], [215.6, -26.5, -18, 3]];
/** The shops under the tracks, west and east of the walk through the station: x from and to, then z. After the map of the rooms. */
export const SHOPS: [number, number, number, number][] = [
  [76, 103, 8, 16.4], [109, 127, 4.6, 16.4], [134, 152, 2.8, 16.4], [159, 177, 0.7, 16.4], [184, 201, 4, 16.4],
  [86, 119, -41.2, -31], [126, 177, -41.2, -29], [184, 201, -41.2, -33.6],
];
/** True where a point lies clear of a line by this much. */
export const clear = (line: readonly Point[], p: Point, by: number) => nearest(line, p).d > by;
/** A crossing for people: from kerb to kerb, and half its width. */
export interface Zebra { a: Point; b: Point; half: number }
/** The white bars, read from the air picture of Flanders (winter 2025). */
export const ZEBRAS: Zebra[] = [
  { a: [-213, 37.2], b: [-195.2, 36.6], half: 1.5 }, { a: [-210.6, 19.7], b: [-203.4, 19.4], half: 1.5 }, { a: [-183.5, 25.6], b: [-183.5, 16.4], half: 1.8 },
  { a: [-203.4, -37.2], b: [-202.6, -44], half: 1.6 }, { a: [-197.4, -53], b: [-181, -51.5], half: 1.7 }, { a: [-173.4, -27], b: [-173.4, -39], half: 1.8 },
];
/** The small island between the cars and the trams, where the second crossing ends. The map has its middle line. */
export const ISLAND: Point[] = [[-203.4, 15.6], [-201.5, 15.9], [-201.9, 20.6], [-203.3, 21]];
/** The two fields of white and grey squares that must stay free, from the same picture. */
export const CHECKS: Point[][] = [
  [[-204.4, 35], [-205.1, 30.6], [-203.5, 24], [-200.9, 22.3], [-194.8, 21.7], [-191.9, 25.8], [-191.7, 30.7], [-194.5, 34.8]],
  [[-184.2, -25], [-192.2, -31.5], [-192.6, -35.7], [-189, -38], [-182.5, -36.2]],
];
/** The two great lanterns before the station: x and z. The map has their feet, and a photograph the height. */
export const LANTERNS: Point[] = [[-66.8, 4.6], [-66.6, -27.6]], LANTERN = 15.3;
/** The stone box in the middle of the green, a low one of unknown use: x from and to, then z. */
export const STONE: Rect = [-142.3, -132.6, -8.1, -0.8];
/** The rows of bicycle racks along the houses, from the air picture: x from and to, and z. */
export const RACKS: [x0: number, x1: number, z: number][] = [[-143, -118, -38.6], [-114, -86, -39.6]];
