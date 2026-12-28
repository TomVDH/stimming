// The wires over the trams: one wire over each track, the poles that hold it in the open, and the holders under a ceiling. Pure: no three.js here.
// Street View shows grey poles beside the tracks. Each place is a guess.
import { fine, path, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { DECK, HALL, METRO_WAYS, railOf, ROOM, STREET, TUNNEL } from './dims.ts';
import { clear, POSTS } from './lamps.ts';
import { BLOCK, TRAM_WAYS, TRAMS, VIADUCT } from './map.ts';
import { SPANS } from './wires.ts';

/** How high the trams' pantographs reach over the rails. The ceiling of the covered street sets it, and the real wires in the open hang higher. */
export const REACH = 4.2;
/** The wire's underside over the street, and the top of a pole. */
export const TRAM_WIRE = STREET.road + 0.02 + REACH, POLE = 7.6;
/** True where the tracks run under the viaduct. */
export const roofed = (p: Point) => [VIADUCT.deck, VIADUCT.bridge, VIADUCT.past].some(l => within(p, l));

/** One support in the open: its poles, one or two, and where the wires cross between them. */
export interface Holder { poles: Point[]; wires: Point[] }
const NEAR = 9.5, STEP = 22;
/** Where the tracks cross the line through p square to the way, as metres to its right. */
function across(p: Point, n: Point): number[] {
  const out: number[] = [];
  for (const line of TRAMS) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], side = (q: Point) => (q[0] - p[0]) * -n[1] + (q[1] - p[1]) * n[0], u = side(a), v = side(b);
    if (u === v || u * v > 0) continue;
    const t = u / (u - v), at: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = (at[0] - p[0]) * n[0] + (at[1] - p[1]) * n[1];
    if (Math.abs(d) < NEAR && Math.hypot(at[0] - p[0] - n[0] * d, at[1] - p[1] - n[1] * d) < 0.1) out.push(d);
  }
  return out.sort((a, b) => a - b).filter((d, i, l) => !i || d - l[i - 1] > 0.3);
}
const free = (p: Point) => clear(p, 0.35) && !roofed(p) && POSTS.every(q => Math.hypot(q.x - p[0], q.z - p[1]) > 1.5) && SPANS.every(s => [s.front, s.back].every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 2));
export const HOLDERS: Holder[] = (() => {
  const out: Holder[] = [], mids: Point[] = [];
  for (const line of [TRAM_WAYS.home, TRAM_WAYS.in, TRAM_WAYS.out]) {
    const way = path(line);
    for (let s = 4; s < way.long; s += 3) {
      const { x, z, turn } = way.at(s), p: Point = [x, z], n: Point = [-Math.sin(turn), Math.cos(turn)];
      if (roofed(p) || x < BLOCK.x0 + 1 || x > BLOCK.x1 - 1 || z < BLOCK.back + 1 || z > BLOCK.front - 1 || mids.some(q => Math.hypot(q[0] - x, q[1] - z) < STEP)) continue;
      const ds = across(p, n), ends = ([[ds[0], -1], [ds[ds.length - 1], 1]] as const).map(([edge, way]): Point | null => {
        for (let d = 1.4; d < 10; d += 0.4) { const q: Point = [x + n[0] * (edge + way * d), z + n[1] * (edge + way * d)]; if (free(q)) return q; }
        return null;
      });
      const wires = ds.map((d): Point => [x + n[0] * d, z + n[1] * d]), one = ends.filter((q): q is Point => !!q).filter(q => wires.every(w => Math.hypot(w[0] - q[0], w[1] - q[1]) < 11));
      const poles = one.length ? [one.reduce((a, b) => { const far = (q: Point) => Math.max(...wires.map(w => Math.hypot(w[0] - q[0], w[1] - q[1]))); return far(b) < far(a) ? b : a; })] : ends[0] && ends[1] ? [ends[0], ends[1]] : [];
      if (poles.length) { out.push({ poles, wires }); mids.push(p); }
    }
  }
  return out;
})();

/** One piece of wire at a height. */
export interface Strand { a: Point; b: Point; y: number }
const cut = (line: readonly Point[], step: number, y: number): Strand[] => fine(line, step).slice(1).map((b, i, l) => ({ a: i ? l[i - 1] : line[0], b, y }));
const DEEP = (['upper', 'lower'] as const).map(level => ({ line: METRO_WAYS[`${level}Tram`], y: railOf(level) + REACH, ceiling: level === 'upper' ? HALL - ROOM.slab : railOf('upper') - 0.4 - ROOM.slab }));
export const STRANDS: Strand[] = [...TRAMS.flatMap(l => cut(l, 5, TRAM_WIRE)), ...[TRAM_WAYS.in, TRAM_WAYS.out].flatMap(l => cut(l.filter(p => p[0] > 20 && p[1] < -60), 6, TRAM_WIRE)), ...DEEP.flatMap(({ line, y }) => cut(line, 8, y))];
/** The holders under a ceiling: each point, the wire's height and the ceiling's. */
export const HANGERS: { at: Point; y: number; top: number }[] = [
  ...TRAMS.flatMap(l => fine(l, 8)).filter(p => roofed(p) && p[0] > BLOCK.x0 && p[0] < BLOCK.x1).map(at => ({ at, y: TRAM_WIRE, top: DECK.ceiling })),
  ...DEEP.flatMap(({ line, y, ceiling }) => fine(line, 8).filter(p => p[1] > TUNNEL + 20 && p[1] < BLOCK.front - 1).map(at => ({ at, y, top: ceiling }))),
];
