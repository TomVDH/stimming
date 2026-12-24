// The road traffic: lanes, lights and followers. Pure: no three.js here.
import { AVENUE, BLOCK, DOOR, FAR, FAR_BACK, FAR_FRONT, LANES, RING, STRIP } from './dims.ts';
import type { Lanes } from './dims.ts';

/** Each group has its own green. The left turns have the junction to themselves. */
export type Group = 'main' | 'mainLeft' | 'avenue' | 'avenueLeft';
/** A line (r 0) or a bend: its start on the path, the point and heading there, and its length. turn is 1 to the right, -1 to the left. */
interface Seg { s: number; x: number; z: number; dx: number; dz: number; long: number; r: number; turn: 1 | -1 }
/** A path: lines and bends in a chain, from the point x, z. Lengths in metres. */
export interface Path {
  x: number; z: number; long: number; segs: Seg[];
  // The stop line, and the point where the rear leaves the junction.
  line: number; clear: number;
  group: Group;
}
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
const [K0, K1] = AVENUE.kerb, [R0, R1] = STRIP.road;
/** Where a front bumper stops, by heading: x for east and west, z for north and south. */
export const STOP = { east: K0 - 4.4, west: K1 + 4.4, north: BLOCK.front - 0.5, south: -21.8 };
// North of this z, a vehicle is clear of the tram tracks.
const TRAMS = STRIP.trams[1] - 0.8;
// The four headings: the start and the end along the way, the stop, the junction's far edge, and the lanes.
interface Arm { along: 'x' | 'z'; sign: 1 | -1; start: number; end: number; stop: number; past: number; lanes: Lanes; right: Heading; left: Heading }
type Heading = 'east' | 'west' | 'north' | 'south';
const ARMS: Record<Heading, Arm> = {
  east: { along: 'x', sign: 1, start: 2 - FAR, end: FAR - 2, stop: STOP.east, past: K1, lanes: LANES.right, right: 'south', left: 'north' },
  west: { along: 'x', sign: -1, start: FAR - 2, end: 2 - FAR, stop: STOP.west, past: K0, lanes: LANES.left, right: 'north', left: 'south' },
  north: { along: 'z', sign: -1, start: FAR_FRONT - 2, end: FAR_BACK + 2, stop: STOP.north, past: TRAMS, lanes: AVENUE.north, right: 'east', left: 'west' },
  south: { along: 'z', sign: 1, start: FAR_BACK + 2, end: FAR_FRONT - 2, stop: STOP.south, past: R0, lanes: AVENUE.south, right: 'west', left: 'east' },
};
// A right turn is tight; a left turn is wide, so that two opposite ones pass each other.
// A lane change bends gently.
const TIGHT = 6, WIDE = 12, EASY = 25;
/** Draws a path piece by piece. */
function pen(x: number, z: number, dx: number, dz: number) {
  const segs: Seg[] = [], at = { x, z, dx, dz, s: 0 };
  function add(long: number, r: number, turn: 1 | -1) {
    if (long < 1e-6) return;
    const g = { ...at, long, r, turn }, p = along(g, long, { x: 0, z: 0, dx: 1, dz: 0 });
    segs.push(g);
    Object.assign(at, p, { s: at.s + long });
  }
  return {
    at, segs,
    /** Goes straight on to this x or z. */
    to: (v: number) => add((v - (at.dx ? at.x : at.z)) * (at.dx + at.dz), 0, 1),
    bend: (turn: 1 | -1, r: number, a = Math.PI / 2) => add(r * a, r, turn),
  };
}
type Pen = ReturnType<typeof pen>;
// Runs half round the ring, on the right of its island.
function ring(p: Pen, r: number) {
  const x = RING.join - Math.abs(p.at.x - RING.x), a = Math.acos(x / (r + RING.join));
  p.to(RING.z - p.at.dz * Math.sin(a) * (r + RING.join));
  p.bend(1, RING.join, a);
  p.bend(-1, r, 2 * a);
  p.bend(1, RING.join, a);
  // The bends add up to none, so the heading is exact again.
  p.at.dx = 0;
  p.at.dz = Math.sign(p.at.dz);
}
function path(h: Heading, lane: keyof Lanes, way: 'on' | 'right' | 'left'): Path {
  const a = ARMS[h], main = a.along === 'x', south = h === 'south', o = a.lanes[south && lane === 'kerb' ? 'mid' : lane];
  const p = main ? pen(a.start, o, a.sign, 0) : pen(o, a.start, 0, a.sign);
  if (south) ring(p, lane === 'inner' ? RING.inner : RING.outer);
  if (south && lane === 'kerb') {
    // Two lanes leave the ring; the kerb lane opens beside them.
    const bend = Math.acos(1 - Math.abs(a.lanes.mid - a.lanes.kerb) / (2 * EASY));
    p.bend(1, EASY, bend);
    p.bend(-1, EASY, bend);
    p.at.x = a.lanes.kerb;
    p.at.dx = 0;
    p.at.dz = 1;
  }
  p.to(a.stop);
  const line = p.at.s, finish = (to: Heading) => { if (to === 'north') ring(p, lane === 'inner' ? RING.inner : RING.outer); p.to(ARMS[to].end); };
  let clear: number;
  if (way === 'on') { p.to(a.past); clear = p.at.s; finish(h); } else {
    const b = ARMS[a[way]], r = way === 'right' ? TIGHT : WIDE;
    p.to(b.lanes[lane] - a.sign * r);
    p.bend(way === 'right' ? 1 : -1, r);
    clear = p.at.s + (a[way] === 'north' ? p.at.z - TRAMS : 0);
    // A right angle ends on an axis.
    p.at.dx = Math.round(p.at.dx);
    p.at.dz = Math.round(p.at.dz);
    finish(a[way]);
  }
  const { x, z } = p.segs[0];
  return { x, z, long: p.at.s, segs: p.segs, line, clear, group: way === 'left' ? (main ? 'mainLeft' : 'avenueLeft') : main ? 'main' : 'avenue' };
}
// No right turn off the main road over the tram tracks. The avenue's kerb lane to the back turns right only.
const E = 'east', W = 'west', N = 'north', S = 'south';
export const PATHS = {
  eastKerb: path(E, 'kerb', 'on'), eastRight: path(E, 'kerb', 'right'), eastMid: path(E, 'mid', 'on'), eastLeft: path(E, 'inner', 'left'),
  westKerb: path(W, 'kerb', 'on'), westMid: path(W, 'mid', 'on'), westLeft: path(W, 'inner', 'left'),
  northRight: path(N, 'kerb', 'right'), northMid: path(N, 'mid', 'on'), northLeft: path(N, 'inner', 'left'),
  southKerb: path(S, 'kerb', 'on'), southRight: path(S, 'kerb', 'right'), southMid: path(S, 'mid', 'on'), southLeft: path(S, 'inner', 'left'),
};
export type PathId = keyof typeof PATHS;
export const IDS = Object.keys(PATHS) as PathId[];
export const lengthOf = (p: Path) => p.long;

