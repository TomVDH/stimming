// One fetch: the tower shifts, the car drives out, a new car backs in.
import { reduced } from '../../shared/stim.js';
import { apply, plan, schedule, TIME } from './tower.ts';
import type { Timed } from './tower.ts';
import { EXIT, PALLETS, park } from './park.ts';

// Drive times in seconds, and the street run past the door in metres.
export const DRIVE = { out: 6, wait: 1.5, in: 7, run: 24 };

type Phase = 'idle' | 'shift' | 'out' | 'wait' | 'in';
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
  // The car on the street, and how far it is from the door, in metres.
  // The street hides the car in the wait phase.
  drive: -1,
  off: 0,
};

const ease = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
// Reduced motion shows each move at its end, with no travel.
const k = (u: number) => (reduced() ? (u >= 1 ? 1 : 0) : ease(u));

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
  // The arms need a moment before the first lift and after the last.
  run.end = run.moves.reduce((e, m) => Math.max(e, m.t1), 0) + ARM();
  run.phase = 'shift';
  run.t = -ARM();
}

/** Stops every run and clears the queue. */
export function halt() {
  run.phase = 'idle';
  run.p = run.queue = run.drive = -1;
  run.moves = [];
}

/**
 * Moves the run on by dt seconds. Returns false when the tower is still.
 * onArrive gets the arriving car before it shows, to make it a new car.
 */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  if (run.phase === 'idle') {
    if (run.queue < 0) return false;
    const q = run.queue;
    run.queue = -1;
    fetch(q);
    if (run.phase === 'idle') return false;
  }
  run.t += dt;
  if (run.phase === 'shift' && run.t >= run.end) {
    // The car leaves its pallet for the street.
    run.drive = park.carOn[run.p];
    park.carOn[run.p] = -1;
    to('out');
  } else if (run.phase === 'out') {
    run.off = DRIVE.run * k(run.t / DRIVE.out) ** 1.6;
    if (run.t >= DRIVE.out) to('wait');
  } else if (run.phase === 'wait' && run.t >= DRIVE.wait) {
    // The same car comes back as a new car, for the next arrival.
    onArrive(run.drive);
    to('in');
  }
  if (run.phase === 'in') {
    // The new car backs in and slows to a stop on the empty pallet.
    run.off = DRIVE.run * (1 - k(run.t / DRIVE.in));
    if (run.t >= DRIVE.in) {
      park.carOn[run.p] = run.drive;
      run.drive = -1;
      run.p = -1;
      run.phase = 'idle';
    }
  }
  return true;
}
const to = (ph: Phase) => { run.phase = ph; run.t = 0; run.off = 0; };

/** Writes how far each pallet's lift arms are out, 0 to 1, into out. */
export function reach(out: Float32Array) {
  out.fill(0);
  if (run.phase !== 'shift') return;
  const a = Math.max(ARM(), 1e-3);
  // Two lifts in a row add up to 1, so the arms stay out between them.
  for (const m of run.moves) if (m.lift) out[m.p] += k((run.t - m.t0 + a) / a) - k((run.t - m.t1) / a);
}

/** Writes how far each bay's lift has climbed in this shift, in floors, into out. */
export function climb(out: Float32Array, B: number) {
  out.fill(0);
  if (run.phase !== 'shift') return;
  for (const m of run.moves) if (m.lift && run.t >= m.t0) out[m.a % B] += Math.sign(m.b - m.a) * k((run.t - m.t0) / (m.t1 - m.t0));
}

/**
 * Writes each pallet's slot position as a fraction of slots, x then y, into out.
 * Pallets that wait for a move stand in their start slot.
 */
export function layout(out: Float32Array, B: number) {
  const slot = run.phase === 'shift' ? run.from : park.grid.slot;
  for (let i = 0; i < slot.length; i++) {
    const p = slot[i];
    if (p < 0) continue;
    out[2 * p] = i % B;
    out[2 * p + 1] = (i / B) | 0;
  }
  if (run.phase !== 'shift') return;
  for (const m of run.moves) {
    if (run.t < m.t0) continue;
    const u = k((run.t - m.t0) / (m.t1 - m.t0));
    const ax = m.a % B, ay = (m.a / B) | 0, bx = m.b % B, by = (m.b / B) | 0;
    out[2 * m.p] = ax + (bx - ax) * u;
    out[2 * m.p + 1] = ay + (by - ay) * u;
  }
}
