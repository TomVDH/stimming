import { initPage, whenVisible, reduced, onReducedChange, audioKit, linFit, stage as mark, pageReady } from '../../shared/stim.js';
import { detail } from '../../shared/detail.js';
import { OUTPUT } from '../../shared/output.js';
import { intro as playIntro } from '../../shared/intro.js';

type Source = 'candle' | 'cup' | 'iron' | 'match';
type Filter = 'knife' | 'colour' | 'shadow';
type Vec2 = [number, number];
type Vec3 = [number, number, number];
type Program = WebGLProgram & { u: (name: string) => WebGLUniformLocation | null };
type Target = { t: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
type Format = 'r' | 'rg' | 'rgba';

const stage = document.getElementById('stage') as HTMLElement;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const COARSE = matchMedia('(pointer: coarse)').matches;

playIntro({ ready: pageReady(9000) });
mark('build');

/* ---------- bar ---------- */
let src: Source = 'candle', sens = 0.5;
// The handlers bind once the GL state exists.
const act: { pick: (v: Source) => void; blow: (on: boolean) => void; reset: () => void; look: () => void } = { pick() {}, blow() {}, reset() {}, look() {} };
const ui = initPage({ id: 'schlieren', bar: {
  choice: { label: 'Source', value: 'candle', options: [
    { value: 'candle', label: 'Candle', key: '1' },
    { value: 'cup', label: 'Cup', key: '2' },
    { value: 'iron', label: 'Iron', key: '3' },
    { value: 'match', label: 'Match', key: '4' },
  ], onPick: v => act.pick(v as Source) },
  actions: [
    { verb: 'blow', key: 'B', hold: true, onDown: () => act.blow(true), onUp: () => act.blow(false) },
  ],
  slider: { label: 'Sensitivity', min: 0, max: 1, step: 0.01, value: 0.5, onInput: v => { sens = v; act.look(); } },
  settings: [
    { type: 'choice', id: 'filter', label: 'Filter', value: 'knife', persist: true, options: [
      { value: 'knife', label: 'Knife' },
      { value: 'colour', label: 'Colour' },
      { value: 'shadow', label: 'Shadow' },
    ], onPick: () => act.look() },
  ],
  dev: [
    { type: 'slider', id: 'angle', label: 'Knife angle', min: 0, max: 180, step: 1, value: 0, persist: true, onInput: () => act.look() },
    { type: 'slider', id: 'lift', label: 'Lift', min: 0.3, max: 2.5, step: 0.05, value: 1, persist: true },
    { type: 'slider', id: 'curl', label: 'Curl', min: 0, max: 8, step: 0.1, value: 1.2, persist: true },
    { type: 'slider', id: 'pace', label: 'Pace', min: 0.25, max: 2, step: 0.05, value: 1, persist: true },
    { type: 'slider', id: 'grain', label: 'Grain', min: 0, max: 0.08, step: 0.002, value: 0.03, persist: true, onInput: () => act.look() },
  ],
  reset: () => act.reset(),
  quality: true,
  // Touch has no hover, so a drag stirs instead.
  keys: COARSE
    ? [['drag', 'stir'], ['hold still', 'warm'], ['click', 'snap']]
    : [['move', 'stir'], ['hold still', 'warm'], ['click', 'snap'], ['b', 'blow']],
  // Bar v3 lists every input in How to play: one instruction per row.
  // On touch the shell draws move as a drag and hides the key rows.
  help: [['move', 'Stir the heat'], ['hold still', 'Warm the air'], ['click', 'Snap your fingers'], ['B', 'Blow on the plume'],
    ['1 2 3 4', 'Change the source']],
} });
const setting: (id: string) => number | Filter | undefined = id => ui.setting(id)?.value as number | Filter | undefined;

/* ---------- GL ---------- */
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext;
if (!gl || !gl.getExtension('EXT_color_buffer_float')) {
  (stage.querySelector('.fail') as HTMLElement).hidden = false;
  ui.hideControls?.();
  mark('first-frame');
  throw new Error('Schlieren candle needs WebGL 2 with float targets.');
}

function shader(type: number, text: string) {
  const s = gl.createShader(type) as WebGLShader;
  gl.shaderSource(s, text);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) as string);
  return s;
}
// One full-screen triangle, made from the vertex id.
const VS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 o;
`;
function program(fs: string): Program {
  const p = gl.createProgram() as Program;
  gl.attachShader(p, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, HEAD + fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) as string);
  // The first use of a uniform caches its location.
  const loc: Record<string, WebGLUniformLocation | null> = {};
  p.u = name => (name in loc ? loc[name] : (loc[name] = gl.getUniformLocation(p, name)));
  return p;
}
const FMT: Record<Format, [number, number]> = { r: [gl.R16F, gl.RED], rg: [gl.RG16F, gl.RG], rgba: [gl.RGBA16F, gl.RGBA] };
// One half-float target: a texture, its framebuffer and its size.
function target(w: number, h: number, fmt: Format): Target {
  const t = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, FMT[fmt][0], w, h, 0, FMT[fmt][1], gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { t, fb, w, h };
}
const drop: (x: Target | null | undefined) => void = x => { if (x) { gl.deleteFramebuffer(x.fb); gl.deleteTexture(x.t); } };
const vao = gl.createVertexArray() as WebGLVertexArrayObject;
gl.bindVertexArray(vao);
// Runs one pass into a target.
// A null target draws onto the canvas.
function run(p: Program, to: Target | null, set: (p: Program) => void) {
  gl.useProgram(p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null);
  gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
  set(p);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function bind(p: Program, name: string, unit: number, x: Target) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, x.t);
  gl.uniform1i(p.u(name), unit);
}

/* ---------- GLSL: the bench ---------- */
// Domain units: the sim square is 1 by 1, with y up.
// The mirror is a disc of radius 0.46 in its middle.
const SCENE = `
uniform int uKind;
uniform vec4 uFlame;
uniform vec2 uMatch;
uniform float uHeat, uTime;
uniform sampler2D uVel;
float sdBox(vec2 p, vec2 c, vec2 b, float r) {
  vec2 d = abs(p - c) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-9), 0.0, 1.0));
}
// The iron lies on its stand.
// Its tip points into the field.
const vec2 TIP = vec2(0.465, 0.262), AXIS = vec2(0.9759, -0.2182);
// x is the distance to the iron.
// y is the distance along it from the tip.
vec2 iron(vec2 p) {
  vec2 q = p - TIP;
  float s = dot(q, AXIS), t = abs(q.x * AXIS.y - q.y * AXIS.x);
  float r = mix(0.0016, 0.0056, smoothstep(0.0, 0.045, s));
  r = mix(r, 0.0125, smoothstep(0.17, 0.176, s));
  r = mix(r, 0.025, smoothstep(0.34, 0.352, s));
  return vec2(max(t - r, -s), s);
}
// The tip runs hottest.
// The grip stays cool.
float ironHeat(float s) {
  return mix(1.0, 0.7, smoothstep(0.02, 0.17, s)) * (1.0 - 0.6 * smoothstep(0.18, 0.34, s)) * (1.0 - smoothstep(0.34, 0.38, s));
}
// uMatch.x is the burnt length of the match.
// uMatch.y is 1 when the head is spent.
const vec2 M0 = vec2(0.457, -0.14), M1 = vec2(0.5, 0.222);
float matchBody(vec2 p) {
  vec2 dir = normalize(M1 - M0);
  vec2 front = M1 - dir * uMatch.x;
  float d = min(sdSeg(p, M0, front) - 0.0052, sdSeg(p, front, M1) - 0.0036);
  vec2 q = p - (M1 + dir * 0.004);
  vec2 l = vec2(dot(q, vec2(dir.y, -dir.x)), dot(q, dir));
  vec2 ax = mix(vec2(0.0082, 0.0125), vec2(0.0058, 0.0078), uMatch.y);
  return min(d, (length(l / ax) - 1.0) * ax.x);
}
// Signed distance to the source, in domain units.
float body(vec2 p) {
  if (uKind == 0) {
    // A pillar candle with one drip down its left side.
    float d = sdBox(p, vec2(0.5, 0.06), vec2(0.034, 0.175), 0.005);
    return min(d, sdSeg(p, vec2(0.4655, 0.226), vec2(0.4652, 0.19)) - 0.0042);
  }
  if (uKind == 1) {
    // A mug, with its handle on the right.
    float d = sdBox(p, vec2(0.5, 0.105), vec2(0.115, 0.165), 0.014);
    vec2 h = (p - vec2(0.617, 0.15)) * vec2(1.0, 0.85);
    return min(d, max(abs(length(h) - 0.05) - 0.011, 0.605 - p.x));
  }
  if (uKind == 2) return iron(p).x;
  return matchBody(p);
}
// Side wind just above the flame bends its tip.
float leanNow() {
  vec2 v = texture(uVel, uFlame.xy + vec2(0.0, uFlame.z * 0.6)).xy;
  return clamp(v.x * 2.6, -0.9, 0.9) * uFlame.z;
}
// The flame is 1 inside and fades to 0 at the rim.
// v runs from 0 at the base to 1 at the tip.
float flame(vec2 p, float lean, out float v) {
  v = (p.y - uFlame.y) / max(uFlame.z, 1e-4);
  float x = p.x - uFlame.x - lean * v * v;
  float hw = uFlame.w * pow(clamp(1.0 - v, 0.0, 1.0), 0.7) * sqrt(clamp((v + 0.14) / 0.3, 0.0, 1.0));
  return (1.0 - smoothstep(hw * 0.4, hw + 1e-5, abs(x))) * step(-0.14, v) * step(v, 1.0);
}
`;

/* ---------- GLSL: the air ---------- */
// A semi-Lagrangian step with a midpoint trace.
// The air slows a little each step.
const ADV_VEL = `
uniform sampler2D uVel;
uniform float uDt, uDamp;
void main() {
  vec2 v = texture(uVel, vUv).xy;
  vec2 m = texture(uVel, vUv - 0.5 * uDt * v).xy;
  o = vec4(texture(uVel, vUv - uDt * m).xy / (1.0 + uDamp * uDt), 0.0, 1.0);
}`;
const CURL = `
uniform sampler2D uVel;
uniform float uH;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), n = textureSize(uVel, 0) - 1;
  float l = texelFetch(uVel, clamp(c - ivec2(1, 0), ivec2(0), n), 0).y;
  float r = texelFetch(uVel, clamp(c + ivec2(1, 0), ivec2(0), n), 0).y;
  float b = texelFetch(uVel, clamp(c - ivec2(0, 1), ivec2(0), n), 0).x;
  float t = texelFetch(uVel, clamp(c + ivec2(0, 1), ivec2(0), n), 0).x;
  o = vec4((r - l - t + b) / (2.0 * uH), 0.0, 0.0, 1.0);
}`;
// Curl, buoyancy, the flame's draught, the breath, the hand and the solids.
const FORCE = `
uniform sampler2D uCurl, uTmp;
uniform float uDt, uH, uCurlK, uLift, uJet;
uniform vec4 uHand, uHandV, uBlow, uPuff;
uniform vec2 uDraft;
${SCENE}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), n = textureSize(uCurl, 0) - 1;
  vec2 p = vUv;
  vec2 v = texelFetch(uVel, c, 0).xy;
  // Vorticity confinement keeps small eddies alive.
  float cl = abs(texelFetch(uCurl, clamp(c - ivec2(1, 0), ivec2(0), n), 0).x);
  float cr = abs(texelFetch(uCurl, clamp(c + ivec2(1, 0), ivec2(0), n), 0).x);
  float cb = abs(texelFetch(uCurl, clamp(c - ivec2(0, 1), ivec2(0), n), 0).x);
  float ct = abs(texelFetch(uCurl, clamp(c + ivec2(0, 1), ivec2(0), n), 0).x);
  float w = texelFetch(uCurl, c, 0).x;
  vec2 g = vec2(cr - cl, ct - cb);
  v += uCurlK * uH * w * vec2(g.y, -g.x) / (length(g) + 1e-5) * uDt;
  // Warm air rises.
  // Four taps average the fine heat over this cell.
  float e = 0.25 * uH;
  float T = 0.25 * (texture(uTmp, p + vec2(-e, -e)).x + texture(uTmp, p + vec2(e, -e)).x
    + texture(uTmp, p + vec2(-e, e)).x + texture(uTmp, p + vec2(e, e)).x);
  v.y += uLift * T * uDt;
  // A faint room draught sways the column.
  v.x += (uDraft.x - v.x) * uDraft.y * uDt;
  // The flame drives its own draught up through its body.
  if (uFlame.z > 1e-4) {
    float fv;
    float f = flame(p, 0.35 * leanNow(), fv);
    v.y = mix(v.y, max(v.y, uJet), f * 0.6);
  }
  // A struck match throws one puff of hot gas.
  if (uPuff.w > 0.0) {
    vec2 d = p - uPuff.xy;
    float m = exp(-dot(d, d) / (uPuff.z * uPuff.z));
    v += (d / uPuff.z * 0.25 + vec2(0.0, 0.6)) * uPuff.w * m * uDt * 10.0;
  }
  // A breath comes in from the left edge.
  if (uBlow.x > 0.0) {
    float m = (1.0 - smoothstep(0.0, 0.1, p.x)) * exp(-pow((p.y - uBlow.y) / uBlow.z, 2.0));
    v = mix(v, vec2(1.35, 0.05) * uBlow.x, m * 0.6);
  }
  // The hand sweeps a capsule from its last place to this one.
  if (uHandV.w > 0.0) {
    float d = sdSeg(p, uHand.xy, uHand.zw);
    v = mix(v, uHandV.xy, (1.0 - smoothstep(uHandV.z * 0.5, uHandV.z, d)) * uHandV.w);
  }
  // Air stops at a solid.
  v *= smoothstep(0.0, 1.5 * uH, body(p));
  if (c.y == 0) v.y = max(v.y, 0.0);
  o = vec4(v, 0.0, 1.0);
}`;
// Divergence times h squared, as the Jacobi pass wants it.
// The floor is closed.
const DIV = `
uniform sampler2D uVel;
uniform float uH;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), n = textureSize(uVel, 0) - 1;
  vec2 m = texelFetch(uVel, c, 0).xy;
  float l = texelFetch(uVel, clamp(c - ivec2(1, 0), ivec2(0), n), 0).x;
  float r = texelFetch(uVel, clamp(c + ivec2(1, 0), ivec2(0), n), 0).x;
  float b = c.y > 0 ? texelFetch(uVel, c - ivec2(0, 1), 0).y : -m.y;
  float t = texelFetch(uVel, clamp(c + ivec2(0, 1), ivec2(0), n), 0).y;
  o = vec4(0.5 * uH * (r - l + t - b), 0.0, 0.0, 1.0);
}`;
// The sides and the top are open: pressure is zero past them.
const JACOBI = `
uniform sampler2D uP, uDiv;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), n = textureSize(uP, 0);
  float m = texelFetch(uP, c, 0).x;
  float l = c.x > 0 ? texelFetch(uP, c - ivec2(1, 0), 0).x : 0.0;
  float r = c.x < n.x - 1 ? texelFetch(uP, c + ivec2(1, 0), 0).x : 0.0;
  float t = c.y < n.y - 1 ? texelFetch(uP, c + ivec2(0, 1), 0).x : 0.0;
  float b = c.y > 0 ? texelFetch(uP, c - ivec2(0, 1), 0).x : m;
  o = vec4(0.25 * (l + r + t + b - texelFetch(uDiv, c, 0).x), 0.0, 0.0, 1.0);
}`;
const PROJECT = `
uniform sampler2D uP, uVel;
uniform float uH;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), n = textureSize(uP, 0);
  float m = texelFetch(uP, c, 0).x;
  float l = c.x > 0 ? texelFetch(uP, c - ivec2(1, 0), 0).x : 0.0;
  float r = c.x < n.x - 1 ? texelFetch(uP, c + ivec2(1, 0), 0).x : 0.0;
  float t = c.y < n.y - 1 ? texelFetch(uP, c + ivec2(0, 1), 0).x : 0.0;
  float b = c.y > 0 ? texelFetch(uP, c - ivec2(0, 1), 0).x : m;
  vec2 v = texelFetch(uVel, c, 0).xy - vec2(r - l, t - b) / (2.0 * uH);
  if (c.y == 0) v.y = max(v.y, 0.0);
  o = vec4(v, 0.0, 1.0);
}`;

/* ---------- GLSL: the heat ---------- */
// MacCormack: forward, back, then a bounded correction keeps filaments sharp.
const ADV_T = `
uniform sampler2D uT, uVel;
uniform float uDt;
void main() {
  vec2 v = texture(uVel, vUv).xy;
  vec2 m = texture(uVel, vUv - 0.5 * uDt * v).xy;
  o = vec4(texture(uT, vUv - uDt * m).x, 0.0, 0.0, 1.0);
}`;
const BACK_T = `
uniform sampler2D uHat, uVel;
uniform float uDt;
void main() {
  vec2 v = texture(uVel, vUv).xy;
  vec2 m = texture(uVel, vUv + 0.5 * uDt * v).xy;
  o = vec4(texture(uHat, vUv + uDt * m).x, 0.0, 0.0, 1.0);
}`;
const HEAT = `
uniform sampler2D uT, uHat, uBack;
uniform float uDt, uCool, uFlameT;
uniform vec4 uHand, uHandV, uBlow, uPuff, uEmber;
uniform float uHandT;
${SCENE}
// Feeds heat toward a target.
// It never cools air that is hotter.
void feed(inout float T, float w, float target, float rate) {
  T = mix(T, max(T, target), clamp(w * rate * uDt, 0.0, 1.0));
}
void main() {
  vec2 p = vUv;
  vec2 v = texture(uVel, p).xy;
  vec2 m = texture(uVel, p - 0.5 * uDt * v).xy;
  // The four texels round the departure point bound the result.
  ivec2 n = textureSize(uT, 0) - 1;
  ivec2 i0 = ivec2(floor((p - uDt * m) * vec2(n + 1) - 0.5));
  float a = texelFetch(uT, clamp(i0, ivec2(0), n), 0).x;
  float b = texelFetch(uT, clamp(i0 + ivec2(1, 0), ivec2(0), n), 0).x;
  float c = texelFetch(uT, clamp(i0 + ivec2(0, 1), ivec2(0), n), 0).x;
  float d = texelFetch(uT, clamp(i0 + ivec2(1, 1), ivec2(0), n), 0).x;
  float T = texture(uHat, p).x + 0.5 * (texture(uT, p).x - texture(uBack, p).x);
  T = clamp(T, min(min(a, b), min(c, d)), max(max(a, b), max(c, d)));
  // The air loses heat slowly.
  // The top edge lets the heat out.
  T *= exp(-uCool * uDt);
  T *= 1.0 - smoothstep(0.93, 1.0, p.y) * min(1.0, 8.0 * uDt);
  float s = body(p);
  if (uFlame.z > 1e-4) {
    float fv;
    feed(T, flame(p, 0.35 * leanNow(), fv), uFlameT, 40.0);
  }
  if (uKind == 1 && uHeat > 0.0) {
    // Hot spots wander over the open top.
    // The walls warm a thin skin of air.
    float top = (1.0 - smoothstep(0.004, 0.014, abs(p.y - 0.279))) * (1.0 - smoothstep(0.098, 0.11, abs(p.x - 0.5)));
    float spots = 0.6 + 0.4 * sin(p.x * 64.0 + 1.7 * sin(p.x * 21.0 - uTime * 0.31) + uTime * 0.6);
    feed(T, top, 0.48 * spots * uHeat, 10.0);
    feed(T, (1.0 - smoothstep(0.0, 0.007, s)) * step(p.y, 0.272), 0.2 * uHeat, 10.0);
  }
  if (uKind == 2 && uHeat > 0.0) {
    vec2 ir = iron(p);
    feed(T, 1.0 - smoothstep(0.0, 0.006, ir.x), ironHeat(ir.y) * uHeat, 16.0);
  }
  // A solid holds no air, so its inside holds no heat.
  T *= smoothstep(-0.003, -0.001, s);
  if (uEmber.w > 0.0) {
    vec2 e = p - uEmber.xy;
    feed(T, exp(-dot(e, e) / 2e-5), 0.55 * uEmber.w, 20.0);
  }
  if (uPuff.w > 0.0) {
    vec2 e = p - uPuff.xy;
    feed(T, exp(-dot(e, e) / (uPuff.z * uPuff.z)), 1.4 * uPuff.w, 30.0);
  }
  if (uHandT > 0.0) {
    float dh = sdSeg(p, uHand.xy, uHand.zw);
    feed(T, 1.0 - smoothstep(uHandV.z * 0.3, uHandV.z * 1.15, dh), uHandT, 2.2);
  }
  if (uBlow.x > 0.0) {
    float mb = (1.0 - smoothstep(0.0, 0.1, p.x)) * exp(-pow((p.y - uBlow.y) / uBlow.z, 2.0));
    feed(T, mb, 0.16 * uBlow.x, 8.0);
  }
  o = vec4(max(T, 0.0), 0.0, 0.0, 1.0);
}`;

/* ---------- GLSL: the picture ---------- */
// Slope and curvature of the heat, ready for the knife.
const GRAD = `
uniform sampler2D uT;
uniform vec2 uTexel;
void main() {
  vec2 e = uTexel * 1.25;
  float l = texture(uT, vUv - vec2(e.x, 0.0)).x, r = texture(uT, vUv + vec2(e.x, 0.0)).x;
  float b = texture(uT, vUv - vec2(0.0, e.y)).x, t = texture(uT, vUv + vec2(0.0, e.y)).x;
  float m = texture(uT, vUv).x;
  o = vec4((r - l) / (2.0 * e.x), (t - b) / (2.0 * e.y), (l + r + b + t - 4.0 * m) / (e.x * e.x) * 1e-3, m);
}`;
const COMPOSITE = `
uniform sampler2D uGrad;
uniform vec2 uOrg, uKnife;
uniform vec3 uDisc, uStage, uShade;
uniform float uSize, uK, uGrain, uDpr, uFlameA, uGlow;
uniform int uMode;
uniform vec4 uRings[4], uEmber;
${SCENE}
${OUTPUT}
float ih(vec2 p) {
  uvec2 q = uvec2(p);
  uint n = (q.x * 1597334677u) ^ (q.y * 3812015801u);
  n *= 1597334677u; n ^= n >> 16; n *= 2246822519u; n ^= n >> 13;
  return float(n) / 4294967295.0;
}
float h21(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 oklab(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l; m = m * m * m; s = s * s * s;
  return vec3(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);
}
// A snap sends out a sound wave, a thin ring of air.
vec2 rings(vec2 p) {
  vec2 e = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec4 R = uRings[i];
    if (R.w <= 0.0) continue;
    vec2 d = p - R.xy;
    float l = length(d) + 1e-5, w = 0.0035 + 0.01 * R.z, x = (l - R.z) / w;
    e += d / l * x * exp(-x * x) * R.w;
  }
  return e;
}
vec3 field(vec2 p, vec2 dq, float r) {
  vec4 g = texture(uGrad, p);
  // Light bends toward the cooler air, against the slope of the heat.
  vec2 eps = -g.xy + rings(p);
  // The lamp lights the mirror a little unevenly.
  float lit = 1.0 - 0.1 * r * r + 0.03 * dq.x;
  vec3 c;
  if (uMode == 1) {
    // The colour filter turns the bend direction into a hue.
    // Right is amber, left is blue, up is green, down is rose.
    vec2 e2 = eps * uK;
    float m = length(e2), k = 1.0 - exp(-1.4 * m);
    vec2 dir = e2 / max(m, 1e-6);
    vec2 hue = vec2(dir.x * 0.2588 - dir.y * 0.9659, dir.x * 0.9659 + dir.y * 0.2588);
    vec2 ab = mix(vec2(-0.009, -0.034), hue * 0.16, smoothstep(0.0, 0.45, k));
    c = max(oklab(vec3((0.3 + 0.56 * k) * lit, ab)), 0.0);
  } else if (uMode == 2) {
    // No knife: a hot core spreads light outward.
    // So the core darkens and its rims brighten.
    float I = 0.72 + 0.28 * tanh(g.z * uK * 4.0);
    float L = mix(0.1, 0.97, I) * lit;
    c = vec3(L * L * L) * vec3(1.0, 0.975, 0.93);
  } else {
    // The knife takes the light bent one way and passes the rest.
    float I = 0.5 + 0.5 * tanh(2.0 * dot(eps, uKnife) * uK);
    float L = (0.1 + 0.86 * pow(I, 0.8)) * lit;
    c = vec3(L * L * L) * vec3(0.985, 1.0, 1.04);
  }
  c *= 1.0 + (ih(gl_FragCoord.xy) - 0.5) * uGrain;
  // Dust on the mirror: small rings, lit on the knife side.
  vec2 cell = p * 7.0, ci = floor(cell);
  if (h21(ci) > 0.7) {
    vec2 cp = (ci + 0.2 + 0.6 * vec2(h21(ci + 3.7), h21(ci + 8.1))) / 7.0;
    vec2 dd = (p - cp) * uSize;
    float l = length(dd), rad = (1.0 + 2.2 * h21(ci + 1.9)) * uDpr;
    float ring = exp(-pow((l - rad) / (0.8 * uDpr), 2.0));
    c *= 1.0 - 0.12 * ring + 0.1 * ring * dot(dd / max(l, 1e-3), uKnife);
  }
  // The source blocks the light.
  // A fine fringe rims its edge.
  float d = body(p) * uSize;
  float cover = 1.0 - smoothstep(-0.7, 0.7, d);
  vec2 nrm = vec2(dFdx(d), dFdy(d));
  nrm /= max(length(nrm), 1e-4);
  float fringe = exp(-max(d, 0.0) / (1.8 * uDpr)) * (1.0 - cover);
  c *= 1.0 + 0.3 * fringe * (uMode == 2 ? 0.6 : dot(nrm, uKnife));
  c = mix(c, uShade, cover);
  // The flame lights itself: dim base, bright body, soft halo.
  float lean = 0.0;
  if (uFlame.z > 1e-4) {
    float v;
    lean = leanNow();
    float f = flame(p, lean, v);
    vec3 hot = vec3(1.0, 0.93, 0.78);
    float core = smoothstep(-0.05, 0.3, v) * (1.0 - smoothstep(0.7, 1.0, v));
    c = mix(c, hot * (0.5 + 1.4 * core), f * uFlameA);
    vec2 fd = (p - uFlame.xy - vec2(lean * 0.3, uFlame.z * 0.35)) / vec2(uFlame.w * 2.4, uFlame.z * 0.8);
    c += hot * exp(-dot(fd, fd) * 0.8) * uGlow * 0.2;
  }
  if (uKind == 0) {
    // The wick shows dark inside the flame.
    float dw = (sdSeg(p, vec2(0.5, 0.233), vec2(0.5013 + lean * 0.25, 0.2545)) - 0.0012) * uSize;
    c = mix(c, uShade, (1.0 - smoothstep(-0.6 * uDpr, 0.6 * uDpr, dw)) * 0.88);
  }
  // An ember glows on the wick after the flame dies.
  if (uEmber.w > 0.0) {
    vec2 e = (p - uEmber.xy) * uSize / uDpr;
    c += vec3(1.0, 0.42, 0.12) * exp(-dot(e, e) / 5.0) * uEmber.w * 1.6;
  }
  return c;
}
void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 dq = (px - uDisc.xy) / uDisc.z;
  float r = length(dq), e = 1.0 / uDisc.z;
  vec3 col = uStage;
  // The mirror cell: a dim ring holds the glass.
  float cell = smoothstep(1.0 + e, 1.0 + 2.5 * e, r) * (1.0 - smoothstep(1.04, 1.04 + 1.5 * e, r));
  col = mix(col, uStage * 2.4 + 0.003, cell);
  if (r < 1.0 + 2.0 * e) {
    vec3 f = field((px - uOrg) / uSize, dq, r);
    col = mix(col, f, 1.0 - smoothstep(1.0 - e, 1.0 + e, r));
  }
  o = vec4(ouDither(ouSrgb(ouKnee(col)), px), 1.0);
}`;
const COPY = `
uniform sampler2D uSrc;
void main() { o = texture(uSrc, vUv); }`;

const advVelP = program(ADV_VEL), curlP = program(CURL), forceP = program(FORCE), divP = program(DIV);
const jacP = program(JACOBI), projP = program(PROJECT), advTP = program(ADV_T), backTP = program(BACK_T);
const heatP = program(HEAT), gradP = program(GRAD), compP = program(COMPOSITE), copyP = program(COPY);

/* ---------- sim state ---------- */
// The disc radius in domain units.
// The domain is a square round the disc.
const DISC = 0.46, SIM_DT = 1 / 60, HAND_R = 0.03;
// Per level: velocity grid, cap on the heat grid, pressure passes.
const LEVELS = [
  { n: 160, cap: 512, iters: 16 },
  { n: 256, cap: 1024, iters: 24 },
  { n: 256, cap: 1024, iters: 30 },
];
type Config = { n: number; m: number; iters: number };
let cfg: Config = null!;
let vel: Target[] = [], prs: Target[] = [], tmp: Target[] = [], curl: Target = null!, div: Target = null!, tHat: Target = null!, tBack: Target = null!, grad: Target = null!;
// Resamples a field into a new size.
// So a level change keeps the plume.
function resample(old: Target | undefined, w: number, h: number, fmt: Format) {
  const x = target(w, h, fmt);
  if (old) run(copyP, x, p => bind(p, 'uSrc', 0, old));
  drop(old);
  return x;
}
function build() {
  const L = LEVELS[D.level];
  const disc = 2 * lay.R * lay.dpr;
  const m = clamp(Math.round((disc * 0.85) / 64) * 64, 384, L.cap);
  const next = { n: L.n, m, iters: L.iters };
  if (cfg && cfg.n === next.n && cfg.m === next.m) { cfg = next; return; }
  const { n } = next;
  vel = [resample(vel[0], n, n, 'rg'), resample(vel[1], n, n, 'rg')];
  prs = [resample(prs[0], n, n, 'r'), resample(prs[1], n, n, 'r')];
  tmp = [resample(tmp[0], m, m, 'r'), resample(tmp[1], m, m, 'r')];
  [curl, div, tHat, tBack, grad].forEach(drop);
  curl = target(n, n, 'r');
  div = target(n, n, 'r');
  tHat = target(m, m, 'r');
  tBack = target(m, m, 'r');
  grad = target(m, m, 'rgba');
  cfg = next;
}
function clearSim() {
  for (const x of [...vel, ...prs, ...tmp]) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
}

/* ---------- the source ---------- */
const KIND: Record<Source, number> = { candle: 0, cup: 1, iron: 2, match: 3 };
// The match stick, as the shader draws it.
const M0: Vec2 = [0.457, -0.14], M1: Vec2 = [0.5, 0.222];
const MD: Vec2 = (() => { const dx = M1[0] - M0[0], dy = M1[1] - M0[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; })();
const IRON_TIP: Vec2 = [0.465, 0.262];
// on is true while the source burns or heats.
// flame and heat run from 0 to 1.
// ember glows for a short time after a flame dies.
const st = { on: true, dying: '', gutterT: 0, flame: 1, heat: 0, ember: 0, burnT: 0, burn: 0, char: 0, flare: 0 };
// The flame as the shaders get it: base, size, heat and brightness.
const fl = { x: 0.5, y: 0.247, h: 0, w: 0.0105, T: 1, A: 0 };
// After 90 s with no input, a lit source dies down.
// Then the air settles and the page sleeps.
const IDLE_AFTER = 90000, CALM = 8;
let lastInput = performance.now(), disturb = 0, pendingLight = -1, tickT = 3;
// Smooth value noise for flicker, 0 to 1.
const NT = Float32Array.from({ length: 256 }, () => Math.random());
function vn(t: number) {
  const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f);
  return NT[i & 255] + (NT[(i + 1) & 255] - NT[i & 255]) * s;
}
const matchHead = (): Vec2 => [M1[0] - MD[0] * st.burn + MD[0] * 0.004, M1[1] - MD[1] * st.burn + MD[1] * 0.004];
// Where the heat starts: the point a snap aims at.
function sourcePoint(): Vec2 {
  if (src === 'candle') return [0.5, 0.27];
  if (src === 'cup') return [0.5, 0.28];
  if (src === 'iron') return IRON_TIP;
  return matchHead();
}
// A fresh source of the picked kind.
function fresh() {
  Object.assign(st, { on: false, dying: '', gutterT: 0, flame: 0, heat: src === 'cup' ? 0.6 : 0, ember: 0, burnT: 0, burn: 0, char: 0, flare: 0 });
}
function light() {
  st.on = true;
  st.dying = '';
  st.gutterT = 0;
  if (src === 'candle') { st.ember = 0; lightSound(); }
  else if (src === 'match') { Object.assign(st, { burnT: 0, burn: 0, char: 0, flame: 0, flare: 0, ember: 0 }); strikeSound(); }
  else if (src === 'cup') { st.heat = Math.max(st.heat, 0.5); cupSound(); }
  else ironSound();
  wake();
}
function goOut() {
  st.on = false;
  st.dying = '';
  st.flame = 0;
  st.ember = 1;
  if (src === 'match') st.char = 1;
  outSound();
}
function sourceFrame(dt: number, nowMs: number) {
  const idle = nowMs - lastInput > IDLE_AFTER && !reduced();
  if (src === 'candle') {
    if (st.on) {
      if (idle && !st.dying) st.dying = 'gutter';
      if (st.dying === 'blow') st.flame -= dt / 0.22;
      else if (st.dying === 'gutter') { st.gutterT += dt; st.flame -= (dt / 4) * (st.gutterT > 2.5 ? 2.2 : 0.4); }
      else st.flame = Math.min(1, st.flame + dt / 0.6);
      if (st.flame <= 0) goOut();
    }
  } else if (src === 'match') {
    if (st.on) {
      st.burnT += dt;
      const t = st.burnT;
      st.flare = t < 0.12 ? 0 : Math.exp(-(t - 0.12) / 0.25);
      st.burn = 0.055 * clamp((t - 0.6) / 14);
      st.char = clamp((t - 0.3) / 1.2);
      if (st.dying === 'blow') st.flame -= dt / 0.18;
      else st.flame = t < 0.12 ? 0 : t < 15 ? Math.min(1, (t - 0.12) / 0.06) : 1 - (t - 15) / 2.2;
      if (t > 0.2 && st.flame <= 0) goOut();
    }
  } else {
    // The cup cools and the iron's station sleeps when left alone.
    if (st.on && idle) st.on = false;
    st.heat += ((st.on ? 1 : 0) - st.heat) * (1 - Math.exp(-dt / (st.on ? 1.4 : src === 'cup' ? 7 : 5)));
    if (!st.on && st.heat < 0.004) st.heat = 0;
  }
  st.flame = clamp(st.flame);
  st.ember = Math.max(0, st.ember - dt / 5);
  // Blowing for most of a second puts a flame out.
  if (blowing && blowT > 0.9 && st.on && st.flame > 0 && (src === 'candle' || src === 'match')) st.dying = 'blow';
  // The flame as drawn: a slow flicker, more when the air moves.
  const t = time, calm = reduced() ? 0 : 1;
  let k = 1 + calm * (0.04 * (vn(t * 2.1) - 0.5) + 0.025 * (vn(t * 6.7 + 11) - 0.5) + disturb * 0.35 * (vn(t * 14 + 5) - 0.5));
  if (st.dying === 'gutter') k *= 0.7 + 0.6 * vn(t * 9 + 5);
  const jx = calm * (0.0009 * (vn(t * 1.7 + 3) - 0.5) + disturb * 0.0018 * (vn(t * 4.3 + 1) - 0.5));
  if (src === 'candle') {
    Object.assign(fl, { x: 0.5 + jx, y: 0.247, h: 0.07 * st.flame * k, w: 0.0105 * (0.6 + 0.4 * st.flame), T: st.flame, A: clamp(st.flame * 1.5) });
  } else if (src === 'match') {
    const [hx, hy] = matchHead();
    Object.assign(fl, { x: hx + jx, y: hy - 0.006, h: 0.056 * st.flame * k * (1 + 1.1 * st.flare), w: 0.0115 * (1 + 0.6 * st.flare), T: st.flame, A: clamp(st.flame * 1.5) });
  } else fl.h = 0;
  if (fl.h < 0.002) fl.h = 0;
  // The iron's relay ticks now and then.
  if (src === 'iron' && st.on && (tickT -= dt) < 0) { tickT = 2.5 + 3 * Math.random(); tickSound(); }
}

/* ---------- the hand ---------- */
// The pointer is a hand that pushes the air.
// A hand held still warms the air round it.
const hand = { on: false, x: 0.5, y: 0.5, px: 0.5, py: 0.5, vx: 0, vy: 0, warm: 0, at: 0 };
function handAt(u: number, v: number, t: number, jump: boolean) {
  if (!hand.on || jump) {
    hand.x = hand.px = u; hand.y = hand.py = v; hand.vx = hand.vy = 0;
  } else {
    const dts = Math.max(0.008, (t - hand.at) / 1000);
    hand.vx = lerp(hand.vx, (u - hand.x) / dts, 0.5);
    hand.vy = lerp(hand.vy, (v - hand.y) / dts, 0.5);
    const s = Math.hypot(hand.vx, hand.vy);
    if (s > 2.2) { hand.vx *= 2.2 / s; hand.vy *= 2.2 / s; }
    hand.x = u; hand.y = v;
  }
  hand.on = true;
  hand.at = t;
  poke();
}
function handFrame(dt: number, nowMs: number) {
  // A pointer that stops moving stops pushing at once.
  if (nowMs - hand.at > 50) { const k = Math.exp(-dt / 0.05); hand.vx *= k; hand.vy *= k; }
  // A mouse that rests for 20 s withdraws the hand.
  if (hand.on && !press && nowMs - hand.at > 20000) hand.on = false;
  const speed = Math.hypot(hand.vx, hand.vy);
  const goal = !hand.on ? 0 : speed < 0.06 ? 1 : 0.3;
  const tau = !hand.on ? 0.5 : goal > hand.warm ? 1.6 : 0.7;
  hand.warm += (goal - hand.warm) * (1 - Math.exp(-dt / tau));
  if (!hand.on && hand.warm < 0.005) hand.warm = 0;
  // A hand that moves near the flame shakes it.
  const [sx, sy] = sourcePoint();
  const dh = hand.on ? Math.hypot(hand.x - sx, hand.y - sy) : 9;
  const near = Math.exp(-(dh * dh) / 0.0081) * Math.min(1, speed / 0.7);
  disturb += (Math.min(1.5, near + blowS * 1.2) - disturb) * (1 - Math.exp(-dt / 0.12));
}

/* ---------- the breath and the snap ---------- */
let blowing = false, blowT = 0, blowS = 0;
type Ring = { x: number; y: number; t: number };
const rings: Ring[] = [];
const RING_C = 1.5;
function snap(u: number, v: number) {
  if (!reduced()) rings.push({ x: u, y: v, t: 0 });
  if (rings.length > 4) rings.shift();
  snapSound(clamp((u - 0.5) * 2, -1, 1) * 0.6);
  // A snap lights a dead source when its wave arrives.
  const spent = src === 'match' ? !st.on || st.burnT > 15 || st.dying : !st.on || st.dying;
  if (spent && pendingLight < 0) {
    const [sx, sy] = sourcePoint();
    pendingLight = reduced() ? 0 : Math.min(0.45, Math.hypot(u - sx, v - sy) / RING_C);
  }
  poke();
}

/* ---------- sound ---------- */
const kit = audioKit({ gain: 0.5 });
const jit: (x: number) => number = x => 1 + (Math.random() * 2 - 1) * x;
function noiseSrc(ac: AudioContext, loop = false) {
  const s = ac.createBufferSource();
  s.buffer = kit.noise;
  s.loop = loop;
  return s;
}
// A short noise burst through one filter.
function burst(ac: AudioContext, at: number, { f, q = 1, dur, level, type = 'bandpass', attack = 0.002, pan = 0 }: { f: number; q?: number; dur: number; level: number; type?: BiquadFilterType; attack?: number; pan?: number }) {
  const s = noiseSrc(ac), flt = ac.createBiquadFilter(), g = ac.createGain(), pn = ac.createStereoPanner();
  flt.type = type;
  flt.frequency.value = f * jit(0.1);
  flt.Q.value = q;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level * jit(0.15), at + attack);
  g.gain.exponentialRampToValueAtTime(1e-4, at + attack + dur);
  pn.pan.value = pan;
  s.connect(flt).connect(g).connect(pn).connect(kit.out as GainNode);
  s.start(at, Math.random() * Math.max(0, (kit.noise as AudioBuffer).duration - dur - 0.05), dur + attack + 0.03);
}
// A noise swell whose filter sweeps from f0 to f1.
function sweep(ac: AudioContext, at: number, { f0, f1, dur, level, type = 'lowpass', q = 0.8 }: { f0: number; f1: number; dur: number; level: number; type?: BiquadFilterType; q?: number }) {
  const s = noiseSrc(ac, true), flt = ac.createBiquadFilter(), g = ac.createGain();
  flt.type = type;
  flt.Q.value = q;
  flt.frequency.setValueAtTime(f0, at);
  flt.frequency.exponentialRampToValueAtTime(f1, at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
  s.connect(flt).connect(g).connect(kit.out as GainNode);
  s.start(at);
  s.stop(at + dur + 0.05);
}
// A struck ceramic partial: a sine with a quick fall.
function tink(ac: AudioContext, at: number, { f, dur, level }: { f: number; dur: number; level: number }) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.value = f * jit(0.01);
  g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
  o.connect(g).connect(kit.out as GainNode);
  o.start(at);
  o.stop(at + dur + 0.02);
}
const live = () => { const ac = kit.live(); return ac && kit.noise ? ac : null; };
function snapSound(pan: number) {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.005;
  burst(ac, at, { f: 2900, q: 1.3, dur: 0.012, level: 0.5, pan });
  burst(ac, at, { f: 1100, q: 2, dur: 0.03, level: 0.12, pan });
}
function strikeSound() {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.01;
  // The head scrapes the strip, then the flare whooshes up.
  for (let i = 0; i < 9; i++) burst(ac, at + i * 0.013 * jit(0.3), { f: 2400 + 2600 * Math.random(), q: 2.5, dur: 0.008, level: 0.1 + 0.03 * i });
  sweep(ac, at + 0.12, { f0: 260, f1: 1700, dur: 0.55, level: 0.16 });
}
function lightSound() {
  const ac = live();
  if (ac) sweep(ac, ac.currentTime + 0.01, { f0: 140, f1: 700, dur: 0.35, level: 0.1 });
}
function outSound() {
  const ac = live();
  if (ac) burst(ac, ac.currentTime + 0.01, { f: 520, type: 'lowpass', q: 0.7, dur: 0.14, level: 0.12, attack: 0.01 });
}
function cupSound() {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.01;
  tink(ac, at, { f: 2350, dur: 0.32, level: 0.05 });
  tink(ac, at, { f: 3420, dur: 0.2, level: 0.022 });
}
function ironSound() {
  const ac = live();
  if (!ac) return;
  const at = ac.currentTime + 0.01;
  burst(ac, at, { f: 3200, q: 4, dur: 0.004, level: 0.2 });
  burst(ac, at + 0.06, { f: 2700, q: 4, dur: 0.004, level: 0.14 });
}
function tickSound() {
  const ac = live();
  if (ac) burst(ac, ac.currentTime + 0.01, { f: 2600, q: 5, dur: 0.004, level: 0.07 });
}
// Two held voices: the flame's flutter and the breath.
type FlutterVoice = { lp: BiquadFilterNode; g: GainNode };
type BreathVoice = { bp: BiquadFilterNode; g: GainNode };
let flut: FlutterVoice | null = null, breath: BreathVoice | null = null;
function flutterVoice(ac: AudioContext) {
  const s = noiseSrc(ac, true), lp = ac.createBiquadFilter(), g = ac.createGain();
  lp.type = 'lowpass';
  lp.frequency.value = 380;
  lp.Q.value = 0.9;
  g.gain.value = 0;
  s.connect(lp).connect(g).connect(kit.out as GainNode);
  s.start();
  return { lp, g };
}
function breathVoice(ac: AudioContext) {
  const s = noiseSrc(ac, true), bp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), g = ac.createGain();
  bp.type = 'bandpass';
  bp.frequency.value = 1100;
  bp.Q.value = 0.6;
  hp.type = 'highpass';
  hp.frequency.value = 280;
  g.gain.value = 0;
  s.connect(bp).connect(hp).connect(g).connect(kit.out as GainNode);
  s.start();
  return { bp, g };
}
function hearFrame() {
  const ac = live();
  if (!ac) return;
  const now = ac.currentTime;
  // A still flame is almost silent.
  // Moving air makes it flutter.
  const lit = src === 'candle' || src === 'match' ? fl.A : 0;
  if (lit > 0.001 || flut) {
    flut ||= flutterVoice(ac);
    const flick = 0.55 + 0.9 * vn(time * 12.7 + 4);
    flut.g.gain.setTargetAtTime(lit * (0.012 + 0.2 * disturb) * flick * (1 + 2 * st.flare), now, 0.03);
    flut.lp.frequency.setTargetAtTime(320 + 700 * disturb + 900 * st.flare, now, 0.06);
  }
  if (blowS > 0.001 || breath) {
    breath ||= breathVoice(ac);
    breath.g.gain.setTargetAtTime(0.2 * blowS * (0.8 + 0.4 * vn(time * 7 + 2)), now, 0.04);
    breath.bp.frequency.setTargetAtTime(900 + 500 * vn(time * 3.1), now, 0.08);
  }
}
function hush() {
  const ac = kit.ac;
  if (!ac) return;
  flut?.g.gain.setTargetAtTime(0, ac.currentTime, 0.05);
  breath?.g.gain.setTargetAtTime(0, ac.currentTime, 0.05);
}

/* ---------- layout ---------- */
// The disc sits in the middle of the stage.
let lay = { w: 1, h: 1, dpr: 1, cx: 0.5, cy: 0.5, R: 1, S: 1 };
const D = detail({ maxDpr: 2, budget: 2.6e6, onChange: () => { layout(); if (ready) render(); } });
function layout() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  const dpr = D.dpr(w, h);
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  // The disc stays under the top row of controls.
  // A short stage shrinks the disc.
  const top = COARSE ? 56 : 44;
  const R = Math.max(40, Math.min(w * 0.46, h * 0.45, (h - top - 8) / 2));
  lay = { w, h, dpr: canvas.width / w, cx: w / 2, cy: Math.max(h / 2, top + R), R, S: R / DISC };
  build();
}
const local: (e: PointerEvent) => Vec2 = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const toDomain = (x: number, y: number): Vec2 => [(x - lay.cx) / lay.S + 0.5, (lay.cy - y) / lay.S + 0.5];

/* ---------- step ---------- */
const ringU = new Float32Array(16);
let time = 0, calmT = 0;
function setScene(p: Program) {
  gl.uniform1i(p.u('uKind'), KIND[src]);
  gl.uniform4f(p.u('uFlame'), fl.x, fl.y, fl.h, fl.w);
  gl.uniform2f(p.u('uMatch'), st.burn, st.char);
  gl.uniform1f(p.u('uHeat'), st.heat);
  gl.uniform1f(p.u('uTime'), time);
}
const emberAt = (): Vec2 => (src === 'match' ? matchHead() : [0.5013, 0.2545]);
function setHand(p: Program, a: Vec2, b: Vec2) {
  gl.uniform4f(p.u('uHand'), a[0], a[1], b[0], b[1]);
  gl.uniform4f(p.u('uHandV'), hand.vx, hand.vy, HAND_R, hand.on ? 1 : 0);
  // A breath comes in puffs.
  // Its aim wanders a little.
  const by = (src === 'iron' ? 0.27 : src === 'cup' ? 0.3 : fl.y + 0.02) + 0.03 * (vn(time * 3.7 + 7) - 0.5);
  gl.uniform4f(p.u('uBlow'), blowS * (0.6 + 0.7 * vn(time * 6.3 + 1)), by, 0.034, 0);
  const puff = src === 'match' ? matchHead() : [0, 0];
  gl.uniform4f(p.u('uPuff'), puff[0], puff[1], 0.02, src === 'match' ? st.flare : 0);
}
// One fixed step of the air: velocity, pressure, then heat.
function step(dt: number, a: Vec2, b: Vec2, fade: number) {
  const { n, iters } = cfg, h = 1 / n;
  const swapV = () => { vel = [vel[1], vel[0]]; };
  run(advVelP, vel[1], p => {
    bind(p, 'uVel', 0, vel[0]);
    gl.uniform1f(p.u('uDt'), dt);
    gl.uniform1f(p.u('uDamp'), 0.25 + 3 * fade);
  });
  swapV();
  run(curlP, curl, p => { bind(p, 'uVel', 0, vel[0]); gl.uniform1f(p.u('uH'), h); });
  run(forceP, vel[1], p => {
    bind(p, 'uVel', 0, vel[0]);
    bind(p, 'uCurl', 1, curl);
    bind(p, 'uTmp', 2, tmp[0]);
    setScene(p);
    setHand(p, a, b);
    gl.uniform1f(p.u('uDt'), dt);
    gl.uniform1f(p.u('uH'), h);
    gl.uniform1f(p.u('uCurlK'), setting('curl') as number ?? 1.2);
    gl.uniform1f(p.u('uLift'), setting('lift') as number ?? 1);
    gl.uniform1f(p.u('uJet'), 0.3 * fl.T);
    // The draught wanders over twenty seconds or so.
    gl.uniform2f(p.u('uDraft'), 0.03 * (vn(time * 0.05 + 2) - 0.5), 0.05);
  });
  swapV();
  run(divP, div, p => { bind(p, 'uVel', 0, vel[0]); gl.uniform1f(p.u('uH'), h); });
  for (let i = 0; i < iters; i++) {
    run(jacP, prs[1], p => { bind(p, 'uP', 0, prs[0]); bind(p, 'uDiv', 1, div); });
    prs = [prs[1], prs[0]];
  }
  run(projP, vel[1], p => { bind(p, 'uP', 0, prs[0]); bind(p, 'uVel', 1, vel[0]); gl.uniform1f(p.u('uH'), h); });
  swapV();
  run(advTP, tHat, p => { bind(p, 'uT', 0, tmp[0]); bind(p, 'uVel', 1, vel[0]); gl.uniform1f(p.u('uDt'), dt); });
  run(backTP, tBack, p => { bind(p, 'uHat', 0, tHat); bind(p, 'uVel', 1, vel[0]); gl.uniform1f(p.u('uDt'), dt); });
  run(heatP, tmp[1], p => {
    bind(p, 'uT', 0, tmp[0]);
    bind(p, 'uHat', 1, tHat);
    bind(p, 'uBack', 2, tBack);
    bind(p, 'uVel', 3, vel[0]);
    setScene(p);
    setHand(p, a, b);
    gl.uniform1f(p.u('uDt'), dt);
    gl.uniform1f(p.u('uCool'), 0.06 + 2.5 * fade);
    gl.uniform1f(p.u('uFlameT'), fl.T);
    gl.uniform1f(p.u('uHandT'), hand.on ? 0.2 * hand.warm : 0);
    const [ex, ey] = emberAt();
    gl.uniform4f(p.u('uEmber'), ex, ey, 0, st.ember);
  });
  tmp = [tmp[1], tmp[0]];
}

/* ---------- render ---------- */
const STAGE = linFit(0.07, 0.006, 260) as Vec3;
const SHADE: Record<Filter, Vec3> = { knife: linFit(0.06, 0.004, 260) as Vec3, colour: linFit(0.08, 0.02, 260) as Vec3, shadow: linFit(0.2, 0.01, 80) as Vec3 };
const MODE: Record<Filter, number> = { knife: 0, colour: 1, shadow: 2 };
function render() {
  run(gradP, grad, p => { bind(p, 'uT', 0, tmp[0]); gl.uniform2f(p.u('uTexel'), 1 / cfg.m, 1 / cfg.m); });
  const mode = setting('filter') as Filter || 'knife', d = lay.dpr;
  rings.forEach((r, i) => ringU.set([r.x, r.y, RING_C * r.t, 110 * Math.exp(-r.t * 2.4)], i * 4));
  ringU.fill(0, rings.length * 4);
  const ang = ((setting('angle') as number ?? 0) * Math.PI) / 180;
  run(compP, null, p => {
    bind(p, 'uGrad', 0, grad);
    bind(p, 'uVel', 1, vel[0]);
    setScene(p);
    gl.uniform2f(p.u('uOrg'), (lay.cx - lay.S / 2) * d, (lay.h - lay.cy - lay.S / 2) * d);
    gl.uniform1f(p.u('uSize'), lay.S * d);
    gl.uniform3f(p.u('uDisc'), lay.cx * d, (lay.h - lay.cy) * d, lay.R * d);
    gl.uniform2f(p.u('uKnife'), Math.cos(ang), Math.sin(ang));
    gl.uniform3f(p.u('uStage'), ...STAGE);
    gl.uniform3f(p.u('uShade'), ...SHADE[mode]);
    // The slider spans six stops of sensitivity.
    gl.uniform1f(p.u('uK'), 0.013 * 2 ** ((sens - 0.5) * 6));
    gl.uniform1f(p.u('uGrain'), setting('grain') as number ?? 0.03);
    gl.uniform1f(p.u('uDpr'), d);
    gl.uniform1f(p.u('uFlameA'), fl.A);
    gl.uniform1f(p.u('uGlow'), fl.A);
    gl.uniform1i(p.u('uMode'), MODE[mode]);
    gl.uniform4fv(p.u('uRings'), ringU);
    const [ex, ey] = emberAt();
    gl.uniform4f(p.u('uEmber'), ex, ey, 0, st.ember);
  });
}

/* ---------- frame loop ---------- */
// The loop runs while heat or a hand moves the air.
// When the air settles, the loop sleeps.
let raf = 0, last = 0, acc = 0, visible = !document.hidden, ready = false;
function wake() {
  if (!raf && visible && ready) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function poke() { lastInput = performance.now(); calmT = 0; wake(); }
// Anything that still feeds or moves the air keeps the loop awake.
function busy() {
  return st.on || st.flame > 0 || st.ember > 0 || st.heat > 0 || hand.on || hand.warm > 0.01
    || blowing || blowS > 0.01 || rings.length > 0 || pendingLight >= 0;
}
function frame(now: number) {
  raf = 0;
  let again: boolean | Press | null = false;
  try {
    const raw = Math.max(0, (now - last) / 1000);
    last = now;
    D.frame(raw);
    const dt = Math.min(raw, 0.05);
    time += dt;
    handFrame(dt, now);
    if (blowing) blowT += dt;
    blowS += ((blowing ? 1 : 0) - blowS) * (1 - Math.exp(-dt / (blowing ? 0.15 : 0.25)));
    if (!blowing && blowS < 0.005) blowS = 0;
    if (pendingLight >= 0 && (pendingLight -= dt) < 0) light();
    for (let i = rings.length - 1; i >= 0; i--) if ((rings[i].t += dt) > 1.2) rings.splice(i, 1);
    sourceFrame(dt, now);
    hearFrame();
    calmT = busy() ? 0 : calmT + dt;
    const fade = clamp(calmT / CALM) ** 2;
    // Reduced motion runs the air at half pace.
    acc += dt * (setting('pace') as number ?? 1) * (reduced() ? 0.5 : 1);
    const steps = Math.min(3, Math.floor(acc / SIM_DT));
    acc = steps === 3 ? 0 : acc - steps * SIM_DT;
    const a: Vec2 = [hand.px, hand.py], b: Vec2 = [hand.x, hand.y];
    for (let i = 0; i < steps; i++) step(SIM_DT, lerpP(a, b, i / steps), lerpP(a, b, (i + 1) / steps), fade);
    if (steps) { hand.px = hand.x; hand.py = hand.y; render(); }
    if (calmT >= CALM && !reduced()) { clearSim(); render(); }
    // Reduced motion: the air moves only while a hand works it.
    again = reduced() ? press || blowing || blowS > 0.01 || now - lastInput < 4000 || pendingLight >= 0 : calmT < CALM;
  } finally {
    if (again && visible) raf = requestAnimationFrame(frame);
    else { hush(); kit.rest(() => !raf); }
  }
}
const lerpP = (a: Vec2, b: Vec2, t: number): Vec2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/* ---------- pointer ---------- */
// A short press with almost no movement is a snap.
type Press = { id: number; x: number; y: number; t: number; moved: number; touch: boolean };
let press: Press | null = null;
canvas.addEventListener('pointerdown', e => {
  if (press || e.button > 0) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* A synthetic pointer has no capture. */ }
  const [x, y] = local(e);
  press = { id: e.pointerId, x, y, t: e.timeStamp, moved: 0, touch: e.pointerType === 'touch' };
  handAt(...toDomain(x, y), e.timeStamp, press.touch);
});
canvas.addEventListener('pointermove', e => {
  const [x, y] = local(e);
  if (press && e.pointerId === press.id) press.moved = Math.max(press.moved, Math.hypot(x - press.x, y - press.y));
  else if (press || e.pointerType === 'touch') return;
  handAt(...toDomain(x, y), e.timeStamp, false);
});
function release(e: PointerEvent) {
  if (!press || e.pointerId !== press.id) return;
  const tap = e.type === 'pointerup' && press.moved < 9 && e.timeStamp - press.t < 400;
  const touch = press.touch;
  press = null;
  if (tap) snap(...toDomain(...local(e)));
  // A finger that lifts takes the hand away.
  if (touch) hand.on = false;
  poke();
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('lostpointercapture', release);
canvas.addEventListener('pointerleave', e => { if (!press && e.pointerType !== 'touch') { hand.on = false; poke(); } });

/* ---------- actions ---------- */
act.pick = v => {
  const same = v === src && st.on && !st.dying;
  src = v;
  // A new kind or a spent source starts fresh.
  // The same lit source stays, but a match strikes again.
  if (!same) fresh();
  if (!same || src === 'match') light();
  poke();
};
act.blow = on => {
  blowing = on;
  if (on) blowT = 0;
  poke();
};
act.look = () => { lastInput = performance.now(); if (ready && !raf) render(); };
act.reset = () => {
  clearSim();
  rings.length = 0;
  pendingLight = -1;
  sens = 0.5;
  ui.slider?.set(0.5);
  fresh();
  light();
  poke();
  if (ready && !raf) render();
};

/* ---------- ready ---------- */
// The air runs for three seconds before the first frame.
// So the plume is already up when the intro ends.
layout();
st.flame = 1;
async function warmUp(sec: number) {
  let left = Math.round(sec / SIM_DT);
  while (left > 0) {
    const k = Math.min(left, 20);
    for (let i = 0; i < k; i++) {
      time += SIM_DT;
      sourceFrame(SIM_DT, performance.now());
      step(SIM_DT, [hand.x, hand.y], [hand.x, hand.y], 0);
    }
    left -= k;
    await new Promise(r => setTimeout(r, 0));
  }
}
await warmUp(3.2);
render();
gl.finish();
canvas.classList.add('on');
ready = true;
mark('first-frame');
// Reduced motion holds the first frame still until a hand moves.
lastInput = reduced() ? -1e9 : performance.now();
wake();

new ResizeObserver(() => { layout(); if (ready && !raf) render(); }).observe(stage);
onReducedChange(() => poke());
// A hidden tab stops the loop and the sim clock with it.
whenVisible(stage, v => {
  visible = v;
  if (!v) { cancelAnimationFrame(raf); raf = 0; hush(); kit.rest(() => true); return; }
  // Coming back to a lit source restarts its idle clock.
  if (st.on) lastInput = performance.now();
  wake();
});
