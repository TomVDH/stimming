// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A spoonful of sun: a boiling ball with two plasma loops.
// It gives light and takes none, so every part is unlit.
import { BufferGeometry, DoubleSide, Group, Material, Mesh, MeshBasicNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { Fn, float, vec2, vec3, sin, cos, atan, fract, floor, dot, mix, clamp, time, positionGeometry, normalGeometry } from 'three/tsl';
import { lch, col3, tube } from './lib.ts';
import type { ThingModule } from './types.ts';

// smoothstep as in GLSL; the edges may run either way.
const ss = (a, b, x) => { const t = clamp(float(x).sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
// noise3 and noise2 as in index.html: value noise, 0 to 1.
const hash13 = (p) => { const q = fract(p.mul(0.1031)); const r = q.add(dot(q, q.zyx.add(31.32))); return fract(r.x.add(r.y).mul(r.z)); };
const noise3 = Fn(([p]) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3));
  const h = (x, y, z) => hash13(i.add(vec3(x, y, z)));
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), f.x), mix(h(0, 1, 0), h(1, 1, 0), f.x), f.y),
    mix(mix(h(0, 0, 1), h(1, 0, 1), f.x), mix(h(0, 1, 1), h(1, 1, 1), f.x), f.y), f.z);
});
const hash12 = (p) => { const q = fract(vec3(p.x, p.y, p.x).mul(0.1031)); const r = q.add(dot(q, q.yzx.add(33.33))); return fract(r.x.add(r.y).mul(r.z)); };
const noise2 = Fn(([p]) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3));
  const h = (x, y) => hash12(i.add(vec2(x, y)));
  return mix(mix(h(0, 0), h(1, 0), f.x), mix(h(0, 1), h(1, 1), f.x), f.y);
});
// rot2 as in index.html: turns (x, y) anticlockwise by a.
const rot = (x, y, a) => [x.mul(cos(a)).sub(y.mul(sin(a))), x.mul(sin(a)).add(y.mul(cos(a)))];
// sunSpin: the sun turns slowly round y.
const spin = (p, k) => { const [x, z] = rot(p.x, p.z, time.mul(k)); return vec3(x, p.y, z); };

// One plasma loop: a half circle on the surface, as sunLoop().
function loopPath(c: Vector3, tilt: number, R: number) {
  const up = c.clone().normalize();
  const side = new Vector3().crossVectors(up, new Vector3(0, 1, 0.3)).normalize();
  const third = new Vector3().crossVectors(up, side);
  return (t: number) => {
    // The feet run past the half circle and sink into the ball.
    const th = -0.25 + t * (Math.PI + 0.5);
    const lx = R * Math.cos(th), ly = R * Math.sin(th);
    // The SDF tilts the loop's plane; the mesh takes the inverse tilt.
    return up.clone().multiplyScalar(0.046 + ly).addScaledVector(side, Math.cos(tilt) * lx).addScaledVector(third, -Math.sin(tilt) * lx);
  };
}

// The two sunspots: centre and size.
const SPOTS = [{ c: new Vector3(0.3, 0.6, 0.75).normalize(), sz: 0.17 }, { c: new Vector3(0.55, 0.45, 0.7).normalize(), sz: 0.1 }];

export const thing: ThingModule = {
  id: 'sun',
  build() {
    const root = new Group();
    const geos: BufferGeometry[] = [], mats: Material[] = [];

    // The ball: granules, bright cells split by darker lanes that boil slowly.
    const bg = new SphereGeometry(0.046, 64, 48);
    const bm = new MeshBasicNodeMaterial();
    const qv = spin(positionGeometry, 0.25);
    bm.positionNode = positionGeometry.add(positionGeometry.normalize().mul(noise3(qv.mul(90).add(vec3(0, time.mul(0.8), 0))).mul(0.0012)));
    bm.colorNode = Fn(() => {
      const q = spin(positionGeometry, 0.25), n = q.normalize();
      const g = noise3(q.mul(140).add(vec3(0, time.mul(0.8), 0)));
      const lane = ss(0.08, 0.22, g.sub(0.5).abs());
      let e = mix(col3(lch(0.55, 0.2, 38)).mul(0.45), col3(lch(0.9, 0.15, 80)).mul(1.05), mix(g, lane, 0.75));
      // Bright faculae in patches.
      e = e.mul(ss(0.62, 0.8, noise3(n.mul(6).add(2))).mul(0.4).add(1));
      // Each sunspot: a dark core and a ragged ring of streaks.
      for (const s of SPOTS) {
        const tt = new Vector3().crossVectors(s.c, new Vector3(0, 1, 0)).normalize(), bb = new Vector3().crossVectors(s.c, tt);
        const sd2 = n.sub(vec3(s.c.x, s.c.y, s.c.z)).length().div(s.sz);
        const an = atan(dot(n, vec3(bb.x, bb.y, bb.z)), dot(n, vec3(tt.x, tt.y, tt.z)));
        const fil = noise2(vec2(cos(an), sin(an)).mul(6)).mul(0.4).add(0.6);
        e = e.mul(mix(float(1), fil.mul(0.35), ss(1, 0.75, sd2)));
        e = e.mul(mix(float(1), float(0.15), ss(0.5, 0.35, sd2)));
      }
      return e;
    })();
    root.add(new Mesh(bg, bm));
    geos.push(bg); mats.push(bm);

    // The loops: thin red-orange plasma that flickers along its length.
    // lib.tube winds its faces inward, so the loops draw both sides.
    const lm = new MeshBasicNodeMaterial({ side: DoubleSide });
    const wob = sin(time.mul(3).add(positionGeometry.x.mul(300))).mul(0.0008);
    lm.positionNode = spin(positionGeometry.add(normalGeometry.mul(wob)), -0.25);
    lm.colorNode = col3(lch(0.72, 0.2, 38)).mul(1.4).mul(sin(time.mul(5).add(positionGeometry.length().mul(400))).mul(0.3).add(0.8));
    mats.push(lm);
    for (const [c, tilt, R] of [[new Vector3(0.8, 0.5, 0.3), 0.3, 0.011], [new Vector3(-0.5, -0.2, -0.85), -0.5, 0.008]] as const) {
      const g = tube(loopPath(c, tilt, R), () => 0.0022, 32, 8, false);
      root.add(new Mesh(g, lm));
      geos.push(g);
    }

    return {
      root,
      // The sun does not cook.
      cook() {},
      dispose() { geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); },
    };
  },
};
