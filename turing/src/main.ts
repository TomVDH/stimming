import { initPage, whenVisible, reduced, onReducedChange, audioKit, linFit, css, stage as mark, pageReady } from '../../shared/stim.js';
import { detail } from '../../shared/detail.js';
import { intro as playIntro } from '../../shared/intro.js';
import { OUTPUT } from '../../shared/output.js';

type Vec2 = [number, number];
type Vec3 = [number, number, number];
type Vec4 = [number, number, number, number];
type Segment = [number, number, number, number, number, number, number, number];
type Coat = { label: string; base: Vec3; belly: Vec3; rim: Vec3; core: Vec3; scat: Vec3; rough: number; gloss: number; fuzz: number; relief: number; cut: Vec2; fur: number; rosette: number; stripes: number; size: number };
type Format = { id: string; internal: number; format: number; type: number; packed: boolean; ok: boolean };
type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
type Program = WebGLProgram & { u: (name: string) => WebGLUniformLocation | null };
type Programs = { sim: Program; stamp: Program; aux: Program; flow: Program; resS: Program; resA: Program; probe: Program; shade: Program };
type Palette = number[][];
type BrushMode = 'grow' | 'wash';
type BrushState = { mode: BrushMode; last: Vec2; run: number };
type PointerState = BrushState & { id: number | null; t: number; touch: boolean };
type BrushVoice = { bp: BiquadFilterNode; hiss: GainNode; body: GainNode; pan: StereoPannerNode };

const stage = document.getElementById('stage')!;
const clamp: (x: number, a?: number, b?: number) => number = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp: (a: number, b: number, t: number) => number = (a, b, t) => a + (b - a) * t;

playIntro({ ready: pageReady(9000) });
mark('build');

/* ---------- coats ---------- */
// Each coat gives OKLCH colours for skin, belly, rim, core and scatter.
// rough is the skin roughness; gloss scales the highlight.
// fuzz adds a broad satin lobe.
// relief is the dome height in CSS px.
// cut is the pigment value where the rim starts, then the core.
// fur grows hair along the grain; rosette breaks the rim into arcs.
// stripes and size are the walk place and cell size the coat prefers.
const COATS: Record<string, Coat> = {
  leopard: { label: 'Leopard', base: [0.74, 0.13, 74], belly: [0.9, 0.05, 88], rim: [0.14, 0.015, 50], core: [0.43, 0.1, 56], scat: [0.55, 0.17, 36], rough: 0.55, gloss: 0.7, fuzz: 0.6, relief: 1.4, cut: [0.1, 0.23], fur: 1, rosette: 1, stripes: 0, size: 6.5 },
  zebra: { label: 'Zebra', base: [0.94, 0.01, 90], belly: [0.97, 0.008, 90], rim: [0.15, 0.01, 285], core: [0.12, 0.01, 285], scat: [0.72, 0.06, 40], rough: 0.5, gloss: 0.7, fuzz: 0.5, relief: 1, cut: [0.13, 0.27], fur: 0.5, rosette: 0, stripes: 1, size: 4 },
  giraffe: { label: 'Giraffe', base: [0.9, 0.045, 92], belly: [0.95, 0.03, 92], rim: [0.5, 0.115, 52], core: [0.42, 0.1, 46], scat: [0.6, 0.12, 50], rough: 0.6, gloss: 0.5, fuzz: 0.5, relief: 0.6, cut: [0.026, 0.5], fur: 0.5, rosette: 0, stripes: 0, size: 7 },
  puffer: { label: 'Pufferfish', base: [0.88, 0.075, 96], belly: [0.95, 0.035, 96], rim: [0.22, 0.04, 62], core: [0.17, 0.03, 55], scat: [0.7, 0.12, 62], rough: 0.2, gloss: 1.2, fuzz: 0.15, relief: 2, cut: [0.13, 0.25], fur: 0, rosette: 0, stripes: 0.55, size: 3.5 },
  reef: { label: 'Reef', base: [0.86, 0.165, 102], belly: [0.92, 0.11, 104], rim: [0.3, 0.13, 262], core: [0.6, 0.17, 240], scat: [0.7, 0.16, 75], rough: 0.26, gloss: 1, fuzz: 0.2, relief: 3.2, cut: [0.13, 0.25], fur: 0, rosette: 0, stripes: 0, size: 4 },
};
const COAT_IDS = Object.keys(COATS);
// The swatch dot splits skin and pigment corner to corner.
const swatch: (c: Coat) => string = c => `linear-gradient(135deg, ${css(c.base)} 50%, ${css(c.rim)} 50%)`;

/* ---------- bar ---------- */
let coat = 'leopard', stripes = 0, growth = 1, cell = 6.5;
// The handlers bind once the GL state exists.
const act: { coat(): void; stripes(): void; shuffle(): void; clear(): void; reset(): void; size(v: number): void; redraw(): void; target(): void } = { coat() {}, stripes() {}, shuffle() {}, clear() {}, reset() {}, size() {}, redraw() {}, target() {} };
const ui = initPage({ id: 'turing', bar: {
  slider: { label: 'Stripes', min: 0, max: 1, step: 0.01, value: 0, onInput: v => { stripes = v; act.stripes(); } },
  actions: [
    { verb: 'shuffle', key: 'S', onPress: () => act.shuffle() },
    { verb: 'clear', key: 'C', onPress: () => act.clear() },
  ],
  settings: [
    { type: 'choice', id: 'coat', label: 'Coat', value: 'leopard', display: 'stepper', persist: true,
      options: COAT_IDS.map(id => ({ value: id, label: COATS[id].label, dot: swatch(COATS[id]) })),
      onPick: v => { coat = v; act.coat(); } },
    { type: 'slider', id: 'size', label: 'Pattern size', min: 2.5, max: 10, step: 0.1, value: 6.5, persist: true, onInput: v => act.size(v) },
    { type: 'slider', id: 'growth', label: 'Growth', min: 0.3, max: 1.6, step: 0.05, value: 1, persist: true, onInput: v => { growth = v; } },
  ],
  dev: [
    { type: 'slider', id: 'relief', label: 'Relief', min: 0, max: 2.5, step: 0.05, value: 1, persist: true, onInput: () => act.redraw() },
    { type: 'slider', id: 'gloss', label: 'Gloss', min: 0, max: 2.5, step: 0.05, value: 1, persist: true, onInput: () => act.redraw() },
    { type: 'slider', id: 'calm', label: 'Calm', min: -7, max: -3.5, step: 0.1, value: -5.4, persist: true },
    { type: 'choice', id: 'target', label: 'Target', value: 'auto', persist: true,
      options: [{ value: 'auto', label: 'Auto' }, { value: 'half', label: 'Half' }, { value: 'byte', label: 'Byte' }],
      onPick: () => act.target() },
  ],
  reset: () => act.reset(),
  quality: true,
  keys: [['drag', 'brush pigment'], ['click', 'add a seed'], ['right-drag', 'wash the skin'], ['1-5', 'change the coat']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Brush pigment'], ['click', 'Add a seed'], ['right-drag', 'Wash the skin'], ['two-finger drag', 'Wash the skin'],
    ['move', 'Move the lamp'], ['1 2 3 4 5', 'Change the coat'], ['S', 'Shuffle the skin'], ['C', 'Clear the skin']],
} });
// Old saves hold coats that no longer exist.
const OLD_COATS: Record<string, string> = { amber: 'leopard', chalk: 'zebra', ember: 'leopard' };
coat = ui.setting('coat')?.value as string ?? 'leopard';
coat = OLD_COATS[coat] ?? coat;
if (!COATS[coat]) coat = 'leopard';
ui.setting('coat')?.set(coat);
cell = ui.setting('size')?.value as number ?? 6.5;
stripes = COATS[coat].stripes;
ui.slider!.set(stripes);
growth = ui.setting('growth')?.value as number ?? 1;
const knob: (id: 'relief' | 'gloss' | 'calm') => number = id => ui.setting(id)?.value as number ?? 1;

