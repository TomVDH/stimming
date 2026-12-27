// Where the theatre's front stands on Broadway, in metres. Pure: no three.js here.
import { street } from './dims.ts';
import { BUILDINGS } from './map.ts';
import type { Point } from './map.ts';

const { line } = BUILDINGS[4], left = line[0], right = line[3];
const long = Math.hypot(right[0] - left[0], right[1] - left[1]);
/** The way along the front, from the left end as the street sees it, and the way out to the street. */
export const ALONG: Point = [(right[0] - left[0]) / long, (right[1] - left[1]) / long], OUT: Point = [-ALONG[1], ALONG[0]];
/** The front: its left end, its length, its middle, its height and how far the upright sign stands out. */
export const FRONT = { left, wide: 16.6, mid: 8.2, high: 12.1, sign: 2 };
/** The point s metres along the front and d metres before it. */
export const at = (s: number, d: number): Point => [left[0] + ALONG[0] * s + OUT[0] * d, left[1] + ALONG[1] * s + OUT[1] * d];
/** The pavement's height at the middle. */
export const FOOT = street(...at(FRONT.mid, 0));
/** Two lamps under the marquee. */
export const DOORS = [-1.1, 1.1].map(o => { const [x, z] = at(FRONT.mid + o, 1.15); return { x, y: FOOT + 2.62, z, power: 0.3 }; });
