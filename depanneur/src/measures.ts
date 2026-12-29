// Every size of the set, in metres, and the shot.
// x is right, y is up, z comes toward the camera.
// The building fills x < 0 and z < 0; the streets meet at the origin.
import type { Shot } from './view.ts';

/** The building: its side along each street, its height, the upper floor. */
export const HOUSE = { side: 9.5, h: 7.2, floor2: 3.6 };

/** The door's face cuts the corner, from (-CUT, 0) to (0, -CUT). */
export const CUT = 1.9;

/** The glass on each street runs from the cut to here. */
export const FRONT = 6.6;

/** The ground: the walk, then the kerb, then the road. */
export const WALK = 3;
export const ROAD_Y = -0.15;

/** The snow grid: its corner, its cells and their size. */
export const SNOW = { x0: -11, z0: -11, nx: 400, nz: 400, cell: 0.05 };

/** The door's steps: half their width, and how far they come out of the cut. */
export const STEPS = { half: 1.15, out: 0.8 };

/** The car parked nearest the shop: its middle, its length and its width. */
export const PARKED = { x: 4.5, z: -7.7, long: 4.4, wide: 1.7 };

/** The shovel's blade, in metres, and how fast it goes empty and full. */
export const SHOVEL = { width: 0.7, high: 0.32, fast: 6, slow: 2.2 };

/** One floor up, across the crossing. The camera does not move. */
export const SHOT: Shot = { pos: [8.4, 4.3, 15.4], aim: [-1.5, 2.1, -1.6], fov: 38, width: 10.5, near: 0.3, far: 90, sky: [0.25, 0.02, 25], fog: [16, 52] };
