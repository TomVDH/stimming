// The ways of the cars: from one end of the block to another, over the streets of the map and their one-way rules.
// Cars keep right. No traffic light stands here: at a junction the first one goes first (junctions.ts). Pure: no three.js here.
import { partsOf } from '../crossings.ts';
import type { Part } from '../crossings.ts';
import type { Point } from '../lines.ts';
import type { Stop } from '../sight.ts';
import { spotsOn } from '../ways.ts';
import type { Spots } from '../ways.ts';
import { passesOf } from './junctions.ts';
import type { Pass } from './junctions.ts';
import { ROADS } from './map.ts';
import { ZEBRAS } from './zebras.ts';

/** Where cars come in from the dark, and where they go out: points of the map past the block and past the city behind it. */
export const ENDS = {
  west: { in: [-130.6, 69.8], out: [-131.4, 58.3] }, east: { in: [243, 63.9], out: [236.6, 72.1] }, right: { in: [240.7, -46.1], out: [236, -83] },
  hotel: { in: [-147.1, -283.8], out: [-147, -295.5] }, back: { in: [23.7, -402], out: [44, -375.6] },
  town: { in: [51.5, 134.5], out: [51.5, 134.5] }, argonne: { in: [153.1, 145.9], out: null }, england: { in: null, out: [-34.4, 162.1] },
} as const satisfies Record<string, { in: Point | null; out: Point | null }>;
type End = keyof typeof ENDS;
/** One way through. share is how many of a hundred cars take it. */
export interface Route extends Spots { id: string; share: number; gives: Stop[]; passes: Pass[]; parts: Part[] }

/** A road in both ways has its lanes this far from its middle. Short pieces between two roads have one lane. */
const HALF = 1.6, SHORT = 6;
/** A corner is rounded over this many metres to each side. */
const ROUND = 8, EASE = 2;
/** Half the width of a car. */
const WIDE = 0.95;
const key = (p: Point) => p.join();
interface Step { from: string; to: string; line: Point[]; long: number; off: number }
/** A straight piece of a way, off metres to the right of the line from a to b. */
export interface Piece { a: Point; b: Point; off: number }
const length = (l: readonly Point[]) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
/** Every step from one point of the map to the next, in the way that cars may drive it. */
const STEPS = ROADS.flatMap(({ both, line }) => line.slice(1).flatMap((b, i): Step[] => {
  const a = line[i], off = both && length(line) > SHORT ? HALF : 0, step = (p: Point, q: Point): Step => ({ from: key(p), to: key(q), line: [p, q], long: length([p, q]), off });
  return both ? [step(a, b), step(b, a)] : [step(a, b)];
}));
/** The shortest way that the one-way rules allow. */
function drive(from: Point, to: Point): Step[] {
  const far = new Map([[key(from), 0]]), by = new Map<string, Step>(), open = new Set([key(from)]);
  while (open.size) {
    const at = [...open].reduce((a, b) => far.get(a)! < far.get(b)! ? a : b);
    open.delete(at);
    if (at === key(to)) break;
    for (const s of STEPS) if (s.from === at && far.get(at)! + s.long < (far.get(s.to) ?? Infinity)) { far.set(s.to, far.get(at)! + s.long); by.set(s.to, s); open.add(s.to); }
  }
  const out: Step[] = [];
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
/** The pieces from one point of the map to another, each in its lane. skip leaves points of the map out, where it draws a hook. */
export function over(from: Point, to: Point, skip: readonly Point[] = []): Piece[] {
  const left = new Set(skip.map(key)), kept: Piece[] = [];
  for (const { line: [a, b], off, from: at } of drive(from, to)) { if (left.has(at) && kept.length) kept[kept.length - 1].b = b; else kept.push({ a, b, off }); }
  return kept;
}
/** The line of a way from its pieces, with corners that are rounded over half metres to each side. */
export function lay(pieces: readonly Piece[], half: number): Point[] {
  // One point for each half metre.
  const raw = pieces.flatMap(({ a, b, off }): Point[] => {
    const u = b[0] - a[0], v = b[1] - a[1], long = Math.hypot(u, v), n = Math.max(1, Math.round(long * 2));
    return Array.from({ length: n }, (_, i) => [a[0] + u * i / n - v / long * off, a[1] + v * i / n + u / long * off]);
  });
  return round(round(raw, half), EASE);
}

/** The length on a way that lies nearest to a point. */
export function nearestOn({ spots, long }: Pick<Spots, 'spots' | 'long'>, [x, z]: Point) {
  let s = 0, d = Infinity;
  for (let i = 0; i <= long; i++) { const e = Math.hypot(spots[2 * i] - x, spots[2 * i + 1] - z); if (e < d) { d = e; s = i; } }
  return { s, d };
}
/** One way through. skip leaves points of the map out, and by is a point that the way passes. */
function route(from: End, to: End, share: number, skip: readonly Point[] = [], by?: Point): Route {
  const a = ENDS[from].in!, b = ENDS[to].out!, way = spotsOn(lay(by ? [...over(a, by), ...over(by, b)] : over(a, b, skip), ROUND));
  return { ...way, id: `${from} to ${to}`, share, gives: [], passes: passesOf({ ...way, gives: [] }, WIDE), parts: partsOf(ZEBRAS, way.spots, 1) };
}
/** The map draws the turn off avenue Fonsny under the viaduct as a hook. */
const HOOK: Point[] = [[162.4, 63.3], [163.7, 60.9]];
export const ROUTES: Route[] = [
  route('west', 'east', 25), route('east', 'west', 24),
  route('west', 'hotel', 5), route('east', 'hotel', 4, HOOK), route('west', 'right', 3), route('east', 'right', 3, HOOK),
  route('right', 'west', 7), route('right', 'hotel', 4), route('hotel', 'west', 5), route('hotel', 'right', 3),
  route('argonne', 'east', 4), route('town', 'east', 4),
  route('west', 'england', 2), route('east', 'england', 2), route('east', 'town', 2), route('west', 'town', 2),
  route('back', 'back', 3, [], [28.2, -141.4]), route('back', 'west', 2),
];
