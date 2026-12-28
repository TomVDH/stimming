// The Autostacker at work. Every car moves on belts, with no pallet: from its bay to the aisle, onto a lift,
// down to the street, and along one line of belts to the way out. New cars use the same line and the same lifts.
// A belt can jam. Then the car stands askew until someone taps it, or until the belt frees itself.
import { reduced } from '../../../shared/stim.js';
import { alone, carOn, fillLot, lineUp, paceOf, palletOf, some } from '../lot.ts';
import { EMPTY, goneAt, timeOf } from '../pace.ts';
import { haltStreet, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { AISLE, BAY, BAYS, BELT, cellX, colOf, COLS, ENTRY, EXIT, floorOf, floorY, HOLDERS, liftOf, LIFTS, MOST, TRIPS } from './dims.ts';
import { PACE, reach, share, spotAt, start, STUCK } from './belts.ts';
import type { Run, Spot } from './belts.ts';

export const NONE = -1;
// Out: pull (bay to aisle), board (onto the lift), ride, off (onto the street belt), belt.
// In: belt, wait (for its lift), turn (to the belt at the lift), board, ride, off (into the aisle), push (into the bay).
type Stage = 'pull' | 'board' | 'ride' | 'off' | 'belt' | 'wait' | 'turn' | 'push';
/** A car on its way. */
export interface Trip {
  c: number;
  // Its holder, its bay, and its lift.
  p: number;
  bay: number;
  k: number;
  out: boolean;
  stage: Stage;
  at: Spot;
  run: Run | null;
  // The seconds of the pause before the next run.
  rest: number;
  // The belt where it is or goes to, and the belts that it still holds.
  belt: number;
  holds: number[];
  // The seconds since it jammed, or -1, and how far it stands askew, -1 to 1.
  stuck: number;
  skew: number;
}
interface Lift { y: number; from: number; to: number; t: number; time: number; pace: number; trip: Trip | null; queue: { c: number; alone: boolean }[] }
interface Works { trips: Trip[]; lifts: Lift[]; belts: (Trip | true | null)[]; comes: number[]; next: number; calm: boolean }

const fresh = (seed = 1): Works => ({
  trips: [], belts: new Array(COLS).fill(null), comes: [], next: NONE, calm: false,
  lifts: LIFTS.map((_, k) => { const y = floorY((seed + 3 * k) % 8); return { y, from: y, to: y, t: 0, time: 0, pace: 1, trip: null, queue: [] }; }),
});
export let works = fresh();
/** A new garage from a seed, with every door shut. part: how many of the bays have a car, 0 to 1. */
export function fill(seed: number, part = 1) {
  fillLot(part, seed, Array.from({ length: HOLDERS - BAYS }, (_, i) => BAYS + i));
  haltStreet();
  works = fresh(seed);
}

const beltSpot = (i: number): Spot => ({ x: cellX(i), y: floorY(-1), z: BELT });
const liftSpot = (k: number, f: number): Spot => ({ x: cellX(LIFTS[k]), y: floorY(f), z: AISLE });
const aisleSpot = (b: number): Spot => ({ x: cellX(colOf(b)), y: floorY(floorOf(b)), z: AISLE });
const baySpot = (b: number): Spot => ({ x: cellX(colOf(b)), y: floorY(floorOf(b)), z: BAY });
/** The place of holder p. A car on its way can stand askew. */
export function placeOf(p: number): Spot & { skew: number } {
  if (p < BAYS) return { ...baySpot(p), skew: 0 };
  if (p < TRIPS) return { ...beltSpot(p === EXIT ? 0 : COLS - 1), skew: 0 };
  const t = works.trips.find(o => o.p === p);
  return t ? { ...t.at, skew: t.skew } : { x: 0, y: -99, z: 0, skew: 0 };
}

/** Frees the jammed car on holder p. Returns false when it is not jammed. */
export function free(p: number): boolean {
  const t = works.trips.find(o => o.p === p && o.stuck >= 0);
  if (!t) return false;
  t.stuck = NONE;
  // The rest of the way is a run of its own.
  const { to, pace } = t.run!;
  t.run = start(t.at, to, pace);
  lean(t);
  return true;
}
/** Asks for the car on holder p, or for a car in the empty bay p. A tap on a jammed car frees it. Up to two taps wait for each lift. */
export function fetch(p: number) {
  if (p < 0 || p >= HOLDERS || free(p) || p >= BAYS) return;
  const c = carOn[p], solo = alone.delete(p), { comes, lifts } = works;
  if (c < 0) { if (!comes.includes(p) && !works.trips.some(t => t.bay === p) && works.next !== p && comes.length < 6) comes.push(p); return; }
  const lift = lifts[liftOf(colOf(p))];
  if (lift.queue.some(q => q.c === c)) return;
  // lineUp keeps the last two taps.
  const keep = lineUp(lift.queue.map((_, i) => i), lift.queue.length);
  lift.queue = [...lift.queue, { c, alone: solo }].filter((_, i) => keep.includes(i));
}

// Starts a run for a trip. One run in some jams on its way.
function go(t: Trip, to: Spot) {
  const jams = !reduced() && Math.random() < PACE.jam;
  t.run = start(t.at, to, paceOf(t.p), jams ? 0.35 + 0.3 * Math.random() : 1);
  lean(t);
}
function lean({ c, run }: Trip) {
  const r = run!, x = r.to.x - r.from.x, z = r.to.z - r.from.z;
  street.leans.push({ c, age: 0, key: `belt${x.toFixed(1)},${z.toFixed(1)},${r.time.toFixed(2)}`, time: r.time, street: false, pose: v => { const u = share(r, v); return { x: x * u, y: 0, z: z * u, h: Math.PI }; } });
}
function ride(lift: Lift, to: number, pace: number, c = NONE) {
  const far = Math.abs(to - lift.y), way = Math.sign(to - lift.y), time = far < 1e-6 ? 0 : timeOf(far, PACE.lift, PACE.haul) / pace;
  Object.assign(lift, { from: lift.y, to, t: 0, time, pace });
  if (c >= 0 && time) street.leans.push({ c, age: 0, key: `ride${(way * far).toFixed(2)},${pace}`, time, street: false, pose: t => ({ x: 0, y: way * goneAt(far, PACE.lift, PACE.haul, t * pace), z: 0, h: 0 }) });
}
const newTrip = (c: number, from: number, b: number, out: boolean, at: Spot): Trip => {
  const p = Array.from({ length: MOST }, (_, i) => TRIPS + i).find(i => carOn[i] < 0)!;
  carOn[from] = NONE;
  carOn[p] = c;
  const t: Trip = { c, p, bay: b, k: liftOf(colOf(b)), out, stage: out ? 'pull' : 'belt', at, run: null, rest: 0, belt: out ? NONE : COLS - 1, holds: out ? [] : [COLS - 1], stuck: NONE, skew: 0 };
  works.trips.push(t);
  return t;
};
const end = (t: Trip, p: number) => { carOn[t.p] = NONE; carOn[p] = t.c; works.trips = works.trips.filter(o => o !== t); };
const take = (t: Trip, i: number) => { works.belts[i] = t; t.holds.push(i); };
const leave = (t: Trip, keep = NONE) => { for (const i of t.holds) if (i !== keep) works.belts[i] = null; t.holds = keep < 0 ? [] : [keep]; };

const stands = (lift: Lift, f: number) => !lift.time && Math.abs(lift.y - floorY(f)) < 1e-6;
const middle = (t: Trip) => colOf(t.bay) === LIFTS[t.k];
// A trip that stands still looks for its next run.
function stepTrip(t: Trip) {
  const lift = works.lifts[t.k], f = floorOf(t.bay), L = LIFTS[t.k], mine = lift.trip === t;
  const to = (stage: Stage) => { t.stage = stage; };
  switch (t.stage) {
    case 'pull':
      // The bay behind the lift gives its car straight to it.
      if (middle(t)) { if (stands(lift, f)) { to('board'); go(t, liftSpot(t.k, f)); } return; }
      to('board');
      return go(t, aisleSpot(t.bay));
    case 'board':
      if (t.out ? !middle(t) && t.at.x !== cellX(L) : t.at.z !== AISLE) {
        if (stands(lift, t.out ? f : -1)) go(t, liftSpot(t.k, t.out ? f : -1));
        return;
      }
      leave(t);
      t.belt = NONE;
      to('ride');
      return ride(lift, floorY(t.out ? -1 : f), paceOf(t.p), t.c);
    case 'ride':
      if (lift.time) return;
      if (!t.out) { to('off'); return go(t, middle(t) ? baySpot(t.bay) : aisleSpot(t.bay)); }
      if (works.belts[L]) return;
      take(t, L);
      t.belt = L;
      to('off');
      return go(t, beltSpot(L));
    case 'off':
      // The lift is free for the next car.
      lift.trip = null;
      if (t.out) return to('belt');
      if (middle(t)) return end(t, t.bay);
      to('push');
      return go(t, baySpot(t.bay));
    case 'push': return end(t, t.bay);
    case 'belt': {
      leave(t, t.belt);
      const goal = t.out ? 0 : L + 1;
      if (t.belt === goal) { if (t.out) { end(t, EXIT); works.belts[0] = true; } else to('wait'); return; }
      const next = reach(t.belt, goal, i => !works.belts[i]);
      if (next === t.belt) return;
      for (let i = t.belt - 1; i >= next; i--) take(t, i);
      t.belt = next;
      go(t, beltSpot(next));
      if (!next) serve(0, EXIT, 0);
      return;
    }
    case 'wait':
      if (!mine || !stands(lift, -1) || works.belts[L]) return;
      take(t, L);
      t.belt = L;
      to('turn');
      return go(t, beltSpot(L));
    case 'turn':
      leave(t, L);
      to('board');
      return go(t, liftSpot(t.k, -1));
  }
}
function moveTrip(t: Trip, dt: number) {
  if (t.stuck >= 0) {
    // The belt pulls now and then, and the car shakes.
    t.stuck += dt;
    const pull = t.stuck % 3;
    t.skew = 1 + (pull > 2.4 ? 0.35 * Math.sin((pull - 2.4) * 52) * (3 - pull) / 0.6 : 0);
    if (t.stuck > (works.calm ? STUCK.calm : STUCK.play)) free(t.p);
    return;
  }
  const { run } = t;
  if (run) {
    run.t += dt;
    const done = run.t >= run.time, u = done ? run.stop : reduced() ? 0 : share(run, run.t);
    t.at = spotAt(run, u);
    if (run.stop < 1) t.skew = Math.max(t.skew, Math.min(1, Math.max(0, (u / run.stop - 0.8) / 0.2)));
    else t.skew = Math.min(t.skew, 1 - u);
    // A belt behind the car is free for the next one.
    for (const i of [...t.holds]) if (run.from.z === BELT && run.to.z === BELT && t.at.x < cellX(i) - (cellX(1) - cellX(0))) { works.belts[i] = null; t.holds = t.holds.filter(o => o !== i); }
    if (!done) return;
    if (run.stop < 1) { t.stuck = 0; return; }
    t.run = null;
    t.skew = 0;
    t.rest = PACE.pause;
    return;
  }
  if (t.stage === 'ride') t.at = { ...t.at, y: works.lifts[t.k].y };
  if ((t.rest -= dt) <= 0) stepTrip(t);
}

// Gives a lift that is free its next car.
function stepLift(k: number, dt: number) {
  const lift = works.lifts[k];
  if (lift.time) {
    lift.t += dt;
    const far = Math.abs(lift.to - lift.from);
    if (lift.t >= lift.time) Object.assign(lift, { y: lift.to, time: 0, t: 0 });
    else if (!reduced()) lift.y = lift.from + Math.sign(lift.to - lift.from) * goneAt(far, PACE.lift, PACE.haul, lift.t * lift.pace);
    return;
  }
  if (!lift.trip) {
    // A new car blocks the line of belts, so it comes first when it is there.
    const next = works.trips.filter(t => t.k === k && !t.out && ['belt', 'wait'].includes(t.stage)).sort((a, b) => a.belt - b.belt)[0];
    if (next?.stage === 'wait' || next && !lift.queue.length) lift.trip = next;
    else if (lift.queue.length) {
      // With many cars on the street, the next bay stays shut for a while.
      if (works.trips.length >= MOST || works.comes.length >= 6) return;
      const { c, alone: solo } = lift.queue.shift()!, b = palletOf(c);
      lift.trip = newTrip(c, b, b, true, baySpot(b));
      if (!solo) works.comes.push(NONE);
    }
  }
  const { trip } = lift;
  if (!trip) return;
  const f = trip.out ? floorOf(trip.bay) : -1;
  if ((trip.stage === 'pull' || trip.stage === 'board' && trip.out || trip.stage === 'wait' || trip.stage === 'belt' && !trip.out) && !stands(lift, f)) ride(lift, floorY(f), EMPTY);
}

// The free bays that no car goes to.
const vacant = () => Array.from({ length: BAYS }, (_, b) => b).filter(b => carOn[b] < 0 && works.next !== b && !works.trips.some(t => !t.out && t.bay === b));
// Lets the next car in, and picks its bay: the one that was asked for, or one near a lift with little work.
function letIn() {
  if (!works.comes.length || street.doors[1].phase !== 'idle' || works.belts[COLS - 1] || works.next >= 0) return;
  const bays = vacant();
  if (!bays.length || works.trips.length >= MOST - LIFTS.length) return;
  const wish = works.comes.shift()!, load = works.lifts.map((o, k) => o.queue.length + works.trips.filter(t => t.k === k).length);
  const cost = (b: number) => (b === wish ? -99 : 6 * load[liftOf(colOf(b))] + floorOf(b) + Math.abs(colOf(b) - LIFTS[liftOf(colOf(b))]) + 3 * Math.random());
  works.next = bays.map(b => ({ b, v: cost(b) })).reduce((a, o) => (o.v < a.v ? o : a)).b;
  works.belts[COLS - 1] = true;
  serve(1, ENTRY, 0);
}

const host: Host = {
  left(d) {
    if (d || carOn[EXIT] >= 0) return 0;
    const t = works.trips.find(o => o.belt === 0);
    // A jammed car can take long, so the door waits for it.
    return !t || t.run && t.run.stop < 1 ? 99 : t.run ? t.run.time - t.run.t + PACE.pause : Math.max(0.01, t.rest);
  },
  // The way out is clear.
  emptied() { works.belts[0] = null; },
  stored() {
    const t = newTrip(carOn[ENTRY], ENTRY, works.next, false, beltSpot(COLS - 1));
    works.belts[COLS - 1] = t;
    works.next = NONE;
  },
};

/** Moves the garage and the streets on by dt seconds. Returns false when nothing moves. */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  const busy = stepStreet(dt, host, onArrive);
  if (dt) {
    for (const k of works.lifts.keys()) stepLift(k, dt);
    for (const t of [...works.trips]) moveTrip(t, dt);
    letIn();
  }
  const moves = stepDoors(dt, host) || busy || works.trips.length > 0 || works.lifts.some(o => o.time || o.queue.length);
  // With no free bay, the cars that wait to come in go away.
  if (!moves && works.comes.length && !vacant().length) works.comes = [];
  return moves || works.comes.length > 0;
}

