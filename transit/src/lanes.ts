// The lanes and the trams' tracks on the roads: paths, and where two of them meet. Pure: no three.js here.
import { AVENUE, BAYS, BLOCK, BUS_LANE, CYCLE, FAR, FAR_BACK, FAR_FRONT, LANES, LEFT, LINE, RING, SQUARE, STRIP, TURN, WIRE } from './dims.ts';
import type { Bay, Lanes } from './dims.ts';
import { pen, poseOn, sharedLane } from '../../shared/trafficsim.js';
import type { Chain, Lane, Pen, Pose } from '../../shared/trafficsim.js';

/** Each group has its own green. The left turns have the junction to themselves. */
export type Group = 'main' | 'mainLeft' | 'avenue' | 'avenueLeft';
export interface Path extends Chain {
  // The stop line, and the point where the rear leaves the junction. Both lie before the start of a path with no junction.
  line: number; clear: number;
  group: Group;
  // The arm by which it comes to the ring, and its length at a point that other paths pass too.
  arm?: 'N' | 'E' | 'S' | 'W'; east?: number; top?: number; exit?: number; mid?: number;
  stop?: BayStop;
}
/** A bus's own stop on the square, in lengths: where it waits to pull in, where it stands, and where the last stop of its kerb ends. */
export interface BayStop { kerb: 'near' | 'far'; order: number; long: number; pull?: number; halt: number; end: number }
const [K0, K1] = AVENUE.kerb, [R0, R1] = STRIP.road;
/** Where a front bumper stops, by heading: x for east and west, z for north and south. */
export const STOP = { east: K0 - 4.4, west: K1 + 4.4, north: BLOCK.front - 0.5, south: -21.8 };
/** The traffic lights' posts as x and z. Each stands on the drivers' right, just past the stop line. */
export const POSTS: Record<Heading, readonly [number, number]> = { east: [STOP.east + 0.7, R0 + 0.6], west: [STOP.west - 0.75, R1 - 0.7], north: [K1 + 0.7, STOP.north - 0.15], south: [K0 - 0.7, STOP.south + 0.75] };
/** A light for people or for trams: its post as x and z, the way that they go, and the group whose green is theirs too.
 * own is true when the post carries nothing else. */
