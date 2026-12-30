// The brick house on the north-east corner, beside the station. Pure: no three.js here.
// Its place follows the city's outline. The bays and their heights are read from Street View (July 2024), and fitted to the outline's sides.
import { street } from './dims.ts';
import { BUILDINGS } from './map.ts';
import type { Point } from './map.ts';

/** The outline in map.ts that it fills. */
export const PART = 5;
/** Its corners: Broadway's east end, the street corner, the Drive's north end, and the far corner over the trench. */
export const [EAST, CORNER, NORTH, FAR] = BUILDINGS[PART].line;
const long = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** The lengths of its three fronts. */
export const SIDES = { broadway: long(CORNER, EAST), drive: long(CORNER, NORTH), trench: long(FAR, NORTH) };
/** The point s metres from a to b, and d metres to the left of that way. */
export const along = (a: Point, b: Point, s: number, d = 0): Point => { const l = long(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + u[0] * s + u[1] * d, a[1] + u[1] * s - u[0] * d]; };
/** Heights over the pavement: the sill, the shop's glass, the strip over it, the canopy, the panels, the windows, the brick over them, and the roof. */
export const HIGH = { sill: 0.66, glass: 2.5, strip: 3.2, canopy: 3.55, panels: 3.75, windows: 5.35, brick: 7.45, top: 9.3, foot: street(...CORNER) };
/** How far the canopy and the louvres over the windows stand out. */
export const OUT = { canopy: 1.5, louvre: 1 };

/** One bay of glass and white panels, by metres from the street corner. */
export interface Bay { from: number; to: number; kind: 'corner' | 'small' | 'large'; shop: 'shop' | 'doors' | 'closed' | 'door' }
/** Bays and brick piers by turns, from the corner on, fitted to a length. */
function row(list: readonly [wide: number, kind: Bay['kind'], shop: Bay['shop'], pier: number][], fit: number): Bay[] {
  const k = fit / list.reduce((s, [wide, , , pier]) => s + wide + pier, 0);
  let s = 0;
  return list.map(([wide, kind, shop, pier]) => { const from = s * k; s += wide + pier; return { from, to: from + wide * k, kind, shop }; });
}
export const BAYS = {
  broadway: row([[2.8, 'corner', 'shop', 1.3], [3.1, 'small', 'shop', 1.35], [5.85, 'large', 'door', 1.3]], SIDES.broadway),
  drive: row([[3.3, 'corner', 'doors', 1.4], [3.35, 'small', 'shop', 1.35], [7.15, 'large', 'closed', 1.45], [7.2, 'large', 'shop', 1.4], [7.1, 'large', 'door', 1.35], [3.25, 'small', 'shop', 1.4], [3.2, 'corner', 'doors', 0]], SIDES.drive),
};
