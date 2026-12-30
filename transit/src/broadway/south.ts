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
/** The station's door on 10th Avenue. n is its front, and foot the row of gates behind it. Its parts go by metres east: the pier, the open way in, the shut rooms for bicycles beside it.
 * The numbers of its beam are heights over the pavement. */
export const TENTH = { front: 77.6, row: 73.4, pier: [-23.4, -21.3], open: [-19.9, -12.6], pillar: [-11.2, -9.7], rooms: -11.2, high: 4, beam: [4.65, 5.4] };
/** The two ticket machines in its hall, by metres east and south. */
export const MACHINES: Point[][] = [-14.75, -13.45].map(e => quad(e, e + 1, 73.8, 74.6));
/** The rooms, the west wall as far as 10th Avenue, and the wall between the lobby and the hall there, as outlines. */
export const ROOMS = quad(LOBBY.rooms.e0, LOBBY.rooms.e1, LOBBY.front, LOBBY.rooms.n), WEST_WALL = quad(LOBBY.west - 0.2, LOBBY.west, LOBBY.front, TENTH.front), BACK_WALL = quad(LOBBY.west - 0.2, 1.5, LOBBY.back, LOBBY.back + 0.3);
/** The rooms for bicycles beside the hall on 10th Avenue. They are shut. */
export const BIKES = quad(TENTH.rooms, -0.05, LOBBY.back, TENTH.front);
/** The parts of the front on 10th Avenue that nobody walks through: the pier with the shut glass door, and the glass beside the way in. */
export const FRONT = [quad(TENTH.pier[0], TENTH.open[0], TENTH.front - 0.3, TENTH.front + 0.1), quad(TENTH.open[1], TENTH.rooms, TENTH.front - 0.3, TENTH.front + 0.1)];
/** The stairs to both platforms, near the real ones: the foot, the top, the width and how long the hole over the end is. tenth is the flight behind the door on 10th Avenue. */
export const SOUTH_STAIRS = { outer: { foot: grid(-2.2, 14), top: grid(-2.2, 30), w: 2.2, hole: 8 }, island: { foot: grid(-16.4, 30.2), top: grid(-16.4, 46.4), w: 2.2, hole: 8 }, tenth: { foot: grid(-16.4, 70.4), top: grid(-16.4, 54.4), w: 2.2, hole: 8 } };
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The piers that hold both platforms, about every 20 m. The old platform's south end rests on the front on 10th Avenue. */
export const PIERS: Point[] = [[STATION.island, 0.36], [STATION.outer, 0.12]].flatMap(([p, from]) => [0.12, 0.37, 0.62, 0.87].filter(t => t >= (from as number)).map(t => mix(mix((p as Point[])[0], (p as Point[])[3], 0.5), mix((p as Point[])[1], (p as Point[])[2], 0.5), t)));
