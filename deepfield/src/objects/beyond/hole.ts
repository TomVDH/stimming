// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 14, inside a black hole: our universe lies within a horizon.
// Black hole cosmology: a hole's inside can hold a whole universe (Pathria, 1972; Smolin, 1992).
// The hall goes dark; our ball freezes on the horizon and reddens, as infalling light does.
// Pull back: the hole is Star Chart's Gargantua, its shadow round the hall.
// K: starchart/render.js HOLE (trace, disc, stars, cloud layer) and HBAKE, in TSL.
// K: starchart/sun.js gargantua (the hole's values); render.js LUTS row 29 (the ramps).
// K: render.js grade (ACES, then the ramps); the trace sees the hole from far away.
import { Fn, Loop, If, Break, float, vec2, vec3, vec4, uniform, texture3D, positionWorld, cameraPosition, screenCoordinate, max, min, clamp, sqrt, cos, sin, dot, cross, exp, exp2, abs, fract, floor, ceil, atan, log, log2, length, normalize, mix, step, pow, fwidth, transpose } from 'three/tsl';
import { AdditiveBlending, BackSide, Data3DTexture, Group, LinearFilter, Matrix3, Mesh, MeshBasicNodeMaterial, RGFormat, RepeatWrapping, ClampToEdgeWrapping, SphereGeometry, Sprite, SpriteNodeMaterial, UnsignedByteType, Vector3 } from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';
import { Q, copyLook } from './copy.ts';

// The shadow's radius, in hall radii: the far stop frames the hole as Star Chart's full view.
const RSH = 1.7;
// Units below: one Schwarzschild radius. BCRIT: the shadow's edge, 3 root 3 over 2.
const BCRIT = 1.5 * Math.sqrt(3), RIN = 3, ROUT = 20, REXIT = 40, SKYD = 40, TAU = 2 * Math.PI;
// The swirl's cycle in s: the gas shears for one cycle, then a fresh copy fades in.
const KCYC = 12;
// The cloud layer's reach: radii CB0 to CB1, heights to CREACH times the layer's height.
const CB0 = 2.4, CB1 = 24, CREACH = 2.2;
// Gargantua: disc tilt, disc light, disc heat, star gain, cloud density, cloud light.
const G = { tilt: 0.1, light: 1.8, heat: 1.35, stars: 1.3, dens: 1.9, clight: 1.5 };
// Our ball reddens over FREEZE s, then holds, faint, on the horizon.
const FREEZE = 8;
// Deep Field's post exposure; the hole's colour passes back through its curve.
const EXPO = 1.1;
// Star Chart's real-light lift at its full view: 2 to the power 2.2 times realAt(2).
const LIFT = 2 ** (2.2 * 0.104);
// The cloud bake: longitude, log radius, height in the disc's frame.
const HB_W = 512, HB_H = 128, HB_D = 32;

