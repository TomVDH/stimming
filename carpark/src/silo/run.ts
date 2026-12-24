// The silo at work: one lift serves two doors.
// It leaves a pallet at a door while the car changes there, and does another trip in that time.
import { reduced } from '../../../shared/stim.js';
import { carOn, fillLot, lineUp, paceOf, pick, some } from '../lot.ts';
import { DRIVE, haltStreet, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { ARM, CELL, DOOR_BAY, faceOf, levelY, PALLETS, RING, STEP } from './dims.ts';
import { first, goShare, goTime, makeRing, nearest, NONE, slideShare, stopOf, swing, trip } from './lift.ts';
import type { Stop, Timed } from './lift.ts';

// free: no pallet. due: the lift brings one. change: the car changes. back: the new car waits for the lift.
interface Bay { mode: 'free' | 'due' | 'change' | 'back'; p: number; shut: number }
interface Silo {
  slot: Int16Array;
  bays: Bay[];
  // The taps that wait, two at most.
  queue: number[];
  // The trip on the clock, the number of steps done, its clock, the cell that it serves, and its door.
  steps: Timed[];
  done: number;
  t: number;
  cell: number;
  door: number;
  // The lift's next stop, its height and angle now, and the pallet on it.
  at: Stop;
  y: number;
  k: number;
  load: number;
}
/** Each pallet's way from the middle, its angle in bays, and its height. */
export const R = new Float32Array(PALLETS), K = new Float32Array(PALLETS), Y = new Float32Array(PALLETS);
const fresh = (seed: number): Silo => {
  const slot = makeRing(seed), at = { l: 5, k: 15 };
  slot.forEach((p, i) => { if (p >= 0) { const s = stopOf(i); R[p] = CELL; K[p] = s.k; Y[p] = levelY(s.l); } });
  return { slot, bays: DOOR_BAY.map(() => ({ mode: 'free', p: NONE, shut: 0 })), queue: [], steps: [], done: 0, t: 0, cell: NONE, door: NONE, at, y: levelY(at.l), k: at.k, load: NONE };
};
export let silo = fresh(1);

/** A new silo from a seed, with both doors shut. share: how many of the pallets have a car, 0 to 1. */
export function fill(seed: number, share = 1) {
  fillLot(share, seed);
  haltStreet();
  silo = fresh(seed);
}
/** True while a trip runs or a door is at work. */
export const works = () => silo.steps.length > 0 || silo.bays.some(b => b.mode !== 'free');

/** Asks for the car on pallet p, or for an empty pallet p for the next car. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS || silo.queue.includes(p)) return;
  const i = silo.slot.indexOf(p);
  if (i < 0) return;
  silo.queue = lineUp(silo.queue, p);
}

const doorStop = (d: number): Stop => ({ l: -1, k: DOOR_BAY[d] });
let shift = 0;
// Starts the trip that begins nearest to the lift: a tap, or a new car that waits at a door.
function start() {
  const { bays, slot, queue, at } = silo;
  const jobs: { from: Stop; go: () => void }[] = [];
  const begin = (p: number, from: Stop, to: Stop, cell: number, door: number) => Object.assign(silo, { steps: trip(p, at, from, to, paceOf(p)), done: 0, t: 0, at: to, cell, door });
  for (const [d, b] of bays.entries()) if (b.mode === 'back' && b.shut <= 0) jobs.push({ from: doorStop(d), go() {
    const next = queue.length ? stopOf(slot.indexOf(queue[0])) : null, i = nearest(slot, doorStop(d), next);
    slot[i] = b.p;
    begin(b.p, doorStop(d), stopOf(i), i, d);
  } });
  const open = [...bays.keys()].filter(d => bays[d].mode === 'free');
  if (queue.length && open.length) {
    const p = queue[0], i = slot.indexOf(p), from = stopOf(i);
    jobs.push({ from, go() {
      queue.shift();
      const d = open.reduce((a, b) => (goTime(from, doorStop(b)) < goTime(from, doorStop(a)) ? b : a));
      slot[i] = NONE;
      Object.assign(bays[d], { mode: 'due', p });
      begin(p, from, doorStop(d), i, d);
      serve(d, p, ++shift);
    } });
  }
  first(at, jobs)?.go();
}

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
// Puts the lift and its pallet at time t of a step.
function set(m: Timed, t: number) {
  if (m.kind === 'go') {
    const { up, round } = goShare(m, t);
    silo.y = mix(levelY(m.from.l), levelY(m.to.l), up);
    silo.k = (m.from.k + swing(m.from.k, m.to.k) * round + RING) % RING;
    if (silo.load >= 0) { Y[silo.load] = silo.y; K[silo.load] = silo.k; }
    return;
  }
  const u = slideShare(m, t), take = m.kind === 'take';
  R[m.p] = take ? mix(CELL, ARM, u) : mix(ARM, CELL, u);
  silo.load = take === t >= m.t1 ? m.p : NONE;
}
// The car on a pallet leans with the step.
function carries(m: Timed, age: number) {
  const c = m.kind === 'go' ? (silo.load >= 0 ? carOn[silo.load] : -1) : carOn[m.p];
  if (c < 0) return;
  if (m.kind === 'go') {
    const up = levelY(m.to.l) - levelY(m.from.l), round = swing(m.from.k, m.to.k);
    street.leans.push({ c, age, key: `go${up.toFixed(1)}/${round}`, time: m.t1 - m.t0, street: false,
      pose: t => { const s = goShare(m, m.t0 + t), k = round * s.round; return { x: ARM * Math.sin(k * STEP), y: up * s.up, z: ARM * Math.cos(k * STEP), h: faceOf(k) }; } });
    return;
  }
  const way = m.kind === 'take' ? -1 : 1;
  street.leans.push({ c, age, key: `arm${way}`, time: m.t1 - m.t0, street: false, pose: t => ({ x: 0, y: 0, z: way * (CELL - ARM) * slideShare(m, m.t0 + t), h: faceOf(0) }) });
}

const host: Host = {
  left: d => (silo.bays[d].mode === 'due' ? silo.steps[silo.steps.length - 1].t1 - silo.t : 0),
  // The door shuts before the lift takes the pallet.
  stored(d) { Object.assign(silo.bays[d], { mode: 'back', shut: DRIVE.door }); },
};

// A step ends: the doors take note.
function ends(m: Timed) {
  const b = silo.bays[silo.door];
  if (m.kind === 'go' || m.at.l >= 0) return;
  if (m.kind === 'put') b.mode = 'change'; else Object.assign(b, { mode: 'free', p: NONE });
}
function stepLift(dt: number) {
  // A step of no time would start a lean twice.
  if (!dt || !silo.steps.length) return;
  const was = silo.t;
  silo.t += dt;
  while (silo.done < silo.steps.length) {
    const m = silo.steps[silo.done];
    if (silo.t < m.t0) return;
    if (was < m.t0 || was === 0 && m.t0 === 0) carries(m, silo.t - m.t0);
    if (silo.t < m.t1) { if (!reduced()) set(m, silo.t); return; }
    set(m, m.t1);
    ends(m);
    silo.done++;
  }
  silo.steps = [];
  silo.cell = silo.door = NONE;
}

/** Moves the silo and the streets on by dt seconds. Returns false when nothing moves. */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  const busy = stepStreet(dt, host, onArrive);
  for (const b of silo.bays) if (b.mode === 'back') b.shut -= dt;
  if (!silo.steps.length) start();
  stepLift(dt);
  return stepDoors(dt, host) || busy || works() || silo.queue.length > 0;
}

/** A random pallet with a car that no one has asked for, or an empty one when no car is left. */
export const anyCar = () => pick(idle());
const idle = () => [...silo.slot].filter(p => p >= 0 && !silo.queue.includes(p) && p !== silo.load);

// Slow TV: the seconds to the next car.
let rest = 0;
/** Asks for the next car when its time comes. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  if (!on) { rest = 0; return false; }
  if (silo.queue.length || !silo.bays.some(b => b.mode === 'free')) return true;
  rest -= dt;
  if (rest > 0) return true;
  fetch(some(idle()));
  rest = 1 + 7 * Math.random();
  return true;
}
