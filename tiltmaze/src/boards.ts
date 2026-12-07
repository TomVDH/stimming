// The hand-made layouts, as data. x runs right, z runs toward the player.
import type { Box, Spot } from './roll.ts';

// The half width and half depth of the play area.
export const HX = 1.4;
export const HZ = 1.1;
// Half the thickness of an inner wall.
const T = 0.025;

// A wall along x, at depth z.
const across = (x0: number, x1: number, z: number): Box => ({ x0, x1, z0: z - T, z1: z + T });
// A wall along z, at place x.
const down = (z0: number, z1: number, x: number): Box => ({ x0: x - T, x1: x + T, z0, z1 });

// route: the printed line from start to goal.
// The holes are in route order; their numbers follow it.
export interface Board { start: Spot, goal: Spot, walls: Box[], holes: Spot[], route: Spot[] }

// The four outer rails; they stand just outside the play area.
export const RAIL = 0.08;
export const RAILS: Box[] = [
  { x0: -HX - RAIL, x1: -HX, z0: -HZ - RAIL, z1: HZ + RAIL },
  { x0: HX, x1: HX + RAIL, z0: -HZ - RAIL, z1: HZ + RAIL },
  { x0: -HX, x1: HX, z0: -HZ - RAIL, z1: -HZ },
  { x0: -HX, x1: HX, z0: HZ, z1: HZ + RAIL },
];

// Four lanes that snake from far left to near left.
export const BOARD: Board = {
  start: { x: -1.22, z: -0.82 },
  goal: { x: -1.22, z: 0.82 },
  walls: [
    across(-HX, 0.95, -0.55),
    across(-0.95, HX, 0),
    across(-HX, 0.95, 0.55),
    down(-HZ, -0.82, -0.5), down(-0.84, -0.55, 0.25),
    down(-0.55, -0.31, -0.3), down(-0.25, 0, 0.4),
    down(0, 0.25, -0.4), down(0.3, 0.55, 0.4),
    down(0.55, 0.8, 0.35), down(0.85, HZ, -0.45),
  ],
  holes: [
    { x: -0.12, z: -0.98 }, { x: 0.65, z: -0.68 },
    { x: 1.29, z: -0.13 }, { x: 0.74, z: -0.42 }, { x: 0.06, z: -0.13 }, { x: -0.68, z: -0.43 },
    { x: -0.72, z: 0.42 }, { x: 0.02, z: 0.13 }, { x: 0.78, z: 0.42 },
    { x: 1.29, z: 0.99 }, { x: 0.68, z: 0.99 }, { x: -0.06, z: 0.67 }, { x: -0.8, z: 0.98 },
  ],
  route: [
    [-1.22, -0.82], [-0.5, -0.7], [-0.12, -0.76], [0.25, -0.97], [0.65, -0.9], [1.15, -0.82], [1.18, -0.34],
    [0.74, -0.2], [0.4, -0.4], [0.06, -0.36], [-0.3, -0.15], [-0.68, -0.18], [-1.18, -0.26], [-1.18, 0.22],
    [-0.72, 0.2], [-0.4, 0.38], [0.02, 0.36], [0.4, 0.17], [0.78, 0.2], [1.18, 0.28], [1.18, 0.78],
    [0.68, 0.76], [0.35, 0.95], [-0.06, 0.92], [-0.45, 0.72], [-0.8, 0.73], [-1.22, 0.82],
  ].map(([x, z]) => ({ x, z })),
};
