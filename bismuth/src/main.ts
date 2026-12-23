import { initPage, audioKit, whenVisible, fitCanvas, onQuality, quality, reduced } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { detail } from '../../shared/detail.js';
import { TRI_VS, program, linked, target, msTarget, free, bind, tri, onContextLoss } from '../../shared/gl.js';
import type * as Tone from 'tone';
import { OUTPUT } from '../../shared/output.js';

type Vec3 = [number, number, number];
type Matrix = Float32Array | number[];
type Program = ReturnType<typeof program>;
type Target = ReturnType<typeof target>;
type MsTarget = ReturnType<typeof msTarget>;
type Programs = { crystal: Program; pool: Program; bright: Program; blur: Program; star: Program; final: Program };
type Flight = { t: number; x0: number; z0: number; x1: number; z1: number; y1: number; s1: number; up: number };
type Fall = { vx: number; vz: number; vy: number; spin: number };
type CrystalBase = { habit: string; n: number; boxes: number[][]; kids: KidCrystal[]; pose?: number; mat?: Matrix };
type RootCrystal = CrystalBase & { x: number; z: number; size: number; yaw: number; ta: number; tb: number; phase: number; lift: number; liftV: number; spinV: number; melt: number; melting: boolean; scale: number; tumble: number; pulse: number; flight: Flight | null; order: number; parent?: undefined; stacked?: boolean; stackY?: number; fall?: Fall | null; rang?: boolean };
type KidCrystal = CrystalBase & { parent: RootCrystal; local: number[] };
type Crystal = RootCrystal | KidCrystal;
type Ripple = [number, number, number, number];
type Voices = NonNullable<ReturnType<typeof buildVoices>>;
type Play = (voices: Voices, time: number) => void;

const stage = document.getElementById('stage')!;
const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------- bar ---------- */
// Handlers bind once the GL exists.
const act: { harvest(): void; clear(): void; reset(): void; habit?(): void } = { harvest() {}, clear() {}, reset() {} };
let habit = 'spiral', heat = 0.5, argon = false, glints = 0.7, turn = true;
const ui = initPage({ id: 'bismuth', bar: {
  choice: { label: 'Habit', value: 'spiral', options: [
    { value: 'spiral', label: 'Spiral' }, { value: 'hopper', label: 'Hopper' }, { value: 'cluster', label: 'Cluster' },
  ], onPick: v => { habit = v; act.habit?.(); } },
  slider: { label: 'Heat', min: 0, max: 1, step: 0.01, value: heat, onInput: v => { heat = v; poke(); } },
  actions: [{ verb: 'harvest', key: 'H', onPress: () => act.harvest() }, { verb: 'clear', key: 'X', onPress: () => act.clear() }],
  settings: [
    { type: 'choice', id: 'air', label: 'Air', value: 'air', persist: true,
      options: [{ value: 'air', label: 'Air' }, { value: 'argon', label: 'Argon' }], onPick: v => { argon = v === 'argon'; poke(); } },
    { type: 'slider', id: 'glints', label: 'Glints', min: 0, max: 1, step: 0.01, value: glints, persist: true, onInput: v => { glints = v; poke(); } },
    { type: 'toggle', id: 'turn', label: 'Turn', value: true, persist: true, onToggle: v => { turn = v; poke(); } },
  ],
  reset: () => act.reset(),
  quality: true,
  keys: [['click', 'grow the crystal one step'], ['hold', 'grow the crystal fast'], ['circle', 'turn the crystal'], ['release', 'harvest the crystal']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Grow the crystal one step'], ['hold', 'Grow the crystal fast'], ['circle', 'Turn the crystal'], ['release', 'Harvest the crystal'],
    ['space', 'Grow the crystal'], ['H', 'Harvest the crystal'], ['X', 'Clear the tower']],
} });
argon = ui.setting('air')?.value === 'argon';
glints = ui.setting('glints')?.value ?? glints;
turn = ui.setting('turn')?.value ?? turn;

let markReady: () => void = () => {};
const glReady = new Promise<void>(r => { markReady = r; });
const loaded = new Promise<void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, glReady]) });

/* ---------- matrices ---------- */
// Matrices are column-major Float32Arrays, as WebGL reads them.
function perspective(fovy: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function lookAt(e: Vec3, t: Vec3, u: Vec3 = [0, 1, 0]) {
  let z: Vec3 = [e[0] - t[0], e[1] - t[1], e[2] - t[2]];
  const zl = Math.hypot(...z); z = [z[0] / zl, z[1] / zl, z[2] / zl];
  let x: Vec3 = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]];
  const xl = Math.hypot(...x); x = [x[0] / xl, x[1] / xl, x[2] / xl];
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
    -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]);
}
function mul(a: ArrayLike<number>, b: ArrayLike<number>) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
function invert(m: Float32Array) {
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  return new Float32Array([
    (a11 * b11 - a12 * b10 + a13 * b09) * d, (a02 * b10 - a01 * b11 - a03 * b09) * d, (a31 * b05 - a32 * b04 + a33 * b03) * d, (a22 * b04 - a21 * b05 - a23 * b03) * d,
    (a12 * b08 - a10 * b11 - a13 * b07) * d, (a00 * b11 - a02 * b08 + a03 * b07) * d, (a32 * b02 - a30 * b05 - a33 * b01) * d, (a20 * b05 - a22 * b02 + a23 * b01) * d,
    (a10 * b10 - a11 * b08 + a13 * b06) * d, (a01 * b08 - a00 * b10 - a03 * b06) * d, (a30 * b04 - a31 * b02 + a33 * b00) * d, (a21 * b02 - a20 * b04 - a23 * b00) * d,
    (a11 * b07 - a10 * b09 - a12 * b06) * d, (a00 * b09 - a01 * b07 + a02 * b06) * d, (a31 * b01 - a30 * b03 - a32 * b00) * d, (a20 * b03 - a21 * b01 + a22 * b00) * d,
  ]);
}
// The pose matrix: translate, yaw, two tilts, uniform scale.
function pose(x: number, y: number, z: number, yaw: number, ta: number, tb: number, s: number) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), ca = Math.cos(ta), sa = Math.sin(ta), cb = Math.cos(tb), sb = Math.sin(tb);
  // R = Ry * Rx * Rz, with the columns written out.
  const c0 = [cy * cb + sy * sa * sb, ca * sb, -sy * cb + cy * sa * sb];
  const c1 = [-cy * sb + sy * sa * cb, ca * cb, sy * sb + cy * sa * cb];
  const c2 = [sy * ca, -sa, cy * ca];
  return [c0[0] * s, c0[1] * s, c0[2] * s, 0, c1[0] * s, c1[1] * s, c1[2] * s, 0, c2[0] * s, c2[1] * s, c2[2] * s, 0, x, y, z, 1];
}

/* ---------- thin film spectrum ---------- */
// Sixteen wavelengths span 400 to 700 nm.
const NL = 16;
const LAMBDA = Array.from({ length: NL }, (_, i) => 400 + i * 20);
// A multi-lobe Gaussian fit of the CIE 1931 curves (Wyman, Sloan, Shirley).
const g = (l: number, mu: number, s1: number, s2: number) => Math.exp(-0.5 * ((l - mu) / (l < mu ? s1 : s2)) ** 2);
const cie = (l: number): Vec3 => [
  1.056 * g(l, 599.8, 37.9, 31) + 0.362 * g(l, 442, 16, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2),
  0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1),
  1.217 * g(l, 437, 11.8, 36) + 0.681 * g(l, 459, 26, 13.8),
];
// Each wavelength gets linear sRGB weights; a flat spectrum sums to white.
const SPEC = LAMBDA.map(l => {
  const [X, Y, Z] = cie(l);
  return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
});
const sum = SPEC.reduce((s, w) => [s[0] + w[0], s[1] + w[1], s[2] + w[2]], [0, 0, 0]);
const WEIGHTS = SPEC.flatMap(w => [w[0] / sum[0], w[1] / sum[1], w[2] / sum[2]]);
// The oxide meets bismuth: a complex amplitude, a little stronger in the red.
const R23 = LAMBDA.flatMap(l => {
  const m = 0.6 + 0.12 * (l - 400) / 300, ph = Math.PI - 0.62;
  return [m * Math.cos(ph), m * Math.sin(ph)];
});

