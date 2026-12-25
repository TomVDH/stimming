// The lamp sensors: which strips are on. Most sleep at rest.
// A strip wakes near the pointer, where a turn passes, and round each chosen car.
// Strip i is bay b on floor f in row r: i = (r * F + f) * B + b. Pure: no three.js, no DOM.
import { RULE } from '../sense.ts';
import { B, ENTRIES, EXITS, F, R } from './dims.ts';

/** The share of strips on at rest, and the seconds that a woken strip and one behind the car stay on. */
export const SENSE = { ...RULE };

const N = B * F * R;
const bay = (i: number) => i % B, floor = (i: number) => ((i / B) | 0) % F, row = (i: number) => (i / (B * F)) | 0;
// Two rows share a beam line, so their strips wake together.
const pair = (r: number) => r >> 1;

// The order in which strips join the rest: the doors first, then scattered ones, far apart.
const order: number[] = [...EXITS, ...ENTRIES];
{
  const mixed = Array.from({ length: N }, (_, i) => i).sort((a, b) => scatter(a) - scatter(b));
  for (const gap of [3, 2, 1]) for (const i of mixed) {
    if (order.every(o => o !== i && (pair(row(o)) !== pair(row(i)) || Math.hypot(bay(o) - bay(i), floor(o) - floor(i)) >= gap))) order.push(i);
  }
  for (const i of mixed) if (!order.includes(i)) order.push(i);
}
function scatter(i: number) {
  const h = Math.imul(i + 1, 0x9e3779b1);
  return (Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0) / 4294967296;
}

const rests = new Uint8Array(N), awake = new Uint8Array(N), seen = new Float64Array(N);
// The time of the last touch, and true while a car is on its way.
let last = 0, busy = false;

/** Sets how many strips are on at rest, from SENSE.rest. */
export function setRest() {
  rests.fill(0);
  for (const i of order.slice(0, Math.round(SENSE.rest * N))) rests[i] = 1;
}
/** Puts every strip back to its rest. */
export function sleep() {
  awake.fill(0);
  seen.fill(-Infinity);
  busy = false;
}
setRest();
sleep();

// Wakes the strips of row r and its pair that near() takes. Returns true when a new one wakes.
function rouse(now: number, r: number, near: (b: number, f: number) => boolean): boolean {
  if (busy) return false;
  last = now;
  let fresh = false;
  for (let i = 0; i < N; i++) if (!awake[i] && pair(row(i)) === pair(r) && near(bay(i), floor(i))) { awake[i] = 1; fresh = true; }
  return fresh;
}
/** A touch on slot i at now, in seconds: the box and those beside it wake. */
export const wakeBox = (now: number, i: number) => rouse(now, row(i), (b, f) => Math.max(Math.abs(b - bay(i)), Math.abs(f - floor(i))) <= 1);
/** A turn of the camera to a bearing in degrees: the bay that it passes wakes, on every floor. */
export function wakeTurn(now: number, az: number): boolean {
  const a = az * Math.PI / 180, at = Math.min(B - 1, Math.floor((Math.sin(a) + 1) / 2 * B));
  return rouse(now, Math.cos(a) < 0 ? R - 1 : 0, b => b === at);
}

// The woken strips go off bay by bay, and the exits' bay is last.
const NEXT = 0.25;
const offAt = (i: number) => last + SENSE.stay + (B - 1 - bay(i)) * NEXT;
/** The time when the next woken strip goes off, or Infinity. */
export function due(): number {
  let t = Infinity;
  for (let i = 0; i < N; i++) if (awake[i]) t = Math.min(t, offAt(i));
  return t;
}

/** Writes the level that each strip goes to, 0 to 1. cars holds the bay, floor and row of each chosen car. */
export function wanted(out: Float32Array, now: number, cars: { x: number; y: number; z: number }[]) {
  const on = cars.length > 0, done = busy && !on;
  if (on && !busy) sleep();
  busy = on;
  if (done) for (const i of [...EXITS, ...ENTRIES]) wakeBox(now, i);
  for (let i = 0; i < N; i++) {
    if (on) {
      // Between two boxes, both strips light the car.
      let near = 0;
      for (const c of cars) near = Math.max(near, Math.max(0, 1 - Math.abs(c.x - bay(i))) * Math.max(0, 1 - Math.abs(c.y - floor(i))) * Math.max(0, 1 - Math.abs(c.z - row(i))));
      if (near > 0.5) seen[i] = now;
      out[i] = now - seen[i] < SENSE.trail ? 1 : Math.min(1, 1.6 * near);
      continue;
    }
    if (awake[i] && now >= offAt(i)) awake[i] = 0;
    out[i] = awake[i] || rests[i];
  }
}
