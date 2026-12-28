// The cathedral at its true size. dom.ts makes its faces. It is a back wall of the kit: it sinks when the view comes from the south, and leaves its floor plan.
import { faces, strips } from '../../shapes.ts';
import { DOM, TERRACE } from '../dims.ts';
import { dom, PLAN, spot } from '../dom.ts';
import { CATHEDRAL } from '../map.ts';
import type { Stone } from '../stone.ts';
import { band, body, column, PARTS, post, shut } from './grey.ts';

const FLOOR = TERRACE.top;
/** Builds the cathedral, and the floor plan that stays when it has sunk. */
export function cathedral() {
  body('floor', CATHEDRAL, 0, FLOOR + 0.01, strips(CATHEDRAL, 0, FLOOR, 5));
  band('wall', shut(CATHEDRAL), -0.9, 0, FLOOR, FLOOR + 0.8, false);
  for (const a of [...PLAN.choir, 34.2, 49.2, ...PLAN.nave]) for (const b of [-PLAN.inner, -PLAN.half, PLAN.half, PLAN.inner]) column('wall', ...spot(a, b), 1, FLOOR, FLOOR + 0.8);
  for (const b of [-30.4, -22.6, 22.6, 30.4]) for (const a of [34.2, 49.2]) column('wall', ...spot(a, b), 1, FLOOR, FLOOR + 0.8);
  for (const side of [-PLAN.side, PLAN.side]) for (const a of [-7, 7]) for (const b of [-7, 7]) post('wall', ...spot(PLAN.tower + a, side + b), -DOM.lean, 4.5, 4.5, FLOOR, FLOOR + 0.8);
  PARTS.into('back', () => {
    // The lower storey stands on the map's outline.
    body('wall', CATHEDRAL, FLOOR + 0.02, FLOOR + DOM.aisle - 1.7);
    const all = dom();
    for (const tone of Object.keys(all) as Stone[]) if (all[tone].length) PARTS.add(faces(all[tone].map(q => q.map(([x, y, z]) => [x, y + FLOOR, z]))), tone);
  });
}
