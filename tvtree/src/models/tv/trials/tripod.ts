import type { TvKind } from '../kind.ts';
import { boxBody, handleTop, type SetBuild } from '../parts.ts';
import { CylinderGeometry, SphereGeometry } from 'three';
import { buttons } from './bits.ts';

/* ---------- tripod: a set high on three long legs ---------- */
export const tripod: TvKind = {
  spec: { w: 0.36, h: 0.29, d: 0.26, r: 0.06, sw: 0.24, sh: 0.18, sx: 0, sy: 0.02 },
  body(b: SetBuild) {
    boxBody(b);
    const s = b.s, hub = -b.h / 2 - 0.03 * s, L = 0.36 * s, lean = 0.36;
    b.add('metal', new CylinderGeometry(0.014 * s, 0.014 * s, 0.05 * s, 12), 0, hub + 0.01 * s);
    b.add('dark', new SphereGeometry(0.03 * s, 16, 10), 0, hub);
    // The legs fan out at thirds of a turn, one to the front.
    for (let i = 0; i < 3; i++) {
      const g = new CylinderGeometry(0.009 * s, 0.006 * s, L, 8).translate(0, -L / 2, 0).rotateX(-lean).rotateY((i * 2 * Math.PI) / 3);
      b.add('metal', g, 0, hub);
    }
    b.low = hub - L * Math.cos(lean);
  },
  top: handleTop,
  details(b: SetBuild) {
    buttons(b, 0, b.sy - b.sh / 2 - 0.04 * b.s, 3);
  },
  stand: true,
};
