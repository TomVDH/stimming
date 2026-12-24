// Rush hour: a line of cars at each door, and a tower that stays ahead of it.
// While a door changes its car, the tower brings the cars that leave next close to that door.
import { callLines, lineAt, street } from '../street.ts';
import { anyCar } from './auto.ts';
import { B, EXITS } from './dims.ts';
import { bringNear, fetch, freeDoors, HALVES, run } from './run.ts';

// The bays that the next cars go to, counted from the exit.
const NEAR = [1, B];
// The pallets that leave next through each door, first one first. near: the bay that each one has or goes to, or 0.
const next = EXITS.map(() => [] as { p: number; near: number }[]);

/** The pallets that wait near the doors, or go there now. */
export const nearDoors = () => next.flat().filter(n => n.near).map(n => n.p);
/** Calls a line of cars to each door. */
export const startRush = callLines;
/** True until the last line is empty. */
export const rushOn = () => EXITS.some((_, d) => lineAt(d) > 0);
/** Ends the rush for a new garage. */
export const stopRush = () => { for (const list of next) list.length = 0; };

/** Picks the cars that leave, and moves them. Call it before each step of the tower. */
export function stepRush() {
  let planned = false;
  for (const [d, door] of street.doors.entries()) {
    // A tap can take a car out of its turn.
    const list = next[d] = next[d].filter(n => street.doors.every(o => o.p !== n.p)).slice(0, Math.max(0, lineAt(d)));
    while (list.length < Math.min(NEAR.length, lineAt(d))) {
      const p = anyCar(HALVES[d], next.flat().map(n => n.p));
      if (p < 0) break;
      list.push({ p, near: 0 });
    }
    if (!list.length) continue;
    if (door.phase === 'idle') {
      // Nobody drives away before the line is there.
      if (door.wait.length > 1 && !run.queue.length && freeDoors().includes(d)) fetch(list[0].p);
      continue;
    }
    // One plan a frame keeps the picture smooth.
    if (planned) continue;
    const i = list.findIndex((n, j) => n.near !== NEAR[j]);
    if (i < 0) continue;
    planned = true;
    if (bringNear(list[i].p, d, NEAR[i])) list[i].near = NEAR[i];
  }
}
