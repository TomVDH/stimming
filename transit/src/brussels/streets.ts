// The ways of the cars: from one end of the block to another, over the streets of the map and their one-way rules.
// Cars keep right. No traffic light stands here: a side street gives way, and so does who turns left. Pure: no three.js here.
import type { Pose } from '../../../shared/trafficsim.js';
import type { Point } from '../lines.ts';
import type { Stop } from '../sight.ts';
import { poseAt, spotsOn } from '../ways.ts';
import type { Spots } from '../ways.ts';
import { ROADS } from './map.ts';

/** Where cars come in from the dark, and where they go out: points of the map past the block. */
const ENDS = {
  west: { in: [-130.6, 69.8], out: [-131.4, 58.3] }, east: { in: [243, 63.9], out: [236.6, 72.1] }, right: { in: [240.7, -46.1], out: [236, -83] },
  hotel: { in: [-28.5, -219.5], out: [-28.5, -219.5] }, back: { in: [103.7, -235.4], out: [130.3, -209.5] },
  town: { in: [51.5, 134.5], out: [51.5, 134.5] }, argonne: { in: [153.1, 145.9], out: null }, england: { in: null, out: [-34.4, 162.1] },
} as const satisfies Record<string, { in: Point | null; out: Point | null }>;
type End = keyof typeof ENDS;
/** One way through. share is how many of a hundred cars take it. */
export interface Route extends Spots { id: string; share: number; gives: Stop[] }

/** A road in both ways has its lanes this far from its middle. Short pieces between two roads have one lane. */
const HALF = 1.6, SHORT = 6;
/** A corner is rounded over this many metres to each side. */
const ROUND = 8, EASE = 2;
const key = (p: Point) => p.join();
interface Piece { from: string; to: string; line: Point[]; long: number; off: number }
const length = (l: readonly Point[]) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
/** Every step from one point of the map to the next, in the way that cars may drive it. */
const STEPS = ROADS.flatMap(({ both, line }) => line.slice(1).flatMap((b, i): Piece[] => {
  const a = line[i], off = both && length(line) > SHORT ? HALF : 0, step = (p: Point, q: Point): Piece => ({ from: key(p), to: key(q), line: [p, q], long: length([p, q]), off });
  return both ? [step(a, b), step(b, a)] : [step(a, b)];
}));
/** The shortest way that the one-way rules allow. */
function drive(from: Point, to: Point): Piece[] {
  const far = new Map([[key(from), 0]]), by = new Map<string, Piece>(), open = new Set([key(from)]);
  while (open.size) {
    const at = [...open].reduce((a, b) => far.get(a)! < far.get(b)! ? a : b);
    open.delete(at);
    if (at === key(to)) break;
    for (const s of STEPS) if (s.from === at && far.get(at)! + s.long < (far.get(s.to) ?? Infinity)) { far.set(s.to, far.get(at)! + s.long); by.set(s.to, s); open.add(s.to); }
  }
  const out: Piece[] = [];
  for (let at = key(to); at !== key(from); at = out[0].from) { const s = by.get(at); if (!s) throw new Error(`no way for cars from ${from} to ${to}`); out.unshift(s); }
  return out;
}
/** Each point becomes the mean of the way half metres before and after it. */
function round(line: readonly Point[], half: number): Point[] {
  return line.map((_, i) => {
    const n = Math.min(half * 2, i, line.length - 1 - i), part = line.slice(i - n, i + n + 1);
    return [0, 1].map(k => part.reduce((s, p) => s + p[k], 0) / part.length) as Point;
  });
}
/** The line of a way: its pieces in their lanes, with round corners. skip leaves points of the map out, where it draws a hook. */
function draw(pieces: Piece[], skip: readonly Point[]): Point[] {
  const left = new Set(skip.map(key)), kept: { a: Point; b: Point; off: number }[] = [];
  for (const { line: [a, b], off, from } of pieces) { if (left.has(from) && kept.length) kept[kept.length - 1].b = b; else kept.push({ a, b, off }); }
  // One point for each half metre.
  const raw = kept.flatMap(({ a, b, off }): Point[] => {
    const u = b[0] - a[0], v = b[1] - a[1], long = Math.hypot(u, v), n = Math.max(1, Math.round(long * 2));
    return Array.from({ length: n }, (_, i) => [a[0] + u * i / n - v / long * off, a[1] + v * i / n + u / long * off]);
  });
  return round(round(raw, ROUND), EASE);
}