/** The point and heading at s metres along a path. It runs on past both ends. */
export function pose(id: PathId, s: number, out: Pose = { x: 0, z: 0, dx: 1, dz: 0 }): Pose {
  const { segs } = PATHS[id];
  let i = segs.length - 1;
  while (i && segs[i].s > s) i--;
  return along(segs[i], s - segs[i].s, out);
}

/** The lights: seconds of green for each group in turn, then yellow, then all red. */
export const LIGHTS = { green: { main: 20, mainLeft: 9, avenue: 16, avenueLeft: 9 } as Record<Group, number>, yellow: 3, clear: 2 };
const TURNS: Group[] = ['main', 'mainLeft', 'avenue', 'avenueLeft'];
export type Lamp = 'green' | 'yellow' | 'red';
export function lamp(group: Group, t: number): Lamp {
  const gap = LIGHTS.yellow + LIGHTS.clear;
  let u = t % TURNS.reduce((sum, g) => sum + LIGHTS.green[g] + gap, 0);
  for (const g of TURNS) {
    if (g === group) return u < 0 ? 'red' : u < LIGHTS.green[g] ? 'green' : u < LIGHTS.green[g] + LIGHTS.yellow ? 'yellow' : 'red';
    u -= LIGHTS.green[g] + gap;
  }
  return 'red';
}

