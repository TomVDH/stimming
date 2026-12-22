import { initPage, audioKit, sound, whenVisible, reduced, onReducedChange, onQuality, pixelRatio } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import '../../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FOG_VOLUME } from '../../shared/fogvolume.js';
import { FOGBANKS_FX } from '../../shared/fog-fx.js';
import { SEA_FX } from '../../shared/water-fx.js';
import { createWaterscape, FOAM_PARTS } from '../../shared/waterscape.js';
import { makeSeaSkyUniforms } from '../../shared/ocean-sky.js';
import { fxRows, fxValues } from '../../shared/fxrows.js';
import { createTrail, LENGTH as WAKE_L, SEGMENTS as WAKE_SEG } from './trail';

type Vec3 = [number, number, number];
interface Turbine {
  x: number; z: number; s: number; ang: number; omega: number; pitch: number;
  feathered: boolean; jit: number; ph: number; cut: number; wake?: boolean; plume: number;
}
interface Shot { pos: Vec3; yaw: number; pitch: number; f: number; exp: number; }

const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
let markReady!: () => void;
const firstFrame = new Promise<void>(r => (markReady = r));
// The intro holds until the page, the font and the first frame are ready.
const loaded = new Promise<Event | void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, Promise.race([firstFrame, wait(8000)])]) });

const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- settings ---------- */
// Settings persist per browser; storage is optional.
const saved = (k: string) => { try { return localStorage.getItem(`stimming.windfarm.${k}`); } catch { return null; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(`stimming.windfarm.${k}`, String(v)); } catch { /* storage is optional */ } };
const VIEWS = ['Rows', 'Foot', 'Above', 'Across', 'Hub', 'Grid'];
// The bar offers Rows and Across; the other views wait, parked.
const PICKS = ['Rows', 'Across'];
const opts = {
  // The toy always opens on Rows.
  view: 0,
  wind: (() => { const v = +saved('wind')!; return saved('wind') == null || isNaN(v) ? 9 : clamp(v, 0, 30); })(),
  fog: saved('fog') === 'light' ? 'light' : 'thick',
  // The old bar stored 'on'; the shell stores '1'.
  lbox: ['on', '1'].includes(saved('lbox') as string),
};
const fog = fxValues(FOGBANKS_FX, 'windfarm');
const water = fxValues(SEA_FX, 'windfarm');
let seaDirty = true;
// The shell builds every control from this one spec.
// Handlers bind once the scene is up; early input does nothing.
const act: { view: (v: string) => void; wind: (v: number) => void; gust: () => void; fog: (v: string) => void; lbox: (v: boolean) => void } = { view() {}, wind() {}, gust() {}, fog() {}, lbox() {} };
const ui = initPage({ id: 'windfarm', bar: {
  choice: { label: 'View', value: 'Rows', options: [
    { value: 'Rows', label: 'Rows' },
    { value: 'Across', label: 'Across' },
  ], onPick: v => act.view(v) },
  slider: { label: 'Wind', min: 0, max: 30, step: 0.1, value: opts.wind, onInput: v => act.wind(v) },
  actions: [{ verb: 'gust', onPress: () => act.gust() }],
  dev: [
    ...fxRows(FOGBANKS_FX, fog, () => wake()),
    ...fxRows(SEA_FX, water, () => { seaDirty = true; wake(); }, {
      only: ['weather', 'waves', 'seaChop', 'lean', 'lulls', 'curve', 'deep', 'foam', 'foamCrest', 'foamLull', 'foamLod', 'spray',
        ...FOAM_PARTS.filter(k => k !== 'fieldFoam').map(k => `fp_${k}`)],
    }),
  ],
  settings: [
    { type: 'choice', id: 'fog', label: 'Fog', value: opts.fog, persist: true, options: [
      { value: 'light', label: 'Light' }, { value: 'thick', label: 'Thick' },
    ], onPick: v => act.fog(v) },
    { type: 'toggle', id: 'lbox', label: 'Letterbox', value: opts.lbox, persist: true, onToggle: v => act.lbox(v) },
  ],
  quality: true,
  keys: [['click', 'send a gust'], ['hold', 'build a storm'], ['drag', 'look around'], ['space', 'send a gust']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Send a gust down the rows'], ['hold', 'Build a storm'], ['release', 'Calm the storm'], ['drag', 'Look around'],
    ['space', 'Send a gust'], ['space', 'Hold to build a storm'], ['← →', 'Change the view']],
} });
opts.fog = ui.setting('fog').value;
opts.lbox = ui.setting('lbox').value;
let reduce = reduced();
// Scene tuning: each value scales one part of the look; ?tune opens a panel.
const TUNE0: Record<string, number> = { focus: 1, aperture: 0.32, blades: 0, oval: 1, rim: 0, cat: 0, lampW: 3, lampT: 0.25, strikes: 1, strikeR: 1, bloom: 0.42, streaks: 0.3, exposure: 1, grain: 0.8, fog: 1, wakes: 1 };
const TUNING = new URLSearchParams(location.search).has('tune');
const TUNE: Record<string, number> = { ...TUNE0, ...(TUNING ? (() => { try { return JSON.parse(saved('tune') as string) || {}; } catch { return {}; } })() : {}) };

/* ---------- look ---------- */
// Colours are linear light: a cold, murky night.
const LOOK: Record<'zen' | 'hor' | 'fog' | 'sun' | 'deep' | 'paint' | 'red', Vec3> = {
  zen: [0.007, 0.014, 0.029], hor: [0.02, 0.03, 0.045],
  fog: [0.017, 0.032, 0.054], sun: [0.115, 0.179, 0.255],
  deep: [0.001, 0.003, 0.006], paint: [0.24, 0.28, 0.34],
  red: [1, 0.016, 0.003],
};

/* ---------- farm ---------- */
// A loose scatter of turbines, composed for the Rows lens.
// Each one takes a place across the Rows frame and a depth; its spot at sea follows.
function rand(i: number) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
// Rotors face the wind; it blows from the sea camera's side into the farm.
// Rows looks along +x, so the farm and the sea share a wind heading of 0.35 radians.
const YAW = -Math.PI / 2 - 0.35;
const WIND_DIR: [number, number] = [-Math.sin(YAW), -Math.cos(YAW)];
// The Rows frame spans this much sideways per metre of depth.
const SPAN = 1 / 4.45;
const N_TURB = 22, MIN_GAP = 520, NEAR_D = 1700, FAR_D = 13000;
// Leave room between the first rotors for the distant rows.
const PLACED = [[0.245, NEAR_D], [0.64, 2590], [0.89, 3250], [0.435, 4110], [0.065, 4560]];
const farm: Turbine[] = [];
function addTurbine(fx: number, d: number, k: number) {
  const x = d, z = (fx - 0.5) * SPAN * d;
  farm.push({
    x, z,
    // Distance downwind, for gust fronts.
    s: x * WIND_DIR[0] + z * WIND_DIR[1],
    ang: rand(k + 7) * 2.094, omega: 0, pitch: 0.06, feathered: false, plume: 0,
    // No two rotors share a speed, a gust phase or a stopping angle.
    jit: 0.96 + 0.08 * rand(k + 13), ph: rand(k + 17) * 9,
    // Each machine cuts out at its own speed near 25 m/s, so they stop one by one.
    cut: 25 + (rand(k + 19) - 0.5) * 3.2,
  });
}
PLACED.forEach(([fx, d], i) => addTurbine(fx, d, 900 + i));
for (let k = 1; farm.length < N_TURB && k < 4000; k++) {
  // Depths spread evenly on a log scale, so each step back holds the same count.
  const d = 4800 * Math.pow(FAR_D / 4800, rand(k * 3 + 1));
  // A golden-ratio step spreads them evenly across the frame, with no gap.
  const fx = -0.22 + 1.54 * ((k * 0.6180339887 + 0.37) % 1), z = (fx - 0.5) * SPAN * d;
  if (farm.some(t => Math.hypot(t.x - d, t.z - z) < MIN_GAP)) continue;
  // No two towers stack on one line of sight at a similar depth.
  if (farm.some(t => Math.abs(t.z / t.x - z / d) < 0.012 && Math.abs(Math.log(t.x / d)) < 0.3)) continue;
  addTurbine(fx, d, k);
}
// A turbine in the wake of another, close upwind, gets 8 % less wind.
for (const t of farm) {
  t.wake = farm.some(u => u !== t && u.s < t.s && t.s - u.s < 2500 &&
    Math.abs((t.x - u.x) * WIND_DIR[1] - (t.z - u.z) * WIND_DIR[0]) < 160);
}
const NEAR = farm[0];
const CENTRE: [number, number] = [farm.reduce((a, t) => a + t.x, 0) / farm.length, farm.reduce((a, t) => a + t.z, 0) / farm.length];
const S_MAX = Math.max(...farm.map(t => t.s));

/* ---------- wind ---------- */
// Cut-in 3 m/s, rated 12 m/s, cut-out 25 m/s; restart below 22 m/s.
const CUT_IN = 3, RATED = 12, CUT_OUT = 25, RESTART = 22;
// Rated rotor speed: about twelve turns a minute.
const OMAX = 1.3;
// Hold: a storm builds toward 30 m/s over 7 s; on release it calms over 5 s.
const storm = { on: false, k: 0 };
const windNow = () => opts.wind + (30 - opts.wind) * smooth(0, 1, storm.k);
function powerCurve(w: number) {
  if (w < CUT_IN) return 0.04;
  if (w < RATED) return OMAX * lerp(0.15, 1, (w - CUT_IN) / (RATED - CUT_IN));
  return OMAX;
}
// Gust fronts run downwind as lines across the farm, faster than life.
const FRONT_SPEED = 720, FRONT_W = 930, FRONT_AMP = 9;
const fronts: { s: number; amp: number }[] = [];
function gustNoise(t: number) { return 0.8 * Math.sin(t * 0.21) + 0.5 * Math.sin(t * 0.37 + 1.3) + 0.3 * Math.sin(t * 0.83 + 4.1); }
// Wind at one turbine: the slider, slow gusts, fronts and the wake of the turbine upwind.
function windAt(t: Turbine, clock: number) {
  let w = windNow() * (1 + 0.06 * gustNoise(clock + t.ph));
  for (const f of fronts) w += f.amp * Math.exp(-(((t.s - f.s) / FRONT_W) ** 2));
  if (t.wake) w *= 0.92;
  return clamp(w, 0, 30);
}
function condensation(t: Turbine, w: number) {
  const paw = smooth(1, 7, w - windNow());
  return clamp(t.omega / OMAX) * smooth(3, 7, w) * (1 - smooth(13, 18, windNow())) * (1 + 3 * paw);
}
// Seed the first turns before the opening frame.
for (const t of farm) {
  const w = windAt(t, 0);
  t.feathered = w >= t.cut;
  t.omega = t.feathered ? 0 : powerCurve(w) * t.jit;
  t.pitch = t.feathered ? 1.45 : 0.06 + 0.4 * smooth(RATED, CUT_OUT, w);
  t.plume = condensation(t, w);
}
function stepWind(dt: number, clock: number, calm: number) {
  for (let i = fronts.length - 1; i >= 0; i--) {
    fronts[i].s += FRONT_SPEED * dt * calm;
    if (fronts[i].s > S_MAX + 3 * FRONT_W) fronts.splice(i, 1);
  }
  let moving = false;
  const slow = reduce ? 0.3 : 1;
  for (const t of farm) {
    const w = windAt(t, clock);
    // Hysteresis: a storm stops the rotor at 25 m/s; it restarts below 22 m/s.
    if (!t.feathered && w >= t.cut) t.feathered = true;
    else if (t.feathered && w < t.cut - (CUT_OUT - RESTART)) t.feathered = false;
    const target = (t.feathered ? 0 : powerCurve(w) * t.jit) * calm;
    // A gust spins up the rotor faster than the prevailing wind.
    // While the page goes to sleep, braking has a 1 s lag.
    const tau = target > t.omega ? (w > windNow() + 2 ? 1.8 : 4) : calm < 1 ? 1 : 2;
    t.omega += (target - t.omega) * (1 - Math.exp(-dt / tau));
    if (Math.abs(target - t.omega) > 0.02) moving = true;
    // Blades pitch out of the wind above rated speed, and turn edge-on to feather.
    const pt = t.feathered ? 1.45 : 0.06 + 0.4 * smooth(RATED, CUT_OUT, w);
    t.pitch += (pt - t.pitch) * (1 - Math.exp(-dt / 1.5));
    // Keep the angle continuous through a complete turn.
    t.ang += t.omega * dt * slow;
    t.plume = condensation(t, w);
  }
  return moving;
}

