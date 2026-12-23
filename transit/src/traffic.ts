// The road traffic: lanes, lights and followers. Pure: no three.js here.
import { FAR, FAR_BACK, LANES, SIDE_ST } from './dims.ts';

/** A path: a start, a heading, and at most one right turn. Lengths in metres. */
export interface Path { x: number; z: number; dx: number; dz: number; straight: number; r: number; after: number; line: number; group: 'main' | 'side' | null }
const END = FAR - 2, BACK = FAR_BACK + 2, R = 6, ARC = R * Math.PI / 2;
/** Where a front bumper stops: on the road from the left, from the right, and on the side street. */
export const STOP = { right: -40.4, left: -24.6, side: -21.8 };
const across = (z: number, dir: 1 | -1): Path => ({ x: -dir * END, z, dx: dir, dz: 0, straight: 2 * END, r: 0, after: 0, line: dir > 0 ? STOP.right + END : END - STOP.left, group: 'main' });
export const PATHS = {
  busR: across(LANES.busR, 1),
  carR: across(LANES.carR, 1),
  carL: across(LANES.carL, -1),
  busL: across(LANES.busL, -1),
  // Off the bus lane into the side street.
  turnIn: { ...across(LANES.busL, -1), straight: END - (SIDE_ST.go + R), r: R, after: LANES.busL - R - BACK },
  // Out of the side street into the bus lane.
  turnOut: { x: SIDE_ST.come, z: BACK, dx: 0, dz: 1, straight: LANES.busL - R - BACK, r: R, after: SIDE_ST.come - R + END, line: STOP.side - BACK, group: 'side' },
} satisfies Record<string, Path>;
export type PathId = keyof typeof PATHS;
export const lengthOf = (p: Path) => p.straight + p.r * Math.PI / 2 + p.after;

export interface Pose { x: number; z: number; dx: number; dz: number }
/** The point and heading at s metres along a path. It runs on past both ends. */
export function pose(id: PathId, s: number, out: Pose = { x: 0, z: 0, dx: 1, dz: 0 }): Pose {
  const p: Path = PATHS[id], a = p.r ? Math.min(Math.max(s - p.straight, 0) / p.r, Math.PI / 2) : 0;
  const run = p.r ? Math.min(s, p.straight) : s, past = p.r ? Math.max(0, s - p.straight - p.r * Math.PI / 2) : 0;
  // The right of a heading (dx, dz) is (-dz, dx).
  const rx = -p.dz, rz = p.dx, sin = Math.sin(a), cos = Math.cos(a);
  out.dx = p.dx * cos + rx * sin;
  out.dz = p.dz * cos + rz * sin;
  out.x = p.x + p.dx * (run + p.r * sin) + rx * p.r * (1 - cos) + out.dx * past;
  out.z = p.z + p.dz * (run + p.r * sin) + rz * p.r * (1 - cos) + out.dz * past;
  return out;
}

/** The lights: seconds of green, yellow and all red for each group. */
export const LIGHTS = { main: 24, side: 11, yellow: 3, clear: 3 };
const CYCLE = LIGHTS.main + LIGHTS.side + 2 * (LIGHTS.yellow + LIGHTS.clear);
export type Lamp = 'green' | 'yellow' | 'red';
export function lamp(group: 'main' | 'side', t: number): Lamp {
  const u = (t + (group === 'main' ? 0 : CYCLE - LIGHTS.main - LIGHTS.yellow - LIGHTS.clear)) % CYCLE;
  return u < LIGHTS[group] ? 'green' : u < LIGHTS[group] + LIGHTS.yellow ? 'yellow' : 'red';
}

export type Kind = 'car' | 'van' | 'bus' | 'bendy';
export const LONG: Record<Kind, number> = { car: 4.4, van: 5.4, bus: 12, bendy: 18 };
/** One vehicle. s is its front bumper on the path. wait counts down at a stop. */
export interface Vehicle { kind: Kind; paint: number; path: PathId; s: number; v: number; long: number; wait: number; served: boolean; out: boolean }

// Top speed, pull-away, brakes, headway in seconds, gap at rest, speed in a turn.
const DRIVE = { top: 11, bus: 9.5, a: 1.3, b: 2, head: 1.2, gap: 1.6, turn: 4.5 };
/** The bus stops: the front bumper's x, and the seconds at the stop. */
export const HALT = { busR: 6, busL: 2, time: 14 };
const haltAt = (id: PathId) => id === 'busR' ? HALT.busR + END : id === 'busL' ? END - HALT.busL : 0;
// The path that a vehicle takes after its own ends, out in the dark.
const NEXT: Record<PathId, PathId> = { busR: 'busR', carR: 'carR', carL: 'carL', busL: 'busL', turnIn: 'turnOut', turnOut: 'turnIn' };
// The two paths on the bus lane part at the turn in; the turn out joins it later.
const PART = PATHS.turnIn.straight + 4;
const JOIN = PATHS.turnOut.straight + ARC, SHIFT = END - (SIDE_ST.come - R) - JOIN;

