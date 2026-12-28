// The ground: the soil with every room cut out of it, the streets, the square, the houses at the back, and plain trees.
import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { beside, fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { ALL, BASE, BLOCK, GARAGE, ROOMS, STREET } from '../dims.ts';
import { GREENS, HOUSES, ROADS, SHEDS, TRAMS, TREES, ZOO } from '../map.ts';
import { band, blocksIn, body, PARTS, post } from './grey.ts';

const { x0, x1, back, front } = BLOCK;
/** Builds the soil in layers. Each layer leaves out the rooms that lie in it. */
export function soil() {
  const ys = [...new Set([0, STREET.slab, BASE, ...ALL.flatMap(r => [r.low, r.high])])].filter(y => y <= 0).sort((a, b) => b - a);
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
  const s = ROOMS.steps, r = ROOMS.ramp, rect = (h: typeof s): Point[] => [[h.a, h.c], [h.b, h.c], [h.b, h.d], [h.a, h.d]];
  body('floor', rect(s), s.low, x => Math.min(-0.02, (x - s.a) / (s.b - s.a) * -4.9), [{ lo: [s.a, s.low, s.c], hi: [s.b, s.low + 0.5, s.d] }]);
  body('road', rect(r), r.low, x => Math.min(-0.02, (x - r.a) / (r.b - r.a) * -4), [{ lo: [r.a, r.low, r.c], hi: [r.b, r.low + 0.5, r.d] }]);
  // A low wall stands at the open sides of both.
  for (const h of [s, r]) for (const z of [h.c, h.d]) PARTS.box('pale', h.a, h.b, 0, 1, z - 0.12, z + 0.12);
}
/** Lays the roads and the tram tracks. */
export function streets() {
  for (const { wide, line } of ROADS) {
    band('road', fine(line, 8), -wide / 2, wide / 2, -0.3, STREET.road, false);
    // A round piece closes the gap where two roads meet.
    for (const [x, z] of [line[0], line[line.length - 1]]) if (x > x0 + wide / 2 && x < x1 - wide / 2 && z > back + wide / 2 && z < front - wide / 2) PARTS.add(new CylinderGeometry(wide / 2, wide / 2, 0.3, 20).translate(x, STREET.road - 0.152, z), 'road');
  }
  for (const line of TRAMS) for (const s of [-1, 1]) band('rail', line, s * 0.75 - 0.05, s * 0.75 + 0.05, -0.1, STREET.road + 0.02, false);
}
const shut = (l: readonly Point[]): Point[] => [...l, l[0]];
/** Builds the greens in their kerbs, the shelters and the two glass houses over the stairs. */
export function square() {
  for (const line of GREENS) {
    body('grass', line, -0.1, 0.3);
    band('curb', shut(line), -0.15, 0.15, -0.1, 0.42, false);
  }
  for (const { high, line } of SHEDS) {
    // A shelter is a roof on four posts. The others are plain bodies.
    if (high > 2.8) { body('pale', line, 0, high, blocksIn(line, 0, high)); continue; }
    body('zinc', line, high - 0.2, high);
    for (const [x, z] of line) post('steel', x, z, 0, 0.12, 0.12, 0, high - 0.2);
  }
}
/** Builds the houses at the back. They sink when they stand in the way. */
export function houses() {
  for (const { high, line } of HOUSES) PARTS.into('back', () => {
    body('wall', line, 0, high - 1.2);
    body('zinc', line, high - 1.2, high - 0.9);
    const inner = beside(shut(line), 0).slice(0, -1);
    body('slab', inner, high - 0.9, high - 0.6);
  });
}
/** A plain tree: a trunk and one or two round crowns. */
function tree(x: number, z: number, high: number) {
  const r = Math.min(high * 0.3, 4.2), trunk = high - r * 1.7;
  PARTS.add(new CylinderGeometry(0.12, 0.2, trunk, 6).translate(x, trunk / 2, z), 'bark');
  PARTS.add(new IcosahedronGeometry(r, 1).scale(1, 1.1, 1).translate(x, high - r * 1.1, z), 'leaf');
}
/** Plants the trees of the square, and those of the zoo, which sink with the houses. */
export function trees() {
  for (const [x, z] of TREES) tree(x, z, 7);
  PARTS.into('back', () => { for (const [x, z, high] of ZOO) tree(x, z, high); });
}
