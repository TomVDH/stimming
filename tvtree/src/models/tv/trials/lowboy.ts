import type { TvKind } from '../kind.ts';
import { boxBody, legs, loopTop, type SetBuild } from '../parts.ts';
import { grille } from './bits.ts';

/* ---------- lowboy: a long low set with a slatted grille ---------- */
export const lowboy: TvKind = {
  spec: { w: 0.62, h: 0.32, d: 0.26, r: 0.035, sw: 0.27, sh: 0.2, sx: -0.11, sy: 0.005 },
  body: boxBody,
  top: loopTop,
  details(b: SetBuild) {
    const s = b.s;
    grille(b, 0.17 * s, 0.025 * s, 0.19, 0.17, 7);
    b.knob(0.12 * s, -0.105 * s, 0.018);
    b.knob(0.22 * s, -0.105 * s, 0.018);
    legs(b);
  },
  stand: true,
};
