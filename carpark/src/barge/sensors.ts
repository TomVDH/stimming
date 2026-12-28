// The lamp sensors of the barge: which bay lamps are on.
// A few stay on at rest. A lamp wakes near the pointer, and in the bays that a turn of the view looks at.
// While a crane works, only the lamps of the asked cars and of the cranes are on.
// Pure: no three.js, no DOM.
import { RULE } from '../sense.ts';
import { BAYS, LEVELS } from './dims.ts';

/** Lamp i hangs in bay b on level l: i = l * BAYS + b. */
export const LAMPS = BAYS * LEVELS;
/** The share of lamps on at rest, and the seconds that a woken lamp and one behind a crane stay on. */
export const SENSE = { ...RULE };
const rests = new Uint8Array(LAMPS), off = new Float64Array(LAMPS), seen = new Float64Array(LAMPS);
const bayOf = (i: number) => i % BAYS, levelOf = (i: number) => Math.floor(i / BAYS);
/** Sets how many lamps are on at rest, spread evenly through the hull. */
export function setRest() {
  for (let i = 0; i < LAMPS; i++) rests[i] = +((i * 0.618033989 + 0.13) % 1 < SENSE.rest);
}
/** Puts every lamp back to its rest. */
export function sleep() { off.fill(-Infinity); seen.fill(-Infinity); }
setRest();
sleep();

// Wakes the lamps that near() takes. Returns true when a new one wakes.
function rouse(now: number, near: (b: number, l: number) => boolean): boolean {
  let fresh = false;
  for (let i = 0; i < LAMPS; i++) if (near(bayOf(i), levelOf(i))) {
    if (off[i] <= now) fresh = true;
    off[i] = now + SENSE.stay;
  }
  return fresh;
}
/** A touch at bay b on level l, at now in seconds: that lamp and those beside, over and under it wake. */
export const wakeBay = (now: number, b: number, l: number) => rouse(now, (x, y) => Math.abs(x - b) + Math.abs(y - l) <= 1);
/** A turn of the camera, u from 0 to 1 across its swing: one bay wakes on every level. */
export const wakeTurn = (now: number, u: number) => rouse(now, b => b === Math.round(u * (BAYS - 1)));
/** The time when the next woken lamp goes off, or Infinity. */
export function due(now: number): number {
  let t = Infinity;
  for (const v of off) if (v > now) t = Math.min(t, v);
  return t;
}
/** Writes the level that each lamp goes to, 0 to 1. works: the bay and the level of each asked car and each crane, as fractions, or null at rest. */
export function wanted(out: Float32Array, now: number, works: { b: number; l: number }[] | null) {
  for (let i = 0; i < LAMPS; i++) {
    if (!works) { out[i] = off[i] > now || rests[i] ? 1 : 0; continue; }
    // The light goes with the crane from lamp to lamp.
    let near = 0;
    for (const w of works) near = Math.max(near, Math.max(0, 1 - Math.abs(bayOf(i) - w.b)) * Math.max(0, 1 - Math.abs(levelOf(i) - w.l)));
    if (near > 0.5) seen[i] = now;
    out[i] = now - seen[i] < SENSE.trail ? 1 : Math.min(1, 1.6 * near);
  }
}
