// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// One copy of our ball, as the hall draws it: foam inside, a mottled skin, a warm side.
// Thresholds that carry the hall on use this, so the hand-off shows no seam.
import { float, vec2, vec3, uv, texture3D, sqrt, max, clamp, cos, sin, dot } from 'three/tsl';
import { SKIN, FOAM, dipole, unit } from '../edge.ts';

// The quad's half width, in ball radii, as mirror.ts sets it.
export const Q = 1.1;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };

// vA: the copy's turn. vC: its cell, as the hall numbers it. sk: the skin's depth.
// Returns the copy's light, and its depth and foam for more light on top.
export function copyLook(noise, vA, vC, sk = float(SKIN)) {
  const q = uv().sub(0.5).mul(2 * Q), b2 = dot(q, q);
  const half = sqrt(max(float(1).sub(b2), 0)), halfI = sqrt(max(float(1).sub(sk).pow(2).sub(b2), 0));
  const shell = half.sub(halfI).div(sk);
  const c = cos(vA), s = sin(vA);
  const p = vec3(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c)), 0).mul(FOAM).add(vC.mul(0.371));
  const foam = sstep(0.36, 0.6, texture3D(noise, p).level(0).b);
  const mottle = texture3D(noise, vec3(q, 0.5).mul(1.6).add(vC.mul(0.53))).level(0).a.mul(0.6).add(0.7);
  const skin = dipole(unit(q), vec2(c, s), float(1)).mul(shell.mul(mottle).mul(0.018));
  const web = vec3(0.62, 0.58, 0.86).mul(half.mul(0.007).add(foam.mul(half).mul(0.025)));
  return { light: web.add(skin), half, foam };
}
