import type { TvKind } from '../kind.ts';
import { boxBody, earsTop, tubeNeck, type SetBuild } from '../parts.ts';
import { dial } from './bits.ts';

/* ---------- radio: a tall set with a big tuning dial ---------- */
export const radio: TvKind = {
  spec: { w: 0.34, h: 0.46, d: 0.26, r: 0.05, sw: 0.24, sh: 0.18, sx: 0, sy: 0.095 },
  body(b: SetBuild) { boxBody(b); tubeNeck(b); },
  top: earsTop,
  details(b: SetBuild) {
    const s = b.s;
    dial(b, -0.06 * s, -0.12 * s, 0.055);
    b.slots(0.075 * s, -0.08 * s, 4, 0.06, false);
    b.knob(0.075 * s, -0.17 * s, 0.018);
  },
};
