import { CylinderGeometry, SphereGeometry } from 'three';
import { stalkTop, type SetBuild } from './parts.ts';
import type { TvKind } from './kind.ts';

/* ---------- orb: a round set on a pedestal ---------- */
export const orb: TvKind = {
  spec: { w: 0.4, h: 0.38, d: 0.32, r: 0.19, sw: 0.24, sh: 0.18, sx: 0, sy: 0.02 },
  body(b: SetBuild) {
    const s = b.s, w = b.w, h = b.h, d = b.d;
    const g = new SphereGeometry(w / 2, 44, 30), p = g.attributes.position;
    // The face is pressed flat so the screen sits proud.
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i) * (d / w);
      p.setXYZ(i, p.getX(i), p.getY(i) * (h / w), z > 0 ? z * 0.8 : z);
    }
    g.computeVertexNormals();
    b.add('body', g);
    b.zf = (d / 2) * 0.8 - 0.012 * s;
    // A neck and a disc foot hold it up.
    b.add('bezel', new CylinderGeometry(0.028 * s, 0.045 * s, 0.07 * s, 18), 0, -h / 2 - 0.02 * s);
    b.add('bezel', new CylinderGeometry(0.1 * s, 0.11 * s, 0.022 * s, 32), 0, -h / 2 - 0.06 * s);
    b.low = -h / 2 - 0.071 * s;
  },
  top: stalkTop,
  // One small knob sits under the screen.
  details(b: SetBuild) {
    b.knob(0, b.sy - b.sh / 2 - 0.042 * b.s, 0.016);
  },
  round: true,
};