/* ---------- shared uniforms ---------- */
const U = {
  uFocal: { value: 1 }, uTime: { value: 0 }, uWind: { value: opts.wind }, uRes: { value: new THREE.Vector2(1, 1) }, uClear: { value: new THREE.Vector2() },
  uFlash: { value: 0 }, uRain: { value: 0 }, uFlashDir: { value: new THREE.Vector3(1, 0.1, 0).normalize() },
  uDrift: { value: new THREE.Vector2() }, uFogK: { value: 1 }, uSteps: { value: 16 },
  uTop: { value: 320 },
  uFront: { value: new THREE.Vector4(-1e9, -1e9, -1e9, -1e9) }, uFrontK: { value: new THREE.Vector4() },
  uWindDir: { value: new THREE.Vector2(...WIND_DIR) }, uBlink: { value: 1 },
  uSD: { value: new THREE.Vector3(1, 0.046, 0.015).normalize() },
  uZen: { value: new THREE.Vector3(...LOOK.zen) }, uHorC: { value: new THREE.Vector3(...LOOK.hor) },
  uFog: { value: new THREE.Vector3(...LOOK.fog) }, uSun: { value: new THREE.Vector3(...LOOK.sun) },
  uDeep: { value: new THREE.Vector3(...LOOK.deep) }, uPaint: { value: new THREE.Vector3(...LOOK.paint) },
  uRed: { value: new THREE.Vector3(...LOOK.red) },
  uCamWorld: { value: new THREE.Matrix4() }, uInvProj: { value: new THREE.Matrix4() },
};

/* ---------- fog ---------- */
// Fog is a short ray march through height layers and drifting banks.
// Up to sixteen steps, spaced wider with distance, jittered per pixel.
// The jitter shows as grain, which the look wants.
const FOG = FOG_VOLUME + `
uniform vec3 uSD, uFog, uSun;
uniform vec2 uDrift, uClear;
uniform float uFogK, uSteps, uTop, uWind, uFlash, uRain;
uniform vec3 uFlashDir;
#define hash12 fvHash
#define vnoise fvNoise
#define fbm3 fvFbm
float sheet(float h) { return exp(-h * h); }
// Extinction per metre at a world point.
float fvSigma(vec3 p) {
  float y = max(p.y, 0.0);
  // The fog drifts downwind; the lane test stays fixed to the farm.
  vec2 q = (p.zx - uDrift.yx) * vec2(1.0, -1.0);
  float s = fvSea(p, uDrift) * 0.54;
  // Thin sheets at five heights, each torn into its own banks.
  s += sheet((y - 16.0) / 7.0) * smoothstep(0.4, 0.66, fbm3(q / 700.0 + 3.0 + vec2(y, -y) * 0.02)) / 1100.0;
  s += sheet((y - 35.0) / 10.0) * smoothstep(0.45, 0.68, fbm3(q / 900.0 + 11.0 + vec2(-y, y) * 0.015)) / 1100.0;
  s += sheet((y - 52.0) / 7.0) * smoothstep(0.5, 0.7, fbm3(q / 1100.0 + 17.0 + vec2(y, y) * 0.02)) / 1300.0;
  // The deck at 72 m; the hubs stand clear of it.
  s += sheet((y - 72.0) / 12.0) * smoothstep(0.45, 0.72, fbm3(q / 1400.0 + 23.0)) / 900.0;
  s += sheet((y - 96.0) / 8.0) * smoothstep(0.55, 0.75, fbm3(q / 1600.0 + 31.0)) / 1500.0;
  // Dense low banks drift between the turbines; none sits on the camera.
  s += smoothstep(0.55, 0.78, fbm3(q / 1700.0 + 5.0)) * exp(-y / 55.0) * smoothstep(1800.0, 4200.0, length(p.xz - uClear)) / 320.0;
  // Rain curtains: columns of falling water drift downwind as soft vertical veils.
  s += uRain * smoothstep(0.45, 0.8, fbm3((p.xz - uDrift * 2.0) / 220.0 + 51.0)) * (1.0 - smoothstep(120.0, 320.0, y)) / 2600.0;
  // Spray: in a gale the wind tears the crests into a low, fast-moving veil.
  s += smoothstep(19.0, 28.0, uWind) * exp(-y / 4.0) * smoothstep(0.5, 0.8, fbm3((p.xz - uDrift * 3.0) / 60.0)) / 140.0;
  return s * uFogK;
}
// Light the fog sends toward the eye: murk plus a cold glow low in the sky.
vec3 fogLight(vec3 d) {
  return fvLight(d, uSD, uFog, uSun, uFlashDir, uFlash);
}
// March from ro along d to tMax. Returns inscatter in rgb, transmittance in a.
vec4 fogMarch(vec3 ro, vec3 d, float tMax, float jitter) {
  return fvMarch(ro, d, tMax, jitter, uTop, uSteps, fogLight(d));
}
`;

/* ---------- sky and sea ---------- */
// This pass renders at half size into its own target; fog is soft, so nothing is lost.
const FARM_SKY = `
// Sky: a dark overcast with a slow cloud base at 600 m; the horizon takes the colour of deep fog.
vec3 sky(vec3 d) {
  float e = max(d.y, 0.0);
  vec2 P = (d.zx / (e + 0.03) * 600.0 - uDrift.yx * 0.6) * vec2(1.0, -1.0);
  float cl = fbm3(P / 2600.0) * 0.7 + fbm3(P / 900.0 + 9.0) * 0.3;
  vec3 over = mix(uZen, fogLight(d) * 0.8, smoothstep(0.34, 0.76, cl));
  // A bolt lights the cloud base from below; thick cloud glows most.
  over += uFlash * vec3(0.5, 0.58, 0.8) * (0.3 + cl) * exp(-acos(clamp(dot(d, uFlashDir), -1.0, 1.0)) / 0.5) * 1.6;
  return mix(fogLight(d), over, smoothstep(0.006, 0.096, e));
}
`;
const BACK_FS = FOG + 'uniform vec3 uZen;\n' + FARM_SKY + `
uniform mat4 uCamWorld, uInvProj;
uniform vec3 uCamPos;
varying vec2 vUv;
void main() {
  vec4 v = uInvProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 d = normalize((uCamWorld * vec4(v.xyz / v.w, 0.0)).xyz);
  if (d.y <= 0.0) { gl_FragColor = vec4(fogLight(d), 1.0); return; }
  vec4 f = fogMarch(uCamPos, d, 30000.0, hash12(gl_FragCoord.xy));
  gl_FragColor = vec4(sky(d) * f.a + f.rgb, 1.0);
}`;

