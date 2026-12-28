// The street trees with the shared gardener, each in a square of earth.
import { Color } from 'three';
import { makeTrees } from '../../../../shared/diorama/trees.js';
import type { Shape } from '../../../../shared/diorama/trees.js';
import { ground, street as height, STREET } from '../dims.ts';
import { PLANTERS, PLANTS } from '../green.ts';
import type { Kind } from '../green.ts';
import { BUSHES } from '../park.ts';
import { band, PARTS } from './grey.ts';

const T = makeTrees(PARTS), SHAPE: Record<Kind, Shape> = { round: 'round', gold: 'round', column: 'column', spread: 'spread', cone: 'cone' };
/** The tint of each kind over the leaves' own green. */
const TINT: Record<Kind, [number, number, number]> = { round: [1.02, 1.14, 0.86], gold: [1.42, 1.28, 0.72], column: [1.06, 1.04, 0.84], spread: [1.12, 1, 0.8], cone: [0.72, 0.92, 0.85] };
/** No two trees have the same green. */
const tint = (kind: Kind) => { const [r, g, b] = TINT[kind], k = 0.86 + 0.28 * T.next(), warm = 0.93 + 0.14 * T.next(); return new Color(r * k * warm, g * k, b * k / warm); };
/** Plants the trees. A row sinks with the houses on its side, so that the crowns never hide the street. */
export function trees() {
  for (const { x, z, foot, high, wide, kind, street } of PLANTS) {
    if (street) band('soil', [[x - 0.6, z], [x + 0.6, z]], -0.6, 0.6, foot - 0.1, foot + 0.02);
    PARTS.into(z > 0 ? 'front' : 'back', () => T.tree({ x, z, foot, high, wide, shape: SHAPE[kind], tint: tint(kind), lush: street ? 1 : 0.6 }));
  }
  PARTS.into('back', () => { for (const [x, z, high, wide] of BUSHES) T.tree({ x, z, foot: ground(x, z), high, wide, shape: 'bush', tint: tint('round'), lush: 0.7 }); });
  // A bush clipped to a block stands in each box.
  for (const [x, z] of PLANTERS) {
    const y = height(x) + STREET.kerb;
    PARTS.box('black', x - 0.42, x + 0.42, y - 0.05, y + 0.42, z - 0.27, z + 0.27);
    PARTS.box('leaf', x - 0.38, x + 0.38, y + 0.4, y + 0.8, z - 0.23, z + 0.23);
  }
}
