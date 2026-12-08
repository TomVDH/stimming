import type { TvKind } from '../kind.ts';
import { boxBody, stalkTop, type SetBuild } from '../parts.ts';
import { buttons } from './bits.ts';

/* ---------- tower: a tall set, the speaker over the screen ---------- */
export const tower: TvKind = {
  spec: { w: 0.3, h: 0.46, d: 0.26, r: 0.05, sw: 0.24, sh: 0.18, sx: 0, sy: -0.05 },
  body: boxBody,
  top: stalkTop,
  details(b: SetBuild) {
    const s = b.s;
    b.slots(0, 0.17 * s, 5, 0.17, false);
    buttons(b, 0, -0.19 * s, 3, 0.034);
  },
};