/* ---------- turbines ---------- */
// Parts: 0 tower, 1 nacelle, 2 blade, 3 steel, 4 hatch.
const TURB_VS = `
attribute float aPart;
attribute float aBlade;
attribute float aAngle;
attribute float aPitch;
varying vec3 vW;
varying vec3 vN;
varying vec3 vBase;
varying vec3 vLamp;
varying float vRad;
varying float vPart;
// The rotor turns about the hub axis, which runs along local z.
const vec2 HUB = vec2(0.0, 112.0);
uniform float uYaw;
vec3 yaw(vec3 v) { float c = cos(uYaw), s = sin(uYaw); return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
void main() {
  vec3 p = position, n = normal;
  vRad = -1.0;
  vPart = aPart;
  if (aPart == 2.0) {
    // Pitch turns each blade about its own long axis.
    float ba = aBlade * 2.0943951;
    vec2 tdir = vec2(cos(ba), sin(ba)), rdir = vec2(-sin(ba), cos(ba));
    vec2 q = p.xy - HUB;
    float chord = dot(q, tdir), radial = dot(q, rdir);
    vRad = radial / 80.0;
    // e is the offset across the blade's thickness, out of the rotor plane.
    float e = p.z - 6.6;
    float twist = aPitch + 0.28 * (1.0 - vRad) * (1.0 - vRad);
    float cp = cos(twist), sp = sin(twist);
    q = rdir * radial + tdir * (chord * cp - e * sp);
    p.z = 6.6 + chord * sp + e * cp;
    // The airfoil normal turns with the blade: chord and face parts mix.
    float na = dot(n.xy, tdir), nr = dot(n.xy, rdir), nb = n.z;
    n = vec3(tdir * (na * cp - nb * sp) + rdir * nr, na * sp + nb * cp);
    // Then the whole rotor turns by the instance angle.
    float c = cos(aAngle), s = sin(aAngle);
    p.xy = HUB + mat2(c, s, -s, c) * q;
    n.xy = mat2(c, s, -s, c) * n.xy;
  }
  p = yaw(p); n = yaw(n);
  mat4 m = modelMatrix * instanceMatrix;
  vec4 w = m * vec4(p, 1.0);
  vW = w.xyz; vN = n;
  vBase = (m * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  // The flashing lamp sits on the nacelle roof, toward the rear.
  vLamp = vBase + yaw(vec3(0.0, 115.6, -5.0));
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const TURB_FS = FOG + `
uniform vec3 uPaint, uZen, uHorC, uDeep, uRed;
uniform float uBlink;
varying vec3 vW;
varying vec3 vN;
varying vec3 vBase;
varying vec3 vLamp;
varying float vRad;
varying float vPart;
void main() {
  vec3 d = normalize(vW - cameraPosition);
  float t = length(vW - cameraPosition);
  vec3 n = normalize(vN);
  if (dot(n, d) > 0.0) n = -n;
  // Blade tips carry a dark red band; the tower foot is a muted yellow.
  vec3 paint = uPaint;
  if (vRad > 0.86) paint = vec3(0.32, 0.05, 0.04);
  else if (vW.y < 16.0) paint = vec3(0.62, 0.31, 0.045);
  if (vPart > 2.5) paint *= 0.24;
  // Dark shapes against the fog: overcast light from above, the dark sea below.
  float up = n.y * 0.5 + 0.5;
  vec3 amb = mix(uFog * 0.35, uFog * 0.8 + uZen * 1.2, up) + uFlash * vec3(0.5, 0.58, 0.78) * 0.25 * up;
  vec3 c = paint * (amb + uSun * 0.35 * max(dot(n, uSD), 0.0));
  // Wet edges pick up the backlit sky.
  float edge = 1.0 - max(0.0, dot(n, -d));
  c += uSun * edge * edge * (0.13 + 0.22 * up);
  // A soft sheen where the paint faces the low glow.
  vec3 h = normalize(uSD - d);
  c += uSun * 0.25 * pow(max(dot(n, h), 0.0), 24.0);
  // The flashing lamp reddens the nacelle roof and the hub.
  vec3 toL = vLamp - vW;
  float dl2 = dot(toL, toL);
  c += uRed * uBlink * 6.0 * max(dot(n, normalize(toL)), 0.15) / (dl2 + 6.0);
  // The steady tower lamps light a red band round the tower at 62 m.
  float dy = vW.y - 62.0, rr = length(vW.xz - vBase.xz) - 3.3;
  c += uRed * 0.8 / (dy * dy + rr * rr * 4.0 + 2.5);
  // A shielded service light falls across the landing.
  vec3 access = vW - vBase - vec3(-3.76, 14.0, -1.37);
  c += vec3(1.0, 0.43, 0.09) * (vPart > 3.5 ? 1.9 : 0.42 / (1.0 + dot(access, access)));
  vec4 f = fogMarch(cameraPosition, d, t, hash12(gl_FragCoord.xy));
  gl_FragColor = vec4(c * f.a + f.rgb, 1.0);
}`;

// One turbine in metres: tower 110 m, rotor radius 80 m.
function turbineGeometry() {
  const P: number[] = [], N: number[] = [], K: number[] = [], B: number[] = [];
  // Each vertex may carry its own normal, so curved parts shade smooth.
  const tri = (a: Vec3, b: Vec3, c: Vec3, n: Vec3 | [Vec3, Vec3, Vec3], k: number, bl = -1) => {
    P.push(...a, ...b, ...c);
    const ns: [Vec3, Vec3, Vec3] = Array.isArray(n[0]) ? n as [Vec3, Vec3, Vec3] : [n as Vec3, n as Vec3, n as Vec3];
    for (let i = 0; i < 3; i++) { N.push(...ns[i]); K.push(k); B.push(bl); }
  };
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3 | [Vec3, Vec3, Vec3, Vec3], k: number) => {
    const ns: [Vec3, Vec3, Vec3, Vec3] = Array.isArray(n[0]) ? n as [Vec3, Vec3, Vec3, Vec3] : [n as Vec3, n as Vec3, n as Vec3, n as Vec3];
    tri(a, b, c, [ns[0], ns[1], ns[2]], k); tri(a, c, d, [ns[0], ns[2], ns[3]], k);
  };
  // Tower: a smooth tapered tube with 24 sides.
  const S = 24, R0 = 3.6, R1 = 2.2, H = 110;
  for (let i = 0; i < S; i++) {
    const a0 = i / S * Math.PI * 2, a1 = (i + 1) / S * Math.PI * 2;
    const n0: Vec3 = [Math.cos(a0), 0.012, Math.sin(a0)], n1: Vec3 = [Math.cos(a1), 0.012, Math.sin(a1)];
    quad([Math.cos(a0) * R0, 0, Math.sin(a0) * R0], [Math.cos(a0) * R1, H, Math.sin(a0) * R1],
      [Math.cos(a1) * R1, H, Math.sin(a1) * R1], [Math.cos(a1) * R0, 0, Math.sin(a1) * R0], [n0, n0, n1, n1], 0);
  }
  // Fixed fittings share the tower draw.
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, k: number) => {
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], k);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], k);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], k);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], k);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], k);
    quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], k);
  };
  function collar(y: number, radius: number, thickness: number, inner: number) {
    const at = (i: number, r: number, h: number): Vec3 => [r * Math.cos(i * Math.PI / 12), h, r * Math.sin(i * Math.PI / 12)];
    for (let i = 0; i < 24; i++) {
      const a = at(i, radius, y), b = at(i + 1, radius, y);
      const c = at(i + 1, radius, y + thickness), d = at(i, radius, y + thickness);
      quad(a, b, c, d, at(i + 0.5, 1, 0), 3);
      quad(d, c, at(i + 1, inner, y + thickness), at(i, inner, y + thickness), [0, 1, 0], 3);
    }
  }
  collar(11.4, 6.25, 0.65, 3.3);
  collar(13.25, 6.18, 0.13, 6.04);
  for (let i = 0; i < 16; i++) {
    const x = 6.12 * Math.cos(i * Math.PI / 8), z = 6.12 * Math.sin(i * Math.PI / 8);
    box(x - 0.07, x + 0.07, 12, 13.3, z - 0.07, z + 0.07, 3);
  }
  // Two fenders bracket the ladder up from the crew boat.
  for (const side of [-1, 1]) {
    const x = side * 1.45;
    box(x - 0.23, x + 0.23, 0, 11.5, 4.95, 5.48, 3);
    for (const y of [2, 6, 10]) box(x - 0.17, x + 0.17, y, y + 0.28, 2.9, 5.1, 3);
    box(side * 0.46 - 0.08, side * 0.46 + 0.08, 0, 12, 4.5, 4.66, 3);
  }
  for (let y = 0.5; y < 11.5; y += 0.44) box(-0.46, 0.46, y, y + 0.09, 4.55, 4.65, 3);
  box(-0.72, 0.72, 12, 14.55, 3.25, 3.55, 3);
  box(-0.66, 0.66, 14.55, 14.84, 3.4, 3.92, 4);
  for (const y of [16, 39, 61.6, 86, 108]) {
    const r = R0 + (R1 - R0) * y / H;
    collar(y, r + (y === 61.6 ? 0.72 : 0.12), y === 108 ? 1 : 0.21, r - 0.05);
  }
  box(-2.45, 2.45, 109.6, 114.6, -9.4, 5, 1);
  box(-2.05, 2.05, 109, 115, -8.6, 4.6, 1);
  box(-2.3, 2.3, 110.1, 114, -10.25, -9.4, 3);
  box(-1.8, 1.8, 115, 115.75, -2, 2, 3);
  // Anemometer mast and crossarm above the cooling grille.
  box(-0.12, 0.12, 114.7, 118.3, -8.2, -7.96, 3);
  box(-1.45, 1.45, 117.8, 118, -8.2, -7.96, 3);
  for (const x of [-1.3, 1.3]) box(x - 0.14, x + 0.14, 118, 118.7, -8.22, -7.96, 3);
  box(-1.6, 1.6, 110.4, 113.6, 5, 7.5, 1);
  // Spinner: a blunt cone on the hub, facing the wind.
  for (let i = 0; i < 16; i++) {
    const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2, r = 1.9;
    const v0: Vec3 = [Math.cos(a0) * r, 112 + Math.sin(a0) * r, 7.2], v1: Vec3 = [Math.cos(a1) * r, 112 + Math.sin(a1) * r, 7.2];
    const n0: Vec3 = [Math.cos(a0) * 0.8, Math.sin(a0) * 0.8, 0.6], n1: Vec3 = [Math.cos(a1) * 0.8, Math.sin(a1) * 0.8, 0.6];
    tri(v0, v1, [0, 112, 10.4], [n0, n1, [0, 0, 1]], 1);
  }
  // Blades: swept airfoils with real thickness, so a feathered blade still shows.
  // Each blade is a front face, a back face and two rounded edges.
  const L = 80;
  for (let b = 0; b < 3; b++) {
    const a = b * Math.PI * 2 / 3, ca = Math.cos(a), sa = Math.sin(a);
    // r runs along the blade, c across the chord, e across the thickness.
    const at3 = (r: number, c: number, e = 0): Vec3 => [ca * c - sa * r, 112 + sa * c + ca * r, 6.6 + e];
    const nm = (u: number, side: number): Vec3 => { const l = Math.hypot(0.7 * u, 1); return [ca * 0.7 * u / l, sa * 0.7 * u / l, side / l]; };
    const tdir: Vec3 = [ca, sa, 0];
    // Stations from root to tip: radius, leading chord, trailing chord, thickness.
    const ST = [[1.5, 1.5, -1.5, 2.85], [5, 1.55, -1.55, 2.8], [10, 2.45, -1.62, 2.05],
      [17, 3.32, -1.48, 1.32], [23, 3.22, -1.33, 1.05], [36, 2.64, -0.97, 0.74],
      [51, 2.19, -0.42, 0.49], [65, 2.07, 0.3, 0.31], [76, 2.26, 1.18, 0.19], [L, 2.73, 2.14, 0.12]];
    for (let k = 0; k < ST.length - 1; k++) {
      const [r0, l0, t0, h0] = ST[k], [r1, l1, t1, h1] = ST[k + 1];
      for (const side of [1, -1]) {
        const A = at3(r0, t0, side * h0 / 2), B = at3(r0, l0, side * h0 / 2), C = at3(r1, l1, side * h1 / 2), D = at3(r1, t1, side * h1 / 2);
        const nA = nm(-1, side), nB = nm(1, side);
        if (side > 0) { tri(A, B, C, [nA, nB, nB], 2, b); tri(A, C, D, [nA, nB, nA], 2, b); }
        else { tri(A, C, B, [nA, nB, nB], 2, b); tri(A, D, C, [nA, nA, nB], 2, b); }
      }
      // Leading and trailing edges close the section.
      for (const [c0, c1, dir] of [[l0, l1, 1], [t0, t1, -1]]) {
        const P0 = at3(r0, c0, h0 / 2), P1 = at3(r0, c0, -h0 / 2), P2 = at3(r1, c1, -h1 / 2), P3 = at3(r1, c1, h1 / 2);
        const n: Vec3 = [tdir[0] * dir, tdir[1] * dir, 0];
        tri(P0, P1, P2, n, 2, b); tri(P0, P2, P3, n, 2, b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(K, 1));
  g.setAttribute('aBlade', new THREE.Float32BufferAttribute(B, 1));
  return g;
}

/* ---------- aviation lights ---------- */
// Each turbine carries one flashing light on the nacelle and three steady ones round the tower.
// A core sprite holds the lamp; a halo sprite grows with the fog in front.
const LIGHT_VS = FOG + `
attribute float aKind;
uniform float uFocal, uHalo, uBlink;
varying float vT;
varying float vTau;
varying float vOn;
varying float vSig;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float t = -mv.z;
  // Halos sit in front of their own turbine, so its tower and blades never cut them.
  // Turbines stand at least 520 m apart, so nearer turbines still hide them.
  float lift = uHalo > 0.5 ? min(120.0, t * 0.5) : 0.0;
  vec4 mvs = vec4(mv.xyz * (1.0 - lift / t), 1.0);
  // The lift runs along the view ray, so the sprite stays on the lamp.
  gl_Position = projectionMatrix * mvs;
  vec3 d = normalize(position - cameraPosition);
  vec4 f = fogMarch(cameraPosition, d, length(position - cameraPosition), 0.5);
  vT = f.a; vTau = -log(max(f.a, 1e-4));
  // The nacelle lamps flash together; the tower lamps burn steady.
  vOn = aKind > 0.5 ? 0.39 : uBlink;
  float lamp = aKind > 0.5 ? 0.95 : 1.55;
  float core = max(2.8, lamp * uFocal / t);
  // The lamp lights a patch of fog 45 m across.
  vSig = fvSigma(position) * 900.0;
  if (uHalo > 1.5) gl_PointSize = clamp(45.0 * uFocal / t, 6.0, 360.0);
  else gl_PointSize = uHalo > 0.5 ? min(core * (3.0 + 6.0 * min(vTau, 2.5)), 160.0) : core * 2.0;
}`;
const LIGHT_FS = `
uniform vec3 uRed;
uniform float uHalo, uRain, uTime;
varying float vT;
varying float vTau;
varying float vOn;
varying float vSig;
// Rain in the lamp's light: short falling glints, slanted by the wind.
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float glints(vec2 q) {
  vec2 g = vec2((q.x + q.y * 0.15) * 26.0, q.y * 2.2 - uTime * 5.0);
  vec2 id = floor(g), f = fract(g);
  float h = h21(id), x = 0.2 + 0.6 * fract(h * 7.3);
  return step(0.55, h) * smoothstep(0.12, 0.0, abs(f.x - x)) * smoothstep(0.0, 0.5, f.y) * smoothstep(1.0, 0.5, f.y);
}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(q, q);
  if (r2 > 1.0 || vOn < 0.002) discard;
  // Both sprites fall to zero at the rim, so no edge shows.
  float edge = (1.0 - r2) * (1.0 - r2);
  float k = uHalo > 1.5
    ? exp(-r2 * 3.0) * edge * 0.52 * clamp(0.42 + vSig, 0.0, 2.5) * vT * (1.0 + uRain * 1.8 * glints(q))
    : uHalo > 0.5
    ? exp(-r2 * 2.5) * edge * 0.9 * min(vTau, 2.5) * vT
    : exp(-r2 * 9.0) * edge * 12.0 * vT;
  gl_FragColor = vec4(uRed * k * vOn, 1.0);
}`;
function lightGeometry() {
  const P: number[] = [], K: number[] = [];
  const c = Math.cos(YAW), s = Math.sin(YAW);
  for (const { x, z } of farm) {
    // Nacelle top, toward the rear.
    const lz = -5;
    P.push(x + s * lz, 115.6, z + c * lz); K.push(0);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094 + 0.4;
      P.push(x + Math.cos(a) * 3.3, 62, z + Math.sin(a) * 3.3); K.push(1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(K, 1));
  return g;
}

/* ---------- renderer ---------- */
const stage = document.getElementById('stage')!;
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
let renderer: THREE.WebGLRenderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { (stage.querySelector('.fail') as HTMLElement).hidden = false; markReady(); throw new Error('no webgl2'); }
// The grade pass does the curve and gamma, so targets hold linear light.
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(10, 1, 5, 40000);
camera.rotation.order = 'YXZ';

// The sky and sea share a smaller target. Its depth hides tower feet behind the crests.
const bgRT = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(2, 2) });
const bgScene = new THREE.Scene();
const QUAD_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const bgMat = new THREE.ShaderMaterial({ uniforms: { ...U, uCamPos: { value: new THREE.Vector3() } }, vertexShader: QUAD_VS, fragmentShader: BACK_FS, depthTest: false, depthWrite: false });
const bgQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
bgQuad.frustumCulled = false; bgQuad.renderOrder = -10;
bgScene.add(bgQuad);
const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { tBg: { value: bgRT.texture }, tSeaDepth: { value: bgRT.depthTexture } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
  fragmentShader: `uniform sampler2D tBg, tSeaDepth; varying vec2 vUv;
    void main() { gl_FragColor = texture2D(tBg, vUv); gl_FragDepth = texture2D(tSeaDepth, vUv).r; }`,
}));
back.frustumCulled = false; back.renderOrder = -10;
scene.add(back);

const turbines = new THREE.InstancedMesh(turbineGeometry(), new THREE.ShaderMaterial({
  uniforms: { ...U, uYaw: { value: YAW } }, vertexShader: TURB_VS, fragmentShader: TURB_FS, side: THREE.DoubleSide,
}), farm.length);
const angAttr = new THREE.InstancedBufferAttribute(new Float32Array(farm.length), 1);
const pitchAttr = new THREE.InstancedBufferAttribute(new Float32Array(farm.length), 1);
angAttr.setUsage(THREE.DynamicDrawUsage); pitchAttr.setUsage(THREE.DynamicDrawUsage);
turbines.geometry.setAttribute('aAngle', angAttr);
turbines.geometry.setAttribute('aPitch', pitchAttr);
{
  const m = new THREE.Matrix4();
  farm.forEach((t, i) => { m.makeTranslation(t.x, 0, t.z); turbines.setMatrixAt(i, m); });
}
turbines.frustumCulled = false;
scene.add(turbines);
/* ---------- fog wakes ---------- */
// In moderate wind each rotor sheds three helices of condensed fog downwind.
// Each helix is a torn, wandering band; it widens and fades downwind.
const wakeConv = () => 3 * Math.max(windNow(), 3);
const trail = createTrail(farm, wakeConv());
const wakeMap = new THREE.DataTexture(trail.samples, WAKE_SEG + 1, farm.length, THREE.RGFormat, THREE.FloatType);
wakeMap.needsUpdate = true;
const WAKE_VS = FOG + `
attribute vec2 aUv;
attribute float aHelix;
attribute vec3 aBase;
uniform highp sampler2D uTrail;
uniform float uYaw, uTime, uAdv;
varying vec2 vUv2;
varying float vK;
varying vec3 vL;
varying float vRed;
varying vec2 vSeed;
vec3 yaw(vec3 v) { float c = cos(uYaw), s = sin(uYaw); return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
void main() {
  float s = aUv.x, w = aUv.y;
  // Each rotor and each helix gets its own noise seed.
  float seed = fract(aBase.x * 0.0137 + aBase.z * 0.0071) * 50.0 + aHelix * 3.7;
  float tt = uTime * 0.04;
  // m moves downwind with the air, so the turbulence travels with the coil.
  float m = s - uAdv;
  // Turbulence bends the coil: the radius swells and shrinks downwind.
  float wob = fbm3(vec2(m * 3.0 + seed, tt)) - 0.5;
  float r = 80.0 * (1.0 + 0.34 * s) * (1.0 + 0.7 * s * wob);
  // Each helix leaves a blade tip; downwind it holds the angle that blade had earlier.
  vec2 emitted = texelFetch(uTrail, ivec2(int(s * ${WAKE_SEG}.0 + 0.5), gl_InstanceID), 0).rg;
  float th = emitted.x + 1.54 + aHelix * 2.0943951 + 2.4 * s * (fbm3(vec2(m * 2.0 + seed + 9.0, tt)) - 0.5);
  vec3 p = vec3(r * cos(th), 112.0 + r * sin(th) * (1.0 - 0.25 * s), 6.6 - s * ${WAKE_L}.0);
  // The wake centre meanders away from the rotor axis.
  p.xy += vec2(fbm3(vec2(m * 1.5 + seed, tt)) - 0.5, 0.6 * (fbm3(vec2(m * 1.5 + seed + 5.0, tt)) - 0.5)) * 220.0 * s;
  // The band spans out and along, so end-on it reads as a smear, not a line.
  p.xy += vec2(cos(th), sin(th)) * (w - 0.5) * (5.0 + 55.0 * sqrt(s));
  p.z += (w - 0.5) * (10.0 + 30.0 * s);
  // It sags a little and drifts with the fog.
  p.y -= s * s * 18.0;
  vec3 wp = aBase + yaw(p);
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  gl_Position = projectionMatrix * mv;
  vec3 d = normalize(wp - cameraPosition);
  vec4 f = fogMarch(cameraPosition, d, length(wp - cameraPosition), 0.5);
  vK = emitted.y * f.a;
  vL = fogLight(d);
  // Near the hub the coil passes the lamp and takes its red.
  vRed = exp(-s * 10.0);
  vUv2 = vec2(s, w);
  vSeed = vec2(seed, aHelix);
}`;
const WAKE_FS = FOG + `
uniform float uTime, uWakes, uAdv;
uniform vec3 uRed;
uniform float uBlink;
varying vec2 vUv2;
varying float vK;
varying vec3 vL;
varying float vRed;
varying vec2 vSeed;
void main() {
  float s = vUv2.x, w = vUv2.y;
  // Soft across the band, faded in near the rotor and out downwind.
  float across = smoothstep(0.0, 0.46, w) * (1.0 - smoothstep(0.54, 1.0, w));
  float along = smoothstep(0.0, 0.018, s) * (1.0 - smoothstep(0.09, 0.82, s));
  // The coil breaks into puffs that drift downwind.
  // Puffs and tears ride the air at the coil's own speed.
  float m = s - uAdv;
  float n = fbm3(vec2(m * 14.0 + vSeed.x, w * 2.0 + s * 3.0 + vSeed.y * 3.1));
  float puff = smoothstep(0.45, 0.85, n) * (0.6 + 0.4 * fbm3(vec2(m * 5.0 + vSeed.x, w + uTime * 0.1)));
  // Long tears leave only shreds of each turn.
  puff *= smoothstep(0.42, 0.66, fbm3(vec2(m * 9.0 + vSeed.x * 1.3, uTime * 0.08 + vSeed.y)));
  float wisps = fbm3(vec2(m * 46.0 + vSeed.x, w * 7.0 + uTime * 0.16));
  float a = across * along * (puff * wisps + 0.065 * exp(-s * 14.0)) * vK * uWakes;
  if (a < 0.002) discard;
  vec3 c = vL * 2.6 + uRed * vRed * 0.15 * (0.4 + 0.6 * uBlink);
  gl_FragColor = vec4(c * a, 1.0);
}`;
const wakes = (() => {
  // One helix is a strip of quads; three helices make one wake.
  const P: number[] = [], UV: number[] = [], HX: number[] = [], I: number[] = [];
  for (let h = 0; h < 3; h++) {
    const o = P.length / 3;
    for (let i = 0; i <= WAKE_SEG; i++) for (let j = 0; j < 2; j++) { P.push(0, 0, 0); UV.push(i / WAKE_SEG, j); HX.push(h); }
    for (let i = 0; i < WAKE_SEG; i++) { const a = o + i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aUv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('aHelix', new THREE.Float32BufferAttribute(HX, 1));
  g.setIndex(I);
  g.instanceCount = farm.length;
  g.setAttribute('aBase', new THREE.InstancedBufferAttribute(new Float32Array(farm.flatMap(t => [t.x, 0, t.z])), 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uYaw: { value: YAW }, uWakes: { value: 0 }, uTrail: { value: wakeMap }, uAdv: { value: 0 } }, vertexShader: WAKE_VS, fragmentShader: WAKE_FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }));
  m.frustumCulled = false; m.renderOrder = 3;
  scene.add(m);
  return { m, adv: 0 };
})();

function pushRotors() {
  farm.forEach((t, i) => {
    angAttr.array[i] = t.ang; pitchAttr.array[i] = t.pitch;
  });
  angAttr.needsUpdate = true; pitchAttr.needsUpdate = true;
  wakes.m.material.uniforms.uAdv.value = wakes.adv;
  wakes.m.material.uniforms.uWakes.value = 0.62 * U.uFogK.value * TUNE.wakes;
}

const lightGeo = lightGeometry();
// Three sprites per lamp: core, halo and the glow it casts into the fog.
for (const halo of [0, 1, 2]) {
  const pts = new THREE.Points(lightGeo, new THREE.ShaderMaterial({
    uniforms: { ...U, uHalo: { value: halo } }, vertexShader: LIGHT_VS, fragmentShader: LIGHT_FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    // The glow is lit fog, so no solid shape cuts it.
    depthTest: halo < 2,
  }));
  pts.frustumCulled = false; pts.renderOrder = 5 + halo;
  scene.add(pts);
}

/* ---------- Water card: Sea ---------- */
// Weather sets the top of the wind slider. A held storm rises to the same sea.
const seaWeather = (wind: number) => water.weather * smooth(0, 30, wind) ** 0.6;
const sea = createWaterscape(renderer, {
  fine: true,
  sky: { uniforms: makeSeaSkyUniforms(), fn: FOG_VOLUME + `
    uniform vec3 uSFlamePos[2], uSFlameCol[2];
    uniform vec3 uSD, uFog, uSun, uFlashDir;
    uniform vec2 uDrift;
    uniform float uFlash, uFogK;
    float sheet(float h) { return exp(-h * h); }
    float fvSigma(vec3 p) { return fvSea(p, uDrift) * 0.54 * uFogK; }
    vec3 fogLight(vec3 d) { return fvLight(d, uSD, uFog, uSun, uFlashDir, uFlash); }
    vec3 skyColor(vec3 d, int octaves) {
      return mix(fogLight(d), uZen, smoothstep(0.01, 0.14, d.y)) * 0.72;
    }` },
  host: {
    raw: true,
    uniforms: {
      uFocal: U.uFocal, uZen: U.uZen, uSun: U.uSun, uSD: U.uSD, uFlash: U.uFlash, uFlashDir: U.uFlashDir,
      uFog: U.uFog, uFogK: U.uFogK, uDrift: U.uDrift,
      uWindDir: U.uWindDir, uFront: U.uFront, uFrontK: U.uFrontK,
      uBeacon: U.uRed, uBlink: U.uBlink,
      uTowers: { value: farm.slice(0, PLACED.length).map(t => new THREE.Vector2(t.x, t.z)) },
    },
    decl: `
      uniform vec2 uTowers[${PLACED.length}], uWindDir;
      uniform vec4 uFront, uFrontK;
      uniform vec3 uBeacon;
      uniform float uBlink;`,
    mirror: `
      vec3 seaMirror(vec3 r, float rough, vec3 sk) {
        // A gust scuffs the reflection as it travels through the rows.
        float along = dot(vW.xz, uWindDir), paw = 0.0;
        for (int i = 0; i < 4; i++) paw += uFrontK[i] * sheet((along - uFront[i]) / 190.0);
        sk *= 1.0 - 0.56 * min(paw, 1.0);
        // Each facet catches the tower lights at 62 m and the beacon at 116 m.
        float red = 0.0;
        for (int i = 0; i < ${PLACED.length}; i++) {
          vec2 to = uTowers[i] - vW.xz;
          float dist = max(length(to), 1.0);
          vec2 delta = normalize(r.xz) - to / dist;
          float width = 0.004 + 0.005 * rough;
          float glint = exp(-dot(delta, delta) / (width * width));
          float h = r.y * dist + vW.y;
          red += glint * (0.45 * sheet((h - 62.0) / 33.0) + uBlink * sheet((h - 116.0) / 44.0))
            * exp(-dist * (0.00045 + 0.00048 * uFogK));
        }
        return sk + uBeacon * red * 1.45;
      }`,
    fog: `
      vec3 seaFog(vec3 col, float dist, vec3 d) {
        float tau = dist * fvSigma((cameraPosition + vW) * 0.5);
        return mix(fogLight(d), col, exp(-tau));
      }`,
  },
  look(u) {
    u.uBand.value.copy(U.uFog.value);
    u.uKeyDir.value.copy(U.uSD.value);
    u.uKey.value.copy(U.uSun.value).multiplyScalar(0.48 + U.uFlash.value);
    u.uDeep.value.copy(U.uDeep.value).multiplyScalar(water.deep);
    u.uScatter.value.set(0.001, 0.009, 0.016);
    u.uFoamCol.value.set(0.12, 0.17, 0.23).multiplyScalar(1 + U.uFlash.value);
  },
});
bgScene.add(sea.group);
let lastWeather = -1, lastSeaTime = 0;
function runSea() {
  // The same spectrum drives wave faces, foam and spray. Keep its phases through a squall.
  const weather = seaWeather(windNow());
  const settled = storm.k === 0 || storm.k === 1;
  if (seaDirty || Math.abs(weather - lastWeather) >= 0.012 || (settled && weather !== lastWeather)) {
    sea.set({
      weather, square: true, curve: !!water.curve, lulls: !!water.lulls,
      waves: water.waves, chop: water.seaChop, lean: water.lean, foam: water.foam,
      foamCrest: water.foamCrest, foamLull: water.foamLull, foamLod: water.foamLod,
      foamOn: Object.fromEntries(FOAM_PARTS.map(k => [k, water[`fp_${k}`]])),
    });
    lastWeather = weather;
    seaDirty = false;
  }
  const spray = !!water.spray && !reduce && rung < 2 && weather > 0.55;
  if (spray !== sea.layersOn.spray) sea.layers({ spray });
  sea.step((simT - lastSeaTime) * 0.65, camera);
  lastSeaTime = simT;
}


/* ---------- post ---------- */
// Bloom runs on its own small mips; the grade adds ACES, a cool balance, vignette and grain.
// The farm renders into its own target with depth, so the bokeh pass knows each pixel's distance.
// A depth texture keeps its first size, so a resize builds a fresh target.
let sceneRT = null as unknown as THREE.WebGLRenderTarget;
function makeSceneRT(w: number, h: number) {
  sceneRT?.depthTexture?.dispose();
  sceneRT?.dispose();
  sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h),
    generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
}
makeSceneRT(2, 2);
const composer = new EffectComposer(renderer);
// Bokeh, after Buoy Business: a real depth of field on the long lens.
// 28 golden-angle disc taps, turned per pixel, so the taps blend into grain.
// Hot pixels weigh more, so out-of-focus lamps open into discs.
const dofPass = new ShaderPass({
  uniforms: {
    tScene: { value: null }, tDepth: { value: null },
    uNear: { value: 5 }, uFar: { value: 40000 }, uFocus: { value: 1700 }, uAperture: { value: 12 }, uRes: { value: new THREE.Vector2(1, 1) },
    uHits: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0.1, 0)) },
    uBlades: { value: 0 }, uOval: { value: 1 }, uRim: { value: 0 }, uCat: { value: 0 }, uLampW: { value: 30 }, uLampT: { value: 0.25 },
  },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
uniform sampler2D tScene, tDepth;
uniform float uNear, uFar, uFocus, uAperture;
uniform float uBlades, uOval, uRim, uCat, uLampW, uLampT;
uniform vec2 uRes;
uniform vec4 uHits[8];
// Aperture blades turn the disc into a polygon; under three keeps it round.
float blade(float a) {
  if (uBlades < 2.5) return 1.0;
  float s = 6.2832 / uBlades;
  return cos(0.5 * s) / cos(mod(a, s) - 0.5 * s);
}
varying vec2 vUv;
// Rain strikes on the lens: x, y in uv, radius in heights, strength.
float pulse(vec2 uv) {
  float p = 0.0;
  for (int i = 0; i < 8; i++) {
    vec4 h = uHits[i];
    vec2 d = (uv - h.xy) * vec2(uRes.x / uRes.y, 1.0);
    p += h.w * exp(-dot(d, d) / max(h.z * h.z, 1e-6));
  }
  return min(p, 1.0);
}
// Distance in metres from the depth buffer.
float dist(vec2 uv) {
  float z = texture2D(tDepth, uv).r * 2.0 - 1.0;
  return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear));
}
// The blur radius in pixels: zero at the focus, the full aperture at infinity.
float coc(float d) {
  // Keep the nearby wave faces legible on the long lens.
  float limit = d < uFocus ? 0.19 : 1.0;
  return uAperture * min(abs(1.0 - uFocus / max(d, 1.0)), limit);
}
float P;
// A strike swells the blur nearby, so the discs there open and pulse.
float cocP(float d) { return coc(d) * (1.0 + 1.8 * P) + P * uAperture * 0.35; }
void main() {
  vec3 c0 = textureLod(tScene, vUv, 0.0).rgb;
  if (uAperture == 0.0) { gl_FragColor = vec4(c0, 1.0); return; }
  P = pulse(vUv);
  float r = cocP(dist(vUv));
  if (r < 0.6) { gl_FragColor = vec4(c0, 1.0); return; }
  // Interleaved gradient noise turns the disc per pixel.
  float rot = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  // Match the filter footprint to the gap between taps.
  float lod = max(0.0, log2(r * 0.42));
  vec3 acc = c0; float wsum = 1.0;
  for (int k = 0; k < 28; k++) {
    float rk = sqrt((float(k) + 0.5) / 28.0), a = float(k) * 2.39996 + rot;
    vec2 dir = vec2(cos(a), sin(a)) * rk;
    dir *= blade(a);
    // Oval squeezes the disc sideways, as an anamorphic lens does.
    dir.x *= uOval;
    vec2 o = dir * r / uRes;
    vec2 uv = vUv + o;
    vec3 col = textureLod(tScene, uv, lod).rgb;
    // A sharp object in front keeps its edge: a tap counts only if its own blur reaches here.
    float reach = smoothstep(0.0, 1.0, cocP(dist(uv)) - rk * r + 1.0);
    float hot = max(max(col.r, max(col.g, col.b)) - uLampT, 0.0);
    float w = (1.0 + hot * hot * uLampW * (1.0 + P)) * reach;
    // Rim: the outer taps weigh more, so each disc shows a bright ring.
    if (uRim > 0.0) w *= mix(1.0, 0.1 + 3.0 * smoothstep(0.6, 1.0, rk), uRim);
    // Cat's eye: a second circle clips discs toward the frame's edge.
    if (uCat > 0.0) w *= step(length(dir + (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0) * uCat), 1.0);
    acc += col * w; wsum += w;
  }
  gl_FragColor = vec4(acc / wsum * (1.0 + 0.18 * P), 1.0);
}`,
}, 'tUnused');
composer.addPass(dofPass);
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.45, 0.85, 1.2);
composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uExp: { value: 1.8 }, uCut: { value: 0 }, uFogC: { value: new THREE.Vector3(...LOOK.fog) }, uGrain: { value: 0 }, uStreak: { value: 1 }, uStreakK: { value: 1 }, uGrainK: { value: 1 }, uRain: { value: 0 }, uTimeR: { value: 0 } },
  vertexShader: QUAD_VS,
  fragmentShader: `
uniform sampler2D tDiffuse;
uniform vec2 uRes;
uniform float uExp, uCut, uGrain, uStreak, uStreakK, uGrainK, uRain, uTimeR;
uniform vec3 uFogC;
varying vec2 vUv;
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// ACES: the fitted RRT and ODT, with its input and output matrices.
const mat3 ACES_IN = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
const mat3 ACES_OUT = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
vec3 rrtOdt(vec3 v) { return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
void main() {
  vec2 cuv = vUv - 0.5;
  float asp = uRes.x / uRes.y;
  vec2 uv = vUv;
  // Lens fringing: red and blue part a little toward the edges.
  vec2 fu = uv - 0.5;
  float f2 = dot(fu, fu);
  vec3 c = vec3(texture2D(tDiffuse, uv - fu * 0.012 * f2).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv + fu * 0.012 * f2).b);
  // Anamorphic streaks: bright lamps smear sideways in a thin line.
  if (uStreak > 0.5) {
    vec3 st = vec3(0.0);
    for (int i = 1; i <= 16; i++) {
      float o = float(i) / 16.0 * 0.2, w = exp(-float(i) * 0.2);
      st += (max(texture2D(tDiffuse, vUv + vec2(o, 0.0)).rgb - 0.22, 0.0) + max(texture2D(tDiffuse, vUv - vec2(o, 0.0)).rgb - 0.22, 0.0)) * w;
    }
    c += st * 0.05 * uStreakK * vec3(1.0, 0.75, 1.3);
  }
  if (uRain > 0.001) {
    vec2 p = cuv * vec2(asp, 1.0);
    // A light fog on the glass: a soft blur and a milky veil.
    vec3 soft = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398;
      soft += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * 0.006 / vec2(asp, 1.0)).rgb;
    }
    soft /= 8.0;
    float mist = uRain * 0.3 * (0.7 + 0.3 * smoothstep(0.2, 0.8, length(p)));
    c = mix(c, soft + uFogC * 0.25, mist);
  }
  // A view change passes through a wall of fog.
  c = mix(c, uFogC * 1.6, uCut);
  c *= uExp;
  // A cool white balance pushes the murk toward blue.
  c *= vec3(0.86, 0.98, 1.18);
  c = clamp(ACES_OUT * rrtOdt(ACES_IN * c), 0.0, 1.0);
  vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  c *= max(0.35, 1.0 - 0.4 * dot(q, q));
  c = pow(c, vec3(1.0 / 2.2));
  // Split tone: shadows lean blue, a little contrast in the mids.
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += vec3(-0.012, 0.0, 0.03) * (1.0 - smoothstep(0.0, 0.5, l));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);
  // Film grain, strongest in the mid tones; it moves each frame.
  vec2 gp = gl_FragCoord.xy + uGrain * vec2(37.0, 17.0);
  float g = hash12(gp) + hash12(gp + 71.3) - 1.0;
  c += g * 0.06 * uGrainK * (0.4 + c * (1.0 - c) * 2.4);
  gl_FragColor = vec4(c, 1.0);
}`,
});
composer.addPass(grade);

