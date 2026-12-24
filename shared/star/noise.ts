// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Star Chart's star noise in TSL: a hash, value noise, fbm and cell edges.
// K: starchart/render.js NOISE, line for line.
import { Fn, Loop, dot, float, floor, fract, max, min, mix, sqrt, vec3 } from 'three/tsl';
import type { Node } from 'three/webgpu';

export const h13 = Fn(([p0]: [Node<'vec3'>]) => {
  const p = fract(p0.mul(0.1031)).toVar();
  p.addAssign(dot(p, p.zyx.add(31.32)));
  return fract(p.x.add(p.y).mul(p.z));
}).setLayout({ name: 'starH13', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });

// Value noise on the hash, 0 to 1.
export const vn = Fn(([p]: [Node<'vec3'>]) => {
  const i = floor(p).toVar(), f0 = fract(p);
  const f = f0.mul(f0).mul(f0.mul(-2).add(3)).toVar();
  const c = (x: number, y: number, z: number) => h13(i.add(vec3(x, y, z)));
  const z0 = mix(mix(c(0, 0, 0), c(1, 0, 0), f.x), mix(c(0, 1, 0), c(1, 1, 0), f.x), f.y);
  const z1 = mix(mix(c(0, 0, 1), c(1, 0, 1), f.x), mix(c(0, 1, 1), c(1, 1, 1), f.x), f.y);
  return mix(z0, z1, f.z);
}).setLayout({ name: 'starVn', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });

// Four octaves, each 2.03 times finer and shifted.
export const fbm = Fn(([p0]: [Node<'vec3'>]) => {
  const p = vec3(p0).toVar(), s = float(0).toVar(), a = float(0.5).toVar();
  Loop(4, () => {
    s.addAssign(a.mul(vn(p)));
    p.assign(p.mul(2.03).add(7.1));
    a.mulAssign(0.5);
  });
  return s;
}).setLayout({ name: 'starFbm', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });

// Cell edges: 0 on the lanes between cells.
export const cells = Fn(([p]: [Node<'vec3'>]) => {
  const i = floor(p).toVar(), f = fract(p).toVar();
  const d1 = float(9).toVar(), d2 = float(9).toVar();
  Loop({ start: -1, end: 2, name: 'z' }, ({ z }) => {
    Loop({ start: -1, end: 2, name: 'y' }, ({ y }) => {
      Loop({ start: -1, end: 2, name: 'x' }, ({ x }) => {
        const g = vec3(float(x), float(y), float(z)).toVar();
        const o = vec3(h13(i.add(g)), h13(i.add(g).add(17.3)), h13(i.add(g).add(41.9)));
        const r = g.add(o).sub(f), d = dot(r, r).toVar();
        // The nearest two distances, without a branch.
        d2.assign(min(d2, max(d, d1)));
        d1.assign(min(d1, d));
      });
    });
  });
  return sqrt(d2).sub(sqrt(d1));
}).setLayout({ name: 'starCells', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });
