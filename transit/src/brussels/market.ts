// The Sunday market on the square: where the stalls stand, and the people who go from one to the next. Pure: no three.js here.
// Its look follows a photograph of 2015. The place of each stall, what it sells and how many people come are guesses.
import { makeRoutes, round } from '../../../shared/diorama/routes.js';
import type { Point as Corner, Spot } from '../../../shared/diorama/routes.js';
import { nearest } from '../lines.ts';
import type { Point } from '../lines.ts';
import { FLOORS, WAYS } from './floors.ts';
import { STREET } from './dims.ts';
import type { FloorId } from './zebras.ts';

/** What stands over a stall: a long white tent, pointed tents side by side, or a tilted cloth with stripes. */
export type Roof = 'long' | 'tents' | 'cloth';
export type Goods = 'fruit' | 'clothes' | 'flowers' | 'things';
/** A stall. x and z are its middle, turn runs from x to z along its counter, and side is 1 where it opens to the avenue. */
export interface Stall { x: number; z: number; turn: number; side: 1 | -1; long: number; deep: number; roof: Roof; goods: Goods; own: number }

/** From where people cross the square on any day: its far end, the avenue, the covered street, and the hall under it. */
const ENDS: Spot<FloorId>[] = [{ floor: 'front', x: 137, z: 30 }, { floor: 'mid', x: 45, z: 56 }, { floor: 'mid', x: 0, z: 53 }, { floor: 'front', x: -7.9, z: -20 }, { floor: 'station', x: -45, z: 10 }, { floor: 'under', x: -17, z: 59 }];
/** The ways that they take over the square. No stall stands on them. */
export const LEGS: Point[][] = ENDS.flatMap(a => ENDS.flatMap(b => {
  const way = a === b ? null : WAYS.route(a, b);
  return !way ? [] : way.slice(1).map((q, i) => ({ p: way[i], q })).filter(({ p, q }) => p.floor === 'front' && q.floor === 'front' && q.climb === undefined && Math.max(p.x, q.x) > 6).map(({ p, q }): Point[] => [[p.x, p.z], [q.x, q.z]]);
}));
/** A stall keeps this far from those ways, in metres. */
export const ROOM = 1.15;
// The rows run along the way from the stairs to the far end.
const START: Point = [3, 36], TURN = Math.atan2(30 - 36, 135.5 - 3), U: Point = [Math.cos(TURN), Math.sin(TURN)], V: Point = [-U[1], U[0]];
/** The point s metres along the main way and d metres beside it, to the avenue. */
const at = (s: number, d: number): Point => [START[0] + U[0] * s + V[0] * d, START[1] + U[1] * s + V[1] * d];
const chance = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const pick = <T>(list: readonly (readonly [T, number])[], n: number): T => { for (const [v, share] of list) if ((n -= share) < 0) return v; return list[0][0]; };
/** The corners of a stall, by metres wider all round. */
export function corners({ x, z, turn, long, deep }: Pick<Stall, 'x' | 'z' | 'turn' | 'long' | 'deep'>, by = 0): Point[] {
  const c = Math.cos(turn), s = Math.sin(turn), a = long / 2 + by, b = deep / 2 + by;
  return ([[-a, -b], [a, -b], [a, b], [-a, b]] as const).map(([u, v]): Point => [x + u * c - v * s, z + u * s + v * c]);
}
/** The rows: metres beside the main way, and the side that they open to. */
const ROWS: [d: number, side: 1 | -1][] = [[-3, 1], [3.1, -1], [6.2, 1], [11.6, -1]];
const STEMS = FLOORS.front.walls;
/** True where a stall has room: on the square, off the ways, and clear of trunks and posts. */
function fits(stall: Stall): boolean {
  const n = Math.ceil(stall.long / 0.45), m = 6;
  for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) {
    const u = (i / n - 0.5) * stall.long, v = (k / m - 0.5) * stall.deep, c = Math.cos(stall.turn), s = Math.sin(stall.turn), p: Point = [stall.x + u * c - v * s, stall.z + u * s + v * c];
    if (p[0] < 8 || LEGS.some(l => nearest(l, p).d < ROOM) || !FLOORS.front.inside(...p) || STEMS.some(w => w.sides.every(q => q.x * p[0] + q.z * p[1] < q.d + 0.2))) return false;
  }
  return true;
}
/** The stalls, row by row. Each stands as near to the last one as the trees allow. */
export const STALLS: Stall[] = (() => {
  const next = chance(23), out: Stall[] = [];
  for (const [d, side] of ROWS) for (let s = 4, run = 0; s < 136;) {
    const roof = pick<Roof>([['long', 0.34], ['tents', 0.36], ['cloth', 0.3]], next()), long = roof === 'long' ? 7.2 : roof === 'tents' ? 3 * (1 + Math.floor(next() * 3)) : 4.4;
    const goods = pick<Goods>([['fruit', 0.44], ['clothes', 0.24], ['things', 0.2], ['flowers', 0.12]], next()), own = next();
    const stall = ([long, 4.4, 3] as const).map((l): Stall => { const [x, z] = at(s + l / 2, d); return { x, z, turn: TURN, side, long: l, deep: 2.6, roof: l === long ? roof : l === 3 ? 'tents' : 'cloth', goods, own }; }).find(fits);
    if (!stall) { s += 0.5; continue; }
    out.push(stall);
    // After a few stalls people can pass through the row.
    run += stall.long;
    s += stall.long + (run > 15 ? 2.2 : 0.35);
    if (run > 15) run = 0;
  }
  return out;
})();

