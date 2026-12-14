import { initPage, whenVisible, pixelRatio, onQuality, linFit, reduced, onReducedChange, quality, setQuality, audioKit, sound, stage as mark, pageReady, later } from '../../shared/stim.js';
mark('libs');
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import '../../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createNoise2D } from 'simplex-noise';
import { intro as playIntro } from '../../shared/intro.js';
import { FLARE } from '../../shared/flare.js';
import { SKY } from '../../shared/sky.js';
import type { SettingRow } from '../../shared/stim.js';
import { moduleRows, readRows } from '../../shared/devrows.js';
import { slowTV } from '../../shared/slowtv.js';

type Triple = [number, number, number];
type Vec = THREE.Vector3;
type ShellFunction = (pos: Vec, t0: number, cal: number, s: number) => [number, number];
type Cue = [number, number, number, string, number, string, string];
type PendingNode = AudioNode & { stop?: () => void };
interface Uniforms {
  [uniform: string]: THREE.IUniform;
  uL: { value: THREE.Vector4[] };
  uLC: { value: THREE.Vector3[] };
  uLN: { value: number };
  uCool: { value: THREE.Vector3 };
  uHaze: { value: number };
  uHazeH: { value: number };
  uMist: { value: THREE.Vector2 };
  uTime: { value: number };
  uCloud: { value: THREE.Vector4 };
  uCloudO: { value: THREE.Vector2 };
  uDome: { value: THREE.Vector3 };
  uDomeC: { value: THREE.Vector3 };
  uMoon: { value: THREE.Vector4 };
}
interface StoredLight { pos: Vec; col: number[]; t0: number; k: number; flick: boolean; seed: number }
interface LiveLight { pos: Vec; col: number[]; I: number; eye: number; st: number; gh: number; wide?: boolean }
interface Press { id: number; x: number; y: number; at: number; ndc: THREE.Vector2; charge: number; seed: Vec | null; moved: boolean; step: number; pulse: number }
interface Fuse { n: AudioBufferSourceNode; bp: BiquadFilterNode; g: GainNode }
interface Shower { t0: number }
interface Bolt { pos: Vec; t0: number; pulses: [number, number][]; end: number }
interface Show { t0: number; cues: Cue[]; i: number; crown?: number; end?: number }
interface Orb { pos: Vec; size: number; color: number[]; k: number }
interface DotSet { pos: number[]; col: number[]; k: number[]; str: number[] }
interface Pending { end: number; kind: string; nodes: PendingNode[] }
interface ZzFxModule { ZZFX: { audioContext?: { close?: () => Promise<void> }; buildSamples: (...params: number[]) => number[]; sampleRate: number } }

const stage = document.getElementById('stage')!;

// Seeded random keeps the bay the same on every load.
let seed = 4242;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// The scene: the festival bay, a lonesome winter island, or a harbour city.
// The bay and the city ship (Tom, 2026-12-13); ?scene= still opens the island for work.
const SCENES = ['bay', 'island', 'city'];
let place: string = (() => {
  const q = new URLSearchParams(location.search).get('scene');
  if (SCENES.includes(q as string)) return q as string;
  let s: string | null = null;
  try { s = localStorage.getItem('stimming.fireworks.scene'); } catch { /* storage is optional */ }
  return s === 'city' ? 'city' : 'bay';
})();
// The city's dimming: 0 all lights on, 1 at the height of a show.
const cityDim = { value: 0 };

playIntro({ ready: pageReady(9000) });
mark('build');

let renderer!: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false; mark('first-frame');
  throw err;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const canvas = renderer.domElement;
stage.prepend(canvas);
// No preventDefault, so the browser never restores the context.
canvas.addEventListener('webglcontextlost', () => {
  lost = true;
  cancelAnimationFrame(raf); raf = 0;
  stopAll();
  const fail = stage.querySelector<HTMLElement>('.fail');
  if (fail) { fail.textContent = 'The graphics card stopped this toy. Reload the page to try again.'; fail.hidden = false; }
});

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 1, 20000);
camera.position.set(0, 12, 0);
// Layer 1 holds what the water mirrors.
const LIGHT = 1;
const SHORE_Z = -1500;
// The performance ladder's rung; slow frames raise it, never lower it.
let rung = 0;
// The toy starts small and grows after clean frames.
const GROW = [{ budget: 0.45e6, maxDpr: 1 }, { budget: 1.0e6, maxDpr: 1.25 }, { budget: 1.6e6, maxDpr: 1.5 }];
let grow = 0;
let lost = false;
/* ---------- look knobs ---------- */
// Every tunable look value; the Dev sheet (?dev) edits them live.
// Each row: key, label, default, min, max, step.
const FX_ROWS: [string, [string, string, number, number, number, number][]][] = [
  ['Bloom', [
    ['bloom', 'Strength', 0.9, 0, 3, 0.01], ['bloomRadius', 'Radius', 0.5, 0, 1, 0.01],
    ['bloomThreshold', 'Threshold', 0.9, 0, 4, 0.01], ['bloomScale', 'Resolution', 1, 0.25, 1, 0.05],
    ['orbs', 'Orbs', 1, 0, 3, 0.01],
  ]],
  ['Flare streak', [
    ['flare', 'Streak', 1, 0, 3, 0.01], ['flareLength', 'Length', 0.35, 0.02, 1.5, 0.01],
    ['flareThin', 'Thinness', 160, 20, 600, 1], ['flareWarmth', 'Warmth', 0.2, -1, 1, 0.01],
    ['streakFade', 'Fade (s)', 0.12, 0.02, 1, 0.005], ['streakTail', 'Tail share', 0.15, 0, 1, 0.01],
    ['streakTailFade', 'Tail fade (s)', 0.6, 0.05, 4, 0.01],
  ]],
  ['Flare ghosts', [
    ['ghosts', 'Ghosts', 1, 0, 3, 0.01], ['ghostSpread', 'Spread', 1, 0.3, 2, 0.01],
    ['ghostFade', 'Fade (s)', 0.25, 0.02, 2, 0.005],
  ]],
  ['Clouds', [
    ['cloudCover', 'Cloudy cover', 0.52, 0.3, 0.8, 0.005], ['cloudBase', 'Base (m)', 260, 120, 600, 5],
    ['cloudDepth', 'Depth (m)', 300, 50, 600, 5], ['cloudGlow', 'Glow', 0.38, 0, 1.5, 0.01],
  ]],
  ['Night', [
    ['ambient', 'Ambient', 1, 0, 3, 0.01], ['haze', 'Haze', 0.45, 0, 2, 0.01],
    ['bolt', 'Lightning', 1, 0, 4, 0.01], ['boltRate', 'Lightning rate', 1, 0, 4, 0.01],
  ]],
  ['Grade', [
    ['vignette', 'Vignette', 0.5, 0, 1, 0.01], ['grain', 'Grain', 0.03, 0, 0.12, 0.001], ['lift', 'Lift', 1, 0, 4, 0.01],
  ]],
];
const FX_DEF: Record<string, number> = Object.fromEntries(FX_ROWS.flatMap(([, rows]) => rows.map(r => [r[0], r[2]])));
const FX: Record<string, number> = { ...FX_DEF };
/* ---------- end look knobs ---------- */

/* ---------- burst lights ---------- */
// Eight burst lights; every lit shader reads this array.
const LN = 8;
const U = {
  uL: { value: Array.from({ length: LN }, () => new THREE.Vector4()) },
  uLC: { value: Array.from({ length: LN }, () => new THREE.Vector3()) },
  uLN: { value: 0 },
  uCool: { value: new THREE.Vector3(0.47, 0.6, 0.83) },
  uHaze: { value: 0.00045 },
  uHazeH: { value: 140 },
  uMist: { value: new THREE.Vector2(0, 30) },
  uTime: { value: 0 },
  // Cloud deck: base, depth, cover, fade; the offset carries the wind.
  // The fade runs from 0 (no deck) to 1, so the deck eases in and out.
  uCloud: { value: new THREE.Vector4(260, 300, 0.52, 0) },
  uCloudO: { value: new THREE.Vector2() },
  // A city's light dome: azimuth, width, strength; then its colour.
  uDome: { value: new THREE.Vector3(0, 1, 0) },
  uDomeC: { value: new THREE.Vector3(1, 0.62, 0.42) },
} as Uniforms;
// The moon: its direction, then its strength; only the island has one.
U.uMoon = { value: new THREE.Vector4(0, 0, -1, 0) };
if (place === 'island') { const az = 0.21, el = 0.13; U.uMoon.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el), 1); }
// Snowfall follows the cloud: none under a clear sky.
const snowAmt = { value: 0 };
// The island's night is colder and brighter: moonlight on snow.
if (place === 'island') U.uCool.value.multiply(new THREE.Vector3(0.95, 1.12, 1.45));
const LIGHTS_GLSL = /* glsl */`
uniform vec4 uL[${LN}];
uniform vec3 uLC[${LN}];
uniform int uLN;
// Light that a point gets from every live burst; r sets the reach.
vec3 burstLit(vec3 P, float r) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < ${LN}; i++) {
    if (i >= uLN) break;
    vec3 d = uL[i].xyz - P;
    s += uLC[i] * uL[i].w / (1.0 + dot(d, d) / (r * r));
  }
  return s;
}
// Glow that a view ray collects in the haze round each burst.
vec3 burstGlow(vec3 dir) {
  vec3 s = vec3(0.0);
  float up = max(dir.y, 0.0);
  for (int i = 0; i < ${LN}; i++) {
    if (i >= uLN) break;
    vec3 v = uL[i].xyz - cameraPosition;
    float dist = length(v);
    float c = dot(dir, v / dist) - 1.0;
    // A tight core, a mid halo, and a wide lift of the low haze.
    float g = 0.22 * exp(c * 2500.0) + 0.1 * exp(c * 60.0) + 0.05 * exp(c * 5.0) * exp(-up * 7.0);
    s += uLC[i] * uL[i].w * g * (900.0 / dist);
  }
  return s;
}`;
// Flash in 30 ms, fall with tau 0.35 s, then a glow tail with tau 1.5 s.
const flash = (age: number, rise = 0.03) => (age < 0 ? 0 : Math.min(1, age / rise) * (0.78 * Math.exp(-age / 0.35) + 0.22 * Math.exp(-age / 1.5)));
/* ---------- end burst lights ---------- */

/* ---------- K2: noise ---------- */
// Lifted from Night viaduct, Port.
const K2_NOISE = /* glsl */`
float k2hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float k2noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(k2hash(i), k2hash(i + vec2(1, 0)), u.x), mix(k2hash(i + vec2(0, 1)), k2hash(i + vec2(1, 1)), u.x), u.y);
}
float k2fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * k2noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return s;
}`;
/* ---------- end K2 ---------- */

/* ---------- K2: sky ---------- */
// Clear night sky: dark zenith, a cool low band, few faint stars.
// Port's cloud ceiling and amber dome are cut here.
const K2_SKY = /* glsl */`
uniform vec3 uCool;
uniform vec3 uDome;
uniform vec3 uDomeC;
uniform vec4 uMoon;
// The city's light dome: a low, wide band along the horizon.
vec3 domeAt(vec3 dir) {
  float up = max(dir.y, 0.0), da = (atan(dir.x, -dir.z) - uDome.x) / uDome.y;
  return uDomeC * uDome.z * exp(-up * 14.0 - da * da);
}
// The moon: a lit disc with dark seas, a tight halo and a wide one.
vec3 moonSky(vec3 dir) {
  if (uMoon.w <= 0.0) return vec3(0.0);
  float cd = dot(dir, uMoon.xyz);
  if (cd < 0.9) return vec3(0.0);
  float ang = acos(min(cd, 1.0));
  vec3 t1 = normalize(cross(uMoon.xyz, vec3(0.0, 1.0, 0.0))), t2 = cross(t1, uMoon.xyz);
  vec2 m = vec2(dot(dir, t1), dot(dir, t2)) / 0.0105;
  float r = length(m);
  float seas = 1.0 - 0.28 * smoothstep(0.55, 0.15, length(m - vec2(-0.25, 0.2))) - 0.2 * smoothstep(0.4, 0.1, length(m - vec2(0.3, -0.25))) - 0.12 * k2noise(m * 3.0 + 7.0);
  float disc = smoothstep(1.0, 0.94, r) * (0.75 + 0.25 * sqrt(max(1.0 - r * r, 0.0))) * seas;
  vec3 c = vec3(0.98, 0.97, 1.0) * 1.05 * disc + vec3(0.55, 0.62, 0.8) * (0.025 * exp(-ang / 0.025) + 0.01 * exp(-ang / 0.22));
  return c * uMoon.w;
}
// Stars on the sky grid; q is azimuth and height.
float k2starsQ(vec2 q) {
  q *= 260.0;
  vec2 i = floor(q), f = fract(q) - 0.5;
  float h = k2hash(i);
  // About one cell in two hundred holds a star.
  float on = step(0.995, h);
  vec2 o = vec2(k2hash(i + 7.1), k2hash(i + 3.3)) - 0.5;
  return on * exp(-dot(f - o * 0.6, f - o * 0.6) * 60.0) * (0.02 + 0.05 * k2hash(i + 1.7));
}
vec3 k2sky(vec3 dir) {
  float up = max(dir.y, 0.0);
  vec3 col = vec3(0.0016, 0.0021, 0.0045) + uCool * 0.016 * exp(-up * 9.0);
  vec2 q = vec2(atan(dir.x, -dir.z), dir.y);
  col += domeAt(dir);
  float sk = smoothstep(0.03, 0.25, dir.y);
  col += vec3(0.85, 0.9, 1.0) * k2starsQ(q) * sk;
  return col + moonSky(dir) + burstGlow(dir);
}`;
/* ---------- end K2 ---------- */

/* ---------- K2: haze ---------- */
// Height haze along the view ray; burst light lifts its colour.
// Port's fog bank round the port is cut here.
const K2_HAZE = /* glsl */`
uniform float uHaze;
uniform float uHazeH;
uniform vec2 uMist;
${SKY}
// The haze comes from shared/sky.js; the city adds a ground mist.
float k2hazeAmount(vec3 P) {
  return skHazeMist(cameraPosition, P, uHaze, uHazeH, uMist.x, uMist.y);
}
vec3 k2hazeColor(vec3 dir) { return uCool * 0.01 + burstGlow(dir) * 0.8 + domeAt(vec3(dir.x, 0.0, dir.z)) * 0.8; }
vec3 k2haze(vec3 c, vec3 P) {
  return mix(c, k2hazeColor(normalize(P - cameraPosition)), k2hazeAmount(P));
}`;
/* ---------- end K2 ---------- */

/* ---------- cloud deck ---------- */
// A broken deck of low cloud; bursts inside it light it from within.
const CLOUD_SIGMA = 0.024;
// Coverage noise scale across and along the bay.
const CLOUD_F = [0.0017, 0.0029];
const CLOUD_GLSL = /* glsl */`
uniform vec4 uCloud;
uniform vec2 uCloudO;
// Cloud cover over the ground at xz: 0 is clear, 1 is full.
float cloudD(vec2 xz) {
  float n = k2fbm((xz + uCloudO) * vec2(${CLOUD_F[0]}, ${CLOUD_F[1]}) + vec2(3.7, 1.9));
  return smoothstep(1.0 - uCloud.z, 1.16 - uCloud.z, n);
}
// A column's floor and roof: dense parts hang lower and pile higher.
vec2 cloudCol(float D) { return vec2(uCloud.x + 110.0 * (1.0 - D), uCloud.x + uCloud.y * D); }
// The part of a point's light that comes through the deck to the eye.
float cloudVeil(vec3 P) {
  if (uCloud.w < 0.001 || P.y <= uCloud.x) return 1.0;
  vec3 v = P - cameraPosition;
  if (v.y < 1.0) return 1.0;
  float mid = 0.5 * (uCloud.x + min(P.y, uCloud.x + uCloud.y));
  vec3 X = cameraPosition + v * ((mid - cameraPosition.y) / v.y);
  float D = cloudD(X.xz);
  vec2 c = cloudCol(D);
  return mix(1.0, exp(-D * max(min(P.y, c.y) - c.x, 0.0) * length(v) / v.y * ${CLOUD_SIGMA}), uCloud.w);
}`;
// The same density on the CPU, in float32 steps, for lights and orbs.
const f32 = Math.fround, fr = (x: number) => x - Math.floor(x);
function chash(x: number, y: number) {
  x = fr(f32(x * 123.34)); y = fr(f32(y * 456.21));
  const d = f32(x * (x + 45.32) + y * (y + 45.32));
  return fr(f32((x + d) * (y + d)));
}
function cnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = chash(ix, iy), b = chash(ix + 1, iy), c = chash(ix, iy + 1), d = chash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a + (a - b + d - c) * ux) * uy;
}
function cloudD(x: number, z: number) {
  const C = U.uCloud.value, O = U.uCloudO.value;
  let px = (x + O.x) * CLOUD_F[0] + 3.7, py = (z + O.y) * CLOUD_F[1] + 1.9, s = 0, a = 0.5;
  for (let i = 0; i < 5; i++) { s += a * cnoise(px, py); px = px * 2.03 + 17.1; py = py * 2.03 + 9.2; a *= 0.5; }
  const t = Math.min(1, Math.max(0, (s - (1 - C.z)) / 0.16));
  return t * t * (3 - 2 * t);
}
// Light through the deck: to the ground (from above) or to the eye.
function cloudT(P: Vec, eye: boolean) {
  const C = U.uCloud.value;
  if (C.w < 0.001 || P.y <= C.x) return 1;
  const depth = (D: number) => Math.max(Math.min(P.y, C.x + C.y * D) - (C.x + 110 * (1 - D)), 0);
  // The fade blends the veil in, as the shader does.
  const veil = (T: number) => 1 - C.w * (1 - T);
  if (!eye) { const D = cloudD(P.x, P.z); return veil(0.3 + 0.7 * Math.exp(-D * depth(D) * CLOUD_SIGMA)); }
  const o = camera.position, vy = P.y - o.y, t = (0.5 * (C.x + Math.min(P.y, C.x + C.y)) - o.y) / vy;
  const D = cloudD(o.x + (P.x - o.x) * t, o.z + (P.z - o.z) * t);
  return veil(Math.exp(-D * depth(D) * P.distanceTo(o) / vy * CLOUD_SIGMA));
}
/* ---------- end cloud deck ---------- */
const HEAD = `${LIGHTS_GLSL}\n${K2_NOISE}\n${CLOUD_GLSL}\n${K2_SKY}\n${K2_HAZE}`;

/* ---------- sky dome ---------- */
const sky = new THREE.Mesh(new THREE.SphereGeometry(15000, 32, 16), new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false,
  vertexShader: /* glsl */`varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; ${HEAD} void main() { gl_FragColor = vec4(k2sky(normalize(vP - cameraPosition)), 1.0); }`,
}));
sky.renderOrder = -1;
scene.add(sky);

// The deck: four stacked sheets; a sheet shows where its column reaches it.
const CU = {
  uLR: { value: new Array(LN).fill(0) }, uWarm: { value: new THREE.Vector3() }, uGlow: { value: 0.38 },
  // The lit band under the deck: where it starts and ends in z, and how bright.
  uBand: { value: new THREE.Vector4(-3400, -1800, -1500, -400) }, uBandK: { value: 0.006 },
};
const SHEETS = [500, 420, 345, 275];
const cloudGeo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(30000, 16000).rotateX(Math.PI / 2).translate(0, 0, -7000) as unknown as THREE.InstancedBufferGeometry);
// Top sheet first, so each lower sheet draws over the one above.
cloudGeo.setAttribute('aH', new THREE.InstancedBufferAttribute(new Float32Array(SHEETS), 1));
cloudGeo.instanceCount = SHEETS.length;
const cloud = new THREE.Mesh(cloudGeo, new THREE.ShaderMaterial({
  uniforms: { ...U, ...CU }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
  // Premultiplied, like the smoke; the alpha channel stays the mirror's land mask.
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`attribute float aH; varying vec3 vP; varying float vK;
  void main() { vP = position + vec3(0.0, aH, 0.0); vK = aH * 0.01; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; varying float vK; uniform float uLR[${LN}]; uniform vec3 uWarm; uniform float uGlow; uniform vec4 uBand; uniform float uBandK; ${HEAD}
  void main() {
    vec3 v = vP - cameraPosition;
    if (v.y < 1.0) discard;
    vec3 V = normalize(v);
    float fade = 1.0 - smoothstep(4000.0, 11000.0, length(v.xz));
    float D = cloudD(vP.xz);
    if (D * fade < 0.01) discard;
    vec2 c = cloudCol(D);
    float inside = smoothstep(c.x - 30.0, c.x + 30.0, vP.y) * (1.0 - smoothstep(c.y - 50.0, c.y + 10.0, vP.y));
    // Billows break each sheet into lumps; each sheet has its own.
    vec2 q = (vP.xz + uCloudO) * vec2(0.006, 0.009);
    float b = k2noise(q + vK * 3.1) * 0.5 + k2noise(q * 2.7 - vK * 1.7) * 0.3 + k2noise(q * 7.3 + vK) * 0.2;
    float dens = D * inside * smoothstep(0.35, 0.65, b + 0.3 * D - 0.1);
    float a = (1.0 - exp(-dens * min(75.0 / V.y, 700.0) * ${CLOUD_SIGMA})) * fade * uCloud.w;
    if (a < 0.003) discard;
    vec3 lit = vec3(0.0);
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 d = uL[i].xyz - vP;
      float fall = uLR[i] / (1.0 + dot(d, d) / 78400.0);
      // Cloud between this point and the burst shades it.
      float Ly = uL[i].y;
      float dc = Ly < vP.y ? min(vP.y - c.x, vP.y - Ly) : max(min(c.y, Ly) - vP.y, 0.0);
      float sh = exp(-max(dc, 0.0) * D * 0.018);
      // A burst behind the cloud makes its thin parts glow.
      float ph = pow(max(dot(V, normalize(d)), 0.0), 6.0) * (1.0 - a);
      lit += uLC[i] * fall * (0.1 + 0.9 * sh) * (1.0 + 2.0 * ph);
    }
    // The festival's fires, or the city, tint the underside above the shore.
    float shore = smoothstep(uBand.x, uBand.y, vP.z) * (1.0 - smoothstep(uBand.z, uBand.w, vP.z));
    vec3 col = lit * uGlow + uCool * 0.005 + uWarm * uBandK * shore;
    col = mix(col, k2hazeColor(V), k2hazeAmount(vP));
    // Lit air in front of the deck still glows.
    gl_FragColor = vec4((col + burstGlow(V) * 0.3) * a, a);
  }`,
}));
cloud.renderOrder = 0.5;
cloud.frustumCulled = false;
cloud.layers.enable(LIGHT);
scene.add(cloud);

