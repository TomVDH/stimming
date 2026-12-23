// The fetches: the tower brings one car or two in one shift, one to each door.
// Two cars of one shift leave together, and two new cars come in together.
// At a door, the car drives out over the turntable, and the next car turns round and backs in.
import { reduced } from '../../shared/stim.js';
import { apply, gone, plan, schedule, TIME, where } from './tower.ts';
import type { Timed } from './tower.ts';
import { ANGLE, DOORS, FAR, IN, lane, OUT, REACH, WAIT } from './lane.ts';
import type { Spot } from './lane.ts';
import { B, EXITS, F, PALLETS, park, R } from './park.ts';
import { BAY } from './scene/dims.ts';

// Door and drive times in seconds, and the turntable's speed in degrees a second.
export const DRIVE = { door: 2, gate: 2.2, leave: 3.5, enter: 5, back: 5, turn: 25 };

/** A move that a car's body leans in: its name, its length, and the car's place over time. */
export interface Lean { key: string; time: number; street: boolean; pose: (t: number) => { x: number; y: number; z: number; h: number } }
// shift: the tower brings the pallet. leave: the car drives onto the turntable. face: the table turns it to the out lane.
// clear: the car drives off, and the empty table turns to the in lane.
// enter: the next car drives onto the table. round: the table turns it round. back: it backs into the bay.
type Phase = 'idle' | 'shift' | 'leave' | 'face' | 'clear' | 'enter' | 'round' | 'back';
interface Door {
  phase: Phase;
  t: number;
  // The pallet that this door serves, or -1.
  p: number;
  // The car at the turntable, or -1.
  drive: number;
  // The car on the out lane, or -1, and its time there.
  gone: number;
  goneT: number;
  // The next car, or -1, and its time on the in lane. It stands at WAIT when the time is up.
  next: number;
  nextT: number;
  // The shift that this fetch belongs to. Doors of one shift keep in step.
  shift: number;
  // How far the door is open on its clock, 0 to 1.
  open: number;
}
const fresh = (_: number, d: number): Door => ({ phase: 'idle', t: 0, p: -1, drive: -1, gone: -1, goneT: 0, next: PALLETS + d, nextT: Infinity, shift: 0, open: 0 });
export const run = {
  doors: EXITS.map(fresh),
  // True while the tower shifts, its clock, and a count of the shifts.
  busy: false,
  t: 0,
  shift: 0,
  // The taps that wait, two at most.
  queue: [] as number[],
  // The slots at the start of the shift, its moves on the clock, and when each slot is free.
  from: new Int16Array(0),
  moves: [] as Timed[],
  free: new Float64Array(0),
  end: 0,
  // How far the barrier is up on its clock, 0 to 1.
  gate: 0,
  // The moves that began since the last frame: car c, age seconds ago. loop.ts plays them.
  leans: [] as (Lean & { c: number; age: number })[],
};

const ease = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
// Reduced motion shows each move at its end, with no travel.
const k = (u: number) => (reduced() ? (u >= 1 ? 1 : 0) : ease(u));

// How many slots a move has gone at time t of the shift.
const went = (m: Timed, t = run.t) => (reduced() ? (t >= m.t1 ? m.n : 0) : gone(m, t - m.t0));

// The arms move in the pause between two moves.
const ARM = () => Math.min(0.3, TIME.pause);

/** The pallets that a door serves now. */
export const chosen = () => run.doors.filter(d => d.p >= 0).map(d => d.p);
/** The rows that lie nearest to each door. */
export const HALVES = EXITS.map((_, d) => Array.from({ length: R / 2 }, (_, i) => d * R / 2 + i));
const idle = () => [...EXITS.keys()].filter(d => run.doors[d].phase === 'idle');
/** The doors that can take a car now. A pallet can join a shift until the doors start to open. */
export const freeDoors = () => (!run.busy || run.t < run.end - Math.max(ARM(), DRIVE.door) ? idle() : []);

