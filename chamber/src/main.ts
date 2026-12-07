import { initPage, audioKit, fitCanvas, whenVisible, reduced, onReducedChange, onQuality, stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
mark('libs');

// The intro holds until the page, the font and the first frame are ready.
playIntro({ ready: pageReady() });

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
// Box-Muller gives one normal sample.
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random());

const PI = Math.PI, TAU = PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

/* ---------- settings ---------- */
// Source and Magnet persist per browser; storage is optional.
const saved = (k: string) => { try { return localStorage.getItem(`stimming.chamber.${k}`); } catch { return null; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(`stimming.chamber.${k}`, String(v)); } catch { /* storage is optional */ } };
const num = (k: string, d: number) => { const v = saved(k); return v != null && isFinite(+v) ? +v : d; };
const SOURCES = ['cosmic', 'mantle', 'beta'];
interface Options { src: string; mag: number; act: number; mist: number; light: string; life: number; [key: string]: string | number; }
const opts: Options = {
  src: SOURCES.includes(saved('src') as string) ? saved('src') as string : 'mantle',
  mag: clamp(num('mag', 0)),
  act: 1, mist: 1, light: 'side', life: 2.4,
};
// The shell builds every control; actions bind once the sim exists.
const act = { shower() {}, redraw() {} };
const row = (id: string, label: string, value: string, options: [string, string][]) => ({ type: 'choice' as const, id, label, value, persist: true, options: options.map(([v, l]) => ({ value: v, label: l })),
  onPick: (v: string) => { opts[id] = id === 'light' ? v : +v; act.redraw(); } });
const ui = initPage({ id: 'chamber', bar: {
  choice: { label: 'Source', value: opts.src,
    options: [{ value: 'cosmic', label: 'Cosmic', key: '1' }, { value: 'mantle', label: 'Mantle', key: '2' }, { value: 'beta', label: 'Beta', key: '3' }],
    onPick: v => { opts.src = v; save('src', v); act.redraw(); } },
  // Magnet sets how hard the field bends the tracks.
  slider: { label: 'Magnet', min: 0, max: 1, step: 0.01, value: opts.mag, onInput: v => { opts.mag = v; save('mag', v); } },
  actions: [{ verb: 'shower', label: 'Shower', key: 'Space', onPress: () => act.shower() }],
  settings: [
    row('act', 'Activity', '1', [['0.5', 'Low'], ['1', 'Medium'], ['2', 'High']]),
    row('mist', 'Mist', '1', [['0.5', 'Thin'], ['1', 'Some'], ['1.8', 'Thick']]),
    row('light', 'Light', 'side', [['side', 'Side'], ['corner', 'Corner'], ['top', 'Top']]),
    row('life', 'Tracks', '2.4', [['1.4', 'Brief'], ['2.4', 'Medium'], ['4.5', 'Long']]),
  ],
  quality: true,
  keys: [['click', 'place the source'], ['drag', 'stir the mist']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Place the source'], ['click', 'Add a track in Cosmic'], ['drag', 'Stir the mist'],
    ['space', 'Start a shower'], ['1 2 3', 'Select the source']],
} });
// Settings rows restore stored values; the sim reads them once.
for (const id of ['act', 'mist', 'life']) opts[id] = +ui.setting(id).value;
opts.light = ui.setting('light').value;
// A test hook sets values from the address, for screenshots.
const qs = new URLSearchParams(location.search);
for (const k of Object.keys(opts)) if (qs.has(k)) opts[k] = typeof opts[k] === 'number' ? +(qs.get(k) as string) : qs.get(k) as string;
let reduce = reduced();
onReducedChange(v => { reduce = v; if (!v) wake(); });

/* ---------- WebGL2 ---------- */
mark('build');
const stage = document.getElementById('stage')!;
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext;
// A failed start still frees the intro.
const fail = () => { (stage.querySelector('.fail') as HTMLElement).hidden = false; mark('first-frame'); throw new Error('no webgl2'); };
if (!gl) fail();
// Half floats keep the fade smooth; bytes are the fallback.
const FLOAT = !!gl.getExtension('EXT_color_buffer_float');

const QUAD_VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
const NOISE = `
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }
float fbm3(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s / 0.875; }
`;

