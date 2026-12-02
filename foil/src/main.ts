import { initPage, fitCanvas, whenVisible, reduced, onReducedChange, linFit, quality, onQuality, audioKit } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { FLASHGUARD } from '../../shared/flashguard.js';

type Vec2 = [number, number];
type Vec3 = [number, number, number];
type Random = () => number;
type Buckle = [number, number, number, number, number];
type Metal = { f0: Vec3; holo: number; aniso: number };
type Uniforms = Record<string, WebGLUniformLocation | null>;
type Program = { p: WebGLProgram; u: Uniforms };
type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number; mips: boolean; dirty: boolean };
type Voice = { bp: BiquadFilterNode; g: GainNode };
type Drag = { id: number; kind: string; x: number; y: number; x0: number; y0: number; t0: number; tm: number; run: number; moved: boolean; crush: number; pend: Buckle[]; bend: number; next: number };

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
let markReady: () => void = () => {};
const firstFrame = new Promise<void>(r => (markReady = r));
// The intro holds until the page, the font and the first frame are ready.
const loaded = new Promise<void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, Promise.race([firstFrame, wait(6000)])]) });

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
let reduce = reduced();

/* ---------- settings ---------- */
// Settings persist per browser; storage is optional.
const saved = (k: string) => { try { return localStorage.getItem(`stimming.foil.${k}`); } catch { return null; } };
const save = (k: string, v: string | number) => { try { localStorage.setItem(`stimming.foil.${k}`, String(v)); } catch { /* storage is optional */ } };
const opts = {
  metal: saved('metal') || 'silver',
  creases: saved('creases') != null ? Number(saved('creases')) : 0.5,
};
// Each foil has one base reflectance and one brush width; Holo adds hue.
const METALS: Record<string, Metal> = {
  silver: { f0: [0.9, 0.006, 250], holo: 0, aniso: 0.05 },
  gold: { f0: [0.76, 0.14, 78], holo: 0, aniso: 0.04 },
  holo: { f0: [0.9, 0.01, 250], holo: 1, aniso: 0.03 },
};
// Fine creases are short; coarse creases reach further.
const reachK = () => 1.35 - opts.creases * 0.7;

/* ---------- bar ---------- */
// The foil and the creases keep their own stored keys.
const ui = initPage({ id: 'foil', bar: {
  choice: {
    label: 'Foil', value: opts.metal,
    options: [
      { value: 'silver', label: 'Silver', dot: 'oklch(0.88 0.005 250)' },
      { value: 'gold', label: 'Gold', dot: 'oklch(0.82 0.12 85)' },
      { value: 'holo', label: 'Holographic', dot: 'conic-gradient(oklch(0.8 0.14 20), oklch(0.85 0.14 120), oklch(0.8 0.13 220), oklch(0.8 0.14 320), oklch(0.8 0.14 20))' },
    ],
    onPick: v => { opts.metal = v; save('metal', v); poke(); },
  },
  slider: { label: 'Creases', min: 0, max: 1, step: 0.01, value: opts.creases, onInput: v => { opts.creases = v; save('creases', v); poke(); } },
  actions: [
    { verb: 'smooth', onPress: () => { smooth.on = true; smooth.x = 0; hiss(); poke(); } },
    { verb: 'shuffle', onPress: shuffle },
  ],
  quality: true,
  keys: [['drag', 'scrunch the foil'], ['hold', 'crush the foil'], ['move', 'move the light']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Scrunch the foil'], ['hold', 'Crush the foil into a ball'], ['click', 'Pinch the foil'], ['move', 'Move the light']],
} });

/* ---------- WebGL2 ---------- */
const stage = document.getElementById('stage')!;
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext;
// Without WebGL 2 the bar stays, but its controls take no input.
const fail = (): never => {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false;
  if (ui.choice && ui.slider) ui.choice.disabled = ui.slider.disabled = ui.action('smooth').disabled = ui.action('shuffle').disabled = true;
  markReady();
  throw new Error('no webgl2');
};
if (!gl) fail();
// The crease field and the map hold signed values, so they need float targets.
if (!gl.getExtension('EXT_color_buffer_float')) fail();

const QUAD_VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
const NOISE = `
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }
`;
// Sheet units: the short side of the stage spans one unit, y points up.
const UNITS = `
vec2 toUv(vec2 q) { return q * min(uRes.x, uRes.y) / uRes + 0.5; }
vec2 toQ(vec2 uv) { return (uv - 0.5) * uRes / min(uRes.x, uRes.y); }
`;

function program(vs: string, fs: string, attrs: string[]): Program {
  const p = gl.createProgram() as WebGLProgram;
  const shaders: [GLenum, string][] = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]];
  shaders.forEach(([type, src]) => {
    const sh = gl.createShader(type) as WebGLShader; gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); fail(); }
    gl.attachShader(p, sh);
  });
  attrs.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); fail(); }
  const u: Uniforms = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = (gl.getActiveUniform(p, i) as WebGLActiveInfo).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}

const corners = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
const quadVao = gl.createVertexArray();
gl.bindVertexArray(quadVao);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

// Stamp data: screen centre and crease normal, then reach, slope and amount.
const MAXF = 4096;
const inst = new Float32Array(MAXF * 8);
let nInst = 0;
const stampVao = gl.createVertexArray();
gl.bindVertexArray(stampVao);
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

function target(w: number, h: number, mips = false): Target {
  const tex = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  // Mips let squeezed foil sample its creases without shimmer.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
  const fb = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, fb, w, h, mips, dirty: false };
}
// A changed field rebuilds its mips once, just before the sheet reads it.
function mipUp(t: Target) { if (!t.mips || !t.dirty) return; gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.generateMipmap(gl.TEXTURE_2D); t.dirty = false; }
const drop = (t: Target) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); };

