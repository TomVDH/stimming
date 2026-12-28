// The Sky garage at work. Each side of the tower has a lift for cars, a lift for people, and two doors to the street.
// The car leaves when both are down: the car and its owner. The next car comes in at the back, and both go up.
import { reduced } from '../../../shared/stim.js';
import { alone, carOn, fillLot, lineUp, paceOf, pick, some } from '../lot.ts';
import { haltStreet, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { AHEAD, FLATS, FLOORS, levelOf, levelY, LIFT, ROOM, sideOf, signOf, turnOf } from './dims.ts';
import { NONE, schedule, share, trip, turnAt } from './lift.ts';
import type { Timed } from './lift.ts';
import { freshSide, getIn, home, send, stepSide, waitFor } from './people.ts';
import type { Side } from './people.ts';

interface Wing extends Side {
  // rest: the lift waits, empty. bring: it goes for pallet p. hold: the cars change at the street. away: it puts p away.
  mode: 'rest' | 'bring' | 'hold' | 'away';
  p: number;
  next: boolean;
  steps: Timed[];
  done: number;
  t: number;
  // The floor where the lift stops last, its height, how far its deck is turned to the rooms, and the pallet on it.
  at: number;
  y: number;
  turn: number;
  load: number;
  queue: number[];
  calm: number;
}
/** Each pallet's distance from the middle, its height, and how far it is turned to its room, 0 to 1. */
export const X = new Float32Array(FLATS), Y = new Float32Array(FLATS), TURN = new Float32Array(FLATS);
const fresh = (side: number, seed: number): Wing => {
  const at = (seed + 5 * side) % FLOORS;
  return { ...freshSide((seed * 3 + 4 * side) % FLOORS), mode: 'rest', p: NONE, next: false, steps: [], done: 0, t: 0, at, y: levelY(at), turn: 1, load: NONE, queue: [], calm: 0 };
};
export const wings = [0, 1].map(s => fresh(s, 1));

/** A new tower from a seed, with every door shut. part: how many of the flats have a car, 0 to 1. */
export function fill(seed: number, part = 1) {
  fillLot(part, seed);
  haltStreet();
  for (let p = 0; p < FLATS; p++) { X[p] = ROOM; Y[p] = levelY(levelOf(p)); TURN[p] = 1; home[p] = +(carOn[p] >= 0); }
  for (const s of wings.keys()) wings[s] = fresh(s, seed);
}
// Door s is the way out of side s, and door 2 + s is its way in.
const shut = (s: number) => [s, 2 + s].every(d => street.doors[d].phase === 'idle' && street.doors[d].open === 0);

/** Asks for the car of flat p, or for a car for the empty flat p. Up to two taps wait on each side. */
export function fetch(p: number) {
  if (p < 0 || p >= FLATS) return;
  const w = wings[sideOf(p)];
  if (w.p === p && w.mode !== 'away' || w.queue.includes(p)) return;
  w.queue = lineUp(w.queue, p);
}
function start(s: number) {
  const w = wings[s], n = w.queue.findIndex(p => !w.people.some(o => o.p === p)), take = n < 0 ? NONE : w.queue.splice(n, 1)[0];
  // An owner who is still on the way home cannot leave again yet.
  if (take < 0 && w.load < 0) return;
  w.steps = schedule(trip(w.at, w.load, take), paceOf, w.load);
  Object.assign(w, { done: 0, t: 0, at: take < 0 ? levelOf(w.load) : -1 });
  if (take < 0) { w.mode = 'away'; return; }
  Object.assign(w, { mode: 'bring', p: take, next: !alone.has(take) });
  // The owner starts at the same moment as the lift.
  if (carOn[take] >= 0) send(w, take, true);
  serve(carOn[take] < 0 ? 2 + s : s, take, 0);
}

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
// Puts the lift and its pallet at the share u of a step.
function set(w: Wing, m: Timed, u: number) {
  if (m.kind === 'ride') {
    w.y = mix(levelY(m.from), levelY(m.to), u);
    w.turn = turnAt(m.from, m.to, u);
    if (w.load >= 0) { Y[w.load] = w.y; TURN[w.load] = w.turn; }
    return;
  }
  X[m.p] = m.kind === 'take' ? mix(ROOM, LIFT, u) : mix(LIFT, ROOM, u);
  w.load = (m.kind === 'take') === u >= 1 ? m.p : NONE;
}
/** The heading of a pallet that is turned to its room by a share, on a side of the tower. */
export const headOf = (side: number, turn: number) => mix(AHEAD, turnOf(side), turn);
// The car on a pallet leans with the step.
function carries(s: number, m: Timed, age: number) {
  const w = wings[s], p = m.kind === 'ride' ? w.load : m.p, c = p >= 0 ? carOn[p] : -1, time = m.t1 - m.t0;
  if (c < 0) return;
  const at = (v: number) => share(m, m.t0 + v);
  if (m.kind === 'ride') {
    const { from, to } = m, way = Math.sign(to - from);
    street.leans.push({ c, age, key: `ride${from},${to},${s},${time.toFixed(2)}`, time, street: false, pose: v => { const u = at(v); return { x: 0, y: way * m.far * u, z: 0, h: headOf(s, turnAt(from, to, u)) }; } });
    return;
  }
  const way = signOf(s) * (m.kind === 'take' ? 1 : -1);
  street.leans.push({ c, age, key: `side${way},${time.toFixed(2)}`, time, street: false, pose: v => ({ x: way * m.far * at(v), y: 0, z: 0, h: turnOf(s) }) });
}
function stepLift(s: number, dt: number) {
  const w = wings[s];
  // A step of no time would start a lean twice.
  if (!dt || w.mode !== 'bring' && w.mode !== 'away') return;
  const was = w.t;
  w.t += dt;
  while (w.done < w.steps.length) {
    const m = w.steps[w.done];
    if (w.t < m.t0) return;
    if (was < m.t0 || was === 0 && m.t0 === 0) carries(s, m, w.t - m.t0);
    if (w.t < m.t1) { if (!reduced()) set(w, m, share(m, w.t)); return; }
    set(w, m, 1);
    w.done++;
  }
  if (w.mode === 'bring') { w.mode = 'hold'; return; }
  w.mode = 'rest';
  w.p = NONE;
}

const host: Host = {
  left(d) {
    const w = wings[d % 2], lift = w.mode === 'bring' ? Math.max(0.01, w.steps[w.steps.length - 1].t1 - w.t) : 0;
    return d < 2 ? Math.max(lift, waitFor(w, w.p)) : lift;
  },
  // The pallet is empty, so the back door opens for the next car.
  emptied(s) { const w = wings[s]; if (w.next) serve(2 + s, w.p, 0); },
  // The driver gets out and goes up too.
  stored(d) { send(wings[d - 2], wings[d - 2].p, false); },
};

/** Moves the tower and the streets on by dt seconds. Returns false when nothing moves. */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  let busy = stepStreet(dt, host, onArrive);
  for (const [s, w] of wings.entries()) {
    stepLift(s, dt);
    if (stepSide(w, dt, reduced())) busy = true;
    if (dt && (w.mode === 'hold' && shut(s) || w.mode === 'rest' && w.queue.length)) start(s);
    if (w.mode !== 'rest' || w.queue.length) busy = true;
  }
  const moves = stepDoors(dt, host);
  // The owner sits in the car when it drives off.
  for (const [s, w] of wings.entries()) if (street.doors[s].phase === 'leave') getIn(w, w.p);
  return moves || busy;
}