/* ---------- shaders ---------- */
const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;
// Shared GLSL: the film, the light around the scene, and noise.
const LIGHT = `
uniform vec3 uW[${NL}];
uniform vec2 uR[${NL}];
uniform float uLam[${NL}];
uniform float uGlint;
uniform float uHeat;
const float NF = 2.4;
// Two-interface Airy reflectance, summed over the spectrum.
vec3 film(float d, float cosI) {
  float cosT = sqrt(1.0 - (1.0 - cosI * cosI) / (NF * NF));
  float r12 = (cosI - NF * cosT) / (cosI + NF * cosT);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < ${NL}; i++) {
    float del = 12.566371 * NF * d * cosT / uLam[i];
    vec2 e = vec2(cos(del), -sin(del));
    vec2 r = vec2(uR[i].x * e.x - uR[i].y * e.y, uR[i].x * e.y + uR[i].y * e.x);
    vec2 num = vec2(r12, 0.0) + r;
    vec2 den = vec2(1.0, 0.0) + r12 * r;
    acc += uW[i] * (dot(num, num) / dot(den, den));
  }
  return max(acc, 0.0);
}
// The key light: a long strip, low over the far side of the pool.
// A narrow stage swings it toward the centre, so it stays in frame.
uniform vec3 KEY;
const vec3 FILL = vec3(0.86, 0.22, 0.46);
// Studio 1 is the crystals' light tent; studio 0 is what the pool sees.
vec3 env(vec3 r, float studio) {
  vec3 L = normalize(KEY);
  vec3 S = normalize(cross(L, vec3(0.0, 1.0, 0.0)));
  vec3 Nn = normalize(cross(S, L));
  float across = dot(r, Nn), along = dot(r, S), face = dot(r, L);
  float lit = mix(0.1, 1.0, studio);
  vec3 c = vec3(0.006, 0.006, 0.009);
  // A big soft box overhead gives the top faces their colour.
  c += vec3(0.9, 0.92, 1.0) * smoothstep(0.42, 0.9, r.y) * 0.8 * lit;
  // A faint wash keeps faces between the boxes from going black.
  c += vec3(0.045, 0.045, 0.055) * smoothstep(-0.1, 0.6, r.y) * lit;
  // Two tall strips at the sides: cool on the left, warm on the right.
  float az = atan(r.x, r.z);
  float band = smoothstep(-0.05, 0.12, r.y) * smoothstep(0.8, 0.4, r.y);
  c += vec3(0.5, 0.68, 1.0) * exp(-pow(az + 1.35, 2.0) / 0.035) * band * 1.5 * lit;
  c += vec3(1.0, 0.76, 0.52) * exp(-pow(az - 1.55, 2.0) / 0.025) * band * 1.3 * lit;
  // A warm band at the horizon is the pool's glow.
  c += vec3(0.07, 0.035, 0.02) * (0.4 + uHeat) * exp(-r.y * r.y / 0.02);
  // The key strip, sharp, with a soft halo.
  float ends = smoothstep(0.3, 0.04, abs(along)) * step(0.0, face);
  float core = exp(-across * across / 0.00005) * 26.0 * uGlint * mix(0.07, 1.0, studio);
  c += vec3(1.0, 0.96, 0.9) * ends * (core + exp(-across * across / 0.003) * mix(0.015, 0.7, studio));
  // Below the horizon the scene sees the pool.
  vec3 melt = mix(vec3(0.03, 0.028, 0.032), vec3(0.1, 0.09, 0.09), studio) + vec3(0.1, 0.035, 0.01) * uHeat * (1.0 + studio);
  c = mix(c, melt, smoothstep(0.0, -0.08, r.y));
  return c;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
`;

// One box per terrace edge; the pose array places each crystal.
const CRYSTAL_VS = HEAD + `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
layout(location = 2) in vec4 aC;
layout(location = 3) in vec4 aH;
layout(location = 4) in vec4 aF;
uniform mat4 uVP;
uniform mat4 uPose[32];
uniform float uTime;
uniform float uMirror;
uniform float uSnap;
out vec3 vW;
out vec3 vN;
out vec4 vF;
out vec2 vEdge;
out float vAge;
out float vMelt;
out vec3 vLocal;
out vec2 vUV;
out vec2 vHS;
out vec3 vTU;
out vec3 vTV;
out vec3 vPit;
out float vWall;
void main() {
  float age = uTime - aH.w;
  float t = clamp(age / 0.18, 0.0, 1.0);
  // The box grows in with a small overshoot.
  float grow = uSnap > 0.5 ? step(0.0, age) : 1.0 + 2.2 * pow(t - 1.0, 3.0) + 1.2 * pow(t - 1.0, 2.0);
  grow = age < 0.0 ? 0.0 : grow;
  vec3 local = aC.xyz + aPos * aH.xyz * grow;
  vLocal = local;
  mat4 P = uPose[int(aC.w)];
  // Spare slots carry the melt glow, the rim height and the rim half width.
  vMelt = P[0].w;
  vPit = vec3(P[1].w, P[2].w, 0.0);
  P[0].w = 0.0;
  P[1].w = 0.0;
  P[2].w = 0.0;
  vec4 w = P * vec4(local, 1.0);
  vW = w.xyz;
  vN = mat3(P) * aNor;
  // Distance to the face's edges, in crystal units.
  vec3 a = abs(aNor);
  vec2 uv = a.x > 0.5 ? aPos.yz : a.y > 0.5 ? aPos.xz : aPos.xy;
  vec2 hs = a.x > 0.5 ? aH.yz : a.y > 0.5 ? aH.xz : aH.xy;
  vEdge = (1.0 - abs(uv)) * hs;
  // Face axes, for the bevel that rounds every edge.
  vUV = uv;
  vHS = hs;
  vTU = mat3(P) * (a.x > 0.5 ? vec3(0, 1, 0) : vec3(1, 0, 0));
  vTV = mat3(P) * (a.z > 0.5 ? vec3(0, 1, 0) : vec3(0, 0, 1));
  // A wall that faces the pit's centre, shaded toward its foot.
  vWall = step(0.5, dot(aNor.xz, -normalize(aC.xz + 1e-4))) * (aPos.y * 0.5 + 0.5);
  vPit.z = step(0.5, dot(aNor.xz, -normalize(aC.xz + 1e-4)));
  vF = aF;
  vAge = age;
  if (uMirror > 0.5) w.y = -w.y;
  gl_Position = uVP * w;
}`;

const CRYSTAL_FS = HEAD + LIGHT + `
in vec3 vW;
in vec3 vN;
in vec4 vF;
in vec2 vEdge;
in float vAge;
in float vMelt;
in vec3 vLocal;
in vec2 vUV;
in vec2 vHS;
in vec3 vTU;
in vec3 vTV;
in vec3 vPit;
in float vWall;
uniform vec3 uEye;
uniform float uMirror;
uniform float uTau;
uniform float uFilm;
out vec4 o;
void main() {
  // The pool hides what lies under its surface.
  if (vW.y < -0.004) discard;
  vec3 eye = uMirror > 0.5 ? vec3(uEye.x, -uEye.y, uEye.z) : uEye;
  vec3 V = normalize(eye - vW);
  // Each terrace leans a little, so terraces glint in turn.
  float s = vF.y;
  vec3 jit = vec3(fract(s * 13.7), fract(s * 71.3), fract(s * 37.1)) - 0.5;
  // A small bevel bends the normal toward the nearest edge.
  vec2 dd = (1.0 - abs(vUV)) * vHS;
  float eb = min(dd.x, dd.y);
  vec3 toward = dd.x < dd.y ? sign(vUV.x) * normalize(vTU) : sign(vUV.y) * normalize(vTV);
  // The bevel never gets thinner than two pixels, so far edges do not shimmer.
  float bev = 1.0 - smoothstep(0.0, max(0.022, fwidth(eb) * 2.0), eb);
  vec3 N = normalize(normalize(vN) + toward * bev * 1.4 + jit * 0.09);
  float cosI = clamp(dot(N, V), 0.02, 1.0);
  // The film blooms round the spiral: each point starts a little later.
  float ang = atan(vLocal.z, vLocal.x) / 6.2831853 + 0.5;
  float k = clamp((vAge - ang * 0.45 * uTau) / uTau, 0.0, 1.0);
  // It thickens fast at first, then settles on its band.
  float d = vF.x * (1.0 - (1.0 - k) * (1.0 - k));
  float e = min(vEdge.x, vEdge.y);
  d *= 1.0 + 0.16 * (1.0 - smoothstep(0.0, 0.035, e));
  // The film drifts across each face, so a face holds more than one hue.
  d *= 1.0 + 0.12 * sin(dot(vLocal.xz, vec2(8.0, 6.0)) + vLocal.y * 18.0) + 0.12 * (vnoise(vLocal.xz * 6.0 + vLocal.y * 4.0) - 0.5);
  d *= uFilm;
  vec3 F = film(d, cosI);
  // Real oxide colours run deep; a saturation lift brings them back after the tone map.
  F = max(mix(vec3(dot(F, vec3(0.2126, 0.7152, 0.0722))), F, 1.55), 0.0);
  vec3 R = reflect(-V, N);
  // Light falls off down into the pit and at the foot of inner walls.
  float inPit = smoothstep(vPit.y * 0.98, vPit.y * 0.4, max(abs(vLocal.x), abs(vLocal.z)));
  float depth = clamp((vPit.x - vLocal.y) / max(vPit.x, 0.05), 0.0, 1.0);
  float ao = mix(1.0, 0.42, inPit * depth) * mix(1.0, mix(0.35, 1.0, vWall), vPit.z);
  vec3 col = F * env(R, 1.0) * ao;
  // A thin dark seam marks each box edge.
  col *= mix(0.55, 1.0, smoothstep(0.0, 0.008, e));
  // The meniscus brightens the waterline.
  col += vec3(0.05, 0.04, 0.04) * exp(-vW.y / 0.012) * (0.5 + uHeat);
  // A new terrace flashes white hot as it forms.
  col += vec3(1.0, 0.93, 0.85) * exp(-max(vAge, 0.0) * 6.0) * step(0.0, vAge) * (uMirror > 0.5 ? 0.5 : 1.6);
  // A melting crystal glows hot at the waterline.
  col += vec3(1.0, 0.42, 0.12) * vMelt * (3.0 * exp(-max(vW.y, 0.0) / 0.07) + 0.25);
  o = vec4(col, 1.0);
}`;