/* ---------- GL ---------- */
const canvas = document.createElement('canvas');
stage.prepend(canvas);
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false })!;
function fail(msg: string) {
  (stage.querySelector('.fail') as HTMLElement).hidden = false;
  ui.hideControls();
  mark('first-frame');
  throw new Error(msg);
}
if (!gl) fail('Turing skin needs WebGL 2.');

// The state holds W and V per cell.
// W is 1 - U: the feed the reaction used up.
// Float targets need an extension; two bytes per value always render.
const hasF32 = !!gl.getExtension('EXT_color_buffer_float');
const hasF16 = hasF32 || !!gl.getExtension('EXT_color_buffer_half_float');
const FORMATS: Format[] = [
  { id: 'f32', internal: gl.RG32F, format: gl.RG, type: gl.FLOAT, packed: false, ok: hasF32 },
  { id: 'f16', internal: gl.RG16F, format: gl.RG, type: gl.HALF_FLOAT, packed: false, ok: hasF16 },
  { id: 'f16', internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, packed: false, ok: hasF16 },
  { id: 'u8', internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, packed: true, ok: true },
];
const BYTES = { internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE };
function makeTex(w: number, h: number, f: Omit<Format, 'id' | 'packed' | 'ok'>, filter: number = gl.NEAREST) {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, f.internal, w, h, 0, f.format, f.type, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
function target(w: number, h: number, f: Omit<Format, 'id' | 'packed' | 'ok'>, filter?: number): Target {
  const tex = makeTex(w, h, f, filter), fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fb, w, h };
}
function drop(t: Target | null) { if (t) { gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex); } }
// A driver can list an extension and still refuse the target.
// So the page tries each format.
function renders(f: Format) {
  if (!f.ok) return false;
  const t = target(4, 4, f);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  drop(t);
  return ok;
}
// The dev pin forces half floats or bytes, to test the fallbacks.
function pickFormat(pin: string | undefined) {
  const order = pin === 'byte' ? ['u8'] : pin === 'half' ? ['f16', 'u8'] : ['f32', 'f16', 'u8'];
  for (const id of order) for (const f of FORMATS) if (f.id === id && renders(f)) return f;
  return FORMATS[FORMATS.length - 1];
}

function shader(type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)!);
  return s;
}
// One full-screen triangle; the vertex shader makes it from the vertex id.
const VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
let vsObj: WebGLShader | null = null;
function program(fs: string): Program {
  vsObj ||= shader(gl.VERTEX_SHADER, VS);
  const p = gl.createProgram()! as Program;
  gl.attachShader(p, vsObj);
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)!);
  // Uniform locations are looked up once, on first use.
  const loc: Record<string, WebGLUniformLocation | null> = {};
  p.u = name => (name in loc ? loc[name] : (loc[name] = gl.getUniformLocation(p, name)));
  return p;
}
const vao = gl.createVertexArray()!;
gl.bindVertexArray(vao);

/* ---------- GLSL ---------- */
// The head of every shader: precision, the state codec and a hash.
// Byte targets keep each value in two bytes, so 16 bits survive.
const head: (packed: boolean) => string = packed => `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
#define PACKED ${packed ? 1 : 0}
#if PACKED
vec2 dec(vec4 c) { vec4 b = floor(c * 255.0 + 0.5); return vec2(b.r * 256.0 + b.g, b.b * 256.0 + b.a) / 65535.0; }
vec4 enc(vec2 s) {
  vec2 v = floor(clamp(s, 0.0, 1.0) * 65535.0 + 0.5), hi = floor(v / 256.0);
  return vec4(hi.x, v.x - hi.x * 256.0, hi.y, v.y - hi.y * 256.0) / 255.0;
}
#else
vec2 dec(vec4 c) { return c.rg; }
vec4 enc(vec2 s) { return vec4(s, 0.0, 1.0); }
#endif
float hash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`;
// The brush segments every stamp pass reads.
const SEGS = `
uniform vec4 uSeg[16];
uniform vec4 uSegP[16];
uniform int uNSeg;
// Distance from x to segment i, and the segment vector.
float segDist(int i, vec2 x, out vec2 ab) {
  vec2 a = uSeg[i].xy;
  ab = uSeg[i].zw - a;
  float t = clamp(dot(x - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  return length(x - a - ab * t);
}
`;

// One Gray-Scott step. V is the pigment; it feeds on U.
// The 3 x 3 Laplacian weights sides 0.2 and corners 0.05.
// The feed spreads less along the grain, so stripes follow it.
const SIM_FS: (p: boolean) => string = p => `${head(p)}
uniform sampler2D uS;
uniform sampler2D uA;
uniform ivec2 uN;
uniform vec4 uP;
out vec4 o;
vec2 at(ivec2 q) { return dec(texelFetch(uS, (q + uN) % uN, 0)); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 c = at(p);
  vec2 e = at(p + ivec2(1, 0)), w = at(p - ivec2(1, 0)), n = at(p + ivec2(0, 1)), s = at(p - ivec2(0, 1));
  vec2 ne = at(p + ivec2(1, 1)), nw = at(p + ivec2(-1, 1)), se = at(p + ivec2(1, -1)), sw = at(p + ivec2(-1, -1));
  vec2 lap = 0.2 * (e + w + n + s) + 0.05 * (ne + nw + se + sw) - c;
  vec4 ax = texelFetch(uA, p, 0);
  vec2 g = ax.gb * 2.0 - 1.0;
  float an = -0.3 * uP.z * (g.x * ((e.x + w.x) - (n.x + s.x)) + 0.5 * g.y * (ne.x + sw.x - nw.x - se.x));
  // The body map nudges the feed, so spots vary in size and spacing.
  float F = uP.x + (ax.a - 0.5) * 0.007;
  float v = c.y, r = (1.0 - c.x) * v * v;
  vec2 d = vec2(lap.x + an + r - F * c.x, 0.5 * lap.y + r - (F + uP.y) * v);
  o = enc(clamp(c + uP.w * d, 0.0, 1.0));
}`;

// Grow blends the state to the seed mix.
// Wash blends it to bare skin.
// Grain in the seed lets a line break up as it grows.
const STAMP_FS: (p: boolean) => string = p => `${head(p)}
uniform sampler2D uS;
${SEGS}
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 s = dec(texelFetch(uS, p, 0));
  vec2 x = vec2(p) + 0.5, ab;
  for (int i = 0; i < 16; i++) {
    if (i >= uNSeg) break;
    vec4 q = uSegP[i];
    // The seed is a firm disc; a thinner seed dies out.
    float k = (1.0 - smoothstep(q.x - 1.0, q.x + 0.5, segDist(i, x, ab))) * q.z;
    if (k <= 0.0) continue;
    float g = hash(x * 1.37 + q.w) - 0.5;
    bool wash = q.y > 0.5 && q.y < 1.5;
    s = mix(s, wash ? vec2(0.0) : vec2(0.5 + 0.08 * g, 0.25 + 0.08 * g), k);
  }
  o = enc(s);
}`;

