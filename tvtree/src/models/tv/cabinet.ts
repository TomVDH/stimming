import { boxBody, earsTop, tubeNeck, type SetBuild } from './parts.ts';
import type { TvKind } from './kind.ts';

/* ---------- cabinet: the big set, on splayed legs ---------- */
export const cabinet: TvKind = {
  spec: { w: 0.48, h: 0.34, d: 0.3, r: 0.045, sw: 0.29, sh: 0.22, sx: -0.06, sy: 0.015 },
  body(b: SetBuild) { boxBody(b); tubeNeck(b); },
  top: earsTop,
  // Two knobs and a speaker grille sit right of the screen.
  details(b: SetBuild) {
    const s = b.s, w = b.w;
    b.knob(w / 2 - 0.075 * s, b.sy + 0.05 * s);
    b.knob(w / 2 - 0.075 * s, b.sy - 0.025 * s, 0.02);
    b.slots(w / 2 - 0.075 * s, b.sy - 0.085 * s, 3, 0.05, false);
  },
  legs: true,
};
