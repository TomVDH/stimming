import type { TvKind } from '../kind.ts';
import { stalkTop, type SetBuild } from '../parts.ts';
import { CylinderGeometry, TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- drum: a round can on its side, on a cradle ---------- */
export const drum: TvKind = {
  spec: { w: 0.4, h: 0.4, d: 0.28, r: 0.2, sw: 0.22, sh: 0.165, sx: 0, sy: 0.01 },
  body(b: SetBuild) {
    const s = b.s, R = b.w / 2, d = b.d;
    b.add('body', new CylinderGeometry(R, R, d, 48), 0, 0, 0, Math.PI / 2);
    // Chrome rings close the front and the back.
    b.add('metal', new TorusGeometry(R - 0.004 * s, 0.009 * s, 10, 48), 0, 0, d / 2);
    b.add('metal', new TorusGeometry(R - 0.004 * s, 0.009 * s, 10, 48), 0, 0, -d / 2);
    // Two cradle blocks hold the can.
    for (const z of [-d * 0.28, d * 0.28]) b.add('dark', new RoundedBoxGeometry(R * 1.1, 0.05 * s, 0.05 * s, 2, 0.012 * s), 0, -R + 0.008 * s, z);
    b.low = -R - 0.017 * s;
  },
  top: stalkTop,
  details(b: SetBuild) {
    b.knob(0.12 * b.s, -0.12 * b.s, 0.017);
  },
  round: true,
  stand: true,
};