/* ---------- K1: accumulation and decay (pattern from Star trails and Sonar) ---------- */
// The plate holds four channels.
// R: fresh condensation, a fast flash. G: the droplet trail, a slow glow.
// B: mist density. A: not used.
// Each frame advects the plate through the air, then fades R and G by exp(-dt/tau).
const MAXSW = 8;
const MIST = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uRes;
uniform float uDt, uTime, uU, uFlow, uKf, uKt, uDiff, uMistK, uEps;
uniform vec4 uSw[${MAXSW}]; uniform float uSwA[${MAXSW}];
in vec2 vUv; out vec4 o;
${NOISE}
// A stream function: its curl gives a flow with no sources or sinks.
float psi(vec2 p) { return vnoise(p + vec2(uTime * 0.05, 0.0)) + 0.5 * vnoise(p * 2.1 - vec2(0.0, uTime * 0.07)); }
vec2 vel(vec2 px) {
  vec2 p = px / (uU * 32.0);
  const float e = 0.05;
  vec2 v = vec2(psi(p + vec2(0.0, e)) - psi(p - vec2(0.0, e)), psi(p - vec2(e, 0.0)) - psi(p + vec2(e, 0.0))) / (2.0 * e);
  v = v * uU * 1.6 * uFlow + vec2(uU * 0.35, uU * 0.12) * uFlow;
  // Each drag leaves a short-lived push in the air.
  for (int i = 0; i < ${MAXSW}; i++) {
    float a = uSwA[i];
    if (a <= 0.0) continue;
    vec2 d = px - uSw[i].xy;
    v += uSw[i].zw * a * exp(-dot(d, d) / (uU * uU * 64.0));
  }
  float s = length(v), cap = uU * 30.0;
  return s > cap ? v * cap / s : v;
}
void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 q = (px - vel(px) * uDt) / uRes;
  vec2 tx = 1.0 / uRes;
  vec4 c = texture(uSrc, q);
  vec4 n = 0.25 * (texture(uSrc, q + vec2(tx.x, 0.0)) + texture(uSrc, q - vec2(tx.x, 0.0)) + texture(uSrc, q + vec2(0.0, tx.y)) + texture(uSrc, q - vec2(0.0, tx.y)));
  // The trail spreads a little as droplets grow; the flash stays sharp.
  c.r = mix(c.r, n.r, uDiff * 0.3) * uKf;
  c.g = mix(c.g, n.g, uDiff) * uKt;
  c.rg = max(c.rg - uEps, 0.0);
  // Mist relaxes toward a slow noise field, so drags heal over time.
  float base = fbm3(px / (uU * 24.0) + vec2(uTime * 0.021, -uTime * 0.013));
  c.b = mix(c.b, base, uMistK);
  o = vec4(c.rgb, 0.0);
}`;
// A segment draws as a soft line with ramped ends.
// Adjacent segments overlap their ramps, so joins add up to one.
const SEG_VS = `#version 300 es
in vec2 aCorner; in vec4 aSeg; in vec4 aCol;
uniform vec2 uRes;
out vec2 vP; flat out vec4 vSeg; flat out vec4 vCol;
void main() {
  vec2 a = aSeg.xy, b = aSeg.zw; float w = aCol.a;
  vec2 d = b - a; float L = length(d);
  vec2 t = L > 1e-3 ? d / L : vec2(1, 0), n = vec2(-t.y, t.x);
  float r = w * 3.0 + 1.0;
  vec2 p = mix(a, b, aCorner.x * 0.5 + 0.5) + t * aCorner.x * r + n * aCorner.y * r;
  vP = p; vSeg = aSeg; vCol = aCol;
  gl_Position = vec4(p / uRes * 2.0 - 1.0, 0.0, 1.0);
}`;
const SEG_FS = `#version 300 es
precision highp float;
in vec2 vP; flat in vec4 vSeg; flat in vec4 vCol; out vec4 o;
void main() {
  vec2 a = vSeg.xy, b = vSeg.zw; float w = vCol.a;
  vec2 d = b - a; float L = length(d);
  float k;
  if (L < 0.05) { float r = length(vP - a) / w; k = exp(-r * r); }
  else {
    vec2 t = d / L; float s = dot(vP - a, t); float q = dot(vP - a, vec2(-t.y, t.x)) / w;
    float h = w * 1.2;
    k = exp(-q * q) * clamp((s + h) / (2.0 * h), 0.0, 1.0) * clamp((L + h - s) / (2.0 * h), 0.0, 1.0);
  }
  o = vec4(vCol.rgb * k, 0.0);
}`;
/* ---------- end K1 ---------- */

// The view: velvet, mist and droplets lit by one raking lamp.
const OUT_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uRes;
uniform float uTime, uU, uMist, uD0;
uniform vec2 uDir; uniform vec3 uSrcPos;
in vec2 vUv; out vec4 o;
${NOISE}
void main() {
  vec2 px = gl_FragCoord.xy;
  vec4 s = texture(uSrc, vUv);
  // Two rings of taps, turned at random per pixel, give a soft halo.
  // The random turn breaks the taps into grain, not ghost copies.
  float halo = 0.0, rot = hash12(px) * 6.2832;
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0472 + rot;
    vec2 dir = vec2(cos(a), sin(a)) * uU / uRes;
    halo += texture(uSrc, vUv + dir * 0.9).g + texture(uSrc, vUv + dir * 2.0).g * 0.6;
  }
  halo *= 0.1;
  // Depth into the beam, in view heights, from the lit edge.
  float d = (dot(px, uDir) - uD0) / min(uRes.x, uRes.y);
  float across = dot(px, vec2(-uDir.y, uDir.x)) / min(uRes.x, uRes.y);
  // Shafts: the beam breaks into slow bands along its length.
  float shaft = 0.72 + 0.28 * fbm3(vec2(across * 4.0, d * 0.35 - uTime * 0.015));
  float lit = (0.1 + 1.15 * exp(-d * 1.5)) * shaft;
  vec3 lamp = vec3(0.92, 0.96, 1.0);
  // Black velvet: a deep floor with a faint nap.
  vec3 c = vec3(0.0022, 0.0022, 0.0034) * (0.75 + 0.5 * vnoise(px / 1.7));
  c += vec3(0.008, 0.009, 0.013) * exp(-d * 5.0);
  // Mist: thin vapour that the beam catches.
  // Wisps show only where the beam is strong.
  float m = smoothstep(0.42, 0.95, s.b);
  c += vec3(0.04, 0.047, 0.06) * m * m * uMist * lit * lit;
  // Droplets: the trail, the fresh flash and the halo.
  float drop = s.g * 1.05 + s.r * 0.9 + halo * 0.35;
  c += lamp * drop * lit;
  // The source is a speck that catches the light.
  if (uSrcPos.z > 0.0) {
    vec2 r = (px - uSrcPos.xy) / uU;
    float rr = dot(r, r);
    c += vec3(1.0, 0.94, 0.86) * (0.32 * exp(-rr / 0.35) + 0.035 * exp(-rr / 9.0)) * uSrcPos.z * (0.4 + lit);
  }
  c = 1.0 - exp(-c * 1.25);
  vec2 q = vUv - 0.5;
  c *= 1.0 - dot(q * vec2(1.0, 1.25), q) * 0.85;
  c += (hash12(px + fract(uTime * 7.13) * 911.0) - 0.5) * 0.006;
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  o = vec4(c, 1.0);
}`;

