// Escalators: their slope, and the holes that they need in a slab. Pure: no three.js here.
/** A hole in a slab: from a to b in x, and from c to d in z. */
export interface Hole { a: number; b: number; c: number; d: number }
/** A pair of escalators: the upper and lower end, the centre z and the width. */
export interface Flight { x1: number; y1: number; x2: number; y2: number; z: number; w: number }
// Escalators climb at 30 degrees.
const RUN = Math.sqrt(3);
// Clear height over an escalator's steps.
const HEAD = 2.3;
/** A flight from its upper end, down to the height y2. dir is 1 when it goes down to the right. */
export const flight = (x1: number, y1: number, y2: number, dir: 1 | -1, z: number, w: number): Flight => ({ x1, y1, x2: x1 + dir * (y1 - y2) * RUN, y2, z, w });
/** The hole that a flight needs in the slab at its upper end, thick metres deep. */
export function holeOf(f: Flight, thick: number): Hole {
  const x = f.x1 + Math.sign(f.x2 - f.x1) * (thick + HEAD) * RUN;
  return { a: Math.min(f.x1, x), b: Math.max(f.x1, x), c: f.z - f.w / 2, d: f.z + f.w / 2 };
}