export interface Signal { x: number; z: number; dx: number; dz: number; group: Group; own: boolean }
/** The people's lights. Each stands at the far end of a crossing, beside it. Two hang on a pole that stands there. */
export const PEOPLE: Signal[] = [
  { x: POSTS.east[0], z: POSTS.east[1], dx: 0, dz: 1, group: 'avenue', own: false }, { x: -52.5, z: WIRE.z, dx: 0, dz: -1, group: 'avenue', own: false },
  { x: K1 + 3.8, z: R0 + 0.7, dx: 0, dz: 1, group: 'avenue', own: true }, { x: POSTS.west[0], z: POSTS.west[1], dx: 0, dz: -1, group: 'avenue', own: false },
  { x: K1 + 0.7, z: STOP.south + 0.7, dx: 1, dz: 0, group: 'main', own: true }, { x: POSTS.south[0], z: POSTS.south[1], dx: -1, dz: 0, group: 'main', own: false },
  { x: K1 + 0.8, z: CYCLE.cross[0] - 0.24, dx: 1, dz: 0, group: 'main', own: true }, { x: K0 - 0.9, z: CYCLE.cross[0] - 0.24, dx: -1, dz: 0, group: 'main', own: true },
];
/** The trams' lights: the main road's two tracks, then the avenue's two. */
export const TRAM_LIGHTS: Signal[] = [
  { x: K0 - 1.2, z: LINE.tram1 + 2.05, dx: 1, dz: 0, group: 'main', own: true }, { x: K1 + 1.1, z: LINE.tram2 - 1.9, dx: -1, dz: 0, group: 'main', own: true },
  { x: AVENUE.mid + 0.5, z: STOP.north - 0.3, dx: 0, dz: -1, group: 'avenue', own: true }, { x: AVENUE.mid - 0.5, z: STOP.south + 0.6, dx: 0, dz: 1, group: 'avenue', own: true },
];
// North of this z, a vehicle is clear of the tram tracks.
const TRAMS = STRIP.trams[1] - 0.8;
// The four headings: the start and the end along the way, the stop, the junction's far edge, and the lanes.
interface Arm { along: 'x' | 'z'; sign: 1 | -1; start: number; end: number; stop: number; past: number; lanes: Lanes; right: Heading; left: Heading }
export type Heading = 'east' | 'west' | 'north' | 'south';
const ARMS: Record<Heading, Arm> = {
  east: { along: 'x', sign: 1, start: 2 - FAR, end: FAR - 2, stop: STOP.east, past: K1, lanes: LANES.right, right: 'south', left: 'north' },
  west: { along: 'x', sign: -1, start: FAR - 2, end: 2 - FAR, stop: STOP.west, past: K0, lanes: LANES.left, right: 'north', left: 'south' },
  north: { along: 'z', sign: -1, start: FAR_FRONT - 2, end: FAR_BACK + 2, stop: STOP.north, past: TRAMS, lanes: AVENUE.north, right: 'east', left: 'west' },
  south: { along: 'z', sign: 1, start: FAR_BACK + 2, end: FAR_FRONT - 2, stop: STOP.south, past: R0, lanes: AVENUE.south, right: 'west', left: 'east' },
};
// A right turn is tight; a left turn is wide, so that two opposite ones pass each other.
// A lane change bends gently.
const TIGHT = 6, WIDE = 12, EASY = 25;
const QUARTER = Math.PI / 2;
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
  p.square();
  return side;
}
// Depths where paths in one lane meet: past the ring, and under the station.
const EXIT = -77, UNDER = -40;
const NONE = { line: -1e9, clear: -1e9, group: 'avenue' } as const;
const done = (p: Pen, rest: Omit<Path, keyof Chain>): Path => ({ ...p.chain(), ...rest });
/** From the left road round the ring to the back. */
function leftToBack(): Path {
  const p = pen(2 - FAR, LEFT.in.inner, 1, 0), r = RING.inner, a = lean(AVENUE.north.inner - RING.x, r);
  p.to(RING.x);
  const east = p.at.s + r * QUARTER;
  p.bend(-1, r, QUARTER + a);
  p.bend(1, RING.join, a);
  p.square();
  p.to(ARMS.north.end);
  return done(p, { ...NONE, arm: 'W', east });
}
/** From the back to the left road, past the ring. */
function backToLeft(): Path {
  const p = pen(AVENUE.south.mid, ARMS.south.start, 0, 1);
  p.to(LEFT.out.kerb - TIGHT);
  p.bend(1, TIGHT);
  p.square();
  p.to(2 - FAR);
  return done(p, { ...NONE, arm: 'S' });
}
/** A path through the junction. left joins it to the left road: south comes from there, north goes there. */
function path(h: Heading, lane: keyof Lanes, way: 'on' | 'right' | 'left', left = false): Path {
  const a = ARMS[h], main = a.along === 'x', south = h === 'south', o = a.lanes[south && lane === 'kerb' ? 'mid' : lane];
  const p = main ? pen(a.start, o, a.sign, 0) : south && left ? pen(2 - FAR, LEFT.in.kerb, 1, 0) : pen(o, a.start, 0, a.sign);
  let east: number | undefined, top: number | undefined, exit: number | undefined, mid: number | undefined, arm: Path['arm'];
  if (south) {
    arm = left ? 'W' : 'S';
    if (left) { p.to(o - TIGHT); p.bend(1, TIGHT); p.square(); } else ring(p, lane === 'inner' ? RING.inner : RING.outer);
    // Here the lanes from the ring and from the left road are one.
    exit = p.to(EXIT);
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
    if (to === 'north') { mid = p.to(UNDER); arm = 'N'; east = ring(p, lane === 'inner' ? RING.inner : RING.outer, left); if (left) top = east + RING.inner * QUARTER; }
    p.to(to === 'north' && left ? 2 - FAR : ARMS[to].end);
  };
  let clear: number;
  if (way === 'on') { p.to(a.past); clear = p.at.s; finish(h); } else {
    // The kerb lane to the right is for buses, so a car from the avenue turns into the middle one.
    const b = ARMS[a[way]], r = way === 'right' ? TIGHT : WIDE, into = h === 'north' && way === 'right' ? 'mid' : lane;
    p.to(b.lanes[into] - a.sign * r);
    p.bend(way === 'right' ? 1 : -1, r);
    clear = p.at.s + (a[way] === 'north' ? p.at.z - TRAMS : 0);
    p.square();
    finish(a[way]);
  }
  return done(p, { line, clear, group: way === 'left' ? (main ? 'mainLeft' : 'avenueLeft') : main ? 'main' : 'avenue', arm, east, top, exit, mid });
}
// A bus swings into its stop on two bends of this radius. They start this far before its front stands.
const SWING = 13, REACH = 19.1;
/** Moves over to the lane at z on two bends. turn is the first one. */
function swing(p: Pen, turn: 1 | -1, z: number) {
  const a = Math.acos(1 - Math.abs(z - p.at.z) / (2 * SWING));
  p.bend(turn, SWING, a);
  p.bend(-turn as 1 | -1, SWING, a);
  p.square();
  p.at.z = z;
}
/** A bus route: from the dark along a kerb of the square to its stop, then on. round takes it round the ring to the crossroads, and there to the left. */
function route(kerb: 'near' | 'far', bay: Bay, round = false): Path {
  const near = kerb === 'near', dir = near ? 1 : -1, lanes = near ? LEFT.in : LEFT.out, last = BAYS[kerb][2].front;
  const p = pen(dir * (2 - FAR), bay.pulls ? lanes.inner : lanes.kerb, dir, 0);
  let pull: number | undefined;
  if (bay.pulls) {
    // All wait before the first bend at this kerb, clear of the bus that moves.
    pull = p.to(BAYS[kerb][1].front - dir * REACH);
    p.to(bay.front - dir * REACH);
    swing(p, 1, lanes.kerb);
  }
  const halt = p.to(bay.front), end = p.to(last + dir), rest = { arm: near ? 'W' : 'E', stop: { kerb, order: bay.order, long: bay.long, pull, halt, end } } as const;
  if (!round) { p.to(dir * (FAR - 2)); return done(p, { ...NONE, ...rest }); }
  // The kerb lane leads off the ring, so the bus takes the inner lane.
  swing(p, -1, lanes.inner);
  const r = RING.inner, a = lean(AVENUE.south.inner - RING.x, r), top = p.to(RING.x);
  p.bend(-1, r, QUARTER + a);
  p.bend(1, RING.join, a);
  p.square();
  const exit = p.to(EXIT), line = p.to(ARMS.south.stop);
  p.to(LANES.right.inner - WIDE);
  p.bend(-1, WIDE);
  p.square();
  const clear = p.at.s;
  p.to(ARMS.east.end);
  return done(p, { line, clear, group: 'avenueLeft', ...rest, top, exit });
}
// No right turn off the main road over the tram tracks. The avenue's kerb lane to the back turns right only.
const E = 'east', W = 'west', N = 'north', S = 'south';
export const PATHS = {
  eastKerb: path(E, 'kerb', 'on'), eastRight: path(E, 'kerb', 'right'), eastMid: path(E, 'mid', 'on'), eastLeft: path(E, 'inner', 'left'), eastOut: path(E, 'inner', 'left', true),
  westKerb: path(W, 'kerb', 'on'), westMid: path(W, 'mid', 'on'), westLeft: path(W, 'inner', 'left'),
  northRight: path(N, 'kerb', 'right'), northMid: path(N, 'mid', 'on'), northLeft: path(N, 'inner', 'left'),
  southKerb: path(S, 'kerb', 'on'), southRight: path(S, 'kerb', 'right'), southMid: path(S, 'mid', 'on'), southLeft: path(S, 'inner', 'left'), southOut: backToLeft(),
  leftKerb: path(S, 'kerb', 'on', true), leftBack: leftToBack(),
  near1: route('near', BAYS.near[0]), near2: route('near', BAYS.near[1]), near3: route('near', BAYS.near[2]),
  far1: route('far', BAYS.far[0]), far2: route('far', BAYS.far[1], true), far3: route('far', BAYS.far[2]),
};
export type PathId = keyof typeof PATHS;
export const IDS = Object.keys(PATHS) as PathId[];
export const lengthOf = (p: Path) => p.long;