/** The point u metres along a stall's counter and v metres out from its middle, on its open side. */
const by = ({ x, z, turn, side }: Stall, u: number, v: number): Point => { const c = Math.cos(turn), s = Math.sin(turn); return [x + (u * c - v * s) * side, z + (u * s + v * c) * side]; };
/** Places before the counters, each with the way that a buyer looks. */
export const FRONTS: { x: number; z: number; dx: number; dz: number }[] = STALLS.flatMap(s => Array.from({ length: Math.floor(s.long / 0.85) }, (_, i, n = Math.floor(s.long / 0.85)) => {
  const [x, z] = by(s, (i + 0.5) * s.long / n - s.long / 2, s.deep / 2 + 0.55);
  return { x, z, dx: Math.sin(s.turn) * s.side, dz: -Math.cos(s.turn) * s.side };
})).filter(p => FLOORS.front.inside(p.x, p.z) && STALLS.every(s => { const c = Math.cos(s.turn), n = Math.sin(s.turn), u = p.x - s.x, v = p.z - s.z; return Math.abs(u * c + v * n) > s.long / 2 + 0.4 || Math.abs(v * c - u * n) > s.deep / 2 + 0.4; }) && STEMS.every(w => !w.sides.every(q => q.x * p.x + q.z * p.z < q.d + 0.3)));