/* ---------- land: beach, hills and the far range ---------- */
// A height field behind a wandering waterline; normals give the relief.
const noise = createNoise2D(rnd);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const shoreZ = (x: number) => SHORE_Z + 120 * noise(x * 0.0004, 7.7);
// Height at x, b metres inland from the waterline: the festival bay.
function bayH(x: number, b: number) {
  if (b < 0) return -2 + b * 0.05;
  const beach = 1.2 + 1.5 * smooth(0, 90, b);
  // Three ridged octaves cut spurs and gullies into the range.
  const r1 = 1 - Math.abs(noise(x * 0.00035, b * 0.0006 + 3.3));
  const r2 = 1 - Math.abs(noise(x * 0.0013, b * 0.0019 + 7.1));
  const r3 = 1 - Math.abs(noise(x * 0.0042, b * 0.0052 + 1.9));
  const m = 45 + 170 * r1 * r1 * (0.6 + 0.4 * noise(x * 0.0001, 1.7)) + 60 * r2 * r2 * r1 + 18 * r3 * r2 + 5 * noise(x * 0.012, b * 0.014);
  return beach + smooth(70, 650, b) * Math.max(0, m);
}
// The harbour city, after Vancouver: the West End and downtown on a low peninsula,
// Stanley Park's forest to the west, the inlet, then the North Shore and its range.
const INLET = [1550, 2650];
const peak = (x: number, b: number, px: number, pb: number, r: number, h: number) => h * Math.exp(-((x - px) ** 2 + (b - pb) ** 2) / (r * r));
function cityH(x: number, b: number) {
  if (b < 0) return -2 + b * 0.05;
  // The peninsula: a seawall, then ground that climbs to a low spine.
  const park = smooth(-650, -950, x);
  const pen = 3 + 22 * smooth(80, 1300, b) * (1 - park) + park * smooth(0, 140, b) * (28 + 10 * noise(x * 0.004, b * 0.004));
  if (b < INLET[0]) return pen;
  // The inlet: the banks drop into deep water.
  if (b < INLET[1]) return Math.min(pen * smooth(INLET[0] + 60, INLET[0], b), -6 + 8 * smooth(INLET[1] - 60, INLET[1], b));
  // The North Shore: a lit hillside, then the range.
  const u = b - INLET[1];
  // The range takes the bay's three ridged octaves, scaled to its distance.
  const hill = 2 + 400 * Math.pow(smooth(0, 1600, u), 1.2) + 4 * noise(x * 0.01, b * 0.01);
  const r1 = 1 - Math.abs(noise(x * 0.0001, u * 0.00017 + 3.3));
  const r2 = 1 - Math.abs(noise(x * 0.00037, u * 0.00054 + 7.1));
  const r3 = 1 - Math.abs(noise(x * 0.0012, u * 0.0015 + 1.9));
  const crest = 260 + 700 * r1 * r1 * (0.6 + 0.4 * noise(x * 0.00003, 1.7)) + 250 * r2 * r2 * r1 + 75 * r3 * r2 + 20 * noise(x * 0.0035, b * 0.004);
  // A valley after the near range keeps the two skylines apart.
  const near = Math.max(0, crest) * smooth(600, 3600, u) * (1 - 0.6 * smooth(3900, 5600, u));
  // The far massif stands higher and broader, pale in the haze.
  const f1 = 1 - Math.abs(noise(x * 0.00016, u * 0.00016 + 11.2));
  const f2 = 1 - Math.abs(noise(x * 0.0005, u * 0.0005 + 4.4));
  const f3 = 1 - Math.abs(noise(x * 0.0015, u * 0.0016 + 8.6));
  const far = (1600 + 900 * f1 * f1 + 340 * f2 * f2 * f1 + 90 * f3 * f2) * smooth(4900, 7600, u) * (1 - 0.35 * smooth(7900, 8850, u));
  const m = Math.max(near, far);
  return hill + m;
}
// Land height for the current place; the island has its own path in sceneH.
function landH(x: number, b: number) { return place === 'city' ? cityH(x, b) : bayH(x, b); }
// The winter island: one snowy hill out on open water, a white range far off.
const ISLE = { x: 150, z: -1250 };
const isleR = (a: number) => 320 + 70 * noise(Math.cos(a) * 0.9, Math.sin(a) * 0.9 + 4.2);
function islandH(x: number, z: number) {
  const dx = x - ISLE.x, dz = (z - ISLE.z) * 1.15, r = Math.hypot(dx, dz), R = isleR(Math.atan2(dz, dx)), u = 1 - r / R;
  let h = -6;
  // A low dome with two humps and rough ground.
  if (u > 0) {
    const k1 = Math.exp(-((dx + 70) ** 2 + dz * dz) / 16200), k2 = Math.exp(-((dx - 130) ** 2 + (dz + 40) ** 2) / 9800);
    h = 2 + 26 * Math.pow(u, 0.9) + (62 * k1 + 34 * k2) * Math.min(1, u * 3) + 5 * noise(x * 0.02, z * 0.02) + 2 * noise(x * 0.08, z * 0.08);
  }
  else if (u > -0.1) h = 2 + 80 * u;
  // The far range stands about 7 km off.
  const far = smooth(-6200, -7600, z);
  if (far > 0) { const r1 = 1 - Math.abs(noise(x * 0.00025, 3.1)); h = Math.max(h, far * (120 + 520 * r1 * r1 + 60 * noise(x * 0.002, 1.3))); }
  return h;
}
// A point on the island: angle round it (pi/2 faces the shore), share of its radius, lift.
const isleAt = (a: number, f: number, y = 0) => {
  const r = isleR(a) * f, x = ISLE.x + Math.cos(a) * r, z = ISLE.z + (Math.sin(a) * r) / 1.15;
  return new THREE.Vector3(x, islandH(x, z) + y, z);
};
// Height at any point, for every scene.
const sceneH = (x: number, z: number) => (place === 'island' ? islandH(x, z) : landH(x, shoreZ(x) - z));
// A point on the land: x across, b inland, lifted by y.
const landAt = (x: number, b: number, y = 0) => new THREE.Vector3(x, landH(x, b) + y, shoreZ(x) - b);
// The island scene's land: one grid, finest round the island.
function gridGeometry() {
  const NX = 480, NZ = 220, pos = [], bb = [], idx = [];
  for (let j = 0; j <= NZ; j++) {
    const z = -200 - 9300 * Math.pow(j / NZ, 1.8);
    for (let i = 0; i <= NX; i++) {
      const u = (i / NX) * 2 - 1, x = Math.sign(u) * 9000 * Math.pow(Math.abs(u), 2.2) + ISLE.x * (1 - Math.abs(u));
      const h = islandH(x, z);
      pos.push(x, h, z);
      bb.push(h);
    }
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, c = a + NX + 1;
    idx.push(a, a + 1, c, a + 1, c + 1, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(bb, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function landGeometry() {
  const city = place === 'city', NX = 760, NB = city ? 200 : 96, pos = [], bb = [], idx = [];
  for (let j = 0; j <= NB; j++) {
    // Rows bunch up near the shore, where the beach sits.
    const b = -30 + (city ? 11530 : 1630) * Math.pow(j / NB, city ? 1.9 : 1.6);
    for (let i = 0; i <= NX; i++) {
      const x = -9000 + 18000 * (i / NX);
      pos.push(x, landH(x, b), shoreZ(x) - b);
      bb.push(b);
    }
  }
  for (let j = 0; j < NB; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, c = a + NX + 1;
    idx.push(a, a + 1, c, a + 1, c + 1, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(bb, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ---------- festival: campfires and light dots on the beach ---------- */
const FN = 16;
const FIRE = linFit(0.74, 0.17, 52) as Triple;
const fires: Vec[] = [];
// Fire flicker, shared by the flames and the light they cast.
const FIRE_GLSL = /* glsl */`
uniform vec4 uF[${FN}];
uniform float uTime;
uniform vec3 uFireCol;
uniform float uPace;
float fireFlick(float seed) {
  float t = uTime;
  float f = sin(t * 7.3 + seed * 11.0) * 0.5 + sin(t * 13.1 + seed * 5.0) * 0.3 + sin(t * 23.7 + seed * 3.0) * 0.2;
  return 0.8 + 0.2 * f * uPace;
}
// Light from every campfire onto a surface with normal N.
vec3 fireLit(vec3 P, vec3 N) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < ${FN}; i++) {
    vec3 L = uF[i].xyz + vec3(0.0, 1.5, 0.0) - P;
    float d2 = dot(L, L);
    s += vec3(max(dot(N, L * inversesqrt(d2)), 0.0) * fireFlick(uF[i].w) / (1.0 + d2 / 500.0));
  }
  return s * uFireCol;
}`;
const FU = {
  uF: { value: Array.from({ length: FN }, (_, i) => new THREE.Vector4(0, -1e5, 0, i * 1.37)) },
  uFireCol: { value: new THREE.Vector3(...FIRE) },
  uPace: { value: 1 },
};

// The land's height on a regular grid; shaders march it for shadows.
const HB = place === 'island' ? { x0: -900, z0: -1800, w: 2100, d: 1100, nx: 512, nz: 256 } : { x0: -4500, z0: -3400, w: 9000, d: 2000, nx: 768, nz: 192 };
function heightTexture() {
  const data = new Uint16Array(HB.nx * HB.nz);
  for (let j = 0; j < HB.nz; j++) for (let i = 0; i < HB.nx; i++) {
    const x = HB.x0 + HB.w * (i / (HB.nx - 1)), z = HB.z0 + HB.d * (j / (HB.nz - 1));
    data[j * HB.nx + i] = THREE.DataUtils.toHalfFloat(sceneH(x, z));
  }
  const t = new THREE.DataTexture(data, HB.nx, HB.nz, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
// One uniform set serves the full land and its cheap mirror copy.
const LU = { ...U, ...FU, tHeight: { value: null as unknown as THREE.DataTexture }, uHB: { value: new THREE.Vector4(HB.x0, HB.z0, 1 / HB.w, 1 / HB.d) } };
const landMat = (mirror: boolean, sc: number) => new THREE.ShaderMaterial({
  uniforms: LU, defines: mirror ? { MIRROR: 1, SCENE: sc } : { SCENE: sc },
  vertexShader: /* glsl */`attribute float aB; varying vec3 vP; varying vec3 vN; varying float vB;
  void main() { vB = aB; vN = normal; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying float vB; ${HEAD} ${FIRE_GLSL}
  uniform sampler2D tHeight;
  uniform vec4 uHB;
  float landY(vec2 xz) {
    vec2 uv = (xz - uHB.xy) * uHB.zw;
    return (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) ? -10.0 : texture2D(tHeight, uv).r;
  }
  // Soft shadow: march toward the light and test the height field.
  float shade(vec3 P, vec3 Lp) {
    vec3 d = Lp - P;
    float len = length(d), s = 1.0;
    for (int k = 1; k <= 10; k++) {
      float t = float(k) / 10.0;
      t = t * t * 0.5;
      vec3 q = P + d * t;
      s = min(s, clamp((q.y - landY(q.xz)) / (t * len * 0.025 + 1.0), 0.0, 1.0));
    }
    return s;
  }
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
    #if SCENE == 1
    // Snow on gentle slopes, dark rock on steep ones, wet stone at the waterline.
    float snow = smoothstep(0.55, 0.8, N.y) * smoothstep(1.0, 3.5, vB);
    vec3 alb = mix(vec3(0.045, 0.048, 0.055), vec3(0.5, 0.53, 0.6), snow);
    #elif SCENE == 2
    // A pale seawall, dark streets, then conifer forest on the park and the North Shore.
    float quay = 1.0 - smoothstep(20.0, 70.0, vB);
    float park = smoothstep(-650.0, -950.0, vP.x) * step(vB, ${INLET[0]}.0);
    float north = step(${INLET[1]}.0, vB);
    float forest = max(park, north) * (1.0 - quay);
    float tex = k2noise(vP.xz * 0.03) * 0.6 + k2noise(vP.xz * 0.11) * 0.4;
    vec3 alb = mix(vec3(0.045, 0.045, 0.047), vec3(0.15, 0.145, 0.14), quay);
    alb = mix(alb, vec3(0.03, 0.042, 0.034) * (0.6 + 0.8 * tex), forest);
    alb *= 1.0 - 0.45 * smoothstep(0.2, 0.6, 1.0 - N.y);
    // Streets and homes glow faintly between the lights.
    vec3 emit = vec3(1.0, 0.66, 0.4) * 0.0016 * (1.0 - forest) * step(60.0, vB) * step(vB, ${INLET[0]}.0)
      + vec3(1.0, 0.7, 0.45) * 0.0026 * north * (1.0 - smoothstep(260.0, 680.0, vP.y)) * (0.4 + tex);
    #else
    // Pale sand on the beach; dark scrub, then darker rock on steep slopes.
    float sand = 1.0 - smoothstep(40.0, 140.0, vB);
    vec3 alb = mix(vec3(0.07, 0.066, 0.06), vec3(0.19, 0.17, 0.14), sand);
    alb *= 1.0 - 0.55 * smoothstep(0.2, 0.6, 1.0 - N.y);
    #endif
    // Each burst lights the slopes that face it; wrap lets light creep round a ridge.
    vec3 lit = vec3(0.0), fill = vec3(0.0);
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 L = uL[i].xyz - vP;
      float d2 = dot(L, L);
      L *= inversesqrt(d2);
      float ndl = max(dot(N, L), 0.0), wrap = max((dot(N, L) + 0.3) / 1.3, 0.0);
      // The lit haze above throws a soft, wide fill; upward faces take most.
      fill += uLC[i] * uL[i].w * (0.45 + 0.55 * N.y) / (1.0 + d2 / 1.2e7);
      // Slopes that graze the light catch a bright rim.
      // Flat sand skips it: seen edge-on, it reads as a hard bright line.
      float rim = pow(1.0 - max(dot(N, V), 0.0), 2.0) * smoothstep(0.0, 0.4, ndl) * smoothstep(0.08, 0.35, 1.0 - N.y);
      // The two brightest lights cast shadows over the ridges.
      float sh = 1.0;
      #ifndef MIRROR
      if (i < 2 && ndl > 0.0 && uL[i].w > 0.05) sh = shade(vP + N * 2.0, uL[i].xyz);
      #endif
      lit += uLC[i] * uL[i].w * (wrap + 0.8 * rim) * sh / (1.0 + d2 / 2.2e6);
    }
    // Faint sky light from above keeps the shapes readable; snow holds moonlight.
    vec3 amb = uCool * 0.006 * (0.3 + 0.7 * N.y);
    #if SCENE == 1
    amb *= 1.0 + 6.0 * snow;
    #endif
    #if SCENE == 1
    // Moonlight from one side; bursts light the snow a little less than bare rock.
    amb += vec3(0.62, 0.7, 0.9) * 0.12 * max(dot(N, uMoon.xyz), 0.0) * uMoon.w;
    // Backlit snow catches a thin rim of moonlight on its ridges.
    amb += vec3(0.62, 0.7, 0.9) * 0.05 * snow * uMoon.w * pow(1.0 - max(dot(N, V), 0.0), 2.0) * smoothstep(-0.3, 0.4, dot(N, uMoon.xyz));
    lit *= 0.65;
    #endif
    // Campfires reach only the beach; the mirror skips them.
    vec3 fl = vec3(0.0);
    #ifndef MIRROR
    if (SCENE == 1 || vB < 300.0) fl = fireLit(vP, N) * 1.2;
    #endif
    vec3 c = alb * (amb + lit * 2.0 + fill * 0.3 + fl);
    #if SCENE == 2
    c += emit;
    #endif
    #if SCENE == 1
    // Snow glints: a soft sheen toward each burst.
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 L = normalize(uL[i].xyz - vP);
      c += uLC[i] * uL[i].w * snow * 0.05 * pow(max(dot(reflect(-L, N), V), 0.0), 16.0);
    }
    #endif
    gl_FragColor = vec4(k2haze(c, vP), 1.0);
  }`,
});


// Unlit hulls and steel, drawn with the barges' material once it exists.
let darkParts: THREE.BufferGeometry[] = [];
// Light dots: string lights, lanterns, torches and a few homes up the hill.
let dots: DotSet = { pos: [], col: [], k: [], str: [] };
const WARM = linFit(0.86, 0.09, 75), AMBER = linFit(0.78, 0.15, 60), COOLW = linFit(0.9, 0.04, 240);
const PARTY = [linFit(0.7, 0.2, 25), linFit(0.78, 0.18, 145), linFit(0.65, 0.17, 260), linFit(0.82, 0.15, 85), linFit(0.7, 0.2, 330)];
function dot(p: Vec, col: number[], k: number, size: number, tw: number, str = -1, set: DotSet = dots) { set.pos.push(p.x, p.y, p.z); set.col.push(...col); set.k.push(k, size, tw, rnd() * 100); set.str.push(str); }
// High lamps, such as ski runs, stay out of the mirror.
let hiDots: DotSet = { pos: [], col: [], k: [], str: [] };
const dotMat = new THREE.ShaderMaterial({
  uniforms: { ...U, ...FU, uDpr: { value: 1 }, uBrown: { value: new THREE.Vector2(-1, 0) } },
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`attribute vec3 aCol; attribute vec4 aK; attribute float aStr; uniform float uDpr; uniform float uTime; uniform float uPace;
  // A brown-out: string index and how far it dims.
  uniform vec2 uBrown;
  varying vec3 vCol; varying float vFire; varying vec3 vP;
  void main() {
    vP = position;
    vFire = aK.z < 0.0 ? 1.0 : 0.0;
    float t = uTime;
    // Fires flicker; party strings and phones twinkle a little.
    float f = aK.z < 0.0
      ? 0.8 + 0.2 * (sin(t * 7.3 - aK.z * 11.0) * 0.5 + sin(t * 13.1 - aK.z * 5.0) * 0.3 + sin(t * 23.7 - aK.z * 3.0) * 0.2) * uPace
      : 1.0 - aK.z * uPace * (0.5 + 0.5 * sin(t * (1.5 + fract(aK.w) * 3.0) + aK.w));
    if (abs(aStr - uBrown.x) < 0.5) f *= 1.0 - uBrown.y;
    vCol = aCol * aK.x * f;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aK.y * uDpr;
  }`,
  fragmentShader: /* glsl */`varying vec3 vCol; varying float vFire; varying vec3 vP; ${HEAD}
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    // Flames stand taller than they are wide.
    float a = vFire > 0.5 ? exp(-(q.x * q.x * 40.0 + q.y * q.y * 9.0)) : exp(-dot(q, q) * 18.0);
    // Lamps above the cloud base, such as the ski runs, sit behind the deck.
    gl_FragColor = vec4(vCol * 1.7 * a * (1.0 - k2hazeAmount(vP) * 0.6) * cloudVeil(vP), 0.0);
  }`,
});

const makeBargeMat = (bob: boolean) => new THREE.ShaderMaterial({
  uniforms: bob ? { ...U, uBob: { value: 1 } } : U,
  defines: bob ? { BOB: 1 } : {},
  vertexShader: /* glsl */`varying vec3 vP; varying vec3 vN;
  #ifdef BOB
  uniform float uBob; uniform float uTime;
  #endif
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vec3 n = mat3(modelMatrix) * normal;
    #ifdef BOB
    // Roll turns about the barge's long axis; the group origin is its centre line.
    float ph = w.x * 0.013, zc = modelMatrix[3].z;
    float a = 0.012 * sin(uTime * 0.55 + ph * 1.7) * uBob, s = sin(a), c = cos(a);
    vec2 yz = vec2(w.y, w.z - zc);
    w.yz = vec2(c * yz.x - s * yz.y, s * yz.x + c * yz.y + zc);
    n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z);
    w.y += 0.12 * sin(uTime * 0.7 + ph) * uBob;
    #endif
    vP = w.xyz; vN = normalize(n);
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`,
  fragmentShader: /* glsl */`varying vec3 vP; varying vec3 vN; ${HEAD}
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP), lit = vec3(0.0), spec = vec3(0.0);
    float wet = 1.0 - smoothstep(0.15, 0.35, vP.y);
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 L = uL[i].xyz - vP;
      float d2 = dot(L, L);
      vec3 Ld = L * inversesqrt(d2);
      float att = uL[i].w / (1.0 + d2 / 1.4e6), nl = max(dot(N, Ld), 0.0);
      lit += uLC[i] * att * nl;
      spec += uLC[i] * att * pow(max(dot(N, normalize(Ld + V)), 0.0), 40.0) * step(0.0, nl);
    }
    vec3 base = mix(vec3(0.075, 0.07, 0.065), vec3(0.09, 0.055, 0.04), 1.0 - smoothstep(0.4, 0.8, vP.y));
    vec3 c = base * (uCool * 0.006 * (0.4 + 0.6 * N.y) + lit * 1.7) * (1.0 - 0.4 * wet) + spec * 0.35 * (1.0 + wet);
    gl_FragColor = vec4(k2haze(c, vP), 1.0);
  }`,
});
const bargeMat = makeBargeMat(false);
const bargeHullMat = makeBargeMat(true);
bargeHullMat.uniforms.uBob.value = reduced() ? 0 : 1;

/* ---------- places ---------- */
// Each place builds once, on first use, into its own group.
interface PlaceData { group: THREE.Group; fires: Vec[]; tex: THREE.DataTexture }
const places: Record<string, PlaceData> = {};
// Needs place === p: the land height reads the current place.
function buildPlace(p: string): PlaceData {
  const group = new THREE.Group();
  dots = { pos: [], col: [], k: [], str: [] };
  hiDots = { pos: [], col: [], k: [], str: [] };
  darkParts = [];
  const fl: Vec[] = [];
  if (p === 'bay') for (const [cx, n] of [[-700, 4], [-330, 2], [90, 3], [520, 4], [880, 2], [-1050, 1]]) {
    for (let i = 0; i < n && fl.length < FN; i++) fl.push(landAt(cx + (rnd() - 0.5) * 140, 18 + rnd() * 50, 1));
  }
  // The island has one fire by the cabin; the city has none.
  if (p === 'island') fl.push(isleAt(1.75, 0.82, 1));
  if (p === 'bay') {
    // String lights sag between poles near the fires.
    for (let s = 0; s < 7; s++) {
      const x0 = (rnd() - 0.5) * 2200, len = 60 + rnd() * 120, b0 = 10 + rnd() * 60, n = Math.round(len / 5), party = rnd() < 0.45;
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = x0 + len * t, sag = 2.2 * 4 * t * (1 - t);
        dot(landAt(x, b0 + 8 * Math.sin(t * 3 + s), 5 - sag), party ? PARTY[i % 5] : WARM, 0.45, 2.0, party ? 0.2 : 0.05, s);
      }
    }
    // Lanterns, torches and phones scattered over the beach.
    for (let i = 0; i < 240; i++) {
      const r = rnd(), col = r < 0.45 ? AMBER : r < 0.75 ? WARM : r < 0.9 ? COOLW : PARTY[i % 5];
      dot(landAt((rnd() - 0.5) * 2600, 4 + rnd() * 200, 1 + rnd() * 1.5), col, 0.4 + rnd() * 0.8, 1.6 + rnd() * 1.2, rnd() < 0.3 ? 0.6 : 0.08);
    }
    // A few homes and a winding path of lamps up the hill.
    for (let i = 0; i < 105; i++) dot(landAt((rnd() - 0.5) * 3600, 160 + rnd() * 700, 2), rnd() < 0.7 ? AMBER : WARM, 0.25 + rnd() * 0.4, 1.6, 0.02);
    // Boats at anchor on the bay, each a small cluster of lamps.
    for (let i = 0; i < 11; i++) {
      const z = -350 - rnd() * 1050, x = (rnd() - 0.5) * 1.1 * -z, n = 2 + Math.floor(rnd() * 4);
      for (let j = 0; j < n; j++) dot(new THREE.Vector3(x + (rnd() - 0.5) * 8, 1 + rnd() * (j ? 3 : 7), z + (rnd() - 0.5) * 4), j ? AMBER : WARM, 0.6 + rnd() * 0.5, 2.2, 0.03);
    }
    // Paper lanterns afloat on the water, in loose drifts.
    for (let i = 0; i < 85; i++) {
      const z = -250 - Math.pow(rnd(), 0.7) * 1150, x = (rnd() - 0.5) * 1.05 * -z;
      dot(new THREE.Vector3(x, 0.4, z), rnd() < 0.85 ? AMBER : PARTY[i % 5], 0.35 + rnd() * 0.35, 1.8, 0.25);
    }
  }
  if (p === 'island') {
    // A cabin window and a lamp by its door, a beacon on the point, and nothing else.
    dot(isleAt(1.8, 0.7, 3), AMBER, 0.9, 2.4, 0.03); dot(isleAt(1.83, 0.7, 2.6), AMBER, 0.7, 2.0, 0.03);
    dot(isleAt(1.7, 0.78, 2.2), WARM, 0.8, 2.2, 0.05);
    dot(isleAt(0.35, 0.93, 10.5), COOLW, 1.6, 3.2, 0.9);
  }
  if (p === 'city') {
    // The seawall's lamps round English Bay, and the avenue behind the beach.
    for (let x = -2600; x <= 1800; x += 18) dot(landAt(x + (rnd() - 0.5) * 5, 6, 5), rnd() < 0.7 ? WARM : AMBER, 0.5, 1.7, 0.02);
    for (let x = -650; x <= 900; x += 26) dot(landAt(x, 48 + (rnd() - 0.5) * 6, 7), AMBER, 0.45, 1.6, 0.02);
    // The North Shore: a road along the water, then homes that thin out up the slope.
    const nsAt = (x: number, u: number, y: number) => landAt(x, INLET[1] + u, y);
    for (let x = -6200; x <= 6200; x += 26) dot(nsAt(x + (rnd() - 0.5) * 8, 40 + 20 * noise(x * 0.001, 2.2), 6), AMBER, 0.42, 1.5, 0.02);
    for (let i = 0, n = 0; i < 12000 && n < 2600; i++) {
      const x = (rnd() - 0.5) * 11000, u = 70 + Math.pow(rnd(), 1.4) * 1900, p = nsAt(x, u, 3);
      if (p.y > 620 || rnd() < p.y / 900) continue;
      const r = rnd();
      dot(p, r < 0.55 ? AMBER : r < 0.85 ? WARM : COOLW, 0.35 + rnd() * 0.4, 1.5 + rnd() * 0.7, 0.02);
      n++;
    }
    // Ski runs light the faces of three mountains: strings of white lamps down from each top.
    // Each lit area is a few short runs, read from afar as a soft white patch.
    for (const [px, pb, runs, len] of [[900, 6300, 3, 260], [3600, 7100, 2, 230], [-4200, 6900, 2, 220]]) {
      for (let r = 0; r < runs; r++) {
        const x0 = px + (r - (runs - 1) / 2) * 110, bend = (rnd() - 0.5) * 120;
        for (let t = 0, k = 0; t <= 1; t += 10 / len, k++) {
          const x = x0 + bend * Math.sin(t * 2.6), bb = pb - 160 - len * t;
          dot(landAt(x, bb, 4), COOLW, 0.2, 1.3, 0.03, -1, hiDots);
          if (k % 3 === 0) dot(landAt(x, bb, 2), COOLW, 0.035, 10, 0, -1, hiDots);
        }
      }
      // The lodge at the top.
      for (let k = 0; k < 10; k++) dot(landAt(px + (rnd() - 0.5) * 70, pb - 100 - rnd() * 60, 3 + rnd() * 6), rnd() < 0.6 ? WARM : AMBER, 0.45, 1.7, 0.02, -1, hiDots);
    }
    // Freighters at anchor in the bay: lamps along the deck, a lit bridge aft.
    const SHIPS = [[-430, -1180, 0.15], [530, -1290, -0.1], [-760, -1430, 0.05]];
    for (const [x, z, a] of SHIPS) {
      const c = Math.cos(a), sn = Math.sin(a), at = (u: number, y: number, v = 0) => new THREE.Vector3(x + u * c - v * sn, y, z + u * sn + v * c);
      // Deck lamps along the hatches, then lit cabins in rows down the house side.
      for (let u = -74; u <= 44; u += 12) dot(at(u, 13.5, 8), WARM, 0.5, 1.7, 0.02);
      for (let row = 0; row < 4; row++) for (let u = 51.5; u <= 64.5; u += 2.6) if (rnd() < 0.55) dot(at(u, 12.8 + row * 2.8, 12.3), rnd() < 0.7 ? COOLW : WARM, 0.45, 1.5, 0.03);
      // The bridge glass faces the bow; the masthead lights sit fore and aft.
      for (let v = -9; v <= 9; v += 2.25) dot(at(50.8, 25.6, v), COOLW, 0.35, 1.4, 0.03);
      dot(at(-80, 23.2), COOLW, 0.9, 2.2, 0.02); dot(at(58, 34.6), COOLW, 0.9, 2.2, 0.02);
    }
  }
  if (p === 'city') {
    /* The skyline: slim glass towers, densest and tallest in the core. */
    const parts: THREE.BufferGeometry[] = [], dark = darkParts;
    let id = 0;
    const RED_A = linFit(0.6, 0.22, 25), NECK = linFit(0.9, 0.07, 160);
    // Each box carries its id, kind (0 homes, 1 offices) and top.
    const tower = (g: THREE.BufferGeometry, kind: number, top: number) => {
      const n = g.attributes.position.count;
      g.setAttribute('aK', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [id, kind, top]).flat(), 3));
      parts.push(g); id++;
    };
    const box = (w: number, h: number, d: number, base: Vec, kind: number, shape?: (x: number, t: number) => number) => {
      const g = new THREE.BoxGeometry(w, h, d, 1, shape ? 10 : 1, 1);
      if (shape) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, shape(P.getX(i), (P.getY(i) + h / 2) / h)); g.computeVertexNormals(); }
      g.translate(base.x, base.y + h / 2, base.z);
      tower(g, kind, base.y + h);
      if (h > 140) dot(new THREE.Vector3(base.x, base.y + h + 2, base.z), RED_A, 1.2, 2.6, 0.9);
    };
    // Landmarks, loosely placed: the tallest tower, a round-topped lookout, a twisting tower by the bridge.
    const SPECIAL = [[560, 1000], [980, 1350], [860, 240]];
    box(30, 201, 26, landAt(560, 1000), 1);
    {
      const base = landAt(980, 1350);
      box(22, 140, 22, base, 1);
      const disc = new THREE.CylinderGeometry(24, 20, 11, 28).translate(base.x, base.y + 146, base.z);
      tower(disc, 1, base.y + 151.5);
      for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; dot(new THREE.Vector3(base.x + Math.cos(a) * 24.5, base.y + 146, base.z + Math.sin(a) * 24.5), WARM, 0.8, 2.0, 0.03); }
    }
    // The base is narrow and the tower flares out as it climbs.
    box(44, 150, 30, landAt(860, 240), 0, (x, t) => x * (0.32 + 0.68 * t) - (1 - t) * 12);
    // Uneven cuts split the ground into blocks, so no rows form.
    const blocks: number[][] = [];
    const split = (x0: number, x1: number, b0: number, b1: number) => {
      const w = x1 - x0, d = b1 - b0;
      if (Math.max(w, d) < 80 || (Math.max(w, d) < 118 && rnd() < 0.45)) { blocks.push([x0, x1, b0, b1]); return; }
      const cut = 0.32 + rnd() * 0.36;
      if (w > d) { const m = x0 + w * cut; split(x0, m, b0, b1); split(m, x1, b0, b1); }
      else { const m = b0 + d * cut; split(x0, x1, b0, m); split(x0, x1, m, b1); }
    };
    split(-710, 1680, 70, 1460);
    // Three open squares: x, depth, radius.
    const PARKS = [[-260, 430, 70], [430, 760, 85], [1190, 600, 70]];
    const open = (x: number, bb: number, list: number[][], r?: number) => list.some(([sx, sb, sr]) => Math.hypot(sx - x, sb - bb) < (r ?? sr));
    // One building on a lot: a slab, a point tower or a plain block.
    const raise = (x: number, bb: number, lotW: number, lotD: number, h: number, kind: number) => {
      const fitW = lotW - 6, fitD = lotD - 6, form = rnd();
      let w = kind ? 28 + rnd() * 16 : 20 + rnd() * 11, d = kind ? 24 + rnd() * 14 : 19 + rnd() * 11;
      if (form < 0.13) {
        const long = 46 + rnd() * 18, thin = 14 + rnd() * 4;
        if (fitW > fitD) { w = long; d = thin; } else { w = thin; d = long; }
        h *= 0.72;
      } else if (form < 0.3) { w = d = 16 + rnd() * 5; h *= 1.1; }
      w = Math.min(w, fitW); d = Math.min(d, fitD);
      const at = landAt(x, bb);
      const up = (bw: number, bh: number, bd: number, y: number, dx = 0, dz = 0) => box(bw, bh, bd, new THREE.Vector3(at.x + dx, at.y + y, at.z + dz), kind);
      let y = 0;
      // A wide low podium carries the tower, set to one side.
      if (h > 45 && rnd() < 0.2) {
        const pw = Math.min(w + 12 + rnd() * 16, fitW), pd = Math.min(d + 10 + rnd() * 14, fitD), ph = 9 + rnd() * 9;
        const dx = (rnd() - 0.5) * (pw - w), dz = (rnd() - 0.5) * (pd - d);
        up(pw, ph, pd, 0);
        at.x += dx; at.z += dz; y = ph; h -= ph;
      }
      // Setbacks: each upper tier is narrower than the one below.
      const tiers = h > 65 && rnd() < 0.24 ? (rnd() < 0.3 ? 3 : 2) : 1;
      let dx = 0, dz = 0;
      for (let t = 0; t < tiers; t++) {
        const th = t === tiers - 1 ? h : h * (0.55 + rnd() * 0.2);
        up(w, th, d, y, dx, dz);
        y += th; h -= th;
        const nw = w * (0.66 + rnd() * 0.18), nd = d * (0.66 + rnd() * 0.18);
        dx += (rnd() - 0.5) * (w - nw); dz += (rnd() - 0.5) * (d - nd);
        w = nw; d = nd;
      }
    };
    // The West End is homes, the core mostly offices.
    for (const [x0, x1, b0, b1] of blocks) {
      const bw = x1 - x0, bd = b1 - b0;
      // A wide or deep block sometimes holds two buildings.
      const two = Math.max(bw, bd) > 74 && rnd() < 0.3, lots = two ? 2 : 1;
      for (let n = 0; n < lots; n++) {
        const lw = two && bw >= bd ? bw / 2 : bw, ld = two && bw < bd ? bd / 2 : bd;
        const x = x0 + (two && bw >= bd ? n * lw : 0) + lw * (0.3 + rnd() * 0.4);
        const bb = b0 + (two && bw < bd ? n * ld : 0) + ld * (0.3 + rnd() * 0.4);
        if (open(x, bb, SPECIAL, 70) || open(x, bb, PARKS)) continue;
        const west = smooth(-680, -520, x) * (1 - smooth(20, 160, x));
        const core = smooth(260, 460, x) * (1 - smooth(1200, 1450, x)) * smooth(320, 650, bb);
        const yale = smooth(760, 950, x) * (1 - smooth(1400, 1600, x)) * (1 - smooth(450, 650, bb));
        const zone = Math.max(west, core, yale);
        // The gap between the West End and the core keeps a few low blocks.
        if (zone < 0.05) { if (rnd() < 0.18 && x > -600 && x < 1500) box(Math.min(24 + rnd() * 16, lw - 6), 10 + rnd() * 14, Math.min(22 + rnd() * 12, ld - 6), landAt(x, bb), 0); continue; }
        if (rnd() > zone * (two ? 0.3 : 0.38)) continue;
        const isCore = core >= west && core >= yale, office = isCore && rnd() < 0.6;
        // Heights cluster: a slow swell over the ground, then a long tail of tall towers.
        const swell = 0.75 + 0.5 * noise(x * 0.0016, bb * 0.0016 + 4.4);
        let h;
        if (isCore) h = (70 + 110 * Math.pow(rnd(), 1.6)) * swell + (rnd() < 0.12 ? 50 + rnd() * 40 : 0);
        else if (yale > west) h = (45 + 95 * Math.pow(rnd(), 1.5)) * swell;
        else h = (28 + 80 * Math.pow(rnd(), 1.7)) * swell + bb * 0.03;
        // Close to the beach the towers step down; a few low blocks fill the gaps.
        h *= 0.5 + 0.5 * smooth(60, 420, bb);
        if (rnd() < 0.1) h = 12 + rnd() * 18;
        raise(x, bb, lw, ld, h, office ? 1 : 0);
      }
    }
    const towers = new THREE.Mesh(mergeGeometries(parts), new THREE.ShaderMaterial({
      uniforms: { ...U, uDim: cityDim },
      vertexShader: /* glsl */`attribute vec3 aK; varying vec3 vP; varying vec3 vN; varying vec3 vK;
      void main() { vK = aK; vN = normal; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
      fragmentShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying vec3 vK; uniform float uTime; uniform float uDim; ${HEAD}
      void main() {
        vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
        float office = vK.y, id = vK.x;
        // Facade metres: homes have 2.9 m floors and 3.2 m bays; offices 3.8 m floors and 1.6 m mullions.
        vec2 f = abs(N.z) > abs(N.x) ? vP.xy : vP.zy;
        vec2 fs = office > 0.5 ? vec2(1.6, 3.8) : vec2(3.2, 2.9);
        vec2 g = f / fs, cell = floor(g), fr = fract(g);
        float hs = k2hash(cell + id * 13.1), hf = k2hash(vec2(cell.y, id * 7.7));
        float wall = step(0.5, 1.0 - abs(N.y));
        // Homes: windows above a pale balcony slab. Offices: whole floors lit between mullions.
        float win = office > 0.5 ? step(0.08, fr.x) * step(0.12, fr.y) * step(fr.y, 0.92) : step(0.14, fr.x) * step(fr.x, 0.86) * step(0.3, fr.y) * step(fr.y, 0.88);
        float slab = office > 0.5 ? 0.0 : (1.0 - step(0.12, fr.y)) * 0.6;
        float on = office > 0.5 ? step(0.8, hf) * step(0.15, hs) : step(0.74, hs);
        on *= step(0.05, fract(hs * 7.3 + floor(uTime / 23.0 + hs * 5.0) * 0.37));
        // As the show grows, offices go dark floor by floor and homes window by window.
        on *= step(uDim * 0.8, fract((office > 0.5 ? hf : hs) * 31.7));
        // Windows below a pixel blur to their average, so far towers do not shimmer.
        float blur = clamp(fwidth(g.x) * 0.8, 0.0, 1.0);
        win = mix(win, 0.55, blur);
        slab = mix(slab, 0.08, blur);
        vec3 wc = office > 0.5 ? vec3(0.8, 0.9, 1.0) : mix(vec3(1.0, 0.72, 0.42), vec3(0.72, 0.84, 1.0), step(0.84, fract(hs * 13.7)));
        // Glass: each pane tilts a hair on its own, so it mirrors its own bit of sky.
        // Far panes blur together, so their tilt fades and they never fizz.
        vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N) + vec3(1e-4, 0.0, 0.0));
        vec2 tilt = (vec2(k2hash(cell + id * 3.7), k2hash(cell.yx + id * 5.3)) - 0.5) * 0.11 * (1.0 - blur * 0.8);
        vec3 Np = normalize(N + T * tilt.x + vec3(0.0, tilt.y, 0.0));
        vec3 R = reflect(-V, Np);
        float pane = office > 0.5 ? 0.9 : win;
        float fres = 0.05 + 0.55 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 glass = k2sky(R) * fres * (office > 0.5 ? 1.0 : 0.6) * wall * (0.4 + 0.6 * pane);
        vec3 lit = vec3(0.0), spec = vec3(0.0), mir = vec3(0.0);
        for (int i = 0; i < ${LN}; i++) {
          if (i >= uLN) break;
          vec3 L = uL[i].xyz - vP;
          float d2 = dot(L, L);
          L *= inversesqrt(d2);
          lit += uLC[i] * uL[i].w * max((dot(N, L) + 0.25) / 1.25, 0.0) / (1.0 + d2 / 2.2e6);
          // A burst glints in the panes that tilt toward it.
          spec += uLC[i] * uL[i].w * pow(max(dot(R, L), 0.0), 320.0) * wall * pane / (1.0 + d2 / 3.0e7);
          // The glass mirrors the burst as a soft coloured smear.
          mir += uLC[i] * uL[i].w * pow(max(dot(R, L), 0.0), 18.0) / (1.0 + d2 / 3.0e7);
        }
        vec3 base = mix(vec3(0.03, 0.045, 0.05), vec3(0.09, 0.09, 0.09), slab);
        vec3 c = base * (uCool * 0.006 + lit * 1.2) + glass + spec * 2.4 + mir * fres * wall * (0.4 + 0.6 * pane) * 0.6 + wc * win * on * wall * 0.22;
        // Some crowns glow: a lit band round the top floors.
        float crown = step(0.7, k2hash(vec2(id, 3.1))) * step(130.0, vK.z) * smoothstep(6.0, 4.5, vK.z - vP.y) * wall;
        c += vec3(0.85, 0.92, 1.0) * crown * 0.1;
        gl_FragColor = vec4(k2haze(c, vP), 1.0);
      }`,
    }));
    towers.layers.enable(LIGHT);
    group.add(towers);

    /* The suspension bridge west of the park: towers, a deck and a necklace of lamps. */
    const A = landAt(-1500, INLET[0] - 30), B = landAt(-950, INLET[1] + 30);
    const bp = (t: number) => new THREE.Vector3(A.x + (B.x - A.x) * t, 0, A.z + (B.z - A.z) * t);
    const deckY = (t: number) => 38 + 23 * Math.sin(Math.PI * t);
    const ax = new THREE.Vector3(B.x - A.x, 0, B.z - A.z).normalize(), side = new THREE.Vector3(-ax.z, 0, ax.x);
    const yaw = Math.atan2(-ax.z, ax.x);
    for (let k = 0; k < 24; k++) {
      const t0 = k / 24, t1 = (k + 1) / 24, p0 = bp(t0), p1 = bp(t1), len = p0.distanceTo(p1) + 1;
      const g = new THREE.BoxGeometry(len, 2.5, 16).rotateY(yaw).translate((p0.x + p1.x) / 2, (deckY(t0) + deckY(t1)) / 2, (p0.z + p1.z) / 2);
      dark.push(g);
    }
    const TW = [0.34, 0.66];
    for (const t of TW) for (const sgn of [-1, 1]) {
      const p = bp(t).addScaledVector(side, sgn * 9);
      dark.push(new THREE.BoxGeometry(4, 111, 4).translate(p.x, 55.5, p.z));
      dot(new THREE.Vector3(p.x, 113, p.z), RED_A, 1.1, 2.4, 0.9);
    }
    // Main cables: from each anchor to a tower top, and a sag between the towers.
    const cableY = (t: number) => (t < TW[0] ? deckY(0) + (111 - deckY(0)) * (t / TW[0]) ** 1.6
      : t > TW[1] ? deckY(1) + (111 - deckY(1)) * ((1 - t) / (1 - TW[1])) ** 1.6
      : 111 - (111 - deckY(0.5) - 4) * (1 - ((t - 0.5) / (TW[1] - 0.5)) ** 2));
    for (const sgn of [-1, 1]) for (let t = 0; t <= 1.0001; t += 0.012) {
      const p = bp(t).addScaledVector(side, sgn * 9);
      dot(new THREE.Vector3(p.x, cableY(t), p.z), NECK, 0.7, 1.9, 0.02);
    }
    for (let t = 0; t <= 1.0001; t += 0.02) { const p = bp(t); dot(new THREE.Vector3(p.x, deckY(t) + 6, p.z), AMBER, 0.5, 1.6, 0.02); }

    /* The freighters, after a handymax bulk carrier: hatches and cranes forward, a tall house aft. */
    for (const [x, z, a] of [[-430, -1180, 0.15], [530, -1290, -0.1], [-760, -1430, 0.05]]) {
      const ship: THREE.BufferGeometry[] = [];
      const part = (w: number, h: number, d: number, u: number, y: number, v = 0) => ship.push(new THREE.BoxGeometry(w, h, d).translate(u, y, v));
      // The hull runs from u -88 at the stem to u 72 at the stern.
      const hull = new THREE.BoxGeometry(160, 10, 24, 32, 1, 2);
      const hp = hull.attributes.position;
      for (let i = 0; i < hp.count; i++) {
        const u = hp.getX(i) - 8, top = hp.getY(i) > 0;
        // The bow narrows to a flared stem, and the deck sheers up toward it.
        const f = Math.min(1, Math.max(0, (-50 - u) / 38));
        hp.setZ(i, hp.getZ(i) * (1 - 0.94 * Math.pow(f, 1.6) * (top ? 0.92 : 1)));
        if (top) hp.setY(i, hp.getY(i) + 2.5 * f * f); else hp.setX(i, hp.getX(i) + 12 * f * f);
        // The stern rounds in plan, and its counter overhangs the waterline.
        const g = Math.min(1, Math.max(0, (u - 52) / 20));
        hp.setZ(i, hp.getZ(i) * (1 - (top ? 0.4 : 0.7) * g * g));
        if (top) hp.setY(i, hp.getY(i) + 0.8 * g); else hp.setX(i, hp.getX(i) - 7 * g * g);
      }
      hull.computeVertexNormals();
      ship.push(hull.translate(-8, 5, 0));
      // A forecastle at the bow, with a foremast.
      part(16, 2.4, 9, -79, 12.8);
      part(0.5, 9, 0.5, -80, 18.5);
      // Five raised hatch coamings, with a crane on the centre line between each pair.
      for (const u of [-62, -38, -14, 10, 34]) part(15, 2.2, 16, u, 11.1);
      for (const u of [-50, -26, -2, 22]) {
        part(1.8, 12, 1.8, u, 16);
        part(3, 2.2, 3, u, 22.6);
        ship.push(new THREE.BoxGeometry(16, 0.7, 0.7).translate(8, 0, 0).rotateZ(0.42).translate(u, 22, 0));
      }
      // The house: five decks, full beam, with a slight setback toward the top.
      part(16, 8, 24, 58, 14);
      part(15, 6, 23, 58.5, 21);
      // The bridge: a deck with glass forward, and wings that reach past the hull side.
      part(13, 3, 21, 57.5, 25.5);
      part(3, 0.7, 30, 51.5, 26.6);
      part(14, 0.6, 22, 57.5, 27.3);
      // Lifeboats hang in davits on both sides of the house.
      for (const v of [-13, 13]) part(7, 2, 2.4, 62, 17, v);
      // The funnel stands aft of the bridge, with a dark cap; the mast sits on the bridge roof.
      part(5, 8, 6, 68, 28);
      part(5.6, 1, 6.6, 68, 32.5);
      part(0.5, 7, 0.5, 58, 31);
      for (const g of ship) dark.push(g.rotateY(-a).translate(x, 0, z));
    }
  }
  // The flames: one tall sprite per fire.
  for (const [i, f] of fl.entries()) { dot(f.clone().setY(f.y + 0.6), FIRE, 2.2, 6.5, -1 - i * 1.37); }
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(dots.pos, 3));
  dotGeo.setAttribute('aCol', new THREE.Float32BufferAttribute(dots.col, 3));
  dotGeo.setAttribute('aK', new THREE.Float32BufferAttribute(dots.k, 4));
  dotGeo.setAttribute('aStr', new THREE.Float32BufferAttribute(dots.str, 1));
  const dotPts = new THREE.Points(dotGeo, dotMat);
  dotPts.layers.enable(LIGHT);
  group.add(dotPts);
  if (hiDots.pos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(hiDots.pos, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(hiDots.col, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(hiDots.k, 4));
    g.setAttribute('aStr', new THREE.Float32BufferAttribute(hiDots.str, 1));
    group.add(new THREE.Points(g, dotMat));
  }
  if (darkParts.length) {
    const darkMesh = new THREE.Mesh(mergeGeometries(darkParts), bargeMat);
    darkMesh.layers.enable(LIGHT);
    group.add(darkMesh);
  }
  // The main camera sees the full land; the mirror sees the cheap copy.
  const sc = SCENES.indexOf(p);
  const land = new THREE.Mesh(p === 'island' ? gridGeometry() : landGeometry(), landMat(false, sc));
  const landMirror = new THREE.Mesh(land.geometry, landMat(true, sc));
  landMirror.layers.set(LIGHT);
  group.add(land, landMirror);
  return { group, fires: fl, tex: heightTexture() };
}
// Per-place uniforms: the sky dome, the deck tint, the fires and the shadow height map.
function applyPlace(p: string) {
  const d = places[p];
  fires.length = 0; fires.push(...d.fires);
  if (p === 'city') {
    U.uDome.value.set(0.12, 1.4, 0.011);
    // A ground mist softens tower bases and the seawall.
    U.uMist.value.set(0.0006, 28);
    // Over the city, its own light glows orange on the deck, from the bay to the range.
    CU.uWarm.value.set(1, 0.6, 0.38); CU.uBand.value.set(-8000, -4500, -1700, -700); CU.uBandK.value = 0.03;
  } else {
    U.uDome.value.set(0, 1, 0);
    U.uMist.value.set(0, 30);
    CU.uWarm.value.set(...FIRE); CU.uBand.value.set(-3400, -1800, -1500, -400); CU.uBandK.value = 0.006;
  }
  // Empty slots sit far below the world, so they light nothing.
  FU.uF.value.forEach((s, i) => { const f = fires[i]; if (f) s.set(f.x, f.y, f.z, i * 1.37); else s.set(0, -1e5, 0, i * 1.37); });
  LU.tHeight.value = d.tex;
}
places[place] = buildPlace(place);
scene.add(places[place].group);
applyPlace(place);
/* ---------- end places ---------- */


/* ---------- snowfall (island) ---------- */
// Flakes drift down near the camera; burst light catches each one.
if (place === 'island') {
  const N = 6000, P = new Float32Array(N * 3), A = new Float32Array(N);
  for (let i = 0; i < N; i++) { P[i * 3] = (rnd() - 0.5) * 900; P[i * 3 + 1] = rnd() * 220; P[i * 3 + 2] = -30 - rnd() * 700; A[i] = rnd(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('aS', new THREE.BufferAttribute(A, 1));
  const flakes = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uDpr: dotMat.uniforms.uDpr, uSnow: snowAmt },
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */`attribute float aS; uniform float uDpr; uniform float uTime; uniform float uSnow; varying vec3 vCol; varying vec3 vP; ${LIGHTS_GLSL}
    uniform vec3 uCool;
    void main() {
      // Each flake falls at its own pace, sways, and drifts on a light wind.
      vec3 p = position;
      p.y = mod(p.y - uTime * (0.9 + aS * 0.9), 220.0);
      p.x = mod(p.x + 450.0 + uTime * 1.4 + sin(uTime * 0.7 + aS * 40.0) * 1.5, 900.0) - 450.0;
      vP = p;
      float d = length(p - cameraPosition);
      // Fewer flakes fall as the cloud thins; none under a clear sky.
      float on = step(aS, uSnow);
      vCol = (uCool * 0.05 + burstLit(p, 420.0) * 0.16) * on;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      gl_PointSize = on * clamp(320.0 / d, 1.2, 5.0) * uDpr;
    }`,
    fragmentShader: /* glsl */`varying vec3 vCol; varying vec3 vP;
    void main() { vec2 q = gl_PointCoord - 0.5; gl_FragColor = vec4(vCol * exp(-dot(q, q) * 16.0), 0.0); }`,
  }));
  flakes.frustumCulled = false;
  scene.add(flakes);
}
/* ---------- end snowfall ---------- */

/* ---------- barges ---------- */
// Seven small firing floats at anchor, a little in front of where the shells burst.
// They carry no lamps; bursts and their own muzzle flashes light them.
// The Distance setting moves the line; every shell leaves from the nearest one.
const BARGE_X = (place === 'island' ? [-260, 560] : [-1050, -700, -350, 0, 350, 700, 1050]).map(x => x + (rnd() - 0.5) * 80);
const barges = new THREE.Group();
{
  const parts: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => parts.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  for (const bx of BARGE_X) {
    // The hull: the bottom is 2 m shorter at each end, so bow and stern rake.
    const h = new THREE.BoxGeometry(26, 1.4, 9);
    const hp = h.attributes.position;
    for (let i = 0; i < hp.count; i++) if (hp.getY(i) < 0 && Math.abs(hp.getX(i)) > 12) hp.setX(i, Math.sign(hp.getX(i)) * 11);
    h.computeVertexNormals();
    parts.push(h.translate(bx, 0.3, 0));
    // Bulwarks along both long sides.
    for (const s of [-1, 1]) box(26, 0.5, 0.2, bx, 1.25, s * 4.4);
    // Two mortar racks: a frame and a grid of tubes tilted out over the water.
    const rows = 5 + Math.floor(rnd() * 3);
    for (const [rx, rz] of [[-5, 0.5], [5, -0.5]]) {
      box(6, 0.4, 3, bx + rx, 1.2, rz);
      for (let i = 0; i < rows; i++) for (let j = 0; j < 3; j++) {
        const tube = new THREE.CylinderGeometry(0.16, 0.16, 1.3, 6).translate(0, 0.65, 0).rotateX(-0.14);
        parts.push(tube.translate(bx + rx + ((i + 0.5) / rows - 0.5) * 6, 1.4, rz + (j - 1)));
      }
    }
    // A shed with a pitched roof at one end, a mast and a cross yard.
    const sx = bx + (rnd() < 0.5 ? -1 : 1) * 10.3;
    box(2.4, 2.2, 2.4, sx, 2.1, 0);
    parts.push(new THREE.CylinderGeometry(1.5, 1.5, 2.6, 3).rotateX(-Math.PI / 2).scale(1, 0.5, 1).translate(sx, 3.575, 0));
    parts.push(new THREE.CylinderGeometry(0.12, 0.12, 6, 5).translate(sx, 6.2, 0));
    parts.push(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 4).rotateZ(Math.PI / 2).translate(sx, 8.6, 0));
  }
  const hull = new THREE.Mesh(mergeGeometries(parts), bargeHullMat);
  hull.layers.enable(LIGHT);
  barges.add(hull);
}
scene.add(barges);
// The island's furniture: tiered pines, a cabin, a lighthouse, boulders and ice floes.
// Each part carries its albedo and whether snow settles on it.
if (place === 'island') {
  const parts: THREE.BufferGeometry[] = [];
  const part = (g: THREE.BufferGeometry, col: number[], snowy = 1) => {
    const n = g.attributes.position.count;
    g.setAttribute('aC', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => col).flat(), 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(new Array(n).fill(snowy), 1));
    parts.push(g.index ? g.toNonIndexed() : g);
  };
  const PINE = [0.018, 0.032, 0.024], BARK = [0.04, 0.025, 0.015], ROCK = [0.04, 0.042, 0.048];
  // Pines: three tiers on a short trunk, thicker in groves.
  for (let k = 0, n = 0; k < 2400 && n < 150; k++) {
    const p = isleAt(rnd() * Math.PI * 2, 0.12 + rnd() * 0.8);
    if (p.y < 4 || p.y > 82 || noise(p.x * 0.012, p.z * 0.012) < -0.15) continue;
    const h = 9 + rnd() * 11, lean = (rnd() - 0.5) * 0.06;
    part(new THREE.CylinderGeometry(0.25, 0.35, h * 0.3, 5).translate(p.x, p.y + h * 0.12, p.z), BARK, 0);
    for (const [r, hh, y] of [[0.32, 0.46, 0.3], [0.24, 0.4, 0.52], [0.15, 0.36, 0.74]]) {
      part(new THREE.ConeGeometry(h * r, h * hh, 9).rotateZ(lean).translate(p.x, p.y + h * y, p.z), PINE);
    }
    n++;
  }
  // The cabin by the fire: log walls, a steep roof and a stone chimney.
  {
    const c = isleAt(1.79, 0.7), yaw = 0.25;
    const at = (g: THREE.BufferGeometry) => g.rotateY(yaw).translate(c.x, c.y, c.z);
    part(at(new THREE.BoxGeometry(8, 4, 6).translate(0, 1.8, 0)), BARK, 0);
    for (const s of [-1, 1]) part(at(new THREE.BoxGeometry(9, 0.35, 4.1).rotateX(s * 0.72).translate(0, 4.9, s * 1.55)), [0.035, 0.03, 0.03]);
    part(at(new THREE.BoxGeometry(0.9, 3, 0.9).translate(2.6, 5.8, -1)), ROCK);
  }
  // The lighthouse on the point: a white tower with a red band.
  {
    const l = isleAt(0.35, 0.93);
    part(new THREE.CylinderGeometry(1.1, 1.6, 9, 14).translate(l.x, l.y + 4.5, l.z), [0.42, 0.42, 0.44], 0);
    part(new THREE.CylinderGeometry(1.32, 1.42, 1.6, 14).translate(l.x, l.y + 6, l.z), [0.32, 0.03, 0.03], 0);
    part(new THREE.CylinderGeometry(1.5, 1.5, 0.5, 14).translate(l.x, l.y + 9.2, l.z), [0.05, 0.05, 0.05]);
    part(new THREE.ConeGeometry(1.3, 1.4, 14).translate(l.x, l.y + 11.8, l.z), [0.3, 0.03, 0.03]);
  }
  // Boulders at the waterline, each with a cap of snow.
  for (let k = 0; k < 46; k++) {
    const a = rnd() * Math.PI * 2, p = isleAt(a, 0.97 + rnd() * 0.07), r = 1.5 + rnd() * 3.5;
    part(new THREE.DodecahedronGeometry(r, 0).scale(1, 0.55 + rnd() * 0.3, 1).rotateY(rnd() * 3).translate(p.x, Math.max(p.y, 0) + r * 0.2, p.z), ROCK);
  }
  // Ice floes: flat, ragged plates afloat round the shore.
  for (let k = 0; k < 60; k++) {
    const a = rnd() * Math.PI * 2, f = 1.04 + Math.pow(rnd(), 1.6) * 0.5, R = isleR(a) * f, r = 2 + rnd() * 8;
    const x = ISLE.x + Math.cos(a) * R, z = ISLE.z + (Math.sin(a) * R) / 1.15;
    const g = new THREE.CylinderGeometry(r, r, 0.5, 7);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const j = 0.65 + 0.7 * chash(P.getX(i) * 0.3 + k, P.getZ(i) * 0.3); P.setX(i, P.getX(i) * j); P.setZ(i, P.getZ(i) * j); }
    g.computeVertexNormals();
    part(g.rotateY(rnd() * 3).translate(x, 0.12, z), [0.3, 0.32, 0.37]);
  }
  const isleMat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */`attribute vec3 aC; attribute float aS; varying vec3 vP; varying vec3 vN; varying vec3 vC; varying float vS;
    void main() { vC = aC; vS = aS; vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying vec3 vC; varying float vS; ${HEAD}
    void main() {
      vec3 N = normalize(vN);
      float snow = vS * smoothstep(0.42, 0.8, N.y);
      vec3 alb = mix(vC, vec3(0.5, 0.53, 0.6), snow), lit = vec3(0.0);
      for (int i = 0; i < ${LN}; i++) {
        if (i >= uLN) break;
        vec3 L = uL[i].xyz - vP;
        float d2 = dot(L, L);
        lit += uLC[i] * uL[i].w * max((dot(N, L * inversesqrt(d2)) + 0.2) / 1.2, 0.0) / (1.0 + d2 / 1.4e6);
      }
      vec3 amb = uCool * 0.006 * (0.4 + 0.6 * N.y) * (1.0 + 6.0 * snow) + vec3(0.62, 0.7, 0.9) * 0.12 * max(dot(N, uMoon.xyz), 0.0) * uMoon.w;
      gl_FragColor = vec4(k2haze(alb * (amb + lit * 1.1), vP), 1.0);
    }`,
  });
  const isle = new THREE.Mesh(mergeGeometries(parts), isleMat);
  isle.layers.enable(LIGHT);
  scene.add(isle);
}
// The line sits 150 m in front of the burst plane, so the hulls read.
const placeBarges = () => { barges.position.z = -shellDist() + 150; barges.updateMatrixWorld(); };
// The nearest barge's deck, with a little scatter between its racks.
function bargeBase(x: number, out: Vec) {
  let best = BARGE_X[0];
  for (const bx of BARGE_X) if (Math.abs(bx - x) < Math.abs(best - x)) best = bx;
  return out.set(best + (rnd() - 0.5) * 12, 2, barges.position.z + (rnd() - 0.5) * 3);
}
// A spot on the beach near the waterline, for the small shells.
const beachBase = (x: number, out: Vec) => out.copy(place === 'island' ? isleAt(Math.PI / 2 + (rnd() - 0.5) * 1.8, 0.9 + rnd() * 0.06, 0.5) : landAt(x + (rnd() - 0.5) * 60, 12 + rnd() * 30, 0.5));
// Mid and big shells and the showpieces leave the barges; small ones leave the beach.
const BARGE_ONLY = new Set(['supernova', 'galaxy', 'cascade', 'saturn', 'smiley', 'rainbow', 'butterfly', 'star', 'cube', 'jelly', 'swarm', 'heart']);
const fromBeach = (type: string, cal: number) => cal < 1.35 && !BARGE_ONLY.has(type);
// Beach shells burst over the shore, just behind the waterline.
const beachDist = () => (place === 'island' ? -ISLE.z : -SHORE_Z - 40);
/* ---------- end barges ---------- */