/** Asks for the car on pallet p. It joins the shift that runs, when a door is free. Else it waits. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS || park.carOn[p] < 0 || chosen().includes(p) || run.queue.includes(p)) return;
  if (freeDoors().length) start(p);
  // The last tap counts.
  else run.queue = [...run.queue.slice(run.queue.length > 1 ? 1 : 0), p];
}

function start(p: number) {
  const row = (i: number) => Math.floor(i / (B * F)), at = row(where(park.grid, p)), doors = idle();
  // The nearest free door in depth takes the car.
  const d = doors.reduce((a, b) => (Math.abs(row(EXITS[b]) - at) < Math.abs(row(EXITS[a]) - at) ? b : a));
  // A pallet at a busy door stays where it is.
  // A car in its own door's rows stays there, so two cars come down side by side.
  const shut = HALVES[d].includes(at) ? [...park.grid.slot.keys()].filter(i => !HALVES[d].includes(row(i))) : EXITS.filter((_, i) => !doors.includes(i));
  const moves = plan(park.grid, p, EXITS[d], shut);
  if (!run.busy) {
    run.from = park.grid.slot.slice();
    run.free = new Float64Array(park.grid.slot.length);
    run.moves = [];
    // The arms need a moment before the first lift.
    run.t = -ARM();
    run.end = 0;
    run.busy = true;
    run.shift++;
  }
  // The moves of a second pallet run beside those of the first one, where the slots are free.
  const timed = schedule(park.grid, moves, run.free, Math.max(0, run.t + ARM()));
  run.moves = [...run.moves, ...timed];
  apply(park.grid, moves);
  // The doors open when every pallet of the shift stands at its exit.
  run.end = timed.reduce((e, m) => Math.max(e, m.t1 + Math.max(ARM(), DRIVE.door)), Math.max(run.end, run.t + DRIVE.door));
  Object.assign(run.doors[d], { phase: 'shift', p, shift: run.shift });
}

/** Stops every run and clears the queue. A spare car waits outside each door. */
export function halt() {
  run.doors = EXITS.map(fresh);
  run.busy = false;
  run.gate = 0;
  run.queue = [];
  run.moves = run.leans = [];
}

/** How far door d is open now, 0 to 1. */
export const doorAt = (d: number) => k(run.doors[d].open);
// Each door is on its own clock, so it can shut while the next shift starts.
function stepDoor(d: Door, dt: number): boolean {
  const open = d.phase === 'shift' ? run.t >= run.end - DRIVE.door : d.phase !== 'idle';
  const was = d.open, by = dt / DRIVE.door;
  d.open = Math.min(1, Math.max(0, was + (open ? by : -by)));
  return d.open !== was;
}

// A car on the street: it speeds up at PULL to TOP, in metres and seconds.
const PULL = 1.5, TOP = 7, RAMP = TOP / PULL;
const rolled = (t: number) => (t < RAMP ? PULL * t * t / 2 : TOP * (t - RAMP / 2));
// The time that s metres take from a stand, for s past the ramp.
const timeFor = (s: number) => s / TOP + RAMP / 2;
// The next car comes in as a leaving car played backwards.
const COMES = timeFor(FAR - WAIT), GOES = timeFor(FAR);
// The tail of a leaving car is off the table here.
const CLEAR = 6;

// The time of a table turn, with a little more for the soft start and stop.
const turnTime = (a: number) => a * 180 / Math.PI / DRIVE.turn + 0.6;

// The street moves. Each place is a function of the time since the move began.
const goneSpot = (d: number, t: number) => lane(d, OUT, rolled(t));
const nextSpot = (d: number, t: number) => lane(d, IN, WAIT + rolled(Math.max(0, COMES - t)));
const leaveSpot = (d: number, t: number): Spot => ({ x: DOORS[d].x + REACH * (1 - k(t / DRIVE.leave)), z: DOORS[d].z, h: Math.PI });
const enterSpot = (d: number, t: number) => lane(d, IN, WAIT * (1 - k(t / DRIVE.enter)));
const backSpot = (d: number, t: number): Spot => ({ x: DOORS[d].x + REACH * k(t / DRIVE.back), z: DOORS[d].z, h: Math.PI });
const drives = (c: number, key: string, door: number, time: number, spot: (t: number) => Spot) => {
  run.leans.push({ c, age: 0, key: key + door, time, street: true, pose: t => ({ ...spot(t), y: 0 }) });
};
// A pallet move carries its car along, up or across.
function carries(m: Timed, age: number) {
  const c = park.carOn[m.p], way = Math.sign(m.b - m.a), time = m.t1 - m.t0;
  if (c < 0) return;
  const [x, y, z] = m.lift ? [0, way * BAY.H, 0] : Math.abs(m.b - m.a) === m.n ? [way * BAY.L, 0, 0] : [0, 0, -way * BAY.D];
  run.leans.push({ c, age, key: `${x},${y},${z},${m.n}`, time, street: false, pose: t => { const u = went(m, m.t0 + t); return { x: x * u, y: y * u, z: z * u, h: Math.PI }; } });
}

