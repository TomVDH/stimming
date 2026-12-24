// Slow TV: the garage works by itself, one random fetch after another.
import { carOn } from '../lot.ts';
import { chosen } from '../street.ts';
import { R } from './dims.ts';
import { rows } from './park.ts';
import { fetch, freeRows, moving, run } from './run.ts';

/** A random pallet with a car, other than those on their way out. row: only from this row. not: other pallets to leave out. */
export function anyCar(row?: number, not: number[] = []): number {
  const skip = [...chosen(), ...not, ...run.queue];
  const from = rows.flatMap((g, r) => (row === undefined || row === r ? [...g.slot].filter(p => p >= 0 && carOn[p] >= 0 && !skip.includes(p)) : []));
  return from.length ? from[Math.floor(Math.random() * from.length)] : -1;
}

// The seconds to the next fetch.
let rest = 0;
/** Asks for the next car when its time comes. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  if (!on) { rest = 0; return false; }
  const open = freeRows();
  if (!open.length) return true;
  rest -= dt;
  // A still garage never waits long.
  if (!moving() && open.length === R) rest = Math.min(rest, 3);
  if (rest > 0) return true;
  fetch(anyCar(open[Math.floor(Math.random() * open.length)]));
  // Most times another row follows soon, so several cars are on their way.
  rest = Math.random() < 0.75 ? 0.5 + 5 * Math.random() : 25 + 20 * Math.random();
  return true;
}
