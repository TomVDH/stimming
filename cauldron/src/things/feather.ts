// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A raven feather, flat: a bowed shaft, bare quill at -x.
// A narrow front vane and a wide back vane, split in places.
// Down grows at the base; the barbs shine blue-violet at a slant.
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, Vector3 } from 'three/webgpu';
import { Fn, float, vec3, sin, abs, fract, floor, dot, mix, clamp, max, min, step, positionGeometry, normalView, positionView, uniform } from 'three/tsl';
import { lch, col3, tube } from './lib.ts';
import type { ThingModule } from './types.ts';

// CPU noise3 as in index.html: value noise, 0 to 1.
const fr = (x: number) => x - Math.floor(x);
function hash13c(x: number, y: number, z: number) {
  x = fr(x * 0.1031); y = fr(y * 0.1031); z = fr(z * 0.1031);
  const d = x * (z + 31.32) + y * (y + 31.32) + z * (x + 31.32);
  return fr((x + y + 2 * d) * (z + d));
}
function noise3c(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const h = (a: number, b: number, c: number) => hash13c(ix + a, iy + b, iz + c);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}
const ssc = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// The shaft bows along this curve in z.
const featherZc = (x: number) => 0.35 * (x + 0.035) * (x + 0.035) - 0.018;
// The vane's width profile along x, 0 at both ends.
// The back vane takes 0.062 of it, the front 0.027.
const featherSh = (x: number) => { const t = Math.min(Math.max((x + 0.17) / 0.37, 0), 1); return ssc(0, 0.12, t) * Math.sqrt(Math.max(1 - t ** 6, 0)); };

// The vane: one thin sheet, rows along x, columns across.
function vane(nu = 128, nv = 40) {
  const pos: number[] = [], idx: number[] = [], half = nv / 2;
  for (let i = 0; i <= nu; i++) {
    const x = -0.17 + 0.37 * i / nu, z0 = featherZc(x), sh = featherSh(x), t = (x + 0.17) / 0.37;
    // Wisps of down widen the vane at its base.
    const dn = 0.012 * Math.max(1 - t / 0.15, 0);
    const wb = 0.062 * sh + dn * noise3c(x * 160, 0, (z0 - 0.062 * sh) * 160);
    const wf = 0.027 * sh + dn * noise3c(x * 160, 0, (z0 + 0.027 * sh) * 160);
    for (let j = 0; j <= nv; j++) {
      const v = j < half ? -wb * (1 - j / half) : wf * (j - half) / half;
      // The vane cups a little; its edges curl down.
      pos.push(x, -1.8 * v * v, z0 + v);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// GPU noise3 as in index.html.
const ss = (a, b, x) => { const t = clamp(float(x).sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const hash13 = (p) => { const q = fract(p.mul(0.1031)); const r = q.add(dot(q, q.zyx.add(31.32))); return fract(r.x.add(r.y).mul(r.z)); };
const noise3 = Fn(([p]) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3));
  const h = (x, y, z) => hash13(i.add(vec3(x, y, z)));
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), f.x), mix(h(0, 1, 0), h(1, 1, 0), f.x), f.y),
    mix(mix(h(0, 0, 1), h(1, 0, 1), f.x), mix(h(0, 1, 1), h(1, 1, 1), f.x), f.y), f.z);
});

