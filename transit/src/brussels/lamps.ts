// Where the lamps stand and the strips of light hang: in the streets, on the squares and the platforms, and under each ceiling. Pure: no three.js here.
// The kinds of lamp follow Street View (2024) and photographs. The map has none of them, so their places are guesses.
import { nearest, path, spans, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, canopies, CANOPY, CLIMB, COLUMNS, DECK, HALL, HALLS, holeOver, island, railOf, ROOM, STAIRS, STREET, UPS } from './dims.ts';
import type { Level } from './dims.ts';
import { BUILDINGS, PLATFORMS, STANDS, STREETS, TREES } from './map.ts';
import { ZEBRAS } from './zebras.ts';

/** A post. foot is the ground's height, and high the heads' height over it. ways are the ways that its arms point, reach is their length, and power each head's light against a street lamp's. */
export interface Post { x: number; z: number; foot: number; high: number; ways: Point[]; reach: number; power: number; tone: 'zinc' | 'steel' }
const DRIVEN = STREETS.filter(s => s.kind === 'road' || s.kind === 'tram').map(s => s.line);
/** How far a point lies from the nearest road or tram way, or 0 on one. */
export const offRoads = (p: Point) => DRIVEN.some(l => within(p, l)) ? 0 : Math.min(...DRIVEN.map(l => nearest([...l, l[0]], p).d));
/** True where a post stands in nobody's way. */
export const clear = (p: Point, room = 0.3) => offRoads(p) > room && TREES.every(({ at }) => Math.hypot(at[0] - p[0], at[1] - p[1]) > 2) && ZEBRAS.every(z => nearest([[...z.a], [...z.b]], p).d > z.half + 1) && !BUILDINGS.some(b => within(p, b.line))
  && p[0] > BLOCK.x0 + 1.5 && p[0] < BLOCK.x1 - 1.5 && p[1] > BLOCK.back + 1.5 && p[1] < BLOCK.front - 1.5 && !(Math.abs(p[0] - STAIRS.street.x) < 3 && p[1] > 22 && p[1] < 45);
/** Posts on a line, step metres apart. One that would stand in the way moves on a little. */
function row(line: Point[], step: number, from: number, post: (p: Point, turn: number) => Post, room = 0.3): Post[] {
  const way = path(line), out: Post[] = [];
  for (let s = from; s < way.long; s += step) for (const d of [0, 2, -2, 4, -4, 6, -6]) {
    const { x, z, turn } = way.at(Math.max(0, s + d));
    if (s + d < way.long && clear([x, z], room)) { out.push(post([x, z], turn)); break; }
  }
  return out;
}
/** The middle of the strip between the two roads of the avenue at x. */
const strip = (x: number): Point[] => STREETS.filter(s => s.kind === 'island').flatMap(s => spans(s.line, x)).filter(([a, b]) => a > 63 && b < 71).map(([a, b]): Point => [x, (a + b) / 2]);
/** The avenue: tall slim posts on the strip in the middle, with an arm over each road. */
const avenue = [-14, 8, 36, 66, 94, 122, 144].flatMap(x => [0, 2, -2, 4, -4].flatMap(d => strip(x + d)).filter(p => clear(p, 0.2)).slice(0, 1)).map(([x, z]): Post => ({ x, z, foot: STREET.walk, high: 9.8, ways: [[0, 1], [0, -1]], reach: 2.4, power: 2.2, tone: 'zinc' }));
/** The squares: dark masts with four heads like wings. */
const mast = ([x, z]: Point): Post => ({ x, z, foot: STREET.walk, high: 10.2, ways: [[0.8, 0.6], [-0.8, 0.6], [0.8, -0.6], [-0.8, -0.6]], reach: 1.6, power: 0.95, tone: 'steel' });
const squares = [
  ...row([[-7, -150], [0, -134], [9, -121.5], [21, -112.8], [38, -105.2], [133, -75.5]], 31, 6, mast), ...row([[24, 37.4], [130, 37.4]], 34, 4, mast), ...row([[-16, -128], [-17, -112]], 40, 2, mast), ...row([[18, -156], [34, -150]], 40, 4, mast),
];
/** The side streets: lower posts with one arm or two. */
const small = (ways: Point[]) => ([x, z]: Point): Post => ({ x, z, foot: STREET.walk, high: 8, ways, reach: 1.5, power: 1.2, tone: 'zinc' });
const sides = [
  ...row([[166.6, -140], [166.6, -76]], 26, 8, small([[-1, 0]])), ...row([[149.4, -150], [149.4, -84]], 28, 12, small([[1, 0]])), ...row([[162.4, 30], [162.1, 52]], 30, 6, small([[1, 0], [-1, 0]]), 0.2),
  ...row([[-66, 54], [-40, 54]], 22, 4, small([[0, 1]])), ...row([[-60, 75.4], [-38, 75.4]], 30, 8, small([[0, -1]])),
];
/** The middle of a platform at x. */
const middle = (line: readonly Point[], x: number) => { const s = spans(line, x).sort((a, b) => b[1] - b[0] - a[1] + a[0])[0]; return s && s[1] - s[0] > 3 ? (s[0] + s[1]) / 2 : null; };
/** The platforms past the roofs have white posts with a head to each side. */
const platforms = PLATFORMS.flatMap(({ line }) => Array.from({ length: 12 }, (_, i) => CANOPY.end + 9 + i * 17).flatMap((x): Post[] => { const z = middle(line, x); return z === null || z < -100 && x > 90 ? [] : [{ x, z, foot: DECK.platform, high: 4.5, ways: [[0, 1], [0, -1]], reach: 0.8, power: 0.42, tone: 'zinc' }]; }));
export const POSTS: Post[] = [...avenue, ...squares, ...sides, ...platforms];

