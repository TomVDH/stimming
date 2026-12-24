// Now and then one giant box tips off a bridge, falls slowly and lands on the open floor.
// This file has the timing and the pose, with no drawing code.
import { KINDS } from './goods.ts';
import { ALL, BRIDGES, GROUPS, giants, kindOf, lengthOf, type Giant } from './mega.ts';

// Seconds: slide to the rail, tip over it, fall, drop flat, then the dust settles.
export const FALL = { slide: 2.2, tip: 5.4, drop: 44, flop: 1.1, dust: 32, first: 25, every: 200 };
// The seconds after the landing in which the camera stays.
export const STAY = 15;
const OVER = FALL.slide + FALL.tip;
/** The moment the first edge meets the floor. */
export const HIT = OVER + FALL.drop;
export const END = HIT + FALL.flop + FALL.dust;

// The far belt of the eleventh deck's bridge. It runs toward plus x.
const BRIDGE = BRIDGES.findIndex(b => b.z === -308);
const BELT = GROUPS.bridges[2 * BRIDGE], LINE = ALL.indexOf(BELT), LONG = lengthOf(BELT);
const TOP = BELT.run!.at[1], FROM = BELT.run!.at[0];
// The bridge's hand rail, where the box turns over.
export const RAIL = { y: TOP + 1.06, z: BRIDGES[BRIDGE].z - 5.94 };
// The box lands here, on the open floor past the loops.
export const SPOT = { x: 0, z: -323 };
// The angle it has at the rail, and the tilt it lands with.
const TIPPED = 1.9, TILT = 0.24, RATE = 0.26, TURN = 2 * Math.PI;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
// A curve from a to b in long seconds, with a set speed at each end.
export function curve(t: number, long: number, a: number, va: number, b: number, vb: number) {
  const k = clamp(t / long), k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * long * va + (3 * k2 - 2 * k3) * b + (k3 - k2) * long * vb;
}

export interface Falling { i: number, half: [number, number, number], yaw: number, speed: number, x0: number }
// The turn is about x, then z, then y.
export interface Pose { x: number, y: number, z: number, pitch: number, yaw: number, roll: number }
export const pose = (): Pose => ({ x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0 });
type V = [number, number, number];
// One of the eight corners, from the middle of the box.
export function corner(p: Pose, half: V, i: number, out: V): V {
  const x = i & 1 ? half[0] : -half[0], y = i & 2 ? half[1] : -half[1], z = i & 4 ? half[2] : -half[2];
  const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), cr = Math.cos(p.roll), sr = Math.sin(p.roll), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch);
  const x1 = x * cy + z * sy, z1 = z * cy - x * sy, x2 = x1 * cr - y * sr, y2 = x1 * sr + y * cr;
  out[0] = x2; out[1] = y2 * cp + z1 * sp; out[2] = z1 * cp - y2 * sp;
  return out;
}
const c: V = [0, 0, 0], low: V = [0, 0, 0];
// The lowest corner, from the middle of the box.
function lowest(p: Pose, half: V) {
  low[1] = Infinity;
  for (let i = 0; i < 8; i++) if (corner(p, half, i, c)[1] < low[1]) { low[0] = c[0]; low[1] = c[1]; low[2] = c[2]; }
  return low;
}

// The seconds in which the push of the belt dies, and in which the fall gains speed.
const DRIFT = 2.5, GAIN = 8;
// A fast belt lets go of the box earlier, so it lands in one place.
export const letGo = (speed: number) => SPOT.x - speed * (OVER + DRIFT);
const edge = pose();
// The box turns about the rail, and its side slides out over it until the box is free.
function tipAt(b: Falling, t: number, out: Pose) {
  const u = clamp(t / FALL.tip), reach = reachOf(b), rise = b.half[1] - (RAIL.y - TOP) * (1 - 1.1 * u * u);
  out.pitch = curve(t, FALL.tip, 0, 0, TIPPED, RATE);
  out.z = RAIL.z + reach * Math.cos(out.pitch) - rise * Math.sin(out.pitch);
  out.y = RAIL.y + reach * Math.sin(out.pitch) + rise * Math.cos(out.pitch);
  return out;
}
// Half the depth of the box across the belt.
const reachOf = (b: Falling) => b.half[0] * Math.abs(Math.sin(b.yaw)) + b.half[2] * Math.abs(Math.cos(b.yaw));
/** Where the box is, t seconds after it starts to slide. */
export function fallAt(b: Falling, t: number, out: Pose): Pose {
  const { half, speed } = b, s = t - OVER;
  // It keeps the belt's speed on the bridge and loses it in the air.
  out.x = b.x0 + speed * Math.min(t, OVER) + (s > 0 ? speed * DRIFT * (1 - Math.exp(-Math.min(s, FALL.drop) / DRIFT)) : 0);
  out.yaw = b.yaw; out.roll = 0;
  if (t < FALL.slide) {
    const z0 = BELT.run!.at[2];
    out.pitch = 0; out.y = TOP + half[1]; out.z = z0 + (RAIL.z + reachOf(b) - z0) * smooth(t / FALL.slide);
    return out;
  }
  if (s < 0) return tipAt(b, t - FALL.slide, out);
  // The fall takes over at the speed of the tip.
  tipAt(b, FALL.tip - 0.01, edge);
  const y0 = edge.y, z0 = edge.z;
  tipAt(b, FALL.tip, out);
  const y1 = out.y, z1 = out.z, vz = (z1 - z0) / 0.01, vy = (y0 - y1) / 0.01;
  const k = Math.min(1, s / FALL.drop);
  out.yaw = b.yaw + 0.5 * smooth(k);
  if (t <= HIT) {
    out.pitch = curve(s, FALL.drop, TIPPED, RATE, TURN - TILT, 0.06);
    out.roll = 0.16 * Math.sin(Math.PI * k) ** 2;
    out.z = curve(s, 11, z1, vz, SPOT.z, 0);
    // It gains speed for GAIN seconds, then falls at one speed.
    edge.pitch = TURN - TILT; edge.yaw = b.yaw + 0.5; edge.roll = 0;
    const deep = y1 + lowest(edge, half)[1], end = (deep - vy * GAIN / 2) / (FALL.drop - GAIN / 2);
    out.y = y1 - (s < GAIN ? vy * s + (end - vy) * s * s / (2 * GAIN) : (vy + end) * GAIN / 2 + end * (s - GAIN));
    return out;
  }
  // It falls flat about the corner it lands on, then rocks once.
  const f = t - HIT, tilt = f < FALL.flop ? TILT * (1 - (f / FALL.flop) ** 2) : -0.016 * Math.sin(Math.PI * clamp((f - FALL.flop) / 0.6));
  out.pitch = TURN - TILT;
  lowest(out, half);
  const ex = out.x + low[0], ez = SPOT.z + low[2];
  out.pitch = TURN - Math.max(1e-4, tilt);
  lowest(out, half);
  out.x = ex - low[0]; out.z = ez - low[2]; out.y = -low[1];
  if (tilt < 0) { out.pitch = TURN - tilt; out.y = -lowest(out, half)[1]; }
  return out;
}