function program(vs: string, fs: string, attrs: string[]) {
  const p = gl.createProgram() as WebGLProgram;
  ([[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const).forEach(([type, src]) => {
    const sh = gl.createShader(type) as WebGLShader; gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); fail(); }
    gl.attachShader(p, sh);
  });
  attrs.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); fail(); }
  const u: Record<string, WebGLUniformLocation | null> = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = (gl.getActiveUniform(p, i) as WebGLActiveInfo).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}
const P = {
  mist: program(QUAD_VS, MIST, ['aPos']),
  seg: program(SEG_VS, SEG_FS, ['aCorner', 'aSeg', 'aCol']),
  out: program(QUAD_VS, OUT_FS, ['aPos']),
};

const corners = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
const quadVao = gl.createVertexArray();
gl.bindVertexArray(quadVao);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

// Segment data: a.xy, b.xy in pixels, then fresh, trail, unused and width.
const MAXSEG = 16000;
const inst = new Float32Array(MAXSEG * 8);
const segVao = gl.createVertexArray();
gl.bindVertexArray(segVao);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const instBuf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
gl.enableVertexAttribArray(1);
gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0);
gl.vertexAttribDivisor(1, 1);
gl.enableVertexAttribArray(2);
gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
gl.vertexAttribDivisor(2, 1);
gl.bindVertexArray(null);

interface Target { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number; }
function target(w: number, h: number): Target {
  const tex = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  if (FLOAT) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
  const fb = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, fb, w, h };
}
const drop = (t: Target) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); };
let acc: Target[] = [], ai = 0;