export type Kind = 'car' | 'van' | 'bus' | 'bendy';
export const LONG: Record<Kind, number> = { car: 4.4, van: 5.4, bus: 12, bendy: 18 };
/** The buses. front is the front bumper from the middle of the first two axles, axle half their distance.
 * All else counts back from the front bumper: the bendy bus's joint and last axle, and the middle of each door.
 * fold is half the length of the bellows. */
export const BUS = { front: 5.65, axle: 2.95, joint: 10.25, last: 14.6, fold: 0.7, doors: { bus: [1.35, 5.85, 10], bendy: [1.35, 5.85, 12.5, 16] } };
/** One vehicle. s is its front bumper on the path. wait counts down at a stop. door is 0 shut to 1 open. */
export interface Vehicle { kind: Kind; paint: number; path: PathId; s: number; v: number; long: number; wait: number; door: number; served: boolean; out: boolean }

// Top speed, pull-away, brakes, headway in seconds, gap at rest, sideways pull in a turn.
const DRIVE = { top: 11, bus: 9.5, a: 1.3, b: 2, head: 1.2, gap: 1.6, side: 2.2 };
/** The bus stops: the front bumper's x, and the seconds at the stop. */
export const HALT = { east: 24, west: 2, time: 14 };
const haltAt = (id: PathId) => id === 'eastKerb' ? HALT.east - PATHS[id].x : PATHS[id].x - HALT.west;

/** Two paths in one lane: on a's scale, b's rear counts before upTo, and b's front counts after from. */
interface Bond { upTo: number; from: number; shift: number }
// How far two chains run as one.
function shared(a: Seg[], b: Seg[]): number {
  let d = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i].r !== b[i].r || a[i].turn !== b[i].turn) break;
    d += Math.min(a[i].long, b[i].long);
    if (Math.abs(a[i].long - b[i].long) > 1e-6) break;
  }
  return d;
}
function bond(i: PathId, j: PathId): Bond | null {
  const a = PATHS[i], b = PATHS[j], p = pose(i, a.long), q = pose(j, b.long);
  if (a === b) return { upTo: Infinity, from: Infinity, shift: 0 };
  // Paths from one lane part; one is free of the other when 2 m lie between them.
  if (a.x === b.x && a.z === b.z) {
    let s = shared(a.segs, b.segs) + 4;
    while (Math.hypot(pose(i, s).x - pose(j, s).x, pose(i, s).z - pose(j, s).z) < 2) s += 0.5;
    return { upTo: s, from: Infinity, shift: 0 };
  }
  // Paths to one lane share its end.
  if (Math.hypot(p.x - q.x, p.z - q.z) < 0.01) return { upTo: -Infinity, from: b.long - shared([...a.segs].reverse(), [...b.segs].reverse()) - 3, shift: a.long - b.long };
  return null;
}
const BONDS = Object.fromEntries(IDS.map(a => [a, Object.fromEntries(IDS.map(b => [b, bond(a, b)]))])) as Record<PathId, Record<PathId, Bond | null>>;
/** The rear of b on a's path, or null when b is not on it. */
function rearOn(a: Vehicle, b: Vehicle): number | null {
  const k = BONDS[a.path][b.path], rear = b.s - b.long;
  return k && (rear < k.upTo || b.s > k.from) ? rear + k.shift : null;
}

