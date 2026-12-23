// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// Film's lens and body on WebGPURenderer: filmcam-gl.ts in TSL, pass for pass.
// film-tsl.ts loads it only when filmRig() says a knob needs it. A toy never calls it.
// The toy passes the three/tsl and three/webgpu namespaces; this file imports none.
//
// Points run from the bottom left, as in filmcam-gl.ts; TSL's uv() runs from the top left.
// pic() turns a point over when it reads a drawn texture.
import { FILM_COLUMN, FINISH, filmGate, type FilmLook, type FilmMedium, type FinishMul } from './film.js';
import { makeFlare } from './flare-tsl.js';
import { LENS_LIGHTS, LENS_OFF, type LensLight, type LensLook } from './lens-fx.js';
import {
  GLOW_LEVELS, GRIME_H, GRIME_W, KEY_GHOST, LENS_BLUR, LENS_GHOSTS, LENS_HOT, LENS_TAPS, LINE_FALL, LINE_NORM, LINE_ORDERS, LINE_STEPS, LINE_TAPS, RAY_BLUE, RAY_ORDER, RAY_SPREAD,
  flarePack, lensGlow, lensGrime, lensLines, lensPlace, lensShot, packFlares,
} from './lens.js';
import { STAR_H, STAR_LAYERS, STAR_MIN, STAR_W, starBank } from './starburst.js';
import { CURVE_N, CURVE_TOP, DUST_N, TILE_N, TILE_SPAN, bodyShot, filmDust, noiseTile, toneCurve } from './stock.js';

/** One frame for the stage. src holds mips and display colour. */
export type CamFrame = {
  src: unknown; w: number; h: number; ratio: number;
  look: FilmLook; finish: FinishMul; lights: readonly LensLight[];
  tint: ArrayLike<number>; knee: number; now: number; still: boolean;
};

/** The tallest the bright passes get, in pixels: glare needs no more. */
const GLARE_H = 540;

