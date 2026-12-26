// Where a diorama's people can walk: each floor, what stands on it, and the quickest way over all floors. Pure: no three.js here.
import { holeOf } from './flights.js';
import type { Flight } from './flights.js';

/** One side of a wall: the way out of it, and how far out it lies. */
export interface Side { x: number; z: number; d: number }
/** Something convex to walk round. pad is the room that people leave to it. */
export interface Wall { sides: Side[]; pad: number }
/** One floor. lane is how far people keep to the right of their line. rise gives the height where the floor is not level. */
export interface Floor { y: number; inside: (x: number, z: number) => boolean; walls: Wall[]; lane: number; rise?: (x: number, z: number) => number }
export interface Spot<F extends string = string> { floor: F; x: number; z: number }
/** A corner of a way. ride: people stand on the escalator to get here, and it is its width. over: they walk over this crossing. climb: they walk over stairs of this width. */
export interface Point<F extends string = string> { x: number; y: number; z: number; floor: F; ride: number; over?: number; climb?: number }
/** A crossing. People stand at a and b, on the floors of ends. half is half its width. rides is true for one that only cyclists use.
 * dip is how far the road lies under the kerb. With no dip the road lies at height 0. */
export interface Crossing<F extends string = string> { rides?: boolean; dip?: number; a: readonly [number, number]; b: readonly [number, number]; half: number; ends: [F, F] }
/** Stairs or a ramp at any angle, walked and not ridden. People come to it at a and b, each just before its end, on the floors of ends. */
export interface Stairs<F extends string = string> { a: readonly [number, number]; b: readonly [number, number]; ends: [F, F]; w: number }
export const lengthOver = ({ a, b }: Pick<Crossing, 'a' | 'b'>) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** A wall round a convex outline. */
export function round(line: readonly (readonly [number, number])[], pad = 0.5): Wall {
  const mx = line.reduce((s, p) => s + p[0], 0) / line.length, mz = line.reduce((s, p) => s + p[1], 0) / line.length;
  return { pad, sides: line.map(([ax, az], i) => {
    const [bx, bz] = line[(i + 1) % line.length], long = Math.hypot(bx - ax, bz - az), x = (bz - az) / long, z = (ax - bx) / long;
    const out = Math.sign((ax - mx) * x + (az - mz) * z);
    return { x: x * out, z: z * out, d: (ax * x + az * z) * out };
  }) };
}
/** A wall round a box. */
export const wall = (x0: number, x1: number, z0: number, z1: number, pad = 0.5) => round([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], pad);
/** A wall round a post. */
export const post = (x: number, z: number, half: number, pad = 0.5) => wall(x - half, x + half, z - half, z + half, pad);
// The level part of a balustrade, and the room that a person needs under a flight.
const RAIL = 1.1, UNDERNEATH = 5.5, STAND = 1.3;
const dir = (f: Flight) => Math.sign(f.x2 - f.x1);
// The pad already lies inside a flight's open end, so that people can step on.
/** A flight's place on the floor at its top: the balustrade and the hole. */
export const top = (f: Flight, thick: number, pad = 0.35) => {
  const h = holeOf(f, thick), d = dir(f);
  return wall(f.x1 - d * (RAIL - pad), d > 0 ? h.b : h.a, h.c, h.d, pad);
};
/** A flight's place on the floor at its foot. */
export const foot = (f: Flight, pad = 0.35) => wall(f.x2 + dir(f) * (RAIL - pad), f.x2 - dir(f) * UNDERNEATH, f.z - f.w / 2, f.z + f.w / 2, pad);
/** True for a point in a box. */
export const within = (x: number, z: number, x0: number, x1: number, z0: number, z1: number) => x > x0 && x < x1 && z > z0 && z < z1;
/** True when a point lies in a wall, with room p round it. */
export const hits = (w: Wall, x: number, z: number, p = w.pad) => w.sides.every(s => s.x * x + s.z * z < s.d + p);
// True when the straight line from a to b meets the padded wall.
function meets(w: Wall, ax: number, az: number, bx: number, bz: number) {
  let lo = 0, hi = 1;
  for (const s of w.sides) {
    // How far out of this side each end lies.
    const a = s.x * ax + s.z * az - s.d - w.pad, b = s.x * bx + s.z * bz - s.d - w.pad;
    if (a > -1e-9 && b > -1e-9) return false;
    if (a > 0) lo = Math.max(lo, a / (a - b)); else if (b > 0) hi = Math.min(hi, a / (a - b));
  }
  return hi - lo > 1e-6;
}