// --- The event ---
type Phase = 'idle' | 'ride' | 'off';
export const fall = { phase: 'idle' as Phase, t: 0, wait: FALL.first, box: null as Falling | null, rider: null as (Giant & { i: number }) | null, pose: pose() };
const RIDERS = giants().map((g, i) => ({ ...g, i })).filter(g => g.line === LINE && kindOf(g) !== 3 && kindOf(g) !== 0);
// Boxes off the belt, and the belt metres at which each place is back at the start.
const gone: { i: number, until: number }[] = [];
const along = (g: Giant, belt: number) => (((belt + g.at) % LONG) + LONG) % LONG;

type Show = (i: number, on: boolean) => void;
/** True while a camera that runs by itself shows the fall. */
export const falling = () => fall.phase === 'ride' || (fall.phase === 'off' && fall.t < HIT + STAY);
/** Asks for the next fall now. */
export const hurry = () => { if (fall.phase === 'idle') fall.wait = 0; };
/** Keeps the next fall some seconds away. */
export const holdFall = (s: number) => { fall.wait = Math.max(fall.wait, s); };
export function resetFall(show: Show) {
  for (const g of gone.splice(0)) show(g.i, true);
  Object.assign(fall, { phase: 'idle', t: 0, wait: FALL.first, box: null, rider: null });
}
// The box leaves its belt; x is its place on the bridge.
function leave(g: Giant & { i: number }, x: number, belt: number, speed: number, show: Show) {
  const k = KINDS[kindOf(g)], size = BELT.scale / 2;
  fall.box = { i: g.i, half: [k.w * size, k.h * size, k.d * size], yaw: Math.PI / 2 + g.seed * 0.3 - 0.15, speed, x0: x };
  fall.phase = 'off'; fall.t = 0;
  gone.push({ i: g.i, until: belt + LONG - along(g, belt) });
  show(g.i, false);
}
/** Goes to one second of the fall. The Dev sheet uses it. */
export function seekFall(t: number, belt: number, speed: number, show: Show) {
  hurry();
  if (fall.phase === 'idle') stepFall(0, belt, speed, show);
  if (fall.phase === 'ride') leave(fall.rider!, letGo(speed), belt, speed, show);
  fall.t = t;
}
/** Moves the event on by dt seconds. show() takes a box off its belt or puts it back. */
export function stepFall(dt: number, belt: number, speed: number, show: Show) {
  while (gone.length && belt >= gone[0].until) show(gone.shift()!.i, true);
  if (fall.phase === 'idle') {
    fall.wait -= dt;
    if (fall.wait > 0) return;
    // The first good box that still rides for 3 s before its spot.
    const line = letGo(speed) - FROM - 3 * speed;
    let best = -Infinity;
    for (const g of RIDERS) {
      const at = along(g, belt);
      if (at < line && at > best && !gone.some(o => o.i === g.i)) { best = at; fall.rider = g; }
    }
    fall.phase = 'ride';
  }
  const g = fall.rider!;
  if (fall.phase === 'ride') {
    const at = along(g, belt), k = KINDS[kindOf(g)], size = BELT.scale / 2;
    Object.assign(fall.pose, { x: FROM + at, y: TOP + k.h * size, z: BELT.run!.at[2], pitch: 0, yaw: Math.PI / 2 + g.seed * 0.3 - 0.15, roll: 0 });
    if (FROM + at < letGo(speed)) return;
    leave(g, FROM + at, belt, speed, show);
  } else fall.t += dt;
  fallAt(fall.box!, fall.t, fall.pose);
  if (fall.t > END) { fall.phase = 'idle'; fall.wait = FALL.every; }
}
