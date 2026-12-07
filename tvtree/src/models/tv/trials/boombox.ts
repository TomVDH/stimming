import type { TvKind } from '../kind.ts';
import { boxBody, type SetBuild } from '../parts.ts';
import { CapsuleGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { buttons } from './bits.ts';

/* ---------- boombox: a round speaker each side of a small screen ---------- */
export const boombox: TvKind = {
  spec: { w: 0.6, h: 0.3, d: 0.2, r: 0.04, sw: 0.2, sh: 0.15, sx: 0, sy: 0.02 },
  body: boxBody,
  // A long bar handle on two posts.
  top(b: SetBuild) {
    const s = b.s, span = b.w * 0.6, rise = 0.07 * s;
    b.add('metal', new CapsuleGeometry(0.011 * s, span, 4, 10), 0, b.top + rise, 0, 0, Math.PI / 2);
    for (const sg of [-1, 1]) b.add('metal', new CapsuleGeometry(0.009 * s, rise, 4, 10), (sg * span) / 2, b.top + rise / 2, 0);
    b.attach = b.top + rise + 0.011 * s;
  },
  details(b: SetBuild) {
    const s = b.s;
    for (const sg of [-1, 1]) {
      const x = sg * 0.195 * s, y = 0.005 * s, R = 0.062 * s;
      b.add('metal', new TorusGeometry(R, 0.007 * s, 8, 40), x, y, b.zf + 0.004 * s);
      // A dark cone face, a soft surround and a domed cap.
      b.add('dark', new CylinderGeometry(R, R, 0.006 * s, 36), x, y, b.zf + 0.002 * s, Math.PI / 2);
      b.add('dark', new TorusGeometry(R * 0.82, 0.006 * s, 8, 36), x, y, b.zf + 0.006 * s);
      b.add('trim', new SphereGeometry(R * 0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), x, y, b.zf + 0.004 * s, Math.PI / 2);
    }
    buttons(b, 0, b.sy - b.sh / 2 - 0.035 * s, 5, 0.026);
  },
};
