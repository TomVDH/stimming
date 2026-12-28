// The street trees, with the shared trees of the diorama kit. Each stands in a small open bed.
import { makeTrees } from '../../../../shared/diorama/trees.js';
import { BED, LOOKS, PLANTS } from '../trees.ts';
import { rgb } from './front.ts';
import { PARTS, post } from './grey.ts';

/** Plants the trees. No two have the same green. */
export function trees() {
  const T = makeTrees(PARTS);
  for (const { at: [x, z], kind, foot, high, wide } of PLANTS) {
    const { shape, lush, tint: [r, g, b] } = LOOKS[kind], k = 0.9 + 0.2 * T.next(), warm = 0.94 + 0.12 * T.next();
    T.tree({ x, z, foot, high, wide, shape, lush, tint: rgb(r * k * warm, g * k, b * k / warm) });
    post('soil', x, z, 0, 2 * BED, 2 * BED, foot - 0.1, foot + 0.02);
  }
}