// The aux map: R is wetness.
// G and B hold the grain as (cos 2a, sin 2a).
// A grow line combs the grain along itself.
// Every stroke leaves the skin wet.
// Modes: 0 grow line, 1 wash, 2 bead.
// A bead does not comb.
const AUX_FS: (p: boolean) => string = p => `${head(p)}
uniform sampler2D uA;
uniform float uDry;
${SEGS}
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 a = texelFetch(uA, p, 0);
  float wet = max(0.0, a.r - uDry);
  vec2 g = a.gb * 2.0 - 1.0, x = vec2(p) + 0.5, ab;
  for (int i = 0; i < 16; i++) {
    if (i >= uNSeg) break;
    vec4 q = uSegP[i];
    float d = segDist(i, x, ab);
    wet = max(wet, (1.0 - smoothstep(q.x * 0.3, q.x * 1.6, d)) * (q.y > 0.5 && q.y < 1.5 ? 1.0 : 0.6));
    float len = length(ab);
    if (q.y > 0.5 || len < 0.25) continue;
    vec2 u = ab / len, R = vec2(q.x * 3.0);
    g = mix(g, vec2(u.x * u.x - u.y * u.y, 2.0 * u.x * u.y), 0.5 * exp(-d * d / (R.x * R.y)) * min(1.0, len / q.x));
  }
  o = vec4(wet, g * 0.5 + 0.5, a.a);
}`;

// The first grain bends slowly and stands mostly upright.
// Alpha is the body map: slow waves of more or less feed.
const FLOW_FS: (p: boolean) => string = p => `${head(p)}
uniform ivec2 uN;
uniform float uCell;
uniform vec3 uFlow;
out vec4 o;
void main() {
  vec2 x = (gl_FragCoord.xy - 0.5 * vec2(uN)) * uCell / 600.0;
  float a = uFlow.z + 0.55 * sin(x.x * 2.3 + x.y * 0.9 + uFlow.x) + 0.35 * sin(x.y * 3.1 - x.x * 1.7 + uFlow.y);
  // The body waves run fast enough to change spots within one screen.
  vec2 y = x * 1.6;
  float body = 0.5 + 0.3 * sin(y.x * 3.7 - y.y * 2.2 + uFlow.y * 1.7) + 0.2 * sin(y.y * 4.9 + y.x * 1.3 + uFlow.x * 2.3);
  o = vec4(0.0, vec2(cos(2.0 * a), sin(2.0 * a)) * 0.5 + 0.5, body);
}`;

// A new grid reads the old one about the stage centre.
// New ground starts bare.
const RES_S_FS: (p: boolean) => string = p => `${head(p)}
uniform sampler2D uS;
uniform ivec2 uN0, uN;
uniform vec2 uCell;
out vec4 o;
vec2 at(ivec2 q) { return dec(texelFetch(uS, clamp(q, ivec2(0), uN0 - 1), 0)); }
void main() {
  vec2 c = (gl_FragCoord.xy - 0.5 * vec2(uN)) * uCell.y / uCell.x + 0.5 * vec2(uN0);
  float inside = step(0.5, c.x) * step(0.5, c.y) * step(c.x, float(uN0.x) - 0.5) * step(c.y, float(uN0.y) - 0.5);
  vec2 x = c - 0.5, b = floor(x), t = x - b;
  ivec2 i = ivec2(b);
  vec2 s = mix(mix(at(i), at(i + ivec2(1, 0)), t.x), mix(at(i + ivec2(0, 1)), at(i + ivec2(1, 1)), t.x), t.y);
  o = enc(s * inside);
}`;
const RES_A_FS: (p: boolean) => string = p => `${head(p)}
uniform sampler2D uA;
uniform ivec2 uN0, uN;
uniform vec2 uCell;
out vec4 o;
void main() {
  vec2 c = (gl_FragCoord.xy - 0.5 * vec2(uN)) * uCell.y / uCell.x + 0.5 * vec2(uN0);
  o = vec4(0.0, texture(uA, c / vec2(uN0)).gba);
}`;

// The probe gives each block its mean change per step.
// It writes the change on a log scale.
// The CPU reads it back later, through a fence.
// So the GPU never waits.
const PROBE_FS: (p: boolean) => string = p => `${head(p)}
uniform sampler2D uS;
uniform sampler2D uS0;
uniform ivec2 uN, uB;
out vec4 o;
void main() {
  vec2 sz = vec2(uN) / vec2(uB), lo = floor(gl_FragCoord.xy) * sz;
  float sum = 0.0, cover = 0.0;
  for (int j = 0; j < 6; j++) for (int i = 0; i < 6; i++) {
    ivec2 q = ivec2(lo + (vec2(i, j) + 0.5) / 6.0 * sz);
    vec2 a = dec(texelFetch(uS, q, 0)), b = dec(texelFetch(uS0, q, 0));
    sum += abs(a.y - b.y) + 0.5 * abs(a.x - b.x);
    cover += step(0.13, a.y);
  }
  o = vec4(clamp((log2(max(sum / 36.0, 1e-9)) + 26.0) / 22.0, 0.0, 1.0), cover / 36.0, 0.0, 1.0);
}`;

