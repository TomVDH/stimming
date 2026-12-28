// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Star Chart on WebGPURenderer: the Sun's disk pass and the grade, in TSL.
// It runs on WebGPU, or on WebGL2 through the same TSL.
// K: ../render.ts SKY (the Sun's path), the bloom and FINAL's grade, look and film.
// Open it with ?tsl; ?gl or ?gpu picks the backend.
import type { Renderer, RenderFrame } from '../frame.ts';
import { LUTS, LUT_W, lutPixels } from '../frame.ts';
import { MAX_FLARES, MAX_STRANDS, NR, R, STRIDE } from '../sun.ts';
import { SKY_FEATURES, starOn } from '../frame.ts';
import type { SkyCtx, SkyFeature } from './sky/feature.ts';
import { SKY_MAKERS } from './sky/index.ts';
import { startRenderer, type Backend } from '../../../shared/backend.js';
import { makeToyFilm } from '../../../shared/film-tsl.js';
import { makeBurnIn } from '../../../shared/burnin-tsl.js';
import type { TitlePlace, TitleStrip } from '../../../shared/burnin.js';
import { makeFlare } from '../../../shared/flare-tsl.js';
import { makeBakes } from './bakes.ts';
import { makeNebBake } from './nebbake.ts';
import { makeBodies } from './final/bodies.ts';
import { makeEvents } from './final/events.ts';
import { makeFar } from './final/far.ts';
import { makeBloom } from './bloom.ts';
import { makeStrands } from './strands.ts';
import { makeVolume } from './volume.ts';
import { makeRays } from './rays.ts';
import { makeTde } from './tde.ts';

// The bloom threshold rises with the knee: K, ../render.ts.
const KNEE_LIFT = 0.12;

// The spots' three parts: the leader whole, the follower broken.
const PART = [1, 0.7, 0.45], ALONG = [0.045, -0.05, -0.075], ACROSS = [0, 0, 0.018];

