// The closed grey bank on the south-east corner, with a small shop at its south end. Pure: no three.js here.
// Its place follows the city's outline. The parts and their heights are read from Street View (July 2024), and Broadway's side is fitted to the outline.
import { street } from './dims.ts';
import { BUILDINGS } from './map.ts';
import type { Point } from './map.ts';

/** The outline in map.ts that it fills. */
export const PART = 16;
const [, SOUTH, CORNER, EAST] = BUILDINGS[PART].line, long = (b: Point) => Math.hypot(b[0] - CORNER[0], b[1] - CORNER[1]), unit = (b: Point): Point => [(b[0] - CORNER[0]) / long(b), (b[1] - CORNER[1]) / long(b)];
const E = unit(EAST), S = unit(SOUTH);
/** Its lengths on Broadway and on the Drive. */
export const WIDE = long(EAST), LONG = long(SOUTH);
/** The place e metres east along Broadway and s metres south along the Drive from the corner. */
export const at = (e: number, s: number): Point => [CORNER[0] + E[0] * e + S[0] * s, CORNER[1] + E[1] * e + S[1] * s];
/** How far the glass stands back under the roof's edge. */
export const BACK = 1.1;
/** Heights over the pavement at the corner: the white board, the glass over it, where the boards under the roof end, the roof's metal edge, and the roof. */
export const HIGH = { board: [2.58, 3.08], glass: 3.4, soffit: 3.38, edge: 4.45, top: 4.85, foot: street(...CORNER) };

/** One deep bay by metres along its front: at the street, and at the glass. */
export interface Bay { front: [number, number]; glass: [number, number] }
// The real front on Broadway is 20.1 m long.
const k = WIDE / 20.1, bay = (a: number, b: number, c = a, d = b, f = 1): Bay => ({ front: [a * f, b * f], glass: [c * f, d * f] });
/** The bays on Broadway by metres east: the corner, the doors, and the glass at the east end. One side of the doors' bay stands at an angle. */
export const BROADWAY = { corner: { front: [0, 4.05 * k], glass: [BACK, 4.05 * k] } as Bay, doors: bay(6.25, 13.45, 7.45, 13.45, k), end: { front: [15.8 * k, WIDE], glass: [15.8 * k, WIDE - BACK] } as Bay };
/** The bays on the Drive by metres south: the corner, the wide window, and the open shop. */
export const DRIVE = { corner: { front: [0, 3.95], glass: [BACK, 3.95] } as Bay, window: bay(10.85, 17), shop: bay(22.3, LONG - 0.35) };
/** The east side by metres south: the roof hangs over it as far as this, and the glass ends here. */
export const LANE = { bay: 16.5, glass: 6 };
/** The shop's white board on the Drive. */
export const SIGN = { from: 20.3, y: [2.95, 3.9] };
/** The walls under the roof, with the bays cut out. */
export const WALLS: Point[] = [
  [BACK, BACK], [BROADWAY.corner.glass[1], BACK], [BROADWAY.corner.front[1], 0], [BROADWAY.doors.front[0], 0], [BROADWAY.doors.glass[0], BACK], [BROADWAY.doors.glass[1], BACK], [BROADWAY.doors.front[1], 0], [BROADWAY.end.front[0], 0], [BROADWAY.end.glass[0], BACK], [WIDE - BACK, BACK],
  [WIDE - BACK, LANE.bay], [WIDE, LANE.bay], [WIDE, LONG], [0, LONG], [0, DRIVE.shop.front[1]], [BACK, DRIVE.shop.glass[1]], [BACK, DRIVE.shop.glass[0]], [0, DRIVE.shop.front[0]],
  [0, DRIVE.window.front[1]], [BACK, DRIVE.window.glass[1]], [BACK, DRIVE.window.glass[0]], [0, DRIVE.window.front[0]], [0, DRIVE.corner.front[1]], [BACK, DRIVE.corner.glass[1]],
].map(([e, s]) => at(e, s));

/** The blue fence round the closed bank: how far it stands out, its height, and its line from the Drive round both corners. */
export const FENCE = { out: 0.4, high: 2.45, line: [[0, 20], [-0.4, 20], [-0.4, -0.4], [WIDE + 0.4, -0.4], [WIDE + 0.4, 7], [WIDE - BACK, 7]].map(([e, s]) => at(e, s)) };
/** The ground that the fence closes. */
export const CLOSED: Point[] = [at(-FENCE.out, -FENCE.out), at(WIDE + FENCE.out, -FENCE.out), at(WIDE + FENCE.out, 7), at(-FENCE.out, 20)];
