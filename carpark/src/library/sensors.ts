// The lamp sensors under the library: which lamps are on. One lamp hangs over each cell.
// A few stay on at rest. A lamp wakes near the pointer, where a turn passes, and over an asked car.
// Pure: no three.js, no DOM.
import { RULE } from '../sense.ts';
import { COLS, colOf, LEVELS, ROWS, rowOf } from './dims.ts';

/** The first lamp of each level, and the lamps of all levels. */
export const START = ROWS.map((_, l) => COLS * ROWS.slice(0, l).reduce((a, b) => a + b, 0));
export const LAMPS = COLS * ROWS.reduce((a, b) => a + b, 0);
/** The share of lamps on at rest, and the seconds that a woken lamp and one behind a car stay on. */
export const SENSE = { ...RULE };
/** The lamp over cell i of level l. */
export const lampAt = (l: number, i: number) => START[l] + i;
const levelOf = (n: number) => { let l = LEVELS - 1; while (START[l] > n) l--; return l; };

const rests = new Uint8Array(LAMPS), off = new Float64Array(LAMPS), seen = new Float64Array(LAMPS);
/** Sets how many lamps are on at rest, spread evenly through the hall. */
export function setRest() {
  const share = (i: number) => ((i * 0.618033989 + 0.13) % 1);
  for (let i = 0; i < LAMPS; i++) rests[i] = +(share(i) < SENSE.rest);
}
/** Puts every lamp back to its rest. */
export function sleep() { off.fill(-Infinity); seen.fill(-Infinity); }
setRest();
sleep();

// Wakes the lamps that near() takes. Returns true when a new one wakes.
function rouse(now: number, near: (l: number, i: number) => boolean): boolean {
  let fresh = false;
  for (let n = 0; n < LAMPS; n++) { const l = levelOf(n); if (near(l, n - START[l])) { if (off[n] <= now) fresh = true; off[n] = now + SENSE.stay; } }
  return fresh;
}
/** A touch at cell i of level l, at now in seconds: its lamp and those beside it wake. */
export const wakeAt = (now: number, l: number, i: number) => rouse(now, (m, j) => m === l && Math.abs(rowOf(j) - rowOf(i)) <= 1 && Math.abs(colOf(j) - colOf(i)) <= 1);
/** A turn of the camera to a bearing in degrees wakes one column on every level. */
export const wakeTurn = (now: number, az: number) => rouse(now, (_, i) => colOf(i) === Math.min(COLS - 1, Math.max(0, Math.round((az / 65 + 1) / 2 * (COLS - 1)))));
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
