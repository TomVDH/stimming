import { boxBody, loopTop, type SetBuild } from './parts.ts';
import type { TvKind } from './kind.ts';

/* ---------- wide: a speaker grille each side of the screen ---------- */
export const wide: TvKind = {
  spec: { w: 0.5, h: 0.32, d: 0.26, r: 0.05, sw: 0.27, sh: 0.2, sx: 0, sy: 0.01 },
  body: boxBody,
  top: loopTop,
  details(b: SetBuild) {
    const s = b.s, w = b.w;
    b.slots(-w / 2 + 0.058 * s, b.sy, 3, 0.15, true);
    b.slots(w / 2 - 0.058 * s, b.sy, 3, 0.15, true);
  },
};
