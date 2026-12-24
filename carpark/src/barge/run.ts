// The barge at work: two cranes, two doors, and the hull that they must keep level.
// One tap: a crane fetches the car, and the other crane moves a second car the other way as a counterweight.
// Two taps in different halves: both cranes fetch at the same time.
import { reduced } from '../../../shared/stim.js';
import { carOn, fillLot, lineUp, paceOf, pick, some, tonnes } from '../lot.ts';
import { EMPTY } from '../pace.ts';
import { doorAt, DRIVE, driveAt, haltStreet, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { flat, level, poise, stepBalance } from './balance.ts';
import type { Balance } from './balance.ts';
import { bayX, BAYS, HALF, HOME, PALLETS, ROW } from './dims.ts';
import { before, bayOf, doorStop, follow, goAt, goTime, halfOf, makeHull, NONE, PACE, places, rowOf, slideAt, slideTime, stopOf } from './crane.ts';
import type { Stop } from './crane.ts';

// meet: the crane waits until the other one also has its car.
type Step = { kind: 'go'; to: Stop } | { kind: 'take' | 'put'; p: number; i: number } | { kind: 'meet' };
interface Crane {
  // fetch: it brings pallet p to its door. hold: the car changes there. store: it puts p away.
  // weigh: it carries p as a counterweight.
  job: 'free' | 'fetch' | 'hold' | 'store' | 'weigh';
  p: number;
  x: number;
  y: number;
  // The speed of a counterweight.
  v: number;
  load: number;
  // The steps to do. The first one runs: from its start, for time seconds, since t. A rest comes before it.
  steps: Step[];
  from: Stop;
  time: number;
  t: number;
  rest: number;
  met: boolean;
}
interface Barge { slot: Int16Array; cranes: Crane[]; queue: number[]; wait: number; hull: Balance }
/** Each pallet's place, in metres of the level hull. */
export const X = new Float32Array(PALLETS), Y = new Float32Array(PALLETS), Z = new Float32Array(PALLETS);
/** The way that the cars of each half look: out of their door. */
export const FACE = [Math.PI, 0];
/** The half that owns pallet p. */
export const sideOf = (p: number) => +(p >= PALLETS / 2);

const mass = (p: number) => (carOn[p] >= 0 ? tonnes[carOn[p]] : 0);
// How far a car at x is on board. Its wheels cross the ramp one after the other.
const aboard = (x: number) => Math.min(1, Math.max(0, (HALF + 1.4 - Math.abs(x)) / 2.8));
/** The moment of all cars on board, in tonne-metres. */
export function moment(): number {
  let m = 0;
  for (let p = 0; p < PALLETS; p++) m += mass(p) * X[p];
  for (const [d, o] of street.doors.entries()) if (o.drive >= 0) { const { x } = driveAt(d); m += tonnes[o.drive] * x * aboard(x); }
  return m;
}
const fresh = (seed: number): Barge => {
  const slot = makeHull(seed);
  slot.forEach((p, i) => { if (p >= 0) { const s = stopOf(i); X[p] = s.x; Y[p] = s.y; Z[p] = ROW[rowOf(i)]; } });
  const crane = (x: number, y: number): Crane => ({ job: 'free', p: NONE, x, y, v: 0, load: NONE, steps: [], from: { x, y }, time: 0, t: 0, rest: 0, met: false });
  return { slot, cranes: [crane(bayX(1), stopOf(4 * BAYS).y), crane(bayX(5), stopOf(10 * BAYS).y)], queue: [], wait: 0, hull: level(0) };
};
export let barge = fresh(1);

/** A new barge from a seed, level, with both doors shut. share: how many of the pallets have a car, 0 to 1. */
export function fill(seed: number, share = 1) {
  fillLot(share, seed);
  haltStreet();
  barge = fresh(seed);
}
/** The tanks take the weight of the cars at the start. */
export const settle = () => { barge.hull = level(moment()); };

/** True while a crane works or a tap waits. */
export const works = () => barge.queue.length > 0 || barge.cranes.some(c => c.job !== 'free');
/** The pallets that someone asked for. */
export const asked = () => [...barge.queue, ...barge.cranes.filter(c => c.p >= 0 && c.job !== 'weigh').map(c => c.p)];

/** Asks for the car on pallet p, or for an empty pallet p for the next car. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS || asked().includes(p)) return;
  if (!works()) barge.wait = PACE.wait;
  barge.queue = lineUp(barge.queue, p);
}

const begin = (c: Crane, job: Crane['job'], p: number, steps: Step[], rest = 0) => Object.assign(c, { job, p, steps, t: 0, time: 0, rest, met: false });
const costOf = (off: number) => 0.4 * Math.abs(off);
// The steps that bring pallet p to the aisle. A pallet in the way goes to the place that helps the balance most.
function dig(side: number, p: number): Step[] {
  const { slot, cranes } = barge, i = slot.indexOf(p), gate = before(i), steps: Step[] = [{ kind: 'go', to: stopOf(i) }];
  if (gate >= 0 && slot[gate] !== NONE) {
    const q = slot[gate], all = moment() - mass(q) * bayX(bayOf(gate));
    const cost = (j: number) => (1 + 1 / EMPTY) * goTime(stopOf(gate), stopOf(j)) + costOf(all + mass(q) * bayX(bayOf(j)));
    const to = places(slot, side).reduce((a, b) => (cost(b) < cost(a) ? b : a));
    steps.push({ kind: 'take', p: q, i: gate }, { kind: 'go', to: stopOf(to) }, { kind: 'put', p: q, i: to }, { kind: 'go', to: stopOf(i) });
    slot[gate] = NONE;
    slot[to] = q;
  }
  slot[i] = NONE;
  steps.push({ kind: 'take', p, i });
  return steps.filter((s, n) => n || s.kind !== 'go' || goTime(cranes[side], s.to) > 0);
}
// The counterweight: a heavy car near the crane, with nothing in front of it.
function counter(side: number): number {
  const { slot, cranes, queue } = barge;
  let best = NONE, least = Infinity;
  for (const [i, p] of slot.entries()) {
    if (p < 0 || halfOf(i) !== side || carOn[p] < 0 || queue.includes(p) || before(i) >= 0 && slot[before(i)] !== NONE) continue;
    const cost = goTime(cranes[side], stopOf(i)) / EMPTY + 6 * (2.5 - mass(p));
    if (cost < least) { least = cost; best = p; }
  }
  return best;
}
let shift = 0;
function start() {
  const { cranes, queue } = barge, p = queue[0], side = sideOf(p), pair = queue.findIndex(q => sideOf(q) !== side);
  const bring = (c: number, q: number) => { begin(cranes[c], 'fetch', q, [...dig(c, q), { kind: 'meet' }, { kind: 'go', to: doorStop(c) }]); serve(c, q, shift); };
  shift++;
  if (pair > 0) {
    const [q] = queue.splice(pair, 1);
    queue.shift();
    bring(side, p);
    bring(1 - side, q);
    return;
  }
  queue.shift();
  bring(side, p);
  const q = counter(1 - side);
  if (q >= 0) begin(cranes[1 - side], 'weigh', q, dig(1 - side, q));
}
// Puts the new car away, and the counterweight with it. The two places together leave the tanks the least to do.
function store(side: number) {
  const { cranes, slot } = barge, c = cranes[side], w = cranes[1 - side].job === 'weigh' ? cranes[1 - side] : null;
  const rest = moment() - mass(c.p) * X[c.p] - (w ? mass(w.p) * X[w.p] : 0);
  let to = NONE, back = NONE, least = Infinity;
  for (const i of places(slot, side)) for (const j of w ? places(slot, 1 - side) : [NONE]) {
    const cost = goTime(c, stopOf(i)) + costOf(rest + mass(c.p) * stopOf(i).x + (w ? mass(w.p) * stopOf(j).x : 0)) + (w ? goTime(w, stopOf(j)) / 2 : 0);
    if (cost < least) { least = cost; to = i; back = j; }
  }
  // The door shuts before the crane leaves it.
  const put = (o: Crane, i: number) => { slot[i] = o.p; begin(o, 'store', o.p, [{ kind: 'go', to: stopOf(i) }, { kind: 'put', p: o.p, i }], DRIVE.door); };
  put(c, to);
  if (w) put(w, back);
}

// A pallet on a crane goes where the crane goes.
const carry = (c: Crane) => { if (c.load >= 0) { X[c.load] = c.x; Y[c.load] = c.y; Z[c.load] = 0; } };
// The car on a pallet leans with the step.
function lean(c: Crane, s: Step) {
  const car = s.kind === 'go' ? (c.load >= 0 ? carOn[c.load] : -1) : s.kind === 'meet' ? -1 : carOn[s.p];
  if (car < 0) return;
  const h = FACE[+(c.x > 0)], { time } = c;
  if (s.kind === 'go') {
    const from = c.from, dx = s.to.x - from.x, dy = s.to.y - from.y;
    street.leans.push({ c: car, age: 0, key: `go${dx.toFixed(1)}/${dy.toFixed(1)}/${h}`, time, street: false, pose: t => { const at = goAt(from, s.to, t, time); return { x: at.x - from.x, y: at.y - from.y, z: 0, h }; } });
  } else if (s.kind !== 'meet') {
    const take = s.kind === 'take';
    street.leans.push({ c: car, age: 0, key: `${s.kind}${rowOf(s.i)}/${h}`, time, street: false, pose: t => ({ x: 0, y: 0, z: take ? slideAt(s.i, t, time) : -slideAt(s.i, t, time), h }) });
  }
}
// The end stops of a crane in its own half.
const rail = (side: number) => (side ? [bayX(BAYS / 2), HOME] : [-HOME, bayX(BAYS / 2 - 1)]);
function stop(c: Crane, side: number) {
  const [from, to] = rail(side);
  if (c.x < from || c.x > to) { c.x = Math.min(to, Math.max(from, c.x)); c.v = 0; }
}
function stepCrane(c: Crane, side: number, dt: number) {
  if (!c.steps.length) return;
  // A counterweight that still rolls brakes first.
  if (c.v) {
    c.v = Math.sign(c.v) * Math.max(0, Math.abs(c.v) - PACE.tug * dt);
    c.x += c.v * dt;
    stop(c, side);
    carry(c);
    c.rest -= dt;
    return;
  }
  if (c.rest > 0) { c.rest -= dt; return; }
  const s = c.steps[0], done = () => { c.steps.shift(); c.t = 0; c.rest = PACE.pause; };
  if (s.kind === 'meet') {
    c.met = true;
    if (barge.cranes.every(o => o.met || o.job === 'free')) { c.steps.shift(); c.t = 0; }
    return;
  }
  if (!c.t) {
    c.from = { x: c.x, y: c.y };
    c.time = s.kind === 'go' ? goTime(c.from, s.to) / paceOf(c.load) : slideTime(s.i) / paceOf(s.p);
    lean(c, s);
  }
  c.t += dt;
  const end = c.t >= c.time;
  if (!end && reduced()) return;
  if (s.kind === 'go') {
    Object.assign(c, end ? s.to : goAt(c.from, s.to, c.t, c.time));
    carry(c);
  } else {
    // A put is a take that runs backwards.
    const z = slideAt(s.i, end ? c.time : c.t, c.time);
    Z[s.p] = s.kind === 'take' ? z : ROW[rowOf(s.i)] - z;
    c.load = end && s.kind === 'put' ? NONE : s.p;
  }
  if (!end) return;
  done();
  if (c.steps.length) return;
  if (c.job === 'weigh') c.met = true;
  else if (c.job === 'fetch') c.job = 'hold';
  else begin(c, 'free', NONE, []);
}
// The counterweight goes where it cancels everything else.
function weigh(c: Crane, side: number, dt: number) {
  if (c.job !== 'weigh' || c.steps.length || reduced()) return;
  const m = mass(c.p), rest = moment() - m * c.x + barge.hull.water;
  const [from, to] = rail(side);
  follow(c, poise(rest, m, from, to), dt);
  stop(c, side);
  carry(c);
}

// Two cars that both change can drive at the same time, as their weights cancel. A car that only leaves or only comes in drives alone.
const crosses = (d: number) => {
  const { phase, job } = street.doors[d];
  if (job === 'swap' && street.doors[1 - d].job === 'swap') return false;
  return phase === 'leave' || phase === 'face' || phase === 'enter' || phase === 'round' || phase === 'back';
};
// A next car waits for the other ramp too. When both could drive in, the left one goes first.
street.holds = d => crosses(1 - d) || d > 0 && street.doors[0].phase === 'clear' && !(street.doors[0].job === 'swap' && street.doors[1].job === 'swap');
const host: Host = {
  left(d) {
    const c = barge.cranes[d];
    // The car waits for a level hull and an open door.
    if (c.job === 'hold') return flat(barge.hull) && doorAt(d) > 0.99 && !crosses(1 - d) ? 0 : 0.5;
    // The door opens as the crane comes in on its last way.
    return c.job === 'fetch' && c.steps.length === 1 && c.t > 0 ? Math.max(0.1, c.time - c.t) : 99;
  },
  stored(d) { store(d); },
};

/** Moves the barge and the streets on by dt seconds. Returns false when nothing moves. */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  const busy = stepStreet(dt, host, onArrive);
  if (barge.queue.length && barge.cranes.every(c => c.job === 'free')) {
    barge.wait -= dt;
    if (barge.wait <= 0 || new Set(barge.queue.map(sideOf)).size > 1) start();
  }
  for (const [i, c] of barge.cranes.entries()) { stepCrane(c, i, dt); weigh(c, i, dt); }
  const doors = stepDoors(dt, host), rolls = stepBalance(barge.hull, moment(), dt, reduced());
  return doors || busy || rolls || works();
}

/** A random pallet with a car that no one has asked for, or an empty one when no car is left. */
export const anyCar = () => pick(idle());
// The pallets that no one has asked for. side: only those of this half.
const idle = (side = NONE) => { const out = asked(); return [...carOn.keys()].filter(p => !out.includes(p) && (side < 0 || sideOf(p) === side)); };

// Slow TV: the seconds to the next cars.
let rest = 0;
/** Asks for the next car when its time comes. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  if (!on) { rest = 0; return false; }
  if (works()) return true;
  rest -= dt;
  if (rest > 0) return true;
  const side = +(Math.random() < 0.5);
  fetch(some(idle(side)));
  // Now and then both cranes fetch, so the two cars leave together.
  if (Math.random() < 0.45) fetch(some(idle(1 - side)));
  rest = 1 + 6 * Math.random();
  return true;
}