// How many vehicles take each path on every arm.
type Share = Partial<Record<'mid' | 'left' | 'right' | 'kerb', number>>;
const SHARE: Record<Heading, Share> = { east: { mid: 8, left: 4, right: 2 }, west: { mid: 8, left: 4 }, north: { mid: 9, left: 4, right: 3 }, south: { mid: 6, left: 4, right: 2, kerb: 4 } };
export function makeTraffic(seed = 7) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const all: Vehicle[] = [];
  let t = 0;
  const put = (path: PathId, kind: Kind) => all.push({ kind, paint: Math.floor(next() * 4), path, s: -1e3, v: 0, long: LONG[kind], wait: 0, door: 0, served: false, out: true });
  const small = (): Kind => next() < 0.18 ? 'van' : 'car';
  for (let i = 0; i < 9; i++) {
    for (const h of ['east', 'west', 'north', 'south'] as const) for (const [way, id] of [['kerb', 'Kerb'], ['right', 'Right'], ['mid', 'Mid'], ['left', 'Left']] as const) {
      if (i < (SHARE[h][way] ?? 0)) put(`${h}${id}` as PathId, small());
    }
    if (i < 3) put('eastKerb', 'bus');
    if (i < 2) put('westKerb', 'bendy');
  }
  // The vehicles in the dark, first come first.
  let queue = [...all];
  // The groups with a vehicle in the junction.
  const inside = new Set<Group>();
  let tram = false;
  const busy = (g: Group) => inside.size > (inside.has(g) ? 1 : 0);

  // The free space ahead of a, and the speed of what stands there.
  const ahead = { gap: 0, v: 0 };
  function look(a: Vehicle) {
    ahead.gap = 1e3;
    ahead.v = a.v;
    for (const b of all) {
      if (b === a || b.out) continue;
      const rear = rearOn(a, b);
      if (rear === null || rear + b.long <= a.s || rear - a.s >= ahead.gap) continue;
      ahead.gap = rear - a.s;
      ahead.v = b.v;
    }
  }
  // A line ahead acts as a vehicle that stands still.
  const block = (d: number) => { if (d < ahead.gap) { ahead.gap = d; ahead.v = 0; } };
  function drive(a: Vehicle, dt: number) {
    const p = PATHS[a.path], bus = a.kind === 'bus' || a.kind === 'bendy';
    look(a);
    const line = p.line - a.s, go = lamp(p.group, t) === 'green' && !busy(p.group);
    // A vehicle that can no longer stop goes through on yellow.
    if (line > 0 && !go && a.v * a.v < 6 * Math.max(line, 0.1)) block(line + 1);
    if (bus && !a.served) {
      const d = haltAt(a.path) - a.s;
      if (a.wait > 0) { a.wait -= dt; a.v = 0; a.served = a.wait <= 0; return; }
      if (d < 0.4 && a.v < 0.4) { a.wait = HALT.time; a.v = 0; return; }
      block(d + DRIVE.gap);
    }
    let top = bus ? DRIVE.bus : DRIVE.top;
    for (const g of p.segs) if (g.r && a.s < g.s + g.long) top = Math.min(top, Math.sqrt(DRIVE.side * g.r + 2 * Math.max(0, g.s - a.s)));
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
    inside.clear();
    // A tram crosses with the main road.
    if (tram) inside.add('main');
    for (const a of all) if (!a.out && a.s > PATHS[a.path].line && a.s - a.long < PATHS[a.path].clear) inside.add(PATHS[a.path].group);
    for (const a of all) if (!a.out) { drive(a, dt); a.door = Math.min(1, Math.max(0, a.door + (a.wait > DOOR.shut ? dt : -dt) / DOOR.time)); }
    for (const a of all) if (!a.out && a.s - a.long > lengthOf(PATHS[a.path])) { a.out = true; a.served = false; a.wait = 0; a.s = -1e3; queue.push(a); }
    for (const a of queue) enter(a);
    if (queue.some(a => !a.out)) queue = queue.filter(a => a.out);
  }
  // The scene opens on full roads.
  for (let i = 0; i < 1000; i++) step(0.1);
  return {
    all, step,
    get t() { return t; },
    /** True when a group has green and the junction is empty of the others. */
    free: (g: Group) => lamp(g, t) === 'green' && !busy(g),
    /** True while a tram is on the avenue, or can no longer stop before it. */
    get tram() { return tram; },
    set tram(on: boolean) { tram = on; if (on) inside.add('main'); },
  };
}
export type Road = ReturnType<typeof makeTraffic>;
