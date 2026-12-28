// The ground: a plaza round the tower, the two streets, trees at the sides, and low hedges in front, so the lobby shows.
import { type BufferGeometry, IcosahedronGeometry } from 'three';
import { cast } from '../scene/cast.ts';
import { box, weld } from '../scene/steel.ts';
import { plant } from '../scene/trees.ts';
import { FACE, STREET, WALL } from './dims.ts';
import { plaster } from './tower.ts';

const ground: BufferGeometry[] = [], hedge: BufferGeometry[] = [], rims: BufferGeometry[] = [], SLAB = 6, GAP = 0.025, HALF = WALL.side + 9, N = 6;
box(ground, 2 * WALL.side, 0.4, 2 * FACE + 0.4, 0, -0.2, 0);
for (const s of [-1, 1]) {
  box(ground, HALF - WALL.side - GAP, 0.4, 2 * FACE + 0.6, s * (HALF + WALL.side) / 2, STREET - 0.2, 0);
  for (let i = 0; i < 10; i++) for (let c = 0; c < N; c++) box(ground, 2 * HALF / N - GAP, 0.4, SLAB - GAP, -HALF + (c + 0.5) * 2 * HALF / N, STREET - 0.2, s * (FACE + 0.3 + (i + 0.5) * SLAB));
}
weld(ground, cast);
// Four beds with hedges stand in front of the lobby.
let seed = 5;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
for (const x of [-9.4, -4.1, 4.1, 9.4]) {
  const z = FACE + 4.6, w = 3.9;
  for (const k of [-1, 1]) { box(rims, w, 0.42, 0.12, x, STREET + 0.21, z + k * 0.75); box(rims, 0.12, 0.42, 1.38, x + k * (w / 2 - 0.06), STREET + 0.21, z); }
  for (let i = 0; i < 46; i++) hedge.push(new IcosahedronGeometry(0.24 + 0.12 * rnd(), 1).scale(1, 0.85, 1).translate(x + (rnd() - 0.5) * (w - 0.6), STREET + 0.42 + 0.3 * rnd(), z + (rnd() - 0.5) * 1));
}
weld(rims, cast);
weld(hedge, plaster(0x33492c, 0.1));
const OUT = WALL.side + 4.6;
plant([[-OUT, 1.6, 8.6], [OUT, -0.8, 9.2], [-OUT - 0.6, 10.6, 7.4], [OUT + 0.4, 10, 7.8], [-7, -FACE - 6, 7.2], [7.4, -FACE - 6.4, 6.8], [0.4, -FACE - 7, 7.6]]);
