// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Star Chart on WebGPURenderer: the Sun's disk pass and the grade, in TSL.
// It runs on WebGPU, or on WebGL2 through the same TSL.
// K: ../render.ts SKY (the Sun's path), the bloom and FINAL's grade, look and film.
// Open it with ?tsl; ?gl or ?gpu picks the backend.
import type { Renderer, RenderFrame } from '../render.ts';
import { LUTS, LUT_W, lutPixels } from '../render.ts';
import { MAX_FLARES, MAX_STRANDS, NR, R, STRIDE } from '../sun.ts';
import { SKY_FEATURES, starOn } from '../render.ts';
import type { SkyCtx, SkyFeature } from './sky/feature.ts';
import { SKY_MAKERS } from './sky/index.ts';
import { startRenderer, type Backend } from '../../../shared/backend.js';
import { makeBakes } from './bakes.ts';
import { makeBloom } from './bloom.ts';
import { makeStrands } from './strands.ts';
import { makeVolume } from './volume.ts';

// The bloom threshold rises with the knee: K, ../render.ts.
const KNEE_LIFT = 0.12;

// The spots' three parts: the leader whole, the follower broken.
const PART = [1, 0.7, 0.45], ALONG = [0.045, -0.05, -0.075], ACROSS = [0, 0, 0.018];