// The skin pass: pigment, relief, fur, one lamp and its sheen.
const SHADE_FS: (p: boolean) => string = p => `${head(p)}
uniform sampler2D uS;
uniform sampler2D uA;
uniform ivec2 uN;
uniform vec2 uOrig;
uniform float uCell;
uniform vec2 uPx;
uniform vec2 uView;
uniform vec3 uLight;
uniform vec3 uBase, uBelly, uRim, uCore, uScat;
uniform vec4 uMat;
uniform vec2 uCut;
uniform vec2 uFur;
uniform vec2 uKnob;
out vec4 o;
float vAt(ivec2 q) { return dec(texelFetch(uS, (q + uN) % uN, 0)).y; }
// A cubic B-spline gives the field and its slope.
vec3 field(vec2 x) {
  x -= 0.5;
  vec2 b = floor(x), t = x - b, t2 = t * t, t3 = t2 * t, s = 1.0 - t;
  vec4 wx = vec4(s.x * s.x * s.x, 3.0 * t3.x - 6.0 * t2.x + 4.0, -3.0 * t3.x + 3.0 * t2.x + 3.0 * t.x + 1.0, t3.x) / 6.0;
  vec4 wy = vec4(s.y * s.y * s.y, 3.0 * t3.y - 6.0 * t2.y + 4.0, -3.0 * t3.y + 3.0 * t2.y + 3.0 * t.y + 1.0, t3.y) / 6.0;
  vec4 dx = vec4(-0.5 * s.x * s.x, 1.5 * t2.x - 2.0 * t.x, -1.5 * t2.x + t.x + 0.5, 0.5 * t2.x);
  vec4 dy = vec4(-0.5 * s.y * s.y, 1.5 * t2.y - 2.0 * t.y, -1.5 * t2.y + t.y + 0.5, 0.5 * t2.y);
  ivec2 i = ivec2(b) - 1;
  vec3 r = vec3(0.0);
  for (int j = 0; j < 4; j++) {
    vec4 row = vec4(vAt(i + ivec2(0, j)), vAt(i + ivec2(1, j)), vAt(i + ivec2(2, j)), vAt(i + ivec2(3, j)));
    float a = dot(wx, row);
    r += vec3(wy[j] * a, wy[j] * dot(dx, row), dy[j] * a);
  }
  return r;
}
float vnoise(vec2 q) {
  vec2 i = floor(q), f = fract(q);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Broad folds make the skin wrap a body.
// The function gives the slope of a height in CSS px.
vec2 folds(vec2 q) {
  float a = q.y * 0.014 + 1.4 * sin(q.x * 0.0042 + 0.8);
  float b = q.x * 0.009 + 0.9 * sin(q.y * 0.0063 + 2.1);
  return 5.0 * cos(a) * vec2(1.4 * 0.0042 * cos(q.x * 0.0042 + 0.8), 0.014)
       + 3.0 * cos(b) * vec2(0.009, 0.9 * 0.0063 * cos(q.y * 0.0063 + 2.1));
}
float ggx(float nh, float r) {
  float a = r * r, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0;
  return a2 / (3.14159 * d * d);
}
${OUTPUT}
void main() {
  vec2 pc = gl_FragCoord.xy / uPx;
  vec2 sp = clamp((pc - uOrig) / uCell, vec2(1.5), vec2(uN) - 1.5);
  vec3 f = field(sp);
  float v = f.x;
  vec2 gv = f.yz / uCell;
  vec4 aux = texture(uA, sp / vec2(uN));
  float wet = aux.r;
  // The grain is the fur's direction; every grow stroke combs it.
  vec2 gq = aux.gb * 2.0 - 1.0;
  float ga = 0.5 * atan(gq.y, gq.x);
  // The grain has no head or tail.
  // So every fur term keeps its value when T flips.
  vec2 T = vec2(cos(ga), sin(ga));
  float fur = uFur.x * smoothstep(0.1, 0.4, length(gq));
  // Hair is fine noise smeared along the grain.
  // So the hair bends with the comb.
  float hair = 0.0;
  for (int k = -4; k <= 4; k++) hair += vnoise((pc + T * float(k) * 1.6) * 0.65);
  hair = clamp((hair / 9.0 - 0.5) * 3.2 + 0.5, 0.0, 1.0);
  // Noise on the cut keeps the pigment edge organic.
  // Fur makes the edge hairy.
  float gr = (vnoise(pc * 0.5) - 0.5) * 0.024 + (vnoise(pc * 0.12 + 7.3) - 0.5) * 0.03 + fur * (hair - 0.5) * 0.06;
  // A low cut sits in the faint halo, so the noise shrinks with it.
  gr *= clamp(uCut.x / 0.1, 0.12, 1.0);
  float aa = 0.7 * length(gv) / uPx.x + 0.003;
  float rim = smoothstep(uCut.x - aa, uCut.x + aa, v + gr);
  float core = smoothstep(uCut.y - aa, uCut.y + aa, v + 0.6 * gr);
  // The belly is paler; slow mottling keeps the skin alive.
  float belly = 1.0 - smoothstep(0.0, 0.5, pc.y / uView.y);
  vec3 skin = mix(uBase, uBelly, 0.8 * belly);
  skin *= (0.88 + 0.24 * vnoise(pc * 0.011 + 3.1)) * (0.96 + 0.08 * vnoise(pc * 0.7));
  // Rosettes: gaps break the dark rim into arcs around a darker centre.
  float gap = uFur.y * smoothstep(0.42, 0.56, vnoise(pc * 0.045 + 11.0) * 0.7 + 0.3 * vnoise(pc * 0.13 + 4.0));
  vec3 alb = mix(mix(skin, mix(uRim, uCore, gap), rim), uCore, core);
  // Pigment bleeds a little past its edge.
  // The skin dips beside each dome.
  float bleed = smoothstep(0.02, uCut.x, v + gr) * (1.0 - rim);
  alb = mix(alb, uRim, 0.2 * bleed) * (1.0 - 0.12 * bleed);
  alb *= 1.0 + fur * (hair - 0.5) * 0.38;
  // The pigment rises in a soft dome.
  float ht = clamp((v - 0.03) / 0.4, 0.0, 1.0);
  vec2 gh = uMat.w * uKnob.x * 6.0 * ht * (1.0 - ht) / 0.4 * gv;
  vec3 N = normalize(vec3(-(gh + folds(pc)), 1.0));
  // One lamp hangs over the skin; the pointer carries it.
  vec3 Ld = uLight - vec3(pc, 0.0);
  float d2 = dot(Ld, Ld);
  vec3 L = Ld * inversesqrt(d2), H = normalize(L + vec3(0.0, 0.0, 1.0));
  float fall = pow(uLight.z * uLight.z / d2, 1.3);
  float ndl = dot(N, L), nh = max(dot(N, H), 0.0);
  float rough = mix(uMat.x * mix(1.0, 0.82, rim), 0.14, 0.8 * wet);
  alb *= 1.0 - 0.28 * wet;
  // Light scatters past the terminator, warmed by the blood under the skin.
  vec3 diff = alb * max((ndl + 0.35) / 1.35, 0.0) * mix(uScat * 1.2, vec3(1.0), smoothstep(-0.1, 0.6, ndl));
  float Fr = 0.035 + 0.965 * pow(1.0 - max(dot(H, vec3(0.0, 0.0, 1.0)), 0.0), 5.0);
  float gain = uMat.y * uKnob.y;
  float spec = (ggx(nh, rough) * (1.0 + 0.6 * wet) + uMat.z * ggx(nh, 0.8)) * Fr * 0.25 * max(ndl, 0.0) * gain;
  // Fur sheen: a band across the hairs follows the lamp.
  float th = dot(T, H.xy);
  spec += fur * 0.22 * gain * pow(sqrt(max(1.0 - th * th, 0.0)), 70.0) * (0.3 + 0.7 * hair) * max(ndl, 0.0);
  vec3 col = (diff + spec) * vec3(1.0, 0.95, 0.88) * 1.7 * fall;
  // A cool fill from above keeps the far skin from going black.
  col += alb * vec3(0.05, 0.055, 0.08) * (0.4 + 0.6 * N.z);
  // Glossy coats mirror a soft ceiling.
  // So the relief reads away from the lamp.
  vec3 R = reflect(vec3(0.0, 0.0, -1.0), N);
  float Fv = 0.035 + 0.965 * pow(1.0 - N.z, 5.0);
  col += vec3(0.16, 0.17, 0.2) * smoothstep(-0.2, 0.9, R.y) * Fv * gain * (1.0 - rough);
  vec2 q = (pc / uView - 0.5) * vec2(uView.x / uView.y, 1.0);
  col *= 1.0 - 0.32 * smoothstep(0.4, 1.15, length(q));
  col = pow(ouAces(col), vec3(1.0 / 2.2));
  col += (hash(gl_FragCoord.xy + 0.37) - 0.5) / 255.0;
  o = vec4(col, 1.0);
}`;

let fmt: Format = null!, P: Programs = null!;
function buildPrograms() {
  fmt = pickFormat(ui.setting('target')?.value);
  const k = fmt.packed;
  P = { sim: program(SIM_FS(k)), stamp: program(STAMP_FS(k)), aux: program(AUX_FS(k)), flow: program(FLOW_FS(k)),
    resS: program(RES_S_FS(k)), resA: program(RES_A_FS(k)), probe: program(PROBE_FS(k)), shade: program(SHADE_FS(k)) };
}
try { buildPrograms(); } catch (err) { fail(`Turing skin could not build its shaders: ${(err as Error).message}`); }

const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
function pass(prog: Program, dst: Target | null, w: number, h: number) {
  gl.useProgram(prog);
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
  gl.viewport(0, 0, w, h);
}
function bind(unit: number, tex: WebGLTexture) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
}

