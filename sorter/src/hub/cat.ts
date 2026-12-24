// A cat sleeps on one carrier and rides its loop all day.
// This file has the carrier, the sleep and the camera, with no drawing code.
import { LAP, LOOPS, PITCH, STRAIGHT, ARC, hash, loopAt, spot } from './flow.ts';
import { smooth } from './fall.ts';

// This carrier takes no box on either lap, and only low boxes ride ahead of it.
export const CAT = { l: 1, c: 434 };

const turnOf = (d: number) => ((d % LAP) + LAP) % LAP;
/** The metres from the start of the loop to the cat. */
export const catWay = (run: number) => turnOf(CAT.c * PITCH + run);
/** The cat's place at way d. Its heading turns on through the whole lap. */
export function catAt(d: number, out = spot()) {
  loopAt(CAT.l, d, out);
  if (turnOf(d) >= STRAIGHT + ARC) out.yaw += Math.PI;
  return out;
}

// --- The sleep ---
export interface Sleep { breath: number, ears: [number, number], tail: number }
const BREATH = 3.6, EAR = 7, TAIL = 11;
const pulse = (t: number, long: number) => t > 0 && t < long ? Math.sin(Math.PI * t / long) ** 2 : 0;
/** One moment of the sleep, t seconds on. A calm cat only breathes. */
export function sleepAt(t: number, calm: boolean, out: Sleep): Sleep {
  const b = (t % BREATH) / BREATH;
  // The breath goes in faster than it goes out, then rests.
  out.breath = b < 0.36 ? smooth(b / 0.36) : 1 - smooth((b - 0.36) / 0.5);
  const e = Math.floor(t / EAR), at = t - e * EAR - 0.5 - 5 * hash(e, 3, 1), side = hash(e, 7, 2) < 0.5 ? 0 : 1;
  out.ears[side] = calm ? 0 : pulse(at, 0.17) + 0.7 * pulse(at - 0.24, 0.17);
  out.ears[1 - side] = 0;
  const w = Math.floor(t / TAIL), on = t - w * TAIL - 1 - 6 * hash(w, 5, 4);
  out.tail = calm ? 0 : pulse(on, 2.6);
  return out;
}

// --- The camera ---
type V = [number, number, number];
const here = spot();
// A calm camera stands over the track, and the cat rides up to it.
// It moves on once in this many metres.
const STEP = 12;
/** Sets the eye and its aim. The eye goes ahead of the cat and swings slowly round it. */
export function catEye(calm: boolean, run: number, t: number, eye: V, look: V) {
  const d = catWay(run);
  if (calm) {
    const end = (Math.floor(d / STEP) + 1) * STEP;
    catAt(end + 1.8, here);
    eye[0] = here.x; eye[1] = here.y + 1.3; eye[2] = here.z;
    catAt(end - 3.2, here);
    look[0] = here.x; look[1] = eye[1] - 0.36 * Math.hypot(eye[0] - here.x, eye[2] - here.z); look[2] = here.z;
    return;
  }
  catAt(d, here);
  const a = here.yaw - 0.2 + 0.32 * Math.sin(t * 0.11), far = 1.42;
  eye[0] = here.x - far * Math.sin(a); eye[1] = here.y + 0.7; eye[2] = here.z - far * Math.cos(a);
  look[0] = here.x; look[1] = here.y + 0.1; look[2] = here.z;
}
/** The floor that the shadow map covers: behind the cat and far ahead of it. */
export function catArea(run: number): [number, number, number, number] {
  const cx = LOOPS[CAT.l], { z, yaw } = catAt(catWay(run), here), on = Math.cos(yaw) > 0;
  return [cx - 26, cx + 26, on ? z - 62 : z - 24, on ? z + 24 : z + 62];
}
