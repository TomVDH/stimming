// The roofs of the upper station north of Broadway: the wing over the forecourt on its five masts, and the arch over the old hall. Pure: no three.js here.
// Both outlines are on the map. The heights, the masts and the struts are read from Street View (July 2024).
import { STATION } from './map.ts';
import type { Point } from './map.ts';

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const [NW, NE, SE, SW] = STATION.arch;
/** The place on the wing: u runs from its west edge to its east edge, and v from its south edge to its north edge, each from 0 to 1. */
export const wingAt = (u: number, v: number): Point => mix(mix(SW, SE, u), mix(NW, NE, u), v);
/** The wing's upper side over 0. It climbs in a curve from the brick house to its tip over the track. */
export const WING = { low: 9.7, rise: 5, thick: 0.18 };
export const wingHigh = (u: number) => WING.low + WING.rise * (1 - (1 - u) ** 2);
/** The two long beams under the wing's ribs, by their u. The struts hold them. */
export const BEAMS = [0.31, 0.65];
/** A mast: its place, and where its four struts meet the beams. */
export interface Mast { u: number; v: number; at: Point; struts: { u: number; v: number }[] }
/** The five masts stand in a row, 7.5 m apart. Each has a thick foot as high as split, and its struts spread from there. */
export const MASTS: readonly Mast[] = Array.from({ length: 5 }, (_, i) => {
  const v = 0.162 + 0.192 * i, u = 0.44 - 0.03 * v, end = (w: number) => Math.min(0.985, Math.max(0.015, w));
  return { u, v, at: wingAt(u, v), struts: [[BEAMS[0], v - 0.077], [BEAMS[0], v + 0.023], [BEAMS[1], v - 0.051], [BEAMS[1], v + 0.137]].map(([a, b]) => ({ u: a, v: end(b) })) };
});
export const MAST = { split: 7.5, foot: 0.42, top: 0.29 };

const [sw, nw, ne, se] = STATION.houseWest, LONG = Math.hypot(nw[0] - sw[0], nw[1] - sw[1]);
/** The place in the old hall: u runs from its west wall to its east wall, and s in metres from its south end. */
export const hallAt = (u: number, s: number): Point => mix(mix(sw, se, u), mix(nw, ne, u), s / LONG);
/** The hall's roof over 0, s metres from its south end. It is highest near Broadway, and comes down to the floor over the stairs. */
export const HALL_ROOF = { top: 14.7, peak: 10, end: 29.8, long: LONG };
export const hallHigh = (s: number) => HALL_ROOF.top - (s < HALL_ROOF.peak ? 2.2 * (1 - s / HALL_ROOF.peak) ** 2 : 6.6 * ((s - HALL_ROOF.peak) / 20) ** 2);
/** People keep to the part of the hall where the roof is high: this far from its south end. */
export const HEADROOM = 25;
/** True in the low north end of the hall. */
export function lowEnd([x, z]: Point) { const [a, b] = [nw[0] - sw[0], nw[1] - sw[1]]; return ((x - sw[0]) * a + (z - sw[1]) * b) / LONG > HEADROOM; }
