// The runs: each row brings its own cars, so four can leave and four can come in at one time.
// A car leaves at the row's left end. The next car drives onto the empty pallet at the right end.
import { reduced } from '../../../shared/stim.js';
import { alone, carOn, paceOf } from '../lot.ts';
import { chosen, DRIVE, haltStreet, inTime, k, offTime, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { B, BAY, ENTRY, EXIT, F, PALLETS, R } from './dims.ts';
import { rows, slot } from './park.ts';
import { apply, gone, plan, schedule, TIME } from './tower.ts';
import type { Move, Timed } from './tower.ts';

// Door r is the way out of row r, and door R + r is its way in.
const out = (r: number) => street.doors[r], into = (r: number) => street.doors[R + r];

export const run = {
  // The tower's clock. It stands still at rest.
  t: 0,
  // The taps that wait, two a row at most.
  queue: [] as number[],
  // The slot that each pallet left last, or stands in.
  stand: new Int16Array(PALLETS),
  // The moves that still run or wait, and when each slot is free.
  moves: [] as Timed[],
  free: new Float64Array(B * F * R),
  // When the pallet of each door stands there.
  due: new Float64Array(2 * R),
  // When the empty pallet stands at each way in, or Infinity for none, and the cars that still come in there.
  ready: new Float64Array(R),
  owed: new Int16Array(R),
  // The empty pallets of each row that a tap chose for its next cars.
  want: Array.from({ length: R }, () => [] as number[]),
};
const frees = Array.from({ length: R }, (_, r) => run.free.subarray(r * B * F, (r + 1) * B * F));

// The arms move in the pause between two moves.
const ARM = () => Math.min(0.3, TIME.pause);
const bare = (p: number) => carOn[p] < 0;
// How many slots a move has gone now.
// With reduced motion a pallet steps from slot to slot, so it leaves each slot in time for the next pallet.
const went = (m: Timed, t = run.t) => (reduced() ? Math.floor(gone(m, t - m.t0) + 1e-6) : gone(m, t - m.t0));

/** The row that holds pallet p, or -1. */
export const rowOf = (p: number) => rows.findIndex(g => g.slot.includes(p));
/** The rows that can bring a car now. */
export const freeRows = () => rows.map((_, r) => r).filter(r => out(r).phase === 'idle' && settled(r) && !run.queue.some(p => rowOf(p) === r));
/** True while a pallet moves or waits for its move. */
export const moving = () => run.moves.length > 0;

/** Asks for the car on pallet p. It waits while its row brings another one. An empty pallet p lets the next car into its row. */
export function fetch(p: number) {
  if (p < 0 || p >= PALLETS) return;
  if (bare(p)) return want(p);
  if (chosen().includes(p) || run.queue.includes(p)) return;
  const r = rowOf(p), own = run.queue.filter(q => rowOf(q) === r);
  if (!own.length && out(r).phase === 'idle' && settled(r)) return start(r, p);
  // The last tap counts. A pallet that drops out leaves with a new car again.
  if (own.length > 1) alone.delete(run.queue.splice(run.queue.indexOf(own[0]), 1)[0]);
  run.queue.push(p);
}
function start(r: number, p: number) {
  // The pallet at the way in stays where it is.
  const last = add(r, plan(rows[r], p, EXIT, rows[r].slot[ENTRY] === p ? [] : [ENTRY]));
  run.due[r] = Math.max(last + ARM(), run.t + DRIVE.door);
  const swap = !alone.has(p);
  serve(r, p, 0);
  if (swap) run.owed[r]++;
}
// The next car of its row goes onto the empty pallet p. Two of them wait at most.
function want(p: number) {
  const r = rowOf(p);
  if (run.want[r].includes(p) || into(r).p === p || run.owed[r] > 1 || spare(r) < 1) return;
  run.want[r].push(p);
  run.owed[r]++;
}
// The empty pallets of row r that no car comes for.
const spare = (r: number) => rows[r].slot.reduce((n, p) => n + +(p >= 0 && bare(p)), 0) - run.owed[r] - +(into(r).phase !== 'idle');
/** The next cars of row r that have a pallet, but still stand outside. */
export const coming = (r: number) => run.owed[r] + +(into(r).phase === 'bring' || into(r).phase === 'clear');

/** Moves pallet p to a slot near the way out of its row, while that row changes its car. Returns true when it stands or comes there. */
export function bringNear(r: number, p: number, near: number): boolean {
  if (rows[r].slot[near] === p) return true;
  let moves: Move[];
  // A full corner can have no plan. The car then waits in its own bay.
  try { moves = plan(rows[r], p, near, [EXIT, ENTRY], 1); } catch { return false; }
  add(r, moves);
  return true;
}

// Row r is ready for its next car: no car waits for a pallet, and an empty pallet stands or comes at the way in.
// A row with no empty pallet, or with a car on its way in, is ready too.
const settled = (r: number) => {
  const { slot: s } = rows[r], p = s[ENTRY];
  if (run.owed[r]) return false;
  return into(r).phase !== 'idle' || (p >= 0 && bare(p) ? run.ready[r] < Infinity : !s.some(q => q >= 0 && bare(q)));
};
// Brings the nearest empty pallet to the way in, once both doors of the row are done.
function settle(r: number) {
  if (out(r).phase !== 'idle' || into(r).phase !== 'idle') return;
  const { slot: s } = rows[r], p = s[ENTRY], own = run.want[r][0] ?? p;
  if (p >= 0 && p === own && bare(p) && run.ready[r] < Infinity) return;
  const far = (i: number) => ENTRY - i % B + Math.floor(i / B);
  const from = run.want[r].length ? s.indexOf(own) : [...s.keys()].filter(i => s[i] >= 0 && bare(s[i])).reduce((a, b) => (a < 0 || far(b) < far(a) ? b : a), -1);
  run.ready[r] = from < 0 ? Infinity : add(r, plan(rows[r], s[from], ENTRY)) + ARM();
}
// Lets a car in that waits for the empty pallet of row r.
function admit(r: number) {
  const p = rows[r].slot[ENTRY];
  if (!run.owed[r] || into(r).phase !== 'idle' || p < 0 || !bare(p) || run.ready[r] === Infinity) return;
  // The pallet that a tap chose comes first, when no other car waits.
  const i = run.want[r].indexOf(p);
  if (i < 0 && run.owed[r] <= run.want[r].length) return;
  if (i >= 0) run.want[r].splice(i, 1);
  run.owed[r]--;
  // The new car stands on its pallet when the other car is off its own.
  const both = out(r).phase === 'bring' ? run.due[r] + offTime() - inTime() + DRIVE.door : 0;
  run.due[R + r] = Math.max(run.ready[r], both, run.t + DRIVE.door);
  run.ready[r] = Infinity;
  serve(R + r, p, 0);
}

// Puts moves of row r on the clock. Returns the time when the last one ends.
function add(r: number, moves: Move[]): number {
  // The arms need a moment before the first lift.
  const timed = schedule(rows[r], moves, frees[r], run.t + ARM(), paceOf), at = r * B * F;
  for (const m of timed) run.moves.push({ ...m, a: m.a + at, b: m.b + at });
  apply(rows[r], moves);
  return timed.reduce((e, m) => Math.max(e, m.t1), run.t);
}

/** Stops every run and clears the queue. Call it after a new fill: an empty pallet stands at each way in. */
export function halt() {
  haltStreet();
  Object.assign(run, { t: 0, queue: [], moves: [] });
  for (const a of [run.free, run.due, run.ready, run.owed]) a.fill(0);
  for (const list of run.want) list.length = 0;
  for (const [i, p] of slot.entries()) if (p >= 0) run.stand[p] = i;
}
halt();

// A pallet move carries its car along or up.
function carries(m: Timed, age: number) {
  const c = carOn[m.p], way = Math.sign(m.b - m.a), time = m.t1 - m.t0;
  if (c < 0) return;
  const [x, y] = m.lift ? [0, way * BAY.H] : [way * BAY.L, 0];
  street.leans.push({ c, age, key: `${x},${y},${m.n}`, time, street: false, pose: t => { const u = went(m, m.t0 + t); return { x: x * u, y: y * u, z: 0, h: Math.PI }; } });
}

const host: Host = { left: d => run.due[d] - run.t };
/**
 * Moves the runs on by dt seconds. Returns false when nothing moves.
 * onArrive gets the arriving car before it shows, to make it a new car.
 */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  let busy = stepStreet(dt, host, onArrive);
  for (let r = 0; r < R; r++) {
    settle(r);
    const p = run.queue.find(q => rowOf(q) === r);
    if (p !== undefined && out(r).phase === 'idle' && settled(r)) {
      run.queue.splice(run.queue.indexOf(p), 1);
      start(r, p);
    }
    admit(r);
  }
  if (moving() || street.doors.some(d => d.phase === 'bring')) {
    busy = true;
    const was = run.t, arm = ARM();
    run.t += dt;
    for (const m of run.moves) {
      if (m.t0 >= was && m.t0 < run.t) carries(m, run.t - m.t0 - dt);
      if (run.t >= m.t1 + arm) run.stand[m.p] = m.b;
    }
    // One floor is a whole number of chain links, so a done lift leaves no trace.
    run.moves = run.moves.filter(m => run.t < m.t1 + arm);
  }
  return stepDoors(dt, host) || busy;
}

