// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// Film on WebGPURenderer, in TSL. The values and the maths live in film.ts.
// The toy passes the three/tsl and three/webgpu namespaces; this file imports none.
//
// Use:
//   const film = makeFilm(TSL, GPU, renderer, { camera, depth: scenePass.getTextureNode('depth') });
//   film.set(filmLook({ shutter: 0.4 }));
//   if (filmDue(now, last, film.look.fps)) {
//     renderer.setRenderTarget(film.frame()); // draw the finished frame, in display colour
//     pipe.render();
//     film.render(now);
//   }
// The depth node must come from the pass that draws into frame().
// Each pixel's place a frame ago comes from the depth and the last camera.
// The blur runs along that move; the last frame blends back.
//
// The finish, Star Chart's final pass: colour split, halation, lens dirt, roll-off and grain.
//   const fin = makeFinish(TSL, GPU, renderer);
//   const out = Fn(() => fin.node(p => renderOutput(sceneTex.sample(p)), bloomLuma))();
//   fin.prepare(performance.now(), reduced()); pipe.render();
import { FILM, FILM_TAPS, FINISH, filmLook, filmStale, type FilmLook } from './film.js';

export type Film = {
  /** The look now set. */
  readonly look: FilmLook;
  /** The blended frame, as a texture node: sample it in a pipeline of your own. */
  shown: unknown;
  set(look: FilmLook): void;
  /** Sizes the buffers to the drawing buffer and returns the target to draw the frame into. */
  frame(): unknown;
  /** Blurs and blends the frame in frame(); now is in ms. show false keeps it off the screen. */
  render(now: number, show?: boolean): void;
  /** Drops the last frame: the next one has no blend and no blur. */
  reset(): void;
  dispose(): void;
};

type Options = {
  camera: { matrixWorld; matrixWorldInverse; projectionMatrix; projectionMatrixInverse };
  /** The scene pass's depth texture node. */
  depth: { sample(uv: unknown): { r: unknown } };
  /** A render target to share, so two Films read one frame. */
  input?: unknown;
  /** A look on the colour in the show pass only, such as grain or halation; it never feeds back. */
  grade?: (rgb: unknown) => unknown;
};

export function makeFilm(T, G, renderer, opts: Options): Film {
  const { Fn, uniform, texture, uv, vec2, vec3, vec4, fract, dot, mix, getViewPosition, getScreenPosition, screenCoordinate } = T;
  const { camera } = opts;
  const rt = () => new G.RenderTarget(1, 1, { depthBuffer: false, type: G.HalfFloatType });
  const input = opts.input ?? rt();
  const hist = [rt(), rt()];
  const buf = new G.Vector2();
  let look = filmLook(FILM), k = 0, on = false, at = 0;
  const src = texture(input.texture), prev = texture(hist[1].texture), shown = texture(hist[0].texture);
  const projInv = uniform(new G.Matrix4()), camWorld = uniform(new G.Matrix4()), prevView = uniform(new G.Matrix4()), prevProj = uniform(new G.Matrix4());
  const blend = uniform(0), shutter = uniform(0);
  const node = Fn(() => {
    const u = uv();
    const vp = getViewPosition(u, opts.depth.sample(u).r, projInv);
    const was = getScreenPosition(prevView.mul(camWorld.mul(vec4(vp, 1))).xyz, prevProj);
    const move = u.sub(was).mul(shutter);
    // Interleaved gradient noise offsets each pixel's taps, so no ghost copies show.
    const j = fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715)).mul(52.9829189));
    let sum = vec3(0);
    for (let i = 0; i < FILM_TAPS; i++) sum = sum.add(src.sample(u.sub(move.mul(j.add(i).div(FILM_TAPS)))).rgb);
    return vec4(mix(sum.div(FILM_TAPS), prev.sample(u).rgb, blend), 1);
  })();
  const pipe = new G.RenderPipeline(renderer, node);
  pipe.outputColorTransform = false;
  const rgb = shown.sample(uv()).rgb;
  const out = new G.RenderPipeline(renderer, vec4(opts.grade ? opts.grade(rgb) : rgb, 1));
  out.outputColorTransform = false;
  const keepCamera = () => { prevView.value.copy(camera.matrixWorldInverse); prevProj.value.copy(camera.projectionMatrix); };

  return {
    get look() { return look; },
    shown,
    set(next) { look = next; },
    frame() {
      renderer.getDrawingBufferSize(buf);
      if (input.width !== buf.x || input.height !== buf.y) { input.setSize(buf.x, buf.y); on = false; }
      for (const t of hist) if (t.width !== buf.x || t.height !== buf.y) { t.setSize(buf.x, buf.y); on = false; }
      return input;
    },
    render(now, show = true) {
      if (filmStale(now, at)) on = false;
      at = now;
      // The first frame has no last frame: no blend, no blur.
      if (!on) keepCamera();
      blend.value = on ? look.blend : 0;
      shutter.value = look.shutter;
      projInv.value.copy(camera.projectionMatrixInverse);
      camWorld.value.copy(camera.matrixWorld);
      prev.value = hist[k ^ 1].texture;
      renderer.setRenderTarget(hist[k]);
      pipe.render();
      shown.value = hist[k].texture;
      renderer.setRenderTarget(null);
      if (show) out.render();
      k ^= 1;
      on = true;
      keepCamera();
    },
    reset() { on = false; at = 0; },
    dispose() {
      pipe.dispose?.(); out.dispose?.();
      for (const t of hist) t.dispose();
      if (!opts.input) input.dispose();
    },
  };
}

