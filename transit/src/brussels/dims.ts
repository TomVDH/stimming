// The place's heights and sizes, in metres. No three.js here. map.ts holds what comes from the map.
// Height 0 is the street, 21 m over the sea.
import type { Hole } from '../../../shared/diorama/flights.js';
import { nearest, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, METRO, PLATFORMS, STANDS } from './map.ts';

export { BLOCK };
/** The foot of the soil under the block. */
export const BASE = -23;
/** The lines run on past the block by this much, and fade. */
export const MORE = 42;

/** The street's own levels: a road lies a little over the ground, a pavement one kerb over it, and a tram's platform a little higher. */
export const STREET = { road: 0.03, walk: 0.15, halt: 0.3, under: -1.2 };
/** The viaduct, from the 3D map: the ceiling under it, the deck, the top of the rails and the platforms. */
export const DECK = { ceiling: 4.3, top: 5.6, rail: 5.8, platform: 6.5, wall: 6.9 };
/** The roofs over the platforms: their underside from photographs, and where they end towards the city from satellite pictures. */
export const CANOPY = { y: 10.5, thick: 0.35, end: -28 };
/** The tall brick face of the station over the covered street. The 3D map has the house at its left end, and the block at its right end, both 12 m high. */
export const FACE = { a: [-43.6, 25.9] as Point, b: [5, 27.1] as Point, low: DECK.ceiling, ledge: 8, high: 11.9, stub: [[5, 24.3], [8.7, 24.3], [8.7, 27.4], [5, 27.4]] as Point[] };
/** The front of the hall under the tracks, on the square. */
export const HALL_FRONT = { x0: 44.7, x1: 67.1, z: 28.82 };
/** The arched roof on the west side: its height, its ends, and the space between two skylights. Guesses from photographs. */
export const SHED = { y: 14.2, x1: -36, back: -118.5, front: -90, every: 9.4 };

/** Where the round columns of the covered street stand at z: on the strip between the two lanes of the buses, and behind the trams' platform. */
export const COLUMNS = (z: number): number[] => [...(z > -56 ? [-21.4 + 0.0175 * (22 - z)] : z > -88 ? [-21] : []), ...(z > -60 || z < -80 ? [-3.4] : [])];

/** The narrow strip between the bus lane and the trams, from the platform to the crossing: the map has a footway there. */
export const REFUGE: Point[] = [[-16.5, 13.9], [-14.05, 13.9], [-14.2, 18], [-15.65, 23], [-15.8, 25.4], [-16.6, 25.4]];

/** The levels under the covered street. The lowest floor lies 17.75 m down; the two others are guesses.
 * A metro platform stands 1 m over its rails, and a tram platform 0.3 m. */
export const HALL = -6;
export const DEEP = { upper: -11.4, lower: -17.75, metro: 1, tram: 0.3 } as const;
export type Level = 'upper' | 'lower';
/** The top of the rails on a level. */
export const railOf = (level: Level) => DEEP[level] - DEEP.metro;
/** The floor of a tram's platform on a level. */
export const lowOf = (level: Level) => railOf(level) + DEEP.tram;
/** The metro station's room, from the north wall to the front face, where the block is cut open. */
export const ROOM = { x0: -31.6, x1: -2.2, north: -66, slab: 0.9 };
/** The ticket hall's rooms, from the map's outline of the station. The first one runs out through the front face, and the last one is the shaft of the stairs from the square. */
export const HALLS: Hole[] = [{ a: ROOM.x0, b: ROOM.x1, c: -70, d: BLOCK.front + 1 }, { a: -57, b: 35, c: 46, d: 72 }, { a: 1.3, b: 5.1, c: 24.4, d: 46.5 }];
/** The stairs: from the square down to the hall, from the hall to the upper platform, and from there to the lower one. z runs from the top to the foot. */
export const STAIRS = {
  street: { x: 3.2, w: 3.6, z0: 24.5, z1: 42, y0: STREET.walk, y1: HALL },
  upper: { x: -17.4, w: 4, z0: 71, z1: 61.6, y0: HALL, y1: DEEP.upper },
  lower: { x: -17, w: 2.6, z0: 22, z1: 11, y0: DEEP.upper, y1: DEEP.lower },
} as const;
/** The hole that a stair needs in the floor at its top. head is the clear height over the steps. */
export function holeOver({ x, w, z0, z1 }: { x: number; w: number; z0: number; z1: number }, part = 0.85): Hole {
  const end = z0 + (z1 - z0) * part;
  return { a: x - w / 2, b: x + w / 2, c: Math.min(z0, end), d: Math.max(z0, end) };
}
/** The stairs from the hall at street level up to the platforms of tracks 3 to 20. Each climbs along x in the middle of its platform.
 * The real ones start past the block and have a landing half-way. Tracks 3 and 4 have a lift there on the map. The hole goes through the deck and the platform. */
