import { initPage, whenVisible, reduced, onReducedChange, audioKit, linFit, stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { detail } from '../../shared/detail.js';
import { bloomChain, glowDetail } from '../../shared/glow.js';
import { GRADE } from '../../shared/grade.js';
import { OUTPUT } from '../../shared/output.js';

type Vec3 = [number, number, number];
type Vec4 = [number, number, number, number];
type Vec3Like = readonly number[];
type Program = WebGLProgram & { u: (name: string) => WebGLUniformLocation | null };
type State = 'whole' | 'snip' | 'burst' | 'forming';
interface AxisHit { s: number; r: number; a: Vec3; t: Vec3; }
interface Cut { s: number; p: Vec3; t: Vec3; r: number; }
interface Sched { burst: number; ramp: number; end: number; dust: number; }
interface TipPose { pts: Vec4[]; ss: number[]; c: Vec3; low: number; bnd: Vec4; }
interface HdrTarget { col: WebGLTexture; dep: WebGLTexture; W: number; H: number; fb: WebGLFramebuffer; fbP: WebGLFramebuffer; }
interface Ripple { x: number; z: number; k: number; t0: number; }
type PickHit = { kind: 'head' } | { kind: 'tail'; s: number } | { kind: 'floor'; p: Vec3 } | { kind: 'none' };

const stage = document.getElementById('stage')!;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const smooth = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
const rnd = Math.random;

playIntro({ ready: pageReady(9000) });
mark('build');

/* ---------- bar ---------- */
// The handlers bind once the scene exists.
const act: { light(): void; reset(): void; scrub(v: number): void } = { light() {}, reset() {}, scrub() {} };
let speed = 1, look = 'clear';
const ui = initPage({ id: 'rupert', bar: {
  choice: { label: 'Light', value: 'clear', options: [
    { value: 'clear', label: 'Clear', key: '1' },
    { value: 'polar', label: 'Polarised', key: '2' },
  ], onPick: v => { look = v; act.light(); } },
  slider: { label: 'Time', min: 0, max: 1, step: 0.001, value: 0, onInput: v => act.scrub(v) },
  settings: [
    { type: 'slider', id: 'speed', label: 'Replay speed', min: 0.4, max: 2, step: 0.05, value: 1, persist: true, onInput: v => { speed = v; } },
  ],
  dev: [
    { type: 'slider', id: 'exposure', label: 'Exposure', min: 0.4, max: 2.5, step: 0.01, value: 1.15, persist: true, onInput: () => wake() },
    { type: 'slider', id: 'bloom', label: 'Bloom', min: 0, max: 1, step: 0.01, value: 0.3, persist: true, onInput: () => wake() },
    { type: 'slider', id: 'stress', label: 'Stress', min: 600, max: 5000, step: 10, value: 2600, persist: true, onInput: () => wake() },
    { type: 'slider', id: 'disp', label: 'Dispersion', min: 0, max: 0.06, step: 0.001, value: 0.014, persist: true, onInput: () => wake() },
  ],
  quality: true,
  reset: () => act.reset(),
  keys: [['click head', 'hammer the head'], ['click tail', 'snip the tail'], ['h', 'hammer the head'], ['s', 'snip the tail']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Hammer the head'], ['click', 'Snip the tail'], ['click', 'Ripple the table'], ['click', 'Pause and play the burst'], ['click', 'Drip a new drop'],
    ['H', 'Hammer the head'], ['S', 'Snip the tail'], ['1 2', 'Change the light'], ['R', 'Reset the toy']],
} });
speed = ui.setting('speed')?.value ?? 1;
const dev = (id: string) => ui.setting(id)?.value;

/* ---------- GL ---------- */
const canvas = document.createElement('canvas');
stage.prepend(canvas);
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false })!;
if (!gl || !gl.getExtension('EXT_color_buffer_float')) {
  (stage.querySelector('.fail') as HTMLElement).hidden = false;
  ui.hideControls?.();
  mark('first-frame');
  throw new Error("Rupert's drop needs WebGL 2 with float targets.");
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
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
function program(fs: string, vs = VS): Program {
  const p = gl.createProgram() as Program;
  gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)!);
  // Uniform locations are looked up once, on first use.
  const loc: Record<string, WebGLUniformLocation | null> = {};
  p.u = name => (name in loc ? loc[name] : (loc[name] = gl.getUniformLocation(p, name)));
  return p;
}
function texture(w: number, h: number, internal: number, format: number, type = gl.HALF_FLOAT) {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
function target(texs: WebGLTexture[]) {
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  texs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
  gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  return fb;
}
const vao = gl.createVertexArray()!;

/* ---------- GLSL ---------- */
const COMMON = `
#define PI 3.14159265
// The top box: the key light, from above and behind.
const vec3 KEY = vec3(-0.039, 0.808, -0.587);
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float hash12(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 hash33(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// Linear RGB of one wavelength in nm: three soft bumps.
vec3 spectral(float l) {
  float a = (l - 610.0) / 45.0, b = (l - 430.0) / 25.0, c = (l - 545.0) / 45.0, d = (l - 455.0) / 35.0;
  return vec3(exp(-a * a) + 0.2 * exp(-b * b), exp(-c * c), exp(-d * d));
}
// Crossed circular polarisers pass sin^2 of each colour.
// d is the retardation in nm.
// The sum over the spectrum gives the interference colours.
vec3 fringe(float d) {
  vec3 c = vec3(0.0), w = vec3(0.0);
  for (int i = 0; i < 14; i++) {
    float l = 400.0 + 300.0 * (float(i) + 0.5) / 14.0;
    vec3 sp = spectral(l);
    float s = sin(PI * d / l);
    c += sp * s * s;
    w += sp;
  }
  return c / w;
}
`;

/* ---------- scene: one ray march for drop, tools and floor ---------- */
const SCENE_FS = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform vec3 uCam;
uniform mat3 uCamM;
uniform float uFocal;
// Body A runs from the head.
// Piece B is the tip past the cut.
uniform vec4 uA[24];
uniform float uAs[24];
uniform int uNA;
uniform vec4 uB[24];
uniform float uBs[24];
uniform int uNB;
uniform mat4 uBInv;
uniform mat4 uBMat;
uniform vec4 uBndA;
uniform vec4 uBndB;
uniform float uLen;
// Arc s runs from the tail tip (0) to the head (1).
uniform float uFront;
// The crack tree: two texels per segment, sorted by birth arc.
// Texel 2i holds the start and its arc; texel 2i+1 the end and its arc.
uniform sampler2D uCrk;
uniform int uNCrk;
uniform float uCrack;
uniform float uGone;
uniform float uPolar;
uniform float uStress;
uniform float uDisp;
uniform float uHeat;
uniform float uSteam;
uniform float uSteamT;
uniform mat4 uHamInv;
uniform vec4 uHamBnd;
uniform mat4 uCutInv;
uniform vec4 uCutBnd;
uniform float uCutOpen;
uniform float uCutR;
uniform vec4 uHit;
uniform vec4 uFlash;
uniform vec4 uRip[8];
uniform int uNRip;
uniform vec4 uRain;
uniform float uRainT;
uniform vec3 uKeyC;
uniform vec3 uRimC;
uniform vec3 uBack0;
uniform vec3 uBack1;
uniform vec3 uGripC;
uniform vec3 uFloorC;
uniform int uSteps;
uniform int uInSteps;
uniform int uRefSteps;
layout(location = 0) out vec4 oCol;
layout(location = 1) out vec4 oDep;
${COMMON}

/* distance fields */
// A round cone: the hull of two spheres. Exact distance.
float sdRC(vec3 p, vec4 a, vec4 b) {
  vec3 ba = b.xyz - a.xyz;
  float l2 = dot(ba, ba);
  float rr = a.w - b.w;
  float a2 = l2 - rr * rr;
  float il2 = 1.0 / l2;
  vec3 pa = p - a.xyz;
  float y = dot(pa, ba);
  float z = y - l2;
  vec3 xv = pa * l2 - ba * y;
  float x2 = dot(xv, xv);
  float y2 = y * y * l2;
  float z2 = z * z * l2;
  float k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - b.w;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - a.w;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - a.w;
}
// A smooth minimum: the blend is k wide.
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float chain(vec3 p, int n, bool isA) {
  float d = 1e4;
  for (int i = 0; i < 23; i++) {
    if (i + 1 >= n) break;
    vec4 a = isA ? uA[i] : uB[i], b = isA ? uA[i + 1] : uB[i + 1];
    float c = sdRC(p, a, b);
    // The sections are dense enough to need no blend.
    // A blend at a joint shows as a rib.
    d = min(d, c);
  }
  return d;
}
float mapA(vec3 p) {
  if (uNA < 2) return 1e4;
  float bd = length(p - uBndA.xyz) - uBndA.w;
  if (bd > 0.4) return bd;
  float d = chain(p, uNA, true);
  // A real head is never a true sphere: soft lumps near its centre.
  vec3 h = p - uA[0].xyz;
  float lump = sin(p.x * 2.3 + 0.7) * sin(p.y * 2.9 + 1.1) * sin(p.z * 2.1 + 0.3)
             + 0.5 * sin(p.x * 3.7 + p.z * 1.9) * sin(p.y * 4.3 + 2.0);
  return d - 0.012 * lump * exp(-dot(h, h) * 0.8);
}
vec3 toB(vec3 p) { return (uBInv * vec4(p, 1.0)).xyz; }
float mapB(vec3 p) {
  if (uNB < 2) return 1e4;
  float bd = length(p - uBndB.xyz) - uBndB.w;
  if (bd > 0.4) return bd;
  return chain(toB(p), uNB, false);
}
float mapGlass(vec3 p) { return min(mapA(p), mapB(p)); }

float sdCapCyl(vec3 p, float r, float h) {
  vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
float sdRBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
// A triangular prism along z, apex at +y.
float sdTri(vec3 p, vec2 h) {
  vec3 q = abs(p);
  return max(q.z - h.y, max(q.x * 0.866025 + p.y * 0.5, -p.y) - h.x * 0.5);
}
// The hammer's frame: head along y, face down, handle along +x.
vec2 sdHammer(vec3 p) {
  float head = sdCapCyl(p, 0.62, 0.85) - 0.1;
  float grip = sdRBox(p - vec3(4.0, 0.0, 0.0), vec3(3.4, 0.2, 0.14), 0.12);
  return head < grip ? vec2(head, 2.0) : vec2(grip, 3.0);
}
// The pliers' frame: the cut at the origin, x toward the tip.
// Two jaws bite the tail; the handles rise to the right.
vec2 sdCutters(vec3 p) {
  const vec2 piv = vec2(1.35, 0.0);
  vec2 best = vec2(1e4, 4.0);
  float e = uCutR * 0.4 / 0.7;
  for (int k = 0; k < 2; k++) {
    float sg = k == 0 ? 1.0 : -1.0;
    // Undo this arm's opening turn about the pivot.
    float a = sg * uCutOpen, c = cos(a), s = sin(a);
    vec2 d = p.xy - piv;
    vec2 q2 = vec2(c * d.x - s * d.y, s * d.x + c * d.y) + piv;
    // A jaw has a flat grip face and thickens toward the pivot.
    vec3 q = vec3(q2.x, sg * q2.y, p.z);
    float back = (q.y - (e + 0.06 + 0.2 * q.x)) * 0.98;
    float jaw = max(max(e - q.y, back), max(max(-q.x, q.x - piv.x - 0.3), abs(q.z) - 0.14)) - 0.015;
    // Each handle bends up at the pivot.
    float ha = k == 0 ? 0.42 : 0.86;
    vec2 hd = vec2(cos(ha), sin(ha));
    vec2 hq = q2 - piv;
    float along = dot(hq, hd), across = dot(hq, vec2(-hd.y, hd.x));
    float stem = sdRBox(vec3(along - 0.5, across, p.z), vec3(0.5, 0.11, 0.12), 0.08);
    float grip = sdRBox(vec3(along - 2.9, across, p.z), vec3(1.9, 0.15, 0.15), 0.12);
    if (min(jaw, stem) < best.x) best = vec2(min(jaw, stem), 4.0);
    if (grip < best.x) best = vec2(grip, 5.0);
  }
  // The rivet joins the two arms.
  vec2 rv = vec2(length(p.xy - piv) - 0.22, abs(p.z) - 0.2);
  float rivet = min(max(rv.x, rv.y), 0.0) + length(max(rv, 0.0)) - 0.02;
  if (rivet < best.x) best = vec2(rivet, 4.0);
  return best;
}
// x is the distance; y is the material.
// 1 glass A, 1.5 glass B, 2 steel, 3 grip.
// 4 jaw steel, 5 jaw grip.
vec2 mapAll(vec3 p) {
  vec2 r = vec2(mapA(p), 1.0);
  float b = mapB(p);
  if (b < r.x) r = vec2(b, 1.5);
  if (uHamBnd.w > 0.0) {
    float bd = length(p - uHamBnd.xyz) - uHamBnd.w;
    if (bd < r.x) {
      vec2 h = sdHammer((uHamInv * vec4(p, 1.0)).xyz);
      if (h.x < r.x) r = h;
    }
  }
  if (uCutBnd.w > 0.0) {
    float bd = length(p - uCutBnd.xyz) - uCutBnd.w;
    if (bd < r.x) {
      // The pliers draw at 0.7 of their model size.
      vec2 h = sdCutters((uCutInv * vec4(p, 1.0)).xyz / 0.7);
      h.x *= 0.7;
      if (h.x < r.x) r = h;
    }
  }
  return r;
}
vec3 nGlass(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float e = 0.0012;
  return normalize(k.xyy * mapGlass(p + k.xyy * e) + k.yyx * mapGlass(p + k.yyx * e) + k.yxy * mapGlass(p + k.yxy * e) + k.xxx * mapGlass(p + k.xxx * e));
}
vec3 nAll(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float e = 0.002;
  return normalize(k.xyy * mapAll(p + k.xyy * e).x + k.yyx * mapAll(p + k.yyx * e).x + k.yxy * mapAll(p + k.yxy * e).x + k.xxx * mapAll(p + k.xxx * e).x);
}

/* the drop's axis */
// The nearest axis point gives arc s, radius, point and tangent.
struct Ax { float s; float r; vec3 a; vec3 t; };
Ax axisA(vec3 p) {
  Ax o = Ax(1.0, 1.0, uA[0].xyz, vec3(1.0, 0.0, 0.0));
  float best = 1e9;
  for (int i = 0; i < 23; i++) {
    if (i + 1 >= uNA) break;
    vec3 a = uA[i].xyz, ba = uA[i + 1].xyz - a;
    float l = length(ba);
    float hu = dot(p - a, ba) / (l * l);
    float h = clamp(hu, 0.0, 1.0);
    vec3 c = a + ba * h;
    float r = mix(uA[i].w, uA[i + 1].w, h);
    float d = length(p - c) - r;
    if (d < best) {
      best = d;
      o.a = c; o.r = r; o.t = ba / l;
      o.s = mix(uAs[i], uAs[i + 1], h);
      // Behind the head centre, s climbs to 1 at the back.
      if (i == 0 && hu < 0.0) o.s = min(1.0, uAs[0] - hu * l / uLen);
    }
  }
  // Near each joint, the cones blend their axis points and arcs.
  // Then the fringes run across the joints with no seam.
  if (uNA > 3) {
    vec3 ac = vec3(0.0);
    float ws = 0.0, sc = 0.0;
    for (int i = 0; i < 23; i++) {
      if (i + 1 >= uNA) break;
      vec3 a = uA[i].xyz, ba = uA[i + 1].xyz - a;
      float h = clamp(dot(p - a, ba) / dot(ba, ba), 0.0, 1.0);
      vec3 c = a + ba * h;
      float r = mix(uA[i].w, uA[i + 1].w, h);
      float w = exp(-(length(p - c) - r - best) * 12.0 / max(r, 0.02));
      ac += c * w;
      sc += mix(uAs[i], uAs[i + 1], h) * w;
      ws += w;
    }
    o.a = ac / ws;
    if (o.s < uAs[0]) o.s = sc / ws;
  }
  return o;
}
Ax axisB(vec3 q) {
  Ax o = Ax(0.0, 0.05, uB[0].xyz, vec3(1.0, 0.0, 0.0));
  float best = 1e9;
  for (int i = 0; i < 23; i++) {
    if (i + 1 >= uNB) break;
    vec3 a = uB[i].xyz, ba = uB[i + 1].xyz - a;
    float l = length(ba);
    float h = clamp(dot(q - a, ba) / (l * l), 0.0, 1.0);
    vec3 c = a + ba * h;
    float r = mix(uB[i].w, uB[i + 1].w, h);
    float d = length(q - c) - r;
    if (d < best) { best = d; o.a = c; o.r = r; o.t = ba / l; o.s = mix(uBs[i], uBs[i + 1], h); }
  }
  return o;
}

/* light */
// A soft box: 1 inside, a smooth falloff of width soft at the edge.
float softBox(vec2 q, vec2 hw, float soft) {
  vec2 d = abs(q) - hw;
  return smoothstep(soft, -soft, max(d.x, d.y));
}
// The studio: a big top box, two tall strips behind, a broad fill in front.
// Every box fades at its edges, so no hard frame shows in the glass.
vec3 lights(vec3 ro, vec3 rd) {
  vec3 c = vec3(0.0);
  if (rd.y > 0.0) {
    vec3 p = ro + rd * ((7.0 - ro.y) / rd.y);
    vec2 q = p.xz - vec2(-0.8, -3.5);
    // The diffuser is brightest in its middle.
    vec2 e = q / vec2(4.0, 2.4);
    c += uKeyC * (1.3 + 1.9 * exp(-dot(e, e))) * softBox(q, vec2(3.6, 2.2), 0.9);
  }
  if (rd.z < 0.0) {
    vec3 p = ro + rd * ((-4.5 - ro.z) / rd.z);
    float yy = smoothstep(-0.5, 1.5, p.y) * smoothstep(8.0, 5.0, p.y);
    float s = smoothstep(1.3, 0.5, abs(p.x + 5.4)) + smoothstep(1.3, 0.5, abs(p.x - 5.4));
    c += uRimC * 3.2 * s * yy;
  }
  if (rd.z > 0.0) {
    vec3 p = ro + rd * ((14.0 - ro.z) / rd.z);
    c += uKeyC * 0.55 * softBox(p.xy - vec2(-4.0, 5.0), vec2(4.0, 3.0), 2.0);
  }
  return c;
}
// The back wall: a graphite sweep, a little brighter behind the drop.
// It has no seam and no glow at its foot.
vec3 wall(vec3 ro, vec3 rd) {
  if (rd.z >= -0.02) return uBack1 * 0.5;
  vec3 p = ro + rd * ((-9.0 - ro.z) / rd.z);
  vec2 d = (p.xy - vec2(0.3, 2.4)) / vec2(9.0, 5.5);
  vec3 c = mix(uBack1, uBack0, exp(-dot(d, d) * 2.2));
  // A soft kicker behind the drop lights the glass from inside.
  vec2 k = (p.xy - vec2(-0.6, 2.2)) / vec2(3.2, 2.4);
  return c + uRimC * 0.45 * exp(-dot(k, k));
}
// Between crossed polarisers the lit studio goes almost black.
const float DARK = 0.93;
// The floor's mirror sees only the wall, never the lights.
vec3 sky(vec3 ro, vec3 rd) { return wall(ro, rd) * (1.0 - DARK * uPolar); }
// Light along a ray that leaves the glass or the steel.
// It sees the floor or the studio.
vec3 env(vec3 ro, vec3 rd) {
  if (rd.y < 0.0 && ro.y > 0.0) {
    vec3 p = ro + rd * (-ro.y / rd.y);
    if (p.z > -9.0) {
      float F = 0.05 + 0.95 * pow(1.0 - min(-rd.y, 1.0), 5.0);
      vec3 c = sky(p, reflect(rd, vec3(0.0, 1.0, 0.0))) * F + uFloorC * uKeyC * 0.05 * (1.0 - F);
      return mix(c, wall(ro, rd) * (1.0 - DARK * uPolar), smoothstep(-3.0, -9.0, p.z));
    }
  }
  return (wall(ro, rd) + lights(ro, rd)) * (1.0 - DARK * uPolar);
}
// The colour of hot glass for heat t from 0 to 1.
// Linear light, unit peak.
vec3 hot(float t) {
  float k = 7.5 + 11.5 * t;
  float g = clamp(0.39008158 * log(k) - 0.63184144, 0.0, 1.0);
  float b = k <= 19.0 ? 0.0 : clamp(0.54320679 * log(k - 10.0) - 1.19625409, 0.0, 1.0);
  return pow(vec3(1.0, g, b), vec3(2.2));
}

/* bounds and the march */
vec2 sph(vec3 ro, vec3 rd, vec4 s) {
  if (s.w <= 0.0) return vec2(1e9, -1e9);
  vec3 oc = ro - s.xyz;
  float b = dot(oc, rd);
  float h = b * b - dot(oc, oc) + s.w * s.w;
  if (h < 0.0) return vec2(1e9, -1e9);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}
// x: distance, y: material, z: 1 on a hit.
vec3 trace(vec3 ro, vec3 rd, int steps) {
  vec2 r = vec2(1e9, -1e9), s;
  s = sph(ro, rd, uBndA); r = vec2(min(r.x, s.x), max(r.y, s.y));
  s = sph(ro, rd, uBndB); r = vec2(min(r.x, s.x), max(r.y, s.y));
  s = sph(ro, rd, uHamBnd); r = vec2(min(r.x, s.x), max(r.y, s.y));
  s = sph(ro, rd, uCutBnd); r = vec2(min(r.x, s.x), max(r.y, s.y));
  // Nothing shows below the wet floor.
  // The march runs a little past it: grazing rays need the room.
  if (rd.y < 0.0) r.y = min(r.y, -ro.y / rd.y + 0.3);
  float t = max(r.x, 0.0);
  if (r.y < t) return vec3(-1.0);
  for (int i = 0; i < 128; i++) {
    if (i >= steps) break;
    vec2 h = mapAll(ro + rd * t);
    if (h.x < 0.0004 * (1.0 + t)) return vec3(t, h.y, 1.0);
    t += h.x;
    if (t > r.y) break;
  }
  return vec3(-1.0);
}
// Marches inside the glass from q along d to the far skin.
float inside(vec3 q, vec3 d, int steps) {
  float L = 0.0;
  for (int i = 0; i < 48; i++) {
    if (i >= steps) break;
    float h = -mapGlass(q + d * L);
    if (h < 0.0015) break;
    L += max(h, 0.004);
  }
  return L;
}

/* cracks */
// The least distance between segments p0-p1 and q0-q1.
float segSeg(vec3 p0, vec3 p1, vec3 q0, vec3 q1) {
  vec3 d1 = p1 - p0, d2 = q1 - q0, r = p0 - q0;
  float a = dot(d1, d1), e = max(dot(d2, d2), 1e-8), f = dot(d2, r);
  float c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b;
  float s = den > 1e-8 ? clamp((b * f - c * e) / den, 0.0, 1.0) : 0.0;
  float t = (b * s + f) / e;
  if (t < 0.0) { t = 0.0; s = clamp(-c / max(a, 1e-8), 0.0, 1.0); }
  else if (t > 1.0) { t = 1.0; s = clamp((b - c) / max(a, 1e-8), 0.0, 1.0); }
  return length(p0 + d1 * s - q0 - d2 * t);
}
// The least distance from point x to segment a-b.
float segPt(vec3 a, vec3 b, vec3 x) {
  vec3 ab = b - a;
  return length(a + ab * clamp(dot(x - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0) - x);
}
// The cracks along a path through the glass, from q0 to q1.
// x: crack lines, y: glints, z: live tips, w: distance to the nearest crack.
// Each crack is a narrow face along its line.
// It flashes only where that face mirrors a light toward the eye.
vec4 crackField(vec3 q0, vec3 q1, vec3 rd) {
  float lines = 0.0, glint = 0.0, tips = 0.0, near = 9.0;
  for (int i = 0; i < 768; i++) {
    if (i >= uNCrk) break;
    vec4 a = texelFetch(uCrk, ivec2(2 * i, 0), 0);
    // The tree is sorted by birth, so the first unborn crack ends the list.
    if (a.w > uFront) break;
    vec4 b = texelFetch(uCrk, ivec2(2 * i + 1, 0), 0);
    float g = clamp((uFront - a.w) / max(b.w - a.w, 1e-5), 0.0, 1.0);
    vec3 e = mix(a.xyz, b.xyz, g);
    float d = segSeg(q0, q1, a.xyz, e);
    near = min(near, d);
    float on = exp(-d * d * 4000.0);
    lines += on;
    // The face holds the crack's own line; its tilt varies slowly in space.
    // So a whole run of crack catches the light as one streak.
    vec3 m = (a.xyz + b.xyz) * 1.4;
    vec3 tw = sin(m.yzx * vec3(1.3, 1.7, 2.1) + m * vec3(0.9, 1.1, 0.7) + vec3(0.0, 2.1, 4.2));
    vec3 fn = normalize(cross(b.xyz - a.xyz + 1e-5, tw) + 1e-5);
    vec3 rr = reflect(rd, fn);
    float sp = pow(max(dot(rr, KEY), 0.0), 24.0) + 0.6 * pow(max(dot(rr, normalize(vec3(-0.8, 0.35, -0.55))), 0.0), 24.0);
    glint += on * sp * 0.6;
    if (g < 1.0) { float dt = segPt(q0, q1, e); tips += exp(-dt * dt * 1600.0); }
  }
  return vec4(lines, glint, tips, near);
}
// Cells in 3D: the nearest and second distances, and the cell's seed.
vec4 cells(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  float F1 = 8.0, F2 = 8.0;
  vec3 id = i;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int k = -1; k <= 1; k++) {
    vec3 g = vec3(float(k), float(y), float(z));
    vec3 r = g + hash33(i + g) - f;
    float d = dot(r, r);
    if (d < F1) { F2 = F1; F1 = d; id = i + g; } else if (d < F2) F2 = d;
  }
  return vec4(sqrt(F1), sqrt(F2), hash13(id), hash13(id + 7.1));
}

/* glass */
// The bubbles in the rest pose: centre and radius.
// They gather in the body, as in real drops.
const vec4 BUB[7] = vec4[7](
  vec4(-2.2, 0.75, 0.15, 0.05), vec4(-1.7, 0.66, -0.2, 0.04), vec4(-1.3, 0.62, 0.1, 0.06),
  vec4(-1.0, 0.56, -0.05, 0.035), vec4(-2.6, 0.6, -0.1, 0.025), vec4(-0.6, 0.5, 0.08, 0.03),
  vec4(-1.5, 0.8, -0.05, 0.02));
vec3 shadeGlass(vec3 rd, vec3 p, float body, bool cheap) {
  bool isA = body < 1.25;
  vec3 n = nGlass(p);
  // The march stops just outside; this moves the point onto the skin.
  p -= n * mapGlass(p);
  // Faint quench waves ripple the skin, and a blow rings it.
  vec3 w = vec3(sin(p.y * 11.0 + p.z * 6.0), sin(p.z * 9.0 + p.x * 7.0), sin(p.x * 8.0 + p.y * 9.0)) * 0.012;
  float ring = 0.0;
  if (uHit.w >= 0.0 && uHit.w < 1.5) {
    float dh = length(p - uHit.xyz);
    float x = dh - uHit.w * 8.0;
    ring = exp(-uHit.w * 3.0) * exp(-x * x * 1.2);
    w += (p - uHit.xyz) / max(dh, 1e-3) * 0.07 * ring * sin(x * 15.0);
  }
  vec3 nb = normalize(n + w - n * dot(n, w));
  float ci = clamp(dot(-rd, nb), 0.0, 1.0);
  float F = 0.04 + 0.96 * pow(1.0 - ci, 5.0);
  vec3 refl = env(p, reflect(rd, nb));

  // In through the skin, across, and out.
  vec3 t1 = refract(rd, nb, 1.0 / 1.5);
  vec3 q = p - n * 0.004;
  float L = inside(q, t1, cheap ? 14 : uInSteps);
  vec3 pe = q + t1 * L;
  vec3 ne = nGlass(pe);
  vec3 tin = t1, po = pe, no = ne;
  float Lt = L;
  vec3 t2 = refract(tin, -no, 1.5);
  // Total internal reflection: one more leg inside.
  if (!cheap && dot(t2, t2) < 1e-6) {
    tin = reflect(t1, ne);
    vec3 q2 = pe - ne * 0.004;
    float L2 = inside(q2, tin, uInSteps);
    po = q2 + tin * L2;
    no = nGlass(po);
    Lt += L2;
    t2 = refract(tin, -no, 1.5);
  }
  // A ray still trapped leaves as one colour: no false fringe.
  bool trapped = dot(t2, t2) < 1e-6;
  if (trapped) t2 = reflect(tin, no);
  vec3 trans;
  if (cheap || trapped) trans = env(po, t2) * (trapped ? 0.5 : 1.0);
  else {
    // Dispersion: six wavelengths leave on six paths, then sum to RGB.
    vec3 sum = vec3(0.0), wsum = vec3(0.0);
    for (int k = 0; k < 6; k++) {
      float l = 420.0 + 50.0 * float(k);
      vec3 sw = spectral(l);
      vec3 d = refract(tin, -no, 1.5 + uDisp * (550.0 - l) / 130.0);
      if (dot(d, d) < 1e-6) d = t2;
      sum += sw * (dot(env(po, d), sw) / dot(sw, vec3(1.0)));
      wsum += sw;
    }
    trans = sum / wsum;
  }
  // Soda-lime glass: a faint green in the thick head.
  trans *= exp(-Lt * vec3(0.1, 0.022, 0.075));
  // Trapped bubbles: each shows as a small silver ring.
  // The ring is total reflection at the bubble's rim.
  if (isA && !cheap) {
    for (int k = 0; k < 7; k++) {
      vec4 b = BUB[k];
      b.xyz += uA[0].xyz - vec3(-2.4, 0.7, 0.0);
      float tb = clamp(dot(b.xyz - q, t1), 0.0, L);
      vec3 dv = q + t1 * tb - b.xyz;
      // Bubbles stretch along the drop, as the glass flowed.
      const vec3 AX = vec3(0.966, -0.259, 0.0);
      float db = length(dv - AX * dot(dv, AX) * 0.45);
      float inner = smoothstep(b.w, b.w * 0.85, db);
      float rim = smoothstep(b.w * 0.6, b.w * 0.95, db) * inner;
      // Only the upper rim catches the top box: a crescent, not a ring.
      float lit = smoothstep(0.1, 0.9, dv.y / max(db, 1e-4));
      trans = trans * (1.0 - 0.22 * rim) + uKeyC * rim * rim * 0.6 * lit;
    }
  }
  vec3 col = refl * F + trans * (1.0 - F);

  // Stress, cracks and heat, from the middle of the path across.
  vec3 mid = q + t1 * (L * 0.5);
  vec3 midL = isA ? mid : toB(mid);
  Ax am;
  if (isA) am = axisA(midL); else am = axisB(midL);
  // The section through the path's middle, square to the axis.
  // A short march from the axis through the middle finds the skin.
  vec3 axW = isA ? am.a : (uBMat * vec4(am.a, 1.0)).xyz;
  vec3 rv = mid - axW;
  float bM = length(rv);
  vec3 ru = bM > 1e-4 ? rv / bM : vec3(0.0, 1.0, 0.0);
  float rT = bM;
  for (int k = 0; k < 10; k++) {
    float d = -mapGlass(axW + ru * rT);
    if (d < 0.002) break;
    rT += d;
  }
  rT = max(rT, 1e-3);
  float beta = clamp(bM / rT, 0.0, 1.0);
  float frostA = 0.0, frontG = 0.0;
  vec3 frostC = vec3(0.0);
  if (isA && uCrack > 0.5) {
    // Cracks lead in the stretched core and lag in the squeezed skin.
    float sCore = am.s + 0.6 * (1.0 - beta * beta) * am.r / uLen;
    float sSkin = axisA(p).s;
    float leadC = (uFront - sCore) * uLen, leadS = (uFront - sSkin) * uLen;
    // The tree's cracks along this path through the glass.
    vec4 ck = crackField(q, pe, rd);
    // Frost spreads out from each crack, so its edge runs in fingers.
    // It lags the tips a little, so the bare cracks show first.
    frostA = clamp(max(0.75 * smoothstep(0.0, 0.3, leadC - 0.3 - 2.2 * ck.w), smoothstep(0.1, 0.5, leadS - 0.45 - 1.6 * ck.w)), 0.0, 1.0);
    // A crack blocks some light: clear glass shows it as a dark line.
    col *= 1.0 - 0.6 * min(ck.x, 1.0) * (1.0 - frostA);
    frontG = min(ck.y, 2.0) * 1.4 + min(ck.z, 1.5) * 0.35;
    // Shattered glass: irregular cells, each face a small mirror.
    vec4 c1 = cells(p * 11.0), c2 = cells(p * 29.0 + 3.0);
    vec3 rn = normalize((vec3(c1.z, c1.w, c2.z) * 2.0 - 1.0) * 1.3 + nb);
    vec3 rr = reflect(rd, rn);
    float g1 = pow(max(dot(rr, KEY), 0.0), 40.0);
    float g2 = pow(max(dot(rr, normalize(vec3(-0.8, 0.35, -0.55))), 0.0), 30.0) + pow(max(dot(rr, normalize(vec3(0.8, 0.35, -0.55))), 0.0), 30.0);
    // Cell walls are crack faces: they scatter light and read pale.
    float walls = smoothstep(0.05, 0.0, c1.y - c1.x) + 0.6 * smoothstep(0.04, 0.0, c2.y - c2.x);
    // The core holds the most cracks, so it reads densest and whitest.
    // Near the skin the powder thins, and the dark glass shows through.
    float core = 1.0 - beta * beta;
    float lum = (0.12 + 0.3 * max(nb.y, 0.0)) * (0.6 + 0.75 * core) * (0.75 + 0.5 * c2.z);
    frostC = vec3(0.8, 0.82, 0.86) * (uKeyC * lum + 0.035);
    frostC += vec3(0.85, 0.88, 0.95) * uKeyC * 0.1 * min(walls, 1.0);
    // The main cracks show through as faint sheets in the powder.
    frostC += vec3(0.9, 0.93, 1.0) * uKeyC * 0.12 * min(ck.x, 1.5);
    // Fine dust: many small facets, each a pin of light.
    vec4 c3 = cells(p * 70.0 + 9.0);
    vec3 r3 = reflect(rd, normalize((vec3(c3.z, c3.w, fract(c3.z * 7.3)) * 2.0 - 1.0) * 1.6 + nb));
    float pin = pow(max(dot(r3, KEY), 0.0), 80.0) * step(0.55, c3.w);
    frostC += uKeyC * (g1 * 3.0 + pin * 2.5) * (0.5 + 0.5 * (1.0 - core)) + uRimC * g2 * 2.0;
  }
  // Photoelastic stress: retardation across a tempered rod, in nm.
  float gam = sqrt(max(1.0 - beta * beta, 0.0));
  // Thin glass cools fastest, so the tail keeps extra stress.
  // A slow wobble along the drop keeps the rings from looking drawn.
  float wob = 1.0 + 0.14 * sin(am.s * 23.0 + 1.3) + 0.08 * sin(dot(midL, vec3(3.1, 4.7, 2.3)));
  float dlt = uStress * pow(rT, 0.62) * gam * (0.533 - 2.933 * beta * beta) * wob;
  // A blow sends a ring of extra stress through the glass.
  dlt += ring * 1300.0;
  float relax = (1.0 - frostA) * (1.0 - smoothstep(0.05, 0.6, uHeat));
  vec3 fr = fringe(abs(dlt) * relax);
  // Real fringes look more saturated than the plain sum.
  fr = max(mix(vec3(dot(fr, vec3(0.2126, 0.7152, 0.0722))), fr, 1.7), 0.0);
  vec3 pol = fr * 0.85 * (1.0 - 0.6 * F) * smoothstep(1.0, 0.9, beta) + refl * F * 0.25 + frostC * frostA * 0.8;
  col = mix(col, frostC, frostA);
  col = mix(col, pol, uPolar);
  col += vec3(0.75, 0.88, 1.25) * frontG * 1.3;
  // Hot glass glows from within; the thin tail cools first.
  if (isA && uHeat > 0.001) {
    float tl = pow(uHeat, 1.0 + 1.6 * (1.0 - min(am.r, 1.0)));
    col = col * (1.0 - 0.6 * tl) + hot(tl) * tl * tl * 8.0 * (0.4 + 0.6 * min(L, 2.0));
  }
  return col;
}

/* tools */
vec3 shadeTool(vec3 rd, vec3 p, float mat) {
  vec3 n = nAll(p);
  vec3 r = reflect(rd, n);
  float ci = clamp(dot(-rd, n), 0.0, 1.0);
  vec3 c;
  if (mat < 2.5 || (mat > 3.5 && mat < 4.5)) {
    // Polished steel: a cool mirror of the studio.
    float F = 0.6 + 0.4 * pow(1.0 - ci, 5.0);
    c = env(p, r) * F * vec3(0.9, 0.94, 1.0) + vec3(0.01) * (0.4 + 0.6 * n.y);
  } else {
    // Grips: a soft coloured rubber under the top box.
    float dif = max(dot(n, KEY), 0.0) * 0.8 + 0.15;
    float F = 0.04 + 0.96 * pow(1.0 - ci, 5.0);
    c = uGripC * (uKeyC * dif * 0.9 + 0.14) + env(p, r) * F * 0.4;
  }
  return c * (1.0 - 0.8 * uPolar);
}

/* floor */
// Slope of the water film: rings from blows and taps.
vec2 ripple(vec2 xz) {
  vec2 g = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    if (i >= uNRip) break;
    vec4 e = uRip[i];
    vec2 d = xz - e.xy;
    float r = length(d) + 1e-4;
    float x = r - e.z * 2.2;
    float env = exp(-x * x * 2.5) * exp(-e.z * 1.4) * e.w / (1.0 + r * 0.5);
    g += d / r * env * 0.09 * 9.0 * cos(9.0 * x);
  }
  return g;
}
// Dust rain: each cell takes one small ring at a random time.
vec2 rain(vec2 xz) {
  if (uRain.w <= 0.0) return vec2(0.0);
  vec2 o = xz - uRain.xy;
  float fall = exp(-dot(o, o) / (uRain.z * uRain.z));
  if (fall < 0.02) return vec2(0.0);
  vec2 g = vec2(0.0);
  vec2 cell = floor(xz * 3.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = cell + vec2(i, j);
    vec2 pos = (c + vec2(hash12(c), hash12(c + 17.3))) / 3.0;
    float age = uRainT - hash12(c + 3.7) * 1.6;
    if (age < 0.0 || age > 1.0) continue;
    vec2 d = xz - pos;
    float r = length(d) + 1e-4;
    float x = r - age * 0.5;
    g += d / r * exp(-x * x * 300.0) * (1.0 - age) * cos(x * 70.0);
  }
  return g * uRain.w * fall * 0.6;
}
// Key light on the floor: the lens shadow and its bright focus.
vec3 floorLight(vec3 p, out vec3 glow) {
  vec3 lit = vec3(1.0), caus = vec3(0.0);
  glow = vec3(0.0);
  for (int i = 0; i < 23; i++) {
    if (i + 1 >= uNA) break;
    vec3 a = uA[i].xyz, b = uA[i + 1].xyz;
    vec2 a2 = a.xz - KEY.xz * (a.y / KEY.y), b2 = b.xz - KEY.xz * (b.y / KEY.y);
    vec2 ab = b2 - a2;
    float h = clamp(dot(p.xz - a2, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    float r = mix(uA[i].w, uA[i + 1].w, h);
    float d = length(p.xz - a2 - ab * h);
    float u = d / r;
    float cracked = uCrack * step(mix(uAs[i], uAs[i + 1], h), uFront);
    if (u < 1.4) {
      float rim = 1.0 - 0.7 * smoothstep(0.35, 1.0, u) * smoothstep(1.4, 1.0, u) - cracked * 0.45 * step(u, 1.0);
      lit = min(lit, vec3(rim));
      vec3 uu = u * vec3(1.0, 1.08, 1.17);
      caus = max(caus, exp(-uu * uu * 12.0) * (1.6 + 3.5 * r) * (1.0 - cracked));
    }
    // Hot glass lights the wet floor round it.
    vec2 c = p.xz - a.xz - (b.xz - a.xz) * clamp(dot(p.xz - a.xz, b.xz - a.xz) / max(dot(b.xz - a.xz, b.xz - a.xz), 1e-6), 0.0, 1.0);
    float hgt = max(min(a.y, b.y) - r, 0.0);
    glow = max(glow, vec3(exp(-dot(c, c) / (r * r * 4.0 + 0.4)) * r * exp(-hgt * 0.9)));
  }
  for (int i = 0; i < 23; i++) {
    if (i + 1 >= uNB) break;
    vec3 a = (uBMat * vec4(uB[i].xyz, 1.0)).xyz, b = (uBMat * vec4(uB[i + 1].xyz, 1.0)).xyz;
    vec2 a2 = a.xz - KEY.xz * (a.y / KEY.y), b2 = b.xz - KEY.xz * (b.y / KEY.y);
    vec2 ab = b2 - a2;
    float h = clamp(dot(p.xz - a2, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    float r = mix(uB[i].w, uB[i + 1].w, h);
    float u = length(p.xz - a2 - ab * h) / r;
    if (u < 1.4) {
      lit = min(lit, vec3(1.0 - 0.7 * smoothstep(0.35, 1.0, u) * smoothstep(1.4, 1.0, u)));
      caus = max(caus, exp(-u * u * 12.0) * 1.8 * vec3(1.0));
    }
  }
  return lit + caus;
}
vec3 floorShade(vec3 ro, vec3 rd, vec3 p) {
  vec2 g = ripple(p.xz) + rain(p.xz);
  // Faint smudges keep the acrylic from a perfect mirror.
  g += (vec2(vnoise(vec3(p.xz * 2.3, 1.0)), vnoise(vec3(p.xz * 2.3, 7.0))) - 0.5) * 0.03;
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  float cs = clamp(dot(-rd, n), 0.0, 1.0);
  float F = 0.045 + 0.955 * pow(1.0 - cs, 5.0);
  vec3 r = reflect(rd, n);
  vec3 refl;
  vec3 h = trace(p + n * 0.003, r, uRefSteps);
  if (h.z > 0.0) {
    vec3 q = p + n * 0.003 + r * h.x;
    refl = h.y < 1.75 ? shadeGlass(r, q, h.y, true) : shadeTool(r, q, h.y);
    // The mirror image fades with height, as on real acrylic.
    refl = mix(sky(p, r), refl, exp(-h.x * 0.45));
  } else refl = sky(p, r);
  vec3 glow;
  vec3 kl = floorLight(p, glow);
  vec3 base = uFloorC * uKeyC * 0.09 * kl;
  // The top box leaves a soft pool of light on the floor.
  base *= 1.0 + 3.0 * exp(-dot((p.xz - vec2(-0.6, -1.0)) / vec2(4.5, 2.5), (p.xz - vec2(-0.6, -1.0)) / vec2(4.5, 2.5)));
  base += hot(uHeat) * uHeat * uHeat * glow * 1.2;
  // The impact flash lights the floor round the head.
  if (uHit.w >= 0.0 && uHit.w < 0.3) base += vec3(1.0, 0.95, 0.9) * exp(-uHit.w * 22.0) * 0.3 * exp(-dot(p.xz - uHit.xz, p.xz - uHit.xz) * 0.8);
  base *= 1.0 - 0.9 * uPolar;
  vec3 col = mix(base, refl, F);
  // Far back, the floor curves up into the wall with no seam.
  return mix(col, wall(ro, rd) * (1.0 - DARK * uPolar), smoothstep(-3.0, -9.0, p.z));
}

/* steam */
vec2 boxHit(vec3 ro, vec3 rd, vec3 lo, vec3 hi) {
  vec3 ir = 1.0 / rd;
  vec3 t0 = (lo - ro) * ir, t1 = (hi - ro) * ir;
  vec3 tn = min(t0, t1), tf = max(t0, t1);
  return vec2(max(max(tn.x, tn.y), tn.z), min(min(tf.x, tf.y), tf.z));
}
vec4 steam(vec3 ro, vec3 rd, float tMax) {
  vec2 tb = boxHit(ro, rd, vec3(-4.4, 0.0, -2.2), vec3(4.6, 6.5, 2.2));
  float t0 = max(tb.x, 0.0), t1 = min(tb.y, tMax);
  if (t1 <= t0) return vec4(0.0);
  vec4 acc = vec4(0.0);
  float dt = (t1 - t0) / 10.0;
  float j = hash12(gl_FragCoord.xy);
  vec3 head = uA[0].xyz;
  for (int i = 0; i < 10; i++) {
    vec3 x = ro + rd * (t0 + dt * (float(i) + j));
    // A plume rises over the whole drop, thickest over the head.
    // It thins as it climbs.
    vec2 ax = x.xz - vec2(clamp(x.x, -2.4, 3.3), 0.0);
    float wdt = 0.12 + 0.14 * x.y;
    float shape = exp(-dot(ax, ax) / wdt) * (0.3 + 0.7 * exp(-(x.x - head.x) * (x.x - head.x) * 0.35));
    float top = 0.7 + uSteamT * 1.7;
    shape *= smoothstep(0.0, 0.35, x.y) * smoothstep(top, top - 1.2, x.y) * exp(-x.y * 0.3);
    vec3 s = x * 2.1 - vec3(0.0, uSteamT * 2.4, 0.0);
    float nz = vnoise(s) * 0.6 + vnoise(s * 2.3 + 5.0) * 0.4;
    float dens = max(shape * (nz - 0.33), 0.0) * uSteam * 3.6;
    float a = 1.0 - exp(-dens * dt * 2.0);
    vec3 lc = uKeyC * (0.1 + 0.12 * smoothstep(0.0, 3.0, x.y)) + hot(uHeat) * uHeat * uHeat * 1.2 * exp(-x.y * 0.9);
    acc.rgb += (1.0 - acc.a) * a * lc;
    acc.a += (1.0 - acc.a) * a;
  }
  return acc * (1.0 - 0.7 * uPolar);
}

/* flashes */
// A short pop of light where steel meets glass.
vec3 pop(vec3 ro, vec3 rd, vec4 e) {
  if (e.w < 0.0 || e.w > 0.35) return vec3(0.0);
  vec3 v = e.xyz - ro;
  float t = dot(v, rd);
  float d = length(v - rd * t);
  return vec3(1.0, 0.96, 0.9) * exp(-e.w * 24.0) * (exp(-d * d * 500.0) * 7.0 + exp(-d * d * 14.0) * 0.22);
}

void main() {
  vec3 rd = normalize(uCamM * vec3((gl_FragCoord.xy - 0.5 * uRes) / uFocal, 1.0));
  vec3 ro = uCam;
  vec3 col;
  float dep = 1e4, glass = 0.0;
  vec3 h = trace(ro, rd, uSteps);
  if (h.z > 0.0) {
    vec3 p = ro + rd * h.x;
    dep = h.x;
    if (h.y < 1.75) {
      col = shadeGlass(rd, p, h.y, false);
      glass = 1.0;
      // The burst: the frosted head gives way to its cloud.
      if (h.y < 1.25 && uGone > 0.0) col = mix(col, env(ro, rd), uGone);
    } else col = shadeTool(rd, p, h.y);
  } else if (rd.y < 0.0) {
    vec3 p = ro + rd * (-ro.y / rd.y);
    col = p.z > -9.0 ? floorShade(ro, rd, p) : wall(ro, rd) * (1.0 - DARK * uPolar);
  } else col = wall(ro, rd) * (1.0 - DARK * uPolar);
  if (uSteam > 0.001) { vec4 s = steam(ro, rd, dep); col = col * (1.0 - s.a) + s.rgb; }
  col += pop(ro, rd, uHit) + pop(ro, rd, uFlash);
  oCol = vec4(col, 1.0);
  oDep = vec4(dep, glass, 0.0, 1.0);
}`;

/* ---------- fragments: instanced shards on closed-form paths ---------- */
const PART_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aP;
layout(location = 2) in vec4 aV;
layout(location = 3) in vec4 aR;
uniform vec3 uCam;
uniform mat3 uCamM;
uniform float uFocal;
uniform vec2 uRes;
uniform float uTau;
uniform float uClock;
uniform float uK;
uniform float uMirror;
out vec2 vQ;
out float vAlpha;
out vec3 vWorld;
out vec3 vN;
out float vSeed;
out float vPx;
out float vDist;
vec3 h3(float n) { return fract(sin(vec3(n, n + 1.7, n + 3.1)) * vec3(43758.5453, 22578.1459, 19642.349)); }
void main() {
  // aP holds the start and arc s; aV the velocity and size.
  // aR holds the seed, spin, release time and fall speed.
  float u = uTau - aR.z;
  if (u < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 p = aP.xyz + aV.xyz * (1.0 - exp(-uK * u)) / uK;
  // The real clock pulls the cloud down at each shard's top speed.
  float T = uClock;
  float fall = aR.w * (T - 0.35 * (1.0 - exp(-T / 0.35)));
  float floorY = aV.w * 0.35;
  float y = p.y - fall;
  float landed = step(y, floorY);
  p.y = max(y, floorY);
  vec3 n0 = normalize(h3(aR.x * 91.7) * 2.0 - 1.0);
  vec3 ax = normalize(h3(aR.x * 53.1 + 7.0) * 2.0 - 1.0);
  float ang = aR.y * u;
  vec3 n = n0 * cos(ang) + cross(ax, n0) * sin(ang) + ax * dot(ax, n0) * (1.0 - cos(ang));
  // A landed shard lies almost flat.
  n = mix(n, normalize(vec3(n0.x * 0.35, 1.0, n0.z * 0.35)), landed);
  if (uMirror > 0.5) { p.y = -p.y; n.y = -n.y; }
  vec3 v = p - uCam;
  vec3 c = transpose(uCamM) * v;
  if (c.z < 0.1) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float px = aV.w * uFocal / c.z;
  float sz = max(px, 1.5);
  vAlpha = min(1.0, (px / 1.5) * (px / 1.5));
  vec2 s = c.xy / c.z * uFocal + aCorner * sz * 0.5;
  gl_Position = vec4(s / (0.5 * uRes), 0.0, 1.0);
  vQ = aCorner;
  vWorld = p;
  vN = n;
  vSeed = aR.x;
  vPx = sz;
  vDist = length(v);
}`;
const PART_FS = `#version 300 es
precision highp float;
in vec2 vQ;
in float vAlpha;
in vec3 vWorld;
in vec3 vN;
in float vSeed;
in float vPx;
in float vDist;
uniform sampler2D uDepth;
uniform vec2 uRes;
uniform vec3 uCam;
uniform float uMirror;
uniform float uPolar;
uniform vec3 uKeyC;
uniform vec3 uRimC;
out vec4 o;
${COMMON}
void main() {
  // A shard: five uneven edges cut a chip out of the quad.
  float a0 = vSeed * 6.2831;
  float d = -1.0;
  for (int k = 0; k < 5; k++) {
    float a = a0 + float(k) * 1.2566 + (hash12(vec2(vSeed * 97.0, float(k))) - 0.5) * 0.8;
    float r = 0.38 + 0.22 * hash12(vec2(vSeed * 31.0, float(k) + 5.0));
    d = max(d, dot(vQ, vec2(cos(a), sin(a))) - r);
  }
  float aa = 2.0 / vPx;
  float cov = vPx < 3.0 ? smoothstep(1.0, 0.25, length(vQ)) : smoothstep(aa, -aa, d);
  if (cov <= 0.0) discard;
  // A tool hides a shard; glass dims it.
  vec2 dp = texture(uDepth, gl_FragCoord.xy / uRes).rg;
  float vis = 1.0;
  if (vDist > dp.r + 0.05) { if (dp.g > 0.5) vis = 0.35; else discard; }
  vec3 V = normalize(vWorld - uCam);
  vec3 n = normalize(vN);
  if (dot(n, V) > 0.0) n = -n;
  vec3 r = reflect(V, n);
  float g1 = pow(max(dot(r, KEY), 0.0), 36.0);
  float g2 = pow(max(dot(r, normalize(vec3(-0.8, 0.35, -0.55))), 0.0), 50.0) + pow(max(dot(r, normalize(vec3(0.8, 0.35, -0.55))), 0.0), 50.0);
  // Crushed glass is the powder's white, lit from above.
  vec3 base = vec3(0.82, 0.85, 0.9) * (uKeyC * (0.05 + 0.16 * abs(n.y)) + 0.012);
  // A few chips split the light into a faint rainbow.
  float hue = fract(vSeed * 7.3 + dot(n, vec3(1.1, 1.7, 0.6)));
  vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (hue + vec3(0.0, 0.33, 0.67)));
  vec3 tint = mix(vec3(1.0), rainbow, step(0.93, fract(vSeed * 13.7)) * 0.4);
  vec3 col = base + (uKeyC * g1 * 4.5 + uRimC * g2 * 3.0) * tint;
  // Polarised: each glint takes a fringe colour.
  vec3 pc = base * 0.5 + fringe(250.0 + 1500.0 * fract(vSeed * 31.7)) * (g1 * 6.0 + g2 * 4.0 + 0.08);
  col = mix(col, pc, uPolar);
  col *= cov * vAlpha * vis * (uMirror > 0.5 ? 0.3 : 1.0);
  o = vec4(col, 0.0);
}`;

/* ---------- post ---------- */
const COMP_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uHdr;
uniform sampler2D uBloom;
uniform vec2 uRes;
uniform float uBloomK;
uniform float uExposure;
uniform float uSlow;
out vec4 o;
${GRADE}
${OUTPUT}
void main() {
  vec3 c = texture(uHdr, vUv).rgb + texture(uBloom, vUv).rgb * uBloomK;
  // Slow motion cools the light and closes the frame in.
  c *= mix(vec3(1.0), vec3(0.88, 0.96, 1.1), uSlow);
  c = gdGrade(c, vUv, uRes.x / uRes.y, gl_FragCoord.xy, vec3(0.0012, 0.001, 0.0025), 0.5 + 0.3 * uSlow, 0.45 - 0.1 * uSlow, 0.03);
  o = vec4(ouFilm(c, uExposure, gl_FragCoord.xy), 1.0);
}`;

const sceneP = program(SCENE_FS), partP = program(PART_FS, PART_VS), compP = program(COMP_FS);
const bloom = bloomChain(gl, { max: 5 });

/* ---------- colours ---------- */
// OKLCH tokens, turned into linear light for the shaders.
const C = {
  key: linFit(0.97, 0.015, 85),
  rim: linFit(0.94, 0.03, 250),
  back0: linFit(0.26, 0.012, 255),
  back1: linFit(0.07, 0.006, 255),
  grip: linFit(0.68, 0.19, 42),
  floor: linFit(0.35, 0.01, 270),
};

/* ---------- vectors ---------- */
const add = (a: Vec3Like, b: Vec3Like): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3Like, b: Vec3Like): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: Vec3Like, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec3Like, b: Vec3Like) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3Like, b: Vec3Like): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: Vec3Like) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: Vec3Like): Vec3 => mul(a, 1 / (len(a) || 1));
const lerp = <T extends number[]>(a: T, b: T, t: number): T => a.map((v, i) => v + (b[i] - v) * t) as T;
// Turns v about the unit axis k by angle a.
const rot = (v: Vec3Like, k: Vec3Like, a: number): Vec3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
};
// World to local for axes x, y, z at origin t.
// The result is a column-major mat4.
function invFrame(x: Vec3, y: Vec3, z: Vec3, t: Vec3) {
  const m = new Float32Array(16), A = [x, y, z];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) m[j * 4 + i] = A[i][j];
    m[12 + i] = -dot(A[i], t);
  }
  m[15] = 1;
  return m;
}
const IDENT = invFrame([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]);
// Local to world for the same frame.
const frameMat = (x: Vec3, y: Vec3, z: Vec3, t: Vec3) => new Float32Array([...x, 0, ...y, 0, ...z, 0, ...t, 1]);

/* ---------- the drop ---------- */
// The drop's control points, from the head to the tail tip.
// Each holds a centre and a radius, in head radii.
// A real drop is a long teardrop, three times longer than wide.
// It lies on its belly; the thread tail rises and curls back.
const CTRL: Vec4[] = [
  [-2.4, 0.7, 0.0, 0.7],
  [-1.9, 0.68, 0.02, 0.66],
  [-1.35, 0.62, 0.03, 0.54],
  [-0.8, 0.53, 0.04, 0.39],
  [-0.25, 0.43, 0.05, 0.25],
  [0.35, 0.34, 0.05, 0.14],
  [1.0, 0.27, 0.04, 0.075],
  [1.7, 0.24, 0.02, 0.045],
  [2.4, 0.3, -0.02, 0.03],
  [3.0, 0.55, -0.08, 0.024],
  [3.4, 0.95, -0.15, 0.019],
  [3.55, 1.4, -0.22, 0.015],
];
// A smooth curve through them; the radius tapers on a log scale.
// Each pair of points makes one round cone.
// The first cone is the teardrop head.
const REST: Vec4[] = (() => {
  const P: Vec4[] = CTRL.map(c => [c[0], c[1], c[2], Math.log(c[3])]);
  const at = (i: number, t: number): Vec4 => {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const t2 = t * t, t3 = t2 * t;
    return p1.map((_, k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)) as Vec4;
  };
  const out: Vec4[] = [CTRL[0], CTRL[1]];
  for (let i = 1; i < P.length - 1; i++) {
    // The dense head spans need no extra points; the curl needs most.
    const n = i >= P.length - 3 ? 3 : 2;
    for (let j = 1; j <= n; j++) { const q = at(i, j / n); out.push([q[0], q[1], q[2], Math.exp(q[3])]); }
  }
  // No section may sink into the floor; the head's lumps need room.
  return out.map(p => [p[0], Math.max(p[1], p[3] + 0.015), p[2], p[3]]);
})();
const SEG = REST.slice(1).map((p, i) => len(sub(p, REST[i])));
// The drop's arc length, from the head's back to the tip.
const LEN = REST[0][3] + SEG.reduce((a, b) => a + b, 0);
// Arc s per point: 1 at the head, 0 at the tip.
const S: number[] = [];
{ let c = REST[0][3]; S.push(1 - c / LEN); SEG.forEach(l => { c += l; S.push(1 - c / LEN); }); }
// The tail ends where the radius drops under 0.24.
const S_NECK = (() => {
  for (let i = 0; i + 1 < REST.length; i++) {
    const a = REST[i][3], b = REST[i + 1][3];
    if (a >= 0.24 && b < 0.24) return S[i] + (S[i + 1] - S[i]) * ((a - 0.24) / (a - b));
  }
  return 0.6;
})();
const HEAD_TOP: Vec3 = [REST[0][0], REST[0][1] + REST[0][3], REST[0][2]];
const HEAD_FOOT: Vec3 = [REST[0][0], 0, REST[0][2]];

// The chain's part with s above c: head to cut.
function headSide(pts: Vec4[], ss: number[], c: number) {
  const out: Vec4[] = [], os: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    if (ss[i] > c) { out.push(pts[i]); os.push(ss[i]); continue; }
    if (i > 0) {
      const h = (ss[i - 1] - c) / (ss[i - 1] - ss[i]);
      if (h > 0.03) { out.push(lerp(pts[i - 1], pts[i], h)); os.push(c); }
    }
    break;
  }
  return { pts: out, ss: os };
}
// The chain's part with s below c: cut to tip.
function tipSide(pts: Vec4[], ss: number[], c: number) {
  const out: Vec4[] = [], os: number[] = [];
  for (let i = 1; i < pts.length; i++) {
    if (ss[i] >= c) continue;
    if (!out.length) {
      const h = (ss[i - 1] - c) / (ss[i - 1] - ss[i]);
      if (h < 0.97) { out.push(lerp(pts[i - 1], pts[i], h)); os.push(c); }
    }
    out.push(pts[i]); os.push(ss[i]);
  }
  return { pts: out, ss: os };
}
// The same round cone distance as the shader, for picking and sampling.
function sdRC(p: Vec3Like, a: Vec4, b: Vec4) {
  const ba = sub(b, a), l2 = dot(ba, ba), rr = a[3] - b[3], a2 = l2 - rr * rr, il2 = 1 / l2;
  const pa = sub(p, a), y = dot(pa, ba), z = y - l2;
  const xv = sub(mul(pa, l2), mul(ba, y)), x2 = dot(xv, xv), y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - b[3];
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - a[3];
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - a[3];
}
function sdChain(p: Vec3Like, pts: Vec4[]) {
  let d = 1e9;
  for (let i = 0; i + 1 < pts.length; i++) d = Math.min(d, sdRC(p, pts[i], pts[i + 1]));
  return d;
}
// A chain's nearest axis point: arc s, radius, point and tangent.
function axisOf(p: Vec3Like, pts: Vec4[], ss: number[]) {
  let best = 1e9, o: AxisHit | null = null;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], ba = sub(pts[i + 1], a), l = len(ba);
    const hu = dot(sub(p, a), ba) / (l * l), h = clamp(hu);
    const c = add(a, mul(ba, h)), r = a[3] + (pts[i + 1][3] - a[3]) * h;
    const d = len(sub(p, c)) - r;
    if (d < best) {
      best = d;
      let s = ss[i] + (ss[i + 1] - ss[i]) * h;
      if (i === 0 && hu < 0) s = Math.min(1, ss[0] - hu * l / LEN);
      o = { s, r, a: c, t: mul(ba, 1 / l) };
    }
  }
  return o;
}
// A chain's bounding sphere: centre and radius.
function bound(pts: Vec4[]): Vec4 {
  if (pts.length < 2) return [0, 0, 0, 0];
  const lo: Vec3 = [1e9, 1e9, 1e9], hi: Vec3 = [-1e9, -1e9, -1e9];
  for (const p of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - p[3]); hi[k] = Math.max(hi[k], p[k] + p[3]); }
  const c = lerp(lo, hi, 0.5);
  let r = 0;
  for (const p of pts) r = Math.max(r, len(sub(p, c)) + p[3]);
  return [...c, r + 0.02];
}

/* ---------- state ---------- */
// States: whole (at rest), snip (jaws close), burst, forming (a new drop).
let state: State = 'whole';
let wall = 0;
const ham: { on: boolean; t: number; from: number; lift: number; hits: number; rm?: boolean } = { on: false, t: 0, from: 0.95, lift: 1.4, hits: 0 };
let jolt = { t0: -9, k: 0 };
let hit: { p: Vec3; t0: number } = { p: HEAD_TOP, t0: -9 };
let flash: { p: Vec3; t0: number } = { p: [0, 0, 0], t0: -9 };
let snipT = 0, cut: Cut | null = null;
// The burst runs on show time tau, in seconds of slow motion.
let tau = 0, playing = false, scrubbing = false, sched: Sched | null = null;
let formT = 0;
let polar = 0;
// The wall time of the snip, for the slow-motion grade.
let slowAt = -9;
const ripples: Ripple[] = [];

/* ---------- burst schedule ---------- */
// The front crosses the whole drop in FRONT_T seconds of show time.
const FRONT_T = 1.9, LAG = 0.45, GONE = 0.22, HOLD = 2.5, RAMP = 1.2, FALL = 2.8, PRE = 0.3;
// The drop holds fully white for a beat before the head bursts.
const WHITE = 0.8;
const K_DRAG = 1.8;
function schedule(sCut: number): Sched {
  const burst = timeAt(1, sCut) + WHITE, ramp = burst + HOLD;
  return { burst, ramp, end: ramp + RAMP * 0.5 + FALL, dust: ramp + 0.45 };
}
// The real clock under the slow motion: still, then up to speed.
function clock(t: number) {
  if (!sched || t <= sched.ramp) return 0;
  const u = t - sched.ramp;
  return u < RAMP ? u * u / (2 * RAMP) : RAMP / 2 + (u - RAMP);
}
// The crack races up the thin tail, then slows as the glass thickens.
const TAIL_K = 2.2;
// Show time for the front to reach arc s from a cut at c.
function timeAt(s: number, c: number) {
  const n = Math.max(S_NECK, c);
  return (Math.max(0, Math.min(s, n) - c) / TAIL_K + Math.max(0, s - n)) * FRONT_T;
}
function frontAt(t: number) {
  const c = cut!.s, n = Math.max(S_NECK, c), u = Math.max(0, t) / FRONT_T, tail = (n - c) / TAIL_K;
  return u < tail ? c + u * TAIL_K : n + (u - tail);
}

/* ---------- crack tree ---------- */
// One crack runs up the stretched core of the tail.
// As the glass thickens it forks again and again.
// In the head the forks fan out to the skin.
const CRK_MAX = 768;
const crkData = new Float32Array(CRK_MAX * 8);
let crkN = 0;
const crkTex = gl.createTexture()!;
gl.bindTexture(gl.TEXTURE_2D, crkTex);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, CRK_MAX * 2, 1, 0, gl.RGBA, gl.FLOAT, null);
// The axis at arc s: point, tangent toward the head, and radius.
// Past the head's centre the radius closes as on a sphere.
function axisAtS(s: number) {
  if (s >= S[0]) {
    const t = norm(sub(REST[0], REST[1])), x = (s - S[0]) * LEN, r0 = REST[0][3];
    return { p: add(REST[0].slice(0, 3), mul(t, x)), t, r: Math.sqrt(Math.max(r0 * r0 - x * x, 0)) };
  }
  for (let i = 0; i + 1 < REST.length; i++) {
    if (S[i] >= s && S[i + 1] <= s) {
      const h = (S[i] - s) / (S[i] - S[i + 1]);
      const q = lerp(REST[i], REST[i + 1], h);
      return { p: q.slice(0, 3), t: norm(sub(REST[i], REST[i + 1])), r: q[3] };
    }
  }
  const e = REST[REST.length - 1];
  return { p: e.slice(0, 3), t: norm(sub(REST[REST.length - 2], e)), r: e[3] };
}
// A point at arc s, rho radii off the axis, at angle th round it.
function crackPt(s: number, rho: number, th: number) {
  const a = axisAtS(s);
  const side = norm(cross(a.t, [0, 1, 0])), up = cross(side, a.t);
  return add(a.p, mul(add(mul(side, Math.cos(th)), mul(up, Math.sin(th))), rho * a.r));
}
// All live cracks move in step, so they share one cross-section.
// Their number follows that section's area: few in the tail, many in the head.
// A fork aims into the widest empty angle; each crack keeps its own depth.
// Cracks push apart; when two meet, one stops, as real cracks arrest.
// No crack stops at the skin: they all run on to the head's front.
function growCracks(sCut: number) {
  const segs: number[][] = [];
  const R_MAX = Math.max(...REST.map(p => p[3]));
  type Tip = { rho: number; th: number; aim: number };
  const angGap = (th: number, others: Tip[]) => {
    let g = Math.PI;
    for (const o of others) { const d = Math.abs(((th - o.th) % 6.283 + 9.42) % 6.283 - 3.14); g = Math.min(g, d); }
    return g;
  };
  let s = sCut;
  let live: Tip[] = [{ rho: 0.05, th: rnd() * 6.283, aim: 0.1 }];
  while (live.length && s < 1 && segs.length < CRK_MAX - live.length) {
    const a = axisAtS(s);
    const step = Math.min(0.22, Math.max(0.08, 0.5 * a.r));
    const s2 = Math.min(1, s + step / LEN);
    // Fork until the count matches the section's area.
    const want = Math.round(1 + 23 * (a.r / R_MAX) ** 2);
    if (a.r > 0.05) {
      for (let k = 0; k < 3 && live.length < want; k++) {
        // The crack with the most room round it forks.
        let best = live[0], room = -1;
        for (const c of live) { const g = angGap(c.th, live.filter(o => o !== c)); if (g > room) { room = g; best = c; } }
        const half = Math.max(0.35, Math.min(room, 1.6)) * 0.5;
        live.push({ rho: best.rho, th: best.th + half, aim: 0.2 + 0.72 * rnd() });
        best.th -= half * 0.4;
      }
    }
    const next: Tip[] = [];
    for (const c of live) {
      // Each crack drifts toward its own depth and wanders a little.
      const rho = clamp(c.rho + (c.aim - c.rho) * Math.min(1, step * 2.5) + (rnd() - 0.5) * 0.1, 0, 0.92);
      const th = c.th + (rnd() - 0.5) * 0.35;
      segs.push([...crackPt(s, c.rho, c.th), s, ...crackPt(s2, rho, th), s2]);
      next.push({ rho, th, aim: c.aim });
    }
    // Neighbours in the section push apart; a crack that meets another stops.
    const b = axisAtS(s2), xy = (c: Tip) => [c.rho * Math.cos(c.th) * b.r, c.rho * Math.sin(c.th) * b.r];
    const keep: Tip[] = [];
    for (const c of next) {
      const p = xy(c);
      let hit = false;
      for (const o of keep) {
        const q = xy(o), d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (d < 0.025 + 0.06 * b.r) { hit = true; break; }
        if (d < 0.35 * b.r) c.th += Math.sign(((c.th - o.th) % 6.283 + 9.42) % 6.283 - 3.14 || 1) * 0.12;
      }
      if (!hit) keep.push(c);
    }
    live = keep;
    s = s2;
  }
  segs.sort((x, y) => x[3] - y[3]);
  crkN = Math.min(CRK_MAX, segs.length);
  for (let i = 0; i < crkN; i++) crkData.set(segs[i], i * 8);
  gl.bindTexture(gl.TEXTURE_2D, crkTex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, crkN * 2, 1, gl.RGBA, gl.FLOAT, crkData.subarray(0, crkN * 8));
}

/* ---------- dust ---------- */
// Shards start inside the drop; the stored stress sets their speed.
const DUST = [5000, 9000, 14000];
const PART_MAX = DUST[2];
const partData = new Float32Array(PART_MAX * 12);
let partN = 0;
const partBuf = gl.createBuffer()!;
gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
gl.bufferData(gl.ARRAY_BUFFER, partData.byteLength, gl.DYNAMIC_DRAW);
const cornerBuf = gl.createBuffer()!;
gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
const partVao = gl.createVertexArray()!;
gl.bindVertexArray(partVao);
gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
for (let i = 0; i < 3; i++) {
  gl.enableVertexAttribArray(1 + i);
  gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16);
  gl.vertexAttribDivisor(1 + i, 1);
}
gl.bindVertexArray(null);

// The shader's hash33, in float32 steps, so the cells match the frost.
const fr = Math.fround, fract = (v: number) => v - Math.floor(v);
function hash33(x: number, y: number, z: number): Vec3 {
  let p = [fr(fract(fr(x * 0.1031))), fr(fract(fr(y * 0.103))), fr(fract(fr(z * 0.0973)))];
  const d = fr(p[0] * fr(p[1] + 33.33) + p[1] * fr(p[0] + 33.33) + p[2] * fr(p[2] + 33.33));
  p = p.map(v => fr(v + d));
  return [fract(fr(fr(p[0] + p[1]) * p[2])), fract(fr(fr(p[0] + p[0]) * p[1])), fract(fr(fr(p[1] + p[0]) * p[0]))];
}
// The frost's large cells: 11 per unit, as in the shader.
const CELL = 11;
function makeDust(sCut: number, n: number) {
  const { pts, ss } = headSide(REST, S, sCut);
  const head = REST[0];
  let k = 0;
  // A shard starts at p; the stored stress sets its speed and its moment.
  const launch = (p: Vec3Like, size: number) => {
    const ax = axisOf(p, pts, ss);
    if (!ax || ax.s < sCut || k >= PART_MAX) return;
    let out = sub(p, ax.a);
    out = len(out) > 1e-4 ? norm(out) : norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]);
    const jit = norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]);
    const isHead = ax.s > S_NECK;
    let v;
    if (isHead) {
      const dir = norm(add(add(norm(sub(p, head)), mul(out, 0.5)), mul(jit, 0.6)));
      v = mul(dir, 0.5 + 1.3 * rnd() * rnd());
    } else v = mul(norm(add(out, mul(jit, 0.5))), (0.15 + 0.5 * rnd()) * (0.6 + 2 * ax.r));
    v[1] += 0.35 * rnd();
    // Tail shards crumble behind the front; the head goes at once.
    const release = isHead ? sched!.burst + 0.08 * rnd() : Math.min(sched!.burst, timeAt(ax.s, sCut) + LAG + 0.12 * rnd());
    partData.set([p[0], p[1], p[2], ax.s, v[0], v[1], v[2], size, rnd(), (rnd() - 0.5) * 10, release, 1.6 + 16 * size + 0.3 * rnd()], k * 12);
    k++;
  };
  // Each frost cell inside the glass becomes one shard, where the eye saw it.
  // The scan covers the glass's own box, not its bounding sphere.
  const lo = [0, 1, 2].map(j => Math.floor(Math.min(...pts.map(q => q[j] - q[3])) * CELL));
  const hi = [0, 1, 2].map(j => Math.ceil(Math.max(...pts.map(q => q[j] + q[3])) * CELL));
  for (let x = lo[0]; x <= hi[0]; x++) for (let y = Math.max(lo[1], -1); y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
    const h = hash33(x, y, z);
    const c: Vec3 = [(x + h[0]) / CELL, (y + h[1]) / CELL, (z + h[2]) / CELL];
    if (c[1] < 0.01 || sdChain(c, pts) > -0.01) continue;
    launch(c, 0.026 + 0.022 * h[2]);
  }
  // The rest is fine dust; thin parts get more than their volume.
  const w: number[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const l = len(sub(pts[i + 1], pts[i])), r = (pts[i][3] + pts[i + 1][3]) / 2;
    w.push(l * Math.pow(r, 1.35) + (i === 0 ? 1.2 : 0));
  }
  const wSum = w.reduce((a, b) => a + b, 0);
  for (let tries = 0; k < n && tries < n * 30; tries++) {
    let x = rnd() * wSum, i = 0;
    while (i < w.length - 1 && x > w[i]) { x -= w[i]; i++; }
    const a = pts[i], b = pts[i + 1];
    const p = [0, 1, 2].map(j => {
      const lo = Math.min(a[j] - a[3], b[j] - b[3]), hi = Math.max(a[j] + a[3], b[j] + b[3]);
      return lo + rnd() * (hi - lo);
    });
    if (sdRC(p, a, b) > 0) continue;
    launch(p, (0.006 + 0.016 * rnd() * rnd()) * (0.55 + 0.45 * Math.sqrt(Math.min(axisOf(p, pts, ss)!.r, 1))));
  }
  partN = k;
  gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, partData.subarray(0, k * 12));
}

/* ---------- poses ---------- */
const UA = new Float32Array(96), UAS = new Float32Array(24), UB = new Float32Array(96), UBS = new Float32Array(24);
const RIP = new Float32Array(32);
let nA = 0, nB = 0, bndA: Vec4 = [0, 0, 0, 0], bndB: Vec4 = [0, 0, 0, 0], bInv = IDENT, bMat = IDENT;
let hamInv = IDENT, hamBnd: Vec4 = [0, 0, 0, 0], cutInv = IDENT, cutBnd: Vec4 = [0, 0, 0, 0], cutOpen = 0.5;
let crack = 0, front = -1, gone = 0, heat = 0, steamK = 0, steamT = 0, rainK = 0, rainT = 0;
let tipPose: TipPose | null = null;

function loadA(pts: Vec4[], ss: number[]) {
  nA = Math.min(24, pts.length);
  for (let i = 0; i < nA; i++) { UA.set(pts[i], i * 4); UAS[i] = ss[i]; }
  bndA = nA >= 2 ? bound(pts) : [0, 0, 0, 0];
  if (nA < 2) nA = 0;
}
// The hammer swings about a wrist off the stage.
// lift raises its head.
// The handle rises away from the camera.
// The face meets the glass square on.
const HX0 = norm([1, 0.5, -0.45]), HY0 = norm(sub([0, 1, 0], mul(HX0, HX0[1]))), HZ0 = cross(HX0, HY0);
const HIT_AT = add(REST[0].slice(0, 3), mul(HY0, REST[0][3]));
const HC0 = add(HIT_AT, mul(HY0, 0.95));
const WRIST = add(HC0, mul(HX0, 7.6));
function hammerPose(lift: number, dy = 0) {
  const x = rot(HX0, HZ0, -lift), y = rot(HY0, HZ0, -lift);
  const c = add(add(WRIST, rot(sub(HC0, WRIST), HZ0, -lift)), [0, dy, 0]);
  hamInv = invFrame(x, y, HZ0, c);
  hamBnd = [...add(c, mul(x, 3.5)), 4.6];
}
// The pliers sit at the cut, their jaws open by angle a.
// away slides them off to the upper right.
function cutterPose(a: number, away: number) {
  // They come down from the upper right at 55 degrees.
  const t = cut!.t, up = norm(sub([0, 1, 0], mul(t, t[1])));
  const x = norm(add(mul(t, Math.cos(0.95)), mul(up, Math.sin(0.95))));
  const y = norm(sub(mul(up, Math.cos(0.95)), mul(t, Math.sin(0.95))));
  const z = cross(x, y);
  const o = add(cut!.p, mul(add(mul(x, 0.55), mul(y, 0.85)), away));
  cutInv = invFrame(x, y, z, o);
  cutBnd = [...add(o, add(mul(x, 1.33), mul(y, 0.98))), 2.6];
  cutOpen = a;
}

function pose() {
  // The drop at rest, with a small jump after a blow.
  const age = wall - jolt.t0;
  const dy = age < 0.6 ? -0.02 * jolt.k * Math.exp(-age / 0.09) * Math.cos(age * 50) : 0;
  nB = 0; bndB = [0, 0, 0, 0]; crack = 0; front = -1; gone = 0; heat = 0; steamK = 0; rainK = 0;
  hamBnd = [0, 0, 0, 0]; cutBnd = [0, 0, 0, 0];
  if (state === 'whole' || state === 'snip') {
    loadA(REST.map(p => [p[0], p[1] + dy, p[2], p[3]]), S);
  }
  if (ham.on) hammerPose(ham.lift, dy);
  if (state === 'snip') {
    const t = snipT;
    cutterPose(t < 0.17 ? 0.42 : 0.42 * (1 - smooth((t - 0.17) / (PRE - 0.17))), 3.5 * (1 - smooth(t / 0.17)));
  }
  if (state === 'burst') {
    crack = 1;
    front = frontAt(tau);
    const rel = Math.min(S_NECK, frontAt(tau - LAG));
    gone = clamp((tau - sched!.burst) / GONE);
    if (gone < 1) { const a = headSide(REST, S, Math.max(cut!.s, rel)); loadA(a.pts, a.ss); } else nA = 0;
    // The tip falls on the real clock and tips as it lands.
    const T = clock(tau);
    const fallD = Math.min(0.5 * 7 * T * T, tipPose!.low);
    const tilt = -0.25 * (fallD / Math.max(tipPose!.low, 1e-3));
    const rx = rot([1, 0, 0], [0, 0, 1], tilt), ry = rot([0, 1, 0], [0, 0, 1], tilt), rz: Vec3 = [0, 0, 1];
    const c = tipPose!.c;
    const tr = sub(add(c, [0, -fallD, 0]), add(add(mul(rx, c[0]), mul(ry, c[1])), mul(rz, c[2])));
    bInv = invFrame(rx, ry, rz, tr);
    bMat = frameMat(rx, ry, rz, tr);
    nB = Math.min(24, tipPose!.pts.length);
    for (let i = 0; i < nB; i++) { UB.set(tipPose!.pts[i], i * 4); UBS[i] = tipPose!.ss[i]; }
    const bc = add(add(add(mul(rx, tipPose!.bnd[0]), mul(ry, tipPose!.bnd[1])), mul(rz, tipPose!.bnd[2])), tr);
    bndB = [...bc, tipPose!.bnd[3]];
    // The jaws hold still through the slow motion, then let go.
    const g = smooth((tau - sched!.ramp - 0.2) / 0.9);
    if (g < 1) cutterPose(0.42 * smooth(g * 3), 4 * g * g);
    // Landing dust spreads rings over the floor.
    rainT = tau - sched!.dust;
    rainK = rainT > 0 ? smooth(rainT / 0.4) * (1 - smooth((rainT - 1.4) / 1.6)) : 0;
  }
  if (state === 'forming') formPose(formT, dy);
}

/* ---------- forming: a glowing gob drips and quenches ---------- */
const LAND = 0.72, FORM_END = LAND + 3.2;
const easeBack = (x: number) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
function formPose(t: number, dy: number) {
  const H = REST[0];
  const y0 = 11;
  const fallY = t < LAND ? y0 - (y0 - H[1]) * (t / LAND) ** 2 : H[1];
  // The head dips as it lands, then rises back.
  const dip = t > LAND && t < LAND + 0.2 ? -0.07 * Math.sin(Math.PI * (t - LAND) / 0.2) : 0;
  const b = t < LAND ? 0 : easeBack(clamp((t - LAND) / 0.55));
  const pts: Vec4[] = [];
  let cum = 0;
  for (let i = 0; i < REST.length; i++) {
    if (i > 0) cum += SEG[i - 1];
    // While it falls, the tail is a thread that trails straight up.
    const hang: Vec3 = [H[0] + 0.05 * Math.sin(i * 1.3 + t * 7) * i * 0.2, fallY + cum, H[2]];
    const rest: Vec3 = [REST[i][0], REST[i][1] + dip * (1 - i / REST.length), REST[i][2]];
    pts.push([...lerp(hang, rest, b), REST[i][3]]);
  }
  const ss = [...S];
  // The thread up to the rod snaps as the gob lands.
  const thin = 0.026 * (1 - smooth((t - LAND) / 0.18));
  if (thin > 0.003) {
    // The chain holds 24 points; the thread takes the last one's place.
    if (pts.length >= 24) { pts.pop(); ss.pop(); }
    const tip = pts[pts.length - 1];
    pts.push([tip[0], tip[1] + 14, tip[2], thin]);
    ss.push(-0.2);
  }
  if (reduced()) { loadA(REST, S); } else loadA(pts.map((p, i) => [p[0], p[1] + dy, p[2], p[3]]), ss);
  heat = t < LAND ? 1 : Math.exp(-(t - LAND) / 0.95) * (1 - smooth((t - FORM_END + 0.5) / 0.5));
  steamT = Math.max(0, t - LAND);
  steamK = reduced() || t < LAND ? 0 : smooth(steamT / 0.15) * Math.exp(-steamT / 1.5);
}

/* ---------- camera ---------- */
const FOV = 24 * Math.PI / 180;
const cam: { p: Vec3; r: Vec3; u: Vec3; f: Vec3; focal: number; focalCss: number } = { p: [0, 0, 12], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, -1], focal: 1, focalCss: 1 };
let size = { w: 1, h: 1, dpr: 1 };
// The framing box: the drop, hammer room above, the mirror below.
// Short stages keep less room, so the drop stays large.
const BOX: Vec3[] = [];
for (const x of [-3.25, 3.75]) for (const y of [0, 2.15]) for (const z of [-0.3, 0.3]) BOX.push([x, y, z]);
const frameBox = (h: number): Vec3[] => (h < 520 ? [...BOX, [-2.1, 2.6, 0], [-2.1, -0.45, 0.3]] : [...BOX, [-2.1, 3.5, 0], [-2.1, -1.0, 0.3], [0.5, -0.5, 0.3]]);
function setCam(dist: number, pitch: number, yaw: number, tgt: Vec3) {
  const back: Vec3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  cam.p = add(tgt, mul(back, dist));
  cam.f = mul(back, -1);
  cam.r = norm(cross(cam.f, [0, 1, 0]));
  cam.u = cross(cam.r, cam.f);
}
// A world point in CSS pixels from the stage's top left.
function project(p: Vec3Like): Vec3 {
  const v = sub(p, cam.p), z = dot(v, cam.f);
  return [size.w / 2 + dot(v, cam.r) / z * cam.focalCss, size.h / 2 - dot(v, cam.u) / z * cam.focalCss, z];
}
function frameCamera() {
  const { w, h } = size, asp = w / h;
  cam.focalCss = (h / 2) / Math.tan(FOV / 2);
  cam.focal = cam.focalCss * size.dpr;
  // Tall stages look down a little more, onto more of the floor.
  const pitch = 0.17 + 0.2 * clamp(1 - asp), yaw = 0.1;
  const tgt: Vec3 = [0.25, 0.85, 0];
  const top = Math.max(56, h * 0.13), bot = h - Math.max(64, h * 0.14);
  const box = frameBox(h);
  const fits = (d: number) => {
    setCam(d, pitch, yaw, tgt);
    return box.every(p => { const s = project(p); return s[2] > 0 && s[0] > w * 0.04 && s[0] < w * 0.96 && s[1] > top && s[1] < bot; });
  };
  let lo = 4, hi = 120;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (fits(m)) hi = m; else lo = m; }
  setCam(hi, pitch, yaw, tgt);
}
function rayAt(cx: number, cy: number) {
  const x = (cx - size.w / 2) / cam.focalCss, y = (size.h / 2 - cy) / cam.focalCss;
  return norm(add(add(mul(cam.r, x), mul(cam.u, y)), cam.f));
}

/* ---------- targets ---------- */
const D = detail({ maxDpr: 2, budget: 2.2e6, onChange: () => { resize(); if (ready) draw(); } });
const STEPS = [56, 80, 100], IN_STEPS = [18, 28, 36], REF_STEPS = [28, 44, 56];
let hdr: HdrTarget | null = null;
function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  const dpr = D.dpr(w, h);
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  size = { w, h, dpr: canvas.height / h };
  frameCamera();
  if (hdr) { gl.deleteTexture(hdr.col); gl.deleteTexture(hdr.dep); gl.deleteFramebuffer(hdr.fb); gl.deleteFramebuffer(hdr.fbP); }
  const W = canvas.width, H = canvas.height;
  const col = texture(W, H, gl.RGBA16F, gl.RGBA), dep = texture(W, H, gl.RG16F, gl.RG);
  hdr = { col, dep, W, H, fb: target([col, dep]), fbP: target([col]) };
}

/* ---------- render ---------- */
function draw() {
  pose();
  const lvl = D.level;
  const { W, H } = hdr!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, hdr!.fb);
  gl.viewport(0, 0, W, H);
  gl.disable(gl.BLEND);
  gl.useProgram(sceneP);
  const u = (n: string) => sceneP.u(n);
  gl.uniform2f(u('uRes'), W, H);
  gl.uniform3fv(u('uCam'), cam.p);
  gl.uniformMatrix3fv(u('uCamM'), false, [...cam.r, ...cam.u, ...cam.f]);
  gl.uniform1f(u('uFocal'), cam.focal);
  gl.uniform4fv(u('uA'), UA);
  gl.uniform1fv(u('uAs'), UAS);
  gl.uniform1i(u('uNA'), nA);
  gl.uniform4fv(u('uB'), UB);
  gl.uniform1fv(u('uBs'), UBS);
  gl.uniform1i(u('uNB'), nB);
  gl.uniformMatrix4fv(u('uBInv'), false, bInv);
  gl.uniformMatrix4fv(u('uBMat'), false, bMat);
  gl.uniform4fv(u('uBndA'), bndA);
  gl.uniform4fv(u('uBndB'), bndB);
  gl.uniform1f(u('uLen'), LEN);
  gl.uniform1f(u('uFront'), front);
  gl.uniform1f(u('uCrack'), crack);
  gl.uniform1f(u('uGone'), gone);
  gl.uniform1f(u('uPolar'), polar);
  gl.uniform1f(u('uStress'), dev('stress') ?? 2600);
  gl.uniform1f(u('uDisp'), dev('disp') ?? 0.014);
  gl.uniform1f(u('uHeat'), heat);
  gl.uniform1f(u('uSteam'), steamK);
  gl.uniform1f(u('uSteamT'), steamT);
  gl.uniformMatrix4fv(u('uHamInv'), false, hamInv);
  gl.uniform4fv(u('uHamBnd'), hamBnd);
  gl.uniformMatrix4fv(u('uCutInv'), false, cutInv);
  gl.uniform4fv(u('uCutBnd'), cutBnd);
  gl.uniform1f(u('uCutOpen'), cutOpen);
  gl.uniform1f(u('uCutR'), cut ? cut.r : 0.1);
  gl.uniform4f(u('uHit'), ...hit.p, wall - hit.t0 < 2 ? wall - hit.t0 : -1);
  gl.uniform4f(u('uFlash'), ...flash.p, wall - flash.t0 < 1 ? wall - flash.t0 : -1);
  let nr = 0;
  for (const e of ripples) {
    const age = wall - e.t0;
    if (age < 0 || age > 3 || nr >= 8) continue;
    RIP.set([e.x, e.z, age, e.k], nr * 4);
    nr++;
  }
  gl.uniform4fv(u('uRip'), RIP);
  gl.uniform1i(u('uNRip'), nr);
  gl.uniform4f(u('uRain'), REST[0][0] + 1.4, 0, 3.2, rainK);
  gl.uniform1f(u('uRainT'), rainT);
  gl.uniform3fv(u('uKeyC'), C.key);
  gl.uniform3fv(u('uRimC'), C.rim);
  gl.uniform3fv(u('uBack0'), C.back0);
  gl.uniform3fv(u('uBack1'), C.back1);
  gl.uniform3fv(u('uGripC'), C.grip);
  gl.uniform3fv(u('uFloorC'), C.floor);
  gl.uniform1i(u('uSteps'), STEPS[lvl]);
  gl.uniform1i(u('uInSteps'), IN_STEPS[lvl]);
  gl.uniform1i(u('uRefSteps'), REF_STEPS[lvl]);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, crkTex);
  gl.uniform1i(u('uCrk'), 0);
  gl.uniform1i(u('uNCrk'), state === 'burst' ? crkN : 0);
  gl.bindVertexArray(vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  // The shards add their glints, and their mirror in the floor.
  if (state === 'burst' && partN) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, hdr!.fbP);
    gl.viewport(0, 0, W, H);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(partP);
    const p = (n: string) => partP.u(n);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, hdr!.dep);
    gl.uniform1i(p('uDepth'), 0);
    gl.uniform3fv(p('uCam'), cam.p);
    gl.uniformMatrix3fv(p('uCamM'), false, [...cam.r, ...cam.u, ...cam.f]);
    gl.uniform1f(p('uFocal'), cam.focal);
    gl.uniform2f(p('uRes'), W, H);
    gl.uniform1f(p('uTau'), tau);
    gl.uniform1f(p('uClock'), clock(tau));
    gl.uniform1f(p('uK'), K_DRAG);
    gl.uniform1f(p('uPolar'), polar);
    gl.uniform3fv(p('uKeyC'), C.key);
    gl.uniform3fv(p('uRimC'), C.rim);
    gl.bindVertexArray(partVao);
    for (const m of [1, 0]) {
      gl.uniform1f(p('uMirror'), m);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, partN);
    }
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
  }

  const bt = bloom.render(hdr!.col, W, H, { threshold: 1.0, levels: glowDetail(lvl).levels });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, W, H);
  gl.useProgram(compP);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, hdr!.col);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, bt);
  gl.uniform1i(compP.u('uHdr'), 0);
  gl.uniform1i(compP.u('uBloom'), 1);
  gl.uniform2f(compP.u('uRes'), W, H);
  gl.uniform1f(compP.u('uBloomK'), dev('bloom') ?? 0.3);
  gl.uniform1f(compP.u('uExposure'), dev('exposure') ?? 1.15);
  // The grade eases in at the snip and out at the ramp.
  const slow = state === 'burst' && !reduced() ? smooth((wall - slowAt) / 0.35) * (1 - smooth((tau - sched!.ramp) / RAMP)) : 0;
  gl.uniform1f(compP.u('uSlow'), slow);
  gl.bindVertexArray(vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.activeTexture(gl.TEXTURE0);
}

/* ---------- sound ---------- */
const kit = audioKit({ gain: 0.6 });
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// The pan of a world point, from its place on the stage.
const panOf = (p: Vec3Like) => clamp((project(p)[0] / size.w) * 2 - 1, -1, 1) * 0.7;
// A sine partial with a fast attack and an exponential fall.
function partial(ac: AudioContext, at: number, { f, dur, level, pan = 0, attack = 0.002, f1 = 0 }: { f: number; dur: number; level: number; pan?: number; attack?: number; f1?: number }) {
  const o = ac.createOscillator();
  o.frequency.setValueAtTime(f, at);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, at + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + attack);
  g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
  const pn = ac.createStereoPanner();
  pn.pan.value = pan;
  o.connect(g).connect(pn).connect(kit.out!);
  o.start(at);
  o.stop(at + dur + 0.05);
}
// Filtered noise with the same envelope; f1 sweeps the filter.
function hiss(ac: AudioContext, at: number, { f, dur, level, q = 1, type = 'bandpass', pan = 0, attack = 0.002, f1 = 0 }: { f: number; dur: number; level: number; q?: number; type?: BiquadFilterType; pan?: number; attack?: number; f1?: number }) {
  const src = ac.createBufferSource();
  src.buffer = kit.noise;
  src.loop = true;
  const flt = ac.createBiquadFilter();
  flt.type = type;
  flt.frequency.setValueAtTime(f, at);
  if (f1) flt.frequency.exponentialRampToValueAtTime(f1, at + dur);
  flt.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + attack);
  g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
  const pn = ac.createStereoPanner();
  pn.pan.value = pan;
  src.connect(flt).connect(g).connect(pn).connect(kit.out!);
  src.start(at, Math.random() * 0.9);
  src.stop(at + dur + 0.05);
}
const live = () => { const ac = kit.live(); return ac && kit.noise ? ac : null; };
// Hammer: a click, a glass ring, a steel ping, a thud.
function hammerSound(k: number) {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.004, pan = panOf(HIT_AT);
  hiss(ac, at, { f: 5200, type: 'highpass', q: 0.7, dur: 0.014, level: 0.4 * k, pan });
  const f0 = 2870 * jit(0.015);
  for (const [m, d, l] of [[1, 1.3, 0.16], [2.32, 0.9, 0.09], [3.87, 0.6, 0.06], [5.41, 0.4, 0.035]]) {
    partial(ac, at, { f: f0 * m, dur: d * (0.5 + 0.5 * k), level: l * k, pan });
    partial(ac, at, { f: f0 * m + 3.3, dur: d * (0.5 + 0.5 * k), level: l * k * 0.6, pan });
  }
  partial(ac, at, { f: 1680 * jit(0.02), dur: 0.4, level: 0.05 * k, pan: pan + 0.15 });
  partial(ac, at, { f: 4430 * jit(0.02), dur: 0.22, level: 0.03 * k, pan: pan + 0.15 });
  partial(ac, at, { f: 120, f1: 70, dur: 0.18, level: 0.3 * k, pan });
  hiss(ac, at, { f: 420, type: 'lowpass', q: 0.7, dur: 0.06, level: 0.28 * k, pan });
}
// The snip: two hard clicks and a thin ring of steel.
function snipSound(p: Vec3Like) {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.004, pan = panOf(p);
  hiss(ac, at, { f: 4800, q: 3, dur: 0.008, level: 0.45, pan });
  hiss(ac, at + 0.016, { f: 3000, q: 2, dur: 0.012, level: 0.32, pan });
  partial(ac, at + 0.016, { f: 6900, dur: 0.1, level: 0.035, pan });
}
// Time sinks: a falling tone under a dark swell of air.
function slowSound() {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.03;
  partial(ac, at, { f: 230, f1: 32, dur: 1.9, level: 0.26, attack: 0.05 });
  hiss(ac, at, { f: 1500, f1: 140, type: 'lowpass', q: 0.8, dur: 2.0, level: 0.14, attack: 0.3 });
}
// The crack front, slowed: dense low crackle with a few dull tinkles.
function crackle(n: number, pan: number) {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.005;
  for (let i = 0; i < n; i++) {
    const t = at + Math.random() * 0.04;
    hiss(ac, t, { f: 300 + 1100 * Math.random(), q: 4, dur: 0.015 + 0.04 * Math.random(), level: 0.05 + 0.07 * Math.random(), pan: clamp(pan + (Math.random() - 0.5) * 0.3, -1, 1) });
    if (Math.random() < 0.15) partial(ac, t, { f: 500 + 1300 * Math.random(), dur: 0.3 + 0.4 * Math.random(), level: 0.018, pan, attack: 0.01 });
  }
}
// The stretched burst: a long low boom and slowed tinkles.
function burstSound() {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.01, pan = panOf(REST[0]);
  hiss(ac, at, { f: 1000, f1: 60, type: 'lowpass', q: 0.9, dur: 3.4, level: 0.75, attack: 0.12, pan });
  partial(ac, at, { f: 62, f1: 30, dur: 2.8, level: 0.42, attack: 0.06 });
  for (let i = 0; i < 40; i++) {
    partial(ac, at + 2.6 * Math.random() ** 1.6, { f: 360 + 1400 * Math.random(), dur: 0.4 + 1.1 * Math.random(), level: 0.018 + 0.035 * Math.random(), pan: (Math.random() - 0.5) * 1.6, attack: 0.012 });
  }
}
// Time catches up: the tinkles climb back to their real pitch.
function rampSound() {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.01;
  for (let i = 0; i < 48; i++) {
    const t = Math.random() ** 0.7 * RAMP / speed;
    const k = t / (RAMP / speed);
    partial(ac, at + t, { f: (900 + 1800 * Math.random()) * (1 + 3 * k), dur: 0.35 - 0.25 * k, level: 0.012 + 0.02 * Math.random(), pan: (Math.random() - 0.5) * 1.4 });
  }
}
// Dust lands on the wet glass: a fine sprinkle of ticks.
function sprinkleSound() {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.01;
  for (let i = 0; i < 70; i++) {
    const t = at + 1.6 / speed * Math.random() ** 1.3;
    hiss(ac, t, { f: 6000 + 3000 * Math.random(), type: 'highpass', q: 0.7, dur: 0.004 + 0.004 * Math.random(), level: 0.04 + 0.05 * Math.random(), pan: (Math.random() - 0.5) * 1.2 });
    if (Math.random() < 0.25) partial(ac, t, { f: 5000 + 3500 * Math.random(), dur: 0.05, level: 0.012, pan: (Math.random() - 0.5) * 1.2 });
  }
}
// The tip lands whole: one bright tink.
function tinkSound(p: Vec3Like) {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.005, pan = panOf(p);
  partial(ac, at, { f: 4200 * jit(0.03), dur: 0.3, level: 0.05, pan });
  partial(ac, at, { f: 6800 * jit(0.03), dur: 0.18, level: 0.03, pan });
  hiss(ac, at, { f: 3000, q: 1.5, dur: 0.01, level: 0.12, pan });
}
// A tap on the water: a small rising plip.
function plipSound(p: Vec3Like) {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.004;
  partial(ac, at, { f: 650 * jit(0.1), f1: 1400, dur: 0.06, level: 0.14, pan: panOf(p) });
}
// The gob whooshes as it falls.
function dripSound() {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.01;
  hiss(ac, at, { f: 300, f1: 1300, q: 1.2, dur: LAND + 0.05, level: 0.12, attack: 0.45 });
}
// The quench: a hiss of steam, cooling ticks, a last ting.
function quenchSound() {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.005, pan = panOf(REST[0]);
  partial(ac, at, { f: 260, f1: 85, dur: 0.16, level: 0.3, pan });
  hiss(ac, at, { f: 2600, type: 'highpass', q: 0.5, dur: 2.6, level: 0.2, attack: 0.015, pan });
  hiss(ac, at, { f: 5500, q: 1.2, dur: 1.6, level: 0.08, attack: 0.02, pan });
  for (let i = 0; i < 26; i++) {
    const t = at + 0.2 + 2.6 * Math.random() ** 1.8;
    hiss(ac, t, { f: 2000 + 4000 * Math.random(), q: 3, dur: 0.004, level: 0.05 + 0.08 * Math.random(), pan: clamp(pan + (Math.random() - 0.3) * 0.8, -1, 1) });
  }
  partial(ac, at + FORM_END - LAND - 0.3, { f: 3300, dur: 0.7, level: 0.03, pan });
  partial(ac, at + FORM_END - LAND - 0.3, { f: 7700, dur: 0.4, level: 0.018, pan });
}

/* ---------- gestures ---------- */
// Reduced motion keeps the water still.
function ripple(x: number, z: number, k: number) {
  if (reduced()) return;
  ripples.push({ x, z, k, t0: wall });
  while (ripples.length > 8) ripples.shift();
}
// One contact of the hammer: nothing breaks; the glass rings.
function impact(k: number) {
  hit = { p: HIT_AT, t0: wall };
  if (!reduced()) jolt = { t0: wall, k };
  ripple(HEAD_FOOT[0], HEAD_FOOT[2], 0.7 * k);
  hammerSound(k);
}
function hammer() {
  if (state !== 'whole') return;
  if (reduced()) { ham.on = true; ham.t = 0; ham.lift = 0; ham.rm = true; impact(1); wake(); return; }
  // A blow mid-swing starts from where the hammer is.
  ham.from = ham.on ? Math.max(0.3, Math.min(0.95, ham.lift)) : 0.95;
  ham.on = true; ham.t = 0; ham.hits = 0; ham.rm = false;
  wake();
}
// Down, a big bounce, a small one, then up and away.
const D1 = 0.32, B1 = 0.36, B2 = 0.15, OUT = 0.6;
function stepHammer(dt: number) {
  if (!ham.on) return false;
  ham.t += dt;
  const t = ham.t;
  if (ham.rm) { if (t > 0.45) ham.on = false; return true; }
  let lift;
  if (t < D1) lift = ham.from * (1 - (t / D1) ** 2);
  else if (t < D1 + B1) lift = 0.13 * Math.sin(Math.PI * (t - D1) / B1);
  else if (t < D1 + B1 + B2) lift = 0.035 * Math.sin(Math.PI * (t - D1 - B1) / B2);
  else lift = 1.3 * smooth((t - D1 - B1 - B2) / OUT);
  const contacts = [D1, D1 + B1, D1 + B1 + B2];
  if (ham.hits < 3 && t >= contacts[ham.hits]) { impact([1, 0.35, 0.12][ham.hits]); ham.hits++; }
  ham.lift = lift;
  if (t >= D1 + B1 + B2 + OUT) ham.on = false;
  return true;
}

function snip(s: number) {
  if (state !== 'whole') return;
  s = clamp(s, 0.04, S_NECK - 0.02);
  const ax = axisOf(pointAtS(s), REST, S)!;
  cut = { s, p: ax.a, t: ax.t, r: ax.r };
  ham.on = false;
  state = 'snip';
  snipT = reduced() ? PRE : 0;
  wake();
}
// The axis point at arc s.
function pointAtS(s: number) {
  for (let i = 0; i + 1 < REST.length; i++) {
    if (S[i] >= s && S[i + 1] <= s) return lerp(REST[i], REST[i + 1], (S[i] - s) / (S[i] - S[i + 1])).slice(0, 3);
  }
  return REST[REST.length - 1].slice(0, 3);
}
function stepSnip(dt: number) {
  if (state !== 'snip') return false;
  snipT += dt;
  if (snipT >= PRE) startBurst();
  return true;
}
function startBurst() {
  sched = schedule(cut!.s);
  growCracks(cut!.s);
  const tip = tipSide(REST, S, cut!.s);
  const c = tip.pts.reduce((a: Vec3Like, p) => add(a, mul(p, 1 / tip.pts.length)), [0, 0, 0, 0]).slice(0, 3) as Vec3;
  tipPose = { pts: tip.pts, ss: tip.ss, c, low: Math.min(...tip.pts.map(p => p[1] - p[3])), bnd: bound(tip.pts) };
  makeDust(cut!.s, DUST[D.level]);
  state = 'burst';
  tau = 0;
  playing = true;
  flash = { p: cut!.p, t0: wall };
  slowAt = wall;
  snipSound(cut!.p);
  slowSound();
  ui.slider!.disabled = false;
  ui.slider!.set(0);
  // Reduced motion skips the replay; the slider still scrubs.
  if (reduced()) { tau = sched.end; playing = false; ui.slider!.set(1); }
}
// Sounds and rings that the replay passes on its way forward.
function burstEvents(a: number, b: number) {
  const s = sched!;
  if (b < s.burst) crackle(Math.min(6, Math.round((b - a) * 70)), panOf(pointAtS(clamp(frontAt(b), 0, 1))));
  if (a < s.burst && b >= s.burst) burstSound();
  if (a < s.ramp && b >= s.ramp) rampSound();
  if (a < s.dust && b >= s.dust) { sprinkleSound(); ripple(REST[0][0] + 1.0, 0, 0.25); }
  // The tip piece lands when the real clock has dropped it.
  const land = Math.sqrt(2 * tipPose!.low / 7);
  if (clock(a) < land && clock(b) >= land) { tinkSound(tipPose!.c); ripple(tipPose!.c[0], tipPose!.c[2], 0.35); }
}
function stepBurst(dt: number) {
  if (state !== 'burst' || !playing || scrubbing) return false;
  const a = tau;
  tau = Math.min(sched!.end, tau + dt * speed);
  burstEvents(a, tau);
  ui.slider!.set(tau / sched!.end);
  if (tau >= sched!.end) playing = false;
  return true;
}
act.scrub = v => {
  if (state !== 'burst') return;
  const a = tau;
  tau = v * sched!.end;
  scrubbing = true;
  playing = false;
  // A scrub through the crack front crackles with the drag.
  if (Math.abs(tau - a) > 1e-3 && Math.min(a, tau) < sched!.burst) crackle(Math.min(3, 1 + Math.round(Math.abs(tau - a) * 20)), panOf(pointAtS(clamp(frontAt(tau), 0, 1))));
  wake();
};
// Letting go of the bar's Time slider plays on from there.
const onTime = (e: Event) => (e.target as Element).closest?.('.sg-ui .sg-slider')?.firstElementChild?.textContent === 'Time';
const letGo = () => {
  if (!scrubbing) return;
  scrubbing = false;
  if (state === 'burst' && tau < sched!.end && !reduced()) { playing = true; wake(); }
};
// Bar v3 draws the slider late, so the document hears its events.
for (const t of ['change', 'pointerup', 'focusout']) document.addEventListener(t, e => { if (onTime(e)) letGo(); });

act.reset = () => {
  state = 'forming';
  formT = reduced() ? LAND : 0;
  ham.on = false;
  cut = null; sched = null; partN = 0; playing = false; scrubbing = false;
  ui.slider!.set(0);
  ui.slider!.disabled = true;
  dripSound();
  if (reduced()) quenchSound();
  wake();
};
function stepForming(dt: number) {
  if (state !== 'forming') return false;
  const a = formT;
  formT += dt;
  if (a < LAND && formT >= LAND) {
    ripple(HEAD_FOOT[0], HEAD_FOOT[2], 1.2);
    ripple(1.2, 0.05, 0.5);
    quenchSound();
  }
  if (formT >= FORM_END) { state = 'whole'; formT = 0; }
  return true;
}
act.light = () => wake();
function stepLight(dt: number) {
  const to = look === 'polar' ? 1 : 0;
  if (polar === to) return false;
  polar = reduced() ? to : clamp(polar + Math.sign(to - polar) * dt / 0.45);
  return true;
}

/* ---------- picking ---------- */
// Head, tail, floor or nothing under a stage point, in CSS pixels.
function pick(cx: number, cy: number): PickHit {
  const d = rayAt(cx, cy), o = cam.p;
  if (state === 'whole') {
    let t = 0;
    for (let i = 0; i < 90; i++) {
      const p = add(o, mul(d, t)), h = sdChain(p, REST);
      if (h < 0.003) {
        const ax = axisOf(p, REST, S)!;
        return ax.r > 0.24 ? { kind: 'head' } : { kind: 'tail', s: ax.s };
      }
      t += h;
      if (t > 80) break;
    }
    // Near misses on the thin tail still count, within 22 pixels.
    let best: { d: number; s?: number; r?: number } = { d: 1e9 };
    for (let i = 1; i + 1 < REST.length; i++) {
      const a = project(REST[i]), b = project(REST[i + 1]);
      const ab = [b[0] - a[0], b[1] - a[1]], l2 = ab[0] * ab[0] + ab[1] * ab[1];
      const h = clamp(((cx - a[0]) * ab[0] + (cy - a[1]) * ab[1]) / (l2 || 1));
      const dd = Math.hypot(cx - a[0] - ab[0] * h, cy - a[1] - ab[1] * h);
      if (dd < best.d) best = { d: dd, s: S[i] + (S[i + 1] - S[i]) * h, r: REST[i][3] + (REST[i + 1][3] - REST[i][3]) * h };
    }
    if (best.d < 22) return best.r! > 0.24 ? { kind: 'head' } : { kind: 'tail', s: best.s! };
  }
  if (d[1] < 0) {
    const t = -o[1] / d[1], p = add(o, mul(d, t));
    if (p[2] > -9) return { kind: 'floor', p };
  }
  return { kind: 'none' };
}

/* ---------- pointer and keys ---------- */
const local = (e: PointerEvent) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function tap(x: number, y: number) {
  const k = pick(x, y);
  if (state === 'whole') {
    if (k.kind === 'head') return hammer();
    if (k.kind === 'tail') return snip(k.s);
  }
  // A tap mid-burst pauses; after the dust settles, it drips anew.
  if (state === 'burst' && !scrubbing) {
    if (tau >= sched!.end - 1e-3) return act.reset();
    playing = !playing;
    wake();
    return;
  }
  if (k.kind === 'floor') { ripple(k.p[0], k.p[2], 0.45); plipSound(k.p); wake(); }
}
canvas.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  const [x, y] = local(e);
  tap(x, y);
});
// The pointer shows the tool the next click uses.
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const [x, y] = local(e);
  const k = state === 'whole' ? pick(x, y).kind : 'none';
  const tool = k === 'head' ? 'hammer' : k === 'tail' ? 'snip' : '';
  if (stage.dataset.tool !== tool) { if (tool) stage.dataset.tool = tool; else delete stage.dataset.tool; }
});
canvas.addEventListener('pointerleave', () => { delete stage.dataset.tool; });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.defaultPrevented) return;
  if ((e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
  const k = e.key.toLowerCase();
  if (k === 'h') { e.preventDefault(); hammer(); }
  if (k === 's') { e.preventDefault(); snip(0.32); }
  // R resets the toy; the Reset button lives in Settings.
  if (k === 'r') { e.preventDefault(); act.reset(); }
});

/* ---------- frame loop ---------- */
// The loop runs only while something moves; a still drop costs nothing.
let raf = 0, last = 0, visible = !document.hidden, ready = false;
function wake() {
  if (!raf && visible && ready) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function frame(now: number) {
  raf = 0;
  let again = false;
  try {
    const raw = (now - last) / 1000;
    if (raw > 0 && raw < 0.25) D.frame(raw);
    const dt = clamp(raw, 0, 0.05);
    last = now;
    wall += dt;
    if (stepHammer(dt)) again = true;
    if (stepSnip(dt)) again = true;
    if (stepBurst(dt)) again = true;
    if (stepForming(dt)) again = true;
    if (stepLight(dt)) again = true;
    // Rings, flashes and jolts fade out on the wall clock.
    if (ripples.some(e => wall - e.t0 < 3) || wall - hit.t0 < 1.5 || wall - flash.t0 < 0.5 || wall - jolt.t0 < 0.6) again = true;
    draw();
  } finally {
    if (again && visible) raf = requestAnimationFrame(frame);
    else kit.rest(() => !raf);
  }
}
addEventListener('pointerup', () => { if (!raf) kit.rest(() => !raf); });

/* ---------- ready ---------- */
ui.slider!.disabled = true;
resize();
draw();
gl.finish();
canvas.classList.add('on');
ready = true;
mark('first-frame');

new ResizeObserver(() => { resize(); if (ready) draw(); }).observe(stage);
onReducedChange(() => wake());
// A hidden tab stops the loop and the show clock with it.
whenVisible(stage, v => {
  visible = v;
  if (!v) { cancelAnimationFrame(raf); raf = 0; kit.rest(() => true); return; }
  wake();
});