interface Swirl { x: number; y: number; vx: number; vy: number; age: number; life: number; }
// The swirl list feeds drag pushes to the mist pass.
const swirls: Swirl[] = [];
const swBuf = new Float32Array(MAXSW * 4), swA = new Float32Array(MAXSW);
function mistPass(dt: number, mistK?: number) {
  const src = acc[ai], dst = acc[1 - ai];
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h);
  gl.useProgram(P.mist.p); gl.bindVertexArray(quadVao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
  const u = P.mist.u;
  gl.uniform1i(u.uSrc, 0);
  gl.uniform2f(u.uRes, W, H);
  gl.uniform1f(u.uDt, dt);
  gl.uniform1f(u.uTime, t);
  gl.uniform1f(u.uU, U);
  // Reduced motion stops the air; tracks fade in place.
  gl.uniform1f(u.uFlow, reduce ? 0 : 1);
  gl.uniform1f(u.uKf, Math.exp(-dt / 0.28));
  gl.uniform1f(u.uKt, Math.exp(-dt / (opts.life * 0.42)));
  gl.uniform1f(u.uDiff, reduce ? 0 : clamp(dt * 1.6, 0, 0.3));
  gl.uniform1f(u.uMistK, mistK ?? 1 - Math.exp(-dt / 7));
  gl.uniform1f(u.uEps, FLOAT ? 0.002 * dt : 0.6 / 255);
  swBuf.fill(0); swA.fill(0);
  swirls.forEach((s, i) => { swBuf.set([s.x, s.y, s.vx, s.vy], i * 4); swA[i] = reduce ? 0 : (1 - s.age / s.life) ** 2; });
  gl.uniform4fv(u['uSw[0]'], swBuf);
  gl.uniform1fv(u['uSwA[0]'], swA);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  ai = 1 - ai;
}
function segPass(count: number) {
  if (!count) return;
  const dst = acc[ai];
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h);
  gl.useProgram(P.seg.p); gl.bindVertexArray(segVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, count * 8);
  gl.uniform2f(P.seg.u.uRes, dst.w, dst.h);
  // Only the light channels add; mist keeps its value.
  gl.colorMask(true, true, false, false);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  gl.disable(gl.BLEND);
  gl.colorMask(true, true, true, true);
}

/* ---------- tracks ---------- */
// U is one chamber unit in pixels: a hundredth of the short side.
// A unit is about 2.5 mm, so the view spans about 25 cm.
let W = 1, H = 1, dpr = 1, U = 1, t = 0, lastEvent = 0;
const source = { x: 0, y: 0, placed: false };
// A track is a list of segments: ax, ay, bx, by, strength, width.
// It grows in over GROW seconds, as droplets form on the ions.
const GROW = 0.32;
type Kind = 'a' | 'b' | 'm' | 'd';
interface Track { seg: Float32Array; age: number; fresh: number; born: boolean; kind: Kind; }
const tracks: Track[] = [];
const inView = (x: number, y: number, m: number) => x > -m && y > -m && x < W + m && y < H + m;

// One charged particle walks in small steps.
// The magnet turns it by ds / R, with R proportional to momentum.
// Small-angle scattering grows as the particle slows.
interface WalkOptions {
  x: number; y: number; th: number; ds: number; len: number; p: number; q: number; R: number; scat: number;
  z?: number; slow?: number; pEnd?: number; dz?: number; bead?: boolean; delta?: number;
  k(f: number, p: number): number;
  w(f: number): number;
}
function walk(o: WalkOptions) {
  const seg: number[] = [];
  let { x, y, th } = o;
  const ds = o.ds * U, B = opts.mag;
  let s = 0, z = o.z ?? 0, entered = false;
  const kids: [number, number, number][] = [];
  while (s < o.len * U) {
    const f = s / (o.len * U);
    const p = Math.max(0.03, o.p * Math.pow(1 - f, o.slow ?? 0) + (o.pEnd ?? 0));
    th += clamp(gauss() * o.scat * Math.sqrt(o.ds) / p, -0.6, 0.6);
    th += o.q * B * o.ds / (o.R * p);
    const nx = x + Math.cos(th) * ds, ny = y + Math.sin(th) * ds;
    // Depth: a particle that leaves the lit layer leaves no trail.
    if (o.dz) { z += gauss() * o.dz; if (Math.abs(z) > 1.6) break; }
    const k = o.k(f, p) * Math.exp(-z * z * 1.5) * (o.bead ? 0.45 + Math.random() * 1.1 : 1);
    seg.push(x, y, nx, ny, k, o.w(f) * dpr);
    if (o.delta && Math.random() < o.delta * o.ds) kids.push([nx, ny, th]);
    x = nx; y = ny; s += ds;
    // A walk may start off screen; it ends once it leaves the view.
    if (inView(x, y, 20 * U)) entered = true;
    else if (entered) break;
  }
  return { seg: new Float32Array(seg), kids };
}
// Kind is a, b, m or d: alpha, beta, muon or delta ray.
function add(seg: Float32Array, delay = 0, kind: Kind = 'b') { if (seg.length) { tracks.push({ seg, age: -delay, fresh: 1, born: false, kind }); lastEvent = t; } }