export const CLIMB = { top: -57, foot: -68.4, w: 2.4 };
const midAt = (line: readonly Point[], x: number) => { const zs = Array.from({ length: 300 }, (_, i) => -130 + i * 0.55).filter(z => within([x, z], line)); return (zs[0] + zs[zs.length - 1]) / 2; };
export const UPS: { i: number; z: number; hole: Hole }[] = PLATFORMS.flatMap((p, i) => {
  const n = +p.tracks.split(', ')[0], z = midAt(p.line, -61);
  return n > 2 && n < 21 ? [{ i, z, hole: { a: -65.2, b: CLIMB.top, c: z - CLIMB.w / 2, d: z + CLIMB.w / 2 } }] : [];
});
/** The square columns of the hall stand in rows. None stands in the way of the stairs. */
export const freePost = (x: number, z: number) => !UPS.some(u => x > CLIMB.foot - 1.6 && x < CLIMB.top + 0.6 && Math.abs(z - u.z) < CLIMB.w / 2 + 0.7);
/** The wide platform of a level under the street has two halves: the metro's floor is high, and the tram's low. corners run from the back left one round. left is true where the metro is on the left. */
export function island(level: Level): { metro: Point[]; tram: Point[]; edge: [Point, Point]; left: boolean } {
  const [a, b, c, d] = order(STANDS.find(s => s.level === level && Math.max(...s.line.map(p => p[0])) - Math.min(...s.line.map(p => p[0])) > 8)!.line.slice(0, 4)), at = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const m = at(a, d, 0.5), left = nearest(METRO[`${level}Metro`], m).d < nearest(METRO[`${level}Tram`], m).d, share = left ? 0.72 : 0.28, e = at(a, b, share), f = at(d, c, share);
  return left ? { metro: [a, e, f, d], tram: [e, b, c, f], edge: [e, f], left } : { metro: [e, b, c, f], tram: [a, e, f, d], edge: [e, f], left };
}
/** The corners of a four-sided platform: back left, back right, front right, front left. */
function order(line: readonly Point[]): [Point, Point, Point, Point] {
  const [p, q, r, s] = [...line].sort((a, b) => a[1] - b[1]), by = (a: Point, b: Point): [Point, Point] => a[0] < b[0] ? [a, b] : [b, a];
  const [a, b] = by(p, q), [d, c] = by(r, s);
  return [a, b, c, d];
}
/** The few steps between the two halves: their middles along z, their width, and how far they reach onto the low half. */
export const LOWER_STEPS = { z: [-22, 38], w: 5, run: 1.1, count: 4 };

/** The outside of a train and of a tram, which the place must have room for. */
export const BOXES = { train: { wide: 2.85, high: 4.2 }, tram: { wide: 2.3, high: 3.4 } };

/** The tunnels go on from the north wall to this z. From the front face the tracks run on past the block, as the streets do. */
export const TUNNEL = -84;
/** The four tracks under the street, from the end of the tunnels to where they have faded. */
export const METRO_WAYS = Object.fromEntries(Object.entries(METRO).map(([id, line]) => {
  const on = (a: Point, b: Point, z: number): Point => [b[0] + (b[0] - a[0]) * (z - b[1]) / (b[1] - a[1]), z], n = line.length;
  return [id, [on([line[0][0], line[0][1] + 1], line[0], TUNNEL), ...line, on(line[n - 2], line[n - 1], BLOCK.front + MORE + 14)]];
})) as Record<keyof typeof METRO, Point[]>;

/** The kind of the track that a point under the street is nearest to. */
export function lineAt(level: Level, p: Point): 'metro' | 'tram' {
  return nearest(METRO[`${level}Metro`], p).d < nearest(METRO[`${level}Tram`], p).d ? 'metro' : 'tram';
}
/** The part of an outline to the left of x. */
export function leftOf(line: readonly Point[], x: number): Point[] {
  return line.flatMap((b, i) => {
    const a = line[(i || line.length) - 1], at = (): Point => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])];
    return [...(a[0] < x !== b[0] < x ? [at()] : []), ...(b[0] < x ? [b] : [])];
  });
}
/** The roofs over the platforms: the part of each platform that they cover. The last one ends at the brick face. */
export const canopies = () => PLATFORMS.filter(p => +p.tracks.split(', ')[1] > 4 && Math.max(...p.line.map(q => q[0])) > BLOCK.x0).map(p => leftOf(p.line, CANOPY.end).map(([x, z]): Point => [x, Math.min(z, FACE.a[1] - 0.5)]));
