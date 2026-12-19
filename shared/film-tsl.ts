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
// The medium is a stock or a sensor on top of the finish: the knobs of FilmMedium in film.ts.
//   film.setMedium({ stock: 4, weave: 0.6 });   // off at stock 0
import { FILM, FILM_COLUMN, FILM_FX, FILM_TAPS, FINISH, filmGate, filmLook, filmMedium, filmNdcZ, filmShot, filmStale, finishMul, type FilmLook, type FilmMedium, type FilmShot, type FinishMul } from './film.js';
import { fxValues } from './fxrows.js';

export type Film = {
  /** The look now set. */
  readonly look: FilmLook;
  /** The blended frame, as a texture node: sample it in a pipeline of your own. */
  shown: unknown;
  set(look: FilmLook): void;
  /** Takes the rolling shutter and the light trails from a medium. */
  develop(shot: Pick<FilmShot, 'roll' | 'keep'>): void;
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
  const histRT = () => new G.RenderTarget(1, 1, { depthBuffer: false, type: G.HalfFloatType,
    ...(opts.mips ? { generateMipmaps: true, minFilter: G.LinearMipmapLinearFilter } : {}) });
  const hist = [histRT(), histRT()];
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
  const rgb = shown.sample(uv()).rgb;
  const out = new G.RenderPipeline(renderer, opts.show ? opts.show(shown) : vec4(opts.grade ? opts.grade(rgb) : rgb, 1));
  out.outputColorTransform = false;
  const keepCamera = () => { prevView.value.copy(camera.matrixWorldInverse); prevProj.value.copy(camera.projectionMatrix); };

  return {
    get look() { return look; },
    shown,
    set(next) { look = next; },
    develop(next) { shot = next; },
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
  /** A disc source: its radius and falloff, shares of the frame height; halOut is the halation outside it. */
  sunR: { value: number }; fall: { value: number }; halOut: { value: number };
  halTint: { value: { set(r: number, g: number, b: number): unknown } };
  /** The gate's drift in screen UV and its light. A host that blurs the frame for bright reads at uv + weave. */
  weave: { value: unknown }; gain: { value: number };
  /** Sets the stock or sensor. The look gives the film rate and the shutter. */
  setMedium(next: Partial<FilmMedium>, look?: FilmLook): void;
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
  const { Fn, If, Loop, uniform, uv, vec2, vec3, vec4, float, uint, fract, floor, dot, mix, smoothstep, exp, length, min, max, clamp, sqrt, log, cos, screenUV, screenSize, screenCoordinate, texture } = T;
  const grain = uniform(1), split = uniform(1), hal = uniform(1), dirt = uniform(1), roll = uniform(1), time = uniform(0), dpr = uniform(1);
  const sunAt = uniform(new G.Vector2(-9, -9)), sunK = uniform(0), sunCol = uniform(new G.Vector3());
  // A disc source: its radius and the light's falloff, shares of the frame height.
  const sunR = uniform(0), fall = uniform(FINISH.dirtFall);
  // halOut is the halation's share outside the disc.
  const halOut = uniform(1);
  const halTint = uniform(new G.Vector3(...FINISH.halTint));
  // The medium: each uniform starts where it changes nothing.
  const weave = uniform(new G.Vector2()), gain = uniform(1), stock = uniform(0), sat = uniform(1), con = uniform(1), cast = uniform(new G.Vector3(1, 1, 1));
  const grainK = uniform(1), halK = uniform(1), mids = uniform(0), size = uniform(1), noise = uniform(0), band = uniform(0), smear = uniform(0);
  let med = filmMedium(), look = filmLook();
  const buf = new G.Vector2();
  const LUMA = vec3(0.2126, 0.7152, 0.0722);
  // PCG3D (Jarzynski and Olano 2020): three independent 32-bit draws.
  const pcg3 = (a, b, c) => {
    const M = uint(1664525), A = uint(1013904223), S = uint(16);
    const x = a.mul(M).add(A).toVar(), y = b.mul(M).add(A).toVar(), z = c.mul(M).add(A).toVar();
    x.addAssign(y.mul(z)); y.addAssign(z.mul(x)); z.addAssign(x.mul(y));
    x.assign(x.bitXor(x.shiftRight(S))); y.assign(y.bitXor(y.shiftRight(S))); z.assign(z.bitXor(z.shiftRight(S)));
    x.addAssign(y.mul(z)); y.addAssign(z.mul(x)); z.addAssign(x.mul(y));
    return [x, y, z];
  };
  // The top 24 bits of a draw, as 0 to 1.
  const unit = x => float(x.shiftRight(uint(8))).div(16777216);
  // Box-Muller turns two uniform draws into one gaussian of unit spread.
  const gauss = (cell, frame) => {
    const [x, y] = pcg3(uint(cell.x), uint(cell.y), frame), S = uint(8);
    const ux = float(x.shiftRight(S)).add(0.5).div(16777216), uy = float(y.shiftRight(S)).add(0.5).div(16777216);
    return clamp(sqrt(log(ux).mul(-2)).mul(cos(uy.mul(6.2831853))), -4, 4);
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
    grain, split, hal, dirt, roll, sunAt, sunK, sunCol, sunR, fall, halOut, halTint, weave, gain,
    setMedium(next, at = look) {
      med = filmMedium({ ...med, ...next });
      look = at;
      const s = filmShot(med, look);
      stock.value = s.on; sat.value = s.sat; con.value = s.con; cast.value.set(...s.cast);
      grainK.value = s.grain; halK.value = s.hal; mids.value = s.mid; size.value = s.size;
      noise.value = s.noise; band.value = s.band; smear.value = s.smear;
    },
    node(sample, bright = float(0), mid = c => c) {
      // The lens splits colour toward the frame's edge: red out, blue in, 1.4 times as far.
      const u = uv();
      const ca = u.sub(0.5).mul(split.mul(FINISH.split));
      // Gate weave moves the whole picture.
      const at = u.add(weave).toVar();
      const r = sample(at.add(ca)), g = sample(at), b = sample(at.sub(ca.mul(1.4)));
      // Halation: the film's red glow round bright light.
      const s = screenUV, asp = screenSize.x.div(screenSize.y), d = texture(dirtRT.texture);
      const ds = length(s.sub(sunAt).mul(vec2(asp, 1)));
      const out = mix(float(1), halOut, smoothstep(sunR.mul(0.97), sunR.mul(1.03), ds));
      const ch = vec3(r.r, g.g, b.b).mul(gain).add(halTint.mul(float(1).sub(exp(bright.mul(gain).mul(-0.8)))).mul(hal.mul(halK).mul(FINISH.hal)).mul(out)).toVar();
      // Smear: a CCD shifts its charge down the column, so the brightest light streaks all of it.
      If(smear.greaterThan(0), () => {
        const col = float(0).toVar();
        Loop(FILM_COLUMN, ({ i }) => { col.assign(max(col, dot(sample(vec2(at.x, float(i).add(0.5).div(FILM_COLUMN))).rgb, LUMA))); });
        ch.addAssign(vec3(0.95, 0.97, 1).mul(smoothstep(0.85, 1, col.mul(gain))).mul(smear.mul(0.55)));
      });
      // Lens dirt: smudges on the glass catch the source's light near it.
      // Over a disc source the smudges stay faint.
      const over = sunR.greaterThan(0).select(smoothstep(sunR, sunR.mul(1.15), ds).mul(0.75).add(0.25), float(1));
      const smudge = d.sample(vec2(s.x.mul(min(asp, 2)).mul(0.5), s.y)).r.add(d.sample(s).g).mul(over);
      const sl = exp(max(ds.sub(sunR), 0).div(fall).negate()).mul(0.8).add(0.05).mul(sunK);
      const c = mid(ch.add(sunCol.mul(smudge).mul(float(1).sub(exp(sl.mul(-0.8)))).mul(dirt.mul(FINISH.dirt))));
      // Highlights roll off to white, as on film.
      const lum = dot(c, vec3(0.3, 0.55, 0.15));
      const cw = mix(c, vec3(1, 0.98, 0.94), smoothstep(0.75, 1.02, lum).mul(FINISH.roll).mul(roll)).toVar();
      // The stock's colour: saturation, contrast round mid-grey, and its cast.
      If(stock.greaterThan(0), () => { cw.assign(mix(vec3(dot(cw, LUMA)), cw, sat).sub(0.5).mul(con).add(0.5).mul(cast)); });
      const L = clamp(dot(cw, LUMA), 0, 1).toVar();
      // One CSS pixel a grain; an integer hash per grain and frame never repeats.
      const px = screenCoordinate.xy.div(max(dpr, 1)).toVar(), gi = floor(px).toVar(), frame = uint(floor(time.mul(FINISH.grainFps))).toVar();
      const gr = float(0).toVar();
      If(size.greaterThan(1), () => {
        // Bigger grain is a soft mix of its four neighbours, held at unit spread.
        const q = px.div(size), i = floor(q).toVar(), f = smoothstep(0, 1, q.sub(i)).toVar();
        const w = vec4(f.x.oneMinus().mul(f.y.oneMinus()), f.x.mul(f.y.oneMinus()), f.x.oneMinus().mul(f.y), f.x.mul(f.y)).toVar();
        gr.assign(dot(w, vec4(gauss(i, frame), gauss(i.add(vec2(1, 0)), frame), gauss(i.add(vec2(0, 1)), frame), gauss(i.add(1), frame))).div(length(w)));
      }).Else(() => { gr.assign(gauss(gi, frame)); });
      // A stock's grain is strongest in the mid-tones.
      const body = mix(float(1), L.mul(L.oneMinus()).mul(2.8).add(0.3), mids);
      cw.addAssign(gr.mul(body).mul(FINISH.grain).mul(grain.mul(grainK)));
      // Sensor noise: colour speckle, strongest in the shadows, and each row a touch off.
      If(noise.greaterThan(0), () => {
        const [nr, ng, nb] = pcg3(uint(gi.x), uint(gi.y), frame.add(uint(7919))), [row] = pcg3(uint(3), uint(gi.y), uint(11));
        const dark = L.oneMinus().mul(L.oneMinus()).toVar();
        cw.addAssign(vec3(unit(nr), unit(ng), unit(nb)).sub(0.5).mul(noise.mul(0.3)).mul(dark.mul(0.85).add(0.15)));
        cw.addAssign(unit(row).sub(0.5).mul(band.mul(0.06)).mul(dark));
      });
      return vec4(clamp(cw, 0, 1), g.a);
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
      const g = filmGate(nowMs, med, look, still);
      renderer.getDrawingBufferSize(buf);
      weave.value.set(g.x * dpr.value / Math.max(buf.x, 1), g.y * dpr.value / Math.max(buf.y, 1));
      gain.value = g.gain;
    },
    dispose() { dirtRT.dispose(); bake.dispose?.(); },
  };
}

export type ToyFilmOptions = {
  /** The toy's id: Film starts from FX_PRESETS[toy].film, then the Dev rows' stored values. */
  toy?: string;
  camera: Options['camera'];
  depth?: Options['depth'];
  dist?: Options['dist'];
  /** The look; null starts Film off. */
  look?: Partial<FilmLook> | null;
  finish?: Partial<FinishMul>;
  /** The stock or sensor, and its gate. Default: none. */
  medium?: Partial<FilmMedium>;
  /** Where the finish runs: after the shutter, or in the toy's own frame. */
  finishIn?: 'show' | 'frame';
  /** Holds the grain still. Default: the prefers-reduced-motion query. */
  reduced?: boolean | (() => boolean);
};

/** The light for the lens dirt, as film-gl.ts: at is screen UV, 0,0 bottom left. */
/** r and fall are shares of the frame height; halOut is the halation outside r. */
export type ToyFilmLight = { at: [number, number]; k: number; col?: [number, number, number]; r?: number; fall?: number; halOut?: number };

export type ToyFilm = {
  readonly look: FilmLook;
  readonly on: boolean;
  set(look: Partial<FilmLook> | null): void;
  tune(next: Partial<FilmLook>): void;
  readonly finish: FinishMul;
  setFinish(next: Partial<FinishMul>): void;
  readonly medium: FilmMedium;
  setMedium(next: Partial<FilmMedium>): void;
  setLight(light: ToyFilmLight | null): void;
  /** Sets the halation's colour and the luminance it starts at; null gives the FINISH value. */
  setHalation(tint: ArrayLike<number> | null, knee?: number | null): void;
  /** finish 'frame': the finished colour, as Finish.node(). Call it inside Fn(). */
  finishNode(sample: (p: unknown) => unknown, bright?: unknown, mid?: (c: unknown) => unknown): unknown;
  /** finish 'frame': the finish's own uniforms, for a host that drives the dirt light itself. */
  readonly fx: Finish;
  /** The target for this frame; null while Film is off. */
  frame(now: number): unknown;
  /** Blurs, blends and shows the frame in frame(). No work while Film is off. */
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
  const mine = opts.toy ? fxValues(FILM_FX, opts.toy) : {};
  let look = filmLook({ ...mine, ...(opts.look ?? {}) }), on = opts.look !== null;
  let fin = finishMul({ ...mine, ...opts.finish }), med = filmMedium({ ...mine, ...opts.medium });
  const inFrame = opts.finishIn === 'frame';
  const fx = makeFinish(T, G, renderer);
  const apply = () => { for (const k of Object.keys(fin) as (keyof FinishMul)[]) fx[k].value = fin[k]; };
  apply();
  const query = opts.reduced === undefined && typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const still = () => (typeof opts.reduced === 'function' ? opts.reduced() : opts.reduced ?? query?.matches ?? false);
  // Halation's mip level: its blur reaches a share of the frame height.
  const lod = uniform(0);
  // The luminance the halation starts at, in the show pass.
  const knee = uniform(FINISH.halKnee), kneeK = uniform(1);
  const show = (shown) => Fn(() => {
    const u = uv().add(fx.weave);
    const bl = shown.sample(u).level(lod).rgb.add(shown.sample(u).level(lod.add(1.5)).rgb).mul(0.5);
    // The finish scales bright by the gate's light, so the knee takes the inverse.
    const bright = max(dot(bl, vec3(0.2126, 0.7152, 0.0722)).sub(knee.mul(kneeK).div(fx.gain)), float(0)).mul(FINISH.halGain);
    return fx.node(p => shown.sample(p), bright);
  })();
  const shutter = makeFilm(T, G, renderer, {
    camera: opts.camera, depth: opts.depth, dist: opts.dist,
    ...(inFrame ? {} : { show, mips: true }),
  });
  // The medium follows the frame rate and the shutter.
  const load = () => {
    const shot = filmShot(med, look);
    shutter.set(look);
    shutter.develop(shot);
    kneeK.value = shot.knee;
    fx.setMedium(med, look);
  };
  load();
  const buf = new G.Vector2();
  const stamps: number[] = [];
  return {
    fx,
    get look() { return look; },
    get on() { return on; },
    get finish() { return fin; },
    get drawn() { const t = performance.now(); while (stamps.length && t - stamps[0] > 1000) stamps.shift(); return stamps.length; },
    set(next) {
      if (next === null) { on = false; shutter.reset(); return; }
      look = filmLook(next);
      load();
      on = true;
    },
    tune(next) { look = filmLook({ ...look, ...next }); load(); },
    setFinish(next) { fin = finishMul({ ...fin, ...next }); apply(); },
    get medium() { return med; },
    setMedium(next) { med = filmMedium({ ...med, ...next }); load(); },
    setLight(light) {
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
      if (!on) return null;
      renderer.getDrawingBufferSize(buf);
      lod.value = Math.log2(Math.max(buf.y * FINISH.halReach, 1));
      return shutter.frame();
    },
    render(now) {
      if (!on) return;
      // The Dev counter reads these stamps.
      stamps.push(performance.now());
      if (stamps.length > 240) stamps.shift();
      shutter.render(now);
    },
    reset() { shutter.reset(); },
    dispose() { shutter.dispose(); fx.dispose(); },
  };
}
