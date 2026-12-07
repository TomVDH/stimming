import type { TvKind } from '../kind.ts';
import { boxBody, tubeNeck, loopTop, type SetBuild } from '../parts.ts';
import { CylinderGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- cart: a set on a two-shelf cart with casters ---------- */
export const cart: TvKind = {
  spec: { w: 0.38, h: 0.29, d: 0.26, r: 0.05, sw: 0.27, sh: 0.2, sx: -0.02, sy: 0.01 },
  body(b: SetBuild) {
    boxBody(b);
    tubeNeck(b);
    const s = b.s, w = b.w * 1.08, d = b.d * 1.05, top = -b.h / 2 - 0.01 * s, low = top - 0.2 * s;
    for (const y of [top, low]) b.add('dark', new RoundedBoxGeometry(w, 0.016 * s, d, 2, 0.006 * s), 0, y, 0);
    // A box of tapes rides on the low shelf.
    b.add('bezel', new RoundedBoxGeometry(w * 0.5, 0.06 * s, d * 0.6, 2, 0.008 * s), -w * 0.15, low + 0.038 * s, 0);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const px = x * (w / 2 - 0.015 * s), pz = z * (d / 2 - 0.015 * s);
      b.add('metal', new CylinderGeometry(0.007 * s, 0.007 * s, top - low, 8), px, (top + low) / 2, pz);
      b.add('dark', new CylinderGeometry(0.018 * s, 0.018 * s, 0.014 * s, 14), px, low - 0.026 * s, pz, 0, Math.PI / 2);
    }
    b.low = low - 0.044 * s;
  },
  top: loopTop,
  details(b: SetBuild) {
    const s = b.s, w = b.w;
    b.knob(w / 2 - 0.045 * s, 0.04 * s, 0.017);
    b.knob(w / 2 - 0.045 * s, -0.03 * s, 0.017);
  },
  stand: true,
};
