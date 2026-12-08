import type { TvKind } from '../kind.ts';
import { stalkTop, type SetBuild } from '../parts.ts';
import { ExtrudeGeometry, Shape } from 'three';
import { holes } from './bits.ts';

/* ---------- arch: a tall set with a round arched top ---------- */
export const arch: TvKind = {
  spec: { w: 0.36, h: 0.48, d: 0.26, r: 0.04, sw: 0.24, sh: 0.18, sx: 0, sy: -0.05 },
  body(b: SetBuild) {
    const s = b.s, bev = 0.02 * s, w = b.w / 2 - bev, h = b.h / 2 - bev, d = b.d - 2 * bev;
    // A square base under a half circle, with soft edges.
    const p = new Shape().moveTo(-w, -h).lineTo(w, -h).lineTo(w, h - w).absarc(0, h - w, w, 0, Math.PI, false).lineTo(-w, -h);
    const g = new ExtrudeGeometry(p, { depth: d, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 32 });
    b.add('body', g.translate(0, 0, -d / 2));
  },
  top: stalkTop,
  details(b: SetBuild) {
    const s = b.s;
    holes(b, 0, 0.12 * s, 5, 3, 0.024);
    b.knob(-0.06 * s, -0.205 * s, 0.017);
    b.knob(0.06 * s, -0.205 * s, 0.017);
  },
};
