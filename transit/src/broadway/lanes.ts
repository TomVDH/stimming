// The lanes of Broadway and the Drive, and the ways through their corner. Pure: no three.js here.
// The lanes follow the lane tags of OpenStreetMap. Cars keep right, and out of the bus lanes.
import { poseOn } from '../../../shared/trafficsim.js';
import type { Chain, Pose, Seg } from '../../../shared/trafficsim.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import type { BusKind } from '../../../shared/vehicles/sizes.js';
import { beside, full, nearest, path } from './dims.ts';
import { ROADS } from './map.ts';
import type { Point } from './map.ts';

const same = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3;
/** Joins the map's pieces of one street into a line that begins at from. */
function street(kind: 'primary' | 'secondary', from: Point, ok: (wide: number) => boolean): Point[] {
  const left = ROADS.filter(r => r.kind === kind && ok(r.wide)).map(r => r.line), out: Point[] = [from];
  for (;;) {
    const end = out[out.length - 1], i = left.findIndex(l => same(l[0], end) || same(l[l.length - 1], end));
    if (i < 0) return out;
    const [l] = left.splice(i, 1);
    out.push(...(same(l[0], end) ? l : [...l].reverse()).slice(1));
  }
}
/** The width of a lane. */
export const LANE = 3.2;
/** Where Broadway parts into two one-way roads, and the middle of its corner with the Drive. */
export const SPLIT: Point = [2.2, 8.3], CORNER: Point = [-56.1, 44.3];
/** The middle lines: the Drive to the south, Broadway to the east as far as the split, and its two halves in their own way. */
export const DRIVE = street('secondary', [-170.8, -144.6], () => true), BROADWAY = street('primary', [-170.6, 114.6], w => w > 11).slice(0, -1).concat([SPLIT]);
// Past the block the halves run straight on, where the map bends them together.
const LOOP = street('primary', SPLIT, w => w < 11);
export const EAST = LOOP.slice(0, LOOP.findIndex(p => p[0] > 131)), WEST = LOOP.slice(LOOP.findLastIndex(p => p[0] > 129) + 1);

/** A place on a street: metres past the corner, and metres to the right of the middle line. */
export type Knot = readonly [at: number, off: number];
/** A line along a street between its first and its last knot. */
export function along(line: readonly Point[], knots: readonly Knot[], zero = nearest(line, CORNER).s): Point[] {
  const way = path(line), [first, last] = [knots[0][0], knots[knots.length - 1][0]];
  const off = (at: number) => { const i = Math.max(1, knots.findIndex(k => k[0] >= at - 1e-6)), [a, b] = [knots[i - 1], knots[i]]; return a[1] + (b[1] - a[1]) * (at - a[0]) / (b[0] - a[0]); };
  const ats = [...line.map(p => nearest(line, p).s - zero), ...knots.map(k => k[0])].filter(at => at >= first && at <= last && at >= -zero && at <= way.long - zero).sort((a, b) => a - b).filter((at, i, all) => !i || at - all[i - 1] > 3);
  return ats.map((at): Point => { const p = way.at(at + zero), o = off(at); return [p.x - Math.sin(p.turn) * o, p.z + Math.cos(p.turn) * o]; });
}
/** Past both ends of every street. */
export const FAR = 1e3;
const back = (l: Point[]) => [...l].reverse();
/** The offsets of a street's lanes, by their way: 0 is the inner one, and 0.5 the line beside it. They change where the map adds a lane. */
export const southward = (k: number): Knot[] => [[-FAR, 1.6], [-168, 1.6], [-150, 4.8], [-124, 4.8], [-102, 3.2], [-88, 3.2], [-70, 1.6], [FAR, 1.6]].map(([at, o]) => [at, o + k * LANE]);
export const northward = (k: number): Knot[] => [[-FAR, 1.6], [-124, 1.6], [-102, 0], [-88, 0], [-70, 1.6], [FAR, 1.6]].map(([at, o]) => [at, -o - k * LANE]);
/** The knots between from and upTo, and more of them. */
export const cut = (knots: Knot[], from: number, upTo: number, ...more: Knot[]): Knot[] => {
  const at = (s: number): Knot => { const i = knots.findIndex(k => k[0] >= s), [a, b] = [knots[i - 1], knots[i]]; return [s, a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0])]; };
  return [...(from > -FAR ? [at(from)] : []), ...knots.filter(k => (k[0] > from || from === -FAR) && (k[0] < upTo || upTo === FAR)), ...(upTo < FAR ? [at(upTo)] : []), ...more].sort((a, b) => a[0] - b[0]);
};
export const eastward = (k: number): Knot[] => [[-FAR, 1.6], [-90, 1.6], [-72, 3.2], [FAR, 3.2]].map(([at, o]) => [at, o + k * LANE]);
export const westward = (k: number): Knot[] => [[-FAR, 1.6], [-90, 1.6], [-72, 3.2], [FAR, 3.2]].map(([at, o]) => [at, -o - k * LANE]);
/** This far past the corner a lane leaves its street for one of the halves. */
export const PART = 52;
// The lanes of a half that lie on the block's side of the split.
const half = (line: Point[], k: number, east: boolean) => beside(line, (k - 1) * 3.5).filter(p => p[0] > (east ? 9 : 20));