// Moves the cars on the lanes on. Returns true while one drives.
function stepStreet(dt: number, onArrive: (c: number) => void): boolean {
  let busy = false;
  for (const [i, d] of run.doors.entries()) {
    if (d.gone >= 0) {
      d.goneT += dt;
      busy = true;
      // Out of sight, the car that left becomes the next car.
      if (d.goneT >= GOES && d.next < 0) {
        onArrive(d.gone);
        d.next = d.gone;
        d.nextT = 0;
        d.gone = -1;
        drives(d.next, 'next', i, COMES, t => nextSpot(i, t));
      }
    }
    if (d.next >= 0 && d.nextT < COMES) { d.nextT += dt; busy = true; }
  }
  return busy;
}

// The empty table faces the in lane, the car that left is off it, and the next car stands at the barrier.
const clear = (d: Door) => d.phase === 'clear' && d.t >= turnTime(2 * ANGLE) && rolled(d.goneT) >= CLEAR && d.next >= 0 && d.nextT >= COMES;
// Doors of one shift wait for each other.
const ready = (d: Door) => clear(d) && run.doors.every(o => o.phase === 'idle' || o.shift !== d.shift || clear(o));
/** True while door d's next car may drive in. */
export const goAt = (d: number) => run.doors[d].phase === 'enter' || ready(run.doors[d]);
/** How far the barrier is up now, 0 to 1. */
export const gateAt = () => k(run.gate);
// One barrier spans both in lanes. It opens for one car or two, and shuts behind them.
function stepGate(dt: number): boolean {
  const was = run.gate, by = dt / DRIVE.gate;
  run.gate = Math.min(1, Math.max(0, was + ([...run.doors.keys()].some(goAt) ? by : -by)));
  return run.gate !== was;
}

// Moves door i on by dt seconds. go: its car may drive in.
function stepFetch(i: number, dt: number, go: boolean) {
  const d = run.doors[i];
  if (d.phase === 'idle') return;
  d.t += dt;
  const to = (phase: Phase) => { d.phase = phase; d.t = 0; };
  switch (d.phase) {
    case 'shift':
      if (run.busy) return;
      // The car leaves its pallet for the street.
      d.drive = park.carOn[d.p];
      park.carOn[d.p] = -1;
      to('leave');
      return drives(d.drive, 'leave', i, DRIVE.leave, t => leaveSpot(i, t));
    case 'leave':
      if (d.t >= DRIVE.leave) to('face');
      return;
    case 'face':
      if (d.t < turnTime(ANGLE) || d.gone >= 0) return;
      d.gone = d.drive;
      d.goneT = 0;
      d.drive = -1;
      to('clear');
      return drives(d.gone, 'gone', i, GOES, t => goneSpot(i, t));
    case 'clear':
      if (!go) return;
      d.drive = d.next;
      d.next = -1;
      to('enter');
      return drives(d.drive, 'enter', i, DRIVE.enter, t => enterSpot(i, t));
    case 'enter':
      if (d.t >= DRIVE.enter) to('round');
      return;
    case 'round':
      if (d.t < turnTime(Math.PI - ANGLE)) return;
      to('back');
      return drives(d.drive, 'back', i, DRIVE.back, t => backSpot(i, t));
    case 'back':
      if (d.t < DRIVE.back) return;
      park.carOn[d.p] = d.drive;
      d.drive = d.p = -1;
      d.phase = 'idle';
  }
}

/**
 * Moves the run on by dt seconds. Returns false when nothing moves.
 * onArrive gets the arriving car before it shows, to make it a new car.
 */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  let busy = false;
  for (const d of run.doors) if (stepDoor(d, dt)) busy = true;
  if (stepGate(dt)) busy = true;
  if (stepStreet(dt, onArrive)) busy = true;
  while (run.queue.length && freeDoors().length) fetch(run.queue.shift()!);
  if (run.busy) {
    const was = run.t;
    run.t += dt;
    for (const m of run.moves) if (m.t0 >= was && m.t0 < run.t) carries(m, run.t - m.t0 - dt);
    if (run.t >= run.end) run.busy = false;
  }
  // Every door gets its word before one of them moves on.
  const go = run.doors.map(d => run.gate >= 1 && ready(d));
  for (const [i, d] of run.doors.entries()) if (d.phase !== 'idle') { stepFetch(i, dt, go[i]); busy = true; }
  return busy;
}

