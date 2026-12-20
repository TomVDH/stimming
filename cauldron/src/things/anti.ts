// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Antimatter: a fizzing bead held in three thin loops of force.
// The loops tumble round it.
// It gives light and takes none, so every part is unlit.
import { BufferGeometry, Group, Material, Mesh, MeshBasicNodeMaterial, SphereGeometry, TorusGeometry } from 'three/webgpu';
import { Fn, float, vec3, sin, cos, atan, fract, floor, dot, mix, clamp, time, positionGeometry } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';

// smoothstep as in GLSL; the edges may run either way.
const ss = (a, b, x) => { const t = clamp(float(x).sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
// noise3 as in index.html: value noise, 0 to 1.
const hash13 = (p) => { const q = fract(p.mul(0.1031)); const r = q.add(dot(q, q.zyx.add(31.32))); return fract(r.x.add(r.y).mul(r.z)); };
const noise3 = Fn(([p]) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3));
  const h = (x, y, z) => hash13(i.add(vec3(x, y, z)));
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), f.x), mix(h(0, 1, 0), h(1, 1, 0), f.x), f.y),
    mix(mix(h(0, 0, 1), h(1, 0, 1), f.x), mix(h(0, 1, 1), h(1, 1, 1), f.x), f.y), f.z);
});
// rot2 as in index.html: turns (x, y) anticlockwise by a.
const rot = (x, y, a) => [x.mul(cos(a)).sub(y.mul(sin(a))), x.mul(sin(a)).add(y.mul(cos(a)))];

// The loops: radius, tube, axis, spin and tilt, as antiRing().
const RINGS = [
  { R: 0.035, r: 0.0018, ax: 0, spin: () => time.mul(2.3), tilt: () => sin(time.mul(0.9)).mul(0.4).add(1.1) },
  { R: 0.038, r: 0.0018, ax: 1, spin: () => time.mul(-1.7), tilt: () => sin(time.mul(0.7)).mul(0.3).add(1.2) },
  { R: 0.041, r: 0.0016, ax: 2, spin: () => time.mul(2.9), tilt: () => float(0.5) },
];

// The SDF turns the point into the loop's frame.
// The mesh takes the inverse turn.
function ringPos(ax: number, spin, tilt) {
  const p = positionGeometry;
  let x = p.x, y = p.y, z = p.z;
  [x, z] = rot(x, z, spin.negate());
  if (ax === 0) [y, z] = rot(y, z, tilt.negate());
  else if (ax === 1) [x, y] = rot(x, y, tilt.negate());
  else { [x, y] = rot(x, y, float(-0.7)); [y, z] = rot(y, z, tilt); }
  return vec3(x, y, z);
}

export const thing: ThingModule = {
  id: 'anti',
  build() {
    const root = new Group();
    const geos: BufferGeometry[] = [], mats: Material[] = [];

    // The bead: its skin boils and fizzes.
    const bg = new SphereGeometry(0.017, 48, 32);
    const bm = new MeshBasicNodeMaterial();
    const fz = noise3(positionGeometry.mul(120).add(vec3(0, time.mul(6), 0)));
    bm.positionNode = positionGeometry.add(positionGeometry.normalize().mul(fz.mul(0.0025)));
    // White-hot, violet where the skin fizzes, never still.
    bm.colorNode = mix(col3(lch(0.99, 0.03, 290)), col3(lch(0.7, 0.22, 300)), ss(0.3, 0.8, fz)).mul(sin(time.mul(47)).mul(0.6).add(2.2));
    root.add(new Mesh(bg, bm));
    geos.push(bg); mats.push(bm);

    // The loops: thin magenta light, pulses racing round them.
    for (const o of RINGS) {
      const g = new TorusGeometry(o.R, o.r, 8, 96);
      // Torus lies in xy; the SDF's torus lies in xz.
      g.rotateX(Math.PI / 2);
      const m = new MeshBasicNodeMaterial();
      m.positionNode = ringPos(o.ax, o.spin(), o.tilt());
      const pu = sin(atan(positionGeometry.z, positionGeometry.x).mul(3).sub(time.mul(12))).mul(0.5).add(0.5);
      m.colorNode = col3(lch(0.72, 0.2, 315)).mul(pu.mul(pu).mul(1.4).add(0.9));
      root.add(new Mesh(g, m));
      geos.push(g); mats.push(m);
    }

    return {
      root,
      // Antimatter does not cook.
      cook() {},
      animate(b, dt, w) {
        const charge = w.reduced ? 0 : b.charge ?? 0;
        root.rotation.y += dt * charge * 5;
        root.scale.setScalar(1 + charge * 0.16 * Math.sin(b.age * 13));
      },
      dispose() { geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); },
    };
  },
};