/* ---------- views ---------- */
// Yaw that turns the camera from pos toward a ground point.
const aim = (pos: Vec3, [x, z]: [number, number]) => Math.atan2(-(x - pos[0]), -(z - pos[2]));
// Each view returns its position, yaw, pitch, focal length in pixels and exposure.
const SHOTS: Record<string, (W: number, H: number, tall: number) => Shot> = {
  // Rows: a long telephoto down one row; the near rotors loom.
  Rows: (W, H, tall) => {
    const f = H * lerp(5.85, 4.95, tall);
    const hor = 0.69 - 0.06 * tall;
    const yaw = -Math.PI / 2 + Math.max(0, Math.atan(-NEAR.z / NEAR_D) - Math.atan(0.27 * W / f));
    return { pos: [0, 8, 0], yaw, pitch: Math.atan((hor - 0.5) * H / f), f, exp: 1.8 };
  },
  // Foot: on the water in front of one rotor, looking up into it.
  Foot: (W, H, tall) => {
    const { x, z } = NEAR, pos: Vec3 = [x - 125, 6, z - 25];
    const f = H * (0.72 - 0.22 * tall);
    return { pos, yaw: aim(pos, [x, z]) - 0.32 * (1 - tall) - 0.1, pitch: 0.5, f, exp: 2.6 };
  },
  // Above: high and oblique over the farm; fog banks lie between the rows.
  Above: (W, H, tall) => {
    const pos: Vec3 = [600, 420, 1400];
    const f = W * 2.0 * (1 - tall) + H * 1.5 * tall;
    return { pos, yaw: aim(pos, CENTRE), pitch: -0.2, f, exp: 3.4 };
  },
  // Across: a boat off the farm's right side, looking left across it.
  Across: (W, H, tall) => {
    const pos: Vec3 = [lerp(920, 510, tall), 7, lerp(425, 46, tall)];
    const f = H * lerp(1.95, 1.82, tall);
    const yaw = aim(pos, [NEAR.x, NEAR.z]) - Math.atan(Math.min(0.205, 0.22 * W / f));
    return { pos, yaw, pitch: Math.atan(0.135 * H / f), f, exp: 2.15 };
  },
  // Hub: on top of the near nacelle, looking out at eye level with the lamps.
  Hub: (W, H, tall) => {
    const { x, z } = NEAR, pos: Vec3 = [x + 10, 119, z + 40];
    const f = W * 4.2 * (1 - tall) + H * 3.4 * tall;
    return { pos, yaw: aim(pos, [x + 6000, z + 300]), pitch: -0.012, f, exp: 1.8 };
  },
  // Grid: off the farm's side, looking through it on a long lens.
  Grid: (W, H, tall) => {
    const pos: Vec3 = [5200, 22, 2600];
    const f = W * 3.2 * (1 - tall) + H * 2.8 * tall;
    return { pos, yaw: aim(pos, [7600, -1600]), pitch: Math.atan(0.2 * H / f), f, exp: 2 };
  },
};

