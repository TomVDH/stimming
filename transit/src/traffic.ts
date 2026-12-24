// The road traffic: lanes, lights and followers. Pure: no three.js here.
import { AVENUE, BLOCK, DOOR, FAR, FAR_BACK, FAR_FRONT, LANES, LEFT, RING, STRIP } from './dims.ts';
import type { Lanes } from './dims.ts';

/** Each group has its own green. The left turns have the junction to themselves. */
export type Group = 'main' | 'mainLeft' | 'avenue' | 'avenueLeft';
/** A line (r 0) or a bend: its start on the path, the point and heading there, and its length. turn is 1 to the right, -1 to the left. */
interface Seg { s: number; x: number; z: number; dx: number; dz: number; long: number; r: number; turn: 1 | -1 }
/** A path: lines and bends in a chain, from the point x, z. Lengths in metres. */
export interface Path {
  x: number; z: number; long: number; segs: Seg[];
  // The stop line, and the point where the rear leaves the junction. Both lie before the start of a path with no junction.
  line: number; clear: number;
  group: Group;
  // The arm by which it comes to the ring, and its length at a point that other paths pass too.
  arm?: 'N' | 'S' | 'W'; east?: number; exit?: number;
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
const QUARTER = Math.PI / 2;
// The bends of a path add up to right angles, so its heading ends on an axis.
function square(p: Pen) {
  p.at.dx = Math.round(p.at.dx);
  p.at.dz = Math.round(p.at.dz);
}
// The bend between an avenue lane, off metres from the middle, and the ring's lane r.
const lean = (off: number, r: number) => Math.acos((RING.join + Math.abs(off)) / (r + RING.join));
/** Runs round the ring, on the right of its island: half round, or a quarter more to the left road. Returns its length at the ring's side. */
function ring(p: Pen, r: number, out = false): number {
  const a = lean(p.at.x - RING.x, r);
  p.to(RING.z - p.at.dz * Math.sin(a) * (r + RING.join));
  p.bend(1, RING.join, a);
  const side = p.at.s + r * a;
  p.bend(-1, r, out ? a + QUARTER : 2 * a);
  if (!out) p.bend(1, RING.join, a);
  square(p);
  return side;
}
const NONE = { line: -1e9, clear: -1e9, group: 'avenue' } as const;
const done = (p: Pen, rest: Omit<Path, 'x' | 'z' | 'long' | 'segs'>): Path => ({ x: p.segs[0].x, z: p.segs[0].z, long: p.at.s, segs: p.segs, ...rest });
/** From the left road round the ring to the back. */
function leftToBack(): Path {
  const p = pen(2 - FAR, LEFT.in.inner, 1, 0), r = RING.inner, a = lean(AVENUE.north.inner - RING.x, r);
  p.to(RING.x);
  const east = p.at.s + r * QUARTER;
  p.bend(-1, r, QUARTER + a);
  p.bend(1, RING.join, a);
  square(p);
  p.to(ARMS.north.end);
  return done(p, { ...NONE, arm: 'W', east });
}
/** From the back to the left road, past the ring. */
function backToLeft(): Path {
  const p = pen(AVENUE.south.mid, ARMS.south.start, 0, 1);
  p.to(LEFT.out.kerb - TIGHT);
  p.bend(1, TIGHT);
  square(p);
  p.to(2 - FAR);
  return done(p, { ...NONE, arm: 'S' });
}
/** A path through the junction. left joins it to the left road: south comes from there, north goes there. */
function path(h: Heading, lane: keyof Lanes, way: 'on' | 'right' | 'left', left = false): Path {
  const a = ARMS[h], main = a.along === 'x', south = h === 'south', o = a.lanes[south && lane === 'kerb' ? 'mid' : lane];
  const p = main ? pen(a.start, o, a.sign, 0) : south && left ? pen(2 - FAR, LEFT.in.kerb, 1, 0) : pen(o, a.start, 0, a.sign);
  let east: number | undefined, exit: number | undefined, arm: Path['arm'];
  if (south) {
    arm = left ? 'W' : 'S';
    if (left) { p.to(o - TIGHT); p.bend(1, TIGHT); square(p); } else ring(p, lane === 'inner' ? RING.inner : RING.outer);
    // Here the lanes from the ring and from the left road are one.
    p.to(-78);
    if (lane !== 'inner') exit = p.at.s;
  }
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
  const line = p.at.s, finish = (to: Heading) => {
    if (to === 'north') { arm = 'N'; east = ring(p, lane === 'inner' ? RING.inner : RING.outer, left); }
    p.to(to === 'north' && left ? 2 - FAR : ARMS[to].end);
  };
  let clear: number;
  if (way === 'on') { p.to(a.past); clear = p.at.s; finish(h); } else {
    const b = ARMS[a[way]], r = way === 'right' ? TIGHT : WIDE;
    p.to(b.lanes[lane] - a.sign * r);
    p.bend(way === 'right' ? 1 : -1, r);
    clear = p.at.s + (a[way] === 'north' ? p.at.z - TRAMS : 0);
    square(p);
    finish(a[way]);
  }
  return done(p, { line, clear, group: way === 'left' ? (main ? 'mainLeft' : 'avenueLeft') : main ? 'main' : 'avenue', arm, east, exit });
}
// No right turn off the main road over the tram tracks. The avenue's kerb lane to the back turns right only.
const E = 'east', W = 'west', N = 'north', S = 'south';
export const PATHS = {
  eastKerb: path(E, 'kerb', 'on'), eastRight: path(E, 'kerb', 'right'), eastMid: path(E, 'mid', 'on'), eastLeft: path(E, 'inner', 'left'), eastOut: path(E, 'inner', 'left', true),
  westKerb: path(W, 'kerb', 'on'), westMid: path(W, 'mid', 'on'), westLeft: path(W, 'inner', 'left'),
  northRight: path(N, 'kerb', 'right'), northMid: path(N, 'mid', 'on'), northLeft: path(N, 'inner', 'left'),
  southKerb: path(S, 'kerb', 'on'), southRight: path(S, 'kerb', 'right'), southMid: path(S, 'mid', 'on'), southLeft: path(S, 'inner', 'left'), southOut: backToLeft(),
  leftKerb: path(S, 'kerb', 'on', true), leftBack: leftToBack(),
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
export const LIGHTS = { green: { main: 20, mainLeft: 12, avenue: 16, avenueLeft: 12 } as Record<Group, number>, yellow: 3, clear: 2 };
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
/** One vehicle. s is its front bumper on the path. a is its pull-away or its brakes now. keen is its driver, about 1. think is the time before it moves off. runs is true when it is too near to stop at the lights. wait counts down at a stop. door is 0 shut to 1 open. */
export interface Vehicle { kind: Kind; paint: number; path: PathId; s: number; v: number; a: number; keen: number; think: number; runs: boolean; long: number; wait: number; door: number; served: boolean; out: boolean }

// Top speed, pull-away, brakes and sideways pull in a turn, for each kind.
const MOVES: Record<Kind, { top: number; a: number; b: number; side: number }> = {
  car: { top: 13.9, a: 2.1, b: 2.4, side: 2.9 }, van: { top: 13, a: 1.7, b: 2.2, side: 2.4 },
  bus: { top: 11.5, a: 1.1, b: 1.5, side: 1.5 }, bendy: { top: 11.5, a: 1, b: 1.4, side: 1.4 },
};
// Speed at a give-way line, headway in seconds, gap at rest, and how fast a foot changes the pull and the brakes.
const DRIVE = { ring: 6.5, head: 1.1, gap: 1.6, pull: 2.5, brake: 9 };
/** The bus stops: the front bumper's x, and the seconds at the stop. */
export const HALT = { east: 24, west: 2, time: 14 };
const haltAt = (id: PathId) => id === 'eastKerb' ? HALT.east - PATHS[id].x : PATHS[id].x - HALT.west;

const P = { x: 0, z: 0, dx: 1, dz: 0 }, Q = { ...P };
const apart = (i: PathId, s: number, j: PathId, u: number) => { pose(i, s, P); pose(j, u, Q); return Math.hypot(P.x - Q.x, P.z - Q.z); };
/** The give-way line of each path that comes to the ring. */
export const GIVE = Object.fromEntries(IDS.map(id => {
  const { arm, clear } = PATHS[id];
  if (!arm) return [id, Infinity];
  let s = arm === 'N' ? clear : 0;
  while (s < PATHS[id].long && Math.hypot(pose(id, s, P).x - RING.x, P.z - RING.z) > RING.out + 1) s += 0.25;
  return [id, s];
})) as Record<PathId, number>;
/** Two paths in one lane: b counts while its front is past from and its rear before upTo. shift takes b's scale to a's. */
interface Bond { from: number; upTo: number; shift: number }
// Two paths part when this many metres lie between them.
const APART = 2.4;
function bond(i: PathId, j: PathId): Bond | null {
  const a: Path = PATHS[i], b: Path = PATHS[j];
  // A point that both pass: the start, the end, the ring's side or its exit.
  const at = ([[0, 0], [a.long, b.long], [a.east, b.east], [a.exit, b.exit]] as const).find(([s, u]) => s !== undefined && u !== undefined && apart(i, s, j, u) < 0.01);
  if (!at) return null;
  const [s, u] = at as readonly [number, number];
  let lo = 0, hi = 0;
  while (lo < Math.min(s, u) && apart(i, s - lo, j, u - lo) < APART) lo += 0.5;
  while (hi < Math.min(a.long - s, b.long - u) && apart(i, s + hi, j, u + hi) < APART) hi += 0.5;
  // A vehicle that still gives way is not in the other's lane yet.
  const line = a.arm && b.arm && a.arm !== b.arm ? GIVE[j] : 0;
  return { from: lo < Math.min(s, u) ? Math.max(line, u - lo - 3) : -Infinity, upTo: hi < Math.min(a.long - s, b.long - u) ? u + hi : Infinity, shift: s - u };
}
const BONDS = Object.fromEntries(IDS.map(a => [a, Object.fromEntries(IDS.map(b => [b, bond(a, b)]))])) as Record<PathId, Record<PathId, Bond | null>>;
/** The rear of b on a's path, or null when b is not on it. */
function rearOn(a: Vehicle, b: Vehicle): number | null {
  const k = BONDS[a.path][b.path], rear = b.s - b.long;
  return k && rear < k.upTo && b.s > k.from ? rear + k.shift : null;
}

/** Where path i gives way to path j at the ring: j's part of the shared ground, and the point on i where it is past. */
interface Cross { i: PathId; j: PathId; from: number; upTo: number; past: number }
// Each arm gives way to the vehicles that come round from the arm before it.
const BEFORE = { N: 'W', W: 'S', S: 'N' } as const;
const CROSS: Cross[] = [];
for (const i of IDS) for (const j of IDS) {
  const a: Path = PATHS[i], b: Path = PATHS[j];
  if (!a.arm || BEFORE[a.arm] !== b.arm) continue;
  const c = { i, j, from: Infinity, upTo: -Infinity, past: 0 };
  // The first metres in the ring decide; from there on the vehicles follow each other.
  for (let s = GIVE[i]; s < GIVE[i] + 16; s += 0.5) for (let u = GIVE[j]; u < GIVE[j] + 60; u += 0.5) if (apart(i, s, j, u) < 2.6) {
    c.from = Math.min(c.from, u - 1);
    c.upTo = Math.max(c.upTo, u + 1);
    c.past = s + 1;
  }
  if (c.past) CROSS.push(c);
}
const by = (key: 'i' | 'j') => Object.fromEntries(IDS.map(id => [id, CROSS.filter(c => c[key] === id)])) as Record<PathId, Cross[]>;
const YIELDS = by('i'), LEADS = by('j');
/** Where the front of a vehicle that comes round the ring is past the tram tracks. 0 for a path that keeps off them. */
export const OVER = Object.fromEntries(IDS.map(id => {
  let past = 0;
  if (PATHS[id].arm) for (let s = GIVE[id]; s < GIVE[id] + 70; s += 0.5) if (Math.abs(pose(id, s, P).z - RING.z) < 4.8) past = s + 0.5;
  return [id, past];
})) as Record<PathId, number>;

// How many vehicles take each path on every arm.
type Share = Partial<Record<'mid' | 'left' | 'right' | 'kerb' | 'out' | 'back', number>>;
const SHARE: Record<Heading | 'left', Share> = { east: { mid: 8, left: 3, right: 2, out: 3 }, west: { mid: 8, left: 4 }, north: { mid: 9, left: 4, right: 3 }, south: { mid: 6, left: 4, right: 2, kerb: 4, out: 3 }, left: { kerb: 4, back: 4 } };
export function makeTraffic(seed = 7) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const all: Vehicle[] = [];
  let t = 0;
  const put = (path: PathId, kind: Kind) => all.push({ kind, paint: Math.floor(next() * 4), path, s: -1e3, v: 0, a: 0, keen: 0.88 + next() * 0.2, think: 0, runs: false, long: LONG[kind], wait: 0, door: 0, served: false, out: true });
  const small = (): Kind => next() < 0.18 ? 'van' : 'car';
  for (let i = 0; i < 9; i++) {
    for (const h of ['east', 'west', 'north', 'south', 'left'] as const) for (const [way, id] of [['kerb', 'Kerb'], ['right', 'Right'], ['mid', 'Mid'], ['left', 'Left'], ['out', 'Out'], ['back', 'Back']] as const) {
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
  // A tram has the right of way at the ring: one that comes, one that crosses, and the seconds since the first came.
  let call = false, cross = false, since = 0;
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
  // A vehicle stops before the ring while one that has the right of way comes round.
  const come = (c: Cross) => all.some(b => b.path === c.j && !b.out && b.s > GIVE[c.j] && b.s - b.long < c.upTo);
  // One in the ring stops for a vehicle that is still on its way in.
  const joins = (c: Cross) => all.some(b => b.path === c.i && !b.out && b.s > GIVE[c.i] && b.s - b.long < c.past);
  // A vehicle to the ring goes at the lights only when the avenue has room for it, so that no queue stands in the junction.
  function room(a: Vehicle) {
    if (PATHS[a.path].arm !== 'N') return true;
    let left = GIVE[a.path] - PATHS[a.path].clear - a.long;
    for (const b of all) if (b !== a && !b.out && BONDS[a.path][b.path] && b.s > PATHS[b.path].line && b.s - b.long < GIVE[b.path]) left -= b.long + 2.5;
    return left > 0;
  }
  const stops = (a: Vehicle, d: number) => a.v * a.v < 9 * Math.max(d - a.v * 0.1, 0.1);
  function drive(a: Vehicle, dt: number) {
    const p = PATHS[a.path], k = MOVES[a.kind], bus = a.kind === 'bus' || a.kind === 'bendy';
    look(a);
    const line = p.line - a.s, go = line > 0 && lamp(p.group, t) === 'green' && !busy(p.group) && room(a);
    // A vehicle that can no longer stop with ease goes through on yellow.
    a.runs = go ? a.v * a.v > 5 * line : a.runs && a.v > 2;
    if (line > 0 && !go && !a.runs) block(line + 1);
    if (bus && !a.served) {
      const d = haltAt(a.path) - a.s;
      if (a.wait > 0) { a.wait -= dt; a.v = a.a = 0; a.served = a.wait <= 0; return; }
      if (d < 0.6 && a.v < 0.3) { a.wait = HALT.time; a.v = a.a = 0; return; }
      block(d + DRIVE.gap);
    }
    let top = k.top * a.keen;
    // A driver slows before a bend, and speeds up when most of the body is out of it.
    for (const g of p.segs) if (g.r && a.s - a.long * 0.6 < g.s + g.long) top = Math.min(top, Math.sqrt(k.side * a.keen * g.r + 1.6 * k.b * Math.max(0, g.s - a.s)));
    const give = GIVE[a.path] - a.s;
    if (YIELDS[a.path].length && give > 0 && give < 40) {
      top = Math.min(top, Math.sqrt(DRIVE.ring ** 2 + 4 * give));
      if (stops(a, give) && YIELDS[a.path].some(come)) block(give + 1);
    }
    if (since && give > 0 && give < 40 && stops(a, give)) block(give + 1);
    for (const c of LEADS[a.path]) if (a.s < c.from && c.from - a.s < 40 && stops(a, c.from - a.s) && joins(c)) block(c.from - a.s + 1);
    // The intelligent driver model: https://en.wikipedia.org/wiki/Intelligent_driver_model
    const want = DRIVE.gap + Math.max(0, a.v * DRIVE.head + a.v * (a.v - ahead.v) / (2 * Math.sqrt(k.a * k.b)));
    // No driver brakes much harder than the space needs.
    const need = 1.5 * Math.max(0, a.v - ahead.v * 0.8) ** 2 / (2 * Math.max(ahead.gap - 1, 0.1));
    const acc = Math.max(-7, -Math.max(k.b, need), k.a * (1 - (a.v / top) ** 4 - (want / Math.max(ahead.gap, 0.1)) ** 2));
    if (a.v < 0.15 && acc < 0.2) {
      // It stands. The next driver needs a moment to see that the road is free.
      a.v = a.a = 0;
      a.think = 0.3 + 0.5 * next();
      return;
    }
    if (a.v === 0 && (a.think -= dt) > 0) return;
    a.a += Math.min(DRIVE.pull * dt, Math.max(-DRIVE.brake * dt, acc - a.a));
    a.v = Math.max(0, a.v + a.a * dt);
    a.s += a.v * dt;
  }
  // A vehicle that waits in the dark comes in when the lane has room.
  function enter(a: Vehicle) {
    // Just behind the start, so that one that came in this step counts as ahead.
    a.s = -0.01;
    look(a);
    if (ahead.gap < 9) return;
    // The fastest start that needs no hard brakes.
    const k = MOVES[a.kind];
    a.v = 10;
    while (a.v > 1 && DRIVE.gap + a.v * DRIVE.head + a.v * (a.v - ahead.v) / (2 * Math.sqrt(k.a * k.b)) > ahead.gap) a.v -= 0.5;
    a.a = 0;
    a.out = false;
  }
  /** Moves the traffic on by dt seconds, at most 0.1. */
  function step(dt: number) {
    t += dt;
    since = call || cross ? since + dt : 0;
    inside.clear();
    // A tram crosses with the main road.
    if (tram) inside.add('main');
    for (const a of all) if (!a.out && a.s > PATHS[a.path].line && a.s - a.long < PATHS[a.path].clear) inside.add(PATHS[a.path].group);
    for (const a of all) if (!a.out) { drive(a, dt); a.door = Math.min(1, Math.max(0, a.door + (a.wait > DOOR.shut ? dt : -dt) / DOOR.time)); }
    for (const a of all) if (!a.out && a.s - a.long > lengthOf(PATHS[a.path])) { a.out = true; a.served = a.runs = false; a.wait = 0; a.s = -1e3; queue.push(a); }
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
    /** True while the vehicles give way to a tram at the ring. */
    get yields() { return since > 0; },
    /** True when they do, and none is on its way over the tracks. */
    get clear() { return since > 1.5 && !all.some(a => !a.out && a.s > GIVE[a.path] && a.s - a.long < OVER[a.path]); },
    /** Tells the ring that a tram comes, and that one crosses. */
    trams(comes: boolean, crosses: boolean) { call = comes; cross = crosses; },
  };
}
export type Road = ReturnType<typeof makeTraffic>;