/* ---------- pattern ---------- */
// The slider walks the feed from spots through mazes to stripes.
// The kill rate stays the same.
// Past the maze, the grain pull rises, and the mazes line up.
// Rows: slider, feed, grain pull.
// Offline tests grew each row from strokes and from full coats.
const PATH: Vec3[] = [[0, 0.033, 0], [0.3, 0.036, 0], [0.55, 0.046, 0], [0.75, 0.046, 0.25], [1, 0.042, 0.5]];
const KILL = 0.062;
// A jump along the walk kills a coat.
// So the sim trails the slider.
// The full walk takes WALK_STEPS steps, under three seconds.
const WALK_STEPS = 2400;
let walk = 0;
function params(s: number): number[] {
  for (let i = 1; i < PATH.length; i++) {
    if (s > PATH[i][0]) continue;
    const t = (s - PATH[i - 1][0]) / (PATH[i][0] - PATH[i - 1][0]);
    return [lerp(PATH[i - 1][1], PATH[i][1], t), lerp(PATH[i - 1][2], PATH[i][2], t)];
  }
  return PATH[PATH.length - 1].slice(1);
}

/* ---------- field ---------- */
// The grid covers the stage plus two cells a side.
// The grid centre is the stage centre.
let S: Target[] = null!, A: Target[] = null!, si = 0, ai = 0, N: Vec2 = [0, 0], cellNow = 0;
let size = { w: 1, h: 1, px: 1, py: 1 };
const flow: Vec3 = [0.4, 1.1, Math.PI / 2];
const orig: () => Vec2 = () => [(size.w - N[0] * cellNow) / 2, (size.h - N[1] * cellNow) / 2];
// A CSS point (y down) in grid cells (y up).
const toCell: (x: number, y: number) => Vec2 = (x, y) => { const o = orig(); return [(x - o[0]) / cellNow, (size.h - y - o[1]) / cellNow]; };

function clearField() {
  for (const t of S) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
}
function initFlow() {
  pass(P.flow, A[ai], N[0], N[1]);
  gl.uniform2i(P.flow.u('uN'), N[0], N[1]);
  gl.uniform1f(P.flow.u('uCell'), cellNow);
  gl.uniform3f(P.flow.u('uFlow'), ...flow);
  tri();
}
// Returns true when the grid changed size; the old pattern carries over.
function regrid(fresh = false) {
  const nx = Math.ceil(size.w / cell) + 4, ny = Math.ceil(size.h / cell) + 4;
  if (!fresh && nx === N[0] && ny === N[1] && cell === cellNow) return false;
  const S1 = [target(nx, ny, fmt), target(nx, ny, fmt)];
  const A1 = [target(nx, ny, BYTES, gl.LINEAR), target(nx, ny, BYTES, gl.LINEAR)];
  if (S && !fresh) {
    for (const [prog, src, dst] of [[P.resS, S[si], S1[0]], [P.resA, A[ai], A1[0]]] satisfies [Program, Target, Target][]) {
      pass(prog, dst, nx, ny);
      bind(0, src.tex);
      gl.uniform1i(prog.u(prog === P.resS ? 'uS' : 'uA'), 0);
      gl.uniform2i(prog.u('uN0'), N[0], N[1]);
      gl.uniform2i(prog.u('uN'), nx, ny);
      gl.uniform2f(prog.u('uCell'), cellNow, cell);
      tri();
    }
  }
  [...(S || []), ...(A || [])].forEach(drop);
  const keep = S && !fresh;
  S = S1; A = A1; si = 0; ai = 0; N = [nx, ny]; cellNow = cell;
  if (!keep) { clearField(); initFlow(); }
  return true;
}

/* ---------- brush ---------- */
// Radii are in cells.
// In the spot regime a seeded line starves in its middle.
// So a stroke there lays only beads, BEAD_GAP cells apart.
// A bead is a short dash at a random angle.
// So each bead splits into a pair.
// From a quarter of the walk on, a line lives.
// It grows into worms, mazes and stripes.
const LINE_R = 2.2, BEAD_R = 2.4, BEAD_LEN = 3, BEAD_GAP = 18, WASH_R = 5, WET_TIME = 2.6;
const lineLives = () => walk >= 0.22;
const segs: Segment[] = [];
const segU = new Float32Array(64), segP = new Float32Array(64);
let wetEnd = 0;
// Adds one brush segment from a to b, in cells.
// A seed strength of 0 wets and combs but adds no pigment.
function addSeg(a: Vec2, b: Vec2, mode: number, r = mode ? WASH_R : LINE_R, seed = 1) {
  segs.push([a[0], a[1], b[0], b[1], r, mode, seed, Math.random() * 100]);
  wetEnd = time + WET_TIME + 0.2;
}
// Continues a stroke to cell point c.
// run counts the cells since the last bead.
function brushTo(st: BrushState, c: Vec2) {
  const d = Math.hypot(c[0] - st.last[0], c[1] - st.last[1]);
  if (st.mode === 'wash') addSeg(st.last, c, 1);
  else {
    addSeg(st.last, c, 0, LINE_R, lineLives() ? 1 : 0);
    st.run += d;
    if (st.run >= BEAD_GAP) { st.run = 0; bead(c); }
  }
  st.last = c;
  return d;
}
function bead(c: Vec2) {
  const a = Math.random() * Math.PI;
  addSeg(c, [c[0] + BEAD_LEN * Math.cos(a), c[1] + BEAD_LEN * Math.sin(a)], 2, BEAD_R);
}
function loadSegs(prog: Program, batch: Segment[]) {
  batch.forEach((s, i) => { segU.set(s.slice(0, 4), i * 4); segP.set(s.slice(4, 8), i * 4); });
  gl.uniform4fv(prog.u('uSeg'), segU);
  gl.uniform4fv(prog.u('uSegP'), segP);
  gl.uniform1i(prog.u('uNSeg'), batch.length);
}
// Applies queued strokes to the state.
// Then it combs and dries the aux map.
function applyBrush(dt: number) {
  const drying = time < wetEnd;
  if (!segs.length && !drying) return;
  let dry = drying ? dt / WET_TIME : 0;
  do {
    const batch = segs.splice(0, 16);
    if (batch.length) {
      pass(P.stamp, S[1 - si], N[0], N[1]);
      bind(0, S[si].tex);
      gl.uniform1i(P.stamp.u('uS'), 0);
      loadSegs(P.stamp, batch);
      tri();
      si = 1 - si;
    }
    pass(P.aux, A[1 - ai], N[0], N[1]);
    bind(0, A[ai].tex);
    gl.uniform1i(P.aux.u('uA'), 0);
    gl.uniform1f(P.aux.u('uDry'), dry);
    loadSegs(P.aux, batch);
    tri();
    ai = 1 - ai;
    dry = 0;
  } while (segs.length);
}
// A dab: one short segment, so a press washes a round spot.
const dab: (c: Vec2, mode: number, r?: number) => void = (c, mode, r) => addSeg(c, [c[0] + 0.01, c[1]], mode, r);

