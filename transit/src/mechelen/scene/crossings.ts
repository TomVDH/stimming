// The crossings: white bars on the roads, and who may go now. The buses, the cars and the people share walks.
import { fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { lookOut, makeWalks } from '../../crossings.ts';
import type { Rolls } from '../../crossings.ts';
import { PAINT, paintOf, ZEBRAS } from '../zebras.ts';
import { body } from './grey.ts';

export const walks = makeWalks(ZEBRAS.length);
/** Looks at the vehicles on the crossings, dt seconds on. */
export const runCrossings = (all: readonly Rolls[], dt: number) => lookOut(walks, all, dt);
/** Paints the bars along the way of the vehicles. */
export function crossings() {
  ZEBRAS.forEach((zebra, i) => {
    const [a, b] = paintOf(i), long = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / long, dz = (b[1] - a[1]) / long, n = Math.round(long);
    fine([a, b], long / n * 1.0001).slice(0, n).forEach(([x, z]) => {
      const at = (s: number, h: number): Point => [x + dx * s - dz * h, z + dz * s + dx * h], h = zebra.half;
      body('paint', [at(0.25, -h), at(0.75, -h), at(0.75, h), at(0.25, h)], PAINT - 0.05, PAINT);
    });
  });
}
