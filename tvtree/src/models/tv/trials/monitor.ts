import type { TvKind } from '../kind.ts';
import { boxBody, loopTop, type SetBuild } from '../parts.ts';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rackHandle } from './bits.ts';

/* ---------- monitor: a studio set with a hood and rack handles ---------- */
export const monitor: TvKind = {
  spec: { w: 0.46, h: 0.33, d: 0.32, r: 0.03, sw: 0.27, sh: 0.2, sx: 0, sy: 0.01 },
  body: boxBody,
  top: loopTop,
  details(b: SetBuild) {
    const s = b.s, w = b.w, t = 0.012 * s, reach = 0.07 * s, hw = b.sw + 0.07 * s, hh = b.sh + 0.07 * s;
    // The hood shades the screen on three sides.
    b.add('dark', new RoundedBoxGeometry(hw, t, reach, 2, t * 0.4), b.sx, b.sy + hh / 2, b.zf + reach / 2);
    for (const sg of [-1, 1]) b.add('dark', new RoundedBoxGeometry(t, hh, reach, 2, t * 0.4), b.sx + (sg * hw) / 2, b.sy, b.zf + reach / 2);
    for (const sg of [-1, 1]) rackHandle(b, sg * (w / 2 - 0.022 * s), 0, 0.17);
  },
};