/** A light with no face of its own: the strips under the platforms' roofs, in the covered street, and under the station's concrete roof. It hangs lower than they do, clear of the roof in the distance field. */
export interface Lamp { x: number; y: number; z: number; power: number }
const every = (a: number, b: number, step: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / step) + 1) }, (_, i) => a + i * step);
/** The two lines of light under a platform's roof, as z at x. */
const rows = (line: readonly Point[], x: number) => spans(line, x).filter(([a, b]) => b - a > 2).flatMap(([a, b]) => b - a > 4 ? [a + (b - a) * 0.24, a + (b - a) * 0.76] : [(a + b) / 2]);
const roofs = canopies();
export const LAMPS_UNDER: Lamp[] = [
  ...roofs.flatMap(l => every(BLOCK.x0 + 4, CANOPY.end - 3, 9).flatMap(x => { const zs = rows(l, x); return zs.length ? [{ x, y: CANOPY.y - 1, z: zs.reduce((s, z) => s + z / zs.length, 0), power: 0.5 }] : []; })),
  ...every(-66, -40, 6.5).map(x => ({ x, y: 3.55, z: 52.6, power: 0.35 })), ...every(35, 50, 7).map(z => ({ x: -37.4, y: 3.55, z, power: 0.35 })),
  // The covered street, over the buses and the trams, and the road under the bridge.
  ...every(-76, 20, 12).flatMap(z => [-29.5, -18, -7].map(x => ({ x, y: 3.5, z, power: 0.55 }))), ...every(-26, 18, 11).flatMap(z => [145, 157].map(x => ({ x, y: 3.5, z, power: 0.5 }))),
];

/** A strip of light under a ceiling: its middle, its length, and true when it runs along z. warm is the yellow light of the covered street. All of them burn by day too. */
export interface Strip { x: number; y: number; z: number; long: number; across: boolean; warm: boolean }
const under = (y: number, long: number, across: boolean, warm = false) => ([x, z]: Point): Strip => ({ x, y: y - 0.05, z, long, across, warm });
const pairs = (xs: number[], zs: number[]): Point[] => xs.flatMap(x => zs.map((z): Point => [x, z]));
const inHole = ([x, z]: Point) => [holeOver(STAIRS.street), ...UPS.map(u => ({ ...u.hole, a: CLIMB.foot }))].some(h => x > h.a - 1.4 && x < h.b + 1.4 && z > h.c - 0.4 && z < h.d + 0.4);
/** The reach of an outline along x at z. */
const wideAt = (line: readonly Point[], z: number) => spans(line.map(([x, w]): Point => [w, x]), z);
const [CORRIDOR, WIDE] = HALLS, SLAB = ROOM.slab, ceiling: Record<Level, number> = { upper: HALL - SLAB, lower: railOf('upper') - 0.4 - SLAB };
export const STRIPS: Strip[] = [
  // Long lines of white light run along the platforms' roofs.
  ...roofs.flatMap(l => every(BLOCK.x0 - 10, CANOPY.end - 2, 3.4).flatMap(x => rows(l, x).map((z): Point => [x, z]))).map(under(CANOPY.y, 2.9, false)),
  // The station's concrete roof over the pavement.
  ...every(-68, -40, 4).map((x): Point => [x, 52.4]).map(under(3.7, 2, false)),
  // The hall under the tracks.
  ...pairs(every(BLOCK.x0 + 2, -40, 8), every(-108, 20, 8)).filter(p => !inHole(p)).map(under(DECK.ceiling, 2.4, false)),
  // Yellow lamps on both sides of the columns in the covered street, and under the bridge over the second street.
  ...every(-80, 18, 8).flatMap(z => [...COLUMNS(z).flatMap(x => [x - 1.6, x + 1.6]), -32.6].map((x): Point => [x, z + 4])).map(under(DECK.ceiling, 0.7, true, true)),
  ...pairs([145, 157, 166], every(-28, 20, 9)).map(under(DECK.ceiling, 0.7, true, true)),
  // The ticket hall.
  ...pairs(every(WIDE.a + 5, WIDE.b - 4, 7), [51, 58.5, 66]).concat(pairs([-29, -20, -14, -5], every(CORRIDOR.c + 4, 44, 7))).map(under(STREET.under, 2.4, false)),
  // Two lines over each half of the metro's platforms, and one over each narrow platform.
  ...(['upper', 'lower'] as const).flatMap(level => {
    const { metro, tram } = island(level), narrow = STANDS.filter(s => s.level === level).map(s => s.line).filter(l => { const xs = l.map(p => p[0]); return Math.max(...xs) - Math.min(...xs) <= 8; });
    return every(ROOM.north + 3, 62, 3.4).flatMap(z => [...[metro, tram].flatMap(l => wideAt(l, z).flatMap(([a, b]) => b - a > 3.4 ? [a + 0.9, b - 0.9] : [(a + b) / 2])), ...narrow.flatMap(l => wideAt(l, z).map(([a, b]) => (a + b) / 2))].map((x): Point => [x, z])).filter(([x, z]) => Object.values(STAIRS).every(s => Math.abs(x - s.x) > s.w / 2 + 0.3 || z < Math.min(s.z0, s.z1) - 1 || z > Math.max(s.z0, s.z1) + 1)).map(under(ceiling[level], 2.9, true));
  }),
];