// The pool: one ray-plane hit per pixel.
const POOL_FS = HEAD + LIGHT + `
in vec2 vUv;
uniform mat4 uInv;
uniform vec3 uEye;
uniform float uTime;
uniform sampler2D uRefl;
uniform float uSwell;
// Rings: x, z, birth time, strength. The bump: x, z, height, radius.
uniform vec4 uRip[8];
uniform vec4 uBump;
// Ring packets spread at 1.2 units a second and fade in about 3 s.
float rings(vec2 p) {
  float h = 0.0;
  for (int i = 0; i < 8; i++) {
    float age = uTime - uRip[i].z;
    if (age < 0.0 || age > 4.0 || uRip[i].w <= 0.0) continue;
    float d = length(p - uRip[i].xy), f = d - 1.2 * age;
    float env = exp(-f * f / pow(0.18 + 0.28 * age, 2.0)) * exp(-age * 0.9) / (1.0 + d * 1.2);
    h += uRip[i].w * 0.04 * sin(f * 17.0) * env;
  }
  // The melt clings to a crystal as it leaves and stands up in a bump.
  vec2 b = p - uBump.xy;
  h += uBump.z * exp(-dot(b, b) / (uBump.w * uBump.w));
  return h;
}
uniform float uFilm;
// Crystal footprints: x, z, half width, height above the melt.
uniform vec4 uFoot[16];
// The waterline radius of each crystal, for its meniscus.
uniform float uWet[16];
uniform vec2 uScreen;
out vec4 o;
float swell(vec2 p) {
  float t = uTime * uSwell;
  float h = vnoise(p * 0.55 + vec2(t * 0.11, -t * 0.07)) * 0.6;
  h += vnoise(p * 1.4 + vec2(-t * 0.19, t * 0.13)) * 0.28;
  h += vnoise(p * 3.6 + vec2(t * 0.31, t * 0.23)) * 0.08;
  return h;
}
void main() {
  vec4 a = uInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 dir = normalize(a.xyz / a.w - uEye);
  vec3 col;
  // Above the horizon there is only dark, with a haze toward the key.
  vec3 bg = vec3(0.004, 0.004, 0.007) + vec3(0.03, 0.027, 0.024) * pow(max(dot(dir, normalize(KEY)), 0.0), 24.0);
  if (dir.y > -1e-4) { o = vec4(bg, 1.0); return; }
  float t = -uEye.y / dir.y;
  vec3 P = uEye + dir * t;
  float r = length(P.xz);
  // The swell gives the normal; it is gentle near the horizon.
  vec2 ep = vec2(0.03, 0.0);
  float h0 = swell(P.xz);
  vec2 grad = vec2(swell(P.xz + ep.xy) - h0, swell(P.xz + ep.yx) - h0) / ep.x;
  float r0 = rings(P.xz);
  vec2 rg = vec2(rings(P.xz + ep.xy) - r0, rings(P.xz + ep.yx) - r0) / ep.x;
  // Grazing rays magnify tilt, so far swells flatten.
  float amp = 0.018 * uSwell / (1.0 + t * 0.3);
  // Rings are real heights; grazing views flatten them less than swells.
  rg /= 1.0 + t * 0.06;
  vec3 N = normalize(vec3(-grad.x * amp - rg.x, 1.0, -grad.y * amp - rg.y));
  vec3 V = -dir;
  float cosI = clamp(dot(N, V), 0.0, 1.0);
  vec3 R = reflect(dir, N);
  // Liquid bismuth: a pink-silver mirror, brighter at a grazing angle.
  vec3 F0 = vec3(0.74, 0.7, 0.71);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - cosI, 5.0);
  // A thin oxide skin drifts in slow swirls.
  float sk = vnoise(P.xz * 0.45 + vec2(uTime * 0.012, 0.0)) * 0.65 + vnoise(P.xz * 1.3 - uTime * 0.02) * 0.35;
  float skin = smoothstep(0.6, 0.85, sk) * uFilm;
  F = mix(F, film(18.0 + 60.0 * sk, cosI), skin * 0.3);
  vec3 refl = env(R, 0.0);
  vec2 uv = gl_FragCoord.xy / uScreen + N.xz * vec2(0.09, -0.09);
  vec4 cr = texture(uRefl, uv);
  // The melt's skin dulls the mirror image a little.
  refl = mix(refl, cr.rgb * 0.85, cr.a);
  col = F * refl;
  // Ring crests catch the soft light above, so the rings read on dark melt.
  col += F * vec3(0.55, 0.5, 0.47) * smoothstep(0.01, 0.25, length(rg)) * 0.36;
  // Each crystal darkens the melt under and around its foot.
  float occ = 0.0;
  for (int i = 0; i < 16; i++) {
    if (uFoot[i].z <= 0.0) continue;
    float q = length(P.xz - uFoot[i].xy) / uFoot[i].z;
    occ = max(occ, smoothstep(1.7, 0.6, q) * exp(-uFoot[i].w * 2.5));
  }
  col *= 1.0 - 0.55 * occ;
  // A bright meniscus rings each crystal where it meets the melt.
  for (int i = 0; i < 16; i++) {
    if (uWet[i] <= 0.0) continue;
    float q = length(P.xz - uFoot[i].xy) - uWet[i];
    col += F * vec3(0.75, 0.72, 0.7) * exp(-q * q / 0.0012) * exp(-uFoot[i].w * 10.0) * 0.6;
  }
  // The ember: heat deep in the melt, under the mirror.
  float em = exp(-r * r / 9.0) * (0.55 + 0.45 * vnoise(P.xz * 0.8 + uTime * 0.05));
  col += vec3(1.0, 0.36, 0.09) * 0.09 * uHeat * em * (1.0 - F.g);
  // The pool fades into the dark at its far edge.
  float fade = smoothstep(34.0, 12.0, r) * smoothstep(80.0, 34.0, t);
  o = vec4(mix(bg, col, fade), 1.0);
}`;

// Bright pass and blur for the bloom.
const BRIGHT_FS = HEAD + `
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform float uKnee;
out vec4 o;
void main() {
  vec3 c = vec3(0.0);
  c += texture(uSrc, vUv + uTexel * vec2(-1, -1)).rgb;
  c += texture(uSrc, vUv + uTexel * vec2(1, -1)).rgb;
  c += texture(uSrc, vUv + uTexel * vec2(-1, 1)).rgb;
  c += texture(uSrc, vUv + uTexel * vec2(1, 1)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  o = vec4(c * max(l - uKnee, 0.0) / max(l, 1e-4), 1.0);
}`;
const BLUR_FS = HEAD + `
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uDir;
out vec4 o;
void main() {
  vec3 c = texture(uSrc, vUv).rgb * 0.2270;
  c += (texture(uSrc, vUv + uDir * 1.3846).rgb + texture(uSrc, vUv - uDir * 1.3846).rgb) * 0.3162;
  c += (texture(uSrc, vUv + uDir * 3.2308).rgb + texture(uSrc, vUv - uDir * 3.2308).rgb) * 0.0703;
  o = vec4(c, 1.0);
}`;
// Star glints: the sharpest highlights smear along two crossed lines.
const STAR_FS = HEAD + `
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uTexel;
out vec4 o;
void main() {
  vec3 c = vec3(0.0);
  vec2 a = vec2(0.94, 0.34) * uTexel * 1.6, b = vec2(-0.34, 0.94) * uTexel * 1.6;
  float w = 1.0;
  for (int k = 1; k <= 14; k++) {
    w *= 0.84;
    float f = float(k);
    c += (texture(uSrc, vUv + a * f).rgb + texture(uSrc, vUv - a * f).rgb + texture(uSrc, vUv + b * f).rgb + texture(uSrc, vUv - b * f).rgb) * w;
  }
  o = vec4(c * 0.22, 1.0);
}`;
const FINAL_FS = HEAD + `
in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uB1;
uniform sampler2D uB2;
uniform sampler2D uStar;
uniform float uTime;
uniform vec2 uRes;
out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
${OUTPUT}
vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() {
  vec3 c = texture(uScene, vUv).rgb;
  c += texture(uB1, vUv).rgb * 0.5 + texture(uB2, vUv).rgb * 0.8 + texture(uStar, vUv).rgb;
  c = ouAces(c * 1.5);
  vec2 v = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  c *= 1.0 - 0.5 * smoothstep(0.4, 1.2, length(v));
  c = srgb(c);
  c += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.012;
  o = vec4(c, 1.0);
}`;

