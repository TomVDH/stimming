import type { TvKind } from '../kind.ts';
import { boxBody, stalkTop, tubeNeck, type SetBuild } from '../parts.ts';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- doors: a cabinet set with both doors swung open ---------- */
export const doors: TvKind = {
  spec: { w: 0.42, h: 0.36, d: 0.3, r: 0.03, sw: 0.27, sh: 0.2, sx: 0, sy: 0.02 },
  body(b: SetBuild) {
    boxBody(b);
    tubeNeck(b);
    const s = b.s, dw = b.w / 2 - 0.012 * s, dh = b.h - 0.04 * s, t = 0.014 * s;
    // Each door hangs on the front edge and opens out and forward.
    for (const sg of [-1, 1]) {
      const g = new RoundedBoxGeometry(dw, dh, t, 2, 0.005 * s).translate((-sg * dw) / 2, 0, t / 2).rotateY(sg * 2.1);
      b.add('body', g, sg * (b.w / 2 - 0.004 * s), 0, b.zf);
    }
  },
  top: stalkTop,
  details(b: SetBuild) {
    b.slots(0, b.sy - b.sh / 2 - 0.045 * b.s, 2, 0.16, false);
  },
  legs: true,
};
