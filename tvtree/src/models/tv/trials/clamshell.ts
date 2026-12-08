import type { TvKind } from '../kind.ts';
import { boxBody, loopTop, type SetBuild } from '../parts.ts';
import { CylinderGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- clamshell: the screen in an upright lid over a flat base ---------- */
export const clamshell: TvKind = {
  spec: { w: 0.4, h: 0.3, d: 0.05, r: 0.02, sw: 0.27, sh: 0.2, sx: 0, sy: 0.01 },
  body(b: SetBuild) {
    boxBody(b);
    const s = b.s, bh = 0.045 * s, bd = 0.3 * s, y = -b.h / 2 - bh / 2 - 0.004 * s;
    b.add('body', new RoundedBoxGeometry(b.w, bh, bd, 3, 0.016 * s), 0, y, bd / 2 - b.d / 2);
    b.add('metal', new CylinderGeometry(0.012 * s, 0.012 * s, b.w * 0.8, 12), 0, -b.h / 2, -b.d / 2 + 0.01 * s, 0, Math.PI / 2);
    b.low = y - bh / 2;
  },
  top: loopTop,
  details(b: SetBuild) {
    const s = b.s, top = -b.h / 2 - 0.004 * s, z0 = 0.06 * s;
    // A cross pad and two round keys sit on the base.
    b.add('dark', new RoundedBoxGeometry(0.06 * s, 0.012 * s, 0.018 * s, 2, 0.004 * s), -0.11 * s, top, z0 + 0.08 * s);
    b.add('dark', new RoundedBoxGeometry(0.018 * s, 0.012 * s, 0.06 * s, 2, 0.004 * s), -0.11 * s, top, z0 + 0.08 * s);
    for (const [x, z] of [[0.09, 0.07], [0.13, 0.1]]) b.add('trim', new CylinderGeometry(0.014 * s, 0.014 * s, 0.012 * s, 16), x * s, top, z0 + z * s);
  },
  stand: true,
};
