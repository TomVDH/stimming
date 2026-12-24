// The shape and the clock of one loop. A place on it is u: metres of chain from the lowest point, up on the right.
// Pure: no three.js, no DOM.
import { goneAt, timeOf } from '../pace.ts';
import { ARM, CABINS, LOW, PIN, ROUND, STEP, SWING, TOP, WHEEL } from './dims.ts';

/** The chain's top speed with a van in metres a second, its pull, and the rest before it starts in seconds. */
export const PACE = { chain: 0.75, pull: 0.3, pause: 0.5 };

const QUARTER = Math.PI * WHEEL / 2;
/** u the short way from the lowest point: -ROUND / 2 to ROUND / 2. */
export const near = (u: number) => u - ROUND * Math.round(u / ROUND);
/** The chain at u: x from the loop's middle line, y over the ground, and the way out from the loop as an angle from straight down. */
export function chainAt(u: number) {
  const n = near(u), side = n < 0 ? -1 : 1, up = Math.abs(n) > ROUND / 4, v = up ? ROUND / 2 - Math.abs(n) : Math.abs(n);
  const a = Math.min(v / WHEEL, Math.PI / 2), high = v < QUARTER ? -WHEEL * Math.cos(a) : v - QUARTER;
  return { x: side * WHEEL * Math.sin(a), y: up ? TOP - high : LOW + high, a: side * (up ? Math.PI - a : a) };
}
// An arm lies level on the straight parts. It swings round softly at each end.
const soft = (t: number) => (t >= 1 ? 1 : (3 * t - t ** 3) / 2);
/** The pin of a cabin at u, and its arm's angle from straight down. */
export function pinAt(u: number) {
  const n = near(u), side = n < 0 ? -1 : 1, up = Math.abs(n) > ROUND / 4, v = up ? ROUND / 2 - Math.abs(n) : Math.abs(n);
  const c = chainAt(u), t = Math.PI / 2 * soft(v / SWING), a = side * (up ? Math.PI - t : t);
  return { x: c.x + ARM * Math.sin(a), y: c.y - ARM * Math.cos(a), a };
}
/** The pallet of a cabin at u: x from the loop's middle line, and its height. */
export const palletAt = (u: number) => { const { x, y } = pinAt(u); return { x, y: y - PIN }; };

/** Where cabin n is when the loop has cabin pos at its lowest point. */
export const placeOf = (n: number, pos: number) => (n - pos) * STEP;
/** The cabins that pass on the short way from pos to cabin n: more than 0 sends the right side down. */
export const wayTo = (pos: number, n: number) => near((n - pos) * STEP) / STEP;
/** The asked cabin with the shortest way. */
export const nearest = (pos: number, asked: number[]) => asked.reduce((a, b) => (Math.abs(wayTo(pos, b)) < Math.abs(wayTo(pos, a)) ? b : a));
/** The seconds for d cabins at a pace. */
export const tripTime = (d: number, pace: number) => timeOf(Math.abs(d) * STEP, PACE.chain, PACE.pull) / pace;
/** The share of a trip over d cabins that is done after t of its own seconds. The rows can change the pace, so its own time counts. */
export const tripShare = (d: number, t: number, own: number) =>
  (d ? goneAt(Math.abs(d) * STEP, PACE.chain, PACE.pull, t / own * tripTime(d, 1)) / (Math.abs(d) * STEP) : 1);
/** pos as a number from 0 to CABINS. */
export const wrap = (pos: number) => ((pos % CABINS) + CABINS) % CABINS;