/* ---------- sim ---------- */
// The sim runs about 900 steps a second at full growth.
// Slow frames cap the count.
const RATE = 900, CAP = [8, 20, 28];
// A block that changes faster than LIVELY a step still grows.
// After QUIET s with no lively block, the steps ease off.
// They reach zero after WIND s more.
const LIVELY = 3e-4, QUIET = 3, WIND = 12;
let time = 0, simOn = false, simUntil = 0, simFrom = 0, simAcc = 0, calm = 0, quietFrom = 0, pace = 0;
function simStep(n: number) {
  walk += clamp(stripes - walk, -n / WALK_STEPS, n / WALK_STEPS);
  const [F, pull] = params(walk);
  pass(P.sim, null, N[0], N[1]);
  bind(1, A[ai].tex);
  bind(0, S[si].tex);
  gl.uniform1i(P.sim.u('uS'), 0);
  gl.uniform1i(P.sim.u('uA'), 1);
  gl.uniform2i(P.sim.u('uN'), N[0], N[1]);
  gl.uniform4f(P.sim.u('uP'), F, KILL, pull, 1);
  for (let i = 0; i < n; i++) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, S[1 - si].fb);
    gl.bindTexture(gl.TEXTURE_2D, S[si].tex);
    tri();
    si = 1 - si;
  }
}
// The sim runs after each touch and stops once the skin settles.
// Spots and mazes never quite settle, so the steps also wind down.
// The hold is a hard stop for patterns that never calm.
function simWake(hold = 90) {
  if (!simOn) { simFrom = time; calm = 0; }
  simOn = true;
  quietFrom = time;
  simUntil = Math.max(simUntil, time + hold);
  wake();
}
// The step rate is 1 while the skin is lively.
// Then it falls to 0 along a cosine.
function windDown() {
  const q = time - quietFrom - QUIET;
  return q <= 0 ? 1 : q >= WIND ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * q) / WIND);
}

/* ---------- probe ---------- */
// The probe reads a grid of 16 x 10 blocks.
// Each block reports its change per step and its pigment cover.
const PB: Vec2 = [16, 10];
const probeT = target(PB[0], PB[1], BYTES);
const pbo = gl.createBuffer()!;
gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
gl.bufferData(gl.PIXEL_PACK_BUFFER, PB[0] * PB[1] * 4, gl.STREAM_READ);
gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
const probeBuf = new Uint8Array(PB[0] * PB[1] * 4);
let fence: WebGLSync | null = null, probeAt = 0;
const busy = { level: 0, pan: 0, max: 0 };
function probe() {
  if (fence) return;
  pass(P.probe, probeT, PB[0], PB[1]);
  bind(0, S[si].tex);
  bind(1, S[1 - si].tex);
  gl.uniform1i(P.probe.u('uS'), 0);
  gl.uniform1i(P.probe.u('uS0'), 1);
  gl.uniform2i(P.probe.u('uN'), N[0], N[1]);
  gl.uniform2i(P.probe.u('uB'), PB[0], PB[1]);
  tri();
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
  gl.readPixels(0, 0, PB[0], PB[1], gl.RGBA, gl.UNSIGNED_BYTE, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
}
function dropProbe() { if (fence) { gl.deleteSync(fence); fence = null; } }
// Reads a finished probe.
// It returns false while the GPU still works on it.
function harvest() {
  if (!fence) return false;
  const st = gl.clientWaitSync(fence, 0, 0);
  if (st === gl.TIMEOUT_EXPIRED) return false;
  if (st === gl.WAIT_FAILED) { dropProbe(); return false; }
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
  gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, probeBuf);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  dropProbe();
  let max = 0, sum = 0, sx = 0;
  for (let j = 0; j < PB[1]; j++) for (let i = 0; i < PB[0]; i++) {
    const c = probeBuf[(j * PB[0] + i) * 4];
    const m = c ? 2 ** (c / 255 * 22 - 26) : 0;
    max = Math.max(max, m);
    sum += m;
    sx += m * ((i + 0.5) / PB[0] * 2 - 1);
  }
  busy.max = max;
  busy.level = clamp((Math.log10(max + 1e-12) + 5.6) / 2.4);
  busy.pan = sum > 0 ? clamp(sx / sum, -1, 1) * 0.8 : 0;
  if (max > LIVELY) quietFrom = time;
  // Three calm probes in a row end the run at once.
  if (time - simFrom > 2 && max < 10 ** knob('calm')) calm++; else calm = 0;
  if (calm >= 3) simOn = false;
  return true;
}

/* ---------- sound ---------- */
const kit = audioKit({ gain: 0.6 });
const jit: (x: number) => number = x => 1 + (Math.random() * 2 - 1) * x;
const panX: (x: number) => number = x => clamp((x / size.w) * 2 - 1, -1, 1) * 0.75;
// The brush voice: a banded wet hiss over a soft low body.
let brushV: BrushVoice | null = null;
function brushVoice(ac: AudioContext): BrushVoice {
  const src = ac.createBufferSource();
  src.buffer = kit.noise;
  src.loop = true;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 0.9;
  bp.frequency.value = 1200;
  const lo = ac.createBiquadFilter();
  lo.type = 'lowpass';
  lo.frequency.value = 240;
  lo.Q.value = 0.7;
  const hiss = ac.createGain(), body = ac.createGain(), pan = ac.createStereoPanner();
  hiss.gain.value = body.gain.value = 0;
  src.connect(bp).connect(hiss).connect(pan);
  src.connect(lo).connect(body).connect(pan);
  pan.connect(kit.out!);
  src.start();
  return { bp, hiss, body, pan };
}
// One brush event at CSS x, speed in CSS px a second.
function brushSound(x: number, speed: number, wash: boolean) {
  const ac = kit.live();
  if (!ac || !kit.noise) return;
  brushV ||= brushVoice(ac);
  const now = ac.currentTime, lvl = clamp(speed / 900) * jit(0.1);
  // Each event holds the voice for 90 ms.
  // Then the voice fades unless another event comes.
  const hold: (param: AudioParam, v: number) => void = (param, v) => {
    param.cancelScheduledValues(now);
    param.setTargetAtTime(v, now, 0.03);
    param.setTargetAtTime(0, now + 0.09, 0.06);
  };
  hold(brushV.hiss.gain, (wash ? 0.16 : 0.1) * lvl);
  hold(brushV.body.gain, (wash ? 0.1 : 0.3) * lvl);
  brushV.bp.frequency.setTargetAtTime((wash ? 2600 + 2200 * lvl : 650 + 1300 * lvl) * jit(0.04), now, 0.05);
  brushV.pan.pan.setTargetAtTime(panX(x), now, 0.05);
}
// A plip: a tiny rising sine, like a cell that splits.
function plip(ac: AudioContext, at: number, { f, level, pan = 0, dur = 0.04 }: { f: number; level: number; pan?: number; dur?: number }) {
  const o = ac.createOscillator();
  o.frequency.setValueAtTime(f, at);
  o.frequency.exponentialRampToValueAtTime(f * 1.5, at + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + 0.004);
  g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
  const pn = ac.createStereoPanner();
  pn.pan.value = pan;
  o.connect(g).connect(pn).connect(kit.out!);
  o.start(at);
  o.stop(at + dur + 0.02);
}
// The growth fizz plays more plips when the skin is busier.
// Each plip pans to the busy side.
// Spots plip high; stripes plip lower.
const STEPS = [0, 2, 4, 7, 9, 12, 14];
let fizzAcc = 0;
function fizz(dt: number) {
  const ac = simOn && busy.level > 0 ? kit.live() : null;
  if (!ac) { fizzAcc = 0; return; }
  fizzAcc += dt * 24 * busy.level * pace * Math.random() * 2;
  for (; fizzAcc >= 1; fizzAcc--) {
    const f = 560 * 2 ** (STEPS[Math.floor(Math.random() * STEPS.length)] / 12) * (1.35 - 0.55 * walk) * jit(0.02);
    const pan = clamp(busy.pan + (Math.random() - 0.5) * 0.6, -1, 1);
    plip(ac, ac.currentTime + Math.random() * 0.04, { f, level: 0.03 + 0.03 * busy.level, pan, dur: 0.025 + 0.035 * Math.random() });
  }
}
// Clear: a band of water noise falls across the skin.
function washSound() {
  const ac = kit.live();
  if (!ac || !kit.noise) return;
  const at = ac.currentTime + 0.01, dur = 0.9;
  const src = ac.createBufferSource();
  src.buffer = kit.noise;
  src.loop = true;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 0.8;
  bp.frequency.setValueAtTime(3200, at);
  bp.frequency.exponentialRampToValueAtTime(500, at + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.22, at + 0.06);
  g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
  const pn = ac.createStereoPanner();
  pn.pan.setValueAtTime(0.6, at);
  pn.pan.linearRampToValueAtTime(-0.6, at + dur);
  src.connect(bp).connect(g).connect(pn).connect(kit.out!);
  src.start(at);
  src.stop(at + dur + 0.05);
}
// Shuffle: a scatter of seeds lands across the skin.
function scatterSound() {
  const ac = kit.live();
  if (!ac) return;
  for (let i = 0; i < 12; i++) {
    plip(ac, ac.currentTime + 0.01 + i * 0.03 * jit(0.4), { f: 700 + 900 * Math.random(), level: 0.06, pan: Math.random() * 1.4 - 0.7, dur: 0.035 });
  }
}
// A new coat: one soft knock.
function coatSound() {
  const ac = kit.live();
  if (!ac) return;
  const at = ac.currentTime + 0.01, o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(240, at);
  o.frequency.exponentialRampToValueAtTime(150, at + 0.09);
  g.gain.setValueAtTime(0.18, at);
  g.gain.exponentialRampToValueAtTime(1e-4, at + 0.12);
  o.connect(g).connect(kit.out!);
  o.start(at);
  o.stop(at + 0.14);
}