/** Where a front bumper stops, and where a rear is over the crossing: metres from the corner on each arm. */
export const ZEBRA = { west: 12.5, east: 11.4, north: 14.3, south: 15.1 };
export type Arm = keyof typeof ZEBRA;
export const HALF = 1.75;
/** The stop lines lie this far from the corner. */
export const stopAt = (arm: Arm) => ZEBRA[arm] + HALF + 1.4;

const [A, B] = [BROADWAY, DRIVE].map(l => path(l).at(nearest(l, CORNER).s + 1).turn);
/** The point u metres to the east along Broadway and v metres to the south along the Drive, from the middle of the corner. */
export const square = (u: number, v: number): Point => [CORNER[0] + Math.cos(A) * u + Math.cos(B) * v, CORNER[1] + Math.sin(A) * u + Math.sin(B) * v];
/** From the middle to the kerbs at the corner: across the Drive, then across Broadway. The kerbs meet in a bend of this radius. */
export const KERB = { drive: 9.6, broadway: 11.2, bend: 5.9 };
/** How far the pole of the lights stands behind the Drive's kerb, then behind Broadway's. u and v, each 1 or -1, name the corner. A shop fills most of one corner. */
export const backOf = (u: number, v: number): readonly [number, number] => u < 0 && v < 0 ? [1.2, 3.8] : [2.4, 2.4];
export const poleOf = (u: number, v: number): Point => { const [d, b] = backOf(u, v); return square(u * (KERB.drive + d), v * (KERB.broadway + b)); };