/* ---------- the crowd ---------- */
// Excitement rises with the burst light and falls back over about 9 s.
// It raises phones over the crowd and sets off camera flashes.
const CROWD_N = place === 'island' ? 1 : 420;
// One phone spot on the shore of a place.
const crowdSpot = (p: string) => (p === 'island' ? new THREE.Vector3(0, -1e4, 0) : landAt((rnd() - 0.5) * 2600, p === 'city' ? 8 + rnd() * 70 : 6 + Math.pow(rnd(), 1.5) * 160, 1.6));
const crowdPos: number[] = [], crowdSeed: number[] = [];
for (let i = 0; i < CROWD_N; i++) {
  const p = crowdSpot(place);
  crowdPos.push(p.x, p.y, p.z);
  // Threshold for this phone, and a seed.
  crowdSeed.push(0.08 + rnd() * 0.85, rnd());
}
const crowdGeo = new THREE.BufferGeometry();
crowdGeo.setAttribute('position', new THREE.Float32BufferAttribute(crowdPos, 3));
crowdGeo.setAttribute('aS', new THREE.Float32BufferAttribute(crowdSeed, 2));
const flashAt = new THREE.Float32BufferAttribute(new Float32Array(CROWD_N).fill(-1e4), 1);
flashAt.setUsage(THREE.DynamicDrawUsage);
crowdGeo.setAttribute('aF', flashAt);
const CU2 = { uCrowd: { value: 0 } };
const crowdMat = new THREE.ShaderMaterial({
  uniforms: { ...U, ...CU2, uDpr: dotMat.uniforms.uDpr },
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`attribute vec2 aS; attribute float aF; uniform float uDpr; uniform float uTime; uniform float uCrowd;
  varying vec3 vCol; varying vec3 vP; varying float vFl;
  void main() {
    // A phone goes up once excitement passes its threshold, and comes down after.
    float up = smoothstep(aS.x, aS.x + 0.12, uCrowd);
    vec3 p = position + vec3(0.0, 0.7 * up, 0.0);
    vP = p;
    // A camera flash: a 60 ms white pop, gone in a third of a second.
    float age = uTime - aF;
    float fl = age >= 0.0 && age < 0.33 ? exp(-age / 0.06) : 0.0;
    // A phone LED flash: cool blue-white.
    vCol = vec3(0.5, 0.68, 1.0) * up * 1.0 + vec3(0.72, 0.84, 1.0) * fl * 4.0;
    vFl = fl;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (up > 0.01 || fl > 0.01) ? (1.8 + 12.0 * fl) * uDpr : 0.0;
  }`,
  fragmentShader: /* glsl */`varying vec3 vCol; varying vec3 vP; varying float vFl; ${HEAD}
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    // A flash is a tiny core with a thin horizontal streak; a phone is a soft dot.
    float k = vFl > 0.01 ? exp(-dot(q, q) * 160.0) + 0.5 * exp(-q.y * q.y * 900.0) * exp(-abs(q.x) * 7.0) : exp(-dot(q, q) * 18.0);
    gl_FragColor = vec4(vCol * k * (1.0 - k2hazeAmount(vP) * 0.6), 0.0);
  }`,
});
const crowdPts = new THREE.Points(crowdGeo, crowdMat);
crowdPts.frustumCulled = false;
crowdPts.layers.enable(LIGHT);
scene.add(crowdPts);
const crowd = { E: 0, F: 0, last: 0 };
// Called once per drawn frame from updateLights.
function crowdTick() {
  const dt = Math.min(0.25, Math.max(0, simT - crowd.last));
  crowd.last = simT;
  let raw = 0;
  for (const L of live) if (!L.wide && L.st !== undefined && L.I > 0.05 && L.col !== SEED) raw += L.I;
  const target = 1 - Math.exp(-raw / 1.6);
  // Fast to rise, slow to settle.
  const tau = target > crowd.E ? 0.6 : 9;
  crowd.E += (target - crowd.E) * (1 - Math.exp(-dt / tau));
  if (crowd.E < 0.002) crowd.E = 0;
  CU2.uCrowd.value = crowd.E;
  // Flashes follow the burst light and fade within about 2 s of the last burst.
  const lit = raw > 0.05 ? 1 : 0;
  crowd.F += (lit - crowd.F) * (1 - Math.exp(-dt / (lit ? 0.3 : 1.2)));
  // Flashes per second: about 3 after one shell, about 40 at Showtime's peak.
  if (reduced() || crowd.E < 0.04 || crowd.F < 0.02) return;
  const rate = (1 + 40 * crowd.E * crowd.E) * crowd.F;
  let n = 0;
  for (let k = rate * dt; k > 0; k--) if (Math.random() < Math.min(1, k)) {
    flashAt.setX(Math.floor(Math.random() * CROWD_N), simT + Math.random() * dt);
    n++;
  }
  if (n) flashAt.needsUpdate = true;
}
// Now and then one string of lights browns out for a moment.
const brown = { s: -1, t0: 0, next: 30 + Math.random() * 40 };
function brownTick() {
  const u = dotMat.uniforms.uBrown.value;
  if (reduced()) { u.set(-1, 0); return; }
  if (brown.s < 0 && simT > brown.next) { brown.s = Math.floor(Math.random() * 7); brown.t0 = simT; }
  if (brown.s < 0) return;
  const a = simT - brown.t0;
  // A stutter down, a dim hold, a stutter back up.
  const dip = a < 0.5 ? (Math.sin(a * 60) > 0 ? 0.7 : 0.25) : a < 1.6 ? 0.7 : a < 2.0 ? (Math.sin(a * 50) > 0 ? 0.5 : 0.1) : 0;
  u.set(brown.s, dip);
  if (a > 2.0) { brown.s = -1; brown.next = simT + 25 + Math.random() * 50; u.set(-1, 0); }
}
/* ---------- end crowd ---------- */

