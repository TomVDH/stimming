import { boxBody, earsTop, tubeNeck, type SetBuild } from './parts.ts';
import type { TvKind } from './kind.ts';

/* ---------- classic: a boxy set with rabbit ears ---------- */
export const classic: TvKind = {
  spec: { w: 0.44, h: 0.34, d: 0.3, r: 0.05, sw: 0.27, sh: 0.2, sx: -0.055, sy: 0.01 },
  body(b: SetBuild) { boxBody(b); tubeNeck(b); },
  top: earsTop,
  // Two knobs and a speaker grille sit right of the screen.
  details(b: SetBuild) {
    const s = b.s, w = b.w;
    b.knob(w / 2 - 0.075 * s, b.sy + 0.05 * s);
    b.knob(w / 2 - 0.075 * s, b.sy - 0.025 * s, 0.02);
    b.slots(w / 2 - 0.075 * s, b.sy - 0.085 * s, 3, 0.05, false);
  },
};