/** The film finish's amounts, each 1 at Star Chart's look and 0 off. */
export type Finish = {
  grain: { value: number }; split: { value: number }; hal: { value: number }; dirt: { value: number }; roll: { value: number };
  /** The light that lights the dirt: its place in screen UV, its strength and its colour. */
  sunAt: { value: { set(x: number, y: number): unknown } }; sunK: { value: number }; sunCol: { value: { set(r: number, g: number, b: number): unknown } };
  /** Builds the finished colour. Call it inside Fn(). */
  node(sample: (p: unknown) => unknown, bright?: unknown, mid?: (c: unknown) => unknown): unknown;
  /** Before each frame: bakes the dirt once, moves the grain on. still holds the grain, for reduced motion. */
  prepare(nowMs: number, still?: boolean): void;
  dispose(): void;
};

/**
 * The film finish on WebGPURenderer: colour split, halation, lens dirt, highlight roll-off and grain, in one pass.
 * Star Chart's final pass is the source; Planetarium's post.ts is the port this follows word for word.
 * sample(p) gives the display colour at screen UV p (apply renderOutput there); bright is the light's luminance
 * at this pixel for the halation, such as a bloom chain's; mid runs between the dirt and the roll-off.
 */
export function makeFinish(T, G, renderer): Finish {
  const { Fn, uniform, uv, vec2, vec3, vec4, float, uint, fract, floor, dot, mix, smoothstep, exp, length, min, max, clamp, sqrt, log, cos, screenUV, screenSize, screenCoordinate, texture } = T;
  const grain = uniform(1), split = uniform(1), hal = uniform(1), dirt = uniform(1), roll = uniform(1), time = uniform(0), dpr = uniform(1);
  const sunAt = uniform(new G.Vector2(-9, -9)), sunK = uniform(0), sunCol = uniform(new G.Vector3());
  const halTint = uniform(new G.Vector3(...FINISH.halTint));
  const LUMA = vec3(0.2126, 0.7152, 0.0722);
  // PCG3D (Jarzynski and Olano 2020): three independent 32-bit draws.
  // The last z step is left out: only x and y are read.
  const pcg3 = (a, b, c) => {
    const M = uint(1664525), A = uint(1013904223), S = uint(16);
    const x = a.mul(M).add(A).toVar(), y = b.mul(M).add(A).toVar(), z = c.mul(M).add(A).toVar();
    x.addAssign(y.mul(z)); y.addAssign(z.mul(x)); z.addAssign(x.mul(y));
    x.assign(x.bitXor(x.shiftRight(S))); y.assign(y.bitXor(y.shiftRight(S))); z.assign(z.bitXor(z.shiftRight(S)));
    x.addAssign(y.mul(z)); y.addAssign(z.mul(x));
    return [x, y];
  };
  // Star Chart's value noise and its four-octave fbm, for the dirt.
  const h13 = p0 => {
    const p = fract(p0.mul(0.1031)).toVar();
    p.addAssign(dot(p, p.zyx.add(31.32)));
    return fract(p.x.add(p.y).mul(p.z));
  };
  const vn = p => {
    const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3));
    const h = (x, y, z) => h13(i.add(vec3(x, y, z)));
    return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), f.x), mix(h(0, 1, 0), h(1, 1, 0), f.x), f.y),
      mix(mix(h(0, 0, 1), h(1, 0, 1), f.x), mix(h(0, 1, 1), h(1, 1, 1), f.x), f.y), f.z);
  };
  const fbm = p0 => {
    let s = float(0), p = p0, a = 0.5;
    for (let k = 0; k < 4; k++) { s = s.add(vn(p).mul(a)); p = p.mul(2.03).add(7.1); a *= 0.5; }
    return s;
  };
  // The dirt bakes once at 512 x 512: smudges in red, fine specks in green.
  const dirtRT = new G.RenderTarget(512, 512, { depthBuffer: false });
  const bake = new G.NodeMaterial();
  bake.fragmentNode = Fn(() => {
    const u = uv();
    const lo = smoothstep(0.5, 0.8, fbm(vec3(u.mul(vec2(6, 3)), 11))).mul(0.7);
    const hi = smoothstep(0.78, 0.95, fbm(vec3(u.mul(18), 13)));
    return vec4(lo, hi, 0, 1);
  })();
  const bakeQ = new G.QuadMesh(bake);
  let baked = false;

  return {
    grain, split, hal, dirt, roll, sunAt, sunK, sunCol,
    node(sample, bright = float(0), mid = c => c) {
      // The lens splits colour toward the frame's edge: red out, blue in, 1.4 times as far.
      const u = uv();
      const ca = u.sub(0.5).mul(split.mul(FINISH.split));
      const r = sample(u.add(ca)), g = sample(u), b = sample(u.sub(ca.mul(1.4)));
      // Halation: the film's red glow round bright light.
      const ch = vec3(r.r, g.g, b.b).add(halTint.mul(float(1).sub(exp(bright.mul(-0.8)))).mul(hal.mul(FINISH.hal)));
      // Lens dirt: smudges on the glass catch the source's light near it.
      const s = screenUV, asp = screenSize.x.div(screenSize.y), d = texture(dirtRT.texture);
      const smudge = d.sample(vec2(s.x.mul(min(asp, 2)).mul(0.5), s.y)).r.add(d.sample(s).g);
      const sl = exp(length(s.sub(sunAt).mul(vec2(asp, 1))).div(-FINISH.dirtFall)).mul(0.8).add(0.05).mul(sunK);
      const c = mid(ch.add(sunCol.mul(smudge).mul(float(1).sub(exp(sl.mul(-0.8)))).mul(dirt.mul(FINISH.dirt))));
      // Highlights roll off to white, as on film.
      const lum = dot(c, vec3(0.3, 0.55, 0.15));
      const cw = mix(c, vec3(1, 0.98, 0.94), smoothstep(0.75, 1.02, lum).mul(FINISH.roll).mul(roll));
      // One CSS pixel a grain; an integer hash per grain and frame never repeats.
      const gi = floor(screenCoordinate.xy.div(max(dpr, 1)));
      const [gx, gy] = pcg3(uint(gi.x), uint(gi.y), uint(floor(time.mul(FINISH.grainFps))));
      // Box-Muller turns two uniform draws into one gaussian of unit spread.
      const S = uint(8);
      const ux = float(gx.shiftRight(S)).add(0.5).div(16777216), uy = float(gy.shiftRight(S)).add(0.5).div(16777216);
      const gr = clamp(sqrt(log(ux).mul(-2)).mul(cos(uy.mul(6.2831853))), -4, 4);
      return vec4(clamp(cw.add(gr.mul(FINISH.grain).mul(grain)), 0, 1), g.a);
    },
    prepare(nowMs, still = false) {
      if (!baked) {
        renderer.setRenderTarget(dirtRT);
        bakeQ.render(renderer);
        renderer.setRenderTarget(null);
        baked = true;
      }
      time.value = still ? 0 : nowMs / 1000;
      dpr.value = renderer.getPixelRatio();
    },
    dispose() { dirtRT.dispose(); bake.dispose?.(); },
  };
}
