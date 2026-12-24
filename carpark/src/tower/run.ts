// The shifts: the tower brings one car or two in one shift, one to each door.
// Two cars of one shift leave together, and two new cars come in together.
import { reduced } from '../../../shared/stim.js';
import { carOn } from '../lot.ts';
import { chosen, DRIVE, haltStreet, idle, k, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { B, BAY, EXITS, F, PALLETS, R } from './dims.ts';
import { park } from './park.ts';
import { apply, gone, plan, schedule, TIME, where } from './tower.ts';
import type { Move, Timed } from './tower.ts';

export const run = {
  // True while the tower moves, its clock, and a count of the shifts.
  busy: false,
  t: 0,
  shift: 0,
  // The taps that wait, two at most.
  queue: [] as number[],
  // The slots at the start of the shift, its moves on the clock, and when each slot is free.
  from: new Int16Array(0),
  moves: [] as Timed[],
  free: new Float64Array(0),
  // The time when the last move ends, and when the doors get their pallets.
  end: 0,
  due: 0,
};
const coming = () => street.doors.some(d => d.phase === 'bring');

// How many slots a move has gone at time t of the shift.
const went = (m: Timed, t = run.t) => (reduced() ? (t >= m.t1 ? m.n : 0) : gone(m, t - m.t0));

// The arms move in the pause between two moves.
const ARM = () => Math.min(0.3, TIME.pause);

/** The rows that lie nearest to each door. */
export const HALVES = EXITS.map((_, d) => Array.from({ length: R / 2 }, (_, i) => d * R / 2 + i));
/** The doors that can take a car now. A pallet can join a shift until the doors start to open. */
export const freeDoors = () => (!coming() || run.t < run.due - Math.max(ARM(), DRIVE.door) ? idle() : []);

/** Asks for the car on pallet p. It joins the shift that runs, when a door is free. Else it waits. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS || carOn[p] < 0 || chosen().includes(p) || run.queue.includes(p)) return;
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
  const last = add(plan(park.grid, p, EXITS[d], shut)), first = !coming();
  // The doors open when every pallet of the shift stands at its exit.
  run.due = Math.max(first ? 0 : run.due, run.t + DRIVE.door, last + Math.max(ARM(), DRIVE.door));
  run.end = Math.max(run.end, run.due);
  if (first) run.shift++;
  serve(d, p, run.shift);
}

/**
 * Moves pallet p to the bay that lies away bays from the exit of door d, while that door changes its car.
 * It stays in the door's own rows. Returns true when the pallet stands or comes there.
 */
export function bringNear(p: number, d: number, away: number): boolean {
  const near = EXITS[d] + away, shut = [...park.grid.slot.keys()].filter(i => i === EXITS[d] || !HALVES[d].includes(Math.floor(i / (B * F))));
  if (where(park.grid, p) === near) return true;
  let moves: Move[];
  // A full corner can have no plan. The car then waits in its own bay.
  try { moves = plan(park.grid, p, near, shut, 1); } catch { return false; }
  run.end = Math.max(run.end, add(moves) + ARM());
  return true;
}

// Puts moves on the clock of the shift, or starts a shift. Returns the time when the last one ends.
function add(moves: Move[]): number {
  if (!run.busy) {
    run.from = park.grid.slot.slice();
    run.free = new Float64Array(park.grid.slot.length);
    run.moves = [];
    // The arms need a moment before the first lift.
    run.t = -ARM();
    run.end = 0;
    run.busy = true;
  }
  // The moves of a second pallet run beside those of the first one, where the slots are free.
  const timed = schedule(park.grid, moves, run.free, Math.max(0, run.t + ARM()));
  run.moves = [...run.moves, ...timed];
  apply(park.grid, moves);
  return timed.reduce((e, m) => Math.max(e, m.t1), run.t);
}

/** Stops every run and clears the queue. A spare car waits outside each door. */
export function halt() {
  haltStreet();
  run.busy = false;
  run.queue = [];
  run.moves = [];
}

// A pallet move carries its car along, up or across.
function carries(m: Timed, age: number) {
  const c = carOn[m.p], way = Math.sign(m.b - m.a), time = m.t1 - m.t0;
  if (c < 0) return;
  const [x, y, z] = m.lift ? [0, way * BAY.H, 0] : Math.abs(m.b - m.a) === m.n ? [way * BAY.L, 0, 0] : [0, 0, -way * BAY.D];
  street.leans.push({ c, age, key: `${x},${y},${z},${m.n}`, time, street: false, pose: t => { const u = went(m, m.t0 + t); return { x: x * u, y: y * u, z: z * u, h: Math.PI }; } });
}

const host: Host = { left: () => (run.busy ? run.due - run.t : 0) };
/**
 * Moves the run on by dt seconds. Returns false when nothing moves.
 * onArrive gets the arriving car before it shows, to make it a new car.
 */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  const busy = stepStreet(dt, host, onArrive);
  while (run.queue.length && freeDoors().length) fetch(run.queue.shift()!);
  if (run.busy) {
    const was = run.t;
    run.t += dt;
    for (const m of run.moves) if (m.t0 >= was && m.t0 < run.t) carries(m, run.t - m.t0 - dt);
    if (run.t >= run.end) run.busy = false;
  }
  return stepDoors(dt, host) || busy;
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
