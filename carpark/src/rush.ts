// Rush hour for a garage: a line of cars at each way in, and a machine that starts on the next car as soon as it can.
// The Tower has its own, because it also brings the next cars close to its doors.
import { crowd } from './lot.ts';
import { type Garage, site } from './site.ts';
import { callLines, lineAt, street } from './street.ts';

// The doors where cars come in.
const ins = site.doors.flatMap(({ through }, d) => (through === 'out' ? [] : [d]));
// No machine rests longer than this between two cars, so each call picks one at once, in seconds.
const SOON = 1000;

/** Gives a garage a rush hour. Its own Slow TV picks the cars. */
export function rushed(g: Garage): Garage {
  let on = false;
  const stop = () => { on = false; crowd(false); };
  return {
    ...g,
    fill(seed, share) { stop(); g.fill(seed, share); },
    rush: { start() { if (!on) crowd(true); on = true; callLines(); }, on: () => on },
    auto(dt, calm) {
      if (on && !ins.some(d => lineAt(d) > 0)) stop();
      if (!on) return g.auto(dt, calm);
      // Nobody drives away before a line is there.
      if (ins.some(d => street.doors[d].wait.length > 1)) g.auto(SOON, true);
      return true;
    },
  };
}
