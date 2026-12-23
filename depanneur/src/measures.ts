// Every size of the set, in metres.
// x is right, y is up, z comes toward the camera.
// The building fills x < 0 and z < 0; the streets meet at the origin.

/** The building: its side along each street, its height, the upper floor. */
export const HOUSE = { side: 9.5, h: 7.2, floor2: 3.6 };
export const FLUE = { x: -1.1, y: HOUSE.h + 1.7, z: -6.5, radius: .16 };

/** The door's face cuts the corner, from (-CUT, 0) to (0, -CUT). */
export const CUT = 1.9;

/** The glass on each street runs from the cut to here. */
export const FRONT = 6.6;

/** Fixtures against the walls: centre on the street, width and depth. */
export const NEWS = { x: -6.14, z: .36, width: .63, depth: .54 };
export const EMPTIES = { x: .3, z: -2.54, width: .46, depth: .9 };
/** Two tied bags on the street side of the footpath. */
export const BAGS = [
  { x: 2.75, z: -4.39, r: .315, h: .84, lean: -.085 },
  { x: 2.64, z: -3.84, r: .28, h: .66, lean: .05 },
];
/** Folded stands along the service wall. The blade stops at their feet. */
export const BOARDS = [
  { detour: false, x: .49, z: -7.52, width: .24, depth: 1.08, high: .66, top: 1.43, lean: .184, tilt: -.038 },
  { detour: true, x: .73, z: -8.7, width: .26, depth: 1.27, high: .46, top: 1.02, lean: .405, tilt: .045 },
] as const;

/** The ground: the walk, then the kerb, then the road. */
export const WALK = 3;
export const ROAD_Y = -0.15;

/** The snow grid: its corner, its cells and their size. It runs 35 m, out under every camera. */
export const SNOW = { x0: -11, z0: -11, nx: 700, nz: 700, cell: 0.05 };
/** Cells from the corner that the surface draws at full detail: 20 m round the shop. */
export const FINE = 400;

/** The door's steps: half their width, and how far they come out of the cut. */
export const STEPS = { half: 1.15, out: 0.8 };
export const STAIR = { x: -8, z: .84, run: 1.1, radius: 1.25, half: .48, count: 18 };
export const FOOT = { x: STAIR.x + STAIR.run + STAIR.radius, z: STAIR.z + STAIR.radius };

/** Centres, half spans and extra depth of the plough loads. */
export const BANKS = [
  [-8.9, 3.52, 1.55, .96, .24], [-5.54, 3.68, 1.25, .91, .17],
  [-2.32, 3.34, 1.68, 1.05, .3], [-1.42, 3.89, .91, .75, .17],
  [.73, 3.57, 1.28, 1.07, .31], [1.56, 3.21, .73, .8, .2],
  [3.58, 1.39, 1.06, .98, .26], [3.33, -.35, .96, 1.64, .19],
  [3.55, -4.6, 1.08, 1.38, .31], [4.35, -5.57, .87, .8, .21],
] as const;

/** The car parked nearest the shop: its middle, its length and its width. */
export const PARKED = { x: 4.5, z: -7.7, long: 4, wide: 1.7 };

/** The hydrant and the parking sign by the shop: the shovel stops at them. */
export const HYDRANT = { x: -7.6, z: 2.75, r: 0.2 };
export const SIGNPOST = { x: -9.3, z: 3.2, r: 0.07 };

/** The cast bases sit inside the kerb. The swan neck carries the bowl out over the road. */
export const POSTS = { front: [-11.6, -25], side: [8.2, 23], frontK: [130, 90], sideK: [170, 90],
  line: WALK - .28, radius: .16, arm: 2.78, height: 7.05 };
export const POST_BASES = [
  ...POSTS.front.map(x => ({ x, z: POSTS.line, r: POSTS.radius })),
  ...POSTS.side.map(d => ({ x: POSTS.line, z: -d, r: POSTS.radius })),
];
/** The lamp heads, seen from above. Down the side street, the distance runs to -z. */
export const LAMPS = [
  ...POSTS.front.map((d, i) => ({ x: d, y: POSTS.height, z: POSTS.line + POSTS.arm, k: POSTS.frontK[i] })),
  ...POSTS.side.map((d, i) => ({ x: POSTS.line + POSTS.arm, y: POSTS.height, z: -d, k: POSTS.sideK[i] })),
];

/** The shovel's blade, in metres, and how fast it goes empty and full. */
export const SHOVEL = { width: 0.7, high: 0.32, fast: 6, slow: 2.2, gap: .08 };
