// The screw tower at work: one turn moves every car, and brings a cell of each ramp to its door.
// The tower stands still while a car changes. Two asked cars on opposite sides leave at one stop.
import { reduced } from '../../../shared/stim.js';
import { carOn, fillLot, pick, some } from '../lot.ts';
import { DRIVE, haltStreet, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { CELL, CELLS, DOOR_BAY, faceOf, PALLETS, RISE, STEP } from './dims.ts';
import { atStop, nextStop, NONE, PACE, rampOf, turnShare, turnTime, twin } from './turn.ts';

// p: the pallet that the door serves. left: the seconds until its car can go. shut: the seconds until the door is shut again.
interface Bay { p: number; left: number; shut: number }
interface Screw {
  // The cell at the doors now, and the turn on the clock: from, to, its age, its length, and the rest before it.
  pos: number;
  from: number;
  to: number;
  t: number;
  time: number;
  rest: number;
  bays: Bay[];
  // The taps that wait, two at most.
  queue: number[];
}
const fresh = (at: number): Screw => ({ pos: at, from: at, to: at, t: 0, time: 0, rest: 0, bays: DOOR_BAY.map(() => ({ p: NONE, left: 0, shut: 0 })), queue: [] });
/** The place of a new tower: a little more than half of it stands over the street. */
const START = 24;
export let screw = fresh(START);

/** A new tower, with both doors shut. Every pallet keeps its cell, so the seed changes only its place. share: how many of the pallets have a car, 0 to 1. */
export function fill(seed: number, share = 1) {
  fillLot(share, seed);
  haltStreet();
  screw = fresh(START + Math.abs(Math.round(seed)) % 7);
}
const turns = () => screw.time > 0;
const free = () => screw.bays.every(b => b.p < 0);
/** True while the tower turns or a door is at work. */
export const works = () => turns() || !free();
/** The pallets that the doors serve now. */
export const served = () => screw.bays.filter(b => b.p >= 0).map(b => b.p);
/** The pallets that the lamps light, or null at rest. A waiting tap counts, so no lamp comes on between two stops. */
export const litFor = () => {
  if (!works() && !screw.queue.length) return null;
  return [...served(), ...atStop(works() ? screw.to : nextStop(screw.pos, screw.queue), screw.queue)];
};

/** Asks for the car on pallet p, or for an empty pallet p for the next car. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS || screw.queue.includes(p) || served().includes(p)) return;
  // The last tap counts.
  screw.queue = [...screw.queue.slice(screw.queue.length > 1 ? 1 : 0), p];
}

let shift = 0;
// The asked cars that this stop brings to a free door join it. A tap during the turn can still join.
function join() {
  for (const p of atStop(screw.to, screw.queue)) {
    const d = rampOf(p), b = screw.bays[d];
    if (b.p >= 0) continue;
    screw.queue = screw.queue.filter(q => q !== p);
    // The door needs its own time to open.
    Object.assign(b, { p, left: Math.max(turns() ? screw.time - screw.t : 0, DRIVE.door), shut: 0 });
    serve(d, p, shift);
  }
}
// Every car leans with the turn: the tower swings it round and lifts it.
function carries(d: number, time: number) {
  const pose = (t: number) => { const u = turnShare(d, t, time), k = -d * u; return { x: CELL * Math.sin(k * STEP), y: -d * u * RISE, z: CELL * Math.cos(k * STEP), h: faceOf(k) }; };
  for (const c of carOn) if (c >= 0) street.leans.push({ c, age: 0, key: `turn${d}`, time, street: false, pose });
}
function start() {
  const to = nextStop(screw.pos, screw.queue);
  shift++;
  Object.assign(screw, { from: screw.pos, to, t: 0, time: turnTime(screw.pos, to), rest: PACE.pause });
  if (turns()) carries(to - screw.from, screw.time);
}
function stepTurn(dt: number) {
  if (!turns()) return;
  screw.t += dt;
  const { from, to, t, time } = screw;
  if (t >= time) Object.assign(screw, { pos: to, time: 0 });
  else if (!reduced()) screw.pos = from + (to - from) * turnShare(to - from, t, time);
}

const host: Host = {
  left: d => screw.bays[d].left,
  // The door shuts before the tower turns.
  stored(d) { screw.bays[d].shut = DRIVE.door; },
};

/** Moves the tower and the streets on by dt seconds. Returns false when nothing moves. */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  const busy = stepStreet(dt, host, onArrive);
  for (const b of screw.bays) if (b.shut > 0 && (b.shut -= dt) <= 0) b.p = NONE;
  stepTurn(dt);
  for (const b of screw.bays) if (b.left > 0) b.left = Math.max(turns() ? screw.time - screw.t : 0, b.left - dt);
  if (free() && !turns() && screw.queue.length && (screw.rest -= dt) <= 0) start();
  join();
  return stepDoors(dt, host) || busy || works() || screw.queue.length > 0;
}

/** A random pallet with a car that no one has asked for, or an empty one when no car is left. */
export const anyCar = () => pick([...carOn.keys()].filter(p => !screw.queue.includes(p) && !served().includes(p)));

// Slow TV: the seconds to the next car, and how far it looks along the ramps for one, in cells.
let rest = 0;
const NEAR = 26;
/** Asks for the next cars when their time comes. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  if (!on) { rest = 0; return false; }
  if (works() || screw.queue.length) return true;
  rest -= dt;
  if (rest > 0) return true;
  const lo = Math.max(0, Math.round(screw.pos) - NEAR), hi = Math.min(CELLS - 1, Math.round(screw.pos) + NEAR);
  // The cells of both ramps in reach, but not the one that stands at the doors.
  const near = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter(n => n !== screw.pos).flatMap(n => [n, n + CELLS]), p = some(near);
  fetch(p);
  // Two of three stops serve both doors.
  if (Math.random() < 2 / 3) fetch(some([twin(p)]));
  rest = 1 + 6 * Math.random();
  return true;
}
