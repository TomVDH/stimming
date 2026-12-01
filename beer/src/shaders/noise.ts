// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Hashes and noise, the same maths as NOISE in beer/room.js.
import { Fn, If, float, vec2, vec3, vec4, fract, floor, sin, dot, mix, sqrt, pow, max, select } from 'three/tsl';

// A NaN pixel would spread through the bloom as a black block.
export const safe = Fn(([c]) => select(c.x.notEqual(c.x).or(c.y.notEqual(c.y)).or(c.z.notEqual(c.z)), vec3(0), c));
export const hash11 = Fn(([n]) => fract(sin(n.mul(127.1)).mul(43758.5453)));
export const hash = Fn(([p]) => {
  const q = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar();
  q.addAssign(dot(q, vec3(q.y, q.z, q.x).add(33.33)));
  return fract(q.x.add(q.y).mul(q.z));
});
export const hash2 = Fn(([p]) => {
  const q = fract(vec3(p.x, p.y, p.x).mul(vec3(0.1031, 0.103, 0.0973))).toVar();
  q.addAssign(dot(q, vec3(q.y, q.z, q.x).add(33.33)));
  return fract(vec2(q.x, q.x).add(vec2(q.y, q.z)).mul(vec2(q.z, q.y)));
});
export const noise = Fn(([p]) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(vec2(3).sub(f0.mul(2)));
  return mix(mix(hash(i), hash(i.add(vec2(1, 0))), f.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), f.x), f.y);
});
export const hgPhase = Fn(([c, g]) => {
  const g2 = g.mul(g);
  return float(1).sub(g2).div(pow(max(float(1).add(g2).sub(g.mul(2).mul(c)), 1e-4), 1.5)).mul(0.0795775);
});
export const fbm = Fn(([p0]) => {
  const p = vec2(p0).toVar(), s = float(0).toVar(), a = float(0.5).toVar();
  for (let i = 0; i < 4; i++) { s.addAssign(a.mul(noise(p))); p.assign(p.mul(2.03).add(7.1)); a.mulAssign(0.5); }
  return s.div(0.9375);
});
// Cell noise: the two nearest distances, and the offset to the nearest site.
export const voro = Fn(([x]) => {
  const n = floor(x), f = fract(x);
  const F1 = float(8).toVar(), F2 = float(8).toVar(), v1 = vec2(0).toVar();
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const g = vec2(i, j), r = g.add(hash2(n.add(g)).mul(0.86)).add(0.07).sub(f);
    const d = dot(r, r);
    If(d.lessThan(F1), () => { F2.assign(F1); F1.assign(d); v1.assign(r); }).ElseIf(d.lessThan(F2), () => { F2.assign(d); });
  }
  return vec4(sqrt(F1), sqrt(F2), v1);
});
// 3D value noise for the head's volume.
export const h3 = Fn(([p0]) => {
  const p = fract(p0.mul(0.3183099).add(0.1)).mul(17).toVar();
  return fract(p.x.mul(p.y).mul(p.z).mul(p.x.add(p.y).add(p.z)));
});
export const vn = Fn(([x]) => {
  const i = floor(x), f0 = fract(x), f = f0.mul(f0).mul(vec3(3).sub(f0.mul(2)));
  const c = (a, b, c2) => h3(i.add(vec3(a, b, c2)));
  return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), f.x), mix(c(0, 1, 0), c(1, 1, 0), f.x), f.y),
    mix(mix(c(0, 0, 1), c(1, 0, 1), f.x), mix(c(0, 1, 1), c(1, 1, 1), f.x), f.y), f.z);
});
