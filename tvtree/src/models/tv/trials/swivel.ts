import type { TvKind } from '../kind.ts';
import { boxBody, loopTop, type SetBuild } from '../parts.ts';
import { CapsuleGeometry, CylinderGeometry } from 'three';
import { buttons } from './bits.ts';

/* ---------- swivel: a set held in a yoke over a round base ---------- */
export const swivel: TvKind = {
  spec: { w: 0.36, h: 0.31, d: 0.27, r: 0.06, sw: 0.24, sh: 0.18, sx: 0, sy: 0.015 },
  body(b: SetBuild) {
    boxBody(b);
    const s = b.s, w = b.w, h = b.h, arm = h / 2 + 0.07 * s, ax = w / 2 + 0.018 * s;
    for (const sg of [-1, 1]) {
      // A pivot disc and an arm on each side.
      b.add('metal', new CylinderGeometry(0.03 * s, 0.03 * s, 0.02 * s, 20), sg * ax, 0, 0, 0, Math.PI / 2);
      b.add('metal', new CapsuleGeometry(0.011 * s, arm, 4, 10), sg * ax, -arm / 2, 0);
    }
    b.add('metal', new CapsuleGeometry(0.011 * s, ax * 2, 4, 10), 0, -arm, 0, 0, Math.PI / 2);
    b.add('metal', new CylinderGeometry(0.012 * s, 0.016 * s, 0.05 * s, 10), 0, -arm - 0.025 * s, 0);
    b.add('dark', new CylinderGeometry(0.1 * s, 0.11 * s, 0.022 * s, 32), 0, -arm - 0.055 * s, 0);
    b.low = -arm - 0.066 * s;
  },
  top: loopTop,
  details(b: SetBuild) {
    buttons(b, 0, b.sy - b.sh / 2 - 0.04 * b.s, 4);
  },
  stand: true,
};