// A low-energy electron knocked loose: short, curly, tight in the magnet.
function delta(x: number, y: number, th: number, delay: number) {
  const p = rnd(0.12, 0.35);
  const { seg } = walk({ x, y, th: th + (Math.random() < 0.5 ? 1 : -1) * rnd(1.0, 1.45), p, q: -1, R: 26, slow: 0.55, pEnd: 0.02, len: 6 + 22 * p, ds: 0.4, scat: 0.04, k: (f, p) => 0.42 * Math.min(2.4, 1 / Math.sqrt(p)), w: () => 0.95, bead: true, dz: 0.03 });
  add(seg, delay, 'd');
}
// Alpha: short, thick and straight. It brightens at the end (Bragg peak).
function alpha(x: number, y: number, th: number, len: number, delay = 0) {
  const kink = Math.random() < 0.25 ? rnd(0.82, 0.95) : 2;
  const { seg, kids } = walk({
    x, y, th, p: 1, q: 1, R: 900, len, ds: 0.7, scat: 0.002,
    k: f => 1.35 * (1 + 0.9 * Math.pow(f, 3)),
    w: f => 2.1 * (0.85 + 0.45 * f * f), delta: 0.01,
  });
  // A rare hard nudge from a nucleus bends the last stretch.
  if (kink < 1) {
    const n = seg.length / 6, i0 = Math.floor(n * kink), da = rnd(0.25, 0.6) * (Math.random() < 0.5 ? 1 : -1);
    const px = seg[i0 * 6], py = seg[i0 * 6 + 1];
    const c = Math.cos(da), s = Math.sin(da);
    for (let i = i0; i < n; i++) for (const j of [0, 2]) {
      const dx = seg[i * 6 + j] - px, dy = seg[i * 6 + j + 1] - py;
      seg[i * 6 + j] = px + c * dx - s * dy; seg[i * 6 + j + 1] = py + s * dx + c * dy;
    }
  }
  add(seg, delay, 'a');
  kids.forEach(([kx, ky, kth]) => delta(kx, ky, kth, delay));
}
// Beta: thin, long and wiggly. It curls tighter as it slows.
function beta(x: number, y: number, th: number, p0: number, delay = 0, q = -1) {
  const { seg } = walk({
    x, y, th, p: p0, q, R: 26, slow: 0.55, pEnd: 0.03, len: 14 + 40 * Math.pow(p0, 1.3),
    ds: 0.5, scat: 0.045, k: (f, p) => 0.34 * Math.min(2.6, 1 / Math.sqrt(p)), w: () => 0.9, bead: true, dz: 0.025, z: rnd(-0.5, 0.5),
  });
  add(seg, delay, 'b');
}
// Muon: long, straight and thin; it crosses the whole view.
function muon(x: number, y: number, th: number, delay = 0, gain = 1) {
  const D = Math.hypot(W, H);
  const sx = x - Math.cos(th) * D, sy = y - Math.sin(th) * D;
  const p = rnd(40, 140);
  const { seg, kids } = walk({
    x: sx, y: sy, th, p, q: Math.random() < 0.56 ? 1 : -1, R: 26, len: 4 * D / U, ds: 1.5, scat: 0.0015,
    k: () => 0.3 * gain, w: () => 0.85, bead: true, delta: 0.006,
  });
  // The walk starts off screen; drop the steps before the view.
  let i = 0;
  while (i < seg.length && !inView(seg[i + 2], seg[i + 3], 20 * U)) i += 6;
  add(seg.slice(i), delay, 'm');
  kids.forEach(([kx, ky, kth]) => { if (inView(kx, ky, 0)) delta(kx, ky, kth, delay); });
}
// A fast cosmic electron: long, mostly straight, a little curved.
function cosmicElectron(delay = 0) {
  const th = rnd(0, TAU), x = rnd(0.1, 0.9) * W, y = rnd(0.1, 0.9) * H;
  const D = Math.hypot(W, H) * 0.5;
  beta(x - Math.cos(th) * D, y - Math.sin(th) * D, th, rnd(1.6, 4.5), delay, Math.random() < 0.5 ? 1 : -1);
}

