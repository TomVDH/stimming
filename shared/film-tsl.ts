// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// Film on WebGPURenderer, in TSL. The values and the maths live in film.ts.
// The toy passes the three/tsl and three/webgpu namespaces; this file imports none.
//
// A toy calls makeToyFilm(): shutter and finish in one Film, as film-gl.ts.
// makeFilm() and makeFinish() below are its two parts.
//
//   const film = makeToyFilm(TSL, GPU, renderer, { toy: 'deepfield', camera, dist: () => d });
//   film.set(filmOn ? film.look : null);
//   if (film.on && !clock.due(now)) return;          // clock = filmClock(film.look.fps)
//   renderer.setRenderTarget(film.frame(now));       // null while Film is off: the screen
//   pipe.render();                                   // the finished frame, in display colour
//   film.render(now);
//
// finish 'show' (default) adds the finish after the shutter, only while Film is on.
// finish 'frame': the toy builds film.finishNode() into its own frame.
// That finish stays on with Film off, for a toy whose base look has it.
//
// The parts alone:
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
//
// The lens and the medium are off by default; lens-fx.ts and film.ts hold their knobs (LensLook, FilmMedium):
//   film.setLens({ lens: 1, ghost: 0.4 });
//   film.setMedium({ body: 1, stock: 2, gauge: 1 });   // body 1 is film, 2 is digital
// The first knob that needs them loads filmcam-tsl.ts, which then draws the last pass.
// With finishIn 'frame' the toy's frame keeps the finish; a medium takes its grain and halation over.
import { FILM, FILM_FX, FILM_TAPS, FINISH, filmLook, filmMedium, filmNdcZ, filmRig, filmShot, filmStale, finishMul, type FilmLook, type FilmMedium, type FilmShot, type FinishMul } from './film.js';
import { LENS_FX, lensLook, type LensLight, type LensLook } from './lens-fx.js';
import type { Filmcam } from './filmcam-tsl.js';
import { fxValues } from './fxrows.js';

export type Film = {
  /** The look now set. */
  readonly look: FilmLook;
  /** The blended frame, as a texture node: sample it in a pipeline of your own. */
  shown: unknown;
  set(look: FilmLook): void;
  /** Takes the rolling shutter and the light trails from a medium. */
  develop(shot: Pick<FilmShot, 'roll' | 'keep'>): void;
  /** Gives the blended frame mips from now on, as Options.mips. */
  remip(): void;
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
  /** The scene pass's depth texture node. Without it, dist gives the depth. */
  depth?: { sample(uv: unknown): { r: unknown } } | null;
  /** With no depth: the view distance of the subject. Without it, only camera turns blur. */
  dist?: () => number;
  /** A render target to share, so two Films read one frame. */
  input?: unknown;
  /** A look on the colour in the show pass only, such as grain or halation; it never feeds back. */
  grade?: (rgb: unknown) => unknown;
  /** Replaces the show pass: the colour from the blended frame's texture node. */
  show?: (shown: unknown) => unknown;
  /** Gives the blended frame mips, for a blurred read in the show pass. */
  mips?: boolean;
};

