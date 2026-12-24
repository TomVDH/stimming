// The four loops at work. Each has its own drive, its own two doors and its own waiting taps.
// The asked cabin comes down. Its car drives out at the front, then the next car drives in at the back.
import { reduced } from '../../../shared/stim.js';
import { alone, carOn, fillLot, paceOf, pick, some } from '../lot.ts';
import { DRIVE, haltStreet, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { AHEAD, CABINS, LOOPS, PALLETS, STEP } from './dims.ts';
import { near, nearest, PACE, placeOf, tripShare, tripTime, wayTo, wrap } from './loop.ts';

export const NONE = -1;
export const loopOf = (p: number) => Math.floor(p / CABINS), cabinOf = (p: number) => p % CABINS;
interface Loop {
  // The cabin at the lowest point, and the trip on the clock: from, its cabins, its age and its length.
  pos: number;
  from: number;
  way: number;
  t: number;
  time: number;
  // The pallet that the loop serves, or NONE. next: a new car comes in on it.
  p: number;
  next: boolean;
  // The seconds until the car can go, and the rest before the next trip.
  left: number;
  rest: number;
  // The taps that wait, two at most.
  queue: number[];
  // Slow TV: the seconds to the loop's next car.
  calm: number;
}
const fresh = (pos: number): Loop => ({ pos, from: pos, way: 0, t: 0, time: 0, p: NONE, next: false, left: 0, rest: 0, queue: [], calm: 0 });
export const loops: Loop[] = Array.from({ length: LOOPS }, (_, g) => fresh(7 * g % CABINS));

/** New loops with their doors shut. share: how many of the pallets have a car, 0 to 1. */
export function fill(seed: number, share = 1) {
  fillLot(share, seed);
  haltStreet();
  for (const g of loops.keys()) loops[g] = fresh((Math.abs(Math.round(seed)) * (g + 3) + 7 * g) % CABINS);
}
// Door g is the way out of loop g, and door LOOPS + g is its way in.
const out = (g: number) => street.doors[g], into = (g: number) => street.doors[LOOPS + g];
const shut = (g: number) => [out(g), into(g)].every(d => d.phase === 'idle' && d.open === 0);
const turns = (l: Loop) => l.time > 0;
const works = (g: number) => loops[g].p >= 0 || !shut(g);
/** The pallets that the lamps of loop g light, or null at rest. A tap that waits counts too. */
export const litFor = (g: number) => (works(g) || loops[g].queue.length ? [loops[g].p, ...loops[g].queue].filter(p => p >= 0) : null);

/** Asks for the car on pallet p, or for an empty pallet p for the next car. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS) return;
  const l = loops[loopOf(p)];
  if (l.p === p || l.queue.includes(p)) return;
  // The last tap counts.
  l.queue = [...l.queue.slice(l.queue.length > 1 ? 1 : 0), p];
}

// A chain carries every cabin of its loop, so its heaviest load sets its speed.
const paceNow = (g: number) => Math.min(...Array.from({ length: CABINS }, (_, n) => paceOf(g * CABINS + n)));
function start(g: number) {
  const l = loops[g], p = g * CABINS + nearest(l.pos, l.queue.map(cabinOf)), way = wayTo(l.pos, cabinOf(p)), pace = paceNow(g);
  l.queue = l.queue.filter(q => q !== p);
  Object.assign(l, { p, next: !alone.has(p), from: l.pos, way, t: 0, time: Math.abs(way) > 1e-6 ? tripTime(way, pace) : 0, rest: PACE.pause });
  // The door needs its own time to open.
  l.left = Math.max(l.time, DRIVE.door);
  serve(carOn[p] < 0 ? LOOPS + g : g, p, 0);
  if (turns(l)) carries(g);
}
// Each car leans as its loop starts and stops: one side goes up and the other goes down.
function carries(g: number) {
  const { pos, way, time } = loops[g];
  for (let n = 0; n < CABINS; n++) {
    const c = carOn[g * CABINS + n], up = near(placeOf(n, pos)) < 0 === way > 0 ? 1 : -1;
    if (c >= 0) street.leans.push({ c, age: 0, key: `loop${up},${way}`, time, street: false, pose: t => ({ x: 0, y: up * Math.abs(way) * STEP * tripShare(way, t, time), z: 0, h: AHEAD }) });
  }
}
function stepTrip(l: Loop, dt: number) {
  if (l.left > 0) l.left = Math.max(0, l.left - dt);
  if (!turns(l)) return;
  l.t += dt;
  if (l.t >= l.time) Object.assign(l, { pos: wrap(Math.round(l.from + l.way)), time: 0 });
  else if (!reduced()) l.pos = l.from + l.way * tripShare(l.way, l.t, l.time);
}

const host: Host = {
  left: d => loops[d % LOOPS].left,
  // The cabin is empty, so the back door opens for the next car.
  emptied(g) { const l = loops[g]; if (l.next) serve(LOOPS + g, l.p, 0); else l.p = NONE; },
  stored(d) { loops[d - LOOPS].p = NONE; },
};

/** Moves the loops and the streets on by dt seconds. Returns false when nothing moves. */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  let busy = stepStreet(dt, host, onArrive);
  for (const [g, l] of loops.entries()) {
    stepTrip(l, dt);
    // Both doors are shut before the loop turns.
    if (l.p < 0 && l.queue.length && shut(g) && (l.rest -= dt) <= 0) start(g);
    if (works(g) || l.queue.length) busy = true;
  }
  return stepDoors(dt, host) || busy;
}

const asked = (p: number) => loops[loopOf(p)].p === p || loops[loopOf(p)].queue.includes(p);
/** A random pallet with a car that no one has asked for, or an empty one when no car is left. A loop at rest comes first. */
export function anyCar(): number {
  const open = [...carOn.keys()].filter(p => !asked(p)), calm = open.filter(p => !works(loopOf(p)) && !loops[loopOf(p)].queue.length);
  return pick(calm.length ? calm : open);
}
/** Asks for the next cars when their time comes, each loop by itself. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  for (const [g, l] of loops.entries()) {
    if (!on) { l.calm = 0; continue; }
    if (works(g) || l.queue.length || (l.calm -= dt) > 0) continue;
    fetch(some(Array.from({ length: CABINS }, (_, n) => g * CABINS + n)));
    l.calm = 1 + 8 * Math.random();
  }
  return on;
}