// The source emits from a small patch around its point.
function fromSource(fn: (x: number, y: number, th: number) => void) {
  const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 1.1 * U;
  fn(source.x + Math.cos(a) * r, source.y + Math.sin(a) * r, rnd(0, TAU));
}
// Thoriated mantle: thorium's chain gives alphas, and some betas.
// Thoron decays in under a second, so alphas often come in close pairs.
function mantleAlpha() {
  fromSource((x, y, th) => {
    // Steep tracks leave the lit layer, so they look shorter.
    const len = rnd(14, 30) * Math.cos(rnd(0, 1.0));
    alpha(x, y, th, len);
    if (Math.random() < 0.35) alpha(x, y, rnd(0, TAU), rnd(16, 30) * Math.cos(rnd(0, 0.8)), rnd(0.06, 0.45));
  });
}
const sourceBeta = (lo: number, hi: number) => fromSource((x, y, th) => beta(x, y, th, rnd(lo, hi)));
function radonAlpha() { alpha(rnd(0.05, 0.95) * W, rnd(0.05, 0.95) * H, rnd(0, TAU), rnd(12, 26) * Math.cos(rnd(0, 1.1))); }

// Rates per second at Medium activity.
const RATES: Record<string, [number, () => void][]> = {
  cosmic: [[0.45, () => muon(rnd(0.1, 0.9) * W, rnd(0.1, 0.9) * H, rnd(0, TAU))], [0.3, () => cosmicElectron()], [0.25, radonAlpha]],
  mantle: [[2.6, mantleAlpha], [0.7, () => sourceBeta(0.35, 1.5)]],
  beta: [[2.8, () => sourceBeta(0.2, 1.6)]],
};
function spawn(dt: number) {
  const list = opts.src === 'cosmic' ? RATES.cosmic : [...RATES.cosmic, ...RATES[opts.src]];
  for (const [rate, fn] of list) if (Math.random() < rate * opts.act * dt) fn();
}
// A cosmic shower: dozens of near-parallel tracks within a blink.
function shower() {
  clatter();
  const th = rnd(0, TAU), nx = -Math.sin(th), ny = Math.cos(th);
  const cx = rnd(0.3, 0.7) * W, cy = rnd(0.3, 0.7) * H, span = Math.hypot(W, H) * 0.6;
  const n = Math.round(rnd(24, 44));
  for (let i = 0; i < n; i++) {
    const o = gauss() * span * 0.35, a = th + gauss() * 0.035, d = rnd(0, 0.15);
    const x = cx + nx * o, y = cy + ny * o;
    if (Math.random() < 0.7) muon(x, y, a, d, 1.5);
    else beta(x - Math.cos(a) * span, y - Math.sin(a) * span, a, rnd(0.8, 3), d, Math.random() < 0.5 ? 1 : -1);
  }
  wake();
}


