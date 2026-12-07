import type { TvKind } from '../kind.ts';
import { handleTop, type SetBuild } from '../parts.ts';
import { BoxGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buttons, holes } from './bits.ts';

/* ---------- deck: a set on top of a tape deck ---------- */
// The spec height covers both; the set sits above the deck.
export const deck: TvKind = {
  spec: { w: 0.46, h: 0.43, d: 0.27, r: 0.05, sw: 0.27, sh: 0.2, sx: -0.05, sy: 0.04 },
  body(b: SetBuild) {
    const s = b.s, w = b.w, h = b.h, d = b.d, dh = 0.075 * s, gap = 0.006 * s;
    b.add('body', new RoundedBoxGeometry(w * 0.92, h - dh - gap, d, 5, b.K.r * s), 0, (dh + gap) / 2, 0);
    b.add('dark', new RoundedBoxGeometry(w, dh, d * 1.06, 3, 0.012 * s), 0, -h / 2 + dh / 2, 0.012 * s);
  },
  top: handleTop,
  details(b: SetBuild) {
    const s = b.s, h = b.h, dz = b.d * 0.53 + 0.012 * s;
    holes(b, 0.14 * s, 0.05 * s, 2, 5, 0.022);
    // The tape slot and the deck keys sit on the deck's own face.
    b.add('metal', new BoxGeometry(0.17 * s, 0.014 * s, 0.006 * s), -0.06 * s, -h / 2 + 0.042 * s, dz);
    const z = b.zf;
    b.zf = dz;
    buttons(b, 0.12 * s, -h / 2 + 0.03 * s, 4, 0.026);
    b.zf = z;
  },
  stand: true,
};
