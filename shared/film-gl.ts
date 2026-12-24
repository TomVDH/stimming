// Film on raw WebGL2: a drop-in filter over the frame on the screen.
// It is Star Chart's whole look: the cap, the blend, the blur and the finish.
// The finish is colour split, halation, lens dirt, highlight roll-off and grain.
// It draws in the show pass only and never feeds back into the history.
// The values and the maths live in film.ts.
// It never imports three.js. A three.js host uses it on the renderer's own context.
//
// Use:
//   const film = makeFilm(gl);
//   film.set(filmOn ? film.look : null);             // on or off, from the toy's setting
//   clock.fps = film.look.fps;                       // clock = filmClock(30), made once
//   if (film.on && !clock.due(now)) return;          // the toy holds the frame cap
//   draw();                                          // to the screen, exactly as without Film
//   film.render(now, motion);                        // in the same task as draw()
//
// A skipped frame must not clear or draw the canvas.
// motion is optional. Without it, Film blends and does not blur.
// The camera blur follows the camera only.
// A thing that moves alone blurs only through motion.speed.
// With motion.depth, each pixel blurs by its own distance.
// With motion.dist, every pixel counts as that far along the view axis.
// Give an orbit camera the distance to its target.
// With neither, every pixel sits at the far plane: only camera turns blur.
// Object blur: motion.speed is a map of screen motion, RG in UV per second, y up.
// Film blurs each pixel along it, over the frame time, by the shutter.
// The host draws each mover over its whole path, so its trail blurs too.
// A host with no camera passes { speed } alone.
//
// The finish is on whenever Film is on. Each amount is 1 at Star Chart's look and 0 off.
//   makeFilm(gl, { toy: 'window' });                     // the toy's row in fx-presets.js, and its Dev rows
//   makeFilm(gl, { finish: { grain: 0.5, dirt: 0 } });   // a toy's own preset
//   film.setFinish({ hal: 2 });                           // later changes
// Lens dirt shows only when a toy gives a light, in screen UV (0,0 bottom left):
//   film.setLight({ at: [0.7, 0.6], k: 1, col: [1, 0.9, 0.7] });  // k 0 or null: no dirt
// A light with a radius r is a disc: the smudges stay faint over it.
//   film.setHalation([1, 0.3, 0.12], 0.2);           // colour and knee; null: the FINISH value
// The lens and the medium are off by default; lens-fx.ts and film.ts hold their knobs (LensLook, FilmMedium):
//   film.setLens({ lens: 1, ghost: 0.4 });
//   film.setMedium({ body: 1, stock: 2, gauge: 1 });   // body 1 is film, 2 is digital
// With opts.glass, the lens draws its flares while Film is off too: film.live says if render() draws.
// The first knob that needs them loads filmcam-gl.ts, which then draws the last pass.
// Until it has loaded, the finish draws alone.
// With no blend, blur, rolling shutter or light trail, the finish draws straight from the frame.
// The halation reads a blurred frame from the history's mips: there is no bloom chain.
// The grain holds still for reduced motion: opts.reduced, else the media query.
// A grain is one CSS pixel: opts.dpr, else the canvas's drawing buffer over its CSS width.
//
// render() leaves the blend, depth, cull, scissor and stencil switches as it found them.
// It changes the program, the vertex array, the framebuffer and the viewport.
// It leaves texture units 0 to 8 empty.
// A raw host sets these again each frame.
// A three.js host calls renderer.resetState() after render().
// A lost context kills the Film: dispose it and make a new one.
import { FILM_FX, FILM_TAPS, FINISH, filmLook, filmMedium, filmNdcZ, filmRig, filmShot, filmStale, finishMul, type FilmLook, type FilmMedium, type FinishMul } from './film.js';
import { LENS_FX, lensLook, lensOn, type LensLight, type LensLook } from './lens-fx.js';
import type { Filmcam } from './filmcam-gl.js';
import { fxValues } from './fxrows.js';
import { TRI_VS, free, linked, program, renderable, target, tri } from './gl.js';

/** The camera for the blur. Matrices are column-major, as GL and three.js hold them. */
export type FilmCamera = {
  proj: Float32Array | number[];
  projInv: Float32Array | number[];
  /** World to view. */
  view: Float32Array | number[];
  /** View to world. */
  world: Float32Array | number[];
  /** The frame's depth, 0 to 1, with NEAREST filtering and no compare mode. */
  depth?: WebGLTexture | null;
  /** The view distance of the subject, for a host with no depth texture. */
  dist?: number;
};