/** The trips that the lamps follow, and the bays that someone asked for. Null while the garage rests. */
export function asked(): { trips: Trip[]; bays: number[] } | null {
  const bays = works.lifts.flatMap(o => o.queue.map(q => palletOf(q.c)));
  return works.trips.length || bays.length ? { trips: works.trips, bays } : null;
}
const idle = () => { const all = works.lifts.flatMap(o => o.queue.map(q => q.c)); return Array.from({ length: BAYS }, (_, b) => b).filter(b => (carOn[b] < 0 ? vacant().includes(b) : !all.includes(carOn[b]))); };
/** A random bay with a car that no one has asked for, or an empty one when no car is left. */
export const anyCar = () => { const all = idle(), full = all.filter(b => carOn[b] >= 0), ps = full.length ? full : all; return ps.length ? ps[Math.floor(Math.random() * ps.length)] : NONE; };
// Slow TV: the seconds to the next car.
let calm = 0;
/** Asks for the next car when its time comes. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  works.calm = on;
  if (!on) { calm = 0; return false; }
  if (works.trips.length + works.comes.length >= 6 || (calm -= dt) > 0) return true;
  // A lift with no work gets the next car.
  const open = works.lifts.flatMap((o, k) => (o.trip || o.queue.length ? [] : [k])), all = idle(), ps = all.filter(b => open.includes(liftOf(colOf(b))));
  fetch(some(ps.length ? ps : all));
  calm = Math.random() < 0.8 ? 2 + 8 * Math.random() : 20 + 20 * Math.random();
  return true;
}

