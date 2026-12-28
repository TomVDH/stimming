// The green: the street trees, the wooded south bank, and the ivy and shrubs on both sides of the trench, with the shared trees.
import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';
import { makeTrees } from '../../../../shared/diorama/trees.js';
import type { Shape } from '../../../../shared/diorama/trees.js';
import { BLOCK, street } from '../dims.ts';
import { PLANTS } from '../carpark.ts';
import { BANK, edge, leaves, SHRUBS, slopeAt, STREET, undergrowth, weeds } from '../green.ts';
import type { Kind, Plant, Tuft } from '../green.ts';
import { MIDDLE } from '../north.ts';
import { PARTS } from './grey.ts';
import { north } from './north.ts';

const T = makeTrees(PARTS), SHAPE: Record<Kind, Shape> = { round: 'round', column: 'column', spread: 'spread', cone: 'cone', laurel: 'bush', red: 'round' };
/** The tint of each kind over the leaves' own green. */
const TINT: Record<Kind, [number, number, number]> = { round: [1.02, 1.12, 0.9], column: [1.05, 1.02, 0.85], spread: [1.3, 1.2, 0.8], cone: [0.72, 0.92, 0.85], laurel: [0.72, 0.95, 0.7], red: [1.45, 0.5, 0.6] };
/** No two trees have the same green. */
const tint = (kind: Kind) => { const [r, g, b] = TINT[kind], k = 0.86 + 0.28 * T.next(), warm = 0.92 + 0.16 * T.next(); return new Color(r * k * warm, g * k, b * k / warm); };
/** One side of the trench as soft mounds. */
function side(north: boolean) {
  const N = north ? 330 : 300, M = north ? 28 : 38, { x0, x1 } = BLOCK, at: number[] = [], shades: number[] = [], index: number[] = [];
  for (let i = 0; i <= N; i++) for (let k = 0; k <= M; k++) {
    const x = x0 + (x1 - x0) * i / N, u = k / M, { y, z, w, ny, nz } = slopeAt(x, u, north), h = leaves(x, w, north), own = h * edge(u);
    at.push(x, y + ny * own, z + nz * own);
    // Hollows lie in the shade of the leaves round them.
    shades.push(0.36 + 0.68 * Math.min(1.1, h / (north ? 1.4 : 0.7)));
    if (i < N && k < M) { const p = i * (M + 1) + k, q = p + M + 1; index.push(...(north ? [p, q, p + 1, q, q + 1, p + 1] : [p, p + 1, q, q, p + 1, q + 1])); }
  }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  PARTS.add(g.toNonIndexed(), 'leaf', index.map(i => shades[i]));
}
/** Shrubs of many greens, low and wide. */
const shrubs = (north: boolean) => { for (const { x, z, foot, high, back } of SHRUBS) if (back === north) T.tree({ x, z, foot, high, wide: high * (1.7 + 0.8 * T.next()), shape: 'bush', lush: 0.5, tint: tint(T.next() < 0.35 ? 'spread' : T.next() < 0.5 ? 'laurel' : 'round') }); };
const spots = (list: Tuft[]) => list.map(({ x, y, z, nx, ny, nz, size }) => ({ x, y, z, n: new Vector3(nx, ny, nz), size }));
/** Plants all of it. Call it once, after the land. */
export function garden() {
  const grow = ({ x, z, foot, high, kind }: Plant, lush: number) => T.tree({ x, z, foot, high, lush, shape: SHAPE[kind], tint: tint(kind), ...(kind === 'laurel' ? { high: Math.min(high, 3.6), wide: Math.min(3.2, 1.5 * high) } : {}) });
  const plant = (list: readonly Plant[]) => { for (const p of list) grow(p, 1); };
  side(false);
  T.cover(spots(undergrowth(false, 2.4)));
  shrubs(false);
  T.cover(spots(weeds()), new Color(1.35, 1.3, 0.8));
  plant([...STREET.filter(p => !p.back), ...BANK]);
  // The car park's own trees and hedges.
  for (const { x, z, high, kind } of PLANTS) T.tree({ x, z, foot: street(x, z) + 0.15, high, shape: SHAPE[kind], tint: tint(kind), lush: kind === 'laurel' ? 0.6 : 1, ...(kind === 'laurel' ? { wide: high * 1.7 } : {}) });
  // What stands on the strip behind the trench sinks with it.
  PARTS.into('earth', () => {
    side(true);
    T.cover(spots(undergrowth(true, 1.3)));
    shrubs(true);
    // On the planted strip of the road behind the trench the laurels are small trees with a trunk.
    for (const p of STREET.filter(p => p.back)) if (p.kind === 'laurel' && Math.abs(p.z - MIDDLE) < 2) grow({ ...p, kind: 'spread', high: 4.4 }, 0.4); else grow(p, 0.42);
  });
  north(T, grow);
}
