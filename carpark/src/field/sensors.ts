// The lamp sensors of the field: which lamps are on. The lamps hang on wires, each over two rows.
// A few stay on at rest. A lamp wakes near the pointer, where a turn passes, and over an asked car.
// Pure: no three.js, no DOM.
import { RULE } from '../sense.ts';
import { COLS, colOf, CROSS, rowOf } from './dims.ts';

/** The wires, one over every second row, and the lamps on each one. The first lamp hangs over column 1. */
export const WIRES = CROSS[2] / 2 + 1, ACROSS = COLS - 2, LAMPS = WIRES * ACROSS;
/** The share of lamps on at rest, and the seconds that a woken lamp and one behind a car stay on. */
export const SENSE = { ...RULE };
/** The wire and the column of lamp n. */
export const wireOf = (n: number) => Math.floor(n / ACROSS), acrossOf = (n: number) => n % ACROSS;
/** The lamp nearest to a cell. */
export const lampAt = (i: number) => Math.min(WIRES - 1, Math.round(rowOf(i) / 2)) * ACROSS + Math.min(ACROSS - 1, Math.max(0, colOf(i) - 1));

const rests = new Uint8Array(LAMPS), off = new Float64Array(LAMPS), seen = new Float64Array(LAMPS);
/** Sets how many lamps are on at rest, spread evenly over the field. */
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
/** A touch at cell i, at now in seconds: its lamp and those beside it wake. */
export function wakeAt(now: number, i: number) {
  const m = lampAt(i);
  return rouse(now, n => Math.abs(wireOf(n) - wireOf(m)) + Math.abs(acrossOf(n) - acrossOf(m)) <= 1);
}
/** A turn of the camera to a bearing in degrees wakes the lamps along one line through the middle. */
export function wakeTurn(now: number, az: number) {
  const a = az * Math.PI / 180;
  return rouse(now, n => { const x = (acrossOf(n) - (ACROSS - 1) / 2) * 5.2, z = (wireOf(n) - (WIRES - 1) / 2) * 5; return Math.abs(x * Math.cos(a) - z * Math.sin(a)) < 2.6 && x * Math.sin(a) + z * Math.cos(a) > 0; });
}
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
