// The street trees of the built segment: the city's own places and heights. Pure: no three.js here.
import { ground, STREET, street } from './dims.ts';
import { END } from './first.ts';
import { HOUSES, POSTS, TREES } from './map.ts';
import { within } from '../lines.ts';
import type { Point } from '../lines.ts';

export type Kind = typeof TREES[number][3];
/** One tree: its place, the ground's height there, its height, the width of its crown and its shape. street is true on a pavement of the Drive. */
export interface Plant { x: number; z: number; foot: number; high: number; wide: number; kind: Kind; street: boolean }
// A post and a tree stand this far apart.
const APART = 1.5;
const WIDE: Record<Kind, number> = { round: 0.62, gold: 0.6, column: 0.34, spread: 0.85, cone: 0.42 };
/** The trees. */
export const PLANTS: Plant[] = TREES.filter(([x, z]) => x < END && !HOUSES.some(h => within([x, z], h.line))).map(([x, z, high, kind]) => {
  const on = Math.abs(z) < STREET.pave, post = POSTS.find(p => Math.sign(p[1]) === Math.sign(z) && Math.abs(p[0] - x) < APART), at = on && post ? post[0] + APART * (x < post[0] ? -1 : 1) : x;
  // Over the Drive the crowns are cut back from the wires and the fronts.
  return { x: at, z, foot: on ? street(at) + STREET.kerb : ground(at, z), high: on ? Math.min(high, 12.5) : high, wide: Math.min(high * WIDE[kind], on ? 7.4 : 12), kind, street: on };
});
const TRUNKS: Point[] = PLANTS.filter(p => p.street).map(p => [p.x, p.z]);
/** How far a walker at x and z steps aside for the trunks, in z. */
export function aside(x: number, z: number): number {
  for (const [a, b] of TRUNKS) {
    const far = Math.abs(a - x) / 1.7;
    if (far < 1 && b * z > 0 && Math.abs(z - b) < 0.6) return (0.6 - Math.abs(z - b)) * (z < b ? -1 : 1) * (1 - far * far * (3 - 2 * far));
  }
  return 0;
}
