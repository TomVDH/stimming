// The place's heights and sizes, in metres. No three.js here. map.ts holds what comes from the map.
// Height 0 is the square, 12 m over the sea.
// What the finished station adds is a guess from the design pictures and the brochure of 2017: no plan with measures was found.
import type { Hole } from '../../../shared/diorama/flights.js';
import { fine, nearest } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, PLATFORMS, ROOF, TANGENT, TRACKS } from './map.ts';

export { BLOCK };
/** The foot of the soil under the block. */
export const BASE = -13;
/** The lines run on past the block by this much, and fade. */
export const MORE = 42;
/** The town runs on this far behind the block, and fades from half of it on. */
export const BEHIND = 90;
const RUN = BLOCK.x0 - 1, OUT = BLOCK.front + 1;

/** The part of a line that lies on the block or past its right end. The left face is a clean cut through everything. */
export function from(line: readonly Point[]): Point[] {
  return line.flatMap((b, i) => {
    const a = line[i - 1], at = (): Point => [BLOCK.x0, a[1] + (b[1] - a[1]) * (BLOCK.x0 - a[0]) / (b[0] - a[0])];
    return [...(a && (a[0] - BLOCK.x0) * (b[0] - BLOCK.x0) < 0 ? [at()] : []), ...(b[0] >= BLOCK.x0 ? [b] : [])];
  });
}
/** The street's own levels: a road lies a little over the ground, and a kerb over it. */
export const STREET = { road: 0.03, walk: 0.15, slab: -0.6 };
/** The tracks: the bed from the height model, and platforms 76 cm over the rails. The deck's thickness is a guess. */
export const DECK = { ceiling: 3.9, top: 4.9, rail: 5.2, platform: 5.96 };
/** The hall under the tracks runs from the left face to here. Solid ground carries the tracks past it. */
export const HALL = { x1: 75, back: -44.5 };

/** A line with its corners cut twice, so that a train turns gently. */
export function smooth(line: readonly Point[]): Point[] {
  let l = [...line];
  for (let k = 0; k < 2; k++) l = [l[0], ...l.slice(1).flatMap((b, i): Point[] => { const a = l[i]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }), l[l.length - 1]];
  return l;
}
/** The middle of the twelve tracks. The rails and the trains follow it. */
export const RAILS = TRACKS.map(smooth);

/** The levels under the ground. The bicycles and the short stop share the first one. */
export const LOW = { floor: -3.6, slab: 0.6 };
/** The car park: three floors, and the thickness of each. */
export const PARK = { x1: 75, z0: 68, floors: [-3.4, -6.4, -9.4], slab: 0.35 };
/** The Tangent: its tunnel's floor, where it starts to climb, its slope, and the height of its room. */
export const ROAD = { floor: -8.7, climb: 45, slope: 0.05, half: 3.5, ceiling: LOW.floor - LOW.slab };
/** The road's height at x. */
export const roadY = (x: number) => ROAD.floor + Math.max(0, x - ROAD.climb) * ROAD.slope;
/** The rooms cut out of the soil. The first four run out through the left face, and the car park through the front one too. */
export const ROOMS = {
  bikes: { a: RUN, b: HALL.x1, c: -42, d: 32 }, stop: { a: RUN, b: HALL.x1, c: 32.6, d: 67.4 },
  tunnel: { a: RUN, b: BLOCK.x1 + 1, c: 32.6, d: 67.4 }, park: { a: RUN, b: PARK.x1, c: PARK.z0, d: OUT },
  /** Past the hall the road lies open: under the tracks, and beside platform 12. */
  trench: { a: HALL.x1 + 1, b: BLOCK.x1 + 1, c: 46, d: 67.4 },
} satisfies Record<string, Hole>;
/** The middle of the Tangent's two roads, in short pieces. */
export const ROADS = TANGENT.map(l => fine(from(l).filter(p => p[0] <= BLOCK.x1 + 11), 5));

/** The road for buses, cyclists and walkers: from the city side at a slant under the station, and round the bus station. */
/** The middle of the slanted road: a point on it, its way, and the z of its level part on the city side. */
export const SLANT_AT = { x: -84, z: -50, dx: 92 / Math.hypot(92, 110), dz: 110 / Math.hypot(92, 110), level: -68 };
export const SLANT: Point[] = [[BLOCK.x0, -68], [-105.5, -68], [-102.2, -67.2], [-99, -65.5], [-94.9, -63], [-84, -50], [8, 60], [14.7, 68]];
export const SLANT_WIDE = 11;
/** True where a point stands clear of the slanted road by this much. */
export const offSlant = (p: Point, by = 1.5) => nearest(SLANT, p).d > SLANT_WIDE / 2 + by;
/** The bus station: 17 slanted stops in one row. lanes gives the z of its lanes: to the left, away from the stops to the right, to the stops to the right, and out at the right end.
 * turnX is where the first one turns round to the last, and loopX where a bus turns back at the right end. */
