// The hill: the soil up to the level of the tracks, the lid over their room, the strip behind it that sinks, the metro's tunnel, and the streets.
import type { Block } from '../../../../shared/diorama/field.js';
import { beside, fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { BASE, BED, BLOCK, HALL, hill, inHall, inWell, layer, low, METRO, metroAt, ROAD, ROOM, steps, TILES } from '../dims.ts';
import type { Layer } from '../dims.ts';
import { METRO as LINES, ROADS, YARD } from '../map.ts';
import { band, PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

type Box = Omit<Block, 'tone'>;
type Height = (x: number, z: number) => number;
const { x0, x1, back, front } = BLOCK, { x: XS, z: ZS } = TILES;
// The field knows a slope this much lower, so that its steps throw no shadow on it.
const UNDER = 0.25;
/** The top of a tile at some height. */
const top = (a: number, b: number, c: number, d: number, y: Height) => [[a, y(a, c), c], [a, y(a, d), d], [b, y(b, d), d], [b, y(b, c), c]];
/** Runs fn for each tile, with the height of the hill over it. */
function tiles(fn: (a: number, b: number, c: number, d: number, high: number) => void) {
  for (let i = 0; i + 1 < XS.length; i++) for (let k = 0; k + 1 < ZS.length; k++) {
    const [a, b, c, d] = [XS[i], XS[i + 1], ZS[k], ZS[k + 1]];
    fn(a, b, c, d, Math.max(hill(a, c), hill(a, d), hill(b, c), hill(b, d)));
  }
}
/** The layer over a tile. */
const over = (a: number, b: number, c: number, d: number, high: number): Layer => {
  if (high <= BED) return 'low';
  const x = (a + b) / 2, z = (c + d) / 2, l = layer(x, z);
  // At the foot of the hill a tile has one corner over the tracks' level: the strip takes it.
  return l === 'low' ? z > -25 && x < ROOM.x ? 'pit' : 'strip' : l;
};
/** A wall down from a line. The line runs with the outside to its right. */
const side = (line: readonly Point[], from: Height, to: Height) => line.slice(1).map(([x, z], i) => { const [u, w] = line[i]; return [[u, from(u, w), w], [u, to(u, w), w], [x, to(x, z), z], [x, from(x, z), z]]; }).filter(q => q[0][1] > q[1][1] + 0.001 || q[3][1] > q[2][1] + 0.001);
const flat = (y: number): Height => () => y;

/** Builds the soil up to the level of the tracks. The metro's tunnel runs through it. */
export function soil() {
  const quads: number[][][] = [], boxes: Box[] = [], { floor, ceiling, half } = METRO;
  tiles((a, b, c, d, high) => {
    const sunk = over(a, b, c, d, high) === 'strip' ? 0.04 : 0, mid = low((a + b) / 2, (c + d) / 2) - (high <= BED ? UNDER : 0), m = metroAt((c + d) / 2);
    quads.push(top(a, b, c, d, (x, z) => low(x, z) - sunk));
    if (b > m - half && a < m + half) boxes.push({ lo: [a, ceiling, c], hi: [b, mid, d] }, { lo: [a, BASE, c], hi: [b, floor, d] });
    else boxes.push({ lo: [a, BASE, c], hi: [b, mid, d] });
  });
  PARTS.known('bed', faces(quads), boxes);
}
/** Builds the four cut sides of that soil, with the mouths of the metro's tunnel. */
export function cuts() {
  const { floor, ceiling, half } = METRO, quads: number[][][] = [];
  for (const [z, way] of [[front, 1], [back, -1]] as const) {
    const m = metroAt(z), xs = steps(x0, x1, 4, [m - half, m + half]);
    for (let i = 0; i + 1 < xs.length; i++) {
      const [a, b] = way > 0 ? [xs[i], xs[i + 1]] : [xs[i + 1], xs[i]], l: Point[] = [[a, z], [b, z]];
      if (Math.abs((a + b) / 2 - m) < half) quads.push(...side(l, low, flat(ceiling)), ...side(l, flat(floor), flat(BASE)));
      else quads.push(...side(l, low, flat(BASE)));
    }
  }
  quads.push(...side(ZS.map((z): Point => [x1, z]).reverse(), low, flat(BASE)), ...side(ZS.map((z): Point => [x0, z]), low, flat(BASE)));
  PARTS.into('big', () => PARTS.add(faces(quads), 'soil'));
}
/** Builds the metro's tunnel and its rails. */
export function metro() {
  const { floor, ceiling, half, rail } = METRO, mid: Point[] = steps(back, front, 6).map(z => [metroAt(z), z]);
  for (const s of [-1, 1]) band('wall', mid, s * half - 0.15, s * half + 0.15, floor, ceiling, false);
  band('bed', mid, -half, half, floor - 0.1, floor, false);
  band('wall', mid, -half, half, ceiling, ceiling + 0.1, false);
  for (const l of LINES) { const own = l.map(([x, z]): Point => [x, Math.min(front, Math.max(back, z))]); for (const s of [-1, 1]) band('rail', own, s * 1 - 0.12, s * 1 + 0.12, floor, rail, false); }
}
/** The height of the lid's top: the hill, or the floor of the hall. */
const lidTop = (hall: boolean): Height => hall ? flat(HALL.floor) : hill;
/** Builds the lid: all that lies between the ceiling over the tracks and the street. The hall's floor is a part of it. */
export function lid() {
  const quads: number[][][] = [], floor: number[][][] = [], under: number[][][] = [], boxes: Box[] = [], c = ROOM.ceiling;
  tiles((a, b, z0, z1, high) => {
    if (over(a, b, z0, z1, high) !== 'lid') return;
    const x = (a + b) / 2, z = (z0 + z1) / 2, hall = inHall(x, z);
    // The stairs to the platforms go down here.
    if (inWell(x, z)) return;
    (hall ? floor : quads).push(top(a, b, z0, z1, lidTop(hall)));
    under.push([[a, c, z0], [b, c, z0], [b, c, z1], [a, c, z1]]);
    boxes.push({ lo: [a, c, z0], hi: [b, lidTop(hall)(x, z) - (hall ? 0 : UNDER), z1] });
  });
  PARTS.known('slab', faces(quads), boxes);
  // The steps between the hall's floor and the hill beside it.
  const { x0: a, x1: b, front: f } = HALL, zs = ZS.filter(z => z >= ROOM.back && z <= f), xs = XS.filter(x => x >= a && x <= b), rim: number[][][] = [];
  const step = (l: Point[]) => { rim.push(...side(l, hill, flat(HALL.floor)), ...side([...l].reverse(), flat(HALL.floor), hill)); };
  step(zs.map((z): Point => [b, z]));
  step(zs.map((z): Point => [a, z]).reverse());
  step(xs.map((x): Point => [x, f]).reverse());
  PARTS.into('big', () => {
    PARTS.add(faces(floor), 'floor');
    PARTS.add(faces(under), 'pale');
    PARTS.add(faces(rim), 'wall');
    // The cut faces: the front, the top end of the block, the mouth over the pit, and the back, which shows when the strip has sunk.
    const all = ZS.filter(z => z >= ROOM.back), wide = XS.filter(x => x >= ROOM.x), hallBack: Height = (x, z) => x > a && x < b ? HALL.floor : hill(x, z);
    PARTS.add(faces([...side(wide.map((x): Point => [x, front]), hill, flat(c)), ...side(all.map((z): Point => [x1, z]).reverse(), hill, flat(c)), ...side(all.map((z): Point => [ROOM.x, z]), hill, flat(c)), ...side(wide.map((x): Point => [x, ROOM.back]).reverse(), hallBack, flat(c))]), 'soil');
  });
}
/** Builds the strip of soil behind the tracks. It sinks when the view comes over rue Mansfield. */
export function strip() {
  const tops: number[][][] = [], soils: number[][][] = [];
  tiles((a, b, c, d, high) => { if (over(a, b, c, d, high) === 'strip') tops.push(top(a, b, c, d, hill)); });
  const xs = XS.filter(x => hill(x, back) > BED - 1);
  soils.push(...side(xs.map((x): Point => [x, back]).reverse(), hill, low), ...side(ZS.filter(z => z <= ROOM.back).map((z): Point => [x1, z]).reverse(), hill, low));
  PARTS.into('earth', () => { PARTS.add(faces(tops), 'slab'); PARTS.add(faces(soils), 'soil'); });
}
/** Lays a sheet on the ground along a line. Its parts on the strip sink with it. */
export function sheet(tone: Tone, line: readonly Point[], half: number, up: number) {
  const way = fine(line, 3), n = Math.max(1, Math.round(half * 2 / 3)), rows = Array.from({ length: n + 1 }, (_, i) => beside(way, -half + 2 * half * i / n)), kinds: Record<'solid' | 'earth', number[][][]> = { solid: [], earth: [] };
  const v = ([x, z]: Point) => { const p: Point = [Math.min(x1, Math.max(x0, x)), Math.min(front, Math.max(back, z))]; return [p[0], hill(...p) + up, p[1]]; };
  for (let r = 0; r < n; r++) for (let i = 0; i + 1 < way.length; i++) {
    const q = [rows[r][i], rows[r + 1][i], rows[r + 1][i + 1], rows[r][i + 1]], x = (q[0][0] + q[2][0]) / 2, z = (q[0][1] + q[2][1]) / 2;
    if (layer(x, z) !== 'pit') kinds[layer(x, z) === 'strip' ? 'earth' : 'solid'].push(q.map(v));
  }
  for (const k of ['solid', 'earth'] as const) if (kinds[k].length) PARTS.into(k, () => PARTS.add(faces(kinds[k]), tone));
}
/** Lays the streets, and the yard of the buses. */
export function streets() {
  for (const { wide, line } of ROADS) sheet('road', line, wide / 2, ROAD);
  for (const l of YARD) sheet('road', l, 3.5, ROAD - 0.03);
}
