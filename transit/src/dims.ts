// Every size of the hub, in metres. No three.js here.
// x runs along the lines, y is height over the road, z comes to the viewer.

/** The block: half its width, the cut face, the back, and the foot of the soil. */
export const BLOCK = { x: 33, front: 10.5, back: -24.5, base: -22 };
/** The outer walls are this thick. They stand inside the block's edge. */
export const WALL = 0.6;
/** The lines run on past the block to this x. */
export const FAR = 90;

/** The floor of each level. */
export const FLOOR = { road: 0, pavement: 0.15, platform: 0.3, concourse: -5.4, subA: -11.2, subB: -16.6, monorail: 9.7 };
/** The slab under each level, as its lower face. */
export const UNDER = { street: -1.2, concourse: -6.2, cavern: -18.9, monorail: 8.7 };

/** The street, front to back: each strip's near and far z. */
export const STRIP = { pavement: [10.5, 5.5], island: [2, -2], broad: [-8.5, -16.5], bed: [-16.5, -24.5] } as const;
/** The centre z of each line. */
export const LINE = { bus: 3.75, tram1: -3.5, tram2: -7, monorail: -14, train1: -18, train2: -22.2 };

/** The two subway lines cross in an X, one over the other, in one open hall. */
export const SUB = {
  // Each line turns this far from the x axis; they cross at x 0 and this z.
  turn: 18 * Math.PI / 180, z: -7,
  // Across a line: its track centres, its platform edges and its outer edges.
  track: 1.9, edge: 3.3, out: 7.5,
  // Half a platform's length, and the platform's height over the rails.
  half: 28.5, rise: 1.05,
  // The round tube takes both tracks: its inner radius, shell, and centre over the rails.
  tube: 4.3, shell: 0.35, up: 1.6,
};
/** A line's side: A lies on top and goes back to the right; B goes the other way. */
export const SIDE = { A: -1, B: 1 } as const;
/** The z of a point on a line, at x and at off metres to the viewer's side. */
export const subZ = (side: number, x: number, off = 0) => SUB.z + side * x * Math.tan(SUB.turn) + off / Math.cos(SUB.turn);
/** The train's rail tops lie low, so trams and train share one platform. */
export const TRAIN_RAIL = -0.46;
/** The monorail's beam and deck. */
export const BEAM = { top: 8.5, w: 0.85, h: 1.5 };
export const DECK = { x: 26, near: -8.5, far: -12.45, roof: 14 };
export const GAUGE = 1.435;

/** The column lines along x. */
export const COLS = [-26, -17, -9, 9, 17, 26];
export const PYLONS = [-25, -9, 9, 25];

/** A pair of escalators: the upper and lower end, the centre z and the width. */
export interface Flight { x1: number; y1: number; x2: number; y2: number; z: number; w: number }
// Escalators climb at 30 degrees.
const RUN = Math.sqrt(3);
// dir is 1 when the flight goes down to the right.
const flight = (x1: number, y1: number, y2: number, dir: 1 | -1, z: number, w: number): Flight => ({ x1, y1, x2: x1 + dir * (y1 - y2) * RUN, y2, z, w });
export const FLIGHTS = {
  island: flight(-4, FLOOR.platform, FLOOR.concourse, 1, 0, 2.2),
  pavement: flight(16, FLOOR.pavement, FLOOR.concourse, 1, 9, 1.6),
  broad: flight(12, FLOOR.platform, FLOOR.concourse, 1, -10.5, 2.4),
  monorail: flight(2.3, FLOOR.monorail, FLOOR.platform, -1, -10.5, 2.2),
  aNear: flight(-24, FLOOR.concourse, FLOOR.subA, 1, 3.2, 2.4),
  aFar: flight(-24, FLOOR.concourse, FLOOR.subA, 1, -8.1, 2.4),
  bNear: flight(28, FLOOR.concourse, FLOOR.subB, -1, 1.5, 2.4),
  // Where the lines cross, a flight joins A and B on each side.
  crossNear: flight(-4.68, FLOOR.subA, FLOOR.subB, 1, SUB.z + 6.9, 1.6),
  crossFar: flight(4.68, FLOOR.subA, FLOOR.subB, -1, SUB.z - 6.9, 1.6),
};
/** The lift joins the concourse, the broad platform and the monorail. */
export const LIFT = { x: 5.4, z: -10.5, w: 2.2 };

/** A hole in a slab: x from a to b, z from c to d. */
export interface Hole { a: number; b: number; c: number; d: number }
// Clear height over an escalator's steps.
const HEAD = 2.3;
/** The hole that a flight needs in the slab at its upper end, thick metres deep. */
export function holeOf(f: Flight, thick: number): Hole {
  const x = f.x1 + Math.sign(f.x2 - f.x1) * (thick + HEAD) * RUN;
  return { a: Math.min(f.x1, x), b: Math.max(f.x1, x), c: f.z - f.w / 2, d: f.z + f.w / 2 };
}
export const LIFT_HOLE: Hole = { a: LIFT.x - LIFT.w / 2, b: LIFT.x + LIFT.w / 2, c: LIFT.z - LIFT.w / 2, d: LIFT.z + LIFT.w / 2 };
