import { CylinderGeometry } from 'three';
import { boxBody, handleTop, type SetBuild } from './parts.ts';
import type { TvKind } from './kind.ts';

/* ---------- portable: a carry handle and three buttons ---------- */
export const portable: TvKind = {
  spec: { w: 0.38, h: 0.31, d: 0.22, r: 0.06, sw: 0.27, sh: 0.2, sx: 0, sy: 0.025 },
  body: boxBody,
  top: handleTop,
  // Three round buttons sit under the screen.
  details(b: SetBuild) {
    const s = b.s;
    for (const x of [-0.06, 0, 0.06]) b.add('trim', new CylinderGeometry(0.012 * s, 0.012 * s, 0.016 * s, 14), x * s, b.sy - b.sh / 2 - 0.045 * s, b.zf + 0.004, Math.PI / 2);
  },
};
