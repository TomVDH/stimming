// Rush hour: a line of cars at each way in, and a tower that stays ahead of it.
// While a row changes its car, it brings the cars that leave next close to its way out.
import { carOn } from '../lot.ts';
import { callLines, lineAt, street } from '../street.ts';
import { anyCar } from './auto.ts';
import { B, EXIT, R } from './dims.ts';
import { bringNear, coming, fetch, freeRows } from './run.ts';

// The bays over the way out, where the next cars wait.
const NEAR = [EXIT + B, EXIT + 2 * B];
// The cars in each line that no fetch has a pallet for yet.
const line = (r: number) => Math.max(0, lineAt(R + r) - coming(r));
// The pallets that leave each row next, first one first. near: the bay that each one has or goes to, or -1.
const next = Array.from({ length: R }, () => [] as { p: number; near: number }[]);

/** The pallets that wait near the doors, or go there now. */
export const nearDoors = () => next.flat().filter(n => n.near >= 0).map(n => n.p);
// The cars that stood in the tower at the start. A car that comes in later does not leave again.
let there = new Set<number>();
/** Calls a line of cars to each way in. */
export function startRush() {
  if (!rushOn()) there = new Set(carOn);
  callLines();
}
/** True until the last line is empty. */
export const rushOn = () => next.some((_, r) => lineAt(R + r) > 0);
/** Ends the rush for a new garage. */
export const stopRush = () => { for (const list of next) list.length = 0; };

/** Picks the cars that leave, and moves them. Call it before each step of the tower. */
export function stepRush() {
  let planned = false;
  const came = [...carOn.keys()].filter(p => carOn[p] >= 0 && !there.has(carOn[p]));
  const open = freeRows();
  for (let r = 0; r < R; r++) {
    // A tap can take a car out of its turn.
    const list = next[r] = next[r].filter(n => street.doors.every(o => o.p !== n.p)).slice(0, line(r));
    while (list.length < Math.min(NEAR.length, line(r))) {
      const taken = list.map(n => n.p), old = anyCar(r, [...came, ...taken]);
      // With no other car left, one that came in the rush leaves too.
      const p = old < 0 ? anyCar(r, taken) : old;
      if (p < 0) break;
      list.push({ p, near: -1 });
    }
    if (!list.length) continue;
    // One plan a frame keeps the picture smooth.
    if (planned) continue;
    if (street.doors[r].phase === 'idle') {
      // Nobody drives away before the line is there.
      if (street.doors[R + r].wait.length > 1 && open.includes(r)) { fetch(list[0].p); planned = true; }
      continue;
    }
    const i = list.findIndex((n, j) => n.near !== NEAR[j]);
    if (i < 0) continue;
    planned = true;
    if (bringNear(r, list[i].p, NEAR[i])) list[i].near = NEAR[i];
  }
}
