// Slow TV: the garage works by itself, one random fetch after another.
import { carOn } from '../lot.ts';
import { chosen } from '../street.ts';
import { B, EXITS, F } from './dims.ts';
import { park } from './park.ts';
import { fetch, freeDoors, HALVES, run } from './run.ts';

/** A random pallet with a car, other than those on their way out. rows: only from these rows. not: other pallets to leave out. */
export function anyCar(rows?: number[], not: number[] = []): number {
  const out = [...chosen(), ...not], from = [...park.grid.slot.entries()]
    .filter(([i, p]) => p >= 0 && carOn[p] >= 0 && !out.includes(p) && !run.queue.includes(p) && (!rows || rows.includes(Math.floor(i / (B * F)))));
  return from.length ? from[Math.floor(Math.random() * from.length)][1] : -1;
}

// The seconds to the next fetch.
let rest = 0;
/** Asks for the next car when its time comes. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  if (!on) { rest = 0; return false; }
  const doors = freeDoors();
  if (!doors.length) return true;
  rest -= dt;
  // A still garage never waits long.
  if (!run.busy && doors.length === EXITS.length) rest = Math.min(rest, 3);
  if (rest > 0) return true;
  fetch(anyCar(HALVES[doors[Math.floor(Math.random() * doors.length)]]));
  // Most times a second car follows soon, so the two leave together.
  // Else the other door takes over while the first one changes its car.
  rest = Math.random() < 0.75 ? 0.5 + 5 * Math.random() : 45 + 20 * Math.random();
  return true;
}
