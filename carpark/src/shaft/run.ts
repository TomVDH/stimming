// The two shafts at work. Each has one lift, one door and its own clock.
// A lift digs out a car, holds its pallet in the cabin, then puts the new car away.
import { reduced } from '../../../shared/stim.js';
import { carOn, fillLot, lineUp, paceOf, pick, some } from '../lot.ts';
import { DRIVE, haltStreet, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { COL, EACH, FACE, levelY, MID, PALLETS } from './dims.ts';
import { colOf, fetchSteps, levelOf, makeWell, NONE, schedule, share, storeSteps } from './lift.ts';
import type { Step, Timed } from './lift.ts';

interface Shaft {
  slot: Int16Array;
  // rest: the lift waits. fetch: it brings pallet p. hold: the car changes in the cabin. store: it puts p away.
  mode: 'rest' | 'fetch' | 'hold' | 'store';
  p: number;
  // The steps on the clock, the number of steps done, and the clock.
  steps: Timed[];
  done: number;
  t: number;
  // The level where the lift stops next, its height now, and the pallet on it.
  at: number;
  y: number;
  load: number;
  // The taps that wait, two at most.
  queue: number[];
}
/** Each pallet's place across the shafts and its height, in metres. */
export const X = new Float32Array(PALLETS), Y = new Float32Array(PALLETS);
const fresh = (s: number, seed: number): Shaft => {
  const slot = makeWell(s * EACH, seed + s * 7919);
  slot.forEach((p, i) => { if (p >= 0) { X[p] = MID[s] + COL[colOf(i)]; Y[p] = levelY(levelOf(i)); } });
  return { slot, mode: 'rest', p: NONE, steps: [], done: 0, t: 0, at: 3 + 5 * s, y: levelY(3 + 5 * s), load: NONE, queue: [] };
};
export const shafts = MID.map((_, s) => fresh(s, 1));

/** New shafts from a seed, with every door shut. share: how many of the pallets have a car, 0 to 1. */
export function fill(seed: number, share = 1) {
  fillLot(share, seed);
  haltStreet();
  for (const s of shafts.keys()) shafts[s] = fresh(s, seed);
}

/** The shaft that holds pallet p. */
export const shaftOf = (p: number) => Math.floor(p / EACH);
let shift = 0;
const begin = (w: Shaft, steps: Step[], t: number) => { w.steps = schedule(steps, 0, paceOf, w.load); w.done = 0; w.t = t; };

/** Asks for the car on pallet p, or for an empty pallet p for the next car. It waits while its lift is at work. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS) return;
  const s = shaftOf(p), w = shafts[s];
  if (w.p === p && w.mode !== 'store' || w.queue.includes(p)) return;
  if (w.mode !== 'rest') {
    w.queue = lineUp(w.queue, p);
    return;
  }
  w.mode = 'fetch';
  w.p = p;
  begin(w, fetchSteps(w.slot, p, w.at), 0);
  w.at = -1;
  serve(s, p, ++shift);
}

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
// Puts the lift and its pallet at the share u of a step.
function set(s: number, m: Timed, u: number) {
  const w = shafts[s];
  if (m.kind === 'ride') {
    w.y = mix(levelY(m.from), levelY(m.to), u);
    if (w.load >= 0) Y[w.load] = w.y;
    return;
  }
  const rack = MID[s] + COL[colOf(m.i)];
  X[m.p] = m.kind === 'take' ? mix(rack, MID[s], u) : mix(MID[s], rack, u);
  w.load = (m.kind === 'take') === u >= 1 ? m.p : NONE;
}
// The car on a pallet leans with the step.
function carries(s: number, m: Timed, age: number) {
  const p = m.kind === 'ride' ? shafts[s].load : m.p, c = p >= 0 ? carOn[p] : -1;
  if (c < 0) return;
  const way = m.kind === 'ride' ? Math.sign(m.from - m.to) * -1 : Math.sign(COL[colOf(m.i)]) * (m.kind === 'take' ? -1 : 1), up = m.kind === 'ride' ? -way : 0;
  street.leans.push({ c, age, key: `${m.kind === 'ride' ? 'ride' : 'side'}${way}${m.far.toFixed(2)}`, time: m.t1 - m.t0, street: false,
    pose: t => { const d = m.far * share(m, m.t0 + t); return { x: up ? 0 : way * d, y: up * d, z: 0, h: FACE }; } });
}

const host: Host = {
  left: s => { const w = shafts[s]; return w.mode === 'fetch' ? w.steps[w.steps.length - 1].t1 - w.t : 0; },
  stored(s) {
    const w = shafts[s];
    w.mode = 'store';
    // The door shuts before the lift goes down.
    begin(w, storeSteps(w.slot, w.p), -DRIVE.door);
    const last = w.steps[w.steps.length - 1];
    if (last.kind !== 'ride') w.at = levelOf(last.i);
  },
};

function stepLift(s: number, dt: number) {
  const w = shafts[s];
  // A step of no time would start a lean twice.
  if (!dt || w.mode !== 'fetch' && w.mode !== 'store') return;
  const was = w.t;
  w.t += dt;
  while (w.done < w.steps.length) {
    const m = w.steps[w.done];
    if (w.t < m.t0) return;
    if (was < m.t0 || was === 0 && m.t0 === 0) carries(s, m, w.t - m.t0);
    if (w.t < m.t1) { if (!reduced()) set(s, m, share(m, w.t)); return; }
    set(s, m, 1);
    w.done++;
  }
  w.mode = w.mode === 'fetch' ? 'hold' : 'rest';
  if (w.mode === 'rest') w.p = NONE;
}

/** Moves the shafts and the street on by dt seconds. Returns false when nothing moves. */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  let busy = stepStreet(dt, host, onArrive);
  for (const s of shafts.keys()) {
    stepLift(s, dt);
    if (shafts[s].mode === 'rest' && shafts[s].queue.length) fetch(shafts[s].queue.shift()!);
    if (shafts[s].mode !== 'rest') busy = true;
  }
  return stepDoors(dt, host) || busy;
}

/** A random pallet with a car that no one has asked for, or an empty one when no car is left. */
export const anyCar = () => pick(idle());
// The pallets that no one has asked for. A lift that waits goes first.
function idle(s = NONE): number[] {
  const from = [...carOn.keys()].filter(p => (s < 0 || shaftOf(p) === s) && shafts[shaftOf(p)].p !== p && !shafts[shaftOf(p)].queue.includes(p));
  const now = from.filter(p => shafts[shaftOf(p)].mode === 'rest');
  return now.length ? now : from;
}

// Slow TV: the seconds to each lift's next car.
const rests = shafts.map(() => 0);
/** Asks for the next car of each lift when its time comes. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  if (!on) { rests.fill(0); return false; }
  for (const [s, w] of shafts.entries()) {
    if (w.mode !== 'rest') continue;
    rests[s] -= dt;
    if (rests[s] > 0) continue;
    fetch(some(idle(s)));
    rests[s] = 1 + 7 * Math.random();
  }
  return true;
}
