// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Dust bakes for the disk pass, each made once on first show.
// A bake is a 3D volume kept as a 2D atlas of layers.
// Both backends render to a 2D target; a 3D layer target is not sure on WebGPU.
// K: ../render.ts QBAKE.
import { h13 } from '../../../shared/star/noise.js';
import { noiseVolume, NOISE_N } from '../render.ts';

// The bakes' sizes: angle along x, radius along y, height in layers.
export const QB_W = 512, QB_H = 96, QB_D = 32;
// T Tauri's disk: x in R from x0 to x1; the height scale h and flare k.
export const YB = { x0: 1.2, x1: 6.0, h: 1.6, k: 0.11 };

export function makeBakes(THREE, TSL, renderer) {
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

  // One atlas bake: f(angle, fy, layer place) gives the texel's two channels.
  const bake = (f) => {
    const rt = new THREE.RenderTarget(QB_W, QB_H * QB_D, { depthBuffer: false });
    rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
    rt.texture.wrapS = THREE.RepeatWrapping;
    rt.texture.wrapT = THREE.ClampToEdgeWrapping;
    const lz = screenUV.y.mul(QB_D);
    const a = screenUV.x.mul(6.2831853), fy = fract(lz), layer = floor(lz).add(0.5).div(QB_D);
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
  const read = (tex, p) => {
    const zf = clamp(p.z.mul(QB_D).sub(0.5), 0, QB_D - 1).toVar();
    const k0 = floor(zf).toVar(), k1 = min(k0.add(1), QB_D - 1), t = zf.sub(k0);
    const y = clamp(p.y, 0.5 / QB_H, 1 - 0.5 / QB_H).toVar();
    const a = tex.sample(vec2(p.x, k0.add(y).div(QB_D))).rg;
    const b = tex.sample(vec2(p.x, k1.add(y).div(QB_D))).rg;
    return mix(a, b, t);
  };

  let eps = null, yso = null;
  return {
    node,
    read,
    // Epsilon Aurigae: dust and a shade one step toward the hidden star.
    eps() {
      return eps ??= bake((a, fy, l) => {
        const rf = fy.mul(1.04).add(0.06), yu = l.mul(2).sub(1);
        return vec2(epsDust(rf, a, yu), epsDust(max(rf.sub(0.06), 0.05), a, yu.mul(0.85)));
      });
    },
    // T Tauri: dust and a shade one step toward the star.
    yso() {
      return yso ??= bake((a, fy, l) => {
        const x = fy.mul(YB.x1 - YB.x0).add(YB.x0), yu = l.mul(2).sub(1);
        return vec2(ysoDust(x, a, yu), ysoDust(max(x.sub(0.25), 1), a, yu.mul(0.9)));
      });
    },
  };
}
