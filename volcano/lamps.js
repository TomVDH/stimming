// The village's lamps: the shock puts them out house by house, and they come back one at a time.
// It knows the houses' distances from the vent and the rings of the sim, and nothing of three.js.
import { C_SOUND } from './erupt.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The share of the houses that a blast with this overpressure darkens. A plain blast darkens none. */
export const darkShare = over => smooth(0.08, 0.6, over);

/** far holds each house's distance from the vent in metres. level is each house's light, 0 to 1. */
export function makeLamps(far, random = Math.random) {
  const n = far.length, level = new Float32Array(n).fill(1), low = new Float32Array(n), back = new Float32Array(n);
  let now = 0, moving = false;
  return {
    level,
    /** True while a lamp changes. */
    get moving() { return moving; },
    /** still: reduced motion, so no dips. */
    step(dt, rings, still = false) {
      if (!(dt > 0)) return;
      now += dt;
      for (const r of rings) {
        const front = r.age * C_SOUND, was = front - dt * C_SOUND;
        for (let i = 0; i < n; i++) {
          if (far[i] <= was || far[i] > front) continue;
          if (random() < darkShare(r.over)) { low[i] = 0; back[i] = now + 20 + 32 * random(); }
          // A lamp that stays on dips once with the shock.
          else if (now >= back[i] && r.s > 0.6 && !still) { low[i] = 0.3; back[i] = now + 0.3; }
        }
      }
      moving = false;
      for (let i = 0; i < n; i++) {
        const to = now < back[i] ? low[i] : 1;
        if (level[i] === to) continue;
        moving = true;
        level[i] += (to - level[i]) * (1 - Math.exp(-dt / (to < level[i] ? 0.12 : 0.7)));
        if (Math.abs(level[i] - to) < 0.004) level[i] = to;
      }
    },
    /** Lights every house. */
    reset() { level.fill(1); back.fill(0); moving = true; },
  };
}
