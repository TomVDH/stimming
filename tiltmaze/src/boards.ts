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

const spots = (list: number[][]): Spot[] => list.map(([x, z]) => ({ x, z }));

// The four outer rails; they stand just outside the play area.
export const RAIL = 0.08;
export const RAILS: Box[] = [
  { x0: -HX - RAIL, x1: -HX, z0: -HZ - RAIL, z1: HZ + RAIL },
  { x0: HX, x1: HX + RAIL, z0: -HZ - RAIL, z1: HZ + RAIL },
  { x0: -HX, x1: HX, z0: -HZ - RAIL, z1: -HZ },
  { x0: -HX, x1: HX, z0: HZ, z1: HZ + RAIL },
];

// Four lanes that snake from far left to near left.
const LANES: Board = {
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
  route: spots([
    [-1.22, -0.82], [-0.5, -0.7], [-0.12, -0.76], [0.25, -0.97], [0.65, -0.9], [1.15, -0.82], [1.18, -0.34],
    [0.74, -0.2], [0.4, -0.4], [0.06, -0.36], [-0.3, -0.15], [-0.68, -0.18], [-1.18, -0.26], [-1.18, 0.22],
    [-0.72, 0.2], [-0.4, 0.38], [0.02, 0.36], [0.4, 0.17], [0.78, 0.2], [1.18, 0.28], [1.18, 0.78],
    [0.68, 0.76], [0.35, 0.95], [-0.06, 0.92], [-0.45, 0.72], [-0.8, 0.73], [-1.22, 0.82],
  ]),
};

// Five columns to slalom, from far left to near right.
const SLALOM: Board = {
  start: { x: -1.12, z: -0.9 },
  goal: { x: 1.12, z: 0.88 },
  walls: [
    down(-HZ, 0.65, -0.84),
    down(-0.65, HZ, -0.28),
    down(-HZ, 0.65, 0.28),
    down(-0.65, HZ, 0.84),
  ],
  holes: spots([
    [-0.97, -0.38], [-1.27, 0.12], [-0.97, 0.55], [-0.84, 0.99],
    [-0.71, 0.45], [-0.41, -0.02], [-0.71, -0.48], [-0.28, -0.99],
    [0.15, -0.45], [-0.15, 0.05], [0.15, 0.52], [0.28, 0.99],
    [0.41, 0.45], [0.71, -0.02], [0.41, -0.48], [0.84, -0.99],
    [1.27, -0.4], [0.97, 0.1], [1.27, 0.5],
  ]),
  route: spots([
    [-1.12, -0.9], [-1.2, -0.38], [-1.04, 0.12], [-1.2, 0.55], [-1.08, 0.82], [-0.84, 0.8], [-0.58, 0.72],
    [-0.47, 0.45], [-0.65, -0.02], [-0.47, -0.48], [-0.45, -0.75], [-0.28, -0.8], [-0.08, -0.72],
    [-0.09, -0.45], [0.09, 0.05], [-0.09, 0.52], [0.08, 0.8], [0.28, 0.8], [0.48, 0.72],
    [0.65, 0.45], [0.47, -0.02], [0.65, -0.48], [0.68, -0.75], [0.84, -0.8], [1.02, -0.7],
    [1.03, -0.4], [1.2, 0.1], [1.03, 0.5], [1.12, 0.88],
  ]),
};

// A spiral: twice round, then into the middle.
const SPIRAL: Board = {
  start: { x: -1.18, z: -0.87 },
  goal: { x: 0.3, z: 0 },
  walls: [
    // The outer ring, open at the far left.
    across(-0.965, 0.965, -0.64), across(-0.965, 0.965, 0.64), down(-0.64, 0.64, 0.94),
    down(-0.64, -0.55, -0.94), down(-0.12, 0.64, -0.94),
    // The inner ring, open on its left.
    across(-0.525, 0.525, -0.2), across(-0.525, 0.525, 0.2), down(-0.2, 0.2, 0.5), down(-0.2, -0.1, -0.5),
    // Two stops that send the ball the long way round.
    across(-HX, -0.94, -0.55), across(-0.94, -0.5, -0.1),
  ],
  holes: spots([
    [-0.55, -1], [0.05, -0.76], [0.65, -1], [1.3, -1], [1.056, -0.3], [1.31, 0.3], [1.3, 1],
    [0.6, 0.755], [0, 1], [-0.6, 0.755], [-1.3, 1], [-1.056, 0.4], [-1.31, -0.05], [-1.31, -0.436],
    [-0.2, -0.51], [0.35, -0.33], [0.828, -0.529], [0.82, 0], [0.828, 0.529],
    [0.3, 0.33], [-0.25, 0.51], [-0.826, 0.2], [-0.15, -0.086],
  ]),
  route: spots([
    [-1.18, -0.87], [-0.55, -0.82], [0.05, -0.93], [0.65, -0.82], [1.12, -0.85], [1.22, -0.3], [1.12, 0.3],
    [1.12, 0.85], [0.6, 0.94], [0, 0.8], [-0.6, 0.94], [-1.12, 0.85], [-1.22, 0.4], [-1.1, -0.05],
    [-1.16, -0.33], [-0.94, -0.33], [-0.72, -0.34], [-0.66, -0.44], [-0.2, -0.36], [0.35, -0.48],
    [0.68, -0.4], [0.66, 0], [0.68, 0.4], [0.3, 0.48], [-0.25, 0.35], [-0.68, 0.42], [-0.72, 0.08],
    [-0.5, 0.06], [-0.15, 0.08], [0.3, 0],
  ]),
};

export const BOARDS: readonly Board[] = [LANES, SLALOM, SPIRAL];
