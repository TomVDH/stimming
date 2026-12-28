// The street trees of the built part: the city's own places and heights. Pure: no three.js here.
import { ground, STREET, street } from './dims.ts';
import { END, PARASOLS, TERRACES } from './built.ts';
import { HOUSES, POSTS, TREES } from './map.ts';
import { within } from '../lines.ts';
import type { Point } from '../lines.ts';

export type Kind = typeof TREES[number][3];
/** One tree: its place, the ground's height there, its height, the width of its crown and its shape. street is true on a pavement of the Drive. */
export interface Plant { x: number; z: number; foot: number; high: number; wide: number; kind: Kind; street: boolean }
// From this x on, only the trees on the Drive stand, to keep the shapes light.
const THIN = 272;
// At Grandview Park and at the square before it, the trees on the west side stand too.
const GARDEN = 936;
// A post and a tree stand this far apart.
const APART = 1.5;
const WIDE: Record<Kind, number> = { round: 0.62, gold: 0.6, column: 0.34, spread: 0.85, cone: 0.42 };
/** The trees. */
export const PLANTS: Plant[] = TREES.filter(([x, z], i) => (x < (Math.abs(z) < STREET.pave ? END : THIN) || x > GARDEN && z < 0) && !TREES.slice(0, i).some(q => q[0] === x && q[1] === z) && !HOUSES.some(h => within([x, z], h.line))).map(([x, z, high, kind]) => {
  const on = Math.abs(z) < STREET.pave, post = POSTS.find(p => Math.sign(p[1]) === Math.sign(z) && Math.abs(p[0] - x) < APART), at = on && post ? post[0] + APART * (x < post[0] ? -1 : 1) : x;
  // Over the Drive the crowns are cut back from the wires and the fronts.
  return { x: at, z, foot: on ? street(at) + STREET.kerb : ground(at, z), high: on ? Math.min(high, 12.5) : high, wide: Math.min(high * WIDE[kind], on ? 7.4 : 12), kind, street: on };
});
// Trees with a box on each side, by their x and the side of the Drive.
const BOXED: [number, 1 | -1][] = [[319, 1], [366, 1], [398, 1], [443, 1], [476, -1], [485, -1], [502, -1], [621, 1], [637, 1], [732, 1], [710, -1], [745, -1], [825, -1], [813, 1], [835, 1], [897, 1], [927, 1], [928, -1], [1007, 1], [966, -1]];
/** Boxes with clipped bushes at the kerb, in line with the trees. */
export const PLANTERS: Point[] = [[358, 9.1], [359.2, 9.1], [631.6, -9.2], [632.6, -9.2], [629.4, 9.1], [802.4, -9.1], ...BOXED.flatMap(([x, side]): Point[] => {
  const t = PLANTS.find(p => p.street && p.z * side > 0 && Math.abs(p.x - x) < 1.5);
  return t ? [[t.x - 0.95, t.z], [t.x + 0.95, t.z]] : [];
})];
const TRUNKS: Point[] = [...PLANTS.filter(p => p.street).map((p): Point => [p.x, p.z]), ...PLANTERS, ...PARASOLS];
/** Where a walker walks at x: the lane z, kept off the terraces. The way in and out of a narrow part takes a few metres. */
export function past(x: number, z: number): number {
  let far = Math.abs(z);
  for (const t of TERRACES) {
    const u = Math.min(1, Math.max(0, 1 - Math.max(t.from - x, x - t.to) / 3));
    if (t.side * z > 0 && u > 0 && Math.abs(z) > t.far) far = Math.min(far, Math.abs(z) + (t.far - Math.abs(z)) * u * u * (3 - 2 * u));
  }
  return Math.sign(z) * far;
}
/** How far a walker at x and z steps aside for the trunks and the boxes, in z. */
export function aside(x: number, z: number): number {
  let most = 0;
  for (const [a, b] of TRUNKS) {
    const far = Math.abs(a - x) / 1.7;
    if (far >= 1 || b * z < 0 || Math.abs(z - b) >= 0.6) continue;
    const by = (0.6 - Math.abs(z - b)) * (z < b ? -1 : 1) * (1 - far * far * (3 - 2 * far));
    if (Math.abs(by) > Math.abs(most)) most = by;
  }
  return most;
}
