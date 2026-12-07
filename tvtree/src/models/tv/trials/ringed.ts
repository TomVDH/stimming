import type { TvKind } from '../kind.ts';
import { stalkTop, type SetBuild } from '../parts.ts';
import { SphereGeometry, TorusGeometry } from 'three';

/* ---------- ringed: a ball with a flat ring, like a planet ---------- */
export const ringed: TvKind = {
  spec: { w: 0.36, h: 0.36, d: 0.34, r: 0.18, sw: 0.22, sh: 0.165, sx: 0, sy: 0.02 },
  body(b: SetBuild) {
    const s = b.s, R = b.w / 2, g = new SphereGeometry(R, 44, 30), p = g.attributes.position;
    // The face is pressed flat so the screen sits proud.
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i) * (b.d / b.w); p.setZ(i, z > 0 ? z * 0.8 : z); }
    g.computeVertexNormals();
    b.add('body', g);
    b.zf = (b.d / 2) * 0.8 - 0.012 * s;
    // The ring dips in front, so it passes under the screen.
    const ring = new TorusGeometry(R * 1.45, 0.016 * s, 8, 72).scale(1, 1, 0.3).rotateX(Math.PI / 2 + 0.28);
    b.add('trim', ring, 0, -0.07 * s, 0);
  },
  top: stalkTop,
  round: true,
};
