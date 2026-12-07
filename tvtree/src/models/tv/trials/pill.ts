import type { TvKind } from '../kind.ts';
import { loopTop, type SetBuild } from '../parts.ts';
import { CapsuleGeometry } from 'three';

/* ---------- pill: a capsule lying on its side, its face cut flat ---------- */
export const pill: TvKind = {
  spec: { w: 0.46, h: 0.3, d: 0.26, r: 0.15, sw: 0.22, sh: 0.165, sx: -0.04, sy: 0 },
  body(b: SetBuild) {
    const R = b.h / 2, g = new CapsuleGeometry(R, b.w - b.h, 12, 40).rotateZ(Math.PI / 2).scale(1, 1, b.d / b.h);
    // The face is cut flat where the screen and knobs sit.
    const zf = (b.d / 2) * 0.62, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) > zf) p.setZ(i, zf);
    g.computeVertexNormals();
    b.add('body', g);
    b.zf = zf;
  },
  top: loopTop,
  details(b: SetBuild) {
    const s = b.s;
    b.knob(0.16 * s, 0.035 * s, 0.018);
    b.knob(0.16 * s, -0.035 * s, 0.018);
  },
};
