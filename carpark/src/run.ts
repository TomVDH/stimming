// One fetch: the tower shifts, the door opens, the car drives out over the turntable.
// The next car drives in, turns round, backs into the bay, and the door shuts.
import { reduced } from '../../shared/stim.js';
import { apply, gone, plan, schedule, TIME } from './tower.ts';
import type { Timed } from './tower.ts';
import { ANGLE, FAR, IN, lane, OUT, REACH, TABLE, WAIT } from './lane.ts';
import type { Spot } from './lane.ts';
import { B, EXIT, F, PALLETS, park } from './park.ts';
import { BAY } from './scene/dims.ts';

// Door and drive times in seconds, and the turntable's speed in degrees a second.
export const DRIVE = { door: 2, gate: 1.4, leave: 3.5, enter: 4, back: 5, turn: 25 };

// leave: the car drives onto the turntable. face: the table turns it to the out lane.
// clear: the car drives off, and the empty table turns to the in lane.
// enter: the next car drives onto the table. round: the table turns it round. back: it backs into the bay.
/** A move that a car's body leans in: its name, its length, and the car's place over time. */
export interface Lean { key: string; time: number; street: boolean; pose: (t: number) => { x: number; y: number; z: number; h: number } }
type Phase = 'idle' | 'shift' | 'leave' | 'face' | 'clear' | 'enter' | 'round' | 'back';
export const run = {
  phase: 'idle' as Phase,
  t: 0,
  // The pallet on its way to the exit, and one tap that waits.
  p: -1,
  queue: -1,
  // The slots at the start of the shift, and its moves on the clock.
  from: new Int16Array(0),
  moves: [] as Timed[],
  end: 0,
  // The car at the turntable, or -1.
  drive: -1,
  // The car on the out lane, or -1, and its time there.
  gone: -1,
  goneT: 0,
  // The next car, or -1, and its time on the in lane. It stands at WAIT when the time is up.
  next: PALLETS,
  nextT: Infinity,
  // How far the door and the barrier are open on their clocks, 0 to 1.
  door: 0,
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

/** Asks for the car on pallet p. A tap during a run waits in a queue of one. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS || park.carOn[p] < 0) return;
  if (run.phase === 'idle') start(p);
  else if (p !== run.p) run.queue = p;
}

function start(p: number) {
  run.p = p;
  run.from = park.grid.slot.slice();
  const moves = plan(park.grid, p, EXIT);
  run.moves = schedule(park.grid, moves);
  apply(park.grid, moves);
  // The arms need a moment before the first lift.
  // The door opens when the pallet stands at the exit.
  run.end = run.moves.reduce((e, m) => Math.max(e, m.t1), 0) + Math.max(ARM(), DRIVE.door);
  run.phase = 'shift';
  run.t = -ARM();
}

/** Stops every run and clears the queue. The spare car waits outside. */
export function halt() {
  run.phase = 'idle';
  run.door = run.gate = 0;
  run.p = run.queue = run.drive = run.gone = -1;
  run.next = PALLETS;
  run.nextT = Infinity;
  run.moves = run.leans = [];
}

/** How far the door is open now, 0 to 1. */
export const doorAt = () => k(run.door);

// The door is on its own clock, so it can shut while the next shift starts.
function stepDoor(dt: number): boolean {
  const open = run.phase === 'shift' ? run.t >= run.end - DRIVE.door : run.phase !== 'idle';
  const was = run.door, d = dt / DRIVE.door;
  run.door = Math.min(1, Math.max(0, was + (open ? d : -d)));
  return run.door !== was;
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
const goneSpot = (t: number) => lane(OUT, rolled(t));
const nextSpot = (t: number) => lane(IN, WAIT + rolled(Math.max(0, COMES - t)));
const leaveSpot = (t: number): Spot => ({ x: TABLE.x + REACH * (1 - k(t / DRIVE.leave)), z: TABLE.z, h: Math.PI });
const enterSpot = (t: number) => lane(IN, WAIT * (1 - k(t / DRIVE.enter)));
const backSpot = (t: number): Spot => ({ x: TABLE.x + REACH * k(t / DRIVE.back), z: TABLE.z, h: Math.PI });
const drives = (c: number, key: string, time: number, spot: (t: number) => Spot) => {
  run.leans.push({ c, age: 0, key, time, street: true, pose: t => ({ ...spot(t), y: 0 }) });
};
// A pallet move carries its car along, up or across.
function carries(m: Timed, age: number) {
  const c = park.carOn[m.p], way = Math.sign(m.b - m.a), time = m.t1 - m.t0;
  if (c < 0) return;
  const [x, y, z] = m.lift ? [0, way * BAY.H, 0] : Math.abs(m.b - m.a) === m.n ? [way * BAY.L, 0, 0] : [0, 0, -way * BAY.D];
  run.leans.push({ c, age, key: `${x},${y},${z},${m.n}`, time, street: false, pose: t => { const u = went(m, m.t0 + t); return { x: x * u, y: y * u, z: z * u, h: Math.PI }; } });
}

// Moves the two street cars on. Returns true while one drives.
function stepStreet(dt: number, onArrive: (c: number) => void): boolean {
  let busy = false;
  if (run.gone >= 0) {
    run.goneT += dt;
    busy = true;
    // Out of sight, the car that left becomes the next car.
    if (run.goneT >= GOES && run.next < 0) {
      onArrive(run.gone);
      run.next = run.gone;
      run.nextT = 0;
      drives(run.next, 'next', COMES, nextSpot);
      run.gone = -1;
    }
  }
  if (run.next >= 0 && run.nextT < COMES) { run.nextT += dt; busy = true; }
  return busy;
}

// The empty table faces the in lane, the leaving car is off it, and the next car stands at the barrier.
const ready = () => run.phase === 'clear' && run.t >= turnTime(2 * ANGLE) && rolled(run.goneT) >= CLEAR && run.next >= 0 && run.nextT >= COMES;
/** How far the barrier is up now, 0 to 1. */
export const gateAt = () => k(run.gate);
// The barrier opens for one car and shuts behind it.
function stepGate(dt: number): boolean {
  const was = run.gate, d = dt / DRIVE.gate;
  run.gate = Math.min(1, Math.max(0, was + (ready() || run.phase === 'enter' ? d : -d)));
  return run.gate !== was;
}

/**
 * Moves the run on by dt seconds. Returns false when nothing moves.
 * onArrive gets the arriving car before it shows, to make it a new car.
 */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  const door = stepDoor(dt), gate = stepGate(dt), street = stepStreet(dt, onArrive) || gate;
  if (run.phase === 'idle') {
    if (run.queue < 0) return door || street;
    const q = run.queue;
    run.queue = -1;
    fetch(q);
    if (run.phase === 'idle') return door || street;
  }
  const was = run.t;
  run.t += dt;
  if (run.phase === 'shift') for (const m of run.moves) if (m.t0 >= was && m.t0 < run.t) carries(m, run.t - m.t0 - dt);
  if (run.phase === 'shift' && run.t >= run.end) {
    // The car leaves its pallet for the street.
    run.drive = park.carOn[run.p];
    park.carOn[run.p] = -1;
    to('leave');
    drives(run.drive, 'leave', DRIVE.leave, leaveSpot);
  } else if (run.phase === 'leave' && run.t >= DRIVE.leave) to('face');
  else if (run.phase === 'face' && run.t >= turnTime(ANGLE)) {
    run.gone = run.drive;
    run.goneT = 0;
    run.drive = -1;
    to('clear');
    drives(run.gone, 'gone', GOES, goneSpot);
  } else if (ready() && run.gate >= 1) {
    run.drive = run.next;
    run.next = -1;
    to('enter');
    drives(run.drive, 'enter', DRIVE.enter, enterSpot);
  } else if (run.phase === 'enter' && run.t >= DRIVE.enter) to('round');
  else if (run.phase === 'round' && run.t >= turnTime(Math.PI - ANGLE)) {
    to('back');
    drives(run.drive, 'back', DRIVE.back, backSpot);
  }
  else if (run.phase === 'back' && run.t >= DRIVE.back) {
    park.carOn[run.p] = run.drive;
    run.drive = -1;
    run.p = -1;
    run.phase = 'idle';
  }
  return true;
}
const to = (ph: Phase) => { run.phase = ph; run.t = 0; };

/** The turntable's angle. Its tracks lie along the bay at 0 and at half a turn. */
export function tableAt(): number {
  const u = (a: number) => k(run.t / turnTime(a));
  switch (run.phase) {
    case 'face': return -ANGLE * u(ANGLE);
    case 'clear': return -ANGLE + 2 * ANGLE * u(2 * ANGLE);
    case 'enter': return ANGLE;
    case 'round': return ANGLE + (Math.PI - ANGLE) * u(Math.PI - ANGLE);
    default: return 0;
  }
}

/** The place of the car at the turntable. */
export function driveAt(): Spot {
  const { x, z } = TABLE;
  switch (run.phase) {
    case 'leave': return leaveSpot(run.t);
    case 'back': return backSpot(run.t);
    case 'enter': return enterSpot(run.t);
    case 'face': return { x, z, h: Math.PI + tableAt() };
    default: return { x, z, h: tableAt() };
  }
}
/** How far the lamps of the car at the turntable are on, 0 to 1. */
export function lampsAt(): number {
  if (run.phase === 'leave') return Math.min(1, run.t / 0.4);
  return run.phase === 'back' ? Math.min(1, Math.max(0, (DRIVE.back - run.t) / 0.5)) : 1;
}
/** The place of the car on the out lane, or null when no car shows there. */
export function goneAt(): Spot | null {
  // Reduced motion shows no drive on the street.
  if (run.gone < 0 || run.goneT >= GOES || reduced()) return null;
  return goneSpot(run.goneT);
}
/** The place of the next car on the in lane, or null when no car shows there. */
export function nextAt(): Spot | null {
  if (run.next < 0 || (reduced() && run.nextT < COMES)) return null;
  return nextSpot(run.nextT);
}

/** Writes how far each pallet's lift arms are out, 0 to 1, into out. */
export function reach(out: Float32Array) {
  out.fill(0);
  if (run.phase !== 'shift') return;
  const a = Math.max(ARM(), 1e-3);
  // Two lifts in a row add up to 1, so the arms stay out between them.
  for (const m of run.moves) if (m.lift) out[m.p] += k((run.t - m.t0 + a) / a) - k((run.t - m.t1) / a);
}

/** Writes how far each lift has climbed in this shift, in floors, into out: bay b in row r at r * B + b. */
export function climb(out: Float32Array) {
  out.fill(0);
  if (run.phase !== 'shift') return;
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
  const slot = run.phase === 'shift' ? run.from : park.grid.slot;
  for (let i = 0; i < slot.length; i++) {
    const p = slot[i];
    if (p < 0) continue;
    put(out, p, i, i, 0);
  }
  if (run.phase !== 'shift') return;
  for (const m of run.moves) {
    if (run.t < m.t0) continue;
    put(out, m.p, m.a, m.b, went(m) / m.n);
  }
}