/* ---------- K6: burst particles ---------- */
// A ring buffer of star slots on one instanced streak quad.
// Each frame moves only uTime; a burst writes its stars once.
const CAP = 48000;
const G = new THREE.Vector3(0, -9.8, 0);
const RAMPS = [
  linFit(0.62, 0.24, 25), // strontium red
  linFit(0.75, 0.2, 150), // barium green
  linFit(0.6, 0.15, 255), // copper blue, dim on purpose
  linFit(0.82, 0.16, 80), // sodium gold
  linFit(0.97, 0.02, 90), // magnesium white
  linFit(0.58, 0.2, 310), // strontium and copper purple
  linFit(0.74, 0.18, 55), // calcium orange
  linFit(0.8, 0.13, 195), // aqua
  linFit(0.72, 0.19, 350), // pink
];
const EMBER = linFit(0.5, 0.17, 35);
const starGeo = new THREE.InstancedBufferGeometry();
// Three columns, tail (0), middle (1) and head (2), so a trail can bend.
// y runs across the streak.
starGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0, 2, -1, 0, 2, 1, 0], 3));
starGeo.setIndex([0, 2, 3, 0, 3, 1, 2, 4, 5, 2, 5, 3]);
const slot = (name: string) => {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
  a.setUsage(THREE.DynamicDrawUsage);
  starGeo.setAttribute(name, a);
  return a;
};
const aA = slot('aA'), aB = slot('aB'), aC = slot('aC'), aD = slot('aD');
starGeo.instanceCount = 0;
const starMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: U.uTime, uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: 1 }, uSteady: { value: reduced() ? 1 : 0 },
    uG: { value: G }, uRamp: { value: RAMPS.map(c => new THREE.Vector3(...c)) }, uEmber: { value: new THREE.Vector3(...EMBER) },
    uCloud: U.uCloud, uCloudO: U.uCloudO,
  },
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`
  attribute vec4 aA, aB, aC, aD;
  uniform float uTime, uDpr, uSteady;
  uniform vec2 uRes;
  uniform vec3 uG, uRamp[9], uEmber;
  varying vec3 vCol, vColT, vLWH;
  varying float vS, vY, vSpark, vSeed;
  ${K2_NOISE}
  ${CLOUD_GLSL}
  // Linear drag, a = G - k v, in closed form: no stored state.
  vec3 starPos(vec3 p0, vec3 v0, float k, float t) {
    vec3 vt = uG / k;
    return p0 + vt * t + (v0 - vt) * (1.0 - exp(-k * t)) / k;
  }
  float hash11(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
  // Fish stars swim off in wriggles a few metres wide.
  vec3 wig(float a, float sd) { return vec3(sin(a * 9.0 + sd), cos(a * 7.0 + sd * 1.3), sin(a * 8.0 + sd * 0.7)) * 3.0 * smoothstep(0.1, 0.4, a); }
  vec3 path(float t) {
    vec3 p = starPos(aA.xyz, aB.xyz, aB.w, t);
    if (abs(aD.x - 4.0) < 0.5) p += wig(t, aD.y);
    return p;
  }
  // Screen position in pixels, and the clip position for output.
  vec2 scr(vec3 p, out vec4 clip) { clip = projectionMatrix * viewMatrix * vec4(p, 1.0); return clip.xy / clip.w * 0.5 * uRes; }
  void main() {
    float age = uTime - aA.w, life = aC.y;
    if (age < 0.0 || age > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float f = age / life, tr = min(aC.z, age);
    // Three points on the true path, so the trail follows the fall.
    vec4 c0, c1, c2;
    vec3 ph = path(age);
    vec2 s0 = scr(path(age - tr), c0), s1 = scr(path(age - tr * 0.5), c1), s2 = scr(ph, c2);
    float L01 = length(s1 - s0), len = L01 + length(s2 - s1);
    // The core is w wide; the quad is wider to hold the head's halo.
    float w = aC.w * uDpr * (1.0 - 0.5 * f), W = w * 2.4;
    int col = int(position.x + 0.5);
    vec4 c = col == 0 ? c0 : col == 1 ? c1 : c2;
    vec2 dir = col == 0 ? s1 - s0 : col == 1 ? s2 - s0 : s2 - s1;
    dir = length(dir) > 1e-3 ? normalize(dir) : vec2(0.0, 1.0);
    float s = col == 0 ? -W : col == 1 ? L01 : len + W;
    vec2 off = vec2(-dir.y, dir.x) * position.y * W + dir * (col == 0 ? -W : col == 2 ? W : 0.0);
    c.xy += off / (0.5 * uRes) * c.w;
    gl_Position = c;
    vS = s; vY = position.y * W; vLWH = vec3(len, w, W); vSeed = aD.y;
    // aD: x kind (1 strobe, 2 willow, 3 comet, 4 fish, 5 glitter), y seed, z second colour + 1, w gain.
    vec3 chem = uRamp[int(aC.x + 0.5)];
    if (aD.z > 0.5) chem = mix(chem, uRamp[int(aD.z - 0.5)], smoothstep(0.4, 0.55, f));
    vec3 col3 = chem * 0.8;
    float b = 1.0 - smoothstep(0.75, 1.0, f);
    if (aD.x < 2.5) {
      // White-hot first, then the chemical colour, then an ember red.
      col3 = mix(vec3(1.0, 0.95, 0.85) * 1.6, chem, smoothstep(0.02, 0.12, f));
      col3 = mix(col3, uEmber * 0.5, smoothstep(0.6, 1.0, f));
    }
    // Strobe stars blink at 12 Hz; reduced motion holds them steady.
    if (abs(aD.x - 1.0) < 0.5) b *= mix(step(0.45, hash11(aD.y + floor(age * 12.0))), 0.7, uSteady);
    if (abs(aD.x - 2.0) < 0.5) b *= 0.85 + 0.15 * hash11(aD.y + floor(age * 30.0));
    if (abs(aD.x - 5.0) < 0.5) b *= mix(0.3 + 1.2 * step(0.6, hash11(aD.y + floor(age * 25.0))), 0.7, uSteady);
    // Stars above the deck shine through it, dimmed by its depth.
    b *= cloudVeil(ph);
    vCol = col3 * 4.0 * aD.w * b;
    // The tail is spent fuel: cooler and redder than the head.
    vColT = mix(vCol, uEmber * 4.0 * aD.w * b * 0.5, 0.55);
    // Willow, comet and glitter tails sparkle; the rest shimmer a little.
    vSpark = (abs(aD.x - 2.0) < 0.5 || abs(aD.x - 3.0) < 0.5 || abs(aD.x - 5.0) < 0.5) ? 0.8 : 0.25;
  }`,
  fragmentShader: /* glsl */`
  varying vec3 vCol, vColT, vLWH;
  varying float vS, vY, vSpark, vSeed;
  void main() {
    float len = vLWH.x, W = vLWH.z;
    // A core thinner than a pixel aliases; widen it and dim it to match.
    float w = max(vLWH.y, 0.8), dim = min(vLWH.y / 0.8, 1.0);
    // Distance from the tail-to-head path: a capsule with round ends.
    float out_ = vS < 0.0 ? -vS : max(vS - len, 0.0);
    float d2 = (out_ * out_ + vY * vY) / (w * w);
    float core = max(exp(-d2 * 1.8) - 0.01, 0.0);
    // Brightness falls off exponentially from the head down the trail.
    float u = clamp(vS / max(len, 1.0), 0.0, 1.0);
    float trail = 0.05 + 0.95 * exp(-3.0 * (1.0 - u));
    // Glints every few pixels along the tail; they move as the star moves.
    float g = step(0.55, fract(sin(floor(vS / 3.0) * 12.9898 + vSeed) * 43758.5453));
    float sp = mix(1.0, 0.4 + 1.4 * g, vSpark * (1.0 - u));
    // The head carries a soft halo, wider than the core.
    float dh2 = ((vS - len) * (vS - len) + vY * vY) / (W * W);
    float halo = 0.22 * exp(-dh2 * 3.0);
    vec3 c = mix(vColT, vCol, u) * core * trail * sp + vCol * halo;
    gl_FragColor = vec4(c * dim, 0.0);
  }`,
});
const stars = new THREE.Mesh(starGeo, starMat);
stars.frustumCulled = false;
stars.layers.enable(LIGHT);
scene.add(stars);
let head = 0, dirtyFrom = -1, dirtyN = 0, lastDeath = 0;
// Write one star into the next slot; the oldest slot gives way.
function writeStar(p0: Vec, t0: number, v0: Vec, k: number, ramp: number, life: number, trail: number, size: number, kind = 0, gain = 1, ramp2 = -1) {
  const i = head;
  head = (head + 1) % CAP;
  if (dirtyFrom < 0) dirtyFrom = i;
  dirtyN = Math.min(CAP, dirtyN + 1);
  aA.setXYZW(i, p0.x, p0.y, p0.z, t0);
  aB.setXYZW(i, v0.x, v0.y, v0.z, k);
  aC.setXYZW(i, ramp, life, trail, size);
  aD.setXYZW(i, kind, rnd() * 100, ramp2 + 1, gain);
  starGeo.instanceCount = Math.max(starGeo.instanceCount, i + 1);
  lastDeath = Math.max(lastDeath, t0 + life);
}
// Upload only the slots a launch wrote; a wrap gives two ranges.
// Ranges add up until the next render, which uploads and clears them.
function commitStars() {
  if (dirtyFrom < 0) return;
  const a = dirtyFrom, n = dirtyN, run = Math.min(n, CAP - a);
  for (const at of [aA, aB, aC, aD]) {
    at.addUpdateRange(a * 4, run * 4);
    if (n > run) at.addUpdateRange(0, (n - run) * 4);
    at.needsUpdate = true;
  }
  dirtyFrom = -1; dirtyN = 0;
}
// The same closed form on the CPU, for splits and comet sparks.
function posAt(p0: Vec, v0: Vec, k: number, t: number, out: Vec) {
  const vt = G.y / k, e = (1 - Math.exp(-k * t)) / k;
  return out.set(p0.x + v0.x * e, p0.y + vt * t + (v0.y - vt) * e, p0.z + v0.z * e);
}
function velAt(v0: Vec, k: number, t: number, out: Vec) {
  const vt = G.y / k, e = Math.exp(-k * t);
  return out.set(v0.x * e, vt + (v0.y - vt) * e, v0.z * e);
}
// The launch speed whose apex lies h above the start, and the climb time.
function climb(h: number, k: number) {
  const vt = G.y / k;
  const apex = (v0: number) => { const T = Math.log((v0 - vt) / -vt) / k; return [vt * T + (v0 - vt) * (1 - Math.exp(-k * T)) / k, T]; };
  let lo = 1, hi = 800;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (apex(m)[0] < h) lo = m; else hi = m; }
  return { v0: hi, T: apex(hi)[1] };
}
/* ---------- end K6 ---------- */

/* ---------- smoke: lit puffs that drift away on the wind ---------- */
// A ring buffer of billboard puffs; every burst light lights each puff.
const SCAP = 640;
const WIND = new THREE.Vector3(2.2, 0.3, -0.8);
const smokeGeo = new THREE.InstancedBufferGeometry();
smokeGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
smokeGeo.setIndex([0, 1, 2, 0, 2, 3]);
const sslot = (name: string) => {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(SCAP * 4), 4);
  a.setUsage(THREE.DynamicDrawUsage);
  smokeGeo.setAttribute(name, a);
  return a;
};
const sA = sslot('sA'), sB = sslot('sB'), sC = sslot('sC');
smokeGeo.instanceCount = 0;
let sHead = 0, sFrom = -1, sN = 0, smokeEnd = 0;
const SU = { uSmokeK: { value: 1 }, uWind: { value: WIND }, uDrift: { value: reduced() ? 0.5 : 1 } };
const smokeMat = new THREE.ShaderMaterial({
  uniforms: { ...U, ...SU },
  transparent: true, depthWrite: false,
  // Premultiplied smoke; the alpha channel stays the mirror's land mask.
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`
  attribute vec4 sA, sB, sC;
  uniform float uTime, uDrift;
  uniform vec3 uWind;
  varying vec2 vUv;
  varying vec3 vP;
  varying float vHaze;
  varying float vA, vSeed, vAge, vS;
  ${HEAD}
  void main() {
    // sA: birth point, birth time. sB: push, start size. sC: growth, life, seed, density.
    float age = uTime - sA.w, life = sC.y;
    if (age < 0.0 || age > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float ad = age * uDrift;
    // The puff slows from the burst's push, then rides the wind.
    // Higher air moves faster, so the cloud shears as it drifts.
    vec3 c = sA.xyz + sB.xyz * (1.0 - exp(-ad * 2.0)) / 2.0 + uWind * ad * (0.6 + 0.002 * sA.y);
    // Diffusion: the puff spreads like the square root of time, plus a slow creep.
    float size = sB.w * sqrt(1.0 + ad / 2.5) + sC.x * ad;
    // Over many seconds it leans a little long and wide; its seed sets when and how far.
    float st = smoothstep(3.0 + 4.0 * fract(sC.z * 3.1), 30.0, ad);
    st = st * st * (3.0 - 2.0 * st);
    float ang = mix((sC.z - 0.5) * 1.2, (sC.z - 0.5) * 0.3, smoothstep(0.0, 20.0, ad));
    // The quad has room round the puff, so the warp below never clips.
    vec2 corner = position.xy * size * 1.3 * vec2(1.0 + (0.5 + 0.7 * fract(sC.z * 7.3)) * st, 1.0 + 0.15 * st);
    vec4 mv = viewMatrix * vec4(c, 1.0);
    vec2 off = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * corner;
    mv.xy += off;
    // World position of this corner, for per-pixel light.
    vP = c + vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * off.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * off.y;
    gl_Position = projectionMatrix * mv;
    vUv = position.xy; vSeed = sC.z; vAge = ad; vS = st;
    // Dissipation: the same smoke over a larger area grows thinner.
    float dil = pow(sB.w / size, 0.7);
    vA = sC.w * smoothstep(0.0, 1.2, age) * dil * (1.0 - smoothstep(life * 0.4, life, age));
    vHaze = 1.0 - k2hazeAmount(c) * 0.7;
    vA *= cloudVeil(c);
  }`,
  fragmentShader: /* glsl */`
  uniform float uSmokeK;
  uniform vec3 uCool;
  varying vec2 vUv;
  varying vec3 vP;
  varying float vHaze;
  varying float vA, vSeed, vAge, vS;
  ${K2_NOISE}
  ${LIGHTS_GLSL}
  void main() {
    vec2 uv = vUv * 1.3;
    // Shear: the top of the wisp runs ahead on the wind; a slow meander bends it.
    uv.x -= uv.y * 0.12 * vS;
    uv.y += sin(uv.x * 1.7 + vSeed * 6.0 + vAge * 0.08) * 0.06 * vS;
    // A noise warp frays the outline, so no puff keeps a clean ellipse.
    vec2 w = vec2(k2noise(uv * 1.1 + vSeed * 13.0 + vAge * 0.03), k2noise(uv * 1.1 + vSeed * 7.0 - vAge * 0.02)) - 0.5;
    uv += w * (0.35 + 0.15 * vS);
    // The strands lean level only a little as they age.
    vec2 p = vec2(uv.x * (1.3 - 0.15 * vS), uv.y * (1.3 + 0.25 * vS)) + vec2(vSeed * 17.0, vSeed * 9.0) + vec2(vAge * 0.04, -vAge * 0.01);
    float n = k2noise(p * 2.0) * 0.6 + k2noise(p * 4.3 + 3.0) * 0.3 + k2noise(p * 9.1 + 7.0) * 0.1;
    float edge = smoothstep(1.05, 0.2, length(uv)) * smoothstep(1.0, 0.85, length(vUv));
    float d = edge * smoothstep(0.25, 0.85, n) * vA * uSmokeK;
    if (d < 0.002) discard;
    // Relief from the density slope: a normal in the billboard's plane.
    vec2 g = vec2(dFdx(n), dFdy(n)) / max(length(fwidth(vUv)), 1e-4);
    vec3 Nb = normalize(vec3(-g * 0.3, 1.0));
    vec3 Rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 Bk = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
    vec3 N = normalize(Rt * Nb.x + Up * Nb.y + Bk * Nb.z);
    vec3 V = normalize(vP - cameraPosition), lit = vec3(0.0);
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 L = uL[i].xyz - vP;
      float d2 = dot(L, L);
      L *= inversesqrt(d2);
      // A tight reach, so a burst lights only the near part of a long wisp.
      float fall = uL[i].w / (1.0 + d2 / 28900.0);
      // Sides that face the burst catch it; dense cores shade themselves.
      float lam = (0.25 + 0.75 * max(dot(N, L), 0.0)) * (1.0 - 0.35 * d);
      // A burst behind the smoke makes its thin edges glow.
      float ph = pow(max(dot(V, L), 0.0), 4.0) * (0.5 + 1.5 * (1.0 - d));
      lit += uLC[i] * fall * (lam + 1.4 * ph);
    }
    vec3 col = (lit * 0.75 + uCool * 0.004) * vHaze;
    gl_FragColor = vec4(col * d, d * 0.55);
  }`,
});
const smoke = new THREE.Mesh(smokeGeo, smokeMat);
smoke.frustumCulled = false;
// Smoke draws over the beach lights and under the stars.
smoke.renderOrder = 1;
stars.renderOrder = 2;
smoke.layers.enable(LIGHT);
scene.add(smoke);
function writePuff(p0: Vec, t0: number, v0: Vec, size: number, grow: number, life: number, dens: number) {
  const i = sHead;
  sHead = (sHead + 1) % SCAP;
  if (sFrom < 0) sFrom = i;
  sN = Math.min(SCAP, sN + 1);
  sA.setXYZW(i, p0.x, p0.y, p0.z, t0);
  sB.setXYZW(i, v0.x, v0.y, v0.z, size);
  sC.setXYZW(i, grow, life, rnd(), dens);
  smokeGeo.instanceCount = Math.max(smokeGeo.instanceCount, i + 1);
  smokeEnd = Math.max(smokeEnd, t0 + life);
}
function commitSmoke() {
  if (sFrom < 0) return;
  const a = sFrom, n = sN, run = Math.min(n, SCAP - a);
  for (const at of [sA, sB, sC]) {
    at.addUpdateRange(a * 4, run * 4);
    if (n > run) at.addUpdateRange(0, (n - run) * 4);
    at.needsUpdate = true;
  }
  sFrom = -1; sN = 0;
}
const thick = () => opts.smoke === 'thick';
// A burst leaves a ragged shell of puffs where its stars burned.
function smokeBurst(pos: Vec, t0: number, cal: number, s: number) {
  const n = Math.round((7 + 4 * cal) * (thick() ? 1.6 : 1)), R = 45 * cal * s, pp = new THREE.Vector3(), pv = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    sphereDir(i, n, pv);
    pp.copy(pos).addScaledVector(pv, R * (0.2 + rnd() * 0.5));
    writePuff(pp, t0 + 0.2 + rnd() * 0.6, pv.multiplyScalar(R * 0.6), R * (0.35 + rnd() * 0.25), 0.8 + rnd() * 0.7, 16 + rnd() * 6, 0.32 + rnd() * 0.2);
  }
}
// The climb leaves a thin trail of smoke.
function smokeTrail(base: Vec, up: Vec, k: number, t0: number, T: number) {
  const pp = new THREE.Vector3(), zero = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    const ts = T * (0.08 + 0.11 * i);
    posAt(base, up, k, ts, pp);
    writePuff(pp, t0 + ts, zero, 3 + rnd() * 2, 1.6, 6 + rnd() * 2, 0.3);
  }
}
/* ---------- end smoke ---------- */