/** A tram's track on the roads. zero is its length where it passes x 0, at the platform.
 * turn is where its bend at the ring starts, and leave where the rear is clear of the ring. */
export interface Track extends Path { zero: number; turn: number; leave: number }
/** From the front under the station, then to the right into the square. */
function tramIn(): Track {
  const p = pen(AVENUE.north.inner, ARMS.north.start, 0, -1), line = p.to(STOP.north), clear = p.to(TRAMS), mid = p.to(UNDER);
  const turn = p.to(SQUARE.tracks[0] + TURN.in);
  p.bend(1, TURN.in);
  p.square();
  const leave = p.at.s, zero = p.to(0);
  p.to(FAR - 2);
  return { ...done(p, { line, clear, group: 'avenue', arm: 'N', mid }), zero, turn, leave };
}
/** From the square to the left, then under the station and out at the front. */
function tramOut(): Track {
  const p = pen(FAR - 2, SQUARE.tracks[1], -1, 0), zero = p.to(0), turn = p.to(AVENUE.south.inner + TURN.out);
  p.bend(-1, TURN.out);
  p.square();
  const leave = p.at.s + 2, exit = p.to(EXIT), line = p.to(STOP.south), clear = p.to(R0);
  p.to(ARMS.south.end);
  return { ...done(p, { line, clear, group: 'avenue', arm: 'E', exit }), zero, turn, leave };
}
export const TRACK = { tramIn: tramIn(), tramOut: tramOut() };
export type TrackId = keyof typeof TRACK;
export const TRACK_IDS = Object.keys(TRACK) as TrackId[];
type AnyId = PathId | TrackId;
/** All that drives on the roads. */
export const WAYS = { ...PATHS, ...TRACK } as Record<AnyId, Path>;
const ALL = Object.keys(WAYS) as AnyId[];

