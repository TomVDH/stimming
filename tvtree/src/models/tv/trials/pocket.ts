import type { TvKind } from '../kind.ts';
import { boxBody, loopTop, type SetBuild } from '../parts.ts';
import { CylinderGeometry } from 'three';
import { holes, rod } from './bits.ts';

/* ---------- pocket: a small handheld with one telescoping rod ---------- */
export const pocket: TvKind = {
  spec: { w: 0.24, h: 0.3, d: 0.08, r: 0.03, sw: 0.15, sh: 0.112, sx: 0, sy: 0.045 },
  body: boxBody,
  top: loopTop,
  details(b: SetBuild) {
    const s = b.s, w = b.w, h = b.h;
    holes(b, 0, -0.07 * s, 5, 3, 0.022);
    // A thumb wheel stands out of the right side.
    b.add('trim', new CylinderGeometry(0.03 * s, 0.03 * s, 0.014 * s, 20), w / 2, -0.02 * s, 0, 0, Math.PI / 2);
    rod(b, w / 2 - 0.03 * s, h / 2, -0.01 * s, 0.42, -0.35);
  },
};