/** Object blur: screen motion per pixel, RG in UV per second, y up. */
export type FilmSpeed = {
  speed: WebGLTexture | null;
  /** Multiplies the map's values into UV per second. Default 1. */
  speedScale?: number;
};

/** The camera, the speed map, or both. */
export type FilmMotion = (FilmCamera & Partial<FilmSpeed>) | (Partial<FilmCamera> & FilmSpeed);

/** A light the toy names: it lights the lens dirt, and flares when the lens's flare type names its lights. */
export type FilmLight = LensLight;

export type FilmGlOptions = {
  /** The look; null starts Film off. */
  look?: Partial<FilmLook> | null;
  /** This toy's finish amounts, each 1 at Star Chart's look. */
  finish?: Partial<FinishMul>;
  /** The lens. Default: none. */
  lens?: Partial<LensLook>;
  /** Film or digital, and the exposure. Default: none. */
  medium?: Partial<FilmMedium>;
  /** The toy's id: Film starts from FX_PRESETS[toy].film, then the Dev rows' stored values in Dev. */
  toy?: string;
  /** The light for the lens dirt. Without one, the dirt is off. */
  light?: FilmLight | readonly FilmLight[] | null;
  /** Holds the grain still. Default: the prefers-reduced-motion query. */
  reduced?: boolean;
  /** With Film off, the lens still draws the flares: no grain, blend, frame cap or finish. Default: false. */
  glass?: boolean;
  /** Drawing-buffer pixels per CSS pixel, for the grain. Default: read from the canvas. */
  dpr?: number;
};

export type FilmGl = {
  /** The look now set. It stays when Film is off: film.set(film.look) turns Film on with it. */
  readonly look: FilmLook;
  /** False while Film is off: render() then does nothing, unless opts.glass has a flare to draw. */
  readonly on: boolean;
  /** True when render() draws: Film is on, or opts.glass is set and a light flares. */
  readonly live: boolean;
  /** A look turns Film on; missing values come from FILM. null turns it off. */
  set(look: Partial<FilmLook> | null): void;
  /** Changes look values and leaves Film on or off as it is. The Dev rows use it. */
  tune(next: Partial<FilmLook>): void;
  /** The finish amounts now set. */
  readonly finish: FinishMul;
  /** Sets finish amounts; missing ones keep their value. */
  setFinish(next: Partial<FinishMul>): void;
  /** The lens now set. */
  readonly lens: LensLook;
  /** Sets the lens's values; missing ones keep their value. */
  setLens(next: Partial<LensLook>): void;
  /** The medium now set. */
  readonly medium: FilmMedium;
  /** Sets the medium's values; missing ones keep their value. */
  setMedium(next: Partial<FilmMedium>): void;
  /** Names the light that lights the dirt and flares, or several: the first one lights the dirt. Null turns both off. */
  setLight(light: FilmLight | readonly FilmLight[] | null): void;
  /** Sets the halation's colour and the luminance it starts at; null gives the FINISH value. */
  setHalation(tint: ArrayLike<number> | null, knee?: number | null): void;
  /** Resolves when the programs link. A lens or medium that loads its stage gives a new promise. */
  readonly ready: Promise<void>;
  /** Filters the frame on the screen, in place. now is in ms. */
  render(now: number, motion?: FilmMotion | null): void;
  /** Drops the last frame: the next one has no blend and no blur. */
  reset(): void;
  /** Frames Film drew in the last second. */
  readonly drawn: number;
  dispose(): void;
};