/** The card's burnt-in name: the pass's values, and the title for the next frames. */
export type GpuTitle = { set(values: Record<string, number>): void; show(strip: TitleStrip | null, place?: TitlePlace, light?: number, shade?: number, still?: boolean, typed?: number, soft?: number): void };
export async function makeGpuRender(canvas: HTMLCanvasElement): Promise<Renderer & { backend: Backend; canvas: HTMLCanvasElement; setOptic(n: number): void; film: ReturnType<typeof makeToyFilm>; title: GpuTitle; three: typeof import('three/webgpu') }> {
  const THREE = await import('three/webgpu');
  const TSL = await import('three/tsl');
  // The noise imports three/tsl: it loads only on this path.
  const { cells, fbm, h13, vn } = await import('../../../shared/star/noise.js');
  const { Fn, If, Loop, screenSize, abs, clamp, cos, cross, dot, exp, float, floor, fract, inverseSqrt, length, log, log2, max, min, mix, normalize, pow, screenCoordinate, screenUV, select, sign, sin, smoothstep, sqrt, texture, textureSize, transpose, uniform, uniformArray, vec2, vec3, vec4 } = TSL;
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, { canvas, antialias: false, alpha: false });
  // The LUT bytes are display values: no conversion on the way out.
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  // The frame's big shaders build in the background: a draw whose shader is not ready waits.
  // The frame then keeps the old canvas, so the page never stalls on a build.
  // One-off bakes stay outside: they must draw on the call that asks.
  // K: threejs-performance, Shader Compile Stalls (compileAsync).
  const lazy: WeakSet<object> = renderer.lazy = new WeakSet();
  // Per lazy mesh, each target's state: 1 building, 2 ready.
  const built = new WeakMap<object, Map<unknown, number>>();
  let building = 0, waiting = false;
  const draw0 = renderer.render.bind(renderer);
  renderer.render = (obj, camera) => {
    if (!lazy.has(obj)) return draw0(obj, camera);
    const rt = renderer.getRenderTarget();
    const by = built.get(obj) ?? built.set(obj, new Map()).get(obj);
    const st = by.get(rt);
    if (st === 2) return draw0(obj, camera);
    waiting = true;
    if (st === 1) return;
    by.set(rt, 1);
    building++;
    const done = () => { by.set(rt, 2); building--; };
    renderer.compileAsync(obj, camera).then(done, done);
  };

  const lut = new THREE.DataTexture(lutPixels(), LUT_W, LUTS.length, THREE.RGBAFormat, THREE.UnsignedByteType);
  lut.minFilter = lut.magFilter = THREE.LinearFilter;
  lut.wrapS = lut.wrapT = THREE.ClampToEdgeWrapping;
  lut.generateMipmaps = false;
  lut.needsUpdate = true;

  const uView = uniform(new THREE.Vector4()), uToSun = uniform(new THREE.Matrix3()), uTime = uniform(0);
  const uDisk = uniform(new THREE.Vector4()), uDisk2 = uniform(new THREE.Vector4()), uTex = uniform(new THREE.Vector4());
  const uFar = uniform(0), uFull = uniform(0), uLens = uniform(0), uExpo = uniform(1), uRow = uniform(0), uDip = uniform(1);
  // The volume: on this frame, and its pearl share.
  const uVolOn = uniform(0), uPearlF = uniform(0);
  // On while a dusty star's puffs show: the volume's blue is their cover.
  const uVeilF = uniform(0);
  // A black hole: its lensed stars come from the sky pass.
  const uHoleF = uniform(0);
  // The far view: its weight in w, the glare's floor in z; the sway; the deep; screen pixels per toy pixel.
  const uCam = uniform(new THREE.Vector4()), uSway = uniform(new THREE.Vector2()), uDeep = uniform(1), uSc = uniform(1);
  // The disk's centre on screen; a pulsar's pulse, below 0 for other stars; the far flare's light.
  const uC = uniform(new THREE.Vector2(0.5, 0.5)), uPulse = uniform(-1), uFarK = uniform(1);
  const uHotW = uniform(1), uCoolW = uniform(1);
  // The optic's ramp: three stops over black.
  const [uC1, uC2, uC3] = Array.from({ length: 3 }, () => uniform(new THREE.Vector3()));
  const [uFilm, uFx1, uFx2, uFx3, uFx4, uFx5] = Array.from({ length: 6 }, () => uniform(new THREE.Vector4()));
  // The light rays' gain this frame; 0 when the star has none.
  const uRayK = uniform(0);
  const rays = makeRays(THREE, TSL, renderer);
  const tde = makeTde(THREE, TSL);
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
  // Shared Film: its finish runs inside the final pass, on in every look.
  // Look Film adds the shutter: the frame blend and motion blur.
  // The camera holds the flat view, as film-gl's matrices in main.ts.
  const cam = new THREE.OrthographicCamera();
  const film = makeToyFilm(TSL, THREE, renderer, { toy: 'starchart', camera: cam, dist: () => 1, look: null, finishIn: 'frame' });
  const flatView = (cx: number, cy: number, hw: number, hh: number) => {
    cam.projectionMatrix.makeScale(1 / hw, 1 / hh, 1);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.matrixWorld.makeTranslation(cx, cy, 0);
    cam.matrixWorldInverse.makeTranslation(-cx, -cy, 0);
  };
  // Each optic's sky and final passes build the first time it shows.
  const quadOf = (node) => {
    // No blending keeps alpha: a hole's sky pass carries its stars' warmth there.
    const m = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    m.colorNode = node;
    const q = new THREE.QuadMesh(m);
    lazy.add(q);
    return q;
  };
  const skies = new Map<string, unknown>(), finals = new Map<number, unknown>();
  // The holes' smaller sky pass, and the quad that brings it up to the frame.
  const holeT = new THREE.RenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  let holeS = 0.6;
  // The hole's frame blend: two histories, swapped each frame.
  const hRT = () => new THREE.RenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  let holeH = [hRT(), hRT()], holeOk = false;
  const tHCur = texture(holeT.texture), tHHist = texture(holeH[0].texture), uHW = uniform(0);
  const holeAcc = quadOf(Fn(() => mix(tHCur.sample(screenUV), tHHist.sample(screenUV), uHW))());
  // Catmull-Rom in nine bilinear taps keeps the photon ring thin.
  const tUp = texture(holeT.texture);
  const upQuad = quadOf(Fn(() => {
    const sz = vec2(textureSize(tUp, 0));
    const p = screenUV.mul(sz).sub(0.5), f = fract(p).toVar(), t = floor(p).add(0.5).toVar();
    const w0 = f.mul(f.mul(f.mul(-0.5).add(1)).sub(0.5));
    const w1 = f.mul(f).mul(f.mul(1.5).sub(2.5)).add(1);
    const w2 = f.mul(f.mul(f.mul(-1.5).add(2)).add(0.5));
    const w3 = f.mul(f).mul(f.mul(0.5).sub(0.5));
    const w12 = w1.add(w2).toVar();
    const a = t.sub(1).div(sz).toVar(), b = t.add(w2.div(w12)).div(sz).toVar(), c = t.add(2).div(sz).toVar();
    const tap = (x, y) => tUp.sample(vec2(x, y));
    const s = tap(a.x, a.y).mul(w0.x.mul(w0.y)).add(tap(b.x, a.y).mul(w12.x.mul(w0.y))).add(tap(c.x, a.y).mul(w3.x.mul(w0.y)))
      .add(tap(a.x, b.y).mul(w0.x.mul(w12.y))).add(tap(b.x, b.y).mul(w12.x.mul(w12.y))).add(tap(c.x, b.y).mul(w3.x.mul(w12.y)))
      .add(tap(a.x, c.y).mul(w0.x.mul(w3.y))).add(tap(b.x, c.y).mul(w12.x.mul(w3.y))).add(tap(c.x, c.y).mul(w3.x.mul(w3.y)));
    // Catmull-Rom can ring below zero at the shadow's edge.
    return max(s, 0);
  })());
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
  // A pixel hash: K, ../render.ts FINAL hash.
  const hash = (p0) => {
    const p = fract(p0.mul(vec2(443.897, 441.423))).toVar();
    p.addAssign(dot(p, p.yx.add(19.19)));
    return fract(p.x.add(p.y).mul(p.x));
  };
  // The final pass's shimmer, warble, frame count and pixel ratio.
  const uShim = uniform(0), uWarble = uniform(0), uFrame = uniform(0), uDpr = uniform(1);
  const events = makeEvents(THREE, TSL, { grade, hash, N });
  const neb = makeNebBake(THREE, TSL, renderer, X.bakes.hn);
  const far = makeFar(THREE, TSL, { hash, N, uView, uTime, uDpr, uSway, uSc, uCamW: uCam.w, starfield: fc => starfield(fc), neb });
  // A sparse starfield in two layers on a magnitude curve; the sway slides it.
  // These four functions read uniforms, so they have no layout.
  // three.js builds a layout function once for all materials; its uniform slots then go wrong in the next material.
  const starfield = Fn(([fc]) => {
    const acc = vec3(0).toVar();
    for (let l = 0; l < 2; l++) {
      const fine = l === 0 ? 1 : 0;
      const cell = uSc.mul(fine ? 9 : 26);
      // The sway slides the near layer more than the far one: a little depth.
      const q = fc.sub(uSway.mul(screenSize.y).mul(fine ? 0.003 : 0.008)).div(cell).add(vec2(17.3 * l, 5.1 * l)).add(uCam.xy.mul(vec2(-30, 30)).mul(fine ? 0.6 : 1));
      const id = floor(q).toVar(), f = fract(q).sub(0.5);
      If(hash(id.add(l * 13.1)).lessThanEqual(fine ? 0.05 : 0.16), () => {
        const at = vec2(hash(id.add(3.7)), hash(id.add(9.1))).sub(0.5).mul(0.8);
        const dd = length(f.sub(at).mul(cell)).div(uSc).toVar();
        // Magnitude 0 to 5; most stars sit near the faint end.
        const m = pow(hash(id.add(21.3)), fine ? 0.25 : 0.45).mul(5);
        // Five magnitudes span a factor of 100; the floor lifts the faintest over the grain.
        const b = pow(float(10), m.mul(-0.4)).mul(2.4).add(fine ? 0.08 : 0.14).toVar();
        const col = mix(vec3(1, 0.8, 0.62), vec3(0.72, 0.84, 1), hash(id.add(5.5)));
        // A bright star wears a small soft halo.
        const halo = smoothstep(0.4, 1.2, b).mul(0.15).mul(exp(dd.mul(dd).div(-8)));
        acc.addAssign(col.mul(b.mul(exp(dd.mul(dd).div(-(fine ? 0.5 : 1.1)))).add(halo)));
      });
    }
    return acc;
  });

  const bodies = makeBodies(THREE, TSL, { grade, N, uC, uTime });

  // The frame before shared Film's finish, at screen point u: K, ../render.ts FINAL.
  // Film adds the colour split, halation, dirt, roll-off and grain: K, shared/film-tsl.ts.
  // The saturated cores, for the kernel.
  const uSat = uniformArray(Array.from({ length: MAX_FLARES }, () => new THREE.Vector4()), 'vec4');
  // The lens flare's parts: K, shared/flare-tsl.ts.
  const FL = makeFlare(TSL);
  // The star's streak colour.
  const uStreak = uniform(new THREE.Vector3());
  // One ghost: a soft disc with a brighter rim, as an aperture ghost shows.
  const ringGhost = (uv, at, asp, r) => max(FL.ghost(uv, at, asp, r).sub(FL.ghost(uv, at, asp, r * 0.7).mul(0.55)), 0);
  // The anamorphic flare, in the star's own colour: K, ../render.ts lensFlare.
  // src is in GL pixels; g scales the whole flare; fall sets the orb's width.
  // len sets the streak's falloff; reach, in frame heights, is where it ends.
  const lensFlare = Fn(([fc, src, g, fall, len, reach, ob]) => {
    const uv = fc.div(screenSize), s = src.div(screenSize), asp = screenSize.x.div(screenSize.y);
    const d = FL.offset(uv, s, asp, 1).toVar();
    // The orb, streak and ghost gains on the graded frame.
    const orb = mix(uStreak, vec3(1), 0.45).mul(FL.orb(d, fall)).mul(0.32).mul(uFx5.y).mul(ob);
    // The streak tapers out before the frame's edge, as a real lens streak does.
    const cut = smoothstep(reach, reach.mul(0.45), abs(d.x));
    const line = uStreak.mul(FL.line(d, FL.BB[0], len)).mul(cut).mul(0.55).mul(uFx2.x);
    // Ghosts lie on the line through the frame's centre; the sway moves the optical centre.
    const toC0 = vec2(0.5).add(uSway.mul(vec2(0.025, 0.02))).sub(s);
    const toC = mix(vec2(-0.16, 0.11), toC0, smoothstep(0, 0.15, length(toC0))).toVar();
    const gh = ringGhost(uv, s.add(toC.mul(0.7)), asp, 0.04).mul(0.9).add(ringGhost(uv, s.add(toC.mul(2.2)), asp, 0.13).mul(0.5));
    const gq = ringGhost(uv, s.add(toC.mul(1.4)), asp, 0.08).mul(0.7).add(FL.ghost(uv, s.sub(toC.mul(0.45)), asp, 0.025).mul(0.4));
    const ghost = mix(uStreak, uStreak.mul(FL.ORANGE), 0.4).mul(gh).add(mix(uStreak.zyx, vec3(0.6, 0.9, 0.8), 0.5).mul(gq)).mul(0.18).mul(uFx5.z);
    return orb.add(line).add(ghost).mul(g);
  });
  // The kernel's white core, added to the hot light before the grade.
  const kern = Fn(([fc]) => {
    const s = float(0).toVar();
    Loop(MAX_FLARES, ({ i }) => {
      const q = uSat.element(i);
      If(q.z.greaterThan(0), () => {
        const d = fc.sub(q.xy).div(uSc);
        const dd = dot(d, d);
        s.addAssign(q.z.mul(exp(dd.div(-90)).mul(6).add(exp(dd.div(-2400)).mul(1.2))));
      });
    });
    return s;
  });
  // Two slow noise layers as a 2D offset, each centred on 0.
  const wob2 = (p, t, k) => vec2(vn(vec3(p, t)), vn(vec3(p.add(k), t))).sub(0.5);
  // The frame's bends: gate weave, heat warble, the limb shimmer. In and out are GL pixels.
  const bend = Fn(([fc0]) => {
    const fc = fc0.toVar();
    // Gate weave: the frame drifts a fraction of a pixel, as film does in a gate.
    If(uFilm.y.greaterThan(0), () => {
      fc.addAssign(vec2(vn(vec3(uFrame.mul(0.37), 1, 0)), vn(vec3(uFrame.mul(0.37), 5, 0))).sub(0.5).mul(uFilm.y));
    });
    // A faint heat warble over the whole frame, at every zoom (Tom, 2026-12-06).
    If(uWarble.greaterThan(0), () => {
      const w1 = wob2(fc0.div(uDpr.mul(170)), uTime.mul(0.12), 4.7);
      const w2 = wob2(fc0.div(uDpr.mul(55)).sub(vec2(0, uTime.mul(0.05))), uTime.mul(0.2), 9.1);
      fc.addAssign(w1.mul(1.4).add(w2.mul(0.6)).mul(uWarble).mul(uDpr));
    });
    // Massive-scale, slow, two-layer heat shimmer over the limb and corona (Tom, 2026-11-24).
    const shimK = uShim.mul(uFx3.z).mul(uCam.w.oneMinus());
    If(shimK.greaterThan(1e-4), () => {
      const P = uView.xy.add(fc.div(screenSize).mul(2).sub(1).mul(uView.zw));
      const r = length(P);
      const hr = r.sub(R);
      const hzL = exp(abs(hr).div(-75)).mul(0.75).add(exp(max(hr, 0).div(-340)).mul(0.65)).mul(smoothstep(-160, 20, hr));
      const hzM = exp(abs(hr).div(-36)).add(exp(max(hr, 0).div(-150)).mul(0.35));
      If(hzL.add(hzM).greaterThan(0.004), () => {
        const rad = P.div(max(r, 1));
        // One layer at a screen size: two octaves mixed across the zoom.
        const layer = (px, sp, ts, o0, o1, k) => {
          const lev = log2(uDpr.mul(px * 2).mul(uView.z).div(screenSize.x));
          const kk = floor(lev), f = fract(lev);
          const a = wob2(P.div(pow(2, kk)).sub(rad.mul(uTime).mul(sp)).add(o0), uTime.mul(ts), k);
          const b = wob2(P.div(pow(2, kk.add(1))).sub(rad.mul(uTime).mul(sp * 0.67)).add(o1), uTime.mul(ts), k);
          return a.mul(f.oneMinus()).add(b.mul(f)).div(sqrt(f.oneMinus().mul(f.oneMinus()).add(f.mul(f))));
        };
        // Huge slow swells, about 115 CSS pixels; mid eddies, about 42.
        const swell = layer(115, 0.06, 0.055, 0, 3.1, 7.7);
        const ripple = layer(42, 0.14, 0.11, 11.3, 14.4, 5.3);
        fc.addAssign(swell.mul(hzL).mul(1.65).add(ripple.mul(hzM).mul(0.85)).mul(shimK));
      });
    });
    return fc;
  });

  const pre = (uvs0, B) => {
    // Pixels from the bottom left, as gl_FragCoord, then bent.
    const fc0 = vec2(uvs0.x, uvs0.y.oneMinus()).mul(screenSize);
    const fb = far.ripple(bend(fc0), B).toVar();
    const uvs = vec2(fb.x, screenSize.y.sub(fb.y)).div(screenSize).toVar();
    const kx = kern(fc0);
    const h4 = texture(hdr.texture, uvs).toVar();
    const bl = tBloom.sample(uvs).rgb.toVar();
    const vs = select(uVolOn.greaterThan(0), vol.tOut.sample(uvs), vec4(0, 0, 0, 1));
    const pc = select(uVeilF.greaterThan(0), vs.b, float(0)).toVar();
    const lb = vs.b.sub(pc).mul(float(1).sub(min(uPearlF, 1)));
    // No haze over the disk, save the puffs' cover: it read as blobs on every star.
    const P = uView.xy.add(vec2(uvs.x, uvs.y.oneMinus()).mul(2).sub(1).mul(uView.zw));
    const off = smoothstep(R * 0.97, R * 1.03, length(P));
    const vv = mix(vec4(0, 0, 0, float(1).sub(pc)), vs, max(off, min(uFilm.w, 1)));
    // The volume dims what lies behind it and adds the light it scatters.
    const ry = select(uRayK.greaterThan(0), rays.tOut.sample(uvs).rgb, vec3(0));
    const h = h4.rgb.add(ry.mul(uRayK).mul(uFx1.y)).mul(vv.a).add(bl.mul(0.38).mul(uFx1.x));
    const c = grade(vec3(h.r.mul(uHotW).add(kx).add(vv.r).add(lb), h.g.mul(uCoolW).add(vv.r.mul(0.15)).add(vv.g), vv.b.mul(min(uPearlF, 1)))).toVar();
    // Round a black hole the stars come from the trace, bent by its pull.
    c.addAssign(mix(vec3(0.72, 0.84, 1), vec3(1, 0.8, 0.62), clamp(h4.a, 0, 1)).mul(h4.b).mul(uHoleF));
    // The stars and bodies sit on the unbent pixel, as in GL.
    const fc = fc0;
    const r = length(P);
    // Zoomed out, the stars come through behind the star; never over its disk.
    // They show clearly only at the deepest zoom (Tom, 2026-12-06).
    If(uHoleF.lessThan(0.5).and(uCam.w.greaterThan(0)), () => {
      const sk = uCam.w.mul(uCam.w).mul(uCam.w).mul(mix(0.3, 1, smoothstep(1, 0, uDeep)));
      c.addAssign(starfield(fc).mul(0.8).mul(sk).mul(far.starsK(B)).mul(smoothstep(R, R * 1.04, r)).mul(float(1).sub(far.hIn(B).mul(0.7))));
    });
    c.assign(far.apply(c, P, r, B, uCam.w, fc));
    c.assign(events.apply(c, P, r, B));
    // The disk's centre and radius on screen, in pixels.
    const src = uC.mul(screenSize);
    const rp = float(R).div(uView.w).mul(0.5).mul(screenSize.y).toVar();
    const dl = length(fc.sub(src)).toVar();
    // The glare is white at its heart and takes the star's own colour farther out.
    const gc = grade(vec3(3, 0.2, 0)).toVar(), gw = grade(vec3(0.9, 0.15, 0)).toVar();
    const fl = vec3(0).toVar();
    // The lens: each saturated core throws the anamorphic flare.
    Loop(MAX_FLARES, ({ i }) => {
      const q = uSat.element(i);
      If(q.z.greaterThan(0), () => {
        // A stronger core throws a longer streak.
        const S = min(q.z, 1.5);
        fl.addAssign(lensFlare(fc, q.xy, S, float(FL.BB[2]), S.mul(1.6).add(1.2).mul(FL.BB[1]), S.mul(0.2).add(0.3), float(1)));
      });
    });
    // Real light: the star's glare spreads past the limb and covers the corona.
    If(uFx5.w.greaterThan(0), () => {
      const past = max(dl.sub(rp), 0);
      // The far glow takes over from the wide glare, so one soft glow shows.
      const wide = float(1).sub(smoothstep(0, 0.5, uCam.w));
      fl.addAssign(gc.mul(0.6).mul(exp(past.negate().div(rp.mul(0.35).add(uSc.mul(8))))).add(gw.mul(0.45).mul(wide).mul(exp(past.negate().div(rp.mul(1.5).add(uSc.mul(40)))))).mul(uFx5.w));
    });
    // The far star: the disk shrinks to a hard core; the glow grows in round it.
    If(uCam.w.greaterThan(0), () => {
      // A black hole's glow stays off its shadow until the shadow is a few pixels wide.
      const hm = select(uHoleF.greaterThan(0), mix(smoothstep(rp.mul(0.9), rp.mul(1.6), dl), float(1), smoothstep(uSc.mul(24), uSc.mul(6), rp)), float(1))
        // A pulsar strobes far out: dim between beams, a burst as one crosses the eye.
        .mul(select(uPulse.lessThan(0), float(1), uPulse.mul(5).add(0.12))).mul(uFarK).toVar();
      // The glare takes its size from the star's brightness, not its disk.
      const ra = max(rp, uCam.z.mul(screenSize.y));
      const q = uDeep;
      // Coming in, the glow swells and burns hotter, to 1.6 times by x4.
      const hold = smoothstep(0.1, 0.4, uCam.w);
      const swell = hold.mul(float(1).add(float(1).sub(uCam.w)));
      fl.addAssign(hm.mul(gc.mul(0.8).mul(exp(dl.negate().div(ra.mul(1.6).add(max(q.mul(14), 1).mul(uSc))))).add(gw.mul(0.5).mul(q).mul(exp(dl.negate().div(ra.mul(6).add(q.mul(70).mul(uSc))))))).mul(swell));
      // The orb spans about twice the glare, at half strength over the far glow.
      const fall = screenSize.y.div(ra.mul(2.2).add(max(q.mul(10), 1).mul(uSc)));
      // The streak reaches farther as the glare grows; it still ends inside the frame.
      const grow = min(0.35, ra.div(screenSize.y).mul(0.9));
      // The lens's orb, streak and ghosts dim and shorten in the deep.
      const len = hold.mul(2.6).add(1).mul(grow.mul(2).add(1)).mul(mix(0.3, 1, q)).mul(FL.BB[1]);
      fl.addAssign(hm.mul(lensFlare(fc, src, swell.mul(1.6).mul(q).mul(q), fall, len, hold.mul(0.2).add(0.42).add(grow), float(0.5))));
    });
    // Screen blend: the glare washes the frame; light past white stays as it is.
    c.addAssign(min(fl, vec3(1)).mul(max(float(1).sub(c), 0)));
    c.assign(bodies.apply(c, fc));
    const v = uvs.sub(0.5);
    c.mulAssign(clamp(float(1).sub(uLens.mul(0.25).add(0.6).mul(uFx2.w).mul(pow(length(v.mul(vec2(1, 0.9))).mul(1.35), 2.2))), 0.15, 1));
    return vec4(clamp(look(c), 0, 1).mul(uDip), 1);
  };
  // The frame draws once into ldr; the finish then samples it three times.
  const ldr = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  // One frame shader per set of events the star can show, built when first shown.
  const pres = new Map();
  const preQuad = (B) => { const k = events.keyOf(B) + far.keyOf(B); return pres.get(k) ?? pres.set(k, quadOf(Fn(() => pre(screenUV, B))())).get(k); };
  const tLdr = texture(ldr.texture);
  const final = Fn(() => {
    const bl = tBloom.sample(screenUV).rgb;
    return film.finishNode(p => tLdr.sample(p), bl.r.mul(uHotW).add(bl.g.mul(uCoolW)));
  });
  const finalQuad = (mode: number) => finals.get(mode) ?? finals.set(mode, quadOf(mode === 0 ? final() : mode === 1 ? finalWhite() : finalOptic(mode)())).get(mode);
  const data = new Float32Array(MAX_STRANDS * STRIDE);
  let W = 1, H = 1;
  // Burnt-in titles: the card's name stands in the picture, before Film's shutter.
  const titles = makeBurnIn(TSL, THREE, renderer, { layers: 1 });
  let titleOn = false, titleStill = false;
  const title: GpuTitle = {
    set: (values: Record<string, number>) => titles.set(values),
    /** One title for the next frames; no strip, or light 0, draws none. still holds the grain. typed and soft: the burn-on. */
    show(strip: TitleStrip | null, place?: TitlePlace, light = 0, shade = 1, still = false, typed = 9, soft = 1) {
      titleOn = !!strip?.px && !!place && light > 0;
      titleStill = still;
      titles.layer(0, titleOn ? strip : null, place, light, typed, soft, shade);
    },
  };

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
    // A full-size march lost the pane's GPU: only High draws holes at full size.
    holeS = hs >= 1 ? 1 : Math.min(hs, 0.6);
    renderer.setSize(w, h, false);
    hdr.setSize(w, h);
    ldr.setSize(w, h);
    vol.resize(w, h, shift);
    rays.resize(w, h);
  }

  function frame(v: RenderFrame) {
    waiting = false;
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
    uStreak.value.fromArray(B.streak);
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
    uCam.value.fromArray(v.cam);
    uSway.value.fromArray(v.sway);
    uDeep.value = v.deep ?? 1;
    uSc.value = v.sc;
    uC.value.fromArray(v.centre);
    uPulse.value = v.pulse;
    uFarK.value = v.farK ?? 1;
    bodies.frame(v);
    events.frame(v);
    far.frame(v);
    uSat.array.forEach((q, k) => q.fromArray(v.sat, k * 4));
    uShim.value = v.shimmer;
    uWarble.value = v.warble ?? 0;
    uFrame.value = v.frameNo % 64;
    uDpr.value = v.dpr;
    const fs = featsFor(v);
    for (const f of fs) f.frame(v);
    uHoleF.value = v.hole[0] > 0 && opt === 0 ? 1 : 0;
    // The frame blend needs the hole in its own target too.
    const blendH = v.hole[0] > 0 && (v.holeHold ?? 0) > 0;
    if (v.hole[0] > 0 && (holeS < 1 || blendH)) {
      // The trace is heavy: it draws smaller, then comes back up.
      const hw = Math.max(2, Math.round(W * holeS)), hh = Math.max(2, Math.round(H * holeS));
      holeT.setSize(hw, hh);
      fs.find(f => f.small)?.small(v, holeS, blendH ? (v.frameNo ?? 0) % 64 : 0);
      renderer.setRenderTarget(holeT);
      skyQuad(opt, fs).render(renderer);
      let src = holeT;
      if (blendH) {
        // This frame mixes with the last blend; the result is the next history.
        for (const t of holeH) t.setSize(hw, hh);
        tHHist.value = holeH[0].texture;
        uHW.value = holeOk ? v.holeHold : 0;
        renderer.setRenderTarget(holeH[1]);
        holeAcc.render(renderer);
        holeH.reverse();
        holeOk = true;
        src = holeH[0];
      } else holeOk = false;
      tUp.value = src.texture;
      renderer.setRenderTarget(hdr);
      upQuad.render(renderer);
    } else { holeOk = false; skyQuad(opt, fs).render(renderer); }
    // A hole's rays come from its disc and clouds, never from debris or sparks.
    if (opt === 0 && v.hole[0] > 0 && v.band.rays > 0) rays.hold(hdr);
    strands.draw(renderer, v, W, H, opt);
    // Debris draws before bloom, so it glows; after the rays' copy, so it casts none.
    tde.draw(renderer, v, W, H);
    // The knee eases light into the glow; the threshold rises with it.
    const knee = v.bloomKnee ?? 0.5;
    if (opt === 0) tBloom.value = bloom.render(hdr.texture, W, H, { threshold: 0.9 * (1 + KNEE_LIFT * knee), cap: 6, levels: v.bloomLevels, falloff: v.bloomFall ?? 0.4, knee });
    uRayK.value = opt === 0 && rays.draw(hdr, v) ? v.band.rays : 0;
    uVolOn.value = opt === 0 && vol.draw(v) ? 1 : 0;
    uPearlF.value = v.band.pearl ?? 0;
    uVeilF.value = v.veil?.[0] > 0 ? 1 : 0;
    const now = performance.now();
    flatView(v.view[0], v.view[1], v.view[2], v.view[3]);
    // While Film is on, the final pass draws into Film's target.
    const into = film.frame(now);
    if (opt === 0) { renderer.setRenderTarget(ldr); preQuad(v.band).render(renderer); }
    renderer.setRenderTarget(null);
    // A frame with a shader still building skips the screen: the old frame stays.
    if (waiting) return false;
    // A title takes the finished frame first; without one the pass costs nothing.
    if (titleOn) titles.size(W, H);
    renderer.setRenderTarget(titleOn ? titles.input : into);
    finalQuad(opt).render(renderer);
    if (titleOn) titles.render(into, now / 1000, titleStill);
    renderer.setRenderTarget(null);
    film.render(now);
    return !waiting;
  }

  return { resize, frame, data, warm: () => Promise.resolve(), ready: () => building === 0, backend, canvas: renderer.domElement, setOptic, film, title, three: THREE } as Renderer & { backend: Backend; canvas: HTMLCanvasElement; setOptic(n: number): void; film: ReturnType<typeof makeToyFilm>; title: GpuTitle; three: typeof THREE };
}