// Pōwehi's ramps, which Gargantua shares: hot, then cool, as sRGB stops.
const HOT = [['000000', 0], ['0e0301', 0.1], ['3a0c02', 0.26], ['842806', 0.44], ['d0600e', 0.62], ['f8a030', 0.78], ['ffd88a', 0.9], ['fff6e0', 1]];
const COOL = [['000000', 0], ['0c0602', 0.12], ['36200a', 0.3], ['8a5a1c', 0.5], ['dca450', 0.68], ['fde2a4', 0.84], ['fffbf0', 1]];
const hex = (h: string) => vec3(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
const ramp = (stops, t) => {
  let c = hex(stops[0][0]);
  for (let i = 1; i < stops.length; i++) c = mix(c, hex(stops[i][0]), clamp(t.sub(stops[i - 1][1]).div(stops[i][1] - stops[i - 1][1]), 0, 1));
  return c;
};

const ss = (a, b, x) => { const t = clamp(float(x).sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
// render.js NOISE: h13, vn and fbm, on the hash alone.
const h13 = (p0) => {
  const p1 = fract(p0.mul(0.1031)), p = p1.add(dot(p1, p1.zyx.add(31.32)));
  return fract(p.x.add(p.y).mul(p.z));
};
const vn = (p) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3));
  const at = (x, y, z) => h13(i.add(vec3(x, y, z)));
  return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), f.x), mix(at(0, 1, 0), at(1, 1, 0), f.x), f.y),
    mix(mix(at(0, 0, 1), at(1, 0, 1), f.x), mix(at(0, 1, 1), at(1, 1, 1), f.x), f.y), f.z);
};
const fbm = (p0) => {
  let s = float(0), a = 0.5, p = p0;
  for (let i = 0; i < 4; i++) { s = s.add(vn(p).mul(a)); p = p.mul(2.03).add(7.1); a *= 0.5; }
  return s;
};
// The layer's height: thin inside, flaring outward, as a disc does.
const holeH = (r) => r.mul(0.06).add(0.3);
// Novikov and Thorne's heat, softened at the last stable orbit.
const heat = (r) => {
  const q = float(RIN).div(r);
  return pow(q, 0.75).mul(pow(max(float(1).sub(sqrt(q).mul(0.94)), 0), 0.25)).div(0.52);
};
// ACES as Star Chart's grade runs it, and the inverse of Deep Field's curve.
const toneAces = (x0) => {
  const x = x0.mul(0.4);
  return pow(clamp(x.mul(x.mul(2.51).add(0.03)).div(x.mul(x.mul(2.43).add(0.59)).add(0.14)), 0, 1), 1 / 1.4);
};
const acesInv = (y0) => {
  const y = min(y0, 0.985), a = y.mul(2.43).sub(2.51), b = y.mul(0.59).sub(0.03), c = y.mul(0.14);
  return b.negate().sub(sqrt(max(b.mul(b).sub(a.mul(c).mul(4)), 0))).div(a.mul(2));
};
const toLinear = (c) => mix(c.div(12.92), pow(c.add(0.055).div(1.055), vec3(2.4)), step(0.04045, c));