/* ---------- coat colours ---------- */
// Coat colours as linear RGB uniforms; a pick fades over 0.45 s.
const palOf: (c: Coat) => Palette = c => [linFit(c.base), linFit(c.belly), linFit(c.rim), linFit(c.core), linFit(c.scat), [c.rough, c.gloss, c.fuzz, c.relief], c.cut, [c.fur, c.rosette]];
let pal = palOf(COATS[coat]), palFrom = pal, palTo = pal, palT = 1;
function fadeTo(id: string) {
  palFrom = pal;
  palTo = palOf(COATS[id]);
  palT = reduced() ? 1 : 0;
  if (palT >= 1) pal = palTo;
  wake();
}
function stepFade(dt: number) {
  if (palT >= 1) return false;
  palT = Math.min(1, palT + dt / 0.45);
  const k = palT * palT * (3 - 2 * palT);
  pal = palFrom.map((a, i) => a.map((x, j) => lerp(x, palTo[i][j], k)));
  return palT < 1;
}

/* ---------- light ---------- */
// The lamp eases after the pointer in 120 ms.
// It rests high on the left.
const light = { x: 0, y: 0, tx: 0, ty: 0 };
const lightRest: () => Vec2 = () => [size.w * 0.3, size.h * 0.28];
function aimLight(p: Vec2 | null) {
  const q = !p || reduced() ? lightRest() : p;
  light.tx = q[0];
  light.ty = q[1];
  wake();
}

/* ---------- layout ---------- */
// Slow frames lower the pixel ratio and the steps a frame.
const D = detail({ maxDpr: 2, budget: 2.2e6, onChange: () => { resize(); draw(); } });
function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  const dpr = D.dpr(w, h);
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  const was = size;
  size = { w, h, px: canvas.width / w, py: canvas.height / h };
  // The lamp keeps its place relative to the stage.
  if (was.w > 1) { light.x *= w / was.w; light.y *= h / was.h; light.tx *= w / was.w; light.ty *= h / was.h; }
  else { [light.x, light.y] = lightRest(); [light.tx, light.ty] = lightRest(); }
  // New ground grows in from the old coat.
  if (regrid() && ready) simWake();
}

/* ---------- render ---------- */
function draw() {
  pass(P.shade, null, canvas.width, canvas.height);
  bind(1, A[ai].tex);
  bind(0, S[si].tex);
  const p = P.shade, [base, belly, rim, core, scat, mat, cut, fur] = pal;
  gl.uniform1i(p.u('uS'), 0);
  gl.uniform1i(p.u('uA'), 1);
  gl.uniform2i(p.u('uN'), N[0], N[1]);
  gl.uniform2f(p.u('uOrig'), ...orig());
  gl.uniform1f(p.u('uCell'), cellNow);
  gl.uniform2f(p.u('uPx'), size.px, size.py);
  gl.uniform2f(p.u('uView'), size.w, size.h);
  gl.uniform3f(p.u('uLight'), light.x, size.h - light.y, 0.62 * Math.max(size.w, size.h));
  gl.uniform3f(p.u('uBase'), ...(base as Vec3));
  gl.uniform3f(p.u('uBelly'), ...(belly as Vec3));
  gl.uniform3f(p.u('uRim'), ...(rim as Vec3));
  gl.uniform3f(p.u('uCore'), ...(core as Vec3));
  gl.uniform3f(p.u('uScat'), ...(scat as Vec3));
  gl.uniform4f(p.u('uMat'), ...(mat as Vec4));
  gl.uniform2f(p.u('uCut'), ...(cut as Vec2));
  gl.uniform2f(p.u('uFur'), ...(fur as Vec2));
  gl.uniform2f(p.u('uKnob'), knob('relief'), knob('gloss'));
  tri();
}

