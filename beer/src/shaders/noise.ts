// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Hashes and noise, the same maths as NOISE in beer/room.js.
import { Fn, float, vec2, vec3, fract, floor, sin, dot, mix, sqrt, pow, max, select } from 'three/tsl';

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