// render.js HBAKE: the cloud noise and its emboss, baked once on the CPU.
// K: render.js noiseVolume: a tiling value-noise cube, smoothed once, then stretched.
function noiseVolume(n: number) {
  const raw = new Float32Array(n * n * n);
  let seed = 1234567;
  for (let i = 0; i < raw.length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; raw[i] = seed / 4294967296; }
  const out = new Float32Array(n * n * n);
  const at = (x: number, y: number, z: number) => raw[((z + n) % n) * n * n + ((y + n) % n) * n + ((x + n) % n)];
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let sum = 0;
    for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) sum += at(x + a, y + b, z + c);
    // Star Chart keeps it in bytes; the same rounding keeps its values.
    out[z * n * n + y * n + x] = Math.max(0, Math.min(255, Math.round((sum / 27 - 0.5) * 3.2 * 255 + 127.5))) / 255;
  }
  return out;
}
function bakeClouds(tex: Data3DTexture, done: () => void) {
  const N = 64, tab = noiseVolume(N);
  const at = (x: number, y: number, z: number) => tab[(((z & 63) * N + (y & 63)) * N) + (x & 63)];
  const sn = (x: number, y: number, z: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    let fx = x - ix, fy = y - iy, fz = z - iz;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    const a = at(ix, iy, iz), b = at(ix + 1, iy, iz), c = at(ix, iy + 1, iz), d = at(ix + 1, iy + 1, iz);
    const e = at(ix, iy, iz + 1), f = at(ix + 1, iy, iz + 1), g = at(ix, iy + 1, iz + 1), h = at(ix + 1, iy + 1, iz + 1);
    const ab = a + (b - a) * fx, cd = c + (d - c) * fx, ef = e + (f - e) * fx, gh = g + (h - g) * fx;
    const l0 = ab + (cd - ab) * fy, l1 = ef + (gh - ef) * fy;
    return l0 + (l1 - l0) * fz;
  };
  // Five octaves, each turned, so no grid lines up.
  const fb5 = (x: number, y: number, z: number) => {
    let a = 0.5, s = 0;
    for (let i = 0; i < 5; i++) { s += a * sn(x, y, z); const nx = y * 2.03 + 1.7, ny = z * 2.03 + 1.7; z = x * 2.03 + 1.7; x = nx; y = ny; a *= 0.5; }
    return s / 0.96875;
  };
  // Long along the orbit, fine across it; two lookups break the lines of sameness.
  const cloudN = (c: number, s: number, lr: number, y: number) => {
    const a = fb5(c * 3.2, s * 3.2, lr * 7 + y * 0.9), b = fb5(c * 4.1 + y * 1.1, lr * 6 + 9.3, s * 4.1);
    return Math.min(1, Math.max(0, (0.5 * (a + b) - 0.5) * 2.2 + 0.5));
  };
  const data = tex.image.data as Uint8Array, cs = new Float32Array(HB_W), sn2 = new Float32Array(HB_W);
  for (let i = 0; i < HB_W; i++) { cs[i] = Math.cos((i + 0.5) / HB_W * TAU); sn2[i] = Math.sin((i + 0.5) / HB_W * TAU); }
  // The emboss reads 3 percent farther out; it packs as 0.5 plus twice the step.
  const ER = Math.log(1.03) / Math.log(CB1 / CB0) * HB_H;
  const row = new Float32Array(HB_W);
  const layer = (k: number) => {
    const zeta = (k + 0.5) / HB_D * 2 - 1;
    for (let j = 0; j < HB_H; j++) {
      const r = CB0 * Math.pow(CB1 / CB0, (j + 0.5) / HB_H), y = zeta * CREACH * (0.3 + 0.06 * r);
      const r2 = CB0 * Math.pow(CB1 / CB0, (j + 0.5 + ER) / HB_H);
      const lr = Math.log(r), lr2 = Math.log(r2);
      for (let i = 0; i < HB_W; i++) row[i] = cloudN(cs[i], sn2[i], lr, y);
      for (let i = 0; i < HB_W; i++) {
        const n = row[i], e = cloudN(cs[i], sn2[i], lr2, y) - n, o = ((k * HB_H + j) * HB_W + i) * 2;
        data[o] = Math.round(n * 255);
        data[o + 1] = Math.round(Math.min(1, Math.max(0, 0.5 + 2 * e)) * 255);
      }
    }
  };
  // One layer per idle slot, so the frame keeps its pace.
  const idle = (globalThis.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 30))) as (f: () => void) => void;
  let k = 0;
  const next = () => {
    layer(k++);
    if (k < HB_D) idle(next);
    else { tex.needsUpdate = true; done(); }
  };
  setTimeout(() => idle(next), 3000);
}

