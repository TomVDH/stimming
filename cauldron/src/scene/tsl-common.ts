// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Shared shader maths, the same as COMMON in index.html.
import { Fn, float, vec2, vec3, fract, floor, dot, mix } from 'three/tsl';

export const hash12 = Fn(([p]) => {
  const q = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar();
  q.addAssign(dot(q, vec3(q.y, q.z, q.x).add(33.33)));
  return fract(q.x.add(q.y).mul(q.z));
});
// Value noise, 0 to 1.
export const noise2 = Fn(([p]) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(vec2(3).sub(f0.mul(2)));
  return mix(mix(hash12(i), hash12(i.add(vec2(1, 0))), f.x), mix(hash12(i.add(vec2(0, 1))), hash12(i.add(vec2(1, 1))), f.x), f.y);
});
export const fbm2 = Fn(([p0]) => {
  const p = vec2(p0).toVar(), s = float(0).toVar();
  for (const a of [0.5, 0.25, 0.125, 0.0625]) { s.addAssign(noise2(p).mul(a)); p.assign(p.mul(2.03).add(vec2(7.3, 1.7))); }
  return s.div(0.9375);
});