/* ---------- WebGL ---------- */
const canvas = document.createElement('canvas');
stage.prepend(canvas);
let gl: WebGL2RenderingContext | null = null, P: Programs | null = null, cubeVao: WebGLVertexArrayObject | null = null, instBuf: WebGLBuffer | null = null, triVao: WebGLVertexArrayObject | null = null;
let scene: Target | null = null, msaa: MsTarget | null = null, refl: Target | null = null, b1: Target | null = null, b1t: Target | null = null, b2: Target | null = null, b2t: Target | null = null, sp: Target | null = null, spS: Target | null = null;
const MAXI = 2048, STRIDE = 12, MAXP = 32;
const inst = new Float32Array(MAXI * STRIDE);
let nInst = 0, instDirty = true;
const poses = new Float32Array(MAXP * 16);

// The unit cube: 36 vertices with flat face normals.
function cube() {
  const v = [];
  const faces = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
  for (const [ax, sg] of faces) {
    const u = (ax + 1) % 3, w = (ax + 2) % 3;
    const q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of q) {
      const p = [0, 0, 0], n = [0, 0, 0];
      p[ax] = sg; p[u] = sg > 0 ? a : b; p[w] = sg > 0 ? b : a;
      n[ax] = sg;
      v.push(...p, ...n);
    }
  }
  return new Float32Array(v);
}

async function initGL() {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext;
  if (!gl) throw new Error('WebGL 2 unavailable');
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('float targets unavailable');
  gl.getExtension('OES_texture_float_linear');
  P = await linked(gl, {
    crystal: program(gl, CRYSTAL_VS, CRYSTAL_FS), pool: program(gl, TRI_VS, POOL_FS),
    bright: program(gl, TRI_VS, BRIGHT_FS), blur: program(gl, TRI_VS, BLUR_FS), star: program(gl, TRI_VS, STAR_FS), final: program(gl, TRI_VS, FINAL_FS),
  });
  triVao = gl.createVertexArray();
  // The cube mesh and the instance buffer share one vertex array.
  cubeVao = gl.createVertexArray();
  gl.bindVertexArray(cubeVao);
  const cb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cb);
  gl.bufferData(gl.ARRAY_BUFFER, cube(), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  instBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(2 + i);
    gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
    gl.vertexAttribDivisor(2 + i, 1);
  }
  gl.bindVertexArray(null);
  // Both programs that use the film get the spectrum once.
  for (const q of [P.crystal, P.pool]) {
    gl.useProgram(q.p);
    gl.uniform3fv(q.u.uW, WEIGHTS);
    gl.uniform2fv(q.u.uR, R23);
    gl.uniform1fv(q.u.uLam, LAMBDA);
  }
  return gl;
}

/* ---------- camera and layout ---------- */
// The camera frames the hero crystal and pulls back as it grows.
const cam: { eye: Vec3; at: Vec3; fov: number; vp: Matrix | null; inv: Matrix | null; reach: number; lean?: number } = { eye: [0, 3, 7], at: [0, 0.4, 0], fov: 32, vp: null, inv: null, reach: 0.7 };
let W = 1, H = 1, asp = 1.6, portrait = false, rung = 0;
// Slow frames step down one rung: ratio 1 and a half-size mirror.
const slow = detail({ onChange: (_, r) => { rung = r; layout(); still(); } });
function aim(dt = 0) {
  const tall = stackTop();
  const want = Math.max(0.6, hero ? edge(hero) : 0.6, tall * 0.62);
  cam.reach += (want - cam.reach) * (dt ? 1 - Math.exp(-dt * 2.2) : 1);
  // A tall tower pulls the view toward itself and up.
  cam.lean = lerp(cam.lean ?? 0, clamp(tall / 3), dt ? 1 - Math.exp(-dt * 2.2) : 1);
  const r = cam.reach, tx = towerXZ()[0];
  if (portrait) {
    const d = 4.4 + r * 4.6;
    cam.fov = 50;
    cam.eye = [0, d * 0.62, d * 0.78];
    cam.at = [0.3 + tx * 0.3 * cam.lean, r * 0.25 + cam.lean * 0.5, -r * 0.7 - 0.7];
  } else {
    const d = 3.4 + r * 3.3;
    cam.fov = asp < 1.3 ? 38 : 32;
    cam.eye = [0, d * 0.5, d * 0.87];
    cam.at = [0.6 + tx * 0.35 * cam.lean, r * 0.4 + cam.lean * 0.6, -r * 0.4 - 0.4];
  }
  cam.vp = mul(perspective(cam.fov * Math.PI / 180, asp, 0.1, 90), lookAt(cam.eye, cam.at));
  cam.inv = invert(cam.vp);
}
function layout() {
  const context = gl as WebGL2RenderingContext;
  const f = fitCanvas(canvas, { maxDpr: rung >= 1 ? 1 : 2, low: rung >= 1 });
  W = f.W; H = f.H;
  asp = W / H;
  portrait = asp < 0.9;
  aim();
  if (!P) return;
  [scene, msaa, refl, b1, b1t, b2, b2t, sp, spS].forEach(t => free(context, t));
  scene = target(context, W, H, { depth: true });
  const samples = Math.min(4, context.getParameter(context.MAX_SAMPLES));
  msaa = samples > 1 ? msTarget(context, W, H, samples) : null;
  if (msaa && !msaa.ok) { free(context, msaa); msaa = null; }
  const hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1);
  // High quality mirrors the crystals at full size; Standard at half.
  refl = quality() === 'high' && !rung ? target(context, W, H, { depth: true }) : target(context, hw, hh, { depth: true });
  sp = target(context, hw, hh);
  spS = target(context, hw, hh);
  // A narrow stage runs its bloom at quarter size.
  const bs = portrait ? 2 : 1;
  b1 = target(context, Math.max(1, hw >> (bs - 1)), Math.max(1, hh >> (bs - 1)));
  b1t = target(context, b1.w, b1.h);
  b2 = target(context, Math.max(1, b1.w >> 1), Math.max(1, b1.h >> 1));
  b2t = target(context, b2.w, b2.h);
}

/* ---------- crystals ---------- */
// Crystal units: a terrace steps out by STEP and up by RISE.
const STEP = 0.085, RISE = 0.07, CORE = 0.12, MAXSTEPS = 16;
const crystals: Crystal[] = [], stack: RootCrystal[] = [];
let time = 0, made = 0, dirty = true, hero: RootCrystal | null = null, seedAt = Infinity;
// A seeded random, so the first frame is the same each load.
let seedState = 7;
const rnd = () => ((seedState = (seedState * 16807) % 2147483647) / 2147483647);
// Each terrace settles on its own film band, so a crystal shows a rainbow.
const BANDS = [64, 94, 120, 150, 184, 228];

