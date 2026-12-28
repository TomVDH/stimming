// The glass roof over the tracks, in its plain shape: a flat sheet with ribs, on columns with two arms. Its folds come later.
import { BLOCK, DAM, GLASS, NORTH, STAIRS_Z } from '../dims.ts';
import { band, bar, PARTS, post } from './grey.ts';

const { x0, x1, back, front, top, fold, columns: { first, step, count } } = GLASS, UNDER = top - 1.3;
/** Builds the roof's sheet, its ribs across the tracks, its beams along them, and the steel at its city side. */
export function glassRoof() {
  PARTS.into('pane', () => PARTS.box('glass', x0, x1, top - 0.08, top, back, front));
  for (let x = x0; x < x1 + 0.1; x += (x1 - x0) / Math.round((x1 - x0) / fold)) PARTS.box('zinc', x - 0.1, x + 0.1, top - 0.7, top + 0.05, back, front);
  for (const z of STAIRS_Z) PARTS.box('zinc', x0, x1, UNDER - 0.6, UNDER, z - 0.3, z + 0.3);
  for (const z of [back, front]) PARTS.box('zinc', x0, x1, top - 0.7, top + 0.1, z - 0.3, z + 0.3);
  PARTS.box('zinc', x0, x1, 16.2, 16.75, front, 0);
}
/** Builds the columns. Where one stands over the stairs it has two legs. */
export function columns() {
  for (const z of STAIRS_Z) for (let i = 0; i < count; i++) {
    const x = first + i * step, over = [[131, 143], [171, 183]].some(([a, b]) => x > a && x < b), fork = 10.4;
    if (over) for (const s of [-1, 1]) { post('steel', x, z + s * 3.2, 0, 0.6, 0.5, DAM.platform, fork - 2); PARTS.box('steel', x - 0.3, x + 0.3, fork - 2, fork - 1.4, z, z + s * 3.45); }
    PARTS.box('steel', x - 0.45, x + 0.45, over ? fork - 1.4 : DAM.platform, fork + 0.4, z - 0.45, z + 0.45);
    for (const s of [-1, 1]) bar('steel', [x, z], [x + s * 5.55, z], fork + 0.4, UNDER - 0.5, 0.7, 0.8);
  }
}
/** Builds the glass walls: the whole north side, and the side to the bus stops. */
export function glassWalls() {
  PARTS.into('pane', () => { PARTS.box('glass', x0, x1, NORTH, top - 0.7, back - 0.04, back + 0.04); PARTS.box('glass', x0, 113, DAM.platform + 1, 15.2, 26.06, 26.14); });
  for (let i = 0; i <= 45; i += 1) { const x = x0 + (x1 - x0) * i / 45; PARTS.box('zinc', x - 0.1, x + 0.1, NORTH, top - 0.7, back + 0.05, back + 0.35); if (x < 113.5) PARTS.box('zinc', x - 0.1, x + 0.1, 0, 15.2, 26.2, 26.5); }
  band('zinc', [[BLOCK.x0 + 10.3, back + 0.2], [x1, back + 0.2]], -0.15, 0.15, 3.4, 3.7, false);
}