/* ---------- size and quality ---------- */
let W = 1, H = 1, shot = null as unknown as Shot, low = false;
// Drag looks around a little; the offset eases back on a view change.
const look = { yaw: 0, pitch: 0, toYaw: 0, toPitch: 0 };
function resize() {
  const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
  const dpr = pixelRatio(w, h, { budget: 1.6e6, low });
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
  W = Math.round(w * dpr); H = Math.round(h * dpr);
  const k = Math.min(rung >= 2 ? 0.4 : 0.65, Math.sqrt(660000 / (W * H)));
  bgRT.setSize(Math.max(2, Math.round(W * k)), Math.max(2, Math.round(H * k)));
  if (sceneRT.width !== W || sceneRT.height !== H) makeSceneRT(W, H);
  dofPass.uniforms.tScene.value = sceneRT.texture;
  dofPass.uniforms.tDepth.value = sceneRT.depthTexture;
  dofPass.uniforms.uRes.value.set(W, H);
  grade.uniforms.uRes.value.set(W, H);
  U.uRes.value.set(W, H);
  // Letterbox bars crop the stage to 2.39 : 1.
  stage.style.setProperty('--lb', `${Math.max(0, (h - w / 2.39) / 2)}px`);
  aimCamera();
  draw();
}
function aimCamera(breath = 0, shake: [number, number] = [0, 0], bob: Vec3 = [0, 0, 0]) {
  const tall = clamp((H / W - 0.8) / 1.4);
  shot = SHOTS[VIEWS[opts.view]](W, H, tall);
  camera.aspect = W / H;
  camera.fov = 2 * Math.atan(H / 2 / shot.f) * 180 / Math.PI;
  camera.position.set(...shot.pos);
  camera.position.y += breath * 0.6 + bob[0] + 4 * smooth(0.6, 0.92, seaWeather(windNow()));
  camera.rotation.set(shot.pitch + look.pitch + breath * 0.0006 + shake[1] + bob[1], shot.yaw + look.yaw + shake[0], bob[2]);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  U.uFocal.value = shot.f;
  U.uCamWorld.value.copy(camera.matrixWorld);
  U.uInvProj.value.copy(camera.projectionMatrixInverse);
  bgMat.uniforms.uCamPos.value.copy(camera.position);
  U.uClear.value.set(shot.pos[0], shot.pos[2]);
  grade.uniforms.uExp.value = shot.exp * TUNE.exposure;
  // Focus sits on the nearest turbine in view; the lens opens wider on a taller frame.
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const half = Math.atan(W / 2 / shot.f) * 0.9;
  let focus = Infinity;
  for (const t of farm) {
    const dx = t.x - camera.position.x, dz = t.z - camera.position.z, d = Math.hypot(dx, dz);
    const cos = (dx * fwd.x + dz * fwd.z) / (d * Math.hypot(fwd.x, fwd.z) + 1e-6);
    if (Math.acos(clamp(cos, -1, 1)) < half) focus = Math.min(focus, d);
  }
  dofPass.uniforms.uFocus.value = (Number.isFinite(focus) ? focus : 1700) * TUNE.focus;
  // This pass also feeds the scene into the composer.
  dofPass.uniforms.uAperture.value = rung >= 2 ? 0 : H * 0.016 * TUNE.aperture;
}