/** The angle of door d's turntable. Its tracks lie along the bay at 0 and at half a turn. */
export function tableAt(d: number): number {
  const { phase, t } = run.doors[d], { way } = DOORS[d], u = (a: number) => k(t / turnTime(a));
  switch (phase) {
    case 'face': return way * -ANGLE * u(ANGLE);
    case 'clear': return way * (-ANGLE + 2 * ANGLE * u(2 * ANGLE));
    case 'enter': return way * ANGLE;
    case 'round': return way * (ANGLE + (Math.PI - ANGLE) * u(Math.PI - ANGLE));
    default: return 0;
  }
}

/** The place of the car at door d's turntable. */
export function driveAt(d: number): Spot {
  const { x, z } = DOORS[d], { phase, t } = run.doors[d];
  switch (phase) {
    case 'leave': return leaveSpot(d, t);
    case 'back': return backSpot(d, t);
    case 'enter': return enterSpot(d, t);
    case 'face': return { x, z, h: Math.PI + tableAt(d) };
    default: return { x, z, h: tableAt(d) };
  }
}
/** How far the lamps of the car at door d's turntable are on, 0 to 1. */
export function lampsAt(d: number): number {
  const { phase, t } = run.doors[d];
  if (phase === 'leave') return Math.min(1, t / 0.4);
  return phase === 'back' ? Math.min(1, Math.max(0, (DRIVE.back - t) / 0.5)) : 1;
}
/** The place of the car on door d's out lane, or null when no car shows there. */
export function goneAt(d: number): Spot | null {
  const { gone, goneT } = run.doors[d];
  // Reduced motion shows no drive on the street.
  if (gone < 0 || goneT >= GOES || reduced()) return null;
  return goneSpot(d, goneT);
}
/** The place of the next car on door d's in lane, or null when no car shows there. */
export function nextAt(d: number): Spot | null {
  const { next, nextT } = run.doors[d];
  if (next < 0 || (reduced() && nextT < COMES)) return null;
  return nextSpot(d, nextT);
}

/** Writes how far each pallet's lift arms are out, 0 to 1, into out. */
export function reach(out: Float32Array) {
  out.fill(0);
  if (!run.busy) return;
  const a = Math.max(ARM(), 1e-3);
  // Two lifts in a row add up to 1, so the arms stay out between them.
  for (const m of run.moves) if (m.lift) out[m.p] += k((run.t - m.t0 + a) / a) - k((run.t - m.t1) / a);
}

/** Writes how far each lift has climbed in this shift, in floors, into out: bay b in row r at r * B + b. */
export function climb(out: Float32Array) {
  out.fill(0);
  if (!run.busy) return;
  for (const m of run.moves) if (m.lift && run.t >= m.t0) out[((m.a / (B * F)) | 0) * B + m.a % B] += Math.sign(m.b - m.a) * went(m);
}

// Pallet p stands the share u of the way from slot a to slot b.
function put(out: Float32Array, p: number, a: number, b: number, u: number) {
  const mix = (v: number, w: number) => v + (w - v) * u;
  out[3 * p] = mix(a % B, b % B);
  out[3 * p + 1] = mix(((a / B) | 0) % F, ((b / B) | 0) % F);
  out[3 * p + 2] = mix((a / (B * F)) | 0, (b / (B * F)) | 0);
}

/**
 * Writes each pallet's slot position as a fraction of slots into out: x, y, then the row.
 * Pallets that wait for a move stand in their start slot.
 */
export function layout(out: Float32Array) {
  const slot = run.busy ? run.from : park.grid.slot;
  for (let i = 0; i < slot.length; i++) {
    const p = slot[i];
    if (p < 0) continue;
    put(out, p, i, i, 0);
  }
  if (!run.busy) return;
  for (const m of run.moves) {
    if (run.t < m.t0) continue;
    put(out, m.p, m.a, m.b, went(m) / m.n);
  }
}
