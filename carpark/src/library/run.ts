// Under the library at work: robots bring the pallets to three lifts, and ride along to the street.
// A job goes: the robot drives under the pallet, waits for a lift, brings the pallet, rides up,
// rides down after the change, and puts the pallet into a free bay. Then the robot rests there.
import { reduced } from '../../../shared/stim.js';
import { alone, carOn, fillLot, lineUp, paceOf, pick, some } from '../lot.ts';
import { EMPTY, goneAt, timeOf } from '../pace.ts';
import { haltStreet, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { baysOf, cell, cellAt, cellX, cellZ, CORE, CREW, EACH, FIRST, kindOf, levelOf, LEVELS, levelY, LIFTS, PALLETS, RAISE, ROWS, colOf, rowOf } from './dims.ts';
import { NONE } from '../traffic.ts';
import type { Floor, Run, Span } from '../traffic.ts';
import { book, PACE, route, share } from './traffic.ts';

// go: the robot drives to its pallet. hook: it lifts it. wait: no lift is free. bring: it drives to the lift.
// up, change, down: it rides. store: it drives to a bay. drop: it lets the pallet down.
type Stage = 'go' | 'hook' | 'wait' | 'bring' | 'up' | 'change' | 'down' | 'store' | 'drop';
interface Job { p: number; stage: Stage; t: number; lift: number; next: boolean }
export interface Robot {
  // Its level, the last cell of its way, its way, and the runs that began.
  l: number;
  at: number;
  runs: Run[];
  begun: number;
  job: Job | null;
  // How far its pallet is up, 0 to 1.
  up: number;
  x: number;
  y: number;
  z: number;
}
/** A lift: its height as a pallet's, its ride, and the robots that use it now and next. */
interface Lift { y: number; from: number; to: number; t: number; time: number; pace: number; job: Robot | null; next: Robot | null; free: number }

const TOP = -RAISE;
const liftCell = (k: number) => cell(LIFTS[k], CORE);
const lots = Array.from({ length: LEVELS }, (_, l) => baysOf(l));
interface Works { t: number; bays: Int16Array[]; robots: Robot[]; lifts: Lift[]; queue: number[] }
function fresh(seed: number): Works {
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const robots: Robot[] = [];
  const bays = lots.map((lot, l) => {
    const own = new Int16Array(ROWS[l] * 9).fill(NONE), free = lot.length - EACH[l];
    let p = FIRST[l], left = free;
    for (const [n, i] of lot.entries()) if (rnd() * (lot.length - n) < left) left--; else own[i] = p++;
    // Each robot rests under a pallet of its level.
    const full = lot.filter(i => own[i] >= 0);
    for (let n = 0; n < CREW[l]; n++) {
      const at = full[Math.floor((n + rnd()) / CREW[l] * full.length)];
      robots.push({ l, at, runs: [], begun: 0, job: null, up: 0, x: cellX(colOf(at)), y: levelY(l), z: cellZ(rowOf(at)) });
    }
    return own;
  });
  return { t: 0, bays, robots, lifts: LIFTS.map((_, k) => ({ y: levelY(k), from: 0, to: 0, t: 0, time: 0, pace: 1, job: null, next: null, free: 0 })), queue: [] };
}
export let works = fresh(1);
/** A new garage from a seed, with every door shut. share: how many of the pallets have a car, 0 to 1. */
export function fill(seed: number, part = 1) {
  fillLot(part, seed);
  haltStreet();
  works = fresh(seed);
}

const carrier = (p: number) => works.robots.find(r => r.job?.p === p && !['go', 'hook', 'wait'].includes(r.job.stage));
/** The place of pallet p: x, y and z in metres. */
export function placeOf(p: number): { x: number; y: number; z: number } {
  const r = works.robots.find(o => o.job?.p === p && o.job.stage !== 'go');
  if (r) return { x: r.x, y: r.y + RAISE * r.up, z: r.z };
  const l = levelOf(p), i = works.bays[l].indexOf(p);
  return { x: cellX(colOf(i)), y: levelY(l), z: cellZ(rowOf(i)) };
}
/** The cell where pallet p stands or is now, and its level. */
export function cellOf(p: number): { l: number; i: number } {
  const l = levelOf(p), { x, z } = placeOf(p);
  return { l, i: cellAt(x, z) };
}

// The times when the other robots of a level need its cells.
function busyFor(r: Robot): Map<number, Span[]> {
  const busy = new Map<number, Span[]>();
  for (const o of works.robots) if (o !== r && o.l === r.l) book(busy, o.at, o.runs);
  return busy;
}
const floorFor = (r: Robot, loaded: boolean, goal: (i: number) => boolean): Floor => ({
  rows: ROWS[r.l], busy: busyFor(r), goal,
  open: i => { const kind = kindOf(r.l, i); return kind !== 'lift' && (!loaded || kind === 'lane' || kind === 'bay' && works.bays[r.l][i] < 0); },
});
const send = (r: Robot, runs: Run[]) => { r.runs = runs; r.begun = 0; if (runs.length) r.at = runs[runs.length - 1].to; };

/** Asks for the car on pallet p, or for an empty pallet p for the next car. Up to two taps wait for a robot of their level. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS || works.robots.some(r => r.job?.p === p) || works.queue.includes(p)) return;
  if (!start(p)) works.queue = lineUp(works.queue, p);
}
// Gives pallet p to the robot that is there first. Returns false when every robot of its level is at work.
function start(p: number): boolean {
  const l = levelOf(p), to = works.bays[l].indexOf(p), idle = works.robots.filter(r => r.l === l && !r.job);
  // A robot that rests under the pallet blocks the others.
  const under = idle.find(r => r.at === to);
  let best: { r: Robot; runs: Run[] } | null = null;
  for (const r of under ? [under] : idle) {
    const runs = route(floorFor(r, false, i => i === to), r.at, works.t, EMPTY);
    if (runs && (!best || (runs.at(-1)?.t1 ?? works.t) < (best.runs.at(-1)?.t1 ?? works.t))) best = { r, runs };
  }
  if (!best) return false;
  send(best.r, best.runs);
  best.r.job = { p, stage: 'go', t: 0, lift: NONE, next: !alone.has(p) };
  return true;
}

const rideTime = (a: number, b: number, pace: number) => (Math.abs(a - b) < 1e-6 ? 0 : timeOf(Math.abs(a - b), PACE.lift, PACE.haul) / pace);
function ride(k: number, to: number, pace: number, c = NONE) {
  const lift = works.lifts[k], far = Math.abs(to - lift.y), time = rideTime(lift.y, to, pace), way = Math.sign(to - lift.y);
  Object.assign(lift, { from: lift.y, to, t: 0, time, pace });
  if (c >= 0 && time) street.leans.push({ c, age: 0, key: `ride${(to - lift.y).toFixed(2)},${pace}`, time, street: false, pose: t => ({ x: 0, y: way * goneAt(far, PACE.lift, PACE.haul, t * pace), z: 0, h: 0 }) });
}
// Gives a waiting robot the lift that takes it up first, and its way there. A lift that changes a car now does not count.
function claim(r: Robot, job: Job) {
  let best: { k: number; runs: Run[] } | null = null;
  for (const [k, lift] of works.lifts.entries()) {
    if (lift.next || lift.free === Infinity) continue;
    const pace = paceOf(job.p), ready = Math.max(works.t, lift.free) + rideTime(lift.job ? lift.to : lift.y, levelY(r.l), EMPTY);
    const floor = floorFor(r, true, i => i === liftCell(k));
    let runs = route(floor, r.at, works.t, pace, ready);
    // The robot waits in its bay, and not in the aisle.
    const quick = runs && route(floor, r.at, works.t, pace);
    if (runs?.length && quick?.length) { const late = runs[runs.length - 1].t1 - quick[quick.length - 1].t1; if (late > 0) runs = route(floor, r.at, works.t + late, pace, ready) ?? runs; }
    if (runs?.length && (!best || runs[runs.length - 1].t1 < best.runs[best.runs.length - 1].t1)) best = { k, runs };
  }
  if (!best) return;
  works.lifts[best.k].next = r;
  works.bays[r.l][r.at] = NONE;
  send(r, best.runs);
  Object.assign(job, { stage: 'bring', lift: best.k });
}
// A free bay for the pallet on lift k, from the time when the lift stands on the level again.
function home(r: Robot, job: Job, t: number) {
  const runs = route(floorFor(r, true, i => kindOf(r.l, i) === 'bay' && works.bays[r.l][i] < 0), r.at, t, paceOf(job.p))!, lift = works.lifts[job.lift];
  send(r, runs);
  // The lift can go when the robot is off it.
  const own = new Map<number, Span[]>();
  book(own, r.at, runs);
  lift.free = own.get(liftCell(job.lift))![0][1];
}

const shut = (k: number) => [k, k + LIFTS.length].every(d => street.doors[d].phase === 'idle' && street.doors[d].open === 0);
function stepJob(r: Robot, job: Job, dt: number) {
  const lift = works.lifts[job.lift], there = !r.runs.length, to = (stage: Stage) => { job.stage = stage; job.t = 0; };
  job.t += dt;
  switch (job.stage) {
    case 'go': if (there) to('hook'); return;
    case 'hook':
      r.up = Math.min(1, job.t / PACE.hook);
      if (r.up >= 1) to('wait');
      return;
    case 'wait': return claim(r, job);
    case 'bring':
      if (!there || lift.job || lift.time || Math.abs(lift.y - levelY(r.l)) > 1e-6) return;
      Object.assign(lift, { job: r, next: null, free: Infinity });
      ride(job.lift, TOP, paceOf(job.p), carOn[job.p]);
      serve(job.lift + (carOn[job.p] < 0 ? LIFTS.length : 0), job.p, 0);
      return to('up');
    case 'up': if (!lift.time) to('change'); return;
    case 'change':
      // The doors shut before the lift goes down.
      if (!job.next || !shut(job.lift)) return;
      ride(job.lift, levelY(r.l), paceOf(job.p), carOn[job.p]);
      home(r, job, works.t + lift.time + PACE.pause);
      return to('down');
    case 'down': if (!lift.time) to('store'); return;
    case 'store':
      if (lift.job === r && works.t >= lift.free) lift.job = null;
      if (there) to('drop');
      return;
    case 'drop':
      r.up = Math.max(0, 1 - job.t / PACE.hook);
      if (r.up > 0) return;
      works.bays[r.l][r.at] = job.p;
      r.job = null;
  }
}
// Moves a robot along its way.
function drive(r: Robot) {
  const { t } = works;
  if (!r.runs.length) return;
  while (r.begun < r.runs.length && r.runs[r.begun].t0 <= t) {
    const run = r.runs[r.begun++], c = r.job && r.job.stage !== 'go' ? carOn[r.job.p] : NONE;
    if (c >= 0) lean(c, run, t - run.t0);
  }
  const run = r.runs[Math.max(0, r.begun - 1)], done = t >= run.t1 ? 1 : t <= run.t0 ? 0 : share(run, t);
  // With reduced motion a robot steps from cell to cell.
  // So it leaves each cell in time for the next robot.
  const cells = Math.abs(colOf(run.to) - colOf(run.from)) + Math.abs(rowOf(run.to) - rowOf(run.from)), u = reduced() ? Math.floor(done * cells + 1e-6) / cells : done;
  const mix = (a: number, b: number) => a + (b - a) * u;
  r.x = mix(cellX(colOf(run.from)), cellX(colOf(run.to)));
  r.z = mix(cellZ(rowOf(run.from)), cellZ(rowOf(run.to)));
  if (t >= r.runs[r.runs.length - 1].t1) r.runs = [];
}
// The car on a pallet leans with the run.
function lean(c: number, run: Run, age: number) {
  const x = cellX(colOf(run.to)) - cellX(colOf(run.from)), z = cellZ(rowOf(run.to)) - cellZ(rowOf(run.from)), time = run.t1 - run.t0;
  street.leans.push({ c, age, key: `run${x.toFixed(1)},${z.toFixed(1)},${time.toFixed(2)}`, time, street: false, pose: t => { const u = share(run, run.t0 + t); return { x: x * u, y: 0, z: z * u, h: Math.PI }; } });
}
function stepLift(k: number, dt: number) {
  const lift = works.lifts[k];
  // An empty lift goes to the level of its next robot.
  if (!lift.job && !lift.time && lift.next && Math.abs(lift.y - levelY(lift.next.l)) > 1e-6) ride(k, levelY(lift.next.l), EMPTY);
  if (lift.time) {
    lift.t += dt;
    const far = Math.abs(lift.to - lift.from);
    if (lift.t >= lift.time) Object.assign(lift, { y: lift.to, time: 0, t: 0 });
    else if (!reduced()) lift.y = lift.from + Math.sign(lift.to - lift.from) * goneAt(far, PACE.lift, PACE.haul, lift.t * lift.pace);
  }
  if (lift.job && ['up', 'change', 'down'].includes(lift.job.job!.stage)) lift.job.y = lift.y;
}

const doorOf = (d: number) => works.lifts[d % LIFTS.length].job?.job;
const host: Host = {
  left(d) { const lift = works.lifts[d % LIFTS.length], job = doorOf(d); return !job ? 99 : job.stage === 'up' ? Math.max(0, lift.time - lift.t) : 0; },
  // The pallet is empty, so the next car can come in from the other side.
  emptied(d) { const job = doorOf(d)!; if (job.next) { job.next = false; serve(d + LIFTS.length, job.p, 0); } else job.next = true; },
  stored(d) { doorOf(d)!.next = true; },
};

/** Moves the garage and the streets on by dt seconds. Returns false when nothing moves. */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  const busy = stepStreet(dt, host, onArrive), { robots, lifts } = works;
  works.t += dt;
  for (const k of lifts.keys()) stepLift(k, dt);
  for (const r of robots) {
    drive(r);
    if (r.job) stepJob(r, r.job, dt);
  }
  if (works.queue.length) works.queue = works.queue.filter(p => !start(p));
  return stepDoors(dt, host) || busy || works.queue.length > 0 || robots.some(r => r.job) || lifts.some(o => o.time);
}

/** The pallets that the lamps follow, or null while the garage rests. */
export const asked = (): number[] | null => { const all = [...works.robots.flatMap(r => (r.job ? [r.job.p] : [])), ...works.queue]; return all.length ? all : null; };
const idle = (l = NONE) => [...carOn.keys()].filter(p => (l < 0 || levelOf(p) === l) && !carrier(p) && !works.queue.includes(p) && !works.robots.some(r => r.job?.p === p));
/** A random pallet with a car that no one has asked for, or an empty one when no car is left. */
export const anyCar = () => pick(idle());
// Slow TV: the seconds to the next car.
let calm = 0;
/** Asks for the next car when its time comes. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  if (!on) { calm = 0; return false; }
  // A level with a robot that rests gets the next car.
  const open = [...new Set(works.robots.filter(r => !r.job).map(r => r.l))];
  if (!open.length || works.queue.length || (calm -= dt) > 0) return true;
  fetch(some(idle(open[Math.floor(Math.random() * open.length)])));
  // Most times another car follows soon, so many robots are on their way.
  calm = Math.random() < 0.8 ? 2 + 7 * Math.random() : 25 + 20 * Math.random();
  return true;
}
