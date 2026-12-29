// The lamp sensors of the silo: which cell lamps are on.
// A few stay on at rest. A lamp wakes near the pointer, and where a walk round the tower passes.
// While the machine works, only the cells that it serves are on, and the lift brings its own light.
// Pure: no three.js, no DOM.
import { RULE } from '../sense.ts';
import { COLS, FIRST, LEVELS, RING } from './dims.ts';

/** Row 0 is the ground floor; row r is level r - 1. Lamp i is row r, bay k: i = r * RING + k. */
export const ROWS = LEVELS + 1, LAMPS = ROWS * RING;
/** The share of lamps on at rest, and the seconds that a woken lamp and one behind the lift stay on. */
export const SENSE = { ...RULE };
const rowOf = (i: number) => Math.floor(i / RING), bayOf = (i: number) => i % RING;
/** True for a lamp in a cell. The cut and the ground floor have none. */
export const stands = (i: number) => rowOf(i) > 0 && bayOf(i) >= FIRST && bayOf(i) < FIRST + COLS;
/** The lamp of slot i. */
export const lampOfSlot = (i: number) => (Math.floor(i / COLS) + 1) * RING + FIRST + i % COLS;

const rests = new Uint8Array(LAMPS), off = new Float64Array(LAMPS), seen = new Float64Array(LAMPS);
/** Sets how many lamps are on at rest, spread evenly round the silo. */
export function setRest() {
  for (let i = 0; i < LAMPS; i++) rests[i] = +(stands(i) && (i * 0.618033989 + 0.13) % 1 < SENSE.rest);
}
/** Puts every lamp back to its rest. */
export function sleep() { off.fill(-Infinity); seen.fill(-Infinity); }
setRest();
sleep();

const apart = (a: number, b: number) => { const d = Math.abs(a - b) % RING; return Math.min(d, RING - d); };
// Wakes the lamps that near() takes. Returns true when a new one wakes.
function rouse(now: number, near: (r: number, k: number) => boolean): boolean {
  let fresh = false;
  for (let i = 0; i < LAMPS; i++) if (stands(i) && near(rowOf(i), bayOf(i))) {
    if (off[i] <= now) fresh = true;
    off[i] = now + SENSE.stay;
  }
  return fresh;
}
/** A touch on level l, bay k, at now in seconds: that cell and those round it wake. */
export const wakeCell = (now: number, l: number, k: number) => rouse(now, (r, b) => Math.abs(r - 1 - l) + apart(b, k) <= 1);
/** The camera stands at bearing az in degrees: the bays that look at it wake. */
export const wakeTurn = (now: number, az: number) => rouse(now, (_, b) => apart(b, ((Math.round(az * RING / 360) % RING) + RING) % RING) < 1);
/** The time when the next woken lamp goes off, or Infinity. */
export function due(now: number): number {
  let t = Infinity;
  for (const v of off) if (v > now) t = Math.min(t, v);
  return t;
}

/** Writes the level that each lamp goes to, 0 to 1. cells: the lamps that a trip needs, or null at rest. doors: the bays at the doors, and true for each one at work. */
export function wanted(out: Float32Array, now: number, cells: number[] | null, doors: [number, boolean][]) {
  for (let i = 0; i < LAMPS; i++) {
    if (!stands(i)) { out[i] = 0; continue; }
    if (!cells) { out[i] = off[i] > now || rests[i] ? 1 : 0; continue; }
    if (cells.includes(i)) seen[i] = now;
    out[i] = now - seen[i] < SENSE.trail ? 1 : 0;
  }
  for (const [k, on] of doors) out[k] = on ? 1 : 0.45;
}