/* ---------- frame loop ---------- */
// The loop runs while the sim, lamp, fade or wetness moves.
// Nothing runs under the intro.
// So the first stroke is still wet when the intro clears.
let raf = 0, last = 0, visible = !document.hidden, ready = false, intro = true;
function wake() {
  if (!raf && visible && ready && !intro) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function frame(now: number) {
  raf = 0;
  let again = false;
  try {
    const raw = (now - last) / 1000;
    last = now;
    D.frame(raw);
    const dt = clamp(raw, 0, 0.05);
    time += dt;
    const k = 1 - Math.exp(-dt / 0.12);
    light.x += (light.tx - light.x) * k;
    light.y += (light.ty - light.y) * k;
    const easing = Math.hypot(light.tx - light.x, light.ty - light.y) > 0.5;
    if (!easing) { light.x = light.tx; light.y = light.ty; }
    const fading = stepFade(dt);
    applyBrush(dt);
    // Every probe in flight is read back; the GPU keeps its copy.
    harvest();
    if (simOn) {
      // The skin stays lively until the walk catches the slider.
      if (walk !== stripes) quietFrom = time;
      pace = windDown();
      simAcc += dt * RATE * growth * pace;
      const n = Math.min(Math.floor(simAcc), CAP[D.level]);
      simAcc = Math.min(simAcc - n, 2);
      if (n > 0) simStep(n);
      if (n > 0 && time >= probeAt) { probe(); probeAt = time + 0.25; }
      if (pace <= 0 || time > simUntil) simOn = false;
    }
    fizz(dt);
    draw();
    again = simOn || easing || fading || time < wetEnd || segs.length > 0;
  } finally {
    if (again && visible) raf = requestAnimationFrame(frame);
    else kit.rest(() => !raf && !ptr);
  }
}

/* ---------- pointer ---------- */
// Mouse: drag grows, right-drag washes. Touch: one finger grows, two fingers wash.
let ptr: PointerState | null = null;
const touches = new Map<number, Vec2>();
const local: (e: PointerEvent) => Vec2 = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const mid: () => Vec2 = () => { const [a, b] = [...touches.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
function startStroke(mode: BrushMode, id: number | null, p: Vec2, t: number, touch: boolean) {
  ptr = { mode, id, last: toCell(...p), t, touch, run: 0 };
  if (mode === 'wash') dab(ptr.last, 1); else bead(ptr.last);
  aimLight(p);
  simWake();
}
function down(e: PointerEvent) {
  if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* A synthetic pointer has no capture. */ }
  const p = local(e);
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, p);
    if (touches.size === 2) return startStroke('wash', null, mid(), e.timeStamp, true);
    if (touches.size > 2) return;
  } else if (ptr) return;
  startStroke(e.button === 2 ? 'wash' : 'grow', e.pointerId, p, e.timeStamp, e.pointerType !== 'mouse');
}
function move(e: PointerEvent) {
  const p0 = local(e);
  if (touches.has(e.pointerId)) touches.set(e.pointerId, p0);
  if (!ptr) {
    if (e.pointerType === 'mouse') aimLight(p0);
    return;
  }
  let p = p0;
  if (ptr.id === null) { if (touches.size < 2) return; p = mid(); }
  else if (e.pointerId !== ptr.id) return;
  const c = toCell(...p);
  if (Math.hypot(c[0] - ptr.last[0], c[1] - ptr.last[1]) < 0.35) return;
  const d = brushTo(ptr, c);
  brushSound(p[0], (d * cellNow) / Math.max(1e-3, (e.timeStamp - ptr.t) / 1000), ptr.mode === 'wash');
  ptr.t = e.timeStamp;
  aimLight(p);
  simWake();
}
function up(e: PointerEvent) {
  touches.delete(e.pointerId);
  if (!ptr) return;
  // A two-finger wash ends when either finger lifts.
  if (ptr.id === null ? touches.size >= 2 : e.pointerId !== ptr.id) return;
  if (ptr.touch) aimLight(null);
  ptr = null;
  wake();
}
canvas.addEventListener('pointerdown', down);
canvas.addEventListener('pointermove', move);
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('lostpointercapture', up);
canvas.addEventListener('pointerleave', e => { if (!ptr && e.pointerType === 'mouse') aimLight(null); });
canvas.addEventListener('contextmenu', e => e.preventDefault());
// A press anywhere wakes the sound.
// With the loop asleep, the sound sleeps again.
addEventListener('pointerup', () => { if (!raf) kit.rest(() => !raf && !ptr); });

/* ---------- keys ---------- */
// Keys 1 to 5 pick a coat, with the shell's key rules.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.defaultPrevented) return;
  if ((e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
  const id = COAT_IDS['12345'.indexOf(e.key)];
  if (!e.key || !id) return;
  e.preventDefault();
  ui.setting('coat')?.set(id);
  coat = id;
  act.coat();
});

/* ---------- actions ---------- */
// Seeded random, so the opening coat is the same on every load.
const rng: (seed: number) => () => number = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Seeds a stroke through CSS points, as a hand would.
function strokeThrough(pts: Vec2[], mode: BrushMode = 'grow') {
  const st = { mode, last: toCell(...pts[0]), run: 0 };
  if (mode === 'wash') dab(st.last, 1); else bead(st.last);
  for (let i = 1; i < pts.length; i++) brushTo(st, toCell(...pts[i]));
}
// The opening: one S stroke across the middle and a few seeds.
// It runs a short way.
// So the coat still grows when the intro clears.
function opening() {
  clearField();
  initFlow();
  // Bare skin has no coat to lose, so the walk jumps.
  walk = stripes;
  const { w, h } = size, R = rng(9);
  strokeThrough(Array.from({ length: 49 }, (_, i) => {
    const t = i / 48;
    return [w * lerp(0.16, 0.84, t), h * (0.52 - 0.14 * Math.sin(t * Math.PI * 2))];
  }));
  for (let i = 0; i < 6; i++) bead(toCell(w * (0.08 + 0.84 * R()), h * (0.1 + 0.8 * R())));
  applyBrush(0);
  simStep(reduced() ? 3600 : 600);
}
act.stripes = () => simWake();
// A pick moves the slider and the size to the coat's own place.
act.coat = () => {
  fadeTo(coat);
  coatSound();
  const c = COATS[coat];
  stripes = c.stripes;
  ui.slider!.set(stripes);
  ui.setting('size')?.set(c.size);
  act.size(c.size);
  simWake();
};
act.size = v => { cell = v; if (regrid()) { simWake(); draw(); } };
act.redraw = () => { if (ready) wake(); };
act.clear = () => {
  segs.length = 0;
  clearField();
  initFlow();
  walk = stripes;
  simOn = false;
  washSound();
  wake();
};
// Shuffle picks a new coat, walk place and grain.
// Then it sows fresh seeds.
act.shuffle = () => {
  const others = COAT_IDS.filter(id => id !== coat);
  coat = others[Math.floor(Math.random() * others.length)];
  ui.setting('coat')?.set(coat);
  fadeTo(coat);
  stripes = Math.round(Math.random() * 100) / 100;
  ui.slider!.set(stripes);
  flow[0] = Math.random() * 6.28;
  flow[1] = Math.random() * 6.28;
  flow[2] = Math.PI / 2 + (Math.random() - 0.5) * 1.2;
  segs.length = 0;
  clearField();
  initFlow();
  walk = stripes;
  const n = 10 + Math.floor(Math.random() * 7);
  for (let i = 0; i < n; i++) bead(toCell(size.w * Math.random(), size.h * Math.random()));
  scatterSound();
  simOn = false;
  simWake();
};
act.reset = () => {
  coat = 'leopard';
  ui.setting('coat')?.set(coat);
  fadeTo(coat);
  stripes = 0;
  ui.slider!.set(0);
  ui.setting('size')?.set(COATS.leopard.size);
  act.size(COATS.leopard.size);
  flow.splice(0, 3, 0.4, 1.1, Math.PI / 2);
  segs.length = 0;
  opening();
  simOn = false;
  simWake();
};
// The dev target pin rebuilds the state in the new format.
// Then the coat starts over.
act.target = () => {
  dropProbe();
  buildPrograms();
  regrid(true);
  opening();
  simOn = false;
  simWake();
};

/* ---------- ready ---------- */
// The intro holds until the shaders compile and the first frame draws.
resize();
opening();
draw();
gl.finish();
canvas.classList.add('on');
ready = true;
mark('first-frame');
// The coat grows live once the intro has gone.
const startLive = () => { intro = false; simWake(); };
if (document.querySelector('.intro')) {
  const mo = new MutationObserver(() => { if (!document.querySelector('.intro')) { mo.disconnect(); startLive(); } });
  mo.observe(document.body, { childList: true, subtree: true });
} else startLive();

new ResizeObserver(() => { resize(); if (ready) draw(); }).observe(stage);
onReducedChange(() => aimLight(null));
// A hidden tab stops the loop and the sim clock with it.
whenVisible(stage, v => {
  visible = v;
  if (!v) { cancelAnimationFrame(raf); raf = 0; kit.rest(() => true); return; }
  wake();
});
