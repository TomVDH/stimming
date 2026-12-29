// The lamp sensors of the Paternoster: which cabin lamps are on.
// A few stay on at rest. A lamp wakes near the pointer, and one ring of cabins wakes as the view turns.
// While a loop works, only the lamps of its asked cars are on.
// Pure: no three.js, no DOM.
import { RULE } from '../sense.ts';
import { CABINS, PALLETS } from './dims.ts';

/** Each cabin has one lamp, with the pallet's number. */
export const LAMPS = PALLETS;
/** The share of lamps on at rest, and the seconds that a woken lamp and one of the last trip stay on. */
export const SENSE = { ...RULE };
const rests = new Uint8Array(LAMPS), off = new Float64Array(LAMPS), seen = new Float64Array(LAMPS);
const loopOf = (i: number) => Math.floor(i / CABINS);
/** Sets how many lamps are on at rest, spread evenly round the loops. */
export function setRest() { for (let i = 0; i < LAMPS; i++) rests[i] = +((i * 0.618033989 + 0.13) % 1 < SENSE.rest); }
/** Puts every lamp back to its rest. */
export function sleep() { off.fill(-Infinity); seen.fill(-Infinity); }
setRest();
sleep();

// The cabins between two cabins of a loop, the short way round.
const apart = (a: number, b: number) => { const d = Math.abs(a - b) % CABINS; return Math.min(d, CABINS - d); };
// Wakes the lamps that near() takes. Returns true when a new one wakes.
function rouse(now: number, near: (i: number) => boolean): boolean {
  let fresh = false;
  for (let i = 0; i < LAMPS; i++) if (near(i)) {
    if (off[i] <= now) fresh = true;
    off[i] = now + SENSE.stay;
  }
  return fresh;
}
/** A touch on pallet p, at now in seconds: its lamp and the two beside it wake. */
export const wakeCabin = (now: number, p: number) => rouse(now, i => loopOf(i) === loopOf(p) && apart(i % CABINS, p % CABINS) <= 1);
/** The camera stands at bearing az in degrees: one cabin of each loop wakes. A full turn passes them all. */
export const wakeTurn = (now: number, az: number) => rouse(now, i => i % CABINS === ((Math.round(az / 360 * CABINS) % CABINS) + CABINS) % CABINS);
/** The time when the next woken lamp goes off, or Infinity. */
export function due(now: number): number {
  let t = Infinity;
  for (const v of off) if (v > now) t = Math.min(t, v);
  return t;
}

/** Writes the level that each lamp goes to, 0 to 1. lit gives the asked pallets of a loop, or null at rest. */
export function wanted(out: Float32Array, now: number, lit: (g: number) => number[] | null) {
  for (let i = 0; i < LAMPS; i++) {
    const cells = lit(loopOf(i));
    if (!cells) { out[i] = off[i] > now || rests[i] ? 1 : 0; continue; }
    if (cells.includes(i)) seen[i] = now;
    out[i] = now - seen[i] < SENSE.trail ? 1 : 0;
  }
}