/* ---------- sound: light first, the boom after ---------- */
// Every voice runs on the audio clock, delayed by distance / 343 m/s.
// Each scheduled node is kept, so mute and a hidden tab stop them all.
const kit = audioKit({ keys: new Set([' ']) });
const pend = new Set<Pending>();
const jit = (a = 0.1) => 1 + (Math.random() * 2 - 1) * a;
const dB = (v: number) => Math.pow(10, v / 20);
let rvb: ConvolverNode | null = null, bed: GainNode | null = null, crackBufs: AudioBuffer[] | null = null;
// ZzFX (MIT, Tom's pick) renders the voices into buffers on this kit's context.
// Until it loads, the synth voices below play instead.
// Measured in the browser: boom body near 500 Hz over 2 s; whistle 1.35 to 2.7 kHz.
// Crackle stays on the click bank: the ZzFX take was a hiss, not pops.
const ZZ_URL = 'https://cdn.jsdelivr.net/npm/zzfx@1.3.2/ZzFX.js';
// volume, randomness, frequency, attack, sustain, release, shape, curve, slide, deltaSlide,
// pitchJump, jumpTime, repeat, noise, modulation, bitCrush, delay, sustainVol, decay, tremolo, filter
const ZZ: Record<string, number[]> = {
  boom: [1, .2, 30, .005, .15, 1.6, 4, .6, -.2, 0, 0, 0, 0, 1.2, 0, 0, 0, .7, .25, 0, -250],
  crack: [1, .3, 900, 0, .01, .06, 4, 1, 0, 0, 0, 0, 0, 4, 0, 0, 0, 1, .02, 0, 2500],
  thump: [1, .1, 85, .002, .02, .25, 0, 1, -8, 0, 0, 0, 0, .3, 0, 0, 0, 1, .05, 0, 0],
  whistle: [.6, .05, 1250, .08, 1.3, .3, 0, 1, 1.9, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  sizzle: [.5, .2, 3000, .2, 1.8, .8, 4, 1, 0, 0, 0, 0, 0, 6, 0, 0, 0, .6, .5, .3, 3500],
};
let zzBufs: Record<string, AudioBuffer[]> | null = null, zzLoad: Promise<void> | null = null;
function loadZz(ac: AudioContext) {
  zzLoad ||= import(ZZ_URL).then(({ ZZFX }: ZzFxModule) => {
    // The module opens its own context; this toy plays on the kit's.
    ZZFX.audioContext?.close?.().catch(() => {});
    const bufs: Record<string, AudioBuffer[]> = {};
    for (const [k, p] of Object.entries(ZZ)) {
      // Three takes per voice, each normalised; ZzFX randomises every build.
      bufs[k] = [0, 1, 2].map(() => {
        const smp = ZZFX.buildSamples(...p);
        let pk = 1e-6;
        for (const v of smp) pk = Math.max(pk, Math.abs(v));
        const b = ac.createBuffer(1, smp.length, ZZFX.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < smp.length; i++) d[i] = smp[i] / pk;
        return b;
      });
    }
    zzBufs = bufs;
  }).catch(() => {});
}
// One take of a ZzFX voice at time t, through out, at a jittered rate.
function zz(ac: AudioContext, name: string, t: number, out: AudioNode, gain: number, rate = jit(0.08)) {
  if (!zzBufs) throw new Error('ZzFX buffers are not ready');
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = zzBufs[name][Math.floor(Math.random() * 3)];
  s.playbackRate.value = rate;
  g.gain.value = gain;
  s.connect(g).connect(out);
  s.start(t);
  return [s, g];
}
// Recorded takes, cut from Tom's picks; until they load, ZzFX and the synth play.
// Cuts placed by spectrogram: clean booms, crackling shells, whistles, pops.
const SFX: Record<string, string[]> = { boom: ['boom-1', 'boom-2', 'boom-3', 'boom-4', 'boom-5'], crackshell: ['crackshell-1', 'crackshell-2'], whistle: ['whistle-1', 'whistle-2', 'whistle-3'] };
// Gain per take: the first half second of each sits near -16 dB.
const SFX_GAIN: Record<string, number> = {
  'boom-1': 0.59, 'boom-2': 0.72, 'boom-3': 1.39, 'boom-4': 1.55, 'boom-5': 1.46, 'crackshell-1': 1.55, 'crackshell-2': 1.46,
  crackle: 2.0, pops: 1.34, sparkle: 1.29, 'whistle-1': 0.56, 'whistle-2': 0.7, 'whistle-3': 0.6, report: 0.85, cake: 0.61,
};
let sfx: Record<string, AudioBuffer> | null = null, sfxLoad: Promise<(void | false | null)[]> | null = null;
// Each take loads on its own, four at a time, with two retries.
// They decode on an offline context, so the first shell is recorded.
// A failed take is skipped; the synth covers its role.
function loadSfx() {
  if (sfxLoad) return;
  const OAC = window.OfflineAudioContext || (window as Window & typeof globalThis & { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!OAC) return;
  const dec = new OAC(1, 1, 44100), got: Record<string, AudioBuffer> = {}, names = Object.keys(SFX_GAIN);
  const one = (n: string, tries = 3): Promise<void | false> => fetch(`sfx/${n}.mp3`)
    .then(r => { if (!r.ok) throw new Error(r.status as unknown as string); return r.arrayBuffer(); })
    .then(b => dec.decodeAudioData(b))
    .then(buf => { got[n] = buf; sfx = got; })
    .catch(() => tries > 1 && new Promise(r => setTimeout(r, 500)).then(() => one(n, tries - 1)));
  let i = 0;
  const next = (): Promise<void | false | null> | null => (i < names.length ? one(names[i++]).then(next) : null);
  sfxLoad = Promise.all([next(), next(), next(), next()]);
}
later(loadSfx);
const has = (n: string) => !!sfx?.[n];
// The synth's distance cut runs 6 kHz to 900 Hz; recordings get 12 kHz to 2.5 kHz.
const recLp = (lp: number) => 12000 * Math.pow(lp / 6000, 0.55);
// A loaded take from a set, or null.
const take = (k: string) => { const l = SFX[k].filter(has); return l.length ? l[Math.floor(Math.random() * l.length)] : null; };
// One recorded take at time t, through out, at a set rate.
let lastTake = '';
function smp(ac: AudioContext, name: string, t: number, out: AudioNode, gain: number, rate = 1) {
  if (!sfx) throw new Error('Sound samples are not ready');
  lastTake = name;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = sfx[name];
  s.playbackRate.value = rate;
  g.gain.value = gain * SFX_GAIN[name];
  s.connect(g).connect(out);
  s.start(t);
  return [s, g];
}
function track(end: number, kind: string, ...nodes: PendingNode[]) { pend.add({ end, kind, nodes }); }
function prune() { const now = kit.ac?.currentTime ?? 0; for (const h of pend) if (h.end < now) pend.delete(h); }
const count = (kind: string) => { let n = 0; for (const h of pend) if (h.kind === kind) n++; return n; };
const pending = () => { prune(); return pend.size > 0; };
function stopAll() {
  for (const h of pend) for (const n of h.nodes) { try { n.stop?.(); } catch { /* not started */ } try { n.disconnect(); } catch { /* gone */ } }
  pend.clear();
}
// Shared bus: a 3.5 s reverb, a crackle bank, and the water bed.
function bus(ac: AudioContext) {
  loadZz(ac);
  if (rvb) return;
  if (!kit.out) return;
  const len = Math.round(ac.sampleRate * 3.5), ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  const conv = ac.createConvolver(), back = ac.createGain();
  conv.buffer = ir;
  back.gain.value = 0.55;
  conv.connect(back).connect(kit.out);
  rvb = conv;
  // Three crackle takes: 30 to 80 clicks of 2 ms over 1.2 s.
  crackBufs = [0, 1, 2].map(() => {
    const b = ac.createBuffer(1, Math.round(ac.sampleRate * 1.4), ac.sampleRate), d = b.getChannelData(0);
    const n = 30 + Math.floor(Math.random() * 50), cl = Math.round(ac.sampleRate * 0.002);
    for (let k = 0; k < n; k++) {
      const at = Math.floor(Math.random() * ac.sampleRate * 1.2), amp = 0.3 + Math.random() * 0.7;
      for (let i = 0; i < cl && at + i < d.length; i++) d[at + i] += (Math.random() * 2 - 1) * amp * (1 - i / cl);
    }
    return b;
  });
  // The bed: low noise under 300 Hz with a slow swell, the water lapping.
  const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
  src.buffer = kit.noise; src.loop = true; src.playbackRate.value = 0.35;
  lp.type = 'lowpass'; lp.frequency.value = 300;
  g.gain.value = 0;
  lfo.frequency.value = 0.13; lg.gain.value = dB(-40);
  lfo.connect(lg).connect(g.gain);
  src.connect(lp).connect(g).connect(kit.out);
  src.start(); lfo.start();
  bed = g;
}
function hiss(ac: AudioContext, t: number, dur: number, rate = 1) {
  const s = ac.createBufferSource();
  s.buffer = kit.noise; s.loop = true; s.playbackRate.value = rate;
  s.start(t, Math.random() * 0.9); s.stop(t + dur);
  return s;
}
function filt(ac: AudioContext, type: BiquadFilterType, f: number, q = 0.7) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
// A gain that opens at t over a, then decays to silence over d.
function env(ac: AudioContext, t: number, peak: number, a: number, d: number) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  return g;
}
// The lift: a mortar thump, a rising whoosh, and one shell in six whistles.
function lift(ac: AudioContext, t: number, T: number, out: AudioNode, lvl: number) {
  if (has('report')) {
    // The mortar: the report slowed to a deep thud, cut short.
    const lp = filt(ac, 'lowpass', 520), g = env(ac, t, 1, 0.003, 0.65);
    g.connect(lp).connect(out);
    const nodes = [smp(ac, 'report', t, g, lvl * 1.1, 0.42 * jit(0.06))[0]];
    // One launch in three whistles on a recorded take, stretched to the climb.
    // Long climbs always whistle; the rest whistle one time in three.
    const sw = (T > 4.5 || Math.random() < 1 / 3) && count('whistle') < 2 ? take('whistle') : null;
    if (sw && sfx) nodes.push(smp(ac, sw, t + 0.05, out, lvl * 0.55, Math.min(1.25, Math.max(0.5, sfx[sw].duration / (T * 0.95))))[0]);
    track(t + T, sw ? 'whistle' : 'lift', ...nodes);
    return;
  }
  const sw = null;
  if (zzBufs) {
    const [th] = zz(ac, 'thump', t, out, lvl * 0.7);
    const nodes = [th];
    if (!sw && Math.random() < 1 / 6) nodes.push(zz(ac, 'whistle', t + 0.05, out, lvl * 0.08, jit(0.04) * Math.min(1.4, T / 1.6))[0]);
    track(t + T, 'lift', ...nodes);
    return;
  }
  const o = ac.createOscillator();
  o.frequency.setValueAtTime(75 * jit(), t); o.frequency.exponentialRampToValueAtTime(38, t + 0.16);
  const og = env(ac, t, lvl * 0.7, 0.004, 0.22);
  o.connect(og).connect(out); o.start(t); o.stop(t + 0.3);
  const n = hiss(ac, t, T * 0.7), bp = filt(ac, 'bandpass', 300, 1.4), ng = env(ac, t, lvl * 0.12, T * 0.25, T * 0.4);
  bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(1800, t + T * 0.6);
  n.connect(bp).connect(ng).connect(out);
  const nodes = [o, n];
  if (!sw && Math.random() < 1 / 6) {
    const w = ac.createOscillator(), vib = ac.createOscillator(), vg = ac.createGain();
    w.frequency.setValueAtTime(1200 * jit(0.05), t + 0.05); w.frequency.exponentialRampToValueAtTime(2600 * jit(0.05), t + T * 0.85);
    vib.frequency.value = 7; vg.gain.value = 40;
    vib.connect(vg).connect(w.frequency);
    const wg = env(ac, t + 0.05, lvl * 0.06, 0.1, T * 0.75);
    w.connect(wg).connect(out); w.start(t + 0.05); vib.start(t + 0.05); w.stop(t + T * 0.9); vib.stop(t + T * 0.9);
    nodes.push(w, vib);
  }
  track(t + T, 'lift', ...nodes);
}
// The boom: a crack, a body through the distance low-pass, a sub, reverb and a slap off the shore.
function boom(ac: AudioContext, t: number, out: AudioNode, lvl: number, lp: number, cal: number, set = 'boom') {
  if (count('boom') >= 6 || !rvb) return;
  const nm = sfx && (take(set) || take('boom'));
  if (nm) {
    // A recorded boom; big shells play slower and deeper.
    // Recordings carry their own distance, so the filter only trims far ones.
    const bl = filt(ac, 'lowpass', recLp(lp));
    bl.connect(out);
    const [b, bg] = smp(ac, nm, t, bl, lvl * 2.1, jit(0.06) * (1.08 - 0.08 * cal));
    const send = ac.createGain(); send.gain.value = 0.25;
    bg.connect(send).connect(rvb);
    const dl = ac.createDelay(1), dlp = filt(ac, 'lowpass', 1400), dg = ac.createGain();
    dl.delayTime.value = 0.45 * jit(0.08); dg.gain.value = 0.15;
    bg.connect(dl).connect(dlp).connect(dg).connect(out);
    track(t + 3.5, 'boom', b, send, dl);
    return;
  }
  if (zzBufs) {
    const bl = filt(ac, 'lowpass', lp * jit(0.15));
    bl.connect(out);
    const [c] = zz(ac, 'crack', t, bl, lvl * 0.8, jit(0.15));
    const [b, bg] = zz(ac, 'boom', t, bl, lvl * (0.8 + 0.2 * cal), jit(0.1) * (1.1 - 0.1 * cal));
    // The synth sub keeps the weight under the ZzFX body.
    const s = ac.createOscillator();
    s.frequency.setValueAtTime(58 * jit(0.08), t); s.frequency.exponentialRampToValueAtTime(31, t + 0.5);
    const sg = env(ac, t, lvl * (0.5 + 0.2 * cal), 0.008, 0.9);
    s.connect(sg).connect(out); s.start(t); s.stop(t + 1.1);
    const send = ac.createGain(); send.gain.value = 0.5;
    bg.connect(send).connect(rvb);
    const dl = ac.createDelay(1), dlp = filt(ac, 'lowpass', 1400), dg = ac.createGain();
    dl.delayTime.value = 0.45 * jit(0.08); dg.gain.value = 0.28;
    bg.connect(dl).connect(dlp).connect(dg).connect(out);
    track(t + 3, 'boom', c, b, s, send, dl);
    return;
  }
  const c = hiss(ac, t, 0.03), ch = filt(ac, 'highpass', 2000), cg = env(ac, t, lvl * 0.8, 0.001, 0.012);
  c.connect(ch).connect(cg).connect(out);
  const b = hiss(ac, t, 2.4, 0.5 * jit()), bl = filt(ac, 'lowpass', lp * jit(0.15)), bg = env(ac, t, lvl, 0.006, 1.1 + 0.35 * cal);
  b.connect(bl).connect(bg).connect(out);
  const s = ac.createOscillator();
  s.frequency.setValueAtTime(58 * jit(0.08), t); s.frequency.exponentialRampToValueAtTime(31, t + 0.5);
  const sg = env(ac, t, lvl * (0.7 + 0.25 * cal), 0.008, 0.9);
  s.connect(sg).connect(out); s.start(t); s.stop(t + 1.1);
  const send = ac.createGain(); send.gain.value = 0.5;
  bg.connect(send).connect(rvb);
  const dl = ac.createDelay(1), dlp = filt(ac, 'lowpass', 1400), dg = ac.createGain();
  dl.delayTime.value = 0.45 * jit(0.08); dg.gain.value = 0.28;
  bg.connect(dl).connect(dlp).connect(dg).connect(out);
  track(t + 3, 'boom', c, b, s, send, dl);
}
function crackle(ac: AudioContext, t: number, out: AudioNode, lvl: number) {
  if (count('crackle') >= 2 || !rvb) return;
  if (has('crackle')) {
    // A recorded crackle, with its low thump cut away.
    const hp = filt(ac, 'highpass', 900);
    hp.connect(out);
    const [s, g] = smp(ac, 'crackle', t, hp, lvl * 0.9, jit(0.1));
    const send = ac.createGain(); send.gain.value = 0.2; g.connect(send).connect(rvb);
    track(t + 4.2, 'crackle', s, send);
    return;
  }
  if (!crackBufs) return;
  const s = ac.createBufferSource(), bp = filt(ac, 'bandpass', 4500 * jit(0.2), 1.1), g = ac.createGain();
  s.buffer = crackBufs[Math.floor(Math.random() * 3)]; s.playbackRate.value = jit(0.15);
  g.gain.value = lvl * 0.9;
  s.connect(bp).connect(g).connect(out);
  const send = ac.createGain(); send.gain.value = 0.25; g.connect(send).connect(rvb);
  s.start(t);
  track(t + 1.5, 'crackle', s, send);
}
function sizzle(ac: AudioContext, t: number, out: AudioNode, lvl: number, dur: number) {
  if (has('sparkle')) { track(t + 1.6, 'sizzle', smp(ac, 'sparkle', t, out, lvl * 0.45, jit(0.08))[0]); return; }
  if (zzBufs) { track(t + 3, 'sizzle', zz(ac, 'sizzle', t, out, lvl * 0.16, jit(0.1))[0]); return; }
  const n = hiss(ac, t, dur + 0.3), hp = filt(ac, 'highpass', 4000), g = env(ac, t, lvl * 0.14, 0.25, dur);
  n.connect(hp).connect(g).connect(out);
  track(t + dur + 0.3, 'sizzle', n);
}
const CRACKLY = new Set(['strobe', 'crackle', 'crossette', 'supernova']), SIZZLY = new Set(['willow', 'kamuro', 'palm', 'jelly', 'swarm']);
// Called by fire(): wait is the launch delay, T the climb, on the sim clock.
function soundShell(pos: Vec, wait: number, T: number, type: string, style: string, cal: number) {
  const ac = kit.live();
  if (!ac || !kit.out) return;
  bus(ac);
  prune();
  const d = pos.distanceTo(camera.position), delay = d / 343, far = (d - 300) / 1200;
  const t0 = ac.currentTime + 0.02 + wait + delay, tb = t0 + T;
  const pan = ac.createStereoPanner();
  pan.pan.value = THREE.MathUtils.clamp(pos.x / (d * 0.55), -0.9, 0.9);
  pan.connect(kit.out);
  // Far shells are quieter and duller: -6 to -20 dB, 6 kHz to 900 Hz.
  const f = THREE.MathUtils.clamp(far, 0, 1), lvl = dB(-6 - 14 * f) * jit(0.12), lp = 6000 * Math.pow(900 / 6000, f);
  lift(ac, t0, T, pan, lvl);
  const crackly = CRACKLY.has(type) || style === 'crackle';
  // Crackling shells play a recorded boom that rattles into pops.
  boom(ac, tb, pan, lvl * (type === 'supernova' ? 1.4 : 1), lp, cal, sfx && crackly ? 'crackshell' : 'boom');
  if (sfx) {
    const bl = filt(ac, 'lowpass', recLp(lp));
    bl.connect(pan);
    // A supernova cracks deep; one other shell in five cracks sharp.
    if (type === 'supernova' && has('report') && count('report') < 2) track(tb + 3, 'report', smp(ac, 'report', tb, bl, lvl * 0.8, 0.6)[0]);
    else if (has('report') && Math.random() < 0.2 && count('report') < 2) track(tb + 1.9, 'report', smp(ac, 'report', tb, bl, lvl * 0.45, jit(0.1) * 0.8)[0]);
    // Splitting stars pop a moment after the burst.
    if (type === 'crossette' && has('pops') && count('pops') < 2) track(tb + 1.6, 'pops', smp(ac, 'pops', tb + 0.35, bl, lvl * 0.8, jit(0.06))[0]);
    if (type === 'crackle') crackle(ac, tb + 0.5 + Math.random() * 0.3, pan, lvl * 0.7);
  } else if (crackly) crackle(ac, tb + 0.6 + Math.random() * 0.4, pan, lvl);
  if (SIZZLY.has(type)) sizzle(ac, tb + 0.2, pan, lvl, 2.5);
}
// The bed swells while a show runs and falls away after.
function soundBed(lively: boolean) {
  const ac = kit.ac;
  if (!bed || !ac || ac.state !== 'running') return;
  bed.gain.setTargetAtTime(lively && sound.on ? dB(-32) : 0, ac.currentTime, 0.8);
}
sound.onChange(on => { if (!on) stopAll(); });
/* ---------- end sound ---------- */

/* ---------- water ---------- */
// Mirror: a camera under y = 0 sees only the LIGHT layer.
const mirrorCam = new THREE.PerspectiveCamera();
mirrorCam.layers.set(LIGHT);
const mirrorRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
const texM = new THREE.Matrix4();
const water = new THREE.Mesh(new THREE.PlaneGeometry(20000, 12000).rotateX(-Math.PI / 2).translate(0, 0, -5990), new THREE.ShaderMaterial({
  uniforms: { ...U, tMirror: { value: mirrorRT.texture }, uTexM: { value: texM }, uRipple: { value: 1 }, uGlit: { value: 1.3 } },
  vertexShader: /* glsl */`uniform mat4 uTexM; varying vec3 vP; varying vec4 vM;
  void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; vM = uTexM * vec4(vP, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`uniform sampler2D tMirror; uniform float uRipple; uniform float uTime; uniform float uGlit; varying vec3 vP; varying vec4 vM; ${HEAD}
  void main() {
    vec3 v = normalize(vP - cameraPosition);
    float dist = length(vP.xz - cameraPosition.xz);
    // A long swell, a chop and a fine ripple, stretched across the view.
    // The waves move only while the loop runs.
    float t = uTime * 0.6;
    vec2 p = vP.xz;
    float w1 = k2noise(p * vec2(0.02, 0.06) + vec2(t * 0.15, t * 0.4));
    float w2 = k2noise(p * vec2(0.07, 0.2) + vec2(-t * 0.3, t * 0.9) + 5.0);
    float w3 = k2noise(p * vec2(0.25, 0.6) + vec2(t * 0.8, -t * 1.3) + 11.0);
    float n = (w1 - 0.5) + 0.5 * (w2 - 0.5) + 0.25 * (w3 - 0.5);
    // Near water bends the mirror more on screen than far water.
    float near = 1.0 / (1.0 + dist / 300.0), far = smoothstep(120.0, 1400.0, dist);
    vec3 nrm = normalize(vec3(n * 0.08 * uRipple, 1.0, n * 0.05 * uRipple));
    vec3 r = reflect(v, nrm);
    float fres = 0.02 + 0.98 * pow(1.0 - max(dot(-v, nrm), 0.0), 5.0);
    // Wave rows: world waves up close; far off, rows a few pixels high, so they never alias.
    float span = 6.0 + dist * 0.05;
    float rA = k2noise(vec2(p.x / span + t * 0.1, gl_FragCoord.y * 0.32 + t * 1.6));
    float rB = k2noise(vec2(p.x / (span * 0.4) - t * 0.2, gl_FragCoord.y * 0.85 - t * 2.4) + 9.0);
    float slope = mix((w2 - 0.5) * 1.4 + (w3 - 0.5) * 0.9, (rA - 0.5) * 1.5 + (rB - 0.5) * 0.9, far);
    float side = mix(w3 - 0.5, rB - 0.5, far);
    vec2 uv0 = vM.xy / vM.w;
    // The calm image: a small wobble, stretched where the view grazes.
    vec2 uvC = uv0 + vec2(side * 0.008, slope * 0.016) * uRipple * (0.4 + near);
    float len = (0.0015 + 0.005 * far) * uRipple;
    vec4 m = vec4(0.0);
    float ws = 0.0;
    for (int i = -3; i <= 3; i++) {
      float fi = float(i), w = exp(-fi * fi / 4.5);
      m += texture2D(tMirror, uvC + vec2(0.0, fi * len)) * w;
      ws += w;
    }
    m /= ws;
    // Glitter: for each burst, the wave tilt that bounces it into the eye,
    // weighed by how likely that tilt is; this draws a column under every light.
    // Slopes spread 0.06 across the view and 0.16 along it, so the columns run tall.
    vec3 glit = vec3(0.0), sheen = vec3(0.0), E = -v;
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 H = normalize(normalize(uL[i].xyz - vP) + E);
      float tx = H.x / H.y, tz = H.z / H.y;
      // A soft power keeps the column while the stars burn, not just at the flash.
      glit += uLC[i] * sqrt(uL[i].w) * exp(-(tx * tx / 0.0036 + tz * tz / 0.0256));
      sheen += uLC[i] * sqrt(uL[i].w) * exp(-(tx * tx / 0.05 + tz * tz / 0.2));
    }
    // The moon lays a glade the same way: a long column of glints.
    if (uMoon.w > 0.0) {
      vec3 H = normalize(uMoon.xyz + E);
      float tx = H.x / H.y, tz = H.z / H.y;
      glit += vec3(0.62, 0.7, 0.9) * 0.35 * uMoon.w * exp(-(tx * tx / 0.0016 + tz * tz / 0.02));
    }
    // The wave rows switch each patch on and off, so the column breaks into dashes.
    float sparkle = smoothstep(0.5, 0.8, mix(w3, rB, far)) * smoothstep(0.3, 0.6, mix(w2, rA, far));
    m.rgb = m.rgb * mix(0.9, 0.5, far);
    m.rgb += glit * sparkle * uGlit * (0.4 + 1.6 * far);
    m.rgb += sheen * 0.06 * (0.5 + 0.5 * far);
    vec3 skyR = k2sky(r) * (1.0 - clamp(m.a, 0.0, 1.0));
    vec3 c = vec3(0.0004, 0.0006, 0.001) + (skyR + m.rgb * 1.4) * fres;
    gl_FragColor = vec4(k2haze(c, vP), 1.0);
  }`,
}));
scene.add(water);
const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const tgt = new THREE.Vector3(), fwd = new THREE.Vector3();
function renderMirror() {
  camera.updateMatrixWorld();
  camera.getWorldDirection(fwd);
  tgt.copy(camera.position).add(fwd);
  mirrorCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
  mirrorCam.up.set(0, -1, 0);
  mirrorCam.lookAt(tgt.x, -tgt.y, tgt.z);
  mirrorCam.fov = camera.fov; mirrorCam.aspect = camera.aspect;
  mirrorCam.near = camera.near; mirrorCam.far = camera.far;
  mirrorCam.updateProjectionMatrix();
  mirrorCam.updateMatrixWorld();
  texM.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
  renderer.setRenderTarget(mirrorRT);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, mirrorCam);
  renderer.setRenderTarget(null);
}
/* ---------- end water ---------- */

/* ---------- K2: bloom ---------- */
// Bloom on a float target; only bright sources cross the threshold.
// Fireworks runs it at full size; rung 2 of the ladder halves it.
function makeBloom(strength: number, radius: number, threshold: number) {
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), strength, radius, threshold);
  const full = bloom.setSize.bind(bloom);
  // Full size on High, 0.7 on Standard, half on the ladder's rung 2.
  bloom.setSize = (w, h) => { const m = (rung >= 2 ? 0.5 : quality() === 'high' ? 1 : 0.7) * FX.bloomScale; full(Math.max(1, w * m), Math.max(1, h * m)); };
  // The stock blur has sigma equal to its radius: a near box, so bright stars bloom square.
  // A sigma of radius / 2.5 gives each layer a round falloff.
  for (const m of bloom.separableBlurMaterials) {
    const r = m.defines.KERNEL_RADIUS, sg = r / 2.5;
    m.uniforms.gaussianCoefficients.value = Array.from({ length: r }, (_, i) => Math.exp(-0.5 * i * i / (sg * sg)));
  }
  // Bilinear upsampling of the small mips draws square feathers.
  // A cubic B-spline read of each mip keeps the glow round.
  const cm = bloom.compositeMaterial;
  cm.fragmentShader = cm.fragmentShader
    .replace('void main() {', /* glsl */`vec4 bsw(float v) {
      vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v, s = n * n * n;
      float x = s.x, y = s.y - 4.0 * s.x, z = s.z - 4.0 * s.y + 6.0 * s.x;
      return vec4(x, y, z, 6.0 - x - y - z) / 6.0;
    }
    vec4 bic(sampler2D t, vec2 uv) {
      vec2 ts = vec2(textureSize(t, 0)), p = uv * ts - 0.5, fp = fract(p);
      p -= fp;
      vec4 xc = bsw(fp.x), yc = bsw(fp.y);
      vec4 c = p.xxyy + vec2(-0.5, 1.5).xyxy, w = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
      vec4 o = (c + vec4(xc.yw, yc.yw) / w) / ts.xxyy;
      float sx = w.x / (w.x + w.y), sy = w.z / (w.z + w.w);
      return mix(mix(texture2D(t, o.yw), texture2D(t, o.xw), sx), mix(texture2D(t, o.yz), texture2D(t, o.xz), sx), sy);
    }
    void main() {`)
    .replace(/texture2D\(blurTexture([1-5]), vUv\)/g, 'bic(blurTexture$1, vUv)');
  cm.needsUpdate = true;
  return bloom;
}
/* ---------- end K2 ---------- */

/* ---------- K2: orbs ---------- */
// Soft glows round the brightest lights, squashed sideways, so light bleeds into haze.
const ORB_N = 24;
function makeOrbs() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uOP: { value: Array.from({ length: ORB_N }, () => new THREE.Vector3()) },
      uOC: { value: Array.from({ length: ORB_N }, () => new THREE.Vector4()) },
      uN: { value: 0 },
      uAsp: { value: 1 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec3 uOP[${ORB_N}];
    uniform vec4 uOC[${ORB_N}];
    uniform int uN;
    uniform float uAsp;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      for (int i = 0; i < ${ORB_N}; i++) {
        if (i >= uN) break;
        vec2 d = vUv - uOP[i].xy;
        float r = length(vec2(d.x * uAsp * 0.6, d.y));
        // A tight core and a wide skirt; z holds the orb size.
        c += uOC[i].rgb * uOC[i].w * (exp(-r * 40.0 / uOP[i].z) + 0.35 * exp(-r * 9.0 / uOP[i].z));
      }
      // A soft roll-off above 2 keeps bloom free of square tiles.
      float m = max(max(c.r, c.g), c.b);
      c *= m > 2.0 ? (2.0 + log(m - 1.0)) / m : 1.0;
      gl_FragColor = vec4(c, 1.0);
    }`,
  });
}
// Project the orbs to the screen; hidden ones get no glow.
const tmpV = new THREE.Vector3();
function placeOrbs(pass: ShaderPass, list: Orb[]) {
  camera.updateMatrixWorld();
  let n = 0;
  for (const o of list) {
    if (n >= ORB_N) break;
    tmpV.copy(o.pos).project(camera);
    if (tmpV.z > 1 || Math.abs(tmpV.x) > 1.3 || Math.abs(tmpV.y) > 1.3) continue;
    pass.uniforms.uOP.value[n].set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5, o.size);
    pass.uniforms.uOC.value[n].set(o.color[0], o.color[1], o.color[2], o.k);
    n++;
  }
  pass.uniforms.uN.value = n;
  pass.uniforms.uAsp.value = size.w / size.h;
}
/* ---------- end K2 ---------- */

/* ---------- K2: grade ---------- */
// Linear grade before tone mapping: haze lift, vignette, fixed grain.
function makeGrade({ tint, vig, vigIn, grain }: { tint: Triple; vig: number; vigIn: number; grain: number }) {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uTint: { value: new THREE.Vector3(...tint) },
      uVig: { value: vig },
      uVigIn: { value: vigIn },
      uGrain: { value: grain },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform vec3 uTint;
    uniform float uVig, uVigIn, uGrain;
    varying vec2 vUv;
    // An integer hash per pixel; float hashes draw faint stripes here.
    float h(vec2 p) {
      uvec2 q = uvec2(p);
      uint n = (q.x * 1597334677u) ^ (q.y * 3812015801u);
      n *= 1597334677u; n ^= n >> 16; n *= 2246822519u; n ^= n >> 13;
      return float(n) / 4294967295.0;
    }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb + uTint;
      vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
      c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= 1.0 + (h(gl_FragCoord.xy) - 0.5) * uGrain * (0.6 + 0.4 * smoothstep(0.0, 0.3, lum)) * 2.0;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
  });
}
/* ---------- end K2 ---------- */