/** The lanes to the corner, by the arm that they come from. Each runs in its own way, and on past the corner. */
const IN: Record<Arm, Record<'left' | 'inner' | 'outer' | 'kerb', Point[] | null> & { bus?: Point[] }> = {
  west: { left: along(BROADWAY, cut(eastward(0), -FAR, -76, [-58, 0], [30, 0])), inner: along(BROADWAY, cut(eastward(0), -FAR, 30)), outer: along(BROADWAY, cut(eastward(1), -FAR, 30)), kerb: along(BROADWAY, cut(eastward(2), -FAR, 30)) },
  east: {
    left: [...half(WEST, 0, false), ...back(along(BROADWAY, [[-30, 0], [36, 0], [PART, -3.2]]))],
    inner: [...half(WEST, 0, false), ...back(along(BROADWAY, cut(westward(0), -30, PART)))],
    outer: [...half(WEST, 1, false), ...back(along(BROADWAY, cut(westward(1), -30, PART)))],
    kerb: [...half(WEST, 1, false), ...back(along(BROADWAY, [[-30, -9.6], [30, -9.6], [PART - 4, -6.4]]))],
    bus: [...half(WEST, 2, false), ...back(along(BROADWAY, [[-30, -9.6], [PART, -9.6]]))],
  },
  north: { left: null, inner: along(DRIVE, cut(southward(0), -FAR, 30)), outer: along(DRIVE, cut(southward(1), -FAR, 30)), kerb: along(DRIVE, cut(southward(1), -FAR, -56, [-40, 8], [30, 8])) },
  south: { left: null, inner: back(along(DRIVE, cut(northward(0), -30, FAR))), outer: back(along(DRIVE, cut(northward(1), -30, FAR))), kerb: back(along(DRIVE, [[-30, -8], [36, -8], [54, -4.8], [FAR, -4.8]])) },
};
/** Between these distances from the corner a bus moves from its kerb lane into the outer lane of the Drive, on both arms. */
const JOIN = { from: 40, upTo: 57 };
// The buses' kerb lane by the corner, and their lane over the Drive's bridge. Between them the street is too narrow for one.
const BUS_LANE: Knot[] = [[-FAR, -4.8], [-168, -4.8], [-150, -8], [-124, -8], [-102, -6.4], [-88, -6.4], [-74, -4.8], [-JOIN.upTo, -4.8], [-JOIN.from, -8], [30, -8]];
/** The lanes away from the corner, by the arm that they go to. Each begins before the corner. */
const OUT: Record<Arm, Record<'inner' | 'outer' | 'kerb', Point[]>> = {
  west: { inner: back(along(BROADWAY, cut(westward(0), -FAR, 30))), outer: back(along(BROADWAY, cut(westward(1), -FAR, 30))), kerb: back(along(BROADWAY, cut(westward(2), -FAR, 30))) },
  east: Object.fromEntries((['inner', 'outer', 'kerb'] as const).map((n, k) => [n, [...along(BROADWAY, cut(eastward(k), -30, PART)), ...half(EAST, k, true)]])) as Record<'inner' | 'outer' | 'kerb', Point[]>,
  north: { inner: back(along(DRIVE, cut(northward(0), -FAR, 30))), outer: back(along(DRIVE, cut(northward(1), -FAR, 30))), kerb: back(along(DRIVE, BUS_LANE)) },
  south: { inner: along(DRIVE, cut(southward(0), -30, FAR)), outer: along(DRIVE, cut(southward(1), -30, FAR)), kerb: along(DRIVE, [[-30, 8], [JOIN.from, 8], [JOIN.upTo, 4.8], [FAR, 4.8]]) },
};
/** Where two lines cross first: the point, and the number of the piece on each. */
function meet(a: readonly Point[], b: readonly Point[]) {
  for (let i = 1; i < a.length; i++) for (let k = 1; k < b.length; k++) {
    const [p, q, r, s] = [a[i - 1], a[i], b[k - 1], b[k]], u = [q[0] - p[0], q[1] - p[1]], v = [s[0] - r[0], s[1] - r[1]], d = u[0] * v[1] - u[1] * v[0];
    if (Math.abs(d) < 1e-9) continue;
    const w = [r[0] - p[0], r[1] - p[1]], t = (w[0] * v[1] - w[1] * v[0]) / d, h = (w[0] * u[1] - w[1] * u[0]) / d;
    if (t >= 0 && t <= 1 && h >= 0 && h <= 1) return { at: [p[0] + u[0] * t, p[1] + u[1] * t] as Point, i, k };
  }
  throw new Error('These lanes never cross');
}
// A right turn is tight, and a left turn is wide, so that two opposite ones pass each other. The road's own bends are gentle.
const TIGHT = 7.5, WIDE = 12, EASY = 90;
/** Makes a chain from a line: each corner becomes a bend. turn is the number of the point where the way turns off, and r that bend's radius. tight holds the radius of other points. */
export function chain(line: readonly Point[], turn = -1, r = 0, tight = new Map<Point, number>()): Chain {
  const segs: Seg[] = [];
  let at = line[0], s = 0;
  const go = (long: number, dx: number, dz: number, r: number, way: 1 | -1) => { if (long > 1e-6) segs.push({ s, x: at[0], z: at[1], dx, dz, long, r, turn: way }); s += Math.max(0, long); };
  for (let i = 1; i < line.length; i++) {
    const p = line[i - 1], q = line[i], n = line[i + 1], long = Math.hypot(q[0] - p[0], q[1] - p[1]), [dx, dz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
    let cutoff = 0, a = 0, radius = 0;
    if (n) {
      const on = Math.hypot(n[0] - q[0], n[1] - q[1]), [ex, ez] = [(n[0] - q[0]) / on, (n[1] - q[1]) / on];
      a = Math.atan2(dx * ez - dz * ex, dx * ex + dz * ez);
      cutoff = Math.min((i === turn ? r : tight.get(q) ?? EASY) * Math.tan(Math.abs(a) / 2), 0.49 * Math.min(long, on));
      radius = Math.abs(a) > 1e-4 ? cutoff / Math.tan(Math.abs(a) / 2) : 0;
    }
    go(Math.hypot(q[0] - at[0], q[1] - at[1]) - cutoff, dx, dz, 0, 1);
    at = [q[0] - dx * cutoff, q[1] - dz * cutoff];
    if (radius) {
      const g: Seg = { s, x: at[0], z: at[1], dx, dz, long: radius * Math.abs(a), r: radius, turn: a > 0 ? 1 : -1 }, end: Pose = { x: 0, z: 0, dx: 1, dz: 0 };
      go(g.long, dx, dz, radius, g.turn);
      poseOn({ x: 0, z: 0, long: 0, segs: [{ ...g, s: 0 }] }, g.long, end);
      at = [end.x, end.z];
    }
  }
  return { x: line[0][0], z: line[0][1], long: s, segs };
}

/** Each group of lights has its own green. The left turns from Broadway have the corner to themselves. */
export type Group = 'broadway' | 'left' | 'drive';
/** A way from one end of the block to another. line is where a front stops, and clear where a rear is out of the corner. share is how many cars take it.
 * joins are the pieces where it moves over into a lane that others drive in. */
export interface Way extends Chain { group: Group; line: number; clear: number; share: number; joins: { from: number; upTo: number }[] }
const middle = (arm: Arm) => arm === 'west' || arm === 'east' ? BROADWAY : DRIVE;
/** The length on a chain that lies d metres from the corner on an arm. */
function reach(c: Chain, arm: Arm, d: number): number {
  const line = middle(arm), zero = nearest(line, CORNER).s, sign = arm === 'west' || arm === 'north' ? -1 : 1, m = path(line).at(zero + sign * d), p: Pose = { x: 0, z: 0, dx: 1, dz: 0 };
  // The crossing lies square over the street there.
  let best = Infinity, out = 0;
  for (let s = 0; s < c.long; s += 0.1) { poseOn(c, s, p); if (Math.hypot(p.x - m.x, p.z - m.z) > 16) continue; const off = Math.abs((p.x - m.x) * Math.cos(m.turn) + (p.z - m.z) * Math.sin(m.turn)); if (off < best) { best = off; out = s; } }
  return out;
}
type Lane = 'left' | 'inner' | 'outer' | 'kerb' | 'bus';
function way(from: Arm, lane: Lane, to: Arm, into: 'inner' | 'outer' | 'kerb', share: number): Way {
  const a = IN[from][lane]!, b = OUT[to][into], straight = middle(from) === middle(to);
  let c: Chain;
  if (straight) {
    // Both lie in one lane here: the way changes over at the corner.
    const near = (p: Point) => Math.hypot(p[0] - CORNER[0], p[1] - CORNER[1]), before = a.slice(0, a.reduce((m, p, i) => near(p) < near(a[m]) ? i : m, 0)), rest = b.slice(b.reduce((m, p, i) => near(p) < near(b[m]) ? i : m, 0));
    c = chain(full([...before, ...rest]));
  } else {
    const { at, i, k } = meet(a, b), r = lane === 'left' ? WIDE : TIGHT, room = (p: Point) => Math.hypot(p[0] - at[0], p[1] - at[1]) > 2.1 * r;
    // The street's own points near the corner would leave no room for the bend.
    const line = full([...a.slice(0, i).filter(room), at, ...b.slice(k).filter(room)]);
    c = chain(line, line.findIndex(p => p === at), r);
  }
  return { ...c, group: lane === 'left' ? 'left' : middle(from) === BROADWAY ? 'broadway' : 'drive', line: reach(c, from, stopAt(from)), clear: reach(c, to, ZEBRA[to] + HALF), share,
    joins: [
      ...(into === 'kerb' && middle(to) === DRIVE ? [{ from: reach(c, to, JOIN.from), upTo: reach(c, to, JOIN.upTo) }] : []),
      ...(into === 'kerb' && to === 'north' ? [{ from: reach(c, to, 149), upTo: reach(c, to, 167) }] : []),
      // The right turn from Broadway goes over into the lane of the buses.
      ...(from === 'east' && lane === 'kerb' ? [{ from: reach(c, from, 49), upTo: reach(c, from, 31) }] : []),
    ] };
}
/** The road behind the trench, where the fast bus turns round: the z of its first bend, of its south kerb's lane in the west and of its narrow half in the east,
 * and the x of the short bridge from there to Broadway. */
export const BEHIND = { bend: -88.5, bay: -86.3, half: -88.2, link: 117 };
const from = ([x, z]: Point) => (p: Point) => Math.hypot(p[0] - x, p[1] - z);
/** The way round behind the trench: off the Drive's bus lane, along the road, and into the bus lane of Broadway. It has no lights. */
function round(): Way {
  const { bend, bay, half, link } = BEHIND, r = 8, far = from(CORNER), up = OUT.north.kerb, on = up.slice(up.reduce((m, p, i) => far(p) < far(up[m]) ? i : m, 0)).filter(p => far(p) > 50), down = IN.east.bus!;
  const { at, i } = meet(on, [[-170, bend], [-60, bend]]), { at: end, k } = meet([[link, -95], [link, -60]], down);
  const c = chain([...on.slice(0, i).filter(p => from(at)(p) > 29), at, [-90, bend], [-66, bay], [12, bay], [44, half], [94, half], [link, half], end, ...down.slice(k).filter(p => from(end)(p) > 20)], -1, 0, new Map([[at, r]]));
  const p: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, near = ([x, z]: Point) => { let best = 0, least = Infinity; for (let s = 0; s < c.long; s += 0.2) { poseOn(c, s, p); const d = Math.hypot(p.x - x, p.z - z); if (d < least) { least = d; best = s; } } return best; };
  // It waits on the bridge until the bus lane is free.
  return { ...c, group: 'drive', line: -1e4, clear: -1e4, share: 0, joins: [{ from: near([link, -78.5]), upTo: near(end) + 9 }] };
}
// The map gives the Drive no lane for a left turn here, so nobody turns left from it.
export const WAYS = {
  eastInner: way('west', 'inner', 'east', 'inner', 11), eastOuter: way('west', 'outer', 'east', 'outer', 11), eastKerb: way('west', 'kerb', 'east', 'kerb', 5),
  eastLeft: way('west', 'left', 'north', 'inner', 5), eastRight: way('west', 'kerb', 'south', 'outer', 2),
  westInner: way('east', 'inner', 'west', 'inner', 12), westOuter: way('east', 'outer', 'west', 'outer', 12), westLeft: way('east', 'left', 'south', 'inner', 4), westRight: way('east', 'kerb', 'north', 'outer', 3),
  southInner: way('north', 'inner', 'south', 'inner', 8), southOuter: way('north', 'outer', 'south', 'outer', 8), southRight: way('north', 'kerb', 'west', 'kerb', 2),
  northInner: way('south', 'inner', 'north', 'inner', 8), northOuter: way('south', 'outer', 'north', 'outer', 8), northRight: way('south', 'kerb', 'east', 'kerb', 2),
  // The ways that only buses take. The kerb lanes over both bridges are theirs.
  westBus: way('east', 'bus', 'west', 'kerb', 0), northBus: way('south', 'kerb', 'north', 'kerb', 0), southBus: way('north', 'kerb', 'south', 'kerb', 0), eastLeftBus: way('west', 'left', 'north', 'kerb', 0), layover: round(),
};
export type WayId = keyof typeof WAYS;
export const IDS = Object.keys(WAYS) as WayId[];
/** The length on a way that lies nearest to a point. */
function lengthTo(id: WayId, [x, z]: Point): number {
  const p: Pose = { x: 0, z: 0, dx: 1, dz: 0 };
  let best = 0, least = Infinity;
  for (let s = 0; s < WAYS[id].long; s += 0.1) { poseOn(WAYS[id], s, p); const d = Math.hypot(p.x - x, p.z - z); if (d < least) { least = d; best = s; } }
  return best;
}
/** The bus routes: a way, and the place of the front bumper at the stop, in metres past the corner. The operator's station map gives the stops.
 * A stop past the corner lies clear of the crossing for the whole bus. */
const route = (way: WayId, arm: Arm, past: number, bus: BusKind, every: number) => { const c = WAYS[way]; return { way, bus, every, halt: past < 0 ? reach(c, arm, 0) + past : reach(c, arm, Math.min(past, 40)) + Math.max(0, past - 40) }; };
export const ROUTES = {
  east: route('eastKerb', 'east', 35, 'trolley', 80), west: route('westBus', 'east', -24, 'trolley', 80),
  north: route('northBus', 'north', 37, 'trolleyBendy', 75), south: route('southBus', 'south', 37, 'trolleyBendy', 75),
  // The fast bus ends here: it lets its people out on the Drive, waits behind the trench, and starts again on Broadway.
  ends: route('eastLeftBus', 'north', 103, 'rapid', 65), starts: route('westBus', 'east', -107, 'rapid', 65),
  waits: { way: 'layover' as WayId, bus: 'rapid' as BusKind, every: 65, halt: lengthTo('layover', [-7, BEHIND.bay]) },
};
export type RouteId = keyof typeof ROUTES;
/** The routes with a stop for people. The bus that waits lets nobody in. */
export type StopId = Exclude<RouteId, 'waits'>;
export const STOPS = (Object.keys(ROUTES) as RouteId[]).filter((r): r is StopId => r !== 'waits');
/** Reads the point and the heading at s metres on a way. */
export const pose = (id: WayId, s: number, out: Pose): Pose => poseOn(WAYS[id], s, out);

// Two ways are one lane where they lie this near and point the same way.
const NEAR = 2.1;
/** ON[a][b][u] is the length on way a of the point u metres along way b, or NaN where b is not in a's lane. */
export const ON = Object.fromEntries(IDS.map(a => [a, Object.fromEntries(IDS.map(b => {
  const out = new Float32Array(Math.ceil(WAYS[b].long) + 1).fill(NaN);
  if (a === b) { out.forEach((_, u) => { out[u] = u; }); return [b, out]; }
  const p: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, points = Array.from({ length: Math.ceil(WAYS[a].long) + 1 }, (_, s) => ({ ...pose(a, s, p) }));
  out.forEach((_, u) => {
    pose(b, u, p);
    let best = NEAR;
    points.forEach((q, s) => { const dx = p.x - q.x, dz = p.z - q.z, side = Math.abs(dx * q.dz - dz * q.dx), on = dx * q.dx + dz * q.dz; if (Math.abs(on) <= 0.5 && side < best && p.dx * q.dx + p.dz * q.dz > 0.7) { best = side; out[u] = s + on; } });
  });
  return [b, out];
}))])) as Record<WayId, Record<WayId, Float32Array>>;
/** SHIFT[a][b] takes a length on way b to way a, where a joins a lane that b is in already. It is NaN for all other pairs. */
export const SHIFT = Object.fromEntries(IDS.filter(a => WAYS[a].joins.length).map(a => [a, Object.fromEntries(IDS.map(b => {
  const { from, upTo } = WAYS[a].joins[0], at = ON[a][b].findIndex(s => s >= upTo - 1 && s < upTo + 8);
  // A way that lies in the same lane before the join comes over with it.
  return [b, at < 0 || ON[a][b].some(s => s > from - 3 && s < from) ? NaN : ON[a][b][at] - at];
}))])) as Partial<Record<WayId, Record<WayId, number>>>;
/** Where a bus goes over from one route to the next after its stop. from is the length on its way where the whole bus lies on both ways, and by takes that length to the next way. */
export const NEXT: Partial<Record<RouteId, { to: RouteId; from: number; by: number }>> = Object.fromEntries(([['ends', 'waits'], ['waits', 'starts']] as const).map(([a, to]) => {
  const { way, halt, bus } = ROUTES[a], next = ROUTES[to].way, on = ON[next][way], p: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, q: Pose = { ...p }, off = (s: number, by: number) => { pose(way, s, p); pose(next, s + by, q); return Math.hypot(p.x - q.x, p.z - q.z); };
  for (let s = Math.ceil(halt); s < on.length; s++) { const by = on[s] - s; if (off(s, by) < 0.12 && off(s - LONG[bus], by) < 0.12) return [a, { to, from: s, by }]; }
  throw new Error(`No way on from ${a}`);
}));
