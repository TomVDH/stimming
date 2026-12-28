// How a heavy part moves: it speeds up, holds its top speed, then slows down. No three.js here.

/** How many times faster a lift or a pallet moves: with no car, with a car, and with a van. */
export const EMPTY = 2, CAR = 1.3, VAN = 1;
/** The top speed and the pull of a car lift and of a pad with a van, in m/s and m/s². Every garage with its own lift or pad starts from these. */
export const ELEVATOR = { speed: 1.5, pull: 0.7 }, PAD = { speed: 0.9, pull: 0.7 };
/** The time of a move of d metres, at a top speed v and a pull a. */
export const timeOf = (d: number, v: number, a: number) => (d < v * v / a ? 2 * Math.sqrt(d / a) : d / v + v / a);
/** The metres gone at time t of that move. */
export function goneAt(d: number, v: number, a: number, t: number): number {
  const T = timeOf(d, v, a), r = Math.min(v / a, T / 2);
  if (t <= 0) return 0;
  if (t >= T) return d;
  return t < r ? a * t * t / 2 : t > T - r ? d - a * (T - t) ** 2 / 2 : a * r * r / 2 + a * r * (t - r);
}