/** Lines where a car waits until the way is free. dx and dz are the way that it drives there, and clear the metres of its way that must be free. */
export const GIVES: { key: string; at: Point; dx: number; dz: number; clear: number }[] = [
  // Out of the side streets, onto avenue Fonsny.
  { key: 'argonne', at: [153.8, 74.6], dx: 0, dz: -1, clear: 9 }, { key: 'town', at: [53.6, 74.3], dx: 0, dz: -1, clear: 9 }, { key: 'viaduct', at: [156.2, 59], dx: 0, dz: 1, clear: 22 },
  // Over the lane of those who come from the other side.
  { key: 'north', at: [156.6, 65.9], dx: 0.5, dz: -0.8, clear: 20 },
  { key: 'townOut', at: [50.5, 67.6], dx: 0, dz: 1, clear: 9 }, { key: 'england', at: [-32.3, 67.2], dx: 0, dz: 1, clear: 9 },
  // By the back of the viaduct.
  { key: 'right', at: [167.6, -68.6], dx: -1, dz: -0.3, clear: 26 }, { key: 'corner', at: [0, -171], dx: -1, dz: 0, clear: 16 },
  // Before the trams. By the back of the viaduct a car crosses their tracks and the corner in one go.
  { key: 'avenue', at: [-21, 61.4], dx: -1, dz: 0, clear: 42 }, { key: 'back', at: [139.5, -78.2], dx: 1, dz: 0.3, clear: 32 }, { key: 'tracks', at: [150.8, -77.4], dx: -1, dz: -0.3, clear: 14 },
];
/** At these lines a car looks for trams only. */
export const TRACKS = ['avenue', 'tracks'];
/** The length on a way that lies nearest to a point. */
export function nearestOn({ spots, long }: Pick<Spots, 'spots' | 'long'>, [x, z]: Point) {
  let s = 0, d = Infinity;
  for (let i = 0; i <= long; i++) { const e = Math.hypot(spots[2 * i] - x, spots[2 * i + 1] - z); if (e < d) { d = e; s = i; } }
  return { s, d };
}
const p: Pose = { x: 0, z: 0, dx: 1, dz: 0 };
function route(from: End, to: End, share: number, skip: readonly Point[] = []): Route {
  const way = spotsOn(draw(drive(ENDS[from].in!, ENDS[to].out!), skip));
  const gives = GIVES.flatMap((g): Stop[] => {
    const { s, d } = nearestOn(way, g.at), { dx, dz } = poseAt(way, s, p);
    return d < 2 && dx * g.dx + dz * g.dz > 0.75 * Math.hypot(g.dx, g.dz) ? [{ key: g.key, s, clear: g.clear }] : [];
  }).sort((a, b) => a.s - b.s);
  return { ...way, id: `${from} to ${to}`, share, gives };
}
/** The map draws the turn off avenue Fonsny under the viaduct as a hook. */
const HOOK: Point[] = [[162.4, 63.3], [163.7, 60.9]];
export const ROUTES: Route[] = [
  route('west', 'east', 25), route('east', 'west', 24),
  route('west', 'hotel', 5), route('east', 'hotel', 4, HOOK), route('west', 'right', 3), route('east', 'right', 3, HOOK),
  route('right', 'west', 7), route('right', 'hotel', 4), route('hotel', 'west', 5), route('hotel', 'right', 3),
  route('argonne', 'east', 4), route('town', 'east', 4),
  route('west', 'england', 2), route('east', 'england', 2), route('east', 'town', 2), route('west', 'town', 2),
  route('back', 'back', 3), route('back', 'west', 2),
];
