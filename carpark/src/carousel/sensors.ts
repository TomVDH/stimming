// The lamp sensors of the Carousel: which lamps are on.
// Each lamp is an arc over one part of a ring. The lamps hang still, and the cars turn under them.
// A few stay on at rest. A lamp wakes near the pointer, and where a walk round the pit passes.
// While the machine works, only the lamps over the asked cars are on, so the light runs along with a car.
// Pure: no three.js, no DOM.
import { RULE } from '../sense.ts';
import { LEVELS, RINGS } from './dims.ts';

/** The lamps over ring i, those of one level, and all lamps. */
export const arcsOf = (i: number) => 6 * (i + 1), LEVEL = 3 * RINGS * (RINGS + 1), LAMPS = LEVELS * LEVEL;
/** The first lamp of ring i on a level. */
export const firstOf = (i: number) => 3 * i * (i + 1);
/** The lamp over ring i of level l at an angle. */
export function lampAt(l: number, i: number, a: number) {
  const n = arcsOf(i);
  return l * LEVEL + firstOf(i) + ((Math.round(a / (2 * Math.PI) * n) % n) + n) % n;
}
/** The share of lamps on at rest, and the seconds that a woken lamp and one behind a car stay on. */
export const SENSE = { ...RULE };
const rests = new Uint8Array(LAMPS), off = new Float64Array(LAMPS), seen = new Float64Array(LAMPS);
/** Sets how many lamps are on at rest, spread evenly round the rings. */
export function setRest() { for (let i = 0; i < LAMPS; i++) rests[i] = +((i * 0.618033989 + 0.13) % 1 < SENSE.rest); }
/** Puts every lamp back to its rest. */
export function sleep() { off.fill(-Infinity); seen.fill(-Infinity); }
setRest();
sleep();

// Wakes these lamps. Returns true when a new one wakes.
function rouse(now: number, lamps: number[]): boolean {
  let fresh = false;
  for (const i of lamps) {
    if (off[i] <= now) fresh = true;
    off[i] = now + SENSE.stay;
  }
  return fresh;
}
/** A touch on ring i of level l at an angle, at now in seconds: that lamp and the two beside it wake. */
export const wakeAt = (now: number, l: number, i: number, a: number) => rouse(now, [-1, 0, 1].map(s => lampAt(l, i, a + s * 2 * Math.PI / arcsOf(i))));
/** The camera stands at bearing az in degrees: the lamps that look at it wake. */
export const wakeTurn = (now: number, az: number) => rouse(now, Array.from({ length: LEVELS * RINGS }, (_, n) => lampAt(Math.floor(n / RINGS), n % RINGS, az * Math.PI / 180)));
/** The time when the next woken lamp goes off, or Infinity. */
export function due(now: number): number {
  let t = Infinity;
  for (const v of off) if (v > now) t = Math.min(t, v);
  return t;
}

/** Writes the level that each lamp goes to, 0 to 1. lit: the lamps over the asked cars, or null at rest. */
export function wanted(out: Float32Array, now: number, lit: number[] | null) {
  for (let i = 0; i < LAMPS; i++) {
    if (!lit) { out[i] = off[i] > now || rests[i] ? 1 : 0; continue; }
    if (lit.includes(i)) seen[i] = now;
    out[i] = now - seen[i] < SENSE.trail ? 1 : 0;
  }
}
