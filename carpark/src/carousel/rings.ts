// The rings' work: they turn until the asked car and the gaps stand in one line. Then the car can go to the lift.
// Pure: no three.js, no DOM.
import { goneAt, ELEVATOR, PAD, timeOf } from '../pace.ts';
import { CELLS, EACH, GAPS, MID, OWN, POST, POSTS, TURNS } from './dims.ts';

export const NONE = -1, FULL = 2 * Math.PI;
/** Each part's top speed and pull with a van: a ring at its cars, the lift, its turn in degrees, and a pallet. pause: the rest between two moves. */
export const PACE = { ring: 1.1, swing: 0.3, lift: ELEVATOR.speed, pull: ELEVATOR.pull, turn: 30, twist: 20, slide: PAD.speed, push: PAD.pull, pause: 0.4 };

/** Where pallet p lives: its level, its ring and its cell. A pallet keeps its cell. */
export function cellOf(p: number) {
  let n = p % EACH, i = 0;
  while (n >= OWN[i]) n -= OWN[i++];
  // The gap is cell 0.
  return { l: Math.floor(p / EACH), i, k: n + +(GAPS[i] >= 0) };
}
/** The short way between two angles, -PI to PI. */
export const short = (a: number) => a - FULL * Math.round(a / FULL);
/** The angle of cell k in a ring that is turned by a. */
export const angleOf = (i: number, k: number, a: number) => a + k * FULL / CELLS[i];
/** The turn that brings each ring in line at angle to. at: the rings' angles now. Rings outside the car's ring stay. */
export const turnsTo = (to: number, i: number, k: number, at: number[]) => at.map((a, j) => (j > i ? 0 : short(to - angleOf(j, j === i ? k : GAPS[j], a))));

/** The seconds that ring i needs for a turn. */
export const ringTime = (i: number, by: number, pace: number) => (Math.abs(by) < 1e-6 ? 0 : timeOf(Math.abs(by) * MID[i], PACE.ring, PACE.swing) / pace);
const DEG = 180 / Math.PI;
/** The seconds for the lift to rise by up metres and turn by round at the same time. */
export const rideTime = (up: number, round: number, pace: number) => Math.max(Math.abs(up) < 1e-6 ? 0 : timeOf(Math.abs(up), PACE.lift, PACE.pull), Math.abs(round) < 1e-6 ? 0 : timeOf(Math.abs(round) * DEG, PACE.turn, PACE.twist)) / pace;
export const slideTime = (i: number, pace: number) => timeOf(MID[i], PACE.slide, PACE.push) / pace;
/** The share of a move over d metres that is done after t of its own seconds. */
export const share = (d: number, top: number, pull: number, t: number, own: number) => (own > 0 && t < own ? goneAt(d, top, pull, t / own * timeOf(d, top, pull)) / d : 1);

// A pallet with room on each side, on its way past a column.
const WIDE = Math.asin((1.22 + POST + 0.08) / POSTS[0]);
/** True when a car of ring i can go to the lift at this angle. The columns stand between the rings. */
export const open = (i: number, angle: number) => i === 0 || TURNS.every(t => Math.abs(short(angle - t)) > WIDE);

const STEPS = 720, SHOW = 2;
/** The angle where the car and the gaps line up first. at: the rings' angles. paces: how fast each ring is. from: the lift's angle. */
export function lineFor(i: number, k: number, at: number[], paces: number[], from: number): number {
  let best = 0, least = Infinity;
  for (let n = 0; n < STEPS; n++) {
    const to = n * FULL / STEPS;
    if (!open(i, to)) continue;
    const times = turnsTo(to, i, k, at).map((by, j) => ringTime(j, by, paces[j]));
    // The slowest part counts, and a little of every turn. A line at the open front shows best, and one under the bridge does not.
    const cost = Math.max(...times, rideTime(0, short(to - from), 2)) + 0.05 * times.reduce((a, b) => a + b) + SHOW * (1 - Math.cos(to)) + (Math.abs(Math.cos(to)) < 0.3 ? SHOW : 0);
    if (cost < least) { least = cost; best = to; }
  }
  return best;
}