export async function makeGpuRender(canvas: HTMLCanvasElement): Promise<Renderer & { backend: Backend; canvas: HTMLCanvasElement; setOptic(n: number): void }> {
  const THREE = await import('three/webgpu');
  const TSL = await import('three/tsl');
  // The noise imports three/tsl: it loads only on this path.
  const { cells, fbm, h13, vn } = await import('../../../shared/star/noise.js');
  const { Fn, If, Loop, abs, clamp, cos, cross, dot, exp, float, floor, fract, inverseSqrt, length, log, log2, max, min, mix, normalize, pow, screenCoordinate, screenUV, select, sign, sin, smoothstep, sqrt, texture, transpose, uniform, uniformArray, vec2, vec3, vec4 } = TSL;
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, { canvas, antialias: false, alpha: false });
  // The LUT bytes are display values: no conversion on the way out.
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);

  const lut = new THREE.DataTexture(lutPixels(), LUT_W, LUTS.length, THREE.RGBAFormat, THREE.UnsignedByteType);
  lut.minFilter = lut.magFilter = THREE.LinearFilter;
  lut.wrapS = lut.wrapT = THREE.ClampToEdgeWrapping;
  lut.generateMipmaps = false;
  lut.needsUpdate = true;

  const uView = uniform(new THREE.Vector4()), uToSun = uniform(new THREE.Matrix3()), uTime = uniform(0);
  const uDisk = uniform(new THREE.Vector4()), uDisk2 = uniform(new THREE.Vector4()), uTex = uniform(new THREE.Vector4());
  const uFar = uniform(0), uFull = uniform(0), uLens = uniform(0), uExpo = uniform(1), uRow = uniform(0), uDpr = uniform(1), uDip = uniform(1);
  // The volume: on this frame, and its pearl share.
  const uVolOn = uniform(0), uPearlF = uniform(0);
  // A black hole: its lensed stars come from the sky pass.
  const uHoleF = uniform(0);
  const uHotW = uniform(1), uCoolW = uniform(1), uHal = uniform(new THREE.Vector3());
  // The optic's ramp: three stops over black.
  const [uC1, uC2, uC3] = Array.from({ length: 3 }, () => uniform(new THREE.Vector3()));
  const [uFilm, uFx1, uFx2, uFx3, uFx4, uFx5] = Array.from({ length: 6 }, () => uniform(new THREE.Vector4()));
  // The region loops end at a uniform: D3D cannot unroll them.
  const uNR = uniform(NR, 'int');
  const uReg = uniformArray(Array.from({ length: NR }, () => new THREE.Vector4()), 'vec4');
  const uSpot = uniformArray(Array.from({ length: NR }, () => new THREE.Vector4()), 'vec4');
  // Base light every star has: off weight, dust, gravity darkening, eggs, the dimming, bubbles.
  const uOff = uniform(1), uDust = uniform(0), uGrav = uniform(new THREE.Vector4());
  const uEgg = uniformArray(Array.from({ length: 4 }, () => new THREE.Vector4()), 'vec4');
  const uDim = uniformArray(Array.from({ length: 2 }, () => new THREE.Vector4()), 'vec4');
  const uFl = uniformArray(Array.from({ length: MAX_FLARES }, () => new THREE.Vector4()), 'vec4');
  const uFlB = uniformArray(Array.from({ length: MAX_FLARES }, () => new THREE.Vector4()), 'vec4');
  const uNF = uniform(MAX_FLARES, 'int');
  const N = { vn, fbm, cells, h13 };
  const U = { uView, uToSun, uTime, uDisk, uDisk2, uTex, uFar, uFull, uLens, uReg, uSpot, uNR, uOff, uDust, uGrav };
  // The dust bakes, made on first show.
  const X = { bakes: makeBakes(THREE, TSL, renderer, h13) };
  // Each feature builds its uniforms once, on first use.
  const feats = new Map<string, SkyFeature>();
  const featOf = (id: string) => feats.get(id) ?? (SKY_MAKERS[id] ? feats.set(id, SKY_MAKERS[id](THREE, TSL, N, X)).get(id) : null);
  // Hooks run in SKY_FEATURES order, as the GLSL does.
  const hook = (fs: SkyFeature[], k: string, c: SkyCtx) => { for (const f of fs) f[k]?.(c); };

  // The disk pass: the Sun's hot light and its cool light; a filter's light in z.
  // Each optic builds its own shader: D3D chokes on one shader with every branch.
  const skyFor = (mode: number, fs: SkyFeature[]) => Fn(() => {
    const F = mode >= 2;
    // GL's quad UV starts at the bottom left.
    const P = uView.xy.add(vec2(screenUV.x, screenUV.y.oneMinus()).mul(2).sub(1).mul(uView.zw)).toVar();
    const hot = float(0).toVar(), cool = float(0).toVar(), shade = float(1).toVar();
    // The optic's light, where a filter is on.
    const opt = float(0).toVar();
    const tb = uTime.mul(0.02).toVar();
    const c: SkyCtx = { THREE, TSL, U, N, R, mode, P, r: null, hot, cool, shade, opt, tb };
    // A black hole draws the whole pass; a filter sees its gas's light.
    const wf = fs.find(f => f.whole);
    if (wf) {
      const o = wf.whole(c).toVar();
      return mode >= 2 ? vec4(o.x, o.y, o.x.add(o.y), 1) : o;
    }
    hook(fs, 'pre', c);
    const r = length(P).toVar();
    c.r = r;
    If(r.lessThan(R), () => {
      const mu = sqrt(max(float(1).sub(r.mul(r).div(R * R)), 0)).toVar();
      const n = vec3(P.div(R), mu).toVar();
      Object.assign(c, { mu, n });
      hook(fs, 'normal', c);
      const q = uToSun.mul(n).toVar();
      c.q = q;
      // Granules boil: bright cells, dark lanes.
      const g0 = q.mul(uTex.x).add(vec3(0, 0, tb.mul(7.5))).toVar();
      const g7 = g0.mul(0.7);
      const gq = g0.add(vec3(vn(g7), vn(g7.add(3.1)), vn(g7.add(6.3))).mul(0.45)).toVar();
      const gran = smoothstep(-0.05, 0.9, cells(gq)).mul(vn(gq.mul(2.3)).mul(0.3).add(0.7)).toVar();
      // Swirls: noise bent by noise. The bake's still fields run live here.
      const wq = q.mul(uTex.y.mul(1.6)).toVar();
      const sb = vec4(fbm(wq.add(5.1)), fbm(wq.add(9.3)), fbm(q.mul(5).add(3.1)), fbm(q.mul(3).add(8))).toVar();
      const warp = vec3(fbm(wq.add(tb.mul(0.8))), sb.x, sb.y);
      const turb = fbm(q.mul(uTex.y).add(warp.mul(1.7)).add(vec3(0, 0, tb.mul(1.2))));
      // The supergranule network, warped so it never reads as tiles.
      const q9 = q.mul(9);
      const w = q.mul(22).add(vec3(vn(q9), vn(q9.add(5.2)), vn(q9.add(9.7))).mul(0.8));
      const net = float(1).sub(smoothstep(0, 0.25, cells(w.add(tb.mul(0.5))))).toVar();
      const mot = fbm(q.mul(14).add(vec3(0, tb, 0)));
      // Filaments: dark lanes of cool plasma.
      const fil = float(1).sub(smoothstep(0, 0.035, abs(sb.z.sub(0.5)))).mul(smoothstep(0.45, 0.65, sb.w));
      // The filters see more filaments: the lane is wider and darker.
      const filD = !F ? null : float(1).sub(smoothstep(0, 0.06, abs(sb.z.sub(0.5)))).mul(smoothstep(0.38, 0.6, sb.w)).toVar();
      // The plage under each region: tight and wide; the field: + leader, - follower.
      const moss = float(0).toVar(), mossW = float(0).toVar(), field = float(0).toVar();
      // The pole in the view frame: Hale's law flips the field by hemisphere.
      const pole = mode === 6 ? transpose(uToSun).mul(vec3(0, 1, 0)).toVar() : null;
      const tex = float(1).add(uDisk.y.mul(gran.sub(0.6).mul(0.35).add(turb.sub(0.5).mul(1.6)).add(mot.sub(0.5).mul(0.5)).add(net.mul(uTex.z))))
        .sub(fil.mul(0.55).mul(min(uDisk2.y, 1))).toVar();
      c.tex = tex;
      hook(fs, 'tex', c);
      // From far away the detail melts into one glow.
      tex.assign(mix(tex, 1, uFar.mul(0.85)));
      const dark = pow(max(mu, 0.02), uTex.w);
      const bright = float(1).add(inverseSqrt(max(mu, 0.04)).sub(1).mul(0.6));
      hot.assign(uDisk.x.mul(max(tex, 0.08)).mul(mix(dark, bright, uDisk.z)));
      // An egg's sunspots: a dark umbra in a ragged penumbra.
      for (let k = 0; k < 2; k++) {
        const e = uEgg.element(k);
        const a = TSL.acos(clamp(dot(n, e.xyz), -1, 1));
        const sz = e.w.mul(0.6).add(0.4);
        const rag = vn(n.sub(e.xyz).mul(900).add(4));
        const pen = smoothstep(sz.mul(0.042).mul(rag.mul(0.4).add(0.8)), sz.mul(0.03), a);
        const umb = smoothstep(sz.mul(0.019), sz.mul(0.013), a);
        hot.mulAssign(select(e.w.greaterThan(0), float(1).sub(min(e.w, 1).mul(pen.mul(0.62).add(umb.mul(0.35)))), float(1)));
      }
      // An egg's white-light kernels: they burn through to white.
      for (let k = 2; k < 4; k++) {
        const e = uEgg.element(k);
        const a = TSL.acos(clamp(dot(n, e.xyz), -1, 1));
        hot.addAssign(max(e.w, 0).mul(uDisk.x).mul(exp(pow(a.div(0.0045), 2).negate()).mul(14).add(exp(a.div(-0.008)).mul(0.8))));
      }
      // Moss: bright plage under each region.
      Loop({ start: 0, end: uNR, type: 'int', condition: '<' }, ({ i }) => {
        const rg = uReg.element(i);
        const dd = float(2).sub(dot(n, rg.xyz).mul(2));
        hot.addAssign(uDisk2.z.mul(uDisk.x).mul(exp(dd.div(-0.006)).mul(rg.w)).mul(net.mul(1.2).add(0.4).add(gran.mul(0.6))));
        if (F) moss.addAssign(exp(dd.div(-0.008)).mul(rg.w));
        if (mode === 4) mossW.addAssign(exp(dd.div(-0.03)).mul(rg.w));
      });
      // Sunspots: a bipole along each region's axis, with faculae round it.
      Loop({ start: 0, end: uNR, type: 'int', condition: '<' }, ({ i }) => {
        const sp = uSpot.element(i), sz = sp.w;
        If(sz.greaterThan(0), () => {
          const rc = uReg.element(i).xyz, re = sp.xyz, rf = cross(rc, re), dc = n.sub(rc);
          hot.mulAssign(float(1).add(sz.mul(0.35).mul(float(1).sub(mu)).mul(exp(dot(dc, dc).div(-0.004)))));
          for (let j = 0; j < 3; j++) {
            const at = normalize(rc.add(re.mul(ALONG[j])).add(rf.mul(ACROSS[j])));
            const a = length(n.sub(at)).div(sz.mul(PART[j]));
            const rag = vn(n.sub(at).mul(900).add(float(i).mul(3).add(j)));
            const pen = float(1).sub(smoothstep(0.032, rag.mul(0.4).add(0.8).mul(0.045), a));
            const umb = float(1).sub(smoothstep(0.014, 0.02, a));
            shade.mulAssign(float(1).sub(pen.mul(0.62)).sub(umb.mul(0.33)));
            if (mode === 6) {
            const d2 = dot(n.sub(at), n.sub(at)).div(sz.mul(sz).mul(0.0036 * PART[j] * PART[j]));
            field.addAssign(exp(d2.negate()).mul(j === 0 ? 1 : -0.7).mul(sign(dot(rc, pole))));
            }
          }
        });
      });
      hook(fs, 'disk', c);
      // A fast spinner is hotter at its poles than at its equator.
      const gc = dot(q, uGrav.xyz);
      hot.mulAssign(mix(float(1).sub(uGrav.w), uGrav.w.mul(0.35).add(1), gc.mul(gc)));
      // The chromosphere glows red at the very edge.
      cool.addAssign(uDisk2.y.mul(0.5).mul(float(1).sub(smoothstep(0, 0.2, mu))));
      // Dust in front of the disk dims it in slow patches.
      hot.mulAssign(float(1).sub(uDust.mul(0.55).mul(smoothstep(0.4, 0.75, fbm(q.mul(4.2).add(vec3(5, 0, tb.mul(0.05))))))));
      // The Great Dimming: a cool patch spreads over the south, then dust veils it.
      If(uDim.element(0).w.add(uDim.element(1).x).greaterThan(0), () => {
        const d0 = uDim.element(0), d1 = uDim.element(1);
        const s = dot(n, d0.xyz);
        const rag = fbm(q.mul(2.8).add(2)).sub(0.5);
        hot.mulAssign(float(1).sub(d1.x.mul(0.4).mul(smoothstep(-0.1, 0.6, s.add(rag.mul(0.5))))));
        const veil = smoothstep(-0.25, 0.45, s.add(rag.mul(0.7))).mul(fbm(q.mul(6.3).add(6)).mul(0.5).add(0.75));
        hot.mulAssign(float(1).sub(d0.w.mul(0.85).mul(veil)).mul(float(1).sub(d0.w.mul(0.15))));
        cool.addAssign(d0.w.mul(0.08).mul(veil).mul(uDisk2.y));
      });
      // The filters' disks.
      if (mode === 2) {
        // H-alpha: the chromosphere; filaments dark, plage bright, little limb darkening.
        opt.assign(float(0.62).add(turb.sub(0.5).mul(0.35)).add(net.mul(0.45)).mul(pow(mu, 0.2)).add(moss.mul(1.8)).sub(filD.mul(0.85)).mul(mix(1, shade, 0.85)));
      } else if (mode === 3) {
        // Ca II K: the bright network and plage; spots dark.
        opt.assign(float(0.38).add(pow(net, 1.5).mul(1.1)).add(fbm(q.mul(30)).sub(0.5).mul(0.2)).mul(pow(mu, 0.35)).add(moss.mul(2.4)).mul(mix(1, shade, 0.9)));
      } else if (mode === 4) {
        // EUV 171: a dark disk; the hot loops glow over the regions.
        opt.assign(float(0.1).add(fbm(q.mul(4).add(vec3(0, 0, tb.mul(0.2)))).mul(0.12)).add(mossW.mul(1.6)).add(moss.mul(0.6)));
      } else if (mode === 5) {
        // EUV 304: helium; a mottled chromosphere, plage bright.
        opt.assign(float(0.35).add(net.mul(0.5)).add(fbm(q.mul(9)).sub(0.5).mul(0.3)).add(moss.mul(1.3)).sub(filD.mul(0.4)));
      } else if (mode === 7) {
        // The occulter hides the disk; a white circle marks the limb.
        opt.assign(exp(r.sub(R).div(uView.w.mul(0.004)).pow(2).negate()).mul(0.8));
      } else if (mode === 6) {
        // The magnetogram: grey, the spot pairs black and white, salt and pepper in the network.
        opt.assign(float(0.5).add(clamp(field, -1, 1).mul(0.5)).add(vn(q.mul(80)).sub(0.5).mul(net).mul(0.15)));
      }
    }).Else(() => {
      const h = r.sub(R).toVar();
      c.h = h;
      // The sky's direction in the star's frame: it turns with the star.
      const u = normalize(uToSun.mul(vec3(P, 0))).toVar();
      const st = fbm(u.mul(1.1).add(vec3(0, 0, h.mul(0.002).sub(tb.mul(0.1)).add(1.3))));
      const fine = fbm(u.mul(7.6).add(vec3(0, 0, h.mul(0.006).sub(tb.mul(0.3)).add(4.1))));
      hot.assign(uDisk.w.mul(exp(h.div(uDisk2.x).negate()).mul(fine.mul(0.8).add(0.6)).add(exp(h.div(-360)).mul(0.3).mul(st.mul(st).mul(1.2).add(0.4)))));
      // The chromosphere: a thin rim, and a fringe of spicules.
      const sh = float(3).add(pow(vn(u.mul(48).add(vec3(0, 0, uTime.mul(0.05).add(0.5)))), 2).mul(9));
      const fray = float(0.2).add(vn(u.mul(90).add(vec3(0, 5, uTime.mul(0.06)))).mul(1.2));
      const spic = vn(u.mul(143).add(vec3(0, 2, uTime.mul(0.08))));
      Object.assign(c, { u, sp: uToSun.mul(vec3(P, 0)) });
      hook(fs, 'limb', c);
      cool.addAssign(uDisk2.y.mul(exp(h.div(sh).negate()).mul(spic.mul(0.6).add(0.6)).add(exp(h.div(-4)).mul(0.3).mul(fray))));
      If(uDust.greaterThan(0), () => {
        // The envelope: arcs and knots of ejected dust, lit by the star.
        const spv = uToSun.mul(vec3(P, 0));
        const warp = fbm(spv.mul(0.006).add(vec3(0, 0, 1)));
        const arcs = fbm(u.mul(0.8).add(vec3(0, 0, h.mul(0.006).add(7))).add(warp.mul(0.6)));
        const knots = pow(fbm(spv.mul(0.012).add(vec3(0, 0, tb.mul(0.05).add(3)))), 3);
        cool.addAssign(uDust.mul(exp(h.div(-260))).mul(smoothstep(0.45, 0.8, arcs).mul(0.15).add(knots.mul(0.3))));
        hot.addAssign(uDust.mul(0.1).mul(exp(h.div(-500))).mul(warp.add(0.5)));
      });
      // The filters past the limb.
      const rim = !F ? null : exp(h.div(sh).negate()).mul(spic.mul(0.6).add(0.6)).add(exp(h.div(-4)).mul(0.3).mul(fray));
      if (mode === 2) opt.assign(rim.mul(1.2));
      else if (mode === 3) opt.assign(exp(h.div(-3)).mul(0.6));
      else if (mode === 4) opt.assign(hot.mul(1.8));
      else if (mode === 5) opt.assign(rim.mul(1.1).add(exp(h.div(-40)).mul(0.25).mul(st)));
      else if (mode === 7) {
        // The corona in white light, with a radial filter: streamers reach far.
        const ray = st.mul(st).mul(1.4).add(0.15).mul(fine.mul(0.6).add(0.7));
        const k = ray.mul(exp(h.div(-260))).mul(2.2).add(exp(h.div(-90)).mul(0.4));
        // The occulter covers out to 1.12 solar radii.
        const occ = smoothstep(R * 1.1, R * 1.13, r);
        const limb = exp(r.sub(R).div(uView.w.mul(0.004)).pow(2).negate()).mul(0.8);
        opt.assign(k.mul(occ).add(limb));
      }
    });
    // The dimming's dust cloud reaches past the southern limb.
    If(uDim.element(0).w.greaterThan(0).and(r.greaterThanEqual(R)), () => {
      const d0 = uDim.element(0);
      const s = dot(P.div(r), normalize(d0.xy.add(1e-5)));
      const cq = uToSun.mul(vec3(P.div(R), 0));
      const cloud = smoothstep(0, 0.7, s.add(fbm(cq.mul(3.5).add(3)).sub(0.5).mul(0.6))).mul(exp(r.sub(R).div(-420)));
      hot.mulAssign(float(1).sub(d0.w.mul(0.7).mul(cloud)));
      cool.addAssign(d0.w.mul(0.18).mul(cloud).mul(fbm(cq.mul(8.4).add(8))));
    });
    // A haze over each region: unresolved loops.
    Loop({ start: 0, end: uNR, type: 'int', condition: '<' }, ({ i }) => {
      const rg = uReg.element(i);
      const cc = rg.xyz.mul(R + 50);
      const d = P.sub(cc.xy);
      const vis = select(r.lessThan(R), smoothstep(-60, 60, cc.z), float(1));
      hot.addAssign(uDisk2.w.mul(rg.w).mul(vis).mul(exp(dot(d, d).div(-2 * 70 * 70))));
    });
    hook(fs, 'post', c);
    // The erupting bubble: a faint shell, dim inside.
    Loop({ start: 0, end: uNF, type: 'int', condition: '<' }, ({ i }) => {
      const fb = uFlB.element(i);
      If(fb.z.greaterThan(0), () => {
        const cc = uFl.element(i).xyz.mul(fb.x.add(R));
        const d = length(P.sub(cc.xy)).div(fb.y);
        const shell = exp(pow(d.sub(1).div(0.06), 2).negate()).mul(pow(fbm(vec3(P.mul(0.012), 1.7)), 2)).mul(2.4);
        const vis = select(r.lessThan(R).and(cc.z.lessThan(0)), float(0), float(1));
        // The cavity: plasma swept out behind the front.
        hot.mulAssign(float(1).sub(min(fb.z, 1).mul(0.6).mul(vis).mul(smoothstep(1, 0.55, d))));
        hot.addAssign(fb.z.mul(shell).mul(vis));
      });
    });
    // Real light: the corona and everything round the disk lose weight to the disk.
    If(r.greaterThanEqual(R), () => { hot.mulAssign(uOff); cool.mulAssign(uOff); });
    hook(fs, 'late', c);
    hot.mulAssign(shade);
    hook(fs, 'front', c);
    hook(fs, 'out', c);
    return vec4(max(hot, 0), max(cool, 0), max(opt, 0), 1);
  });

  // Tone curves on the scene light x; each returns a place on the ramp.
  // ACES: the Narkowicz fit, with the house gamma of 1.4.
  const toneAces = Fn(([x0]) => {
    const x = x0.mul(0.4);
    return pow(clamp(x.mul(x.mul(2.51).add(0.03)).div(x.mul(x.mul(2.43).add(0.59)).add(0.14)), 0, 1), 1 / 1.4);
  });
  // AgX: a log2 encoding, then its default contrast curve.
  const toneAgx = Fn(([x]) => {
    const e = clamp(log2(max(x, 1e-6)).add(12.47393).div(16.5), 0, 1).toVar();
    const e2 = e.mul(e), e4 = e2.mul(e2);
    return clamp(e4.mul(e2).mul(15.5).sub(e4.mul(e).mul(40.14)).add(e4.mul(31.96)).sub(e2.mul(e).mul(6.868)).add(e2.mul(0.4298)).add(e.mul(0.1191)).sub(0.00232), 0, 1);
  });
  // The grade: the tone curve, then the star's hot and cool ramps.
  // s.z is pearl light: the ramp's brightness, drawn as a pale warm grey.
  const grade = Fn(([s]) => {
    const I = s.x.add(s.y).add(s.z).toVar();
    const x = I.mul(uExpo).mul(uFx3.y).mul(float(1).sub(uLens.mul(0.15))).mul(float(1).sub(uFull.mul(0.5))).mul(uFx3.w).toVar();
    const t = select(uFx4.x.lessThan(0.5), float(1).sub(exp(x.negate())), select(uFx4.x.lessThan(1.5), toneAces(x), toneAgx(x))).toVar();
    // The long lens presses the tones.
    t.assign(pow(t, uLens.mul(0.15).add(1)));
    const a = texture(lut, vec2(t, uRow.mul(2).add(0.5).div(LUTS.length))).rgb;
    const b = texture(lut, vec2(t, uRow.mul(2).add(1.5).div(LUTS.length))).rgb;
    const c = mix(a, b, s.y.div(max(I, 1e-5)));
    const pale = min(vec3(dot(c, vec3(0.3, 0.55, 0.15))).mul(vec3(1.05, 1, 0.9)), 1);
    return mix(c, pale, s.z.div(max(I, 1e-5)));
  });
  // The look: a glare preset, then contrast, saturation and warmth.
  const look = Fn(([c0]) => {
    const c = vec3(c0).toVar(), k = uFx4.y, con = uFx4.z.toVar(), sat = uFx4.w.toVar(), warm = uFx5.x.toVar();
    const l = dot(c, vec3(0.3, 0.55, 0.15));
    If(k.greaterThan(0.5).and(k.lessThan(1.5)), () => {
      // Furnace: highlights burn gold to white, warm blacks crush.
      c.assign(pow(mix(c, vec3(1, 0.86, 0.55), smoothstep(0.45, 0.95, l).mul(0.45)), vec3(1.15, 1.25, 1.45)));
      con.mulAssign(1.25); warm.addAssign(0.35);
    }).ElseIf(k.greaterThan(1.5).and(k.lessThan(2.5)), () => {
      // Viewing glass: only the bright star shows, crisp.
      c.assign(c.mul(smoothstep(0.35, 1, l).mul(1.6)).mul(vec3(1, 0.72, 0.38)));
      con.mulAssign(1.4);
    }).ElseIf(k.greaterThan(2.5).and(k.lessThan(3.5)), () => {
      // Bleach: colour drops, contrast climbs.
      sat.mulAssign(0.45); con.mulAssign(1.45);
    }).ElseIf(k.greaterThan(3.5), () => {
      // Gold haze: blacks lift into gold.
      c.assign(mix(vec3(0.07, 0.05, 0.02), vec3(1), c));
      con.mulAssign(0.8); warm.addAssign(0.45);
    });
    c.assign(clamp(c.sub(0.5).mul(con).add(0.5), 0, 1));
    c.assign(mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, sat));
    return c.mul(vec3(warm.mul(0.12).add(1), warm.mul(0.02).add(1), float(1).sub(warm.mul(0.16))));
  });

  // The sky pass draws into a half-float target, as GL's HDR target.
  const hdr = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  // Each optic's sky and final passes build the first time it shows.
  const quadOf = (node) => {
    // No blending keeps alpha: a hole's sky pass carries its stars' warmth there.
    const m = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    m.colorNode = node;
    return new THREE.QuadMesh(m);
  };
  const skies = new Map<string, unknown>(), finals = new Map<number, unknown>();
  // The holes' smaller sky pass, and the quad that brings it up to the frame.
  const holeT = new THREE.RenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  let holeS = 0.6;
  const upQuad = quadOf(texture(holeT.texture, screenUV));
  // One shader per optic and set of star features.
  const skyQuad = (mode: number, fs: SkyFeature[]) => {
    const key = mode + '|' + fs.map(f => f.id).join(',');
    return skies.get(key) ?? skies.set(key, quadOf(skyFor(mode, fs)())).get(key);
  };
  // The features this frame turns on, as the GL renderer picks them.
  const bandOn = new Map<unknown, Set<string>>();
  const featsFor = (v) => {
    let on = bandOn.get(v.band);
    if (!on) bandOn.set(v.band, (on = starOn(v.band)));
    for (const f of SKY_FEATURES) if (!on.has(f[0]) && f[2](v)) on.add(f[0]);
    return SKY_FEATURES.filter(f => on.has(f[0])).map(f => featOf(f[0])).filter(Boolean);
  };
  const bloom = makeBloom(THREE, TSL, renderer, 5);
  const tBloom = texture(hdr.texture);

  // The final pass: the light, its bloom, the grade and the film.
  // A filter's picture: its light on its ramp; the magnetogram reads linear.
  const opticFor = (mode: number) => Fn(([x]) => {
    const t = (mode === 6 ? clamp(x, 0, 1) : float(1).sub(exp(x.mul(-1.6)))).mul(3).toVar();
    return mix(mix(mix(vec3(0), uC1, clamp(t, 0, 1)), uC2, clamp(t.sub(1), 0, 1)), uC3, clamp(t.sub(2), 0, 1));
  });
  // White light: the bare disk, graded with no glow.
  const finalWhite = Fn(() => vec4(grade(vec3(texture(hdr.texture, screenUV).rgb.xy, 0)).mul(uDip), 1));
  const finalOptic = (mode: number) => Fn(() => vec4(opticFor(mode)(texture(hdr.texture, screenUV).b).mul(uDip), 1));
  const final = Fn(() => {
    const uvs = screenUV;
    const h4 = texture(hdr.texture, uvs).toVar();
    const hs = h4.rgb;
    const bl = tBloom.sample(uvs).rgb.toVar();
    const vs = select(uVolOn.greaterThan(0), vol.tOut.sample(uvs), vec4(0, 0, 0, 1));
    const lb = vs.b.mul(float(1).sub(min(uPearlF, 1)));
    // No haze over the disk: it read as blobs on every star.
    const P = uView.xy.add(vec2(uvs.x, uvs.y.oneMinus()).mul(2).sub(1).mul(uView.zw));
    const off = smoothstep(R * 0.97, R * 1.03, length(P));
    const vv = mix(vec4(0, 0, 0, 1), vs, max(off, min(uFilm.w, 1)));
    // The volume dims what lies behind it and adds the light it scatters.
    const h = hs.mul(vv.a).add(bl.mul(0.38).mul(uFx1.x));
    const c = grade(vec3(h.r.mul(uHotW).add(vv.r).add(lb), h.g.mul(uCoolW).add(vv.r.mul(0.15)).add(vv.g), vv.b.mul(min(uPearlF, 1)))).toVar();
    const bll = bl.r.mul(uHotW).add(bl.g.mul(uCoolW));
    // Halation: the film's red glow round bright light.
    c.addAssign(uHal.mul(float(1).sub(exp(bll.mul(-0.8)))).mul(0.45).mul(uFx1.w));
    // Round a black hole the stars come from the trace, bent by its pull.
    c.addAssign(mix(vec3(0.72, 0.84, 1), vec3(1, 0.8, 0.62), clamp(h4.a, 0, 1)).mul(h4.b).mul(uHoleF));
    // Highlights roll off to white, as on film.
    const lum = dot(c, vec3(0.3, 0.55, 0.15));
    c.assign(mix(c, vec3(1, 0.98, 0.94), smoothstep(0.75, 1.02, lum).mul(0.35).mul(uFx2.z)));
    const v = uvs.sub(0.5);
    c.mulAssign(clamp(float(1).sub(uLens.mul(0.25).add(0.6).mul(uFx2.w).mul(pow(length(v.mul(vec2(1, 0.9))).mul(1.35), 2.2))), 0.15, 1));
    c.assign(look(c));
    // Film grain: gaussian, one CSS pixel per grain, 24 frames a second.
    const gi = floor(screenCoordinate.xy.div(max(uDpr, 1)));
    const fr = floor(uTime.mul(24));
    const h1 = fract(sin(dot(vec3(gi, fr), vec3(12.9898, 78.233, 37.719))).mul(43758.5453));
    const h2 = fract(sin(dot(vec3(gi, fr), vec3(39.3468, 11.135, 83.155))).mul(24634.6345));
    const gr = clamp(sqrt(log(max(h1, 1e-7)).mul(-2)).mul(cos(h2.mul(6.2831853))), -4, 4);
    c.addAssign(gr.mul(uFilm.x).mul(0.9).mul(uFx3.x));
    return vec4(clamp(c, 0, 1).mul(uDip), 1);
  });
  const finalQuad = (mode: number) => finals.get(mode) ?? finals.set(mode, quadOf(mode === 0 ? final() : mode === 1 ? finalWhite() : finalOptic(mode)())).get(mode);
  const data = new Float32Array(MAX_STRANDS * STRIDE);
  let W = 1, H = 1;

  // The ramps: three stops over black, after each instrument's usual colours.
  const RAMPS: Record<number, number[][]> = {
    2: [[0.18, 0.01, 0], [0.85, 0.18, 0.05], [1, 0.78, 0.6]],
    3: [[0.12, 0.04, 0.25], [0.55, 0.35, 0.95], [0.95, 0.9, 1]],
    4: [[0.25, 0.14, 0.02], [0.85, 0.6, 0.15], [1, 0.97, 0.8]],
    5: [[0.3, 0.03, 0], [0.95, 0.35, 0.05], [1, 0.85, 0.45]],
    6: [[1 / 3, 1 / 3, 1 / 3], [2 / 3, 2 / 3, 2 / 3], [1, 1, 1]],
    7: [[0.25, 0.05, 0], [0.9, 0.45, 0.1], [1, 0.95, 0.8]],
  };
  let opt = 0;
  const strands = makeStrands(THREE, TSL, data);
  const vol = makeVolume(THREE, TSL, renderer);
  function setOptic(n: number) {
    opt = n;
    const r = RAMPS[n];
    if (r) { uC1.value.fromArray(r[0]); uC2.value.fromArray(r[1]); uC3.value.fromArray(r[2]); }
  }

  // shift: the volume's size; hs: the holes' sky pass size against the frame.
  function resize(w: number, h: number, shift = 1, hs = 1) {
    W = w; H = h;
    // The pane lost its GPU to a full-size march: holes start at half size or less.
    holeS = Math.min(hs, 0.6);
    renderer.setSize(w, h, false);
    hdr.setSize(w, h);
    vol.resize(w, h);
  }

  function frame(v: RenderFrame) {
    const B = v.band;
    uView.value.fromArray(v.view);
    uToSun.value.fromArray(v.toSun);
    uTime.value = v.time % 9600;
    uDisk.value.fromArray(B.disk);
    uDisk2.value.fromArray(B.disk2);
    uTex.value.fromArray(B.tex);
    uFar.value = v.far;
    uFull.value = v.full;
    uLens.value = v.lens;
    uExpo.value = B.expo;
    uRow.value = B.row;
    uHotW.value = B.hotW;
    uCoolW.value = B.coolW;
    uHal.value.fromArray(B.hal);
    uDpr.value = v.dpr;
    uDip.value = v.dip ?? 1;
    uFilm.value.fromArray(v.film);
    uFx1.value.fromArray(v.fx1);
    uFx2.value.fromArray(v.fx2);
    uFx3.value.fromArray(v.fx3);
    uFx4.value.fromArray(v.fx4);
    uFx5.value.fromArray(v.fx5);
    for (let k = 0; k < NR; k++) {
      uReg.array[k].fromArray(v.regs, k * 4);
      uSpot.array[k].fromArray(v.spots, k * 4);
    }
    renderer.setRenderTarget(hdr);
    uOff.value = v.off;
    uDust.value = B.dust;
    uGrav.value.fromArray(B.grav);
    for (let k = 0; k < 4; k++) uEgg.array[k].fromArray(v.egg, k * 4);
    for (let k = 0; k < 2; k++) uDim.array[k].fromArray(v.dim, k * 4);
    for (let k = 0; k < MAX_FLARES; k++) { uFl.array[k].fromArray(v.fl, k * 4); uFlB.array[k].fromArray(v.flB, k * 4); }
    const fs = featsFor(v);
    for (const f of fs) f.frame(v);
    uHoleF.value = v.hole[0] > 0 && opt === 0 ? 1 : 0;
    if (v.hole[0] > 0 && holeS < 1) {
      // The trace is heavy: it draws smaller, then comes back up.
      holeT.setSize(Math.max(2, Math.round(W * holeS)), Math.max(2, Math.round(H * holeS)));
      renderer.setRenderTarget(holeT);
      skyQuad(opt, fs).render(renderer);
      renderer.setRenderTarget(hdr);
      upQuad.render(renderer);
    } else skyQuad(opt, fs).render(renderer);
    strands.draw(renderer, v, W, H, opt);
    // The knee eases light into the glow; the threshold rises with it.
    const knee = v.bloomKnee ?? 0.5;
    if (opt === 0) tBloom.value = bloom.render(hdr.texture, W, H, { threshold: 0.9 * (1 + KNEE_LIFT * knee), cap: 6, levels: v.bloomLevels, falloff: v.bloomFall ?? 0.4, knee });
    uVolOn.value = opt === 0 && vol.draw(v) ? 1 : 0;
    uPearlF.value = v.band.pearl ?? 0;
    renderer.setRenderTarget(null);
    finalQuad(opt).render(renderer);
    return true;
  }

  return { resize, frame, data, warm: () => Promise.resolve(), ready: () => true, backend, canvas: renderer.domElement, setOptic } as Renderer & { backend: Backend; canvas: HTMLCanvasElement; setOptic(n: number): void };
}