export function makeFilmcam(T, G, renderer, dirtMap) {
  const { Fn, If, Loop, Continue, int, uniform, uniformArray, texture, uv, vec2, vec3, vec4, float, floor, fract, dot, mix, smoothstep, step, exp, exp2, log, log2, pow, sqrt, abs, sin, cos, atan, mod, length, min, max, clamp, sign, screenCoordinate } = T;
  const F = makeFlare(T);
  const n = {}, N = k => (n[k] ??= uniform(0));
  const v2 = (...a) => uniform(new G.Vector2(...a)), v3 = (...a) => uniform(new G.Vector3(...a)), v4 = (...a) => uniform(new G.Vector4(...a));
  const list = (count, V) => uniformArray(Array.from({ length: count }, () => new V()), V === G.Vector2 ? 'vec2' : 'vec4');
  const LUMA = vec3(0.2126, 0.7152, 0.0722);

  /* ---------- the textures the CPU makes ---------- */
  const data = (px, w, h, format, type, wrap) => {
    const t = new G.DataTexture(px, w, h, format, type);
    t.minFilter = t.magFilter = G.LinearFilter;
    t.wrapS = t.wrapT = wrap;
    t.needsUpdate = true;
    return t;
  };
  const tileTex = data(noiseTile(), TILE_N, TILE_N, G.RGBAFormat, G.UnsignedByteType, G.RepeatWrapping);
  const curveTex = data(new Uint16Array(CURVE_N * 2 * 4), CURVE_N, 2, G.RGBAFormat, G.HalfFloatType, G.ClampToEdgeWrapping);
  // The dirt map stays empty until the first knob wants it.
  const grimeTex = data(new Uint8Array(GRIME_W * GRIME_H), GRIME_W, GRIME_H, G.RedFormat, G.UnsignedByteType, G.MirroredRepeatWrapping);
  grimeTex.generateMipmaps = true;
  grimeTex.minFilter = G.LinearMipmapLinearFilter;
  let dirty = false;

  /* ---------- the targets ---------- */
  const rt = (mips = false) => new G.RenderTarget(1, 1, { depthBuffer: false, type: G.HalfFloatType, ...(mips ? { generateMipmaps: true, minFilter: G.LinearMipmapLinearFilter } : {}) });
  const hot = rt(true), wideRt = rt(), steps = Array.from({ length: GLOW_LEVELS }, () => rt());
  // The highlights' ghosts, and the blurs of one ray.
  const ghostRt = rt(), blurs = Array.from({ length: LINE_STEPS }, () => rt());
  let veil = rt(), veil2 = rt();
  const src = texture(hot.texture), hotT = texture(hot.texture), veilT = texture(veil.texture), lineT = texture(hot.texture), sumT = texture(veil.texture), ghostT = texture(ghostRt.texture), blurT = blurs.map(t => texture(t.texture)), downT = texture(hot.texture), wideT = texture(wideRt.texture);
  const tileT = texture(tileTex), curveT = texture(curveTex), grimeT = texture(grimeTex), dirtT = texture(dirtMap);
  const pic = (t, p, lod = float(0)) => t.sample(vec2(p.x, p.y.oneMinus())).level(lod);
  const here = () => vec2(uv().x, uv().y.oneMinus());
  const srcSize = v2(1, 1), hotSize = v2(1, 1), downSize = v2(1, 1);

  /* ---------- the lens: lens.ts lensWarp() ---------- */
  const Q = v2(1, 1), dist = v4(1, 0, 0, 0), wide = v2();
  const warp = p0 => {
    const q = p0.sub(0.5).mul(Q), r = min(dot(q, q), 1.2), x = q.x.mul(q.x);
    const g = pow(max(dist.x.add(r.mul(dist.y.add(r.mul(dist.z.add(r.mul(dist.w)))))), 0.05), N('distK')).mul(N('bend').mul(r).add(1)).div(N('bend').add(1)).mul(N('fit'));
    return N('lens').greaterThan(0).select(q.mul(g).mul(vec2(x.mul(wide.x.add(x.mul(wide.y))).add(1), 1)).div(Q).add(0.5), p0);
  };

  const pipe = node => { const p = new G.RenderPipeline(renderer, node); p.outputColorTransform = false; return p; };

  // The screen clips a lamp at white: near-white counts as more light than it shows.
  const hotPipe = pipe(Fn(() => {
    const c = max(pic(src, warp(here()), N('hotLod')).rgb, 0).toVar(), m = max(c.r, max(c.g, c.b));
    return vec4(pow(c, vec3(2.2)).mul(smoothstep(0.6, 1, m)).mul(smoothstep(0.93, 1, m).mul(LENS_HOT - 1).add(1)), 1);
  })());

  // Half size through a 1 3 3 1 filter, which is four taps: a light keeps its place and its round shape.
  const downPipe = pipe(Fn(() => {
    const at = here(), s = vec2(0.75).div(downSize);
    let c = vec3(0);
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c = c.add(pic(downT, at.add(s.mul(vec2(x, y)))).rgb.mul(0.25));
    return vec4(c, 1);
  })());

  // One level through a cubic B-spline, so no square texel shows.
  const soft = (p, i) => {
    const size = max(floor(hotSize.div(2 ** i)), 1).toVar(), x = p.mul(size).sub(0.5), g = floor(x).toVar(), f = x.sub(g).toVar(), h = f.oneMinus().toVar();
    const b = f.mul(f).mul(f.sub(2)).mul(0.5).add(2 / 3).toVar(), c = h.mul(h).mul(h.sub(2)).mul(0.5).add(2 / 3), d = f.mul(f).mul(f).div(6).toVar();
    const s = h.mul(h).mul(h).div(6).add(b).toVar(), t = c.add(d).toVar(), lo = g.sub(0.5).add(b.div(s)).div(size).toVar(), hi = g.add(1.5).add(d.div(t)).div(size).toVar();
    const tap = q => pic(hotT, q, float(i)).rgb;
    return tap(lo).mul(s.x).add(tap(vec2(hi.x, lo.y)).mul(t.x)).mul(s.y).add(tap(vec2(lo.x, hi.y)).mul(s.x).add(tap(hi).mul(t.x)).mul(t.y));
  };
  const levels = Array.from({ length: GLOW_LEVELS }, (_, i) => i + 1);
  const glowPipe = pipe(Fn(() => {
    const at = here().toVar(), c = vec4(0).toVar();
    for (const i of levels) If(N(`lit${i}`).add(N(`skin${i}`)).greaterThan(0), () => {
      const t = soft(at, i).toVar();
      c.addAssign(vec4(t.mul(N(`lit${i}`)), dot(t, vec3(0.5, 0.4, 0.1)).mul(N(`skin${i}`))));
    });
    return c;
  })());

  const taps = list(LENS_TAPS, G.Vector2), ghost = list(LENS_GHOSTS, G.Vector4), ghostB = list(LENS_GHOSTS, G.Vector2);
  // The lights that flare by name. Every array follows FlarePack in lens.ts.
  const pack = flarePack(), kept = new Map(), PACKED = ['key', 'at', 'col', 'amt', 'opt', 'look', 'style', 'cinema', 'rayA', 'rayB', 'rayC', 'starA', 'starB', 'ghostA', 'ghostB', 'ghostBand', 'ghostRim', 'ghostStop'];
  // A stage takes 12 uniform buffers, so every list shares one.
  const bag = list(PACKED.reduce((n, k) => n + pack[k].length / 4, 0), G.Vector4);
  let from = 0;
  const K4 = Object.fromEntries(PACKED.map(k => { const base = from, end = (from += pack[k].length / 4); return [k, { element: i => bag.element(int(i).add(base)), array: bag.array.slice(base, end) }]; }));
  const each = (count, fn) => Loop({ start: int(0), end: int(N(count)), type: 'int', condition: '<' }, fn);
  // Where a light has a look of its own, the highlights leave it alone.
  const bare = p => {
    const k = float(1).toVar();
    If(N('bare').greaterThan(0), () => {
      for (let i = 0; i < LENS_LIGHTS; i++) If(N('bare').greaterThan(i), () => {
        const one = K4.key.element(i), r = one.z.mul(1.5).add(0.012);
        k.mulAssign(smoothstep(r.mul(0.8), r.mul(1.4), length(p.sub(one.xy).mul(Q)).div(Q.y)));
      });
    });
    return k;
  };
  // Each reflected beam meets different rims on its return trip.
  const iris = (t, field, pen, i) => {
    const band = K4.ghostBand.element(i).toVar(), glass = K4.ghostRim.element(i).toVar(), stop = K4.ghostStop.element(i).toVar();
    const cut = pair => max(length(t.mul(pair.x).add(field.mul(pair.y))), length(t.mul(pair.z).add(field.mul(pair.w))));
    const clip = max(cut(glass), cut(stop));
    const soft = pen.mul(max(1, max(max(glass.x, glass.z), max(stop.x, stop.z)))).toVar();
    const visible = smoothstep(soft.oneMinus(), soft.add(1), clip).oneMinus();
    const half = N('blade').mul(0.5), flat = cos(half).div(cos(mod(atan(t.y, t.x.add(1e-7)), N('blade')).sub(half)));
    const r = vec3(length(t.sub(field.mul(band.x))).div(band.z.add(1)), length(t), length(t.sub(field.mul(band.y))).div(band.w.add(1))).div(mix(flat, 1, N('round'))).toVar();
    const edge = r.sub(0.91).div(pen.add(0.045)).toVar();
    const rim = exp(edge.mul(edge).negate()).mul(float(0.065).div(pen.add(0.045)));
    const pupil = smoothstep(vec3(pen.oneMinus()), vec3(pen.add(1)), r).oneMinus();
    return pupil.mul(r.mul(r).mul(0.26).add(0.15)).add(rim).mul(visible);
  };
  // Glass spreads red and blue along the line through the centre.
  const part = (m, ca, k) => m.sub(m.sub(1).mul(ca).mul(k));
  const ghostPipe = pipe(Fn(() => {
    const q = here().sub(0.5).mul(Q).toVar(), c = vec3(0).toVar();
    Loop(LENS_GHOSTS, ({ i }) => {
      const g4 = ghost.element(i).toVar(), m = ghostB.element(i).x.toVar(), blur = ghostB.element(i).y.toVar();
      If(g4.y.greaterThan(0), () => {
        // The taps stand this many texels apart, so the mip has no gaps.
        const lod = clamp(log2(blur.div(max(abs(m), 0.04)).mul(N('glareH')).mul(0.36)), 0, 7.5).toVar(), g = vec3(0).toVar();
        Loop({ start: 0, end: LENS_TAPS, name: 'k' }, ({ k }) => {
          const from = q.sub(taps.element(k).mul(blur).div(vec2(N('oval'), 1))).toVar(), p = from.div(m).div(Q).add(0.5).toVar();
          const in2 = smoothstep(vec2(0), vec2(0.03), p).mul(smoothstep(vec2(0), vec2(0.03), p.oneMinus())), t = pic(hotT, p, lod).rgb.toVar();
          If(N('ghostCa').greaterThan(0), () => {
            t.x.assign(pic(hotT, from.div(part(m, N('ghostCa'), 0.09)).div(Q).add(0.5), lod).r);
            t.z.assign(pic(hotT, from.div(part(m, N('ghostCa'), -0.09)).div(Q).add(0.5), lod).b);
          });
          g.addAssign(t.mul(in2.x).mul(in2.y).mul(bare(p)));
        });
        c.addAssign(g.div(LENS_TAPS).mul(g4.xyz));
      });
    });
    return vec4(c, 1);
  })());
  const veilPipe = pipe(Fn(() => {
    const at = here().toVar(), q = at.sub(0.5).mul(Q).toVar(), c = vec3(0).toVar();
    If(N('all').greaterThan(0), () => { c.assign(pic(ghostT, at).rgb); });
    each('ghostN', ({ i }) => {
      const A = K4.ghostA.element(i).toVar(), B = K4.ghostB.element(i).toVar(), j = int(A.w).toVar(), key = K4.key.element(j).toVar();
      const at2 = key.xy.sub(0.5).mul(Q).toVar(), t = q.sub(at2.mul(B.x)).mul(vec2(B.z, 1)).div(B.y).toVar();
      If(dot(t, t).greaterThan(6.76), () => { Continue(); });
      const pen = max(B.w, min(0.5, float(0.5).div(N('glareH').mul(B.y)))).toVar();
      c.addAssign(iris(t, at2, pen, i).mul(K4.col.element(j).xyz).mul(A.xyz).mul(key.w.mul(KEY_GHOST)));
    });
    for (const i of levels) If(N(`veil${i}`).greaterThan(0), () => { c.addAssign(soft(at, i).mul(N(`veil${i}`))); });
    return vec4(c, 1);
  })());

  // One blur of a ray. Each is wider than the one before, and reads it.
  const lineStep = v2();
  const linePipe = pipe(Fn(() => {
    const at = here(), c = vec3(0).toVar();
    Loop({ start: -LINE_TAPS, end: LINE_TAPS, condition: '<=' }, ({ i }) => {
      const n = float(i), p = at.add(lineStep.mul(n)).toVar(), in2 = step(vec2(0), p).mul(step(p, vec2(1))), t = pic(lineT, p).rgb.toVar();
      If(N('cut').greaterThan(0), () => {
        t.subAssign(N('cut'));
        // The mean round a wide light is as bright as the light.
        If(N('area').greaterThan(0), () => { t.subAssign(pic(hotT, p, float(4.5)).rgb.mul(N('area'))); });
        t.mulAssign(bare(p));
      });
      c.addAssign(max(t, 0).mul(in2.x).mul(in2.y).mul(exp(n.mul(n).mul(-LINE_FALL))));
    });
    return vec4(c.mul(LINE_NORM), 1);
  })());
  // The blurs of one ray in one sum, on top of the veil. Woven mesh adds its orders of diffraction.
  const blurK = list(LINE_STEPS, G.Vector4), orders = v4(), gap = v2();
  const sumPipe = pipe(Fn(() => {
    const at = here().toVar(), c = pic(sumT, at).rgb.toVar();
    for (let i = 0; i < LINE_STEPS; i++) If(N('steps').greaterThan(i), () => { c.addAssign(pic(blurT[i], at).rgb.mul(blurK.element(i).xyz)); });
    If(dot(abs(gap), vec2(1)).greaterThan(0), () => {
      const far = (m, p0) => { const p = p0.toVar(), in2 = step(vec2(0), p).mul(step(p, vec2(1))); return pic(blurT[m < 3 ? 1 : 2], p).rgb.mul(in2.x).mul(in2.y); };
      for (let m = 1; m <= LINE_ORDERS; m++) {
        // Five wavelengths, blue to red, fill each order.
        [[0.06, 0, 0.4], [0, 0.25, 0.4], [0.14, 0.5, 0.16], [0.4, 0.25, 0.04], [0.4, 0, 0]].forEach((w, j) => {
          const d = gap.mul(N('fan').add(0.1).mul((j - 2) * 0.5).add(1).mul(m));
          c.addAssign(far(m, at.add(d)).add(far(m, at.sub(d))).mul(vec3(...w)).mul(orders['xyzw'[m - 1]]));
        });
      }
    });
    return vec4(c, 1);
  })());

  // The simulated starbursts: starburst.ts holds their pictures, light times radius squared.
  const starTex = new G.DataArrayTexture(new Uint16Array(STAR_W * STAR_H * STAR_LAYERS * 4), STAR_W, STAR_H, STAR_LAYERS);
  Object.assign(starTex, { format: G.RGBAFormat, type: G.HalfFloatType, wrapS: G.RepeatWrapping, minFilter: G.LinearMipmapLinearFilter, magFilter: G.LinearFilter, generateMipmaps: true });
  const bank = starBank((layer, texels) => { starTex.image.data.set(texels, layer * texels.length); starTex.addLayerUpdate(layer); starTex.needsUpdate = true; });
  const starT = texture(starTex);
  const star = (from2, A, B, spread) => {
    // An anamorphic lens widens its flare.
    const d = from2.mul(vec2(N('oval'), 1)).toVar(), r = length(d).toVar(), soft1 = max(max(B.y, N('px')), spread).toVar();
    const x = r.mul(r).add(soft1.mul(soft1).mul(0.35)).sqrt().div(B.x).toVar();
    // A light with a size blurs its own pattern: the wider the turn it covers, the higher the mip.
    const scale = float(1.5 * STAR_W / Math.PI).div(max(r, 1e-5)).toVar();
    const coord = vec2(atan(d.y, d.x.add(1e-7)).sub(A.y).div(Math.PI).add(0.5), log(max(x, STAR_MIN)).div(Math.log(STAR_MIN)).oneMinus()).toVar();
    const read = blur => starT.sample(coord).depth(int(A.z)).level(max(0, log2(blur.mul(scale)))).rgb;
    const wing = B.w.mul(1.6).mul(x).add(1);
    return mix(read(soft1), read(max(B.z, soft1)), 0.28).mul(A.w.mul(wing).div(x.mul(x)).mul(smoothstep(0.2, 1, r.div(B.x)).oneMinus()));
  };
  const stars = at => {
    const sum = vec3(0).toVar();
    each('stars', ({ i }) => {
      const A = K4.starA.element(i).toVar(), B = K4.starB.element(i).toVar(), j = int(A.x).toVar();
      const K = K4.key.element(j).toVar(), S = K4.at.element(j).toVar(), d = at.sub(K.xy).mul(vec2(N('asp'), 1)).toVar(), one = vec3(0).toVar();
      If(length(d.mul(vec2(N('oval'), 1))).greaterThan(B.x.add(S.y)), () => { Continue(); });
      // A strip is a row of lights.
      If(S.y.greaterThan(0), () => {
        const along = vec2(cos(S.z), sin(S.z)).mul(S.y).toVar();
        Loop({ start: 0, end: 7, name: 'k' }, ({ k }) => { const p = d.add(along.mul(float(k).div(3).sub(1))).toVar(); one.addAssign(star(p, A, B, S.y.mul(0.16)).div(7)); });
      }).Else(() => { one.assign(star(d, A, B, 0)); });
      sum.addAssign(K4.col.element(j).xyz.mul(one).mul(K.w));
    });
    return sum;
  };

  // The streaks of the named lights: lens.ts rayLight(), with a width.
  const rays = at => {
    const sum = vec3(0).toVar();
    each('rays', ({ i }) => {
      const A = K4.rayA.element(i).toVar(), B = K4.rayB.element(i).toVar(), C = K4.rayC.element(i).toVar(), j = int(A.x).toVar();
      const K = K4.key.element(j).toVar(), S = K4.at.element(j).toVar(), d = at.sub(K.xy).mul(vec2(N('asp'), 1)).toVar(), e = A.yz, side = vec2(e.y.negate(), e.x);
      // A strip spreads a ray that crosses it, and draws out one that runs along it.
      const u = vec2(cos(S.z), sin(S.z)).toVar();
      const t = max(abs(dot(d, e)).sub(S.y.mul(abs(dot(u, e)))), 0).toVar(), q = max(abs(dot(d, side)).sub(S.y.mul(abs(dot(u, side)))), 0).toVar();
      // A wide light draws a wide ray, and each ray narrows to its end.
      const base = length(vec2(B.w, K.z.mul(0.065))).mul(mix(1, 0.45, min(t.div(B.x), 1))).toVar(), w = max(base, N('px')).toVar();
      const skirt = length(vec2(B.w.mul(5), K.z.mul(0.6))).toVar();
      If(q.greaterThan(skirt.mul(6)).or(t.greaterThan(B.x.mul(2))), () => { Continue(); });
      const line = exp(q.mul(q).div(w.mul(w)).negate()).mul(base).div(w)
        .add(C.w.mul(exp(q.div(skirt).negate())).mul(cos(q.mul(8).div(skirt)).mul(0.32).add(1)));
      const s1 = vec3(...RAY_SPREAD).mul(B.z).add(1).toVar(), x = vec3(t).div(s1.mul(B.x)).toVar(), c = exp(x.mul(C.x).negate()).div(x.mul(C.y).add(1)).div(s1).toVar();
      If(B.y.greaterThan(0), () => {
        const n1 = vec3(t).div(s1.mul(B.y)).toVar(), sharp = vec3(1).div(n1.mul(n1).mul(RAY_ORDER[0] ** 2).add(RAY_ORDER[1] ** 2).mul(39.478));
        c.mulAssign(exp(sharp.mul(cos(n1.mul(6.2831853)).sub(1))));
      });
      c.mulAssign(mix(vec3(1), mix(vec3(...RAY_BLUE[0]), vec3(...RAY_BLUE[1]), min(x.y, 1)), C.z));
      // A blue streak takes its brightness from the source.
      const source = K4.col.element(j).xyz.toVar();
      sum.addAssign(mix(source, vec3(dot(source, LUMA)), C.z).mul(c).mul(line.mul(F.breaks(sign(dot(d, e)).mul(t), B.x.mul(0.6), float(0))).mul(A.w).mul(K.w).mul(smoothstep(1.2, 2, t.div(B.x)).oneMinus())));
    });
    return sum;
  };

  /* ---------- the last pass ---------- */
  const rims = v4(0, 2, 0, 2), ca = v2(), vig = v2(), blur = v2(), weave = v2(), sunAt = v2(-9, -9), hop = [v2(), v2()];
  const grit = v4(1, 1, 0, 1);
  const temp = v3(1, 1, 1), tint = v3(), shot = v3(), read = v3(), sunCol = v3(), mixR = v3(1, 0, 0), mixG = v3(0, 1, 0), mixB = v3(0, 0, 1);
  const few = list(LENS_BLUR, G.Vector2), dustAt = list(DUST_N, G.Vector4), dustAs = list(DUST_N, G.Vector2);
  const lin = c => pow(max(c, 0), vec3(2.2)), unlin = c => pow(max(c, 0), vec3(1 / 2.2));
  const h21 = p => { const q0 = fract(vec3(p.x, p.y, p.x).mul(0.1031)), q = q0.add(dot(q0, q0.yzx.add(33.33))); return fract(q.x.add(q.y).mul(q.z)); };
  const tile = (px, i) => tileT.sample(px.div(TILE_N).add(hop[i])).level(0).mul(2).sub(1).mul(TILE_SPAN);
  const curve = (c, row) => {
    const x = clamp(c.div(CURVE_TOP), 0, 1).mul((CURVE_N - 1) / CURVE_N).add(0.5 / CURVE_N), one = k => curveT.sample(vec2(k, row)).level(0);
    return vec3(one(x.r).r, one(x.g).g, one(x.b).b);
  };
  const cut = (lo, hi, x) => smoothstep(lo, hi, x).oneMinus();
  const finalPipe = pipe(Fn(() => {
    const at = here().toVar(), u = at.add(weave).toVar(), q = u.sub(0.5).mul(Q).toVar(), r2 = min(dot(q, q), 1.2).toVar();
    const p = warp(u).toVar(), off = p.sub(0.5);
    // Red and blue stand at their own sizes.
    const red = off.mul(N('split').mul(FINISH.split).sub(ca.x)).toVar(), blue = off.negate().mul(N('split').mul(FINISH.split * 1.4).add(ca.y)).toVar();
    const split3 = (x, lod) => vec3(pic(src, x.add(red), lod).r, pic(src, x, lod).g, pic(src, x.add(blue), lod).b);
    const c = vec3(0).toVar(), asp = N('asp'), dpr = N('dpr');
    // The corner's blur, in pixels, through the aperture that the rims leave open.
    const amp = blur.mul(r2).toVar(), px2 = max(abs(amp.x), abs(amp.y)).mul(N('halfPx')).toVar();
    If(px2.greaterThan(0.35), () => {
      const r = sqrt(r2).toVar(), lod = max(0, log2(px2.mul(0.5))).toVar();
      const out2 = q.div(max(r, 1e-4)).toVar(), round2 = vec2(out2.y.negate(), out2.x), sum = float(0).toVar();
      Loop(LENS_BLUR, ({ i }) => {
        const t = few.element(i).toVar();
        const open = step(length(t.add(vec2(0, rims.x.mul(r)))), rims.y).mul(step(length(t.sub(vec2(0, rims.z.mul(r)))), rims.w)).add(0.02).toVar();
        const d = round2.mul(t.x).mul(amp.x).add(out2.mul(t.y).mul(amp.y)).mul(vec2(N('oval'), 1)).div(Q);
        c.addAssign(lin(split3(p.add(d), lod)).mul(open));
        sum.addAssign(open);
      });
      c.divAssign(sum);
    }).ElseIf(N('softPx').greaterThan(0.3), () => {
      const s = vec2(N('softPx').mul(dpr)).div(srcSize);
      for (const [x, y] of [[0.9, 0.4], [-0.4, 0.9], [-0.9, -0.4], [0.4, -0.9]]) c.addAssign(lin(split3(p.add(s.mul(vec2(x, y))), float(0))).mul(0.25));
    }).Else(() => { c.assign(lin(split3(p, float(0)))); });
    If(N('process').greaterThan(0), () => {
      // Smooth what is nearly flat, then push the edges that stay.
      const s = vec2(dpr).div(srcSize), was = unlin(c).toVar(), sum = was.toVar(), near = vec3(0).toVar(), all = float(1).toVar();
      for (let i = 0; i < 8; i++) {
        const d = s.mul(vec2(Math.cos(i * 2.399963 + 0.4), Math.sin(i * 2.399963 + 0.4)));
        const t = pic(src, p.add(d.mul(1.2 + 0.45 * i))).rgb.toVar(), w = exp(dot(t.sub(was), t.sub(was)).mul(-90)).toVar();
        sum.addAssign(t.mul(w));
        all.addAssign(w);
        near.addAssign(pic(src, p.add(d.mul(1.6))).rgb.mul(0.125));
      }
      c.assign(lin(mix(was, sum.div(all).add(was.sub(near).mul(1.6)), N('process'))));
    });
    If(N('codec').greaterThan(0), () => {
      // A block keeps its mean; detail under the threshold goes. Colour has half the rows and columns.
      const K = N('codec'), cell = vec2(dpr.mul(8)).div(srcSize).toVar(), lod = log2(dpr.mul(8)), edge = K.mul(0.11).add(0.015);
      const was = unlin(c).toVar(), mean = pic(src, warp(floor(at.div(cell)).add(0.5).mul(cell)), lod).rgb.toVar(), next = pic(src, p, max(lod.sub(1.5), 0)).rgb.toVar();
      const busy = length(next.sub(mean)).add(length(was.sub(next)).mul(0.6));
      const y = mix(dot(mean, LUMA), dot(was, LUMA), smoothstep(edge.mul(0.4), edge.mul(1.6), busy)).toVar(), q8 = mix(float(128), float(28), K);
      // Coarse steps of brightness in what is left.
      y.assign(mix(y, floor(y.mul(q8).add(0.5)).div(q8), K));
      const cell2 = cell.mul(2), far = pic(src, warp(floor(at.div(cell2)).add(0.5).mul(cell2)), lod).rgb.toVar();
      c.assign(lin(mix(was.sub(dot(was, LUMA)), far.sub(dot(far, LUMA)), min(1, K.mul(1.4))).add(y)));
    });
    const gain = N('gain');
    c.mulAssign(temp.mul(gain).mul(max(0, r2.mul(vig.x.add(r2.mul(vig.y))).add(1))));
    const sun = length(at.sub(sunAt).mul(vec2(asp, 1))).toVar(), sunR = N('sunR');
    const halOut = mix(float(1), N('halOut'), smoothstep(sunR.mul(0.97), sunR.mul(1.03), sun)).toVar();
    // Diffusion takes from the sharp picture what it spreads.
    c.mulAssign(N('mist').mul(-0.22).add(1));
    If(N('glow').add(N('rays')).add(N('stars')).greaterThan(0), () => {
      const glare = vec3(0).toVar();
      If(N('glow').greaterThan(0), () => { glare.assign(pic(veilT, at).rgb); });
      If(N('rays').greaterThan(0), () => { glare.addAssign(rays(at)); });
      If(N('stars').greaterThan(0), () => { glare.addAssign(stars(at)); });
      // Keep headroom for the stock's shoulder and the sensor's saturation.
      const knee = N('film').add(N('digital')).greaterThan(0).select(float(0.25), float(0.9));
      c.addAssign(glare.mul(temp).mul(gain).div(max(glare.r, max(glare.g, glare.b)).mul(knee).add(1)));
    });
    If(N('light').greaterThan(0), () => {
      // rgb lights the dirt; a is the light that the film base sends back.
      const wide4 = pic(wideT, u).toVar(), lit = wide4.rgb;
      If(N('smudge').greaterThan(0), () => {
        const on = at.sub(0.5).mul(vec2(min(asp, 2).mul(0.5), 1)).div(grit.x).add(0.5);
        const marks = pow(grimeT.sample(on).level(grit.z.mul(4)).r.div(0.3), grit.w).mul(0.3);
        c.addAssign(lit.div(max(lit.r, max(lit.g, lit.b)).mul(0.6).add(1)).mul(marks).mul(N('smudge')).mul(0.9).mul(gain));
      });
      If(N('hal').mul(N('film')).greaterThan(0), () => {
        // It comes back into the red layer.
        c.addAssign(tint.mul(tint).mul(exp(wide4.a.mul(gain).mul(-0.55)).oneMinus()).mul(N('hal')).mul(0.42).mul(halOut));
      });
      If(N('smear').greaterThan(0), () => {
        // A CCD shifts its charge down the column, so the brightest light streaks all of it.
        const col = float(0).toVar();
        Loop(FILM_COLUMN, ({ i }) => { col.addAssign(dot(pic(hotT, vec2(u.x, float(i).add(0.5).div(FILM_COLUMN))).rgb, LUMA)); });
        c.addAssign(vec3(0.95, 0.92, 1).mul(exp(col.mul(gain).mul(-0.6 / FILM_COLUMN)).oneMinus()).mul(N('smear').mul(0.3)));
      });
    });
    If(N('formula').greaterThan(0), () => {
      // Traced glare adds in linear light.
      // Spherical and the wash screen on in display light. Anamorphic adds in linear light.
      const over = vec3(0).toVar(), add = vec3(0).toVar();
      each('keys', ({ i }) => {
        const col = K4.col.element(i).toVar();
        If(col.w.greaterThanEqual(0), () => {
          const K = K4.key.element(i).toVar(), A = K4.at.element(i).toVar(), amt = K4.amt.element(i).toVar(), opt = K4.opt.element(i).toVar(), st = K4.style.element(i).toVar(), wash = K4.cinema.element(i).z.toVar();
          // The wash is the wide part of the veil alone, and it never clips.
          If(wash.greaterThan(0), () => { over.addAssign(col.xyz.mul(F.veil(F.offset(at, K.xy, asp, A.w), vec3(F.VEIL.xy, 0))).mul(wash).mul(K.w)); });
          If(st.w.greaterThan(0.5), () => {
            // Scatter light in the glass before the medium records it.
            const d = at.sub(K.xy).mul(vec2(asp, 1)).toVar(), axis = vec2(cos(A.z), sin(A.z)).toVar();
            const r = length(d.sub(axis.mul(clamp(dot(d, axis), A.y.negate(), A.y)))).div(A.w).toVar();
            const inner = r.div(K.z.mul(0.65).add(0.012)).toVar();
            const veil = float(1.2).div(inner.mul(inner).add(1)).add(exp(r.mul(-17)).mul(0.18)).add(exp(r.mul(-4)).mul(0.024));
            add.addAssign(col.xyz.mul(K.w).mul(F.ring(d.div(A.w)).mul(amt.w).add(veil.mul(amt.x))));
            Continue();
          });
          const one = F.lens(at, K.xy, asp, col.xyz, A.w, amt.xyz, vec4(A.xyz, opt.w), vec4(opt.xyz, 0), 0, K4.look.element(i), vec4(col.w, st.x, 0.5, st.y), vec4(st.z, 0, 48, 0), vec3(K4.cinema.element(i).xy, N('px')));
          const all = one.add(col.xyz.mul(F.ring(F.offset(at, K.xy, asp, A.w))).mul(amt.w)).mul(K.w).toVar();
          If(col.w.lessThan(0.5), () => { over.addAssign(all); }).Else(() => { add.addAssign(all); });
        });
      });
      c.addAssign(add.mul(temp).mul(gain));
      If(max(over.r, max(over.g, over.b)).greaterThan(0), () => { c.assign(max(c, lin(F.screen(unlin(c), over.mul(unlin(temp.mul(gain))))))); });
    });
    const px = screenCoordinate.xy.div(max(1, dpr)).toVar(), whole = floor(px).add(0.5).toVar();
    c.assign(max(vec3(dot(mixR, c), dot(mixG, c), dot(mixB, c)), 0));
    If(N('digital').greaterThan(0), () => {
      const fine = vec3(tile(whole, 0).a, tile(whole.add(vec2(37, 11)), 0).a, tile(whole.add(vec2(5, 71)), 0).a).toVar(), blot = tile(px.div(2.6), 1).rgb, P = N('process');
      // A camera fills in two of three colours at each pixel, so colour noise is coarse.
      // Noise reduction takes the fine noise and leaves the blotches.
      const noise = mix(vec3(fine.g).mul(P.mul(-0.8).add(1)), fine.mul(P.mul(-0.5).add(0.6)).add(blot.mul(0.9)), N('chroma'));
      const spread = sqrt(c.mul(shot).add(read)).toVar();
      c.addAssign(noise.mul(spread));
      // Rows read together share an error.
      c.addAssign(tile(vec2(floor(px.y).mul(7).add(0.5), 0.5), 0).a.mul(spread.g).mul(N('band')).mul(0.35));
      If(N('hot').greaterThan(0).and(h21(whole).greaterThan(N('hot').mul(-0.0016).add(1))), () => {
        c.assign(mix(c, vec3(h21(whole.add(3.1)), h21(whole.add(7.7)), h21(whole.add(1.3))).mul(1.5), 0.9));
      });
      c.assign(min(c, 1));
    });
    const k = unlin(c).toVar();
    If(N('hal').mul(N('film').oneMinus()).greaterThan(0), () => {
      // With no medium, the halation is the finish's own: Star Chart's.
      const lod = log2(max(srcSize.y.mul(FINISH.halReach).mul(N('halo').mul(4).add(1)), 1)).toVar();
      const bl = pic(src, p, lod).rgb.add(pic(src, p, lod.add(1.5)).rgb).mul(0.5).mul(pow(gain, 1 / 2.2));
      const bright = max(dot(bl, LUMA).sub(N('knee').mul(N('halo').mul(-0.8).add(1))), 0).mul(FINISH.halGain);
      k.addAssign(tint.mul(exp(bright.mul(-0.8)).oneMinus()).mul(N('hal').mul(FINISH.hal)).mul(halOut));
    });
    const d = curve(k, 0.25).toVar();
    If(N('film').mul(N('grain')).greaterThan(0), () => {
      // Two sizes of clump, at a spread of 1 together.
      const size = N('size'), g = vec3(0).toVar();
      If(size.greaterThan(1.02), () => { g.assign(tile(px.div(size), 0).rgb.mul(0.8).add(tile(px.div(size).mul(1.9), 1).rgb.mul(0.6))); }).Else(() => { g.assign(tile(whole, 0).rgb); });
      // The layers lie on top of one another, so part of the grain is common.
      d.addAssign(mix(mix(g, vec3(g.g), 0.25), vec3(g.g), N('mono')).mul(curve(k, 0.75)).mul(N('grain')));
    }).ElseIf(N('star').greaterThan(0), () => { d.addAssign(tile(whole, 0).a.mul(N('star'))); });
    If(N('dusty').greaterThan(0), () => {
      Loop(DUST_N, ({ i }) => {
        const D = dustAt.element(i).toVar(), as = dustAs.element(i).toVar();
        If(as.y.notEqual(0), () => {
          const e0 = at.sub(D.xy).mul(vec2(asp, 1)).toVar(), s = D.z, t = D.w, hit = float(0).toVar();
          const e = vec2(e0.x.mul(cos(t)).add(e0.y.mul(sin(t))), e0.y.mul(cos(t)).sub(e0.x.mul(sin(t)))).toVar();
          If(as.x.greaterThan(1.5), () => {
            hit.assign(cut(0.0004, 0.0013, abs(e0.x.add(sin(at.y.mul(9).add(t)).mul(0.0008)))).mul(step(0.35, h21(vec2(floor(at.y.mul(60)), t)))));
          }).ElseIf(as.x.greaterThan(0.5), () => {
            hit.assign(cut(0.0006, 0.0016, abs(e.y.sub(sin(t.mul(3)).mul(e.x).mul(e.x).mul(14)).sub(sin(e.x.mul(90).add(t)).mul(0.002)))).mul(step(abs(e.x), s)));
          }).Else(() => {
            const w = atan(e.y, e.x);
            hit.assign(cut(s.mul(0.7), s, length(e).mul(sin(w.mul(3).add(t)).mul(0.35).add(sin(w.mul(5).add(t.mul(2))).mul(0.2)).add(1))));
          });
          d.assign(mix(d, vec3(as.y.greaterThan(0).select(float(0.96), float(0.04))), hit.mul(abs(as.y))));
        });
      });
    });
    // Star Chart's dirt, near the one light the toy names.
    If(N('sunK').greaterThan(0), () => {
      const o = uv(), over = sunR.greaterThan(0).select(smoothstep(sunR, sunR.mul(1.15), sun).mul(0.75).add(0.25), float(1));
      const smudge = dirtT.sample(vec2(o.x.mul(min(asp, 2)).mul(0.5), o.y)).level(0).r.add(dirtT.sample(o).level(0).g).mul(over);
      const sl = exp(max(sun.sub(sunR), 0).div(N('fall')).negate()).mul(0.8).add(0.05).mul(N('sunK'));
      d.addAssign(sunCol.mul(smudge).mul(exp(sl.mul(-0.8)).oneMinus()).mul(N('dirt').mul(FINISH.dirt)));
    });
    d.assign(mix(d, vec3(1, 0.98, 0.94), min(1, smoothstep(0.75, 1.02, dot(d, vec3(0.3, 0.55, 0.15))).mul(FINISH.roll).mul(N('roll')))));
    return vec4(clamp(d, 0, 1), pic(src, p).a);
  })());

  let curveKey = '', lensKey = '', linesKey = '', lines = [], s = lensShot(LENS_OFF, 1);
  const set = values => { for (const k in values) N(k).value = values[k]; };
  const to = (target, p) => { renderer.setRenderTarget(target); p.render(); };
  return {
    /** Draws the finished frame to the screen. */
    draw(f: CamFrame, med: FilmMedium, lens: LensLook) {
      const { w, h, ratio, finish } = f, L = f.lights[0], asp = w / h, lk = JSON.stringify(lens) + asp;
      if (lk !== lensKey) { lensKey = lk; linesKey = ''; kept.clear(); s = lensShot(lens, asp); }
      const ck = [med.body, med.stock, med.push, med.print, med.fade, med.soft].join();
      if (ck !== curveKey) {
        curveKey = ck;
        const px = toneCurve(med), half = curveTex.image.data;
        for (let i = 0; i < px.length; i++) half[i] = G.DataUtils.toHalfFloat(px[i]);
        curveTex.needsUpdate = true;
      }
      if (s.smudge > 0 && !dirty) { dirty = true; grimeTex.image.data.set(lensGrime()); grimeTex.needsUpdate = true; }
      const body = bodyShot(med, finish, w / Math.max(ratio, 0.1), f.tint), gate = filmGate(f.now, med, f.look, f.still);
      const diag = Math.hypot(asp, 1), k = Math.min(0.5, GLARE_H / h), gw = Math.max(1, Math.round(w * k)), gh = Math.max(1, Math.round(h * k));
      bank.next();
      const P = packFlares(pack, s, lens, f.lights, asp, kept, bank.layer);
      // Old looks would pile up while a knob moves.
      if (kept.size > 32) kept.clear();
      // What the highlights draw, and what needs the bright light at all.
      const all = !s.named, ghosts = all && s.ghostOn, skin = body.film && body.hal > 0, glows = s.mist > 0 || s.haze > 0;
      const light = ghosts || all && s.rays.length > 0 || glows || s.smudge > 0 || skin || body.smear > 0, veiled = ghosts || all && s.rays.length > 0 || glows || P.ghosts > 0;
      src.value = f.src;
      srcSize.value.set(w, h);
      hotSize.value.set(gw, gh);
      Q.value.set(2 * asp / diag, 2 / diag);
      dist.value.set(...s.dist);
      wide.value.set(...s.wide);
      set({ lens: s.on ? 1 : 0, distK: s.distK, bend: s.bend, fit: s.fit, mist: s.mist, glareH: gh * diag / 2, asp, oval: s.oval });
      const used = { key: P.lights, at: P.lights, col: P.lights, amt: P.lights, opt: P.lights, look: P.lights, style: P.lights, cinema: P.lights, rayA: P.rays, rayB: P.rays, rayC: P.rays, starA: P.stars, starB: P.stars, ghostA: P.ghosts, ghostB: P.ghosts, ghostBand: P.ghosts, ghostRim: P.ghosts, ghostStop: P.ghosts };
      for (const key of PACKED) for (let i = 0; i < used[key]; i++) K4[key].array[i].fromArray(P[key], i * 4);
      set({
        keys: P.lights, rays: P.rays, stars: P.stars, ghostN: P.ghosts, bare: all ? P.lights : 0, formula: P.formula ? 1 : 0, all: ghosts ? 1 : 0, glow: veiled ? 1 : 0,
        blade: s.iris[0], round: s.iris[1], ghostCa: s.ghostCa, px: 0.8 / h, hotLod: Math.max(0, Math.log2(h / gh) - 1),
      });
      grit.value.set(...s.dirt);
      const fit = (t, part = 1) => { const x = Math.max(1, Math.round(gw * part)), y = Math.max(1, Math.round(gh * part)); if (t.width !== x || t.height !== y) t.setSize(x, y); return t; };
      if (light) {
        to(fit(hot), hotPipe);
        // A pass cannot read the texture it draws to, so each level lands in a target first.
        for (let i = 1, top = Math.min(GLOW_LEVELS, Math.floor(Math.log2(Math.max(gw, gh)))); i <= top; i++) {
          const t = steps[i - 1], from = i > 1 ? steps[i - 2] : hot, tw = Math.max(1, gw >> i), th = Math.max(1, gh >> i);
          if (t.width !== tw || t.height !== th) t.setSize(tw, th);
          downT.value = from.texture;
          downSize.value.set(from.width, from.height);
          to(t, downPipe);
          renderer.copyTextureToTexture(t.texture, hot.texture, null, null, 0, i);
        }
      }
      if (light || veiled) {
        const glow = lensGlow(s, skin ? body.hal : 0, body.reach, gw, gh);
        for (const i of levels) { N(`veil${i}`).value = glow.veil[i]; N(`lit${i}`).value = glow.lit[i]; N(`skin${i}`).value = glow.skin[i]; }
        if (ghosts) {
          for (let i = 0; i < LENS_TAPS; i++) taps.array[i].set(s.taps[i * 2], s.taps[i * 2 + 1]);
          s.ghosts.forEach((g, i) => { ghost.array[i].set(...g.rgb, 1); ghostB.array[i].set(g.m, g.b); });
          to(fit(ghostRt, 0.5), ghostPipe);
        }
        if (veiled) to(fit(veil), veilPipe);
        if (s.smudge > 0 || skin) to(fit(wideRt), glowPipe);
        // Each ray widens blur by blur, then one pass adds all its blurs to the veil.
        if (all && s.rays.length) {
          if (`${gh}` !== linesKey) { linesKey = `${gh}`; lines = lensLines(s.rays, gh); }
          fit(veil2);
          for (const l of lines) {
            const x = Math.cos(l.a) / gw, y = Math.sin(l.a) / gh;
            N('area').value = l.area;
            l.px.forEach((px, i) => {
              lineT.value = i ? blurs[i - 1].texture : hot.texture;
              lineStep.value.set(x * px, y * px);
              N('cut').value = i ? 0 : 2.4;
              to(fit(blurs[i]), linePipe);
              blurK.array[i].set(...l.rgb[i], 0);
            });
            set({ steps: l.px.length, fan: l.fan });
            orders.value.set(...l.orders);
            gap.value.set(x * l.gap, y * l.gap);
            sumT.value = veil.texture;
            to(veil2, sumPipe);
            [veil, veil2] = [veil2, veil];
          }
        }
        veilT.value = veil.texture;
      }
      rims.value.set(...s.rims);
      ca.value.set(...s.ca);
      vig.value.set(...s.vig);
      blur.value.set(...s.blur);
      for (let i = 0; i < LENS_BLUR; i++) few.array[i].set(s.few[i * 2], s.few[i * 2 + 1]);
      // The gate's y runs down; these points run up.
      weave.value.set(gate.x * ratio / w, -gate.y * ratio / h);
      // The grain moves on 24 times a second, and holds still for reduced motion.
      const frame = f.still ? 0 : Math.floor(f.now / 1000 * FINISH.grainFps), toss = i => { const x = Math.sin(frame * 12.9898 + i * 78.233) * 43758.5453; return Math.floor((x - Math.floor(x)) * TILE_N) / TILE_N; };
      hop[0].value.set(toss(1), toss(2));
      hop[1].value.set(toss(3), toss(4));
      const dust = filmDust(f.now, med, f.look, f.still);
      for (let i = 0; i < DUST_N; i++) { dustAt.array[i].fromArray(dust.at, i * 4); dustAs.array[i].fromArray(dust.as, i * 2); }
      mixR.value.fromArray(body.mix, 0);
      mixG.value.fromArray(body.mix, 3);
      mixB.value.fromArray(body.mix, 6);
      temp.value.set(...body.temp);
      tint.value.set(...body.tint);
      shot.value.set(...body.shot);
      read.value.set(...body.read);
      sunCol.value.set(...(L?.col ?? [1, 1, 1]));
      sunAt.value.set(...(L ? lensPlace(s, L.at, asp) : [-9, -9]));
      set({
        light: light ? 1 : 0, film: body.film ? 1 : 0, digital: body.digital ? 1 : 0, dusty: med.body === 1 && med.dust > 0 ? 1 : 0,
        gain: gate.gain, split: finish.split, hal: body.hal, knee: f.knee, halo: med.halo, smudge: s.smudge,
        softPx: body.blur, smear: body.smear, grain: body.grain, size: body.size, mono: body.mono ? 1 : 0, chroma: body.chroma, band: body.band, hot: body.hot, process: body.process, codec: body.codec,
        star: body.film || body.digital ? 0 : finish.grain * FINISH.grain, dirt: finish.dirt, sunK: L && L.k > 0 ? L.k : 0, sunR: L?.r ?? 0,
        fall: L?.fall || FINISH.dirtFall, halOut: L?.r ? L.halOut ?? 1 : 1, roll: finish.roll, dpr: ratio, asp, halfPx: diag / 2 * h,
      });
      renderer.setRenderTarget(null);
      finalPipe.render();
    },
    dispose() {
      for (const t of [hot, wideRt, ...steps, ghostRt, ...blurs, veil, veil2, starTex, tileTex, curveTex, grimeTex]) t.dispose();
      for (const p of [hotPipe, downPipe, glowPipe, ghostPipe, veilPipe, linePipe, sumPipe, finalPipe]) p.dispose?.();
    },
  };
}
export type Filmcam = ReturnType<typeof makeFilmcam>;
