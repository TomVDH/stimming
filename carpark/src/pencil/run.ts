// The three towers at work. Each has one lift, a door in front, a door at the back, and its own waiting taps.
// The car drives out at the front, and the next one drives in at the back, from the other street.
import { reduced } from '../../../shared/stim.js';
import { alone, carOn, fillLot, lineUp, paceOf, pick, some } from '../lot.ts';
import { haltStreet, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { EACH, FLOORS, levelOf, levelY, PALLETS, PLACES, RACK, sideOf, SPARE, START, TOWERS, towerOf, towerX, AHEAD } from './dims.ts';
import { NONE, pair, rack, schedule, share, trip } from './lift.ts';
import type { Step, Timed } from './lift.ts';

interface Tower {
  slot: Int16Array;
  // rest: the lift waits, empty. bring: it goes for pallet p. hold: the cars change at the street. away: it puts p away.
  mode: 'rest' | 'bring' | 'hold' | 'away';
  p: number;
  // A new car comes in on p.
  next: boolean;
  steps: Timed[];
  done: number;
  t: number;
  // The floor where the lift stops last, its height, and the pallet on it.
  at: number;
  y: number;
  load: number;
  queue: number[];
  // Slow TV: the seconds to the tower's next car.
  calm: number;
}
/** Each pallet's place across the row and its height, in metres. */
export const X = new Float32Array(PALLETS), Y = new Float32Array(PALLETS);
const fresh = (t: number, seed: number): Tower => {
  let s = (seed + t * 7919) >>> 0 || 1;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const slot = rack(PLACES[t], START[t], SPARE, rnd), at = Math.floor(rnd() * FLOORS[t]);
  slot.forEach((p, i) => { if (p >= 0) { X[p] = rackX(t, i); Y[p] = levelY(levelOf(i)); } });
  return { slot, mode: 'rest', p: NONE, next: false, steps: [], done: 0, t: 0, at, y: levelY(at), load: NONE, queue: [], calm: 0 };
};
const rackX = (t: number, i: number) => towerX(t) + (sideOf(i) ? RACK : -RACK);
export const towers = FLOORS.map((_, t) => fresh(t, 1));

/** New towers from a seed, with every door shut. part: how many of the pallets have a car, 0 to 1. */
export function fill(seed: number, part = 1) {
  fillLot(part, seed);
  haltStreet();
  for (const t of towers.keys()) towers[t] = fresh(t, seed);
}
// Door t is the way out of tower t, and door TOWERS + t is its way in.
const shut = (t: number) => [t, TOWERS + t].every(d => street.doors[d].phase === 'idle' && street.doors[d].open === 0);
const begin = (w: Tower, steps: Step[]) => { w.steps = schedule(steps, paceOf, w.load); w.done = 0; w.t = 0; };

/** Asks for the car on pallet p, or for an empty pallet p for the next car. Up to two taps wait for each lift. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS) return;
  const w = towers[towerOf(p)];
  if (w.p === p && w.mode !== 'away' || w.queue.includes(p)) return;
  w.queue = lineUp(w.queue, p);
}
// Starts the next trip of tower t: the pallet on the lift goes up first, on the way to the next one.
function start(t: number) {
  const w = towers[t], best = w.load >= 0 ? pair(w.slot, w.queue, paceOf(w.load)) : { put: NONE, take: nearest(w) }, { take } = best;
  begin(w, trip(w.slot, w.at, w.load, best.put, take));
  w.at = take < 0 ? levelOf(best.put) : -1;
  if (take < 0) { w.mode = 'away'; return; }
  w.queue = w.queue.filter(p => p !== take);
  Object.assign(w, { mode: 'bring', p: take, next: !alone.has(take) });
  serve(carOn[take] < 0 ? TOWERS + t : t, take, 0);
}
// The waiting pallet that is the nearest to an empty lift.
const nearest = (w: Tower) => w.queue.reduce((a, b) => (Math.abs(levelOf(w.slot.indexOf(b)) - w.at) < Math.abs(levelOf(w.slot.indexOf(a)) - w.at) ? b : a));

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
// Puts the lift and its pallet at the share u of a step.
function set(t: number, m: Timed, u: number) {
  const w = towers[t];
  if (m.kind === 'ride') {
    w.y = mix(levelY(m.from), levelY(m.to), u);
    if (w.load >= 0) Y[w.load] = w.y;
    return;
  }
  X[m.p] = m.kind === 'take' ? mix(rackX(t, m.i), towerX(t), u) : mix(towerX(t), rackX(t, m.i), u);
  w.load = (m.kind === 'take') === u >= 1 ? m.p : NONE;
}
// The car on a pallet leans with the step.
function carries(t: number, m: Timed, age: number) {
  const ride = m.kind === 'ride', p = m.kind === 'ride' ? towers[t].load : m.p, c = p >= 0 ? carOn[p] : -1;
  if (c < 0) return;
  const way = m.kind === 'ride' ? Math.sign(m.to - m.from) : (sideOf(m.i) ? 1 : -1) * (m.kind === 'take' ? -1 : 1), time = m.t1 - m.t0;
  street.leans.push({ c, age, key: `${ride ? 'ride' : 'side'}${way}${m.far.toFixed(2)},${time.toFixed(2)}`, time, street: false,
    pose: v => { const d = way * m.far * share(m, m.t0 + v); return { x: ride ? 0 : d, y: ride ? d : 0, z: 0, h: AHEAD }; } });
}
function stepLift(t: number, dt: number) {
  const w = towers[t];
  // A step of no time would start a lean twice.
  if (!dt || w.mode !== 'bring' && w.mode !== 'away') return;
  const was = w.t;
  w.t += dt;
  while (w.done < w.steps.length) {
    const m = w.steps[w.done];
    if (w.t < m.t0) return;
    if (was < m.t0 || was === 0 && m.t0 === 0) carries(t, m, w.t - m.t0);
    if (w.t < m.t1) { if (!reduced()) set(t, m, share(m, w.t)); return; }
    set(t, m, 1);
    w.done++;
  }
  if (w.mode === 'bring') { w.mode = 'hold'; return; }
  w.mode = 'rest';
  w.p = NONE;
}

const host: Host = {
  left(d) { const w = towers[d % TOWERS]; return w.mode === 'bring' ? Math.max(0.01, w.steps[w.steps.length - 1].t1 - w.t) : 0; },
  // The pallet is empty, so the back door opens for the next car.
  emptied(t) { const w = towers[t]; if (w.next) serve(TOWERS + t, w.p, 0); },
};

/** Moves the towers and the streets on by dt seconds. Returns false when nothing moves. */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  let busy = stepStreet(dt, host, onArrive);
  for (const [t, w] of towers.entries()) {
    stepLift(t, dt);
    // Both doors are shut before the lift goes up.
    if (dt && (w.mode === 'hold' && shut(t) || w.mode === 'rest' && w.queue.length)) start(t);
    if (w.mode !== 'rest' || w.queue.length) busy = true;
  }
  return stepDoors(dt, host) || busy;
}