export function makeFilm(T, G, renderer, opts: Options): Film {
  const { Fn, uniform, texture, uv, vec2, vec3, vec4, float, fract, dot, mix, max, getViewPosition, getScreenPosition, screenCoordinate, screenUV } = T;
  const { camera } = opts;
  const rt = () => new G.RenderTarget(1, 1, { depthBuffer: false, type: G.HalfFloatType });
  const input = opts.input ?? rt();
  let mips = opts.mips;
  const histRT = () => new G.RenderTarget(1, 1, { depthBuffer: false, type: G.HalfFloatType,
    ...(mips ? { generateMipmaps: true, minFilter: G.LinearMipmapLinearFilter } : {}) });
  let hist = [histRT(), histRT()];
  const buf = new G.Vector2();
  let look = filmLook(FILM), shot: Pick<FilmShot, 'roll' | 'keep'> = { roll: 0, keep: 0 }, k = 0, on = false, at = 0;
  const src = texture(input.texture), prev = texture(hist[1].texture), shown = texture(hist[0].texture);
  const projInv = uniform(new G.Matrix4()), camWorld = uniform(new G.Matrix4()), prevView = uniform(new G.Matrix4()), prevProj = uniform(new G.Matrix4());
  const blend = uniform(0), shutter = uniform(0), flat = uniform(1), lean = uniform(0), keep = uniform(0);
  const node = Fn(() => {
    const u = uv();
    const vp = getViewPosition(u, opts.depth ? opts.depth.sample(u).r : flat, projInv);
    const was = getScreenPosition(prevView.mul(camWorld.mul(vec4(vp, 1))).xyz, prevProj);
    const step = u.sub(was), move = step.mul(shutter);
    // The top row reads first, so each row above the last shows an earlier place.
    const from = u.add(step.mul(lean).mul(float(1).sub(screenUV.y)));
    // Interleaved gradient noise offsets each pixel's taps, so no ghost copies show.
    const j = fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715)).mul(52.9829189));
    let sum = vec3(0);
    for (let i = 0; i < FILM_TAPS; i++) sum = sum.add(src.sample(from.sub(move.mul(j.add(i).div(FILM_TAPS)))).rgb);
    // Light trails: the brightest light stays and fades by keep each frame.
    const last = prev.sample(u).rgb;
    return vec4(max(mix(sum.div(FILM_TAPS), last, blend), last.mul(keep)), 1);
  })();
  const pipe = new G.RenderPipeline(renderer, node);
  pipe.outputColorTransform = false;
  let copy = null;
  const rgb = shown.sample(uv()).rgb;
  const out = new G.RenderPipeline(renderer, opts.show ? opts.show(shown) : vec4(opts.grade ? opts.grade(rgb) : rgb, 1));
  out.outputColorTransform = false;
  const keepCamera = () => { prevView.value.copy(camera.matrixWorldInverse); prevProj.value.copy(camera.projectionMatrix); };

  return {
    get look() { return look; },
    shown,
    set(next) { look = next; },
    develop(next) { shot = next; },
    remip() {
      if (mips) return;
      mips = true;
      for (const t of hist) t.dispose();
      hist = [histRT(), histRT()];
      on = false;
    },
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
      lean.value = shot.roll;
      keep.value = on ? shot.keep : 0;
      projInv.value.copy(camera.projectionMatrixInverse);
      camWorld.value.copy(camera.matrixWorld);
      if (!opts.depth) {
        // The depth value that stands for dist: WebGL maps NDC -1..1 to 0..1.
        const d = opts.dist?.() ?? 0;
        const z = d > 0 ? filmNdcZ(camera.projectionMatrix.elements, d) : 1;
        flat.value = d > 0 && renderer.coordinateSystem !== G.WebGPUCoordinateSystem ? (z + 1) / 2 : z;
      }
      prev.value = hist[k ^ 1].texture;
      renderer.setRenderTarget(hist[k]);
      // With nothing to blend or blur, one tap copies the frame; the lens needs its mips.
      const plain = !show && look.blend === 0 && look.shutter === 0 && shot.roll === 0 && shot.keep === 0;
      if (plain && !copy) {
        copy = new G.RenderPipeline(renderer, vec4(src.sample(uv()).rgb, 1));
        copy.outputColorTransform = false;
      }
      (plain ? copy : pipe).render();
      shown.value = hist[k].texture;
      renderer.setRenderTarget(null);
      if (show) out.render();
      k ^= 1;
      on = true;
      keepCamera();
    },
    reset() { on = false; at = 0; },
    dispose() {
      pipe.dispose?.(); copy?.dispose?.(); out.dispose?.();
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
  /** A disc source: its radius and falloff, shares of the frame height; halOut is the halation outside it. */
  sunR: { value: number }; fall: { value: number }; halOut: { value: number };
  /** The baked dirt: smudges in red, specks in green. */
  dirtMap: unknown;
  halTint: { value: { set(r: number, g: number, b: number): unknown } };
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
  // A disc source: its radius and the light's falloff, shares of the frame height.
  const sunR = uniform(0), fall = uniform(FINISH.dirtFall);
  // halOut is the halation's share outside the disc.
  const halOut = uniform(1);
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
    grain, split, hal, dirt, roll, sunAt, sunK, sunCol, sunR, fall, halOut, halTint, dirtMap: dirtRT.texture,
    node(sample, bright = float(0), mid = c => c) {
      // The lens splits colour toward the frame's edge: red out, blue in, 1.4 times as far.
      const u = uv();
      const ca = u.sub(0.5).mul(split.mul(FINISH.split));
      const r = sample(u.add(ca)), g = sample(u), b = sample(u.sub(ca.mul(1.4)));
      // Halation: the film's red glow round bright light.
      const s = screenUV, asp = screenSize.x.div(screenSize.y), d = texture(dirtRT.texture);
      const ds = length(s.sub(sunAt).mul(vec2(asp, 1)));
      const out = mix(float(1), halOut, smoothstep(sunR.mul(0.97), sunR.mul(1.03), ds));
      const ch = vec3(r.r, g.g, b.b).add(halTint.mul(float(1).sub(exp(bright.mul(-0.8)))).mul(hal.mul(FINISH.hal)).mul(out));
      // Lens dirt: smudges on the glass catch the source's light near it.
      // Over a disc source the smudges stay faint.
      const over = sunR.greaterThan(0).select(smoothstep(sunR, sunR.mul(1.15), ds).mul(0.75).add(0.25), float(1));
      const smudge = d.sample(vec2(s.x.mul(min(asp, 2)).mul(0.5), s.y)).r.add(d.sample(s).g).mul(over);
      const sl = exp(max(ds.sub(sunR), 0).div(fall).negate()).mul(0.8).add(0.05).mul(sunK);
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

// Film off with glass: the lens alone, with no medium and no finish.
const NO_FILM = filmMedium(), NO_LOOK = filmLook({ blend: 0, shutter: 0 }), NO_SHOT = { roll: 0, keep: 0 }, NO_FINISH = { grain: 0, split: 0, hal: 0, dirt: 0, roll: 0 };

export type ToyFilmOptions = {
  /** The toy's id: Film starts from FX_PRESETS[toy].film, then the Dev rows' stored values. */
  toy?: string;
  camera: Options['camera'];
  depth?: Options['depth'];
  dist?: Options['dist'];
  /** The look; null starts Film off. */
  look?: Partial<FilmLook> | null;
  finish?: Partial<FinishMul>;
  /** The lens. Default: none. */
  lens?: Partial<LensLook>;
  /** Film or digital, and the exposure. Default: none. */
  medium?: Partial<FilmMedium>;
  /** With Film off, the lens still draws the flares: no grain, blend, frame cap or show finish. Default: false. */
  glass?: boolean;
  /** Where the finish runs: after the shutter, or in the toy's own frame. */
  finishIn?: 'show' | 'frame';
  /** Holds the grain still. Default: the prefers-reduced-motion query. */
  reduced?: boolean | (() => boolean);
};

/** A light the toy names: it lights the lens dirt, and flares when the lens's flare type names its lights. */
export type ToyFilmLight = LensLight;

export type ToyFilm = {
  readonly look: FilmLook;
  readonly on: boolean;
  /** True when a frame goes through this Film: it is on, or glass is set and a light flares. */
  readonly live: boolean;
  set(look: Partial<FilmLook> | null): void;
  tune(next: Partial<FilmLook>): void;
  readonly finish: FinishMul;
  setFinish(next: Partial<FinishMul>): void;
  readonly medium: FilmMedium;
  setMedium(next: Partial<FilmMedium>): void;
  readonly lens: LensLook;
  setLens(next: Partial<LensLook>): void;
  /** Resolves when the lens and medium stage has loaded. A knob that loads it gives a new promise. */
  readonly ready: Promise<void>;
  /** Names the light that lights the dirt and flares, or several: the first one lights the dirt. */
  setLight(light: ToyFilmLight | readonly ToyFilmLight[] | null): void;
  /** Sets the halation's colour and the luminance it starts at; null gives the FINISH value. */
  setHalation(tint: ArrayLike<number> | null, knee?: number | null): void;
  /** finish 'frame': the finished colour, as Finish.node(). Call it inside Fn(). */
  finishNode(sample: (p: unknown) => unknown, bright?: unknown, mid?: (c: unknown) => unknown): unknown;
  /** finish 'frame': the finish's own uniforms, for a host that drives the dirt light itself. */
  readonly fx: Finish;
  /** The target for this frame; null while Film is off, unless glass has a flare to draw. */
  frame(now: number): unknown;
  /** Blurs, blends and shows the frame in frame(). No work when frame() gave null. */
  render(now: number): void;
  reset(): void;
  /** Frames Film drew in the last second. */
  readonly drawn: number;
  dispose(): void;
};

/** One Film for a WebGPU toy: makeFilm() and makeFinish() behind film-gl.ts's calls. */
export function makeToyFilm(T, G, renderer, opts: ToyFilmOptions): ToyFilm {
  const { Fn, uniform, uv, vec3, float, max, dot } = T;
  // A toy's own values: the central table, then the stored Dev rows.
  const mine = opts.toy ? { ...fxValues(FILM_FX, opts.toy), ...fxValues(LENS_FX, opts.toy) } : {};
  let look = filmLook({ ...mine, ...(opts.look ?? {}) }), on = opts.look !== null;
  let fin = finishMul({ ...mine, ...opts.finish }), med = filmMedium({ ...mine, ...opts.medium }), lens = lensLook({ ...mine, ...opts.lens });
  const inFrame = opts.finishIn === 'frame';
  const fx = makeFinish(T, G, renderer);
  // The lens and medium stage, from the first knob that needs it.
  let stage: Filmcam | null = null, coming: Promise<void> | null = null, all: Promise<void> = Promise.resolve(), dead = false;
  const rigged = () => on && !!stage && filmRig(med, lens, lights);
  const bare = () => !on && !!opts.glass && !!stage && filmRig(NO_FILM, lens, lights);
  // frame() decides for its render(): the lights may change between them.
  let only = false;
  const apply = () => {
    for (const k of Object.keys(fin) as (keyof FinishMul)[]) fx[k].value = fin[k];
    // In the toy's frame, film and digital bring their own grain and halation.
    if (inFrame && rigged() && med.body > 0) fx.grain.value = 0;
    if (inFrame && rigged() && (med.body > 0 || med.halo > 0)) fx.hal.value = 0;
  };
  const query = opts.reduced === undefined && typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const still = () => (typeof opts.reduced === 'function' ? opts.reduced() : opts.reduced ?? query?.matches ?? false);
  // Halation's mip level: its blur reaches a share of the frame height.
  const lod = uniform(0);
  // The luminance the halation starts at, in the show pass.
  const knee = uniform(FINISH.halKnee);
  const show = (shown) => Fn(() => {
    const u = uv();
    const bl = shown.sample(u).level(lod).rgb.add(shown.sample(u).level(lod.add(1.5)).rgb).mul(0.5);
    const bright = max(dot(bl, vec3(0.2126, 0.7152, 0.0722)).sub(knee), float(0)).mul(FINISH.halGain);
    return fx.node(p => shown.sample(p), bright);
  })();
  const shutter = makeFilm(T, G, renderer, {
    camera: opts.camera, depth: opts.depth, dist: opts.dist,
    ...(inFrame ? {} : { show, mips: true }),
  });
  let lights: ToyFilmLight[] = [];
  const rig = () => {
    if (coming || dead || !filmRig(med, lens, lights)) return;
    coming = all = import('./filmcam-tsl.js').then(m => {
      if (dead) return;
      stage = m.makeFilmcam(T, G, renderer, fx.dirtMap);
      shutter.remip();
      apply();
    });
  };
  const load = () => {
    // The lens alone takes the frame as it is.
    const still = !on && opts.glass;
    shutter.set(still ? NO_LOOK : look);
    shutter.develop(still ? NO_SHOT : filmShot(med, look));
    apply();
    rig();
  };
  load();
  const buf = new G.Vector2();
  const stamps: number[] = [];
  return {
    fx,
    get look() { return look; },
    get on() { return on; },
    get live() { return on || bare(); },
    get finish() { return fin; },
    get drawn() { const t = performance.now(); while (stamps.length && t - stamps[0] > 1000) stamps.shift(); return stamps.length; },
    set(next) {
      if (next === null) { on = false; shutter.reset(); load(); return; }
      look = filmLook(next);
      on = true;
      load();
    },
    tune(next) { look = filmLook({ ...look, ...next }); load(); },
    setFinish(next) { fin = finishMul({ ...fin, ...next }); apply(); },
    get medium() { return med; },
    setMedium(next) { med = filmMedium({ ...med, ...next }); load(); },
    get lens() { return lens; },
    setLens(next) { lens = lensLook({ ...lens, ...next }); load(); },
    get ready() { return all; },
    setLight(next) {
      const before = rigged();
      lights = [next ?? []].flat() as ToyFilmLight[];
      rig();
      if (before !== rigged()) apply();
      const light = lights[0];
      fx.sunK.value = light && light.k > 0 ? light.k : 0;
      fx.sunR.value = light?.r ?? 0;
      fx.fall.value = light?.fall || FINISH.dirtFall;
      fx.halOut.value = light?.r ? light.halOut ?? 1 : 1;
      if (!light) return;
      // TSL's screen UV starts at the top.
      fx.sunAt.value.set(light.at[0], 1 - light.at[1]);
      fx.sunCol.value.set(...(light.col ?? [1, 1, 1]));
    },
    setHalation(tint, from) {
      const t = tint ?? FINISH.halTint;
      fx.halTint.value.set(t[0], t[1], t[2]);
      knee.value = from ?? FINISH.halKnee;
    },
    finishNode(sample, bright, mid) { return fx.node(sample, bright, mid); },
    frame(now) {
      if (inFrame || on) fx.prepare(now, still());
      only = bare();
      if (!on && !only) return null;
      renderer.getDrawingBufferSize(buf);
      lod.value = Math.log2(Math.max(buf.y * FINISH.halReach, 1));
      return shutter.frame();
    },
    render(now) {
      if (only) {
        shutter.render(now, false);
        stage.draw({ src: shutter.shown.value, w: buf.x, h: buf.y, ratio: renderer.getPixelRatio(), look: NO_LOOK, lights, now, still: true, finish: NO_FINISH, tint: FINISH.halTint, knee: FINISH.halKnee }, NO_FILM, lens);
        return;
      }
      if (!on) return;
      // The Dev counter reads these stamps.
      stamps.push(performance.now());
      if (stamps.length > 240) stamps.shift();
      if (!rigged()) { shutter.render(now); return; }
      shutter.render(now, false);
      const body = med.body, t = fx.halTint.value;
      stage.draw({
        src: shutter.shown.value, w: buf.x, h: buf.y, ratio: renderer.getPixelRatio(), look, lights, now, still: still(),
        // The toy's own frame holds the finish already.
        finish: inFrame ? { grain: body > 0 ? fin.grain : 0, hal: body > 0 || med.halo > 0 ? fin.hal : 0, split: 0, dirt: 0, roll: 0 } : fin,
        tint: [t.x, t.y, t.z], knee: knee.value,
      }, med, lens);
    },
    reset() { shutter.reset(); },
    dispose() { dead = true; shutter.dispose(); fx.dispose(); stage?.dispose(); },
  };
}
