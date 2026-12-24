// The balance: weights along the hull, the water in its tanks, and how it tilts.
// A moment is tonnes times metres from the middle; a plus tips the right end down.
// Pure: no three.js, no DOM.
import { HALF } from './dims.ts';

/** tilt: degrees for each tonne-metre, far more than a real hull. pump: tonne-metres a second. period: seconds of one free swing. */
export const HULL = { tilt: 0.03, pump: 2.5, period: 7, damp: 0.4 };
/** The most that the tanks can hold to one side, in tonne-metres. One half full of vans needs 1460, so the hull always comes level. */
export const TANKS = 1500;
/** How the two tanks share the water: -1 is all on the left. Small changes show most. */
export const shareOf = (water: number) => Math.tanh(water / 120);
// The pumps start past this moment, and stop at the second.
const START = 1, STOP = 0.05;

export interface Balance {
  // The water's moment, and true while the pumps run.
  water: number;
  pumps: boolean;
  // The tilt in radians, and its speed. A plus tips the right end down.
  a: number;
  v: number;
}
export const level = (cars: number): Balance => ({ water: Math.max(-TANKS, Math.min(TANKS, -cars)), pumps: false, a: 0, v: 0 });

const goalOf = (cars: number, b: Balance) => (cars + b.water) * HULL.tilt * Math.PI / 180;
/** Moves the water and the hull on by dt seconds. cars: their moment now. Returns false when all is still. */
export function stepBalance(b: Balance, cars: number, dt: number, at = false): boolean {
  const off = cars + b.water;
  if (Math.abs(off) > START) b.pumps = true;
  if (b.pumps) {
    const goal = Math.max(-TANKS, Math.min(TANKS, -cars)), left = goal - b.water, by = Math.min(Math.abs(left), at ? Infinity : HULL.pump * dt);
    b.water += Math.sign(left) * by;
    if (Math.abs(goal - b.water) < STOP) b.pumps = false;
  }
  const goal = goalOf(cars, b);
  if (at) { b.a = goal; b.v = 0; return b.pumps; }
  // A damped swing round the goal, in steps short enough for any frame.
  const w = 2 * Math.PI / HULL.period, n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n;
  for (let i = 0; i < n; i++) {
    b.v += (w * w * (goal - b.a) - 2 * HULL.damp * w * b.v) * h;
    b.a += b.v * h;
  }
  if (!b.pumps && Math.abs(goal - b.a) * HALF < 2e-4 && Math.abs(b.v) * HALF < 2e-4) { b.v = 0; b.a = goal; return false; }
  return true;
}
/** True while the hull's ends line up with the quays, within centimetres. */
export const flat = (b: Balance) => Math.abs(b.a) * HALF < 0.05 && Math.abs(b.v) * HALF < 0.03;
/** Where a load of m tonnes must stand to cancel a moment. */
export const poise = (rest: number, m: number, from: number, to: number) => Math.max(from, Math.min(to, -rest / m));
