// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Dust bakes for the disk pass, each made once on first show.
// A bake is a 3D volume kept as a 2D atlas of layers.
// Both backends render to a 2D target; a 3D layer target is not sure on WebGPU.
// K: ../render.ts QBAKE.
import { noiseVolume, NOISE_N } from '../render.ts';

// A bake's size: angle along x, radius along y, height in layers; half keeps signed values.
export interface BakeSpec { w: number; h: number; d: number; half?: boolean }
// The dust discs' bakes; the quasar band's, its clouds', the holes' cloud layer.
export const DISC: BakeSpec = { w: 512, h: 96, d: 32 };
export const BAND: BakeSpec = { w: 512, h: 96, d: 32 };
export const BLR: BakeSpec = { w: 512, h: 96, d: 48 };
export const HOLE: BakeSpec = { w: 512, h: 128, d: 32, half: true };
// The quasar's band and cloud layers: radii r0 to r1, half height y.
export const QB = { r0: 23.4, r1: 39.8, y: 5.25 }, QC = { r0: 8, r1: 28, y: 11 };
// The holes' cloud layer: radii CB0 to CB1, heights to CREACH times holeH.
export const CB0 = 2.4, CB1 = 24.0, CREACH = 2.2;
// T Tauri's disk: x in R from x0 to x1; the height scale h and flare k.
export const YB = { x0: 1.2, x1: 6.0, h: 1.6, k: 0.11 };