/** The rear of b on a's path, or null when b is not on it. */
function rearOn(a: Vehicle, b: Vehicle): number | null {
  const rear = b.s - b.long;
  if (a.path === b.path) return rear;
  const pair = `${a.path} ${b.path}`;
  if (pair === 'busL turnIn' || pair === 'turnIn busL') return rear < PART ? rear : null;
  if (pair === 'busL turnOut') return b.s > JOIN - 3 ? rear + SHIFT : null;
  if (pair === 'turnOut busL') return b.s > JOIN + SHIFT - 3 ? rear - SHIFT : null;
  return null;
}
const frontOn = (a: Vehicle, b: Vehicle) => rearOn(a, b)! + b.long;

export function makeTraffic(seed = 7) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const all: Vehicle[] = [];
  // The vehicles in the dark, first come first.
  let queue: Vehicle[] = [];
  let t = 0;
  const put = (path: PathId, kind: Kind, s: number) => all.push({ kind, paint: Math.floor(next() * 4), path, s, v: 6, long: LONG[kind], wait: 0, served: s > haltAt(path), out: false });
  const small = (): Kind => next() < 0.18 ? 'van' : 'car';
  for (const id of ['carR', 'carL'] as const) for (let i = 0; i < 13; i++) put(id, small(), 192 - i * 14.5 - next() * 3);
  for (let i = 0; i < 3; i++) put('busR', 'bus', 185 - i * 62);
  for (let i = 0; i < 2; i++) put('busL', 'bendy', 190 - i * 95);
  for (const s of [118, 70, 58, 46]) put('turnIn', small(), s);
  for (let i = 0; i < 6; i++) put('turnOut', small(), 62 - i * 9);

  // The free space ahead of a, and the speed of what stands there.
  const ahead = { gap: 0, v: 0 };
  function look(a: Vehicle) {
    ahead.gap = 1e3;
    ahead.v = a.v;
    for (const b of all) {
      if (b === a || b.out) continue;
      const rear = rearOn(a, b);
      if (rear === null || frontOn(a, b) <= a.s || rear - a.s >= ahead.gap) continue;
      ahead.gap = rear - a.s;
      ahead.v = b.v;
    }
  }
  // A line ahead acts as a vehicle that stands still.
  const block = (d: number) => { if (d < ahead.gap) { ahead.gap = d; ahead.v = 0; } };
  function drive(a: Vehicle, dt: number) {
    const p: Path = PATHS[a.path], bus = a.kind === 'bus' || a.kind === 'bendy';
    look(a);
    const line = p.line - a.s;
    // A vehicle that can no longer stop goes through on yellow.
    if (p.group && line > 0 && lamp(p.group, t) !== 'green' && a.v * a.v < 6 * Math.max(line, 0.1)) block(line + 1);
    if (bus && !a.served) {
      const d = haltAt(a.path) - a.s;
      if (a.wait > 0) { a.wait -= dt; a.v = 0; a.served = a.wait <= 0; return; }
      if (d < 0.4 && a.v < 0.4) { a.wait = HALT.time; a.v = 0; return; }
      block(d + DRIVE.gap);
    }
    let top = bus ? DRIVE.bus : DRIVE.top;
    if (p.r && a.s < p.straight + ARC) top = Math.min(top, Math.sqrt(DRIVE.turn ** 2 + 2 * Math.max(0, p.straight - a.s)));
    // The intelligent driver model: https://en.wikipedia.org/wiki/Intelligent_driver_model
    const want = DRIVE.gap + Math.max(0, a.v * DRIVE.head + a.v * (a.v - ahead.v) / (2 * Math.sqrt(DRIVE.a * DRIVE.b)));
    const acc = DRIVE.a * (1 - (a.v / top) ** 4 - (want / Math.max(ahead.gap, 0.1)) ** 2);
    a.v = Math.max(0, a.v + Math.max(-7, acc) * dt);
    a.s += a.v * dt;
  }
  // A vehicle that waits in the dark comes in when the lane has room.
  function enter(a: Vehicle) {
    // Just behind the start, so that one that came in this step counts as ahead.
    a.s = -0.01;
    look(a);
    if (ahead.gap < 9) return;
    a.v = Math.min(8, ahead.gap * 0.4, ahead.v + 3);
    a.out = false;
  }
  /** Moves the traffic on by dt seconds, at most 0.1. */
  function step(dt: number) {
    t += dt;
    for (const a of all) if (!a.out) drive(a, dt);
    for (const a of all) if (!a.out && a.s - a.long > lengthOf(PATHS[a.path])) { a.path = NEXT[a.path]; a.out = true; a.served = false; a.wait = 0; a.s = -1e3; queue.push(a); }
    for (const a of queue) enter(a);
    if (queue.some(a => !a.out)) queue = queue.filter(a => a.out);
  }
  // The scene opens on traffic that has found its gaps.
  for (let i = 0; i < 900; i++) step(0.05);
  return { all, step, get t() { return t; } };
}