/** The pallets that the lamps of a side light, or null at rest. */
export const litFor = (s: number) => { const { mode, p, queue } = wings[s]; return mode === 'rest' && !queue.length ? null : [p, ...queue].filter(q => q >= 0); };
const works = (s: number) => wings[s].mode !== 'rest' || wings[s].queue.length > 0;
// The flats of a side that no one has asked for. An owner on the way home is not there yet.
const idle = (s: number) => { const { p, mode, queue, people } = wings[s]; return Array.from({ length: FLOORS }, (_, l) => 2 * l + s).filter(q => (q !== p || mode === 'away') && !queue.includes(q) && !people.some(o => o.p === q)); };
/** A random flat with a car that no one has asked for, or an empty one when no car is left. A side at rest comes first. */
export function anyCar(): number {
  const calm = [0, 1].filter(s => !works(s));
  return pick((calm.length ? calm : [0, 1]).flatMap(idle));
}
/** Asks for the next cars when their time comes, each side by itself. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  for (const [s, w] of wings.entries()) {
    if (!on) { w.calm = 0; continue; }
    if (w.queue.length || w.mode === 'bring' || (w.calm -= dt) > 0) continue;
    fetch(some(idle(s)));
    w.calm = Math.random() < 0.7 ? 6 * Math.random() : 15 + 20 * Math.random();
  }
  return on;
}
