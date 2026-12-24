// Two rails of one track.
import { GAUGE } from '../dims.ts';
import { box } from './grey.ts';

/** A rail stands this high over its bed. */
export const RAIL = 0.18;
/** Two rails; top is their upper face. */
export function rails(z: number, top: number, x0: number, x1: number, h = RAIL) {
  for (const s of [-1, 1]) box('steel', x0, x1, top - h, top, z + s * GAUGE / 2 - 0.035, z + s * GAUGE / 2 + 0.035);
}