/** The pallets that the lamps of tower t light, or null at rest. */
export const litFor = (t: number) => { const { mode, p, queue } = towers[t]; return mode === 'rest' && !queue.length ? null : [p, ...queue].filter(q => q >= 0); };
const works = (t: number) => towers[t].mode !== 'rest' || towers[t].queue.length > 0;
// The pallets of tower t that no one has asked for.
const idle = (t: number) => { const { p, mode, queue } = towers[t]; return Array.from({ length: EACH[t] }, (_, n) => START[t] + n).filter(q => (q !== p || mode === 'away') && !queue.includes(q)); };
/** A random pallet with a car that no one has asked for, or an empty one when no car is left. A tower at rest comes first. */
export function anyCar(): number {
  const all = [...towers.keys()], calm = all.filter(t => !works(t));
  return pick((calm.length ? calm : all).flatMap(idle));
}
/** Asks for the next cars when their time comes, each tower by itself. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  for (const [t, w] of towers.entries()) {
    if (!on) { w.calm = 0; continue; }
    // The next car is known while the lift still works, so one trip does two jobs.
    if (w.queue.length || w.mode === 'bring' || (w.calm -= dt) > 0) continue;
    fetch(some(idle(t)));
    w.calm = Math.random() < 0.7 ? 4 * Math.random() : 15 + 20 * Math.random();
  }
  return on;
}
