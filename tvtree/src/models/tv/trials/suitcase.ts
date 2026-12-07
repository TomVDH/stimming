import type { TvKind } from '../kind.ts';
import { boxBody, loopTop, type SetBuild } from '../parts.ts';
import { BoxGeometry, CylinderGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- suitcase: a case whose lid stands up as a sun hood ---------- */
export const suitcase: TvKind = {
  spec: { w: 0.4, h: 0.3, d: 0.2, r: 0.025, sw: 0.27, sh: 0.2, sx: 0, sy: -0.005 },
  body: boxBody,
  top: loopTop,
  details(b: SetBuild) {
    const s = b.s, w = b.w, h = b.h, d = b.d, t = 0.014 * s, L = d * 0.95;
    // The lid hinges at the top front edge and tips forward.
    const lid = new RoundedBoxGeometry(w, t, L, 3, t * 0.45).translate(0, 0, L / 2).rotateX(-0.42);
    b.add('body', lid, 0, h / 2 + t / 2, b.zf - 0.01 * s);
    b.add('metal', new CylinderGeometry(0.008 * s, 0.008 * s, w * 0.9, 10), 0, h / 2, b.zf - 0.01 * s, 0, Math.PI / 2);
    // Two latches clip the case shut when it travels.
    for (const sg of [-1, 1]) b.add('metal', new BoxGeometry(0.03 * s, 0.022 * s, 0.01 * s), sg * (w / 2 - 0.06 * s), -h / 2 + 0.02 * s, b.zf + 0.004 * s);
  },
};