// h13: the shared hash; K, ../../../shared/star/noise.js. It loads with three.
export function makeBakes(THREE, TSL, renderer, h13) {
  const { Fn, Loop, abs, atan, clamp, cos, dot, exp, float, floor, fract, int, log, max, min, mix, pow, screenUV, sin, smoothstep, sqrt, texture, texture3D, vec2, vec3, vec4 } = TSL;
  const noise = new THREE.Data3DTexture(noiseVolume(NOISE_N), NOISE_N, NOISE_N, NOISE_N);
  noise.format = THREE.RedFormat;
  noise.type = THREE.UnsignedByteType;
  noise.minFilter = noise.magFilter = THREE.LinearFilter;
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
  noise.unpackAlignment = 1;
  noise.needsUpdate = true;

  // Smooth texture noise, as the GLSL hn.
  const hn = (p) => {
    const x = p.mul(2), i = floor(x), f = fract(x);
    const s = f.mul(f).mul(f.mul(-2).add(3));
    return texture3D(noise, i.add(s).add(0.5).div(NOISE_N)).r;
  };
  // Worley F1 over all 27 neighbour cells; fewer leave straight seams.
  const wor = Fn(([p]) => {
    const i = floor(p).toVar(), f = p.sub(i).toVar();
    const d = float(9).toVar();
    Loop({ start: int(0), end: int(27), type: 'int', condition: '<' }, ({ i: k }) => {
      const g = vec3(float(k.mod(3)).sub(1), float(k.div(3).mod(3)).sub(1), float(k.div(9)).sub(1)).toVar();
      const o = vec3(h13(i.add(g)), h13(i.add(g).add(17.3)), h13(i.add(g).add(41.9)));
      const e = g.add(o).sub(f);
      d.assign(min(d, dot(e, e)));
    });
    return sqrt(d);
  }).setLayout({ name: 'wor', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });

  // Epsilon Aurigae's disc: Keplerian shear pulls the billows into spiral chevrons.
  const epsDust = (rf, phi, yu) => {
    const pt = phi.add(rf.mul(2.4)).add(rf.mul(rf).mul(0.65));
    const rs = rf.mul(16).add(4);
    const q = vec3(cos(pt).mul(rs), yu.mul(2.2), sin(pt).mul(rs)).toVar();
    const w = wor(q.mul(0.52)).mul(0.72).add(hn(q.mul(1.15).add(4.3)).mul(0.28));
    const lanes = sin(rf.mul(26).add(hn(q.mul(0.4)).mul(1.4))).mul(0.26).add(0.74);
    const gap = float(1).sub(exp(pow(rf.sub(0.56).div(0.045), 2).negate()).mul(0.55));
    const feather = exp(yu.mul(yu).mul(-1.9)).add(exp(yu.mul(yu).mul(-0.55)).mul(0.45)).toVar();
    const taper = smoothstep(0.68, 1.04, rf);
    const fing = smoothstep(0.28, 0.84, sin(atan(q.z, q.x).mul(12).add(hn(q.mul(0.35)).mul(3.5))).mul(0.5).add(0.5));
    const fill = clamp(feather.mul(0.85).sub(taper.mul(0.72)), -0.4, 1);
    const billow = smoothstep(fill.mul(0.28).add(0.58), fill.mul(0.28).add(0.32), w);
    return clamp(billow.mul(lanes).mul(gap).mul(mix(float(1), fing, taper.mul(0.75))).mul(smoothstep(0.08, 0.22, rf)).mul(smoothstep(1.08, 0.72, rf)).mul(feather), 0, 1);
  };
  // T Tauri's ringed disk, after HL Tauri's ALMA picture.
  const ysoDust = (x, phi, yu) => {
    const pt = phi.add(log(x).mul(1.2)).toVar();
    const q = vec3(cos(pt).mul(x).mul(3), yu.mul(1.6), sin(pt).mul(x).mul(3)).toVar();
    // Clear gaps between cells close in the disk's middle plane.
    const feather = exp(yu.mul(yu).mul(-2.2)).toVar();
    const w = wor(q.mul(0.9)).mul(0.75).add(hn(q.mul(1.8).add(5.1)).mul(0.25));
    // Outward the dust breaks into trailing spiral fingers.
    const fing = smoothstep(0.35, 0.85, sin(pt.mul(14).add(hn(q.mul(0.3)).mul(4))).mul(0.5).add(0.5));
    const billow = smoothstep(feather.mul(0.3).add(0.6), feather.mul(0.3).add(0.36), w).mul(mix(float(1), fing, smoothstep(3.6, 5.2, x)));
    // Dust from an inner rim at 1.3 R; two gaps and two bright rings.
    const sig = smoothstep(1.2, 1.5, x).mul(exp(x.sub(1.3).div(-2.2))).mul(smoothstep(YB.x1, YB.x1 - 0.8, x))
      .mul(float(1).sub(exp(pow(x.sub(2.05).div(0.09), 2).negate()).mul(0.85)).sub(exp(pow(x.sub(2.9).div(0.13), 2).negate()).mul(0.7)))
      .mul(float(1).add(exp(pow(x.sub(2.45).div(0.15), 2).negate()).mul(0.35)).add(exp(pow(x.sub(3.4).div(0.2), 2).negate()).mul(0.25)));
    return clamp(sig.mul(billow).mul(feather), 0, 1);
  };

  // The holes' cloud noise: five turned octaves of smooth texture noise.
  const sn = (p) => { const i = floor(p), f = fract(p); return texture3D(noise, i.add(f.mul(f).mul(f.mul(-2).add(3))).add(0.5).div(NOISE_N)).r; };
  const fb5 = (p0) => {
    let p = p0, a = 0.5, s = float(0);
    for (let i = 0; i < 5; i++) { s = s.add(sn(p).mul(a)); p = p.yzx.mul(2.03).add(1.7); a *= 0.5; }
    return s.div(0.96875);
  };
  // Long along the orbit, fine across it; two lookups break the lines of sameness.
  const cloudN = Fn(([phi, r, y]) => {
    const lr = log(r);
    const a = fb5(vec3(cos(phi).mul(3.2), sin(phi).mul(3.2), lr.mul(7).add(y.mul(0.9))));
    const b = fb5(vec3(cos(phi).mul(4.1).add(y.mul(1.1)), lr.mul(6).add(9.3), sin(phi).mul(4.1)));
    return clamp(a.add(b).mul(0.5).sub(0.5).mul(2.2).add(0.5), 0, 1);
  }).setLayout({ name: 'cloudN', type: 'float', inputs: [{ name: 'phi', type: 'float' }, { name: 'r', type: 'float' }, { name: 'y', type: 'float' }] });
  // The quasar band's point before its turn: billows lean back as trailing chevrons.
  const bandQ = (r, phi, y) => {
    const ro = max(r.sub(30), 0);
    const pt = phi.add(r.sub(30).mul(0.3)).add(ro.mul(ro).mul(0.01));
    const rs = r.sub(30).mul(2.2).add(30).add(ro.mul(ro).mul(0.05));
    return vec3(cos(pt).mul(rs), y, sin(pt).mul(rs));
  };
  const torusDust = (q, fill) => {
    const w = wor(q.mul(0.45)).mul(0.75).add(hn(q.mul(0.9).add(5.1)).mul(0.25));
    return smoothstep(fill.mul(0.3).add(0.6), fill.mul(0.3).add(0.36), w);
  };
  // The broad-line clouds' point; the layer above and below take different billows.
  const blrQ = (r, phi, y) => {
    const pt = phi.add(r.sub(18).mul(0.2)), rs = r.sub(18).mul(1.6).add(18);
    return vec3(cos(pt).mul(rs), y.add(y.sign().mul(37)), sin(pt).mul(rs));
  };
  const blrDust = (q, env) => {
    const w = wor(q.mul(0.3)).mul(0.7).add(hn(q.mul(0.8).add(2.7)).mul(0.3));
    return smoothstep(0.56, 0.34, w.add(float(1).sub(env).mul(0.55))).mul(env);
  };

  // One atlas bake: f(angle, fy, layer place) gives the texel's two channels.
  const bake = (S: BakeSpec, f) => {
    const rt = new THREE.RenderTarget(S.w, S.h * S.d, { depthBuffer: false, type: S.half ? THREE.HalfFloatType : THREE.UnsignedByteType });
    rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
    rt.texture.wrapS = THREE.RepeatWrapping;
    rt.texture.wrapT = THREE.ClampToEdgeWrapping;
    const lz = screenUV.y.mul(S.d);
    const a = screenUV.x.mul(6.2831853), fy = fract(lz), layer = floor(lz).add(0.5).div(S.d);
    const m = new THREE.NodeMaterial();
    m.fragmentNode = vec4(f(a, fy, layer), 0, 1);
    const quad = new THREE.QuadMesh(m);
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(rt);
    quad.render(renderer);
    renderer.setRenderTarget(prev);
    m.dispose();
    return rt.texture;
  };
  // A bake's texture node: a blank texel until the bake is made.
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  blank.needsUpdate = true;
  const node = () => texture(blank);
  // A trilinear read: x wraps, y clamps in its layer, the layers blend.
  const read = (tex, S: BakeSpec, p) => {
    const zf = clamp(p.z.mul(S.d).sub(0.5), 0, S.d - 1).toVar();
    const k0 = floor(zf).toVar(), k1 = min(k0.add(1), S.d - 1), t = zf.sub(k0);
    const y = clamp(p.y, 0.5 / S.h, 1 - 0.5 / S.h).toVar();
    const a = tex.sample(vec2(p.x, k0.add(y).div(S.d))).rg;
    const b = tex.sample(vec2(p.x, k1.add(y).div(S.d))).rg;
    return mix(a, b, t);
  };

  let eps = null, yso = null, hole = null, band = null, blr = null;
  return {
    node,
    read,
    hn,
    // Epsilon Aurigae: dust and a shade one step toward the hidden star.
    eps() {
      return eps ??= bake(DISC, (a, fy, l) => {
        const rf = fy.mul(1.04).add(0.06), yu = l.mul(2).sub(1);
        return vec2(epsDust(rf, a, yu), epsDust(max(rf.sub(0.06), 0.05), a, yu.mul(0.85)));
      });
    },
    // The holes' cloud layer: the noise, and how much denser it is a step out.
    hole() {
      return hole ??= bake(HOLE, (a, fy, l) => {
        const r = pow(float(CB1 / CB0), fy).mul(CB0).toVar();
        const y = l.mul(2).sub(1).mul(CREACH).mul(r.mul(0.06).add(0.3)).toVar();
        const n = cloudN(a, r, y).toVar();
        return vec2(n, cloudN(a, r.mul(1.03), y).sub(n));
      });
    },
    // The quasar band: Worley billows, feathered, fanned into fingers outward.
    band() {
      return band ??= bake(BAND, (a, fy, l) => {
        const r = fy.mul(QB.r1 - QB.r0).add(QB.r0).toVar(), y = l.sub(0.5).mul(2 * QB.y).toVar();
        const RT = 30, ar = 6, ay = 1.5;
        const q = bandQ(r, a, y).toVar();
        const taper = smoothstep(RT, 39, r).toVar();
        const ayr = float(1).sub(taper.mul(0.65)).mul(ay);
        const feather = exp(y.mul(y).mul(-0.5).div(ayr.mul(ayr))).toVar();
        const fill = exp(pow(r.sub(RT).div(ar * 0.5), 2).negate()).mul(feather).sub(taper.mul(0.9));
        const edge = smoothstep(RT - ar * 1.1, RT - ar * 0.85, r).mul(smoothstep(39.8, 36, r));
        const fing = smoothstep(0.35, 0.85, sin(atan(q.z, q.x).mul(14).add(hn(q.mul(0.3)).mul(4))).mul(0.5).add(0.5));
        const dd = torusDust(q, fill).mul(mix(float(1), fing, taper)).mul(edge).mul(feather);
        const sh = smoothstep(0.55, 0.3, wor(bandQ(r.sub(0.9), a, y).mul(0.45)));
        return vec2(dd, sh);
      });
    },
    // The broad-line clouds: a layer above the disc and one below.
    blr() {
      return blr ??= bake(BLR, (a, fy, l) => {
        const r = fy.mul(QC.r1 - QC.r0).add(QC.r0).toVar(), y = l.sub(0.5).mul(2 * QC.y).toVar();
        const hc = r.mul(0.15).add(2.5);
        const env = smoothstep(8, 12, r).mul(smoothstep(28, 22, r)).mul(exp(pow(abs(y).sub(hc).div(2.4), 2).negate())).toVar();
        const cd = blrDust(blrQ(r, a, y), env);
        const k = float(1).sub(float(1.4).div(TSL.length(vec2(r, y)))).toVar();
        return vec2(cd, blrDust(blrQ(r.mul(k), a, y.mul(k)), env));
      });
    },
    // T Tauri: dust and a shade one step toward the star.
    yso() {
      return yso ??= bake(DISC, (a, fy, l) => {
        const x = fy.mul(YB.x1 - YB.x0).add(YB.x0), yu = l.mul(2).sub(1);
        return vec2(ysoDust(x, a, yu), ysoDust(max(x.sub(0.25), 1), a, yu.mul(0.9)));
      });
    },
  };
}
