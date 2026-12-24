// The ways in and out, in plan. No three.js here.
// Each door has a turntable and two lanes, a mirror image of the other door's.
// The two in lanes run side by side in the middle; the out lanes run outside.
import { site } from './site.ts';

/** The turntables' radius, in metres. */
export const TABLE = 2.9;
/** The turntables' centres on the street, and the side of each door's in lane: -1 behind the door, 1 in front of it. */
export const DOORS = site.doors.map(({ wall, z, way, turn }) => ({ wall, x: wall - site.apron, z, way, turn }));
/** The pallet's centre at the door to the turntable's centre. */
export const REACH = site.reach;
/** A lane's angle at the turntable, and half its width. */
export const ANGLE = 26 * Math.PI / 180, HALF = 1.5;
// The bend's radius, the gap between a lane and its door's middle line, and the straight before the bend.
const BEND = 8, SIDE = 2.6, FIRST = (SIDE - BEND * (1 - Math.cos(ANGLE))) / Math.sin(ANGLE);

/** Where the barrier stands, where the next car waits, and where the street ends, in metres of lane. */
export const GATE = 8.7, WAIT = 11.8, FAR = 50;

/** The metres of lane from one car in the line to the next. */
export const SPACE = 6.4;

/** The two kinds of lane. */
export const OUT = -1, IN = 1;
/** A place in plan. h is the car's turn about y; a car with h 0 looks along +x. */
export interface Spot { x: number; z: number; h: number }

/** A place on door d's street, in the world. */
export function place(d: number, { x, z, h }: Spot): Spot {
  const { turn } = DOORS[d], cos = Math.cos(turn), sin = Math.sin(turn);
  return { x: x * cos + z * sin, z: z * cos - x * sin, h: h + turn };
}
/** The turntables' centres in the world. */
export const TABLES = DOORS.map(({ x, z }, d) => place(d, { x, z, h: 0 }));

/** The point s metres along a lane of door d, side metres to its outer edge. The car on it looks the way it drives. */
export function lane(d: number, kind: number, s: number, side = 0): Spot {
  const a = ANGLE - Math.min(ANGLE, Math.max(0, (s - FIRST) / BEND)), past = Math.max(0, s - FIRST - BEND * ANGLE);
  const line = Math.min(s, FIRST), sin = Math.sin(a), cos = Math.cos(a), { x, z, way } = DOORS[d], to = kind * way;
  const along = line * Math.cos(ANGLE) + BEND * (Math.sin(ANGLE) - sin) + past, off = line * Math.sin(ANGLE) + BEND * (cos - Math.cos(ANGLE));
  return { x: x - along + side * sin, z: z + to * (off + side * cos), h: (kind === OUT ? Math.PI : 0) + to * a };
}