// Edge e of terrace q: one box along one side of the square.
function edgeBox(c: Crystal, q: number, e: number, birth: number, k: number) {
  const w = CORE + q * STEP, t = STEP * 1.3;
  const top = (q + 1) * RISE + RISE, bot = top - RISE * 3.2;
  const cy = (top + bot) / 2, hy = (top - bot) / 2;
  const r = w - t / 2;
  const side = [[0, r], [r, 0], [0, -r], [-r, 0]][e];
  const along = e % 2 === 0;
  // Each edge reaches past the corner, so the frame closes.
  const half = [along ? w : t / 2, hy, along ? t / 2 : w];
  const dEnd = BANDS[k % BANDS.length] + (rnd() - 0.5) * 10;
  c.boxes.push([side[0], cy, side[1], 0, ...half, birth, dEnd, rnd(), 0.72 + 0.28 * Math.min(1, k / 4), 0]);
}
// Adds terraces; each one appears `gap` seconds after the last.
// It returns how many terraces it added.
function grow(c: Crystal, steps: number, start = time, gap = 0.09) {
  let added = 0;
  for (let i = 0; i < steps && c.n < MAXSTEPS; i++, added++) {
    const k = c.n++;
    const birth = start + i * gap;
    if (k === 0) c.boxes.push([0, RISE * 0.6, 0, 0, CORE, RISE * 1.4, CORE, birth, 200, rnd(), 0.6, 0]);
    for (let e = 0; e < 4; e++) {
      const q = c.habit === 'spiral' ? k + e / 4 : k;
      edgeBox(c, q, e, birth + (c.habit === 'spiral' ? e * gap / 4 : 0), k);
    }
  }
  if (added) dirty = true;
  return added;
}
// Crystals take pose slots in order; parents come before their kids.
function rebuild() {
  nInst = 0;
  crystals.forEach((c, i) => {
    c.pose = i;
    for (const b of c.boxes) {
      if (nInst >= MAXI) break;
      b[3] = i;
      inst.set(b, nInst++ * STRIDE);
    }
  });
  instDirty = true;
  dirty = false;
}
function makeCrystal({ x, z, size, habit: h, yaw = rnd() * TAU, steps = 8, start = time, gap = 0.09 }: { x: number; z: number; size: number; habit: string; yaw?: number; steps?: number; start?: number; gap?: number }) {
  if (crystals.length >= MAXP) return null;
  const c: RootCrystal = { x, z, size, habit: h, yaw, ta: (rnd() - 0.5) * 0.08, tb: (rnd() - 0.5) * 0.08, n: 0, boxes: [], kids: [],
    phase: rnd() * TAU, lift: 0, liftV: 0, spinV: 0, melt: 0, melting: false, scale: 1, tumble: 0, pulse: -9, flight: null, order: made++ };
  crystals.push(c);
  grow(c, steps, start, gap);
  // A grown cluster gets its side crystals at once.
  if (h === 'cluster' && steps >= 6) for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) addKid(c, start + steps * gap * 0.6, gap);
  return c;
}
// A cluster grows a small hopper out of its rim, leaning outward.
function addKid(c: RootCrystal, start = time, gap = 0.09) {
  if (crystals.length >= MAXP) return;
  const a = c.kids.length * 2.4 + rnd() * 0.8;
  const w = (CORE + (c.n - 1) * STEP) * 0.92, ly = (c.n - 2) * RISE;
  const lean = 0.5 + rnd() * 0.4;
  const k = { parent: c, habit: 'hopper', n: 0, boxes: [], kids: [],
    local: pose(Math.cos(a) * w, ly, Math.sin(a) * w, rnd() * TAU, Math.sin(a) * lean, -Math.cos(a) * lean, 0.34 + rnd() * 0.18) };
  // Kids sit right after their parent's other kids.
  const at = crystals.indexOf(c) + 1 + c.kids.length;
  crystals.splice(at, 0, k);
  c.kids.push(k);
  grow(k, 3 + Math.floor(rnd() * 3), start, gap);
}
// One click of the ratchet: a terrace, a ring, a tick and a pulse.
function click(c: RootCrystal) {
  if (!grow(c, 1, time, 0.05)) { c.pulse = time; shimmerAt(c); return false; }
  c.pulse = time;
  ripple(c.x, c.z, 0.35, time, edge(c));
  ticks(c, 1);
  if (c.habit === 'cluster' && (c.n === 6 || c.n === 10)) addKid(c);
  return true;
}
const topLevel = () => crystals.filter(c => !c.parent);
// The crystal's half width on the melt, in world units.
const edge = (c: RootCrystal) => (CORE + c.n * STEP) * c.size * (c.scale ?? 1);
const heroSize = () => (portrait ? 0.9 : 1);

/* ---------- the stack ---------- */
// Harvested crystals stack into a floating tower beside the hero.
// Each narrow base nests in the pit of the crystal below.
const TOWER = { wide: [2.45, -1.2], narrow: [1.0, -2.5] };
const STACK_W = 0.66, NEST = 0.62;
const tower = { wob: 0, wobV: 0 };
const towerXZ = () => TOWER[portrait ? 'narrow' : 'wide'];
const stackMax = () => (portrait ? 5 : 7);
// A crystal's height at its current scale, in world units.
const heightOf = (c: RootCrystal) => (c.n + 2) * RISE * c.size * c.scale;
const stackTop = () => stack.reduce((y, c) => y + heightOf(c) * NEST, 0);
function remelt(c: RootCrystal, delay = 0) {
  c.melting = true;
  c.melt = -delay / 1.8;
  ripple(c.x, c.z, 0.7, time + delay, edge(c));
  sizzleAt(c, delay);
}
// A full tower topples: each crystal flies off and falls back into the melt.
function topple() {
  const [tx, tz] = towerXZ();
  stack.splice(0).forEach((c, i) => {
    const a = rnd() * TAU, sp = 1.1 + rnd() * 1.4;
    c.stacked = false;
    if (c.stackY === undefined) return;
    c.lift = c.stackY + c.lift;
    c.fall = { vx: Math.cos(a) * sp + (c.x - tx) * 2, vz: Math.sin(a) * sp * 0.6 + (c.z - tz), vy: 1.2 + i * 0.35 + rnd(), spin: (rnd() - 0.5) * 9 };
  });
  tower.wob = tower.wobV = 0;
  ripple(tx, tz, 1.3, time, 0.4);
}
// Release: the hero pops out, flips once and lands on top of the tower.
function harvest() {
  const c = hero;
  if (!c || c.flight || c.n < 4) return false;
  if (stack.length >= stackMax()) topple();
  const [tx, tz] = towerXZ();
  const base = (CORE + c.n * STEP) * c.size;
  c.flight = { t: 0, x0: c.x, z0: c.z, x1: tx, z1: tz, y1: stackTop(), s1: STACK_W / base, up: 0.7 + base * 0.6 };
  c.spinV += 4 * (rnd() > 0.5 ? 1 : -1);
  ripple(c.x, c.z, 1.2, time, base);
  slurpAt(c, 1);
  hero = null;
  seedAt = time + 0.35;
  return true;
}
// A new seed rises at the centre of the melt.
function seed() {
  hero = makeCrystal({ x: 0, z: 0, size: heroSize(), habit, steps: 1, gap: 0.05 });
  if (!hero) return;
  hero.lift = -0.2;
  hero.liftV = 1.6;
  ripple(0, 0, 0.8, time, edge(hero));
  plopAt(hero, 0.7);
}