/* ---------- flares ---------- */
// A fresh burst flares the lens: a horizontal streak and ghosts.
// The parts come from shared/flare.js; the look stays the toy's own.
// The pass runs before bloom, so the streak's core glows.
// Ghosts sit on the line from the burst through the frame centre.
const FL_N = 3;
function makeFlares() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uFP: { value: Array.from({ length: FL_N }, () => new THREE.Vector4()) },
      uFC: { value: Array.from({ length: FL_N }, () => new THREE.Vector3()) },
      uN: { value: 0 },
      uAsp: { value: 1 },
      // Streak gain, length, thinness, warmth; ghost gain, spread.
      uSt: { value: new THREE.Vector4() },
      uGh: { value: new THREE.Vector2() },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec4 uFP[${FL_N}];
    uniform vec3 uFC[${FL_N}];
    uniform int uN;
    uniform float uAsp;
    uniform vec4 uSt;
    uniform vec2 uGh;
    varying vec2 vUv;
    ${FLARE}
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      for (int i = 0; i < ${FL_N}; i++) {
        if (i >= uN) break;
        vec2 p = uFP[i].xy;
        vec3 col = flWarm(uFC[i], uSt.w);
        c += col * flLine(flOffset(vUv, p, uAsp, 1.0), uSt.z, uSt.y) * uSt.x * uFP[i].z;
        c += col * flGhosts(vUv, p, uAsp, 1.0, uGh.y, 0.0) * uGh.x * 0.06 * uFP[i].w;
      }
      gl_FragColor = vec4(c, 1.0);
    }`,
  });
}
// The strongest fresh bursts that the camera sees take the flare slots.
function placeFlares(pass: ShaderPass) {
  let n = 0;
  if (!reduced()) for (const L of live) {
    if (n >= FL_N) break;
    if (L.st < 0.01 && L.gh < 0.01) continue;
    tmpV.copy(L.pos).project(camera);
    if (tmpV.z > 1 || Math.abs(tmpV.x) > 1.05 || Math.abs(tmpV.y) > 1.05) continue;
    pass.uniforms.uFP.value[n].set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5, L.st, L.gh);
    pass.uniforms.uFC.value[n].set(L.col[0], L.col[1], L.col[2]);
    n++;
  }
  pass.uniforms.uN.value = n;
  pass.uniforms.uAsp.value = size.w / size.h;
}
/* ---------- end flares ---------- */

/* ---------- post chain ---------- */
const POST: { bloom: Triple; tint: Triple; vig: number; vigIn: number; grain: number } = { bloom: [0.9, 0.5, 0.9], tint: [0.0012, 0.0012, 0.0016], vig: 0.5, vigIn: 0.4, grain: 0.03 };
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const orbPass = makeOrbs();
composer.addPass(orbPass);
const flarePass = makeFlares();
composer.addPass(flarePass);
const bloomPass = makeBloom(...POST.bloom);
composer.addPass(bloomPass);
const grade = makeGrade(POST);
composer.addPass(grade);
composer.addPass(new OutputPass());

/* ---------- shells ---------- */
const RED = 0, GREEN = 1, BLUE = 2, GOLD = 3, WHITE = 4, PURPLE = 5, ORANGE = 6, AQUA = 7, PINK = 8;
const COLOURS = [RED, GREEN, BLUE, GOLD, WHITE, PURPLE, ORANGE, AQUA, PINK];
const STROBE = 1, WILLOW = 2, COMET = 3, FISH = 4, GLITTER = 5;
const pick = <T>(list: T[]): T => list[Math.floor(rnd() * list.length)];
const v = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
// The i-th of n directions spread evenly over the sphere.
function sphereDir(i: number, n: number, out: Vec) {
  const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), th = i * 2.39996 + rnd() * 0.3;
  return out.set(Math.cos(th) * r, y, Math.sin(th) * r);
}
// Two unit vectors at right angles to a, and to each other.
function basis(a: Vec): [Vec, Vec] {
  const u = new THREE.Vector3(Math.abs(a.y) < 0.9 ? 0 : 1, Math.abs(a.y) < 0.9 ? 1 : 0, 0).cross(a).normalize();
  return [u, a.clone().cross(u).normalize()];
}
// A plane that faces the shore, with a random tilt.
const facing = (tilt = 1.6) => basis(new THREE.Vector3((rnd() - 0.5) * tilt, (rnd() - 0.5) * tilt, 1).normalize());
// A full sphere of stars at one speed, with a little jitter.
// Less drag lets burnt stars fall; a wide life spread makes them die out at random.
function sphere(pos: Vec, t0: number, n: number, speed: number, k: number, ramp: number, life: number, trail: number, size: number, kind = 0, gain = 1, ramp2 = -1) {
  for (let i = 0; i < n; i++) writeStar(pos, t0, sphereDir(i, n, v).multiplyScalar(speed * 0.8 * (0.94 + rnd() * 0.12)), k * 0.78, ramp, life * 1.35 * (0.55 + rnd() * 0.9), trail, size * (0.85 + rnd() * 0.3), kind, gain, ramp2);
}
const blueish = (r: number) => (r === BLUE ? 0.7 : r === WHITE ? 0.8 : 1);
// Each shell writes its stars and returns its light: [ramp, gain].
const SHELLS: Record<string, ShellFunction> = {
  peony(pos, t0, cal, s) {
    const r = pick([RED, GREEN, BLUE, GOLD, PURPLE, ORANGE, PINK]);
    sphere(pos, t0, Math.round(100 + 70 * cal), (70 + 45 * cal) * s, 1.6, r, 1.85, 0.22, 1.5);
    return [r, blueish(r)];
  },
  chrysanthemum(pos, t0, cal, s) {
    const a = pick(COLOURS), b = pick(COLOURS.filter(c => c !== a));
    sphere(pos, t0, Math.round(110 + 70 * cal), (75 + 45 * cal) * s, 1.3, a, 2.3, 0.55, 1.2, 0, 1, b);
    return [a, blueish(a)];
  },
  willow(pos, t0, cal, s) {
    sphere(pos, t0, Math.round(70 + 50 * cal), (55 + 35 * cal) * s, 2.2, GOLD, 4.5, 1.2, 1.15, WILLOW, 0.8);
    return [GOLD, 0.9];
  },
  palm(pos, t0, cal, s) {
    // A few heavy comets fan out and droop like fronds.
    const n = Math.round(7 + 2 * cal);
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2 + rnd() * 0.3;
      v.set(Math.cos(th), 0.35 + rnd() * 0.5, Math.sin(th) * 0.6).normalize().multiplyScalar((60 + 30 * cal) * s);
      writeStar(pos, t0, v, 0.9, GOLD, 2.8 + rnd() * 0.5, 0.9, 3.2, WILLOW, 1.1);
    }
    sphere(pos, t0, 40, 25 * s, 2.5, GOLD, 1.5, 0.3, 1.0, GLITTER, 0.6);
    return [GOLD, 0.8];
  },
  kamuro(pos, t0, cal, s) {
    // Dense gold glitter that hangs like a crown.
    sphere(pos, t0, Math.round(160 + 70 * cal), (60 + 40 * cal) * s, 2.6, GOLD, 4.0, 0.9, 1.1, GLITTER, 0.7);
    return [GOLD, 0.9];
  },
  crossette(pos, t0, cal, s) {
    const ramp = pick([GREEN, RED, WHITE, AQUA]), n = Math.round(14 + 6 * cal), speed = (60 + 35 * cal) * s;
    let splitAt = 0;
    for (let i = 0; i < n; i++) {
      const v0 = sphereDir(i, n, new THREE.Vector3()).multiplyScalar(speed * (0.95 + rnd() * 0.1));
      const split = 0.55 + rnd() * 0.25;
      splitAt += split / n;
      // The parent burns gold and ends at the split.
      writeStar(pos, t0, v0, 1.2, GOLD, split, 0.3, 1.6);
      posAt(pos, v0, 1.2, split, p);
      velAt(v0, 1.2, split, q);
      // Four children leave the split at right angles to the parent.
      const [u, w] = basis(q.clone().normalize());
      for (const d of [u, w, u.clone().negate(), w.clone().negate()]) {
        writeStar(p, t0 + split, v.copy(q).multiplyScalar(0.4).addScaledVector(d, 40 * s), 1.4, ramp, 1.2 + rnd() * 0.7, 0.18, 1.2);
      }
    }
    addLight(pos, ramp, t0 + splitAt, 0.5 * lightK(cal));
    return [GOLD, 0.6];
  },
  ring(pos, t0, cal, s) {
    const r = pick(COLOURS);
    ring(pos, t0, Math.round(60 + 30 * cal), (70 + 45 * cal) * s, r, facing());
    return [r, blueish(r) * 0.8];
  },
  saturn(pos, t0, cal, s) {
    const a = pick(COLOURS), b = pick(COLOURS.filter(c => c !== a));
    sphere(pos, t0, Math.round(80 + 30 * cal), (50 + 30 * cal) * s, 1.6, a, 1.8, 0.2, 1.4);
    ring(pos, t0, Math.round(70 + 30 * cal), (90 + 55 * cal) * s, b, facing(1.2));
    return [a, blueish(a)];
  },
  pistil(pos, t0, cal, s) {
    // A core of one colour inside a shell of another.
    const a = pick(COLOURS), b = pick(COLOURS.filter(c => c !== a));
    sphere(pos, t0, Math.round(50 + 20 * cal), (30 + 18 * cal) * s, 1.6, a, 1.6, 0.15, 1.6);
    sphere(pos, t0, Math.round(110 + 60 * cal), (75 + 45 * cal) * s, 1.6, b, 1.9, 0.25, 1.4);
    return [b, blueish(b)];
  },
  strobe(pos, t0, cal, s) {
    sphere(pos, t0, Math.round(70 + 40 * cal), (60 + 40 * cal) * s, 2.0, WHITE, 2.7, 0.06, 1.7, STROBE);
    return [WHITE, 0.8];
  },
  crackle(pos, t0, cal, s) {
    // Gold stars burn out, then each pops in a few white cracks.
    const n = Math.round(60 + 25 * cal), speed = (55 + 35 * cal) * s;
    for (let i = 0; i < n; i++) {
      const v0 = sphereDir(i, n, new THREE.Vector3()).multiplyScalar(speed * (0.9 + rnd() * 0.2));
      writeStar(pos, t0, v0, 1.6, GOLD, 0.9, 0.25, 1.2);
      for (let j = 0; j < 4; j++) {
        const tp = 0.9 + rnd() * 0.7;
        posAt(pos, v0, 1.6, tp, p);
        writeStar(p, t0 + tp, q.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(20), 3, WHITE, 0.07 + rnd() * 0.06, 0.02, 2.4, 0, 1.4);
      }
    }
    addLight(pos, WHITE, t0 + 1.2, 0.35 * lightK(cal));
    return [GOLD, 0.7];
  },
  fish(pos, t0, cal, s) {
    // Stars that swim off in wriggles.
    sphere(pos, t0, Math.round(50 + 25 * cal), (45 + 25 * cal) * s, 1.5, pick([WHITE, GOLD, AQUA]), 2.6, 0.4, 1.3, FISH);
    return [WHITE, 0.6];
  },
  heart(pos, t0, cal, s) {
    const r = pick([PINK, RED]), n = Math.round(80 + 30 * cal), speed = (55 + 30 * cal) * s;
    const u = new THREE.Vector3(1, 0, 0), w = new THREE.Vector3(0, 1, 0).applyAxisAngle(u, (rnd() - 0.5) * 0.4);
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const hx = Math.pow(Math.sin(t), 3), hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
      v.copy(u).multiplyScalar(hx).addScaledVector(w, hy).multiplyScalar(speed);
      writeStar(pos, t0, v.multiplyScalar(0.8), 1.25, r, 2.7 * (0.7 + rnd() * 0.6), 0.15, 1.6);
    }
    return [r, 1];
  },
  galaxy(pos, t0, cal, s) {
    // Three spiral arms that spin out from a white core.
    const [u, w] = facing(0.9), n = Math.round(200 + 80 * cal), speed = (85 + 50 * cal) * s;
    for (let i = 0; i < n; i++) {
      const arm = i % 3, r = Math.pow(rnd(), 0.6), ang = (arm * Math.PI * 2) / 3 + r * 3.4 + (rnd() - 0.5) * 0.35;
      const c = Math.cos(ang), sn = Math.sin(ang);
      v.copy(u).multiplyScalar(c).addScaledVector(w, sn).multiplyScalar(speed * r)
        .addScaledVector(u, -sn * speed * 0.35 * r).addScaledVector(w, c * speed * 0.35 * r);
      writeStar(pos, t0, v.multiplyScalar(0.8), 1.2, r < 0.25 ? WHITE : AQUA, 3.2 * (0.6 + rnd() * 0.8), 0.25, 1.3, 0, 1, r < 0.25 ? -1 : PURPLE);
    }
    return [AQUA, 1];
  },
  cascade(pos, t0, cal, s) {
    // Three breaks, each wider and a new colour.
    const cols = [pick(COLOURS), pick(COLOURS), pick(COLOURS)];
    cols.forEach((c, i) => {
      sphere(pos, t0 + i * 0.55, Math.round(70 + 30 * cal), (45 + 30 * cal) * s * (1 + i * 0.45), 1.6, c, 1.7, 0.2, 1.3);
      if (i) addLight(pos, c, t0 + i * 0.55, 0.7 * lightK(cal));
    });
    return [cols[0], 0.8];
  },
  // Pattern shells: points on a flat figure that faces the shore.
  smiley(pos, t0, cal, s) {
    const sp = (60 + 30 * cal) * s, pts: Triple[] = [];
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; pts.push([Math.cos(a), Math.sin(a), GOLD]); }
    for (const ex of [-0.36, 0.36]) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; pts.push([ex + 0.09 * Math.cos(a), 0.3 + 0.12 * Math.sin(a), AQUA]); }
    for (let i = 0; i <= 22; i++) { const a = Math.PI * (1.15 + 0.7 * (i / 22)); pts.push([0.58 * Math.cos(a), -0.02 + 0.58 * Math.sin(a), PINK]); }
    figure(pos, t0, pts, sp, 2.6);
    return [GOLD, 0.9];
  },
  rainbow(pos, t0, cal, s) {
    const sp = (70 + 35 * cal) * s, pts: Triple[] = [], cols = [RED, ORANGE, GOLD, GREEN, BLUE, PURPLE];
    cols.forEach((c, k) => { const r = 1 - k * 0.075; for (let i = 0; i <= 34; i++) { const a = Math.PI * (i / 34); pts.push([r * Math.cos(a), r * Math.sin(a) - 0.35, c]); } });
    figure(pos, t0, pts, sp, 2.8);
    return [GOLD, 1];
  },
  butterfly(pos, t0, cal, s) {
    // Two big upper wings, two small lower ones, a body and antennae.
    const sp = (60 + 30 * cal) * s, pts: Triple[] = [];
    const lobe = (cx: number, cy: number, rx: number, ry: number, tilt: number, c: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, x = rx * Math.cos(a), y = ry * Math.sin(a);
        pts.push([cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt), c]);
      }
    };
    for (const sd of [-1, 1]) {
      lobe(sd * 0.48, 0.24, 0.44, 0.34, sd * 0.5, PINK, 34);
      lobe(sd * 0.34, -0.34, 0.26, 0.22, -sd * 0.6, PURPLE, 22);
      for (let i = 0; i <= 5; i++) pts.push([sd * (0.04 + i * 0.05), 0.5 + i * 0.07, GOLD]);
    }
    for (let i = 0; i <= 10; i++) pts.push([0, -0.5 + i * 0.1, GOLD]);
    figure(pos, t0, pts, sp, 2.6);
    return [PINK, 1];
  },
  star(pos, t0, cal, s) {
    const sp = (65 + 35 * cal) * s, pts: Triple[] = [], c = pick([GOLD, WHITE, AQUA]);
    const V = Array.from({ length: 10 }, (_, k) => { const a = Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 0.42 : 1; return [r * Math.cos(a), r * Math.sin(a)]; });
    for (let k = 0; k < 10; k++) for (let i = 0; i < 9; i++) {
      const [ax, ay] = V[k], [bx, by] = V[(k + 1) % 10], f = i / 9;
      pts.push([ax + (bx - ax) * f, ay + (by - ay) * f, c]);
    }
    figure(pos, t0, pts, sp, 2.5);
    sphere(pos, t0, 30, 14 * s, 1.8, WHITE, 1.4, 0.15, 1.4);
    return [c, blueish(c)];
  },
  cube(pos, t0, cal, s) {
    // Stars along the twelve edges of a cube, turned at random.
    const sp = (55 + 30 * cal) * s, c = pick([WHITE, AQUA, GREEN]);
    const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4 + rnd() * 0.5, 0.5 + rnd() * 0.6, rnd() * 0.4));
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, a = (e & 1) * 2 - 1, b = (e & 2) - 1;
      for (let i = 0; i <= 10; i++) {
        const t = (i / 10) * 2 - 1, p3: Triple = ax === 0 ? [t, a, b] : ax === 1 ? [a, t, b] : [a, b, t];
        v.set(...p3).multiplyScalar(0.62).applyQuaternion(rot).multiplyScalar(sp);
        writeStar(pos, t0, v, 1.25, c, 2.6 * (0.8 + rnd() * 0.4), 0.15, 1.5);
      }
    }
    return [c, blueish(c)];
  },
  jelly(pos, t0, cal, s) {
    // A glowing dome; tentacles drip from points on its rim as it spreads.
    const sp = (55 + 30 * cal) * s, n = Math.round(120 + 40 * cal), rim = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      sphereDir(i, n, v);
      if (v.y < 0.05) continue;
      writeStar(pos, t0, v.multiplyScalar(sp * 0.8), 1.4, i % 3 ? AQUA : PURPLE, 2.2 * (0.7 + rnd() * 0.6), 0.2, 1.4, 0, 1, PINK);
    }
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      rim.set(Math.cos(a), 0.08, Math.sin(a) * 0.6).normalize().multiplyScalar(sp * 0.8);
      for (let j = 0; j < 16; j++) {
        const tj = 0.15 + j * 0.1;
        posAt(pos, rim, 1.4, tj, p);
        writeStar(p, t0 + tj, q.set((rnd() - 0.5) * 2, -6 - rnd() * 3, (rnd() - 0.5) * 2), 0.6, PINK, 2.8 + rnd() * 0.8, 1.1, 1.0, GLITTER, 0.7);
      }
    }
    return [AQUA, 1];
  },
  swarm(pos, t0, cal, s) {
    // A cloud of gold bees that wriggle off in every direction.
    sphere(pos, t0, Math.round(90 + 40 * cal), (35 + 20 * cal) * s, 1.3, GOLD, 3.2, 0.25, 1.1, FISH, 0.9);
    sphere(pos, t0, 30, 12 * s, 2.0, ORANGE, 1.2, 0.1, 1.4);
    return [GOLD, 0.7];
  },
  supernova(pos, t0, cal, s) {
    // A huge white flash; every star splits into three colours, then glitter hangs.
    const n = Math.round(150 + 60 * cal), speed = (120 + 60 * cal) * s;
    for (let i = 0; i < n; i++) {
      const v0 = sphereDir(i, n, new THREE.Vector3()).multiplyScalar(speed * (0.9 + rnd() * 0.2));
      const split = 0.8 + rnd() * 0.3;
      writeStar(pos, t0, v0, 1.3, WHITE, split, 0.35, 2.0, 0, 1.3);
      posAt(pos, v0, 1.3, split, p);
      velAt(v0, 1.3, split, q);
      for (let j = 0; j < 3; j++) {
        writeStar(p, t0 + split, v.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(55 * s).addScaledVector(q, 0.5), 1.35, pick(COLOURS), 1.6 + rnd() * 1.4, 0.25, 1.3);
      }
    }
    sphere(pos, t0 + 0.4, 220, speed * 0.5, 2.4, GOLD, 4.2, 0.8, 1.0, GLITTER, 0.6);
    addLight(pos, pick(COLOURS), t0 + 0.95, 1.5 * lightK(cal));
    return [WHITE, 4];
  },
};
// A flat figure facing the shore: each point is x, y and a colour ramp.
// Drag slows the stars, so the figure holds its shape before it droops.
function figure(pos: Vec, t0: number, pts: [number, number, number][], speed: number, life: number) {
  const u = new THREE.Vector3(1, 0, 0), w = new THREE.Vector3(0, 1, 0).applyAxisAngle(u, (rnd() - 0.5) * 0.3);
  for (const [x, y, c] of pts) {
    v.copy(u).multiplyScalar(x).addScaledVector(w, y).multiplyScalar(speed * 0.8 * (0.97 + rnd() * 0.06));
    writeStar(pos, t0, v, 1.25, c, life * (0.75 + rnd() * 0.5), 0.15, 1.55);
  }
}
// A ring of stars in the plane of u and w.
function ring(pos: Vec, t0: number, n: number, speed: number, r: number, [u, w]: [Vec, Vec]) {
  for (let i = 0; i < n; i++) {
    const th = (i / n) * Math.PI * 2;
    v.copy(u).multiplyScalar(Math.cos(th)).addScaledVector(w, Math.sin(th)).multiplyScalar(speed * 0.8 * (0.97 + rnd() * 0.06));
    writeStar(pos, t0, v, 1.25, r, 2.4 * (0.6 + rnd() * 0.8), 0.2, 1.5);
  }
}
// The stepper's list; Barrage fires a fan of small shells.
const SHELL_LIST: [string, string][] = [['mix', 'Mix'], ['peony', 'Peony'], ['chrysanthemum', 'Chrysanthemum'], ['willow', 'Willow'], ['palm', 'Palm'],
  ['kamuro', 'Kamuro'], ['crossette', 'Crossette'], ['ring', 'Ring'], ['saturn', 'Saturn'], ['pistil', 'Pistil'], ['strobe', 'Strobe'],
  ['crackle', 'Crackle'], ['fish', 'Fish'], ['heart', 'Heart'], ['galaxy', 'Galaxy'], ['cascade', 'Cascade'], ['barrage', 'Barrage'], ['supernova', 'Supernova'],
  ['smiley', 'Smiley'], ['rainbow', 'Rainbow'], ['butterfly', 'Butterfly'], ['star', 'Star'], ['cube', 'Cube'], ['jelly', 'Jellyfish'], ['swarm', 'Swarm']];
// Mix picks the classics often and the wild ones now and then.
const MIX = ['peony', 'peony', 'chrysanthemum', 'chrysanthemum', 'willow', 'palm', 'kamuro', 'crossette', 'ring', 'saturn', 'pistil',
  'strobe', 'crackle', 'fish', 'heart', 'galaxy', 'cascade', 'barrage', 'supernova', 'smiley', 'rainbow', 'butterfly', 'star', 'cube', 'jelly', 'swarm'];

/* ---------- burst lights over time ---------- */
const lights: StoredLight[] = [], live: LiveLight[] = [];
const SEED = linFit(0.95, 0.04, 80);
const lightK = (cal: number) => 2.1 * cal;
// White carries most luminance, so it lights the haze at half gain.
function addLight(pos: Vec, ramp: number, t0: number, k: number, flick = false) { lights.push({ pos: pos.clone(), col: RAMPS[ramp], t0, k: ramp === WHITE ? k * 0.5 : k, flick, seed: Math.random() * 100 }); }
const HOT = [1.0, 0.92, 0.8], hash1 = (x: number) => { const v = Math.sin(x * 12.9898) * 43758.5453; return v - Math.floor(v); };
// The eight brightest lights win the uniform slots.
function updateLights() {
  live.length = 0;
  const rise = reduced() ? 0.15 : 0.03;
  for (let i = lights.length - 1; i >= 0; i--) {
    const L = lights[i], age = simT - L.t0;
    let I = flash(age, rise) * L.k;
    if (age > 1 && I < 0.003) { lights.splice(i, 1); continue; }
    // Strobe and crackle light flickers at 14 Hz for 3 s; reduced motion holds it.
    if (L.flick && age < 3 && !reduced()) I *= 0.5 + 0.5 * hash1(L.seed + Math.floor(age * 14));
    // The flash is white-hot, then takes the burst's colour over 0.15 s.
    const h = Math.min(1, Math.max(0, age / 0.15)), col = [0, 1, 2].map(c => HOT[c] + (L.col[c] - HOT[c]) * h);
    if (I > 0.002) {
      const eye = L.pos.y > U.uCloud.value.x ? cloudT(L.pos, true) : 1;
      // Streak and ghosts each fade on their own envelope; the streak keeps a tail.
      const on = age < 0 ? 0 : Math.min(1, age / rise) * Math.min(1.5, L.k * 0.5) * eye;
      const st = on * ((1 - FX.streakTail) * Math.exp(-age / FX.streakFade) + FX.streakTail * Math.exp(-age / FX.streakTailFade));
      const gh = on * Math.exp(-age / FX.ghostFade);
      live.push({ pos: L.pos, col, I, eye, st, gh });
    }
  }
  if (press?.seed) {
    const over = (performance.now() - press.at) / 1000 - 4;
    live.push({ pos: press.seed, col: SEED, I: seedPulse() * (0.02 + 0.1 * press.charge) * (over > 0 ? 0.6 + 0.9 * rnd() * Math.min(1, over / 2) + Math.min(1, over / 2) : 1), eye: 1, st: 0, gh: 0 });
  }
  // Heat lightning: a far cloud flickers; wide lights get no orb.
  const bI = boltI();
  if (bI > 0.01 && bolt) live.push({ pos: bolt.pos, col: BOLT_COL, I: bI, eye: 1, st: 0, gh: 0, wide: true });
  live.sort((a, b) => b.I - a.I);
  const n = Math.min(LN, live.length);
  for (let i = 0; i < n; i++) {
    const L = live[i];
    // The deck shields the ground from bursts above it; the cloud sees them whole.
    U.uL.value[i].set(L.pos.x, L.pos.y, L.pos.z, L.I * cloudT(L.pos, false));
    CU.uLR.value[i] = L.I;
    U.uLC.value[i].set(L.col[0], L.col[1], L.col[2]);
  }
  U.uLN.value = n;
  crowdTick();
  brownTick();
}

/* ---------- launch ---------- */
const saved = (k: string) => { try { return localStorage.getItem(`stimming.fireworks.${k}`); } catch { return null; } };
const save = (k: string, val: string | number) => { try { localStorage.setItem(`stimming.fireworks.${k}`, String(val)); } catch { /* storage is optional */ } };
const VIEWS: Record<string, { label: string; y: number; z: number; hf: number }> = {
  bay: { label: 'Across the bay', y: 12, z: 0, hf: 0.64 },
  low: { label: 'On the water', y: 2.5, z: -420, hf: 0.7 },
  high: { label: 'Up high', y: 60, z: -150, hf: 0.5 },
};
const opts: { shell: string; dist: number; smoke: string; sky: string; view: string } = { view: (saved('view') as string) in VIEWS ? saved('view') as string : 'bay', shell: SHELL_LIST.some(([id]) => id === saved('shell')) ? saved('shell') as string : 'mix', dist: saved('dist') != null ? +(saved('dist') as string) : 0.5, smoke: saved('smoke') === 'thick' ? 'thick' : 'thin', sky: ['clear', 'cloud'].includes(saved('weather') as string) ? saved('weather') as string : 'drift' };
let simT = 0, horizonNdc = -0.28;
// The view eases over 1.2 s; viewHf is the eased horizon before the portrait shift.
let viewFrom = { ...VIEWS[opts.view] }, viewTo = opts.view, viewT = 1, viewHf = VIEWS[opts.view].hf;
camera.position.set(0, VIEWS[opts.view].y, VIEWS[opts.view].z);
// The slider maps 0 to 1 onto 300 to 1,500 m; far shells are larger.
const shellDist = () => 300 + 1200 * opts.dist;
const shellScale = () => 0.6 + 0.6 * opts.dist;
const ray = new THREE.Raycaster(), ndcV = new THREE.Vector2();
// Map a screen point onto the altitude band that keeps the burst in view.
function burstPoint(ndc: THREE.Vector2, cal: number, out = new THREE.Vector3(), dist = shellDist()) {
  const d = dist, R = 50 * cal * shellScale();
  const at = (y: number) => {
    ray.setFromCamera(ndcV.set(ndc.x, y), camera);
    const t = (-d - camera.position.z) / ray.ray.direction.z;
    return ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
  };
  const top = at(0.92).y, lo = Math.max(R * 0.9, 50), hi = Math.max(lo, top - R * 1.1);
  const u = THREE.MathUtils.clamp((ndc.y - horizonNdc) / (0.92 - horizonNdc), 0, 1);
  const pt = at(Math.max(ndc.y, horizonNdc + 0.02));
  return out.set(pt.x, lo + (hi - lo) * u, -d);
}
// Comet styles; dark comets climb unseen and carry bigger shells.
const COMETS = ['gold', 'gold', 'glitter', 'colour', 'dark', 'spin', 'crackle'];
// A comet climbs from the water and the shell bursts at its apex.
/* ---------- the bill ---------- */
// What each shell would cost at a pro display, in dollars, at calibre 1.
// Size scales it steeply; beach shells cost half; a dark-comet salute costs more.
const PRICE: Record<string, number> = {
  peony: 28, chrysanthemum: 34, willow: 46, palm: 52, kamuro: 70, crossette: 44, ring: 38, saturn: 64, pistil: 40,
  strobe: 30, crackle: 30, fish: 36, heart: 85, galaxy: 160, cascade: 110, supernova: 480,
  smiley: 140, rainbow: 180, butterfly: 150, star: 120, cube: 160, jelly: 170, swarm: 60,
};
const priceOf = (type: string, cal: number, style: string, site: string) => Math.round((PRICE[type] || 40) * Math.pow(cal, 2.6) * (site === 'beach' ? 0.5 : 1) * (style === 'dark' ? 1.2 : 1));
const billEl = document.createElement('button');
billEl.type = 'button';
billEl.className = 'bill';
billEl.title = 'Tear up the bill';
billEl.hidden = true;
stage.append(billEl);
let spent = +(saved('spent') || 0), shown = spent, billAnim = 0;
const money = (n: number) => `-$${Math.round(n).toLocaleString('en-US')}`;
billEl.textContent = money(spent);
// Each launch adds its price; the figure counts up and kicks.
function bill(n: number) {
  spent += n;
  save('spent', spent);
  if (billEl.hidden) { shown = spent; billEl.textContent = money(spent); return; }
  billEl.classList.toggle('ka', false);
  void billEl.offsetWidth;
  billEl.classList.toggle('ka', true);
  const from = shown, t0 = performance.now();
  cancelAnimationFrame(billAnim);
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / 420);
    shown = from + (spent - from) * (1 - Math.pow(1 - k, 3));
    billEl.textContent = money(shown);
    if (k < 1) billAnim = requestAnimationFrame(step);
  };
  billAnim = requestAnimationFrame(step);
}
billEl.addEventListener('click', () => { spent = shown = 0; save('spent', 0); billEl.textContent = money(0); });
/* ---------- end bill ---------- */
// Ultra shells climb slowly on a heavy comet, about 5 to 6 s, to build the wait.
const ULTRA = new Set(['supernova', 'galaxy', 'cascade', 'kamuro']);
function fire(pos: Vec, t0: number, type: string, cal: number, style = pick(COMETS), site = 'barge') {
  bill(priceOf(type, cal, style, site));
  const ultra = site === 'barge' && (ULTRA.has(type) || cal >= 1.95);
  if (ultra && style === 'dark') style = 'gold';
  // Strong drag: the comet leaves fast and slows near the apex, about 3 s up.
  // Ultra shells take light drag: a slower, longer climb.
  const s = shellScale(), k = ultra ? 0.4 : 1.2;
  if (style === 'dark') cal *= 1.3;
  // The shell leaves the nearest barge or the beach; a mortar leans at most about 27 degrees.
  const base = site === 'beach' ? beachBase(pos.x, new THREE.Vector3()) : bargeBase(pos.x, new THREE.Vector3());
  pos.x = base.x + THREE.MathUtils.clamp(pos.x - base.x, -0.5 * pos.y, 0.5 * pos.y);
  const { v0, T } = climb(pos.y - base.y, k), e = (1 - Math.exp(-k * T)) / k;
  const up = new THREE.Vector3((pos.x - base.x) / e, v0, (pos.z - base.z) / e);
  // The mortar's muzzle flash lights the barge and the water.
  addLight(v.copy(base).setY(base.y + 5), ORANGE, t0, (site === 'beach' ? 0.1 : 0.2) * lightK(cal));
  for (let i = 0; i < 3; i++) writePuff(q.copy(base).add(v.set((rnd() - 0.5) * 8, 2 + rnd() * 4, (rnd() - 0.5) * 6)), t0 + rnd() * 0.1, v.set((rnd() - 0.5) * 3, 5 + rnd() * 4, (rnd() - 0.5) * 3), 6 + rnd() * 4, 1.6, 7 + rnd() * 3, 0.35);
  const col = pick(COLOURS);
  // The tail is a stream of embers shed along the climb, not one rigid streak.
  // Each ember cools white, then to its colour, then to red, and fades.
  const pv = new THREE.Vector3();
  const embers = (n: number, ramp: number, kind: number, gain: number, life: number, size: number) => {
    for (let i = 0; i < n; i++) {
      // Most embers come early, where the comet runs fastest.
      const ts = T * Math.pow((i + rnd()) / n, 1.4);
      posAt(base, up, k, ts, p);
      velAt(up, k, ts, pv);
      q.copy(pv).multiplyScalar(0.06).add(v.set((rnd() - 0.5) * 4, -1 - rnd() * 3, (rnd() - 0.5) * 4));
      writeStar(p, t0 + ts, q, 2.0, ramp, life * (0.6 + rnd() * 0.8), 0.14, size * (0.6 + rnd() * 0.6), kind, gain);
    }
  };
  // The head: short, bright, and it dims as the comet slows at the top.
  const head = (ramp: number, kind: number, gain: number, size: number) => writeStar(base, t0, up, k, ramp, T, 0.07, size, kind, gain);
  if (style === 'gold') { head(GOLD, COMET, 1.3, 2.0); embers(130, GOLD, 0, 0.35, 0.9, 1.3); }
  if (style === 'glitter') { head(WHITE, COMET, 1.1, 1.8); embers(140, WHITE, GLITTER, 0.5, 1.0, 1.1); }
  if (style === 'colour') { head(col, COMET, 1.4, 2.2); embers(110, col, 0, 0.4, 0.6, 1.4); }
  if (style === 'dark') { head(ORANGE, COMET, 0.12, 1.0); embers(20, ORANGE, 0, 0.08, 0.4, 1.0); }
  if (style === 'spin') { const c = pick([WHITE, GOLD, AQUA]); head(c, FISH, 1.2, 2.0); embers(90, c, 0, 0.35, 0.6, 1.2); }
  if (style === 'crackle') {
    head(GOLD, COMET, 1.1, 1.8);
    embers(80, GOLD, 0, 0.3, 0.6, 1.2);
    embers(40, WHITE, 0, 1.2, 0.09, 2.0);
  }
  // The ultra comet: a big white-gold head, a thick ember trail, a sputter of glitter.
  if (ultra) {
    writeStar(base, t0, up, k, WHITE, T, 0.3, 3.0, COMET, 1.6);
    embers(170, GOLD, 0, 0.45, 1.1, 1.5);
    embers(70, GOLD, GLITTER, 0.6, 0.7, 1.4);
  }
  smokeTrail(base, up, k, t0, T);
  soundShell(pos, t0 - simT, T, type, style, cal);
  const [ramp, gain] = SHELLS[type](pos, t0 + T, cal, s);
  // A dark comet ends in a huge flash.
  addLight(pos, ramp, t0 + T, gain * lightK(cal) * (style === 'dark' ? 1.7 : 1), type === 'strobe' || type === 'crackle');
  smokeBurst(pos, t0 + T, cal, s);
}
/* ---------- the meteor shower ---------- */
// An overcharged shell bursts too hard; meteors pour from it into the bay.
let shower: Shower | null = null;
const dirOf = (u: number, h: number, out: Vec) => { const c = Math.sqrt(Math.max(0, 1 - h * h)); return out.set(c * Math.sin(u), h, -c * Math.cos(u)); };
// A point on the burst line, 0 at one end and 1 at the other.
function lineAt(P: [number, number][], a: number) {
  const x = Math.min(6.999, Math.max(0, a * 7)), i = Math.floor(x), t = x - i;
  return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t];
}
function overcharge(ndc: THREE.Vector2) {
  const pos = burstPoint(ndc, 2);
  fire(pos, simT, 'peony', 2.4, 'glitter');
  const { T } = climb(pos.y - 1, 1.2);
  startShower(pos, simT + T);
  commitStars(); commitSmoke(); wake();
}
function startShower(pos: Vec, t0: number) {
  const d = v.copy(pos).sub(camera.position).normalize();
  let u0 = Math.atan2(d.x, -d.z), h0 = d.y;
  // A long diagonal line through the burst; meteors leave from along it.
  const th = (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.5), L = 0.8;
  const du = Math.cos(th), dh = Math.sin(th) * 0.8;
  const P: [number, number][] = Array.from({ length: 8 }, (_, i): [number, number] => {
    const s = i / 7 - 0.5, j = i && i < 7 ? (rnd() - 0.5) * 0.05 : 0;
    return [u0 + du * s * L - dh * j, h0 + dh * s * L + du * j];
  });
  // Keep the whole line above the hills.
  const lo = Math.min(...P.map(p => p[1]));
  if (lo < 0.09) P.forEach(p => { p[1] += 0.09 - lo; });
  const mid = lineAt(P, 0.5);
  shower = { t0 };
  meteors(P, t0);
  soundShower(dirOf(mid[0], mid[1], new THREE.Vector3()).multiplyScalar(2600).add(camera.position), t0 - simT);
}
// Twenty-four meteors fall over five seconds; each ends in a splash and steam.
function meteors(P: [number, number][], t0: number) {
  const p = new THREE.Vector3(), q = new THREE.Vector3(), w = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let m = 0; m < 24; m++) {
    const ts = t0 + 1.0 + 5.5 * Math.pow(m / 23, 1.3) + rnd() * 0.2;
    const [u, h] = lineAt(P, 0.12 + rnd() * 0.76);
    const H = 650 + rnd() * 450, D = Math.min(6000, (H - camera.position.y) / Math.max(h, 0.06));
    p.copy(camera.position).addScaledVector(dirOf(u, h, dir), D);
    const v0 = new THREE.Vector3((rnd() - 0.5) * 260, -380 - rnd() * 160, 40 + rnd() * 80);
    // Find the splash: step the closed form down to the water.
    let ti = 0;
    while (ti < 20 && posAt(p, v0, 0.03, ti, q).y > 0) ti += 0.02;
    const hit = q.clone().setY(0);
    const ramp = rnd() < 0.6 ? ORANGE : rnd() < 0.5 ? WHITE : GOLD;
    writeStar(p, ts, v0, 0.03, ramp, ti, 0.9, 2.2, COMET, 1.1);
    // A tail of sparks shed along the fall.
    for (let i = 0; i < 16; i++) {
      const tt = ti * (i + rnd()) / 16;
      posAt(p, v0, 0.03, tt, q);
      writeStar(q, ts + tt, w.set((rnd() - 0.5) * 6, -2 - rnd() * 4, (rnd() - 0.5) * 6), 1.5, ramp, 0.5 + rnd() * 0.6, 0.1, 1.2, 0, 0.5);
    }
    const tHit = ts + ti;
    addLight(hit.clone().setY(8), ORANGE, tHit, 0.6 * lightK(1.4));
    // The splash: white water thrown up, then falling back.
    for (let i = 0; i < 22; i++) writeStar(hit, tHit, w.set((rnd() - 0.5) * 30, 25 + rnd() * 45, (rnd() - 0.5) * 30), 0.6, rnd() < 0.5 ? WHITE : AQUA, 1.4 + rnd() * 0.8, 0.12, 1.5, 0, 0.8);
    // Steam rises from the strike.
    for (let i = 0; i < 6; i++) writePuff(q.copy(hit).add(w.set((rnd() - 0.5) * 20, 4 + rnd() * 10, (rnd() - 0.5) * 20)), tHit + 0.1 + rnd() * 0.4, w.set((rnd() - 0.5) * 4, 8 + rnd() * 8, (rnd() - 0.5) * 4), 14 + rnd() * 12, 1.4, 12 + rnd() * 6, 0.4);
    soundImpact(hit, tHit - simT);
  }
}
// The shower ends after the last splash.
function showerTick() {
  if (shower && simT - shower.t0 > 10.6) shower = null;
}
// The cake take rattles under a barrage, timed to its first bursts.
function soundCake(pos: Vec) {
  const ac = kit.live();
  if (!ac || !kit.out || !rvb || !has('cake')) return;
  const d = pos.distanceTo(camera.position), t = ac.currentTime + 0.9 + d / 343;
  const pan = ac.createStereoPanner(), bl = filt(ac, 'lowpass', 6000 * Math.pow(900 / 6000, THREE.MathUtils.clamp((d - 300) / 1200, 0, 1)));
  pan.pan.value = THREE.MathUtils.clamp(pos.x / (d * 0.55), -0.9, 0.9);
  bl.connect(pan).connect(kit.out);
  const [s, g] = smp(ac, 'cake', t, bl, dB(-8));
  const send = ac.createGain(); send.gain.value = 0.25; g.connect(send).connect(rvb);
  track(t + 6, 'cake', s, send);
}
function soundShower(pos: Vec, wait: number) {
  const ac = kit.live();
  if (!ac || !kit.out) return;
  bus(ac);
  const t = ac.currentTime + 0.02 + Math.max(0, wait);
  const pan = ac.createStereoPanner();
  pan.connect(kit.out);
  // A deep double crack, then a long low rumble.
  if (has('report')) track(t + 2.6, 'report', smp(ac, 'report', t, pan, dB(-1), 0.5)[0]);
  boom(ac, t, pan, dB(-2), 500, 2.5);
  boom(ac, t + 0.25, pan, dB(-6), 260, 2.5);
  boom(ac, t + 1.1, pan, dB(-10), 180, 2.5);
}
function soundImpact(pos: Vec, wait: number) {
  const ac = kit.live();
  if (!ac || !kit.out) return;
  bus(ac);
  const d = pos.distanceTo(camera.position), t = ac.currentTime + 0.02 + Math.max(0, wait) + d / 343;
  const pan = ac.createStereoPanner();
  pan.pan.value = THREE.MathUtils.clamp(pos.x / (d * 0.55), -0.9, 0.9);
  pan.connect(kit.out);
  boom(ac, t, pan, dB(-12) * jit(0.2), 900, 1.4);
}
/* ---------- end meteor shower ---------- */
function launch(ndc: THREE.Vector2, cal: number) {
  const type = opts.shell === 'mix' ? pick(MIX) : opts.shell;
  // Mortars are not exact: the burst lands a little off the tap.
  const g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  ndc = new THREE.Vector2(ndc.x + 0.03 * g(), ndc.y + 0.025 * g());
  if (type === 'barrage') {
    // Sixteen small shells fan out across the sky, 0.11 s apart.
    for (let i = 0; i < 16; i++) {
      const at = new THREE.Vector2(ndc.x + (i / 15 - 0.5) * 0.9, ndc.y - 0.12 + rnd() * 0.24);
      fire(burstPoint(at, 0.7, undefined, beachDist()), simT + i * 0.11, pick(['peony', 'ring', 'strobe', 'crackle', 'pistil']), 0.7 * cal, pick(['gold', 'colour', 'glitter']), 'beach');
    }
    soundCake(burstPoint(ndc, 0.7, undefined, beachDist()));
  } else if (fromBeach(type, cal)) fire(burstPoint(ndc, cal, undefined, beachDist()), simT, type, cal, undefined, 'beach');
  else fire(burstPoint(ndc, cal), simT, type, cal);
  commitStars();
  commitSmoke();
  wake();
}
/* ---------- showtime ---------- */
// The show as cues: [burst time, x, y, shell, calibre, comet, site], x and y as for a tap.
// About a minute: five acts with quiet breaths between, a hush, then a finale that rattles.
// Each run jitters a little, so no two shows match.
function buildShow() {
  const S: Cue[] = [], j = () => (Math.random() - 0.5) * 0.04, R = Math.random;
  // Only the salutes ride dark comets; their white flash would wash out a pattern.
  const lit = () => pick(['gold', 'glitter', 'colour', 'spin', 'crackle']);
  const add = (t: number, x: number, y: number, type: string, cal: number, style = lit(), site = 'barge') => S.push([t, x + j(), y + j(), type, cal, style, site]);
  // 0 to 5 s, the opening: three salutes, then a cake sweeps the beach.
  [-0.5, 0, 0.5].forEach((x, i) => add(i * 0.3, x, 0.58, 'strobe', 1.3, 'dark'));
  for (let i = 0; i < 14; i++) add(1.2 + i * 0.14, -0.85 + (1.7 * i) / 13, 0.26 + 0.06 * (i % 2), i % 2 ? 'ring' : 'peony', 0.85, 'gold', 'beach');
  // 5 to 7.5 s, a breath: one gold willow hangs alone.
  add(5.2, 0, 0.72, 'willow', 1.7, 'gold');
  // 8 to 17 s, the classics: mirrored pairs that climb, then three showpieces.
  ['peony', 'chrysanthemum', 'ring', 'pistil', 'saturn', 'crossette'].forEach((type, k) => {
    for (const sd of [-1, 1]) add(8 + k * 1.1 + (sd > 0 ? 0.14 : 0), sd * (0.22 + 0.08 * k), 0.42 + 0.05 * k, type, 1.4);
  });
  add(15.0, 0, 0.74, 'galaxy', 1.7); add(15.9, -0.45, 0.55, 'cascade', 1.5); add(16.1, 0.45, 0.55, 'palm', 1.5);
  // 19 to 21 s, a breath: two low kamuro crowns drift down.
  add(19.0, -0.3, 0.42, 'kamuro', 1.3, 'gold'); add(19.6, 0.3, 0.4, 'kamuro', 1.3, 'gold');
  // 22 to 32 s, the colour act: classics, with one shape shell as a rare surprise.
  // Each slot is a classic; one show in three gives one slot a shape.
  const shapeAt = R() < 0.34 ? Math.floor(R() * 4) : -1;
  const shape = pick(['smiley', 'butterfly', 'star', 'rainbow', 'jelly', 'cube', 'heart']);
  const slot = (k: number, classic: string) => (k === shapeAt ? shape : classic);
  add(22.0, 0, 0.6, slot(0, 'peony'), 1.6);
  add(23.6, -0.5, 0.58, 'chrysanthemum', 1.5); add(23.8, 0.5, 0.58, 'chrysanthemum', 1.5);
  add(25.4, 0, 0.8, slot(1, 'willow'), 1.8, 'gold');
  add(27.0, -0.4, 0.6, slot(2, 'saturn'), 1.5); add(27.2, 0.4, 0.55, 'ring', 1.5);
  add(28.7, 0, 0.48, slot(3, 'pistil'), 1.5);
  add(30.0, -0.6, 0.42, 'palm', 1.3); add(30.2, 0.6, 0.42, 'palm', 1.3); add(30.6, 0, 0.32, 'fish', 1.0, 'spin', 'beach');
  // 32 to 35 s, a breath: a lone white strobe, then nothing.
  add(32.8, 0.1, 0.65, 'strobe', 1.2, 'glitter');
  // 35 to 45 s, the build: comets left and right, faster and higher, a crown, a wall.
  for (let i = 0; i < 26; i++) {
    const t = 35 + 7.2 * Math.pow(i / 25, 0.8);
    add(t, (i % 2 ? -1 : 1) * (0.12 + 0.03 * i), 0.32 + 0.016 * i, ['strobe', 'crackle', 'peony', 'chrysanthemum'][i % 4], 1.05 + 0.02 * i, i % 4 === 1 ? 'crackle' : 'gold', i % 2 ? 'beach' : 'barge');
  }
  add(40.5, 0, 0.8, 'kamuro', 1.9, 'gold'); add(41.2, -0.55, 0.55, 'crossette', 1.5); add(41.3, 0.55, 0.55, 'crossette', 1.5);
  for (let i = 0; i < 11; i++) add(43.0 + i * 0.06, -0.85 + (1.7 * i) / 10, 0.5 + 0.05 * (i % 2), i % 2 ? 'crackle' : 'strobe', 1.35, i % 2 ? 'crackle' : 'glitter');
  // 44.5 to 46 s: the hush. Nothing launches; the smoke hangs.
  // 46 to 58 s, the finale.
  for (let i = 0; i < 13; i++) add(46.0 + i * 0.055, -0.88 + (1.76 * i) / 12, 0.5 + 0.16 * Math.abs(Math.sin(i * 1.3)), 'chrysanthemum', 1.55);
  for (let i = 0; i < 44; i++) add(46.6 + i * 0.085, (R() - 0.5) * 1.7, 0.22 + R() * 0.14, i % 3 ? 'crackle' : 'strobe', 0.8, i % 3 ? 'crackle' : 'glitter', 'beach');
  for (let i = 0; i < 34; i++) add(47.2 + i * 0.15, (R() - 0.5) * 1.6, 0.4 + 0.012 * i + R() * 0.12, pick(['peony', 'crackle', 'strobe', 'chrysanthemum', 'pistil', 'ring']), 1.3 + 0.012 * i);
  [-0.6, -0.2, 0.2, 0.6].forEach((x, i) => add(51.0 + i * 0.08, x, 0.84, i % 2 ? 'kamuro' : 'willow', 2.0, 'gold'));
  add(52.6, -0.5, 0.7, 'galaxy', 1.8); add(52.7, 0.5, 0.7, 'galaxy', 1.8); add(52.9, 0, 0.76, 'supernova', 2.2);
  // The rattle: a chain of salutes, faster and faster, then everything at once.
  // One salute in three flashes white; a whole chain of them blows the frame out.
  for (let i = 0; i < 16; i++) add(55.4 + 2.6 * Math.pow(i / 15, 0.7), (R() - 0.5) * 1.5, 0.5 + R() * 0.25, i % 3 ? 'crackle' : 'strobe', 1.4, i % 3 ? 'crackle' : 'dark');
  for (let i = 0; i < 9; i++) add(58.2 + i * 0.03, -0.8 + (1.6 * i) / 8, 0.62 + 0.1 * (i % 2), i === 4 ? 'supernova' : 'strobe', i === 4 ? 2.3 : 1.5, i === 4 ? 'gold' : 'dark');
  return S.sort((p, q) => p[0] - q[0]);
}
let show: Show | null = null;
// Your show: one cue per shell in the order, 1.2 s apart, spread left to right.
function buildOrderShow(): Cue[] {
  return order.map((id, i): Cue => {
    const type = id === 'mix' ? pick(MIX) : id, cal = 1.2;
    const x = order.length > 1 ? -0.7 + (1.4 * i) / (order.length - 1) : 0;
    return [0.6 + 1.2 * i, x + (Math.random() - 0.5) * 0.16, 0.45 + Math.random() * 0.25, type, cal, undefined as unknown as string, fromBeach(type, cal) ? 'beach' : 'barge'];
  });
}
// Cues fire about 0.6 s before they are due, so the ring buffer holds one act, not the show.
// A cue marks the burst; the shell leaves early by its climb time.
const climbLead = ([, , , type, cal, , site]: Cue) => (site === 'beach' ? 2.6 : ULTRA.has(type) || cal >= 1.95 ? 5.6 : 3.3);
function showtime() {
  if (show) return;
  // Launch times sorted; the show's clock starts after the longest climb.
  const mine = order.length > 0;
  const cues = (mine ? buildOrderShow() : buildShow()).map((c): Cue => [c[0] - climbLead(c), ...c.slice(1)] as Cue).sort((p, q) => p[0] - q[0]);
  show = { t0: simT + 5.6, cues, i: 0 };
  // The crown launches 1.6 s after the last burst, with its own climb.
  if (mine) show.crown = 0.6 + 1.2 * (order.length - 1) + 1.6 - 5.6;
  drawOrder();
  wake();
}
function showTick() {
  if (!show) return;
  let n = 0;
  while (show.i < show.cues.length && show.t0 + show.cues[show.i][0] <= simT + 0.6) {
    const [t, x, y, type, cal, style, site] = show.cues[show.i++];
    const ndc = new THREE.Vector2(x, horizonNdc + y * (0.92 - horizonNdc));
    const pos = site === 'beach' ? burstPoint(ndc, cal, undefined, beachDist()) : burstPoint(ndc, cal);
    fire(pos, Math.max(simT, show.t0 + t), type, cal, style, site);
    n++;
  }
  if (n) { commitStars(); commitSmoke(); }
  if (show.crown != null && show.t0 + show.crown <= simT + 0.6) {
    crown(0.8, Math.max(simT, show.t0 + show.crown));
    commitStars(); commitSmoke();
    show.end = show.crown; show.crown = undefined;
  }
  if (show.i >= show.cues.length && show.crown == null && simT > show.t0 + (show.end ?? show.cues[show.cues.length - 1][0]) + 1) { show = null; drawOrder(); }
}
/* ---------- end showtime ---------- */

/* ---------- finale hold ---------- */
// Holding Finale builds shells faster for six seconds; release fires a closing crown.
let finale: { t0: number; acc: number } | null = null;
const finaleLevel = () => (finale ? Math.min(1, (performance.now() - finale.t0) / 6000) : 0);
const finaleAt = (x: number, y: number) => new THREE.Vector2(x, horizonNdc + y * (0.92 - horizonNdc));
function startFinale() {
  if (show || finale) return;
  finale = { t0: performance.now(), acc: 0 };
  wake();
}
function finaleTick(dt: number) {
  if (!finale) return;
  const L = finaleLevel();
  finale.acc += (1.2 + 11 * Math.pow(L, 1.5)) * dt;
  let n = 0;
  while (finale.acc >= 1) {
    finale.acc -= 1;
    const pool = ['peony', 'chrysanthemum', 'ring', 'pistil'];
    if (L >= 0.35) pool.push('crossette', 'palm', 'willow', 'crackle');
    if (L >= 0.7) pool.push('strobe', 'crackle', 'kamuro');
    const type = pick(pool), cal = 0.85 + 0.85 * L + Math.random() * 0.2;
    const ndc = finaleAt((Math.random() - 0.5) * 1.8, 0.3 + 0.5 * Math.random());
    const style = type === 'strobe' ? 'dark' : pick(['gold', 'glitter', 'colour', 'spin', 'crackle']);
    if (fromBeach(type, cal)) fire(burstPoint(ndc, cal, undefined, beachDist()), simT, type, cal, style, 'beach');
    else fire(burstPoint(ndc, cal), simT, type, cal, style, 'barge');
    n++;
  }
  if (n) { commitStars(); commitSmoke(); }
}
// The gold crown: a fan of willows and kamuros from level L, launched at t0.
function crown(L: number, t0: number) {
  const n = Math.round(3 + 6 * L), cal = 1.5 + 0.6 * L;
  for (let i = 0; i < n; i++) {
    const ndc = finaleAt(-0.8 + (1.6 * i) / (n - 1), 0.62 + (0.18 * i) / (n - 1));
    fire(burstPoint(ndc, cal), t0 + i * 0.06, i % 2 ? 'willow' : 'kamuro', cal, 'gold', 'barge');
  }
  if (L >= 0.95) fire(burstPoint(finaleAt(0, 0.78), 2.2), t0 + 0.35, 'supernova', 2.2, 'gold', 'barge');
}
function endFinale() {
  if (!finale) return;
  const L = finaleLevel();
  finale = null;
  if (L >= 0.15) { crown(L, simT); commitStars(); commitSmoke(); }
  wake();
}
/* ---------- end finale hold ---------- */

/* ---------- city dimming ---------- */
// Live bursts push the city dark fast; it relights over about ten seconds.
function dimTick(dt: number) {
  if (place !== 'city') return;
  const goal = reduced() ? 0 : Math.min(1, lights.length / 12), up = goal > cityDim.value;
  cityDim.value += (goal - cityDim.value) * (1 - Math.exp(-dt / (up ? 1.5 : 10)));
  if (cityDim.value < 0.01 && !goal) cityDim.value = 0;
}
/* ---------- end city dimming ---------- */

/* ---------- slow TV ---------- */
// Left alone, the barges keep a calm, sparse show going.
// shared/slowtv times it: calm starts the show, the run-out ends it.
// No salutes or strobes: unasked flashes stay out of slow TV.
const SLOW_SHELLS = ['peony', 'peony', 'chrysanthemum', 'chrysanthemum', 'willow', 'palm', 'kamuro', 'ring', 'pistil', 'saturn'];
// The first input of any kind, the flash gate included, arms slow TV.
let engaged = false, slowNext = 0;
const tv = slowTV({
  toy: 'fireworks',
  armOnInput: true,
  // The stopped loop restarts for the calm show.
  onCalm: () => { if (!raf && !lost && visible && !document.hidden) raf = requestAnimationFrame(tick); },
});
const engage = () => { engaged = true; wake(); };
addEventListener('pointerdown', engage, { capture: true });
addEventListener('keydown', engage, { capture: true });
const slowOn = () => engaged && !reduced() && !show && !finale && !press && tv.state === 'calm';
function slowTick(now: number) {
  if (!slowOn()) { slowNext = 0; return; }
  if (!slowNext) slowNext = now + 1500;
  if (now < slowNext) return;
  // Most beats are one shell; some a pair; now and then a short volley.
  const r = Math.random(), n = r < 0.05 ? 3 + Math.floor(Math.random() * 3) : r < 0.22 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const ndc = new THREE.Vector2((Math.random() - 0.5) * 1.5, horizonNdc + (0.35 + Math.random() * 0.4) * (0.92 - horizonNdc));
    const cal = 1.2 + Math.random() * 0.6, type = pick(SLOW_SHELLS);
    fire(burstPoint(ndc, cal), simT + i * (0.25 + Math.random() * 0.5), type, cal, pick(['gold', 'colour', 'spin']));
  }
  commitStars(); commitSmoke();
  slowNext = now + 4000 + Math.random() * 6000;
}
/* ---------- end slow TV ---------- */
function orbList() {
  const list = live.filter(L => !L.wide).slice(0, 3).map(L => ({ pos: L.pos, size: 1.4, color: L.col, k: L.I * 0.12 * L.eye * FX.orbs }));
  for (const f of fires.slice(0, 6)) list.push({ pos: f, size: 0.1, color: FIRE, k: 0.006 });
  return list;
}

/* ---------- frame and draw ---------- */
let size = { w: 1, h: 1, dpr: 1 };
// The horizon sits low; portrait widens the lens to keep the sky tall.
function frame() {
  const portrait = size.w < size.h;
  camera.fov = portrait ? 56 : 36;
  camera.aspect = size.w / size.h;
  const hf = portrait ? Math.min(0.8, viewHf + 0.08) : viewHf;
  horizonNdc = 1 - 2 * hf;
  camRx = Math.atan((2 * hf - 1) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  camera.rotation.set(camRx, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  // Rung 1 of the ladder drops the pixel ratio; rung 2 shrinks the mirror.
  size = { w, h, dpr: pixelRatio(w, h, { maxDpr: GROW[grow].maxDpr, budget: GROW[grow].budget, low: rung >= 1 }) };
  renderer.setPixelRatio(size.dpr);
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  // The mirror runs at full size on High, 0.6 on Standard.
  const m = rung >= 2 ? 0.4 : grow < GROW.length - 1 ? 0.6 : quality() === 'high' ? 1 : 0.6;
  mirrorRT.setSize(Math.max(1, Math.round(w * size.dpr * m)), Math.max(1, Math.round(h * size.dpr * m)));
  grade.uniforms.uRes.value.set(w * size.dpr, h * size.dpr);
  starMat.uniforms.uRes.value.set(w * size.dpr, h * size.dpr);
  starMat.uniforms.uDpr.value = size.dpr;
  dotMat.uniforms.uDpr.value = size.dpr;
  frame();
  draw();
}
// A page that loads hidden may get no visibility event before input.
let visible = !document.hidden;
function draw() {
  if (!visible || lost) return;
  renderMirror();
  placeOrbs(orbPass, orbList());
  placeFlares(flarePass);
  composer.render();
}

/* Frame loop: full rate in a show, 30 fps while fires flicker, then sleep. */
// QA can shorten the sleep with ?sleep=<ms>.
const SLEEP = +(new URLSearchParams(location.search).get('sleep') as string) || 60000;
let raf = 0, lastT = 0, lastDraw = 0, lastInput = performance.now(), pace = reduced() ? 0 : 1;
const busy = () => cityDim.value > 0.01 || !!press || simT < lastDeath || simT < smokeEnd || lights.length > 0 || !!shower || !!bolt || !!show || !!finale || simT - kickAt < 0.6 || viewT < 1;
function stepView(t: number) {
  const a = viewFrom, b = VIEWS[viewTo], e = t * t * (3 - 2 * t);
  camera.position.y = a.y + (b.y - a.y) * e;
  camera.position.z = a.z + (b.z - a.z) * e;
  viewHf = a.hf + (b.hf - a.hf) * e;
  frame();
}
function tick(now: number) {
  raf = 0;
  if (lost) return;
  if (!visible || document.hidden) { lastT = 0; return; }
  // Closed-form stars allow long steps; slow frames do not slow the show.
  const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0;
  lastT = now;
  // Ambient flicker eases out over 2 s once idle, and stays off in reduced motion.
  const awake = !reduced() && now - lastInput < SLEEP;
  pace = awake ? Math.min(1, pace + dt / 2) : Math.max(0, pace - dt / 2);
  FU.uPace.value = pace;
  const lively = busy();
  try {
    simT += dt;
    if (viewT < 1) { viewT = Math.min(1, viewT + dt / 1.2); stepView(viewT); }
    U.uTime.value = simT;
    // The deck drifts on a wind of about 6 m/s.
    U.uCloudO.value.set(-5.5 * simT, 2.0 * simT);
    if (press) {
      press.charge = Math.min(1, (performance.now() - press.at) / 1500);
      press.seed = burstPoint(press.ndc, 1 + press.charge, press.seed || new THREE.Vector3());
      // Past 4 s the seed strains and trembles.
      const over = (performance.now() - press.at) / 1000 - 4;
      if (over > 0 && !reduced()) press.seed.add(v.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(Math.min(over, 2) * 3));
    }
    showerTick();
    weatherTick(now);
    showTick();
    finaleTick(dt);
    dimTick(dt);
    slowTick(now);
    chargeTick();
    kickTick();
    if (lively || now - lastDraw >= 31) {
      updateLights();
      draw();
      watch(now, lively);
      lastDraw = now;
    }
  } finally {
    soundBed(lively);
    if (visible && (lively || pace > 0 || slowOn())) raf = requestAnimationFrame(tick);
    else { lastT = 0; updateLights(); draw(); kit.rest(() => !busy() && !pending()); }
  }
}
function wake() {
  if (lost) return;
  lastInput = performance.now();
  // Only a visitor arms slow TV, never the page load.
  if (engaged) tv.touch();
  if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
}
/* Performance ladder: slow frames step quality down a rung, never back up. */
let watchFrom = 0, watchN = 0, watchSum = 0, prevDraw = 0;
function watch(now: number, lively: boolean) {
  const gap = now - prevDraw;
  prevDraw = now;
  if (gap > 200) { watchFrom = now; watchN = watchSum = 0; return; }
  if (!watchFrom) watchFrom = now;
  if (now - watchFrom < 4000) return;
  watchN++; watchSum += gap;
  if (watchN < 2 || now - watchFrom < 6000) return;
  const avg = watchSum / watchN;
  if (avg > (lively ? 1000 / 38 : 1000 / 22) && rung < 2) { rung++; resize(); }
  else if (avg < 1000 / 50 && rung === 0 && grow < GROW.length - 1) { grow++; resize(); }
  watchFrom = now - 4000; watchN = watchSum = 0;
}
whenVisible(stage, vis => {
  visible = vis;
  // A hidden tab cancels pending sounds; the show resumes silent.
  if (!vis) { cancelAnimationFrame(raf); raf = 0; lastT = 0; finale = null; stopAll(); return; }
  draw();
  wake();
});
new ResizeObserver(() => resize()).observe(stage);
onQuality(() => resize());
onReducedChange(on => { bargeHullMat.uniforms.uBob.value = on ? 0 : 1; starMat.uniforms.uSteady.value = on ? 1 : 0; SU.uDrift.value = on ? 0.5 : 1; wake(); });

/* ---------- launch feel ---------- */
// A held press hisses like a fuse; the seed light pulses at each calibre step.
// Release buzzes once; only a full charge kicks the view.
const STEPS = [0.26, 0.75, 1.5];
let camRx = 0, kickAt = -9, kickK = 0, fuse: Fuse | null = null;
const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };
function chargeStart() {
  if (!press) return;
  press.step = 0; press.pulse = -9;
  // The fuse: noise through a band that climbs as the charge builds.
  const ac = kit.live();
  if (ac && kit.out) {
    bus(ac);
    const n = ac.createBufferSource(), bp = filt(ac, 'bandpass', 900, 2.2), g = ac.createGain();
    n.buffer = kit.noise; n.loop = true; n.start();
    g.gain.setValueAtTime(0.0001, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.05, ac.currentTime + 0.12);
    n.connect(bp).connect(g).connect(kit.out);
    fuse = { n, bp, g };
  }
}
function chargeTick() {
  if (!press) return;
  const held = (performance.now() - press.at) / 1000, f = Math.min(1, held / 1.5);
  while (press.step < STEPS.length && held >= STEPS[press.step]) {
    press.step++;
    press.pulse = simT;
    buzz(10);
    const ac = kit.live();
    if (ac && kit.out) {
      const o = ac.createOscillator(), g = env(ac, ac.currentTime, 0.08, 0.002, 0.05);
      o.frequency.value = 900 + 300 * press.step;
      o.connect(g).connect(kit.out); o.start(); o.stop(ac.currentTime + 0.08);
    }
  }
  if (fuse) fuse.bp.frequency.value = 900 + 2600 * f + (held > 4 ? 1500 * Math.random() : 0);
}
// The seed's pulse: a step flares it to about three times, gone in 0.2 s.
const seedPulse = () => (press ? 1 + 2 * Math.exp(-Math.max(0, simT - press.pulse) / 0.07) : 1);
function chargeEnd(fired: boolean, cal = 1) {
  if (fuse && kit.ac) {
    const ac = kit.ac, t = ac.currentTime;
    fuse.g.gain.cancelScheduledValues(t);
    fuse.g.gain.setValueAtTime(Math.max(fuse.g.gain.value, 0.0002), t);
    fuse.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    fuse.n.stop(t + 0.1);
    fuse = null;
  }
  if (!fired) return;
  buzz(cal > 1.5 ? 28 : 16);
  if (!reduced() && cal >= 1.95) { kickAt = simT; kickK = 0.0025 * cal; }
}
// The recoil: the view dips a hair and settles in about 0.15 s.
function kickTick() {
  const a = simT - kickAt;
  camera.rotation.x = camRx - (a >= 0 && a < 0.6 ? kickK * Math.exp(-a / 0.12) * Math.cos(a * 30) : 0);
}
/* ---------- end launch feel ---------- */

/* Pointer: press grows a seed light; release launches; hold sets the calibre. */
let press: Press | null = null;
const ndcOf = (e: PointerEvent) => {
  const r = stage.getBoundingClientRect();
  return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
};
stage.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  stage.setPointerCapture(e.pointerId);
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), ndc: ndcOf(e), charge: 0, seed: null, moved: false } as Press;
  chargeStart();
  wake();
});
stage.addEventListener('pointermove', e => {
  if (!press || e.pointerId !== press.id) return;
  // After 8 px of travel the seed follows the pointer.
  if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) press.moved = true;
  if (press.moved) press.ndc = ndcOf(e);
});
stage.addEventListener('pointerup', e => {
  if (!press || e.pointerId !== press.id) return;
  const held = (performance.now() - press.at) / 1000, ndc = press.ndc;
  press = null;
  // Held past 6 s, the shell bursts too hard and throws meteors.
  if (held >= 6 && !shower) { chargeEnd(true, 2.5); overcharge(ndc); return; }
  // A tap is calibre 1; a hold reaches calibre 2 at 1.5 s.
  const cal = held < 0.26 ? 1 : 1 + Math.min(1, held / 1.5);
  chargeEnd(true, cal);
  launch(ndc, cal);
});
const cancel = (e: PointerEvent) => { if (press && e.pointerId === press.id) { press = null; chargeEnd(false); wake(); } };
stage.addEventListener('pointercancel', cancel);
stage.addEventListener('lostpointercapture', cancel);
// Space launches a shell at a random point; the arrows step the shell.
// Keys inside a control, a sheet or a field stay with it.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || (e.target as Partial<Element>).closest?.('input, textarea, select, button, a')) return;
  if (e.code === 'Space') {
    e.preventDefault();
    launch(new THREE.Vector2((rnd() - 0.5) * 1.2, horizonNdc + (0.3 + rnd() * 0.55) * (0.92 - horizonNdc)), 1 + rnd() * 0.6);
    return;
  }
  if (e.code === 'KeyV' && !e.shiftKey) {
    const ids = Object.keys(VIEWS);
    ui.setting('view')?.set(ids[(ids.indexOf(opts.view) + 1) % ids.length], true);
    return;
  }
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!d) return;
  e.preventDefault();
  const i = SHELL_LIST.findIndex(([id]) => id === opts.shell);
  if (!ui.choice) return;
  ui.choice.set(SHELL_LIST[(i + d + SHELL_LIST.length) % SHELL_LIST.length][0], true);
});

/* ---------- bar ---------- */
/* ---------- shell drawings ---------- */
// A small drawing per shell for the stepper and the grid: dots and strokes on a dark disc.
const IC = { G: 'oklch(0.86 0.15 82)', R: 'oklch(0.68 0.22 25)', P: 'oklch(0.76 0.17 350)', A: 'oklch(0.84 0.12 200)', N: 'oklch(0.82 0.18 145)',
  B: 'oklch(0.68 0.15 255)', U: 'oklch(0.66 0.19 310)', W: 'oklch(0.97 0.02 90)', O: 'oklch(0.78 0.16 55)' };
const f1 = (n: number) => +n.toFixed(1);
const dt = (x: number, y: number, r: number, c: string) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${c}"/>`;
const ln = (x1: number, y1: number, x2: number, y2: number, c: string, w = 1.2) => `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const ringD = (n: number, r: number, c: string, d = 1.3, cx = 0, cy = 0, sy = 1, rot = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, x = r * Math.cos(a), y = r * Math.sin(a) * sy;
  return dt(cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot), d, c);
}).join('');
const rays = (n: number, r0: number, r1: number, c: string, w = 1.2, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return ln(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a), cx + r1 * Math.cos(a), cy + r1 * Math.sin(a), c, w); }).join('');
const burstI = (cx: number, cy: number, r: number, c: string) => rays(8, r * 0.3, r, c, 1, cx, cy) + dt(cx, cy, 1.2, IC.W);
const DRAW: Record<string, () => string> = {
  mix: () => burstI(-6, -5, 7, IC.R) + burstI(6, -3, 6, IC.N) + burstI(0, 7, 6, IC.G),
  peony: () => ringD(14, 11, IC.R, 1.5) + ringD(8, 6, IC.R, 1.1),
  chrysanthemum: () => rays(14, 3, 13, IC.A, 1),
  willow: () => [-1, 1].flatMap(sd => [3, 7, 11].map(k => `<path d="M0 -2Q${sd * k} -14 ${sd * (k + 2)} 12" fill="none" stroke="${IC.G}" stroke-width="1.1" stroke-linecap="round"/>`)).join(''),
  palm: () => [-2, -1, 0, 1, 2].map(k => `<path d="M0 0Q${k * 5} -14 ${k * 6.5} -4" fill="none" stroke="${IC.G}" stroke-width="2" stroke-linecap="round"/>`).join('') + ln(0, 0, 0, 14, IC.O, 1.4),
  kamuro: () => [[5, 7], [8.5, 11], [12, 15]].map(([r, n]) => Array.from({ length: n }, (_, i) => { const a = Math.PI * (1.08 + 0.84 * (i / (n - 1))); return dt(r * Math.cos(a), r * Math.sin(a) + 3, 0.95, IC.G); }).join('')).join('') + [-9, -4, 4, 9].map(x => `<path d="M${x} 2q${x > 0 ? 1.5 : -1.5} 5 ${x > 0 ? 1 : -1} 10" fill="none" stroke="${IC.G}" stroke-width="0.9" stroke-dasharray="0.1 2" stroke-linecap="round"/>`).join(''),
  crossette: () => [0, 1, 2, 3].map(k => { const a = k * Math.PI / 2 + Math.PI / 4, x = 7 * Math.cos(a), y = 7 * Math.sin(a); return ln(0, 0, x, y, IC.G) + ln(x - 3, y, x + 3, y, IC.N) + ln(x, y - 3, x, y + 3, IC.N); }).join(''),
  ring: () => ringD(18, 11, IC.A, 1.4),
  saturn: () => ringD(10, 4.5, IC.O, 1.3) + ringD(20, 13, IC.U, 1.1, 0, 0, 0.32, -0.35),
  pistil: () => ringD(7, 4, IC.W, 1.4) + ringD(16, 11, IC.N, 1.4),
  strobe: () => [[-7, -6], [6, -8], [9, 3], [-2, 8], [-9, 4], [2, -1]].map(([x, y]) => ln(x - 2.5, y, x + 2.5, y, IC.W, 0.9) + ln(x, y - 2.5, x, y + 2.5, IC.W, 0.9) + dt(x, y, 1.3, IC.W)).join(''),
  crackle: () => ringD(10, 10, IC.G, 1.3) + [[-5, -4], [5, 3], [-3, 6], [6, -6], [0, 0]].map(([x, y]) => ln(x - 1.6, y - 1.6, x + 1.6, y + 1.6, IC.W, 0.8) + ln(x - 1.6, y + 1.6, x + 1.6, y - 1.6, IC.W, 0.8)).join(''),
  fish: () => [0, 1, 2, 3, 4, 5].map(k => { const a = k * Math.PI / 3; const x = 11 * Math.cos(a), y = 11 * Math.sin(a), nx = -Math.sin(a) * 2, ny = Math.cos(a) * 2; return `<path d="M${f1(x * 0.3)} ${f1(y * 0.3)}Q${f1(x * 0.5 + nx)} ${f1(y * 0.5 + ny)} ${f1(x * 0.65)} ${f1(y * 0.65)}T${f1(x)} ${f1(y)}" fill="none" stroke="${IC.A}" stroke-width="1.2" stroke-linecap="round"/>`; }).join(''),
  heart: () => Array.from({ length: 22 }, (_, i) => { const t = (i / 22) * Math.PI * 2; return dt(11 * Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.72 - 1, 1.3, IC.P); }).join(''),
  galaxy: () => Array.from({ length: 36 }, (_, i) => { const arm = i % 3, r = (Math.floor(i / 3) + 1) * 1.1, a = arm * 2.094 + r * 0.28; return dt(r * Math.cos(a), r * Math.sin(a) * 0.8, r < 4 ? 1.2 : 0.95, r < 4 ? IC.W : IC.A); }).join(''),
  cascade: () => ringD(8, 4, IC.R, 1.1) + ringD(13, 8, IC.N, 1.1) + ringD(18, 12, IC.B, 1.1),
  barrage: () => [-10, -5, 0, 5, 10].map((x, i) => ln(x * 0.3, 14, x, -2 - (i % 2) * 4, 'oklch(0.7 0.06 80)', 0.7) + burstI(x, -2 - (i % 2) * 4, 3.4, [IC.R, IC.G, IC.A, IC.P, IC.N][i])).join(''),
  supernova: () => rays(16, 2, 14, IC.W, 1.1) + ringD(8, 14, IC.P, 1.3) + ringD(8, 9, IC.A, 1.1) + dt(0, 0, 2.6, IC.W),
  smiley: () => ringD(18, 12, IC.G, 1.2) + dt(-4, -3, 1.6, IC.A) + dt(4, -3, 1.6, IC.A) + Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (0.15 + 0.7 * i / 6); return dt(7 * Math.cos(a), 1 + 6 * Math.sin(a) - 1, 1.1, IC.P); }).join(''),
  rainbow: () => [IC.R, IC.O, IC.G, IC.N, IC.B, IC.U].map((c, k) => `<path d="M${-13 + k * 1.6} 6A${13 - k * 1.6} ${13 - k * 1.6} 0 0 1 ${13 - k * 1.6} 6" fill="none" stroke="${c}" stroke-width="1.4"/>`).join(''),
  butterfly: () => [-1, 1].map(sd => `<ellipse cx="${sd * 6}" cy="-3.5" rx="6" ry="5" transform="rotate(${sd * 25} ${sd * 6} -3.5)" fill="none" stroke="${IC.P}" stroke-width="1.4" stroke-dasharray="0.1 2.4" stroke-linecap="round"/><ellipse cx="${sd * 4.5}" cy="6" rx="3.6" ry="3.2" fill="none" stroke="${IC.U}" stroke-width="1.4" stroke-dasharray="0.1 2.3" stroke-linecap="round"/>` + ln(sd * 0.8, -9, sd * 3.5, -13, IC.G, 0.9)).join('') + ln(0, -8, 0, 9, IC.G, 1.3),
  star: () => { const V = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 5.2 : 13; return [r * Math.cos(a), r * Math.sin(a)]; }); return `<path d="M${V.map(p => p.map(f1).join(' ')).join('L')}Z" fill="none" stroke="${IC.W}" stroke-width="1.5" stroke-dasharray="0.1 2.4" stroke-linecap="round" stroke-linejoin="round"/>` + dt(0, 0, 1.6, IC.W); },
  cube: () => { const a = [[-7, -4], [5, -8], [10, -1], [-2, 3]], b = a.map(([x, y]) => [x, y + 11]); const e = (p: number[], q: number[]) => ln(p[0], p[1], q[0], q[1], IC.W, 1.1); return [0, 1, 2, 3].map(i => e(a[i], a[(i + 1) % 4]) + e(b[i], b[(i + 1) % 4]) + e(a[i], b[i])).join(''); },
  jelly: () => `<path d="M-11 0A11 10 0 0 1 11 0" fill="none" stroke="${IC.A}" stroke-width="1.5" stroke-dasharray="0.1 2.3" stroke-linecap="round"/>` + [-8, -4, 0, 4, 8].map(x => `<path d="M${x} 1q2 3 0 6t0 6" fill="none" stroke="${IC.P}" stroke-width="1.1" stroke-linecap="round"/>`).join(''),
  swarm: () => [[-8, -6], [6, -8], [10, 2], [-3, 9], [-10, 5], [2, -1], [7, 9], [-5, 0]].map(([x, y], i) => dt(x, y, 1.4, IC.G) + `<path d="M${x} ${y}q${i % 2 ? 2 : -2} 2 0 4" fill="none" stroke="${IC.O}" stroke-width="0.8"/>`).join(''),
};
// The disc behind each drawing is the night sky.
const shellIcon = (id: string) => `<svg viewBox="-17 -17 34 34" aria-hidden="true"><circle r="16.5" fill="oklch(0.14 0.03 275)" stroke="oklch(1 0 0 / 0.08)"/>${(DRAW[id] || DRAW.mix)()}</svg>`;
/* ---------- end shell drawings ---------- */

/* ---------- bar ---------- */
const setShell = (id: string) => { opts.shell = id; save('shell', id); };
// A place change fades to black, swaps the land in the dark, then fades back.
const veil = document.createElement('div');
veil.style.cssText = 'position: absolute; inset: 0; z-index: 5; background: #000; opacity: 0; pointer-events: none; transition: opacity 450ms ease;';
stage.append(veil);
let switching = false, switchNext = '';
function swapPlace(v: string) {
  places[place].group.visible = false;
  place = v;
  if (!places[v]) { places[v] = buildPlace(v); scene.add(places[v].group); }
  places[v].group.visible = true;
  applyPlace(v);
  // The crowd stands on the new shore.
  const P = crowdGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < CROWD_N; i++) { const q = crowdSpot(v); P.setXYZ(i, q.x, q.y, q.z); }
  P.needsUpdate = true;
  flashAt.array.fill(-1e4); flashAt.needsUpdate = true;
  cityDim.value = 0;
  wake(); draw();
}
function switchPlace(v: string) {
  if (place === 'island' || v === 'island' || !SCENES.includes(v)) return;
  if (switching) { switchNext = v; return; }
  if (v === place) return;
  save('scene', v);
  // A reload then matches the saved choice, not the old link.
  const u = new URL(location.href);
  if (u.searchParams.has('scene')) { u.searchParams.delete('scene'); history.replaceState(null, '', u.href); }
  if (reduced()) { swapPlace(v); return; }
  switching = true;
  veil.style.opacity = '1'; wake();
  setTimeout(() => {
    swapPlace(v);
    requestAnimationFrame(() => {
      veil.style.opacity = '0';
      switching = false;
      const next = switchNext;
      switchNext = '';
      if (next && next !== place) switchPlace(next);
    });
  }, 470);
}

/* ---------- your show ---------- */
let order: string[] = String(saved('order') || '').split(',').filter(id => SHELL_LIST.some(([v]) => v === id)).slice(0, 12);
const orderEl = document.createElement('div');
orderEl.id = 'order'; orderEl.hidden = true;
const orderStyle = document.createElement('style');
orderStyle.textContent = `#order { position: fixed; left: 50%; transform: translateX(-50%); bottom: 64px; z-index: 5; display: flex; align-items: center; gap: 4px; padding: 4px; background: rgba(10,10,14,0.55); border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; backdrop-filter: blur(6px); }
#order[hidden] { display: none; }
#order button { width: 28px; height: 28px; padding: 0; border: 0; border-radius: 6px; background: none; color: rgba(255,255,255,0.7); cursor: pointer; font: 16px/1 sans-serif; }
#order button:hover, #order button:focus-visible { background: rgba(255,255,255,0.14); }
#order svg { width: 100%; height: 100%; display: block; }`;
document.head.append(orderStyle);
document.body.append(orderEl);
function drawOrder() {
  // The strip hides while a show plays.
  orderEl.hidden = order.length === 0 || !!show;
  orderEl.replaceChildren(...order.map((id, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.innerHTML = shellIcon(id);
    b.setAttribute('aria-label', SHELL_LIST.find(([v]) => v === id)![1]);
    b.addEventListener('click', () => setOrder(order.filter((_, k) => k !== i)));
    return b;
  }), Object.assign(document.createElement('button'), { type: 'button', textContent: '\u00d7', ariaLabel: 'Clear your show', onclick: () => setOrder([]) }));
}
function setOrder(next: string[]) { order = next.slice(0, 12); save('order', order.join(',')); drawOrder(); }
// Shift is read at pointerdown, just before the tile's click picks.
let shiftDown = false;
document.addEventListener('pointerdown', e => { shiftDown = e.shiftKey; }, true);
const tileAt = (e: Event) => (e.target as Element | null)?.closest<HTMLElement>('.sgt-tile[data-value]') ?? null;
let hold: { x: number; y: number; id: string; timer: number } | null = null;
const holdEnd = () => { if (hold) clearTimeout(hold.timer); hold = null; };
document.addEventListener('pointerdown', e => {
  holdEnd();
  const tile = e.pointerType === 'touch' ? tileAt(e) : null;
  if (tile) hold = { x: e.clientX, y: e.clientY, id: tile.dataset.value!, timer: window.setTimeout(() => { if (hold) setOrder([...order, hold.id]); hold = null; }, 500) };
});
document.addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) >= 8) holdEnd(); });
document.addEventListener('pointerup', holdEnd);
document.addEventListener('pointercancel', holdEnd);
/* ---------- end your show ---------- */
const setDist = (v: number) => { opts.dist = v; save('dist', v); placeBarges(); draw(); };
const setSmoke = (v: string) => { opts.smoke = v; save('smoke', v); SU.uSmokeK.value = v === 'thick' ? 1.15 : 0.75; };
const setView = (v: string) => {
  opts.view = v; save('view', v);
  // A switch mid-ease starts from where the camera is now.
  viewFrom = { ...VIEWS[viewTo], y: camera.position.y, z: camera.position.z, hf: viewHf }; viewTo = v;
  viewT = reduced() ? 1 : 0;
  if (viewT === 1) { stepView(1); draw(); }
  wake();
};
const setBill = (v: string) => { save('bill', v); billEl.hidden = v !== 'on'; shown = spent; billEl.textContent = money(spent); };
const setWater = (v: string) => { water.material.uniforms.uRipple.value = v === 'ripple' ? 2 : 1; draw(); };
// Look keys a shared devrows module drives, by the module's root.
// A scale converts the module's unit to the toy's.
interface FxBase { mod: 'flare' | 'glow' | 'grade' | 'clouds' | 'sky'; map: Record<string, string>; range?: Record<string, [number, number, number]>; scale?: Record<string, number> }
interface FxMod extends FxBase { vals: Record<string, number> }
const FX_MODS: FxMod[] = ([
  { mod: 'flare', map: { streak: 'flare', len: 'flareLength', thin: 'flareThin', warmth: 'flareWarmth', ghost: 'ghosts', spread: 'ghostSpread' },
    range: { streak: [0, 3, 0.01], len: [0.02, 1.5, 0.01], thin: [20, 600, 1], ghost: [0, 3, 0.01] } },
  { mod: 'glow', map: { threshold: 'bloomThreshold', strength: 'bloom' }, range: { threshold: [0, 4, 0.01], strength: [0, 3, 0.01] } },
  { mod: 'grade', map: { vig: 'vignette', grain: 'grain' }, range: { grain: [0, 0.12, 0.001] } },
  { mod: 'clouds', map: { base: 'cloudBase' }, range: { base: [120, 600, 5] } },
  { mod: 'sky', map: { hazeD: 'haze' }, scale: { hazeD: 0.001 }, range: { hazeD: [0, 0.002, 0.00001] } },
] as FxBase[]).map(m => ({ ...m, vals: {} }));
const FX_MAPPED = new Set(FX_MODS.flatMap(m => Object.values(m.map)));
const FX_GROUP: Record<string, string> = { 'Flare streak': 'Flare fade', 'Flare ghosts': 'Flare fade' };
const fxTouch = (k: string) => { applyFX(); if (k === 'bloomScale') resize(); updateLights(); draw(); };
const fxModRows = FX_MODS.flatMap(m => {
  for (const [k, f] of Object.entries(m.map)) m.vals[k] = FX[f] * (m.scale?.[k] ?? 1);
  return moduleRows(m.mod, m.vals, (k, v) => { FX[m.map[k]] = v / (m.scale?.[k] ?? 1); fxTouch(m.map[k]); }, { only: Object.keys(m.map), range: m.range });
}) as SettingRow[];
const fxToyRows: SettingRow[] = FX_ROWS.flatMap(([name, rows]) => rows.filter(r => !FX_MAPPED.has(r[0])).map(([k, label, def, min, max, step]): SettingRow => (
  { type: 'slider', id: `fx.${k}`, group: FX_GROUP[name] ?? name, label, min, max, step, value: def, persist: true, onInput: v => { FX[k] = v; fxTouch(k); } })));