// The speed of a walk, and of an escalator. The wait at a crossing counts as PAUSE seconds.
const WALK = 1.3, RIDE = 0.5, PAUSE = 5;
/** The share of the walking speed that is left on stairs. */
export const CLIMB = 0.6;
interface Knot<F extends string> extends Spot<F> { near: { to: number; cost: number; by?: Flight; over?: number; climb?: number }[] }
interface Tree { time: Float64Array; from: Int32Array }
/** Joins the floors to one net. links are the flights, each with the floor at its top and the floor at its foot. stairs lie at any angle. */
export function makeRoutes<F extends string>({ floors, links, crossings = [], stairs = [] }: { floors: Record<F, Floor>; links: readonly (readonly [Flight, F, F])[]; crossings?: readonly Crossing<F>[]; stairs?: readonly Stairs<F>[] }) {
  const IDS = Object.keys(floors) as F[], floorOf = (id: F): Floor => floors[id];
  /** The height of a floor at a point. */
  const heightOf = (id: F, x: number, z: number) => { const f = floors[id]; return f.rise ? f.rise(x, z) : f.y; };
  /** True when a person can stand here. */
  const free = (id: F, x: number, z: number) => floors[id].inside(x, z) && !floors[id].walls.some(w => hits(w, x, z));
  /** True when a passing person has room here. */
  const clear = (id: F, x: number, z: number) => floors[id].inside(x, z) && !floors[id].walls.some(w => hits(w, x, z, 0.2));

  const sees = (id: F, a: { x: number; z: number }, b: { x: number; z: number }) => !floors[id].walls.some(w => meets(w, a.x, a.z, b.x, b.z));

  // The net: the corners of all walls and the ends of all flights, joined where a straight line is free.
  const net: Knot<F>[] = [];
  const byFloor = Object.fromEntries(IDS.map(id => [id, [] as number[]])) as Record<F, number[]>;
  const knot = (floor: F, x: number, z: number) => (byFloor[floor].push(net.length), net.push({ floor, x, z, near: [] }) - 1);
  for (const [f, a, b] of links) {
    const i = knot(a, f.x1 - dir(f) * STAND, f.z), j = knot(b, f.x2 + dir(f) * STAND, f.z);
    const cost = Math.hypot(f.x2 - f.x1, f.y2 - f.y1) / RIDE + 2 * STAND / WALK;
    net[i].near.push({ to: j, cost, by: f });
    net[j].near.push({ to: i, cost, by: f });
  }
  crossings.forEach((c, over) => {
    if (c.rides) return;
    const i = knot(c.ends[0], ...c.a), j = knot(c.ends[1], ...c.b), cost = lengthOver(c) / WALK + PAUSE;
    net[i].near.push({ to: j, cost, over });
    net[j].near.push({ to: i, cost, over });
  });
  for (const s of stairs) {
    const i = knot(s.ends[0], ...s.a), j = knot(s.ends[1], ...s.b), cost = lengthOver(s) / (WALK * CLIMB);
    net[i].near.push({ to: j, cost, climb: s.w });
    net[j].near.push({ to: i, cost, climb: s.w });
  }
  const cost = (a: Spot<F>, b: Spot<F>) => Math.hypot(a.x - b.x, a.z - b.z) / WALK;
  for (const id of IDS) {
    for (const { sides, pad } of floors[id].walls) sides.forEach((s, i) => {
      // The corner where this side meets the next one, just out of the pad.
      const q = sides[(i + 1) % sides.length], det = s.x * q.z - s.z * q.x, a = s.d + pad + 0.01, b = q.d + pad + 0.01;
      const x = (a * q.z - b * s.z) / det, z = (s.x * b - q.x * a) / det;
      if (free(id, x, z)) knot(id, x, z);
    });
    const own = byFloor[id];
    own.forEach((i, k) => {
      for (const j of own.slice(k + 1)) if (sees(id, net[i], net[j])) {
        const c = cost(net[i], net[j]);
        net[i].near.push({ to: j, cost: c });
        net[j].near.push({ to: i, cost: c });
      }
    });
  }
  // The quickest ways from one knot to all others. Each tree is made once, when a person first needs it.
  const trees: Tree[] = [];
  function treeOf(root: number): Tree {
    if (trees[root]) return trees[root];
    const time = new Float64Array(net.length).fill(Infinity), from = new Int32Array(net.length).fill(-1), done = new Uint8Array(net.length);
    time[root] = 0;
    for (;;) {
      let i = -1, t = Infinity;
      for (let k = 0; k < net.length; k++) if (!done[k] && time[k] < t) { t = time[k]; i = k; }
      if (i < 0) return trees[root] = { time, from };
      done[i] = 1;
      for (const { to, cost: c } of net[i].near) if (t + c < time[to]) { time[to] = t + c; from[to] = i; }
    }
  }

  /** The quickest way from a to b, as corners. Null when no way leads there. */
  function route(a: Spot<F>, b: Spot<F>): Point<F>[] | null {
    const at = (s: Spot<F>, over?: number, climb?: number): Point<F> => ({ x: s.x, y: heightOf(s.floor, s.x, s.z), z: s.z, floor: s.floor, ride: 0, over, climb });
    if (a.floor === b.floor && sees(a.floor, a, b)) return [at(a), at(b)];
    const ends = byFloor[b.floor].filter(j => sees(b.floor, b, net[j])).map(j => [j, cost(b, net[j])]);
    let best = Infinity, end = -1, tree: Tree | null = null;
    for (const i of byFloor[a.floor]) if (sees(a.floor, a, net[i])) {
      const own = treeOf(i), first = cost(a, net[i]);
      for (const [j, c] of ends) if (first + own.time[j] + c < best) { best = first + own.time[j] + c; end = j; tree = own; }
    }
    if (!tree) return null;
    const chain = [end];
    while (tree.from[chain[0]] >= 0) chain.unshift(tree.from[chain[0]]);
    const way = [at(a)];
    chain.forEach((i, k) => {
      const { by, over, climb } = k ? net[chain[k - 1]].near.find(n => n.to === i)! : {};
      if (by) {
        const down = net[i].x === by.x2 + dir(by) * STAND, one = { x: by.x1, y: by.y1, z: by.z }, two = { x: by.x2, y: by.y2, z: by.z };
        const [p, q] = down ? [one, two] : [two, one];
        way.push({ ...p, floor: net[chain[k - 1]].floor, ride: 0 }, { ...q, floor: net[i].floor, ride: by.w });
      }
      way.push(at(net[i], over, climb));
    });
    way.push(at(b));
    return way;
  }
  return { floors, crossings, floorOf, heightOf, free, clear, route, knots: net };
}
export type Routes<F extends string> = ReturnType<typeof makeRoutes<F>>;
