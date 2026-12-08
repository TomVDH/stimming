import { boxBody, loopTop, type SetBuild } from './parts.ts';
import type { TvKind } from './kind.ts';

/* ---------- cube: two small knobs under the screen ---------- */
export const cube: TvKind = {
  spec: { w: 0.34, h: 0.33, d: 0.3, r: 0.06, sw: 0.24, sh: 0.18, sx: 0, sy: 0.035 },
  body: boxBody,
  top: loopTop,
  details(b: SetBuild) {
    const s = b.s, h = b.h;
    b.knob(-0.07 * s, -h / 2 + 0.05 * s, 0.02);
    b.knob(0.07 * s, -h / 2 + 0.05 * s, 0.02);
  },
};
