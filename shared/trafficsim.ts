// Traffic sim: paths, traffic lights, and drivers who follow each other. Pure: no three.js here.
// Lengths in metres, times in seconds, speeds in metres a second.
// The host owns its vehicles, its rules of the road and its map. Transit hub is the reference.

// ---- Paths ----
/** A line (r 0) or a bend: its start on the path, the point and heading there, and its length. turn is 1 to the right, -1 to the left. */
export interface Seg { s: number; x: number; z: number; dx: number; dz: number; long: number; r: number; turn: 1 | -1 }
/** Lengths in metres. */
export interface Chain { x: number; z: number; long: number; segs: Seg[] }
export interface Pose { x: number; z: number; dx: number; dz: number }
/** The point and heading at d metres on a line or a bend. */
function along(g: Seg, d: number, out: Pose): Pose {
  // The right of a heading (dx, dz) is (-dz, dx).
  const a = g.r ? d / g.r : 0, sin = Math.sin(a), cos = Math.cos(a), rx = -g.dz * g.turn, rz = g.dx * g.turn;
  const on = g.r ? g.r * sin : d, off = g.r * (1 - cos);
  out.dx = g.dx * cos + rx * sin;
  out.dz = g.dz * cos + rz * sin;
  out.x = g.x + g.dx * on + rx * off;
  out.z = g.z + g.dz * on + rz * off;
  return out;
}
/** The point and heading at s metres along a chain. It runs on past both ends. */
export function poseOn({ segs }: Chain, s: number, out: Pose): Pose {
  let i = segs.length - 1;
  while (i && segs[i].s > s) i--;
  return along(segs[i], s - segs[i].s, out);
}
/** Draws a chain piece by piece. */
export function pen(x: number, z: number, dx: number, dz: number) {
  const segs: Seg[] = [], at = { x, z, dx, dz, s: 0 };
  function add(long: number, r: number, turn: 1 | -1) {
    if (long < 1e-6) return;
    const g = { ...at, long, r, turn }, p = along(g, long, { x: 0, z: 0, dx: 1, dz: 0 });
    segs.push(g);
    Object.assign(at, p, { s: at.s + long });
  }
  return {
    at, segs,
    /** Goes straight on to this x or z, and returns the length there. */
    to: (v: number) => { add((v - (at.dx ? at.x : at.z)) * (at.dx + at.dz), 0, 1); return at.s; },
    bend: (turn: 1 | -1, r: number, a = Math.PI / 2) => add(r * a, r, turn),
    /** The bends of a path add up to right angles, so its heading ends on an axis. */
    square() { at.dx = Math.round(at.dx); at.dz = Math.round(at.dz); },
    chain: (): Chain => ({ x: segs[0].x, z: segs[0].z, long: at.s, segs }),
  };
}
export type Pen = ReturnType<typeof pen>;

/** Where a second path lies in the lane of a first one. shift takes its lengths to the first path's. */
export interface Lane { from: number; upTo: number; shift: number }
/**
 * The lane that two paths share, both ways from a point that both pass.
 * s and u are the lengths of that point on the first and on the second path.
 * The paths part when gap metres lie between them. from is -Infinity and upTo is Infinity where they never part.
 */
export function sharedLane(a: Chain, b: Chain, s: number, u: number, gap = 2.4, step = 0.5): Lane {
  const near = (d: number) => { poseOn(a, s + d, P); poseOn(b, u + d, Q); return Math.hypot(P.x - Q.x, P.z - Q.z) < gap; };
  const back = Math.min(s, u), on = Math.min(a.long - s, b.long - u);
  let lo = 0, hi = 0;
  while (lo < back && near(-lo)) lo += step;
  while (hi < on && near(hi)) hi += step;
  return { from: lo < back ? u - lo : -Infinity, upTo: hi < on ? u + hi : Infinity, shift: s - u };
}
const P: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, Q: Pose = { ...P };

// ---- Traffic lights ----
export type Lamp = 'green' | 'yellow' | 'red';
/** The groups in turn, the seconds of green for each, then yellow, then red for all. */
export interface Lights<G extends string> { turns: readonly G[]; green: Record<G, number>; yellow: number; clear: number }
/** The light of one group at time t. One group at most is not red. */
export function lampAt<G extends string>({ turns, green, yellow, clear }: Lights<G>, group: G, t: number): Lamp {
  const gap = yellow + clear;
  let u = t % turns.reduce((sum, g) => sum + green[g] + gap, 0);
  for (const g of turns) {
    if (g === group) return u < 0 ? 'red' : u < green[g] ? 'green' : u < green[g] + yellow ? 'yellow' : 'red';
    u -= green[g] + gap;
  }
  return 'red';
}

