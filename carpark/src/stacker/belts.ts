// A car on the belts: one straight run at a time, and the jam that can stop it on the way.
// Pure: no three.js, no DOM.
import { goneAt, ELEVATOR, timeOf } from '../pace.ts';

/** The top speed and pull of a belt and of a lift with a van, the pause between two runs, and the share of runs that jam. */
export const PACE = { belt: 1.1, pull: 0.7, lift: ELEVATOR.speed, haul: ELEVATOR.pull, pause: 0.35, jam: 0.05 };
/** The seconds until a jammed belt frees itself: while someone plays, and in Slow TV. */
export const STUCK = { play: 25, calm: 9 };

/** A place in the building. */
export interface Spot { x: number; y: number; z: number }
/** A run between two places. stop: the share of the way where it jams, or 1. */
export interface Run { from: Spot; to: Spot; far: number; t: number; time: number; pace: number; stop: number }
export const farOf = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** The time of a run of d metres at a pace. */
export const runTime = (d: number, pace: number) => timeOf(d, PACE.belt, PACE.pull) / pace;
/** Starts a run. stop: the share of the way where it jams, or 1. */
export const start = (from: Spot, to: Spot, pace: number, stop = 1): Run => { const far = farOf(from, to); return { from, to, far, t: 0, time: runTime(far * stop, pace), pace, stop }; };
/** The share of the way that run r has done at time t. */
export function share(r: Run, t: number): number {
  const d = r.far * r.stop, T = timeOf(d, PACE.belt, PACE.pull);
  // The rows can change the speed during a run, so its own time counts.
  return d > 0 ? goneAt(d, PACE.belt, PACE.pull, t / r.time * T) / r.far : 1;
}
/** The place on run r at a share of its way. */
export const spotAt = ({ from, to }: Run, u: number): Spot => ({ x: from.x + (to.x - from.x) * u, y: from.y, z: from.z + (to.z - from.z) * u });

/** The furthest belt that a car on belt i can reach now on its way left to belt goal. Every belt on the way must be free. */
export function reach(i: number, goal: number, free: (i: number) => boolean): number {
  let to = i;
  while (to > goal && free(to - 1)) to--;
  return to;
}