const FILM_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc, uLast, uDepth, uSpeed;
uniform mat4 uProjInv, uWorld, uPrevView, uPrevProj;
uniform float uBlend, uShutter, uZ, uSpeedK, uLean, uLeanK, uKeep;
uniform bool uHasDepth;
const int TAPS = ${FILM_TAPS};
void main() {
  vec2 move = vec2(0.0), obj = vec2(0.0), at = vUv;
  if (uShutter > 0.0 || uLean > 0.0) {
    float z = uHasDepth ? texture(uDepth, vUv).r * 2.0 - 1.0 : uZ;
    // No divide before the last step, so an endless far plane stays finite.
    vec4 was = uPrevProj * (uPrevView * (uWorld * (uProjInv * vec4(vUv * 2.0 - 1.0, z, 1.0))));
    if (was.w > 0.0) move = vUv - (was.xy / was.w * 0.5 + 0.5);
    // The top row reads first, so each row above the last shows an earlier place.
    at += move * uLean * vUv.y;
    move *= uShutter;
  }
  // uSpeedK is the speed scale times the frame time times the shutter.
  if (uSpeedK > 0.0) obj = texture(uSpeed, vUv).rg * uSpeedK;
  // uLeanK is the speed scale times the time to read the sensor.
  if (uLeanK > 0.0) at += texture(uSpeed, vUv).rg * uLeanK * vUv.y;
  // A smear stays under a quarter of the frame.
  float ml = length(move + obj);
  if (ml > 0.25) { move *= 0.25 / ml; obj *= 0.25 / ml; }
  // Every read names level 0: this frame has no smaller mips yet.
  vec4 c;
  if (move == vec2(0.0) && obj == vec2(0.0)) c = textureLod(uSrc, at, 0.0);
  else {
    // Interleaved gradient noise offsets each pixel's taps, so no ghost copies show.
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    c = vec4(0.0);
    // The camera smear runs back; the object smear centres on the pixel.
    for (int k = 0; k < TAPS; k++) {
      float s = (j + float(k)) / float(TAPS);
      c += textureLod(uSrc, at - move * s - obj * (s - 0.5), 0.0);
    }
    c /= float(TAPS);
  }
  vec4 last = texture(uLast, vUv);
  o = mix(c, last, uBlend);
  // Light trails: the brightest light stays and fades by uKeep each frame.
  if (uKeep > 0.0) o = max(o, last * uKeep);
}`;

// Star Chart's value noise and fbm, for the dirt.
const NOISE = `
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }`;

// The dirt bakes once: smudges in red, fine specks in green.
const DIRT_N = 512;
const DIRT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
${NOISE}
void main() {
  float lo = smoothstep(0.5, 0.8, fbm(vec3(vUv * vec2(2.0, 1.0) * 3.0, 11.0))) * 0.7;
  float hi = smoothstep(0.78, 0.95, fbm(vec3(vUv * 18.0, 13.0)));
  o = vec4(lo, hi, 0.0, 1.0);
}`;

const f1 = (x: number) => x.toFixed(7);

// Film off with opts.glass: the lens alone, with no medium and no finish.
const NO_FILM = filmMedium(), NO_FINISH: FinishMul = { grain: 0, split: 0, hal: 0, dirt: 0, roll: 0 };

