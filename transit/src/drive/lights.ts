// The small lights on the street trees: strings round the trunks, and white balls that hang in some crowns. Pure: no three.js here.
// The winter pictures of 2026 show both. Which other trees have balls is a guess.
import { PLANTS } from './green.ts';
import type { Plant } from './green.ts';

type Place = [x: number, y: number, z: number];
/** The strings go up in turns this far apart, with a bulb each so many metres. */
const TURN = 0.2, EACH = 0.13, FOOT = 0.35, TOP = 4.4;
// The share of a tree's height where its crown begins, as the shared gardener has it.
const LOW: Record<Plant['kind'], number> = { round: 0.3, gold: 0.3, spread: 0.3, column: 0.2, cone: 0.08 };
/** The trees with lights: all that stand on a pavement of the Drive. */
export const LIT_TREES: readonly Plant[] = PLANTS.filter(p => p.street);
/** How high the strings go on a tree: up to the fork of its trunk. */
export const forkOf = (p: Plant) => Math.min(TOP, LOW[p.kind] * p.high * 1.15);
/** The trunk's radius at a height, as the shared gardener has it. */
export const trunk = (p: Plant, y: number) => (0.035 + 0.014 * p.high) * (1.35 - 0.35 * Math.min(1, y / (LOW[p.kind] * p.high * 1.15)));
/** A ball of lights: its middle, its radius, and the height where its wire hangs. */
export interface Ball { x: number; y: number; z: number; r: number; from: number; tree: Plant }
export const BALLS: readonly Ball[] = LIT_TREES.filter((p, i) => i % 4 === 1 && p.kind !== 'column' && p.high > 7).flatMap(p => {
  // The balls hang just under the leaves.
  const under = p.foot + Math.max(2.75, 0.48 * p.high - 0.26 * p.wide);
  return [[0.6, 0.62, 0.27], [2.6, 0.85, 0.2], [4.6, 0.7, 0.18]].map(([a, out, r], k): Ball => ({ x: p.x + Math.cos(a + p.x) * out, y: under - k * 0.12, z: p.z + Math.sin(a + p.x) * out, r, from: under + 1, tree: p }));
});
/** The bulbs. row is the side of the Drive: they sink with their tree. */
export const BULBS: Record<'front' | 'back', Place[]> = { front: [], back: [] };
for (const p of LIT_TREES) {
  const to = BULBS[p.z > 0 ? 'front' : 'back'], top = forkOf(p);
  // A string climbs in one long spiral. Each bulb sits a little off its line.
  for (let y = FOOT, a = p.x, i = 0; y < top; i++) {
    const r = trunk(p, y) + 0.025, by = EACH / r;
    to.push([p.x + Math.cos(a) * r, p.foot + y + 0.03 * Math.sin(i * 2.4), p.z + Math.sin(a) * r]);
    a += by;
    y += TURN * by / (2 * Math.PI);
  }
}
for (const b of BALLS) for (let k = 0; k < 6; k++) for (let i = 1; i < 8; i++) {
  const a = k * Math.PI / 3, t = i * Math.PI / 8;
  BULBS[b.z > 0 ? 'front' : 'back'].push([b.x + b.r * Math.sin(t) * Math.cos(a), b.y + b.r * Math.cos(t), b.z + b.r * Math.sin(t) * Math.sin(a)]);
}
