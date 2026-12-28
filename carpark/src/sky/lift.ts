// The two kinds of ride: the lift for cars, which turns its pallet on the way, and the lift and the steps of the people.
// Pure: no three.js, no DOM.
import { EMPTY, goneAt, ELEVATOR, PAD, timeOf } from '../pace.ts';
import { levelOf, levelY, LIFT, ROOM } from './dims.ts';

export const NONE = -1;
export type Step = { kind: 'ride'; from: number; to: number } | { kind: 'take' | 'put'; p: number };
/** The car lift's top speed and pull with a van, a pallet's top speed and pull, the rest between steps, a walk, and the people's lift. */
export const PACE = { lift: ELEVATOR.speed, pull: ELEVATOR.pull, slide: PAD.speed, shove: PAD.pull, pause: 0.5, walk: 1.5, cabin: 2.2, tug: 0.9 };

/** The steps of a trip from floor at. load: the pallet on the lift, or -1, which goes back to its flat. take: the next pallet, or -1. */
export function trip(at: number, load: number, take: number): Step[] {
  const out: Step[] = [], ride = (to: number) => { if (to !== at) out.push({ kind: 'ride', from: at, to }); at = to; };
  if (load >= 0) { ride(levelOf(load)); out.push({ kind: 'put', p: load }); }
  if (take >= 0) { ride(levelOf(take)); out.push({ kind: 'take', p: take }); ride(-1); }
  return out;
}
/** A step on the clock, with its length in metres. */
export type Timed = Step & { t0: number; t1: number; far: number };
/** pace: how many times faster each pallet moves. load: the pallet on the lift, or -1. */
export function schedule(steps: Step[], pace: (p: number) => number, load: number): Timed[] {
  let t = 0;
  return steps.map(s => {
    const ride = s.kind === 'ride', far = ride ? Math.abs(levelY(s.to) - levelY(s.from)) : LIFT - ROOM, fast = s.kind !== 'ride' ? pace(s.p) : load < 0 ? EMPTY : pace(load);
    if (s.kind !== 'ride') load = s.kind === 'take' ? s.p : NONE;
    const t0 = t, t1 = t0 + (ride ? timeOf(far, PACE.lift, PACE.pull) : timeOf(far, PACE.slide, PACE.shove)) / fast;
    t = t1 + PACE.pause;
    return { ...s, t0, t1, far };
  });
}
/** The share of a step that is done at time t, 0 to 1. */
export const share = (s: Timed, t: number) => {
  // The rows can change the pace while a step runs, so its own time counts.
  const [v, a] = s.kind === 'ride' ? [PACE.lift, PACE.pull] : [PACE.slide, PACE.shove], T = timeOf(s.far, v, a);
  return goneAt(s.far, v, a, (t - s.t0) / (s.t1 - s.t0) * T) / s.far;
};
/** How far the pallet is turned to its room at the share u of a ride, 0 to 1. A ride between two flats does not turn it. */
export function turnAt(from: number, to: number, u: number): number {
  if (from >= 0 && to >= 0) return 1;
  // The turn starts clear of the street and ends clear of the floor.
  const v = Math.min(1, Math.max(0, (u - 0.12) / 0.76)), s = v * v * (3 - 2 * v);
  return from < 0 ? s : 1 - s;
}
/** The seconds of a ride of the people's lift. */
export const cabinTime = (far: number) => (far < 1e-6 ? 0 : timeOf(far, PACE.cabin, PACE.tug));