// ---- Drivers ----
/** The drivers. head is the headway, and gap the space at rest. pull and brake are how fast a foot changes the pull and the brakes, a second. */
export const TRAFFIC = { head: 1.1, gap: 1.6, pull: 2.5, brake: 9 };
/** The Dev rows: key, label, low, high, step. */
export const TRAFFIC_ROWS = [
  ['head', 'Headway (s)', 0.5, 3, 0.05], ['gap', 'Gap at rest (m)', 0.5, 5, 0.1],
  ['pull', 'Foot: pulls away', 0.5, 8, 0.1], ['brake', 'Foot: brakes', 2, 20, 0.5],
] as const satisfies readonly (readonly [keyof typeof TRAFFIC, string, number, number, number])[];
/** What a kind of vehicle can do: top speed, pull-away, brakes, and the sideways pull that it takes in a bend. */
export interface Moves { top: number; a: number; b: number; side: number }
/** A vehicle on its path. s is its front bumper, a its pull now, keen its driver, about 1, and think the time before it moves off. */
export interface Driver { s: number; v: number; a: number; keen: number; think: number; long: number }
/** The free space before a vehicle, and the speed of what stands or drives there. */
export interface Ahead { gap: number; v: number }
/** A line ahead acts as a vehicle that stands still, d metres on. */
export function block(ahead: Ahead, d: number) { if (d < ahead.gap) { ahead.gap = d; ahead.v = 0; } }
/** The space that a driver wants to what goes ahead. */
const wish = (v: number, ahead: Ahead, k: Moves) => TRAFFIC.gap + Math.max(0, v * TRAFFIC.head + v * (v - ahead.v) / (2 * Math.sqrt(k.a * k.b)));
/** True when a vehicle at speed v stops in d metres with brakes b, after react seconds. Within least metres it counts as there. */
export const canStop = (v: number, d: number, b: number, react: number, least = 0.1) => v * v < 2 * b * Math.max(d - v * react, least);
/** The top speed on a path: a driver slows before a bend, and speeds up when most of the body is out of it. */
export function bendTop(a: Driver, segs: readonly Seg[], k: Moves, top: number): number {
  for (const g of segs) if (g.r && a.s - a.long * 0.6 < g.s + g.long) top = Math.min(top, Math.sqrt(k.side * a.keen * g.r + 1.6 * k.b * Math.max(0, g.s - a.s)));
  return top;
}
/**
 * Moves one vehicle on by dt seconds. rnd gives 0 to 1 for the driver's next pause.
 * The intelligent driver model: https://en.wikipedia.org/wiki/Intelligent_driver_model
 */
export function follow(a: Driver, ahead: Ahead, k: Moves, top: number, dt: number, rnd: () => number) {
  const want = wish(a.v, ahead, k);
  // No driver brakes much harder than the space needs.
  const need = 1.5 * Math.max(0, a.v - ahead.v * 0.8) ** 2 / (2 * Math.max(ahead.gap - 1, 0.1));
  const acc = Math.max(-7, -Math.max(k.b, need), k.a * (1 - (a.v / top) ** 4 - (want / Math.max(ahead.gap, 0.1)) ** 2));
  if (a.v < 0.15 && acc < 0.2) {
    // It stands. The next driver needs a moment to see that the road is free.
    a.v = a.a = 0;
    a.think = 0.3 + 0.5 * rnd();
    return;
  }
  if (a.v === 0 && (a.think -= dt) > 0) return;
  a.a += Math.min(TRAFFIC.pull * dt, Math.max(-TRAFFIC.brake * dt, acc - a.a));
  a.v = Math.max(0, a.v + a.a * dt);
  a.s += a.v * dt;
}
/** The fastest speed to come in with that needs no hard brakes. */
export function comeIn(ahead: Ahead, k: Moves, top = 10): number {
  let v = top;
  while (v > 1 && TRAFFIC.gap + v * TRAFFIC.head + v * (v - ahead.v) / (2 * Math.sqrt(k.a * k.b)) > ahead.gap) v -= 0.5;
  return v;
}
/** Chance from a seed, 0 to 1: the same seed gives the same traffic. */
export function chance(seed: number): () => number { return () => (seed = seed * 16807 % 2147483647) / 2147483647; }