export interface Buyer { x: number; y: number; z: number; dx: number; dz: number; ph: number; gait: number; size: number; build: number; pose: number; seed: number }
interface Goer extends Buyer { way: Corner<'square'>[]; next: number; gone: number; wait: number; pace: number; side: number; off: number; here: number }
const STRIDE = 5.8, BUILDS = [0, 0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8, 8], POSES = [0, 0, 1, 3, 3];
/** The sellers: one or two behind each counter. */
export const SELLERS: Buyer[] = STALLS.flatMap((s, i) => Array.from({ length: s.long > 5 ? 2 : 1 }, (_, k, n = s.long > 5 ? 2 : 1): Buyer => {
  const next = chance(101 + 37 * i + k), [x, z] = by(s, (k + 0.3 + 0.4 * next()) * s.long / n - s.long / 2, -s.deep / 2 + 0.45);
  return { x, y: STREET.walk, z, dx: -Math.sin(s.turn) * s.side, dz: Math.cos(s.turn) * s.side, ph: 0, gait: 0, size: 0.95 + 0.1 * next(), build: [0, 1, 2, 8][Math.floor(next() * 4)], pose: Math.floor(next() * 2), seed: next() * 10 };
}));
/** Makes the buyers. They walk from counter to counter, and stand a while at each. */
export function makeBuyers(count: number, seed = 5) {
  const next = chance(seed), taken = new Set<number>();
  const PATHS = makeRoutes<'square'>({ floors: { square: { ...FLOORS.front, walls: [...FLOORS.front.walls, ...STALLS.map(s => round(corners(s), 0.35))] } }, links: [] });
  const free = () => { for (let i = 0; i < 60; i++) { const k = Math.floor(next() * FRONTS.length); if (!taken.has(k)) return k; } return -1; };
  const spot = (k: number): Spot<'square'> => ({ floor: 'square', x: FRONTS[k].x, z: FRONTS[k].z });
  const all: Goer[] = [];
  for (let i = 0; i < Math.min(count, FRONTS.length * 0.7); i++) {
    const here = free(), build = BUILDS[Math.floor(next() * BUILDS.length)];
    if (here < 0) break;
    taken.add(here);
    all.push({ ...FRONTS[here], y: STREET.walk, ph: next() * 6, gait: 0, size: 0.94 + 0.1 * next(), build, pose: build === 3 ? 0 : POSES[Math.floor(next() * POSES.length)], seed: next() * 10, way: [], next: 1, gone: 0, wait: next() * 25, pace: 0.75 + 0.35 * next(), side: 0.1 + 0.4 * next(), off: 0, here });
  }
  /** Sends one on to a counter that is not far. */
  function go(p: Goer) {
    let to = -1;
    for (let i = 0; i < 12; i++) { const k = free(); if (k >= 0 && (to < 0 || Math.hypot(FRONTS[k].x - p.x, FRONTS[k].z - p.z) < Math.hypot(FRONTS[to].x - p.x, FRONTS[to].z - p.z)) && (i < 4 || next() < 0.5)) to = k; }
    const way = to < 0 ? null : PATHS.route(spot(p.here), spot(to));
    if (!way) { p.wait = 5; return; }
    taken.delete(p.here);
    taken.add(to);
    Object.assign(p, { way, next: 1, gone: 0, here: to });
  }
  /** Moves them on by dt seconds. */
  function step(dt: number) {
    for (const p of all) {
      if (!p.way.length) {
        p.gait -= p.gait * Math.min(1, dt * 5);
        if ((p.wait -= dt) < 0) go(p);
        continue;
      }
      const a = p.way[p.next - 1], b = p.way[p.next], d = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6, dx = (b.x - a.x) / d, dz = (b.z - a.z) / d;
      p.gone = Math.min(d, p.gone + p.pace * dt);
      p.gait += (1 - p.gait) * Math.min(1, dt * 6);
      p.ph += p.pace * dt * STRIDE;
      p.dx = dx;
      p.dz = dz;
      // Each keeps a little to the right, and closes in on the corners.
      const x = a.x + dx * p.gone, z = a.z + dz * p.gone, lane = p.side * Math.min(1, p.gone / 2, (d - p.gone) / 2), goal = PATHS.clear('square', x - dz * lane, z + dx * lane) ? lane : 0, most = 0.7 * dt;
      p.off = Math.min(lane, p.off + Math.min(most, Math.max(-most, goal - p.off)));
      p.x = x - dz * p.off;
      p.z = z + dx * p.off;
      if (p.gone < d) continue;
      p.gone = 0;
      if (++p.next < p.way.length) continue;
      const { dx: lx, dz: lz } = FRONTS[p.here];
      Object.assign(p, { way: [], x: b.x, z: b.z, dx: lx, dz: lz, wait: 6 + 22 * next() });
    }
  }
  return { all: all as readonly Buyer[], step };
}
