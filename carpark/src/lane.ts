// The ways in and out, in plan. No three.js here.
// A door has a turntable and two lanes, a mirror image of the other door's.
// The two in lanes run side by side in the middle; the out lanes run outside.
// A drive-through door has one straight lane, which starts at the pallet.
import { site } from './site.ts';

/** The turntables' radius, in metres. */
export const TABLE = 2.9;
/** The turntables' centres on the street, or the start of a straight lane, and the side of each door's in lane: -1 behind the door, 1 in front of it. */
export const DOORS = site.doors.map(({ wall, z, way, turn, through }) => ({ wall, x: wall - site.apron, z, way, turn, through }));
/** The pallet's centre at the door to the turntable's centre. */
export const REACH = site.reach;
/** A lane's angle at the turntable, and half its width. */
export const ANGLE = 26 * Math.PI / 180, HALF = 1.5;
/** Half the width of a straight lane. */
export const SLIM = 1.27;
// The bend's radius, the gap between a lane and its door's middle line, and the straight before the bend.
const BEND = 8, SIDE = 2.6, FIRST = (SIDE - BEND * (1 - Math.cos(ANGLE))) / Math.sin(ANGLE);

/** Where the barrier stands, where the next car waits, and where the street ends, in metres of lane. */
export const GATE = 8.7, WAIT = 11.8, FAR = 50;

/** The turn ahead of a car at s on a lane of door d: 1 for left, -1 for right, 0 for none. to: 1 when its s grows. */
export function bendAt(d: number, kind: number, s: number, to: number): number {
  // A driver signals from this far before a bend, in metres.
  const turn = lane(d, kind, Math.max(0, s + to * 10)).h - lane(d, kind, s).h;
  // A growing h turns the car to its left.
  return Math.abs(turn) < 0.03 ? 0 : Math.sign(turn);
}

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
export const TABLES = DOORS.flatMap(({ x, z, through }, d) => (through ? [] : [place(d, { x, z, h: 0 })]));

/** The point s metres along a lane of door d, side metres to its outer edge. The car on it looks the way it drives. */
export function lane(d: number, kind: number, s: number, side = 0): Spot {
  if (DOORS[d].through) return { x: DOORS[d].x - s, z: DOORS[d].z + kind * DOORS[d].way * side, h: kind === OUT ? Math.PI : 0 };
  const a = ANGLE - Math.min(ANGLE, Math.max(0, (s - FIRST) / BEND)), past = Math.max(0, s - FIRST - BEND * ANGLE);
  const line = Math.min(s, FIRST), sin = Math.sin(a), cos = Math.cos(a), { x, z, way } = DOORS[d], to = kind * way;
  const along = line * Math.cos(ANGLE) + BEND * (Math.sin(ANGLE) - sin) + past, off = line * Math.sin(ANGLE) + BEND * (cos - Math.cos(ANGLE));
  return { x: x - along + side * sin, z: z + to * (off + side * cos), h: (kind === OUT ? Math.PI : 0) + to * a };
}
