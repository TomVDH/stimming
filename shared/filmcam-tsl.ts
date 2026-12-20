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
import { GLOW_LEVELS, GRIME_H, GRIME_W, KEY_GHOST, KEY_HOT, LENS_BLUR, LENS_GHOSTS, LENS_HOT, LENS_TAPS, LINE_TAPS, lensGlow, lensGrime, lensKeys, lensLines, lensPlace, lensShot } from './lens.js';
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
  const { Fn, If, Loop, uniform, uniformArray, texture, uv, vec2, vec3, vec4, float, floor, fract, dot, mix, smoothstep, step, exp, exp2, log2, pow, sqrt, abs, sin, cos, atan, mod, length, min, max, clamp, screenCoordinate } = T;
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
  let veil = rt(), veil2 = rt(), a = rt(), b = rt();
  const src = texture(hot.texture), hotT = texture(hot.texture), veilT = texture(veil.texture), lineT = texture(a.texture), sumT = texture(veil.texture), downT = texture(hot.texture), wideT = texture(wideRt.texture);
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
    const c = max(pic(src, warp(here())).rgb, 0).toVar(), m = max(c.r, max(c.g, c.b));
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
  // The lights the toy names: place, radius, strength. keys under 0 lets every highlight flare.
  const key = list(LENS_LIGHTS, G.Vector4), keyAt = list(LENS_LIGHTS, G.Vector4), keyCol = list(LENS_LIGHTS, G.Vector4);
  // A named light's ghost is the aperture itself, sharp to the size of the light.
  const iris = (q, b, soft1) => {
    const t = q.div(b).toVar(), half = N('blade').mul(0.5), flat = cos(half).div(cos(mod(atan(t.y, t.x), N('blade')).sub(half)));
    const r = length(t).div(mix(flat, 1, N('round'))).toVar();
    return smoothstep(soft1.oneMinus(), soft1.add(1), r).oneMinus().mul(smoothstep(0.55, 1, r).mul(0.4).add(0.6));
  };
  const veilPipe = pipe(Fn(() => {
    const at = here().toVar(), q = at.sub(0.5).mul(Q).toVar(), c = vec3(0).toVar();
    Loop(LENS_GHOSTS, ({ i }) => {
      const g4 = ghost.element(i), m = ghostB.element(i).x, blur = ghostB.element(i).y;
      // Glass spreads red and blue along the line through the centre.
      const part = k => m.sub(m.sub(1).mul(N('ghostCa')).mul(k));
      If(g4.y.greaterThan(0).and(N('keys').greaterThanEqual(0)), () => {
        for (let j = 0; j < LENS_LIGHTS; j++) {
          If(float(j).lessThan(N('keys')), () => {
            const K = key.element(j).toVar(), at2 = K.xy.sub(0.5).mul(Q).toVar(), soft1 = clamp(abs(m).mul(0.02).div(blur), 0.02, 0.5).toVar();
            const one = k => iris(q.sub(at2.mul(part(k))), blur, soft1);
            c.addAssign(vec3(one(0.09), one(0), one(-0.09)).mul(keyCol.element(j).xyz).mul(g4.xyz).mul(K.w.mul(KEY_GHOST)));
          });
        }
      }).ElseIf(g4.y.greaterThan(0), () => {
        // The taps stand this many texels apart, so the mip has no gaps.
        const lod = clamp(log2(blur.div(max(abs(m), 0.04)).mul(N('glareH')).mul(0.36)), 0, 7.5).toVar(), g = vec3(0).toVar();
        Loop({ start: 0, end: LENS_TAPS, name: 'k' }, ({ k }) => {
          const from = q.sub(taps.element(k).mul(blur)).toVar(), p = from.div(m).div(Q).add(0.5).toVar();
          const in2 = smoothstep(vec2(0), vec2(0.03), p).mul(smoothstep(vec2(0), vec2(0.03), p.oneMinus())), t = pic(hotT, p, lod).rgb.toVar();
          If(N('ghostCa').greaterThan(0), () => {
            t.x.assign(pic(hotT, from.div(part(0.09)).div(Q).add(0.5), lod).r);
            t.z.assign(pic(hotT, from.div(part(-0.09)).div(Q).add(0.5), lod).b);
          });
          g.addAssign(t.mul(in2.x).mul(in2.y));
        });
        c.addAssign(g.div(LENS_TAPS).mul(g4.xyz));
      });
    });
    for (const i of levels) If(N(`veil${i}`).greaterThan(0), () => { c.addAssign(soft(at, i).mul(N(`veil${i}`))); });
    return vec4(c, 1);
  })());

  const lineStep = v2(), lineTint = v3(1, 1, 1);
  // The named lights alone, each a dot or a strip: what stands behind one gives no streak.
  const named = p => {
    const c = vec3(0).toVar();
    for (let i = 0; i < LENS_LIGHTS; i++) {
      If(float(i).lessThan(N('keys')), () => {
        const K = key.element(i).toVar(), A = keyAt.element(i).toVar(), d = p.sub(K.xy).mul(vec2(N('asp'), 1)).toVar(), u = vec2(cos(A.z), sin(A.z)).toVar();
        d.subAssign(u.mul(clamp(dot(d, u), A.y.negate(), A.y)));
        c.addAssign(keyCol.element(i).xyz.mul(K.w).div(K.z).mul(smoothstep(K.z.mul(0.5), K.z, length(d)).oneMinus()));
      });
    }
    return c.mul(KEY_HOT);
  };
  const linePipe = pipe(Fn(() => {
    const at = here(), c = vec3(0).toVar();
    const tap = p0 => {
      const p = p0.toVar(), in2 = step(vec2(0), p).mul(step(p, vec2(1))), t = pic(lineT, p).rgb.sub(N('cut')).toVar();
      // The mean round a wide light is as bright as the light.
      If(N('area').greaterThan(0), () => { t.subAssign(pic(hotT, p, float(4.5)).rgb.mul(N('area'))); });
      // Only the first pass reads the lights; the rest read the pass before.
      If(N('mask').greaterThan(0), () => { t.assign(named(p)); });
      return max(t, 0).mul(in2.x).mul(in2.y);
    };
    // Each tap is one order of diffraction, and an order stands further out in red than in blue.
    If(N('fan').greaterThan(0), () => {
      Loop({ start: -LINE_TAPS, end: LINE_TAPS, condition: '<=' }, ({ i }) => {
        const n = float(i), s = lineStep.mul(n).toVar(), red = s.mul(N('fan').mul(0.3).add(1)), blue = s.mul(N('fan').mul(-0.25).add(1));
        c.addAssign(vec3(tap(at.add(red)).r, tap(at.add(s)).g, tap(at.add(blue)).b).mul(exp(n.mul(n).mul(N('fall1')).negate())));
      });
    }).Else(() => {
      Loop({ start: -LINE_TAPS, end: LINE_TAPS, condition: '<=' }, ({ i }) => {
        const n = float(i);
        c.addAssign(tap(at.add(lineStep.mul(n))).mul(exp(n.mul(n).mul(N('fall1')).negate())));
      });
    });
    return vec4(c.mul(N('norm')), 1);
  })());
  const sumPipe = pipe(Fn(() => vec4(pic(sumT, here()).rgb.add(pic(lineT, here()).rgb.mul(lineTint)), 1))());

  /* ---------- the last pass ---------- */
  const rims = v4(0, 2, 0, 2), ca = v2(), vig = v2(), blur = v2(), weave = v2(), sunAt = v2(-9, -9), hop = [v2(), v2()];
  const flareK = v3(), optics = v4(), look = v4(1, 1, 1, 1), style = v4(), grit = v4(1, 1, 0, 1);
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
    If(N('light').greaterThan(0), () => {
      // Diffusion takes from the sharp picture what it spreads.
      c.mulAssign(N('mist').mul(-0.22).add(1));
      // Much glare folds over, so it never hides the picture.
      const glare = pic(veilT, at).rgb.mul(gain).toVar();
      c.addAssign(glare.div(max(glare.r, max(glare.g, glare.b)).mul(0.9).add(1)));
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
    If(N('flare').greaterThanEqual(0), () => {
      // The formula flare, at each light the toy names.
      const add = vec3(0).toVar();
      for (let i = 0; i < LENS_LIGHTS; i++) {
        If(float(i).lessThan(N('keys')), () => {
          const K = key.element(i).toVar(), A = keyAt.element(i).toVar(), col = keyCol.element(i).xyz.toVar();
          const one = F.lens(at, K.xy, asp, col, A.w, flareK, vec4(A.xyz, N('tint')), optics, 0, look, style, vec4(N('ghostSize'), 0, 48, 0));
          add.addAssign(one.add(col.mul(F.ring(F.offset(at, K.xy, asp, A.w))).mul(N('ring'))).mul(K.w));
        });
      }
      // Spherical screens on in display light. Buoy Business adds in linear light.
      If(N('flare').lessThan(0.5), () => { c.assign(max(c, lin(F.screen(unlin(c), add.mul(pow(gain, 1 / 2.2)))))); }).Else(() => { c.addAssign(add.mul(gain)); });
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

  let curveKey = '', lensKey = '', s = lensShot(LENS_OFF, 1);
  const set = values => { for (const k in values) N(k).value = values[k]; };
  const to = (target, p) => { renderer.setRenderTarget(target); p.render(); };
  return {
    /** Draws the finished frame to the screen. */
    draw(f: CamFrame, med: FilmMedium, lens: LensLook) {
      const { w, h, ratio, finish } = f, L = f.lights[0], asp = w / h, lk = JSON.stringify(lens) + asp;
      if (lk !== lensKey) { lensKey = lk; s = lensShot(lens, asp); }
      const ck = [med.body, med.stock, med.push, med.print, med.fade, med.soft].join();
      if (ck !== curveKey) {
        curveKey = ck;
        const px = toneCurve(med), half = curveTex.image.data;
        for (let i = 0; i < px.length; i++) half[i] = G.DataUtils.toHalfFloat(px[i]);
        curveTex.needsUpdate = true;
      }
      if (s.smudge > 0 && !dirty) { dirty = true; grimeTex.image.data.set(lensGrime()); grimeTex.needsUpdate = true; }
      const body = bodyShot(med, finish, w / Math.max(ratio, 0.1), f.tint), gate = filmGate(f.now, med, f.look, f.still);
      const light = s.light || body.film && body.hal > 0 || body.smear > 0, diag = Math.hypot(asp, 1);
      const k = Math.min(0.5, GLARE_H / h), gw = Math.max(1, Math.round(w * k)), gh = Math.max(1, Math.round(h * k));
      src.value = f.src;
      srcSize.value.set(w, h);
      hotSize.value.set(gw, gh);
      Q.value.set(2 * asp / diag, 2 / diag);
      dist.value.set(...s.dist);
      wide.value.set(...s.wide);
      set({ lens: s.on ? 1 : 0, distK: s.distK, bend: s.bend, fit: s.fit, mist: s.mist, glareH: gh * diag / 2, asp });
      const keys = lensKeys(s, f.lights, asp), fl = s.flare;
      keys.forEach((l, i) => { key.array[i].set(l.x, l.y, l.r, l.k); keyAt.array[i].set(l.kind, l.len, l.turn, l.size * (fl?.size ?? 1)); keyCol.array[i].set(...l.col, 0); });
      set({ keys: s.named ? keys.length : -1, blade: s.iris[0], round: s.iris[1], ghostCa: s.ghostCa, flare: fl ? fl.model : -1 });
      if (fl) {
        set({ ghostSize: fl.ghostSize, ring: fl.ring, tint: fl.tint });
        flareK.value.set(...fl.k);
        optics.value.set(...fl.optics, 0);
        look.value.set(...fl.look);
        style.value.set(fl.model, fl.style[0], 0.5, fl.style[1]);
      }
      grit.value.set(...s.dirt);
      if (light) {
        for (const t of [hot, veil, veil2, wideRt, a, b]) if (t.width !== gw || t.height !== gh) t.setSize(gw, gh);
        for (let i = 0; i < LENS_TAPS; i++) taps.array[i].set(s.taps[i * 2], s.taps[i * 2 + 1]);
        s.ghosts.forEach((g, i) => { ghost.array[i].set(...g.rgb, 1); ghostB.array[i].set(g.m, g.b); });
        to(hot, hotPipe);
        // A pass cannot read the texture it draws to, so each level lands in a target first.
        for (let i = 1, top = Math.min(GLOW_LEVELS, Math.floor(Math.log2(Math.max(gw, gh)))); i <= top; i++) {
          const t = steps[i - 1], from = i > 1 ? steps[i - 2] : hot, tw = Math.max(1, gw >> i), th = Math.max(1, gh >> i);
          if (t.width !== tw || t.height !== th) t.setSize(tw, th);
          downT.value = from.texture;
          downSize.value.set(from.width, from.height);
          to(t, downPipe);
          renderer.copyTextureToTexture(t.texture, hot.texture, null, null, 0, i);
        }
        const glow = lensGlow(s, body.film ? body.hal : 0, body.reach, gw, gh);
        for (const i of levels) { N(`veil${i}`).value = glow.veil[i]; N(`lit${i}`).value = glow.lit[i]; N(`skin${i}`).value = glow.skin[i]; }
        to(veil, veilPipe);
        if (s.smudge > 0 || body.film && body.hal > 0) to(wideRt, glowPipe);
        // Each line widens pass by pass, and each pass adds to the veil.
        for (const l of lensLines(s, asp, gh)) {
          let from = hot.texture;
          set({ fall1: l.fall, norm: l.norm });
          for (const [i, { px, rgb }] of l.passes.entries()) {
            lineT.value = from;
            lineStep.value.set(Math.cos(l.a) * px / gw, Math.sin(l.a) * px / gh);
            N('cut').value = i ? 0 : 2.4;
            N('fan').value = i === l.passes.length - 1 ? l.ca : 0;
            N('area').value = i ? 0 : l.area;
            N('mask').value = !i && s.named ? 1 : 0;
            to(a, linePipe);
            lineT.value = a.texture;
            sumT.value = veil.texture;
            lineTint.value.set(...rgb);
            to(veil2, sumPipe);
            [veil, veil2] = [veil2, veil];
            from = a.texture;
            [a, b] = [b, a];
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
        oval: s.oval, gain: gate.gain, split: finish.split, hal: body.hal, knee: f.knee, halo: med.halo, smudge: s.smudge,
        softPx: body.blur, smear: body.smear, grain: body.grain, size: body.size, mono: body.mono ? 1 : 0, chroma: body.chroma, band: body.band, hot: body.hot, process: body.process, codec: body.codec,
        star: body.film || body.digital ? 0 : finish.grain * FINISH.grain, dirt: finish.dirt, sunK: L && L.k > 0 ? L.k : 0, sunR: L?.r ?? 0,
        fall: L?.fall || FINISH.dirtFall, halOut: L?.r ? L.halOut ?? 1 : 1, roll: finish.roll, dpr: ratio, asp, halfPx: diag / 2 * h,
      });
      renderer.setRenderTarget(null);
      finalPipe.render();
    },
    dispose() {
      for (const t of [hot, wideRt, ...steps, veil, veil2, a, b, tileTex, curveTex, grimeTex]) t.dispose();
      for (const p of [hotPipe, downPipe, glowPipe, veilPipe, linePipe, sumPipe, finalPipe]) p.dispose?.();
    },
  };
}
export type Filmcam = ReturnType<typeof makeFilmcam>;
