// The lift's trips, as steps: put a pallet away, ride, take the next one, and come down.
// A new car goes up on the way to the next car, so the lift seldom rides empty.
// Pure: no three.js, no DOM.
import { EMPTY, goneAt, ELEVATOR, PAD, timeOf } from '../pace.ts';
import { levelOf, levelY, RACK } from './dims.ts';

export const NONE = -1;
export type Step = { kind: 'ride'; from: number; to: number } | { kind: 'take' | 'put'; p: number; i: number };
/** The lift's top speed and pull with a van, a pallet's top speed and pull, and the rest between steps. */
export const PACE = { lift: ELEVATOR.speed, pull: ELEVATOR.pull, slide: PAD.speed, shove: PAD.pull, pause: 0.4 };

/** The seconds of a ride between two floors, at a pace. */
export const rideTime = (from: number, to: number, pace: number) => (from === to ? 0 : timeOf(Math.abs(levelY(to) - levelY(from)), PACE.lift, PACE.pull) / pace);
/** A tower's places with its pallets, the free ones at places from a seed. */
export function rack(places: number, first: number, spare: number, rnd: () => number): Int16Array {
  const slot = new Int16Array(places).fill(NONE);
  let p = first, left = spare;
  for (let i = 0; i < places; i++) if (rnd() * (places - i) < left) left--; else slot[i] = p++;
  return slot;
}
/**
 * The best trip from the street with a pallet on the lift: the free place for it, and the next pallet of the wanted ones.
 * With nothing wanted, the pallet goes to the lowest free place. pace: how many times faster the lift moves with its load.
 */
export function pair(slot: Int16Array, wanted: number[], pace: number): { put: number; take: number } {
  const free = [...slot.keys()].filter(i => slot[i] < 0);
  let best = { put: free[0], take: NONE, cost: Infinity };
  for (const put of free) {
    const up = rideTime(-1, levelOf(put), pace);
    if (!wanted.length) { if (up < best.cost) best = { put, take: NONE, cost: up }; continue; }
    for (const take of wanted) {
      const cost = up + rideTime(levelOf(put), levelOf(slot.indexOf(take)), EMPTY) + rideTime(levelOf(slot.indexOf(take)), -1, 1);
      if (cost < best.cost) best = { put, take, cost };
    }
  }
  return { put: best.put, take: best.take };
}
/** The steps of a trip from floor at. load: the pallet on the lift, or -1. put: its place. take: the next pallet, or -1. The pallets change place. */
export function trip(slot: Int16Array, at: number, load: number, put: number, take: number): Step[] {
  const out: Step[] = [], ride = (to: number) => { if (to !== at) out.push({ kind: 'ride', from: at, to }); at = to; };
  if (load >= 0) {
    ride(levelOf(put));
    out.push({ kind: 'put', p: load, i: put });
    slot[put] = load;
  }
  if (take >= 0) {
    const i = slot.indexOf(take);
    ride(levelOf(i));
    out.push({ kind: 'take', p: take, i });
    slot[i] = NONE;
    ride(-1);
  }
  return out;
}

/** A step on the clock, with its length in metres. */
export type Timed = Step & { t0: number; t1: number; far: number };
/** pace: how many times faster each pallet moves. load: the pallet on the lift, or -1. */
export function schedule(steps: Step[], pace: (p: number) => number, load: number): Timed[] {
  let t = 0;
  return steps.map(s => {
    const ride = s.kind === 'ride', far = ride ? Math.abs(levelY(s.to) - levelY(s.from)) : RACK, fast = s.kind !== 'ride' ? pace(s.p) : load < 0 ? EMPTY : pace(load);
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