// Poses follow the float: each crystal bobs, turns, tumbles and sinks.
function setPoses() {
  const rm = reduced();
  const towerBob = rm ? 0 : Math.sin(time * 0.6) * 0.014;
  for (const c of crystals) {
    let m;
    if (c.parent) {
      if (!c.parent.mat) continue;
      m = mul(c.parent.mat, c.local);
    }
    else {
      const bob = rm ? 0 : Math.sin(time * 0.7 + c.phase) * 0.012;
      const mt = c.melting ? clamp(c.melt) : 0;
      const sz = c.size * c.scale * (1 + 0.04 * Math.exp(-(time - c.pulse) * 16));
      const sink = -mt * mt * ((c.n + 2) * RISE + 0.1) * sz;
      if (c.stacked) {
        // The tower leans as one body, pivoting at the waterline.
        if (c.stackY === undefined) continue;
        const y = c.stackY + c.lift + towerBob;
        m = pose(c.x + Math.sin(tower.wob) * (y + 0.2), y - 0.1 * sz, c.z, c.yaw, c.ta, c.tb - tower.wob, sz);
      } else m = pose(c.x, -0.1 * sz + bob + c.lift + sink, c.z, c.yaw, c.ta + c.tumble, c.tb, sz);
    }
    c.mat = m;
    if (c.pose === undefined) continue;
    poses.set(m, c.pose * 16);
    // Spare slots carry the melt glow, the rim height and the rim half width.
    const top = c.parent ?? c;
    poses[c.pose * 16 + 3] = top.melting ? clamp(top.melt) : 0;
    poses[c.pose * 16 + 7] = (c.n + 1) * RISE;
    poses[c.pose * 16 + 11] = CORE + Math.max(0, c.n - 1) * STEP;
  }
}
const ease = (t: number) => t * t * (3 - 2 * t);
// Springs, spin, flights, falls and melting, once per frame.
function step(dt: number) {
  const rm = reduced();
  if (!hero && time >= seedAt) { seedAt = Infinity; seed(); }
  tower.wobV += (-30 * tower.wob - 3.2 * tower.wobV) * dt;
  tower.wob += tower.wobV * dt;
  for (const c of crystals) {
    if (c.parent) continue;
    const f = c.flight, fl = c.fall;
    if (f) {
      // A harvest arcs up, flips once and shrinks onto the top of the tower.
      f.t = Math.min(1, f.t + dt / (rm ? 0.6 : 0.95));
      const e = ease(f.t);
      c.x = lerp(f.x0, f.x1, e);
      c.z = lerp(f.z0, f.z1, e);
      c.lift = lerp(0, f.y1, e) + Math.sin(Math.PI * f.t) * f.up;
      c.scale = lerp(1, f.s1, e);
      c.tumble = rm ? 0 : e * TAU;
      if (f.t >= 1) {
        c.flight = null;
        c.tumble = 0;
        c.stacked = true;
        c.stackY = stackTop();
        c.lift = 0;
        c.liftV = -0.9;
        stack.push(c);
        // A landing rocks the tower; taller towers rock more.
        tower.wobV += (rnd() > 0.5 ? 1 : -1) * (0.25 + 0.06 * stack.length) * (rm ? 0.3 : 1);
        ripple(c.x, c.z, 0.6, time, 0.5);
        plopAt(c, 0.5);
        shimmerAt(c, stack.length);
      }
    } else if (fl) {
      // A toppled crystal falls free, spinning, then melts where it lands.
      fl.vy -= 9 * dt;
      c.x += fl.vx * dt;
      c.z += fl.vz * dt;
      c.lift += fl.vy * dt;
      c.tumble += fl.spin * dt;
      if (c.lift <= 0 && fl.vy < 0) {
        c.fall = null;
        c.lift = 0;
        remelt(c);
      }
    } else {
      const was = c.lift;
      c.liftV += (-26 * c.lift - (rm ? 10 : 5.5) * c.liftV) * dt;
      c.lift += c.liftV * dt;
      // A falling crystal rings the melt where it lands.
      if (!c.stacked && was > 0.03 && c.lift <= 0.03 && c.liftV < -0.4) ripple(c.x, c.z, Math.min(1.4, -c.liftV / 2.5), time, edge(c));
    }
    c.spinV *= Math.exp(-dt * 0.9);
    c.yaw += (c.spinV + (turn && !rm ? (c.stacked ? 0.03 : 0.06) : 0)) * dt;
    if (c.melting) c.melt += dt / 1.8;
    if (c.melting && c.melt >= 1 && !c.rang) { c.rang = true; ripple(c.x, c.z, 0.5, time, edge(c) * 0.5); }
  }
  const gone = crystals.filter(c => (c.parent ?? c).melting && (c.parent ?? c).melt >= 1);
  if (gone.length) {
    for (const g of gone) crystals.splice(crystals.indexOf(g), 1);
    dirty = true;
  }
  if (dirty) rebuild();
  aim(dt);
}
// The first frame: a bloomed hero mid-growth and a tower of three.
function firstScene() {
  crystals.length = 0;
  stack.length = 0;
  tower.wob = tower.wobV = 0;
  seedState = 7;
  time = 40;
  seedAt = Infinity;
  hero = makeCrystal({ x: 0, z: 0, size: heroSize(), habit: 'spiral', yaw: 0.6, steps: 9, start: time - 14, gap: 1.2 });
  const [tx, tz] = towerXZ();
  ['hopper', 'spiral', 'hopper'].forEach((h, i) => {
    const n = 8 + ((i * 3) % 4);
    const c = makeCrystal({ x: tx, z: tz, size: STACK_W / (CORE + n * STEP), habit: h, steps: n, start: time - 30, gap: 0.8 });
    if (!c) return;
    c.stacked = true;
    c.stackY = stackTop();
    stack.push(c);
  });
  rebuild();
  aim();
}

/* ---------- ripples ---------- */
// The eight newest rings; each starts where a crystal meets the melt.
const rips: Ripple[] = [];
const ripBuf = new Float32Array(32);
// The bump: x, z, height, radius.
const bump = new Float32Array([0, 0, 0, 0.3]);
// A ring starts at radius r0, the crystal's edge, so the crystal never hides it.
// It starts early by the time the front needs to reach r0, at full strength.
function ripple(x: number, z: number, a = 1, t0 = time, r0 = 0) {
  const lead = r0 / 1.2;
  rips.push([x, z, t0 - lead, a * Math.exp(0.9 * lead) * (reduced() ? 0.4 : 1)]);
  if (rips.length > 8) rips.shift();
}
// Footprints of the floating crystals, for their soft shadows on the melt.
const footBuf = new Float32Array(64), wetBuf = new Float32Array(16);
function footData() {
  footBuf.fill(0);
  wetBuf.fill(0);
  let i = 0;
  for (const c of crystals) {
    if (c.parent || c.melting || i >= 16) continue;
    let y = c.lift;
    if (c.stacked) {
      if (c.stackY === undefined) continue;
      y = c.stackY + c.lift;
    }
    // The base of an inverted step pyramid is about two terraces wide.
    wetBuf[i] = (CORE + Math.min(c.n, 2) * STEP) * c.size * c.scale;
    footBuf.set([c.x, c.z, edge(c), Math.max(0, y)], i++ * 4);
  }
  return footBuf;
}
function ripData() {
  ripBuf.fill(0);
  rips.forEach((r, i) => ripBuf.set(r, i * 4));
  return ripBuf;
}

/* ---------- draw ---------- */
// The key swings slowly round the far side, so glints travel.
function key() {
  const a = (portrait ? -0.1 : -0.33) + (reduced() ? 0 : 0.32 * Math.sin(time * 0.21));
  return [Math.sin(a), 0.15, -Math.cos(a)];
}
function drawCrystals(mirror: boolean) {
  const context = gl as WebGL2RenderingContext;
  const q = (P as Programs).crystal;
  context.useProgram(q.p);
  context.uniformMatrix4fv(q.u.uVP, false, cam.vp as Matrix);
  context.uniformMatrix4fv(q.u.uPose, false, poses);
  context.uniform1f(q.u.uTime, time);
  context.uniform1f(q.u.uMirror, mirror ? 1 : 0);
  context.uniform1f(q.u.uSnap, reduced() ? 1 : 0);
  context.uniform3fv(q.u.uEye, cam.eye);
  context.uniform1f(q.u.uTau, lerp(2.2, 0.8, heat));
  context.uniform1f(q.u.uFilm, argon ? 0 : 1);
  context.uniform1f(q.u.uGlint, glints);
  context.uniform1f(q.u.uHeat, heat);
  context.uniform3fv(q.u.KEY, key());
  context.bindVertexArray(cubeVao);
  if (instDirty) {
    context.bindBuffer(context.ARRAY_BUFFER, instBuf);
    context.bufferSubData(context.ARRAY_BUFFER, 0, inst.subarray(0, nInst * STRIDE));
    instDirty = false;
  }
  // The mirror flips the winding, so culling stays off.
  context.enable(context.DEPTH_TEST);
  context.drawArraysInstanced(context.TRIANGLES, 0, 36, nInst);
  context.disable(context.DEPTH_TEST);
}
function render() {
  const context = gl as WebGL2RenderingContext;
  const programs = P as Programs, reflection = refl as Target, base = scene as Target;
  const glow1 = b1 as Target, glow1t = b1t as Target, glow2 = b2 as Target, glow2t = b2t as Target, stars = sp as Target, starsOut = spS as Target;
  if (dirty) rebuild();
  setPoses();
  // 1. The reflection: the crystals flipped under the surface.
  context.bindFramebuffer(context.FRAMEBUFFER, reflection.fb);
  context.viewport(0, 0, reflection.w, reflection.h);
  context.clearColor(0, 0, 0, 0);
  context.clear(context.COLOR_BUFFER_BIT | context.DEPTH_BUFFER_BIT);
  drawCrystals(true);
  // 2. The pool, then the crystals, into the multisampled scene.
  const dst = msaa ?? base;
  context.bindFramebuffer(context.FRAMEBUFFER, dst.fb);
  context.viewport(0, 0, W, H);
  context.clear(context.DEPTH_BUFFER_BIT);
  const p = programs.pool;
  context.useProgram(p.p);
  context.uniformMatrix4fv(p.u.uInv, false, cam.inv as Matrix);
  context.uniform3fv(p.u.uEye, cam.eye);
  context.uniform1f(p.u.uTime, time);
  context.uniform1f(p.u.uSwell, reduced() ? 0 : lerp(0.6, 1.4, heat));
  context.uniform1f(p.u.uFilm, argon ? 0 : 1);
  context.uniform1f(p.u.uGlint, glints);
  context.uniform1f(p.u.uHeat, heat);
  context.uniform3fv(p.u.KEY, key());
  context.uniform4fv(p.u.uRip, ripData());
  context.uniform4fv(p.u.uBump, bump);
  context.uniform4fv(p.u.uFoot, footData());
  context.uniform1fv(p.u.uWet, wetBuf);
  context.uniform2f(p.u.uScreen, W, H);
  bind(context, p, 'uRefl', 0, reflection);
  context.bindVertexArray(triVao);
  context.drawArrays(context.TRIANGLES, 0, 3);
  drawCrystals(false);
  if (msaa) {
    context.bindFramebuffer(context.READ_FRAMEBUFFER, msaa.fb);
    context.bindFramebuffer(context.DRAW_FRAMEBUFFER, base.fb);
    context.blitFramebuffer(0, 0, W, H, 0, 0, W, H, context.COLOR_BUFFER_BIT, context.NEAREST);
  }
  // 3. Bloom: a bright pass, then two blur levels.
  const br = programs.bright, bl = programs.blur;
  context.useProgram(br.p);
  bind(context, br, 'uSrc', 0, base);
  context.uniform2f(br.u.uTexel, 1 / W, 1 / H);
  context.uniform1f(br.u.uKnee, 0.9);
  tri(context, glow1, triVao);
  // Only the hottest glints feed the star.
  context.uniform1f(br.u.uKnee, 1.8);
  tri(context, stars, triVao);
  const st = programs.star;
  context.useProgram(st.p);
  bind(context, st, 'uSrc', 0, stars);
  context.uniform2f(st.u.uTexel, 1 / stars.w, 1 / stars.h);
  tri(context, starsOut, triVao);
  context.useProgram(bl.p);
  const blur = (a: Target, t: Target) => {
    bind(context, bl, 'uSrc', 0, a); context.uniform2f(bl.u.uDir, 1 / a.w, 0); tri(context, t, triVao);
    bind(context, bl, 'uSrc', 0, t); context.uniform2f(bl.u.uDir, 0, 1 / a.h); tri(context, a, triVao);
  };
  blur(glow1, glow1t);
  // The second level blurs down from the first at half its size.
  bind(context, bl, 'uSrc', 0, glow1); context.uniform2f(bl.u.uDir, 1 / glow1.w, 0); tri(context, glow2t, triVao);
  bind(context, bl, 'uSrc', 0, glow2t); context.uniform2f(bl.u.uDir, 0, 1 / glow2t.h); tri(context, glow2, triVao);
  blur(glow2, glow2t);
  // 4. The grade, to the screen.
  const fi = programs.final;
  context.useProgram(fi.p);
  bind(context, fi, 'uScene', 0, base);
  bind(context, fi, 'uB1', 1, glow1);
  bind(context, fi, 'uB2', 2, glow2);
  bind(context, fi, 'uStar', 3, starsOut);
  context.uniform1f(fi.u.uTime, time);
  context.uniform2f(fi.u.uRes, W, H);
  tri(context, null, triVao);
}

