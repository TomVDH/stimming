// The square and the streets: road paint, tram platforms, shelters, stop poles, the green, and what stands on the paving.
import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { layer } from '../../rotterdam/layer.ts';
import { beside, fine, nearest, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { STATION_PATH } from '../cyclists.ts';
import { BLOCK, CHECKS, ISLAND, LANTERN, LANTERNS, RACKS, ROOMS, STONE, STREET, ZEBRAS } from '../dims.ts';
import type { Room } from '../dims.ts';
import { CYCLES, DRIVEN, GREENS, HEDGES, HIRE, ISLES, POLES, ROADS, SHEDS, STANDS } from '../map.ts';
import { band, body, lay, PARTS, post } from './grey.ts';
import type { Tone } from './grey.ts';

const PAINT = STREET.road + 0.014, shut = (l: readonly Point[]): Point[] => [...l, l[0]];
const onRoad = (p: Point) => DRIVEN.some(l => within(p, l)) && !ISLES.some(l => within(p, l));
/** How far a point lies from the nearest kerb. */
const toKerb = (p: Point) => Math.min(...[...DRIVEN, ...ISLES].map(l => nearest(shut(l), p).d));
const ground = (p: Point) => STANDS.some(l => within(p, l)) ? STREET.stand : 0;
/** Lays flat paint. Each field has four corners. */
function paint(tone: Tone, fields: Point[][], y = PAINT) {
  const up = (q: Point[]) => { const [a, b, c] = q; return (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0 ? q : [...q].reverse(); };
  PARTS.into('wire', () => PARTS.add(faces(fields.map(q => up(q).map(([x, z]) => [x, y, z]))), tone));
}
/** The part of a line before the south face. */
const trimmed = (l: readonly Point[]) => fine(l, 2).filter(p => p[0] < BLOCK.x1 - 1);
/** Paints the crossings, the fields that stay free, the lines between two lanes, and the cycle paths. */
export function marks() {
  for (const { a, b, half } of ZEBRAS) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / long, v = (b[1] - a[1]) / long, at = (s: number, h: number): Point => [a[0] + u * s - v * h, a[1] + v * s + u * h], bars: Point[][] = [];
    for (let s = 0.25; s < long - 0.5; s += 1) { const q = [at(s, -half), at(s + 0.5, -half), at(s + 0.5, half), at(s, half)]; if (q.every(onRoad)) bars.push(q); }
    paint('paint', bars);
  }
  const SIDE = 0.62;
  for (const line of CHECKS) {
    const xs = line.map(p => p[0]), zs = line.map(p => p[1]), out: Point[][] = [];
    for (let i = 0; Math.min(...xs) + i * SIDE < Math.max(...xs); i++) for (let k = i % 2; Math.min(...zs) + k * SIDE < Math.max(...zs); k += 2) {
      const x = Math.min(...xs) + i * SIDE, z = Math.min(...zs) + k * SIDE, q: Point[] = [[x, z], [x + SIDE, z], [x + SIDE, z + SIDE], [x, z + SIDE]];
      if (q.every(p => within(p, line) && onRoad(p))) out.push(q);
    }
    paint('paint', out, PAINT + 0.002);
  }
  const free = (p: Point) => onRoad(p) && toKerb(p) > 2 && ZEBRAS.every(z => nearest([z.a, z.b], p).d > z.half + 2) && CHECKS.every(l => !within(p, l) && nearest(shut(l), p).d > 1);
  for (const { line } of ROADS.filter(r => r.wide >= 7)) {
    const way = fine(line, 1);
    for (let i = 0; i + 2 < way.length; i += 5) if (free(way[i]) && free(way[i + 2])) paint('paint', [[...beside([way[i], way[i + 2]], -0.07), ...beside([way[i], way[i + 2]], 0.07).reverse()]]);
  }
  // A cycle path lies on the pavement beside the kerb, and goes down where it crosses a side street.
  const deep = (x: number, z: number) => onRoad([x, z]) ? PAINT - 0.004 : 0.012;
  PARTS.into('wire', () => { band('cycle', trimmed(STATION_PATH), -1.05, 1.05, -0.02, 0.012, false); for (const line of CYCLES) band('cycle', fine(line, 0.6).filter(p => p[0] > BLOCK.x0 + 0.9 && p[1] > BLOCK.back + 0.1), -0.8, 0.8, (x, z) => deep(x, z) - 0.02, deep, false); });
}
/** A shelter on an outline with four corners: a roof on posts, glass on the side away from the road, and a bench. */
function shelter(l: readonly Point[]) {
  const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = mid(mid(l[0], l[1]), mid(l[2], l[3])), y = ground(c);
  const sides = l.map((a, i): [Point, Point] => [a, l[(i + 1) % 4]]).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 2.5);
  // On a platform between two roads, the back is on the inner side.
  const [a, b] = sides.sort((p, q) => toKerb(mid(...q)) - toKerb(mid(...p)))[0], inward = (p: Point, t: number): Point => [p[0] + (c[0] - p[0]) * t, p[1] + (c[1] - p[1]) * t];
  body('zinc', l, y + 2.5, y + 2.64);
  for (const p of l) post('steel', ...inward(p, 0.08), 0, 0.09, 0.09, y, y + 2.5);
  PARTS.into('pane', () => band('glass', [inward(a, 0.08), inward(b, 0.08)], -0.02, 0.02, y + 0.3, y + 2.3, false));
  const turn = Math.atan2(b[1] - a[1], b[0] - a[0]), m = inward(mid(a, b), 0.45), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  post('wood', m[0], m[1], turn, long * 0.6, 0.4, y + 0.42, y + 0.48);
  for (const s of [-1, 1]) post('steel', m[0] + Math.cos(turn) * s * long * 0.24, m[1] + Math.sin(turn) * s * long * 0.24, turn, 0.06, 0.32, y, y + 0.42);
}
/** Builds the two tram platforms, the shelters, and a pole at each stop. The poles have no names and no numbers. */
export function stops() {
  for (const line of [...STANDS, ISLAND]) {
    lay('floor', layer([line]), STREET.road, STREET.stand);
    band('curb', shut(line), -0.12, 0.12, STREET.road, STREET.stand + 0.014, false);
  }
  for (const { high, line } of SHEDS) if (high < 2.8) shelter(line);
  for (const p of POLES) {
    // The map has some of them in the road. A pole stands behind the kerb.
    let [x, z] = p;
    if (onRoad(p) || toKerb(p) < 0.5) {
      const near = [...DRIVEN, ...ISLES].flatMap(l => fine(shut(l), 0.5)).reduce((m, q) => Math.hypot(q[0] - x, q[1] - z) < Math.hypot(m[0] - x, m[1] - z) ? q : m), d = Math.hypot(near[0] - x, near[1] - z) || 1, s = onRoad(p) ? 1 : -1;
      [x, z] = [near[0] + s * (near[0] - x) / d * 0.6, near[1] + s * (near[1] - z) / d * 0.6];
    }
    PARTS.add(new CylinderGeometry(0.04, 0.04, 3, 8).translate(x, 1.5, z), 'yellow');
    PARTS.box('white', x + 0.05, x + 0.5, 2.25, 2.95, z - 0.02, z + 0.02);
    PARTS.box('white', x + 0.05, x + 0.4, 1.1, 1.7, z - 0.02, z + 0.02);
  }
}
/** Builds the greens in their edges, the hedges, and the stone box in the middle. */
export function green() {
  for (const line of GREENS) {
    body('grass', line, -0.1, 0.12);
    band('curb', shut(line), -0.12, 0.12, -0.1, 0.16, false);
  }
  for (const line of HEDGES) band('leaf', line, -0.35, 0.35, 0, 1.05, false);
  const [a, b, c, d] = STONE;
  PARTS.box('pale', a, b, 0, 0.9, c, d);
  PARTS.box('black', a + 0.6, b - 0.6, 0.9, 0.94, c + 1.6, d - 1.6);
}
/** A rail of steel posts with glass round a stairwell. open is the side where people go in. */
function guard({ a, b, c, d }: Pick<Room, 'a' | 'b' | 'c' | 'd'>, open: 'a' | 'b') {
  const long: [Point, Point][] = [[[a, c], [b, c]], [[a, d], [b, d]], open === 'a' ? [[b, c], [b, d]] : [[a, c], [a, d]]];
  for (const [p, q] of long) {
    PARTS.into('pane', () => band('glass', [p, q], -0.015, 0.015, 0.12, 1.05, false));
    PARTS.into('wire', () => { band('steel', [p, q], -0.05, 0.05, 1.1, 1.18, false); band('steel', [p, q], -0.1, 0.1, 0, 0.1, false); for (const [x, z] of fine([p, q], 2)) post('steel', x, z, 0, 0.1, 0.1, 0, 1.12); });
  }
}
/** A glass house over a stair: a steel frame, glass walls with an open side, and a glass roof. */
function house(line: readonly Point[], high: number) {
  const xs = line.map(p => p[0]), zs = line.map(p => p[1]), [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], n = 4;
  PARTS.into('pane', () => {
    PARTS.box('glass', a, b, high - 0.06, high, c, d);
    for (const z of [c, d]) PARTS.box('glass', a, b, 0.1, high - 0.3, z - 0.03, z + 0.03);
    PARTS.box('glass', b - 0.03, b + 0.03, 0.1, high - 0.3, c, d);
  });
  for (const z of [c, d]) for (let i = 0; i <= n; i++) PARTS.box('steel', a + (b - a) * i / n - 0.07, a + (b - a) * i / n + 0.07, 0, high - 0.06, z - 0.07, z + 0.07);
  for (let i = 0; i <= n; i++) PARTS.box('steel', a + (b - a) * i / n - 0.06, a + (b - a) * i / n + 0.06, high - 0.34, high - 0.06, c, d);
  for (let i = 0; i <= 3; i++) PARTS.box('steel', a, b, high - 0.24, high - 0.06, c + (d - c) * i / 3 - 0.05, c + (d - c) * i / 3 + 0.05);
}
/** A great lantern: a red stone foot on two steps, a tall iron post, a crown and four lamps. */
function lantern(x: number, z: number) {
  const ring = (tone: Tone, r0: number, r1: number, y0: number, y1: number, n = 20) => PARTS.add(new CylinderGeometry(r1, r0, y1 - y0, n).translate(x, (y0 + y1) / 2, z), tone);
  ring('brick', 2.8, 2.8, 0, 0.25); ring('brick', 2.3, 2.3, 0.25, 0.55); ring('brick', 1.7, 1, 0.55, 2.4, 8); ring('brick', 1.15, 0.95, 2.4, 2.75, 8);
  ring('steel', 0.8, 0.5, 2.75, 3.5, 12); ring('steel', 0.62, 0.62, 3.5, 3.7, 12); ring('steel', 0.24, 0.17, 3.7, LANTERN - 0.8, 10);
  ring('steel', 0.1, 0.02, LANTERN - 0.8, LANTERN, 8);
  for (let i = 0; i < 4; i++) { const t = Math.PI / 4 + i * Math.PI / 2; post('brick', x + Math.cos(t) * 1.75, z + Math.sin(t) * 1.75, t, 0.6, 0.6, 0.55, 1.5); }
  PARTS.into('wire', () => {
    const y = LANTERN - 2.6;
    PARTS.add(new TorusGeometry(1.05, 0.05, 6, 24).rotateX(Math.PI / 2).translate(x, y, z), 'steel');
    for (let i = 0; i < 4; i++) {
      const t = i * Math.PI / 2, dx = Math.cos(t), dz = Math.sin(t);
      post('steel', x + dx * 0.85, z + dz * 0.85, t, 1.7, 0.07, y - 0.04, y + 0.05);
      PARTS.add(new ConeGeometry(0.3, 0.42, 10).translate(x + dx * 1.7, y - 0.3, z + dz * 1.7), 'steel');
      PARTS.add(new SphereGeometry(0.17, 10, 8).translate(x + dx * 1.7, y - 0.58, z + dz * 1.7), 'white');
    }
  });
}
/** A rack for one bicycle: a steel hoop across x. */
const hoop = (x: number, z: number, turn = Math.PI / 2) => {
  const c = Math.cos(turn) * 0.36, s = Math.sin(turn) * 0.36;
  for (const k of [-1, 1]) post('steel', x + c * k, z + s * k, turn, 0.05, 0.05, 0, 0.78);
  post('steel', x, z, turn, 0.77, 0.05, 0.78, 0.83);
};
/** Sets out what stands on the paving: the rails round the stairwells, the glass houses, the lanterns, the racks and the bollards. */
export function furniture() {
  guard(ROOMS.steps, 'a'); guard(ROOMS.ramp, 'a'); guard(ROOMS.way, 'b');
  for (const { high, line } of SHEDS) if (high > 3.5 && high < 5) house(line, high);
  for (const [x, z] of LANTERNS) lantern(x, z);
  PARTS.into('wire', () => {
    for (const line of HIRE) {
      const xs = line.map(p => p[0]), zs = line.map(p => p[1]), z = (Math.min(...zs) + Math.max(...zs)) / 2;
      for (let x = Math.min(...xs) + 0.4; x < Math.max(...xs); x += 0.75) post('steel', x, z, 0, 0.12, 0.3, 0, 0.8);
      PARTS.box('steel', Math.min(...xs), Math.max(...xs), 0, 0.05, z - 0.2, z + 0.2);
    }
    for (const [a, b, z] of RACKS) for (let x = a; x <= b; x += 1) hoop(x, z);
    // Bollards stand along the bend of the loop, where the square has no other edge.
    const bend = fine(DRIVEN[0], 0.25).filter(([x, z]) => x > -106 && z > -27 && z < 18);
    let last: Point = [0, 0];
    for (const p of bend) {
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 1.8) continue;
      last = p;
      const d = Math.hypot(p[0] + 118, p[1] + 5), x = p[0] + (p[0] + 118) / d * 0.5, z = p[1] + (p[1] + 5) / d * 0.5;
      PARTS.add(new CylinderGeometry(0.07, 0.08, 0.9, 8).translate(x, 0.45, z), 'black');
    }
  });
}
