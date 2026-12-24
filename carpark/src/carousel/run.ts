// The Carousel at work: one lift, three levels of rings, a way out on the left and a way in on the right.
// While the lift is busy, the rings of the next car already line up, if it stands on another level.
import { reduced } from '../../../shared/stim.js';
import { alone, carOn, fillLot, lineUp, paceOf, pick, some } from '../lot.ts';
import { haltStreet, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { AWAY, CELLS, EACH, faceOf, LEVELS, levelY, MID, PALLETS } from './dims.ts';
import { angleOf, cellOf, FULL, lineFor, NONE, PACE, rideTime, ringTime, share, short, slideTime, turnsTo } from './rings.ts';

// A ring: its angle, and the turn on the clock.
interface Ring { a: number; from: number; by: number; t: number; time: number }
// line: the rings and the lift go to the car. take: the pallet goes to the lift. up: the lift goes to the street.
// change: the car changes. down: the lift goes back. put: the pallet goes into its cell.
interface Job { p: number; to: number; stage: 'line' | 'take' | 'up' | 'change' | 'down' | 'put'; t: number; time: number; rest: number; next: boolean }
interface Lift { y: number; a: number; from: { y: number; a: number }; up: number; round: number; t: number; time: number }
interface Works { rings: Ring[][]; lift: Lift; job: Job | null; ahead: { p: number; to: number } | null; queue: number[] }
const HOME = AWAY;
const fresh = (seed: number): Works => ({
  rings: Array.from({ length: LEVELS }, (_, l) => CELLS.map((_, i) => ({ a: ((seed * 0.37 + l * 1.9 + i * 2.6) % 1) * FULL, from: 0, by: 0, t: 0, time: 0 }))),
  lift: { y: 0, a: HOME, from: { y: 0, a: HOME }, up: 0, round: 0, t: 0, time: 0 }, job: null, ahead: null, queue: [],
});
export let works = fresh(1);
/** A new garage from a seed, with both doors shut. share: how many of the pallets have a car, 0 to 1. */
export function fill(seed: number, share = 1) {
  fillLot(share, seed);
  haltStreet();
  works = fresh(Math.abs(Math.round(seed)) + 1);
}

/** Asks for the car on pallet p, or for an empty pallet p for the next car. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS || works.job?.p === p || works.queue.includes(p)) return;
  works.queue = lineUp(works.queue, p);
}

const still = (l: number) => works.rings[l].every(r => !r.time);
// The heaviest load on a ring sets its speed. The pallet on the lift does not count.
const paceRing = (l: number, i: number) => {
  let v = Infinity;
  for (let p = l * EACH; p < (l + 1) * EACH; p++) if (cellOf(p).i === i && !(works.job?.p === p && works.job.stage !== 'line')) v = Math.min(v, paceOf(p));
  return v;
};
// Turns the rings of pallet p's level into line. Returns the angle of that line.
function align(p: number): number {
  const { l, i, k } = cellOf(p), rings = works.rings[l], at = rings.map(r => r.a), paces = rings.map((_, j) => paceRing(l, j));
  const to = lineFor(i, k, at, paces, works.lift.a);
  for (const [j, by] of turnsTo(to, i, k, at).entries()) {
    const time = ringTime(j, by, paces[j]);
    if (!time) continue;
    Object.assign(rings[j], { from: at[j], by, t: 0, time });
    carries(l, j, by, time);
  }
  return to;
}
const ringShare = (i: number, by: number, t: number, time: number) => share(Math.abs(by) * MID[i], PACE.ring, PACE.swing, t, time);
// The cars on a ring lean as it swings them round.
function carries(l: number, i: number, by: number, time: number) {
  const pose = (t: number) => { const a = by * ringShare(i, by, t, time); return { x: MID[i] * Math.sin(a), y: 0, z: MID[i] * Math.cos(a), h: faceOf(a) }; };
  for (let p = l * EACH; p < (l + 1) * EACH; p++) if (cellOf(p).i === i && carOn[p] >= 0 && p !== works.job?.p) street.leans.push({ c: carOn[p], age: 0, key: `ring${i},${by.toFixed(3)}`, time, street: false, pose });
}
function ride(y: number, a: number, p: number) {
  const { lift } = works, up = y - lift.y, round = short(a - lift.a), time = rideTime(up, round, paceOf(p));
  Object.assign(lift, { from: { y: lift.y, a: lift.a }, up, round, t: 0, time });
  if (p >= 0 && carOn[p] >= 0 && time) street.leans.push({ c: carOn[p], age: 0, key: `ride${up.toFixed(1)},${round.toFixed(3)}`, time, street: false,
    pose: t => { const s = rideShare(up, round, t, time); return { x: 0, y: up * s.up, z: 0, h: round * s.round }; } });
}
// The lift rises and turns together. The shorter one takes as long as the longer one.
const rideShare = (up: number, round: number, t: number, time: number) => ({ up: share(Math.abs(up), PACE.lift, PACE.pull, t, time), round: share(Math.abs(round) * 180 / Math.PI, PACE.turn, PACE.twist, t, time) });
const slideShare = (i: number, t: number, time: number) => share(MID[i], PACE.slide, PACE.push, t, time);
function slide(job: Job, stage: 'take' | 'put') {
  const { i } = cellOf(job.p), time = slideTime(i, paceOf(job.p)), way = stage === 'take' ? -1 : 1;
  Object.assign(job, { stage, t: 0, time, rest: PACE.pause });
  if (carOn[job.p] >= 0) street.leans.push({ c: carOn[job.p], age: 0, key: `slide${i},${way}`, time, street: false, pose: t => ({ x: way * MID[i] * slideShare(i, t, time), y: 0, z: 0, h: 0 }) });
}

/** The place of pallet p: from the middle, its angle and its height. */
export function placeOf(p: number): { r: number; a: number; y: number } {
  const { l, i, k } = cellOf(p), { job, lift } = works;
  if (job?.p === p && job.stage !== 'line') {
    const { stage, to, t, time } = job;
    if (stage === 'take' || stage === 'put') { const u = reduced() ? +(t >= time) : slideShare(i, t, time); return { r: MID[i] * (stage === 'take' ? 1 - u : u), a: to, y: levelY(l) }; }
    return { r: 0, a: lift.a, y: lift.y };
  }
  return { r: MID[i], a: angleOf(i, k, works.rings[l][i].a), y: levelY(l) };
}
/** The pallets that the lamps follow, or null while the garage rests. */
export const asked = (): number[] | null => (works.job || works.queue.length ? [...(works.job ? [works.job.p] : []), ...works.queue] : null);

function start() {
  const p = works.queue.shift()!, { l } = cellOf(p), to = works.ahead?.p === p ? works.ahead.to : align(p);
  works.ahead = null;
  works.job = { p, to, stage: 'line', t: 0, time: 0, rest: PACE.pause, next: !alone.has(p) };
  ride(levelY(l), to, NONE);
  serve(carOn[p] < 0 ? 1 : 0, p, 0);
}
const shut = () => street.doors.every(d => d.phase === 'idle' && d.open === 0);
function stepJob(job: Job, dt: number) {
  const { l } = cellOf(job.p), { lift } = works, rests = () => (job.rest -= dt) > 0;
  switch (job.stage) {
    case 'line': if (!lift.time && still(l) && !rests()) slide(job, 'take'); return;
    case 'take':
      job.t = Math.min(job.time, job.t + dt);
      if (job.t < job.time || rests()) return;
      job.stage = 'up';
      return ride(0, AWAY, job.p);
    case 'up': if (!lift.time) job.stage = 'change'; return;
    case 'change':
      // The doors shut before the lift goes down.
      if (!job.next || !shut()) return;
      Object.assign(job, { stage: 'down', rest: PACE.pause });
      return ride(levelY(l), job.to, job.p);
    case 'down': if (!lift.time && !rests()) slide(job, 'put'); return;
    case 'put':
      job.t = Math.min(job.time, job.t + dt);
      if (job.t >= job.time && !rests()) works.job = null;
  }
}
const host: Host = {
  left() {
    const { job, lift } = works;
    if (!job) return 99;
    const { l, i } = cellOf(job.p), { stage } = job, pace = paceOf(job.p), up = rideTime(-levelY(l), short(AWAY - job.to), pace);
    if (stage === 'line') return Math.max(lift.time - lift.t, ...works.rings[l].map(r => r.time - r.t)) + job.rest + slideTime(i, pace) + PACE.pause + up;
    if (stage === 'take') return job.time - job.t + job.rest + up;
    return stage === 'up' ? Math.max(0, lift.time - lift.t) : 0;
  },
  // The pallet is empty, so the next car can come in from the other side.
  emptied() { const job = works.job!; if (job.next) { job.next = false; serve(1, job.p, 0); } else job.next = true; },
  stored() { works.job!.next = true; },
};

/** Moves the garage and the streets on by dt seconds. Returns false when nothing moves. */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  const busy = stepStreet(dt, host, onArrive), { lift, rings, queue } = works;
  let turns = false;
  for (const r of rings.flat()) if (r.time) {
    turns = true;
    r.t += dt;
    const i = rings.find(own => own.includes(r))!.indexOf(r);
    if (r.t >= r.time) Object.assign(r, { a: (r.from + r.by + FULL) % FULL, time: 0, t: 0 });
    else if (!reduced()) r.a = r.from + r.by * ringShare(i, r.by, r.t, r.time);
  }
  if (lift.time) {
    lift.t += dt;
    const { from, up, round } = lift, s = rideShare(up, round, lift.t, lift.time);
    if (lift.t >= lift.time) Object.assign(lift, { y: from.y + up, a: (from.a + round + FULL) % FULL, time: 0, t: 0 });
    else if (!reduced()) Object.assign(lift, { y: from.y + up * s.up, a: from.a + round * s.round });
  }
  if (works.job) stepJob(works.job, dt);
  if (works.ahead && works.ahead.p !== queue[0]) works.ahead = null;
  if (works.job && queue.length && !works.ahead) {
    // The level of the car on the lift keeps its line, for the way back.
    const { l } = cellOf(queue[0]);
    if (l !== cellOf(works.job.p).l && still(l)) works.ahead = { p: queue[0], to: align(queue[0]) };
  }
  if (!works.job && queue.length && (works.ahead?.p === queue[0] || still(cellOf(queue[0]).l))) start();
  return stepDoors(dt, host) || busy || turns || lift.time > 0 || !!works.job || works.queue.length > 0;
}

const idle = () => [...carOn.keys()].filter(p => p !== works.job?.p && !works.queue.includes(p));
/** A random pallet with a car that no one has asked for, or an empty one when no car is left. */
export const anyCar = () => pick(idle());
// Slow TV: the seconds to the next car.
let calm = 0;
/** Asks for the next car when its time comes. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  if (!on) { calm = 0; return false; }
  if (works.queue.length || (calm -= dt) > 0) return true;
  fetch(some(idle()));
  // Often the next car is asked while the lift still works, so two levels turn at one time.
  calm = Math.random() < 0.7 ? 6 + 14 * Math.random() : 40 + 30 * Math.random();
  return true;
}