/* ---------- sound ---------- */
// Plain Web Audio on the shared kit: ticks, a hiss bed and a clatter.
// Muted by default; a gesture starts it; the context sleeps when hidden.
const kit = audioKit({ keys: new Set([' ']), sleepMs: 2500 });
let bed: { g: GainNode } | null = null, tickBudget = 0, tickClock = 0;
// The hiss bed: a quiet band of noise, the mist settling.
function hum() {
  const ac = kit.live();
  if (!ac || bed) { if (bed && ac) bed.g.gain.setTargetAtTime(0.012 + 0.008 * opts.mist, ac.currentTime, 0.4); return; }
  const src = ac.createBufferSource(); src.buffer = kit.noise as AudioBuffer; src.loop = true;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4200; bp.Q.value = 0.35;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000;
  const g = ac.createGain(); g.gain.value = 0;
  src.connect(bp); bp.connect(lp); lp.connect(g); g.connect(kit.out as GainNode);
  src.start();
  g.gain.setTargetAtTime(0.012 + 0.008 * opts.mist, ac.currentTime, 0.8);
  bed = { g };
}
// Each kind has its own voice: pitch, body and level.
const VOICE: Record<Kind, { f: number[]; q: number; n: number; g: number; d: number }> = {
  a: { f: [380, 560], q: 6, n: 0.5, g: 0.22, d: 0.07 },
  b: { f: [1300, 2100], q: 9, n: 0.25, g: 0.1, d: 0.035 },
  m: { f: [2600, 3400], q: 4, n: 0.6, g: 0.07, d: 0.09 },
  d: { f: [3000, 4200], q: 10, n: 0.2, g: 0.03, d: 0.02 },
};
// A soft tick: a short noise grain through a ringing band filter.
function voice(ac: AudioContext, kind: Kind, x: number, when: number) {
  const v = VOICE[kind];
  const src = ac.createBufferSource(); src.buffer = kit.noise as AudioBuffer;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rnd(v.f[0], v.f[1]); bp.Q.value = v.q;
  const g = ac.createGain();
  const pan = ac.createStereoPanner(); pan.pan.value = clamp(x / W * 1.6 - 0.8, -0.8, 0.8);
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(v.g * rnd(0.6, 1), when + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, when + v.d);
  src.connect(bp); bp.connect(g); g.connect(pan); pan.connect(kit.out as GainNode);
  src.start(when, Math.random() * ((kit.noise as AudioBuffer).duration - 0.2), v.d + 0.02);
}
function tick(tr: Track) {
  const ac = kit.live();
  if (!ac) return;
  // A budget keeps busy moments from turning into a roar.
  const now = ac.currentTime;
  tickBudget = Math.min(6, tickBudget + (now - tickClock) * 14); tickClock = now;
  if (tr.kind === 'd' && Math.random() < 0.6) return;
  if (tickBudget < 1) return;
  tickBudget -= 1;
  voice(ac, tr.kind, tr.seg[0], now + 0.005);
}
// The shower: a dense clatter that thins out, over a soft low thump.
function clatter() {
  const ac = kit.live();
  if (!ac) return;
  const t0 = ac.currentTime + 0.01;
  for (let i = 0; i < 34; i++) voice(ac, Math.random() < 0.7 ? 'm' : 'b', Math.random() * W, t0 + 0.22 * Math.pow(Math.random(), 1.8));
  const o = ac.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(120, t0); o.frequency.exponentialRampToValueAtTime(48, t0 + 0.35);
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.18, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
  o.connect(g); g.connect(kit.out as GainNode); o.start(t0); o.stop(t0 + 0.5);
  tickBudget = 0;
}

/* ---------- loop ---------- */
let raf = 0, last = 0, visible = true, ready = false;
// Reduced motion stops spawns, so the loop sleeps once tracks fade.
const idle = () => !visible || (reduce && !tracks.length && !swirls.length && t - lastEvent > opts.life * 2.4);
function frameFn(now: number) {
  raf = 0;
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
  last = now;
  step(dt);
  render();
  hum();
  if (!idle()) raf = requestAnimationFrame(frameFn);
  else kit.rest(idle);
}
function wake() { if (visible && ready && !raf) { last = 0; raf = requestAnimationFrame(frameFn); } }

