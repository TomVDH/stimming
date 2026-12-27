// The fare gates: four rows that shut the station houses and the hall off from the street, and who takes which lane. Pure: no three.js here.
import type { Point as Corner, Stairs } from '../../../shared/diorama/routes.js';
import { HALL, street } from './dims.ts';
import { STATION } from './map.ts';
import type { Point } from './map.ts';

/** One lane. a lies before it on the street's side, and b behind it. way tells who takes it: people who go in, out, or both. */
export interface Lane { id: number; mid: Point; a: Point; b: Point; w: number; way: 'in' | 'out' | 'both' }
/** A row of gates across a hall. across and inward are its ways. ends are the hall's walls, in metres along across, and boxes the cabinets' middles. */
export interface Row { floor: 'station' | 'hall'; mid: Point; across: Point; inward: Point; ends: [number, number]; boxes: number[]; lanes: Lane[] }
/** A cabinet's size, the width of a lane and of the wide lane, and how far people stand before a row. */
export const GATE = { long: 1.7, wide: 0.28, high: 0.98, lane: 0.6, big: 0.95, off: 1.25 };

const { houseEast, houseWest } = STATION;
const along = (p: Point, q: Point, d: number): Point => [p[0] + q[0] * d, p[1] + q[1] * d];
/** Where the line through p along u leaves an outline, on each side of p. */
function walls(line: readonly Point[], p: Point, u: Point): [number, number] {
  let lo = -Infinity, hi = Infinity;
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length], v = [b[0] - a[0], b[1] - a[1]], n = u[0] * v[1] - u[1] * v[0];
    if (Math.abs(n) < 1e-9) return;
    const w = [a[0] - p[0], a[1] - p[1]], t = (w[0] * v[1] - w[1] * v[0]) / n, k = (w[0] * u[1] - w[1] * u[0]) / n;
    if (k >= 0 && k <= 1) { if (t < 0) lo = Math.max(lo, t); else hi = Math.min(hi, t); }
  });
  return [lo, hi];
}
let id = 0;
/** A row of n lanes and one wide lane. inward is the way in from the street. People keep to the right. */
function row(floor: Row['floor'], line: readonly Point[], mid: Point, inward: Point, n: number): Row {
  const across: Point = [-inward[1], inward[0]], wide = [...Array<number>(n).fill(GATE.lane), GATE.big], full = wide.reduce((s, w) => s + w + GATE.wide, GATE.wide), boxes = [-full / 2 + GATE.wide / 2], lanes: Lane[] = [];
  wide.forEach((w, i) => {
    const box = boxes[i], o = box + (GATE.wide + w) / 2, m = along(mid, across, o);
    boxes.push(box + GATE.wide + w);
    // across points to the right of the people who go in.
    lanes.push({ id: id++, mid: m, a: along(m, inward, -GATE.off), b: along(m, inward, GATE.off), w, way: i === n ? 'both' : o > 0 ? 'in' : 'out' });
  });
  return { floor, mid, across, inward, ends: walls(line, mid, across), boxes, lanes };
}
const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const unit = (a: Point, b: Point): Point => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
/** A row d metres inside the open side from a to b. next is the corner after b, inside the hall. */
const inside = (line: Point[], a: Point, b: Point, next: Point, d: number, n: number) => { const u = unit(b, next); return row('station', line, along(middle(a, b), u, d), u, n); };
/** The rows: both houses at Broadway, the west house at the trench, and the hall over the lower platform. */
export const ROWS: readonly Row[] = [
  inside(houseWest, houseWest[3], houseWest[0], houseWest[1], 2.4, 5),
  inside(houseWest, houseWest[1], houseWest[2], houseWest[3], 1.45, 5),
  inside(houseEast, houseEast[0], houseEast[1], houseEast[2], 2.4, 3),
  row('hall', [[HALL.x0, HALL.north], [HALL.x0, -24.8], [-28, -24.8], houseEast[1], houseEast[2], [HALL.x1, HALL.north]], [-43, -31], [0, -1], 5),
];
export const LANES: readonly Lane[] = ROWS.flatMap(r => r.lanes);
/** The floor under a row's point. */
export const footOf = (r: Row, [x, z]: Point) => r.floor === 'hall' ? HALL.y : street(x, z) + 0.12;
/** The lanes as ways over the shut rows. */
export const LINKS: Stairs<Row['floor']>[] = ROWS.flatMap(r => r.lanes.map(({ a, b, w }) => ({ a, b, w, ends: [r.floor, r.floor] as [Row['floor'], Row['floor']] })));

/** A corner of a way at the far end of a lane. */
export type Through<F extends string> = Corner<F> & { lane?: number };
const key = (x: number, z: number) => `${x.toFixed(3)} ${z.toFixed(3)}`;
interface End { r: Row; l: Lane; end: 'a' | 'b' }
const AT = new Map<string, End>(ROWS.flatMap(r => r.lanes.flatMap((l): [string, End][] => [[key(...l.a), { r, l, end: 'a' }], [key(...l.b), { r, l, end: 'b' }]])));
/** The lanes to pick from in each row. Fewer take the wide lane, which serves both ways. */
const PICKS = new Map(ROWS.map(r => { const of = (way: 'in' | 'out') => r.lanes.flatMap(l => l.way === way ? [l, l] : l.way === 'both' ? [l] : []); return [r, { in: of('in'), out: of('out') }]; }));
type Find<F extends string> = (a: { floor: F; x: number; z: number }, b: { floor: F; x: number; z: number }) => Corner<F>[] | null;
/** Leads each way through a lane of its own direction, by chance, so that a crowd fills the whole row. find gives the way between two places. */
export function spread<F extends string>(way: Corner<F>[], find: Find<F>, next: () => number): Through<F>[] {
  const out: Through<F>[] = [way[0]];
  for (let k = 1; k < way.length; k++) {
    const p = way[k - 1], q = way[k], from = AT.get(key(p.x, p.z)), to = AT.get(key(q.x, q.z));
    if (!q.climb || !from || !to || from.l !== to.l) { out.push(q); continue; }
    const goesIn = from.end === 'a', all = PICKS.get(from.r)![goesIn ? 'in' : 'out'], l = all[Math.floor(next() * all.length)], [a, b] = goesIn ? [l.a, l.b] : [l.b, l.a];
    // The way to the lane and the way on from it bend a little. Neither may lead through a row again.
    const near = (from: Corner<F>, to: Corner<F>) => { const w = find(from, to); return w && !w.some(c => c.climb || c.ride || c.over !== undefined) ? w : null; };
    const start = { ...p, x: a[0], z: a[1], y: footOf(from.r, a) }, end = { ...q, x: b[0], z: b[1], y: footOf(from.r, b), climb: l.w, lane: l.id }, before = k > 1 ? out[k > 1 ? out.length - 2 : 0] : null, after = way[k + 1];
    const come = before && !p.climb ? near(before, start) : [start], go = after && !after.climb && !after.ride ? near({ ...end, climb: undefined }, after) : [];
    if (!come || !go || (after?.climb && l !== from.l)) { out.push({ ...q, lane: to.l.id }); continue; }
    out.pop();
    out.push(...(before ? come.slice(1) : come), end, ...go.slice(1, -1));
  }
  return out;
}
