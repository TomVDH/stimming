// The lift's work: it rises and turns at the same time, takes a pallet, and puts it away.
// Slot i is the cell of bay k on level l. Every cell opens to the lift, so no car blocks another.
// Pure: no three.js, no DOM.
import { EMPTY, goneAt, ELEVATOR, PAD, timeOf } from '../pace.ts';
import { ARM, CELL, COLS, FIRST, levelY, PALLETS, RING, SLOTS } from './dims.ts';

export const NONE = -1;
/** A place that the lift can stop at: a level and a bay. */
export interface Stop { l: number; k: number }
export type Step = { kind: 'go'; from: Stop; to: Stop } | { kind: 'take' | 'put'; p: number; at: Stop };

export const stopOf = (i: number): Stop => ({ l: Math.floor(i / COLS), k: FIRST + i % COLS });
/** The bays from a to b, the short way round. A plus turns to the right. */
export const swing = (a: number, b: number) => ((b - a) % RING + 1.5 * RING) % RING - RING / 2;

/** A silo with every pallet in a cell, from a seed. */
export function makeRing(seed: number): Int16Array {
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const order = Array.from({ length: SLOTS }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const free = new Set(order.slice(PALLETS)), slot = new Int16Array(SLOTS).fill(NONE);
  let p = 0;
  for (let i = 0; i < SLOTS; i++) if (!free.has(i)) slot[i] = p++;
  return slot;
}

/** The lift's top speed and pull in metres, its turn and its turn's pull in degrees, a pallet's speed and pull, and the rest between steps. */
export const PACE = { lift: ELEVATOR.speed, pull: ELEVATOR.pull, turn: 15, twist: 8, slide: PAD.speed, shove: PAD.pull, pause: 0.5 };
const DEG = 360 / RING, REACH = CELL - ARM;
const rise = (a: Stop, b: Stop) => Math.abs(levelY(b.l) - levelY(a.l)), turn = (a: Stop, b: Stop) => Math.abs(swing(a.k, b.k)) * DEG;
/** The seconds of a move with a pallet. The slower of the rise and the turn counts. */
export const goTime = (a: Stop, b: Stop) => Math.max(timeOf(rise(a, b), PACE.lift, PACE.pull), timeOf(turn(a, b), PACE.turn, PACE.twist));

/** A step on the clock. */
export type Timed = Step & { t0: number; t1: number };
/** A trip on the clock: go, take pallet p, go, put it down. pace: how many times faster the pallet moves. */
export function trip(p: number, at: Stop, from: Stop, to: Stop, pace = 1): Timed[] {
  const steps: Step[] = [{ kind: 'go', from: at, to: from }, { kind: 'take', p, at: from }, { kind: 'go', from, to }, { kind: 'put', p, at: to }];
  let t = 0;
  return steps.filter(s => s.kind !== 'go' || goTime(s.from, s.to) > 0).map((s, n, all) => {
    // The lift is empty on its way to a pallet.
    const t0 = t, t1 = t0 + (s.kind === 'go' ? goTime(s.from, s.to) / (all[n + 1].kind === 'take' ? EMPTY : pace) : timeOf(REACH, PACE.slide, PACE.shove) / pace);
    t = t1 + PACE.pause;
    return { ...s, t0, t1 };
  });
}
// The share of a move that is done at time t of a step. The rows can change the pace, so the step's own time counts.
const share = (d: number, v: number, a: number, t: number, own: number, most: number) => (d ? goneAt(d, v, a, t / own * most) / d : 1);
/** The rise and the turn of a move at time t, as shares from 0 to 1. */
export function goShare(m: Timed & { kind: 'go' }, t: number) {
  const own = m.t1 - m.t0, most = goTime(m.from, m.to);
  return { up: share(rise(m.from, m.to), PACE.lift, PACE.pull, t - m.t0, own, most), round: share(turn(m.from, m.to), PACE.turn, PACE.twist, t - m.t0, own, most) };
}
/** The share of a slide that is done at time t. */
export const slideShare = (m: Timed, t: number) => share(REACH, PACE.slide, PACE.shove, t - m.t0, m.t1 - m.t0, timeOf(REACH, PACE.slide, PACE.shove));

/** The free cell with the least travel from a stop, and then on to the next one. */
export function nearest(slot: Int16Array, from: Stop, next: Stop | null): number {
  const cost = (i: number) => goTime(from, stopOf(i)) + (next ? goTime(stopOf(i), next) / EMPTY : 0);
  return [...slot.keys()].filter(i => slot[i] === NONE).reduce((a, b) => (cost(b) < cost(a) ? b : a));
}
/** Which trip comes first: the one that starts nearest to the lift. */
export const first = <J extends { from: Stop }>(at: Stop, jobs: J[]): J | null =>
  jobs.reduce<J | null>((a, b) => (!a || goTime(at, b.from) < goTime(at, a.from) ? b : a), null);