const devTakes = Object.keys(SFX_GAIN).map((n): SettingRow => ({ type: 'button', id: `take.${n}`, group: 'Sounds', label: n, text: 'Play', onClick: () => {
  // A take plays dry, straight to the output.
  const ac = kit.wake();
  if (ac && kit.out) { bus(ac); if (has(n)) smp(ac, n, ac.currentTime + 0.02, kit.out, 0.6); }
} }));
const fxChanged = () => Object.fromEntries(Object.entries(FX).filter(([k, v]) => v !== FX_DEF[k]));
const devActs: SettingRow[] = [
  { type: 'button', id: 'devFire', group: 'Actions', label: 'Shell', text: 'Fire', onClick: () => launch(new THREE.Vector2((rnd() - 0.5) * 1.2, horizonNdc + (0.3 + rnd() * 0.55) * (0.92 - horizonNdc)), 1 + rnd() * 0.6) },
  { type: 'button', id: 'devTear', group: 'Actions', label: 'Meteors', text: 'Fire', onClick: () => { if (!shower) overcharge(new THREE.Vector2((rnd() - 0.5) * 0.6, horizonNdc + 0.6 * (0.92 - horizonNdc))); } },
  { type: 'button', id: 'devBolt', group: 'Actions', label: 'Bolt', text: 'Strike', onClick: () => { strike(); wake(); } },
  { type: 'button', id: 'devCopy', group: 'Actions', label: 'Values', text: 'Copy', onClick: () => navigator.clipboard?.writeText(JSON.stringify(fxChanged(), null, 2)) },
  { type: 'button', id: 'devReset', group: 'Actions', label: 'Look', text: 'Reset', onClick: () => {
    for (const [k] of Object.entries(FX_DEF)) ui.setting(`fx.${k}`)?.set(FX_DEF[k], true);
    for (const m of FX_MODS) for (const [k, f] of Object.entries(m.map)) ui.setting(`${m.mod}.${k}`)?.set(FX_DEF[f] * (m.scale?.[k] ?? 1), true);
    Object.assign(FX, FX_DEF); applyFX(); resize(); updateLights(); draw();
  } },
];
const ui = initPage({ id: 'fireworks', bar: {
  choice: { label: 'Shell', display: 'tray', ribbon: true, value: opts.shell,
    options: SHELL_LIST.map(([value, label]) => ({ value, label, icon: shellIcon(value), preview: shellIcon(value), size: 0.68 })),
    onPick: v => { setShell(v); if (shiftDown) { shiftDown = false; setOrder([...order, v]); } stage.focus({ preventScroll: true }); } },
  slider: { label: 'Distance', min: 0, max: 1, step: 0.01, value: opts.dist, onInput: setDist },
  actions: [{ verb: 'showtime', label: 'Showtime', key: 'S', onPress: () => showtime() },
    { verb: 'finale', label: 'Finale', key: 'F', hold: true, onDown: startFinale, onUp: endFinale }],
  settings: [
    ...(place === 'island' ? [] : [{ type: 'choice' as const, id: 'scene', label: 'Place', value: place, options: [{ value: 'bay', label: 'The bay' }, { value: 'city', label: 'The city' }], onPick: switchPlace }]),
    { type: 'choice', id: 'view', label: 'View', value: opts.view, options: Object.entries(VIEWS).map(([value, v]) => ({ value, label: v.label })), onPick: setView },
    { type: 'choice', id: 'weather', label: 'Sky', value: opts.sky, options: [{ value: 'drift', label: 'Changing' }, { value: 'clear', label: 'Clear' }, { value: 'cloud', label: 'Cloud' }], onPick: v => { setSky(v); save('weather', v); updateLights(); draw(); } },
    { type: 'choice', id: 'smoke', label: 'Smoke', value: opts.smoke, options: [{ value: 'thin', label: 'Thin' }, { value: 'thick', label: 'Thick' }], onPick: setSmoke },
    { type: 'choice', id: 'water', label: 'Water', value: 'calm', options: [{ value: 'calm', label: 'Calm' }, { value: 'ripple', label: 'Ripple' }], onPick: setWater },
    { type: 'choice', id: 'bill', label: 'Bill', value: saved('bill') === 'on' ? 'on' : 'off', options: [{ value: 'off', label: 'Off' }, { value: 'on', label: 'On' }], onPick: setBill },
  ],
  dev: [...devActs, ...fxToyRows, ...fxModRows, ...tv.devRows(), ...devTakes],
  quality: true,
  keys: [['click', 'launch a shell'], ['hold', 'launch a bigger shell'], ['space', 'launch a random shell'], ['← →', 'select the next shell'], ['v', 'change the view'], ['hold F', 'build a finale'], ['shift-click a shell', 'add it to your show']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Launch a shell'], ['hold', 'Launch a bigger shell'], ['drag', 'Move the launch point'],
    ['space', 'Launch a random shell'], ['← →', 'Select the next shell'], ['S', 'Start Showtime'], ['V', 'Change the view'],
    ['hold F', 'Build a finale; let go for the closing crown'],
    ['shift-click a shell', 'Add it to your show; Showtime plays it'], ['long press a shell', 'Add it to your show']],
} });
// The bill sits 12 px under the top bar parts.
const placeBill = () => { billEl.style.top = `${ui.cover().top + 12}px`; };
placeBill();
ui.onCover(placeBill);
const placeOrder = () => { orderEl.style.bottom = `${ui.cover().bottom + 10}px`; };
placeOrder();
ui.onCover(placeOrder);
drawOrder();
placeBarges();
SU.uSmokeK.value = opts.smoke === 'thick' ? 1.15 : 0.75;
/* ---------- weather ---------- */
// On Drift the sky starts clear and turns cloudy now and then, at random.
// A change takes two and a half to four minutes and eases in and out.
// Weights for the cloudy states: broken, cloudy, overcast.
const WX_CLOUDY = [[0.35, 0.5], [0.8, 0.35], [1, 0.15]];
const pickCloudy = (not = -1) => {
  const pool = WX_CLOUDY.filter(([w]) => w !== not), sum = pool.reduce((s, [, p]) => s + p, 0);
  let r = Math.random() * sum;
  for (const [w, p] of pool) if ((r -= p) <= 0) return w;
  return pool[0][0];
};
// Clear holds two to seven minutes; cloud holds one to three and a half.
const holdFor = (w: number) => (w > 0.01 ? 60 + Math.random() * 150 : 120 + Math.random() * 300) * 1000;
const wx = { w: 0, from: 0, to: 0, p: 0, dur: 0, next: performance.now() + holdFor(0), last: 0 };
// Cover from the weather: 0 is clear, 0.8 is the tuned deck, 1 is overcast.
function applyCover() {
  const w = opts.sky === 'clear' ? 0 : opts.sky === 'cloud' ? 0.8 : wx.w;
  U.uCloud.value.z = 0.36 + ((FX.cloudCover - 0.36) * w) / 0.8;
  // The first wisps fade in, so the deck never pops on or off.
  const t = Math.min(1, w / 0.2);
  U.uCloud.value.w = t * t * (3 - 2 * t);
  cloud.visible = w > 0.002;
  if (place === 'island') U.uMoon.value.w = 1 - 0.97 * U.uCloud.value.w;
  snowAmt.value = Math.min(1, Math.max(0, (w - 0.2) / 0.5));
}
/* Heat lightning: silent flickers deep in far cloud, only under a thick deck. */
const BOLT_COL = linFit(0.9, 0.06, 285);
let bolt: Bolt | null = null, boltNext = 0;
// A flash is two to five pulses: each strikes fast and decays in 60 ms.
function strike() {
  const C = U.uCloud.value, p = new THREE.Vector3();
  // Try a few far spots; the flash needs cloud to live in.
  for (let k = 0; k < 10; k++) {
    const a = (Math.random() - 0.5) * 1.3, d = 4500 + Math.random() * 4500;
    p.set(camera.position.x + Math.sin(a) * d, C.x + 40 + Math.random() * C.y * 0.6, camera.position.z - Math.cos(a) * d);
    if (cloudD(p.x, p.z) > 0.45) break;
    if (k === 9) return;
  }
  const n = 2 + Math.floor(Math.random() * 4), pulses: [number, number][] = [];
  let t = 0;
  for (let i = 0; i < n; i++) { pulses.push([t, (i ? 0.4 + Math.random() * 0.6 : 1) * (0.7 + Math.random() * 0.3)]); t += 0.06 + Math.random() * 0.18; }
  bolt = { pos: p, t0: simT, pulses, end: t + 0.4 };
}
function boltI() {
  if (!bolt) return 0;
  const a = simT - bolt.t0;
  if (a > bolt.end) { bolt = null; return 0; }
  let I = 0;
  for (const [t, amp] of bolt.pulses) if (a >= t) I += amp * Math.min(1, (a - t) / 0.012) * Math.exp(-(a - t) / 0.06);
  return I * 14 * FX.bolt;
}
function weatherTick(now: number) {
  const dt = wx.last ? Math.min(1, (now - wx.last) / 1000) : 0;
  wx.last = now;
  // Lightning needs a heavy deck: cover past 0.5, cloudy or overcast.
  const C = U.uCloud.value;
  if (place !== 'island' && C.w > 0.5 && C.z > 0.5 && FX.boltRate > 0 && !reduced()) {
    if (!boltNext) boltNext = now + 8000 + Math.random() * 15000;
    if (now > boltNext && !bolt) {
      strike();
      // Heavier cloud flashes more often: every 8 to 30 s when overcast.
      const heavy = Math.min(1, (C.z - 0.5) / 0.06);
      boltNext = now + ((8 + Math.random() * 22) * 1000) / (FX.boltRate * (0.5 + 0.5 * heavy));
    }
  } else boltNext = 0;
  if (opts.sky !== 'drift') return;
  if (wx.dur) {
    // A change under way eases along a smoothstep.
    wx.p = Math.min(1, wx.p + dt / wx.dur);
    wx.w = wx.from + (wx.to - wx.from) * wx.p * wx.p * (3 - 2 * wx.p);
    applyCover();
    if (wx.p >= 1) { wx.dur = 0; wx.next = now + holdFor(wx.to); }
  } else if (now > wx.next) {
    // Cloud mostly clears; now and then it thickens or thins instead.
    wx.from = wx.w;
    wx.to = wx.w < 0.01 ? pickCloudy() : Math.random() < 0.75 ? 0 : pickCloudy(wx.w);
    wx.p = 0; wx.dur = 150 + Math.random() * 90;
  }
}
const setSky = (v: string) => { opts.sky = v; applyCover(); };
billEl.hidden = saved('bill') !== 'on';
setSky(opts.sky);
/* ---------- end weather ---------- */