// Performance ladder: after 4 s, slow frames step quality down one rung.
// Rung 1: cap resolution. Rung 2: smaller sea, no lens blur, bloom or spray. Rung 3: fewer fog steps.
let rung = 0, runT = 0, slowT = 0, avgDt = 1 / 60;
function watchdog(dt: number) {
  runT += dt;
  avgDt += (dt - avgDt) * 0.1;
  if (runT < 4 || rung >= 3) return;
  slowT = avgDt > 1 / 38 ? slowT + dt : 0;
  if (slowT < 2) return;
  slowT = 0; runT = 2; rung++;
  if (rung === 1) low = true;
  if (rung === 2) { bloom.enabled = false; grade.uniforms.uStreak.value = 0; }
  resize();
}

/* ---------- frame ---------- */
let clock = 0, simT = 0, calm = 1, grainT = 0;
const cut = { t: -1, next: -1 };
function setFog() {
  // Wind thins the fog; Light halves it.
  U.uFogK.value = (opts.fog === 'light' ? 0.5 : 1) * (1 - 0.55 * smooth(4, 18, windNow())) * TUNE.fog * fog.density;
  U.uTop.value = fog.top;
  U.uSteps.value = Math.min(rung >= 3 ? 10 : 16, fog.marchSteps);
  U.uSun.value.set(...LOOK.sun).multiplyScalar(fog.sun);
}
function syncUniforms() {
  U.uTime.value = simT;
  U.uWind.value = windNow();
  const fv = U.uFront.value, fk = U.uFrontK.value;
  for (let i = 0; i < 4; i++) {
    const f = fronts[fronts.length - 1 - i];
    fv.setComponent(i, f ? f.s : -1e9);
    // Reduced motion: the gust shows as a soft brightening, with no ripple on the water.
    fk.setComponent(i, f && !reduce ? f.amp / FRONT_AMP : 0);
  }
  grade.uniforms.uGrain.value = grainT;
  grade.uniforms.uRain.value = smooth(0.25, 0.9, storm.k);
  U.uRain.value = grade.uniforms.uRain.value;
  grade.uniforms.uTimeR.value = clock;
  U.uFlash.value = Math.max(flash.k, fog.flash) * (reduce ? 0.35 : 1);
  // Each strike flares in 50 ms, then fades over about half a second.
  const hv = dofPass.uniforms.uHits.value;
  for (let i = 0; i < 8; i++) {
    const h = hits[i];
    if (!h) { hv[i].w = 0; continue; }
    const t = clock - h.t0;
    const env = t < 0.05 ? t / 0.05 : Math.exp(-(t - 0.05) / 0.5);
    hv[i].set(h.x, h.y, h.R * TUNE.strikeR * (0.7 + 0.3 * Math.min(t / 0.3, 1)), h.s * env);
  }
  setFog();
}
function draw() {
  syncUniforms();
  pushRotors();
  runSea();
  renderer.setRenderTarget(bgRT);
  renderer.render(bgScene, camera);
  renderer.setRenderTarget(sceneRT);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  composer.render();
}

