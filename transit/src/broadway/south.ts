// The south side of Broadway: the big market's own grid, and the station's south lobby beside it, under the platforms. Pure: no three.js here.
// The market's outline and the real places of the stairs are on the map. The fronts are read from Street View (July 2024).
import { STATION } from './map.ts';
import type { Point } from './map.ts';

const [ne, nw, sw] = STATION.market, long = Math.hypot(ne[0] - nw[0], ne[1] - nw[1]), deep = Math.hypot(sw[0] - nw[0], sw[1] - nw[1]);
/** The place e metres east and n metres south of the market's corner at the station. */
export const grid = (e: number, n: number): Point => [nw[0] + (ne[0] - nw[0]) * e / long + (sw[0] - nw[0]) * n / deep, nw[1] + (ne[1] - nw[1]) * e / long + (sw[1] - nw[1]) * n / deep];
/** The market's height over 0, and the height of its floor, which the walls are measured from. */
export const MARKET = { top: 9.1, foot: 1.1 };
/** The lobby: its west wall, its front and its back, the closed rooms in its middle, and its height under the platforms. */
export const LOBBY = { west: -23.4, front: 0, back: 50, rooms: { e0: -16.9, e1: -8.7, n: 14.5 }, high: 6.6 };
const quad = (e0: number, e1: number, n0: number, n1: number): Point[] => [grid(e0, n0), grid(e1, n0), grid(e1, n1), grid(e0, n1)];
/** The market as three boxes: the hall, its part at the south, and the porch. */
export const BOXES: Point[][] = [quad(0, 43.7, 0, 69.7), quad(0, 21.7, 69.7, 77.7), quad(43.7, 46.3, 13.8, 41.5)];
/** The rooms, the west wall and the back wall as outlines. */
export const ROOMS = quad(LOBBY.rooms.e0, LOBBY.rooms.e1, LOBBY.front, LOBBY.rooms.n), WEST_WALL = quad(LOBBY.west - 0.2, LOBBY.west, LOBBY.front, LOBBY.back), BACK_WALL = quad(LOBBY.west - 0.2, 1.5, LOBBY.back, LOBBY.back + 0.3);
/** The stairs to both platforms, near the real ones: the foot, the top, the width and how long the hole over the end is. */
export const SOUTH_STAIRS = { outer: { foot: grid(-2.2, 14), top: grid(-2.2, 30), w: 2.2, hole: 8 }, island: { foot: grid(-16.4, 30.2), top: grid(-16.4, 46.4), w: 2.2, hole: 8 } };
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The piers that hold both platforms, about every 20 m. */
export const PIERS: Point[] = [STATION.island, STATION.outer].flatMap(p => [0.12, 0.37, 0.62, 0.87].map(t => mix(mix(p[0], p[3], 0.5), mix(p[1], p[2], 0.5), t)));