/* ---------- the map and the crease field ---------- */
// The map holds, per screen point, the offset to the foil material there.
// The crease field lives in material space, so creases travel with the foil.
// A stamp finds its material point through the map, then draws one fold.
const STAMP_VS = `#version 300 es
in vec2 aCorner; in vec4 aF; in vec4 aB;
uniform vec2 uRes; uniform sampler2D uD;
out vec2 vQ; flat out vec4 vF; flat out vec4 vB;
${UNITS}
void main() {
  vec2 c = aF.xy + textureLod(uD, toUv(aF.xy), 0.0).xy;
  vec2 q = c + aCorner * aB.x * 2.4;
  vQ = q; vF = vec4(c, aF.zw); vB = aB;
  gl_Position = vec4(q * min(uRes.x, uRes.y) * 2.0 / uRes, 0.0, 1.0);
}`;
const STAMP_FS = `#version 300 es
precision highp float;
uniform float uEps;
in vec2 vQ; flat in vec4 vF; flat in vec4 vB; out vec4 o;
void main() {
  vec2 dq = vQ - vF.xy;
  float w = exp(-dot(dq, dq) / (vB.x * vB.x));
  float d = dot(dq, vF.zw);
  o = vec4(vB.y * w * d * inversesqrt(d * d + uEps) * vF.zw, vB.z * w, 0.0);
}`;
// A warp squeezes foil: mode 0 buckles it along one axis, mode 1 gathers it to a point.
// Foil never flows, so no warp carries it sideways.
const WARP_FS = `#version 300 es
precision highp float;
uniform sampler2D uD; uniform vec2 uRes, uP, uDelta; uniform float uS, uR, uMode;
in vec2 vUv; out vec4 o;
${UNITS}
void main() {
  vec2 q = toQ(vUv), dq = q - uP;
  float w = exp(-dot(dq, dq) / (uR * uR));
  vec2 q2 = uMode < 0.5 ? q + uDelta * dot(dq, uDelta) * uS * w : uP + dq * (1.0 + uS * w);
  o = vec4(q2 + texture(uD, toUv(q2)).xy - q, 0.0, 1.0);
}`;
// Smoothing scales a target by the share of the press each texel saw.
// A texel sits in the band while the front runs from x to x + uW.
const MUL_FS = `#version 300 es
precision highp float;
uniform float uA, uB, uW, uK; in vec2 vUv; out vec4 o;
void main() {
  float e = max(0.0, min(uB, vUv.x + uW) - max(uA, vUv.x)) / uW;
  o = vec4(pow(uK, e));
}`;
// A resize copies a target across in sheet units.
const COPY_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uNew, uOld; in vec2 vUv; out vec4 o;
void main() {
  vec2 q = (vUv - 0.5) * uNew / min(uNew.x, uNew.y);
  vec2 ou = q * min(uOld.x, uOld.y) / uOld + 0.5;
  o = all(greaterThanEqual(ou, vec2(0.0))) && all(lessThanEqual(ou, vec2(1.0))) ? texture(uSrc, ou) : vec4(0.0);
}`;

/* ---------- the sheet ---------- */
// The sheet: mapped foil, crease shading, a brushed mirror and a studio of lights.
const SHEET_FS = `#version 300 es
precision highp float;
uniform sampler2D uField, uD;
uniform vec2 uRes, uHalf, uKeyC, uRimC, uSoftC;
uniform float uHolo, uKeyA, uRimA, uFine, uAniso;
uniform vec3 uF0, uTable;
in vec2 vUv; out vec4 o;
${NOISE}
${UNITS}
// Fine crinkles: one short random fold per grid cell.
vec2 crinkle(vec2 q, float k, float seed) {
  vec2 p = q * k, i = floor(p), g = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = i + vec2(x, y), h = hash22(c + seed), h2 = hash22(c + seed + 19.7);
    vec2 dq = p - c - h;
    float a = h2.x * 3.1416;
    vec2 nn = vec2(cos(a), sin(a));
    float d = dot(dq, nn);
    g += (h2.y * 2.0 - 1.0) * exp(-dot(dq, dq) / 0.6) * d * inversesqrt(d * d + 4e-4) * nn;
  }
  return g;
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
vec2 mapM(vec2 q) { return q + texture(uD, toUv(q)).xy; }
// One strip light, seen in the mirror; off shifts it for colour fringes.
float bar(vec2 hit, vec2 c, float a, float len, float wid, float off) {
  vec2 s = rot(-a) * (hit - c);
  s.y += off;
  vec2 aa = max(fwidth(s), vec2(0.001));
  return (1.0 - smoothstep(len * 0.7 - aa.x, len + aa.x, abs(s.x)))
    * (1.0 - smoothstep(wid * 0.35 - aa.y, wid + aa.y, abs(s.y)));
}
// The studio: a warm key strip, a cool rim strip, a soft box and a dim room.
vec3 env(vec2 q, vec3 r) {
  float rz = max(r.z, 0.06);
  vec2 hit = q + r.xy / rz * 1.2;
  float d = 0.014 * uHolo;
  vec3 key = vec3(bar(hit, uKeyC, uKeyA, 0.8, 0.045, -d), bar(hit, uKeyC, uKeyA, 0.8, 0.045, 0.0), bar(hit, uKeyC, uKeyA, 0.8, 0.045, d));
  vec3 rim = vec3(bar(hit, uRimC, uRimA, 1.3, 0.05, -d * 1.5), bar(hit, uRimC, uRimA, 1.3, 0.05, 0.0), bar(hit, uRimC, uRimA, 1.3, 0.05, d * 1.5));
  vec2 b = rot(0.22) * (hit - uSoftC);
  float soft = 1.0 - smoothstep(-0.12, 0.22, sdBox(b, vec2(0.85, 0.48)));
  // Broad reflected panels reveal folds between the strip highlights.
  float fill = exp(-dot((hit + uSoftC) * vec2(0.55, 1.3),
                       (hit + uSoftC) * vec2(0.55, 1.3)));
  float m = vnoise(hit * 0.65 + 4.0);
  float room = 0.018 + 0.065 * m * m;
  float low = 1.0 - smoothstep(0.15, 0.8, rz);
  return key * vec3(1.0, 0.97, 0.91) * 3.8 + rim * vec3(0.76, 0.85, 1.0) * 1.2
    + vec3(0.9, 0.94, 1.0) * soft * 0.65 + vec3(1.0, 0.95, 0.87) * fill * 0.16
    + vec3(room) + vec3(0.035, 0.028, 0.02) * low;
}
void main() {
  float S = min(uRes.x, uRes.y);
  vec2 q = toQ(vUv);
  vec2 m = mapM(q);
  // The map's Jacobian: how much foil sits under one screen step.
  float h = 3.0 / S;
  mat2 J = mat2((mapM(q + vec2(h, 0.0)) - mapM(q - vec2(h, 0.0))) / (2.0 * h),
                (mapM(q + vec2(0.0, h)) - mapM(q - vec2(0.0, h))) / (2.0 * h));
  float det = max(determinant(J), 0.05);
  // Singular values: the most and least foil per screen step, and the squeeze axis.
  float ja = dot(J[0], J[0]), jb = dot(J[0], J[1]), jc = dot(J[1], J[1]);
  float disc = sqrt(max(0.25 * (ja - jc) * (ja - jc) + jb * jb, 0.0));
  float s1 = sqrt(0.5 * (ja + jc) + disc), s2 = sqrt(max(0.5 * (ja + jc) - disc, 1e-4));
  float th = 0.5 * atan(2.0 * jb, ja - jc);
  vec2 sv = vec2(cos(th), sin(th)), sp = vec2(-sv.y, sv.x);
  float squeeze = max(0.0, log(s1));
  // Squeezed foil crinkles by itself.
  float comp = max(0.0, log(det)) + squeeze * 0.5;
  vec4 f = texture(uField, toUv(m));
  float A = 1.0 - exp(-(f.z * 1.3 + comp * 1.4));
  float mem = 0.04 + 0.96 * A;
  // Slopes saturate, as real foil only folds so far.
  vec2 gm = f.xy / (1.0 + 0.35 * length(f.xy)) * (0.15 + 0.85 * A);
  // A crinkle layer fades out once its cells shrink below a few pixels.
  float sq = sqrt(det);
  vec3 k = vec3(11.0, 26.0, 58.0) * uFine;
  vec3 wk = 1.0 - smoothstep(0.1, 0.2, k * s1 / S);
  gm += (crinkle(m, k.x, 3.0) * 0.3 * wk.x + crinkle(m, k.y, 6.0) * 0.22 * wk.y + crinkle(m, k.z, 9.0) * 0.14 * wk.z) * mem;
  gm += (vec2(vnoise(m * 90.0), vnoise(m * 90.0 + 5.0)) - 0.5) * 0.006;
  // Hard-squeezed foil becomes a ball of small screen-scale facets.
  // Its material detail is far below a pixel there, so it gives way.
  float ball = smoothstep(0.15, 0.7, squeeze);
  // Squeezed foil folds steeper; an even scale avoids radial streaks.
  vec2 g = gm * min(s1, 2.2) * (1.0 - ball);
  // Gathered foil folds across the squeeze axis, so its facets run along sp.
  float an = clamp(log(s1 / s2) / 1.2, 0.0, 1.0);
  float ks = mix(1.0, 0.3, an);
  vec2 pq = vec2(dot(q, sv), dot(q, sp) * ks);
  vec2 gp = crinkle(pq, 34.0, 12.0) * 0.32 + crinkle(pq, 80.0, 15.0) * 0.18 * (1.0 - smoothstep(0.1, 0.2, 80.0 / S));
  g += (sv * gp.x + sp * gp.y * ks) * ball;
  g /= 1.0 + 0.25 * length(g);
  // A broad sag keeps even the flat sheet from a perfect mirror.
  g += (vec2(vnoise(q * 2.2 + 3.0), vnoise(q * 2.2 + 8.0)) - 0.5) * 0.05;
  vec3 n = normalize(vec3(-g, 1.0));
  // The roll marks run along the material x axis.
  vec2 tx = vec2(J[1].y, -J[0].y);
  vec3 T = vec3(tx / max(length(tx), 1e-4), 0.0);
  T = normalize(T - n * dot(n, T));
  vec3 B = cross(n, T);
  // Four paired samples soften rolling marks without smearing the folds.
  float grain = vnoise(m * vec2(18.0, 280.0));
  float brush = uAniso * mix(0.65, 1.1, grain);
  vec3 e = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float side = (i == 0 || i == 3) ? -1.0 : 1.0;
    vec3 nk = normalize(n + T * (float(i) - 1.5) * brush + B * side * brush * 0.2);
    e += env(q, reflect(vec3(0.0, 0.0, -1.0), nk));
  }
  e *= 0.25;
  // Holo shifts the hue with tilt and view, like a thin film.
  float hue = fract(dot(g, vec2(1.1, 0.7)) * 1.2 + dot(m, vec2(0.22, 0.12)) + n.z * 0.6);
  vec3 pal = 0.5 + 0.5 * cos(6.2832 * (hue + vec3(0.0, 0.33, 0.67)));
  vec3 F0 = mix(uF0, uF0 * (0.5 + 0.6 * pal), uHolo);
  vec3 F = mix(F0, vec3(1.0), pow(1.0 - n.z, 5.0) * 0.5);
  vec3 c = e * F + F0 * 0.006;
  // Valleys fall into shade; ridges catch a little more light.
  float hm = 3.0 / S;
  float lap = texture(uField, toUv(m + vec2(hm, 0.0))).x - texture(uField, toUv(m - vec2(hm, 0.0))).x
            + texture(uField, toUv(m + vec2(0.0, hm))).y - texture(uField, toUv(m - vec2(0.0, hm))).y;
  lap *= 0.5 * (0.15 + 0.85 * A);
  c *= (1.0 - clamp(lap * 1.6, 0.0, 0.7)) * (1.0 + clamp(-lap * 0.5, 0.0, 0.25));
  // Fine folds also occlude light inside their narrow valleys.
  float cavity = max(0.0, dFdx(g.x) + dFdy(g.y)) * S * 0.012;
  c *= 1.0 - clamp(cavity, 0.0, 0.5) * A;
  // Dense crumple traps its own light.
  c *= 1.0 - 0.3 * A * A;
  // The edge: rough where scrunched, with a thin lit lip.
  float edge = sdBox(m, uHalf) + A * (vnoise(m * 13.0) - 0.5) * 0.05;
  float aa = max(fwidth(edge), 1e-5);
  float cover = 1.0 - smoothstep(-aa, aa, edge);
  c += F * e * 0.25 * (1.0 - smoothstep(0.0, 4.0 * aa, -edge));
  // The table: scrunched foil lifts, so its shadow spreads and drifts.
  vec2 q2 = q - vec2(0.012, -0.018) * (1.0 + 3.0 * A);
  float ws = 0.02 + 0.06 * A;
  float sh = 1.0 - 0.65 * (1.0 - smoothstep(-ws, ws, sdBox(mapM(q2), uHalf)));
  o = vec4(mix(uTable * sh, c, cover), 1.0);
}`;
// The bright pass keeps only light above a soft threshold.
const BRIGHT_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc; in vec2 vUv; out vec4 o;
${FLASHGUARD}
// The guard keeps broken light out of the bloom.
void main() { vec3 c = fgSafe(texture(uSrc, vUv).rgb); float l = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(0.5, 2.5, l), 1.0); }`;
// A nine-tap blur runs once per axis.
const BLUR_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uDir; in vec2 vUv; out vec4 o;
void main() {
  vec3 s = texture(uSrc, vUv).rgb * 0.227;
  s += (texture(uSrc, vUv + uDir * 1.385).rgb + texture(uSrc, vUv - uDir * 1.385).rgb) * 0.316;
  s += (texture(uSrc, vUv + uDir * 3.231).rgb + texture(uSrc, vUv - uDir * 3.231).rgb) * 0.070;
  o = vec4(s, 1.0);
}`;
// The final pass: glow, vignette, grain and output curve.
const OUT_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc, uBloom, uWide; uniform vec2 uRes;
in vec2 vUv; out vec4 o;
${NOISE}
void main() {
  vec3 c = texture(uSrc, vUv).rgb + texture(uBloom, vUv).rgb * 0.08 + texture(uWide, vUv).rgb * 0.025;
  vec2 q = vUv - 0.5;
  c *= 1.0 - dot(q * vec2(1.0, 1.3), q) * 0.7;
  // A gentle shoulder retains detail inside the brightest reflections.
  c *= 1.4;
  c /= 1.0 + c;
  c += (hash12(vUv * uRes) - 0.5) * 0.006;
  o = vec4(pow(max(c, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;
const P = {
  stamp: program(STAMP_VS, STAMP_FS, ['aCorner', 'aF', 'aB']),
  warp: program(QUAD_VS, WARP_FS, ['aPos']),
  mul: program(QUAD_VS, MUL_FS, ['aPos']),
  copy: program(QUAD_VS, COPY_FS, ['aPos']),
  sheet: program(QUAD_VS, SHEET_FS, ['aPos']),
  bright: program(QUAD_VS, BRIGHT_FS, ['aPos']),
  blur: program(QUAD_VS, BLUR_FS, ['aPos']),
  out: program(QUAD_VS, OUT_FS, ['aPos']),
};

let W = 1, H = 1, field: Target | null = null, dmap: Target[] = [], di = 0, frame: Target | null = null, bl: Target[] = [], wd: Target[] = [];
function quad(dst: Target | null, prog: Program) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
  gl.viewport(0, 0, dst ? dst.w : W, dst ? dst.h : H);
  gl.useProgram(prog.p); gl.bindVertexArray(quadVao);
}
const bind = (unit: number, tex: WebGLTexture, loc: WebGLUniformLocation | null) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit); };
const zero = (t: Target) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };

/* ---------- warps ---------- */
// One warp pass reads the map and writes the other copy.
function warp(mode: number, x: number, y: number, dx: number, dy: number, s: number, r: number) {
  flush();
  quad(dmap[1 - di], P.warp);
  const u = P.warp.u;
  bind(0, dmap[di].tex, u.uD);
  gl.uniform2f(u.uRes, W, H);
  gl.uniform2f(u.uP, x, y); gl.uniform2f(u.uDelta, dx, dy);
  gl.uniform1f(u.uS, s); gl.uniform1f(u.uR, r); gl.uniform1f(u.uMode, mode);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  di = 1 - di;
}
// A buckle squeezes the foil along the push, just ahead of the finger.
function buckle(b: Buckle) { warp(0, b[0], b[1], b[2], b[3], b[4], 0.08); }

/* ---------- stamps ---------- */
function push(x: number, y: number, a: number, reach: number, slope: number, amt: number) {
  if (nInst >= MAXF) flush();
  inst.set([x, y, Math.cos(a), Math.sin(a), reach, slope, amt, 0], nInst * 8);
  nInst++;
}
// Queued stamps add into the field in one draw.
function flush() {
  if (!nInst || !field) { nInst = 0; return; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, field.fb); gl.viewport(0, 0, field.w, field.h);
  gl.useProgram(P.stamp.p); gl.bindVertexArray(stampVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, nInst * 8);
  gl.uniform2f(P.stamp.u.uRes, field.w, field.h);
  bind(0, dmap[di].tex, P.stamp.u.uD);
  // The crease is about one field texel wide.
  gl.uniform1f(P.stamp.u.uEps, (0.8 / Math.min(field.w, field.h)) ** 2);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nInst);
  gl.disable(gl.BLEND);
  nInst = 0;
  field.dirty = true;
}
const sign = (R: Random) => (R() < 0.5 ? -1 : 1);
const gauss = (R: Random) => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
// A seeded random stream makes the first view the same each time.
function rng(a: number): Random { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// A full scrunch: big, mid and small folds round one centre, then a gather.
function scrunchAt(cx: number, cy: number, R: Random = Math.random) {
  const k = reachK();
  for (let i = 0; i < 140; i++) {
    const big = i < 8, mid = i < 40;
    const sp = big ? 0.24 : mid ? 0.22 : 0.2;
    const x = cx + gauss(R) * sp, y = cy + gauss(R) * sp * 0.85;
    const a = R() < 0.3 ? R() * Math.PI : Math.atan2(y - cy, x - cx) + (R() - 0.5) * 2.1;
    const reach = (big ? 0.42 : mid ? 0.2 : 0.09) * k * (0.7 + 0.6 * R());
    push(x, y, a, reach, (big ? 0.16 : mid ? 0.2 : 0.2) * sign(R) * (0.6 + 0.8 * R()), 0);
  }
  push(cx, cy, 0, 0.3, 0, 0.8);
  flush();
  for (let i = 0; i < 3; i++) warp(1, cx, cy, 0, 0, 0.12, 0.3);
}
// A drag step: creases form across the direction of the pull.
function scrunchStep(x: number, y: number, ux: number, uy: number, speed: number) {
  const R = Math.random, k = reachK(), dir = Math.atan2(uy, ux);
  for (let i = 0; i < 3; i++) {
    const a = R() < 0.25 ? R() * Math.PI : dir + (R() - 0.5) * 1.4;
    const reach = (0.03 + 0.1 * R() * R()) * k * (1 + Math.min(speed, 3) * 0.15);
    push(x + gauss(R) * 0.05, y + gauss(R) * 0.05, a, reach, sign(R) * (0.08 + 0.14 * R()), 0);
  }
  push(x, y, 0, 0.1, 0, 0.05);
}
// A crush step: creases at all angles, a few radiating from the fist.
function crushStep(x: number, y: number, n: number) {
  const R = Math.random, k = reachK();
  for (let i = 0; i < n; i++) {
    const th = R() * 6.2832, r = 0.02 + 0.16 * R();
    const a = R() < 0.3 ? th + Math.PI / 2 + (R() - 0.5) * 0.8 : R() * Math.PI;
    push(x + Math.cos(th) * r, y + Math.sin(th) * r, a, (0.03 + 0.07 * R()) * k, sign(R) * (0.1 + 0.15 * R()), 0);
  }
  push(x, y, 0, 0.14, 0, 0.06);
}
// A tap pinches a star of creases round one point.
function pinch(x: number, y: number) {
  const R = Math.random, k = reachK(), n = 12, a0 = R() * 6.2832;
  for (let i = 0; i < n; i++) {
    const th = a0 + (i + (R() - 0.5) * 0.6) * 6.2832 / n, r = 0.025 + 0.05 * R();
    push(x + Math.cos(th) * r, y + Math.sin(th) * r, th + Math.PI / 2, (0.04 + 0.04 * R()) * k, sign(R) * (0.12 + 0.12 * R()), 0);
  }
  push(x, y, 0, 0.09, 0, 0.3);
  flush();
  warp(1, x, y, 0, 0, 0.35, 0.07);
}

/* ---------- smoothing ---------- */
// The press sweeps left to right; it lays the foil back out flat.
// Creases keep a faint memory; the shape returns almost fully.
const PRESS_T = 0.8, PRESS_W = 0.15, PRESS_K = 0.06, PRESS_D = 0.002;
const smooth = { on: false, x: 0 };
// The front moves from a to b this frame.
function mulBand(dst: Target, a: number, b: number, w: number, k: number) {
  quad(dst, P.mul);
  gl.uniform1f(P.mul.u.uA, a); gl.uniform1f(P.mul.u.uB, b); gl.uniform1f(P.mul.u.uW, w); gl.uniform1f(P.mul.u.uK, k);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.disable(gl.BLEND);
  dst.dirty = true;
}
function smoothStep(dt: number) {
  if (!smooth.on) return;
  flush();
  let a = -1, b = 2, w = 0.5;
  if (!reduce) {
    a = smooth.x;
    b = smooth.x = Math.min(1 + PRESS_W, a + Math.min(dt, 0.05) * (1 + PRESS_W) / PRESS_T);
    w = PRESS_W;
  }
  mulBand(field as Target, a, b, w, PRESS_K);
  mulBand(dmap[di], a, b, w, PRESS_D);
  if (reduce || smooth.x >= 1 + PRESS_W) smooth.on = false;
}

/* ---------- light ---------- */
// The lights drift round the framing; the key follows the pointer when it can.
let t = 0, hover: Vec2 | null = null, hoverT = -1e9;
const key = { x: 0, y: 0, w: 0 };
function layout() {
  const S = Math.min(W, H), ax = W / S, ay = H / S, tall = W < H;
  const m = tall ? 0.07 : 0.09;
  const sx = Math.sin(t * 0.23), sy = Math.sin(t * 0.31 + 1.1), sa = Math.sin(t * 0.17 + 0.4), sb = Math.sin(t * 0.11 + 2.0);
  const drift = tall ? [0.02 + sx * 0.25, -ay * 0.02 + sy * ay * 0.3] : [ax * 0.04 + sx * ax * 0.3, -0.03 + sy * 0.22];
  return {
    half: [ax * 0.5 - m, ay * 0.5 - m],
    key: [lerp(drift[0], key.x, key.w), lerp(drift[1], key.y, key.w)],
    keyA: (tall ? 1.2 : -0.38) + sa * 0.45,
    rim: tall ? [-0.3 + sb * 0.2, ay * 0.35] : [-ax * 0.3, 0.38 + sb * 0.1],
    rimA: (tall ? -0.5 : 0.9) + sb * 0.3,
    soft: tall ? [-0.4 + sy * 0.2, -ay * 0.4 + sx * 0.3] : [ax * 0.42 - sy * 0.3, 0.42 - sx * 0.15],
  };
}
// The key eases toward the hover point or the finger.
function lightStep(dt: number) {
  const goal = hover || (drag ? [drag.x, drag.y + 0.1] : null);
  const k = reduce ? 1 : 1 - Math.exp(-dt / 0.22);
  if (goal) { key.x = key.w < 0.01 ? goal[0] : lerp(key.x, goal[0], k); key.y = key.w < 0.01 ? goal[1] : lerp(key.y, goal[1], k); }
  key.w = lerp(key.w, goal ? 0.85 : 0, reduce ? 1 : 1 - Math.exp(-dt / 0.6));
  return Math.abs(key.w - (goal ? 0.85 : 0)) > 0.01;
}
// The first view puts the scrunch where the blockout had it.
function homeScrunch(): Vec2 {
  const S = Math.min(W, H), ax = W / S, ay = H / S;
  return W < H ? [0, ay * 0.18] : [-ax * 0.2, 0.03];
}

/* ---------- render ---------- */
function blur(pair: Target[]) {
  quad(pair[1], P.blur); bind(0, pair[0].tex, P.blur.u.uSrc); gl.uniform2f(P.blur.u.uDir, 1 / pair[0].w, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  quad(pair[0], P.blur); bind(0, pair[1].tex, P.blur.u.uSrc); gl.uniform2f(P.blur.u.uDir, 0, 1 / pair[0].h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function render() {
  flush();
  const surface = field as Target, screen = frame as Target;
  mipUp(surface);
  const L = layout(), M = METALS[opts.metal];
  quad(screen, P.sheet);
  const u = P.sheet.u;
  bind(0, surface.tex, u.uField);
  bind(1, dmap[di].tex, u.uD);
  gl.uniform2f(u.uRes, W, H);
  gl.uniform2fv(u.uHalf, L.half);
  gl.uniform2fv(u.uKeyC, L.key); gl.uniform1f(u.uKeyA, L.keyA);
  gl.uniform2fv(u.uRimC, L.rim); gl.uniform1f(u.uRimA, L.rimA);
  gl.uniform2fv(u.uSoftC, L.soft);
  gl.uniform1f(u.uFine, 0.7 + opts.creases * 0.6);
  gl.uniform1f(u.uHolo, M.holo);
  gl.uniform1f(u.uAniso, M.aniso);
  gl.uniform3fv(u.uF0, linFit(...M.f0));
  gl.uniform3fv(u.uTable, linFit(0.1, 0.005, 70));
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // Two blur sizes give a tight glint and a wide bloom.
  quad(bl[0], P.bright); bind(0, screen.tex, P.bright.u.uSrc); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  blur(bl);
  quad(wd[0], P.bright); bind(0, bl[0].tex, P.bright.u.uSrc); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  blur(wd); blur(wd);
  quad(null, P.out);
  bind(0, screen.tex, P.out.u.uSrc); bind(1, bl[0].tex, P.out.u.uBloom); bind(2, wd[0].tex, P.out.u.uWide);
  gl.uniform2f(P.out.u.uRes, W, H);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

/* ---------- sound ---------- */
// Crinkle: short filtered noise ticks over a rustle that follows speed.
const kit = audioKit({ gain: 0.6 });
let V: Voice | null = null, tickBudget = 0;
function voice() {
  const ac = kit.live();
  if (!ac || !kit.noise || !kit.out) return null;
  if (V) return V;
  const src = ac.createBufferSource(); src.buffer = kit.noise; src.loop = true;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.5;
  const g = ac.createGain(); g.gain.value = 0;
  src.connect(bp).connect(g).connect(kit.out);
  src.start();
  V = { bp, g };
  return V;
}
function tick(level: number) {
  const ac = kit.live();
  if (!ac || !kit.noise || !kit.out || tickBudget < 1) return;
  tickBudget--;
  const now = ac.currentTime + Math.random() * 0.02, dur = 0.006 + Math.random() * 0.03;
  const src = ac.createBufferSource(); src.buffer = kit.noise;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass';
  bp.frequency.value = 1800 + Math.random() * 6500; bp.Q.value = 0.8 + Math.random() * 1.5;
  const g = ac.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(level * (0.3 + 0.7 * Math.random()), now + 0.0015);
  g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
  src.connect(bp).connect(g).connect(kit.out);
  src.start(now, Math.random() * (kit.noise.duration - 0.1), dur + 0.01);
}
function rustle(level: number, bright: number) {
  const v = voice(), ac = kit.ac;
  if (!v || !ac) return;
  const at = ac.currentTime;
  v.g.gain.setTargetAtTime(Math.min(0.14, level), at, 0.04);
  v.bp.frequency.setTargetAtTime(1600 + bright * 900, at, 0.06);
}
// The press makes one soft sweep of hiss.
function hiss() {
  const ac = kit.live();
  if (!ac || !kit.noise || !kit.out) return;
  const now = ac.currentTime, src = ac.createBufferSource(); src.buffer = kit.noise; src.loop = true;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(5200, now); bp.frequency.exponentialRampToValueAtTime(1400, now + PRESS_T);
  const g = ac.createGain();
  g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.09, now + 0.08); g.gain.exponentialRampToValueAtTime(0.0005, now + PRESS_T + 0.1);
  src.connect(bp).connect(g).connect(kit.out);
  src.start(now); src.stop(now + PRESS_T + 0.15);
}
function hush() { if (V && kit.ac) V.g.gain.setTargetAtTime(0, kit.ac.currentTime, 0.03); }
// A touch device gives a faint buzz as the foil gives.
let buzzT = 0;
function buzz(ms: number, e: string) { if (e === 'touch' && performance.now() - buzzT > 60) { buzzT = performance.now(); navigator.vibrate?.(ms); } }

/* ---------- input ---------- */
let drag: Drag | null = null, speed = 0;
function toQ(e: PointerEvent): Vec2 {
  const r = canvas.getBoundingClientRect(), S = Math.min(r.width, r.height);
  return [(e.clientX - r.left - r.width / 2) / S, -(e.clientY - r.top - r.height / 2) / S];
}
stage.addEventListener('pointerdown', e => {
  if (e.button > 0 || drag) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  const [x, y] = toQ(e), now = performance.now();
  drag = { id: e.pointerId, kind: e.pointerType, x, y, x0: x, y0: y, t0: now, tm: now, run: 0, moved: false, crush: 0, pend: [], bend: 0, next: 0 };
  stage.classList.add('is-drag');
  poke();
});
stage.addEventListener('pointermove', e => {
  const [x, y] = toQ(e), now = performance.now();
  if (!drag) {
    if (e.pointerType === 'mouse') { hover = [x, y]; hoverT = now; poke(); }
    return;
  }
  if (e.pointerId !== drag.id) return;
  if (e.pointerType === 'mouse') hover = null;
  const dx = x - drag.x, dy = y - drag.y, d = Math.hypot(dx, dy);
  if (d < 1e-4) return;
  const dt = Math.max(0.004, (now - drag.tm) / 1000);
  speed = lerp(speed, d / dt, 0.4);
  if (Math.hypot(x - drag.x0, y - drag.y0) > 0.012) drag.moved = true;
  // One crease step per hundredth of a unit keeps density even at any speed.
  const ux = dx / d, uy = dy / d;
  let run = drag.run + d, s = 0;
  while (run >= 0.01) {
    run -= 0.01; s += 0.01;
    const px = drag.x + ux * s, py = drag.y + uy * s;
    scrunchStep(px, py, ux, uy, speed);
    if (Math.random() < Math.min(0.9, speed * 0.6)) tick(0.12 + Math.min(speed, 3) * 0.06);
    // Every few steps the foil gives way in one buckle.
    if ((drag.bend += 0.01) >= 0.035) {
      drag.bend = 0;
      drag.pend.push([px + ux * 0.03, py + uy * 0.03, ux, uy, (0.1 + Math.min(speed, 3) * 0.04) * (0.6 + 0.8 * Math.random())]);
    }
  }
  if (s) buzz(4, drag.kind);
  drag.run = run; drag.x = x; drag.y = y; drag.tm = now;
  poke();
});
stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !drag) hover = null; });
function end(e: PointerEvent | null) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  if (!drag.moved && !drag.crush && performance.now() - drag.t0 < 300) {
    pinch(drag.x0, drag.y0);
    for (let i = 0; i < 6; i++) tick(0.22);
    buzz(12, drag.kind);
  }
  drag = null; speed = 0;
  stage.classList.remove('is-drag');
  poke();
}
stage.addEventListener('pointerup', end);
stage.addEventListener('pointercancel', end);
stage.addEventListener('lostpointercapture', end);

/* ---------- loop ---------- */
let raf = 0, last = 0, visible = true, ready = false, lastInput = performance.now(), rate = 1, easing = false;
// Touching, pressing, hovering and easing run at full rate; the drift at 30 fps.
const lively = () => !!drag || smooth.on || easing || performance.now() - hoverT < 400;
function frameFn(now: number) {
  raf = 0;
  const live = lively();
  if (!live && last && now - last < 31) { raf = requestAnimationFrame(frameFn); return; }
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  let more = false;
  try { more = step(dt, now); render(); }
  finally {
    if (visible && (live || more)) raf = requestAnimationFrame(frameFn);
    else { hush(); kit.rest(() => !raf); }
  }
}
function wake() { if (visible && ready && !raf) { last = 0; raf = requestAnimationFrame(frameFn); } }
// Any input wakes the loop and resets the sleep clock.
function poke() { lastInput = performance.now(); rate = 1; wake(); }
function step(dt: number, now: number) {
  // After a minute without input, the drift eases to a stop over 2 s.
  rate = reduce ? 0 : clamp(1 - ((now - lastInput) / 1000 - 60) / 2);
  t += dt * rate;
  tickBudget = Math.min(8, tickBudget + dt * 120);
  let level = 0, bright = 0;
  if (drag) {
    for (const b of drag.pend) buckle(b);
    drag.pend.length = 0;
    if (now - drag.tm > 60) speed *= Math.exp(-dt / 0.05);
    level = speed * 0.05; bright = Math.min(speed, 4);
    // A still finger crushes the foil in sharp snaps, up to a limit.
    if (now - drag.tm > 160 && now - drag.t0 > 220 && drag.crush < 3 && now >= drag.next) {
      // Each snap squeezes along three random axes, so the crumple stays uneven.
      // A radial gather would stretch the foil outward into petals.
      const R = Math.random, s = 0.16 + 0.12 * R();
      drag.crush += s;
      drag.next = now + 80 + 130 * R();
      crushStep(drag.x, drag.y, 10);
      flush();
      const a0 = R() * Math.PI;
      for (let i = 0; i < 3; i++) {
        const a = a0 + i * Math.PI / 3 + (R() - 0.5) * 0.6;
        warp(0, drag.x + gauss(R) * 0.03, drag.y + gauss(R) * 0.03, Math.cos(a), Math.sin(a), s, 0.09 + 0.05 * R());
      }
      for (let i = 0; i < 5; i++) tick(0.2 + 0.15 * R());
      buzz(10, drag.kind);
    }
    if (drag.crush) { level = Math.max(level, 0.03); bright = 2.5; }
  }
  rustle(level, bright);
  easing = lightStep(dt);
  smoothStep(dt);
  if (lively()) watchdog(dt);
  return rate > 0;
}

/* ---------- performance ---------- */
// Slow frames step quality down one rung; it never steps back up.
let runT = 0, avg = 1 / 60, slowT = 0, rung = 0;
function watchdog(dt: number) {
  if (!dt || rung >= 2) return;
  runT += dt;
  avg = lerp(avg, dt, 0.1);
  if (runT < 4) return;
  slowT = avg > 1 / 38 ? slowT + dt : 0;
  if (slowT > 2) { rung++; slowT = 0; resize(true); }
}

/* ---------- size ---------- */
function fit() {
  if (!rung) return fitCanvas(canvas, { budget: 2.2e6 });
  // On High the first rung falls back to Standard, not to 1x.
  return quality() === 'high' && rung === 1 ? fitCanvas(canvas, { budget: 2.2e6, quality: 'standard' }) : fitCanvas(canvas, { budget: 2.2e6, maxDpr: 1 });
}
function copyInto(dst: Target, src: Target, oW: number, oH: number) {
  quad(dst, P.copy);
  bind(0, src.tex, P.copy.u.uSrc);
  gl.uniform2f(P.copy.u.uNew, W, H); gl.uniform2f(P.copy.u.uOld, oW, oH);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function resize(force = false) {
  const f = fit();
  if (f.W === W && f.H === H && field && !force) return;
  flush();
  const oldF = field, oldD = dmap[di], oW = W, oH = H;
  W = f.W; H = f.H;
  [...bl, ...wd].forEach(drop); if (frame) drop(frame);
  if (dmap.length) drop(dmap[1 - di]);
  frame = target(W, H);
  // The field keeps full size for crisp creases; the map is smooth at half size.
  field = target(W, H, true);
  const hw = Math.max(1, (W + 1) >> 1), hh = Math.max(1, (H + 1) >> 1);
  dmap = [target(hw, hh), target(hw, hh)]; di = 0;
  const sh = rung >= 2 ? 3 : 2;
  const bw = Math.max(1, W >> sh), bh = Math.max(1, H >> sh);
  bl = [target(bw, bh), target(bw, bh)];
  wd = [target(Math.max(1, bw >> 2), Math.max(1, bh >> 2)), target(Math.max(1, bw >> 2), Math.max(1, bh >> 2))];
  if (oldF) {
    copyInto(field, oldF, oW, oH); drop(oldF); field.dirty = true;
    copyInto(dmap[0], oldD, oW, oH); drop(oldD);
  } else {
    const [cx, cy] = homeScrunch();
    scrunchAt(cx, cy, rng(37));
  }
  render();
}

/* ---------- shuffle ---------- */
// Shuffle lays a fresh sheet and scrunches one or two spots.
function shuffle() {
  smooth.on = false; nInst = 0;
  const surface = field as Target;
  zero(surface); zero(dmap[0]); zero(dmap[1]); surface.dirty = true;
  const S = Math.min(W, H), ax = W / S, ay = H / S;
  const spots = Math.random() < 0.5 ? 1 : 2;
  for (let i = 0; i < spots; i++) scrunchAt((Math.random() - 0.5) * ax * 0.7, (Math.random() - 0.5) * ay * 0.6);
  for (let i = 0; i < 6; i++) tick(0.2);
  poke();
}

/* ---------- start ---------- */
onReducedChange(v => { reduce = v; poke(); });
whenVisible(stage, v => { visible = v; if (v) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; hush(); } });
new ResizeObserver(() => { resize(); poke(); }).observe(stage);
onQuality(() => { rung = 0; resize(true); poke(); });
resize();
gl.finish();
ready = true;
markReady();
wake();
requestAnimationFrame(() => canvas.classList.add('on'));