function step(dt: number) {
  t += dt;
  for (let i = swirls.length - 1; i >= 0; i--) if ((swirls[i].age += dt) >= swirls[i].life) swirls.splice(i, 1);
  mistPass(dt);
  if (!reduce) spawn(dt);
  deposit(dt);
}
// Each growing track adds its share of trail; a new one adds its flash.
function deposit(dt: number) {
  let n = 0;
  for (let k = tracks.length - 1; k >= 0; k--) {
    const tr = tracks[k];
    const a0 = tr.age; tr.age += dt;
    if (tr.age <= 0) continue;
    const share = (Math.min(tr.age, GROW) - Math.max(a0, 0)) / GROW;
    const flash = tr.born ? 0 : tr.fresh;
    if (!tr.born && !warming) tick(tr);
    tr.born = true;
    const wk = 0.6 + 0.4 * Math.min(1, tr.age / GROW);
    const s = tr.seg;
    for (let i = 0; i < s.length; i += 6) {
      const o = n * 8;
      inst[o] = s[i]; inst[o + 1] = s[i + 1]; inst[o + 2] = s[i + 2]; inst[o + 3] = s[i + 3];
      inst[o + 4] = s[i + 4] * flash * 0.8; inst[o + 5] = s[i + 4] * share; inst[o + 6] = 0; inst[o + 7] = s[i + 5] * wk;
      if (++n >= MAXSEG) { segPass(n); n = 0; }
    }
    if (tr.age >= GROW) tracks.splice(k, 1);
  }
  segPass(n);
}
const LIGHTS: Record<string, number[]> = { side: [1, 0], corner: [Math.SQRT1_2, -Math.SQRT1_2], top: [0, -1] };
function render() {
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
  gl.useProgram(P.out.p); gl.bindVertexArray(quadVao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, acc[ai].tex);
  const u = P.out.u;
  gl.uniform1i(u.uSrc, 0);
  gl.uniform2f(u.uRes, W, H);
  gl.uniform1f(u.uTime, t);
  gl.uniform1f(u.uU, U);
  gl.uniform1f(u.uMist, opts.mist);
  const d = LIGHTS[opts.light] || LIGHTS.side;
  gl.uniform2f(u.uDir, d[0], d[1]);
  // The lit edge is the screen corner that sits first along the beam.
  gl.uniform1f(u.uD0, Math.min(0, d[0] * W, d[1] * H, d[0] * W + d[1] * H));
  gl.uniform3f(u.uSrcPos, source.x, source.y, opts.src === 'cosmic' ? 0 : 1);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

/* ---------- size ---------- */
function resize(force = false) {
  const fit = fitCanvas(canvas, { budget: 1.8e6 });
  if (!force && fit.W === W && fit.H === H && acc.length) return;
  const oW = W, oH = H;
  W = fit.W; H = fit.H; dpr = fit.dpr; U = Math.min(W, H) / 100;
  acc.forEach(drop);
  acc = [target(W, H), target(W, H)]; ai = 0;
  if (source.placed) { source.x *= W / oW; source.y *= H / oH; }
  // The source starts left of centre, upstream of the beam.
  else { source.x = W * 0.4; source.y = H * 0.56; }
  tracks.length = 0;
  mistPass(1 / 60, 1);
  warm();
  if (ready) { render(); wake(); }
}
// The first view opens on a chamber already at work.
let warming = false;
function warm() {
  warming = true;
  for (let i = 0; i < 90; i++) { t += 1 / 30; mistPass(1 / 30); spawn(1 / 30); deposit(1 / 30); }
  warming = false;
}

/* ---------- input ---------- */
const toPx = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * dpr, H - (e.clientY - r.top) * dpr]; };
let down: { x: number; y: number; lx: number; ly: number; lt: number; drag: boolean } | null = null;
stage.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  stage.setPointerCapture?.(e.pointerId);
  const [x, y] = toPx(e);
  down = { x, y, lx: x, ly: y, lt: performance.now(), drag: false };
});
stage.addEventListener('pointermove', e => {
  if (!down) return;
  const [x, y] = toPx(e), now = performance.now();
  if (!down.drag && Math.hypot(x - down.x, y - down.y) > 8 * dpr) down.drag = true;
  if (!down.drag) return;
  const dx = x - down.lx, dy = y - down.ly, dtm = Math.max(0.008, (now - down.lt) / 1000);
  if (Math.hypot(dx, dy) < 2.5 * U) return;
  // A drag pushes the air along its path.
  swirls.push({ x, y, vx: dx / dtm * 0.5, vy: dy / dtm * 0.5, age: 0, life: 1.3 });
  lastEvent = t;
  if (swirls.length > MAXSW) swirls.shift();
  down.lx = x; down.ly = y; down.lt = now;
  wake();
});
function up() {
  if (down && !down.drag) tap(down.x, down.y);
  down = null;
}
stage.addEventListener('pointerup', up);
stage.addEventListener('pointercancel', () => { down = null; });
function tap(x: number, y: number) {
  // In Cosmic, a tap sends one muon through the point.
  if (opts.src === 'cosmic') { muon(x, y, rnd(0, TAU)); wake(); return; }
  source.x = x; source.y = y; source.placed = true;
  render(); wake();
}
/* ---------- bar ---------- */
act.shower = shower;
act.redraw = () => { if (ready) { render(); wake(); } };

/* ---------- start ---------- */
new ResizeObserver(() => resize()).observe(stage);
// A new quality refits the canvas.
onQuality(() => resize(true));
resize();
render();
// One finished frame folds shader work into the intro.
gl.finish();
ready = true;
mark('first-frame');
requestAnimationFrame(() => canvas.classList.add('on'));
whenVisible(stage, v => {
  visible = v;
  if (v) { wake(); return; }
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  kit.rest(() => true);
});
wake();