/** Writes how far each pallet's lift arms are out, 0 to 1, into to. */
export function reach(to: Float32Array) {
  to.fill(0);
  const a = Math.max(ARM(), 1e-3);
  // Two lifts in a row add up to 1, so the arms stay out between them.
  for (const m of run.moves) if (m.lift) to[m.p] += k((run.t - m.t0 + a) / a) - k((run.t - m.t1) / a);
}

/** Writes how far each lift has climbed, in floors, into to: bay b in row r at r * B + b. */
export function climb(to: Float32Array) {
  to.fill(0);
  for (const m of run.moves) if (m.lift && run.t >= m.t0) to[((m.a / (B * F)) | 0) * B + m.a % B] += Math.sign(m.b - m.a) * went(m);
}

// Pallet p stands the share u of the way from slot a to slot b.
function put(to: Float32Array, p: number, a: number, b: number, u: number) {
  const mix = (v: number, w: number) => v + (w - v) * u;
  to[3 * p] = mix(a % B, b % B);
  to[3 * p + 1] = mix(((a / B) | 0) % F, ((b / B) | 0) % F);
  to[3 * p + 2] = (a / (B * F)) | 0;
}

/** Writes each pallet's place as a fraction of slots into to: x, y, then the row. */
export function layout(to: Float32Array) {
  for (const [p, i] of run.stand.entries()) put(to, p, i, i, 0);
  for (const m of run.moves) if (run.t >= m.t0) put(to, m.p, m.a, m.b, went(m) / m.n);
}