/* ---------- ready ---------- */
// The intro holds until shaders compile and the first frame draws.
resize();
renderer.compileAsync(scene, camera).then(() => {
  draw();
  canvas.classList.add('on');
  mark('first-frame');
  wake();
}, () => { canvas.classList.add('on'); mark('first-frame'); });

/* ---------- dev look ---------- */
// The Dev sheet (?dev) edits the look; saved rows load here.
const COOL = U.uCool.value.clone();
function applyFX() {
  bloomPass.strength = FX.bloom; bloomPass.radius = FX.bloomRadius; bloomPass.threshold = FX.bloomThreshold;
  flarePass.uniforms.uSt.value.set(FX.flare, FX.flareLength, FX.flareThin, FX.flareWarmth);
  flarePass.uniforms.uGh.value.set(FX.ghosts, FX.ghostSpread);
  U.uCloud.value.x = FX.cloudBase; U.uCloud.value.y = FX.cloudDepth;
  applyCover();
  CU.uGlow.value = FX.cloudGlow;
  U.uCool.value.copy(COOL).multiplyScalar(FX.ambient);
  U.uHaze.value = FX.haze * 0.001;
  grade.uniforms.uVig.value = FX.vignette;
  grade.uniforms.uGrain.value = FX.grain;
  grade.uniforms.uTint.value.set(...POST.tint.map(v => v * FX.lift));
}
applyFX();
// Saved rows restore into the look values.
for (const [k] of Object.entries(FX_DEF)) { const h = ui.setting(`fx.${k}`); if (h) FX[k] = Number(h.value); }
for (const m of FX_MODS) { readRows(ui, m.mod, m.vals); for (const [k, f] of Object.entries(m.map)) FX[f] = m.vals[k] / (m.scale?.[k] ?? 1); }
applyFX();
/* ---------- end dev look ---------- */
