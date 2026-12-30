// Shared: the environment runner. Every bundle, wired into one frame.
// A toy gives one GLSL function for its scene and gets the rest:
// sky, water helpers, rain in the air, the wet pane, flare, bloom, grade, output,
// one weather value, the hour of the day, and the site quality with a slow-frame watch.
// Raw WebGL2 only. shaderbench/ runs on it.
//
// Use:
//   const env = environment(canvas, { scene: `vec3 envScene(vec2 uv) { ... }` });
//   const env = await environmentReady(canvas, { ... });   // links off the main thread
//   env.state.hour = 19.5;            // any value in ENV_DEFAULTS
//   env.state.on.glass = false;       // switch a bundle off
//   env.state.tone = 'aces';          // the fitted ACES curve; 'film' is the default
//   env.weather(0.7);                 // dry (0) to storm (1)
//   env.touch();                      // after a change
// The scene returns linear light for a frame point; uv is 0 to 1.
// It can call every bundle (sk*, wt*, pp*, gw*, gr*) and read ENV_UNIFORMS.
// Its own uniforms go in the scene text and in `uniforms`: { uName: () => value }.
// Its own pictures go in `textures`: { tName: 'file.webp' }; the scene declares each as a sampler2D.
// state.light is the key light's place on the frame: it flares and lights rain and drops.
// state.lightColor sets its colour; state.frame = false takes the pane's foggy rim away.

import { GLASS_RAIN } from './glassrain.js';
import { BOKEH } from './bokeh.js';
import { WET_GLASS, wetGlassMotion, wetGlassDetail } from './wetglass.js';
import { WATER, waterDetail } from './water.js';
import { SKY, skyAt, skyDetail } from './sky.js';
import { PRECIP, precipDir, precipDetail } from './precip.js';
import { FLARE } from './flare.js';
import { GLOW, bloomChain, glowDetail } from './glow.js';
import { GRADE } from './grade.js';
import { OUTPUT } from './output.js';
import { weather } from './weather.js';
import { detail } from './detail.js';
import { pruneGLSL } from './glsl-prune.js';

// What a scene can read. The runner sets each one every frame.
export const ENV_UNIFORMS = /* glsl */`
uniform vec2 uRes, uLamp;
uniform float uTime, uWaterOn, uSwell, uChop, uSets, uRings, uSkyOn, uStars, uHazeD, uDay;
uniform int uOct, uRingN, uTapN, uAirN;
uniform float uAir, uSnow, uOrbs;
uniform vec2 uFall;
uniform vec3 uLampCol, uZen, uMid, uBand, uAnti, uSunD, uCloudLit, uCloudShade;
uniform float uCloud;
uniform int uCloudOct;`;

// Every value a toy or a control can set, with its start value.
export const ENV_DEFAULTS = { wet: 1, wind: 3, zoom: 1, fog: 0.4, patch: 0.4, defocus: 0, rad: 1, swell: 0.012, chop: 0.16, sets: 0.5, rings: 0.6, hour: 21.5, stars: 1, haze: 0.4, expo: 1, air: 0.6, snow: 0, clouds: 0.4, bloom: 0.5, thr: 0.9, orbs: 1, flGain: 0.6, flSize: 0.7, vig: 0.5, grain: 0.04, tintK: 1, tone: 'film' };

// The bundles a runner can switch.
export const ENV_PARTS = ['glass', 'water', 'air', 'sky', 'flare', 'glow', 'grade', 'out'];
// The grade's tint at tintK 1: the night-scene toys' haze lift.
const TINT = [0.0008, 0.0009, 0.0014];

const VS = `#version 300 es
out vec2 vUv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const HEAD = '#version 300 es\nprecision highp float;\nout vec4 outC;\n';
// What the scene and its passes can call.
const BUNDLES = `
${GLASS_RAIN}
${WATER}
${SKY}
${PRECIP}
${GLOW}`;
// A layer pass: one scene function writes each layer, premultiplied.
// The runner blends the passes in order, so each one lays over the last.
const passFS = (scene, { fn, ks, multi }, n) => {
  const vars = Array.from({ length: n }, (_, k) => `l${k}`);
  // Output slots follow attachment order, not scene sampler indices.
  const outputs = multi
    ? ks.map((_, i) => `layout(location = ${i}) out vec4 outL${i};`).join('\n')
    : 'out vec4 outL;\nuniform int uLay;';
  const write = multi
    ? ks.map((k, i) => `outL${i} = ${vars[k]};`).join(' ')
    : `outL = ${vars.slice(0, -1).reduceRight((rest, v, k) => `uLay == ${k} ? ${v} : ${rest}`, vars[n - 1])};`;
  return pruneGLSL(`#version 300 es\nprecision highp float;\n${outputs}\n` + ENV_UNIFORMS + BUNDLES + `