/* ---------- frame loop ---------- */
// Drifting runs at 30 fps; the loop sleeps 60 s after the last input.
let raf = 0, lastDraw = 0, lastTick = 0, visible = true, lastInput = performance.now();
function wake() {
  if (!raf && visible && P) { lastDraw = performance.now() - 31; raf = requestAnimationFrame(frame); }
}
// A frame schedules itself; a wake there would skew its clock.
let inFrame = false;
function poke() { lastInput = performance.now(); if (P && !raf && !inFrame) wake(); }
// Reduced motion has no drift, so it sleeps once the springs settle.
const asleep = (now = performance.now()) => now - lastInput > (reduced() ? 5000 : 60000);
function frame(now: number) {
  raf = 0;
  // The watch reads the time between callbacks, not between draws.
  if (lastTick) slow.frame((now - lastTick) / 1000);
  lastTick = now;
  inFrame = true;
  try {
    // A lost context leaves no programs; the frame draws nothing.
    // A held press draws every frame.
    if (P && (ratchet.on || now - lastDraw >= 31)) {
      const dt = Math.min(0.05, (now - lastDraw) / 1000);
      lastDraw = now;
      time += dt;
      ratchetStep(dt);
      step(dt);
      render();
      soundFrame();
    }
  } finally {
    inFrame = false;
    if (P && visible && !asleep(now)) raf = requestAnimationFrame(frame);
    else { lastTick = 0; hush(); }
  }
}
function still() { if (P) render(); }

/* ---------- pointer ---------- */
// World point to CSS pixels, with its depth.
function project(p: Vec3) {
  const m = cam.vp as Matrix, r = canvas.getBoundingClientRect();
  const cx = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
  const cy = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
  const cw = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return [r.left + (cx / cw * 0.5 + 0.5) * r.width, r.top + (0.5 - cy / cw * 0.5) * r.height, cw];
}
// The hero's middle on screen.
function heroScreen() {
  if (!hero?.mat) return null;
  const m = hero.mat, h = (hero.n + 1) * RISE * 0.5;
  return project([m[4] * h + m[12], m[5] * h + m[13], m[6] * h + m[14]]);
}
// The ratchet: the first click is instant, then the clicks speed up.
const ratchet = { on: false, t: 0, clicks: 0, next: 0.26 };
function press() {
  if (!hero || hero.flight) return;
  Object.assign(ratchet, { on: true, t: 0, clicks: 1, next: 0.26 });
  click(hero);
}
function ratchetStep(dt: number) {
  if (!ratchet.on || !hero) return;
  ratchet.t += dt;
  while (ratchet.t >= ratchet.next) {
    ratchet.t -= ratchet.next;
    click(hero);
    ratchet.clicks++;
    ratchet.next = Math.max(0.07, 0.26 * 0.86 ** ratchet.clicks);
  }
  poke();
}
// A long press harvests on release; a short one is a single step.
function release(long: boolean) {
  ratchet.on = false;
  if (long) harvest();
  poke();
}
const hand: { id: number | null; t0: number; x0: number; y0: number; a: number | null; at: number; rate: number } = { id: null, t0: 0, x0: 0, y0: 0, a: null, at: 0, rate: 0 };
function down(e: PointerEvent) {
  if (hand.id !== null || !P || e.button > 0) return;
  poke();
  // Capture can fail for a pointer that already lifted.
  try { canvas.setPointerCapture(e.pointerId); } catch { /* the press still works */ }
  Object.assign(hand, { id: e.pointerId, t0: performance.now(), x0: e.clientX, y0: e.clientY, a: null, at: performance.now(), rate: 0 });
  stage.classList.add('grab');
  press();
}
// Circling round the hero turns it, one to one, and leaves a spin.
function move(e: PointerEvent) {
  if (e.pointerId !== hand.id || !hero) return;
  poke();
  const s = heroScreen();
  if (!s) return;
  const dx = e.clientX - s[0], dy = e.clientY - s[1];
  if (Math.hypot(dx, dy) < 24) { hand.a = null; return; }
  const a = Math.atan2(dy, dx), now = performance.now();
  if (hand.a !== null) {
    let da = a - hand.a;
    da -= Math.round(da / TAU) * TAU;
    hero.yaw -= da;
    hand.rate = lerp(hand.rate, -da / Math.max(0.008, (now - hand.at) / 1000), 0.4);
  }
  hand.a = a;
  hand.at = now;
}
function up(e: PointerEvent) {
  if (e.pointerId !== hand.id) return;
  hand.id = null;
  stage.classList.remove('grab');
  if (hero && performance.now() - hand.at < 120) hero.spinV = clamp(hand.rate, -14, 14);
  release(performance.now() - hand.t0 > 240 || ratchet.clicks > 1);
}

