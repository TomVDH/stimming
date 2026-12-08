import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import '../../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehShader } from 'three/addons/shaders/BokehShader2.js';
import { createNoise2D } from 'simplex-noise';
import { gsap } from 'gsap';
import { FLARE } from '../../shared/flare.js';
import { makeRocket, makeFlame } from '../../shared/rocket.js';
import { initPage, whenVisible, pixelRatio, onQuality, linFit, reduced, onReducedChange, quality, audioKit, stage as mark, pageReady, sound } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';

type Vec2 = [number, number];
type Vec3 = [number, number, number];
type Channel = [number, number, number, number, number];
type Wall = [(x: number) => number, number, number, number, number];
type RocketKind = 'small' | 'medium' | 'heavy';
type Uniforms = Record<string, THREE.IUniform>;
type Rocket = ReturnType<typeof makeRocket>;
interface Flight {
  kind: RocketKind; k: (typeof KINDS)[RocketKind]; D: number; x: number; z: number;
  start: number; t: number; flash: number; engine: number; U: number[]; steam: number; sparkT: number;
  seps: boolean; shake: number; roarOn: boolean; stage: number; done: boolean;
  tl: gsap.core.Timeline; lastSim?: number;
}
interface OrbSpec { pos: THREE.Vector3; color: Vec3; size: number; k: number; streak?: Vec2 }
interface Bed { x: number; z: number; side: number; d: number; lifted: boolean }
interface Bird {
  p: THREE.Vector3; v: THREE.Vector3; bed: number; up: boolean; t: number; ph: number; a: number;
  wait: number; turn: number; goalX: number; near: boolean; side: number; armed?: number;
}
type Fluid = ReturnType<typeof makeFluid>;
interface FluidParams { mode: number; push: number; rate: number; src: Vec2; srcR: number; wind: number; alt: number; diss: number }
interface Pending { end: number; nodes: (AudioNode & { stop?: () => void })[] }
interface Thrust { buf: AudioBuffer; a: number; z: number }
interface Press { id: number; x: number; y: number; yaw: number; pitch: number; at: number; drag: boolean }
interface GradeOptions { tint: Vec3; vig: number; vigIn: number; grain: number }
declare global {
  interface Window {
    __qa: {
      dawn(v: number): void; simT(): number; draws(): number;
      light(): { amb: number[]; glow: number[] }; birds(): number[][];
      flightT(): number | null; jump(t: number): void;
    };
  }
}
mark('libs');

/* ---------- settings ---------- */
const store = {
  get(k: string): string | null { try { return localStorage.getItem(`stimming.launch.${k}`); } catch { return null; } },
  set(k: string, v: unknown): void { try { localStorage.setItem(`stimming.launch.${k}`, String(v)); } catch { /* storage off */ } },
};
// Distance to the pad in metres; the roar delay follows it.
const DIST = { near: 1200, mid: 2000, far: 3400 };
// The pad stands at the far distance; the roar takes ten seconds to arrive.
const PAD = DIST.far;
const opts: { kind: RocketKind; dawn: number } = {
  kind: ['small', 'medium', 'heavy'].includes(store.get('kind') as string) ? store.get('kind') as RocketKind : 'medium',
  dawn: Number.isFinite(+(store.get('dawn') as string)) && store.get('dawn') !== null ? Math.min(1, Math.max(0, +(store.get('dawn') as string))) : 0.4,
};

/* ---------- bar ---------- */
const act = { launch() {} };
const ui = initPage({ id: 'launch', bar: {
  choice: {
    label: 'Rocket', value: opts.kind,
    options: [{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'heavy', label: 'Heavy' }],
    onPick: v => { opts.kind = v as RocketKind; store.set('kind', v); },
  },
  // Dawn moves the sun from 9 to 1 degrees under the horizon.
  slider: { label: 'Dawn', min: 0, max: 1, step: 0.005, value: opts.dawn, onInput: v => { opts.dawn = v; store.set('dawn', v); setDawn(); } },
  actions: [{ verb: 'launch', label: 'Launch', onPress: () => act.launch() }],
  settings: [
    { type: 'toggle', id: 'letterbox', group: 'Frame', label: 'Letterbox', value: false, persist: true, onToggle: on => setBox(on) },
    // Bokeh on three.js's BokehShader2: a round or a five-blade disc.
    { type: 'choice', id: 'shape', group: 'Lens', label: 'Bokeh', value: 'round', persist: true,
      options: [{ value: 'round', label: 'Round' }, { value: 'pentagon', label: 'Pentagon' }],
      onPick: () => setLens() },
    // Fine control for the near reeds: blur size, focus (far left is auto), highlight discs.
    { type: 'slider', id: 'aperture', group: 'Lens', label: 'Aperture', min: 0, max: 3, step: 0.05, value: 1, persist: true, onInput: () => draw() },
    { type: 'slider', id: 'focus', group: 'Lens', label: 'Focus', min: 0, max: 1, step: 0.01, value: 0, persist: true, onInput: () => wake() },
    { type: 'slider', id: 'glow', group: 'Lens', label: 'Highlights', min: 0, max: 2, step: 0.05, value: 1, persist: true, onInput: () => draw() },
  ],
  quality: true,
  keys: [['click', 'launch the rocket'], ['click', 'switch the zoom on and off'], ['drag', 'look around']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Launch the rocket'], ['click', 'Switch the zoom on and off'], ['drag', 'Look around'],
    ['space', 'Launch the rocket'], ['space', 'Switch the zoom on and off']],
} });

const stage = document.getElementById('stage')!;
mark('build');
let markReady!: () => void;
const sceneReady = new Promise<void>(r => { markReady = () => { mark('first-frame'); r(); }; });
const introDone = playIntro({ ready: pageReady() });

// Seeded random keeps the marsh the same on every load.
let seed = 5511;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

let renderer!: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false; ui.hideControls(); markReady();
  throw err;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const canvas = renderer.domElement;
stage.prepend(canvas);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 80000);
// The eye stands on a low dike above the reeds.
const EYE = 5.5;
camera.position.set(0, EYE, 0);
camera.rotation.order = 'YXZ';
// Layer 1 holds what the water mirrors.
const MIRROR = 1;
// The performance ladder's rung; slow frames raise it, never lower it.
let rung = 0;

/* ---------- uniforms ---------- */
const U = {
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(0, -0.1, -1) },
  uDawn: { value: 0.5 },
  uAmb: { value: new THREE.Vector3() },
  uGlowC: { value: new THREE.Vector3() },
  uHaze: { value: 0.0005 },
  uHazeH: { value: 22 },
  uSway: { value: 1 },
  uShore: { value: -2000 },
  // The flame: world position and strength; its colour.
  uFlame: { value: new THREE.Vector4(0, 0, -2000, 0) },
  uFlameC: { value: new THREE.Vector3(1, 0.5, 0.18) },
  // The Earth's shadow line in km of real altitude.
  uShadowH: { value: 35 },
  // The sound front: pad x, pad z, radius, strength.
  uFront: { value: new THREE.Vector4(0, 0, 0, 0) },
  // Thick air round a low flame glows; thin air high up does not.
  uAir: { value: 1 },
  // Night: 0 at 9° of depression, 1 at 18°; the flame carries the light.
  uNight: { value: 0 },
  // Wisps: a random offset per load, and how much sky they cover.
  uWisp: { value: new THREE.Vector3(Math.random() * 200, Math.random() * 200, 0.3 + Math.random() * 0.7) },
};

/* ---------- dawn: sky, sun and the Earth's shadow line ---------- */
// The sun sits ahead and to the left; the climb bends right, into dark sky.
const SUN_AZ = new THREE.Vector2(-0.4, -0.92).normalize();
// Sky colours, shared by the GPU sky and the CPU ambient.
const SKY: Record<'zen' | 'low' | 'rose' | 'amber' | 'ember' | 'belt', Vec3> = {
  zen: [0.018, 0.04, 0.13], low: [0.05, 0.055, 0.085], rose: [0.24, 0.075, 0.09],
  amber: [1.5, 0.34, 0.03], ember: [0.9, 0.16, 0.02], belt: [0.18, 0.08, 0.12],
};
const v3 = (a: Vec3): string => `vec3(${a.map(x => x.toFixed(4)).join(', ')})`;
// Air above this height (km) is sunlit with the sun δ degrees down.
const R_EARTH = 6371;
function shadowH(deg: number): number { return R_EARTH * (1 / Math.cos(THREE.MathUtils.degToRad(deg)) - 1); }
let depression = 6;
// Brightness of the whole sky, 0 at δ = 9 and 1 at δ = 1.
const skyB = (t: number): number => 0.06 + 0.94 * t * t;
function dawn(deg: number): number {
  depression = deg;
  const t = THREE.MathUtils.clamp((9 - deg) / 8, 0, 1);
  // Past 9° the dawn is gone: the sky and the ambient fall toward night.
  const n = THREE.MathUtils.clamp((deg - 9) / 9, 0, 1);
  const r = THREE.MathUtils.degToRad(deg);
  U.uSun.value.set(SUN_AZ.x * Math.cos(r), -Math.sin(r), SUN_AZ.y * Math.cos(r));
  U.uDawn.value = t;
  U.uNight.value = n;
  // Ambient: the zenith and the low band; glow: the sun-side horizon.
  const B = skyB(t) * (1 - 0.8 * n);
  U.uAmb.value.set(...SKY.zen.map((z, i) => B * (z * (0.6 + 0.6 * t) + SKY.low[i] * 0.45)) as Vec3);
  const glow = SKY.amber.map((a, i) => a + (SKY.ember[i] - a) * (1 - t));
  U.uGlowC.value.set(...glow.map(g => B * g * 0.35 * (1 - 0.7 * n)) as Vec3);
  // The eye opens up in the dark; the grade still keeps it a dawn.
  renderer.toneMappingExposure = 2.1 - 1.25 * t + 0.3 * n;
  U.uShadowH.value = shadowH(deg);
  return U.uShadowH.value;
}
// The slider runs from full night (18° down) to the last of the dawn (1°).
const dawnDeg = (v: number): number => 1 + 17 * Math.pow(1 - v, 1.3);
const setDawn = () => { dawn(dawnDeg(opts.dawn)); draw(); };

/* ---------- K2: noise ---------- */
// Lifted from Fireworks, which lifted it from Night viaduct's Port.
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
// The night sky becomes a dawn sky here: a sun below the horizon.
// Kept from Fireworks: k2stars. New: the glow, the rose band and the Earth's shadow.
const K2_SKY = /* glsl */`
uniform vec3 uSun;
uniform float uDawn;
uniform vec4 uFlame;
uniform vec3 uFlameC;
uniform float uAir;
uniform float uNight;
uniform vec3 uWisp;
// Wisps: thin streaks of high cloud on a sheet 7 km up.
// Unlit they are grey shapes; near dawn their undersides catch the glow.
vec3 wisps(vec3 dir, vec3 col, float t, float cs) {
  if (dir.y < 0.015 || uWisp.z < 0.01) return col;
  vec2 p = dir.xz / dir.y * 7.0;
  float n = k2noise(vec2(p.x * 0.045, p.y * 0.3) + uWisp.xy) * 0.6 + k2noise(vec2(p.x * 0.16, p.y * 1.3) + uWisp.yx) * 0.4;
  float d = smoothstep(0.78 - 0.08 * uWisp.z, 0.95, n) * smoothstep(0.015, 0.07, dir.y) * (1.0 - smoothstep(0.25, 0.45, dir.y));
  if (d < 0.002) return col;
  vec3 glowC = mix(vec3(0.55, 0.3, 0.32), vec3(1.0, 0.55, 0.35), pow(max(cs, 0.0), 3.0));
  vec3 cloud = mix(col * 0.85 + vec3(0.002, 0.002, 0.004), glowC * (0.05 + 0.5 * t * t), smoothstep(0.2, 0.9, t) * (0.35 + 0.65 * max(cs, 0.0)));
  return mix(col, cloud, d * 0.5);
}
// Air round the flame glows; a view ray collects it.
vec3 flameGlow(vec3 dir) {
  if (uFlame.w < 0.001) return vec3(0.0);
  vec3 v = uFlame.xyz - cameraPosition;
  float c = dot(dir, normalize(v)) - 1.0;
  float low = exp(-max(dir.y, 0.0) * 9.0);
  return uFlameC * uFlame.w * uAir * (1.0 + 0.4 * uNight) * (0.06 * exp(c * 900.0) + 0.02 * exp(c * 60.0) + 0.012 * exp(c * 6.0) * low);
}
float k2stars(vec3 dir) {
  vec2 q = vec2(atan(dir.x, -dir.z) * 260.0, dir.y * 260.0);
  vec2 i = floor(q), f = fract(q) - 0.5;
  float h = k2hash(i);
  // About one cell in two hundred holds a star.
  float on = step(0.995, h);
  vec2 o = vec2(k2hash(i + 7.1), k2hash(i + 3.3)) - 0.5;
  return on * exp(-dot(f - o * 0.6, f - o * 0.6) * 60.0) * (0.02 + 0.05 * k2hash(i + 1.7));
}
vec3 k2sky(vec3 dir) {
  float t = uDawn, up = max(dir.y, 0.0);
  vec2 sh = normalize(uSun.xz), dh = normalize(dir.xz + vec2(1e-5));
  float cs = dot(dh, sh);
  // A broad lobe toward the sun, and a tight one round its azimuth.
  float near = pow(cs * 0.5 + 0.5, 4.0), tight = pow(max(cs, 0.0), 8.0);
  vec3 col = ${v3(SKY.zen)} * (0.6 + 0.6 * t);
  col += ${v3(SKY.low)} * exp(-up * 5.0);
  col += ${v3(SKY.rose)} * near * exp(-up * 6.0) * (0.4 + 0.6 * t);
  // The dark sky keeps a thin ember line; a bright one a wide amber glow.
  vec3 glow = mix(${v3(SKY.ember)}, ${v3(SKY.amber)}, t);
  col += glow * (0.3 * near + 0.9 * tight) * exp(-up * (30.0 - 16.0 * t));
  // Opposite the sun: the Earth's shadow, with the pink belt above it.
  float anti = pow(max(-cs, 0.0), 2.0);
  col *= 1.0 - 0.35 * anti * exp(-up * 12.0) * t;
  col += ${v3(SKY.belt)} * anti * exp(-pow((up - 0.12) / 0.07, 2.0)) * t;
  col *= 0.06 + 0.94 * t * t;
  // Night: the ember line goes out, the sky falls to near black, the stars come up.
  col *= 1.0 - 0.8 * uNight;
  float dark = (1.0 - t) * (1.0 - t) * (1.0 + 2.0 * uNight);
  col += vec3(0.85, 0.9, 1.0) * k2stars(dir) * smoothstep(0.03, 0.25, dir.y) * dark * 1.5;
  return wisps(dir, col, t, cs) + flameGlow(dir);
}`;
/* ---------- end K2 ---------- */

/* ---------- K2: haze ---------- */
// Height haze along the view ray; its colour is the low sky ahead.
// Fireworks' burst glow is cut here.
const K2_HAZE = /* glsl */`
uniform float uHaze;
uniform float uHazeH;
float k2hazeAmount(vec3 P) {
  vec3 v = P - cameraPosition;
  float dist = length(v);
  float k = 1.0 / uHazeH;
  float h0 = max(cameraPosition.y, 0.0), h1 = max(P.y, 0.0), dh = h1 - h0;
  // Exponential height fog integrated along the ray.
  float avg = abs(dh) < 0.01 ? exp(-h0 * k) : (exp(-h0 * k) - exp(-h1 * k)) / (dh * k);
  return 1.0 - exp(-dist * uHaze * max(avg, 0.0));
}
vec3 k2hazeColor(vec3 dir) { return k2sky(normalize(vec3(dir.x, 0.015, dir.z))) * 0.9; }
vec3 k2haze(vec3 c, vec3 P) {
  return mix(c, k2hazeColor(normalize(P - cameraPosition)), k2hazeAmount(P));
}`;
/* ---------- end K2 ---------- */

/* ---------- marsh map: the pool and the channels ---------- */
// The same water map runs on the CPU (placement) and the GPU (shading).
// Each channel: centre z, amplitude, frequency, phase, half width.
const CH: Channel[] = [[-125, 8, 0.011, 0.5, 8], [-300, 14, 0.006, 2.1, 14], [-480, 18, 0.004, 1.2, 16], [-720, 24, 0.0032, 4.0, 26], [-1100, 30, 0.0025, 2.6, 34]];
const POOL: [number, number, number, number] = [4, -38, 34, 20];
const chZ = (c: Channel, x: number): number => c[0] + c[1] * Math.sin(x * c[2] + c[3]) + 0.4 * c[1] * Math.sin(x * c[2] * 2.3 + c[3] * 1.7);
const chW = (c: Channel, x: number): number => c[4] * (1 + 0.3 * Math.sin(x * c[2] * 3 + c[3]));
const poolR = (th: number): number => 1 + 0.16 * Math.sin(3 * th + 1) + 0.09 * Math.sin(5 * th + 2);
// Signed distance to open water in metres; below zero is water.
function wet(x: number, z: number): number {
  const dx = (x - POOL[0]) / POOL[2], dz = (z - POOL[1]) / POOL[3];
  let d = (Math.hypot(dx, dz) - poolR(Math.atan2(dz, dx))) * POOL[3];
  for (const c of CH) d = Math.min(d, Math.abs(z - chZ(c, x)) - chW(c, x));
  return d;
}
const f4 = (x: number): string => x.toFixed(4);
const MAP_GLSL = /* glsl */`
uniform float uShore;
float wet(vec2 p) {
  vec2 q = (p - vec2(${POOL[0]}.0, ${POOL[1]}.0)) / vec2(${POOL[2]}.0, ${POOL[3]}.0);
  float th = atan(q.y, q.x);
  float d = (length(q) - (1.0 + 0.16 * sin(3.0 * th + 1.0) + 0.09 * sin(5.0 * th + 2.0))) * ${POOL[3]}.0;
  ${CH.map(c => `d = min(d, abs(p.y - (${f4(c[0])} + ${f4(c[1])} * sin(p.x * ${f4(c[2])} + ${f4(c[3])}) + ${f4(0.4 * c[1])} * sin(p.x * ${f4(c[2] * 2.3)} + ${f4(c[3] * 1.7)}))) - ${f4(c[4])} * (1.0 + 0.3 * sin(p.x * ${f4(c[2] * 3)} + ${f4(c[3])})));`).join('\n  ')}
  return d;
}`;
/* ---------- end marsh map ---------- */
const HEAD = `${K2_NOISE}\n${K2_SKY}\n${K2_HAZE}\n${MAP_GLSL}`;

/* ---------- sky dome ---------- */
const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 48, 24), new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false,
  vertexShader: /* glsl */`varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; ${HEAD} void main() { gl_FragColor = vec4(k2sky(normalize(vP - cameraPosition)), 1.0); }`,
}));
sky.renderOrder = -1;
scene.add(sky);