/* ---------- loop ---------- */
// Lively: full rate. Drifting: 30 fps. Asleep 60 s after the last input. Hidden: stopped.
let raf = 0, timer = 0, last = 0, lastDraw = 0, visible = true, ready = false, lastInput = 0, rotorsMoving = true;
// Ambient motion starts to stop at 52 s; the loop ends before 62 s.
const SLEEP_MS = 52000;
// A front runs full rate only near the camera; far rows drift at 30 fps.
const NEAR_S = 3000;
function lively(now: number) { return now - lastInput < 1500 || storm.on || storm.k > 0 || fronts.some(f => f.s < NEAR_S) || cut.t >= 0 || look.yaw !== look.toYaw || look.pitch !== look.toPitch; }
function frameFn(now: number) {
  raf = 0;
  const t0 = performance.now();
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  let live = true;
  try {
    live = lively(now);
    // Asleep: ambient motion eases to a stop over 2 s, then the loop ends.
    const asleep = !storm.on && now - lastInput > SLEEP_MS;
    calm = asleep ? Math.max(0, calm - dt / 2) : Math.min(1, calm + dt);
    if (live || now - lastDraw >= 31) {
      const step = live ? dt : Math.min(0.1, (now - lastDraw) / 1000);
      if (lastDraw) tick(step, now);
      lastDraw = now;
      draw();
      if (live) watchdog(dt);
    }
  } finally {
    if (!visible || (calm === 0 && !lively(now) && !rotorsMoving)) kit.rest(() => !raf);
    else if (live) raf = requestAnimationFrame(frameFn);
    // Drifting: ask for the next frame 28 ms after this one began, so 30 fps.
    else { raf = -1; timer = setTimeout(() => { raf = requestAnimationFrame(frameFn); }, Math.max(0, t0 + 28 - performance.now())); }
  }
}
function tick(dt: number, now: number) {
  clock += dt;
  const drift = reduce ? 0 : calm;
  simT += dt * (reduce ? 0.3 : 1) * calm;
  if (!reduce) grainT = (grainT + 1) % 64;
  storm.k = clamp(storm.k + (storm.on ? dt / 7 : -dt / 5));
  rotorsMoving = stepWind(dt, clock, calm);
  // The wake's air moves downwind, in wake lengths.
  const travel = wakeConv() * dt * (reduce ? 0.3 : 1) * calm;
  trail.advance(travel);
  if (travel > 0) wakeMap.needsUpdate = true;
  wakes.adv += travel / WAKE_L;
  // The fog drifts downwind, faster in a strong wind.
  U.uDrift.value.x += WIND_DIR[0] * (3 + windNow() * 2.5) * dt * drift;
  U.uDrift.value.y += WIND_DIR[1] * (3 + windNow() * 2.5) * dt * drift;
  // The nacelle lamps flash together: one second on, one second off, soft edges.
  const ph = clock % 2;
  U.uBlink.value = calm === 0 ? 1 : smooth(0, 0.12, ph) * (1 - smooth(1, 1.12, ph));
  // A view change dips into fog and out again.
  if (cut.t >= 0) {
    cut.t += dt;
    const half = reduce ? 0.15 : 0.35;
    if (cut.next >= 0 && cut.t >= half) { opts.view = cut.next; cut.next = -1; look.yaw = look.toYaw = 0; look.pitch = look.toPitch = 0; }
    grade.uniforms.uCut.value = cut.t < half ? smooth(0, half, cut.t) : 1 - smooth(half, half * 2.2, cut.t);
    if (cut.t >= half * 2.2) { cut.t = -1; grade.uniforms.uCut.value = 0; }
  }
  look.yaw += (look.toYaw - look.yaw) * (1 - Math.exp(-dt / 0.12));
  look.pitch += (look.toPitch - look.pitch) * (1 - Math.exp(-dt / 0.12));
  if (Math.abs(look.yaw - look.toYaw) < 1e-5) look.yaw = look.toYaw;
  if (Math.abs(look.pitch - look.toPitch) < 1e-5) look.pitch = look.toPitch;
  // The camera breathes a little on its mount.
  const breath = reduce ? 0 : Math.sin(clock * 0.4) * calm;
  // Lightning: bolts strike every few seconds once the storm is strong.
  if (storm.k > 0.45 && clock > flash.next) bolt();
  // Rain strikes the lens more often as the storm builds.
  const rainK = reduce ? 0 : smooth(0.25, 0.9, storm.k);
  if (Math.random() < dt * rainK * 4 * TUNE.strikes) lensHit();
  while (hits.length && clock - hits[0].t0 > 2.5) hits.shift();
  if (flash.t0 >= 0) {
    const t = clock - flash.t0;
    // A bolt flickers: a main stroke, then two weaker return strokes.
    flash.k = reduce ? Math.exp(-t / 0.4) * 0.6
      : Math.exp(-t / 0.05) + (t > 0.11 ? 0.7 * Math.exp(-(t - 0.11) / 0.07) : 0) + (t > 0.28 ? 0.45 * Math.exp(-(t - 0.28) / 0.16) : 0);
    flash.k *= flash.amp;
    if (t > 2) { flash.t0 = -1; flash.k = 0; }
  }
  // In a storm, fronts arrive on their own every few seconds.
  if (storm.k > 0.3 && Math.random() < dt * storm.k / 2.2) gust(Math.random() * 2 - 1, true);
  // The mount shakes in the storm, a fraction of a pixel per m/s.
  const sk = reduce ? 0 : smooth(0.3, 1, storm.k) * 0.00045;
  const shake: [number, number] = [sk * (Math.sin(clock * 7.3) + Math.sin(clock * 12.9 + 1.1)), sk * (Math.sin(clock * 9.1 + 2.3) + Math.sin(clock * 15.7))];
  // The camera rides a boat: it heaves, pitches and rolls on the swell.
  // The sea builds with the wind, so the motion grows in a storm.
  const sea = reduce ? 0 : (0.3 + windNow() / 30) * calm, bt = clock;
  const bob: Vec3 = [
    sea * 0.8 * (Math.sin(bt * 0.98) + 0.4 * Math.sin(bt * 1.71 + 0.6)),
    sea * 0.0011 * (Math.sin(bt * 0.86 + 1.2) + 0.5 * Math.sin(bt * 1.53 + 2.1)),
    sea * 0.0055 * (Math.sin(bt * 0.69 + 0.3) + 0.35 * Math.sin(bt * 1.37 + 1.7)),
  ];
  aimCamera(breath, shake, bob);
  voicesStep();
}
function wake() {
  lastInput = performance.now();
  if (!visible || !ready) return;
  // Input cuts a drift wait short.
  if (raf === -1) { clearTimeout(timer); raf = requestAnimationFrame(frameFn); }
  else if (!raf) { last = 0; lastDraw = 0; raf = requestAnimationFrame(frameFn); }
}

/* ---------- sound ---------- */
// Wind bed, blade swish, sea wash, gust whoosh and a cut-out hum, all synthesized.
const kit = audioKit({ keys: new Set([' ', 'Enter', 'ArrowLeft', 'ArrowRight']), sleepMs: 2500 });
let V: ReturnType<typeof buildVoices> | null = null, T = null as unknown as typeof import('tone'), toneLoad: Promise<void> | null = null, nearWasRunning = true;
function voices() {
  if (!kit.live()) return null;
  if (V) return V;
  toneLoad ||= kit.tone().then(m => {
    toneLoad = null;
    if (!m || V) return;
    T = m; V = buildVoices();
  });
  return null;
}
function buildVoices() {
  const out = kit.out!;
  // Wind bed: pink noise through a band that rises with the wind.
  const windF = new T.Filter({ type: 'bandpass', frequency: 400, Q: 0.7 });
  const windG = new T.Gain(0).connect(out);
  new T.Noise('pink').connect(windF).start();
  windF.connect(windG);
  // Blade swish: brown noise, pulsed three times per turn of the near rotor.
  const swishF = new T.Filter({ type: 'lowpass', frequency: 700, Q: 0.4 });
  const swishG = new T.Gain(0).connect(out);
  new T.Noise('brown').connect(swishF).start();
  swishF.connect(swishG);
  // Sea wash: a low rush that swells and ebbs.
  const seaF = new T.Filter({ type: 'lowpass', frequency: 500, Q: 0.3 });
  const seaG = new T.Gain(0).connect(out);
  new T.Noise('pink').connect(seaF).start();
  seaF.connect(seaG);
  // Gust: a whoosh that sweeps up and pans with the tap.
  const gustPan = new T.Panner(0).connect(out);
  const gustG = new T.Gain(0).connect(gustPan);
  const gustF = new T.Filter({ type: 'bandpass', frequency: 300, Q: 1.2 }).connect(gustG);
  new T.Noise('white').connect(gustF).start();
  // Cut-out: a low mechanical hum that winds down as the near rotor brakes.
  const humG = new T.Gain(0).connect(out);
  const humF = new T.Filter({ type: 'lowpass', frequency: 260 }).connect(humG);
  const hum = new T.Oscillator(58, 'sawtooth').connect(humF).start();
  // Rain hiss: bright noise that follows the storm.
  const rainG = new T.Gain(0).connect(out);
  const rainF = new T.Filter({ type: 'bandpass', frequency: 5200, Q: 0.4 }).connect(rainG);
  new T.Noise('white').connect(rainF).start();
  // Thunder: a low rumble with a crack at the front.
  const thPan = new T.Panner(0).connect(out);
  const thG = new T.Gain(0).connect(thPan);
  const thF = new T.Filter({ type: 'lowpass', frequency: 300, Q: 0.4 }).connect(thG);
  new T.Noise('brown').connect(thF).start();
  return { windF, windG, swishG, swishF, seaF, seaG, gustPan, gustG, gustF, humG, hum, rainG, thPan, thG, thF };
}
// The rotor nearest the camera sets the swish.
function nearTurbine() {
  let best = farm[0], bd = Infinity;
  for (const t of farm) {
    const d = Math.hypot(t.x - camera.position.x, t.z - camera.position.z);
    if (d < bd) { bd = d; best = t; }
  }
  return { t: best, d: bd };
}
function voicesStep() {
  const v = voices();
  if (!v) return;
  const now = kit.ac!.currentTime, w = windNow() * calm;
  v.windF.frequency.setTargetAtTime(250 + w * 55, now, 0.3);
  v.windG.gain.setTargetAtTime((0.04 + 0.3 * smooth(0, 25, w)) * (0.85 + 0.15 * gustNoise(clock)) * calm, now, 0.3);
  const { t, d } = nearTurbine();
  // Each blade passing the tower makes one whoom.
  const near = clamp(400 / Math.max(d, 100)) ** 1.5;
  const sw = 0.5 - 0.5 * Math.cos(t.ang * 3);
  v.swishG.gain.setTargetAtTime(near * (t.omega / OMAX) * 0.35 * sw * sw, now, 0.04);
  v.swishF.frequency.setTargetAtTime(400 + 600 * (t.omega / OMAX), now, 0.2);
  const waves = 0.3 + w / 30;
  v.seaG.gain.setTargetAtTime((0.05 + 0.1 * waves) * (0.7 + 0.3 * Math.sin(clock * 0.7)) * calm, now, 0.4);
  v.seaF.frequency.setTargetAtTime(350 + 700 * waves, now, 0.5);
  v.rainG.gain.setTargetAtTime(0.14 * smooth(0.25, 0.9, storm.k) * calm, now, 0.5);
  // The hum winds down when the near rotor feathers in a storm.
  const running = !t.feathered;
  if (nearWasRunning && !running) {
    v.humG.gain.cancelScheduledValues(now);
    v.humG.gain.setValueAtTime(0.12 * near + 0.03, now);
    v.humG.gain.linearRampToValueAtTime(0, now + 6);
    v.hum.frequency.setValueAtTime(58, now);
    v.hum.frequency.exponentialRampToValueAtTime(22, now + 6);
  }
  nearWasRunning = running;
}
function gustSound(pan: number) {
  const v = voices();
  if (!v) return;
  const now = kit.ac!.currentTime;
  // No two gusts sound the same.
  const peak = 1400 + Math.random() * 900, len = 2.6 + Math.random() * 0.8;
  v.gustPan.pan.cancelScheduledValues(now);
  v.gustPan.pan.setValueAtTime(clamp(pan * 0.9, -1, 1), now);
  v.gustPan.pan.linearRampToValueAtTime(clamp(-pan * 0.4, -1, 1), now + len);
  v.gustF.frequency.cancelScheduledValues(now);
  v.gustF.frequency.setValueAtTime(260, now);
  v.gustF.frequency.exponentialRampToValueAtTime(peak, now + len * 0.4);
  v.gustF.frequency.exponentialRampToValueAtTime(320, now + len);
  v.gustG.gain.cancelScheduledValues(now);
  v.gustG.gain.setValueAtTime(0, now);
  v.gustG.gain.linearRampToValueAtTime(0.32 + Math.random() * 0.08, now + len * 0.35);
  v.gustG.gain.linearRampToValueAtTime(0, now + len);
}

// Thunder arrives late, on the audio clock: light first, sound after.
// The farther the bolt, the later, softer and duller the rumble.
function thunder(delay: number, dist: number, pan: number) {
  const v = voices();
  if (!v) return;
  const t0 = kit.ac!.currentTime + delay, near = clamp(1600 / dist, 0.3, 1);
  v.thPan.pan.setValueAtTime(clamp(pan * 1.2, -1, 1), t0);
  v.thF.frequency.cancelScheduledValues(t0);
  v.thF.frequency.setValueAtTime(220 + 500 * near, t0);
  v.thF.frequency.exponentialRampToValueAtTime(70, t0 + 3.5);
  v.thG.gain.cancelScheduledValues(t0);
  v.thG.gain.setValueAtTime(0, t0);
  v.thG.gain.linearRampToValueAtTime(0.55 * near, t0 + 0.06);
  v.thG.gain.setTargetAtTime(0.25 * near, t0 + 0.1, 0.4);
  v.thG.gain.setTargetAtTime(0, t0 + 1.2, 1.1 + Math.random() * 0.6);
}