// The finish, as Star Chart's final pass and film-tsl.ts makeFinish() have it.
const SHOW_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc, uDirt;
uniform vec2 uSunAt;
uniform vec3 uSunCol, uTint;
uniform float uGrain, uSplit, uHal, uDirtK, uRoll, uSunK, uSunR, uFall, uKnee, uHalOut, uTime, uDpr, uAsp;
// PCG3D (Jarzynski and Olano 2020): three independent 32-bit draws.
uvec3 pcg3(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
void main() {
  // The lens splits colour toward the frame's edge: red out, blue in, 1.4 times as far.
  vec2 ca = (vUv - 0.5) * (${f1(FINISH.split)} * uSplit);
  vec4 g = texture(uSrc, vUv);
  vec3 c = vec3(texture(uSrc, vUv + ca).r, g.g, texture(uSrc, vUv - ca * 1.4).b);
  // Halation: the film's red glow round bright light, from two mips of the frame.
  float lod = log2(max(float(textureSize(uSrc, 0).y) * ${f1(FINISH.halReach)}, 1.0));
  vec3 bl = 0.5 * (textureLod(uSrc, vUv, lod).rgb + textureLod(uSrc, vUv, lod + 1.5).rgb);
  float bright = max(dot(bl, vec3(0.2126, 0.7152, 0.0722)) - uKnee, 0.0) * ${f1(FINISH.halGain)};
  c += uTint * (1.0 - exp(-bright * 0.8)) * (${f1(FINISH.hal)} * uHal)
    * mix(1.0, uHalOut, smoothstep(uSunR * 0.97, uSunR * 1.03, length((vUv - uSunAt) * vec2(uAsp, 1.0))));
  // Lens dirt: smudges on the glass catch the light near them.
  if (uSunK > 0.0) {
    float smudge = texture(uDirt, vec2(vUv.x * min(uAsp, 2.0) * 0.5, vUv.y)).r + texture(uDirt, vUv).g;
    float d = length((vUv - uSunAt) * vec2(uAsp, 1.0));
    if (uSunR > 0.0) smudge *= 0.25 + 0.75 * smoothstep(uSunR, uSunR * 1.15, d);
    float sl = (exp(-max(d - uSunR, 0.0) / uFall) * 0.8 + 0.05) * uSunK;
    c += uSunCol * smudge * (1.0 - exp(-sl * 0.8)) * (${f1(FINISH.dirt)} * uDirtK);
  }
  // Highlights roll off to white, as on film.
  float lum = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(c, vec3(1.0, 0.98, 0.94), smoothstep(0.75, 1.02, lum) * ${f1(FINISH.roll)} * uRoll);
  // One CSS pixel a grain; an integer hash per grain and frame never repeats.
  vec2 gi = floor(gl_FragCoord.xy / max(1.0, uDpr));
  uvec3 gh = pcg3(uvec3(uvec2(gi), uint(floor(uTime * ${f1(FINISH.grainFps)}))));
  // Box-Muller turns two uniform draws into one gaussian of unit spread.
  vec2 gu = (vec2(gh.xy >> 8u) + 0.5) / 16777216.0;
  float gr = clamp(sqrt(-2.0 * log(gu.x)) * cos(6.2831853 * gu.y), -4.0, 4.0);
  o = vec4(clamp(c + gr * ${f1(FINISH.grain)} * uGrain, 0.0, 1.0), g.a);
}`;

/** Makes a Film on a WebGL2 context. Film starts on; opts.look null starts it off. */
export function makeFilm(gl: WebGL2RenderingContext, opts: FilmGlOptions = {}): FilmGl {
  // A toy's own values: the central table, then the stored Dev rows.
  const mine = opts.toy ? { ...fxValues(FILM_FX, opts.toy), ...fxValues(LENS_FX, opts.toy) } : {};
  let look = filmLook({ ...mine, ...(opts.look ?? {}) }), on = opts.look !== null;
  let med = filmMedium({ ...mine, ...opts.medium }), lens = lensLook({ ...mine, ...opts.lens });
  let fin = finishMul({ ...mine, ...opts.finish }), lights = [opts.light ?? []].flat() as FilmLight[], light = lights[0] ?? null, tint: ArrayLike<number> | null = null, knee: number | null = null;
  const motionQuery = opts.reduced === undefined && typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  // A canvas with no alpha gives no alpha to copy.
  const inputFormat = gl.getContextAttributes()?.alpha === false ? gl.RGB8 : gl.RGBA8;
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_color_buffer_half_float');
  const histFormat = renderable(gl, gl.RGBA16F) ? gl.RGBA16F : gl.RGBA8;
  const P = { film: program(gl, TRI_VS, FILM_FS), show: program(gl, TRI_VS, SHOW_FS), dirt: program(gl, TRI_VS, DIRT_FS) };
  const vao = gl.createVertexArray();
  type Target = ReturnType<typeof target>;
  let buf: { input: Target; hist: [Target, Target] | null } | null = null;
  let k = 0, at = 0, last = 0, had = false, seen = false, live = false, dead = false;
  let dirtMap: Target | null = null;
  const prevView = new Float32Array(16), prevProj = new Float32Array(16);
  const drop = () => { had = seen = false; at = 0; };
  const freeBuffers = () => {
    if (!buf) return;
    for (const t of [buf.input, ...buf.hist ?? []]) free(gl, t);
    buf = null;
  };
  // The dirt bakes once, on the first frame.
  const bakeDirt = () => {
    dirtMap = target(gl, DIRT_N, DIRT_N, { format: gl.RG8 });
    gl.useProgram(P.dirt.p);
    tri(gl, dirtMap);
  };
  const reducedNow = () => opts.reduced ?? motionQuery?.matches ?? false;
  const pixelRatio = (w: number) => {
    if (opts.dpr) return opts.dpr;
    const css = (gl.canvas as Partial<HTMLCanvasElement> | null)?.clientWidth;
    return css ? w / css : (globalThis as { devicePixelRatio?: number }).devicePixelRatio ?? 1;
  };
  const freePrograms = () => {
    for (const q of [P.film, P.show, P.dirt]) { gl.deleteProgram(q.p); gl.deleteShader(q.v); gl.deleteShader(q.f); }
  };
  // A dispose before the link ends waits here: a deleted program never reports done.
  const ready = linked(gl, P).then(
    () => { if (dead) freePrograms(); else live = true; },
    (err: unknown) => { if (dead) freePrograms(); else throw err; },
  );
  // The lens and medium stage, from the first knob that needs it.
  let stage: Filmcam | null = null, coming: Promise<void> | null = null, all: Promise<void> = ready;
  const rig = () => {
    if (coming || dead || !filmRig(med, lens, lights)) return;
    coming = import('./filmcam-gl.js').then(m => { if (!dead) return (stage = m.makeFilmcam(gl)).ready; });
    coming.catch((err: unknown) => console.error(err));
    all = Promise.all([ready, coming]).then(() => {}, () => ready);
  };
  rig();
  const size = (w: number, h: number) => {
    if (buf && buf.input.w === w && buf.input.h === h) return buf;
    freeBuffers();
    drop();
    gl.activeTexture(gl.TEXTURE0);
    // Mips give the halation its blurred frame.
    buf = { input: target(gl, w, h, { format: inputFormat, mips: true }), hist: null };
    return buf;
  };
  // The history opens with the first frame that blends.
  const history = (b: NonNullable<typeof buf>, w: number, h: number) => {
    gl.activeTexture(gl.TEXTURE0);
    const one = () => target(gl, w, h, { format: histFormat, mips: true });
    return b.hist ??= [one(), one()];
  };
  const bare = () => !on && !!opts.glass && !!stage?.live && filmRig(NO_FILM, lens, lights);
  const put = (unit: number, tex: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  };

  const stamps: number[] = [];
  return {
    get look() { return look; },
    get on() { return on; },
    get live() { return live && !dead && (on || bare()); },
    get finish() { return fin; },
    get drawn() { const t = performance.now(); while (stamps.length && t - stamps[0] > 1000) stamps.shift(); return stamps.length; },
    tune(next) { look = filmLook({ ...look, ...next }); },
    setFinish(next) { fin = finishMul({ ...fin, ...next }); },
    get medium() { return med; },
    setMedium(next) { med = filmMedium({ ...med, ...next }); rig(); },
    get lens() { return lens; },
    setLens(next) { lens = lensLook({ ...lens, ...next }); rig(); },
    setLight(next) { lights = [next ?? []].flat() as FilmLight[]; light = lights[0] ?? null; rig(); },
    setHalation(next, from) { tint = next; knee = from ?? null; },
    get ready() { return all; },
    set(next) {
      if (next === null) { on = false; drop(); return; }
      look = filmLook(next);
      on = true;
    },
    render(now, motion) {
      const only = bare();
      if (!live || dead || !on && !only || gl.isContextLost()) return;
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      if (!w || !h) return;
      // The Dev counter reads these stamps.
      if (on) stamps.push(performance.now());
      if (stamps.length > 240) stamps.shift();
      const caps = [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST].filter(c => gl.isEnabled(c));
      for (const c of caps) gl.disable(c);
      const { input } = size(w, h);
      if (!dirtMap) { gl.bindVertexArray(vao); bakeDirt(); }
      // A held frame must not trail into the next one.
      if (filmStale(now, at)) had = seen = false;
      at = now;
      // Copy the frame on the screen.
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      put(0, input.tex);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);

      const u = P.film.u, m = motion ?? null, depth = m?.depth ?? null, speed = m?.speed ?? null;
      const cam = m?.proj && m.projInv && m.view && m.world ? (m as FilmCamera) : null;
      // The frame time, in s, before at moves on.
      const span = had ? Math.min(now - last, 100) / 1000 : 0;
      const shot = filmShot(med, look);
      // With nothing to blend or blur, the finish reads the frame itself.
      const plain = only || look.blend === 0 && look.shutter === 0 && shot.roll === 0 && shot.keep === 0;
      const hist = plain ? null : history(buf!, w, h);
      if (hist) {
        gl.useProgram(P.film.p);
        put(1, hist[k ^ 1].tex);
        // The depth sampler must hold some texture, even when unread.
        put(2, depth ?? input.tex);
        gl.uniform1i(u.uSrc, 0);
        gl.uniform1i(u.uLast, 1);
        gl.uniform1i(u.uDepth, 2);
        gl.uniform1i(u.uHasDepth, depth ? 1 : 0);
        put(3, speed ?? input.tex);
        gl.uniform1i(u.uSpeed, 3);
        gl.uniform1f(u.uSpeedK, speed ? (m?.speedScale ?? 1) * span * look.shutter : 0);
        gl.uniform1f(u.uLeanK, speed ? (m?.speedScale ?? 1) * shot.rollS : 0);
        gl.uniform1f(u.uBlend, had ? look.blend : 0);
        gl.uniform1f(u.uKeep, had ? shot.keep : 0);
        // The first frame has no last camera: no blur.
        const blur = !!cam && seen;
        gl.uniform1f(u.uShutter, blur ? look.shutter : 0);
        gl.uniform1f(u.uLean, blur ? shot.roll : 0);
        gl.uniform1f(u.uZ, cam?.dist && cam.dist > 0 ? filmNdcZ(cam.proj, cam.dist) : 1);
        if (cam && blur) {
          gl.uniformMatrix4fv(u.uProjInv, false, cam.projInv);
          gl.uniformMatrix4fv(u.uWorld, false, cam.world);
          gl.uniformMatrix4fv(u.uPrevView, false, prevView);
          gl.uniformMatrix4fv(u.uPrevProj, false, prevProj);
        }
        gl.bindVertexArray(vao);
        tri(gl, hist[k]);
      }

      // Show the frame with the finish. The finish never feeds back.
      const src = hist ? hist[k] : input, t = tint ?? FINISH.halTint;
      put(0, src.tex);
      // Flares at named lights read no blurred frame.
      if (!only || lensOn(lens)) gl.generateMipmap(gl.TEXTURE_2D);
      if (only) {
        stage!.draw({ src: src.tex, w, h, ratio: pixelRatio(w), look, finish: NO_FINISH, lights, tint: t, knee: FINISH.halKnee, dirt: dirtMap!.tex, vao, now, still: true }, NO_FILM, lens);
      } else if (stage?.live && filmRig(med, lens, lights)) {
        // The lens and medium stage draws the finish too.
        stage.draw({ src: src.tex, w, h, ratio: pixelRatio(w), look, finish: fin, lights, tint: t, knee: knee ?? FINISH.halKnee, dirt: dirtMap!.tex, vao, now, still: reducedNow() }, med, lens);
      } else {
        gl.useProgram(P.show.p);
        put(1, dirtMap!.tex);
        const s = P.show.u;
        gl.uniform1i(s.uSrc, 0);
        gl.uniform1i(s.uDirt, 1);
        gl.uniform1f(s.uGrain, fin.grain);
        gl.uniform1f(s.uSplit, fin.split);
        gl.uniform1f(s.uHal, fin.hal);
        gl.uniform1f(s.uDirtK, fin.dirt);
        gl.uniform1f(s.uRoll, fin.roll);
        gl.uniform1f(s.uSunK, light && light.k > 0 ? light.k : 0);
        gl.uniform1f(s.uSunR, light?.r ?? 0);
        gl.uniform1f(s.uFall, light?.fall || FINISH.dirtFall);
        gl.uniform3f(s.uTint, t[0], t[1], t[2]);
        gl.uniform1f(s.uKnee, knee ?? FINISH.halKnee);
        gl.uniform1f(s.uHalOut, light?.r ? light.halOut ?? 1 : 1);
        gl.uniform2f(s.uSunAt, light?.at[0] ?? -9, light?.at[1] ?? -9);
        gl.uniform3f(s.uSunCol, ...(light?.col ?? [1, 1, 1]));
        gl.uniform1f(s.uTime, reducedNow() ? 0 : now / 1000);
        gl.uniform1f(s.uDpr, pixelRatio(w));
        gl.uniform1f(s.uAsp, w / h);
        gl.bindVertexArray(vao);
        tri(gl, null);
      }

      for (const unit of [3, 2, 1, 0]) put(unit, null);
      gl.bindVertexArray(null);
      for (const c of caps) gl.enable(c);
      // A plain frame leaves no history to blend from.
      if (!plain) k ^= 1;
      had = !plain;
      seen = !!cam && !only;
      last = now;
      if (cam) { prevView.set(cam.view); prevProj.set(cam.proj); }
    },
    reset: drop,
    dispose() {
      if (dead) return;
      dead = true;
      freeBuffers();
      if (dirtMap) { free(gl, dirtMap); dirtMap = null; }
      stage?.dispose();
      gl.deleteVertexArray(vao);
      if (live) freePrograms();
    },
  };
}
