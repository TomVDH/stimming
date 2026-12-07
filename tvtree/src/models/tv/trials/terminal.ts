import type { TvKind } from '../kind.ts';
import { boxBody, tubeNeck, loopTop, type SetBuild } from '../parts.ts';
import { ExtrudeGeometry, Shape } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- terminal: a set with a sloped key ledge under the screen ---------- */
export const terminal: TvKind = {
  spec: { w: 0.4, h: 0.36, d: 0.3, r: 0.035, sw: 0.27, sh: 0.2, sx: 0, sy: 0.06 },
  body(b: SetBuild) { boxBody(b); tubeNeck(b); },
  top: loopTop,
  details(b: SetBuild) {
    const s = b.s, w = b.w * 0.94, y0 = -b.h / 2, run = 0.13 * s, rise = 0.055 * s, lip = 0.02 * s;
    // The ledge profile: depth across, height up; it extrudes along the width.
    const p = new Shape().moveTo(0, 0).lineTo(run, 0).lineTo(run, lip).lineTo(0, lip + rise).lineTo(0, 0);
    const ledge = new ExtrudeGeometry(p, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(-Math.PI / 2);
    b.add('bezel', ledge, 0, y0, b.zf - 0.004 * s);
    // Three rows of keys follow the slope.
    const tilt = Math.atan2(rise, run);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) {
      const f = (r + 0.7) / 3.4, kz = b.zf + run * (1 - f), ky = y0 + lip + rise * f + 0.004 * s;
      const key = new RoundedBoxGeometry(0.024 * s, 0.01 * s, 0.022 * s, 2, 0.003 * s).rotateX(tilt);
      b.add('trim', key, (c - 4.5) * 0.031 * s, ky, kz);
    }
  },
};