export const thing: ThingModule = {
  id: 'feather',
  build() {
    const p = positionGeometry;
    // v: the distance across from the shaft; back is v < 0.
    const v = p.z.sub(p.x.add(0.035).mul(p.x.add(0.035)).mul(0.35).sub(0.018));
    const tt = clamp(p.x.add(0.17).div(0.37), 0, 1);
    const t2 = tt.mul(tt), t6 = t2.mul(t2).mul(t2);
    const back = step(v, 0);
    const w = ss(0, 0.12, tt).mul(max(float(1).sub(t6), 0).sqrt()).mul(mix(float(0.027), float(0.062), back)).add(1e-6);
    const bb = p.x.sub(abs(v).mul(0.9));

    const vaneG = vane();
    const vaneM = new MeshPhysicalNodeMaterial({ roughness: 0.42, metalness: 0, side: DoubleSide, alphaTest: 0.5 });
    // Splits: the barbs part along three lines from the edge inward.
    const spB = max(min(bb.add(0.02).abs().sub(0.0012), bb.sub(0.07).abs().sub(0.001)), w.mul(0.45).sub(abs(v)));
    const spF = max(bb.sub(0.03).abs().sub(0.001), w.mul(0.4).sub(abs(v)));
    vaneM.opacityNode = step(0, mix(spF, spB, back));
    // The down at the base: soft dark grey.
    const dn = ss(0.15, 0.03, tt).mul(ss(w.mul(0.3), w, abs(v)));
    vaneM.colorNode = Fn(() => {
      // Near black, combed into fine barbs that lean to the tip.
      const st = sin(bb.mul(900)).mul(0.5).add(0.5);
      let c = col3(lch(0.08, 0.015, 270)).mul(st.mul(st).mul(0.45).add(0.75));
      // A blue-violet and green gloss in broad patches.
      const gl = ss(0.35, 0.8, noise3(p.mul(9)));
      c = mix(c, mix(col3(lch(0.15, 0.09, 285)), col3(lch(0.14, 0.06, 180)), noise3(p.mul(5))), gl.mul(0.4));
      return mix(c, col3(lch(0.3, 0.01, 270)), dn);
    })();
    const moisture = uniform(0);
    vaneM.roughnessNode = mix(mix(float(0.42), float(0.85), dn), float(0.12), moisture);
    // The barbs shine blue-violet at a slant.
    const ndv = abs(dot(normalView, positionView.normalize().negate()));
    const om = float(1).sub(ndv);
    vaneM.emissiveNode = mix(col3(lch(0.5, 0.16, 255)), col3(lch(0.45, 0.2, 305)), ndv).mul(om.mul(om).mul(0.35).mul(float(1).sub(dn)));

    // lib.tube winds its faces inward, so the tubes draw both sides.
    // The shaft: thick at the quill, fine at the tip.
    // It is dark grey, paler underneath.
    const shaftG = tube(t => new Vector3(-0.17 + 0.37 * t, 0, featherZc(-0.17 + 0.37 * t)), t => 0.0045 + (0.0012 - 0.0045) * t, 64, 10);
    const shaftM = new MeshPhysicalNodeMaterial({ roughness: 0.25, metalness: 0, side: DoubleSide });
    shaftM.colorNode = col3(lch(0.2, 0.01, 260)).mul(mix(float(1), float(1.6), step(p.y, 0)));
    // The bare quill: pale, translucent horn.
    const quillG = tube(t => new Vector3(-0.27 + 0.1 * t, 0, featherZc(-0.27 + 0.1 * t)), t => 0.0045 + 0.001 * t, 16, 12);
    const quillM = new MeshPhysicalNodeMaterial({ roughness: 0.3, metalness: 0, side: DoubleSide });
    quillM.colorNode = col3(lch(0.72, 0.03, 80));

    const root = new Group();
    root.add(new Mesh(vaneG, vaneM), new Mesh(shaftG, shaftM), new Mesh(quillG, quillM));
    const geos = [vaneG, shaftG, quillG], mats = [vaneM, shaftM, quillM];
    return {
      root,
      // The raven feather does not cook.
      cook() {},
      animate(b, dt, w) {
        const wet = Math.min(1, (b.dunk || 0) * 12 + b.age / 75);
        root.children[0].scale.z = 1 - wet * 0.24;
        root.rotation.x = w.reduced ? 0 : Math.sin(b.age * 3 + b.seed) * Math.min(0.5, Math.hypot(b.vx, b.vz));
        moisture.value = wet;
      },
      dispose() { geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); },
    };
  },
};
