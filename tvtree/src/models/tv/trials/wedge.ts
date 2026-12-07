import type { TvKind } from '../kind.ts';
import { loopTop, type SetBuild } from '../parts.ts';
import { CylinderGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- wedge: a front frame on a tapered back ---------- */
export const wedge: TvKind = {
  spec: { w: 0.4, h: 0.32, d: 0.32, r: 0.03, sw: 0.27, sh: 0.2, sx: -0.03, sy: 0.01 },
  body(b: SetBuild) {
    const s = b.s, w = b.w, h = b.h, d = b.d, fd = d * 0.32;
    b.add('body', new RoundedBoxGeometry(w, h, fd, 4, b.K.r * s), 0, 0, d / 2 - fd / 2);
    // A four-sided frustum tapers to the back; flat faces read as panels.
    const back = d - fd, g = new CylinderGeometry(0.42, 0.71, back, 4, 1).toNonIndexed();
    g.rotateY(Math.PI / 4).rotateX(-Math.PI / 2).scale(w, h, 1);
    g.computeVertexNormals();
    b.add('body', g, 0, 0, -back / 2 + d / 2 - fd);
  },
  top: loopTop,
  details(b: SetBuild) {
    const s = b.s, w = b.w;
    b.knob(w / 2 - 0.05 * s, 0.05 * s, 0.017);
    b.knob(w / 2 - 0.05 * s, -0.01 * s, 0.017);
    b.slots(w / 2 - 0.05 * s, -0.06 * s, 3, 0.03, false);
  },
};
