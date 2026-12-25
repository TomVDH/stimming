// The lamp sensors of the Pencil towers: which lamps are on. One lamp hangs over each place, and one rides on each lift.
// A few stay on at rest. A lamp wakes near the pointer or as the view turns. At work only the lamps of the asked cars are on.
// Pure: no three.js, no DOM.
import { RULE } from '../sense.ts';
import { ALL, FIRST, PLACES, TOWERS } from './dims.ts';

/** The lamps of the places come first, tower by tower, then those of the lifts. */
export const LAMPS = ALL + TOWERS;
/** The share of lamps on at rest, and the seconds that a woken lamp and one behind a car stay on. */
export const SENSE = { ...RULE };
/** The tower of lamp n, and its place there. A lift's lamp has no place. */
export const towerAt = (n: number) => { if (n >= ALL) return n - ALL; let t = TOWERS - 1; while (FIRST[t] > n) t--; return t; };

const rests = new Uint8Array(LAMPS), off = new Float64Array(LAMPS), seen = new Float64Array(LAMPS);
/** Sets how many lamps are on at rest, spread evenly over the floors. */
export function setRest() {
  const share = (i: number) => ((i * 0.618033989 + 0.13) % 1);
  for (let i = 0; i < LAMPS; i++) rests[i] = +(share(i) < SENSE.rest);
}
/** Puts every lamp back to its rest. */
export function sleep() { off.fill(-Infinity); seen.fill(-Infinity); }
setRest();
sleep();

// Wakes the lamps that near() takes. Returns true when a new one wakes.
function rouse(now: number, near: (n: number) => boolean): boolean {
  let fresh = false;
  for (let n = 0; n < ALL; n++) if (near(n)) { if (off[n] <= now) fresh = true; off[n] = now + SENSE.stay; }
  return fresh;
}
/** A touch at place i of tower t, at now in seconds: its lamp and those of the next floors wake. */
export const wakeAt = (now: number, t: number, i: number) => rouse(now, n => towerAt(n) === t && Math.abs((n - FIRST[t] >> 1) - (i >> 1)) <= 1);
/** The camera stands at bearing az in degrees: one floor of each tower wakes. A full turn passes them all. */
export const wakeTurn = (now: number, az: number) => rouse(now, n => { const t = towerAt(n), floors = PLACES[t] / 2; return (n - FIRST[t] >> 1) === ((Math.round(az / 360 * floors) % floors) + floors) % floors; });
/** The time when the next woken lamp goes off, or Infinity. */
export function due(now: number): number {
  let t = Infinity;
  for (const v of off) if (v > now) t = Math.min(t, v);
  return t;
}
/** Writes the level that each lamp goes to, 0 or 1. lit: the lamps of the asked cars of a tower, or null at rest. */
export function wanted(out: Float32Array, now: number, lit: (t: number) => number[] | null) {
  for (let n = 0; n < LAMPS; n++) {
    const own = lit(towerAt(n));
    if (own?.includes(n)) seen[n] = now;
    out[n] = +(n >= ALL ? !!own : own ? now - seen[n] < SENSE.trail : rests[n] || off[n] > now);
  }
}