/* ---------- gestures ---------- */
const flash = { t0: -1, k: 0, amp: 1, next: 0 };
// Raindrops that strike the lens in a storm.
const hits: { x: number; y: number; t0: number; s: number; R: number }[] = [];
const hitV = new THREE.Vector3();
function lensHit() {
  if (hits.length >= 8) hits.shift();
  let x = 0.08 + Math.random() * 0.84, y = 0.12 + Math.random() * 0.8;
  // Most strikes land on a lamp, so its disc swells and pulses.
  if (Math.random() < 0.7) {
    const t = farm[Math.floor(Math.random() * farm.length)];
    hitV.set(t.x, Math.random() < 0.5 ? 62 : 116, t.z).project(camera);
    if (Math.abs(hitV.x) < 1 && Math.abs(hitV.y) < 1 && hitV.z < 1) {
      x = hitV.x * 0.5 + 0.5 + (Math.random() - 0.5) * 0.04;
      y = hitV.y * 0.5 + 0.5 + (Math.random() - 0.5) * 0.04;
    }
  }
  hits.push({ x, y, t0: clock, s: 0.6 + Math.random() * 0.5, R: 0.06 + Math.random() * 0.1 });
}
// A bolt in front, somewhere over the farm; its thunder comes late for the distance.
function bolt() {
  const az = (Math.random() - 0.5) * 0.9, el = 0.04 + Math.random() * 0.16;
  const yaw = camera.rotation.y + az;
  U.uFlashDir.value.set(-Math.sin(yaw) * Math.cos(el), Math.sin(el), -Math.cos(yaw) * Math.cos(el)).normalize();
  flash.t0 = clock; flash.amp = 0.6 + Math.random() * 0.6;
  flash.next = clock + 3 + Math.random() * 6;
  const dist = 1000 + Math.random() * 2400;
  thunder(dist / 343, dist, Math.sin(az));
}
function gust(pan = 0, auto = false) {
  const start = camera.position.x * WIND_DIR[0] + camera.position.z * WIND_DIR[1];
  fronts.push({ s: start, amp: FRONT_AMP * (0.85 + Math.random() * 0.3) });
  if (fronts.length > 4) fronts.shift();
  gustSound(pan);
  if (!auto) wake();
}
function setView(i: number) {
  if (i === (cut.next >= 0 ? cut.next : opts.view)) return;
  if (PICKS.includes(VIEWS[i])) ui.choice!.set(VIEWS[i]);
  if (!ready) { opts.view = i; aimCamera(); return; }
  cut.next = i; cut.t = 0;
  look.toYaw = 0; look.toPitch = 0;
  wake();
}

// Pointer: a press turns into a drag after 8 px, or a hold after 260 ms; else it is a tap.
const pt = { down: false, drag: false, x: 0, y: 0, yaw0: 0, pitch0: 0, id: -1 };
let heldKey = '', holdTimer = 0;
function armStorm() {
  holdTimer = setTimeout(() => { storm.on = true; wake(); }, 260);
  wake();
}
function endStorm() {
  clearTimeout(holdTimer);
  if (storm.on) { storm.on = false; wake(); }
}
function cancelHold() {
  pt.down = false;
  heldKey = '';
  stage.classList.remove('held');
  endStorm();
}
stage.addEventListener('pointerdown', e => {
  if (e.button > 0 || e.target !== canvas || pt.down || heldKey) return;
  stage.setPointerCapture?.(e.pointerId);
  Object.assign(pt, { down: true, drag: false, x: e.clientX, y: e.clientY, yaw0: look.toYaw, pitch0: look.toPitch, id: e.pointerId });
  armStorm();
});
stage.addEventListener('pointermove', e => {
  if (!pt.down || e.pointerId !== pt.id) return;
  const dx = e.clientX - pt.x, dy = e.clientY - pt.y;
  if (storm.on) { wake(); return; }
  if (!pt.drag && Math.hypot(dx, dy) > 8) { pt.drag = true; clearTimeout(holdTimer); stage.classList.add('held'); }
  if (!pt.drag) return;
  // The look follows the finger; it stays within a quarter of the frame.
  const css = shot.f / (W / stage.clientWidth);
  const hf = Math.atan(stage.clientWidth / 2 / css), vf = Math.atan(stage.clientHeight / 2 / css);
  look.toYaw = clamp(pt.yaw0 + dx / css, -hf * 0.5, hf * 0.5);
  look.toPitch = clamp(pt.pitch0 + dy / css, -vf * 0.5, vf * 0.5);
  wake();
});
function release(e: PointerEvent) {
  if (!pt.down || e.pointerId !== pt.id) return;
  const tap = e.type === 'pointerup' && !storm.on && !pt.drag;
  cancelHold();
  if (!tap) return;
  // A tap sends a gust; its sound pans from the side that was tapped.
  const r = stage.getBoundingClientRect();
  gust(((e.clientX - r.left) / r.width) * 2 - 1);
}
stage.addEventListener('pointerup', release);
stage.addEventListener('pointercancel', release);
stage.addEventListener('lostpointercapture', release);
window.addEventListener('blur', cancelHold);
// Space: a tap sends a gust; holding it brings the storm.
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || (e.target !== stage && e.target !== document.body)) return;
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (e.repeat || heldKey || pt.down) return;
    heldKey = e.key;
    armStorm();
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    const cur = PICKS.indexOf(VIEWS[cut.next >= 0 ? cut.next : opts.view]);
    const d = e.key === 'ArrowLeft' ? -1 : 1;
    setView(VIEWS.indexOf(PICKS[(cur + d + PICKS.length) % PICKS.length]));
  }
});

document.addEventListener('keyup', e => {
  if (!heldKey || e.key !== heldKey) return;
  const held = storm.on;
  cancelHold();
  if (!held) gust();
});
stage.addEventListener('blur', () => { if (heldKey) cancelHold(); });

/* ---------- bar ---------- */
Object.assign(act, {
  view: (v: string) => setView(VIEWS.indexOf(v)),
  wind: (v: number) => { opts.wind = v; save('wind', v); wake(); },
  gust: () => gust(0),
  fog: (v: string) => { opts.fog = v; wake(); },
  lbox: (v: boolean) => { opts.lbox = v; stage.classList.toggle('letterbox', v); },
});
stage.classList.toggle('letterbox', opts.lbox);
onReducedChange(v => { reduce = v; wake(); });
sound.onChange(on => { if (on) wake(); });

/* ---------- tune ---------- */
// Tuning values reach the passes here; the camera reads the rest each frame.
function applyTune() {
  const d = dofPass.uniforms;
  d.uBlades.value = TUNE.blades; d.uOval.value = TUNE.oval; d.uRim.value = TUNE.rim; d.uCat.value = TUNE.cat;
  d.uLampW.value = TUNE.lampW; d.uLampT.value = TUNE.lampT;
  bloom.strength = TUNE.bloom;
  grade.uniforms.uStreakK.value = TUNE.streaks;
  grade.uniforms.uGrainK.value = TUNE.grain;
}
applyTune();
if (TUNING) tunePanel();
function tunePanel() {
  // Each row: key, label, min, max, step.
  const ROWS: ([string] | [string, string, number, number, number])[] = [
    ['Lens'], ['focus', 'Focus', 0.3, 3, 0.01], ['aperture', 'Aperture', 0, 4, 0.01],
    ['blades', 'Blades', 0, 9, 1], ['oval', 'Oval', 0.3, 1.5, 0.01], ['rim', 'Rim', 0, 1, 0.01], ['cat', "Cat's eye", 0, 1.5, 0.01],
    ['lampW', 'Lamp weight', 0, 120, 1], ['lampT', 'Lamp level', 0, 1, 0.01],
    ['Storm'], ['strikes', 'Strikes', 0, 4, 0.05], ['strikeR', 'Strike size', 0.3, 3, 0.01],
    ['Light'], ['bloom', 'Bloom', 0, 2, 0.01], ['streaks', 'Streaks', 0, 4, 0.05], ['exposure', 'Exposure', 0.3, 3, 0.01], ['grain', 'Grain', 0, 3, 0.05],
    ['Air'], ['fog', 'Fog', 0, 2, 0.01], ['wakes', 'Wakes', 0, 3, 0.05],
  ];
  const css = document.createElement('style');
  css.textContent = `
.tune { position: fixed; top: 12px; right: 12px; z-index: 50; width: 250px; max-height: calc(100dvh - 24px); overflow: auto;
  padding: 10px 12px; font: 12px/1.3 B612, system-ui, sans-serif; color: var(--muted);
  background: oklch(0.17 0.012 275 / 0.92); border: 1px solid var(--line); border-radius: 12px;
  -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); }
.tune h3 { margin: 10px 0 4px; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink, #fff); }
.tune h3:first-of-type { margin-top: 2px; }
.tune label { display: grid; grid-template-columns: 76px 1fr 38px; align-items: center; gap: 6px; }
.tune input { width: 100%; accent-color: oklch(0.7 0.15 25); }
.tune output { text-align: right; font-variant-numeric: tabular-nums; }
.tune .row { display: flex; gap: 6px; margin-top: 10px; }
.tune .row button { flex: 1; padding: 5px 0; font: inherit; color: inherit; background: oklch(0.24 0.014 275); border: 1px solid var(--line); border-radius: 8px; cursor: pointer; }
.tune .row button[aria-pressed="true"] { background: oklch(0.42 0.13 25); color: #fff; }
@media (max-width: 600px) { .tune { top: auto; bottom: 8px; right: 8px; left: 8px; width: auto; max-height: 45dvh; } }`;
  document.head.append(css);
  const box = document.createElement('div');
  box.className = 'tune';
  box.setAttribute('aria-label', 'Tune');
  const inputs: Record<string, [HTMLInputElement, HTMLOutputElement]> = {};
  const fmt = (k: string, v: number) => k === 'blades' ? (v < 3 ? 'round' : String(v)) : String(+v.toFixed(2));
  const keep = () => save('tune', JSON.stringify(TUNE));
  for (const [k, label, min, max, step] of ROWS) {
    if (!label) { const h = document.createElement('h3'); h.textContent = k; box.append(h); continue; }
    const row = document.createElement('label');
    row.innerHTML = `<span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}"><output></output>`;
    const inp = row.querySelector('input')!, out = row.querySelector('output')!;
    inp.value = TUNE[k] as unknown as string; out.textContent = fmt(k, TUNE[k]);
    inp.addEventListener('input', () => { TUNE[k] = +inp.value; out.textContent = fmt(k, TUNE[k]); applyTune(); keep(); wake(); });
    // A double click returns one value to its default.
    inp.addEventListener('dblclick', () => { TUNE[k] = TUNE0[k]; inp.value = TUNE[k] as unknown as string; out.textContent = fmt(k, TUNE[k]); applyTune(); keep(); wake(); });
    inputs[k] = [inp, out];
    box.append(row);
  }
  const bar = document.createElement('div');
  bar.className = 'row';
  bar.innerHTML = '<button type="button" data-a="storm" aria-pressed="false">Storm</button><button type="button" data-a="copy">Copy</button><button type="button" data-a="reset">Reset</button>';
  bar.addEventListener('click', e => {
    const b = (e.target as Element).closest('button');
    if (!b) return;
    if (b.dataset.a === 'storm') { storm.on = !storm.on; b.setAttribute('aria-pressed', String(storm.on)); }
    if (b.dataset.a === 'copy') {
      // Copy holds only the values that differ from the defaults.
      const diff = Object.fromEntries(Object.entries(TUNE).filter(([k, v]) => v !== TUNE0[k]));
      navigator.clipboard?.writeText(JSON.stringify(diff)).then(() => { b.textContent = 'Copied'; setTimeout(() => (b.textContent = 'Copy'), 1200); }, () => {});
    }
    if (b.dataset.a === 'reset') {
      Object.assign(TUNE, TUNE0);
      for (const k in inputs) { inputs[k][0].value = TUNE[k] as unknown as string; inputs[k][1].textContent = fmt(k, TUNE[k]); }
      applyTune(); keep();
    }
    wake();
  });
  box.append(bar);
  document.body.append(box);
}

/* ---------- start ---------- */
resize();
new ResizeObserver(() => resize()).observe(stage);
// A new quality choice clears the slow-frame step.
onQuality(() => {
  rung = 0; low = false; runT = 0; slowT = 0; avgDt = 1 / 60;
  bloom.enabled = true; dofPass.enabled = true;
  grade.uniforms.uStreak.value = 1; U.uSteps.value = 16;
  resize();
});
ready = true;
markReady();
requestAnimationFrame(() => canvas.classList.add('on'));
whenVisible(stage, v => {
  visible = v;
  if (v) { wake(); return; }
  cancelHold();
  cancelAnimationFrame(raf);
  clearTimeout(timer);
  raf = 0;
  kit.rest(() => !visible);
});
wake();