export const BUSES = { count: 17, x0: -82, step: 7.9, z: 84, long: 15, wide: 2.6, turn: -0.75, lanes: { back: 71, away: 75.4, front: 93.5, out: 95 }, turnX: -101, loopX: 58, lane: [69.1, 95.4], right: 97 } as const;
export const stops = (): Point[] => Array.from({ length: BUSES.count }, (_, i) => [BUSES.x0 + i * BUSES.step, BUSES.z]);
/** The pole with the timetable stands on the middle line of a stop, this far from its middle to the station. */
export const POLE_AT = 3.4;

/** The way down from the hall to the bicycles, open to the light. Stairs lead down at one end, and a ramp at the other (paths.ts). */
export const WELL: Hole = { a: 35, b: 46, c: -28, d: 16 };
/** The stairs from the hall to each platform: where the foot stands, and which way they climb. */
export const CLIMB = { feet: [[22, 1], [58, -1]] as const, wide: 2.2 };
const RISE = Math.sqrt(3);

export type Row = (typeof PLATFORMS)[number];
/** Reads the platform's two edges at x. */
export function edges({ rows }: Row, x: number): { back: number; front: number } {
  const i = Math.min(rows.length - 1, Math.max(1, rows.findIndex(r => r[0] >= x))), [a, b] = [rows[i - 1], rows[i]], t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
  return { back: a[1] + (b[1] - a[1]) * t, front: a[2] + (b[2] - a[2]) * t };
}
export const middle = (row: Row, x: number) => { const { back, front } = edges(row, x); return (back + front) / 2; };
/** The outline of a platform. */
export const outline = ({ rows }: Row): Point[] => [...from(rows.map((r): Point => [r[0], r[1]])), ...from(rows.map((r): Point => [r[0], r[2]])).reverse()];
/** The flights to the platforms: the upper end, then the lower one. */
export function flights() {
  return PLATFORMS.flatMap(row => CLIMB.feet.map(([x, dir]) => {
    const top = x + dir * DECK.platform * RISE;
    return { x1: top, y1: DECK.platform, x2: x, y2: 0, z: middle(row, (x + top) / 2), w: CLIMB.wide };
  }));
}
/** The hole that a flight needs in the deck: over its steps, as far down as a head needs. */
export function holeOver(f: ReturnType<typeof flights>[number]): Hole {
  const end = f.x1 + (f.x2 - f.x1) * 0.62;
  return { a: Math.min(f.x1, end), b: Math.max(f.x1, end), c: f.z - f.w / 2 - 0.1, d: f.z + f.w / 2 + 0.1 };
}

/** The wide steps down the well: their two sides, the foot, and how many. */
export const STAIR = { x0: 37, x1: 44, foot: WELL.d - 0.5 - 21 * 0.32, count: 21 };
/** The travel centre and shops: two rooms with glass fronts. Each is x from and to, then z. */
export const SHOPS = [[-22, 12, -40, -30], [66, 74, -38, 30]] as const;
/** The racks: two rows stand back to back, with a way between. */
export const RACKS: (readonly [number, number, number, number])[] = [];
for (let x = BLOCK.x0 + 4; x < ROOMS.bikes.b - 6; x += 7) for (let z = -38; z < 32; z += 14) if (x + 4 < WELL.a || x > WELL.b) RACKS.push([x, x + 3.6, z, Math.min(z + 10, 31)]);

/** The roof: waves along the tracks. The arches stand on forked feet in the troughs. crest is 13 m over the platform, as the project's news says. */
export const WAVE = { x0: Math.round(ROOF.x0), x1: Math.round(ROOF.x1), long: 53, crest: 12.6, trough: 7, thick: 0.9, light: 1.5, rib: 0.7, deep: 1.1 };
/** The roof's top over the platform at x. Both ends reach up. */
export const waveAt = (x: number) => WAVE.trough + (WAVE.crest - WAVE.trough) * (0.5 + 0.5 * Math.cos(2 * Math.PI * (x - WAVE.x0) / WAVE.long));
/** Where the feet stand. */
export const feet = () => Array.from({ length: Math.round((WAVE.x1 - WAVE.x0) / WAVE.long) }, (_, i) => WAVE.x0 + (i + 0.5) * WAVE.long);

/** Buses and cars as plain boxes, and the size of a train. */
export const BOXES = { train: { long: 26.4, wide: 2.85, high: 4.2, gap: 0.6 }, bus: { long: 12, wide: 2.55, high: 3.1, gap: 0.6 }, car: { long: 4.4, wide: 1.8, high: 1.5, gap: 9 } };
/** The city square: the paved part by the station, its water between two planted beds, the green place of the old bus station, and the small office. */
export const SQUARE = { paved: [-78, 74, -66, -45.5], water: [-44, -22, -62.5, -51.5], beds: [[-72, -50], [-16, 4]], green: [10, 84, -86, -68], office: [92, 124, -84, -64], office_high: 10 } as const;
/** The old pillar on the crossroads. */
export const PILLAR: Point = [-63, -94];