export function createHole({ R, S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis, Rsw = RSH * S;
  const U = {
    fade: uniform(0), t: uniform(0), px: uniform(0.001), t0: uniform(0),
    // View to hole frame; the camera's right, up and back; its distance to the hole's plane.
    toHole: uniform(new Matrix3()), cR: uniform(new Vector3()), cU: uniform(new Vector3()), cB: uniform(new Vector3()), cD: uniform(1),
    // 1 once the cloud bake has landed.
    vol: uniform(0),
    // Loop counts as uniforms: the shader compiler cannot unroll them.
    nTrace: uniform(300, 'int'), nSeg: uniform(24, 'int'),
  };
  // The hole's axes in the world: the disc tilts G.tilt toward the eye from edge on.
  const HX = rt.clone(), HY = u.clone().multiplyScalar(Math.cos(G.tilt)).addScaledVector(d, Math.sin(G.tilt)), HZ = u.clone().multiplyScalar(-Math.sin(G.tilt)).addScaledVector(d, Math.cos(G.tilt));
  const bake = new Data3DTexture(new Uint8Array(HB_W * HB_H * HB_D * 2), HB_W, HB_H, HB_D);
  bake.format = RGFormat;
  bake.type = UnsignedByteType;
  bake.wrapS = RepeatWrapping;
  bake.wrapT = bake.wrapR = ClampToEdgeWrapping;
  bake.minFilter = bake.magFilter = LinearFilter;
  bake.unpackAlignment = 1;
  // The empty volume uploads now, so the first compile binds a 3D texture.
  bake.needsUpdate = true;
  bakeClouds(bake, () => { U.vol.value = 1; });

  const hF = (v) => U.toHole.mul(v), vF = (q) => transpose(U.toHole).mul(q);
  const T = U.t;

  // Gas light where a ray crosses the disc: hot, cool, and the cover.
  const holeDisc = (p, v) => {
    const r = length(p.xz), phi = atan(p.z, p.x);
    // Kepler: the inner gas turns faster; streaks shear and reset unseen.
    const om = sqrt(float(0.5).div(r.mul(r).mul(r)));
    const ca = T.div(KCYC).add(log(r).mul(1.7)), fa = fract(ca), fb = fract(ca.add(0.5));
    const wa = float(1).sub(abs(fa.mul(2).sub(1)));
    const pa = phi.sub(om.mul(KCYC).mul(fa)).add(floor(ca).mul(2.3));
    const pb = phi.sub(om.mul(KCYC).mul(fb)).add(floor(ca.add(0.5)).mul(2.3)).add(1.7);
    const lr = log(r).mul(9);
    // Noise round a circle has no seam; fine across the radius, long along the orbit.
    const ta = fbm(vec3(cos(pa).mul(2.2), sin(pa).mul(2.2), lr));
    const tb = fbm(vec3(cos(pb).mul(2.2), sin(pb).mul(2.2), lr.add(5.3)));
    const dens = mix(0.4, 1.45, ss(0.3, 0.7, mix(tb, ta, wa)));
    const f = heat(r);
    const I = pow(f, 3.2).mul(dens);
    const a = ss(ROUT, ROUT - 5, r).mul(ss(RIN - 0.35, RIN + 0.25, r)).mul(clamp(dens.mul(0.55).add(0.5), 0, 0.97))
      .mul(mix(0.4, 1, ss(ROUT - 1, RIN + 4, r)));
    // The gas moves on circles; gravity and Doppler shift its light.
    const beta = sqrt(float(0.5).div(max(r.sub(1), 0.2)));
    const ph = vec3(p.z.negate(), 0, p.x).div(r);
    const g = sqrt(max(float(1).sub(float(1).div(r)), 0)).mul(sqrt(max(float(1).sub(beta.mul(beta)), 0))).div(beta.mul(dot(ph, v)).add(1));
    const L = I.mul(g.mul(g).mul(g).mul(g)).mul(G.light);
    // Hot, approaching gas takes the cool ramp: bluer and whiter.
    const blue = ss(0.7, 1.6, pow(f, 1.5).mul(g).mul(G.heat));
    return { c: vec2(L.mul(float(1).sub(blue)), L.mul(blue)), a };
  };

  // A cloud point: emission (hot, cool) per unit length, and extinction.
  const tex = (a, b, c) => texture3D(bake, vec3(a, b, c)).level(0);
  const holeCloud = (p, v) => {
    const e = vec2(0).toVar(), ext = float(0).toVar();
    const r = length(p.xz), R3 = length(p);
    If(r.greaterThanEqual(CB0).and(r.lessThanEqual(CB1)).and(R3.greaterThanEqual(1.05)), () => {
      const H = holeH(r), phi = atan(p.z, p.x);
      // The clouds shear at the Kepler rate and reset unseen, as the disc's streaks do.
      const om = sqrt(float(0.5).div(r.mul(r).mul(r)));
      const ca = T.div(KCYC).add(log(r).mul(1.7)), fa = fract(ca), fb = fract(ca.add(0.5)), wa = float(1).sub(abs(fa.mul(2).sub(1)));
      const pa = phi.sub(om.mul(KCYC).mul(fa)).add(floor(ca).mul(2.3));
      const pb = phi.sub(om.mul(KCYC).mul(fb)).add(floor(ca.add(0.5)).mul(2.3)).add(1.7);
      const LG = Math.log(CB1 / CB0);
      const rho = log(r.div(CB0)).div(LG), zeta = clamp(p.y.div(H.mul(CREACH)).mul(0.5).add(0.5), 0, 1);
      const nb = mix(tex(pb.div(TAU), rho, zeta).rg, tex(pa.div(TAU), rho, zeta).rg, wa);
      const n = vec2(nb.x, nb.y.sub(0.5).mul(0.5));
      // A puffy top; light diffuses through the cloud's skin.
      const top = H.mul(n.x.mul(1.3).add(0.45));
      const puff = ss(top, top.mul(0.35), abs(p.y));
      const env = ss(RIN - 0.5, RIN + 1, r).mul(ss(ROUT + 3, ROUT - 3, r));
      // Strata: thin sheets stacked over the height, wavering with the noise.
      const strata = pow(cos(p.y.div(H).mul(4).add(0.8).sub(n.x.mul(3))).mul(0.5).add(0.5), 2).mul(1.4).add(0.3);
      const dd = env.mul(puff).mul(strata).mul(n.x.mul(n.x).mul(1.8).add(0.2)).mul(G.dens).mul(U.vol);
      const f = heat(max(r, RIN));
      const beta = sqrt(float(0.5).div(max(r.sub(1), 0.5)));
      const ph = vec3(p.z.negate(), 0, p.x).div(max(r, 1e-3));
      const g = sqrt(max(float(1).sub(float(1).div(R3)), 0)).mul(sqrt(max(float(1).sub(beta.mul(beta)), 0))).div(beta.mul(dot(ph, v)).add(1));
      const blue = ss(0.7, 1.6, pow(f, 1.5).mul(g).mul(G.heat));
      // Faces toward the hole catch more of the inner disc's light.
      const lit0 = clamp(n.y.mul(4.5).add(0.45), 0.12, 2.2);
      // Depth: cloud between this point and the hole shades it.
      const rho2 = log(r.mul(0.9).div(CB0)).div(LG), rho3 = log(r.mul(0.8).div(CB0)).div(LG);
      const n2 = tex(pa.div(TAU), rho2, zeta).r, n3 = tex(pa.div(TAU), rho3, zeta).r;
      const shade = exp(ss(0.35, 0.8, n2).add(ss(0.35, 0.8, n3).mul(0.7)).mul(-1.6 * G.dens));
      // Tops catch the light; the gaps between strata sit darker.
      const tops = ss(0, top, abs(p.y)).mul(0.5).add(0.5);
      const lit = lit0.mul(shade.mul(0.75).add(0.25)).mul(tops).mul(strata.mul(0.3).add(0.6));
      // Translucent gas: it glows through its depth and dims what lies behind a little.
      const lum = pow(f, 2.2).mul(lit).mul(g.mul(g).mul(g)).mul(1.4 * G.light * G.clight);
      e.assign(vec2(lum.mul(float(1).sub(blue)), lum.mul(blue)).mul(dd));
      ext.assign(dd.mul(0.75));
    });
    return { e, ext };
  };

  // The clouds along one step of the ray, from ta to tb, on one grid 0.15 apart.
  const HS = 0.15;
  const holeCloudSeg = (x0, x1, v0, v1, ta, tb, segL, s0, acc) => {
    // Values the branches share are set first, so each branch reads them set.
    const ra = length(mix(x0, x1, ta).xz).toVar(), rb = length(mix(x0, x1, tb).xz).toVar();
    // The layer is tallest at the step's outer end: clip to that.
    const hm = holeH(max(ra, rb)).mul(CREACH).toVar();
    const y0 = mix(x0.y, x1.y, ta).toVar(), y1 = mix(x0.y, x1.y, tb).toVar(), dy = y1.sub(y0).toVar();
    const lo = float(0).toVar(), hi = float(1).toVar();
    If(abs(dy).greaterThan(1e-5), () => {
      const ua = hm.negate().sub(y0).div(dy), ub = hm.sub(y0).div(dy);
      lo.assign(max(min(ua, ub), 0));
      hi.assign(min(max(ua, ub), 1));
    });
    const ok = max(ra, rb).greaterThanEqual(CB0 - 1).and(min(ra, rb).lessThanEqual(CB1 + 1))
      .and(min(y0, y1).lessThanEqual(hm)).and(max(y0, y1).greaterThanEqual(hm.negate())).and(hi.greaterThan(lo));
    If(ok, () => {
      const sa = s0.add(mix(ta, tb, lo).mul(segL)), sb = s0.add(mix(ta, tb, hi).mul(segL));
      const m = ceil(sa.div(HS).sub(0.5));
      Loop({ start: 0, end: U.nSeg, type: 'int' }, ({ i }) => {
        const sm = m.add(float(i)).add(0.5).mul(HS);
        If(sm.greaterThanEqual(sb), () => { Break(); });
        const t = sm.sub(s0).div(segL);
        const { e, ext } = holeCloud(mix(x0, x1, t), normalize(mix(v0, v1, t)));
        acc.hot.addAssign(acc.tr.mul(e.x).mul(HS));
        acc.cool.addAssign(acc.tr.mul(e.y).mul(HS));
        acc.tr.mulAssign(exp(ext.mul(-HS)));
        If(acc.tr.lessThan(0.01), () => { Break(); });
      });
    });
  };

  // Point stars on a far plane, in two scales that cross-fade with the zoom.
  // fw: one pixel's footprint there, so a lensed star spreads and keeps its flux.
  const holeStars = (s, fw, px) => {
    const lev = log2(px.mul(40)).mul(0.5), k0 = floor(lev), wt = fract(lev);
    const s0 = px.mul(0.7), sw = max(s0, fw.mul(0.55)), k = s0.mul(s0).div(sw.mul(sw));
    let acc = vec2(0);
    for (let l = 0; l < 2; l++) {
      const kl = k0.add(l), cell = exp2(kl.mul(2)), fade = l === 0 ? float(1).sub(wt) : wt;
      const c0 = floor(s.div(cell).sub(0.5));
      for (let i = 0; i < 4; i++) {
        const cc = c0.add(vec2(i & 1, i >> 1));
        const keep = step(h13(vec3(cc, kl)), 0.3);
        const sp = cc.add(vec2(h13(vec3(cc, kl.add(17))), h13(vec3(cc, kl.add(31))))).mul(cell);
        // Most stars are faint; a few are bright.
        const br = pow(h13(vec3(cc, kl.add(53))), 4).mul(0.25).add(0.03).add(pow(h13(vec3(cc, kl.add(71))), 40).mul(2.5));
        const dv = s.sub(sp);
        const e = br.mul(fade).mul(k).mul(exp(dot(dv, dv).negate().div(sw.mul(sw).mul(2)))).mul(keep);
        acc = acc.add(vec2(e, e.mul(h13(vec3(cc, kl.add(89))))));
      }
    }
    return acc;
  };

  // The hole: a sphere round the eye. Each pixel traces one ray backward, as a far observer.
  const hm = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthTest: false, depthWrite: false });
  hm.colorNode = Fn(() => {
    // The pixel's point on the hole's plane, in shadow radii, as Star Chart's P over R.
    const rd = normalize(positionWorld.sub(cameraPosition));
    const hit = cameraPosition.add(rd.mul(U.cD.div(max(dot(rd, U.cB.negate()), 1e-4))));
    const b2 = vec2(dot(hit, U.cR), dot(hit, U.cU)).div(Rsw).mul(BCRIT);
    const b = length(b2);
    const v = hF(vec3(0, 0, -1)).toVar();
    // Inside the exit sphere the ray starts on it; outside it passes straight by.
    const zx = sqrt(max(float(REXIT * REXIT).sub(b.mul(b)), 0)), inner = step(b, REXIT);
    const x = hF(vec3(b2, zx)).toVar();
    // The bend from far away up to the start: the weak-field term.
    const pp = x.sub(v.mul(dot(x, v)));
    const a0 = dot(normalize(x), v).add(1).div(max(b, 1e-3));
    v.assign(normalize(v.mul(cos(a0)).sub(normalize(pp.add(1e-6)).mul(sin(a0)))));
    const acc = { hot: float(0).toVar(), cool: float(0).toVar(), tr: float(1).toVar() };
    const gone = float(0).toVar();
    // The path length from the plane in front of the exit sphere: the cloud grid.
    // A still offset per pixel, up to one sample apart: the slices break into fine grain.
    const sPath = float(REXIT).sub(zx).mul(inner).add(fract(h13(vec3(screenCoordinate.xy, 7))).mul(HS)).toVar();
    If(b.lessThan(REXIT), () => {
      const hv = cross(x, v), h2 = dot(hv, hv).toVar();
      const ip5 = (q) => { const r2 = dot(q, q); return float(1).div(r2.mul(r2).mul(sqrt(r2))); };
      const pull = (q) => q.mul(ip5(q)).mul(h2.mul(-1.5));
      Loop({ start: 0, end: U.nTrace, type: 'int' }, () => {
        const r = length(x);
        If(r.lessThan(1), () => { gone.assign(1); Break(); });
        If(r.greaterThan(REXIT).and(dot(x, v).greaterThan(0)), () => { Break(); });
        // Small steps near the photon sphere; long ones far out.
        const dt = clamp(r.mul(r).mul(0.045), 0.025, min(r.mul(0.3), 2.4)).toVar();
        const x0 = vec3(x).toVar(), v0 = vec3(v).toVar();
        // RK4 on x'' = -1.5 h^2 x / r^5.
        const k1 = v0, a1 = pull(x0);
        const xb = x0.add(k1.mul(dt.mul(0.5))), k2 = v0.add(a1.mul(dt.mul(0.5))), a2 = pull(xb);
        const xc = x0.add(k2.mul(dt.mul(0.5))), k3 = v0.add(a2.mul(dt.mul(0.5))), a3 = pull(xc);
        const xd = x0.add(k3.mul(dt)), k4 = v0.add(a3.mul(dt)), a4 = pull(xd);
        x.assign(x0.add(k1.add(k2.mul(2)).add(k3.mul(2)).add(k4).mul(dt.div(6))));
        v.assign(v0.add(a1.add(a2.mul(2)).add(a3.mul(2)).add(a4).mul(dt.div(6))));
        // The cloud layer: the part of this step in front of the disc's plane comes first.
        const cross0 = x0.y.mul(x.y).lessThan(0);
        const tc = float(1).toVar();
        If(cross0, () => { tc.assign(x0.y.div(x0.y.sub(x.y))); });
        const segL = dt.mul(length(mix(v0, v, 0.5))).toVar();
        holeCloudSeg(x0, x, v0, v, float(0), tc, segL, sPath, acc);
        If(acc.tr.lessThan(0.01), () => { Break(); });
        // Each crossing of the disc adds light; many crossings make the photon ring.
        If(cross0, () => {
          const p = mix(x0, x, tc), rp = length(p.xz);
          If(rp.greaterThan(RIN - 0.4).and(rp.lessThan(ROUT)), () => {
            const { c, a: a00 } = holeDisc(p, normalize(mix(v0, v, tc)));
            // Within the cloud layer the plane is thinner, so the two never fight.
            const a = a00.mul(mix(1, 0.55, U.vol));
            acc.hot.addAssign(acc.tr.mul(c.x).mul(a));
            acc.cool.addAssign(acc.tr.mul(c.y).mul(a));
            acc.tr.mulAssign(float(1).sub(a));
          });
        });
        If(acc.tr.lessThan(0.01), () => { Break(); });
        // The cloud layer behind the disc's plane.
        If(tc.lessThan(1), () => { holeCloudSeg(x0, x, v0, v, tc, float(1), segL, sPath, acc); });
        If(acc.tr.lessThan(0.01), () => { Break(); });
        sPath.addAssign(segL);
      });
    });
    // Past the exit sphere: the weak-field rest of the bend.
    const vn2 = normalize(v);
    const bb = length(cross(x, vn2));
    const al = float(1).sub(dot(normalize(x), vn2)).div(max(bb, 1e-3));
    const perp = x.sub(vn2.mul(dot(x, vn2)));
    const dir = vF(normalize(vn2.mul(cos(al)).sub(normalize(perp.add(1e-6)).mul(sin(al)))));
    // The far plane: the lens equation, then a stereographic map for rays bent far round.
    const s = b2.add(dir.xy.mul(SKYD * 2).div(max(float(1).sub(dir.z), 1e-3)));
    const skyPx = U.px.mul(U.cD).div(Rsw).mul(BCRIT);
    const st = holeStars(s, length(fwidth(s)), skyPx).mul(G.stars).mul(acc.tr).mul(float(1).sub(gone));
    // render.js grade: ACES on the light, then the hot and cool ramps by their shares.
    const I = acc.hot.add(acc.cool).mul(LIFT);
    const t = toneAces(I);
    const fr = acc.cool.div(max(I, 1e-5));
    const graded = mix(ramp(HOT, t), ramp(COOL, t), fr);
    // The bent starlight, cool or warm, on top of the grade.
    const warm = clamp(st.y.div(max(st.x, 1e-6)), 0, 1);
    const col = clamp(graded.add(mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.8, 0.62), warm).mul(st.x)), 0, 1);
    // Back through Deep Field's curve, so the post shows Star Chart's colour.
    const lin = toLinear(col);
    return vec4(vec3(acesInv(lin.x), acesInv(lin.y), acesInv(lin.z)).div(EXPO), U.fade);
  })();
  const hole = new Mesh(new SphereGeometry(100 * S, 32, 16), hm);
  hole.frustumCulled = false;
  hole.renderOrder = 5;

  // Our ball, frozen on the horizon: it reddens and dims, and never quite goes.
  const gm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  gm.scaleNode = float(2 * Q * R);
  gm.colorNode = Fn(() => {
    const { light } = copyLook(noise, float(0), vec3(0));
    const age = U.t.sub(U.t0), red = ss(0, FREEZE, age);
    const lum = dot(light, vec3(0.3, 0.5, 0.2));
    const col = mix(light, vec3(1.0, 0.22, 0.05).mul(lum).mul(1.6), red).mul(mix(float(1), float(0.3), ss(0, FREEZE * 1.5, age)));
    return vec4(col.mul(U.fade), 1);
  })();
  const ghost = new Sprite(gm);
  ghost.renderOrder = 6;

  const group = new Group();
  group.add(hole, ghost);
  const m = new Matrix3(), cR = new Vector3(), cU = new Vector3(), cB = new Vector3();
  // The camera's axes give the view frame; the hole's frame stays fixed in the world.
  const frame = (cam) => {
    cam.updateMatrixWorld();
    cam.matrixWorld.extractBasis(cR, cU, cB);
    cR.normalize(); cU.normalize(); cB.normalize();
    U.cR.value.copy(cR); U.cU.value.copy(cU); U.cB.value.copy(cB);
    U.cD.value = cam.position.dot(cB);
    m.set(HX.dot(cR), HX.dot(cU), HX.dot(cB), HY.dot(cR), HY.dot(cU), HY.dot(cB), HZ.dot(cR), HZ.dot(cU), HZ.dot(cB));
    U.toHole.value.copy(m);
  };
  const enter = (t: number) => { U.t0.value = t; };
  // The hole hides the hall; only our frozen ball shows inside.
  return { id: 'hole', group, U, frame, enter, hideMirror: true };
}
