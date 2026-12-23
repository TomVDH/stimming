// The lift's work, as steps: ride to a level, take a pallet, put a pallet away.
// Slot i is column c on level l: i = l * COLS + c. An inner pallet blocks the outer one behind it.
// Pure: no three.js, no DOM.
import { CELL, COLS, EACH, LEVELS, levelY, SLOTS } from './dims.ts';

export const NONE = -1;
export type Step = { kind: 'ride'; from: number; to: number } | { kind: 'take' | 'put'; p: number; i: number };

export const levelOf = (i: number) => Math.floor(i / COLS);
export const colOf = (i: number) => i % COLS;
/** The slot that stands between slot i and the lift, or -1 for an inner slot. */
export const before = (i: number) => (colOf(i) === 0 ? i + 1 : colOf(i) === 3 ? i - 1 : NONE);
const behind = (i: number) => (colOf(i) === 1 ? i - 1 : i + 1);

/** A shaft with its pallets from first on. A free outer slot always has a free inner one. */
export function makeWell(first: number, seed: number): Int16Array {
  const slot = new Int16Array(SLOTS).fill(NONE);
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const inner = Array.from({ length: SLOTS }, (_, i) => i).filter(i => before(i) < 0);
  for (let i = inner.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [inner[i], inner[j]] = [inner[j], inner[i]]; }
  // One side stays free to the wall; the other gaps are beside the lift.
  const free = new Set([behind(inner[0]), ...inner.slice(0, SLOTS - EACH - 1)]);
  let p = first;
  for (let i = 0; i < SLOTS; i++) if (!free.has(i)) slot[i] = p++;
  return slot;
}

/** The free slots that the lift can fill now, with no hole left behind. */
export const places = (slot: Int16Array) => [...slot.keys()].filter(i => slot[i] === NONE && (before(i) >= 0 ? slot[before(i)] === NONE : slot[behind(i)] !== NONE));
// The place with the least travel from a level.
const nearest = (slot: Int16Array, level: number) => {
  const cost = (i: number) => Math.abs(levelOf(i) - level) + (before(i) >= 0 ? 0.5 : 0);
  return places(slot).reduce((a, b) => (cost(b) < cost(a) ? b : a));
};

/** The steps that bring pallet p to the cabin, from a lift at level at. It changes slot. */
export function fetchSteps(slot: Int16Array, p: number, at: number): Step[] {
  const out: Step[] = [], i = slot.indexOf(p), home = levelOf(i), gate = before(i);
  const ride = (to: number) => { if (to !== at) out.push({ kind: 'ride', from: at, to }); at = to; };
  ride(home);
  if (gate >= 0 && slot[gate] !== NONE) {
    // The pallet in the way goes to the nearest free place first.
    const q = slot[gate], to = nearest(slot, home);
    out.push({ kind: 'take', p: q, i: gate });
    slot[gate] = NONE;
    ride(levelOf(to));
    out.push({ kind: 'put', p: q, i: to });
    slot[to] = q;
    ride(home);
  }
  out.push({ kind: 'take', p, i });
  slot[i] = NONE;
  ride(-1);
  return out;
}
/** The steps that take pallet p from the cabin to the free place nearest to the street. */
export function storeSteps(slot: Int16Array, p: number): Step[] {
  const i = nearest(slot, -1);
  slot[i] = p;
  return [{ kind: 'ride', from: -1, to: levelOf(i) }, { kind: 'put', p, i }];
}

/** The lift's top speed and pull, a pallet's top speed and pull, in metres and seconds, and the rest between steps. */
export const PACE = { lift: 1.6, pull: 0.7, slide: 0.9, shove: 0.7, pause: 0.5 };
/** The time of a move of d metres, at a top speed v and a pull a. */
export const timeOf = (d: number, v: number, a: number) => (d < v * v / a ? 2 * Math.sqrt(d / a) : d / v + v / a);
/** The metres gone at time t of that move. */
export function goneAt(d: number, v: number, a: number, t: number): number {
  const T = timeOf(d, v, a), r = Math.min(v / a, T / 2);
  if (t <= 0) return 0;
  if (t >= T) return d;
  return t < r ? a * t * t / 2 : t > T - r ? d - a * (T - t) ** 2 / 2 : a * r * r / 2 + a * r * (t - r);
}

/** A step on the clock, with its length in metres. */
export type Timed = Step & { t0: number; t1: number; far: number };
export function schedule(steps: Step[], t: number): Timed[] {
  return steps.map(s => {
    const ride = s.kind === 'ride', far = ride ? Math.abs(levelY(s.to) - levelY(s.from)) : (before(s.i) >= 0 ? 2 : 1) * CELL;
    const t0 = t, t1 = t0 + (ride ? timeOf(far, PACE.lift, PACE.pull) : timeOf(far, PACE.slide, PACE.shove));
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