/* ---------- ground: water, mud and the far flats ---------- */
// Mirror: a camera under y = 0 sees only the MIRROR layer.
const mirrorCam = new THREE.PerspectiveCamera();
mirrorCam.layers.set(MIRROR);
const mirrorRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
const texM = new THREE.Matrix4();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200000, 120000).rotateX(-Math.PI / 2).translate(0, 0, -59000), new THREE.ShaderMaterial({
  uniforms: { ...U, tMirror: { value: mirrorRT.texture }, uTexM: { value: texM } },
  vertexShader: /* glsl */`uniform mat4 uTexM; varying vec3 vP; varying vec4 vM;
  void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; vM = uTexM * vec4(vP, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`uniform sampler2D tMirror; uniform float uTime; uniform vec3 uAmb, uGlowC; varying vec3 vP; varying vec4 vM; ${HEAD}
  void main() {
    vec3 v = normalize(vP - cameraPosition);
    vec2 p = vP.xz;
    float dist = length(p - cameraPosition.xz);
    // Past the last channel the reeds stop: flats of mud and shallow pools.
    float flats = smoothstep(-790.0, -840.0, p.y);
    float pools = smoothstep(0.48, 0.56, k2fbm(p * vec2(0.004, 0.012) + 3.1));
    // A lagoon lies in front of the far shore.
    float lagoon = smoothstep(uShore + 140.0, uShore + 110.0, p.y) * step(uShore, p.y);
    float d = wet(p);
    float aa = max(fwidth(d), 0.05);
    float water = max(1.0 - smoothstep(-aa, aa, d), flats * max(pools, lagoon));
    if (p.y < uShore) water = 0.0;
    // Still water: a faint breath of ripple only.
    float n = k2noise(p * vec2(0.08, 0.25) + uTime * vec2(0.02, 0.05)) - 0.5;
    vec3 nrm = normalize(vec3(n * 0.006, 1.0, n * 0.004));
    vec3 r = reflect(v, nrm);
    float fres = 0.02 + 0.98 * pow(1.0 - max(dot(-v, nrm), 0.0), 5.0);
    // Nine taps smear each light into a streak, longer where the view grazes.
    vec2 uv = vM.xy / vM.w + vec2(n * 0.002, n * 0.004);
    float len = 0.0008 + 0.004 * smoothstep(60.0, 1500.0, dist);
    vec4 m = vec4(0.0);
    float ws = 0.0;
    for (int i = -4; i <= 4; i++) {
      float fi = float(i), w = exp(-fi * fi / 8.0);
      m += texture2D(tMirror, uv + vec2(0.0, fi * len)) * w;
      ws += w;
    }
    m /= ws;
    vec3 wcol = vec3(0.003, 0.004, 0.005) * uAmb * 10.0 + (k2sky(r) * (1.0 - m.a) + m.rgb) * fres;
    // Mud and reed litter: dark, with a little sky on the wet bits.
    float grain = k2noise(p * 0.6) * 0.5 + k2noise(p * 3.1) * 0.5;
    vec3 mud = uAmb * (0.12 + 0.08 * grain) + uGlowC * 0.02 * flats;
    vec3 c = mix(mud, wcol, water);
    gl_FragColor = vec4(k2haze(c, vP), 1.0);
  }`,
}));
scene.add(ground);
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

/* ---------- reed shading ---------- */
// Dark stems take the sky's ambient and glow at the edges toward the sun.
const REED_GLSL = /* glsl */`
uniform vec3 uAmb, uGlowC;
uniform float uSway;
uniform vec4 uFront;
// The sound front pushes reeds away from the pad as it passes.
vec2 frontPush(vec2 p) {
  if (uFront.w < 0.001) return vec2(0.0);
  vec2 d = p - uFront.xy;
  float L = length(d), e = L - uFront.z;
  return d / max(L, 1.0) * exp(-e * e / 1800.0) * uFront.w;
}
// Wind: one mean direction; lulls and gusts carried along it at 4 m/s.
const vec2 WIND = vec2(0.94, 0.34);
vec2 rot2(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
// Gust strength at a point, 0.3 in a lull to 1.0 in a gust.
float gustAt(vec2 p, float t) {
  vec2 q = p - WIND * t * 4.0;
  float slow = k2noise(q * 0.012 + vec2(t * 0.03, 0.0));
  float front = k2noise(q * 0.06 + vec2(0.0, t * 0.05));
  return (0.3 + 0.7 * smoothstep(0.2, 0.8, slow)) * (0.55 + 0.45 * front);
}
// The wind as a sideways push, for the reed banks.
vec2 gust(vec2 p, float t) {
  return (WIND * (gustAt(p, t) - 0.5) * 0.8 + vec2(-WIND.y, WIND.x) * sin(t * 0.9 + p.x * 0.05) * 0.12) * uSway;
}
vec3 reedLight(vec3 P, float head, float tone, float edge) {
  vec3 V = normalize(P - cameraPosition);
  float toward = pow(max(dot(normalize(V.xz), normalize(uSun.xz)), 0.0), 3.0);
  // Stems and leaves stay near-black; plumes are pale straw.
  vec3 alb = mix(mix(vec3(0.09, 0.075, 0.055), vec3(0.14, 0.11, 0.075), tone), vec3(0.32, 0.26, 0.19), head);
  vec3 c = alb * uAmb * 1.3;
  // Backlight: thin edges and plume hairs glow toward the dawn.
  c += uGlowC * toward * (0.003 + head * (0.01 + 0.05 * edge * edge));
  // The flame rims the stems and plumes that stand against it.
  vec3 F = normalize(uFlame.xyz - P);
  float face = pow(max(dot(V, F), 0.0), 5.0);
  // At night the flame is the only key: it rims the reeds three times as hard.
  c += uFlameC * uFlame.w * (0.0003 + face * (0.0015 + head * (0.003 + 0.012 * edge * edge)) * (1.0 + 1.5 * uNight)) * (0.3 + 0.7 * uAir);
  return k2haze(c, P);
}`;
/* ---------- end reed shading ---------- */

/* ---------- reeds: instanced stalks with plumes and leaves ---------- */
// One instance is a stalk, three leaves and a plume, each a camera-facing ribbon.
// aG: x = t along the piece, y = side, z = piece (0 stalk, 1 to 3 leaves, 4 plume).
// The light form, for far beds, keeps only the stalk and the plume.
function reedGeometry(lite = false) {
  const g: number[] = [], idx: number[] = [];
  const piece = (k: number, n: number): void => {
    const base = g.length / 3;
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) g.push(i / n, s, k);
    for (let i = 0; i < n; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  };
  // Near reeds: 24 segments a reed; far reeds: 10.
  if (lite) { piece(0, 4); piece(4, 6); } else { piece(0, 6); piece(1, 4); piece(2, 4); piece(3, 4); piece(4, 6); }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('aG', new THREE.Float32BufferAttribute(g, 3));
  geo.setIndex(idx);
  return geo;
}
const REED_MAX = 12000;
const reedGeo = reedGeometry();
// aI: x, z, height, heading; aJ: lean, phase, tone, plume size.
const aI = new THREE.InstancedBufferAttribute(new Float32Array(REED_MAX * 4), 4);
const aJ = new THREE.InstancedBufferAttribute(new Float32Array(REED_MAX * 4), 4);
reedGeo.setAttribute('aI', aI);
reedGeo.setAttribute('aJ', aJ);
const reeds = new THREE.Mesh(reedGeo, new THREE.ShaderMaterial({
  // Alpha to coverage softens the plume hairs on the multisampled target.
  uniforms: U, side: THREE.DoubleSide, alphaToCoverage: true,
  vertexShader: /* glsl */`
  attribute vec3 aG; attribute vec4 aI, aJ;
  uniform float uTime;
  varying vec3 vP; varying float vHead, vTone, vSide, vT, vSeed;
  ${HEAD}
  ${REED_GLSL}
  // The reed: a tapered stalk, three leaves at nodes, a panicle that hangs downwind.
  const float STALK_W0 = 0.008, STALK_W1 = 0.003;
  const float LEAF_W = 0.013;
  // The panicle: 0.08 to 0.14 of the stalk, held 12 degrees off the stalk's top, the tip drooping.
  const float PLUME_LEN = 0.11, PLUME_DROOP = 0.22;
  // A point at height u on a stalk whose tangent turns by th * u * u: a length-keeping bend.
  vec3 stalkAt(float u, float th, vec3 root, vec3 dir, float H) {
    float x = th * u * u * u / 3.0, y = u - th * th * u * u * u * u * u / 10.0;
    return root + dir * (x * H) + vec3(0.0, y * H, 0.0);
  }
  vec3 stalkTan(float u, float th, vec3 dir) {
    float a = th * u * u;
    return normalize(dir * sin(a) + vec3(0.0, cos(a), 0.0));
  }
  void main() {
    float t = aG.x, H = aI.z, piece = aG.z;
    vec3 root = vec3(aI.x, 0.0, aI.y);
    // Each stalk bends a little off the mean wind.
    vec2 hd = rot2(WIND, (fract(aJ.y * 1.73) - 0.5) * 0.9);
    vec3 hd3 = vec3(hd.x, 0.0, hd.y), cr3 = vec3(-hd.y, 0.0, hd.x);
    // The local gust sets the bend and the sway; a tall stalk swings slower.
    float g = gustAt(root.xz, uTime) * uSway;
    float om = 4.5 / sqrt(max(H, 0.5)), ph = aJ.y * 6.2832;
    float amp = 0.03 + 0.09 * g;
    float sway = sin(uTime * om + ph) * amp;
    float sway2 = sin(uTime * om * 0.7 + ph * 1.3) * (0.015 + 0.03 * g);
    // The sound front bends the whole stalk away from the pad.
    vec2 fp = frontPush(root.xz);
    float th = min(aJ.x + 0.035 * H * g + sway + length(fp) * 0.3, 0.45);
    vec3 bend = normalize(hd3 + vec3(fp.x, 0.0, fp.y) * 0.6 + 1e-4);
    vec3 c, tan_;
    float w;
    vHead = 0.0;
    if (piece < 0.5) {
      c = stalkAt(t, th, root, bend, H) + cr3 * sway2 * H * t * t;
      tan_ = stalkTan(t, th, bend);
      w = mix(STALK_W0, STALK_W1, t);
    } else if (piece > 3.5) {
      // The panicle hangs from the top, nods behind the stalk, and droops toward its tip.
      vec3 top = stalkAt(1.0, th, root, bend, H) + cr3 * sway2 * H;
      float lag = sin(uTime * om + ph - 0.5) * amp * 1.3 - sway;
      float Lp = H * PLUME_LEN * aJ.w * 0.1;
      float da = th + lag + PLUME_DROOP;
      vec3 pd = normalize(bend * sin(da) + vec3(0.0, cos(da), 0.0));
      c = top + pd * t * Lp + bend * t * t * Lp * 0.3 - vec3(0.0, t * t * Lp * 0.25, 0.0);
      tan_ = normalize(pd + bend * 0.6 * t - vec3(0.0, 0.5 * t, 0.0));
      w = Lp * 0.17 * sin(3.1416 * pow(t, 0.7)) + 0.003;
      vHead = 1.0;
    } else {
      // Leaves alternate sides at three nodes; each rises, arcs over, and flutters in a gust.
      float k = piece - 1.0;
      float node = k < 0.5 ? 0.3 : k < 1.5 ? 0.5 : 0.7;
      float L = (0.36 - 0.05 * k) * H;
      float sd = k < 0.5 || k > 1.5 ? 1.0 : -1.0;
      vec3 base = stalkAt(node, th, root, bend, H) + cr3 * sway2 * H * node * node;
      vec2 own = vec2(cos(aI.w + k * 2.1), sin(aI.w + k * 2.1));
      vec2 ld2 = normalize(mix(own, hd, 0.5 + 0.3 * g) + vec2(-hd.y, hd.x) * sd * 0.35);
      vec3 ld = vec3(ld2.x, 0.0, ld2.y);
      float fl = sin(uTime * (5.0 + 3.0 * fract(aJ.y * 7.1)) + t * 6.0 + ph) * 0.02 * (0.3 + g) * t;
      c = base + ld * (t * L * 0.75) + vec3(0.0, t * L * 0.5 - t * t * L * 0.7, 0.0) + cr3 * fl * L;
      tan_ = normalize(ld * 0.75 + vec3(0.0, 0.5 - 1.4 * t, 0.0));
      w = LEAF_W * sin(3.1416 * pow(min(t * 1.08, 1.0), 0.8)) + 0.0006;
    }
    // The ribbon turns to face the eye round its own axis.
    vec3 V = normalize(cameraPosition - c);
    vec3 side3 = normalize(cross(normalize(tan_), V));
    // Thin ribbons never fall under half a pixel; far ones widen.
    float px = length(cameraPosition - c) * 0.0012;
    vec3 P = c + side3 * aG.y * max(w, px);
    vP = P; vTone = aJ.z; vSide = aG.y; vT = t; vSeed = aJ.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
  }`,
  fragmentShader: /* glsl */`
  varying vec3 vP; varying float vHead, vTone, vSide, vT, vSeed;
  ${HEAD}
  ${REED_GLSL}
  void main() {
    float a = 1.0, e = abs(vSide);
    if (vHead > 0.5) {
      // Plume hairs: streaks along its length, soft and loose at the edge.
      float hair = k2noise(vec2(vT * 9.0 + vSeed * 13.0, vSide * 7.0)) * 0.6 + k2noise(vec2(vT * 3.0, vSide * 19.0 + vSeed)) * 0.4;
      a = (1.0 - smoothstep(0.25, 1.0, e + (hair - 0.5) * 0.9)) * smoothstep(0.0, 0.06, vT);
      if (a < 0.06) discard;
    }
    gl_FragColor = vec4(reedLight(vP, vHead, vTone, e), a);
  }`,
}));
reeds.frustumCulled = false;
reeds.layers.enable(MIRROR);
scene.add(reeds);
// Far beds: many more stalks at a third of the vertices each.
const FAR_MAX = 18000;
const farGeo = reedGeometry(true);
const aIF = new THREE.InstancedBufferAttribute(new Float32Array(FAR_MAX * 4), 4);
const aJF = new THREE.InstancedBufferAttribute(new Float32Array(FAR_MAX * 4), 4);
farGeo.setAttribute('aI', aIF);
farGeo.setAttribute('aJ', aJF);
const reedsFar = new THREE.Mesh(farGeo, reeds.material);
reedsFar.frustumCulled = false;
reedsFar.layers.enable(MIRROR);
scene.add(reedsFar);
// Place the stalks in clumps on dry ground; most sit near the eye.
const noise = createNoise2D(rnd);
U.uSway.value = reduced() ? 0 : 1;
function plantReeds(count: number): void {
  // A fixed seed plants the same marsh after every resize.
  seed = 5511;
  // The gap in the reeds lines up with the pad: x over depth, as seen from the eye.
  const gapDir = padX() / PAD;
  let n = 0, tries = 0;
  while (n < count && tries++ < count * 40) {
    // A square bias puts most stalks in the near fringe.
    const u = rnd();
    const z = -7 - 30 * u * u;
    const half = 1.3 * -z + 6;
    const x = (rnd() * 2 - 1) * half;
    if (wet(x, z) < 0.6 + rnd() * 1.5) continue;
    // Clumps: dense beds with thin gaps between them.
    const clump = noise(x * 0.07, z * 0.07) * 0.7 + noise(x * 0.3, z * 0.3) * 0.3;
    if (clump < -0.25 + rnd() * 0.5) continue;
    // Reeds fill the frame; only a small gap toward the pad stays open.
    // Noise along the depth makes the gap's edge wander.
    const off = Math.abs(x / -z - gapDir) + noise(z * 0.21, 3.3) * 0.035;
    const side = z > -40 ? THREE.MathUtils.smoothstep(off, 0.03, 0.16) : 1;
    if (rnd() > 0.3 + 0.7 * side) continue;
    // Hero stalks rise past the horizon; a few stray ones stand in the gap.
    // The line straight to the pad stays clear.
    const tall = z > -16 && rnd() < (side > 0.8 ? 0.1 : off > 0.04 ? 0.04 : 0);
    const H = tall ? 5.6 + rnd() * 1.2 : (1.2 + 1.1 * side) + rnd() * 1.1 + Math.max(0, clump) * 0.4;
    aI.setXYZW(n, x, z, H, rnd() * Math.PI * 2);
    aJ.setXYZW(n, 0.03 + rnd() * 0.08, rnd() * 10, rnd(), 7 + rnd() * 6);
    n++;
  }
  reedGeo.instanceCount = n;
  aI.needsUpdate = aJ.needsUpdate = true;
}
// Far beds fill the banks out to the first channel.
function plantFar(count: number): void {
  seed = 9137;
  let n = 0, tries = 0;
  while (n < count && tries++ < count * 30) {
    const z = -16 - 260 * rnd();
    const x = (rnd() * 2 - 1) * (1.3 * -z + 6);
    if (wet(x, z) < 0.4 + rnd()) continue;
    const clump = noise(x * 0.05, z * 0.05) * 0.7 + noise(x * 0.25, z * 0.25) * 0.3;
    if (clump < -0.35 + rnd() * 0.4) continue;
    aIF.setXYZW(n, x, z, 1.6 + rnd() * 1.4 + Math.max(0, clump) * 0.5, rnd() * Math.PI * 2);
    aJF.setXYZW(n, 0.03 + rnd() * 0.08, rnd() * 10, rnd(), 7 + rnd() * 6);
    n++;
  }
  farGeo.instanceCount = n;
  aIF.needsUpdate = aJF.needsUpdate = true;
}

/* ---------- reed banks: far beds as feathered ribbons ---------- */
// Beyond the pool, each channel bank is one long wall of reeds.
// Its crest is noise in metres, so it feathers like plumes.
const bankMat = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, side: THREE.DoubleSide,
  vertexShader: /* glsl */`
  attribute vec2 aB;
  uniform float uTime;
  varying vec3 vP; varying vec2 vB;
  ${HEAD}
  ${REED_GLSL}
  void main() {
    vec3 P = position;
    // The crest sways with the same gusts as the near stalks.
    P.xz += gust(P.xz, uTime) * aB.y * 0.12 + frontPush(P.xz) * aB.y * 0.8;
    vP = P; vB = aB;
    gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
  }`,
  fragmentShader: /* glsl */`
  varying vec3 vP; varying vec2 vB;
  uniform float uTime;
  ${HEAD}
  ${REED_GLSL}
  void main() {
    // vB.x runs along the bank in metres; vB.y climbs from 0 to 1.
    float s = vB.x;
    // Clumps, then single plume tips: a reed edge, never a flat ledge.
    float crest = 0.45 + 0.1 * k2noise(vec2(s * 0.05, 1.3)) + 0.3 * pow(k2noise(vec2(s * 0.9, 4.1)), 2.0) + 0.25 * pow(k2noise(vec2(s * 7.0, 9.3)), 3.0);
    // Fine plumes and gaps along the top edge.
    crest += 0.12 * (k2noise(vec2(s * 3.1, 7.7)) - 0.5) + 0.06 * (k2noise(vec2(s * 9.0 + uTime * 0.2, 2.2)) - 0.5);
    float e = vB.y - crest;
    float aa = max(fwidth(e), 0.004);
    float a = 1.0 - smoothstep(-aa, aa, e);
    if (a < 0.01) discard;
    float head = smoothstep(crest - 0.25, crest, vB.y);
    gl_FragColor = vec4(reedLight(vP, head, 0.4, 0.8), a);
  }`,
});
const banks = new THREE.Group();
scene.add(banks);
// One wall along z(x), height 3.2 m, with a step every two metres or less.
function bankWall(zOf: (x: number) => number, x0: number, x1: number, H: number, order: number): THREE.Mesh {
  const n = Math.ceil((x1 - x0) / Math.min(4, (x1 - x0) / 400));
  const pos: number[] = [], b: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, z = zOf(x);
    pos.push(x, 0, z, x, H, z);
    b.push(x, 0, x, 1);
    if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aB', new THREE.Float32BufferAttribute(b, 2));
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, bankMat);
  m.renderOrder = order;
  m.frustumCulled = false;
  m.layers.enable(MIRROR);
  return m;
}
// The far edge of the pool, or a line at 52 m where the pool is not.
function poolFar(x: number): number {
  let far: number | null = null;
  for (let z = -18; z > -75; z -= 0.5) if (wet(x, z) < 0) far = z;
  return far === null ? -52 - 4 * Math.sin(x * 0.05) : Math.min(far - 1.5, -52 - 4 * Math.sin(x * 0.05));
}
function buildBanks() {
  banks.clear();
  // Draw far walls first, so near ones blend over them.
  const walls: Wall[] = [[poolFar, -140, 140, 2.5, 52]];
  CH.forEach(c => {
    const span = -c[0] * 1.6 + 200;
    // Near bank, then far bank; each sits a metre back from the water.
    walls.push([x => chZ(c, x) + chW(c, x) + 1, -span, span, 2.3, -c[0] - c[4]]);
    walls.push([x => chZ(c, x) - chW(c, x) - 1, -span, span, 2.2, -c[0] + c[4]]);
    // A second wall inside each bed thickens the mass behind the edge.
    walls.push([x => chZ(c, x) - chW(c, x) - 18 - 8 * Math.sin(x * 0.01), -span, span, 2.4, -c[0] + c[4] + 18]);
  });
  walls.sort((a, b) => b[4] - a[4]);
  walls.forEach(([zOf, x0, x1, H], i) => banks.add(bankWall(zOf, x0, x1, H, 1 + i * 0.01)));
}

/* ---------- far shore: one dark line of land and trees ---------- */
const shoreMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: /* glsl */`varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`uniform vec3 uAmb; varying vec3 vP; ${HEAD}
  void main() { gl_FragColor = vec4(k2haze(uAmb * 0.05, vP), 1.0); }`,
});
const shore = new THREE.Group();
scene.add(shore);
function buildShore(D: number): void {
  shore.children.forEach(m => (m as THREE.Mesh).geometry.dispose());
  shore.clear();
  const pos: number[] = [], idx: number[] = [], n = 1500, X = 7000;
  let s = 9001;
  const sn = createNoise2D(() => (s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i <= n; i++) {
    const x = -X + 2 * X * i / n;
    // One clean dark line: a low bank with the faintest roll.
    const top = 1.0 + Math.max(0, sn(x * 0.004, 2.5)) * 0.8;
    const z = -D - 30 * sn(x * 0.0008, 4.4);
    pos.push(x, 0, z, x, top, z, x, 0.6, z - 2500);
    if (i < n) {
      const a = i * 3;
      idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, shoreMat);
  m.frustumCulled = false;
  m.layers.enable(MIRROR);
  shore.add(m);
  U.uShore.value = -D;
}

/* ---------- mesas: a giant, quiet landscape far behind the shore ---------- */
// Three ranges of flat-topped mesas at 7, 16 and 35 km, in real metres.
// Air fades each range toward the sky; the highest tops catch first light.
const mesaMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: /* glsl */`varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`uniform vec3 uAmb, uGlowC; uniform float uShadowH; varying vec3 vP; ${HEAD}
  void main() {
    vec3 v = vP - cameraPosition;
    float dist = length(v.xz);
    vec3 dir = normalize(v);
    // Faces toward the dawn take a little of its glow.
    float side = 0.5 + 0.5 * dot(normalize(v.xz), normalize(uSun.xz));
    vec3 rock = uAmb * (0.08 + 0.06 * side) + uGlowC * 0.012 * side;
    // Alpenglow: tops above the Earth's shadow line glow pink.
    float lit = smoothstep(uShadowH * 1000.0 - 80.0, uShadowH * 1000.0 + 40.0, vP.y);
    rock += vec3(1.0, 0.45, 0.35) * uGlowC * 1.4 * lit;
    // Aerial perspective: far ranges melt into the low sky; low parts more.
    float air = (1.0 - exp(-dist / 11000.0)) * (1.0 - 0.15 * smoothstep(0.0, 1400.0, vP.y));
    vec3 skyC = k2sky(normalize(vec3(dir.x, max(dir.y, 0.004), dir.z)));
    gl_FragColor = vec4(mix(rock, skyC * 0.97, air), 1.0);
  }`,
});
const mesas = new THREE.Group();
scene.add(mesas);
function buildMesas() {
  let ms = 777;
  const mr = () => (ms = (ms * 16807) % 2147483647) / 2147483647;
  const sn = createNoise2D(mr);
  // Distance, count, lowest and highest top, in metres.
  for (const [dist, count, h0, h1] of [[9000, 6, 60, 220], [20000, 12, 200, 600], [45000, 16, 500, 1400]]) {
    const span = dist * 2.2, list: { c: number; w: number; h: number; bench: boolean }[] = [];
    for (let i = 0; i < count; i++) {
      // Wide mesas, narrow buttes, and some with a lower bench.
      const butte = mr() < 0.3;
      list.push({ c: (mr() * 2 - 1) * span * 0.8, w: dist * (butte ? 0.006 + 0.012 * mr() : 0.025 + 0.09 * mr()), h: h0 + (h1 - h0) * mr(), bench: !butte && mr() < 0.45 });
    }
    const n = 1400, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const x = -span + 2 * span * i / n;
      // Low rolling ground ties the mesas together.
      let y = h0 * 0.12 * (0.6 + 0.4 * sn(x / dist * 3, dist));
      for (const m of list) {
        const d = Math.abs(x - m.c), w = m.w, h = m.h;
        // A worn cap rock: a near-flat top with a ragged edge.
        let yy = h * (1 - 0.05 * Math.abs(sn(x / w * 3, m.c)) - 0.02 * Math.abs(sn(x / w * 11, m.c + 3)));
        if (d > w) {
          // The cliff drops to a bench or to the talus; the talus flares out.
          const bw = m.bench ? w * 0.4 : w * 0.05, bh = m.bench ? 0.55 : 0.6;
          const talus = Math.max(0, 1 - (d - w - bw) / (w * 0.75 + 0.2 * h * 4));
          yy = d < w + bw ? h * bh * (1 - 0.04 * Math.abs(sn(x / w * 7, m.c))) : h * bh * Math.pow(talus, 1.3);
        }
        y = Math.max(y, yy);
      }
      const z = -dist - (x * x) / (2 * dist) * 0.25;
      pos.push(x, -40, z, x, y, z);
      if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mesaMat);
    m.frustumCulled = false;
    m.renderOrder = -0.5;
    m.layers.enable(MIRROR);
    mesas.add(m);
  }
}
buildMesas();


/* ---------- launch installation: a faint gantry beside the pad ---------- */
// One quad on the far shore; the shader draws a lattice tower and a low block.
// Haze takes most of it, so it is a hint on the horizon, not a landmark.
const gantry = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false,
  vertexShader: /* glsl */`varying vec2 vQ; varying vec3 vP; void main() { vQ = position.xy + vec2(0.5, 0.0); vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`uniform vec3 uAmb; varying vec2 vQ; varying vec3 vP; ${HEAD}
  void main() {
    vec2 q = vQ;
    float px = max(fwidth(q.x), 0.004), py = max(fwidth(q.y), 0.004);
    // One slim rod, a little wider at the foot, with a small head.
    float rod = step(abs(q.x - 0.6), 0.03 + px) * step(q.y, 0.94);
    float head = step(abs(q.x - 0.6), 0.07 + px) * step(0.88, q.y) * step(q.y, 0.96);
    float foot = step(abs(q.x - 0.6), 0.09) * step(q.y, 0.06);
    float a = min(1.0, rod + head + foot);
    if (a < 0.05) discard;
    vec3 c = uAmb * 0.04;
    gl_FragColor = vec4(k2haze(c, vP) * a, a);
  }`,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
}));
gantry.frustumCulled = false;
gantry.renderOrder = 0.6;
gantry.layers.enable(MIRROR);
scene.add(gantry);
// The quad is 30 m wide and 45 m tall; the rod stands just right of the pad.
function placeGantry(x: number): void {
  gantry.position.set(x + 10, 0, -PAD - 8);
  gantry.scale.set(30, 45, 1);
}

/* ---------- mist: low sheets over the far flats ---------- */
const mistMat = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: /* glsl */`attribute float aH; varying vec3 vP; varying float vK;
  void main() { vP = position + vec3(0.0, aH, 0.0); vK = aH; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`uniform float uTime; uniform vec3 uAmb, uGlowC; varying vec3 vP; varying float vK; ${HEAD}
  void main() {
    vec3 v = vP - cameraPosition;
    float dist = length(v.xz);
    vec2 q = vP.xz * vec2(0.0025, 0.009) + vec2(uTime * 0.004, 0.0) + vK * 1.7;
    float d = smoothstep(0.38, 0.7, k2fbm(q)) * smoothstep(150.0, 400.0, dist) * (1.0 - smoothstep(uShore - 600.0, uShore - 1800.0, vP.z));
    // A sheet seen edge-on holds more mist.
    float a = d * (1.0 - exp(-0.03 / max(abs(normalize(v).y), 0.002))) * 0.8;
    if (a < 0.003) discard;
    vec3 V = normalize(v);
    vec3 col = k2hazeColor(V) * 1.1 + uAmb * 0.2;
    // Mist near the pad lights orange on the flame side.
    vec3 fd = uFlame.xyz - vP;
    col += uFlameC * uFlame.w * 0.25 * (1.0 + uNight) / (1.0 + dot(fd, fd) / 360000.0);
    gl_FragColor = vec4(col * a, a);
  }`,
});
const mistGeo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(14000, 6000).rotateX(-Math.PI / 2).translate(0, 0, -3100) as unknown as THREE.InstancedBufferGeometry);
mistGeo.setAttribute('aH', new THREE.InstancedBufferAttribute(new Float32Array([7, 3.5, 1.2]), 1));
mistGeo.instanceCount = 3;
const mist = new THREE.Mesh(mistGeo, mistMat);
mist.frustumCulled = false;
mist.renderOrder = 5;
scene.add(mist);

/* ---------- K6: burst particles ---------- */
// Lifted from Fireworks; the launch's sparks and boosters use it.
// The cloud deck veil is cut: this sky has no deck.
const CAP = 8000;
const G = new THREE.Vector3(0, -9.8, 0);
const RAMPS = [
  linFit(0.82, 0.16, 80), // sodium gold
  linFit(0.97, 0.02, 90), // magnesium white
  linFit(0.74, 0.18, 55), // calcium orange
];
const EMBER = linFit(0.5, 0.17, 35);
const starGeo = new THREE.InstancedBufferGeometry();
// Three columns, tail (0), middle (1) and head (2), so a trail can bend.
// y runs across the streak.
starGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0, 2, -1, 0, 2, 1, 0], 3));
starGeo.setIndex([0, 2, 3, 0, 3, 1, 2, 4, 5, 2, 5, 3]);
const slot = (name: string): THREE.InstancedBufferAttribute => {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
  a.setUsage(THREE.DynamicDrawUsage);
  starGeo.setAttribute(name, a);
  return a;
};
const aA = slot('aA'), aBs = slot('aB'), aC = slot('aC'), aD = slot('aD');
starGeo.instanceCount = 0;
const starMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: U.uTime, uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: 1 }, uSteady: { value: reduced() ? 1 : 0 },
    uG: { value: G }, uRamp: { value: RAMPS.map(c => new THREE.Vector3(...c)) }, uEmber: { value: new THREE.Vector3(...EMBER) },
  },
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`
  attribute vec4 aA, aB, aC, aD;
  uniform float uTime, uDpr, uSteady;
  uniform vec2 uRes;
  uniform vec3 uG, uRamp[${RAMPS.length}], uEmber;
  varying vec3 vCol, vColT, vLWH;
  varying float vS, vY, vSpark, vSeed;
  // Linear drag, a = G - k v, in closed form: no stored state.
  vec3 starPos(vec3 p0, vec3 v0, float k, float t) {
    vec3 vt = uG / k;
    return p0 + vt * t + (v0 - vt) * (1.0 - exp(-k * t)) / k;
  }
  float hash11(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
  vec3 path(float t) { return starPos(aA.xyz, aB.xyz, aB.w, t); }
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
    // aD: x kind (1 strobe, 2 flicker), y seed, z second colour + 1, w gain.
    vec3 chem = uRamp[int(aC.x + 0.5)];
    if (aD.z > 0.5) chem = mix(chem, uRamp[int(aD.z - 0.5)], smoothstep(0.4, 0.55, f));
    float b = 1.0 - smoothstep(0.75, 1.0, f);
    // White-hot first, then the chemical colour, then an ember red.
    vec3 col3 = mix(vec3(1.0, 0.95, 0.85) * 1.6, chem, smoothstep(0.02, 0.12, f));
    col3 = mix(col3, uEmber * 0.5, smoothstep(0.6, 1.0, f));
    if (abs(aD.x - 1.0) < 0.5) b *= mix(step(0.45, hash11(aD.y + floor(age * 12.0))), 0.7, uSteady);
    if (abs(aD.x - 2.0) < 0.5) b *= 0.85 + 0.15 * hash11(aD.y + floor(age * 30.0));
    vCol = col3 * 4.0 * aD.w * b;
    // The tail is spent fuel: cooler and redder than the head.
    vColT = mix(vCol, uEmber * 4.0 * aD.w * b * 0.5, 0.55);
    vSpark = abs(aD.x - 2.0) < 0.5 ? 0.8 : 0.25;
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
stars.layers.enable(MIRROR);
scene.add(stars);
let head = 0, dirtyFrom = -1, dirtyN = 0, lastDeath = 0;
// Write one star into the next slot; the oldest slot gives way.
function writeStar(p0: THREE.Vector3, t0: number, v0: THREE.Vector3, k: number, ramp: number, life: number, trail: number, size: number, kind = 0, gain = 1, ramp2 = -1): void {
  const i = head;
  head = (head + 1) % CAP;
  if (dirtyFrom < 0) dirtyFrom = i;
  dirtyN = Math.min(CAP, dirtyN + 1);
  aA.setXYZW(i, p0.x, p0.y, p0.z, t0);
  aBs.setXYZW(i, v0.x, v0.y, v0.z, k);
  aC.setXYZW(i, ramp, life, trail, size);
  aD.setXYZW(i, kind, rnd() * 100, ramp2 + 1, gain);
  starGeo.instanceCount = Math.max(starGeo.instanceCount, i + 1);
  lastDeath = Math.max(lastDeath, t0 + life);
}
// Upload only the slots a launch wrote; a wrap gives two ranges.
function commitStars() {
  if (dirtyFrom < 0) return;
  const a = dirtyFrom, n = dirtyN, run = Math.min(n, CAP - a);
  for (const at of [aA, aBs, aC, aD]) {
    at.addUpdateRange(a * 4, run * 4);
    if (n > run) at.addUpdateRange(0, (n - run) * 4);
    at.needsUpdate = true;
  }
  dirtyFrom = -1; dirtyN = 0;
}
/* ---------- end K6 ---------- */

/* ---------- trajectory: an orbiter's climb, compressed to fit the sky ---------- */
// Real altitude (km) maps to world height by a square root.
// The first metres stay near true scale; 120 km sits half a distance up.
const KINDS: Record<RocketKind, { climb: number; flame: number; plume: number; boosters: boolean }> = {
  // Climb rate, flame size, plume density, boosters.
  small: { climb: 1.25, flame: 0.7, plume: 0.7, boosters: false },
  medium: { climb: 1, flame: 1, plume: 1, boosters: false },
  heavy: { climb: 0.9, flame: 1.45, plume: 1.4, boosters: true },
};
// Seconds after liftoff to real altitude in km; the first seconds hang.
// The climb rate eases after the turn: the orbiter gains speed, not height.
const altKm = (t: number, k: (typeof KINDS)[RocketKind]): number => (t <= 0 ? 0 : 0.06 * k.climb * t * t * THREE.MathUtils.smoothstep(t, 0, 2.5) / (1 + (t / 45) * (t / 45)));
const worldY = (h: number, D: number): number => D * 0.5 * Math.sqrt(Math.max(h, 0) / 120);
// The lens as framed: the sky's reach in elevation, the frame's half-width in azimuth.
function lensReach() {
  const portrait = size.w < size.h;
  const fov = THREE.MathUtils.degToRad(portrait ? 66 : 50), hf = portrait ? 0.76 : 0.7;
  const up = Math.atan((2 * hf - 1) * Math.tan(fov / 2));
  return { elev: up + fov / 2, az: Math.atan((size.w / size.h) * Math.tan(fov / 2)) };
}
// The arc as seen from the eye. Elevation climbs to 0.78 of the sky; azimuth sweeps
// to 0.8 of the half-width; the rocket recedes downrange. Past T+70 the track
// flattens and sinks a little: orbit insertion, in frame to SECO and beyond.
function rocketAt(f: Flight, t: number, out: THREE.Vector3): THREE.Vector3 {
  const D = f.D, h = altKm(t, f.k), L = lensReach();
  const s = Math.pow(THREE.MathUtils.smoothstep(t, 14, 115), 1.2);
  const climb = Math.min(1, Math.sqrt(Math.max(h, 0) / 120)) * (1 - 0.18 * THREE.MathUtils.smoothstep(t, 70, 128));
  const r0 = Math.hypot(f.x, D), a0 = Math.atan2(f.x, D);
  const az = a0 + (L.az * 0.8 - a0) * s;
  const el = L.elev * 0.78 * climb;
  const r = r0 * (1 + 1.2 * s);
  return out.set(Math.sin(az) * Math.cos(el) * r, 2 + Math.sin(el) * r, -Math.cos(az) * Math.cos(el) * r);
}
// World metres per real metre at altitude h: the scale of the body and flame.
const scaleAt = (h: number, D: number): number => Math.min(1, (worldY(h + 0.02, D) - worldY(h, D)) / 20);

/* ---------- K2: orbs ---------- */
// Soft glows round the brightest lights, squashed sideways, so light bleeds into haze.
const ORB_N = 4;
function makeOrbs() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uOP: { value: Array.from({ length: ORB_N }, () => new THREE.Vector3()) },
      uOC: { value: Array.from({ length: ORB_N }, () => new THREE.Vector4()) },
      // The classic anamorphic streak: gain and flare size.
      uOS: { value: Array.from({ length: ORB_N }, () => new THREE.Vector2()) },
      uN: { value: 0 },
      uAsp: { value: 1 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec3 uOP[${ORB_N}];
    uniform vec4 uOC[${ORB_N}];
    uniform vec2 uOS[${ORB_N}];
    uniform int uN;
    ${FLARE}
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
        // The shared streak, the Look rule's bands, used sparingly.
        if (uOS[i].x > 0.001) {
          vec2 fd = flOffset(vUv, uOP[i].xy, uAsp, uOS[i].y);
          c += mix(uOC[i].rgb, FL_COOL, 0.25) * flStreak(fd, vec3(0.9, 0.3, 0.07), vec3(34.0, 9.0, 2.6), 1.4) * uOS[i].x;
        }
      }
      // A soft roll-off above 2 keeps bloom free of square tiles.
      float m = max(max(c.r, c.g), c.b);
      c *= m > 2.0 ? (2.0 + log(m - 1.0)) / m : 1.0;
      gl_FragColor = vec4(c, 1.0);
    }`,
  });
}
const tmpV = new THREE.Vector3();
function placeOrbs(pass: ShaderPass, list: OrbSpec[]): void {
  camera.updateMatrixWorld();
  let n = 0;
  for (const o of list) {
    if (n >= ORB_N) break;
    tmpV.copy(o.pos).project(camera);
    if (tmpV.z > 1 || Math.abs(tmpV.x) > 1.3 || Math.abs(tmpV.y) > 1.3) continue;
    pass.uniforms.uOP.value[n].set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5, o.size);
    pass.uniforms.uOC.value[n].set(o.color[0], o.color[1], o.color[2], o.k);
    pass.uniforms.uOS.value[n].set(o.streak?.[0] ?? 0, o.streak?.[1] ?? 1);
    n++;
  }
  pass.uniforms.uN.value = n;
  pass.uniforms.uAsp.value = size.w / size.h;
}
/* ---------- end K2 ---------- */

/* ---------- flame: the engine, a hot core with an exhaust tail ---------- */
const FU = { uAxis: { value: new THREE.Vector3(0, -1, 0) }, uSize: { value: 10 }, uFlick: { value: 1 }, uSpread: { value: 0 } };
// The shared quad is this toy's own flame shader, on these uniforms.
const flame = makeFlame({ uniforms: { ...U, ...FU } });
flame.visible = false;
flame.layers.enable(MIRROR);
scene.add(flame);

/* ---------- the rocket: the shared model, lit from below by its own flame ---------- */
// shared/rocket.js gives the shape and paint; this toy gives the light.
const bodyU = { ...U, uBodySun: { value: 0 } };
const LIGHT = { head: HEAD, uniforms: bodyU, fn: /* glsl */`
uniform vec3 uAmb, uGlowC; uniform float uBodySun;
vec3 rocketLight(vec3 paint, vec3 N, vec3 P) {
  vec3 F = normalize(uFlame.xyz - P);
  float fl = max(dot(N, F), 0.0) * 0.6 + 0.15;
  float rim = pow(1.0 - abs(dot(N, normalize(cameraPosition - P))), 3.0);
  // Above the shadow line the body takes the sun: a bright speck in a dark sky.
  float sun = (max(dot(N, normalize(uSun)), 0.0) * 0.8 + 0.3) * uBodySun;
  vec3 c = paint * (uAmb * 2.0 + uFlameC * uFlame.w * fl * 0.08 + vec3(1.0, 0.9, 0.78) * sun * 1.6) + uGlowC * rim * 0.5;
  return k2haze(c, P);
}` };
// One far model per size, in metres; the origin is the burning nozzle.
const ROCKETS = Object.fromEntries(['small', 'medium', 'heavy'].map(k => [k, makeRocket({ size: k, detail: 'far', light: LIGHT as unknown as null, layers: [MIRROR] as never[] })])) as Record<RocketKind, Rocket>;
const body = new THREE.Group();
Object.values(ROCKETS).forEach(r => body.add(r.root));
body.visible = false;
scene.add(body);
const yUp = new THREE.Vector3(0, 1, 0);

/* ---------- vol: a tiled 3D billow noise, baked on the GPU ---------- */
// Lifted from Railgun's smoke train.
// R holds Perlin-Worley billows; G holds fine Worley for erosion.
// One quad draws each slice of the volume, once, at load.
const VOL_N = 96;
const volRT = new THREE.WebGL3DRenderTarget(VOL_N, VOL_N, VOL_N, { depthBuffer: false });
volRT.texture.minFilter = volRT.texture.magFilter = THREE.LinearFilter;
volRT.texture.wrapS = volRT.texture.wrapT = volRT.texture.wrapR = THREE.RepeatWrapping;
{
  const bake = new THREE.ShaderMaterial({
    uniforms: { uZ: { value: 0 } }, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`varying vec2 vUv; uniform float uZ;
    vec3 h3(vec3 p) {
      p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
      return fract(sin(p) * 43758.5453123);
    }
    // Inverted Worley noise; it tiles at f cells.
    float worley(vec3 uv, float f) {
      vec3 id = floor(uv * f), p = fract(uv * f);
      float md = 9.0;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
        vec3 o = vec3(float(x), float(y), float(z));
        vec3 d = o + h3(mod(id + o, f)) * 0.8 + 0.1 - p;
        md = min(md, dot(d, d));
      }
      return clamp(1.0 - sqrt(md), 0.0, 1.0);
    }
    float grad(vec3 i, vec3 w, vec3 o, float f) { return dot(h3(mod(i + o, f)) * 2.0 - 1.0, w - o); }
    // Gradient noise; it tiles at f cells.
    float perlin(vec3 uv, float f) {
      vec3 p = uv * f, i = floor(p), w = fract(p);
      vec3 u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
      return mix(mix(mix(grad(i, w, vec3(0, 0, 0), f), grad(i, w, vec3(1, 0, 0), f), u.x), mix(grad(i, w, vec3(0, 1, 0), f), grad(i, w, vec3(1, 1, 0), f), u.x), u.y),
                 mix(mix(grad(i, w, vec3(0, 0, 1), f), grad(i, w, vec3(1, 0, 1), f), u.x), mix(grad(i, w, vec3(0, 1, 1), f), grad(i, w, vec3(1, 1, 1), f), u.x), u.y), u.z);
    }
    void main() {
      vec3 p = vec3(vUv, uZ);
      float pf = clamp(0.5 + 0.8 * (perlin(p, 4.0) + 0.5 * perlin(p, 8.0) + 0.25 * perlin(p, 16.0)), 0.0, 1.0);
      float wf = worley(p, 4.0) * 0.625 + worley(p, 8.0) * 0.25 + worley(p, 16.0) * 0.125;
      float fine = worley(p, 6.0) * 0.625 + worley(p, 12.0) * 0.25 + worley(p, 24.0) * 0.125;
      gl_FragColor = vec4(wf + pf * (1.0 - wf), fine, wf, 1.0);
    }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bake);
  const flat = new THREE.Camera();
  for (let z = 0; z < VOL_N; z++) {
    bake.uniforms.uZ.value = (z + 0.5) / VOL_N;
    renderer.setRenderTarget(volRT, z);
    renderer.render(quad, flat);
  }
  renderer.setRenderTarget(null);
  bake.dispose(); quad.geometry.dispose();
}
/* ---------- plume: one smoke train along the climb, as Railgun's tail ---------- */
// Samples on the path carry the smoke's place, radius, age and density.
// Each pair of samples is one segment: a cylinder proxy, marched in the fragment.
// Joint planes split the train between segments, so no smoke counts twice.
const PU = { uShear: { value: reduced() ? 0 : 1 }, uScale: { value: 2000 } };
const TRAIN_N = 40;
const TRAIN_GEO = new THREE.CylinderGeometry(1, 1, 1, 12, 1);
const TRAIN_VS = /* glsl */`
uniform vec4 uA, uB; uniform vec3 uSide; uniform float uRc;
varying vec3 vP;
void main() {
  vec3 d = uB.xyz - uA.xyz; float L = length(d); d /= max(L, 1e-4);
  vec3 sd = normalize(uSide - d * dot(uSide, d)), up = cross(sd, d);
  // The proxy covers the segment and its joint wedges.
  vP = 0.5 * (uA.xyz + uB.xyz) + d * position.y * (L + 2.0 * uRc) + (sd * position.x + up * position.z) * uRc * 1.08;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;
const TRAIN_FS = /* glsl */`precision highp sampler3D;
uniform sampler3D uVol;
// A, B: the ends, w holds radii along. NA, NB: the joint planes.
// uRad: radius and density at A and B. uAge: age and real altitude (km) at A and B.
uniform vec4 uA, uB, uRad, uAge;
uniform vec3 uNA, uNB, uSide, uAmb;
uniform float uRc, uScale, uTime, uShadowH, uSteps;
varying vec3 vP;
${HEAD}
float c01(float x) { return clamp(x, 0.0, 1.0); }
float rmp(float x, float a, float b) { return c01((x - a) / (b - a)); }
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / (12.566 * pow(1.0 + g2 - 2.0 * g * c, 1.5)); }
vec3 sD, sS, sU; float sL;
// The smoke's density at P. g: share along, radius, age, radial place.
float dens(vec3 P, bool fine, out vec4 g) {
  vec3 q = P - uA.xyz;
  float f = c01(dot(q, sD) / sL);
  float rr = mix(uRad.x, uRad.y, f), al = mix(uRad.z, uRad.w, f), age = mix(uAge.x, uAge.y, f), u = mix(uA.w, uB.w, f);
  vec2 v = vec2(dot(q, sS), dot(q, sU)) / rr;
  // A little curl that grows as the smoke ages.
  v -= smoothstep(1.0, 12.0, age) * 0.35 * vec2(0.26 * sin(u * 0.83 + 1.3) + 0.16 * sin(u * 0.31), 0.22 * sin(u * 0.61 + 4.0) + 0.14 * cos(u * 0.27 + 2.0));
  float rv = length(v);
  g = vec4(f, rr, age, rv);
  if (rv > 1.0 || al < 0.002) return 0.0;
  // Coverage: a full core, a ragged rim, thinner with age.
  float cov = (1.0 - smoothstep(0.3, 1.0, rv)) * mix(1.0, 0.62, smoothstep(2.0, 16.0, age));
  // A skew along u hides the tile repeat.
  vec3 p = vec3(u, v.x + 0.37 * u, v.y + 0.19 * u) * 0.36;
  float d = c01(rmp(textureLod(uVol, p, 0.0).r, 1.0 - cov, 1.0) * 3.0);
  if (fine && d > 0.0) {
    // Fine cells carve the rim into small lobes; old smoke frays into wisps.
    float e = textureLod(uVol, p * 3.1 + vec3(uTime * 0.017, 0.0, 0.0), 0.0).g;
    d = rmp(d, (1.0 - e) * mix(0.55, 0.85, smoothstep(8.0, 40.0, age)), 1.0);
  }
  return d * al;
}
void main() {
  sD = uB.xyz - uA.xyz; sL = max(length(sD), 1e-3); sD /= sL;
  sS = normalize(uSide - sD * dot(uSide, sD)); sU = cross(sS, sD);
  vec3 ro = cameraPosition, rd = normalize(vP - ro), oc = ro - uA.xyz;
  // The ray meets the cylinder round the axis.
  float da = dot(rd, sD), oa = dot(oc, sD);
  float qa = 1.0 - da * da, qb = dot(oc, rd) - oa * da, qc = dot(oc, oc) - oa * oa - uRc * uRc;
  float t0 = 0.0, t1 = 1e9;
  if (qa > 1e-6) {
    float disc = qb * qb - qa * qc;
    if (disc <= 0.0) discard;
    float sq = sqrt(disc);
    t0 = (-qb - sq) / qa; t1 = (-qb + sq) / qa;
  } else if (qc > 0.0) discard;
  // The joint planes clip the ray to this segment's slab.
  float dn = dot(rd, uNA), s = -dot(oc, uNA) / dn;
  if (abs(dn) < 1e-6) { if (dot(oc, uNA) < 0.0) discard; } else if (dn > 0.0) t0 = max(t0, s); else t1 = min(t1, s);
  vec3 ob = ro - uB.xyz;
  dn = dot(rd, uNB); s = -dot(ob, uNB) / dn;
  if (abs(dn) < 1e-6) { if (dot(ob, uNB) > 0.0) discard; } else if (dn > 0.0) t1 = min(t1, s); else t0 = max(t0, s);
  t0 = max(t0, 0.0);
  if (t1 <= t0) discard;
  float dt = (t1 - t0) / uSteps;
  // Each pixel starts its march at its own offset.
  float t = t0 + dt * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 L = normalize(uSun), Lg = normalize(vec3(uSun.x, 0.06, uSun.z));
  // Sunlit exhaust is silver with a faint warm core, pale blue at the edges.
  vec3 gold = vec3(1.0, 0.86, 0.74), blue = vec3(0.62, 0.74, 1.0);
  // The dawn key is the horizon's own colour, soft, never a flat orange.
  vec3 horizonC = k2sky(normalize(vec3(Lg.x, 0.02, Lg.z)));
  vec3 dawnC = mix(vec3(dot(horizonC, vec3(0.33))), horizonC, 0.55) * 2.2, sunC = mix(blue * 0.5, gold * 1.2, 0.55) * 1.15;
  vec3 amb = mix(vec3(dot(uAmb, vec3(0.33))), uAmb, 0.6) * 0.9;
  float band = max(6.0, uShadowH * 0.35), reach = uScale * 0.012;
  float T = 1.0;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 40; i++) {
    if (float(i) >= uSteps || T < 0.02) break;
    vec3 P = ro + rd * t;
    vec4 g;
    float d = dens(P, true, g);
    if (d > 0.0) {
      float rr = g.y, age = g.z;
      // Sunlight above the shadow line; below it, the dawn glow and the flame.
      float sun = smoothstep(uShadowH - band * 0.3, uShadowH + band, mix(uAge.z, uAge.w, g.x));
      sun *= sun;
      vec3 Ld = normalize(mix(Lg, L, sun));
      // Old smoke is thinner than young smoke.
      float kap = 7.0 * mix(1.0, 0.45, smoothstep(3.0, 22.0, age));
      // A short march toward the key light finds the shadow.
      float tl = 0.0, ls = 0.15 * rr;
      vec3 ql = P;
      for (int j = 0; j < 3; j++) {
        ql += Ld * ls;
        vec4 g2;
        tl += dens(ql, false, g2) * kap / g2.y * ls;
        ls *= 1.8;
      }
      // The second term stands in for light that scatters many times.
      float tk = exp(-tl) * 0.8 + exp(-tl * 0.18) * 0.2;
      float pd = 0.75 * hg(dot(rd, Ld), 0.72) + 0.25 * hg(dot(rd, Ld), -0.2);
      // Dense cores scatter gold in sunlight; thin rims scatter blue.
      vec3 key = mix(dawnC, sunC, sun) * mix(vec3(1.0), mix(blue * 0.7, gold * 1.2, smoothstep(0.95, 0.2, g.w * g.w)), sun);
      // Below the shadow line the key lights only thin edges: a rim, not a glow.
      float thin = mix(1.0 - smoothstep(0.15, 0.6, d), 1.0, sun);
      float pw = 1.0 - exp(-d * 4.0);
      // The flame lights the young smoke near it.
      vec3 fdv = uFlame.xyz - P, Fd = normalize(fdv + vec3(0.0, 1e-3, 0.0));
      float pf = 0.7 * hg(dot(rd, Fd), 0.6) + 0.3 * hg(dot(rd, Fd), -0.2);
      vec3 flame = uFlameC * uFlame.w * (1.6 / (1.0 + dot(fdv, fdv) / (reach * reach)) + 0.5 * (1.0 - smoothstep(0.0, 6.0, age))) * (1.0 + 2.0 * uNight);
      // The top of the column takes more sky than its underside.
      float top = c01(0.5 + 0.5 * dot(P - (uA.xyz + sD * g.x * sL), vec3(0.0, 1.0, 0.0)) / rr);
      vec3 Li = key * tk * pd * pw * 2.2 * thin + flame * (0.35 + 0.65 * exp(-2.0 * d)) * (0.1 + pf * 1.6) * pw + amb * (0.35 + 0.65 * tk) * (0.6 + 0.8 * top);
      // Fire: exhaust just out of the nozzle still burns, hottest where densest.
      float burn = min(uFlame.w, 1.0) * exp(-age / 1.6) * smoothstep(0.03, 0.4, d) * smoothstep(0.12, 0.5, age) * (1.0 - smoothstep(0.15, 0.95, g.w));
      vec3 fire = mix(vec3(1.0, 0.3, 0.06), vec3(1.0, 0.72, 0.42), exp(-age / 0.5)) * burn * 22.0;
      float a = 1.0 - exp(-d * kap / rr * dt);
      col += T * a * (Li + fire);
      T *= 1.0 - a;
    }
    t += dt;
  }
  float al = 1.0 - T;
  if (al < 0.003) discard;
  gl_FragColor = vec4(col, al);
}`;
const TU = { uVol: { value: volRT.texture }, uSteps: { value: 28 } };
const train = Array.from({ length: TRAIN_N }, () => {
  const m = new THREE.Mesh(TRAIN_GEO, new THREE.ShaderMaterial({
    uniforms: {
      ...U, ...PU, ...TU,
      uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uRad: { value: new THREE.Vector4() }, uAge: { value: new THREE.Vector4() },
      uNA: { value: new THREE.Vector3() }, uNB: { value: new THREE.Vector3() }, uSide: { value: new THREE.Vector3() }, uRc: { value: 1 },
    },
    vertexShader: TRAIN_VS, fragmentShader: TRAIN_FS, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = 6;
  m.layers.enable(MIRROR);
  scene.add(m);
  return m;
});
// The engine as the trail sees it: on from liftoff, off round staging and after SECO.
const engineAt = (te: number): number => THREE.MathUtils.smoothstep(te, 0, 0.2) * (1 - THREE.MathUtils.smoothstep(te, 40.1, 40.3) * (1 - THREE.MathUtils.smoothstep(te, 41.6, 41.8))) * (1 - THREE.MathUtils.smoothstep(te, 116, 116.8));
// The full radius of smoke shed at flight time te.
function trainR(f: Flight, te: number): number {
  const hi = THREE.MathUtils.smoothstep(altKm(te, f.k), 22, 75), q = quality() === 'high' ? 1 : 2.3;
  return f.D * (0.009 + 0.014 * hi) * f.k.plume * Math.pow(q, 0.3) * (te > 41.2 ? 1.3 : 1);
}
// Radii along the path to te, from a table filled as the flight runs.
// The noise rides on it, so the smoke holds still in the world.
const UDT = 0.05;
function trainU(f: Flight, te: number): number {
  const tab = f.U;
  while ((tab.length - 1) * UDT < te) {
    const i = tab.length, ta = (i - 1) * UDT, tb = i * UDT;
    tab.push(tab[i - 1] + rocketAt(f, tb, tmpA).distanceTo(rocketAt(f, ta, tmpB)) / trainR(f, tb));
  }
  const x = Math.max(te, 0) / UDT, i = Math.min(Math.floor(x), tab.length - 2);
  return tab[i] + (tab[i + 1] - tab[i]) * (x - i);
}
// One train sample: the smoke shed at te, seen at flight time t.
const TS = Array.from({ length: TRAIN_N + 1 }, () => ({ p: new THREE.Vector3(), r: 0, a: 0, age: 0, h: 0, u: 0 }));
function trainSample(f: Flight, te: number, t: number, s: (typeof TS)[number]): void {
  const D = f.D, age = t - te, hh = altKm(te, f.k), hi = THREE.MathUtils.smoothstep(hh, 22, 75);
  rocketAt(f, te, s.p);
  const back = rocketAt(f, te - 0.05, tmpA).sub(s.p).normalize();
  // The exhaust spends its push back along the path.
  const dk = 1 - Math.exp(-0.25 * age);
  s.p.addScaledVector(back, D * 0.004 * (1 + 2 * hi) * dk);
  // The upper wind turns with height, so the trail shears into a zigzag.
  const wind = D * 0.00012 * (0.1 + hh / 20) * age * PU.uShear.value;
  s.p.x += wind * Math.sin(hh * 0.22 + 0.8);
  s.p.z += wind * 0.4 * Math.cos(hh * 0.17);
  const R = trainR(f, te), grow = 3 + hh * 0.08;
  // High up the thin air lets the exhaust spread into a wide fan.
  s.r = R * (0.3 + 0.7 * (1 - Math.exp(-age / grow))) + D * (0.0003 + 0.0025 * hi) * 6 * dk;
  const life = THREE.MathUtils.clamp(END - PRE - te, 4, 60) * (te > 41.2 ? 0.5 : 1);
  // The smoke thins as it spreads; it fades in fast and out slowly.
  s.a = engineAt(te) * (0.9 - 0.45 * hi) * (te > 41.2 ? 0.3 : 1) * THREE.MathUtils.smoothstep(age, 0, 0.3) * (1 - THREE.MathUtils.smoothstep(age, life * 0.55, life)) * Math.pow(R * 0.3 / s.r, 0.6);
  s.age = age; s.h = hh; s.u = trainU(f, te);
}
const dPrev = new THREE.Vector3(), dCur = new THREE.Vector3(), dNext = new THREE.Vector3(), side = new THREE.Vector3();
// Lay the train from the head back to the oldest live smoke.
function placeTrain(f: Flight, t: number): void {
  const head = Math.min(t, 116.8), tail = Math.max(0, t - 60);
  if (head <= tail + 0.05) { trainOff(); return; }
  for (let k = 0; k <= TRAIN_N; k++) trainSample(f, head - (head - tail) * Math.pow(k / TRAIN_N, 1.6), t, TS[k]);
  const steps = rung >= 2 ? 16 : quality() === 'high' ? 32 : 24;
  side.set(0, 0, 0);
  for (let j = 0; j < TRAIN_N; j++) {
    const A = TS[j], B = TS[j + 1], m = train[j], u = m.material.uniforms;
    dCur.subVectors(B.p, A.p);
    const len = dCur.length();
    if (len < 1e-3 || A.a + B.a < 0.004) { m.visible = false; continue; }
    dCur.divideScalar(len);
    if (j + 1 < TRAIN_N) dNext.subVectors(TS[j + 2].p, B.p).normalize(); else dNext.copy(dCur);
    if (j > 0) dPrev.subVectors(A.p, TS[j - 1].p);
    if (j === 0 || dPrev.lengthSq() < 1e-6) dPrev.copy(dCur); else dPrev.normalize();
    // The side vector rides down the train, so the noise frame never twists.
    if (side.lengthSq() < 0.5) side.set(0, 0, 1).cross(dCur).normalize();
    side.addScaledVector(dCur, -side.dot(dCur)).normalize();
    m.visible = true;
    m.position.copy(A.p).add(B.p).multiplyScalar(0.5);
    u.uA.value.set(A.p.x, A.p.y, A.p.z, A.u);
    u.uB.value.set(B.p.x, B.p.y, B.p.z, B.u);
    u.uNA.value.copy(dPrev).add(dCur).normalize();
    u.uNB.value.copy(dCur).add(dNext).normalize();
    u.uSide.value.copy(side);
    u.uRad.value.set(A.r, B.r, A.a, B.a);
    u.uAge.value.set(A.age, B.age, A.h, B.h);
    u.uRc.value = 1.4 * Math.max(A.r, B.r);
  }
  TU.uSteps.value = steps;
}
function trainOff() { train.forEach(m => { m.visible = false; }); }
/* ---------- fluids: the ground cloud and the exhaust trail, side on ---------- */
// Two 2D grid fluids, as Fire's K3 is but in two dimensions: the view is side on,
// so one slab across the pad carries the ground cloud and one slab over the sky
// carries the trail. Each frame: advect velocity, forces, Jacobi pressure, advect density.
// Mode 0 is the ground: a jet onto the pad, heavy smoke that creeps. Mode 1 is the
// trail: smoke poured in at the rocket, spreading wide where the air is thin.
const fluidScene = new THREE.Scene(), fluidCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fluidQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null as unknown as THREE.Material);
fluidScene.add(fluidQuad);
function makeFluid(W: number, H: number) {
  const t = () => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false });
  return { W, H, texel: new THREE.Vector2(1 / W, 1 / H), velA: t(), velB: t(), denA: t(), denB: t(), prsA: t(), prsB: t(), divT: t(), live: false, seed: 0 };
}
const gFluid = makeFluid(512, 160);
const FQ_VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const fMat = (frag: string, uniforms: Uniforms): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: { uTexel: { value: new THREE.Vector2() }, ...uniforms }, vertexShader: FQ_VS, fragmentShader: /* glsl */`precision highp float; varying vec2 vUv; uniform vec2 uTexel; ${frag}`, depthTest: false, depthWrite: false });
// Advect a field by the velocity; the ground stops anything from going under.
const advectMat = fMat(/* glsl */`
uniform sampler2D tVel, tSrc; uniform float uDt, uDiss;
void main() {
  vec2 v = texture2D(tVel, vUv).xy;
  vec2 p = vUv - v * uDt;
  p.y = max(p.y, uTexel.y * 0.5);
  gl_FragColor = texture2D(tSrc, p) * uDiss;
}`, { tVel: { value: null }, tSrc: { value: null }, uDt: { value: 0 }, uDiss: { value: 1 } });
// Forces, by mode.
const forceMat = fMat(/* glsl */`
uniform sampler2D tVel, tDen; uniform float uDt, uPush, uTime, uSeed, uMode, uWind, uSrcR; uniform vec2 uSrc;
${K2_NOISE}
void main() {
  vec2 v = texture2D(tVel, vUv).xy;
  vec4 dd = texture2D(tDen, vUv);
  float d = dd.r, age = dd.g;
  vec2 q = vUv * vec2(11.0, 30.0) + vec2(uSeed, uTime * 0.25);
  float e = 0.01;
  float nx = k2noise(q + vec2(0.0, e)) - k2noise(q - vec2(0.0, e));
  float ny = k2noise(q + vec2(e, 0.0)) - k2noise(q - vec2(e, 0.0));
  if (uMode < 0.5) {
    // The exhaust is a jet straight down onto the pad; the ground turns it sideways.
    vec2 dp = vUv - vec2(0.5, 0.0);
    float col = exp(-dp.x * dp.x * 5000.0) * smoothstep(0.0, 0.015, vUv.y) * (1.0 - smoothstep(0.16, 0.3, vUv.y));
    float jet = 0.02 * (0.8 + 0.4 * k2noise(vec2(uTime * 9.0, vUv.y * 30.0)));
    v += vec2((k2noise(vec2(uTime * 5.0, 3.0)) - 0.5) * 0.02, -jet) * col * uPush * uDt;
    // The deflected jet drives two ground sheets, left and right, hard and far.
    float sheet = (1.0 - smoothstep(0.0, 0.12, vUv.y)) * smoothstep(0.0, 0.06, abs(dp.x)) * (1.0 - smoothstep(0.2, 0.45, abs(dp.x)));
    v.x += sign(dp.x) * 0.02 * uPush * sheet * uDt;
    // Heavy smoke: a breath of lift while fresh, then it settles and creeps.
    // Columns billow up a few hundred metres, then settle and drift.
    v.y += (min(d, 3.0) * 0.02 * exp(-age / 6.0) - smoothstep(0.15, 0.6, vUv.y) * min(d, 2.0) * 0.025) * uDt;
    v.x += (k2noise(vec2(vUv.x * 6.0 + uSeed, uTime * 0.4)) - 0.5) * 0.02 * uDt * smoothstep(0.0, 0.2, d);
    v += vec2(nx, -ny) * 0.06 * uDt * smoothstep(0.0, 0.3, d);
    // A light wind carries the old cloud off downrange.
    v.x += uWind * uDt * smoothstep(6.0, 20.0, age);
    // Heavy: strong drag, and a lid that damps climbing.
    v *= 1.0 - 0.6 * uDt;
    v.y *= 1.0 - smoothstep(0.35, 0.8, vUv.y) * 3.0 * uDt;
  } else {
    // The rocket pours smoke in at uSrc; thin air lets it bloom outward: the jellyfish.
    vec2 dp = vUv - uSrc;
    float g = exp(-dot(dp, dp) / (uSrcR * uSrcR));
    v += normalize(dp + vec2(1e-5, 0.0)) * g * uPush * uDt;
    // Upper wind shears the trail; it turns with height.
    v.x += uWind * (vUv.y - 0.25) * uDt * smoothstep(0.0, 0.1, d);
    v += vec2(nx, -ny) * 0.03 * uDt * smoothstep(0.0, 0.3, d);
    v *= 1.0 - 0.5 * uDt;
  }
  if (vUv.y < uTexel.y * 1.5) v.y = max(v.y, 0.0);
  gl_FragColor = vec4(v, 0.0, 1.0);
}`, { tVel: { value: null }, tDen: { value: null }, uDt: { value: 0 }, uPush: { value: 0 }, uTime: { value: 0 }, uSeed: { value: 0 }, uMode: { value: 0 }, uWind: { value: 0 }, uSrc: { value: new THREE.Vector2(0.5, 0) }, uSrcR: { value: 0.01 } });
const divMat = fMat(/* glsl */`
uniform sampler2D tVel;
void main() {
  float l = texture2D(tVel, vUv - vec2(uTexel.x, 0.0)).x, r = texture2D(tVel, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture2D(tVel, vUv - vec2(0.0, uTexel.y)).y, t = texture2D(tVel, vUv + vec2(0.0, uTexel.y)).y;
  if (vUv.y < uTexel.y) b = -texture2D(tVel, vUv).y;
  gl_FragColor = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
}`, { tVel: { value: null } });
const jacobiMat = fMat(/* glsl */`
uniform sampler2D tPrs, tDiv;
void main() {
  float l = texture2D(tPrs, vUv - vec2(uTexel.x, 0.0)).x, r = texture2D(tPrs, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture2D(tPrs, vUv - vec2(0.0, uTexel.y)).x, t = texture2D(tPrs, vUv + vec2(0.0, uTexel.y)).x;
  gl_FragColor = vec4((l + r + b + t - texture2D(tDiv, vUv).x) * 0.25, 0.0, 0.0, 1.0);
}`, { tPrs: { value: null }, tDiv: { value: null } });
const gradMat = fMat(/* glsl */`
uniform sampler2D tVel, tPrs;
void main() {
  float l = texture2D(tPrs, vUv - vec2(uTexel.x, 0.0)).x, r = texture2D(tPrs, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture2D(tPrs, vUv - vec2(0.0, uTexel.y)).x, t = texture2D(tPrs, vUv + vec2(0.0, uTexel.y)).x;
  vec2 v = texture2D(tVel, vUv).xy - 0.5 * vec2(r - l, t - b);
  gl_FragColor = vec4(v, 0.0, 1.0);
}`, { tVel: { value: null }, tPrs: { value: null } });
// Density: smoke pours in; g holds the smoke's age, b the altitude it was born at.
const injectMat = fMat(/* glsl */`
uniform sampler2D tDen; uniform float uDt, uRate, uTime, uMode, uSrcR, uAlt; uniform vec2 uSrc;
${K2_NOISE}
void main() {
  vec4 d = texture2D(tDen, vUv);
  float g;
  if (uMode < 0.5) {
    vec2 dp = vUv - vec2(0.5, 0.0);
    g = exp(-dp.x * dp.x * 2500.0) * smoothstep(0.0, 0.008, vUv.y) * (1.0 - smoothstep(0.02, 0.06, vUv.y));
  } else {
    vec2 dp = vUv - uSrc;
    g = exp(-dot(dp, dp) / (uSrcR * uSrcR));
  }
  float puff = 0.7 + 0.6 * k2noise(vec2(uTime * 9.0, vUv.y * 40.0 + vUv.x * 7.0));
  float add = uRate * g * puff * uDt;
  d.b = (d.b * d.r + uAlt * add) / max(d.r + add, 1e-4);
  d.r += add;
  d.g += uDt * step(0.02, d.r);
  gl_FragColor = d;
}`, { tDen: { value: null }, uDt: { value: 0 }, uRate: { value: 0 }, uTime: { value: 0 }, uMode: { value: 0 }, uSrcR: { value: 0.01 }, uAlt: { value: 0 }, uSrc: { value: new THREE.Vector2(0.5, 0) } });
const clearMat = fMat(/* glsl */`void main() { gl_FragColor = vec4(0.0); }`, {});
function fluidPass(F: Fluid, mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget): void {
  mat.uniforms.uTexel.value.copy(F.texel);
  fluidQuad.material = mat;
  renderer.setRenderTarget(target);
  renderer.render(fluidScene, fluidCam);
}
function fluidReset(F: Fluid): void {
  for (const t of [F.velA, F.velB, F.denA, F.denB, F.prsA, F.prsB, F.divT]) fluidPass(F, clearMat, t);
  renderer.setRenderTarget(null);
  F.seed = Math.random() * 100;
  F.live = true;
}
// One sim step. p: mode, push, rate, src, srcR, wind, alt, diss.
function fluidStep(F: Fluid, dt: number, p: FluidParams): void {
  const sdt = Math.min(dt, 0.05);
  const u = (m: THREE.ShaderMaterial, o: Record<string, unknown>) => Object.assign(m.uniforms, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }])));
  u(advectMat, { tVel: F.velA.texture, tSrc: F.velA.texture, uDt: sdt, uDiss: 0.999 });
  fluidPass(F, advectMat, F.velB);
  u(forceMat, { tVel: F.velB.texture, tDen: F.denA.texture, uDt: sdt, uPush: p.push, uTime: simT, uSeed: F.seed, uMode: p.mode, uWind: p.wind, uSrcR: p.srcR });
  forceMat.uniforms.uSrc.value.set(p.src[0], p.src[1]);
  fluidPass(F, forceMat, F.velA);
  u(divMat, { tVel: F.velA.texture });
  fluidPass(F, divMat, F.divT);
  fluidPass(F, clearMat, F.prsA);
  const iters = quality() === 'high' ? 18 : 12;
  for (let i = 0; i < iters; i++) {
    u(jacobiMat, { tPrs: F.prsA.texture, tDiv: F.divT.texture });
    fluidPass(F, jacobiMat, F.prsB);
    [F.prsA, F.prsB] = [F.prsB, F.prsA];
  }
  u(gradMat, { tVel: F.velA.texture, tPrs: F.prsA.texture });
  fluidPass(F, gradMat, F.velB);
  [F.velA, F.velB] = [F.velB, F.velA];
  u(advectMat, { tVel: F.velA.texture, tSrc: F.denA.texture, uDt: sdt, uDiss: p.diss });
  fluidPass(F, advectMat, F.denB);
  u(injectMat, { tDen: F.denB.texture, uDt: sdt, uRate: p.rate, uTime: simT, uMode: p.mode, uSrcR: p.srcR, uAlt: p.alt });
  injectMat.uniforms.uSrc.value.set(p.src[0], p.src[1]);
  fluidPass(F, injectMat, F.denA);
  renderer.setRenderTarget(null);
}
// The slabs: one quad each, lit from the density's slope.
// uMode 0 shades the heavy ground cloud; 1 the trail, sunlit above the shadow line.
function makeSlab(F: Fluid, mode: number): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, tDen: { value: null }, uTexel: { value: F.texel }, uScale: PU.uScale, uMode: { value: mode }, uSlabH: { value: 1 } },
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vP; void main() { vUv = vec2(position.x + 0.5, position.y); vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDen; uniform vec2 uTexel; uniform vec3 uAmb; uniform float uScale, uTime, uMode, uSlabH, uShadowH;
    varying vec2 vUv; varying vec3 vP;
    ${HEAD}
    float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / (12.566 * pow(1.0 + g2 - 2.0 * g * c, 1.5)); }
    void main() {
      // Two scales of noise warp the lookup: the smooth grid breaks into billows.
      float ws = uMode < 0.5 ? 1.0 : 0.6;
      vec2 w1 = vec2(k2fbm(vUv * vec2(9.0, 24.0) + vec2(3.1, -uTime * 0.03)), k2fbm(vUv * vec2(9.0, 24.0) + vec2(-uTime * 0.02, 7.7))) - 0.5;
      vec2 w2 = vec2(k2noise(vUv * vec2(40.0, 100.0) + uTime * 0.1), k2noise(vUv * vec2(40.0, 100.0) + 11.0)) - 0.5;
      vec2 uvw = vUv + (w1 * 0.035 + w2 * 0.008) * ws;
      vec4 s = texture2D(tDen, uvw);
      float d = s.r, age = s.g;
      float lump = k2fbm(uvw * vec2(28.0, 70.0) + vec2(0.0, -uTime * 0.02) + age * 0.3);
      d *= 0.6 + 0.8 * lump;
      // Fresh smoke is dense; as it drifts and ages it thins to a veil.
      float kx = uMode < 0.5 ? 3.0 * (0.1 + 0.9 * exp(-age / 18.0)) : 0.55;
      float a = 1.0 - exp(-d * kx);
      if (uMode < 0.5) a *= 0.9 - 0.7 * smoothstep(4.0, 50.0, age);
      a *= smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x) * smoothstep(1.0, 0.96, vUv.y);
      if (a < 0.004) discard;
      vec2 e = uTexel * 2.0;
      float dl = texture2D(tDen, uvw - vec2(e.x, 0.0)).r, dr = texture2D(tDen, uvw + vec2(e.x, 0.0)).r;
      float db = texture2D(tDen, uvw - vec2(0.0, e.y)).r, dt = texture2D(tDen, uvw + vec2(0.0, e.y)).r;
      vec3 n = normalize(vec3(-(dr - dl) * 1.4, -(dt - db) * 0.6, 0.35));
      vec3 V = normalize(vP - cameraPosition);
      vec3 Lg = normalize(vec3(uSun.x, 0.1, uSun.z));
      vec3 right = normalize(vec3(-V.z, 0.0, V.x));
      vec3 L2 = normalize(vec3(dot(Lg, right), Lg.y, 0.6));
      float key = max(dot(n, L2), 0.0);
      vec2 sd = vec2(sign(dot(Lg, right)), 0.6) * uTexel * 3.0;
      float sh = exp(-(texture2D(tDen, uvw + sd).r + texture2D(tDen, uvw + sd * 2.0).r + texture2D(tDen, uvw + sd * 3.5).r) * 0.9);
      float top = exp(-(texture2D(tDen, uvw + vec2(0.0, e.y * 2.0)).r + texture2D(tDen, uvw + vec2(0.0, e.y * 4.5)).r) * 1.1);
      vec3 horizonC = k2sky(normalize(vec3(Lg.x, 0.02, Lg.z)));
      vec3 keyC = mix(vec3(dot(horizonC, vec3(0.33))), horizonC, 0.3) * 2.0;
      vec3 amb = mix(vec3(dot(uAmb, vec3(0.33))), uAmb, 0.5);
      float pd = 0.75 * hg(dot(V, Lg), 0.72) + 0.25 * hg(dot(V, Lg), -0.2);
      float pw = 1.0 - exp(-d * 3.0);
      vec3 c = keyC * key * sh * pw * 0.9 + keyC * pd * sh * 0.5 * (1.0 - pw) + amb * (0.3 + 1.6 * top * max(n.y * 0.5 + 0.5, 0.0));
      if (uMode > 0.5) {
        // Above the Earth's shadow line the trail stands in sunlight: silver and pale blue, the jellyfish.
        float h = 120.0 * pow(max(vP.y, 0.0) / (0.5 * uScale), 2.0);
        float sun = smoothstep(uShadowH - 3.0, uShadowH + 3.0, h);
        // A translucent bell: pale blue where thin, a soft warm core where dense.
        float core = pw * pw * pw;
        vec3 lit = mix(vec3(0.4, 0.58, 1.0) * 0.3, vec3(1.0, 0.9, 0.8) * 0.6, core) * (0.5 + 0.6 * max(dot(n, normalize(vec3(dot(normalize(uSun), right), 0.5, 0.6))), 0.0));
        c = mix(c, lit, sun);
        a *= mix(1.0, 0.45, sun);
        // Fresh exhaust still burns near the engine.
        c += vec3(1.0, 0.4, 0.1) * exp(-age / 1.2) * pw * 6.0 * min(uFlame.w, 1.0);
      }
      vec3 fdv = uFlame.xyz - vP;
      float reach = uScale * 0.05;
      c += uFlameC * uFlame.w * uAir * 1.2 * (1.0 + 2.5 * uNight) / (1.0 + dot(fdv, fdv) / (reach * reach)) * (0.3 + 0.7 * max(dot(n, normalize(fdv)), 0.0)) * pw;
      c = mix(c, k2hazeColor(V), 0.3 * k2hazeAmount(vP));
      gl_FragColor = vec4(c * a, a);
    }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), mat);
  m.frustumCulled = false;
  m.renderOrder = 5.5 + mode * 0.1;
  m.visible = false;
  m.layers.enable(MIRROR);
  scene.add(m);
  return m;
}
const groundCloud = makeSlab(gFluid, 0);
// Slab sizes in units of the pad distance; the trail slab covers the whole arc.
const G_W = 0.7, G_H = G_W * 160 / 512;
// Run both sims and place both slabs; called once per drawn frame.
let fluidX = 0;
function updateGround(dt: number): void {
  const D = PU.uScale.value, f = flight;
  const te = f ? simT - f.start : 99;
  if (gFluid.live) {
    // Push and pour follow the engine: hardest in the seconds round liftoff.
    const burn = f ? THREE.MathUtils.clamp((te + 0.3) / 1.2, 0, 1) * (1 - THREE.MathUtils.smoothstep(te, PRE + 3, PRE + 9)) : 0;
    fluidStep(gFluid, dt, { mode: 0, push: burn, rate: burn * 50, src: [0.5, 0], srcR: 0.01, wind: 0.004, alt: 0, diss: te > PRE + 40 ? 0.998 : 0.9996 });
    groundCloud.visible = true;
    groundCloud.material.uniforms.tDen.value = gFluid.denA.texture;
    groundCloud.position.set(fluidX, 0, -D - 6);
    groundCloud.scale.set(D * G_W, D * G_H, 1);
    if (te > PRE + 110) { gFluid.live = false; groundCloud.visible = false; }
  }

}


/* ---------- launch: one flight on the sim clock ---------- */
// The ignition runs 3 s before liftoff; the plume is gone by T+80.
const PRE = 3, END = 128;
let flight: Flight | null = null;
const rp = new THREE.Vector3(), rq = new THREE.Vector3(), rv = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
// launch(kind) builds the flight and returns its paused GSAP timeline.
function launch(kind: RocketKind, padX: number): Flight {
  const D = PAD;
  const f = { kind, k: KINDS[kind], D, x: padX, z: -D, start: simT, t: -PRE, flash: 0, engine: 0, U: [0], steam: 0, sparkT: 0, seps: false, shake: 0, roarOn: false, stage: 1, done: false } as Flight;
  PU.uScale.value = D;
  for (const [k, r] of Object.entries(ROCKETS)) { r.root.visible = k === kind; r.setStage(0); }
  // Fresh fluids for every launch, centred on the pad.
  fluidReset(gFluid);
  fluidX = padX;
  f.tl = gsap.timeline({ paused: true })
    // Ignition: a flash, then the engines burn on the pad.
    .to(f, { flash: 1, duration: 0.06, ease: 'none' }, 0)
    .to(f, { flash: 0, duration: 1.8, ease: 'power2.out' }, 0.06)
    .to(f, { engine: 0.6, duration: 0.5 }, 0)
    .to(f, { engine: 1, duration: 1.2 }, PRE - 0.6)
    // Main engine cut-off at T+40; the spent stage falls away and the second stage lights.
    .to(f, { engine: 0, duration: 0.4, ease: 'power2.in' }, PRE + 40)
    .call(() => stageSep(f), null as unknown as unknown[], PRE + 41.2)
    .to(f, { engine: 0.55, duration: 0.8, ease: 'power2.out' }, PRE + 41.6)
    // Second engine cut-off, near the edge of the frame.
    .to(f, { engine: 0, duration: 5, ease: 'power1.in' }, PRE + 112)
  if (f.k.boosters) f.tl.call(() => { separate(f); thud(f); }, null as unknown as unknown[], PRE + 18);
  f.tl.set(f, { done: true }, END);
  seedBirds(f);
  roar(f);
  return f;
}
// Staging: the first stage tumbles away as a dim spark; the upper stage is short.
function stageSep(f: Flight): void {
  f.stage = 2;
  ROCKETS[f.kind].setStage(2);
  rocketAt(f, 41.2, rp);
  rocketAt(f, 41.0, rq);
  rv.subVectors(rp, rq).multiplyScalar(0.6 / 0.2).add(tmpA.set(0, -f.D * 0.004, 0));
  writeStar(rp, simT, rv, 0.12, 2, 14, 3, 2.6, 2, 0.7);
  thud(f);
}
// Two spent boosters fall away as sparks with short trails.
function separate(f: Flight): void {
  ROCKETS[f.kind].setStage(1);
  rocketAt(f, 18, rp);
  for (const s of [-1, 1]) {
    rv.set(s * f.D * 0.004, -f.D * 0.002, (rnd() - 0.5) * f.D * 0.002);
    writeStar(rp, simT, rv, 0.25, 2, 9, 2.4, 2.2, 2, 0.9);
  }
}
// Advance the flight to its own time and emit what it sheds.
function flyTo(f: Flight): void {
  const te = simT - f.start;
  f.tl.time(Math.min(te, END));
  const t = te - PRE, k = f.k, D = f.D;
  rocketAt(f, t, rp);
  rocketAt(f, t - 0.05, rq);
  const eng = f.engine, h = altKm(t, k);
  // The flame dims to a star as it climbs away.
  const w = eng * (1 - 0.55 * THREE.MathUtils.smoothstep(h, 10, 60)) * (f.stage > 1 ? 0.7 : 1) + f.flash * (reduced() ? 1.2 : 3);
  U.uFlame.value.set(rp.x, rp.y, rp.z, w);
  U.uAir.value = 1 - 0.85 * THREE.MathUtils.smoothstep(h, 1, 20);
  FU.uAxis.value.copy(rq).sub(rp);
  if (FU.uAxis.value.lengthSq() < 1e-6) FU.uAxis.value.set(0, -1, 0);
  FU.uAxis.value.normalize();
  FU.uFlick.value = 0.85 + 0.15 * Math.sin(simT * 53) * Math.sin(simT * 31);
  flame.visible = eng > 0.01;
  // Body and flame shrink as the altitude scale compresses.
  const sk = scaleAt(h, D), bl = ROCKETS[f.kind].dims.L;
  // The body stays to the end: a sunlit dot after SECO that fades over the last 8 s.
  const fade = 1 - THREE.MathUtils.smoothstep(te, END - 8, END);
  body.visible = te < END && fade > 0.01;
  bodyU.uBodySun.value = THREE.MathUtils.smoothstep(h, U.uShadowH.value - 3, U.uShadowH.value + 6);
  body.position.copy(rp);
  body.quaternion.setFromUnitVectors(yUp, tmpA.copy(FU.uAxis.value).negate());
  body.scale.setScalar(sk * fade);
  // A floor keeps the flame and its diamonds readable beside the wide trail.
  FU.uSize.value = Math.max(bl * sk * 0.32, D * 0.0075) * k.flame * (f.stage > 1 ? 0.55 : 1);
  FU.uSpread.value = THREE.MathUtils.smoothstep(h, 15, 70);
  // Exhaust: one smoke train from the nozzle back down the path.
  if (t > 0) placeTrain(f, t);
  // Sparks shed from the base for the first 4 s.
  if (t > -0.5 && t < 4) {
    const due = Math.floor((t + 0.5) * 50);
    while (f.sparkT < due) {
      f.sparkT++;
      rv.set((rnd() - 0.5) * 40, -10 - rnd() * 30, (rnd() - 0.5) * 40);
      writeStar(rp, simT - rnd() * 0.03, rv, 1.2, rnd() < 0.5 ? 0 : 2, 0.5 + rnd() * 0.7, 0.12, 1.2, 2, 0.6);
    }
  }
  flyBirds(f, Math.min(0.1, simT - (f.lastSim ?? simT)));
  f.lastSim = simT;
  uploadBirds();
  if (f.done) endFlight();
}
function endFlight() {
  if (!flight) return;
  flight.tl.kill();
  trainOff();
  if (zoomed) snapZoom(false);

  body.visible = false;
  U.uFront.value.w = 0;
  birds.forEach(b => { b.a = 0; b.up = false; });
  uploadBirds();
  flight = null;
  follow = false;
  U.uFlame.value.w = 0;
  flame.visible = false;
  ui.action('launch').disabled = false;
  hideCue();
}
/* ---------- cues: one timed line for the launch, one for the zoom ---------- */
const cueEl = stage.querySelector<HTMLElement>('.cue')!;
const COARSE = matchMedia('(pointer: coarse)');
let cueT = 0, launches = 0;
const cueText = (verb: string): string => (COARSE.matches ? `Tap to ${verb}` : `Click or <kbd>SPACE</kbd> to ${verb}`);
function showCue(verb: string, ms?: number): void {
  clearTimeout(cueT);
  cueEl.innerHTML = cueText(verb);
  cueEl.classList.add('on');
  if (ms) cueT = setTimeout(hideCue, ms);
}
function hideCue() { clearTimeout(cueT); cueEl.classList.remove('on'); }
// The launch cue comes 4 s after the intro goes; it stays until the launch.
const cueLaunch = () => { cueT = setTimeout(() => { if (!flight && !launches) showCue('launch'); }, 4000); };
introDone.then(cueLaunch, cueLaunch);
// The pad stands where the shot puts it: small, left of centre, easy to miss.
// The climb then crosses the frame to the right, into the dark sky.
function padX() {
  const portrait = size.w < size.h;
  const tanH = Math.tan(THREE.MathUtils.degToRad((portrait ? 66 : 50) / 2)) * size.w / size.h;
  return -PAD * (portrait ? 0.3 : 0.2) * tanH;
}
function start() {
  // Every start is a gesture: it may wake the sound.
  if (sound.on) kit.wake();
  // In flight a click snaps the zoom in, or back out to the landscape.
  if (flight) { snapZoom(!zoomed); return; }
  flight = launch(opts.kind, padX());
  // The camera holds the wide shot until the viewer clicks.
  if (zoomed) snapZoom(false);
  ui.action('launch').disabled = true;
  // The zoom cue comes 2 s into the first flight; it holds for 6 s.
  hideCue();
  if (!launches++) cueT = setTimeout(() => { if (flight && !zoomed) showCue('zoom', 6000); }, 2000);
  wake();
}
act.launch = () => start();
let follow = false;
const auto = { pitch: 0, yaw: 0 };
// The snap zoom, BSG style: a fast push past the mark, two corrections, a focus hunt.
// It runs the same way out, back to the wide landscape.
const cam = { zoom: 1, hunt: 0 };
let zoomed = false, zoomTl: gsap.core.Timeline | null = null;
function snapZoom(on: boolean): void {
  zoomed = on;
  follow = on;
  hideCue();
  zoomTl?.kill();
  const z = on ? 0.5 : 1, k = reduced() ? 0 : 1;
  zoomTl = gsap.timeline()
    .to(cam, { zoom: on ? 0.42 : 1.1, duration: 0.45 * k, ease: 'power3.out' }, 0)
    .to(cam, { zoom: on ? 0.56 : 0.96, duration: 0.3 * k, ease: 'power2.inOut' }, 0.5 * k)
    .to(cam, { zoom: z, duration: 0.3 * k, ease: 'power2.inOut' }, 0.85 * k)
    .to(cam, { hunt: k, duration: 0.2 }, 0.05).to(cam, { hunt: 0.3 * k, duration: 0.3 }, 0.3).to(cam, { hunt: 0.6 * k, duration: 0.2 }, 0.65).to(cam, { hunt: 0, duration: 0.4 }, 0.9);
  wake();
}

/* ---------- sound front: the roar's ring crosses the marsh ---------- */
// It spreads at 343 m/s from the pad; reeds lean as it passes.
const C_SOUND = 343;
const frontR = (f: Flight): number => C_SOUND * Math.max(0, simT - f.start);
// Seconds from ignition until the front reaches the eye.
const delayOf = (f: Flight): number => Math.hypot(f.x - camera.position.x, f.z - camera.position.z) / C_SOUND;

/* ---------- birds: they lift when the front reaches their bed ---------- */
// Sixty birds in five reed beds, 30 to 220 m from the eye, so they cross the frame large.
const BIRDS = 60;
const birdGeo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2) as unknown as THREE.InstancedBufferGeometry);
const aBP = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS * 4), 4);
const aBV = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS * 4), 4);
aBP.setUsage(THREE.DynamicDrawUsage); aBV.setUsage(THREE.DynamicDrawUsage);
birdGeo.setAttribute('aBP', aBP);
birdGeo.setAttribute('aBV', aBV);
birdGeo.instanceCount = BIRDS;
const birdMesh = new THREE.Mesh(birdGeo, new THREE.ShaderMaterial({
  uniforms: { ...U, uPx: { value: 0.001 } }, transparent: true, depthWrite: false,
  vertexShader: /* glsl */`
  attribute vec4 aBP, aBV;
  uniform float uPx;
  varying vec2 vQ; varying float vA, vFlap;
  void main() {
    vA = aBV.w;
    if (vA < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 P = aBP.xyz;
    vec3 V = normalize(cameraPosition - P);
    vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), V));
    // A bird spans 0.9 m, never less than six pixels.
    float s = max(0.45, length(cameraPosition - P) * uPx * 3.0);
    vQ = position.xy;
    // Mirror the shape when the bird flies left on screen.
    float dir = sign(dot(aBV.xyz, rt) + 1e-4);
    vQ.x *= dir;
    vFlap = aBP.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(P + (rt * position.x + vec3(0.0, 1.0, 0.0) * position.y * 0.8) * s, 1.0);
  }`,
  fragmentShader: /* glsl */`
  uniform vec3 uAmb, uGlowC;
  varying vec2 vQ; varying float vA, vFlap;
  // Distance from p to the segment a-b.
  float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
  void main() {
    // One wingbeat: the stroke angle runs on the flap phase; the wrist leads the tip.
    float st = sin(vFlap * 2.6), st2 = sin(vFlap * 2.6 - 0.9);
    vec2 q = vec2(abs(vQ.x), vQ.y);
    vec2 sh = vec2(0.06, 0.04);
    vec2 wrist = vec2(0.5, 0.06 + 0.38 * st);
    vec2 tip = vec2(0.98, 0.06 + 0.78 * st2 - 0.08 * (1.0 - abs(st2)));
    // Wings taper from the shoulder to the tip; body, head and a notched tail.
    float dw = min(seg(q, sh, wrist) - mix(0.075, 0.045, clamp(q.x * 2.0, 0.0, 1.0)), seg(q, wrist, tip) - mix(0.045, 0.012, clamp(q.x * 2.0 - 1.0, 0.0, 1.0)));
    float body = length((vQ - vec2(0.02, 0.0)) / vec2(0.3, 0.1)) - 1.0;
    float head = length(vQ - vec2(0.36, 0.05)) - 0.075;
    float tail = seg(vQ, vec2(-0.28, 0.0), vec2(-0.42, 0.06 + 0.04 * st)) - 0.04;
    float d = min(min(dw, body * 0.1), min(head, tail));
    float a = (1.0 - smoothstep(0.0, 0.03, d)) * vA;
    if (a < 0.02) discard;
    // The dawn behind them rims each bird: a warm grey mark, never lost in the sky.
    gl_FragColor = vec4(max(uAmb * 0.5 + uGlowC * 0.35, vec3(0.05, 0.044, 0.04)) * a, a);
  }`,
}));
birdMesh.frustumCulled = false;
birdMesh.renderOrder = 8;
birdMesh.layers.enable(MIRROR);
scene.add(birdMesh);
const birds = Array.from({ length: BIRDS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), bed: 0, up: false, t: 0, ph: Math.random(), a: 0 })) as Bird[];
let beds: Bed[] = [];
// Each launch seeds the beds and settles every bird into the reeds.
function seedBirds(f: Flight): void {
  // Beds sit 30 to 220 m out, left or right of the open lane toward the pad.
  beds = [0.05, 0.22, 0.42, 0.65, 0.88].map((u, i) => {
    const z = -(28 + 230 * Math.pow(u, 1.3));
    const side = i % 2 ? 1 : -1, lane = f.x / f.D * -z;
    const x = lane + side * (0.18 + 0.3 * Math.random()) * -z;
    return { x, z, side, d: Math.hypot(x - f.x, z - f.z), lifted: false };
  });
  birds.forEach((b, i) => {
    const bed = beds[i % beds.length];
    b.bed = i % beds.length;
    b.p.set(bed.x + (Math.random() - 0.5) * -bed.z * 0.3, 1.2, bed.z + (Math.random() - 0.5) * -bed.z * 0.25);
    b.v.set(0, 0, 0); b.up = false; b.t = 0; b.a = 0;
    // Each bird waits its own moment after the front, and picks its own way.
    b.wait = Math.pow(Math.random(), 1.6) * 3.2;
    b.turn = (Math.random() - 0.5) * 2.6;
    if (b.bed < 3) b.turn = (Math.random() < 0.5 ? -1 : 1) * (1.1 + Math.random() * 0.9);
    b.goalX = (Math.random() - 0.5) * 600;
    // Near beds wheel out to their own side and pass the eye; far beds head for the far point.
    b.near = b.bed < 3;
    b.side = bed.side;
  });
}
// Flee from the pad and climb; then flock toward a far point to the left.
const away = new THREE.Vector3(), tmpF = new THREE.Vector3(), aliV = new THREE.Vector3(), cohV = new THREE.Vector3();
function flyBirds(f: Flight, dt: number): void {
  const R = frontR(f);
  beds.forEach((bed, i) => {
    if (bed.lifted || R < bed.d) return;
    bed.lifted = true;
    wings(f, bed);
    birds.forEach(b => { if (b.bed === i) b.armed = simT + b.wait; });
  });
  // Birds take off one by one, each in its own direction, some back over the marsh.
  for (const b of birds) {
    if (b.up || !b.armed || simT < b.armed) continue;
    b.up = true; b.armed = 0;
    away.set(b.p.x - f.x, 0, b.p.z - f.z).normalize();
    const c = Math.cos(b.turn), sn = Math.sin(b.turn);
    const dx = away.x * c - away.z * sn, dz = away.x * sn + away.z * c;
    // Near birds break sideways and low, so they stay in the lens; far birds climb.
    const sp = b.near ? 2 + Math.random() * 2 : 4 + Math.random() * 5;
    b.v.set(dx * sp, b.near ? 3 + Math.random() * 2 : 4 + Math.random() * 6, dz * sp);
  }
  const farGoal = tmpF.set(f.x - f.D * 0.45, 70, -f.D * 0.3);
  const calm = reduced();
  for (const b of birds) {
    if (!b.up) continue;
    b.t += dt;
    b.ph += dt * (5.5 + 2.5 * Math.min(1, 4 / (b.t + 1)) + 1.5 * Math.sin(b.goalX));
    // Fade in at take-off; fade out after 30 s.
    b.a = Math.min(1, b.t * 3) * (1 - THREE.MathUtils.smoothstep(b.t, 22, 30));
    if (calm) { b.p.y += dt * 6; continue; }
    aliV.set(0, 0, 0); cohV.set(0, 0, 0);
    let n = 0;
    for (const o of birds) {
      if (o === b || !o.up) continue;
      const d2 = b.p.distanceToSquared(o.p);
      if (d2 > 900) continue;
      // Separation within 3 m; alignment and cohesion within 30 m.
      if (d2 < 9) b.v.addScaledVector(tmpA.subVectors(b.p, o.p), 0.6 * dt / Math.max(d2, 0.5));
      aliV.add(o.v); cohV.add(o.p); n++;
    }
    if (n) {
      b.v.addScaledVector(aliV.divideScalar(n).sub(b.v), 0.35 * dt);
      b.v.addScaledVector(cohV.divideScalar(n).sub(b.p), 0.08 * dt);
    }
    // A loose pull toward the far point, each bird's own, after a few seconds of panic.
    const pull = (b.near ? 4.5 : 1.8) * THREE.MathUtils.smoothstep(b.t, b.near ? 0.5 : 2, b.near ? 3 : 7);
    // Near birds wheel inside the lens for ten seconds, then pass the eye on their side.
    if (b.near) tmpA.set(b.side * 18 + b.goalX * 0.04, 17 + b.goalX * 0.01, b.t < 10 ? -40 : 60); else tmpA.set(farGoal.x + b.goalX, farGoal.y, farGoal.z);
    b.v.addScaledVector(tmpA.sub(b.p).normalize(), pull * dt);
    // A flutter: the path bobs with the wingbeat.
    b.v.y += Math.sin(b.ph * 0.5) * 2.5 * dt;
    const sp = b.v.length();
    const cap = b.near ? 9 : 16;
    if (sp > cap) b.v.multiplyScalar(cap / sp);
    b.p.addScaledVector(b.v, dt);
    b.p.y = Math.max(b.p.y, 1);
  }
}
function uploadBirds() {
  birds.forEach((b, i) => {
    aBP.setXYZW(i, b.p.x, b.p.y, b.p.z, b.ph);
    aBV.setXYZW(i, b.v.x, b.v.y, b.v.z, b.a);
  });
  aBP.needsUpdate = aBV.needsUpdate = true;
}

/* ---------- sound: the marsh, then a roar that arrives late ---------- */
// Every voice runs on the audio clock; each scheduled node is kept.
// Mute and a hidden tab stop them all; the birds still lift.
const kit = audioKit({ keys: new Set([' ']) });
const pend = new Set<Pending>();
const jit = (a = 0.1) => 1 + (Math.random() * 2 - 1) * a;
function track(end: number, ...nodes: Pending['nodes']): void { pend.add({ end, nodes }); }
function prune() { const now = kit.ac?.currentTime ?? 0; for (const h of pend) if (h.end < now) pend.delete(h); }
const pending = () => { prune(); return pend.size > 0; };
function stopAll() {
  for (const h of pend) for (const n of h.nodes) { try { n.stop?.(); } catch { /* not started */ } try { n.disconnect(); } catch { /* gone */ } }
  pend.clear();
  if (flight) flight.roarOn = false;
}
function filt(ac: AudioContext, type: BiquadFilterType, fr: number, q = 0.7): BiquadFilterNode { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = fr; b.Q.value = q; return b; }
// The thrust: a recorded booster roar with crackle, looped.
// It loads once, after the first gesture opens the audio context.
// null while it loads; false if it fails, and the synth band plays.
let thrust: Thrust | false | null = null, thrustP: Promise<void> | null = null;
function loadThrust(ac: AudioContext): void {
  thrustP ??= fetch('thrust.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(buf => {
    // The MP3 pads both ends with silence; the loop skips it.
    const d = buf.getChannelData(0), q = 0.002;
    let a = 0, z = d.length - 1;
    while (a < z && Math.abs(d[a]) < q) a++;
    while (z > a && Math.abs(d[z]) < q) z--;
    thrust = { buf, a: a / buf.sampleRate, z: (z + 1) / buf.sampleRate };
  }).catch(() => { thrust = false; });
}
function hiss(ac: AudioContext, t: number, dur: number, rate = 1): AudioBufferSourceNode {
  const s = ac.createBufferSource();
  s.buffer = kit.noise; s.loop = true; s.playbackRate.value = rate;
  s.start(t, Math.random() * 0.9); s.stop(t + dur);
  return s;
}
// The marsh bed: a reed rustle that follows the sway, and bird chirps.
let bed: { src: AudioBufferSourceNode; g: GainNode } | null = null, nextChirp = 0, hushUntil = 0;
function marsh(ac: AudioContext): void {
  if (bed) return;
  const src = ac.createBufferSource(), hp = filt(ac, 'highpass', 2600), lp = filt(ac, 'lowpass', 7000), g = ac.createGain();
  src.buffer = kit.noise; src.loop = true; src.playbackRate.value = 0.8;
  g.gain.value = 0;
  src.connect(hp).connect(lp).connect(g).connect(kit.out as AudioNode);
  src.start();
  bed = { src, g };
}
// A short FM chirp: a bird two to three kilohertz high.
function chirp(ac: AudioContext, t: number): void {
  const o = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain(), pan = ac.createStereoPanner();
  const f0 = 2200 * jit(0.2);
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.5, t + 0.08);
  m.frequency.value = 40 * jit(0.3); mg.gain.value = 300;
  m.connect(mg).connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.03, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  pan.pan.value = Math.random() * 1.6 - 0.8;
  o.connect(g).connect(pan).connect(kit.out as AudioNode);
  // Some calls repeat once or twice.
  const reps = Math.random() < 0.5 ? 1 : 2;
  o.start(t); m.start(t); o.stop(t + 0.14 * reps + 0.05); m.stop(t + 0.14 * reps + 0.05);
  if (reps > 1) {
    g.gain.setValueAtTime(0.0001, t + 0.14);
    g.gain.exponentialRampToValueAtTime(0.025, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  }
  track(t + 0.4, o, m);
}
// Keep the bed in step with the scene; called each tick.
function soundBed() {
  const ac = kit.live();
  if (!ac) return;
  marsh(ac);
  loadThrust(ac);
  if (!bed) return;
  const now = ac.currentTime;
  bed.g.gain.setTargetAtTime(0.012 * pace * (0.6 + 0.4 * Math.abs(Math.sin(simT * 0.9))), now, 0.3);
  // A roar that could not start (asleep, interrupted) starts when it can.
  if (flight && !flight.roarOn) roar(flight, Math.max(0, simT - flight.start - delayOf(flight)));
  if (pace > 0.2 && simT > hushUntil && now > nextChirp) {
    if (nextChirp > 0) chirp(ac, now + 0.05);
    nextChirp = now + 6 + Math.random() * 6;
  }
}
// Wings: amplitude-modulated noise from the bed that lifts, heard after its delay.
function wings(f: Flight, bed0: Bed): void {
  hushUntil = simT + 10;
  const ac = kit.live();
  if (!ac) return;
  const d = Math.hypot(bed0.x - camera.position.x, bed0.z - camera.position.z), t = ac.currentTime + d / C_SOUND;
  const s = hiss(ac, t, 2.2, 1.3), bp = filt(ac, 'bandpass', 1300 * jit(0.2), 0.9), am = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
  lfo.frequency.value = 16 * jit(0.2); lg.gain.value = 0.5; am.gain.value = 0.5;
  lfo.connect(lg).connect(am.gain);
  const lvl = 0.12 * Math.min(1, 300 / d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(lvl, t + 0.15);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
  s.connect(bp).connect(am).connect(g).connect(kit.out as AudioNode);
  lfo.start(t); lfo.stop(t + 2.2);
  track(t + 2.3, s, lfo);
}
// The roar: a broad band, a sub under 40 Hz, and crackle; the low-pass falls as it climbs.
// off says how far into the roar to begin, so a resume picks up mid-roar.
function roar(f: Flight, off = 0): void {
  const ac = kit.live();
  // A roar that has already ended never plays again.
  if (!ac || f.roarOn || off >= PRE + 53) return;
  // The roar waits for the recording; the tick tries again.
  loadThrust(ac);
  if (thrust === null) return;
  f.roarOn = true;
  const delay = delayOf(f), lead = Math.max(0, f.start + delay - simT);
  const t = ac.currentTime + lead, L = PRE + 56 - off, k = f.k.flame;
  const lvl = 0.5 * k * Math.min(1.3, 2000 / f.D);
  // A resume starts at the level the full curve has reached by then.
  const fade = off > 6 ? 0.25 + 0.75 * Math.exp(-(off - 6) / 18) : 1;
  // The recorded thrust replaces the noise band once it loads.
  // Three kilometres of air take the highs; the low end carries.
  const s = thrust ? ac.createBufferSource() : hiss(ac, t, L + 1, 0.45), lp = filt(ac, 'lowpass', 1500), g = ac.createGain();
  const ls = ac.createBiquadFilter();
  ls.type = 'lowshelf'; ls.frequency.value = 160; ls.gain.value = 9;
  if (thrust) {
    s.buffer = thrust.buf; s.loop = true; s.loopStart = thrust.a; s.loopEnd = thrust.z;
    // Played slow, the crackle turns to a deep rumble; Heavy goes deepest.
    s.playbackRate.value = (f.kind === 'heavy' ? 0.6 : f.kind === 'small' ? 0.78 : 0.68) * jit(0.03);
    s.start(t, thrust.a + Math.random() * (thrust.z - thrust.a) * 0.8); s.stop(t + L + 1);
  }
  // Swell over 2 s, hold, then fade with distance until cut-off.
  const swell = Math.max(0.05, 2 - off);
  g.gain.setValueAtTime(0.0001, t);
  // The recording runs hotter than the noise band, more so with the shelf.
  const gl = lvl * (thrust ? 0.45 : 1);
  g.gain.exponentialRampToValueAtTime(gl * fade, t + swell);
  g.gain.setTargetAtTime(gl * 0.25, t + swell + Math.max(0, 4 - off), 18);
  g.gain.setTargetAtTime(0.0001, t + L - 3, 1.2);
  lp.frequency.setValueAtTime(Math.max(380, 1500 * Math.exp(-off / 20)), t);
  lp.frequency.exponentialRampToValueAtTime(380, t + Math.max(1, 30 - off));
  s.connect(ls).connect(lp).connect(g).connect(kit.out as AudioNode);
  // The sub: a low drone with a slow wobble.
  const o = ac.createOscillator(), og = ac.createGain();
  o.frequency.value = 33 * jit(0.05);
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(lvl * 0.9, t + swell);
  og.gain.setTargetAtTime(0.0001, t + swell + 6, 8);
  o.connect(og).connect(kit.out as AudioNode);
  o.start(t); o.stop(t + L);
  // Crackle: random thumps, the signature of rocket noise, low with distance.
  const cb = ac.createBuffer(1, Math.round(ac.sampleRate * 2), ac.sampleRate), cd = cb.getChannelData(0), cl = Math.round(ac.sampleRate * 0.008);
  for (let n = 0; n < 140; n++) {
    const at = Math.floor(Math.random() * (cd.length - cl)), amp = Math.pow(Math.random(), 2);
    for (let i = 0; i < cl; i++) cd[at + i] += (Math.random() * 2 - 1) * amp * (1 - i / cl);
  }
  const c = ac.createBufferSource(), cbp = filt(ac, 'bandpass', 240, 0.7), cg = ac.createGain();
  c.buffer = cb; c.loop = true; c.playbackRate.value = jit(0.1);
  cg.gain.setValueAtTime(0.0001, t);
  // The recording has its own crackle; the clicks only edge it.
  cg.gain.exponentialRampToValueAtTime(lvl * (thrust ? 0.6 : 0.9), t + swell);
  cg.gain.setTargetAtTime(0.0001, t + swell + 3, 9);
  c.connect(cbp).connect(cg).connect(kit.out as AudioNode);
  c.start(t); c.stop(t + L);
  track(t + L + 1, s, o, c);
}
// Booster separation: a faint double thud, heard after its delay.
function thud(f: Flight): void {
  const ac = kit.live();
  if (!ac) return;
  // The thud comes from wherever the rocket is now, after its compressed delay.
  const t = ac.currentTime + tmpB.set(U.uFlame.value.x, U.uFlame.value.y, U.uFlame.value.z).distanceTo(camera.position) / C_SOUND / 6;
  for (const dt of [0, 0.18 * jit(0.2)]) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(70 * jit(0.1), t + dt); o.frequency.exponentialRampToValueAtTime(35, t + dt + 0.25);
    g.gain.setValueAtTime(0.0001, t + dt);
    g.gain.exponentialRampToValueAtTime(0.06, t + dt + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.4);
    o.connect(g).connect(kit.out as AudioNode);
    o.start(t + dt); o.stop(t + dt + 0.45);
    track(t + dt + 0.5, o);
  }
}
// Sound on mid-flight picks the roar up where the timeline is.
sound.onChange(on => {
  if (!on) { stopAll(); return; }
  if (flight) setTimeout(() => { if (flight) roar(flight, Math.max(0, simT - flight.start - delayOf(flight))); }, 60);
});

/* ---------- K2: bloom ---------- */
// Bloom on a float target; only bright sources cross the threshold.
function makeBloom(strength: number, radius: number, threshold: number): UnrealBloomPass {
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), strength, radius, threshold);
  const full = bloom.setSize.bind(bloom);
  // Full size on High, 0.7 on Standard, half on the ladder's rung 2.
  bloom.setSize = (w, h) => { const m = rung >= 2 ? 0.5 : quality() === 'high' ? 1 : 0.7; full(Math.max(1, w * m), Math.max(1, h * m)); };
  // The stock blur has sigma equal to its radius: a near box, so bright stars bloom square.
  // A sigma of radius / 2.5 gives each layer a round falloff.
  for (const m of bloom.separableBlurMaterials) {
    // r187 types defines as unknown; UnrealBloomPass sets KERNEL_RADIUS to a number.
    const r = Number(m.defines.KERNEL_RADIUS), sg = r / 2.5;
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

/* ---------- K2: grade ---------- */
// Linear grade before tone mapping: haze lift, vignette, fixed grain.
// New here: uBox draws letterbox bars at 2.39 to 1.
function makeGrade({ tint, vig, vigIn, grain }: GradeOptions): ShaderPass {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uTint: { value: new THREE.Vector3(...tint) },
      uVig: { value: vig },
      uVigIn: { value: vigIn },
      uGrain: { value: grain },
      uSeed: { value: 0 },
      uBox: { value: 0 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform vec3 uTint;
    uniform float uVig, uVigIn, uGrain, uBox, uSeed;
    varying vec2 vUv;
    // An integer hash per pixel; float hashes draw faint stripes here.
    float h(vec2 p) {
      uvec2 q = uvec2(p);
      uint n = (q.x * 1597334677u) ^ (q.y * 3812015801u);
      n *= 1597334677u; n ^= n >> 16; n *= 2246822519u; n ^= n >> 13;
      return float(n) / 4294967295.0;
    }
    void main() {
      // A faint colour fringe toward the frame edge, as a real lens has.
      vec2 cq = vUv - 0.5;
      float ca = dot(cq, cq) * 0.006;
      vec3 c = vec3(texture2D(tDiffuse, vUv + cq * ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - cq * ca).b) + uTint;
      // Split tone: cool shadows, warm highlights.
      float l0 = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= mix(vec3(0.9, 0.97, 1.12), vec3(1.1, 1.0, 0.88), smoothstep(0.0, 0.5, sqrt(max(l0, 0.0))));
      vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
      c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      // Film grain moves with the seed; the exposure holds steady.
      vec2 gp = gl_FragCoord.xy + vec2(uSeed * 37.0, uSeed * 91.0);
      c *= 1.0 + (h(gp) - 0.5) * uGrain * (1.2 - 0.6 * smoothstep(0.0, 0.3, lum)) * 2.0;
      // Bars cover what lies outside a 2.39 frame; tall stages get none.
      float bar = max(0.0, 0.5 - 0.5 * (uRes.x / uRes.y) / 2.39);
      if (uBox > 0.5 && (vUv.y < bar || vUv.y > 1.0 - bar)) c = vec3(0.0);
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
  });
}
/* ---------- end K2 ---------- */

/* ---------- bokeh: depth of field on three.js's BokehShader2 ---------- */
// Focus sits on the pad. Only what lies nearer blurs; the distance stays sharp.
// Fixed ring taps with no per-pixel turn, so discs read as discs, not grain.
// Eight depth probes widen the gather, so a near reed bleeds over the sky.
// Patches to the addon: a near-only blur in dioptres; no tone map mid-chain.
function makeDof() {
  const fs = BokehShader.fragmentShader
    .replace(/float blur = 0\.0;[\s\S]*?blur = clamp\(blur,0\.0,1\.0\);/, 'float blur = nearBlur(vUv);')
    .replace('void main() {', `
    uniform float uK, uCapPx;
    // Blur in pixels: uK per dioptre nearer than the focus, capped; far points stay at zero.
    float cocPx(float d) { return min(uK * max(1.0 / max(d, 0.5) - 1.0 / focalDepth, 0.0), uCapPx); }
    float cocAt(vec2 uv) { return cocPx(linearize(texture2D(tDepth, uv).x)); }
    // The widest blur within a cap radius, as a fraction of the cap.
    float nearBlur(vec2 uv) {
      float r = cocPx(linearize(depthblur ? bdepth(uv) : texture2D(tDepth, uv).x));
      vec2 px = uCapPx / vec2(textureWidth, textureHeight);
      for (int j = 0; j < 8; j++) {
        float a = float(j) * 0.7854, rj = (j < 4) ? 1.0 : 0.5;
        r = max(r, cocAt(uv + vec2(cos(a), sin(a)) * rj * px));
      }
      return r / max(uCapPx, 1e-3);
    }
    void main() {`)
    .replace('#include <tonemapping_fragment>', '')
    .replace('#include <colorspace_fragment>', '');
  const pass = new ShaderPass({
    defines: { RINGS: 5, SAMPLES: 4 },
    uniforms: { ...BokehShader.uniforms, uK: { value: 72 }, uCapPx: { value: 14 } },
    vertexShader: BokehShader.vertexShader,
    fragmentShader: fs,
  }, 'tUnused');
  const u = pass.uniforms;
  u.shaderFocus.value = false; u.manualdof.value = false; u.showFocus.value = false; u.vignetting.value = false;
  // A steady pattern: no noise, a 3x3 depth tap to settle the reed edges.
  u.noise.value = false; u.dithering.value = 0.0001; u.depthblur.value = true;
  u.bias.value = 0.5; u.fringe.value = 0.4; u.threshold.value = 0.5; u.gain.value = 2;
  u.znear.value = camera.near; u.zfar.value = camera.far;
  pass.material.depthTest = false;
  pass.material.depthWrite = false;
  // The pass reads the scene and its depth from sceneRT, not from the composer's buffers.
  const render = pass.render.bind(pass);
  pass.render = (r: THREE.WebGLRenderer, wb: THREE.WebGLRenderTarget, rb: THREE.WebGLRenderTarget, dt: number, mask: boolean) => { if (!sceneRT) return; u.tColor.value = sceneRT.texture; u.tDepth.value = sceneRT.depthTexture; render(r, wb, rb, dt, mask); };
  return pass;
}
// Taps: rings x samples. Standard 5 x 4 (60 taps), High 6 x 5 (105), rung 2 and under 3 x 3 (18).
function dofTaps() {
  const [R, S] = rung >= 2 ? [3, 3] : quality() === 'high' ? [6, 5] : [5, 4];
  const d = dofPass.material.defines;
  if (d.RINGS === R && d.SAMPLES === S) return;
  d.RINGS = R; d.SAMPLES = S;
  dofPass.material.needsUpdate = true;
}

/* ---------- post chain ---------- */
const POST: GradeOptions & { bloom: Vec3 } = { bloom: [0.5, 0.5, 1.2], tint: [0.0008, 0.0009, 0.0016], vig: 0.5, vigIn: 0.4, grain: 0.075 };
// The scene renders into its own target with depth, as Wind farm does.
// A depth texture keeps its first size, so a resize builds a fresh target.
let sceneRT: THREE.WebGLRenderTarget | null = null;
function makeSceneRT(w: number, h: number): void {
  sceneRT?.depthTexture?.dispose();
  sceneRT?.dispose();
  sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h) });
}
makeSceneRT(2, 2);
const composer = new EffectComposer(renderer);
const dofPass = makeDof();
// Blur scale in pixels; the focus in dioptres, so a rack eases evenly.
let dofK = 80, dofCap = 13, focusD = 1 / 2000, focusTo = 1 / 2000;
// Autofocus: the rocket in flight; else wherever the frame's centre meets the ground.
const fwdA = new THREE.Vector3();
function autofocus(dt: number): void {
  // Focus sits at the pad: the near edge of the pool and the reeds in front of it blur.
  // In flight the focus never sits beyond the rocket, so the rocket stays sharp.
  let d = PAD;
  if (flight) d = Math.min(d, camera.position.distanceTo(rp));
  // The Focus slider overrides: 5 m at its first step, the pad at its end.
  const mf = ui.setting('focus').value;
  if (mf > 0.005) d = 5 * Math.pow(PAD / 5, mf);
  focusTo = 1 / d;
  focusD += (focusTo - focusD) * (1 - Math.exp(-dt * (reduced() ? 20 : 2.5)));
}
composer.addPass(dofPass);
const orbPass = makeOrbs();
composer.addPass(orbPass);
const bloomPass = makeBloom(...POST.bloom);
composer.addPass(bloomPass);
const grade = makeGrade(POST);
composer.addPass(grade);
composer.addPass(new OutputPass());

/* ---------- frame and draw ---------- */
let size = { w: 1, h: 1, dpr: 1 };
// The look offset from a drag, in radians.
const look = { yaw: 0, pitch: 0 };
// The drag sets a target; the view eases to it, as on a fluid head.
const lookTo = { yaw: 0, pitch: 0 };
function easeLook(dt: number): void {
  const e = 1 - Math.exp(-dt * (reduced() ? 30 : 7));
  look.yaw += (lookTo.yaw - look.yaw) * e;
  look.pitch += (lookTo.pitch - look.pitch) * e;
}
let baseUp = 0;
// The follow view keeps the rocket a third down from the top.
function aimFollow(dt: number): void {
  let tp = 0, ty = 0;
  if (follow && flight) {
    const p = U.uFlame.value, dx = p.x - camera.position.x, dz = p.z - camera.position.z;
    const elev = Math.atan2(p.y - EYE, Math.hypot(dx, dz));
    tp = THREE.MathUtils.clamp(elev - baseUp - Math.atan(0.3 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) - look.pitch, 0, 1.0);
    ty = -Math.atan2(dx, -dz) * 0.6;
  }
  const e = 1 - Math.exp(-dt * (reduced() ? 6 : 2.6));
  auto.pitch += (tp - auto.pitch) * e;
  auto.yaw += (ty - auto.yaw) * e;
}
// The flame's glow goes in the post pass as an orb.
// The streak flares at ignition, then holds faint while the engine burns.
const streak: Vec2 = [0, 0.35];
function orbList(): OrbSpec[] {
  if (!flight || U.uFlame.value.w <= 0.01) return [];
  streak[0] = flight.flash * 0.5 + Math.min(flight.engine, 1) * 0.05;
  return [{ pos: tmpB.set(U.uFlame.value.x, U.uFlame.value.y, U.uFlame.value.z), color: [1, 0.6, 0.3], size: 0.4 + 0.4 * U.uAir.value + flight.flash * 2.5, k: U.uFlame.value.w * (0.12 + 0.3 * U.uAir.value), streak }];
}
// The horizon sits low: the climb needs a tall sky.
function frame() {
  const portrait = size.w < size.h;
  placeGantry(padX());
  // A wide lens takes in the whole sweep of the marsh; the horizon sits on the lower third.
  const fov = portrait ? 66 : 50;
  camera.aspect = size.w / size.h;
  const hf = portrait ? 0.76 : 0.7;
  // The launch zoom narrows the lens; the horizon holds its place in the frame.
  camera.fov = fov * cam.zoom;
  baseUp = Math.atan((2 * hf - 1) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  // A hand on the camera: a slow, tiny wobble while the scene is awake. No launch shake.
  const wk = reduced() ? 0 : pace, t = simT;
  const wy = wk * (0.0026 * Math.sin(t * 0.61) + 0.0012 * Math.sin(t * 1.73 + 1.3) + 0.0005 * Math.sin(t * 4.9 + 0.3));
  const wp = wk * (0.002 * Math.sin(t * 0.83 + 0.4) + 0.001 * Math.sin(t * 2.11) + 0.0005 * Math.sin(t * 6.3 + 2.1));
  const wr = wk * (0.0014 * Math.sin(t * 0.47 + 2.0) + 0.0004 * Math.sin(t * 3.7));
  camera.rotation.set(baseUp + look.pitch + auto.pitch + wp, look.yaw + auto.yaw + wy, wr);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  // Rung 1 of the ladder drops the pixel ratio; rung 2 shrinks the mirror.
  size = { w, h, dpr: pixelRatio(w, h, { maxDpr: 1.5, budget: 1.6e6, low: rung >= 1 }) };
  renderer.setPixelRatio(size.dpr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(size.dpr);
  composer.setSize(w, h);
  makeSceneRT(Math.round(w * size.dpr), Math.round(h * size.dpr));
  const m = rung >= 2 ? 0.35 : quality() === 'high' ? 0.75 : 0.5;
  mirrorRT.setSize(Math.max(1, Math.round(w * size.dpr * m)), Math.max(1, Math.round(h * size.dpr * m)));
  grade.uniforms.uRes.value.set(w * size.dpr, h * size.dpr);
  dofPass.uniforms.textureWidth.value = w * size.dpr;
  dofPass.uniforms.textureHeight.value = h * size.dpr;
  dofTaps();
  birdMesh.material.uniforms.uPx.value = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / h;
  dofK = 80 * h * size.dpr / 800;
  dofCap = 13 * h * size.dpr / 800;
  starMat.uniforms.uRes.value.set(w * size.dpr, h * size.dpr);
  starMat.uniforms.uDpr.value = size.dpr;
  // Rung 3 thins the reeds.
  plantReeds(rung >= 3 ? 3000 : quality() === 'high' ? 6000 : 4500);
  plantFar(rung >= 3 ? 4000 : quality() === 'high' ? 12000 : 9000);
  frame();
  draw();
}
// A page that loads hidden may get no visibility event before input.
let visible = !document.hidden;
let grainTick = 0, drawN = 0;
let compiled = false, lastSimDraw = 0;
function draw() {
  // Nothing draws before the shaders compile behind the intro.
  if (!visible || !compiled) return;
  drawN++;
  commitStars();
  updateGround(Math.min(0.1, simT - lastSimDraw));
  lastSimDraw = simT;
  renderMirror();
  // The scene, with depth, into sceneRT; the post chain starts from there.
  renderer.setRenderTarget(sceneRT);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  placeOrbs(orbPass, orbList());
  // Focus sits at the pad, or where the Focus slider puts it.
  const du = dofPass.uniforms;
  du.focalDepth.value = 1 / focusD;
  // A longer lens has a shallower field: the blur grows with the square of the zoom.
  const zk = 1 / Math.pow(cam.zoom, 2);
  const ap = ui.setting('aperture').value;
  // The focus hunt opens the near blur only; the distance never softens.
  du.uK.value = dofK * zk * ap * (1 + cam.hunt * 1.5);
  du.uCapPx.value = dofCap * Math.sqrt(zk) * Math.max(0.2, Math.sqrt(ap)) * (1 + cam.hunt * 0.5);
  du.maxblur.value = du.uCapPx.value / Number(dofPass.material.defines.RINGS);
  du.gain.value = 2 * ui.setting('glow').value;
  // The grain reseeds every second drawn frame: alive, not fizzing.
  if (!reduced() && (++grainTick & 1)) grade.uniforms.uSeed.value = (grade.uniforms.uSeed.value % 997) + 1;
  composer.render();
}

/* Frame loop: 30 fps, idle or not; it sleeps 60 s after the last input. */
// QA can shorten the sleep with ?sleep=<ms>.
const SLEEP = +(new URLSearchParams(location.search).get('sleep') as string) || 60000;
// One film frame in ms; nap holds a drifting wait.
const FRAME = 1000 / 30;
let nap = 0;
let raf = 0, lastT = 0, lastDraw = 0, lastInput = performance.now(), pace = reduced() ? 0 : 1, simT = 0;
const busy = () => !!press || !!flight || gFluid.live || gsap.isTweening(cam) || Math.abs(focusTo - focusD) > 2e-5 || birds.some(b => b.up && b.a > 0.01) || simT < lastDeath || Math.abs(auto.pitch) + Math.abs(auto.yaw) > 1e-3 || Math.abs(lookTo.yaw - look.yaw) + Math.abs(lookTo.pitch - look.pitch) > 1e-4;
function tick(now: number): void {
  raf = 0;
  if (!visible || document.hidden) { lastT = 0; return; }
  const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0;
  lastT = now;
  // Ambient sway eases out over 2 s once idle; reduced motion holds it still.
  // A flight in the air keeps the scene awake.
  const awake = !reduced() && (!!flight || now - lastInput < SLEEP);
  pace = awake ? Math.min(1, pace + dt / 2) : Math.max(0, pace - dt / 2);
  const lively = busy();
  try {
    simT += dt;
    U.uTime.value = simT;
    U.uSway.value = pace;
    if (flight) flyTo(flight);
    aimFollow(dt);
    easeLook(dt);
    autofocus(dt);
    // The film runs at 30 frames a second: every second tick of a 60 Hz screen.
    if (now - lastDraw >= FRAME - 2) {
      frame();
      draw();
      watch(now, lively);
      // Step the clock by whole film frames, so 60 Hz screens hold an even cadence.
      lastDraw = now - lastDraw > FRAME * 3 ? now : lastDraw + FRAME;
    }
  } finally {
    soundBed();
    if (visible && lively) raf = requestAnimationFrame(tick);
    // While drifting, wait for the next film frame before asking for one.
    else if (visible && pace > 0) { raf = -1; nap = setTimeout(() => { nap = 0; raf = requestAnimationFrame(tick); }, Math.max(0, lastDraw + FRAME - 18 - performance.now())); }
    else { lastT = 0; draw(); kit.rest(() => !busy() && !pending()); }
  }
}
function wake() {
  lastInput = performance.now();
  // Input cuts a drifting wait short.
  if (nap) { clearTimeout(nap); nap = 0; raf = 0; }
  if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
}
/* Performance ladder: slow frames step quality down a rung, never back up. */
let watchFrom = 0, watchN = 0, watchSum = 0, prevDraw = 0;
function watch(now: number, lively: boolean): void {
  const gap = now - prevDraw;
  prevDraw = now;
  if (gap > 200) { watchFrom = now; watchN = watchSum = 0; return; }
  if (!watchFrom) watchFrom = now;
  if (now - watchFrom < 4000) return;
  watchN++; watchSum += gap;
  if (watchN < 2 || now - watchFrom < 6000) return;
  // Frames come every 33 ms by design; past 50 is slow.
  if (watchSum / watchN > (lively ? 50 : 90) && rung < 3) { rung++; resize(); }
  watchFrom = now - 4000; watchN = watchSum = 0;
}
whenVisible(stage, vis => {
  visible = vis;
  // A hidden tab cancels pending sounds; on return the roar picks up from the timeline.
  if (!vis) {
    cancelAnimationFrame(raf); clearTimeout(nap); raf = 0; nap = 0; lastT = 0; stopAll();
    if (bed) bed.g.gain.value = 0;
    kit.ac?.suspend()?.catch(() => {});
    return;
  }
  if (flight) roar(flight, Math.max(0, simT - flight.start - delayOf(flight)));
  draw();
  wake();
});
new ResizeObserver(() => resize()).observe(stage);
onQuality(() => resize());
onReducedChange(on => { starMat.uniforms.uSteady.value = on ? 1 : 0; PU.uShear.value = on ? 0 : 1; wake(); });

/* Pointer: a press turns into a look drag after 8 px; a short release is a tap. */
let press: Press | null = null;
stage.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  stage.setPointerCapture(e.pointerId);
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: lookTo.yaw, pitch: lookTo.pitch, at: performance.now(), drag: false };
  wake();
});
stage.addEventListener('pointermove', e => {
  if (!press || e.pointerId !== press.id) return;
  const dx = e.clientX - press.x, dy = e.clientY - press.y;
  if (!press.drag && Math.hypot(dx, dy) > 8) { press.drag = true; stage.classList.add('held'); }
  if (!press.drag) return;
  // One stage height of travel turns the view by the lens angle.
  const k = THREE.MathUtils.degToRad(camera.fov) / size.h;
  lookTo.yaw = THREE.MathUtils.clamp(press.yaw + dx * k, -0.32, 0.32);
  lookTo.pitch = THREE.MathUtils.clamp(press.pitch + dy * k, -0.2, 0.5);
});
const end = (e: PointerEvent): void => {
  if (!press || e.pointerId !== press.id) return;
  const tap = e.type === 'pointerup' && !press.drag && performance.now() - press.at < 260;
  press = null;
  stage.classList.remove('held');
  if (tap) start();
  wake();
};
stage.addEventListener('pointerup', end);
stage.addEventListener('pointercancel', end);
stage.addEventListener('lostpointercapture', end as EventListener);
// Space launches; the shell ignores it while a sheet has focus.
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat || (e.target as HTMLElement).closest?.('input, button')) return;
  e.preventDefault();
  if (flight) snapZoom(!zoomed); else act.launch();
});

function setBox(on: boolean): void { grade.uniforms.uBox.value = on ? 1 : 0; draw(); }
function setLens() {
  dofPass.uniforms.pentagon.value = ui.setting('shape').value === 'pentagon';
  draw();
}

/* QA hooks: Dawn, the sim clock, a jump along a flight. Not for the UI. */
window.__qa = {
  dawn(v) { opts.dawn = v; setDawn(); draw(); },
  simT: () => simT,
  draws: () => drawN,
  light: () => ({ amb: U.uAmb.value.toArray(), glow: U.uGlowC.value.toArray() }),
  birds: () => birds.filter(b => b.up).map(b => [b.bed, Math.round(b.p.x), Math.round(b.p.y), Math.round(b.p.z), +b.a.toFixed(2)]),
  flightT: () => (flight ? simT - flight.start - PRE : null),
  // Jump the flight to T+t seconds: the clock, the timeline and the trail catch up.
  jump(t) { if (!flight) return; const te = Math.max(0, t + PRE); simT = flight.start + te; flight.lastSim = simT; frame(); draw(); },
};

/* ---------- ready ---------- */
// The intro holds until shaders compile and the first frame draws.
dawn(dawnDeg(opts.dawn));
buildBanks();
buildShore(PAD);
setBox(ui.setting('letterbox').value);
setLens();
resize();
renderer.compileAsync(scene, camera).then(() => {
  compiled = true;
  draw();
  canvas.classList.add('on');
  markReady();
  wake();
}, () => { compiled = true; draw(); canvas.classList.add('on'); markReady(); });
