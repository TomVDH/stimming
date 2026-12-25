// The lamp sensors of the Autostacker: which lamps are on. One lamp hangs over each bay, and one over each street belt.
// A few stay on at rest. A lamp wakes near the pointer, where a turn passes, and over a car that moves.
// Pure: no three.js, no DOM.
import { RULE } from '../sense.ts';
import { BAYS, colOf, COLS, floorOf } from './dims.ts';

/** The lamps of the bays come first, then those of the street belts from the left. */
export const LAMPS = BAYS + COLS;
/** The share of lamps on at rest, and the seconds that a woken lamp and one behind a car stay on. */
export const SENSE = { ...RULE };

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
  for (let n = 0; n < LAMPS; n++) if (near(n)) { if (off[n] <= now) fresh = true; off[n] = now + SENSE.stay; }
  return fresh;
}
/** A touch at bay b, at now in seconds: its lamp and those beside it wake. */
export const wakeAt = (now: number, b: number) => rouse(now, n => n < BAYS && Math.abs(floorOf(n) - floorOf(b)) <= 1 && Math.abs(colOf(n) - colOf(b)) <= 1);
/** A turn of the camera to a bearing in degrees wakes one column. */
export const wakeTurn = (now: number, az: number) => rouse(now, n => n % COLS === Math.min(COLS - 1, Math.max(0, Math.round((az / 65 + 1) / 2 * (COLS - 1)))));
/** The time when the next woken lamp goes off, or Infinity. */
export function due(now: number): number {
  let t = Infinity;
  for (const v of off) if (v > now) t = Math.min(t, v);
  return t;
}
/** Writes the level that each lamp goes to, 0 or 1. lit: the lamps over the asked cars, or null at rest. */
export function wanted(out: Float32Array, now: number, lit: number[] | null) {
  for (const n of lit ?? []) seen[n] = now;
  for (let n = 0; n < LAMPS; n++) out[n] = +(lit ? now - seen[n] < SENSE.trail : rests[n] || off[n] > now);
}