${scene}
void main() { vec4 ${vars.join(', ')}; ${fn}(gl_FragCoord.xy / uRes, ${vars.join(', ')}); ${write} }`);
};
// A pass is a function name, or { fn, layers }: the layers it fills, by sampler name.
// A pass that names its layers skips the draws for the others.
/** @param {string | { fn: string, layers?: string[], box?: boolean, on?: () => boolean }} pass @param {string[]} layers */
const passOf = (pass, layers) => {
  const { fn, layers: own = layers, box = false, on = null } = typeof pass === 'string' ? { fn: pass } : pass;
  const ks = own.map(name => layers.indexOf(name)).filter(k => k >= 0);
  // WebGL2 guarantees four outputs. Box probes accumulate into one.
  // D3D11 stalls on first draw to recompile multiple outputs (stimming-azxj).
  const multi = !box && ks.length > 1 && ks.length <= 4 &&
    new Set(ks).size === ks.length && !/Windows/i.test(navigator.userAgent);
  return { fn, box, on, ks, multi };
};
// The scene pass: the toy's scene, then rain or snow in the air.
const sceneFS = scene => HEAD + ENV_UNIFORMS + BUNDLES + `
${scene}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec3 c = envScene(uv);
  // precip.js: rain or snow in the air, lit by the sky and by the lamp.
  if (uAir > 0.0) {
    float w = uSnow > 0.5 ? ppSnow(uv, asp, uTime, uAir, uFall, uAirN) : ppRain(uv, asp, uTime, uAir, uFall, uAirN);
    float nearL = length(vec2((uv.x - uLamp.x) * asp, uv.y - uLamp.y));
    vec3 lit = mix(vec3(0.02, 0.022, 0.03), vec3(0.3, 0.32, 0.36), uDay) + uLampCol * 0.5 * exp(-nearL * 5.0);
    c += lit * w * (uSnow > 0.5 ? 1.8 : 0.7);
  }
  outC = vec4(c, 1.0);
}`;
const DOWN_FS = HEAD + `
uniform sampler2D tSrc;
uniform vec2 uTx, uDst;
void main() {
  vec2 uv = gl_FragCoord.xy / uDst;
  outC = vec4(0.25 * (texture(tSrc, uv + uTx * vec2(-1.0, -1.0)).rgb + texture(tSrc, uv + uTx * vec2(1.0, -1.0)).rgb
    + texture(tSrc, uv + uTx * vec2(-1.0, 1.0)).rgb + texture(tSrc, uv + uTx * vec2(1.0, 1.0)).rgb), 1.0);
}`;
const BOK_FS = HEAD + `
uniform sampler2D tSrc;
uniform vec2 uRad, uDst;
uniform float uBlades, uRimB;
${BOKEH}
void main() { outC = vec4(bokeh(tSrc, gl_FragCoord.xy / uDst, uRad, uBlades, 0.015, 500.0, uRimB), 1.0); }`;
// The pane's glass step. A test can pass other lines in its place.
const GLASS_MOD = `
    WgPane g = wgPane(pane, uZoom, uM, uFlow, uWet, uWind, 0.4, uFog, uPatch, edge);
    vec2 su = uv + g.off / vec2(asp, 1.0);
    col = wgView(g, texture(tScene, su).rgb, texture(tBok, su).rgb, uScatter, vec3(0.8, 0.84, 0.81), veil, glint);
    rim = g.rim; cover = g.cover; fog = g.fog;`;
// The pane pass: wet glass, then flare.
const paneFS = (glass, head = '') => HEAD + `
uniform sampler2D tScene, tBok;
uniform vec2 uRes, uM, uLamp;
uniform vec3 uLampCol, uTint;
uniform float uDay, uFlow, uWet, uWind, uZoom, uFog, uPatch, uScatter, uFlGain, uFlSize, uVig, uGrain, uSeed;
uniform float uGlassOn, uFlareOn, uGradeOn, uOutOn, uExpo, uFrame;
${GLASS_RAIN}
${WET_GLASS}
${FLARE}
${GRADE}
${OUTPUT}
${head}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y, day = uDay;
  // The pane is one unit tall; its frame is the edge of the view.
  vec2 pane = (uv - 0.5) * vec2(asp, 1.0);
  // With no frame in view, the pane has no cold rim.
  float edge = uFrame > 0.5 ? max(abs(pane.x) - 0.5 * asp, abs(pane.y) - 0.5) : -1.0;
  vec3 warm = vec3(1.0, 0.85, 0.7);
  vec3 veil = warm * 0.02 * (1.0 - day) + vec3(0.03) * day;
  vec3 glint = mix(warm * 0.3, vec3(0.6, 0.63, 0.66), day);
  vec3 col = texture(tScene, uv).rgb;
  float rim = 0.0, cover = 0.0, fog = 0.0;
  // wetglass.js: beads, runs, fog and the scattered view, together.
  if (uGlassOn > 0.5) {${glass}
  }
  // The near lamp lights the drops and the fog it passes.
  float near = length(vec2((uv.x - uLamp.x) * asp, uv.y - uLamp.y));
  col += uLampCol * ((cover * 0.5 + rim * 0.9) * exp(-near * 7.0) + fog * 0.6 * exp(-near * 5.0));
  // flare.js: the lamp flares the lens.
  if (uFlareOn > 0.5) col = flScreen(col, flFlare(uv, uLamp, asp, uLampCol, uFlSize, vec3(1.0)) * uFlGain);
  // The pane keeps linear light; the last pass finishes the frame.
  outC = vec4(col, 1.0);
}`;
// The last pass: bloom, then grade, then output.
const FINAL_FS = HEAD + `
uniform sampler2D tPane, tBloom;
uniform vec2 uRes;
uniform vec3 uTint;
uniform float uBloomK, uVig, uGrain, uSeed, uGradeOn, uOutOn, uExpo, uTone;
${GRADE}
${OUTPUT}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 col = texture(tPane, uv).rgb;
  // glow.js: the bloom chain's light goes back onto the frame.
  if (uBloomK > 0.0) col += texture(tBloom, uv).rgb * uBloomK;
  // grade.js: tint, vignette and grain.
  if (uGradeOn > 0.5) col = gdGrade(col, uv, uRes.x / uRes.y, gl_FragCoord.xy + vec2(uSeed * 37.0, uSeed * 91.0), uTint, uVig, 0.4, uGrain);
  // output.js: exposure, the film curve, sRGB and dither. Off, bright light clips.
  // uTone 1 picks the fitted ACES curve in place of the film curve.
  vec3 film = uTone > 0.5 ? ouFilmAces(col, uExpo, gl_FragCoord.xy) : ouFilm(col, uExpo, gl_FragCoord.xy);
  outC = vec4(uOutOn > 0.5 ? film : ouSrgb(clamp(col, 0.0, 1.0)), 1.0);
}`;

// Options:
//   scene     GLSL with vec3 envScene(vec2 uv). Required.
//   uniforms  the scene's own uniforms: { uName: () => number or array }.
//   textures  the scene's own pictures: { tName: url }. sRGB in, linear out, with mips.
//             A function in place of a url gives a live texture: () => WebGLTexture.
//   animated  true when the scene moves with no bundle on. Default false.
//   active    () => false stops the loop, for a page with other modes.
//   onFrame   called with the frame time in seconds, each loop frame.
//   onLevel   called when the detail level changes.
//   glass     other GLSL for the pane's glass step: for tests, or a curved pane.
//   pane      the glass step's own parts: { head, uniforms, textures }.
//             head is GLSL before main; textures is { tName: () => WebGLTexture }.
//   before    called with (w, h) before each frame's passes, on the same context.
//             It must leave the context in its default state.
//   share     another runner: this one uses its state, clock, motion and detail.
//   layers    sampler names for the passes' layers: ['tLayA', 'tLayB'].
//             The scene declares each one as a sampler2D and reads it.
//   passes    scene functions that fill the layers, drawn in order before the scene:
//             void fn(vec2 uv, out vec4 a, out vec4 b), one out per layer, premultiplied.
//             Each pass is its own program, so a large scene compiles in parts.
//             With passes, each program keeps only the functions it calls.
//             A pass may be { fn, layers: ['tLayA'] }: it then draws only those layers.
//             Up to four distinct layers share one draw outside Windows and box probes.
//             A pass with on: () => boolean skips its draws while on() is false.
//             Give on to a pass that draws nothing at times: no cars, no debris.
//             A pass with box: true draws only over the box it covers on screen.
//             The runner measures each box at a quarter size, one pass a frame.
//             Give box only to a pass whose shapes stay still for the camera.
//   boxKey    () => string: the camera. A new key clears every box.
//   lazy      true: the shaders compile at the first draw. For a runner that may never draw.
/**
 * The options for environment(); the list above gives each meaning.
 * @typedef {object} EnvOptions
 * @property {string} scene GLSL with vec3 envScene(vec2 uv).
 * @property {Record<string, () => number | number[]>} [uniforms]
 * @property {Record<string, string | (() => WebGLTexture | null)>} [textures] Uniform name to picture URL, or a live texture.
 * @property {((w: number, h: number) => void) | null} [before]
 * @property {boolean} [animated]
 * @property {() => boolean} [active]
 * @property {((t: number) => void) | null} [onFrame]
 * @property {(() => void) | null} [onLevel]
 * @property {string} [glass]
 * @property {{ head?: string, uniforms?: Record<string, () => number | number[]>, textures?: Record<string, () => WebGLTexture | null> }} [pane]
 * @property {{ state: object, clock: object, motion: object, detail: object } | null} [share] Another runner.
 * @property {number} [maxDpr]
 * @property {number} [budget]
 * @property {string[]} [layers] Sampler names for the passes' layers.
 * @property {(string | { fn: string, layers?: string[], box?: boolean, on?: () => boolean })[]} [passes] Scene functions that fill the layers, in draw order.
 * @property {(() => string) | null} [boxKey] The camera: a new key clears every pass's box.
 * @property {boolean} [lazy] Compiles at the first draw, for a runner that may never draw.
 */
/**
 * Runs one raw WebGL2 environment scene with every shared bundle wired in.
 * @param {HTMLCanvasElement} canvas
 * @param {EnvOptions} options
 */
export function environment(canvas, options) {
  const gl = envContext(canvas);
  const build = () => startPrograms(gl, options).map(q => finishProgram(gl, q));
  return runner(canvas, gl, options, options.lazy ? lazyPrograms(build, 5 + (options.passes?.length ?? 0)) : build());
}

// Stand-ins for the programs. The first use builds them all.
function lazyPrograms(build, n) {
  let set;
  const get = i => (set ??= build())[i];
  return Array.from({ length: n }, (_, i) => ({ get p() { return get(i).p; }, loc: name => get(i).loc(name) }));
}

/**
 * Like environment(), but the driver links the programs off the main thread.
 * The promise settles when every program is ready.
 * Use it for a large scene: the page and the intro keep their frames.
 * @param {HTMLCanvasElement} canvas
 * @param {EnvOptions} options
 */
export async function environmentReady(canvas, options) {
  const gl = envContext(canvas);
  const set = startPrograms(gl, options);
  // A timer poll, not a frame poll: a background tab still finishes.
  const wait = () => new Promise(r => setTimeout(r, 30));
  const par = gl.getExtension('KHR_parallel_shader_compile');
  if (par) while (!gl.isContextLost() && !set.every(q => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR))) await wait();
  // Without the extension the check blocks; one wait lets the intro paint first.
  else await wait();
  return runner(canvas, gl, options, set.map(q => finishProgram(gl, q)));
}

function envContext(canvas) {
  return /** @type {WebGL2RenderingContext} */ (canvas.getContext('webgl2', { antialias: false, alpha: false }));
}
// Sends the programs to the driver. It reads no status, so it does not block.
// The five runner programs come first; the layer passes follow.
/** @param {WebGL2RenderingContext} gl @param {EnvOptions} options */
function startPrograms(gl, { scene, glass = GLASS_MOD, pane = {}, layers = [], passes = [] }) {
  const sceneSrc = passes.length ? pruneGLSL(sceneFS(scene)) : sceneFS(scene);
  const passSrc = passes.map(pass => passFS(scene, passOf(pass, layers), layers.length));
  return [sceneSrc, DOWN_FS, BOK_FS, paneFS(glass, pane.head), FINAL_FS, ...passSrc].map(fs => {
    const p = gl.createProgram(), sh = [];
    for (const [type, src] of /** @type {[number, string][]} */ ([[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]])) {
      const s = /** @type {WebGLShader} */ (gl.createShader(type));
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      sh.push(s);
    }
    gl.linkProgram(p);
    return { p, sh };
  });
}
// Reads the link result. It blocks until the driver is done.
function finishProgram(gl, { p, sh }) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const bad = sh.find(s => !gl.getShaderParameter(s, gl.COMPILE_STATUS));
    throw new Error((bad ? gl.getShaderInfoLog(bad) : gl.getProgramInfoLog(p)) || 'the shader did not link');
  }
  const locs = new Map();
  return { p, loc: n => (locs.has(n) ? locs.get(n) : (locs.set(n, gl.getUniformLocation(p, n)), locs.get(n))) };
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {WebGL2RenderingContext} gl
 * @param {EnvOptions} options
 * @param {{ p: WebGLProgram, loc: (n: string) => WebGLUniformLocation | null }[]} progs
 */
function runner(canvas, gl, { uniforms = {}, textures = {}, animated = false, active = () => true, onFrame = null, onLevel = null, pane = {}, before = null, share = null, maxDpr = 2, budget = 2.6e6, layers = [], passes = [], boxKey = null }, progs) {
  const hdr = !!gl.getExtension('EXT_color_buffer_float');
  // Half-float targets keep bright lights; without them the frame clips early.
  function target() {
    const tex = gl.createTexture(), fbo = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const t = { tex, fbo, w: 0, h: 0, size(w, h) {
      if (t.w === w && t.h === h) return;
      t.w = w; t.h = h;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    } };
    return t;
  }
  const rtScene = target(), rt4 = target(), rt8 = target(), rtBok = target(), rtPane = target();
  const [progScene, progDown, progBok, progPane, progFinal, ...progPass] = progs;
  // A group reuses the layer textures, including after a resize.
  const lay = layers.length ? layerTargets() : null;
  // Each pass's program and the layers it fills.
  // rect is the measured box in uv: null draws the whole frame, [] draws nothing.
  const passList = passes.map((pass, i) => {
    const p = passOf(pass, layers);
    return { ...p, pr: progPass[i], rect: null, group: p.multi ? lay.group(p.ks) : null };
  });
  // The box probe: one box pass a frame at a quarter size, read back with no stall.
  const boxed = passList.filter(p => p.box);
  const probe = boxed.length ? { rt: target(), pbo: gl.createBuffer(), fence: null, pass: null, gen: 0, at: 0, key: '', buf: null } : null;
  function layerTargets() {
    const fbos = [], texs = [];
    for (let k = 0; k < layers.length; k++) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
      gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, 1, 1, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      fbos.push(fbo);
      texs.push(tex);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // Passes with the same ordered layers share one framebuffer.
    const groups = new Map();
    function group(ks) {
      const key = ks.join(',');
      if (groups.has(key)) return groups.get(key);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      const buffers = ks.map((k, i) => {
        const slot = gl.COLOR_ATTACHMENT0 + i;
        gl.framebufferTexture2D(gl.FRAMEBUFFER, slot, gl.TEXTURE_2D, texs[k], 0);
        return slot;
      });
      gl.drawBuffers(buffers);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      groups.set(key, fbo);
      return fbo;
    }
    const t = { fbos, texs, group, w: 0, h: 0, size(w, h) {
      if (t.w === w && t.h === h) return;
      t.w = w; t.h = h;
      for (const tex of texs) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      }
    } };
    return t;
  }
  // Takes a finished probe's box; a new camera key clears every box first.
  function boxRead() {
    const key = boxKey ? boxKey() : '';
    if (key !== probe.key) {
      probe.key = key; probe.gen++;
      for (const p of boxed) p.rect = null;
    }
    if (!probe.fence || gl.getSyncParameter(probe.fence, gl.SYNC_STATUS) !== gl.SIGNALED) return;
    gl.deleteSync(probe.fence);
    probe.fence = null;
    const { w: pw, h: ph } = probe.rt, buf = probe.buf;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, probe.pbo);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, buf);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    if (probe.gen !== probe.at) return;
    let x0 = pw, y0 = ph, x1 = -1, y1 = -1;
    for (let y = 0, i = 0; y < ph; y++) for (let x = 0; x < pw; x++, i += 4) {
      if (buf[i] > 0 || buf[i + 1] > 0 || buf[i + 2] > 0 || buf[i + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    const p = probe.pass;
    if (x1 < 0) { p.rect ||= []; return; }
    // The margin: three probe pixels and 1.5 % of the frame, for sway and slow change.
    const mx = 3 / pw + 0.015, my = 3 / ph + 0.015;
    const r = [Math.max(0, x0 / pw - mx), Math.max(0, y0 / ph - my), Math.min(1, (x1 + 1) / pw + mx), Math.min(1, (y1 + 1) / ph + my)];
    // A box only grows until the camera moves: a shape that moves on stays inside it.
    p.rect = p.rect && p.rect.length ? [Math.min(p.rect[0], r[0]), Math.min(p.rect[1], r[1]), Math.max(p.rect[2], r[2]), Math.max(p.rect[3], r[3])] : r;
  }
  // Draws the next box pass at a quarter size and starts its read.
  function boxProbe(sceneParts, w, h) {
    if (probe.fence) return;
    const pw = Math.max(8, Math.ceil(w / 4)), ph = Math.max(8, Math.ceil(h / 4));
    probe.rt.size(pw, ph);
    const p = boxed[(boxed.indexOf(probe.pass) + 1) % boxed.length];
    probe.pass = p; probe.at = probe.gen;
    sceneParts(p.pr);
    gl.uniform2f(p.pr.loc('uRes'), pw, ph);
    gl.bindFramebuffer(gl.FRAMEBUFFER, probe.rt.fbo);
    gl.viewport(0, 0, pw, ph);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // Every layer adds in: any pixel the pass touches shows.
    gl.blendFunc(gl.ONE, gl.ONE);
    for (const k of p.ks) { gl.uniform1i(p.pr.loc('uLay'), k); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const n = pw * ph * 4;
    if (!probe.buf || probe.buf.length !== n) {
      probe.buf = hdr ? new Float32Array(n) : new Uint8Array(n);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, probe.pbo);
      gl.bufferData(gl.PIXEL_PACK_BUFFER, probe.buf.byteLength, gl.STREAM_READ);
    } else gl.bindBuffer(gl.PIXEL_PACK_BUFFER, probe.pbo);
    gl.readPixels(0, 0, pw, ph, gl.RGBA, hdr ? gl.FLOAT : gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    probe.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.viewport(0, 0, w, h);
  }
  const bloom = bloomChain(gl);
  // The scene's own pictures. Each loads once; until then it is one clear pixel.
  const pics = Object.entries(textures).map(([name, src], i) => {
    // Units 0 and 1 belong to the passes; the pictures start at 4.
    if (typeof src === 'function') return { name, tex: null, live: src, unit: 4 + i };
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const img = new Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      // Row 0 of the file is the top; the shader wants v = 0 at the bottom.
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      touch();
    };
    img.src = src;
    return { name, tex, live: null, unit: 4 + i };
  });

  const S = share ? share.state : { on: Object.fromEntries(ENV_PARTS.map(k => [k, true])), ...ENV_DEFAULTS, light: [0.32, 0.52], lightColor: null };
  // The clock: time in seconds, and the grain's seed.
  const clock = share ? share.clock : { time: 0, seed: 0, frame: 0 };
  const motion = share ? share.motion : wetGlassMotion();
  const size = { w: 1, h: 1 };
  let looping = false, paused = false, dirty = false, lastT = 0;
  const D = share ? share.detail : detail({ maxDpr, budget, onChange: () => { onLevel?.(); touch(); } });
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // The loop runs only while something moves and someone can see it.
  const moving = () => active() && !paused && !document.hidden && !still.matches && (animated || (S.on.glass && S.wet > 0.001) || S.on.water || S.on.sky || S.on.air);
  function kick() {
    if (looping || !moving()) return;
    looping = true;
    lastT = 0;
    requestAnimationFrame(loop);
  }
  function loop(t) {
    if (!moving()) { looping = false; touch(); return; }
    const raw = lastT ? (t - lastT) / 1000 : 0.016, dt = Math.min(0.05, raw);
    lastT = t;
    // The watch steps the level down after two slow seconds.
    D.frame(raw);
    onFrame?.(raw);
    motion.step(dt, S.wind);
    clock.time += dt;
    if (++clock.frame & 1) clock.seed = clock.seed % 997 + 1;
    draw();
    requestAnimationFrame(loop);
  }
  // Asks for a frame: the loop if something moves, one still frame if not.
  function touch() {
    if (!active()) return;
    kick();
    if (looping || dirty) return;
    dirty = true;
    requestAnimationFrame(() => draw());
  }
  document.addEventListener('visibilitychange', touch);
  new ResizeObserver(touch).observe(canvas);

  // Sets a toy's own uniforms: a number, or an array of two to four.
  function setOwn(list, u) {
    for (const [name, get] of Object.entries(list)) {
      const v = typeof get === 'function' ? get() : get, at = u(name);
      if (typeof v === 'number') gl.uniform1f(at, v);
      else if (v.length === 2) gl.uniform2fv(at, v);
      else if (v.length === 3) gl.uniform3fv(at, v);
      else gl.uniform4fv(at, v);
    }
  }
  // Draws one frame. fw and fh force a frame size, for a check or a still.
  function draw(fw, fh) {
    dirty = false;
    if (!looping) motion.step(0, S.wind, true);
    // detail.js sets the pixel ratio; each bundle maps the level to its budget.
    const cw = Math.max(1, canvas.clientWidth), ch = Math.max(1, canvas.clientHeight), dpr = D.dpr(cw, ch);
    const wq = waterDetail(D.level), gq = wetGlassDetail(D.level);
    const w = fw || Math.max(1, Math.round(cw * dpr)), h = fh || Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (!fw) { size.w = w; size.h = h; }
    // Size every target here: a resize binds its texture, which must not happen between passes.
    rtScene.size(w, h); rt4.size(Math.ceil(w / 4), Math.ceil(h / 4)); rt8.size(Math.ceil(w / 8), Math.ceil(h / 8)); rtBok.size(Math.ceil(w * gq.bokehScale), Math.ceil(h * gq.bokehScale));
    rtPane.size(w, h);
    lay?.size(w, h);
    // The toy's own pass, before the runner's passes.
    before?.(w, h);
    // sky.js: the hour sets the palette, the sun and the daylight.
    const sk = skyAt(S.hour), day = S.on.sky ? sk.day : 0;
    // By day the key light is a pale sun, unless the toy sets its colour.
    const lamp = S.lightColor || (day > 0.5 ? [1.0, 0.93, 0.8] : [1.0, 0.8, 0.55]);
    const run = (pr, rt) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt ? rt.fbo : null);
      gl.viewport(0, 0, rt ? rt.w : w, rt ? rt.h : h);
      gl.useProgram(pr.p);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);
    const fall = precipDir(motion.speed, S.snow > 0.5), aq = precipDetail(D.level);
    // The scene's uniforms and pictures, for the scene and for each layer pass.
    const sceneParts = pr => {
      const u = pr.loc;
      gl.useProgram(pr.p);
      gl.uniform2f(u('uRes'), w, h); gl.uniform2f(u('uLamp'), S.light[0], S.light[1]); gl.uniform3fv(u('uLampCol'), lamp);
      gl.uniform1f(u('uSkyOn'), S.on.sky ? 1 : 0); gl.uniform1f(u('uStars'), sk.stars * S.stars); gl.uniform1f(u('uHazeD'), S.haze * 0.0008); gl.uniform1f(u('uDay'), day);
      gl.uniform1f(u('uCloud'), S.clouds); gl.uniform3fv(u('uCloudLit'), sk.cloudLit); gl.uniform3fv(u('uCloudShade'), sk.cloudShade); gl.uniform1i(u('uCloudOct'), skyDetail(D.level).cloudOctaves);
      gl.uniform3fv(u('uZen'), sk.zen); gl.uniform3fv(u('uMid'), sk.mid); gl.uniform3fv(u('uBand'), sk.band); gl.uniform3fv(u('uAnti'), sk.anti); gl.uniform3fv(u('uSunD'), sk.sun);
      gl.uniform1f(u('uAir'), S.on.air ? S.air : 0); gl.uniform1f(u('uSnow'), S.snow); gl.uniform2f(u('uFall'), fall[0], fall[1]); gl.uniform1i(u('uAirN'), S.snow > 0.5 ? aq.snow : aq.rain);
      gl.uniform1f(u('uOrbs'), S.on.glow ? S.orbs : 0);
      gl.uniform1i(u('uOct'), wq.octaves); gl.uniform1i(u('uRingN'), wq.ringLayers); gl.uniform1i(u('uTapN'), D.level > 0 ? 3 : 2);
      gl.uniform1f(u('uTime'), clock.time); gl.uniform1f(u('uWaterOn'), S.on.water ? 1 : 0);
      gl.uniform1f(u('uSwell'), S.swell); gl.uniform1f(u('uChop'), S.chop); gl.uniform1f(u('uSets'), S.sets); gl.uniform1f(u('uRings'), S.rings);
      // The scene's own uniforms: a number, or an array of two to four.
      setOwn(uniforms, u);
      for (const pic of pics) {
        gl.activeTexture(gl.TEXTURE0 + pic.unit);
        gl.bindTexture(gl.TEXTURE_2D, pic.live ? pic.live() : pic.tex);
        gl.uniform1i(u(pic.name), pic.unit);
      }
      gl.activeTexture(gl.TEXTURE0);
    };
    // The layer passes: each lays its shapes over the last, premultiplied.
    // Their units follow the pictures; units 0 and 1 belong to the runner.
    const layUnit = 4 + pics.length;
    if (lay) {
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      for (const fbo of lay.fbos) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (probe) boxRead();
      // Every layer takes the passes in order.
      for (const { pr, ks, rect, on, group } of passList) {
        if ((rect && !rect.length) || (on && !on())) continue;
        sceneParts(pr);
        if (rect) {
          gl.enable(gl.SCISSOR_TEST);
          const x0 = Math.floor(rect[0] * w), y0 = Math.floor(rect[1] * h);
          gl.scissor(x0, y0, Math.ceil(rect[2] * w) - x0, Math.ceil(rect[3] * h) - y0);
        }
        if (group) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, group);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        } else for (const k of ks) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, lay.fbos[k]);
          gl.uniform1i(pr.loc('uLay'), k);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        gl.disable(gl.SCISSOR_TEST);
      }
      if (probe) boxProbe(sceneParts, w, h);
      gl.disable(gl.BLEND);
    }
    sceneParts(progScene);
    let u = progScene.loc;
    if (lay) {
      lay.texs.forEach((tex, k) => {
        gl.activeTexture(gl.TEXTURE0 + layUnit + k);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(u(layers[k]), layUnit + k);
      });
      gl.activeTexture(gl.TEXTURE0);
    }
    run(progScene, rtScene);
    // A layer stays unbound while a pass draws into it.
    if (lay) {
      lay.texs.forEach((_, k) => { gl.activeTexture(gl.TEXTURE0 + layUnit + k); gl.bindTexture(gl.TEXTURE_2D, null); });
      gl.activeTexture(gl.TEXTURE0);
    }
    if (S.on.glass) {
      // bokeh.js: two 4x4 box steps to an eighth, then the disc gather at half size.
      u = progDown.loc;
      gl.useProgram(progDown.p);
      gl.uniform1i(u('tSrc'), 0);
      gl.bindTexture(gl.TEXTURE_2D, rtScene.tex); gl.uniform2f(u('uTx'), 1 / w, 1 / h); gl.uniform2f(u('uDst'), rt4.w, rt4.h);
      run(progDown, rt4);
      gl.bindTexture(gl.TEXTURE_2D, rt4.tex); gl.uniform2f(u('uTx'), 1 / rt4.w, 1 / rt4.h); gl.uniform2f(u('uDst'), rt8.w, rt8.h);
      run(progDown, rt8);
      u = progBok.loc;
      gl.useProgram(progBok.p);
      gl.bindTexture(gl.TEXTURE_2D, rt8.tex);
      gl.uniform1i(u('tSrc'), 0);
      // Scatter sets the disc size; fog alone keeps a fair disc.
      const rad = 0.024 * S.rad * Math.max(S.defocus, S.fog > 0 || S.patch > 0 ? 0.6 : 0);
      gl.uniform2f(u('uRad'), rad * h / w, rad); gl.uniform2f(u('uDst'), rtBok.w, rtBok.h);
      gl.uniform1f(u('uBlades'), 0); gl.uniform1f(u('uRimB'), 0.3);
      run(progBok, rtBok);
    }
    u = progPane.loc;
    gl.useProgram(progPane.p);
    gl.bindTexture(gl.TEXTURE_2D, rtScene.tex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rtBok.tex);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u('tScene'), 0); gl.uniform1i(u('tBok'), 1);
    gl.uniform2f(u('uRes'), w, h); gl.uniform2f(u('uM'), motion.m[0], motion.m[1]); gl.uniform2f(u('uLamp'), S.light[0], S.light[1]);
    gl.uniform3fv(u('uLampCol'), lamp); gl.uniform3fv(u('uTint'), TINT.map(x => x * S.tintK));
    gl.uniform1f(u('uDay'), day); gl.uniform1f(u('uFlow'), motion.flow); gl.uniform1f(u('uWind'), motion.speed); gl.uniform1f(u('uSeed'), clock.seed);
    gl.uniform1f(u('uScatter'), Math.min(1, S.defocus / 0.15));
    for (const [name, k] of [['uWet', 'wet'], ['uZoom', 'zoom'], ['uFog', 'fog'], ['uPatch', 'patch'], ['uFlGain', 'flGain'], ['uFlSize', 'flSize'], ['uVig', 'vig'], ['uGrain', 'grain'], ['uExpo', 'expo']]) gl.uniform1f(u(name), S[k]);
    for (const [name, k] of [['uGlassOn', 'glass'], ['uFlareOn', 'flare']]) gl.uniform1f(u(name), S.on[k] ? 1 : 0);
    gl.uniform1f(u('uFrame'), S.frame === false ? 0 : 1);
    // The toy's own pane parts. Units 0 and 1 hold the scene; these start at 2.
    if (pane.uniforms) setOwn(pane.uniforms, u);
    Object.entries(pane.textures || {}).forEach(([name, get], i) => {
      gl.activeTexture(gl.TEXTURE2 + i);
      gl.bindTexture(gl.TEXTURE_2D, get());
      gl.uniform1i(u(name), 2 + i);
    });
    gl.activeTexture(gl.TEXTURE0);
    run(progPane, rtPane);
    // glow.js: the chain halves the frame down, then tents it back up.
    const glowTex = S.on.glow && S.bloom > 0 ? bloom.render(rtPane.tex, w, h, { threshold: S.thr, levels: glowDetail(D.level).levels }) : null;
    u = progFinal.loc;
    gl.useProgram(progFinal.p);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glowTex || rtPane.tex);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtPane.tex);
    gl.uniform1i(u('tPane'), 0); gl.uniform1i(u('tBloom'), 1);
    gl.uniform2f(u('uRes'), w, h); gl.uniform3fv(u('uTint'), TINT.map(x => x * S.tintK));
    gl.uniform1f(u('uBloomK'), glowTex ? S.bloom : 0); gl.uniform1f(u('uSeed'), clock.seed);
    for (const [name, k] of [['uVig', 'vig'], ['uGrain', 'grain'], ['uExpo', 'expo']]) gl.uniform1f(u(name), S[k]);
    for (const [name, k] of [['uGradeOn', 'grade'], ['uOutOn', 'out']]) gl.uniform1f(u(name), S.on[k] ? 1 : 0);
    gl.uniform1f(u('uTone'), S.tone === 'aces' ? 1 : 0);
    run(progFinal, null);
  }

  return {
    gl, state: S, clock, motion, detail: D, size, draw, touch,
    get paused() { return paused; },
    set paused(v) { paused = !!v; touch(); },
    // weather.js: one value, dry (0) to storm (1), sets every weather value in the state.
    weather(k) {
      const w = weather(k);
      Object.assign(S, { wet: w.rain, wind: w.wind, fog: w.fog, patch: w.patches, rings: w.rings, chop: w.chop, swell: w.swell, sets: w.sets, haze: w.haze, air: w.air, clouds: w.clouds });
      touch();
      return w;
    },
  };
}