/** The point and heading at s metres along a path. It runs on past both ends. */
export const pose = (id: AnyId, s: number, out: Pose = { x: 0, z: 0, dx: 1, dz: 0 }): Pose => poseOn(WAYS[id], s, out);

// Each stands this far before its crossing, and this far in from the kerb.
const AHEAD = 0.45, INSET = 0.55;
/** The signs at the ring: x, z and the way of the drivers who read them. Each arm has one on the right and one on the left, before its crossing. */
export const RING_SIGNS = (() => {
  const { walk: [front, behind], west: left, cross: [right], busOut, busIn } = SQUARE, W = RING.x - RING.half, E = RING.x + RING.half;
  const n = front + 1.7 + AHEAD, s = behind - 1.7 - AHEAD, w = left - 1.7 - AHEAD, e = right + 1.7 + AHEAD;
  return [
    { x: E + INSET, z: n, dx: 0, dz: -1 }, { x: RING.x, z: n, dx: 0, dz: -1 }, { x: W - INSET, z: s, dx: 0, dz: 1 }, { x: RING.x, z: s, dx: 0, dz: 1 },
    { x: w, z: busOut[0] + INSET, dx: 1, dz: 0 }, { x: w, z: busOut[1] - INSET, dx: 1, dz: 0 }, { x: e, z: busIn[1] - INSET, dx: -1, dz: 0 }, { x: e, z: busIn[0] + INSET, dx: -1, dz: 0 },
  ];
})();
// The depth of the last line before the avenue's crossing at the ring.
const WALK = SQUARE.walk[0] + 2.1;
const P = { x: 0, z: 0, dx: 1, dz: 0 }, Q = { ...P };
const apart = (i: AnyId, s: number, j: AnyId, u: number) => { pose(i, s, P); pose(j, u, Q); return Math.hypot(P.x - Q.x, P.z - Q.z); };
// The length of a path where its test first holds.
function first(id: AnyId, s: number, test: (p: Pose) => boolean) {
  while (s < WAYS[id].long && !test(pose(id, s, P))) s += 0.25;
  return s;
}
// The ring's edge on each path that comes to it.
const edge = (id: AnyId) => first(id, WAYS[id].arm === 'N' ? WAYS[id].clear : 0, p => Math.hypot(p.x - RING.x, p.z - RING.z) < RING.out + 1);
// Every arm has a crossing for people just before the ring. Vehicles give way before it.
const { walk, west, cross } = SQUARE;
const BEFORE: Record<NonNullable<Path['arm']>, (p: Pose) => boolean> = { N: p => p.z < walk[0] + 1.8, S: p => p.z > walk[1] - 1.8, W: p => p.x > west - 2.2, E: p => p.x < cross[0] + 2.2 };
/** The give-way line of each path that comes to the ring. A tram waits before the crossing for people. */
export const GIVE = Object.fromEntries(ALL.map(id => {
  const { arm, clear } = WAYS[id];
  if (id === 'tramIn') return [id, first(id, clear, p => p.z < WALK)];
  if (id === 'tramOut') return [id, first(id, 0, p => p.x < SQUARE.cross[0] + 2.2)];
  if (!arm) return [id, Infinity];
  return [id, first(id, arm === 'N' ? clear : 0, BEFORE[arm])];
})) as Record<AnyId, number>;
/** Where a car waits for a tram, where its rear is clear of the tram's way, and where the tram's rear is clear of its own. */
export interface Hold { at: number; past: number; over: number }
function hold(i: PathId, t: TrackId): Hold | null {
  if (!PATHS[i].arm) return null;
  // The tram's nose swings out in the bend, so the bodies need this much between their middles.
  const wide = 2.9, { turn, leave } = TRACK[t];
  let from = Infinity, past = 0, over = 0;
  for (let s = GIVE[i] - 12; s < GIVE[i] + 80; s += 0.5) for (let u = turn - 1; u < leave; u += 0.5) if (apart(i, s, t, u) < wide) { from = Math.min(from, s); past = s; over = Math.max(over, u + 1); }
  if (!past) return null;
  // On the avenue a car waits before the crossing for people.
  return { at: PATHS[i].arm === 'N' ? first(i, PATHS[i].clear, p => p.z < WALK) : Math.min(GIVE[i], from - 1), past, over };
}
/** For each track, the cars that wait for its tram at the ring. */
export const HOLD = Object.fromEntries(TRACK_IDS.map(t => [t, Object.fromEntries(IDS.map(i => [i, hold(i, t)]))])) as Record<TrackId, Record<PathId, Hold | null>>;
/** The last place where a vehicle stops before the ring. */
export const LAST = Object.fromEntries(ALL.map(id => [id, Math.min(GIVE[id], ...TRACK_IDS.map(t => HOLD[t][id as PathId]?.at ?? Infinity))])) as Record<AnyId, number>;
/** The signs of the bus lanes: x, z and the way of the drivers who read them. */
export const BUS_SIGNS = [{ x: BUS_LANE.right[0] + 0.4, z: R0 + 0.55, dx: 1, dz: 0 }, { x: 30, z: R1 - 0.55, dx: -1, dz: 0 }];
/** Two paths in one lane: b counts while its front is past from and its rear before upTo. shift takes b's scale to a's. */
export type Bond = Lane;
// Two paths part when this many metres lie between them. Two buses need more.
const APART = 2.4, WIDE_APART = 3;
/** The lane that two paths share. Two buses at one kerb of the square also share the lane past the stops. */
export interface Bonds { way: Bond | null; past: Bond | null }
function bonds(i: AnyId, j: AnyId): Bonds {
  const p = WAYS[i].stop, q = WAYS[j].stop;
  const way = bond(i, j);
  if (!p || !q || i === j || p.kerb !== q.kerb) return { way, past: null };
  // A bus at its stop is out of the passing lane.
  if (way && p.pull && q.pull) way.upTo = Math.min(way.upTo, q.halt - 1 - q.long);
  // A bus that stands at its stop leaves the way past it free.
  if (way && way.from > 0) way.from = Math.max(way.from, q.halt + 1);
  return { way, past: bond(i, j, [p.end, q.end]) };
}
function bond(i: AnyId, j: AnyId, given?: [number, number]): Bond | null {
  const a = WAYS[i], b = WAYS[j], gap = a.stop && b.stop ? WIDE_APART : APART;
  // A point that both pass: the start, the end, the ring's side, its exit, or under the station.
  const at = given ?? ([[0, 0], [a.long, b.long], [a.east, b.east], [a.top, b.top], [a.exit, b.exit], [a.mid, b.mid]] as const).find(([s, u]) => s !== undefined && u !== undefined && apart(i, s, j, u) < 0.01);
  if (!at) return null;
  const [s, u] = at as readonly [number, number];
  const lane = sharedLane(a, b, s, u, gap);
  // A vehicle that still gives way is not in the other's lane yet.
  const line = a.arm && b.arm && a.arm !== b.arm ? GIVE[j] : 0;
  // A rear swings a little wide where two paths part.
  if (lane.from > -Infinity) lane.from = Math.max(line, lane.from - 3);
  return lane;
}
export const BONDS = Object.fromEntries(ALL.map(a => [a, Object.fromEntries(ALL.map(b => [b, bonds(a, b)]))])) as Record<AnyId, Record<AnyId, Bonds>>;
/** Where path i gives way to path j at the ring: j's part of the shared ground, and the point on i where it is past. */
export interface Cross { i: PathId; j: PathId; from: number; upTo: number; past: number }
// Round the ring the arms follow each other. A path gives way to all that come past its arm; the next arm gives way to it.
const NEXT = { N: 'E', E: 'S', S: 'W', W: 'N' } as const;
const CROSS: Cross[] = [];
for (const i of IDS) for (const j of IDS) {
  const a: Path = PATHS[i], b: Path = PATHS[j];
  if (!a.arm || !b.arm || a.arm === b.arm || NEXT[a.arm] === b.arm) continue;
  const c = { i, j, from: Infinity, upTo: -Infinity, past: 0 };
  const e = edge(i), o = edge(j);
  // The first metres in the ring decide; from there on the vehicles follow each other.
  for (let s = e; s < e + 16; s += 0.5) for (let u = o; u < o + 60; u += 0.5) if (apart(i, s, j, u) < 2.6) {
    c.from = Math.min(c.from, u - 1);
    c.upTo = Math.max(c.upTo, u + 1);
    c.past = s + 1;
  }
  if (c.past) CROSS.push(c);
}
const by = (key: 'i' | 'j') => Object.fromEntries(IDS.map(id => [id, CROSS.filter(c => c[key] === id)])) as Record<PathId, Cross[]>;
export const YIELDS = by('i'), LEADS = by('j');
/** For a path that comes into the ring: where a vehicle on each other path stops for it. One that stands there is not in its way. */
export const STOPS_FOR: Partial<Record<string, Partial<Record<string, number>>>> = Object.fromEntries(IDS.map(id => [id, Object.fromEntries(YIELDS[id].map(c => [c.j, c.from]))]));