/* ---------- sound ---------- */
// The action keys count as gestures.
const kit = audioKit({ keys: new Set([' ', 'h', 'H', 'x', 'X']), sleepMs: 2000 });
let V: Voices | null = null, toneLoad: Promise<void> | null = null;
// The first live call loads Tone; voices answer once it lands.
function voices() {
  if (!kit.live()) return null;
  if (V) return V;
  toneLoad ||= kit.tone().then(m => {
    toneLoad = null;
    if (m && !V) V = buildVoices(m);
  });
  return null;
}
function buildVoices(T: typeof Tone) {
  if (!kit.out) return null;
  // The melt hum: a low sine and its octave over brown noise, lowpassed.
  const humGain = new T.Gain(0).connect(kit.out);
  const humF = new T.Filter({ type: 'lowpass', frequency: 220, Q: 0.8 }).connect(humGain);
  const humA = new T.Oscillator(55, 'sine').connect(humF).start();
  const humB = new T.Oscillator(110.4, 'triangle').connect(new T.Gain(0.25).connect(humF)).start();
  const simmer = new T.Noise('brown').connect(new T.Gain(0.5).connect(humF)).start();
  // Ticks: glassy FM pings, one per terrace.
  const tickP = new T.Panner(0).connect(kit.out);
  const tick = new T.PolySynth(T.FMSynth, {
    harmonicity: 3.01, modulationIndex: 5,
    envelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.06 },
    modulationEnvelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.04 },
    volume: -15,
  }).connect(tickP);
  tick.maxPolyphony = 12;
  // Slurp: pink noise through a band that climbs, as a seed breaks the surface.
  const slurpP = new T.Panner(0).connect(kit.out);
  const slurpF = new T.Filter({ type: 'bandpass', frequency: 300, Q: 3 }).connect(slurpP);
  const slurp = new T.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.01, decay: 0.22, sustain: 0, release: 0.05 }, volume: -8 }).connect(slurpF);
  // Plop: a heavy drop of liquid metal, a quick falling membrane.
  const plop = new T.MembraneSynth({ pitchDecay: 0.05, octaves: 2.2, envelope: { attack: 0.002, decay: 0.25, sustain: 0, release: 0.1 }, volume: -10 }).connect(slurpP);
  // Sizzle: hissing white noise as a crystal sinks back.
  const sizP = new T.Panner(0).connect(kit.out);
  const sizF = new T.Filter({ type: 'highpass', frequency: 2600, Q: 0.5 }).connect(sizP);
  const sizzle = new T.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.06, decay: 1.5, sustain: 0, release: 0.2 }, volume: -20 }).connect(sizF);
  // Shimmer: a faint high cluster when a crystal spins and flashes.
  const shimmer = new T.PolySynth(T.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.004, decay: 0.6, sustain: 0, release: 0.2 }, volume: -28 }).connect(tickP);
  return { humGain, humF, humA, humB, simmer, tickP, tick, slurpP, slurpF, slurp, plop, sizP, sizzle, shimmer };
}
// Pitch, time and level jitter, so no hit repeats exactly.
const jit = (a = 0.08) => 1 + (Math.random() * 2 - 1) * a;
// Pan follows the crystal across the screen.
function panOf(x: number, z: number) {
  const r = canvas.getBoundingClientRect(), p = project([x, 0, z]);
  return clamp(((p[0] - r.left) / r.width) * 2 - 1, -1, 1) * 0.8;
}
// One-shots wait for a waking context, so Tone never plays into a suspended one.
function play(fn: Play) {
  const v = voices(), ac = kit.ac;
  if (!v || !ac) return;
  if (ac.state === 'running') fn(v, ac.currentTime + 0.005);
  else ac.resume().then(() => { if (kit.live()) fn(v, ac.currentTime + 0.005); }).catch(() => {});
}
// A major pentatonic from E6; the pitch climbs with each terrace.
const PENTA = [0, 2, 4, 7, 9];
function tickHz(k: number) { return 1318.5 * 2 ** ((PENTA[k % 5] + 12 * Math.floor(k / 5) * 0.5) / 12) * jit(0.006); }
// Ticks for the next `count` terraces, `gap` seconds apart.
function ticks(c: RootCrystal, count: number, gap = 0.06, lead = 0) {
  if (!count) return;
  play((v, t0) => {
    v.tickP.pan.setValueAtTime(panOf(c.x, c.z), t0);
    for (let i = 0; i < count; i++) {
      const k = c.n - count + i;
      v.tick.triggerAttackRelease(tickHz(k), 0.08, t0 + lead + i * gap * jit(0.1), 0.5 * jit(0.25));
    }
  });
}
function slurpAt(c: RootCrystal, a = 1) {
  play((v, t0) => {
    v.slurpP.pan.setValueAtTime(panOf(c.x, c.z), t0);
    v.slurpF.frequency.cancelScheduledValues(t0);
    v.slurpF.frequency.setValueAtTime(260 * jit(0.15), t0);
    v.slurpF.frequency.exponentialRampToValueAtTime(1300 * jit(0.15), t0 + 0.2);
    v.slurp.triggerAttackRelease(0.22, t0, clamp(a * jit(0.2), 0.05, 1));
  });
}
function plopAt(c: RootCrystal, a = 1) {
  play((v, t0) => {
    v.slurpP.pan.setValueAtTime(panOf(c.x, c.z), t0);
    v.plop.triggerAttackRelease(190 * jit(0.12), 0.2, t0, clamp(a * jit(0.2), 0.05, 1));
  });
}
function sizzleAt(c: RootCrystal, delay = 0) {
  play((v, t0) => {
    v.sizP.pan.setValueAtTime(panOf(c.x, c.z), t0 + delay);
    v.sizzle.triggerAttackRelease(1.4, t0 + delay, 0.7 * jit(0.2));
  });
}
function shimmerAt(c: RootCrystal, rise = 0) {
  play((v, t0) => {
    v.tickP.pan.setValueAtTime(panOf(c.x, c.z), t0);
    const up = 2 ** (PENTA[rise % 5] / 12);
    [3136, 3951, 4699].forEach((f, i) => v.shimmer.triggerAttackRelease(f * up * jit(0.01), 0.3, t0 + i * 0.045 * jit(0.3), 0.5 * jit(0.3)));
  });
}
// The hum follows Heat while the loop runs.
function soundFrame() {
  const v = voices(), ac = kit.ac;
  if (!v || !ac) return;
  const now = ac.currentTime;
  v.humGain.gain.setTargetAtTime(0.05 + 0.1 * heat, now, 0.4);
  v.humF.frequency.setTargetAtTime(160 + 260 * heat + 30 * Math.sin(time * 0.8), now, 0.3);
}
// The hum fades, then the context sleeps.
function hush() {
  if (V && kit.ac) V.humGain.gain.setTargetAtTime(0, kit.ac.currentTime, 0.15);
  kit.rest(() => !raf || !visible);
}

/* ---------- actions ---------- */
// Harvest sends the hero to the tower; a seed that small takes one more step.
act.harvest = () => {
  poke();
  if (!harvest() && hero && !hero.flight) click(hero);
};
// Clear topples the tower into the melt.
act.clear = () => {
  if (stack.length) topple();
  poke();
};
// A fresh seed takes the new habit at once.
act.habit = () => {
  if (!hero || hero.flight || hero.n > 2) return;
  crystals.splice(crystals.indexOf(hero), 1 + hero.kids.length);
  dirty = true;
  seed();
  poke();
};
act.reset = () => {
  ratchet.on = false;
  rips.length = 0;
  bump[2] = 0;
  firstScene();
  poke();
  still();
};

/* ---------- boot ---------- */
try {
  const context = await initGL();
  layout();
  firstScene();
  render();
  context.finish();
  canvas.classList.add('on');
} catch (err) {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls?.();
  markReady();
  throw err;
}
markReady();
wake();

// A lost context stops the loop; a restored one rebuilds every GL object.
// The crystals keep their state, so the scene goes on where it stopped.
onContextLoss(canvas, {
  lost() {
    P = null;
    cancelAnimationFrame(raf);
    raf = 0;
    lastTick = 0;
    hush();
  },
  async restored() {
    // The old targets died with the old context, so free must skip them.
    scene = msaa = refl = b1 = b1t = b2 = b2t = sp = spS = null;
    await initGL();
    instDirty = true;
    layout();
    render();
    wake();
  },
  failed(err) {
    console.error(err);
    stage.querySelector<HTMLElement>('.fail')!.hidden = false;
    ui.hideControls?.();
  },
});

canvas.addEventListener('pointerdown', down);
canvas.addEventListener('pointermove', move);
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('lostpointercapture', up);
// Space holds the ratchet, on keyboards.
let spaceAt = 0;
stage.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat) return;
  e.preventDefault();
  spaceAt = performance.now();
  poke();
  press();
});
stage.addEventListener('keyup', e => {
  if (e.code !== 'Space' || !spaceAt) return;
  release(performance.now() - spaceAt > 240 || ratchet.clicks > 1);
  spaceAt = 0;
});
let wasPortrait = portrait;
new ResizeObserver(() => {
  layout();
  // The shot recomposes when the stage turns between wide and narrow.
  if (portrait !== wasPortrait) { wasPortrait = portrait; firstScene(); }
  still();
}).observe(stage);
onQuality(() => { layout(); still(); });
// A hidden tab stops the loop and the sim clock with it.
whenVisible(stage, v => {
  visible = v;
  if (!v) { cancelAnimationFrame(raf); raf = 0; lastTick = 0; return; }
  if (!asleep()) wake(); else still();
});
