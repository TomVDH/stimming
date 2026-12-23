// The way in and the way out, in plan. No three.js here.
// Two lanes leave the turntable at an angle, then bend to run side by side.
import { bayX, rowZ, X0 } from './scene/dims.ts';
import { B, EXIT } from './park.ts';

/** The turntable: its centre and its radius, in metres. */
export const TABLE = { x: X0 - 3.85, z: rowZ(0), r: 2.9 };
/** The bay's centre to the turntable's centre. */
export const REACH = bayX(EXIT % B) - TABLE.x;
/** A lane's angle at the turntable, and half its width. */
export const ANGLE = 26 * Math.PI / 180, HALF = 1.5;
// The bend's radius, the gap between a lane and the middle line, and the straight before the bend.
const BEND = 8, SIDE = 2.6, FIRST = (SIDE - BEND * (1 - Math.cos(ANGLE))) / Math.sin(ANGLE);

/** Where the barrier stands, where the next car waits, and where the street ends, in metres of lane. */
export const GATE = 4.7, WAIT = 7.7, FAR = 50;

/** The two lanes: out runs behind, in runs in front. Traffic keeps right. */
export const OUT = -1, IN = 1;
/** A place in plan. h is the car's turn about y; a car with h 0 looks along +x. */
export interface Spot { x: number; z: number; h: number }

/** The point s metres along a lane, side metres to its outer edge. The car on it looks the way it drives. */
export function lane(way: number, s: number, side = 0): Spot {
  const a = ANGLE - Math.min(ANGLE, Math.max(0, (s - FIRST) / BEND)), past = Math.max(0, s - FIRST - BEND * ANGLE);
  const line = Math.min(s, FIRST), sin = Math.sin(a), cos = Math.cos(a);
  const along = line * Math.cos(ANGLE) + BEND * (Math.sin(ANGLE) - sin) + past, off = line * Math.sin(ANGLE) + BEND * (cos - Math.cos(ANGLE));
  return { x: TABLE.x - along + side * sin, z: TABLE.z + way * (off + side * cos), h: way === OUT ? Math.PI - a : a };
}
