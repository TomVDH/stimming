// The lamp sensors of the Sky garage: which lamps are on. Each car's room, each living room and each car lift has one.
// A few rooms of cars are lit at rest. A living room is lit while its owner is at home and awake.
// Pure: no three.js, no DOM.
import { RULE } from '../sense.ts';
import { FLATS, FLOORS, levelOf, sideOf } from './dims.ts';

/** The lamps of the cars' rooms come first, then those of the living rooms, then those of the two car lifts. */
export const LAMPS = 2 * FLATS + 2;
/** The share of the cars' rooms lit at rest, the seconds that a woken lamp and one behind a car stay on, and the share of owners who are awake. */
export const SENSE = { ...RULE, awake: 0.62 };

const rests = new Uint8Array(LAMPS), off = new Float64Array(LAMPS), seen = new Float64Array(LAMPS);
/** Sets how many lamps are on at rest, spread evenly over the tower. */
export function setRest() {
  const share = (i: number) => ((i * 0.618033989 + 0.13) % 1);
  for (let i = 0; i < FLATS; i++) rests[i] = +(share(i) < SENSE.rest);
}
/** Puts every lamp back to its rest. */
export function sleep() { off.fill(-Infinity); seen.fill(-Infinity); }
setRest();
sleep();

// Wakes the lamps that near() takes. Returns true when a new one wakes.
function rouse(now: number, near: (n: number) => boolean): boolean {
  let fresh = false;
  for (let n = 0; n < FLATS; n++) if (near(n)) { if (off[n] <= now) fresh = true; off[n] = now + SENSE.stay; }
  return fresh;
}
/** A touch at flat i, at now in seconds: its lamp and those of the next floors wake. */
export const wakeAt = (now: number, i: number) => rouse(now, n => sideOf(n) === sideOf(i) && Math.abs(levelOf(n) - levelOf(i)) <= 1);
/** The camera stands at bearing az in degrees: one floor wakes. A full turn passes them all. */
export const wakeTurn = (now: number, az: number) => rouse(now, n => levelOf(n) === ((Math.round(az / 360 * FLOORS) % FLOORS) + FLOORS) % FLOORS);
/** The time when the next woken lamp goes off, or Infinity. */
export function due(now: number): number {
  let t = Infinity;
  for (const v of off) if (v > now) t = Math.min(t, v);
  return t;
}
/** Writes the level that each lamp goes to, 0 or 1. lit: the flats that a side works for, or null at rest. home: 1 while an owner is there. */
export function wanted(out: Float32Array, now: number, lit: (side: number) => number[] | null, home: ArrayLike<number>) {
  for (let n = 0; n < FLATS; n++) {
    const own = lit(sideOf(n));
    if (own?.includes(n)) seen[n] = now;
    out[n] = +(own ? now - seen[n] < SENSE.trail : rests[n] || off[n] > now);
    // Someone who has just come home puts the light on.
    out[FLATS + n] = +(home[n] && ((n * 0.754877666 + 0.31) % 1 < SENSE.awake || now - seen[n] < 60));
  }
  for (const s of [0, 1]) out[2 * FLATS + s] = +!!lit(s);
}
