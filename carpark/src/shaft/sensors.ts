// The lamp sensors of the shafts: which tubes are on.
// A few stay on at rest. A tube wakes near the pointer, where a turn passes, and beside a lift at work.
// Pure: no three.js, no DOM.
import { RULE } from '../sense.ts';
import { LEVELS, SHAFTS } from './dims.ts';

const ROWS = LEVELS + 1, N = SHAFTS * ROWS * 2;
/** The share of tubes on at rest, and the seconds that a woken tube and one behind the lift stay on. */
export const SENSE = { ...RULE };
const rowOf = (i: number) => (i >> 1) % ROWS, shaftOf = (i: number) => Math.floor(i / (2 * ROWS));

const rests = new Uint8Array(N), off = new Float64Array(N), seen = new Float64Array(N);
/** Sets how many tubes are on at rest, spread evenly through the shafts. */
export function setRest() {
  const share = (i: number) => ((i * 0.618033989 + 0.13) % 1);
  for (let i = 0; i < N; i++) rests[i] = +(share(i) < SENSE.rest);
}
/** Puts every tube back to its rest. */
export function sleep() { off.fill(-Infinity); seen.fill(-Infinity); }
setRest();
sleep();

// Wakes the tubes that near() takes. Returns true when a new one wakes.
function rouse(now: number, near: (s: number, r: number) => boolean): boolean {
  let fresh = false;
  for (let i = 0; i < N; i++) if (near(shaftOf(i), rowOf(i))) {
    if (off[i] <= now) fresh = true;
    off[i] = now + SENSE.stay;
  }
  return fresh;
}
/** A touch on level l of shaft s, at now in seconds: that level and those beside it wake. */
export const wakeLevel = (now: number, s: number, l: number) => rouse(now, (a, r) => a === s && Math.abs(r - 1 - l) <= 1);
/** A turn of the camera, u from 0 to 1 across its swing: one level wakes, from the bottom to the top. */
export const wakeTurn = (now: number, u: number) => rouse(now, (_, r) => r === 1 + Math.round((1 - u) * (LEVELS - 1)));
/** The time when the next woken tube goes off, or Infinity. */
export function due(now: number): number {
  let t = Infinity;
  for (const v of off) if (v > now) t = Math.min(t, v);
  return t;
}

/** A lift at work: its row as a fraction, and true while a car changes in its cabin. */
export interface Work { row: number; hold: boolean }
/** Writes the level that each tube goes to, 0 to 1. works holds each shaft's lift, or null at rest. */
export function wanted(out: Float32Array, now: number, works: (Work | null)[]) {
  for (let i = 0; i < N; i++) {
    const r = rowOf(i), w = works[shaftOf(i)], awake = off[i] > now;
    if (!w) { out[i] = r === 0 ? 0.45 : awake || rests[i] ? 1 : 0; continue; }
    // The light goes down and up with the lift.
    const near = Math.max(0, 1 - Math.abs(r - w.row));
    if (near > 0.5) seen[i] = now;
    out[i] = r === 0 && w.hold || now - seen[i] < SENSE.trail ? 1 : Math.max(r === 0 ? 0.45 : 0, Math.min(1, 1.6 * near));
  }
}
