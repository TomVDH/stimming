// The metro station under the hall: two island platforms, three tracks, the hall over them, and the stairs.
import { fine, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { METRO_HALL, METRO_ISLES, METRO_X, METRO_Y, STEPS, STREET, wellOf, zOf } from '../dims.ts';
import { layer, solidAt } from '../layer.ts';
import { METRO } from '../map.ts';
import { band, bar, column, lay } from './grey.ts';

/** Builds the platforms, the rails and the columns. */
export function metro() {
  const wells = STEPS.map(wellOf), hall = layer([METRO_HALL], wells);
  for (const l of METRO) for (const s of [-1, 1]) band('rail', fine(l, 12), s * 0.75 - 0.05, s * 0.75 + 0.05, METRO_Y.bed - 0.02, METRO_Y.rail, false);
  for (const l of METRO_ISLES) lay('floor', layer([l]), METRO_Y.bed, METRO_Y.platform);
  for (let x = METRO_X.in + 5; x < METRO_X.out; x += 10.5) for (const i of [0, 1]) {
    const p: Point = [x, (zOf(METRO[i], x) + zOf(METRO[i + 1], x)) / 2 + (i ? 2.6 : -2.6)];
    if (STEPS.some(s => within(p, wellOf({ ...s, wide: s.wide + 2 })))) continue;
    column('pale', ...p, 0.45, METRO_Y.platform, METRO_Y.hall - METRO_Y.thick);
    if (solidAt(hall, p)) column('pale', ...p, 0.45, METRO_Y.hall, STREET.slab);
  }
}
/** Builds the stairs under the ground, with a side wall each. */
export function steps() {
  for (const { a, b, high, low, wide } of STEPS) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Point = [-(b[1] - a[1]) / l * wide / 2, (b[0] - a[0]) / l * wide / 2];
    bar('steel', a, b, high, low, wide, 0.5);
    for (const s of [-1, 1]) bar('pale', [a[0] + n[0] * s, a[1] + n[1] * s], [b[0] + n[0] * s, b[1] + n[1] * s], high + 1, low + 1, 0.12, 1);
  }
}
