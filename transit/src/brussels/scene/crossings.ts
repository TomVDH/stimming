// The crossings: white bars on the roads, along the way of the vehicles.
import { paintOf } from '../../crossings.ts';
import { fine, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { STREET } from '../dims.ts';
import { STREETS } from '../map.ts';
import { ZEBRAS } from '../zebras.ts';
import { body } from './grey.ts';

const ROADS = STREETS.filter(s => s.kind === 'road' || s.kind === 'tram'), HIGH = STREET.road + 0.03;
/** Paints the bars. A bar lies on a road only, and not on a strip between two roads. */
export function crossings() {
  for (const zebra of ZEBRAS) {
    const [a, b] = paintOf(zebra), long = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / long, dz = (b[1] - a[1]) / long, n = Math.round(long);
    fine([a, b], long / n * 1.0001).slice(0, n).forEach(([x, z]) => {
      const at = (s: number, h: number): Point => [x + dx * s - dz * h, z + dz * s + dx * h], h = zebra.half, bar = [at(0.25, -h), at(0.75, -h), at(0.75, h), at(0.25, h)];
      if (bar.every(p => ROADS.some(r => within(p, r.line)))) body('paint', bar, HIGH - 0.05, HIGH);
    });
  }
}
