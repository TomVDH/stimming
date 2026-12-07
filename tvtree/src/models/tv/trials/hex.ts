import type { TvKind } from '../kind.ts';
import { stalkTop, type SetBuild } from '../parts.ts';
import { CylinderGeometry } from 'three';

/* ---------- hex: a six-sided body with a chrome front frame ---------- */
export const hex: TvKind = {
  spec: { w: 0.46, h: 0.4, d: 0.26, r: 0.05, sw: 0.24, sh: 0.18, sx: 0, sy: 0.005 },
  body(b: SetBuild) {
    const s = b.s, R = b.w / 2, d = b.d;
    // Flat faces read as panels, so each side shades on its own.
    const g = new CylinderGeometry(R, R, d, 6).toNonIndexed().rotateY(Math.PI / 6).rotateX(Math.PI / 2).scale(1, b.h / (R * Math.sqrt(3)), 1);
    g.computeVertexNormals();
    b.add('body', g);
    const ring = new CylinderGeometry(R + 0.004 * s, R + 0.004 * s, 0.014 * s, 6, 1, true).rotateY(Math.PI / 6).rotateX(Math.PI / 2).scale(1, b.h / (R * Math.sqrt(3)), 1);
    b.add('metal', ring, 0, 0, d / 2 - 0.004 * s);
  },
  top: stalkTop,
  details(b: SetBuild) {
    b.knob(0, b.sy - b.sh / 2 - 0.04 * b.s, 0.016);
  },
};
