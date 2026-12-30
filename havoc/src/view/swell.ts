// TSL form of the swell in swellmath.js: height and slope at a world point.
import { float, sin, cos, smoothstep, mix } from 'three/tsl';
import { SWELL, ENVELOPE, SETS, SET_EDGE, SET_FLOOR, SET_PEAK, WARP, SHORT } from './swellmath.ts';
import { uSimTime } from './simtime.ts';
import { knobs } from './knobs.ts';
import type { F } from './tsl.ts';

export function swellNode(x: F, z: F) {
  const s = knobs.swellScatter;
  let env: F = float(1);
  for (const g of ENVELOPE) env = env.add(sin(x.mul(g.kx).add(z.mul(g.kz)).sub(uSimTime.mul(g.w)).add(g.ph)).mul(g.amp));
  // Wave sets with calm patches between them; scatter blends them in.
  let sum: F = float(0);
  for (const g of SETS) sum = sum.add(sin(x.mul(g.kx).add(z.mul(g.kz)).sub(uSimTime.mul(g.w)).add(g.ph)).mul(g.amp));
  const sets = smoothstep(SET_EDGE[0], SET_EDGE[1], sum).mul(SET_PEAK - SET_FLOOR).add(SET_FLOOR);
  env = mix(env, sets, s);
  // A slow phase warp bends the crests; its slope bends the normals with them.
  let warp: F = float(0), wx: F = float(0), wz: F = float(0);
  for (const g of WARP) {
    const a = x.mul(g.kx).add(z.mul(g.kz)).add(g.ph);
    warp = warp.add(sin(a).mul(g.amp));
    wx = wx.add(cos(a).mul(g.amp * g.kx));
    wz = wz.add(cos(a).mul(g.amp * g.kz));
  }
  let h: F = float(0), gx: F = float(0), gz: F = float(0);
  for (const w of SWELL) {
    const th = x.mul(w.k * w.dx).add(z.mul(w.k * w.dz)).sub(uSimTime.mul(w.omega)).add(w.phase).add(warp.mul(s));
    // Height swings along the crest, so crests are short.
    const along = x.mul(w.dz).sub(z.mul(w.dx));
    const crest = float(1).sub(s.mul(SHORT.depth).mul(sin(along.mul(SHORT.k).add(w.phase * 3)).mul(0.5).add(0.5)));
    const amp = crest.mul(w.amp);
    h = h.add(sin(th).mul(amp));
    // The slope is the height's derivative along x and z; the slow crest swing is skipped.
    const c = cos(th).mul(amp);
    gx = gx.add(c.mul(wx.mul(s).add(w.k * w.dx)));
    gz = gz.add(c.mul(wz.mul(s).add(w.k * w.dz)));
  }
  // The slow envelope's own slope is small, so the slope skips it.
  const k = env.mul(knobs.swell);
  return { h: h.mul(k), gx: gx.mul(k), gz: gz.mul(k) };
}

// The swell grows in from the shallows and is full over deep water.
export const swellFade = (depth: F) => depth.smoothstep(0.4, 5);
