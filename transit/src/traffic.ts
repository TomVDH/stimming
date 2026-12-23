// The road traffic: lanes, lights and followers. Pure: no three.js here.
import { AVENUE, BLOCK, DOOR, FAR, FAR_BACK, FAR_FRONT, LANES, STRIP } from './dims.ts';
import type { Lanes } from './dims.ts';

/** Each group has its own green. The left turns have the junction to themselves. */
export type Group = 'main' | 'mainLeft' | 'avenue' | 'avenueLeft';
/** A path: a start, a heading, and at most one turn. turn is 1 to the right, -1 to the left. Lengths in metres. */
export interface Path {
  x: number; z: number; dx: number; dz: number; straight: number; turn: 1 | -1; r: number; after: number;
  // The stop line, and the point where the rear leaves the junction.
  line: number; clear: number;
  group: Group;
  // The lane that it comes from and the lane that it goes to.
  from: string; to: string;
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
const TIGHT = 6, WIDE = 12;
function path(h: Heading, lane: keyof Lanes, way: 'on' | 'right' | 'left'): Path {
  const a = ARMS[h], o = a.lanes[lane], main = a.along === 'x';
  const p = { x: main ? a.start : o, z: main ? o : a.start, dx: main ? a.sign : 0, dz: main ? 0 : a.sign, line: (a.stop - a.start) * a.sign, from: `${h} ${lane}` };
  if (way === 'on') return { ...p, straight: (a.end - a.start) * a.sign, turn: 1, r: 0, after: 0, clear: (a.past - a.start) * a.sign, group: main ? 'main' : 'avenue', to: `${h} ${lane}` };
  const b = ARMS[a[way]], r = way === 'right' ? TIGHT : WIDE, straight = (b.lanes[lane] - a.start) * a.sign - r;
  return { ...p, straight, turn: way === 'right' ? 1 : -1, r, after: (b.end - o) * b.sign - r, clear: straight + r * Math.PI / 2 + (a[way] === 'north' ? o - r - TRAMS : 0),
    group: way === 'left' ? (main ? 'mainLeft' : 'avenueLeft') : main ? 'main' : 'avenue', to: `${a[way]} ${lane}` };
}
// No right turn off the main road over the tram tracks.
const arm = (h: Heading) => ({ kerb: path(h, 'kerb', 'on'), right: path(h, 'kerb', 'right'), mid: path(h, 'mid', 'on'), left: path(h, 'inner', 'left') });
const E = arm('east'), W = arm('west'), N = arm('north'), S = arm('south');
export const PATHS = {
  eastKerb: E.kerb, eastRight: E.right, eastMid: E.mid, eastLeft: E.left, westKerb: W.kerb, westMid: W.mid, westLeft: W.left,
  northKerb: N.kerb, northRight: N.right, northMid: N.mid, northLeft: N.left, southKerb: S.kerb, southRight: S.right, southMid: S.mid, southLeft: S.left,
};
export type PathId = keyof typeof PATHS;
export const IDS = Object.keys(PATHS) as PathId[];
export const lengthOf = (p: Path) => p.straight + p.r * Math.PI / 2 + p.after;

export interface Pose { x: number; z: number; dx: number; dz: number }
/** The point and heading at s metres along a path. It runs on past both ends. */
export function pose(id: PathId, s: number, out: Pose = { x: 0, z: 0, dx: 1, dz: 0 }): Pose {
  const p = PATHS[id], a = p.r ? Math.min(Math.max(s - p.straight, 0) / p.r, Math.PI / 2) : 0;
  const run = p.r ? Math.min(s, p.straight) : s, past = p.r ? Math.max(0, s - p.straight - p.r * Math.PI / 2) : 0;
  // The right of a heading (dx, dz) is (-dz, dx).
  const rx = -p.dz * p.turn, rz = p.dx * p.turn, sin = Math.sin(a), cos = Math.cos(a);
  out.dx = p.dx * cos + rx * sin;
  out.dz = p.dz * cos + rz * sin;
  out.x = p.x + p.dx * (run + p.r * sin) + rx * p.r * (1 - cos) + out.dx * past;
  out.z = p.z + p.dz * (run + p.r * sin) + rz * p.r * (1 - cos) + out.dz * past;
  return out;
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
function bond(a: Path, b: Path): Bond | null {
  if (a === b) return { upTo: Infinity, from: Infinity, shift: 0 };
  // Paths from one lane part where the first of them turns.
  if (a.from === b.from) return { upTo: Math.min(...[a, b].filter(p => p.r).map(p => p.straight)) + 4, from: Infinity, shift: 0 };
  // Paths to one lane share its end.
  if (a.to === b.to) return { upTo: -Infinity, from: lengthOf(b) - Math.min(...[a, b].filter(p => p.r).map(p => p.after)) - 3, shift: lengthOf(a) - lengthOf(b) };
  return null;
}
const BONDS = Object.fromEntries(IDS.map(a => [a, Object.fromEntries(IDS.map(b => [b, bond(PATHS[a], PATHS[b])]))])) as Record<PathId, Record<PathId, Bond | null>>;
/** The rear of b on a's path, or null when b is not on it. */
function rearOn(a: Vehicle, b: Vehicle): number | null {
  const k = BONDS[a.path][b.path], rear = b.s - b.long;
  return k && (rear < k.upTo || b.s > k.from) ? rear + k.shift : null;
}

// How many vehicles take each path on every arm.
const SHARE = { main: { mid: 8, left: 4, right: 2 }, avenue: { mid: 6, left: 4, right: 2, kerb: 4 } };
export function makeTraffic(seed = 7) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const all: Vehicle[] = [];
  let t = 0;
  const put = (path: PathId, kind: Kind) => all.push({ kind, paint: Math.floor(next() * 4), path, s: -1e3, v: 0, long: LONG[kind], wait: 0, door: 0, served: false, out: true });
  const small = (): Kind => next() < 0.18 ? 'van' : 'car';
  for (let i = 0; i < 8; i++) {
    for (const h of ['east', 'west', 'north', 'south'] as const) {
      const n: Partial<Record<'mid' | 'left' | 'right' | 'kerb', number>> = h === 'east' || h === 'west' ? SHARE.main : SHARE.avenue;
      if (i < n.kerb!) put(`${h}Kerb`, small());
      if (i < n.right! && h !== 'west') put(`${h}Right`, small());
      if (i < n.mid!) put(`${h}Mid`, small());
      if (i < n.left!) put(`${h}Left`, small());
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
    if (p.r && a.s < p.straight + p.r * Math.PI / 2) top = Math.min(top, Math.sqrt(DRIVE.side * p.r + 2 * Math.max(0, p.straight - a.s)));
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
