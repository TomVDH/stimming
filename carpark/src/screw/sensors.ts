// The lamp sensors of the screw: which cell lamps are on.
// A few stay on at rest. A lamp wakes near the pointer, and in the bays that a turn of the view looks at.
// While the tower works, only the lamps of the asked cars are on.
// Pure: no three.js, no DOM.
import { COIL, PALLETS, RING, RISE } from './dims.ts';
import { RULE } from '../sense.ts';
import { bayOf, heightOf } from './turn.ts';

/** Each cell has one lamp, with the pallet's number. */
export const LAMPS = PALLETS;
/** The share of lamps on at rest, and the seconds that a woken lamp and one of the last stop stay on. */
export const SENSE = { ...RULE };
const rests = new Uint8Array(LAMPS), off = new Float64Array(LAMPS), seen = new Float64Array(LAMPS);
/** Sets how many lamps are on at rest, spread evenly along the ramps. */
export function setRest() {
  for (let i = 0; i < LAMPS; i++) rests[i] = +((i * 0.618033989 + 0.13) % 1 < SENSE.rest);
}
/** Puts every lamp back to its rest. */
export function sleep() { off.fill(-Infinity); seen.fill(-Infinity); }
setRest();
sleep();

/** The bays between two bearings, the short way round. */
export const apart = (a: number, b: number) => Math.abs(((a - b) % RING + 1.5 * RING) % RING - RING / 2);
// Wakes the lamps that near() takes. Returns true when a new one wakes.
function rouse(now: number, near: (i: number) => boolean): boolean {
  let fresh = false;
  for (let i = 0; i < LAMPS; i++) if (near(i)) {
    if (off[i] <= now) fresh = true;
    off[i] = now + SENSE.stay;
  }
  return fresh;
}
/** A touch on pallet p, at now in seconds: its lamp, the two beside it, and those over and under it wake. */
export const wakeCell = (now: number, p: number) => rouse(now, i =>
  apart(bayOf(i, 0), bayOf(p, 0)) + Math.round(Math.abs(heightOf(i, 0) - heightOf(p, 0)) / COIL) <= 1 && Math.abs(heightOf(i, 0) - heightOf(p, 0)) <= COIL + RISE / 2);
/** The camera stands at bearing az in degrees, and the tower at pos: the bays that look at the camera wake. */
export const wakeTurn = (now: number, az: number, pos: number) => rouse(now, i => apart(bayOf(i, pos), az * RING / 360) <= 0.5);
/** The time when the next woken lamp goes off, or Infinity. */
export function due(now: number): number {
  let t = Infinity;
  for (const v of off) if (v > now) t = Math.min(t, v);
  return t;
}

/** Writes the level that each lamp goes to, 0 to 1. cells: the asked pallets, or null at rest. */
export function wanted(out: Float32Array, now: number, cells: number[] | null) {
  for (let i = 0; i < LAMPS; i++) {
    if (!cells) { out[i] = off[i] > now || rests[i] ? 1 : 0; continue; }
    if (cells.includes(i)) seen[i] = now;
    out[i] = now - seen[i] < SENSE.trail ? 1 : 0;
  }
}
