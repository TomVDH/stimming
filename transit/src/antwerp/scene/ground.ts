// The ground: the soil with every room cut out of it, the paving, the roads with their kerbs, the tram tracks, and plain trees.
import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { layer } from '../../rotterdam/layer.ts';
import { beside, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { ALL, BASE, BLOCK, GARAGE, ROOMS, STREET } from '../dims.ts';
import { rampY } from '../cars.ts';
import { DRIVEN, ISLES, TRAMS, TREES, ZOO } from '../map.ts';
import type { Room } from '../dims.ts';
import { band, body, lay, PARTS } from './grey.ts';

const { x0, x1, back, front } = BLOCK, rect = ({ a, b, c, d }: Pick<Room, 'a' | 'b' | 'c' | 'd'>): Point[] => [[a, c], [b, c], [b, d], [a, d]];
/** Builds the soil in layers, up to the paving. Each layer leaves out the rooms that lie in it. */
export function soil() {
  const ys = [...new Set([-STREET.crust, STREET.slab, BASE, ...ALL.flatMap(r => [r.low, r.high])])].filter(y => y <= -STREET.crust).sort((a, b) => b - a);
  ys.slice(1).forEach((low, i) => {
    const high = ys[i];
    PARTS.slab(low >= STREET.slab ? 'slab' : 'soil', x0, x1, low, high, back, front, ALL.filter(r => r.low < high - 0.01 && r.high > low + 0.01));
  });
  // Plain walls line the rooms, but not where a face of the block cuts through them.
  const { low: l, deep: e, diamant: m, tubes: t, astrid: n, garage: g } = ROOMS, T = 0.3;
  for (const r of [l, e]) { PARTS.box('wall', r.a, r.a + T, r.low, r === l ? -0.9 : r.high, r.c, r.d); for (const z of [r.c, r.d - T]) PARTS.box('wall', r.a, x1, r.low, r === l ? -0.9 : r.high, z, z + T); }
  for (const r of [m, t, n]) PARTS.box('wall', Math.max(x0, r.a), Math.min(x1, r.b), r.low, r.high, r.c, r.c + T);
  for (const [a, b, c, d] of [[g.a, g.b, g.c, g.c + T], [g.a, g.b, g.d - T, g.d], [g.a, g.a + T, g.c, g.d], [g.b - T, g.b, g.c, g.d]]) PARTS.box('wall', a, b, g.low, g.high, c, d);
  // The garage under the square: two floors on columns, and the walls round it.
  const { a, b, c, d, high } = ROOMS.garage;
  for (const y of GARAGE) PARTS.box('floor', a, b, y - 0.35, y, c, d);
  for (let x = a + 8; x < b; x += 16) for (const z of [-32, -16, 0, 14]) PARTS.box('pale', x - 0.3, x + 0.3, GARAGE[1], high, z - 0.3, z + 0.3);
  // The wide steps and the ramp for cars go down to it.
  const s = ROOMS.steps, r = ROOMS.ramp;
  body('floor', rect(s), s.low, x => Math.min(-0.02, (x - s.a) / (s.b - s.a) * -4.9), [{ lo: [s.a, s.low, s.c], hi: [s.b, s.low + 0.5, s.d] }]);
  body('road', rect(r), r.low, rampY, [{ lo: [r.a, r.low, r.c], hi: [r.b, r.low + 0.5, r.d] }]);
  // The mouth of the car park is dark: the cars drive on into it.
  PARTS.box('black', r.b - 0.06, r.b - 0.02, GARAGE[0], -1.2, r.c + 0.2, r.d - 0.2);
}
/** Lays the paving, the roads one kerb lower, and the tram tracks. */
export function streets() {
  const { crust, road } = STREET, wells = ALL.filter(r => r.high > -0.01).map(rect);
  PARTS.into('big', () => {
    lay('floor', layer([rect({ a: x0, b: x1, c: back, d: front })], [...DRIVEN, ...wells]), -crust, 0);
    for (const line of ISLES) lay('floor', layer([line], wells), -crust, 0);
    for (const line of DRIVEN) lay('road', layer([line], ISLES.filter(l => within(l[0], line))), -crust, road);
  });
  // A kerb stands at each edge, but not where the block is cut.
  const cut = ([x, z]: Point) => x < x0 + 0.02 || x > x1 - 0.02 || z < back + 0.02 || z > front - 0.02;
  for (const line of [...DRIVEN, ...ISLES]) {
    const all = shut(line), first = all.findIndex((p, i) => i > 0 && cut(p) && cut(all[i - 1]));
    // The walk round starts at a cut, so that no kerb is broken in two.
    const round = first < 0 ? all : [...line.slice(first), ...line.slice(0, first + 1)];
    let run: Point[] = [];
    const end = () => { if (run.length > 1) band('curb', run, -0.11, 0.11, road - 0.01, 0.014, false); run = []; };
    round.forEach((p, i) => { if (i && cut(p) && cut(round[i - 1])) end(); run.push(p); });
    end();
  }
  // Each rail ends at the block's own edge, also where the track leaves at a slant.
  for (const line of TRAMS) for (const s of [-1, 1]) {
    const rail = trim(beside(line, s * 0.75));
    if (rail.length > 1) band('rail', rail, -0.05, 0.05, road - 0.01, road + 0.02, false);
  }
}
const shut = (l: readonly Point[]): Point[] => [...l, l[0]];
/** The part of a line that lies on the block, up to its edge. */
function trim(line: readonly Point[]): Point[] {
  const on = ([x, z]: Point) => x >= x0 && x <= x1 && z >= back && z <= front, out: Point[] = [];
  line.forEach((p, i) => {
    const a = line[i - 1];
    if (a && on(a) !== on(p)) {
      // The place where it crosses the edge lies between the two.
      let [u, v] = on(p) ? [p, a] : [a, p];
      for (let k = 0; k < 12; k++) { const m: Point = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; if (on(m)) u = m; else v = m; }
      out.push(u);
    }
    if (on(p)) out.push(p);
  });
  return out;
}
/** A plain tree: a trunk and one or two round crowns. */
function tree(x: number, z: number, high: number) {
  const r = Math.min(high * 0.3, 4.2), trunk = high - r * 1.7;
  PARTS.add(new CylinderGeometry(0.12, 0.2, trunk, 6).translate(x, trunk / 2, z), 'bark');
  PARTS.add(new IcosahedronGeometry(r, 1).scale(1, 1.1, 1).translate(x, high - r * 1.1, z), 'leaf');
}
/** A hornbeam that is cut to a tall column. */
function column(x: number, z: number) {
  PARTS.add(new CylinderGeometry(0.1, 0.13, 2, 6).translate(x, 1, z), 'bark');
  PARTS.add(new CylinderGeometry(0.95, 1.25, 4.4, 9).translate(x, 3.9, z), 'leaf');
  PARTS.add(new CylinderGeometry(0.25, 0.95, 1.1, 9).translate(x, 6.65, z), 'leaf');
}
/** Plants the trees of the square, and those of the zoo, which sink with the houses. Those along the houses are cut to columns. */
export function trees() {
  for (const [x, z] of TREES) if (z > 25 || z < -33) column(x, z); else tree(x, z, 7);
  PARTS.into('back', () => { for (const [x, z, high] of ZOO) tree(x, z, high); });
}
