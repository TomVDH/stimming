import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { initPage, whenVisible, pixelRatio, onQuality, linFit, oklchLinear, reduced, onReducedChange, quality, audioKit, stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { FIG_GLSL } from '../figures.js';

type Vec2 = [number, number];
type Vec3 = [number, number, number];
type Vec4 = [number, number, number, number];
interface PathPoint { x: number; z: number }
interface History extends PathPoint { t: number; ph: number; face: number }
interface Smoke { period: number; draw: number; ph0: number; clock: number; exhaleIn: number; tick?: number }
interface QueueSpot extends PathPoint { who: Person | null }
interface RackSlot extends PathPoint { bike: Person | null }
interface ParkSpot extends PathPoint { park: number }
interface Person {
  kind: number; x: number; z: number; y: number; face: number; ph: number; gait: number;
  path: PathPoint[]; speed: number; state: string; t: number; hold: number; ember: number;
  hist: History[]; alpha: number; gone: boolean; umb: boolean; build: number; seed: number; walkPose: number;
  task?: string; standPose?: number; smk?: Smoke | null; spot?: QueueSpot; ride?: number;
  slot?: RackSlot | null; pk?: ParkSpot; left?: boolean; owner?: Person; hangT?: number;
  smokes?: boolean; box?: Person; can?: Person; trolley?: Person; kicker?: Person; run?: boolean;
  couple?: boolean; staffer?: Person; youth?: boolean; gang?: boolean; vmax?: number;
  dud?: boolean; wheelie?: boolean; thing?: number; role?: string; partner?: Person;
  delay?: number; wh?: number; tx?: number; accel?: number; fleeHold?: number;
  started?: boolean; shiftT?: number; swapT?: number; scale?: number; sx?: number; sz?: number;
  parked?: Person;
}
interface Sitter { x: number; seat: number; up: number; a: number; state: string; t: number; lean: number; ph: number }
interface LateWindow { x: number; y: number; z: number; tv: boolean; on: boolean; k: number; tall?: boolean }
interface Press {
  id: number; x: number; y: number; at: number; drag: boolean; hold: boolean; hit: boolean;
  yaw: number; pitch: number; timer?: number;
}
interface OrderRun { w: Well; sauce: string; rest: number; shook: boolean; tick?: number }
interface Well {
  x: number; crown: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; g: THREE.Group;
  fries: THREE.Group; friesMat: THREE.ShaderMaterial;
  boil: number; foam: number; fry: number; stage: number; inOil: boolean; t: number;
  y: number; vy: number; shake: number; dip: number; steamAcc?: number;
}
interface Materials {
  paint: THREE.ShaderMaterial; trim: THREE.ShaderMaterial; plinth: THREE.ShaderMaterial;
  steelOut: THREE.ShaderMaterial; awning: THREE.ShaderMaterial; inWall: THREE.ShaderMaterial;
  inPlain: THREE.ShaderMaterial; steel: THREE.ShaderMaterial; dark: THREE.ShaderMaterial;
  gable: THREE.ShaderMaterial; cooler: THREE.MeshBasicMaterial;
  village: THREE.ShaderMaterial; menu: THREE.ShaderMaterial;
}
interface WeatherSpec { n: number; fall: number; wet: number; haze: number; dens: number }
interface Engine { o: OscillatorNode; o2: OscillatorNode; e: GainNode; pn: StereoPannerNode; tyre: AudioBufferSourceNode; base: number; px: number; bike: boolean }
interface Act {
  order(): void; sign(v: string): void; sauce(v: string): void; drop(): void; shake(): void;
  fill(): void; neon(v: string): void; tilt(v: number): void; traffic(on: boolean): void;
  moths(on: boolean): void; people(v: string): void; weather(v: string): void;
  camcorder(on: boolean): void; reset(): void;
}
type TiltPass = ShaderPass & { dir?: Vec2 };
interface SoundBed { g: GainNode; flt: BiquadFilterNode }
interface SoundGraph {
  ac: AudioContext; bus: GainNode; verb: ConvolverNode; humG: GainNode;
  fry: SoundBed; road: SoundBed; rainB: SoundBed; windB: SoundBed; crowd: SoundBed;
  nextBeat: number; engines: Map<Person, Engine>; crackAcc: number;
}
interface GradeOptions { bloom: Vec3; tint: Vec3; vig: number; vigIn: number; grain: number }
mark('libs');

const stage = document.getElementById('stage')!;
// Handlers bind once the scene exists.
const act: Act = { order() {}, sign() {}, sauce() {}, drop() {}, shake() {}, fill() {}, neon() {}, tilt() {}, traffic() {}, moths() {}, people() {}, weather() {}, camcorder() {}, reset() {} };
const QS = new URLSearchParams(location.search);

/* ---------- sauces and neon ---------- */
const SAUCES: { value: string; label: string; lch: Vec3 }[] = [
  { value: 'mayo', label: 'Mayonnaise', lch: [0.93, 0.05, 95] },
  { value: 'andalouse', label: 'Andalouse', lch: [0.72, 0.13, 50] },
  { value: 'samurai', label: 'Samurai', lch: [0.66, 0.17, 38] },
  { value: 'stoof', label: 'Stoofvlees', lch: [0.34, 0.06, 45] },
  { value: 'curry', label: 'Curry ketchup', lch: [0.5, 0.17, 28] },
  { value: 'tartaar', label: 'Tartaar', lch: [0.88, 0.04, 120] },
  { value: 'pickles', label: 'Pickles', lch: [0.78, 0.15, 92] },
];
// Each neon gas glows in its own colour.
const NEON: Record<string, Vec3> = { red: [0.66, 0.24, 28], blue: [0.62, 0.17, 255], green: [0.8, 0.2, 145] };

// Weather sits on the bar. Its pick keeps the key it had as a Settings row.
const WX_KEY = 'stimming.frietkot.weather';
const WX_PICKS = [{ value: 'shift', label: 'Changing' }, { value: 'dry', label: 'Dry' }, { value: 'drizzle', label: 'Drizzle' }, { value: 'rain', label: 'Rain' }, { value: 'fog', label: 'Fog' }];
const wxSaved = (() => { try { return localStorage.getItem(WX_KEY); } catch { return null; } })();
const ui = initPage({ id: 'frietkot', bar: {
  choice: { label: 'Weather', display: 'stepper', value: WX_PICKS.some(o => o.value === wxSaved) ? wxSaved as string : 'shift', options: WX_PICKS,
    onPick: v => { try { localStorage.setItem(WX_KEY, v); } catch { /* storage is optional */ } act.weather(v); } },
  settings: [
    // The place first, then the lens.
    { type: 'choice', id: 'sign', group: 'Place', label: 'Sign', display: 'stepper', value: 'board', persist: true, onPick: v => act.sign(v),
      options: [{ value: 'neon', label: 'Neon' }, { value: 'board', label: 'Lit board' }, { value: 'box', label: 'Lightbox' }] },
    { type: 'choice', id: 'neon', group: 'Place', label: 'Neon colour', display: 'stepper', value: 'red', persist: true, onPick: v => act.neon(v),
      options: [{ value: 'red', label: 'Red' }, { value: 'blue', label: 'Blue' }, { value: 'green', label: 'Green' }] },
    { type: 'toggle', id: 'traffic', group: 'Place', label: 'Traffic', value: true, persist: true, onToggle: on => act.traffic(on) },
    { type: 'slider', id: 'tilt', group: 'Lens', label: 'Tilt-shift', min: 0, max: 1, step: 0.01, value: 0.4, persist: true, onInput: v => act.tilt(v) },
    { type: 'toggle', id: 'camcorder', group: 'Lens', label: 'Camcorder', value: true, persist: true, onToggle: on => act.camcorder(on) },
  ],
  reset: () => act.reset(),
  quality: true,
  keys: [['drag', 'look around'], ['scroll', 'zoom the view']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Look around'], ['scroll', 'Zoom the view']],
} });

// Seeded random keeps the square the same on every load.
let seed = 4021;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// The establishing title types on once the intro has gone, holds, then fades.
const ESTABLISH = ['Vrijdagavond', "Op 't kerkplein"];
function establish() {
  const box = document.createElement('div');
  box.className = 'establish';
  box.setAttribute('aria-hidden', 'true');
  const lines = ESTABLISH.map((t, i) => { const p = document.createElement('p'); p.className = 'e' + (i + 1); box.append(p); return p; });
  stage.append(box);
  const cur = document.createElement('span');
  cur.className = 'cur';
  cur.textContent = '\u2588';
  const fade = () => setTimeout(() => { box.classList.add('out'); setTimeout(() => box.remove(), 1400); }, 3800);
  if (reduced()) { lines.forEach((p, i) => (p.textContent = ESTABLISH[i])); fade(); return; }
  let li = 0, ci = 0;
  const type = () => {
    const p = lines[li];
    p.textContent = ESTABLISH[li].slice(0, ++ci);
    p.append(cur);
    if (ci < ESTABLISH[li].length) return setTimeout(type, 70 + Math.random() * 50);
    if (++li < lines.length) { ci = 0; return setTimeout(type, 520); }
    setTimeout(() => cur.remove(), 1600);
    fade();
  };
  type();
}
function whenIntroGone(fn: () => void) {
  if (!document.querySelector('.intro')) return setTimeout(fn, 900);
  const mo = new MutationObserver(() => { if (!document.querySelector('.intro')) { mo.disconnect(); setTimeout(fn, 900); } });
  mo.observe(document.body, { childList: true, subtree: true });
}

mark('build');
let markReady!: () => void;
const sceneReady = new Promise<void>(r => { markReady = () => { mark('first-frame'); r(); }; });
playIntro({ ready: pageReady() });
sceneReady.then(() => whenIntroGone(establish));

let renderer!: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false; ui.hideControls?.(); markReady();
  throw err;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
const canvas = renderer.domElement;
stage.prepend(canvas);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1200);
// The performance ladder's rung; slow frames raise it, never lower it.
let rung = 0;
const V3 = (a: Vec3) => new THREE.Vector3(...a);

/* ---------- the shack's measures, in metres ---------- */
// The front faces +z. The service window is an opening in the front wall.
const S: { x0: number; x1: number; z0: number; floor: number; top: number; ap: Vec4; apZ: number; lamp: Vec3; neonA: Vec3; neonB: Vec3; strip: Vec3; vent: Vec3 } = {
  x0: -2.5, x1: 2.5, z0: -2.4, floor: 0.25, top: 2.7,
  ap: [-2.0, 0.9, 1.05, 2.05],   // window x0, x1, y0, y1
  apZ: 1.2,                      // front wall plane
  lamp: [-0.55, 2.6, -0.2],      // ceiling tube, inside
  neonA: [-2.52, 2.745, 1.3], neonB: [2.52, 2.745, 1.3],
  strip: [-0.55, 2.0, 1.42],     // warm tube under the awning
  vent: [1.7, 3.6, -1.7],
};
// The seating room on the right: lower, with steamed-up windows.
// Its roof falls from the kiosk side (topL) to the far end (topR).
const A = { x0: 2.5, x1: 6.0, z0: -1.6, z1: 1.0, top: 2.62, topL: 2.62, topR: 2.2, wins: [[2.9, 4.1], [4.4, 5.6]], wy: [0.95, 1.95] };
const annexTop = (x: number) => A.topL + (A.topR - A.topL) * (x - A.x0) / (A.x1 - A.x0);
// The oil sits at a working height above the shack floor.
const OIL_Y = 1.12, WELL_Z = 0.3, WELLS = [-1.45, -0.5];
// The sign box's lit face, for its reflection: depth and x0, x1, y0, y1.
const SIGN_REF = { z: 1.15, r: [-2.2, 1.3, S.top + 0.12, S.top + 0.74].map(v => v.toFixed(2)).join(', ') };

/* ---------- light ---------- */
// One uniform set feeds every surface, the shaft and the steam.
const U = {
  uLamp: { value: V3(S.lamp) },
  uLampCol: { value: new THREE.Vector3() },
  uAp: { value: new THREE.Vector4(...S.ap) },
  uApZ: { value: S.apZ },
  uWin: { value: new THREE.Vector3() },
  uStrip: { value: V3(S.strip) },
  uStripCol: { value: new THREE.Vector3() },
  uNeonA: { value: V3(S.neonA) },
  uNeonB: { value: V3(S.neonB) },
  uNeonCol: { value: new THREE.Vector3() },
  uSky: { value: new THREE.Vector3(...linFit(0.3, 0.04, 262)).multiplyScalar(0.05) },
  uGround: { value: new THREE.Vector3(...linFit(0.3, 0.03, 60)).multiplyScalar(0.02) },
  uHaze: { value: new THREE.Vector3(...linFit(0.2, 0.03, 50)).multiplyScalar(0.3) },
  uHazeK: { value: 0.009 },
  uTime: { value: 0 },
  uFlare: { value: 0 },
  // Outside, the window light reads brighter than the lamp's falloff gives.
  uOut: { value: 6.5 },
  uVeh0: { value: new THREE.Vector4() },
  uPartyP: { value: new THREE.Vector3(-24, 2.2, -60.5) },
  uPartyCol: { value: new THREE.Vector3() },
  uRefSign: { value: new THREE.Vector3() },
  uSodium: { value: new THREE.Vector3(...linFit(0.78, 0.16, 62)).multiplyScalar(14) },
  uStreet: { value: [[-12, 5.8, -38], [8, 5.8, -46], [22, 5.8, -36], [-39, 5.8, -55]].map(v => new THREE.Vector3(...v)) },
  uRefCone: { value: new THREE.Vector3() },
  uRefBox: { value: new THREE.Vector3(1.0, 0.7, 0.45).multiplyScalar(0.55) },
  uVeh1: { value: new THREE.Vector4() },
  // The bus's lit cabin: x, z, half length, strength.
  uBus: { value: new THREE.Vector4() },
  // The shelter's ad panel: x, z, strength.
  uAd: { value: new THREE.Vector3() },
  uWet: { value: 0 },
  uRipple: { value: 0 },
  uAnnexP: { value: new THREE.Vector3((A.x0 + A.x1) / 2, 1.45, A.z1 - 0.1) },
  uAnnexCol: { value: new THREE.Vector3() },
};
// The window's warm light; a drop flares it for a moment.
const LAMP = new THREE.Vector3(...oklchLinear(0.9, 0.07, 70));
function setLight() {
  const f = 1 + 0.3 * U.uFlare.value;
  U.uLampCol.value.copy(LAMP).multiplyScalar(7 * f);
  // What the lens sees through the window: the lit back wall and steam.
  U.uWin.value.copy(LAMP).multiplyScalar(1.4 * f);
  U.uStripCol.value.copy(LAMP).multiplyScalar(0.9);
  U.uAnnexCol.value.copy(LAMP).multiplyScalar(1.1);
}
let neonKey = 'red';
const neonLin = new THREE.Vector3();
function setNeon(k: string) {
  neonKey = NEON[k] ? k : 'red';
  neonLin.set(...linFit(...NEON[neonKey]) as Vec3);
  U.uNeonCol.value.copy(neonLin).multiplyScalar(0.7);
  neonMat.color.setRGB(neonLin.x * 4, neonLin.y * 4, neonLin.z * 4);
  signMat.uniforms.uCol.value.copy(neonLin);
  if (typeof signKey === 'undefined' || signKey === 'neon') U.uRefSign.value.copy(neonLin).multiplyScalar(1.3);
  for (const m of electrodeMats) m.color.setRGB(neonLin.x * 6, neonLin.y * 6, neonLin.z * 6);
}

const LIGHT = /* glsl */`
uniform vec3 uLamp, uLampCol, uWin, uStrip, uStripCol, uNeonA, uNeonB, uNeonCol, uSky, uGround, uHaze, uAnnexP, uAnnexCol;
uniform vec4 uAp;
uniform float uApZ, uHazeK, uOut;
uniform vec4 uVeh0, uVeh1, uBus;
uniform vec3 uAd;
// A light along a segment on the x axis: the bus's row of windows.
vec3 busLight(vec3 p, vec3 n) {
  if (uBus.w <= 0.0) return vec3(0.0);
  vec3 q = vec3(clamp(p.x, uBus.x - uBus.z, uBus.x + uBus.z), 1.9, uBus.y);
  vec3 L = q - p;
  float d2 = dot(L, L);
  return vec3(1.0, 0.82, 0.58) * uBus.w * max(dot(n, L * inversesqrt(d2)), 0.0) / (d2 + 1.5);
}
uniform vec3 uPartyP, uPartyCol, uRefSign, uRefCone, uRefBox, uSodium;
uniform vec3 uStreet[4];
// A vehicle's headlights: x, z, heading, power.
vec3 veh(vec3 p, vec4 v) {
  if (v.w <= 0.0) return vec3(0.0);
  vec3 L = vec3(v.x, 0.7, v.y) - p;
  float d2 = dot(L, L);
  float spot = smoothstep(0.8, 0.95, dot(-L * inversesqrt(d2), normalize(vec3(v.z, -0.1, 0.0))));
  return vec3(1.0, 0.92, 0.78) * v.w * spot / (d2 + 0.5);
}
// Light from the ceiling tube passes the window opening only.
// The tube has length, so the edge grows soft with distance.
float apMask(vec3 p) {
  if (p.z <= uApZ) return 0.0;
  float t = (uApZ - uLamp.z) / (p.z - uLamp.z);
  vec2 q = uLamp.xy + t * (p.xy - uLamp.xy);
  vec2 s = vec2(0.55, 0.12) * (1.0 - t) + 0.01;
  float mx = smoothstep(uAp.x - s.x, uAp.x + s.x, q.x) * (1.0 - smoothstep(uAp.y - s.x, uAp.y + s.x, q.x));
  float my = smoothstep(uAp.z - s.y, uAp.z + s.y, q.y) * (1.0 - smoothstep(uAp.w - s.y, uAp.w + s.y, q.y));
  return mx * my;
}
// A soft box test on the window plane, for reflections.
// w: blur across and blur up; wet ground smears a reflection upward.
float rectSoft(vec2 q, vec4 r, vec2 w) {
  return smoothstep(r.x - w.x, r.x + w.x, q.x) * (1.0 - smoothstep(r.y - w.x, r.y + w.x, q.x))
       * smoothstep(r.z - w.y, r.z + w.y, q.y) * (1.0 - smoothstep(r.w - w.y, r.w + w.y, q.y));
}
// A lit rectangle at depth z, as it lies in a wet surface.
vec3 reflRect(vec3 p, vec3 r, float gloss, float z, vec4 rc, vec3 col) {
  if (r.z > -0.01 || p.z <= z) return vec3(0.0);
  float t = (z - p.z) / r.z;
  vec3 q = p + r * t;
  float w = 0.06 + t * (1.0 - gloss) * 0.5;
  return col * rectSoft(q.xy, rc, vec2(w, w * 4.0 + 0.1)) / (1.0 + t * 0.15);
}
// Closest point on the neon strip.
vec3 neonPt(vec3 p) {
  vec3 ba = uNeonB - uNeonA;
  return uNeonA + ba * clamp(dot(p - uNeonA, ba) / dot(ba, ba), 0.0, 1.0);
}
// inside: 1 for surfaces in the shack, 0 for the world outside.
// gloss: 0 matte, 1 a damp polished stone.
vec3 shade(vec3 p, vec3 n, vec3 v, vec3 alb, float gloss, float inside) {
  vec3 c = vec3(0.0);
  // The ceiling tube.
  vec3 L = uLamp - p;
  float d2 = dot(L, L);
  vec3 l = L * inversesqrt(d2);
  float m = mix(apMask(p) * uOut, 1.0, inside);
  float nl = max(dot(n, l), 0.0);
  c += alb * uLampCol * m * nl / (d2 + 0.05);
  // The tube under the awning lights the counter and the ground in front.
  vec3 Ls = uStrip - p;
  float ds2 = dot(Ls, Ls);
  vec3 ls = Ls * inversesqrt(ds2);
  float front = (1.0 - inside) * smoothstep(uApZ - 0.05, uApZ + 0.1, p.z);
  c += alb * uStripCol * front * max(dot(n, ls), 0.0) / (ds2 + 0.3);
  // The neon strip is a line light.
  vec3 Ln = neonPt(p) - p;
  float dn2 = dot(Ln, Ln);
  vec3 ln = Ln * inversesqrt(dn2);
  c += alb * uNeonCol * (1.0 - inside) * max(dot(n, ln), 0.0) / (dn2 + 0.08);
  // The seating room's windows wash the square in front of them.
  vec3 La = uAnnexP - p;
  float da2 = dot(La, La);
  c += alb * uAnnexCol * (1.0 - inside) * step(uAnnexP.z, p.z) * max(dot(n, La * inversesqrt(da2)), 0.0) / (da2 + 0.5);
  // Headlights sweep over the square.
  vec3 Lv0 = normalize(vec3(uVeh0.x, 0.7, uVeh0.y) - p), Lv1 = normalize(vec3(uVeh1.x, 0.7, uVeh1.y) - p);
  c += alb * (1.0 - inside) * (veh(p, uVeh0) * max(dot(n, Lv0), 0.0) + veh(p, uVeh1) * max(dot(n, Lv1), 0.0));
  // The far streetlights each light a pool on the road.
  for (int i = 0; i < 4; i++) {
    vec3 Lst = uStreet[i] - p;
    float ds = dot(Lst, Lst);
    c += alb * uSodium * (1.0 - inside) * max(dot(n, Lst * inversesqrt(ds)), 0.0) / (ds + 2.0);
  }
  // The party's coloured light spills out of the hall.
  vec3 Lp = uPartyP - p;
  c += alb * uPartyCol * (1.0 - inside) * max(dot(n, normalize(Lp)), 0.0) / (dot(Lp, Lp) + 3.0);
  // The passing bus and the shelter's ad panel throw soft light around them.
  c += alb * busLight(p, n) * (1.0 - inside);
  vec3 Lad = vec3(uAd.x, 1.1, uAd.y) - p;
  c += alb * vec3(0.85, 0.9, 1.0) * uAd.z * max(dot(n, normalize(Lad)), 0.0) / (dot(Lad, Lad) + 0.6) * (1.0 - inside);
  // Sky and ground bounce.
  c += alb * mix(uGround, uSky, 0.5 + 0.5 * n.y);
  if (gloss > 0.0) {
    // Reflections see a calmer surface: the setts break them up, not into tiles.
    vec3 nr = normalize(mix(vec3(0.0, 1.0, 0.0), n, 0.3));
    float fr = 0.02 + 0.98 * pow(1.0 - max(dot(nr, v), 0.0), 5.0);
    vec3 r = reflect(-v, nr);
    vec3 spec = vec3(0.0);
    if (r.z < -0.01 && p.z > uApZ) {
      float t = (uApZ - p.z) / r.z;
      vec3 q = p + r * t;
      // Soft edges that widen with distance; the streak smears upward more than across.
      float w = 0.06 + t * (1.0 - gloss) * 0.5;
      float win = rectSoft(q.xy, uAp, vec2(w, w * 4.0 + 0.1));
      // The image fades along its length, as a wet surface scatters more far off.
      spec += uWin * win / (1.0 + t * 0.15);
      // The neon tube is thin; a blurred image of it is dimmer.
      float tn = (uNeonA.z - p.z) / r.z;
      vec3 qn = p + r * tn;
      float wn = 0.05 + tn * (1.0 - gloss) * 0.35;
      float band = exp(-pow((qn.y - uNeonA.y) / wn, 2.0)) * smoothstep(uNeonB.x + wn, uNeonB.x - wn, abs(qn.x)) * 0.03 / wn;
      spec += uNeonCol * 3.0 * band / (1.0 + tn * 0.15);
    }
    // The sign, the fries, the seating room's light box and windows also lie in the wet.
    spec += reflRect(p, r, gloss, ${SIGN_REF.z}, vec4(${SIGN_REF.r}), uRefSign);
    spec += reflRect(p, r, gloss, ${(S.apZ + 0.03).toFixed(2)}, vec4(1.35, 2.05, 1.2, 2.25), uRefCone);
    spec += reflRect(p, r, gloss, ${(A.z1 + 0.03).toFixed(2)}, vec4(${(A.x0 + 0.25).toFixed(2)}, ${(A.x1 - 0.35).toFixed(2)}, ${(A.topL + 0.16).toFixed(2)}, ${(A.topL + 0.48).toFixed(2)}), uRefBox);
    spec += reflRect(p, r, gloss, ${A.z1.toFixed(2)}, vec4(${A.wins[0][0]}, ${A.wins[0][1]}, ${A.wy[0]}, ${A.wy[1]}), uRefBox * 0.35);
    spec += reflRect(p, r, gloss, ${A.z1.toFixed(2)}, vec4(${A.wins[1][0]}, ${A.wins[1][1]}, ${A.wy[0]}, ${A.wy[1]}), uRefBox * 0.35);
    c += spec * fr * gloss * 0.55;
  }
  return c;
}
vec3 haze(vec3 c, vec3 p) {
  float d = length(p - cameraPosition);
  return mix(c, uHaze, 1.0 - exp(-d * uHazeK));
}
`;

const NOISE = /* glsl */`
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;

const VS = /* glsl */`
varying vec3 vP, vN;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/* ---------- the square ---------- */
// Belgian setts in running bond, damp on top, rough in the joints.
// The road runs between two granite curbs, across the front of the square.
const ROAD = [8.9, 10.95];
const groundMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${LIGHT}
  ${NOISE}
  uniform float uWet, uRipple, uTime;
  varying vec3 vP, vN;
  void main() {
    vec2 g = vP.xz;
    // A sett is 17 by 13 cm; each row shifts at random.
    float row = floor(g.y / 0.13);
    float cx = g.x / 0.17 + hash12(vec2(row, 3.0));
    vec2 id = vec2(floor(cx), row);
    vec2 hs = vec2(0.085, 0.065);
    vec2 f = vec2(fract(cx) * 0.17, fract(g.y / 0.13) * 0.13) - hs;
    float sd = length(max(abs(f) - hs + 0.02, 0.0)) - 0.014;
    // Fine detail fades out where a pixel covers several setts.
    float fw = length(fwidth(g));
    float detail = 1.0 - smoothstep(0.015, 0.06, fw);
    float stone = mix(0.8, 1.0 - smoothstep(-0.012, 0.002, sd), detail);
    float r1 = hash12(id), r2 = hash12(id + 7.7);
    // The road in front of the square: smooth dark asphalt between the two curbs.
    float road = step(${ROAD[0].toFixed(2)}, g.y) * step(g.y, ${ROAD[1].toFixed(2)});
    stone = mix(stone, 1.0, road);
    // Each sett is a low dome with its own tilt.
    vec2 grad = (f / (hs * hs) * 0.0012 + (vec2(r1, r2) - 0.5) * vec2(0.02, 0.05)) * stone * detail;
    vec3 n = normalize(vec3(-grad.x, 1.0, -grad.y));
    vec3 v = normalize(cameraPosition - vP);
    vec3 alb = mix(vec3(0.09, 0.09, 0.1), vec3(0.2, 0.19, 0.17), r1) * (0.85 + 0.3 * fbm(g * 0.7));
    alb = mix(alb * 0.5, alb, stone);
    alb = mix(alb, vec3(0.055, 0.055, 0.06) * (0.85 + 0.3 * fbm(g * 3.0)), road);
    grad *= 1.0 - road;
    n = normalize(vec3(-grad.x, 1.0, -grad.y));
    // Damp patches shine more; joints stay rough.
    float wet = 0.55 + 0.45 * smoothstep(0.35, 0.65, fbm(g * 0.25 + 4.0));
    float gloss = mix(stone * wet * mix(0.55, 0.85, r2), mix(0.75, 0.92, stone), uWet);
    alb *= mix(1.0, 0.6, uWet);
    // Wet stone is never flat: a fine unevenness wobbles the reflections.
    vec2 wob = vec2(fbm(g * 3.1 + 7.0), fbm(g * 3.1 + 19.0)) - 0.5;
    n = normalize(n + vec3(wob.x, 0.0, wob.y) * 0.06 * (0.3 + uWet) * detail);
    // Rain rings: each cell starts a ring at its own moment.
    if (uRipple > 0.0) {
      vec2 rc = floor(g * 2.2), rf = fract(g * 2.2) - 0.5;
      vec2 o = vec2(hash12(rc + 3.1), hash12(rc + 7.7)) - 0.5;
      float rt = fract(uTime * 1.1 + hash12(rc));
      vec2 rd = rf - o * 0.5;
      float rr = length(rd), front = rt * 0.42;
      float ring = sin((rr - front) * 70.0) * smoothstep(front + 0.05, front, rr) * smoothstep(0.0, 0.03, rr) * (1.0 - rt);
      n = normalize(n + vec3(rd.x, 0.0, rd.y) / max(rr, 1e-3) * ring * 0.5 * uRipple * detail);
    }
    vec3 c = shade(vP, n, v, alb, gloss, 0.0);
    // Contact shade round the shack and the seating room.
    vec2 dq = max(max(vec2(${S.x0.toFixed(2)}, ${S.z0.toFixed(2)}) - g, g - vec2(${A.x1.toFixed(2)}, ${S.apZ.toFixed(2)})), 0.0);
    c *= mix(0.4, 1.0, smoothstep(0.0, 1.3, length(dq)));
    gl_FragColor = vec4(haze(c, vP), 1.0);
  }`,
});
groundMat.extensions = { derivatives: true } as unknown as THREE.ShaderMaterial['extensions'];
const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), groundMat);
scene.add(ground);
// Two granite curbs: the square's edge behind the road, the near pavement in front.
const curbMat = surface({ alb: linFit(0.4, 0.01, 260) });
for (const z of [ROAD[0] - 0.15, ROAD[1] + 0.15]) {
  const c = new THREE.Mesh(new THREE.BoxGeometry(160, 0.13, 0.3), curbMat);
  c.position.set(0, 0.065, z);
  scene.add(c);
}

/* ---------- the bus stop and the bins ---------- */
// A glass shelter at the back of the square, on the road past the parish hall.
// The bus runs along that road, far off, in front of the village.
const BUS_Z = -55.5;
const CHURCH_X = -50;
// The stop stands before the church tower, a little toward the hall; the bus halts with its door there.
const SHELTER = { x: CHURCH_X + 8.5, z: BUS_Z - 1.6 };
const BIN_SPOTS = [[3.25, 1.55], [SHELTER.x + 3.0, SHELTER.z - 0.5]];
{
  const frame = surface({ alb: linFit(0.3, 0.01, 250), gloss: 0.3, rim: 0.5 });
  const g = new THREE.Group();
  g.position.set(SHELTER.x, 0, SHELTER.z);
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frame); m.position.set(x, y, z); g.add(m); };
  // Four posts, a thin roof, a bench.
  for (const x of [-1.9, 1.9]) for (const z of [-1.3, -0.05]) bar(0.07, 2.4, 0.07, x, 1.2, z);
  bar(4.1, 0.08, 1.5, 0, 2.44, -0.65);
  bar(2.6, 0.06, 0.38, 0.3, 0.46, -1.0);
  bar(0.06, 0.44, 0.3, -0.9, 0.22, -1.0);
  bar(0.06, 0.44, 0.3, 1.5, 0.22, -1.0);
  // Glass: back and one end, faint and cool.
  const glass = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.05, 0.07, 0.08), transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.1), glass);
  back.position.set(0, 1.25, -1.3);
  g.add(back);
  const end = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.1).rotateY(Math.PI / 2), glass);
  end.position.set(1.9, 1.25, -0.68);
  g.add(end);
  // The ad panel: a light box facing the lens, a soft out-of-focus picture in it.
  const ad = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.75), new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec2 q = vUv;
      // A pale sky, a warm blur of a face, a band of colour: an ad too far off to read.
      vec3 c = mix(vec3(0.75, 0.82, 0.9), vec3(0.95, 0.85, 0.75), q.y);
      c = mix(c, vec3(0.85, 0.55, 0.45), smoothstep(0.32, 0.12, length((q - vec2(0.5, 0.62)) / vec2(0.8, 1.0))));
      c = mix(c, vec3(0.2, 0.35, 0.6), smoothstep(0.24, 0.2, q.y) * smoothstep(0.08, 0.12, q.y));
      // The tube behind flickers now and then.
      float fl = 0.92 + 0.08 * step(0.97, fract(sin(floor(uTime * 8.0) * 12.9898) * 43758.5));
      float frame = step(0.04, q.x) * step(q.x, 0.96) * step(0.03, q.y) * step(q.y, 0.97);
      gl_FragColor = vec4(mix(vec3(0.02), c * 0.85 * fl, frame), 1.0);
    }`,
  }));
  ad.position.set(2.0, 1.2, -0.62);
  g.add(ad);
  bar(1.32, 1.9, 0.12, 2.0, 1.2, -0.7);
  // The stop's sign on a pole: a yellow disc over a white plate, unlettered.
  bar(0.06, 2.9, 0.06, -2.4, 1.45, 0.35);
  // Reflective film: it catches what light there is.
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...linFit(0.82, 0.16, 95).map(v => v * 0.12) as Vec3) }));
  disc.position.set(-2.4, 2.75, 0.39);
  g.add(disc);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.06, 0.06, 0.06) }));
  plate.position.set(-2.4, 2.32, 0.39);
  g.add(plate);
  scene.add(g);
  U.uAd.value.set(SHELTER.x + 2.0, SHELTER.z - 0.3, 0.9);
  // Municipal bins: a dark green drum on a post, a lid with a slot.
  const binMat = surface({ alb: linFit(0.32, 0.05, 160), gloss: 0.2, rim: 0.6 });
  for (const [x, z] of BIN_SPOTS) {
    const b = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.62, 16), binMat);
    drum.position.y = 0.62;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.06, 16), binMat);
    lid.position.y = 0.96;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.06), binMat);
    post.position.y = 0.16;
    b.add(drum, lid, post);
    b.position.set(x, 0, z);
    scene.add(b);
  }
}

/* ---------- surfaces ---------- */
// One material maker for every lit box.
// ribs: corrugation on painted panels; tiles: a grid on the back wall.
function surface({ alb, inside = 0, gloss = 0, ribs = 0, tiles = 0, rim = 0 }: { alb: number[]; inside?: number; gloss?: number; ribs?: number; tiles?: number; rim?: number }) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uAlb: { value: new THREE.Vector3(...alb) }, uIn: { value: inside }, uGloss: { value: gloss }, uRibs: { value: ribs }, uTiles: { value: tiles }, uRim: { value: rim } },
    vertexShader: VS,
    fragmentShader: /* glsl */`
    ${LIGHT}
    uniform vec3 uAlb;
    uniform float uIn, uGloss, uRibs, uTiles, uRim;
    varying vec3 vP, vN;
    void main() {
      vec3 n = normalize(vN);
      vec3 alb = uAlb;
      if (uRibs > 0.0) {
        // Vertical ribs run across walls that face front, back or sideways.
        float u = abs(n.z) > 0.5 ? vP.x : vP.z;
        float s = sin(u * 6.2832 / 0.14);
        if (abs(n.y) < 0.5) n = normalize(n + (abs(n.z) > 0.5 ? vec3(1, 0, 0) : vec3(0, 0, 1)) * s * 0.25 * uRibs);
        alb *= 0.92 + 0.08 * s;
      }
      if (uTiles > 0.0) {
        // Grout lines, filtered so they do not shimmer.
        vec2 g = vec2(vP.x + vP.z, vP.y) / 0.06;
        vec2 t = abs(fract(g) - 0.5), fw = fwidth(g) + 1e-4;
        vec2 line = 1.0 - smoothstep(0.47 - fw, 0.47 + fw, t);
        alb *= mix(0.72, 1.0, line.x * line.y);
      }
      // Contact shade: outside walls darken where they meet the ground.
      if (uIn < 0.5) alb *= mix(0.45, 1.0, smoothstep(0.0, 0.9, vP.y));
      vec3 v = normalize(cameraPosition - vP);
      vec3 c = shade(vP, n, v, alb, uGloss, uIn);
      // A soft rim: the town's glow catches the frituur's edges, lifting it off the square.
      if (uRim > 0.0) c += uRim * vec3(0.16, 0.11, 0.1) * pow(1.0 - max(dot(n, v), 0.0), 2.5) * smoothstep(0.2, 1.6, vP.y);
      gl_FragColor = vec4(haze(c, vP), 1.0);
    }`,
    // r187 types drop derivatives (WebGL2 always has them); the value stays as it was.
    extensions: { derivatives: true } as unknown as THREE.ShaderMaterialParameters['extensions'],
  });
}
const lin = (L: number, C: number, h: number) => linFit(L, C, h);
const M = {
  paint: surface({ alb: lin(0.62, 0.03, 85), ribs: 1, rim: 1 }),
  trim: surface({ alb: lin(0.32, 0.02, 260), rim: 1 }),
  plinth: surface({ alb: lin(0.18, 0.01, 260) }),
  steelOut: surface({ alb: lin(0.6, 0.01, 250), gloss: 0.5 }),
  awning: surface({ alb: lin(0.55, 0.12, 25), rim: 1 }),
  inWall: surface({ alb: lin(0.4, 0.06, 195), inside: 1, tiles: 1 }),
  inPlain: surface({ alb: lin(0.36, 0.04, 200), inside: 1 }),
  steel: surface({ alb: lin(0.62, 0.01, 250), inside: 1 }),
  dark: surface({ alb: lin(0.14, 0.01, 260), inside: 1 }),
  gable: surface({ alb: lin(0.2, 0.012, 260) }),
  cooler: new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...linFit(0.85, 0.04, 230).map(v => v * 1.6) as Vec3) }),
} as Materials;
// The village as a painted backdrop: soft brushed tones, deep haze, never sharp.
M.village = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${NOISE}
  uniform vec3 uSky, uHaze, uPartyCol;
  uniform float uHazeK;
  varying vec3 vP, vN;
  void main() {
    vec3 n = normalize(vN);
    // Long horizontal strokes, as a loaded brush lays them.
    float br = fbm(vec2(vP.x * 0.12 + vP.z * 0.05, vP.y * 0.7 + vP.x * 0.02));
    // Warm street glow at the foot of the walls, cool shadow up top.
    vec3 c = mix(vec3(0.03, 0.021, 0.016), vec3(0.008, 0.009, 0.016), smoothstep(0.0, 8.0, vP.y));
    c *= 0.7 + 0.6 * br;
    // Roofs and ledges that face up hold a little sky.
    c += uSky * 5.0 * smoothstep(0.3, 1.0, n.y) * (0.8 + 0.4 * br);
    // Atmosphere: twice the haze of the square, so the village sits back.
    float d = length(vP - cameraPosition);
    c = mix(c, uHaze * 1.15, 1.0 - exp(-d * uHazeK * 2.0));
    gl_FragColor = vec4(c, 1.0);
  }`,
});
// Menu boards: white letters on black, too far off to read.
M.menu = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${NOISE}
  uniform vec3 uLampCol;
  varying vec3 vP, vN;
  void main() {
    float row = floor((vP.y - 1.45) / 0.055);
    float rx = fract((vP.y - 1.45) / 0.055);
    // Each line holds a word on the left and a price on the right.
    float u = fract((vP.x + 2.2) / 1.05);
    float len = 0.3 + 0.35 * hash12(vec2(row, floor((vP.x + 2.2) / 1.05)));
    float word = step(0.08, u) * step(u, len) + step(0.82, u) * step(u, 0.93);
    float glyph = step(0.3, hash12(floor(vec2(vP.x * 90.0, row))));
    float ink = word * glyph * step(0.3, rx) * step(rx, 0.75) * step(1.0, row) * step(row, 9.0);
    vec3 c = mix(vec3(0.012), vec3(0.75, 0.74, 0.7), ink) * uLampCol * 0.12;
    gl_FragColor = vec4(c, 1.0);
  }`,
});
// The seating room's glass: warm light through condensation, people as soft shapes.
// Who sits in the seating room: x, standing (0 sat, 1 up), presence, lean.
const SIT_N = 5;
const sitU = Array.from({ length: SIT_N }, () => new THREE.Vector4());
const annexGlass = new THREE.ShaderMaterial({
  uniforms: { ...U, uSit: { value: sitU } },
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${NOISE}
  uniform float uTime;
  uniform vec4 uSit[${SIT_N}];
  varying vec3 vP, vN;
  // Soft shapes: the fog blurs everything behind the glass.
  float blob(vec2 p, vec2 c, vec2 r) { return smoothstep(1.6, 0.2, length((p - c) / r)); }
  void main() {
    vec2 p = vP.xy;
    vec3 warm = vec3(1.0, 0.55, 0.24);
    float fog = 0.55 + 0.45 * fbm(p * 3.0 + vec2(0.0, uTime * 0.02));
    // Drops run down through the fog in clear streaks.
    float streak = smoothstep(0.92, 1.0, hash12(vec2(floor(p.x * 40.0), 1.0))) * fbm(vec2(p.x * 40.0, p.y * 3.0));
    // Slim shapes behind the fog: they come in, sit, eat, talk, get up and go.
    float sit = 0.0;
    for (int i = 0; i < ${SIT_N}; i++) {
      vec4 o = uSit[i];
      if (o.z < 0.01) continue;
      float fi = float(i);
      vec2 c = vec2(o.x, mix(1.18, 1.5, o.y) + 0.02 * sin(uTime * 0.7 + fi * 2.0));
      float body = blob(p, c - vec2(0.0, mix(0.0, 0.2, o.y)), vec2(0.12, mix(0.2, 0.36, o.y)));
      float head = blob(p, c + vec2(o.w, 0.29), vec2(0.07, 0.085));
      // A fork rises to the mouth now and then, only when sat.
      float fork = blob(p, c + vec2(0.13, 0.08 + 0.12 * max(0.0, sin(uTime * 0.9 + fi * 1.9))), vec2(0.035, 0.04)) * (1.0 - o.y);
      sit = max(sit, max(max(body, head), fork) * o.z);
    }
    // The pane is brightest in its middle, where the lamp inside hangs.
    float x = fract((p.x - 2.9) / 1.5), mid = 1.0 - 0.6 * pow(abs(x - 0.4) * 2.0, 2.0);
    vec3 c = warm * (0.35 + 0.45 * fog) * (1.0 - 0.45 * sit) * (1.0 - 0.4 * streak) * mid;
    gl_FragColor = vec4(c * 0.16, 1.0);
  }`,
});
// Food photos of the period: a burger, fries in a cone, a long sausage, a big special burger.
// Painted from shapes; no words, no marks of any brand.
const foodMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: /* glsl */`varying vec2 vUv; varying float vX; void main() { vUv = uv; vX = (modelMatrix * vec4(position, 1.0)).x; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  varying vec2 vUv;
  varying float vX;
  float el(vec2 p, vec2 c, vec2 r) { return length((p - c) / r) - 1.0; }
  float bx(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return max(q.x, q.y); }
  vec3 lay(vec3 base, vec3 col, float d) { return mix(base, col, smoothstep(0.02, -0.02, d)); }
  void main() {
    // The panel is 2.7 to 1; work in a box 2.7 wide and 1 high.
    vec2 p = vec2(vUv.x * 2.7, vUv.y);
    float i = floor((vX - (${S.ap[0].toFixed(2)})) / ((${(S.ap[1] - S.ap[0] - 0.15).toFixed(3)}) / 4.0));
    vec3 c = mix(vec3(0.95, 0.75, 0.35), vec3(0.85, 0.35, 0.12), vUv.y);
    vec2 m = vec2(1.0, 0.48);
    if (i < 0.5) {
      // A burger: bun, sesame, lettuce, cheese, patty, bun.
      c = lay(c, vec3(0.75, 0.42, 0.14), el(p, m + vec2(0.0, 0.18), vec2(0.42, 0.22)));
      c = lay(c, vec3(0.25, 0.65, 0.15), bx(p, m + vec2(0.0, 0.01 + 0.02 * sin(p.x * 30.0)), vec2(0.46, 0.04)));
      c = lay(c, vec3(1.0, 0.75, 0.1), bx(p, m + vec2(0.0, -0.05), vec2(0.44, 0.03)));
      c = lay(c, vec3(0.28, 0.12, 0.05), bx(p, m + vec2(0.0, -0.12), vec2(0.43, 0.05)));
      c = lay(c, vec3(0.8, 0.5, 0.2), el(p, m + vec2(0.0, -0.24), vec2(0.42, 0.08)));
      for (int k = 0; k < 6; k++) c = lay(c, vec3(1.0, 0.95, 0.8), el(p, m + vec2(-0.25 + float(k) * 0.1, 0.27 + 0.03 * sin(float(k) * 2.0)), vec2(0.02, 0.012)));
    } else if (i < 1.5) {
      // Fries in a paper cone, a white dollop on top.
      vec2 q = p - vec2(1.35, 0.1);
      float cone = max(abs(q.x) - 0.06 - q.y * 0.35, max(-q.y, q.y - 0.55));
      for (int k = 0; k < 9; k++) c = lay(c, vec3(1.0, 0.82, 0.3) * (0.85 + 0.15 * sin(float(k) * 3.0)), bx(p, vec2(1.18 + float(k) * 0.045, 0.72 + 0.08 * sin(float(k) * 1.7)), vec2(0.015, 0.14)));
      c = lay(c, vec3(0.95, 0.94, 0.88), cone);
      c = lay(c, vec3(0.85, 0.1, 0.08), max(cone, abs(fract(q.y * 6.0) - 0.5) - 0.22));
      c = lay(c, vec3(1.0, 0.97, 0.85), el(p, vec2(1.35, 0.86), vec2(0.13, 0.07)));
    } else if (i < 2.5) {
      // A long sausage with a zigzag of red sauce and chopped onion.
      c = lay(c, vec3(0.45, 0.2, 0.08), el(p, m, vec2(0.7, 0.13)));
      float zz = abs(p.y - m.y - 0.05 * (abs(fract(p.x * 5.0) - 0.5) * 4.0 - 1.0)) - 0.025;
      c = lay(c, vec3(0.85, 0.15, 0.05), max(zz, el(p, m, vec2(0.66, 0.12))));
      for (int k = 0; k < 8; k++) c = lay(c, vec3(0.97, 0.95, 0.85), el(p, m + vec2(-0.5 + float(k) * 0.14, 0.08), vec2(0.02, 0.015)));
    } else {
      // The big special: a tall burger, three sauces dripping from the top bun.
      c = lay(c, vec3(0.7, 0.38, 0.12), el(p, m + vec2(0.0, 0.22), vec2(0.4, 0.2)));
      c = lay(c, vec3(1.0, 0.85, 0.2), bx(p, m + vec2(-0.2, 0.06 - 0.05 * fract(p.x * 4.0)), vec2(0.1, 0.05)));
      c = lay(c, vec3(0.4, 0.18, 0.06), bx(p, m + vec2(0.0, 0.04 - 0.06 * fract(p.x * 3.0 + 0.3)), vec2(0.08, 0.06)));
      c = lay(c, vec3(0.85, 0.15, 0.05), bx(p, m + vec2(0.2, 0.05 - 0.05 * fract(p.x * 5.0)), vec2(0.09, 0.05)));
      c = lay(c, vec3(0.3, 0.13, 0.05), bx(p, m + vec2(0.0, -0.08), vec2(0.42, 0.07)));
      c = lay(c, vec3(0.8, 0.5, 0.2), el(p, m + vec2(0.0, -0.24), vec2(0.4, 0.08)));
    }
    // A white price tab in the corner, and a thin frame.
    c = lay(c, vec3(1.0), bx(p, vec2(2.38, 0.2), vec2(0.18, 0.1)));
    c = lay(c, vec3(0.9, 0.1, 0.08), bx(p, vec2(2.38, 0.2), vec2(0.13, 0.05)));
    float frame = smoothstep(0.03, 0.0, min(min(p.x, 2.7 - p.x), min(p.y, 1.0 - p.y)));
    c = mix(c, vec3(0.08), frame);
    // Backlit: bright, a little brighter in the middle.
    gl_FragColor = vec4(c * (0.8 + 0.4 * (1.0 - abs(vUv.x - 0.5))) * 1.1, 1.0);
  }`,
});
// The light box over the seating room: warm white over a red band.
const lightBox = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  varying vec2 vUv;
  void main() {
    vec3 white = vec3(1.0, 0.9, 0.74) * 0.62, red = vec3(0.9, 0.08, 0.05) * 0.7;
    vec3 c = mix(red, white, step(0.36, vUv.y));
    // The tubes behind the panel make it brighter in the middle.
    c *= 0.75 + 0.35 * sin(vUv.x * 3.1416);
    gl_FragColor = vec4(c, 1.0);
  }`,
});
const shack = new THREE.Group();
scene.add(shack);
// A box from its corner bounds.
function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material, parent: THREE.Object3D = shack) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  parent.add(m);
  return m;
}
// A flat wall from an outline in x and y, between z0 and z1.
function slab(pts: Vec2[], z0: number, z1: number, mat: THREE.Material, parent: THREE.Object3D = shack) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false });
  g.translate(0, 0, z0);
  const m = new THREE.Mesh(g, mat);
  parent.add(m);
  return m;
}
// Bike rack places, staggered so the bikes overlap like a real jumble.
const RACK: RackSlot[] = Array.from({ length: 6 }, (_, i) => ({ x: -5.8 - i * 0.55, z: 3.4 + (i % 2) * 0.32, bike: null }));
{
  const [ax0, ax1, ay0, ay1] = S.ap, t = 0.06, Z = S.apZ, X0 = S.x0, X1 = S.x1, Z0 = S.z0;
  // Plinth, set back so the shack floats a little.
  box(X0 + 0.12, X1 - 0.12, 0, S.floor, Z0 + 0.12, Z - 0.12, M.plinth);
  // Shell: front wall in four pieces round the window, two sides, the back.
  box(X0, X1, S.floor, ay0, Z - t, Z, M.paint);
  box(X0, X1, ay1, S.top, Z - t, Z, M.paint);
  box(X0, ax0, ay0, ay1, Z - t, Z, M.paint);
  box(ax1, X1, ay0, ay1, Z - t, Z, M.paint);
  box(X0, X0 + t, S.floor, S.top, Z0, Z - t, M.paint);
  box(X1 - t, X1, S.floor, S.top, Z0, Z - t, M.paint);
  box(X0, X1, S.floor, S.top, Z0, Z0 + t, M.paint);
  // Roof slab with a small overhang.
  box(X0 - 0.06, X1 + 0.06, S.top, S.top + 0.08, Z0 - 0.06, Z + 0.08, M.trim);
  // Inside: mosaic on the back wall, plain sides, ceiling.
  box(X0 + t, X1 - t, S.floor, S.top, Z0 + t, Z0 + t + 0.01, M.inWall);
  box(X0 + t, X0 + t + 0.01, S.floor, S.top, Z0 + t, Z - t, M.inPlain);
  box(X1 - t - 0.01, X1 - t, S.floor, S.top, Z0 + t, Z - t, M.inPlain);
  box(X0 + t, X1 - t, S.top - 0.01, S.top, Z0 + t, Z - t, M.inPlain);
  // The prep counter along the back, its hood, and the menu boards above it.
  box(X0 + t, X1 - t, S.floor, 0.95, Z0 + t, Z0 + 0.7, M.steel);
  box(X0 + t, -0.2, 2.15, 2.45, Z0 + t, Z0 + 0.65, M.steel);
  for (const [x0, x1] of [[-2.2, -1.25], [-1.15, -0.2], [-0.1, 0.85]]) box(x0, x1, 1.45, 2.05, Z0 + t + 0.01, Z0 + t + 0.04, M.menu);
  // Backlit food photos in a strip over the counter, facing the queue.
  for (let i = 0; i < 4; i++) {
    const w = (ax1 - ax0 - 0.15) / 4, x = ax0 + 0.075 + w * (i + 0.5);
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, 0.24), foodMat);
    ph.position.set(x, ay1 - 0.15, Z - t - 0.03);
    shack.add(ph);
  }
  // A drinks cooler with a lit door at the back right.
  box(1.05, 1.75, S.floor, 2.0, Z0 + t, Z0 + 0.7, M.dark);
  box(1.1, 1.7, 0.4, 1.95, Z0 + 0.7, Z0 + 0.71, M.cooler);
  // The fryer stands just inside the window, so the queue sees it boil.
  box(-1.98, 0.02, S.floor, OIL_Y - 0.005, WELL_Z - 0.26, WELL_Z + 0.26, M.steel);
  // A raised rim round each well.
  for (const x of WELLS) {
    box(x - 0.45, x + 0.45, OIL_Y - 0.01, OIL_Y + 0.03, WELL_Z + 0.2, WELL_Z + 0.24, M.steel);
    box(x - 0.45, x + 0.45, OIL_Y - 0.01, OIL_Y + 0.03, WELL_Z - 0.24, WELL_Z - 0.2, M.steel);
  }
  // The serving counter beside the fryer.
  box(0.05, X1 - t, S.floor, 1.0, WELL_Z - 0.26, WELL_Z + 0.26, M.steel);
  // The serving shelf inside, and the ledge outside.
  box(X0 + t, X1 - t, 1.0, 1.05, 0.85, Z - t, M.steel);
  box(ax0 - 0.1, ax1 + 0.1, 1.02, 1.07, Z, Z + 0.28, M.steelOut);
  // Roof box for the neon glyph.
  box(-2.25, 1.35, S.top + 0.08, S.top + 0.78, 0.9, 1.14, M.trim);
  // Roof vent.
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.82, 12), M.trim);
  vent.position.set(S.vent[0], S.top + 0.08 + 0.41, S.vent[2]);
  shack.add(vent);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.08, 12), M.trim);
  cap.position.set(S.vent[0], S.vent[1] + 0.04, S.vent[2]);
  shack.add(cap);
  // The awning flap, hinged at the window top and propped up 25°.
  const flap = new THREE.Group();
  flap.position.set(0, ay1 + 0.03, Z + 0.04);
  flap.rotation.x = Math.PI / 2 - 0.44;
  box(ax0 - 0.12, ax1 + 0.12, 0, 0.95, -0.02, 0.02, M.awning, flap);
  shack.add(flap);

  // The seating room: front wall round two windows, a roof, a light box.
  const [w0, w1] = A.wins, [wy0, wy1] = A.wy;
  box(A.x0, A.x1, S.floor, wy0, A.z1 - t, A.z1, M.paint);
  slab([[A.x0, wy1], [A.x1, wy1], [A.x1, A.topR], [A.x0, A.topL]], A.z1 - t, A.z1, M.paint);
  box(A.x0, w0[0], wy0, wy1, A.z1 - t, A.z1, M.paint);
  box(w0[1], w1[0], wy0, wy1, A.z1 - t, A.z1, M.paint);
  box(w1[1], A.x1, wy0, wy1, A.z1 - t, A.z1, M.paint);
  box(A.x1 - t, A.x1, S.floor, A.topR, A.z0, A.z1 - t, M.paint);
  slab([[A.x0, S.floor], [A.x1, S.floor], [A.x1, A.topR], [A.x0, A.topL]], A.z0, A.z0 + t, M.paint);
  // The roof: one slab laid along the slope, with a small overhang.
  {
    const len = Math.hypot(A.x1 - A.x0 + 0.1, A.topL - A.topR), ang = Math.atan2(A.topL - A.topR, A.x1 - A.x0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, A.z1 - A.z0 + 0.12), M.trim);
    roof.position.set((A.x0 + A.x1) / 2 + 0.03, (A.topL + A.topR) / 2 + 0.035, (A.z0 + A.z1) / 2);
    roof.rotation.z = -ang;
    shack.add(roof);
  }
  box(A.x0 + 0.1, A.x1 - 0.1, 0, S.floor, A.z0 + 0.1, A.z1 - 0.1, M.plinth);
  for (const [x0, x1] of A.wins) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, wy1 - wy0), annexGlass);
    g.position.set((x0 + x1) / 2, (wy0 + wy1) / 2, A.z1 - 0.02);
    shack.add(g);
  }
  // The light box stays level on two posts; the roof drops away under it.
  const lbY = A.topL + 0.32, lx0 = A.x0 + 0.25, lx1 = A.x1 - 0.35;
  const lb = new THREE.Mesh(new THREE.PlaneGeometry(lx1 - lx0, 0.32), lightBox);
  lb.position.set((lx0 + lx1) / 2, lbY, A.z1 + 0.03);
  shack.add(lb);
  box(lx0 - 0.05, lx1 + 0.05, lbY - 0.2, lbY + 0.2, A.z1 - 0.06, A.z1 + 0.02, M.trim);
  for (const x of [lx0 + 0.3, lx1 - 0.3]) box(x - 0.025, x + 0.025, annexTop(x), lbY - 0.2, A.z1 - 0.04, A.z1, M.trim);

  // A bike rack: a row of steel hoops on the square.
  for (const r of RACK) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 6, 20, Math.PI), M.steelOut);
    hoop.position.set(r.x + 0.26, 0.42, r.z - 0.12);
    shack.add(hoop);
    box(r.x + 0.26 - 0.318, r.x + 0.26 - 0.282, 0, 0.42, r.z - 0.13, r.z - 0.11, M.steelOut);
    box(r.x + 0.26 + 0.282, r.x + 0.26 + 0.318, 0, 0.42, r.z - 0.13, r.z - 0.11, M.steelOut);
  }

  // A high standing table on the square, in the window light.
  box(1.88, 1.92, 0, 1.08, 3.38, 3.42, M.trim);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 20), M.steelOut);
  top.position.set(1.9, 1.1, 3.4);
  shack.add(top);
}

/* ---------- fryer ---------- */
// Belgian fries cook twice: a blanch near 150 °C, then a crisp near 180 °C.
// r0: peak boil; tau: how fast the fry surface dries; cook: seconds in the oil.
const FRY = [{ r0: 1.0, tau: 2.5, cook: 6.0 }, { r0: 1.2, tau: 1.5, cook: 4.5 }];
// Raw, blanched and golden.
const FRIES_COL = [linFit(0.9, 0.035, 95), linFit(0.87, 0.075, 92), linFit(0.74, 0.14, 72)];
// The basket hangs this high above the oil, or sinks this low into it.
const UP = 0.3, IN = -0.04, LIFT = 0.1;
// Simmer: hot oil with nothing in it still beads a little.
const SIMMER = 0.04;

// Oil, seen only at glancing angles through the window.
const oilMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  uniform vec3 uLampCol;
  varying vec3 vP, vN;
  void main() { gl_FragColor = vec4(vec3(0.32, 0.17, 0.03) * uLampCol * 0.06, 1.0); }`,
});

// The foam crown: a dome of bubbles that rises with the boil.
const VOR = /* glsl */`
// F1 and F2 distances to the nearest bubble centres.
vec2 vor(vec2 p) {
  vec2 i = floor(p), f = fract(p), d = vec2(8.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), o = vec2(hash12(i + g), hash12(i + g + 19.7));
    float r = length(g + o - f);
    if (r < d.x) d = vec2(r, d.x); else if (r < d.y) d.y = r;
  }
  return d;
}`;
function foamMat(seed: number) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uFoam: { value: 0 }, uSeed: { value: seed } },
    transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
    uniform float uTime, uFoam, uSeed;
    varying vec3 vP, vN;
    // Lumps that roll over the crown as it boils.
    float wob(vec3 p) {
      return sin(p.x * 7.0 + uTime * 5.0 + uSeed) * sin(p.z * 9.0 - uTime * 4.0)
           + 0.5 * sin(p.x * 15.0 - uTime * 7.0 + uSeed * 2.0) * sin(p.z * 13.0 + uTime * 6.0);
    }
    void main() {
      vec3 p = position;
      p.xz *= 1.0 + 0.1 * wob(p) * p.y;
      p.y *= 1.0 + 0.35 * wob(p.zyx + 3.0);
      vec4 w = modelMatrix * vec4(p, 1.0);
      vP = w.xyz;
      vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
    fragmentShader: /* glsl */`
    ${NOISE}
    ${VOR}
    uniform vec3 uLampCol;
    uniform float uFoam, uTime, uSeed;
    varying vec3 vP, vN;
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
      // Bubbles shrink as the fries dry, so the cells get finer as foam falls.
      float scale = mix(70.0, 34.0, uFoam);
      vec2 uv = vec2(vP.x + vP.z * 0.6, vP.y - ${OIL_Y.toFixed(3)}) * scale;
      uv.y -= uTime * (2.0 + 6.0 * uFoam) + uSeed * 9.0;
      vec2 d = vor(uv);
      float rim = 1.0 - smoothstep(0.0, 0.12, d.y - d.x);
      // A glint where a bubble wall faces the lamp.
      float glint = pow(1.0 - d.x, 8.0) * step(0.82, hash12(floor(uv) + uSeed));
      vec3 cream = vec3(1.0, 0.9, 0.68);
      // Lit from the ceiling tube: bright on top, shaded low down.
      float top = 0.55 + 0.45 * max(n.y, 0.0);
      vec3 c = cream * uLampCol * 0.16 * top * (0.7 + 0.3 * rim) + uLampCol * glint * 0.35 * uFoam;
      // The crown's edge breaks up into loose bubbles.
      float edge = smoothstep(0.05, 0.45, abs(dot(n, v)));
      float a = edge * mix(0.8, 1.0, rim) * smoothstep(0.0, 0.08, uFoam);
      gl_FragColor = vec4(c, a);
    }`,
  });
}

// Wire baskets read as dark see-through boxes at this distance.
const wireMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x0b0c0f), transparent: true, opacity: 0.55, depthWrite: false });
const gripMat = M.dark;
const wells: Well[] = WELLS.map((x, i) => {
  const oil = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.4).rotateX(-Math.PI / 2), oilMat);
  oil.position.set(x, OIL_Y, WELL_Z);
  shack.add(oil);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), foamMat(i * 3.7 + 1));
  crown.position.set(x, OIL_Y, WELL_Z);
  crown.scale.set(0.44, 0.01, 0.2);
  crown.renderOrder = 1;
  crown.visible = false;
  shack.add(crown);
  // The basket: wire box, fries inside, a long handle to the front.
  const g = new THREE.Group();
  g.position.set(x, OIL_Y, WELL_Z);
  const friesMat = surface({ alb: FRIES_COL[0], inside: 1 });
  const fries = new THREE.Group();
  fries.add(box(-0.15, 0.15, -0.06, 0.04, -0.12, 0.12, friesMat, fries));
  // Loose sticks poke up out of the heap.
  for (let k = 0; k < 14; k++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.1), friesMat);
    st.position.set((rnd() - 0.5) * 0.26, 0.05 + rnd() * 0.02, (rnd() - 0.5) * 0.18);
    st.rotation.set((rnd() - 0.5) * 1.2, rnd() * Math.PI, (rnd() - 0.5) * 0.8);
    fries.add(st);
  }
  fries.visible = false;
  g.add(fries);
  box(-0.17, 0.17, -0.08, 0.08, -0.14, 0.14, wireMat, g).renderOrder = 2;
  const handle = new THREE.Group();
  // The handle points back, to the cook.
  handle.position.set(0, 0.07, -0.14);
  handle.rotation.x = 0.5;
  box(-0.012, 0.012, -0.012, 0.012, -0.32, 0, M.steel, handle);
  box(-0.02, 0.02, -0.02, 0.02, -0.34, -0.22, gripMat, handle);
  g.add(handle);
  shack.add(g);
  return {
    x, crown, g, fries, friesMat,
    boil: SIMMER, foam: SIMMER,
    // fry: -1 empty, 0 raw, 1 blanched, 2 golden. stage: the fry under way.
    fry: -1, stage: 0, inOil: false, t: 0,
    y: UP, vy: 0, shake: 0, dip: 0,
  };
});

/* ---------- spatter ---------- */
// Droplets of oil jump from the boil and glint in the lamp light.
const DROPS = 160;
const drops = Array.from({ length: DROPS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), live: false }));
const dropGeo = new THREE.BufferGeometry();
const dropPos = new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3);
dropGeo.setAttribute('position', dropPos);
const dropMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uPx: { value: 400 } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
  uniform float uPx;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    // A 6 mm droplet, never under 1.5 px.
    gl_PointSize = max(1.5, 0.006 * uPx / -mv.z);
  }`,
  fragmentShader: /* glsl */`
  uniform vec3 uLampCol;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(uLampCol * 0.6 * smoothstep(1.0, 0.0, r), 1.0);
  }`,
});
const spatter = new THREE.Points(dropGeo, dropMat);
spatter.frustumCulled = false;
spatter.renderOrder = 3;
scene.add(spatter);
let dropsLive = 0, spatAcc = 0;
function spit(w: Well, n: number) {
  for (const d of drops) {
    if (n <= 0) break;
    if (d.live) continue;
    d.live = true; n--;
    d.p.set(w.x + (rnd() - 0.5) * 0.7, OIL_Y + 0.02, WELL_Z + (rnd() - 0.5) * 0.3);
    // A jump of 5 to 30 cm.
    d.v.set((rnd() - 0.5) * 0.6, Math.sqrt(2 * 9.8 * (0.05 + rnd() * 0.25)), (rnd() - 0.5) * 0.5);
  }
}
function stepSpatter(dt: number) {
  dropsLive = 0;
  const P = dropPos.array;
  drops.forEach((d, i) => {
    if (d.live) {
      d.v.y -= 9.8 * dt;
      d.p.addScaledVector(d.v, dt);
      if (d.p.y < OIL_Y && d.v.y < 0) d.live = false;
      else dropsLive++;
    }
    if (d.live) P.set([d.p.x, d.p.y, d.p.z], i * 3);
    else P.set([0, -10, 0], i * 3);
  });
  dropPos.needsUpdate = true;
}

/* ---------- the boil ---------- */
const smooth01 = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
function stepFryer(dt: number, now?: number) {
  for (const w of wells) {
    if (w.inOil) {
      w.t += dt;
      const F = FRY[w.stage];
      // Water at the fry surface flashes to steam, then dries off.
      const surge = 1 - Math.exp(-w.t / 0.12);
      const target = SIMMER + F.r0 * surge * Math.exp(-w.t / F.tau) + w.dip;
      w.boil += (target - w.boil) * (1 - Math.exp(-dt / 0.05));
      // The fries colour while they cook.
      const k = smooth01(w.t / F.cook);
      w.friesMat.uniforms.uAlb.value.set(...FRIES_COL[w.stage].map((c, j) => c + (FRIES_COL[w.stage + 1][j] - c) * k));
      if (w.t > F.cook) lift(w);
    } else {
      w.boil += (SIMMER - w.boil) * (1 - Math.exp(-dt / 0.3));
    }
    w.dip *= Math.exp(-dt / 0.5);
    // Foam lags the boil a little.
    w.foam += (w.boil - w.foam) * (1 - Math.exp(-dt / 0.25));
    // Bubbles spit oil; more as the boil grows.
    spatAcc += dt * (reduced() ? 30 : 90) * Math.max(0, w.boil - 0.15) ** 2;
    while (spatAcc >= 1) { spatAcc -= 1; spit(w, 1); }
    // The basket rides a stiff spring between the hook and the oil.
    const ty = w.inOil ? (w.shake > 0.05 ? IN + LIFT : IN) : UP;
    w.vy += (160 * (ty - w.y) - 16 * w.vy) * dt;
    w.y += w.vy * dt;
    w.shake = Math.max(0, w.shake - dt / 0.9);
  }
  stepSpatter(dt);
}
function poseFryer(time: number) {
  for (const w of wells) {
    const h = 0.015 + 0.5 * w.foam;
    // The crown roils: its height jitters with the boil.
    const roil = 1 + 0.18 * w.foam * Math.sin(time * 13 + w.x * 5) * Math.sin(time * 7.3 + w.x);
    w.crown.scale.y = h * roil;
    w.crown.visible = w.foam > 0.05;
    w.crown.material.uniforms.uFoam.value = Math.min(1, w.foam);
    const a = (reduced() ? 0.4 : 1) * w.shake;
    const s = Math.sin(time * 50 + w.x);
    w.g.position.set(w.x + s * 0.03 * a, OIL_Y + w.y + Math.abs(s) * 0.025 * a, WELL_Z);
    // A hanging basket tips forward on its hook.
    w.g.rotation.x = smooth01((w.y - IN) / (UP - IN)) * 0.35;
    w.g.rotation.z = s * 0.08 * a;
    w.fries.visible = w.fry >= 0;
  }
  // The foam's glare flares the window.
  const glare = wells.reduce((m, w) => m + Math.max(0, w.foam - SIMMER), 0);
  return Math.min(1, glare * 0.55);
}
function fryerBusy() {
  return dropsLive > 0 || wells.some(w => w.inOil || w.boil > SIMMER + 0.01 || w.foam > 0.06 || w.shake > 0 || Math.abs(w.vy) > 1e-3 || Math.abs(w.y - (w.inOil ? IN : UP)) > 1e-3);
}
// Out of the oil: a fry that ran most of its time counts.
function lift(w: Well) {
  if (!w.inOil) return;
  w.inOil = false;
  if (w.t > FRY[w.stage].cook * 0.6) w.fry = w.stage + 1;
  w.shake = Math.max(w.shake, 0.6);
  syncActions();
}

/* ---------- neon ---------- */
// Glass tube: a hot core where the gas glows face-on, the colour thinning at the edges.
const NEON_RED = linFit(0.66, 0.24, 28) as Vec3, NEON_WHITE = linFit(0.95, 0.03, 90) as Vec3, NEON_YELLOW = linFit(0.86, 0.17, 88) as Vec3;
const FRY_SIGN: { m: THREE.ShaderMaterial; role: string; col: Vec3 }[] = [];
function neonTube(col: Vec3) {
  return new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Vector3(...col) }, uOn: { value: 1 } },
    vertexShader: /* glsl */`varying vec3 vN, vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
    uniform vec3 uCol;
    uniform float uOn;
    varying vec3 vN, vV;
    void main() {
      float f = abs(dot(normalize(vN), normalize(vV)));
      vec3 c = uCol * (0.8 + 4.0 * f * f) + vec3(1.0, 0.97, 0.92) * pow(f, 8.0) * 2.0;
      // An unlit tube still shows its glass.
      gl_FragColor = vec4(mix(uCol * 0.06, c, uOn), 1.0);
    }`,
  });
}
// The wall sign burns steady; rain gets into it and it sputters.
let sputter = 0;
function stepFrySign(t: number, dt: number) {
  if (sputter > 0) sputter -= dt;
  else if (Math.random() < dt * wx.rain * 2.5) sputter = 0.05 + Math.random() * 0.2;
  const on = sputter > 0 ? 0.15 + 0.2 * Math.random() : 1;
  for (const s of FRY_SIGN) s.m.uniforms.uOn.value = s.role === 'cone' ? Math.max(on, 0.6) : on;
  // Its reflection in the wet cobbles follows it.
  U.uRefCone.value.set(...NEON_YELLOW).multiplyScalar(1.4 * on);
}
const neonMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const electrodeMats: THREE.MeshBasicMaterial[] = [];
const tube = (pts: Vec3[], r = 0.016) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3), false, 'catmullrom', 0), pts.length * 8, r, 8, false);
{
  // The long strip along the roof edge.
  shack.add(new THREE.Mesh(tube([S.neonA, S.neonB], 0.018), neonMat));
  // Its electrodes glow a little brighter at each end.
  for (const p of [S.neonA, S.neonB]) {
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
    electrodeMats.push(m);
    const e = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 8).rotateZ(Math.PI / 2), m);
    e.position.set(...p);
    e.position.x += Math.sign(p[0]) * -0.02;
    shack.add(e);
  }
  // A small fries neon on the front wall, right of the window:
  // a striped paper cone, six fries, a dollop of the picked sauce.
  const z = S.apZ + 0.03, y0 = 1.2, gx = 1.7;
  const K = 1.25;
  const add = (pts: Vec2[], col: Vec3, role: string, r = 0.016) => { const m = neonTube(col); shack.add(new THREE.Mesh(tube(pts.map(([x, y]) => [gx + x * K, y0 + y * K, z]), r * 1.3), m)); FRY_SIGN.push({ m, role, col }); };
  add([[-0.22, 0.46], [0, 0], [0.22, 0.46], [-0.22, 0.46]], NEON_RED, 'cone');
  add([[-0.13, 0.44], [0.02, 0.12]], NEON_WHITE, 'stripe', 0.012);
  add([[0.02, 0.44], [0.1, 0.25]], NEON_WHITE, 'stripe', 0.012);
  [[-0.15, 0.17], [-0.09, 0.25], [-0.03, 0.21], [0.03, 0.28], [0.09, 0.2], [0.15, 0.15]].forEach(([x, h], i) =>
    add([[x, 0.48], [x * 1.3, 0.48 + h]], NEON_YELLOW, 'fry' + i, 0.014));
  add([[-0.1, 0.66], [-0.05, 0.75], [0.03, 0.76], [0.09, 0.68]], NEON_WHITE, 'dollop', 0.02);
  // The warm tube under the awning.
  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...LAMP.toArray().map(v => v * 6) as Vec3) });
  shack.add(new THREE.Mesh(tube([[S.ap[0] + 0.2, S.strip[1] + 0.05, S.apZ + 0.12], [S.ap[1] - 0.2, S.strip[1] + 0.05, S.apZ + 0.12]], 0.014), stripMat));
}

/* ---------- the far side of the square ---------- */
// The church square: a street front of gables, a church, and the town behind in the haze.
const lateWins: LateWindow[] = [];
// The church stands on the square, left of the hall.
const CHURCH = { x: -50, z: -84 };
// The church tower's front face, for the clock.
const TOWER = { x: CHURCH.x, z: CHURCH.z + 3.5, clockY: 21 };
// The village: a street front that closes the square, the town behind.
// Everything stands on the ground: a hedge or a wall runs along the foot of each house.
const VILLAGE: { x: number; w: number; h: number; z: number }[] = [];
// Fallen-back points for far streetlights along the street front.
const FAR_LAMPS: Vec2[] = [];
{
  // A private sequence: the village does not shift the rest of the scene.
  let vs = 9173;
  const vr = () => (vs = (vs * 16807) % 2147483647) / 2147483647;
  const geos: THREE.BufferGeometry[] = [];
  // kind 0 a pitched gable, 1 a hipped roof, 2 a stepped gable, 3 a flat cornice.
  const house = (x: number, z: number, w: number, h: number, roofK: number, depth: number, kind: number, hedge = true) => {
    const s = new THREE.Shape();
    const roof = w * roofK;
    s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, h);
    if (kind === 1) { s.lineTo(w * 0.7, h + roof * 0.8); s.lineTo(w * 0.3, h + roof * 0.8); }
    else if (kind === 2) {
      // Flemish crow steps: four steps each side, a small top.
      const n = 4, sw = w * 0.4 / n, sh = roof / (n + 1);
      for (let i = 0; i < n; i++) { s.lineTo(w - sw * i, h + sh * (i + 1)); s.lineTo(w - sw * (i + 1), h + sh * (i + 1)); }
      s.lineTo(w - sw * n, h + roof); s.lineTo(sw * n, h + roof);
      for (let i = n - 1; i >= 0; i--) { s.lineTo(sw * (i + 1), h + sh * (i + 1)); s.lineTo(sw * i, h + sh * (i + 1)); }
    } else if (kind === 3) { s.lineTo(w, h + 0.5); s.lineTo(0, h + 0.5); }
    else s.lineTo(w / 2, h + roof);
    s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    g.translate(x, 0, z - depth);
    geos.push(g);
    // A chimney on most roofs.
    if (vr() < 0.7 && kind !== 2) geos.push(new THREE.BoxGeometry(0.6, 1.6, 0.6).translate(x + w * (0.2 + vr() * 0.6), h + roof * 0.55 + 0.4, z - depth * 0.5));
    if (hedge) geos.push(new THREE.BoxGeometry(w + 0.4, 0.9 + vr() * 0.4, 0.5).translate(x + w / 2, 0.5, z + 1.6));
    VILLAGE.push({ x, w, h, z });
  };
  // The street front: a closed row of two and three storeys, gaps only now and then.
  // It parts round the church.
  let x = -150;
  while (x < 150) {
    const w = 4.5 + vr() * 3.5, r0 = vr(), storeys = r0 < 0.2 ? 2 : r0 < 0.8 ? 3 : 4, h = storeys * 3.0 + vr() * 0.6;
    if (x + w > CHURCH.x - 9 && x < CHURCH.x + 8) { x = CHURCH.x + 8; continue; }
    const r = vr(), kind = r < 0.3 ? 2 : r < 0.5 ? 3 : r < 0.65 ? 1 : 0;
    house(x, -84 - vr() * 2.5, w, h, 0.5 + vr() * 0.25, 9, kind);
    if (vr() < 0.35) FAR_LAMPS.push([x + w / 2, -79]);
    x += w + (vr() < 0.1 ? 3 + vr() * 5 : 0.05);
  }
  // The town behind: bigger, plainer blocks on rising ground, lost in the haze.
  for (let bx = -190; bx < 190;) {
    const w = 8 + vr() * 12, h = 7 + vr() * 9;
    house(bx, -128 - vr() * 18, w, h, 0.2 + vr() * 0.35, 12, vr() < 0.6 ? 3 : 1, false);
    bx += w + (vr() < 0.2 ? 6 + vr() * 10 : 0.5);
  }
  // Landmarks on the far skyline: a second spire and a mill.
  geos.push(new THREE.BoxGeometry(6, 24, 6).translate(78, 12, -175), new THREE.ConeGeometry(4.4, 20, 4).rotateY(Math.PI / 4).translate(78, 34, -175));
  geos.push(new THREE.CylinderGeometry(2.2, 3.4, 12, 8).translate(135, 6, -150), new THREE.ConeGeometry(2.6, 3.5, 8).translate(135, 13.7, -150));
  geos.push(new THREE.BoxGeometry(0.5, 16, 0.3).rotateZ(0.6).translate(135, 12, -147.5), new THREE.BoxGeometry(0.5, 16, 0.3).rotateZ(-0.97).translate(135, 12, -147.5));
  // Trees: a few on the square's edge, more crowns above the roofs behind.
  for (let i = 0; i < 22; i++) {
    const back = i >= 6;
    const tx = -140 + vr() * 280, tz = back ? -100 - vr() * 14 : -76 - vr() * 10, r = back ? 3 + vr() * 3 : 2 + vr() * 2.5;
    if (tx > -62 && tx < -12 && !back) continue;
    geos.push(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.9 + vr() * 0.4, 1).translate(tx, r + (back ? 5 : 2.2) + vr() * 2, tz));
    geos.push(new THREE.BoxGeometry(0.4, back ? 7 : 3, 0.4).translate(tx, back ? 3.5 : 1.5, tz));
  }
  // Windows: rows of two or three per floor; about a third lit at any time.
  for (const v of VILLAGE) {
    const far = v.z < -110;
    const floors = [];
    for (let fy = 1.4; fy < v.h - 1.0; fy += 3.0) floors.push(fy);
    const cols = v.w > 7 ? [0.2, 0.5, 0.8] : [0.28, 0.72];
    for (const fy of floors) for (const fx of cols) {
      if (vr() < (far ? 0.35 : 0.7)) lateWins.push({ x: v.x + v.w * fx, y: fy, z: v.z + 0.02, tv: false, on: vr() < (far ? 0.3 : 0.45), k: 0 });
    }
  }
  // The church: a west tower and spire on the square, the nave running back behind it.
  const C = CHURCH;
  geos.push(new THREE.BoxGeometry(7, 26, 7).translate(C.x, 13, C.z));
  geos.push(new THREE.ConeGeometry(5.2, 16, 4).rotateY(Math.PI / 4).translate(C.x, 34, C.z));
  const nave = new THREE.Shape();
  nave.moveTo(-7, 0); nave.lineTo(7, 0); nave.lineTo(7, 11); nave.lineTo(0, 19); nave.lineTo(-7, 11); nave.closePath();
  geos.push(new THREE.ExtrudeGeometry(nave, { depth: 30, bevelEnabled: false }).translate(C.x, 0, C.z - 3.5 - 30));
  // A lit door in the tower: a late rehearsal.
  lateWins.push({ x: C.x, y: 1.6, z: C.z + 3.55, tv: false, on: true, k: 0, tall: true });
  scene.add(new THREE.Mesh(mergeGeometries(geos.map(g => (g.index ? g.toNonIndexed() : g))), QS.has('day') ? M.gable : M.village));
}

// Sodium streetlights in the distance: a pole, an arm, an orange head and its pool on the road.
const STREET = [[-13, 0, -38], [7, 0, -46], [21, 0, -36], [-40, 0, -55]];
{
  const head = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...linFit(0.82, 0.16, 62).map(v => v * 6) as Vec3) });
  for (const [x, , z] of STREET) {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 6, 0.16), M.gable);
    pole.position.set(x, 3, z);
    scene.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.12), M.gable);
    arm.position.set(x + 0.55, 5.95, z);
    scene.add(arm);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.25), head);
    h.position.set(x + 1.05, 5.85, z);
    scene.add(h);
  }
  // A dotted line of lamps along the far street front: poles and heads, no pools.
  const poles: THREE.BufferGeometry[] = [], heads: THREE.BufferGeometry[] = [];
  for (const [x, z] of FAR_LAMPS) {
    poles.push(new THREE.BoxGeometry(0.2, 6, 0.2).translate(x, 3, z));
    heads.push(new THREE.BoxGeometry(0.7, 0.18, 0.35).translate(x + 0.4, 5.9, z));
  }
  if (poles.length) {
    scene.add(new THREE.Mesh(mergeGeometries(poles), M.gable));
    const farHead = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...linFit(0.82, 0.16, 62).map(v => v * 3.5) as Vec3) });
    scene.add(new THREE.Mesh(mergeGeometries(heads), farHead));
  }
}

// Late windows: one instanced mesh; each window fades on or off by itself.
const winMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.5), new THREE.MeshBasicMaterial({ color: 0xffffff }), lateWins.length);
{
  const m4 = new THREE.Matrix4();
  lateWins.forEach((w, i) => { m4.makeTranslation(w.x, w.y, w.z); if (w.tall) m4.scale(new THREE.Vector3(1.4, 2.2, 1)); winMesh.setMatrixAt(i, m4); w.k = w.on ? 1 : 0; });
  scene.add(winMesh);
}
// Each lit window also lights the wall round it, so it sits in a house.
const haloMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vC; void main() { vUv = uv; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`varying vec2 vUv; varying vec3 vC; void main() { vec2 q = (vUv - 0.5) * 2.0; gl_FragColor = vec4(vC * 0.12 * exp(-dot(q, q) * 2.6), 1.0); }`,
});
const haloMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.0, 4.4), haloMat, lateWins.length);
{
  const m4 = new THREE.Matrix4();
  lateWins.forEach((w, i) => { m4.makeTranslation(w.x, w.y, w.z - 0.01); haloMesh.setMatrixAt(i, m4); haloMesh.setColorAt(i, new THREE.Color(0, 0, 0)); });
  scene.add(haloMesh);
}
const WARM = new THREE.Color().setRGB(...linFit(0.82, 0.1, 70).map(v => v * 0.45) as Vec3);
const SCREEN = new THREE.Color().setRGB(...linFit(0.7, 0.08, 250).map(v => v * 0.4) as Vec3);
const OFF = new THREE.Color().setRGB(0.004, 0.004, 0.006);
const tmpC = new THREE.Color();
function paintWins() {
  lateWins.forEach((w, i) => {
    tmpC.copy(OFF).lerp(w.tv ? SCREEN : WARM, w.k);
    // A screen flickers as the picture changes.
    if (w.tv && w.k > 0) tmpC.multiplyScalar(0.75 + 0.25 * Math.sin(simT * 3.1 + i) * Math.sin(simT * 1.3 + i * 2));
    winMesh.setColorAt(i, tmpC);
    haloMesh.setColorAt(i, tmpC);
  });
  if (winMesh.instanceColor) winMesh.instanceColor.needsUpdate = true;
  if (haloMesh.instanceColor) haloMesh.instanceColor.needsUpdate = true;
}
let winFlip = 3;
// Now and then a light goes on or off across the square.
function stepWins(dt: number) {
  winFlip -= dt;
  if (winFlip <= 0) {
    winFlip = 2 + rnd() * 6;
    const w = lateWins[Math.floor(rnd() * lateWins.length)];
    if (w) w.on = !w.on;
  }
  for (const w of lateWins) w.k += ((w.on ? 1 : 0) - w.k) * Math.min(1, dt * (w.on ? 6 : 3));
  paintWins();
}

const HALL = { x0: -31, x1: -17, z: -62, d: 11, h: 5.2, wins: 5, beat: 126 / 60 };
const HALL_WINS = HALL.wins, HALL_X0 = HALL.x0, HALL_X1 = HALL.x1;
// The parish hall's brick: lit by its own windows, its door and a lamp over the door,
// so the building reads round the light and nothing seems to float.
const hallMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${NOISE}
  uniform vec3 uPartyCol, uHaze, uSky;
  uniform float uHazeK;
  varying vec3 vP, vN;
  void main() {
    vec3 n = normalize(vN);
    // Brick courses, dark red-brown.
    vec2 b = vec2(vP.x * 4.0 + floor(vP.y * 13.0) * 0.5, vP.y * 13.0);
    float mortar = smoothstep(0.08, 0.0, min(fract(b.x), fract(b.y)));
    vec3 alb = mix(vec3(0.16, 0.07, 0.05), vec3(0.09, 0.08, 0.07), mortar) * (0.8 + 0.4 * hash12(floor(b)));
    vec3 c = alb * uSky * 3.0;
    float front = step(0.5, n.z);
    // Each tall window throws its colour on the wall round it.
    for (int i = 0; i < ${HALL_WINS}; i++) {
      vec2 w = vec2(${HALL_X0.toFixed(1)} + 1.5 + float(i) * 3.0, 2.3);
      vec2 dv = (vP.xy - w) / vec2(1.4, 1.9);
      c += alb * uPartyCol * 1.4 * exp(-dot(dv, dv)) * front;
    }
    // The open door and the lamp over it.
    vec2 dd = (vP.xy - vec2(${(HALL_X1 - 1.4).toFixed(1)}, 2.9)) / vec2(1.6, 1.4);
    c += alb * vec3(1.0, 0.7, 0.4) * 3.0 * exp(-dot(dd, dd)) * front;
    // The roof edge holds a little sky.
    c += alb * uSky * 6.0 * smoothstep(0.3, 1.0, n.y);
    float dist = length(vP - cameraPosition);
    gl_FragColor = vec4(mix(c, uHaze, 1.0 - exp(-dist * uHazeK)), 1.0);
  }`,
});
// The parish hall across the square: a party is on. Tall windows flash in colour on the beat.
{
  const g = new THREE.BoxGeometry(HALL.x1 - HALL.x0, HALL.h, HALL.d).translate((HALL.x0 + HALL.x1) / 2, HALL.h / 2, HALL.z - HALL.d / 2);
  const sh = new THREE.Shape();
  const w = HALL.x1 - HALL.x0;
  sh.moveTo(0, 0); sh.lineTo(HALL.d, 0); sh.lineTo(HALL.d / 2, 3.2); sh.closePath();
  const roof = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false });
  // The roof ridge runs along the hall, parallel to the square.
  roof.rotateY(Math.PI / 2).translate(HALL.x0, HALL.h, HALL.z);
  scene.add(new THREE.Mesh(mergeGeometries([g.toNonIndexed(), roof.index ? roof.toNonIndexed() : roof]), hallMat));
}
const partyMat = new THREE.ShaderMaterial({
  uniforms: { uTime: U.uTime, uBeat: { value: HALL.beat } },
  vertexShader: /* glsl */`varying vec2 vUv; varying float vX; void main() { vUv = uv; vX = (modelMatrix * vec4(position, 1.0)).x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  uniform float uTime, uBeat;
  varying vec2 vUv;
  varying float vX;
  vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main() {
    float i = floor(vX / 3.0);
    float beat = fract(uTime * uBeat);
    // Each window takes its own muted colour, washed toward warm light; the beat only nods.
    vec3 c = mix(vec3(1.0, 0.7, 0.45), hue(fract(uTime * 0.05 + i * 0.23 + floor(uTime * uBeat / 16.0) * 0.37)), 0.45);
    float pulse = 0.7 + 0.3 * exp(-beat * 4.0);
    // Mirror-ball specks drift across the glass.
    vec2 g = vec2(vUv.x * 7.0 + uTime * 0.35, vUv.y * 12.0 - uTime * 0.1);
    float speck = step(0.96, hash(floor(g) + i)) * smoothstep(0.45, 0.1, length(fract(g) - 0.5));
    // Glazing bars and dancers, soft dark shapes bobbing against the light.
    float bars = step(0.06, abs(fract(vUv.x * 2.0) - 0.5) * 2.0 - 0.0) * step(0.04, abs(vUv.y - 0.55));
    float bob = sin(uTime * uBeat * 3.1416 + i * 1.7);
    float dancers = smoothstep(0.32, 0.18, length((vUv - vec2(0.3 + 0.1 * sin(uTime * 0.7 + i), 0.18 + 0.03 * bob)) / vec2(0.9, 1.6)))
                  + smoothstep(0.28, 0.15, length((vUv - vec2(0.72, 0.15 - 0.03 * bob)) / vec2(0.9, 1.7)));
    vec3 col = (c * 0.32 * pulse + vec3(1.0, 0.95, 0.9) * speck * 0.2) * bars * (1.0 - 0.75 * clamp(dancers, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }`,
});
for (let i = 0; i < HALL.wins; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.6), partyMat);
  m.position.set(HALL.x0 + 1.5 + i * 3.0, 2.3, HALL.z + 0.02);
  scene.add(m);
}
// The door stands open: warm light, and a couple outside for a smoke.
{
  // The door: a warm corridor seen through a dark frame; now and then someone crosses it.
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.5), new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec2 q = vUv;
      float deep = smoothstep(0.0, 0.6, 1.0 - abs(q.x - 0.5) * 2.0) * smoothstep(1.0, 0.15, q.y);
      vec3 c = vec3(1.0, 0.6, 0.3) * (0.08 + 0.45 * deep);
      float px = fract(uTime * 0.06) * 1.8 - 0.4;
      c *= 1.0 - 0.75 * smoothstep(0.1, 0.04, abs(q.x - px)) * step(q.y, 0.72);
      float inner = step(0.08, q.x) * step(q.x, 0.92) * step(q.y, 0.94);
      gl_FragColor = vec4(mix(vec3(0.02, 0.015, 0.012), c, inner), 1.0);
    }`,
  }));
  door.position.set(HALL.x1 - 1.4, 1.25, HALL.z + 0.03);
  scene.add(door);
  // A small lamp over the door.
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.18), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...linFit(0.9, 0.08, 75).map(v => v * 2.5) as Vec3) }));
  lamp.position.set(HALL.x1 - 1.4, 2.85, HALL.z + 0.06);
  scene.add(lamp);
  // A step under the door, and the warm light it throws on the pavement.
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.6), M.gable);
  step.position.set(HALL.x1 - 1.4, 0.08, HALL.z + 0.3);
  scene.add(step);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4, 3).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`varying vec2 vUv; void main() { vec2 q = (vUv - vec2(0.5, 0.85)) * vec2(1.6, 1.4); gl_FragColor = vec4(vec3(1.0, 0.6, 0.3) * 0.05 * exp(-dot(q, q) * 3.0), 1.0); }`,
  }));
  pool.position.set(HALL.x1 - 1.4, 0.02, HALL.z + 1.5);
  scene.add(pool);
}
// The colour the hall throws onto the square, on the beat.
const partyCol = new THREE.Color();
function stepParty(t: number) {
  const i = Math.floor(t * HALL.beat / 16);
  partyCol.setHSL((t * 0.05 + i * 0.37) % 1, 0.4, 0.55);
  const pulse = 0.7 + 0.3 * Math.exp(-((t * HALL.beat) % 1) * 4);
  U.uPartyCol.value.set(partyCol.r, partyCol.g, partyCol.b).multiplyScalar(0.7 * pulse);
}

// The seating room: up to five come in by the far door, sit, eat, talk, get up and go.
const SEATS = [3.2, 3.75, 4.7, 5.25];
const sitters: Sitter[] = [];
let sitIn = 4;
function stepSitters(dt: number) {
  sitIn -= dt;
  const free = SEATS.filter(x => !sitters.some(o => o.seat === x));
  if (sitIn <= 0 && free.length && sitters.length < SIT_N) {
    sitters.push({ x: 5.85, seat: free[Math.floor(rnd() * free.length)], up: 1, a: 0, state: 'in', t: 25 + rnd() * 50, lean: 0, ph: rnd() * 6 });
    sitIn = 6 + rnd() * 10;
  }
  for (const o of sitters) {
    o.ph += dt;
    o.lean = 0.05 * Math.sin(o.ph * 0.6) + 0.03 * Math.sin(o.ph * 1.7);
    if (o.state === 'in') {
      o.a = Math.min(1, o.a + dt * 2);
      o.x += Math.sign(o.seat - o.x) * Math.min(Math.abs(o.seat - o.x), dt * 0.9);
      if (Math.abs(o.x - o.seat) < 0.01) o.state = 'sit';
    } else if (o.state === 'sit') {
      o.up = Math.max(0, o.up - dt * 1.5);
      if ((o.t -= dt) <= 0) o.state = 'rise';
    } else if (o.state === 'rise') {
      o.up = Math.min(1, o.up + dt * 1.5);
      if (o.up >= 1) o.state = 'out';
    } else {
      o.x += Math.min(5.95 - o.x, dt * 0.9);
      if (o.x > 5.8) o.a -= dt * 2;
    }
  }
  for (let i = sitters.length - 1; i >= 0; i--) if (sitters[i].a < 0) sitters.splice(i, 1);
  sitU.forEach((u, i) => { const o = sitters[i]; u.set(o?.x ?? 0, o?.up ?? 0, o?.a ?? 0, o?.lean ?? 0); });
}
// Two already sit when the night starts.
sitters.push({ x: 3.2, seat: 3.2, up: 0, a: 1, state: 'sit', t: 40, lean: 0, ph: 1 }, { x: 4.7, seat: 4.7, up: 0, a: 1, state: 'sit', t: 70, lean: 0, ph: 3 });

// The tower clock: an open dial. Only the marks and the hands are lit; the stone shows between.
const clockMat = new THREE.ShaderMaterial({
  uniforms: { uH: { value: 0 }, uM: { value: 0 } },
  transparent: true, depthWrite: false,
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  uniform float uH, uM;
  varying vec2 vUv;
  float hand(vec2 p, float a, float len, float w, float aa) {
    vec2 d = vec2(sin(a), cos(a));
    float t = clamp(dot(p, d), -0.06, len);
    return smoothstep(w + aa, w - aa, length(p - d * t));
  }
  // A radial bar on the dial: k marks round, from r0 to r1, w wide.
  float bars(vec2 p, float k, float r0, float r1, float w, float aa) {
    float r = length(p), a = atan(p.x, p.y);
    float s = abs(fract(a / 6.2832 * k + 0.5) - 0.5) * 6.2832 / k * r;
    return smoothstep(w + aa, w - aa, s) * smoothstep(r0 - aa, r0 + aa, r) * smoothstep(r1 + aa, r1 - aa, r);
  }
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p), aa = fwidth(r) * 1.2;
    // Twelve bold bars; the quarters run longer.
    float ink = max(bars(p, 12.0, 0.66, 0.92, 0.05, aa), bars(p, 4.0, 0.5, 0.92, 0.06, aa));
    ink = max(ink, max(hand(p, uH, 0.5, 0.055, aa), hand(p, uM, 0.78, 0.035, aa)));
    ink = max(ink, smoothstep(0.07 + aa, 0.07 - aa, r));
    if (ink < 0.01) discard;
    gl_FragColor = vec4(vec3(1.0, 0.88, 0.62) * 2.2 * ink, ink);
  }`,
});
const clock = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), clockMat);
clock.position.set(TOWER.x, TOWER.clockY, TOWER.z + 0.03);
scene.add(clock);
function setClock() {
  const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) + m / 60;
  clockMat.uniforms.uH.value = h / 12 * Math.PI * 2;
  clockMat.uniforms.uM.value = m / 60 * Math.PI * 2;
}
setClock();

/* ---------- sky ---------- */
// Deep blue-black above; the glow of far towns along the horizon.
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: {
    uZen: { value: new THREE.Vector3(...linFit(0.12, 0.03, 262)) },
    uHor: { value: new THREE.Vector3(...linFit(0.27, 0.04, 55)) },
    uHaze: U.uHaze,
  },
  vertexShader: /* glsl */`varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: /* glsl */`
  ${NOISE}
  uniform vec3 uZen, uHor, uHaze;
  varying vec3 vD;
  void main() {
    vec3 d = normalize(vD);
    float h = d.y;
    vec3 c = mix(uHor, uZen, smoothstep(-0.02, 0.45, h));
    c += uHor * 0.6 * exp(-max(h, 0.0) * 14.0);
    // Few stars: town glow washes most of them out.
    vec2 sp = vec2(atan(d.z, d.x) * 220.0, h * 260.0);
    vec2 cell = floor(sp);
    float r = hash12(cell);
    float star = step(0.996, r) * smoothstep(0.35, 0.0, length(fract(sp) - 0.5)) * smoothstep(0.05, 0.35, h);
    c += vec3(0.7, 0.75, 0.9) * star * (r - 0.996) * 40.0;
    c = mix(c, uHaze, smoothstep(0.02, -0.04, h));
    gl_FragColor = vec4(c, 1.0);
  }`,
}));
sky.frustumCulled = false;
sky.renderOrder = -1;
// ?day: a flat daylight view, only to tune the skyline's shapes.
const DAY = QS.has('day');
if (DAY) {
  U.uSky.value.set(0.55, 0.62, 0.8);
  U.uGround.value.set(0.35, 0.33, 0.3);
  U.uHaze.value.set(0.62, 0.68, 0.78);
  sky.material.uniforms.uZen.value.set(0.18, 0.32, 0.7);
  sky.material.uniforms.uHor.value.set(0.55, 0.62, 0.75);
}
scene.add(sky);

/* ---------- the light shaft ---------- */
// Haze glows where the window light passes: a short ray march in a box.
const SHAFT: { lo: Vec3; hi: Vec3 } = { lo: [-11, 0.0, S.apZ], hi: [9, 2.4, 12] };
const shaftMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uLo: { value: V3(SHAFT.lo) }, uHi: { value: V3(SHAFT.hi) }, uDens: { value: 0.0022 } },
  side: THREE.BackSide, depthTest: false, depthWrite: false, transparent: true,
  blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
  ${LIGHT}
  ${NOISE}
  uniform vec3 uLo, uHi;
  uniform float uDens, uTime;
  varying vec3 vP;
  void main() {
    vec3 ro = cameraPosition, rd = normalize(vP - ro);
    vec3 t0 = (uLo - ro) / rd, t1 = (uHi - ro) / rd;
    vec3 tn = min(t0, t1), tf = max(t0, t1);
    float a = max(max(max(tn.x, tn.y), tn.z), 0.0), b = min(min(tf.x, tf.y), tf.z);
    if (b <= a) discard;
    float dt = (b - a) / 16.0;
    float t = a + dt * hash12(gl_FragCoord.xy);
    vec3 acc = vec3(0.0);
    for (int i = 0; i < 16; i++) {
      vec3 p = ro + rd * t;
      vec3 L = uLamp - p;
      float d2 = dot(L, L);
      // Forward scatter: the haze glows most toward the window.
      float mu = dot(rd, L * inversesqrt(d2));
      float g = 0.45;
      float ph = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
      float dens = 0.6 + 0.8 * fbm(p.xz * 0.6 + vec2(uTime * 0.05, p.y * 0.4));
      acc += uLampCol * uOut * apMask(p) * ph * dens / (d2 + 0.2);
      t += dt;
    }
    gl_FragColor = vec4(acc * dt * uDens, 1.0);
  }`,
});
{
  const s = new THREE.Vector3(...SHAFT.hi).sub(V3(SHAFT.lo));
  const m = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), shaftMat);
  m.position.set(...new THREE.Vector3(...SHAFT.hi).add(V3(SHAFT.lo)).multiplyScalar(0.5).toArray() as Vec3);
  m.renderOrder = 2;
  m.frustumCulled = false;
  scene.add(m);
}

/* ---------- steam ---------- */
// Soft puffs. Each rises by buoyancy, cools, grows, and drifts with the wind.
const PUFFS = 400;
const puff = Array.from({ length: PUFFS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), T: 0, age: 1e9, life: 1, size: 0.1, seed: Math.random(), kind: 0 }));
const steamGeo = new THREE.InstancedBufferGeometry();
steamGeo.index = new THREE.PlaneGeometry(1, 1).index;
steamGeo.setAttribute('position', new THREE.PlaneGeometry(1, 1).getAttribute('position'));
const aPos = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4);
const aFade = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 2), 2);
steamGeo.setAttribute('aPos', aPos);
steamGeo.setAttribute('aFade', aFade);
steamGeo.instanceCount = PUFFS;
const steamMat = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: /* glsl */`
  attribute vec4 aPos;
  attribute vec2 aFade;
  varying vec3 vP;
  varying vec2 vUv, vF;
  void main() {
    vUv = position.xy + 0.5;
    vF = aFade;
    // Billboards face the lens.
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vP = aPos.xyz + (right * position.x + up * position.y) * aPos.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`,
  fragmentShader: /* glsl */`
  ${LIGHT}
  ${NOISE}
  uniform float uTime;
  varying vec3 vP;
  varying vec2 vUv, vF;
  void main() {
    vec2 q = vUv - 0.5;
    float r = length(q) * 2.0;
    float n = fbm(vUv * 3.0 + vF.y * 17.0 + uTime * 0.08);
    float a = smoothstep(1.0, 0.2, r) * smoothstep(0.25, 0.75, n) * vF.x;
    if (a < 0.003) discard;
    vec3 v = normalize(cameraPosition - vP);
    // Window light scatters forward through the steam.
    vec3 L = uLamp - vP;
    float d2 = dot(L, L);
    float mu = dot(v, -L * inversesqrt(d2));
    float g = 0.6;
    float ph = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
    // Inside the shack the tube lights the steam directly.
    float inside = step(vP.z, uApZ) * step(${S.x0.toFixed(2)}, vP.x) * step(vP.x, ${S.x1.toFixed(2)}) * step(vP.y, ${S.top.toFixed(2)}) * step(${S.z0.toFixed(2)}, vP.z);
    // A floor on the phase keeps side-lit steam from going grey.
    vec3 c = uLampCol * mix(uOut * 0.22 * apMask(vP), 0.6, inside) * (0.5 + ph) * 0.12 / (d2 + 0.3);
    // The tube under the awning lights steam as it rolls out.
    vec3 Ls = uStrip - vP;
    c += uStripCol * (1.0 - inside) * 0.25 / (dot(Ls, Ls) + 0.15);
    vec3 Ln = neonPt(vP) - vP;
    float dn2 = dot(Ln, Ln);
    float mun = dot(v, -Ln * inversesqrt(dn2));
    float phn = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mun, 1.5);
    c += uNeonCol * phn * 0.03 / (dn2 + 0.3);
    c += uSky * 4.0 + uHaze * 0.4;
    c = haze(c, vP);
    gl_FragColor = vec4(c * a, a);
  }`,
});
const steam = new THREE.Mesh(steamGeo, steamMat);
steam.frustumCulled = false;
steam.renderOrder = 3;
scene.add(steam);
let wind = 0.3, emitAcc = 0, fryPuffs = 0, livePuffs = 0, puffCap = PUFFS;
// Wind grows with height above the square, as in a log profile.
const windAt = (y: number) => wind * gust * 1.6 * Math.log(1 + Math.max(0, y) / 0.3) / Math.log(1 + 10 / 0.3);
// kind 0: the vent plume; kind 1: fryer steam, denser and hotter.
function emit(src: Vec3, n: number, { speed = 0.3, spread = 0.06, size = 0.12, life = 6, kind = 0, out = 0 } = {}) {
  for (let k = 0; k < n; k++) {
    if (livePuffs >= puffCap) return;
    const q = puff.find(o => o.age >= o.life);
    if (!q) return;
    livePuffs++;
    q.p.set(src[0] + (rnd() - 0.5) * spread, src[1], src[2] + (rnd() - 0.5) * spread * 0.5);
    q.v.set((rnd() - 0.5) * 0.12, speed * (0.7 + rnd() * 0.6), out * (0.6 + rnd() * 0.8));
    q.T = 1; q.age = 0; q.life = life * (0.7 + rnd() * 0.6); q.size = size * (0.8 + rnd() * 0.4); q.seed = rnd(); q.kind = kind;
  }
}
// Steam from one well; out flings it toward the window.
const emitWell = (w: Well, n: number, o: { speed?: number; spread?: number; size?: number; life?: number; kind?: number; out?: number } = {}) => emit([w.x, OIL_Y + 0.06, WELL_Z], n, { speed: 0.5, spread: 0.6, size: 0.1, life: 6.5, kind: 1, ...o });
const ROOF = S.top - 0.1, HEADER = S.ap[3] - 0.05;
function stepSteam(dt: number, plume = 1) {
  // The vent breathes a thin plume while the toy is awake.
  emitAcc += dt * 9 * plume;
  while (emitAcc >= 1) { emitAcc -= 1; emit([S.vent[0], S.vent[1] + 0.06, S.vent[2]], 1); }
  // Each well steams with its boil.
  for (const w of wells) {
    w.steamAcc = (w.steamAcc ?? 0) + dt * 26 * Math.max(0, w.boil - SIMMER);
    while (w.steamAcc >= 1) { w.steamAcc -= 1; emitWell(w, 1); }
  }
  fryPuffs = livePuffs = 0;
  for (const q of puff) {
    if (q.age >= q.life) continue;
    q.age += dt;
    // Lift follows the excess heat; the puff cools as it mixes.
    q.T *= Math.exp(-dt / 1.4);
    const drag = 0.9 + q.size * 1.5;
    // Warm air keeps a little lift after the steam itself has cooled.
    q.v.y += (0.9 * q.T + 0.18 - drag * q.v.y * 0.5) * dt;
    const inside = q.p.z < S.apZ && q.p.z > S.z0 && q.p.x > S.x0 && q.p.x < S.x1 && q.p.y < S.top;
    if (inside) {
      // Steam pools under the roof and spills toward the window.
      q.v.x -= q.v.x * dt * 2;
      if (q.p.y > 1.7) q.v.z += 2.4 * dt;
      q.v.z -= q.v.z * dt * 0.8;
      if (q.p.y > ROOF) { q.p.y = ROOF; q.v.y = Math.min(q.v.y, 0); }
      // The wall above the window holds it back until it sinks below the header.
      if (q.p.z > S.apZ - 0.1 && q.p.y > HEADER) { q.v.z = Math.min(q.v.z, 0); q.v.y -= 1.2 * dt; }
      // Beside the window the front wall holds it in.
      if (q.p.z > S.apZ - 0.1 && (q.p.x < S.ap[0] + 0.1 || q.p.x > S.ap[1] - 0.1)) { q.v.z = Math.min(q.v.z, 0); q.v.x += Math.sign(S.lamp[0] - q.p.x) * 1.5 * dt; }
      q.p.x = Math.max(S.x0 + 0.15, Math.min(S.x1 - 0.15, q.p.x));
      q.p.z = Math.max(S.z0 + 0.12, q.p.z);
      // Crowded steam spreads sideways.
      q.size += dt * 0.12;
    } else {
      // Under the awning, steam slides out along the flap.
      if (q.p.z > S.apZ && q.p.z < 2.1 && q.p.y > 1.9 && q.p.y < 2.6 && q.p.x > S.ap[0] - 0.1 && q.p.x < S.ap[1] + 0.1) {
        const lid = 2.08 + (q.p.z - 1.24) * 0.466 - 0.08;
        if (q.p.y > lid) { q.p.y = lid; q.v.y = Math.min(q.v.y, 0); q.v.z += 1.6 * dt; }
      }
      q.v.x += (windAt(q.p.y) - q.v.x) * drag * dt * 0.8;
      q.v.z += (-q.v.z * drag * 0.4 + windAt(q.p.y) * 0.15) * dt;
      // In the open, dry night air takes the steam up faster.
      if (q.kind === 1) q.age += dt * 0.7;
    }
    q.p.addScaledVector(q.v, dt);
    q.size += dt * (0.08 + 0.18 * (1 - q.T));
    if (q.age < q.life) { livePuffs++; if (q.kind === 1) fryPuffs++; }
  }
}
function writeSteam() {
  const P = aPos.array, F = aFade.array;
  puff.forEach((q, i) => {
    const live = q.age < q.life;
    const u = live ? q.age / q.life : 1;
    P.set([q.p.x, q.p.y, q.p.z, live ? q.size : 0], i * 4);
    // Clear at the source; white once it condenses, a few cm out; gone as it mixes.
    // Cigarette smoke is thin; it shows no condensation gap.
    F[i * 2] = live ? (q.kind === 2 ? 0.35 * (1 - u) : smooth(0.1, 0.4, q.age) * (1 - smooth(0.45, 1, u)) * (q.kind ? 0.9 : 0.7)) : 0;
    F[i * 2 + 1] = q.seed;
  });
  aPos.needsUpdate = aFade.needsUpdate = true;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- neon script ---------- */
// The owners' names, bent in glass tube across the roof box.
// Two lines, as on the old signs: FRITUUR in tube capitals, the owners in script.
const SIGN = { top: 'FRITUUR', name: 'Bij Bruno en Anja', x: -0.45, y: S.top + 0.43, z: 1.152, w: 3.5, h: 0.62 };
const signCanvas = document.createElement('canvas');
signCanvas.width = 2048;
signCanvas.height = 364;
const signTex = new THREE.CanvasTexture(signCanvas);
signTex.anisotropy = 4;
const signMat = new THREE.ShaderMaterial({
  uniforms: { tSign: { value: signTex }, uCol: { value: new THREE.Vector3(1, 0.2, 0.2) }, uOn: { value: 1 }, uStyle: { value: 0 }, uTime: U.uTime },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  uniform sampler2D tSign;
  uniform vec3 uCol;
  uniform float uOn, uStyle, uTime;
  varying vec2 vUv;
  void main() {
    float core = texture2D(tSign, vUv).r;
    vec3 c;
    if (uStyle < 0.5) {
      float g1 = textureLod(tSign, vUv, 3.0).r, g2 = textureLod(tSign, vUv, 5.0).r;
      // Neon: a white-hot core in the tube, the gas colour round it, a halo on the box.
      c = uCol * (core * 2.4 + g1 * 1.3 + g2 * 0.9) + vec3(1.0, 0.95, 0.9) * pow(core, 3.0) * 1.4;
    } else {
      // A panel: a frame, a field, painted letters.
      vec2 q = abs(vUv - 0.5) * 2.0;
      float field = step(q.x, 0.985) * step(q.y, 0.93);
      vec3 paint = mix(vec3(0.93, 0.88, 0.76), vec3(0.62, 0.06, 0.04), smoothstep(0.35, 0.6, core));
      if (uStyle < 1.5) {
        // Lit board: three gooseneck lamps below throw cones up the face; the top falls dark.
        float lit = 0.0;
        for (int i = 0; i < 3; i++) {
          vec2 d = vec2((vUv.x - (0.17 + 0.33 * float(i))) * 3.5, vUv.y + 0.08);
          lit += exp(-d.x * d.x / (0.03 + d.y * 0.45)) * 1.4 / (0.2 + d.y * 4.5);
        }
        c = paint * field * (lit + 0.02) * vec3(1.0, 0.84, 0.62) * 0.45;
      } else {
        // Lightbox: tubes behind the plastic give soft bands; the plastic glows evenly between.
        float tubes = 0.8 + 0.12 * cos(vUv.y * 6.2832 * 2.0) + 0.04 * step(0.995, fract(sin(floor(uTime * 6.0)) * 437.5));
        c = mix(vec3(0.98, 0.96, 0.88), vec3(0.7, 0.05, 0.03), smoothstep(0.35, 0.6, core)) * field * tubes * 1.6;
      }
      c = mix(vec3(0.015), c, field);
    }
    gl_FragColor = vec4(c * uOn, 1.0);
  }`,
});
{
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w, SIGN.h), signMat);
  m.position.set(SIGN.x, SIGN.y, SIGN.z);
  m.renderOrder = 2;
  shack.add(m);
}
// The lit board's lamps: three goosenecks on the box's lower lip, heads turned up at the face.
const signLamps = new THREE.Group();
{
  const arm = new THREE.MeshBasicMaterial({ color: 0x0c0d10 });
  const head = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(4, 3.2, 2.2) });
  for (let i = 0; i < 3; i++) {
    const x = SIGN.x - SIGN.w / 2 + SIGN.w * (0.17 + 0.33 * i);
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.3), arm);
    a.position.set(x, SIGN.y - SIGN.h / 2 - 0.04, SIGN.z + 0.15);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.06), head);
    h.position.set(x, SIGN.y - SIGN.h / 2 - 0.02, SIGN.z + 0.3);
    signLamps.add(a, h);
  }
  signLamps.visible = false;
  shack.add(signLamps);
}
// Three sign designs: tube neon, a painted board lit from below, a backlit lightbox.
let signKey = 'neon';
function setSign(k: string) {
  signKey = ['neon', 'board', 'box'].includes(k) ? k : 'neon';
  signMat.uniforms.uStyle.value = ({ neon: 0, board: 1, box: 2 } as Record<string, number>)[signKey];
  signLamps.visible = signKey === 'board';
  drawSign();
  // The wet square reflects the sign in its own colour.
  if (signKey === 'neon') U.uRefSign.value.copy(neonLin).multiplyScalar(1.3);
  else U.uRefSign.value.set(...(signKey === 'board' ? [0.5, 0.4, 0.28] : [1.0, 0.9, 0.75]) as Vec3);
}
// The sign's two hands: tube capitals over a plain, readable script.
const CAPS: [string, number] = ['Tilt Neon', 150], SCRIPT: [string, number] = ['Courgette', 150];
function fitText(g: CanvasRenderingContext2D, text: string, family: string, px: number, maxW: number) {
  g.font = `${px}px "${family}"`;
  const w = g.measureText(text).width;
  if (w > maxW) g.font = `${Math.floor(px * maxW / w)}px "${family}"`;
}
function drawSign() {
  const g = signCanvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, signCanvas.width, signCanvas.height);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const [cf, cp] = CAPS, [sf, sp] = SCRIPT;
  // Panels are sign-written: heavy painted capitals instead of thin tube.
  const panel = typeof signKey !== 'undefined' && signKey !== 'neon';
  fitText(g, SIGN.top, cf, cp, 1500);
  if (panel) { g.font = '800 170px "B612"'; }
  g.fillText(SIGN.top, 1024, 105);
  fitText(g, SIGN.name, sf, sp, 1900);
  g.fillText(SIGN.name, 1024, 262);
  signTex.needsUpdate = true;
}
function loadSign() {
  return Promise.all([document.fonts.load(`${SCRIPT[1]}px "${SCRIPT[0]}"`), document.fonts.load(`${CAPS[1]}px "${CAPS[0]}"`), document.fonts.load('800 170px "B612"')]).catch(() => {}).then(() => drawSign());
}

/* ---------- weather ---------- */
// Rain shows only where light falls on it: streaks in the window beam and the neon.
const RAIN_N = 15000;
const rainGeo = new THREE.InstancedBufferGeometry();
{
  const q = new THREE.PlaneGeometry(1, 1);
  rainGeo.index = q.index;
  rainGeo.setAttribute('position', q.getAttribute('position'));
  const seeds = new Float32Array(RAIN_N * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  rainGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 3));
  rainGeo.instanceCount = 0;
}
const rainMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uFall: { value: 8 }, uLen: { value: 0.4 }, uDrift: { value: 0 }, uRainA: { value: 1 }, uPx: { value: 400 } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
  ${LIGHT}
  attribute vec3 aSeed;
  uniform float uTime, uFall, uLen, uDrift, uRainA, uPx;
  varying vec3 vC;
  varying vec2 vUv;
  void main() {
    // The rain fills the view: dense near the lens, thinning out to the far side.
    float sy = 14.0;
    float z = 13.5 - 58.0 * aSeed.z * aSeed.z;
    // The band of drops widens with depth, as the view does.
    float span = 4.0 + 2.0 * (cameraPosition.z - z);
    vec3 c = vec3(0.0, mod(aSeed.y * sy - uTime * uFall, sy), z);
    c.x = cameraPosition.x + (fract(aSeed.x + uTime * uDrift / span) - 0.5) * span;
    vUv = position.xy + 0.5;
    // No rain inside the shack or the seating room.
    bool roof = c.x > ${S.x0.toFixed(2)} && c.x < ${A.x1.toFixed(2)} && c.z > ${S.z0.toFixed(2)} && c.z < 1.25 && c.y < ${S.top.toFixed(2)};
    vec3 vel = normalize(vec3(uDrift, -uFall, 0.0));
    vec3 side = normalize(cross(vel, normalize(cameraPosition - c)));
    // At least one pixel wide, so far streaks do not break into dashes.
    float wide = max(0.012, 1.3 * length(cameraPosition - c) / uPx);
    vec3 w = c + vel * position.y * uLen + side * position.x * wide;
    // The light that reaches this drop.
    vec3 L = uLamp - c;
    vec3 li = uLampCol * apMask(c) * uOut / (dot(L, L) + 0.3);
    vec3 Ln = neonPt(c) - c;
    li += uNeonCol / (dot(Ln, Ln) + 0.1);
    li += uStripCol * step(uApZ, c.z) * 0.6 / (dot(uStrip - c, uStrip - c) + 0.2);
    li += uAnnexCol * step(uAnnexP.z, c.z) * 0.4 / (dot(uAnnexP - c, uAnnexP - c) + 0.5);
    li += veh(c, uVeh0) + veh(c, uVeh1);
    float far = exp(-length(cameraPosition - c) / 22.0);
    vC = (li * 0.25 + uSky * 1.0) * uRainA * 0.018 / wide * (0.25 + 0.75 * far);
    gl_Position = roof ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(w, 1.0);
  }`,
  fragmentShader: /* glsl */`
  varying vec3 vC;
  varying vec2 vUv;
  void main() {
    // MSAA samples a thin quad outside its edge; a negative fade then darkens.
    vec2 uv = clamp(vUv, 0.0, 1.0);
    float a = (1.0 - abs(uv.x * 2.0 - 1.0)) * smoothstep(0.0, 0.3, uv.y) * (1.0 - smoothstep(0.6, 1.0, uv.y));
    // A bad light value must not reach the half-float target.
    vec3 c = clamp(vC, 0.0, 3.0);
    if (c != c) c = vec3(0.0);
    gl_FragColor = vec4(c * a, 1.0);
  }`,
});
const rain = new THREE.Mesh(rainGeo, rainMat);
rain.frustumCulled = false;
rain.renderOrder = 4;
scene.add(rain);
// Rain curtains: soft sheets of falling rain at several depths, lit where the lamps reach.
// Near ones carry fine streaks; far ones only a moving veil. Together they give the rain volume.
const curtainMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uRainK: { value: 0 }, uFall: rainMat.uniforms.uFall },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
  ${LIGHT}
  ${NOISE}
  uniform float uRainK, uFall, uTime;
  varying vec3 vP;
  void main() {
    if (uRainK < 0.01) discard;
    float dist = length(vP - cameraPosition);
    // Streaks: thin, long, falling; finer with distance until they blur to a veil.
    float fine = smoothstep(40.0, 8.0, dist);
    float st = vnoise(vec2(vP.x * 22.0 + vP.z * 3.0, vP.y * 0.5 + uTime * uFall * 0.5));
    st = mix(0.35, pow(st, 7.0) * 3.0, fine);
    // Gusty sheets drift through: the density swells and thins.
    float sheet = smoothstep(0.3, 0.75, fbm(vec2(vP.x * 0.06 + uTime * 0.08 + vP.z * 0.02, vP.y * 0.05 + uTime * 0.02)));
    // Light that reaches the curtain: the window, the neon, the sky.
    vec3 L = uLamp - vP;
    vec3 li = uLampCol * apMask(vP) * uOut / (dot(L, L) + 0.6);
    vec3 Ln = neonPt(vP) - vP;
    li += uNeonCol / (dot(Ln, Ln) + 0.4);
    vec3 c = (li * 0.012 + uHaze * 0.35 + uSky * 0.6) * st * (0.35 + 0.65 * sheet);
    // Fade at the top and bottom, and near the lens.
    c *= smoothstep(0.0, 1.5, vP.y) * smoothstep(14.0, 6.0, vP.y) * smoothstep(1.0, 4.0, dist) * uRainK;
    gl_FragColor = vec4(clamp(c, 0.0, 0.5), 1.0);
  }`,
});
const curtains = new THREE.Group();
for (const z of [9.0, 4.5, -2.5, -9.0, -18.0, -32.0, -50.0]) {
  const w = 30 + (16 - z) * 1.3;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 14), curtainMat);
  m.position.set(-1, 7, z);
  m.renderOrder = 4;
  curtains.add(m);
}
curtains.visible = false;
scene.add(curtains);
// count, fall speed, wetness, haze, shaft density.
const WEATHER: Record<string, WeatherSpec> = {
  dry: { n: 0, fall: 6, wet: 0, haze: 0.009, dens: 0.0022 },
  drizzle: { n: 5500, fall: 4.5, wet: 0.6, haze: 0.014, dens: 0.0035 },
  rain: { n: RAIN_N * 0.85, fall: 8.5, wet: 1, haze: 0.016, dens: 0.004 },
  fog: { n: 0, fall: 4.5, wet: 0.35, haze: 0.04, dens: 0.008 },
};
let weatherKey = 'dry';
const HAZE0 = U.uHaze.value.clone();
// Changing: Belgian weather that will not settle; it moves through a cycle of fronts.
const CYCLE = ['dry', 'drizzle', 'rain', 'drizzle', 'dry', 'fog', 'drizzle'];
const wx = { i: 0, t: 0, dur: 70, wet: 0, rain: 0, fog: 0 };
let gust = 1;
function setWeather(k: string) {
  weatherKey = WEATHER[k] || k === 'shift' ? k : 'shift';
  wx.t = 0;
  wx.dur = 50 + rnd() * 70;
  applyWeather(0, true);
}
// Blend the front now passing into the next; the cobbles dry slower than they wet.
function applyWeather(dt: number, snap: boolean) {
  let a = WEATHER[weatherKey], b = a, u = 0;
  if (weatherKey === 'shift') {
    a = WEATHER[CYCLE[wx.i]]; b = WEATHER[CYCLE[(wx.i + 1) % CYCLE.length]];
    // Fronts fade over the last half of each spell.
    u = smooth(wx.dur * 0.5, wx.dur, wx.t);
  }
  const mix = (x: number, y: number) => x + (y - x) * u;
  // Within a spell the rain swells and eases.
  const swell = weatherKey === 'shift' ? 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(simT * 0.09) * Math.sin(simT * 0.23 + 1.0)) : 1;
  const n = mix(a.n, b.n) * (0.75 + 0.25 * gust) * swell;
  rainGeo.instanceCount = Math.round(Math.min(RAIN_N, n));
  rain.visible = n > 1;
  const fall = mix(a.fall, b.fall);
  rainMat.uniforms.uFall.value = fall;
  // A streak is the drop's path over one 1/30 s frame, drawn a little long.
  rainMat.uniforms.uLen.value = fall / 30 * 1.6;
  rainMat.uniforms.uRainA.value = 0.7 + 0.3 * Math.min(1, n / RAIN_N);
  const wetT = mix(a.wet, b.wet);
  wx.wet = snap ? wetT : wx.wet + (wetT - wx.wet) * Math.min(1, dt / (wetT > wx.wet ? 10 : 90));
  wx.rain = n / RAIN_N;
  curtainMat.uniforms.uRainK.value = Math.min(1, wx.rain * 1.4);
  curtains.visible = wx.rain > 0.01;
  U.uWet.value = wx.wet;
  U.uRipple.value = Math.min(1, wx.rain * 2) * wx.wet;
  U.uHazeK.value = mix(a.haze, b.haze);
  // Daylight is clear: the skyline must read to its last roof.
  if (DAY) U.uHazeK.value *= 0.25;
  // Fog catches the town glow and hides the far side of the square.
  wx.fog = Math.max(0, (U.uHazeK.value - 0.016) / 0.024);
  U.uHaze.value.copy(HAZE0).multiplyScalar(1 + 0.8 * wx.fog);
  shaftMat.uniforms.uDens.value = mix(a.dens, b.dens);
}
function stepWeather(dt: number) {
  if (weatherKey === 'shift') {
    wx.t += dt;
    if (wx.t > wx.dur) { wx.i = (wx.i + 1) % CYCLE.length; wx.t = 0; wx.dur = 50 + rnd() * 70; }
  }
  // Gusts come and go: the rain slants and thickens, the steam is torn sideways.
  gust = 1 + 0.8 * Math.max(0, Math.sin(simT * 0.13) * Math.sin(simT * 0.71 + 1.3)) + 0.2 * Math.sin(simT * 2.3) * Math.sin(simT * 0.37);
  applyWeather(dt, false);
}

/* ---------- people ---------- */
// Flat soft shapes, not modelled bodies.
// Stop-motion on twos: each figure jumps 12 times a second at 24 fps,
// sits a few millimetres off true each step, and trails a smear of 12 echoes.
const ECHO = 12, FIGS = 30, STEP = 12, SHUTTER = 0.16;
// kind 0: on foot; 1: on a bike; 2: a parked bike; 3: staff inside; 4: smoking;
// 5: a dog; 6: on a motorbike; 7: a parked motorbike; 8: a car; 9: a parked car.
// A kind plus 0.2 carries an umbrella.
const figQuad = new THREE.PlaneGeometry(2, 2.1).translate(0, 1.05, 0);
const figGeo = new THREE.InstancedBufferGeometry();
figGeo.index = figQuad.index;
figGeo.setAttribute('position', figQuad.getAttribute('position'));
const fPos = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * ECHO * 4), 4);
const fPose = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * ECHO * 4), 4);
figGeo.setAttribute('aPos', fPos);
figGeo.setAttribute('aPose', fPose);
const fGait = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * ECHO), 1);
figGeo.setAttribute('aGait', fGait);
const fScale = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * ECHO).fill(1), 1);
const fVar = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * ECHO * 3), 3);
figGeo.setAttribute('aVar', fVar);
figGeo.setAttribute('aScale', fScale);
figGeo.instanceCount = FIGS * ECHO;
const figMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uStyle: { value: 0 }, uPass: { value: 1 } },
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: /* glsl */`
  attribute vec4 aPos;
  attribute vec4 aPose;
  attribute float aGait;
  attribute float aScale;
  attribute vec3 aVar;
  uniform float uPass;
  varying vec3 vVar;
  varying vec3 vP;
  varying vec2 vQ;
  varying vec4 vPose;
  varying float vA, vGait;
  void main() {
    vPose = aPose;
    vA = aPos.w;
    vGait = aGait;
    vVar = aVar;
    // Mirror the shape to face the way it moves.
    // The bus stands taller than the quad: it stretches up as well.
    float sy = abs(aPose.x - 11.0) < 0.5 ? 1.55 : 1.0;
    vQ = vec2(position.x * aScale * aPose.z, position.y * sy);
    // Upright billboards: they turn to the lens round the vertical only.
    vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
    vP = aPos.xyz + right * position.x * aScale + vec3(0.0, position.y * sy, 0.0);
    // Three passes: staff, then those behind the window line, before the light and steam.
    // Everyone nearer than the window line draws after them.
    bool staff = aPose.x > 2.5 && aPose.x < 3.5;
    bool back = aPos.z < 1.5;
    bool mine = uPass < 0.5 ? staff : uPass > 1.5 ? !staff && back : !staff && !back;
    gl_Position = aPos.w > 0.001 && mine ? projectionMatrix * viewMatrix * vec4(vP, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  }`,
  fragmentShader: /* glsl */`
  ${LIGHT}
  uniform float uStyle, uTime;
  varying vec3 vVar;
  varying vec3 vP;
  varying vec2 vQ;
  varying vec4 vPose;
  varying float vA, vGait;
  ${FIG_GLSL}
  void main() {
    if (vA < 0.001) discard;
    // The sky's glow on outlines, as a neutral grey: no blue cast on the people.
    vec3 skyN = vec3(dot(uSky, vec3(0.333))) * vec3(1.0, 0.94, 0.88);
    float kind = floor(vPose.x + 0.05);
    float umb = step(0.1, vPose.x - kind);
    int k = int(kind + 0.5);
    float ph = vPose.y, extra = vPose.w, style = uStyle;
    vec2 p = vQ, hand = vec2(0.27, 1.1);
    float d = 1e3, glass = 0.0, busWin = 0.0, busSign = 0.0;
    bool smoker = k == 4;
    float build = vVar.x, pose = vVar.y, seed = vVar.z;
    // kind 10: someone up to no good, in a long coat and a hat.
    if (k == 10 && build < 0.5) build = 5.0;
    if (k == 3) build = 9.0;
    if (k == 0 || k == 3 || k == 4 || k == 10) {
      float hold = umb > 0.5 ? 2.0 : (smoker || k == 10 ? 0.0 : extra);
      d = style > 1.5 ? pillar(p, ph, vGait) : walker(p, ph, vGait, hold, smoker ? extra : -1.0, build, pose, uTime, seed, hand);
      if (style > 1.5) hand = vec2(0.24, smoker ? mix(1.1, 1.5, extra) : 1.1);
      if (umb > 0.5) d = min(d, umbrella(p, hand, 0.1 + 0.12 * vGait));
    }
    if (k == 1 || k == 2) d = bike(p);
    if (k == 1) d = min(d, style > 1.5 ? pillar(p - vec2(0.05, 0.5), ph, 0.0) : rider(p, ph, hand));
    if (k == 5) d = mutt(p, ph, vGait);
    if (k == 13) {
      int th = int(extra + 0.5);
      if (th == 0) {
        // A boombox, thumping on the beat: two speakers and a carry handle.
        vec2 b = p - vec2(0.0, 0.12 + 0.012 * abs(sin(uTime * 6.6)));
        d = rbox(b, vec2(0.0), vec2(0.22, 0.1), 0.02);
        d = min(d, max(abs(length(b - vec2(0.0, 0.08)) - 0.16) - 0.012, 0.18 - b.y));
        d = max(d, -(abs(length(b - vec2(-0.12, 0.0)) - 0.055) - 0.008));
        d = max(d, -(abs(length(b - vec2(0.12, 0.0)) - 0.055) - 0.008));
      } else if (th == 1) {
        // A crushed can, spinning after each kick.
        vec2 cn = mat2(cos(ph), sin(ph), -sin(ph), cos(ph)) * (p - vec2(0.0, 0.04));
        d = rbox(cn, vec2(0.0), vec2(0.055, 0.032), 0.008);
      } else {
        // A shopping trolley with a friend inside, both arms up.
        vec2 q = vec2(p.x - (p.y - 0.7) * 0.12, p.y);
        float bask = rbox(q, vec2(0.0, 0.72), vec2(0.42, 0.28), 0.02);
        d = max(bask, -rbox(q, vec2(0.0, 0.74), vec2(0.38, 0.24), 0.01) + 0.0);
        d = min(d, min(cap(p, vec2(-0.38, 0.44), vec2(-0.33, 0.1), 0.015), cap(p, vec2(0.38, 0.44), vec2(0.33, 0.1), 0.015)));
        d = min(d, min(cap(p, vec2(-0.36, 0.1), vec2(0.36, 0.1), 0.015), min(length(p - vec2(-0.33, 0.06)) - 0.06, length(p - vec2(0.33, 0.06)) - 0.06)));
        d = min(d, cap(p, vec2(-0.48, 0.98), vec2(-0.64, 1.04), 0.02));
        float rider = smin(length(p - vec2(0.05, 1.33)) - 0.1, taper(p, vec2(0.0, 0.85), vec2(0.04, 1.2), 0.15, 0.14), 0.05);
        rider = min(rider, cap(p, vec2(-0.02, 1.15), vec2(-0.15, 1.52 + 0.05 * sin(uTime * 7.0)), 0.04));
        rider = min(rider, cap(p, vec2(0.1, 1.15), vec2(0.26, 1.52 + 0.05 * sin(uTime * 7.0 + 2.0)), 0.04));
        d = min(d, max(rider, -bask + 0.0) < 0.0 ? rider : min(rider, d));
      }
    }
    // The deal: a small paper packet, held where everyone can see it.
    float pack = (k == 10 && extra > 0.5) ? rbox(p, hand + vec2(0.05, 0.03), vec2(0.1, 0.07), 0.02) : 1e3;
    d = min(d, pack);
    if (k == 6 || k == 7) {
      // A wheelie: the bike tips back on its rear wheel.
      vec2 mp = p;
      if (k == 6 && extra > 0.01) { float wa = -extra * 0.45; vec2 c0 = vec2(-0.72, 0.05); mp = mat2(cos(wa), sin(wa), -sin(wa), cos(wa)) * (p - c0) + c0; }
      d = moto(mp);
      if (k == 6) d = min(d, motoRider(mp));
    }
    if (k == 8 || k == 9) d = car(p, glass);
    if (k == 11) d = bus(p, busWin, busSign);
    // A paper cone, held out at the hand.
    float cone = (k == 0 && extra > 0.5 && umb < 0.5) ? taper(p, hand + vec2(0.01, -0.02), hand + vec2(0.05, 0.15), 0.012, 0.055) : 1e3;
    float aa = max(fwidth(d), 0.004);
    // Light on the figure: back from the window, front from the neon and the strip.
    vec3 L = uLamp - vP;
    float inside = step(vP.z, uApZ);
    vec3 back = uLampCol * mix(apMask(vP) * uOut, 1.0, inside) / (dot(L, L) + 0.3);
    vec3 Ln = neonPt(vP) - vP;
    vec3 front = (uNeonCol / (dot(Ln, Ln) + 0.1) + uStripCol * 0.4 / (dot(uStrip - vP, uStrip - vP) + 0.2)) * (1.0 - inside);
    front += veh(vP, uVeh0) * 0.3 + veh(vP, uVeh1) * 0.3 + busLight(vP, vec3(0.0, 0.0, 1.0)) * 0.4;
    float fall = smoothstep(0.6, 1.7, p.y);
    float a;
    vec3 c;
    if (style < 0.5) {
      // Ink: a filled shape, dark outside with a thin rim; soft and lamp-lit inside.
      // Echoes are softer: they are the smear of a long shutter.
      float soft = (k == 3 ? 0.016 : 0.012) + (1.0 - min(vA * 2.0, 1.0)) * 0.05;
      a = smoothstep(aa + soft, -aa - soft, min(d, cone));
      float rim = smoothstep(-0.05, 0.0, d);
      // Away from the lamps, the sky glow still draws the outline.
      c = mix(vec3(0.004) + front * (0.05 + 0.2 * rim) + back * rim * 0.09 + skyN * 9.0 * rim, back * (0.02 + 0.06 * fall), inside);
    } else if (style < 1.5) {
      // Line: one bright contour, as if drawn in light; a faint fill keeps it solid.
      float line = smoothstep(aa * 1.5, 0.0, abs(d) - 0.011);
      float fill = smoothstep(aa, -aa, d) * 0.35;
      a = max(line, fill);
      vec3 ink = back * mix(0.05, 0.03, inside) + front * 0.25 + skyN * 4.0 + vec3(0.02);
      c = mix(vec3(0.004), ink, line / max(a, 1e-3));
    } else {
      // Haze: an out-of-focus shape; light from behind bleeds round the edge.
      a = smoothstep(0.08, -0.06, d) * 0.95;
      float edge = smoothstep(-0.14, 0.06, d);
      c = mix(vec3(0.004) + back * edge * 0.14 + front * (0.04 + 0.15 * edge) + skyN * 4.0 * edge, back * (0.02 + 0.05 * fall), inside);
    }
    if (cone < 0.0) { c = back * 0.05 + front * 0.2 + uSky; a = max(a, smoothstep(aa, -aa, cone)); }
    // Staff: a white apron front catches the lamp.
    if (k == 3) {
      float apron = smoothstep(0.55, 0.6, p.y) * smoothstep(1.38, 1.33, p.y) * smoothstep(-0.1, -0.04, p.x) * step(d, 0.0);
      c = mix(c, back * 0.16, apron * inside);
    }
    // The packet shines like contraband in a cartoon.
    if (pack < 0.02) {
      float pk = smoothstep(0.01, -0.01, pack);
      c = mix(c, vec3(0.75, 0.6, 0.35) * (back * 0.08 + front * 0.4 + 0.08), pk);
      a = max(a, pk);
      c += vec3(1.0, 0.95, 0.8) * exp(-dot(p - hand - vec2(0.09, 0.07), p - hand - vec2(0.09, 0.07)) / 0.0006) * (1.0 + sin(uTime * 9.0)) * 3.0;
    }
    // Dark glasses at night: a glint on the shady face.
    if (k == 10) {
      vec2 g = vec2(0.13, 1.645);
      float gl = exp(-dot(p - g, p - g) / 0.0004) * (0.6 + 0.4 * sin(uTime * 3.0 + seed * 7.0));
      c += vec3(1.0) * gl * 2.0;
      a = max(a, gl);
    }
    // The bus keeps the ink look: a dark shape, dim warm windows, a small amber sign.
    if (k == 11) {
      float bay = fract((p.x + 5.5) / 1.45);
      float pax = step(0.6, fract(sin(floor((p.x + 5.5) / 1.45) * 12.9 + seed * 7.0) * 437.5))
                * smoothstep(0.2, 0.14, length(vec2(bay * 1.45 - 0.7, p.y - 1.75) / vec2(0.9, 1.2)));
      c = mix(c, vec3(1.0, 0.8, 0.55) * 0.12 * (1.0 - 0.85 * pax) + uSky * 6.0, busWin);
      c += vec3(1.0, 0.55, 0.1) * 0.6 * busSign;
      a = max(a, step(d, 0.0)) * mix(1.0, 0.7, busWin);
    }
    // A car's glass holds a little sky.
    c += (uSky * 14.0 + back * 0.02) * glass;
    // The ember glows hot, brighter on each draw.
    float ember = smoker ? exp(-dot(p - hand, p - hand) / 0.0008) : 0.0;
    c += vec3(1.0, 0.32, 0.06) * ember * (1.5 + 10.0 * extra);
    // Lamps on the move: white at the front, red at the back. Parked ones are dark.
    bool moving = k == 1 || k == 6 || k == 8 || k == 11;
    vec2 head = k == 1 ? vec2(0.5, 0.9) : k == 6 ? vec2(0.82, 0.84) : k == 11 ? vec2(5.88, 0.8) : vec2(2.08, 0.66);
    vec2 tail = k == 6 ? vec2(-0.82, 0.78) : k == 11 ? vec2(-5.88, 0.85) : vec2(-2.08, 0.7);
    float hl = moving ? exp(-dot(p - head, p - head) / (k == 8 || k == 11 ? 0.005 : 0.0015)) : 0.0;
    float tl = (k == 6 || k == 8 || k == 11) ? exp(-dot(p - tail, p - tail) / 0.0025) : 0.0;
    c += vec3(1.0, 0.95, 0.85) * hl * 7.0 + vec3(1.0, 0.05, 0.03) * tl * 3.0;
    a = max(a, max(max(ember, hl), tl) * 0.9);
    if (a < 0.002) discard;
    c = haze(c, vP);
    gl_FragColor = vec4(c * a * vA, a * vA);
  }`,
});
const figs = new THREE.Mesh(figGeo, figMat);
figs.frustumCulled = false;
// After the steam (3) and the rain (4): the queue stands in front of the window's steam.
figs.renderOrder = 5;
scene.add(figs);
// The staff draw first, so the steam inside the shack lies over them.
const figsIn = new THREE.Mesh(figGeo, new THREE.ShaderMaterial({
  uniforms: { ...figMat.uniforms, uPass: { value: 0 } },
  vertexShader: figMat.vertexShader, fragmentShader: figMat.fragmentShader,
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
}));
figsIn.frustumCulled = false;
figsIn.renderOrder = 2;
scene.add(figsIn);
// The back pass: the hall's smokers and far walkers sit under the window's light and haze.
const figsBack = new THREE.Mesh(figGeo, new THREE.ShaderMaterial({
  uniforms: { ...figMat.uniforms, uPass: { value: 2 } },
  vertexShader: figMat.vertexShader, fragmentShader: figMat.fragmentShader,
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
}));
figsBack.frustumCulled = false;
figsBack.renderOrder = 1.5;
scene.add(figsBack);

// Long shadows: the window light throws each figure out across the cobbles.
const shQuad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
const shGeo = new THREE.InstancedBufferGeometry();
shGeo.index = shQuad.index;
shGeo.setAttribute('position', shQuad.getAttribute('position'));
const sAttr = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * 4), 4);
const sAttr2 = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * 2), 2);
shGeo.setAttribute('aS', sAttr);
shGeo.setAttribute('aS2', sAttr2);
shGeo.instanceCount = FIGS;
const shMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: /* glsl */`
  attribute vec4 aS;   // foot x, foot z, angle, length
  attribute vec2 aS2;  // strength, unused
  varying vec2 vUv;
  varying float vK;
  void main() {
    vUv = vec2(position.x, position.z);
    vK = aS2.x;
    float c = cos(aS.z), s = sin(aS.z);
    // Narrow at the feet, wider at the head.
    vec2 q = vec2(position.x * aS.w, position.z * mix(0.32, 0.6, position.x));
    vec3 w = vec3(aS.x + q.x * c - q.y * s, 0.01, aS.y + q.x * s + q.y * c);
    gl_Position = vK > 0.001 ? projectionMatrix * viewMatrix * vec4(w, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  }`,
  fragmentShader: /* glsl */`
  varying vec2 vUv;
  varying float vK;
  void main() {
    float a = vK * smoothstep(0.5, 0.15, abs(vUv.y)) * (1.0 - 0.7 * vUv.x) * smoothstep(0.0, 0.05, vUv.x);
    gl_FragColor = vec4(0.0, 0.0, 0.0, a);
  }`,
});
const shadows = new THREE.Mesh(shGeo, shMat);
shadows.frustumCulled = false;
shadows.renderOrder = 1;
scene.add(shadows);

// The window light at a point, as the shaders see it.
function apMaskJS(x: number, y: number, z: number) {
  if (z <= S.apZ) return 0;
  const L = S.lamp, t = (S.apZ - L[2]) / (z - L[2]);
  const qx = L[0] + t * (x - L[0]), qy = L[1] + t * (y - L[1]);
  const sx = 0.55 * (1 - t) + 0.01, sy = 0.12 * (1 - t) + 0.01;
  const st = (a: number, b: number, v: number) => smooth(a, b, v);
  return st(S.ap[0] - sx, S.ap[0] + sx, qx) * (1 - st(S.ap[1] - sx, S.ap[1] + sx, qx)) * st(S.ap[2] - sy, S.ap[2] + sy, qy) * (1 - st(S.ap[3] - sy, S.ap[3] + sy, qy));
}

// Where people stand: at the window and round the standing table.
const QUEUE: QueueSpot[] = [-1.6, -0.55, 0.45].map(x => ({ x, z: 2.0, who: null }));
// When the window is busy, a line forms out across the square.
const LINE: Vec2[] = [[-2.35, 2.7], [-2.85, 3.35], [-3.3, 4.0], [-3.7, 4.65], [-4.05, 5.3], [-4.35, 5.95]];
const line: Person[] = [];
// Parking: bikes at the rack, a motorbike by the seating room, a car out on the square.
const PARK: Record<number, ParkSpot> = { 6: { x: 3.6, z: 4.6, park: 7 }, 8: { x: -11.5, z: 8.1, park: 9 } };
// The road across the front of the square: one lane each way.
const LANES = [9.3, 10.4];
// Footpaths: people cross the square at many depths.
const footZ = () => 3.6 + rnd() * 4.8;
const TABLE = { x: 1.9, z: 3.4 };
const EDGE = 15;
const people: Person[] = [];
let traffic = true, spawnIn = 2, busIn = 25;
// Time-lapse: everyone moves faster than life.
const WALK = 1.35 * 1.75, SPEED: Record<number, number> = { 0: WALK, 1: 5.4, 6: 10.5, 8: 9.5 };
const wetOut = () => wx.rain > 0.2;
// Builds, as figures.js reads them: 0 average, 1 tall, 2 broad, 4 old, 6 hood, 7 cap, 8 long hair.
function anyBuild() { const r = rnd(); return r < 0.38 ? 0 : r < 0.5 ? 1 : r < 0.62 ? 2 : r < 0.68 ? 4 : r < 0.76 ? 6 : r < 0.86 ? 7 : 8; }
function youthBuild() { return [6, 7, 8, 0, 1, 6, 7][Math.floor(rnd() * 7)]; }
function person(o: Partial<Person>): Person {
  const f: Person = { kind: 0, x: 0, z: 0, y: 0, face: 1, ph: 0, gait: 0, path: [], speed: WALK, state: 'idle', t: 0, hold: 0, ember: 0, hist: [], alpha: 0, gone: false, umb: false, build: anyBuild(), seed: rnd(), walkPose: rnd() < 0.3 ? 1 : 0, ...o };
  people.push(f);
  return f;
}
// What a figure does with its arms, by what it is doing.
function poseOf(f: Person) {
  if (f.kind === 3) return f.task === 'fry' ? 8 : f.task === 'serve' ? 9 : 0;
  if (f.kind !== 0 && f.kind !== 10) return 0;
  if (f.state === 'wait' || f.state === 'line' || f.state === 'loiter' || f.state === 'kick') return f.standPose ?? 1;
  if (f.state === 'eat') return 7;
  if (f.state === 'dealFlee' && f.kind === 10 && !f.hold) return 1;
  return f.path.length ? f.walkPose : 0;
}
// A smoker's habits: how often they draw, for how long, and where they start.
function lightUp(f: Person, t?: number) {
  f.kind = 4;
  f.smk = { period: 3.5 + rnd() * 5, draw: 0.12 + rnd() * 0.18, ph0: rnd(), clock: 0, exhaleIn: -1 };
  if (t) f.t = t;
}
// In the wet, many walk under an umbrella.
const dress = () => ({ umb: wetOut() && rnd() < (wx.rain > 0.6 ? 0.75 : 0.4) });
const go = (f: Person, pts: Vec2[], state: string) => { f.path = pts.map(([x, z]) => ({ x, z })); f.state = state; };
function freeSpot() { return QUEUE.filter(q => !q.who).sort(() => rnd() - 0.5)[0] ?? null; }
// Go to a free place at the window, or join the end of the line.
function queueUp(f: Person) {
  const spot = line.length ? null : freeSpot();
  if (spot) { f.spot = spot; spot.who = f; go(f, [[spot.x, spot.z + 1.2], [spot.x, spot.z]], 'order'); return true; }
  if (line.length >= LINE.length) return false;
  line.push(f);
  const [lx, lz] = LINE[line.length - 1];
  go(f, [[lx + 0.4, lz + 1.0], [lx, lz]], 'toLine');
  return true;
}
// The first in line steps up when a place at the window frees; the rest shuffle on.
function stepLine() {
  if (!line.length || line[0].state !== 'line') return;
  const spot = freeSpot();
  if (!spot) return;
  const f = line.shift();
  if (!f) return;
  f.spot = spot; spot.who = f;
  go(f, [[spot.x - 0.3, spot.z + 0.5], [spot.x, spot.z]], 'order');
  line.forEach((o, i) => { if (o.state === 'line' || o.state === 'toLine') go(o, [LINE[i]], 'toLine'); });
}
function spawn() {
  const side = rnd() < 0.5 ? -1 : 1, z = footZ(), r = rnd(), sx = side * EDGE - 1;
  // Now and then someone comes back for a bike left at the rack.
  const left = RACK.filter(q => q.bike?.left);
  if (left.length && rnd() < 0.08 + left.length * 0.03) return collect(left[Math.floor(rnd() * left.length)], side);
  if (r < 0.07) return spawnGroup(side);
  if (r < 0.15) return spawnDog(side);
  if (r > 0.84) return spawnNear(side);
  // Walkers 34 %, bikes 26 %, motorbikes 12 %, cars 13 %.
  const vk = r < 0.27 ? 6 : r < 0.4 ? 8 : r < 0.66 ? 1 : 0;
  const lane = side > 0 ? LANES[1] : LANES[0];
  const vz = vk === 8 || vk === 6 ? lane + (rnd() - 0.5) * 0.3 : z;
  // Each vehicle keeps its own pace.
  const pace = 0.75 + rnd() * 0.5;
  const passBy = () => {
    const f = person({ kind: vk, x: sx - side * (vk === 8 ? 3 : 0), z: vz, speed: SPEED[vk] * pace, alpha: 1, build: anyBuild() });
    go(f, [[-side * (EDGE + 4) - 1, vz + (vk === 1 ? (rnd() - 0.5) : 0)]], 'pass');
  };
  // Many only pass, lamps lit; the rest stop for food.
  if (vk && rnd() < (vk === 1 ? 0.5 : 0.6)) return passBy();
  if (!vk) {
    const f = person({ kind: 0, x: sx, z, alpha: 1, speed: WALK * (0.75 + rnd() * 0.5), ...dress() });
    if (rnd() < 0.3 || !queueUp(f)) go(f, [[-side * EDGE - 1, z + (rnd() - 0.5) * 2]], 'out');
    return;
  }
  const spot = freeSpot();
  if (!spot) return passBy();
  // A bike takes a free hoop; a motorbike or a car has one place of its own.
  const slot = vk === 1 ? RACK.find(q => !q.bike) : null;
  if ((vk === 1 && !slot) || (vk !== 1 && people.some(o => o.ride === vk))) return passBy();
  const pk = slot ? { x: slot.x, z: slot.z, park: 2 } : PARK[vk];
  const f = person({ kind: vk, x: sx - side * (vk === 8 ? 3 : 0), z: vz, speed: SPEED[vk] * pace, alpha: 1, spot, ride: vk, slot, pk, ...dress() });
  if (slot) slot.bike = f;
  spot.who = f;
  // Cars and motorbikes come along the road, then turn in to their place.
  go(f, vk === 1 ? [[pk.x + side * 2, pk.z + 1.5], [pk.x, pk.z]] : [[pk.x + side * 3, vz], [pk.x, pk.z]], 'park');
}
// The bus keeps to its lane and does not stop here.
// Coming from the left it keeps the square's lane and stops at the shelter; from the right it passes.
function spawnBus() {
  const side = rnd() < 0.5 ? -1 : 1, lane = BUS_Z + (side > 0 ? -0.8 : 0.8);
  const f = person({ kind: 11, x: side * 70, z: lane, speed: 7.5, alpha: 1 });
  if (side < 0) go(f, [[SHELTER.x - 3.2, lane]], 'busStop');
  else go(f, [[-side * 72, lane]], 'pass');
}
// Close to the lens: someone walks, cycles or scoots past on the near pavement.
function spawnNear(side: number) {
  const r = rnd(), vk = r < 0.55 ? 0 : r < 0.85 ? 1 : 6;
  const z = 11.6 + rnd() * 1.4, sx = side * 9 - 1;
  const f = person({ kind: vk, x: sx, z, alpha: 1, speed: (vk ? SPEED[vk] * 0.6 : WALK) * (0.8 + rnd() * 0.4), ...dress() });
  go(f, [[-side * 10 - 1, z + (rnd() - 0.5) * 0.4]], vk ? 'pass' : 'out');
}
// A group of young people: they gather round the standing table, then go on together.
function spawnGroup(side: number) {
  const n = 3 + Math.floor(rnd() * 3), z = 6 + rnd() * 3, t = 25 + rnd() * 20;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.5;
    const f = person({ kind: 0, x: side * (EDGE + i * 0.9) - 1, z: z + (rnd() - 0.5) * 1.2, alpha: 1, speed: WALK * (0.9 + rnd() * 0.15), hangT: t + i * 0.4 + rnd() * 6, smokes: rnd() < 0.4, build: youthBuild(), standPose: [4, 3, 1, 2, 5, 4][Math.floor(rnd() * 6)], ...dress() });
    go(f, [[TABLE.x + Math.cos(a) * (0.9 + rnd() * 0.5), TABLE.z + 0.9 + Math.sin(a) * 0.6]], 'hang');
  }
}
// Someone with a dog: some only pass; some stop at the window and the dog waits.
function spawnDog(side: number) {
  const z = 5 + rnd() * 4;
  const f = person({ kind: 0, x: side * EDGE - 1, z, alpha: 1, speed: WALK * 0.85, ...dress() });
  person({ kind: 5, x: f.x - side * 0.9, z: z + 0.3, alpha: 1, state: 'dog', owner: f, face: -side });
  if (rnd() < 0.5 || !queueUp(f)) go(f, [[-side * EDGE - 1, z + (rnd() - 0.5) * 2]], 'out');
}
// Someone walks back to a bike left at the rack, and rides it away.
function collect(slot: RackSlot, side: number) {
  const b = slot.bike;
  if (!b) return;
  b.left = false;
  const f = person({ kind: 0, x: side * EDGE - 1, z: 5 + rnd() * 4, alpha: 1, ride: 1, slot, parked: b, ...dress() });
  go(f, [[b.x + 0.6, b.z + 1.2], [b.x + 0.6, b.z]], 'toRide');
}
// A shady deal by the side of the kiosk, played for laughs:
// a long coat and a hat glance left, right, left; a packet changes hands; both bolt.
let dealIn = 30 + rnd() * 30;
function spawnDeal() {
  const d = person({ kind: 10, x: -EDGE - 1, z: 4.5, alpha: 1, speed: WALK * 0.75, role: 'dealer', shiftT: 0.4 });
  go(d, [[-5.0, 3.4], [-3.05, 1.5]], 'dealWait');
  const b = person({ kind: 10, build: 6, x: EDGE + 2, z: 6.5, alpha: 1, speed: WALK * 1.1, role: 'buyer', partner: d });
  d.partner = b;
  b.delay = 4 + rnd() * 3;
}
// The village youth. One scene at a time, chosen at random:
// a brommer gang, a boombox at the table, a can kicked across, the rack as a bench,
// a trolley ride, a couple in the hall door.
let youthIn = 8 + rnd() * 8;
function spawnYouth() {
  if (people.some(o => o.youth && !o.gone)) return;
  const r = rnd();
  if (r < 0.24) return spawnGang();
  if (r < 0.42) return spawnBoombox();
  if (r < 0.58) return spawnCanKick();
  if (r < 0.74) return spawnRackSit();
  if (r < 0.88) return spawnTrolley();
  return spawnKiss();
}
// Brommers ride in together, park by the hall, hang about, then ride off.
// One will not start: the rider kicks and kicks, then pulls away on a wheelie.
function spawnGang() {
  const n = 3 + Math.floor(rnd() * 2), t = 30 + rnd() * 20, dud = Math.floor(rnd() * n);
  for (let i = 0; i < n; i++) {
    const sx = -4.4 - i * 1.4, sz = 6.4 + (i % 2) * 0.5;
    const f = person({ kind: 6, ride: 6, scale: 0.85, vmax: 6, speed: 6, x: -EDGE - 3 - i * 3, z: sz, youth: true, gang: true, hangT: t + rnd() * 4,
      build: youthBuild(), smokes: rnd() < 0.5, standPose: [4, 3, 1, 2][Math.floor(rnd() * 4)], dud: i === dud, wheelie: i === dud, pk: { x: sx, z: sz, park: 7 } });
    go(f, [[sx, sz]], 'park');
  }
}
// A boombox on the standing table; the group dances round it.
function spawnBoombox() {
  const t = 30 + rnd() * 15, side = rnd() < 0.5 ? -1 : 1;
  const box = person({ kind: 13, thing: 0, x: TABLE.x, y: 1.12, z: TABLE.z, alpha: 0, state: 'boom', youth: true, t: 1e9 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rnd() * 0.4;
    const f = person({ kind: 0, x: side * (EDGE + i) - 1, z: 6 + rnd() * 2, alpha: 1, youth: true, hangT: t, build: youthBuild(), standPose: i ? 10 : 4, box });
    go(f, [[TABLE.x + Math.cos(a) * 1.0, TABLE.z + 0.9 + Math.sin(a) * 0.6]], 'hang');
  }
}
// Someone kicks a can all the way across the square.
function spawnCanKick() {
  const side = rnd() < 0.5 ? -1 : 1, z = 6 + rnd() * 2;
  const f = person({ kind: 0, x: side * EDGE - 1, z, alpha: 1, youth: true, build: youthBuild(), walkPose: 12, speed: WALK * 0.7 });
  f.can = person({ kind: 13, thing: 1, x: f.x - side * 0.5, z: z + 0.1, alpha: 1, state: 'can', youth: true, kicker: f });
  go(f, [[-side * EDGE - 1, z + (rnd() - 0.5)]], 'out');
}
// Two sit on the bike rack, sharing a cone.
function spawnRackSit() {
  const t = 25 + rnd() * 15;
  [RACK[1], RACK[4]].forEach((r, i) => {
    const f = person({ kind: 0, x: -EDGE - 1 - i * 1.2, z: 5 + i, alpha: 1, youth: true, hangT: t, build: youthBuild(), standPose: 11, hold: i ? 1 : 0 });
    go(f, [[r.x + 0.26, r.z + 0.45], [r.x + 0.26, r.z - 0.08]], 'hang');
  });
}
// One runs, pushing a friend in a shopping trolley, both arms up.
function spawnTrolley() {
  const side = rnd() < 0.5 ? -1 : 1, z = 7 + rnd() * 1.5;
  const f = person({ kind: 0, x: side * EDGE - 1, z, alpha: 1, youth: true, build: youthBuild(), walkPose: 15, run: true, speed: WALK * 2.1 });
  f.trolley = person({ kind: 13, thing: 2, x: f.x - side * 0.8, z: z + 0.02, alpha: 1, state: 'trolley', youth: true, kicker: f });
  go(f, [[-side * (EDGE + 3) - 1, z + (rnd() - 0.5)]], 'out');
}
// A couple in the parish hall door, in each other's arms.
function spawnKiss() {
  const t = 30 + rnd() * 20;
  for (const [dx, face] of [[-0.25, 1], [0.25, -1]]) {
    const f = person({ kind: 0, x: HALL.x1 - 1.4 + dx, z: HALL.z + 0.7, alpha: 1, youth: true, state: 'loiter', t, face, standPose: 14, build: face > 0 ? 0 : 8 });
    f.couple = true;
  }
}
// The two in the shack: one minds the fryer, one serves.
const staff = [
  person({ kind: 3, x: -1.0, z: -0.3, y: S.floor, alpha: 1, speed: 1.6, state: 'work', build: 9 }),
  person({ kind: 3, x: 0.6, z: -0.3, y: S.floor, alpha: 1, speed: 1.6, state: 'work', build: 9 }),
];
let breakIn = 40;
// The staff work through orders on their own: one when someone waits, now and then besides.
let autoIn = 4;
function stepOrders(dt: number) {
  if ((autoIn -= dt) > 0 || orderRun) return;
  const waiting = QUEUE.some(q => q.who && q.who.state === 'wait');
  autoIn = waiting ? 6 + rnd() * 6 : 18 + rnd() * 20;
  act.order();
}
function stepPeople(dt: number) {
  stepOrders(dt);
  if (traffic) {
    spawnIn -= dt;
    // Arrivals bunch and thin out, never on a beat.
    if (spawnIn <= 0) { spawn(); spawnIn = (1.2 + rnd() * rnd() * 7) * (1 + wx.rain * 0.6); }
    // The regional bus comes by now and then, on time or nearly.
    if ((busIn -= dt) <= 0) { spawnBus(); busIn = 70 + rnd() * 60; }
    youthIn -= dt;
    if (youthIn <= 0) { spawnYouth(); youthIn = 18 + rnd() * 22; }
    dealIn -= dt;
    if (dealIn <= 0 && !people.some(o => o.kind === 10)) { spawnDeal(); dealIn = 45 + rnd() * 40; }
  }
  stepLine();
  // Staff targets: the fryer that boils, the first customer waiting.
  const hot = wells.filter(w => w.inOil).sort((a, b) => b.boil - a.boil)[0];
  const waiting = people.find(f => f.state === 'wait');
  if (staff[0].state === 'work') staff[0].tx = hot ? hot.x : -1.0 + 0.4 * Math.sin(simT * 0.2);
  if (staff[1].state === 'work') staff[1].tx = waiting ? Math.max(-1.9, Math.min(2.1, waiting.x)) : 0.6 + 0.8 * Math.sin(simT * 0.13 + 2);
  // At the boil the cook scoops; at a waiting customer the server hands over.
  staff[0].task = hot && Math.abs(staff[0].x - hot.x) < 0.3 ? 'fry' : '';
  staff[1].task = waiting && Math.abs(staff[1].x - waiting.x) < 0.3 ? 'serve' : '';
  // Now and then the server steps out for a smoke by the side wall.
  breakIn -= dt;
  if (breakIn <= 0 && staff[1].state === 'work' && !waiting) {
    staff[1].state = 'out';
    breakIn = 60 + rnd() * 40;
    lightUp(person({ x: S.x0 - 0.5, z: 1.7, alpha: 1, state: 'smoke', staffer: staff[1], face: 1, build: 9 }), 20 + rnd() * 20);
  }
  for (const f of people) {
    if (f.kind === 3) {
      if (f.state === 'out') { f.alpha = Math.max(0, f.alpha - dt * 3); continue; }
      f.alpha = Math.min(1, f.alpha + dt * 3);
      const dx = (f.tx ?? f.x) - f.x;
      const v = Math.sign(dx) * Math.min(Math.abs(dx) * 3, f.speed);
      f.x += v * dt;
      if (Math.abs(v) > 0.05) { f.face = Math.sign(v); f.ph += Math.abs(v) * dt * 6; }
      f.gait += ((Math.abs(v) > 0.05 ? 1 : 0) - f.gait) * Math.min(1, dt * 5);
      continue;
    }
    if (f.kind === 13) {
      // A can flies ahead at each kick and the kicker catches up; a trolley rolls ahead of its pusher.
      const o = f.kicker;
      if (f.state === 'boom') {
        const on = people.some(q => q.box === f && q.state === 'loiter');
        f.alpha = Math.max(0, Math.min(1, f.alpha + (on ? dt * 2 : -dt)));
        if (!on && f.alpha <= 0 && !people.some(q => q.box === f && !q.gone && q.state === 'hang')) f.gone = true;
        continue;
      }
      if (!o || o.gone) { f.gone = true; continue; }
      if (f.thing === 1) {
        const per = 2 * Math.PI / 3, since = ((simT * 3 + o.seed * 5) % (2 * Math.PI)) / 3;
        const lead = 0.35 + 1.3 * Math.max(0, 1 - since / per);
        f.x = o.x + o.face * lead; f.z = o.z + 0.12;
        f.ph += dt * 14 * Math.max(0, 1 - since / per);
      } else { f.x = o.x + o.face * 0.8; f.z = o.z + 0.02; f.face = o.face; }
      continue;
    }
    if (f.kind === 6) f.wh = f.wheelie && f.state === 'out' ? Math.min(1, (f.wh ?? 0) + dt * 1.2) : 0;
    if (f.kind === 5) {
      const o = f.owner;
      if (!o || o.gone) { f.gone = true; continue; }
      // The dog trots at heel, a little behind and on the near side.
      const tx = o.x - o.face * 0.75, tz = o.z + 0.35, dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
      const v = Math.min(d * 3, 4);
      if (d > 0.02) { f.x += dx / d * v * dt; f.z += dz / d * v * dt; }
      if (Math.abs(dx) > 0.05) f.face = Math.sign(dx);
      f.ph += v * dt * 9;
      f.gait += ((v > 0.2 ? 1 : 0) - f.gait) * Math.min(1, dt * 6);
      continue;
    }
    if (f.delay && f.delay > 0) { f.delay -= dt; if (f.delay <= 0) go(f, [[-1.6, 3.2], [-2.45, 1.6]], 'dealCome'); continue; }
    if (f.fleeHold && f.fleeHold > 0 && (f.fleeHold -= dt) <= 0) f.hold = 0;
    if (f.path.length) {
      const q = f.path[0], dx = q.x - f.x, dz = q.z - f.z, d = Math.hypot(dx, dz);
      // Vehicles pull away slowly and brake into their place.
      if (f.accel) f.speed = Math.min(f.vmax ?? SPEED[f.kind], f.speed + dt * f.accel);
      // Runners run: the stride opens into a run.
      if (f.run) f.gait = Math.min(2, f.gait + dt * 3);
      const brake = (f.state === 'park' || f.state === 'busStop') && f.kind !== 0 ? Math.max(0.12, Math.min(1, d / (f.kind === 11 ? 14 : 5))) : 1;
      const step = f.speed * brake * dt;
      if (Math.abs(dx) > 0.01) f.face = Math.sign(dx);
      f.ph += step * (f.kind === 1 ? 2.2 : f.kind === 6 || f.kind === 8 || f.kind === 11 ? 0 : 5.8);
      f.gait += (1 - f.gait) * Math.min(1, dt * 6);
      if (d <= step) { f.x = q.x; f.z = q.z; f.path.shift(); }
      else { f.x += dx / d * step; f.z += dz / d * step; }
      if (f.path.length) continue;
      arrive(f);
    } else {
      // Standing: the stride closes and the legs come together.
      f.gait -= f.gait * Math.min(1, dt * 5);
      f.t -= dt;
      if (f.kind === 4) {
        // Each smoker keeps a rhythm: a draw, the hand lowers, a pause, then the exhale.
        const k = f.smk ?? (lightUp(f), f.smk);
        if (!k) continue;
        k.clock += dt;
        const cyc = (k.clock / k.period + k.ph0) % 1, was = f.ember;
        // Stop-motion: the arm jumps between four held poses, six times a second.
        const tick = Math.floor(k.clock * 6);
        if (tick !== k.tick) { k.tick = tick; f.ember = cyc < k.draw ? Math.round(Math.min(1, Math.sin(cyc / k.draw * Math.PI) * 1.4) * 3) / 3 : 0; }
        if (was > 0.3 && f.ember <= 0.3) k.exhaleIn = 0.5 + rnd() * 0.9;
        if (k.exhaleIn > 0 && (k.exhaleIn -= dt) <= 0) {
          k.exhaleIn = -1;
          emit([f.x + 0.18 * f.face, 1.55, f.z], 4 + Math.floor(rnd() * 5), { speed: 0.1 + rnd() * 0.2, spread: 0.08, size: 0.05 + rnd() * 0.04, life: 2.5 + rnd() * 2, kind: 2 });
        }
      }
      // The deal: the dealer glances about; the buyer waits a moment before coming in.
      if (f.state === 'dealWait' && f.shiftT != null) {
        if ((f.shiftT -= dt) <= 0) { f.face = -f.face; f.shiftT = 0.25 + rnd() * 0.45; }
      }
      if (f.state === 'dealSwap' && f.swapT != null) {
        f.swapT -= dt;
        const d = f.role === 'dealer' ? f : f.partner;
        if (f.role === 'dealer') { if (rnd() < dt * 3) f.face = -f.face; f.hold = f.swapT > 1.0 ? 1 : 0; }
        else f.hold = f.swapT <= 1.0 ? 1 : 0;
        if (f.swapT <= 0) {
          const side = f.role === 'dealer' ? -1 : 1;
          f.speed = WALK * 1.7;
          go(f, [[f.x + side * 2, f.z + 2], [side * (EDGE + 2), f.z + 5]], 'dealFlee');
          if (f.role === 'buyer') f.fleeHold = 1.4;
        }
      }
      // Each kick puffs blue smoke out of the exhaust.
      if (f.state === 'kick' && f.parked && rnd() < dt * 2) { emit([f.parked.x - f.parked.face * 0.7, 0.35, f.parked.z], 2, { speed: 0.1, spread: 0.05, size: 0.07, life: 2.2, kind: 2 }); sfxCough(f.parked.x, f.parked.z); }
      if (f.state === 'party' || f.state === 'line' || f.state === 'dealWait' || f.state === 'dealSwap' || f.state === 'dealIdle') f.t = 1e9;
      if (f.t <= 0 && f.state !== 'parked' && f.state !== 'idle') {
        if (f.state === 'wait') served(f);
        else if (f.staffer) { f.staffer.state = 'work'; f.gone = true; }
        else if (f.state === 'kick') { f.started = true; f.state = 'toRide'; arrive(f); }
        else if (f.state === 'busWait') { f.speed = 0.5; f.accel = 2.5; f.vmax = 7.5; go(f, [[72, f.z]], 'pass'); }
        else if (f.gang && f.state === 'loiter' && f.parked) { f.kind = 0; f.smk = null; go(f, [[f.parked.x + 0.6, f.parked.z]], 'toRide'); }
        else if (f.state === 'eat' || f.state === 'smoke' || f.state === 'loiter') leave(f);
      }
    }
  }
  // Drop those who walked off the square.
  for (let i = people.length - 1; i >= 0; i--) if (people[i].gone) people.splice(i, 1);
  // Each figure keeps a short history, for the stepped pose and its smear.
  for (const f of people) {
    f.hist.push({ t: simT, x: f.x, z: f.z, ph: f.ph, face: f.face });
    while (f.hist.length > 2 && f.hist[1].t < simT - 0.8) f.hist.shift();
  }
}
function arrive(f: Person) {
  if (f.state === 'pass' || f.state === 'out') { f.gone = true; return; }
  if (f.state === 'park' && f.gang) {
    f.parked = person({ kind: 7, x: f.x, z: f.z, face: f.face, alpha: 1, state: 'parked', scale: 0.85 });
    f.kind = 0; f.speed = WALK;
    go(f, [[f.x + 0.7, f.z + 0.5]], 'hang');
    return;
  }
  if (f.state === 'park') {
    // The vehicle stays; its rider or driver walks up to the window.
    const pk = f.pk;
    if (!pk || !f.spot) return;
    f.parked = person({ kind: pk.park, x: f.x, z: f.z, face: f.face, alpha: 1, state: 'parked' });
    if (f.slot) f.slot.bike = f.parked;
    f.kind = 0; f.speed = WALK;
    f.z += f.ride === 8 ? 0.9 : 0.3;
    go(f, [[f.spot.x, f.spot.z + 1.0], [f.spot.x, f.spot.z]], 'order');
    return;
  }
  if (f.state === 'busStop') {
    // Doors open: one gets off now and then, then the bus pulls away.
    f.state = 'busWait'; f.t = 2.2 + rnd() * 1.3;
    if (rnd() < 0.6) { const w = person({ kind: 0, x: f.x + 4.5, z: SHELTER.z + 0.2, alpha: 1, speed: WALK * 0.8, ...dress() }); go(w, [[SHELTER.x + (rnd() < 0.5 ? -40 : 40), SHELTER.z - 0.2]], 'out'); }
    return;
  }
  if (f.state === 'order') { f.state = 'wait'; f.t = 4 + rnd() * 5; f.face = 1; f.standPose = [6, 3, 1, 2, 1, 6][Math.floor(rnd() * 6)]; return; }
  if (f.state === 'toLine') { f.state = 'line'; f.face = 1; f.standPose ??= [1, 2, 3, 1, 0][Math.floor(rnd() * 5)]; return; }
  if (f.state === 'dealWait') { f.state = 'dealWait'; return; }
  if (f.state === 'dealCome') {
    // The swap: face to face, the packet changes hands.
    const d = f.partner;
    if (!d) return;
    f.face = -1; d.face = 1;
    f.state = d.state = 'dealSwap';
    f.swapT = d.swapT = 2.2;
    return;
  }
  if (f.state === 'dealFlee') { f.gone = true; return; }
  if (f.state === 'hang' && f.hangT != null) { f.state = 'loiter'; f.t = f.hangT; f.face = f.gang ? -1 : (Math.sign(TABLE.x - f.x) || 1); if (f.smokes) lightUp(f); return; }
  if (f.state === 'toTable') { f.state = f.smokes ? 'smoke' : 'eat'; f.t = f.smokes ? 18 + rnd() * 25 : 10 + rnd() * 10; f.hold = f.smokes ? 0 : 1; if (f.smokes) lightUp(f); return; }
  if (f.state === 'toRide' && f.dud && !f.started && f.parked) {
    // It will not start: kick, kick, kick.
    f.state = 'kick'; f.t = 4 + rnd() * 3; f.standPose = 13; f.face = f.parked.face;
    return;
  }
  if (f.state === 'toRide' && f.parked && f.ride) {
    f.parked.gone = true;
    if (f.slot) f.slot.bike = null;
    f.kind = f.ride; f.x = f.parked.x; f.z = f.parked.z;
    f.speed = 0.5; f.accel = f.ride === 1 ? 6 : 3;
    if (f.gang) f.scale = 0.85;
    const side = f.ride === 8 ? f.parked.face : (rnd() < 0.5 ? -1 : 1);
    const lz = f.ride === 1 ? f.z + 3 : (side > 0 ? LANES[1] : LANES[0]);
    go(f, [[f.x + side * 3, lz], [side * (EDGE + 4) - 1, lz]], 'out');
  }
}
function served(f: Person) {
  f.hold = 1;
  if (f.spot) f.spot.who = null;
  // Some leave the bike at the rack and walk on to the café; the bikes add up.
  if (f.ride === 1 && f.parked && rnd() < 0.35) { f.parked.left = true; f.ride = 0; f.slot = null; }
  if (f.ride && f.parked) { go(f, [[f.x, f.z + 1], [f.parked.x + (f.ride === 8 ? 0 : 0.6), f.parked.z + (f.ride === 8 ? 0.9 : 0)]], 'toRide'); return; }
  const r = rnd();
  if (r < 0.45 && !people.some(o => o.state === 'toTable' || o.state === 'eat' || o.state === 'loiter' || (o.state === 'smoke' && !o.staffer))) {
    f.smokes = r < 0.2;
    go(f, [[f.x, f.z + 1.2], [TABLE.x - 0.45, TABLE.z]], 'toTable');
    return;
  }
  leave(f);
}
function leave(f: Person) {
  f.kind = 0;
  f.smk = null;
  const side = rnd() < 0.5 ? -1 : 1;
  go(f, [[f.x, f.z + 2.5], [side * EDGE - 1, f.z + 4 + rnd() * 4]], 'out');
}
// The first frame already has life: one at the window, one at the table.
{
  const f = person({ kind: 0, x: QUEUE[1].x, z: QUEUE[1].z, alpha: 1, state: 'wait', t: 5, spot: QUEUE[1], face: 1 });
  QUEUE[1].who = f;
  lightUp(person({ x: TABLE.x - 0.45, z: TABLE.z, alpha: 1, state: 'smoke', face: 1 }), 30);
  // Two stand outside the parish hall door for a smoke, all night.
  lightUp(person({ x: HALL.x1 - 2.6, z: HALL.z + 0.8, alpha: 1, state: 'party', face: 1 }), 1e9);
  person({ kind: 0, x: HALL.x1 - 0.2, z: HALL.z + 1.0, alpha: 1, state: 'party', t: 1e9, face: -1 });
  // Two bikes already stand at the rack, left from earlier.
  for (const i of [0, 3]) RACK[i].bike = person({ kind: 2, x: RACK[i].x, z: RACK[i].z, face: i ? -1 : 1, alpha: 1, state: 'parked', left: true });
}
// Height of each kind's top, for its shadow; half length of vehicles, for their lamps.
const TALL: Record<number, number> = { 2: 0.9, 5: 0.6, 6: 1.5, 7: 1.1, 8: 1.4, 9: 1.4, 10: 1.85, 11: 3.1, 13: 0.9 };
const SCALE: Record<number, number> = { 6: 1.1, 7: 1.1, 8: 2.4, 9: 2.4, 11: 6.2 };
const NOSE: Record<number, Vec2> = { 1: [0.5, 0.35], 6: [0.82, 1.6], 8: [2.1, 3.2], 11: [5.9, 3.6] };
// Where a figure was at time t, from its history, in between samples.
function sampleAt(f: Person, t: number) {
  const h = f.hist;
  if (!h.length || t >= h[h.length - 1].t) return { x: f.x, z: f.z, ph: f.ph, face: f.face };
  if (t <= h[0].t) return h[0];
  let i = h.length - 1;
  while (i > 0 && h[i - 1].t > t) i--;
  const a = h[i - 1], b = h[i], u = (t - a.t) / Math.max(1e-6, b.t - a.t);
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, ph: a.ph + (b.ph - a.ph) * u, face: u < 0.5 ? a.face : b.face };
}
function writePeople() {
  const P = fPos.array, Q = fPose.array, G = fGait.array, Z = fScale.array, V = fVar.array, SA = sAttr.array, SB = sAttr2.array;
  P.fill(0); SB.fill(0);
  const L = S.lamp, echoes = reduced() ? 1 : ECHO;
  const ts = Math.floor(simT * STEP) / STEP;
  // Far figures draw first, near ones last, so each covers what stands behind it.
  const cp = camera.position, far = (f: Person) => (f.x - cp.x) ** 2 + (f.z - cp.z) ** 2;
  people.slice(0, FIGS).sort((a, b) => far(b) - far(a)).forEach((f, i) => {
    const m0 = { ...sampleAt(f, ts) };
    // A puppet never lands quite where it should.
    const jh = Math.sin((ts * 97.1 + i * 13.7) * 12.9898) * 43758.5453;
    m0.x += ((jh % 1) - 0.5) * 0.02; m0.z += (((jh * 7.3) % 1) - 0.5) * 0.02;
    f.sx = m0.x; f.sz = m0.z;
    const kv = f.kind + (f.umb && f.kind === 0 && wetOut() ? 0.2 : 0);
    for (let k = 0; k < echoes; k++) {
      const e = k === 0 ? m0 : sampleAt(f, ts - k * SHUTTER / ECHO);
      // Echoes fade along the shutter; still figures leave no smear.
      const moved = k === 0 ? 1 : Math.min(1, Math.hypot(e.x - m0.x, e.z - m0.z) * 4);
      // The oldest echo draws first; the figure itself draws last, on top.
      const n = i * ECHO + (ECHO - 1 - k), j = n * 4;
      P.set([e.x, f.y, e.z, f.alpha * (k === 0 ? 1 : 0.5 * (1 - k / ECHO) ** 1.6 * moved)], j);
      Q.set([kv, e.ph, e.face, f.kind === 4 ? f.ember : f.kind === 6 ? (f.wh ?? 0) : f.kind === 13 ? f.thing as number : f.hold], j);
      G[n] = f.gait ?? 0;
      Z[n] = f.scale ?? SCALE[f.kind] ?? 1;
      V.set([f.build ?? 0, poseOf(f), f.seed ?? 0], n * 3);
    }
    // The shadow runs from the feet away from the lamp, as far as the top's.
    const m = f.kind === 3 ? 0 : apMaskJS(m0.x, 1.0, m0.z);
    if (m > 0.01) {
      const hy = TALL[f.kind] ?? 1.75, k = L[1] / (L[1] - hy);
      const gx = L[0] + k * (m0.x - L[0]), gz = L[2] + k * (m0.z - L[2]);
      SA.set([m0.x, m0.z, Math.atan2(gz - m0.z, gx - m0.x), Math.hypot(gx - m0.x, gz - m0.z)], i * 4);
      SB[i * 2] = 0.8 * m * f.alpha;
    }
  });
  // The bus lights the street round it.
  const bus = people.find(f => f.kind === 11 && f.sx != null);
  U.uBus.value.set(bus?.sx ?? 0, bus?.sz ?? 0, 5.4, bus ? 1.6 * bus.alpha : 0);
  // The two strongest lamps on the move light the square.
  const lamps = people.filter((f): f is Person & { sx: number; sz: number } => NOSE[f.kind] && f.sx != null).map(f => ({ x: f.sx + f.face * NOSE[f.kind][0], z: f.sz, dir: f.face, w: NOSE[f.kind][1] })).sort((a, b) => b.w - a.w);
  for (const [n, u] of [[0, U.uVeh0], [1, U.uVeh1]] as const) { const v = lamps[n]; u.value.set(v?.x ?? 0, v?.z ?? 0, v?.dir ?? 1, v?.w ?? 0); }
  fPos.needsUpdate = fPose.needsUpdate = fGait.needsUpdate = fScale.needsUpdate = fVar.needsUpdate = sAttr.needsUpdate = sAttr2.needsUpdate = true;
}

/* ---------- moths ---------- */
// Moths hold a light at a fixed angle, so they spiral round it instead of flying straight in.
// Each one loops its lamp, darts in now and then, and drifts to another light after a while.
const MOTHS = 5;
const MOTH_LIGHTS = [
  [-1.8, S.neonA[1], 1.45], [0.2, S.neonA[1], 1.45], [2.1, S.neonA[1], 1.45],
  [0.95, S.top + 1.4, 1.2], [S.lamp[0], S.strip[1] + 0.05, 1.5], [(A.x0 + A.x1) / 2, A.topL + 0.32, 1.2],
];
const moths = Array.from({ length: MOTHS }, (_, i) => ({ to: i % MOTH_LIGHTS.length, from: i % MOTH_LIGHTS.length, mix: 1, a: rnd() * 6.3, w: 3 + rnd() * 4, r0: 0.15 + rnd() * 0.3, ph: rnd() * 9, dart: 0, next: 4 + rnd() * 10, p: new THREE.Vector3(), flap: rnd() * 6 }));
const mothGeo = new THREE.InstancedBufferGeometry();
{
  const q = new THREE.PlaneGeometry(1, 1);
  mothGeo.index = q.index;
  mothGeo.setAttribute('position', q.getAttribute('position'));
}
const mothPos = new THREE.InstancedBufferAttribute(new Float32Array(MOTHS * 4), 4);
mothGeo.setAttribute('aM', mothPos);
mothGeo.instanceCount = MOTHS;
const mothMat = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: /* glsl */`
  ${LIGHT}
  attribute vec4 aM;
  varying vec2 vUv;
  varying float vFlap;
  varying vec3 vC;
  void main() {
    vUv = position.xy;
    vFlap = aM.w;
    // Moths are tiny: 7 cm across, drawn a little larger so they read.
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 w = aM.xyz + (right * position.x + up * position.y) * 0.07;
    // Lit by what they circle: the neon, the strip, the window.
    vec3 Ln = neonPt(aM.xyz) - aM.xyz;
    vec3 L = uLamp - aM.xyz;
    vC = uNeonCol * 0.25 / (dot(Ln, Ln) + 0.04) + uLampCol * apMask(aM.xyz) * uOut * 0.05 / (dot(L, L) + 0.3)
       + uStripCol * 0.3 / (dot(uStrip - aM.xyz, uStrip - aM.xyz) + 0.05) + vec3(0.02);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }`,
  fragmentShader: /* glsl */`
  varying vec2 vUv;
  varying float vFlap;
  varying vec3 vC;
  void main() {
    vec2 p = vUv;
    // Two wings that open and close; a thin body between them.
    float open = 0.25 + 0.75 * abs(sin(vFlap));
    vec2 l = vec2(abs(p.x), p.y);
    float wing = length((l - vec2(0.18 * open, 0.02)) / vec2(0.2 * open + 0.02, 0.14)) - 1.0;
    float body = length(p / vec2(0.04, 0.16)) - 1.0;
    float a = smoothstep(0.15, -0.15, min(wing, body));
    if (a < 0.01) discard;
    // Wing dust catches the light and sparkles a little.
    vec3 c = vC * (0.6 + 0.6 * smoothstep(0.0, -0.6, wing));
    gl_FragColor = vec4(c * a, a);
  }`,
});
const mothMesh = new THREE.Mesh(mothGeo, mothMat);
mothMesh.frustumCulled = false;
mothMesh.renderOrder = 5;
scene.add(mothMesh);
let mothsOn = true;
function stepMoths(dt: number) {
  if (!mothsOn) return;
  const calm = reduced();
  moths.forEach((m, i) => {
    m.ph += dt;
    m.flap += dt * (calm ? 6 : 38 + 6 * Math.sin(m.ph * 3));
    // Now and then a moth leaves for another light.
    if ((m.next -= dt) <= 0) { m.from = m.to; m.to = Math.floor(rnd() * MOTH_LIGHTS.length); m.mix = 0; m.next = 6 + rnd() * 12; }
    m.mix = Math.min(1, m.mix + dt * 0.6);
    // A sudden dart at the lamp, then out again.
    if (rnd() < dt * 0.25) m.dart = 1;
    m.dart = Math.max(0, m.dart - dt * 3);
    m.a += dt * m.w * (calm ? 0.3 : 1);
    const r = m.r0 * (0.6 + 0.4 * Math.sin(m.ph * 1.7 + i)) * (1 - 0.8 * m.dart);
    const a = MOTH_LIGHTS[m.from], b = MOTH_LIGHTS[m.to], u = m.mix * m.mix * (3 - 2 * m.mix);
    const cx = a[0] + (b[0] - a[0]) * u, cy = a[1] + (b[1] - a[1]) * u, cz = a[2] + (b[2] - a[2]) * u;
    // Erratic: the spiral wobbles in all three axes.
    m.p.set(cx + Math.cos(m.a) * r + 0.04 * Math.sin(m.ph * 11 + i),
            cy + Math.sin(m.a * 1.3) * r * 0.6 + 0.05 * Math.sin(m.ph * 7.3),
            cz + 0.15 + Math.sin(m.a) * r * 0.5);
    mothPos.array.set([m.p.x, m.p.y, m.p.z, m.flap], i * 4);
  });
  mothPos.needsUpdate = true;
}

/* ---------- the cone ---------- */
// A paper cone on the outside ledge: the fries go in, a dollop of sauce drops on top,
// and the customer at the window takes it.
const CONE_AT = new THREE.Vector3(0.35, 1.08, S.apZ + 0.15);
const coneG = new THREE.Group();
coneG.position.copy(CONE_AT);
coneG.visible = false;
shack.add(coneG);
const paperMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${LIGHT}
  varying vec3 vP, vN;
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
    // White paper with a red band, as on the old cones.
    float band = step(0.5, fract((vP.y - ${CONE_AT.y.toFixed(2)}) * 22.0));
    vec3 alb = mix(vec3(0.85, 0.83, 0.78), vec3(0.6, 0.06, 0.04), band * 0.6);
    gl_FragColor = vec4(shade(vP, n, v, alb, 0.0, 0.0) + alb * 0.06, 1.0);
  }`,
});
{
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 14, 1, true).rotateX(Math.PI), paperMat);
  cone.position.y = 0.12;
  coneG.add(cone);
}
const coneFries = new THREE.Group();
coneG.add(coneFries);
const fryStick = surface({ alb: linFit(0.78, 0.13, 78) });
for (let i = 0; i < 9; i++) {
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.12, 0.014), fryStick);
  st.position.set((rnd() - 0.5) * 0.09, 0.26 + rnd() * 0.04, (rnd() - 0.5) * 0.05);
  st.rotation.set((rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5);
  coneFries.add(st);
}
const dollopMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uSauce: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${LIGHT}
  uniform vec3 uSauce;
  varying vec3 vP, vN;
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
    vec3 c = shade(vP, n, v, uSauce, 0.0, 0.0) + uSauce * 0.05;
    // A wet highlight from the strip light above.
    vec3 h = normalize(normalize(uStrip - vP) + v);
    c += uStripCol * pow(max(dot(n, h), 0.0), 40.0) * 0.6;
    gl_FragColor = vec4(c, 1.0);
  }`,
});
const dollop = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), dollopMat);
coneG.add(dollop);
const coneState = { t: -1, taker: null };
function fillCone(sauce: string) {
  const sc = SAUCES.find(o => o.value === sauce) ?? SAUCES[0];
  dollopMat.uniforms.uSauce.value.set(...linFit(...sc.lch) as Vec3);
  coneG.visible = true;
  coneState.t = 0;
  coneState.taker = null;
}
function stepCone(dt: number) {
  if (coneState.t < 0) return;
  coneState.t += dt;
  const t = coneState.t;
  // The fries rise in, then the sauce drops and settles with a squash.
  coneFries.scale.y = Math.min(1, t / 0.5);
  coneFries.position.y = -0.1 * (1 - Math.min(1, t / 0.5));
  const td = Math.max(0, t - 0.7);
  const fall = Math.min(1, td / 0.25);
  dollop.visible = t > 0.7;
  dollop.position.y = 0.33 + 0.5 * (1 - fall) * (1 - fall);
  const squash = fall >= 1 ? 1 - 0.35 * Math.exp(-(td - 0.25) * 9) * Math.cos((td - 0.25) * 30) : 1;
  dollop.scale.set(1 / Math.sqrt(squash), squash * 0.75, 1 / Math.sqrt(squash));
  // Then it goes out: the first one waiting at the window takes it.
  if (t > 1.6) {
    const f = people.find(o => o.state === 'wait');
    if (f) { served(f); coneG.visible = false; coneState.t = -1; }
  }
}

/* ---------- K2: bloom ---------- */
// Lifted from Canal at dusk: bloom on a float target; only bright sources cross the threshold.
function makeBloom(strength: number, radius: number, threshold: number) {
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), strength, radius, threshold);
  const full = bloom.setSize.bind(bloom);
  // Full size on High, 0.7 on Standard, half on the ladder's rung 2.
  bloom.setSize = (w, h) => { const m = rung >= 2 ? 0.5 : quality() === 'high' ? 1 : 0.7; full(Math.max(1, w * m), Math.max(1, h * m)); };
  // A sigma of radius / 2.5 gives each blur layer a round falloff.
  for (const m of bloom.separableBlurMaterials) {
    // r187 types defines as unknown; UnrealBloomPass sets KERNEL_RADIUS to a number.
    const r = Number(m.defines.KERNEL_RADIUS), sg = r / 2.5;
    m.uniforms.gaussianCoefficients.value = Array.from({ length: r }, (_, i) => Math.exp(-0.5 * i * i / (sg * sg)));
  }
  // A wide knee: lights ease into the bloom, so glows feather and do not pop.
  (bloom.highPassUniforms as Record<string, THREE.IUniform>).smoothWidth.value = 0.8;
  return bloom;
}
/* ---------- end K2 ---------- */

/* ---------- K2: grade ---------- */
// Lifted from Canal at dusk: linear grade before tone mapping, vignette, fixed grain.
function makeGrade({ tint, vig, vigIn, grain }: GradeOptions) {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uTint: { value: new THREE.Vector3(...tint) },
      uVig: { value: vig },
      uVigIn: { value: vigIn },
      uGrain: { value: grain },
      uDV: { value: 1 },
      uFrame: { value: 0 },
      uFlick: { value: 0 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform vec3 uTint;
    uniform float uVig, uVigIn, uGrain, uDV, uFrame, uFlick;
    varying vec2 vUv;
    // An integer hash per pixel; float hashes draw faint stripes here.
    float h(vec2 p) {
      // The grain changes every frame, like film.
      uvec2 q = uvec2(p) + uvec2(uint(uFrame) * 7919u, uint(uFrame) * 104729u);
      uint n = (q.x * 1597334677u) ^ (q.y * 3812015801u);
      n *= 1597334677u; n ^= n >> 16; n *= 2246822519u; n ^= n >> 13;
      return float(n) / 4294967295.0;
    }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (uDV > 0.5) {
        // Tape colour: full-detail brightness, colour smeared sideways over a few pixels.
        vec2 dx = vec2(2.0 / uRes.x, 0.0);
        vec3 wide = (texture2D(tDiffuse, vUv - dx * 1.5).rgb + c + texture2D(tDiffuse, vUv + dx * 1.5).rgb) / 3.0;
        float y = dot(c, vec3(0.2126, 0.7152, 0.0722)), yw = dot(wide, vec3(0.2126, 0.7152, 0.0722));
        // Keep each pixel's brightness; take its colour from the smear. Never below zero.
        c = wide * (y / max(yw, 1e-4));
        // Red sits a pixel off from blue, as through a cheap lens.
        c.r = mix(c.r, texture2D(tDiffuse, vUv + dx * 0.6).r, 0.5);
        // Shadows lean cool green, blacks lift a little.
        c = c * mix(vec3(0.95, 1.03, 1.0), vec3(1.0), smoothstep(0.0, 0.15, y)) + vec3(0.0015, 0.002, 0.002);
      }
      c += uTint;
      // Split tone: cool teal in the shadows, warm in the lights.
      float yl = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= mix(vec3(0.9, 1.0, 1.08), vec3(1.06, 1.0, 0.92), smoothstep(0.02, 0.5, yl));
      vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
      c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
      // Stop-motion: the exposure flickers a little from step to step.
      c *= 1.0 + uFlick;
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= 1.0 + (h(gl_FragCoord.xy) - 0.5) * uGrain * (0.6 + 0.4 * smoothstep(0.0, 0.3, lum)) * 2.0;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
  });
}
/* ---------- end K2 ---------- */

/* ---------- tilt-shift ---------- */
// A sharp band on the shack; the blur grows above and below it.
// Two passes, across then down, nine taps each.
const tiltPass = (d: Vec2): TiltPass => {
  const p: TiltPass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uStep: { value: new THREE.Vector2() },
      uFocus: { value: 0.4 }, uBand: { value: 0.1 }, uRamp: { value: 0.4 }, uMax: { value: 8 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uStep;
    uniform float uFocus, uBand, uRamp, uMax;
    varying vec2 vUv;
    void main() {
      float r = uMax * smoothstep(uBand, uBand + uRamp, abs(vUv.y - uFocus));
      vec3 acc = vec3(0.0);
      float w = 0.0;
      for (int i = -4; i <= 4; i++) {
        float f = float(i), k = exp(-f * f / 8.0);
        acc += texture2D(tDiffuse, vUv + uStep * f * r * 0.25).rgb * k;
        w += k;
      }
      gl_FragColor = vec4(acc / w, 1.0);
    }`,
  });
  p.dir = d;
  return p;
};

/* ---------- post chain ---------- */
const POST: GradeOptions = { bloom: [0.36, 0.75, 0.88], tint: [0.0004, 0.0005, 0.0009], vig: 0.55, vigIn: 0.4, grain: 0.07 };
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
// Depth for the rim light: near edges against far ground or sky.
rt.depthTexture = new THREE.DepthTexture(1, 1);
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
// A guard before the bloom: a stray bright or broken pixel must not flash the frame.
// The same pass draws a soft toon rim where a near object meets the far night behind it.
const guard = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2(1, 1) }, uRim: { value: 0.035 } },
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  uniform sampler2D tDiffuse, tDepth;
  uniform vec2 uPx;
  uniform float uRim;
  varying vec2 vUv;
  float lin(vec2 uv) { float z = texture2D(tDepth, uv).r * 2.0 - 1.0; return 240.0 / (1200.1 - z * 1199.9); }
  void main() {
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
    float z = lin(vUv);
    if (z < 30.0) {
      // Look a few pixels up and to the sides: a much farther depth there marks a silhouette.
      float e = 0.0;
      for (int i = 0; i < 6; i++) {
        float a = 0.6 + float(i) * 0.38;
        vec2 o = vec2(cos(a) * 1.6, sin(a)) * uPx * 2.5;
        e = max(e, smoothstep(1.25, 2.2, lin(vUv + o) / z));
      }
      // Flat, faint, warm: a toon edge, not a glow.
      c += vec3(1.0, 0.86, 0.72) * uRim * step(0.5, e) * smoothstep(30.0, 10.0, z);
    }
    gl_FragColor = vec4(min(c, vec3(6.0)), 1.0);
  }`,
});
composer.addPass(guard);

composer.addPass(makeBloom(...POST.bloom));
const tilts = [tiltPass([1, 0]), tiltPass([0, 1])];
for (const p of tilts) composer.addPass(p);
const grade = makeGrade(POST);
composer.addPass(grade);
composer.addPass(new OutputPass());
let tiltK = 0.4;

/* ---------- camera and size ---------- */
let size = { w: 1, h: 1, dpr: 1 };
// Look offsets from a drag; they ease toward the target.
const look = { yaw: 0, pitch: 0, ty: 0, tp: 0 };
// Zoom: 1 is the full wide lens; scroll and pinch narrow it to 0.68.
let zoom = 1, zoomT = 1, camcorder = true;
const focusPt = new THREE.Vector3(0.6, 1.6, 0.8);
// The point that sits on the golden section: the service window.
const GOLD_AT = new THREE.Vector3(0.3, 1.4, 1.2);
function frame() {
  const portrait = size.w < size.h * 0.9;
  camera.aspect = size.w / size.h;
  // A low, wide lens on the cobbles; the shack sits right of centre.
  // Phones step in, centre the shack, and keep sky above for the plume.
  // A still, wide frame on thirds: the horizon on the lower third, the frituur
  // on the right-hand third, the church on the left, two thirds of night sky.
  // A phone holds the shack near mid-height, with cobbles below for reflections.
  const T = portrait ? new THREE.Vector3(1.5, 2.5, 0) : new THREE.Vector3(-2.75, 3.7, 0);
  const P = portrait ? new THREE.Vector3(1.2, 0.95, 16) : new THREE.Vector3(-0.6, 1.05, 16.5);
  // A wide lens; scroll or pinch zooms in a little; the zoom ring breathes slowly.
  const hh = camcorder && !reduced() ? 1 : 0;
  const n = (a: number, b: number, c: number, o: number) => Math.sin(simT * a + o) * 0.6 + Math.sin(simT * b + o * 2.1) * 0.3 + Math.sin(simT * c + o * 3.7) * 0.1;
  camera.fov = (portrait ? 68 : 53) * zoom + hh * n(0.19, 0.31, 0.47, 0.5) * 0.35;
  // Handheld: the lens drifts and sways by a few centimetres.
  T.x += hh * n(0.43, 1.13, 2.3, 2.0) * 0.035;
  T.y += hh * n(0.61, 1.57, 3.1, 2.7) * 0.025;
  P.x += hh * n(0.71, 1.37, 2.9, 0.3) * 0.02;
  P.y += hh * n(0.53, 1.91, 3.7, 1.1) * 0.015;
  // A drag swings the lens round the shack a little.
  const off = P.clone().sub(T);
  off.applyAxisAngle(new THREE.Vector3(0, 1, 0), look.yaw);
  camera.position.copy(T).add(off);
  camera.position.y = Math.max(0.35, P.y + look.pitch * 6);
  camera.lookAt(T);
  camera.rotateZ(hh * n(0.37, 0.83, 1.9, 4.2) * 0.004);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // Wide frames slide sideways: the frituur stands on the golden section, 0.618 across.
  if (!portrait) {
    const a = GOLD_AT.clone().applyMatrix4(camera.matrixWorldInverse);
    const half = -a.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    camera.translateX(a.x - (0.618 * 2 - 1) * half);
    camera.updateMatrixWorld();
  }
  // The sharp band sits on the shack.
  const f = focusPt.clone().project(camera);
  for (const p of tilts) {
    p.uniforms.uFocus.value = f.y * 0.5 + 0.5;
    p.uniforms.uBand.value = portrait ? 0.09 : 0.08;
    p.uniforms.uRamp.value = portrait ? 0.35 : 0.3;
    p.uniforms.uMax.value = 18 * size.dpr * tiltK;
  }
  // Droplet size in pixels per metre at unit depth.
  puffCap = portrait ? 260 : PUFFS;
  dropMat.uniforms.uPx.value = size.h * size.dpr * camera.projectionMatrix.elements[5] / 2;
  rainMat.uniforms.uPx.value = dropMat.uniforms.uPx.value;
}
function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  // Rung 1 of the ladder drops the pixel ratio.
  size = { w, h, dpr: pixelRatio(w, h, { maxDpr: 2, budget: 1.8e6, low: rung >= 1 }) };
  renderer.setPixelRatio(size.dpr);
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  const W = w * size.dpr, H = h * size.dpr;
  grade.uniforms.uRes.value.set(W, H);
  tilts[0].uniforms.uStep.value.set(1 / W, 0);
  tilts[1].uniforms.uStep.value.set(0, 1 / H);
  guard.uniforms.uPx.value.set(1 / W, 1 / H);
  guard.uniforms.tDepth.value = rt.depthTexture;
  frame();
  draw();
}
let visible = !document.hidden;
let frameN = 0;
function draw() {
  if (!visible) return;
  // A new grain each frame; a new exposure each step.
  grade.uniforms.uFrame.value = ++frameN % 100000;
  const st = Math.floor(simT * STEP);
  grade.uniforms.uFlick.value = camcorder ? (Math.sin(st * 12.9898) * 43758.5453 % 1) * 0.01 : 0;
  writeSteam();
  writePeople();
  composer.render();
}

/* Frame loop: full rate while something moves, then sleep. */
// QA can shorten the sleep with ?sleep=<ms>.
const SLEEP = +(QS.get('sleep') as string) || 60000;
let clockAt = 0, raf = 0, lastT = 0, lastDraw = 0, lastInput = performance.now(), simT = 0, flare = 0, lastShake = 0, pace = reduced() ? 0 : 1;
const busy = () => (coneState.t >= 0 && coneState.t < 2) || Math.abs(zoomT - zoom) > 1e-4 || !!press || Math.abs(look.ty - look.yaw) + Math.abs(look.tp - look.pitch) > 1e-4 || U.uFlare.value > 0.003 || fryerBusy() || fryPuffs > 0;
function tick(now: number) {
  raf = 0;
  if (!visible || document.hidden) { lastT = 0; return; }
  const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0;
  lastT = now;
  const lively = busy();
  // Ambient drift eases out over 2 s once idle, and stays off in reduced motion.
  const awake = !reduced() && now - lastInput < SLEEP;
  pace = awake ? Math.min(1, pace + dt / 2) : Math.max(0, pace - dt / 2);
  const run = lively ? 1 : pace;
  try {
    simT += dt * run;
    U.uTime.value = simT;
    stepSteam(dt * run * (reduced() ? 0.5 : 1), pace);
    stepPeople(dt * run);
    stepWins(dt * run);
    stepParty(simT);
    stepFrySign(simT, dt);
    stepMoths(dt * run);
    stepCone(dt * run);
    soundTick(dt * run);
    stepSitters(dt * run);
    stepWeather(dt * run);
    // A fixed drift: a changing one would jump every drop sideways.
    rainMat.uniforms.uDrift.value = 0.35;
    if (now - clockAt > 10000) { clockAt = now; setClock(); }
    // A hold on the shack keeps the basket shaking.
    if (press?.hold && now - lastShake > 700) act.shake();
    stepFryer(dt);
    flare *= Math.exp(-dt / 0.35);
    U.uFlare.value = Math.max(flare, poseFryer(simT));
    setLight();
    const k = 1 - Math.exp(-dt * (reduced() ? 6 : 10));
    look.yaw += (look.ty - look.yaw) * k;
    zoom += (zoomT - zoom) * k;
    look.pitch += (look.tp - look.pitch) * k;
    // Tom, 2026-11-09: the square plays at film rate, 24 fps; the smear carries the motion.
    if (now - lastDraw >= 1000 / 24 - 2) {
      frame();
      draw();
      watch(now, lively);
      lastDraw = now;
    }
  } finally {
    if (visible && (lively || pace > 0)) raf = requestAnimationFrame(tick);
    // Once all is still, the sound context sleeps too.
    else { lastT = 0; kit.rest(() => !raf && !sndPending()); }
  }
}
function wake() {
  lastInput = performance.now();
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
  // Frames come every 42 ms at 24 fps; slower than 20 fps is slow.
  if (watchSum / watchN > 1000 / 20 && rung < 2) { rung++; resize(); }
  watchFrom = now - 4000; watchN = watchSum = 0;
}
whenVisible(stage, vis => {
  visible = vis;
  if (!vis) sndHush();
  if (!vis) { cancelAnimationFrame(raf); raf = 0; lastT = 0; return; }
  draw();
  wake();
});
new ResizeObserver(() => resize()).observe(stage);
onQuality(() => resize());
onReducedChange(() => wake());

/* Pointer: a press turns into a drag after 8 px, or a hold after 260 ms. */
let press: Press | null = null;
const clampZoom = (z: number) => Math.max(0.68, Math.min(1, z));
stage.addEventListener('wheel', e => {
  e.preventDefault();
  zoomT = clampZoom(zoomT * Math.exp(e.deltaY * 0.0012));
  wake();
}, { passive: false });
// Two fingers pinch the zoom.
const touches = new Map<number, Vec2>();
let pinch: { d0: number; z0: number } | null = null;
stage.addEventListener('pointerdown', e => {
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) {
    const [a, b] = [...touches.values()];
    pinch = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]), z0: zoomT };
    if (press) { clearTimeout(press.timer); press.drag = true; }
  }
});
stage.addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && touches.size === 2) {
    const [a, b] = [...touches.values()];
    zoomT = clampZoom(pinch.z0 * pinch.d0 / Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])));
    wake();
  }
});
const unTouch = (e: PointerEvent) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; };
stage.addEventListener('pointerup', unTouch);
stage.addEventListener('pointercancel', unTouch);
// The shack's screen box, for taps and holds.
const SHACK_BOX = [[S.x0 - 0.1, 0, S.z0], [A.x1 + 0.1, 3.5, 1.5]];
function onShack(cx: number, cy: number) {
  const r = stage.getBoundingClientRect();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const v = new THREE.Vector3();
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) {
    v.set(SHACK_BOX[x][0], SHACK_BOX[y][1], SHACK_BOX[z][2]).project(camera);
    const px = (v.x * 0.5 + 0.5) * r.width, py = (0.5 - v.y * 0.5) * r.height;
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  const px = cx - r.left, py = cy - r.top;
  return px > x0 - 12 && px < x1 + 12 && py > y0 - 12 && py < y1 + 12;
}
stage.addEventListener('pointerdown', e => {
  if (e.button > 0 || touches.size > 1) return;
  stage.setPointerCapture(e.pointerId);
  const hit = onShack(e.clientX, e.clientY);
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), drag: false, hold: false, hit, yaw: look.ty, pitch: look.tp };
  // A hold on the shack shakes the basket.
  wake();
});
stage.addEventListener('pointermove', e => {
  if (!press || e.pointerId !== press.id) return;
  if (!press.drag && !press.hold && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) { press.drag = true; stage.classList.add('held'); }
  if (!press.drag || pinch) return;
  // Drag swings the lens round the shack, a little each way.
  if (reduced()) return;
  const s = 1.2 / Math.max(size.w, size.h);
  // A small swing only: the set is built for this frame.
  look.ty = Math.max(-0.1, Math.min(0.1, press.yaw - (e.clientX - press.x) * s * 0.4));
  look.tp = Math.max(-0.03, Math.min(0.05, press.pitch + (e.clientY - press.y) * s * 0.2));
  wake();
});
const end = (e: PointerEvent) => {
  if (!press || e.pointerId !== press.id) return;
  clearTimeout(press.timer);
  press = null;
  stage.classList.remove('held');
  wake();
};
stage.addEventListener('pointerup', e => {
  end(e);
});
stage.addEventListener('pointercancel', end);
stage.addEventListener('lostpointercapture', end);

/* ---------- sound ---------- */
// Sound is muted by default and starts on a gesture.
// The kit sleeps when the toy settles.
// Beds: neon hum, fryer, road, rain, wind and the party.
// Each vehicle carries its own engine voice.
const kit = audioKit({ keys: new Set([' ']) });
let SND: SoundGraph | null = null;
const sndVoices = new Set<AudioScheduledSourceNode>();
let sndPend = 0;
const jit = (x: number, k: number) => x * (1 + (Math.random() - 0.5) * 2 * k);
const sndPending = () => (kit.ac ? kit.ac.currentTime < sndPend : false);
function sndTrack(node: AudioScheduledSourceNode, end: number) { sndVoices.add(node); sndPend = Math.max(sndPend, end); node.onended = () => sndVoices.delete(node); }
function impulse(ac: AudioContext, sec: number, decay: number) {
  const n = Math.round(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}
function noiseLoop(ac: AudioContext, rate: number) {
  const n = ac.createBufferSource();
  n.buffer = kit.noise; n.loop = true; n.playbackRate.value = rate;
  n.start(0, Math.random());
  return n;
}
const sndProj = new THREE.Vector3();
// A voice's pan from its place on screen.
function panAt(x: number, y: number, z: number) {
  sndProj.set(x, y, z).project(camera);
  return Math.max(-0.95, Math.min(0.95, sndProj.x * 0.85));
}
function graph() {
  const ac = kit.live();
  if (!ac || !kit.out) return null;
  if (SND?.ac === ac) return SND;
  const bus = ac.createGain();
  bus.connect(kit.out);
  // A short village-square reverb: walls close by, open sky above.
  const verb = ac.createConvolver();
  verb.buffer = impulse(ac, 2.2, 3);
  const verbG = ac.createGain(); verbG.gain.value = 0.35;
  verb.connect(verbG).connect(bus);
  const bed = (rate: number, type: BiquadFilterType, f: number, q: number, pan = 0) => {
    const g = ac.createGain(); g.gain.value = 0;
    const flt = ac.createBiquadFilter(); flt.type = type; flt.frequency.value = f; flt.Q.value = q;
    const pn = ac.createStereoPanner(); pn.pan.value = pan;
    noiseLoop(ac, rate).connect(flt).connect(g).connect(pn).connect(bus);
    return { g, flt };
  };
  // Mains at 50 Hz makes the transformer hum at 100 Hz.
  const humG = ac.createGain(); humG.gain.value = 0;
  const humF = ac.createBiquadFilter(); humF.type = 'lowpass'; humF.frequency.value = 700;
  const humP = ac.createStereoPanner(); humP.pan.value = panAt(0, 2.7, 1.3);
  for (const [f, a] of [[100, 1], [300, 0.35], [500, 0.15]]) {
    const o = ac.createOscillator(), og = ac.createGain();
    o.type = 'sine'; o.frequency.value = f; og.gain.value = a;
    o.connect(og).connect(humF); o.start();
  }
  humF.connect(humG).connect(humP).connect(bus);
  const fry = bed(1, 'bandpass', 3800, 0.7, panAt(-1, 1.2, 0.3));
  const road = bed(0.25, 'lowpass', 140, 0.7);
  const rainB = bed(1, 'bandpass', 4200, 0.35);
  const windB = bed(0.3, 'lowpass', 260, 0.8);
  // The party, muffled by the hall wall: a murmur of voices.
  const crowd = bed(0.6, 'bandpass', 520, 1.2, panAt(HALL.x1 - 5, 2, HALL.z));
  SND = { ac, bus, verb, humG, fry, road, rainB, windB, crowd, nextBeat: ac.currentTime + 0.1, engines: new Map<Person, Engine>(), crackAcc: 0 };
  return SND;
}
// A distant kick drum from the parish hall, low-passed by the brick.
function partyKick(g: SoundGraph, t: number) {
  const ac = g.ac, o = ac.createOscillator(), e = ac.createGain(), lp = ac.createBiquadFilter(), pn = ac.createStereoPanner();
  o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.09, t + 0.005); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  lp.type = 'lowpass'; lp.frequency.value = 180;
  pn.pan.value = panAt(HALL.x0 + 7, 2, HALL.z);
  o.connect(lp).connect(e).connect(pn).connect(g.bus);
  o.start(t); o.stop(t + 0.32);
  sndTrack(o, t + 0.32);
}
// One fat bubble bursting in the oil: a tick through a narrow band.
function crackle(g: SoundGraph, t: number, x: number, level: number) {
  const ac = g.ac, n = ac.createBufferSource(), bp = ac.createBiquadFilter(), e = ac.createGain(), pn = ac.createStereoPanner();
  n.buffer = kit.noise; n.playbackRate.value = jit(1, 0.3);
  bp.type = 'bandpass'; bp.frequency.value = jit(2600, 0.5); bp.Q.value = 2.5;
  e.gain.setValueAtTime(jit(0.12, 0.6) * level, t); e.gain.exponentialRampToValueAtTime(0.0001, t + jit(0.02, 0.5));
  pn.pan.value = panAt(x, 1.2, WELL_Z);
  n.connect(bp).connect(e).connect(pn).connect(g.bus);
  n.start(t, Math.random() * 0.8); n.stop(t + 0.05);
  sndTrack(n, t + 0.05);
}
// A rain drop on the cobbles.
function drip(g: SoundGraph, t: number) {
  const ac = g.ac, o = ac.createOscillator(), e = ac.createGain(), pn = ac.createStereoPanner();
  const f = 1500 * Math.pow(2.4, Math.random());
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.04);
  e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(jit(0.012, 0.5), t + 0.002); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  pn.pan.value = (Math.random() - 0.5) * 1.6;
  o.connect(e).connect(pn).connect(g.bus);
  o.start(t); o.stop(t + 0.06);
  sndTrack(o, t + 0.06);
}
// A car hums low, a motorbike growls, a brommer buzzes.
function engineFor(g: SoundGraph, f: Person): Engine {
  const ac = g.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), lp = ac.createBiquadFilter(), e = ac.createGain(), pn = ac.createStereoPanner();
  const tyre = ac.createBufferSource(), tf = ac.createBiquadFilter(), tg = ac.createGain();
  const car = f.kind === 8 || f.kind === 11, bike = f.kind === 1;
  o.type = 'sawtooth'; o2.type = 'square';
  const base = f.kind === 11 ? 31 : car ? 42 : f.scale ? 118 : 70;
  o.frequency.value = base; o2.frequency.value = base * 1.5;
  lp.type = 'lowpass'; lp.frequency.value = car ? 260 : 900;
  e.gain.value = 0;
  const o2g = ac.createGain(); o2g.gain.value = bike ? 0 : 0.25;
  tyre.buffer = kit.noise; tyre.loop = true; tf.type = 'bandpass'; tf.frequency.value = bike ? 1800 : 900; tf.Q.value = 0.6; tg.gain.value = bike ? 0.5 : 0.35;
  o.connect(lp); o2.connect(o2g).connect(lp);
  tyre.connect(tf).connect(tg).connect(e);
  if (!bike) lp.connect(e);
  e.connect(pn).connect(g.bus);
  o.start(); o2.start(); tyre.start(0, Math.random());
  return { o, o2, e, pn, tyre, base, px: f.x, bike };
}
function soundTick(dt: number) {
  const g = graph();
  if (!g) return;
  const ac = g.ac, t = ac.currentTime;
  // Hum: steady, with a buzz when the wall sign sputters.
  g.humG.gain.setTargetAtTime(sputter > 0 ? 0.03 : 0.012, t, 0.02);
  // The fryer: simmer always, a roar of sizzle with the boil.
  const boil = wells.reduce((a, w) => a + Math.max(0, w.boil - SIMMER), 0);
  g.fry.g.gain.setTargetAtTime(0.012 + 0.16 * Math.min(1.4, boil), t, 0.08);
  g.fry.flt.frequency.setTargetAtTime(3000 + 2200 * Math.min(1, boil), t, 0.1);
  g.crackAcc += dt * (4 + 60 * Math.min(1.5, boil));
  while (g.crackAcc >= 1) { g.crackAcc -= 1; const w = wells[Math.floor(Math.random() * 2)]; crackle(g, t + Math.random() * dt, w.x, 0.4 + boil); }
  g.road.g.gain.setTargetAtTime(0.03, t, 1);
  g.rainB.g.gain.setTargetAtTime(0.14 * wx.rain, t, 0.5);
  g.windB.g.gain.setTargetAtTime(0.02 + 0.07 * wind * gust, t, 0.5);
  g.crowd.g.gain.setTargetAtTime(0.012, t, 1);
  for (let n = wx.rain * 30 * dt; n > 0; n--) if (Math.random() < n) drip(g, t + Math.random() * dt);
  // The party's beat, scheduled a little ahead on the audio clock.
  while (g.nextBeat < t + 0.2) { if (g.nextBeat > t) partyKick(g, g.nextBeat); g.nextBeat += 1 / HALL.beat; }
  // Each engine follows its vehicle: level, pan, pitch and Doppler.
  const live = new Set<Person>();
  for (const f of people) {
    if (!(f.kind === 8 || f.kind === 11 || f.kind === 6 || (f.kind === 1 && f.speed > 3))) continue;
    live.add(f);
    let v = g.engines.get(f);
    if (!v) { v = engineFor(g, f); g.engines.set(f, v); }
    const d = Math.hypot(f.x - camera.position.x, f.z - camera.position.z);
    const vx = dt > 0 ? (f.x - v.px) / dt : 0;
    v.px = f.x;
    // Approaching sounds higher, leaving lower: 343 m/s.
    const toward = -vx * Math.sign(f.x - camera.position.x || 1);
    const dop = 343 / Math.max(200, 343 - toward);
    const rev = 0.7 + 0.5 * Math.min(1, f.speed / (SPEED[f.kind] || 8));
    v.o.frequency.setTargetAtTime(v.base * rev * dop, t, 0.05);
    v.o2.frequency.setTargetAtTime(v.base * 1.5 * rev * dop, t, 0.05);
    v.e.gain.setTargetAtTime((v.bike ? 0.05 : 0.14) / (1 + d * 0.12), t, 0.05);
    v.pn.pan.setTargetAtTime(panAt(f.x, 0.8, f.z), t, 0.05);
  }
  for (const [f, v] of g.engines) {
    if (live.has(f)) continue;
    v.e.gain.setTargetAtTime(0, t, 0.1);
    v.o.stop(t + 0.5); v.o2.stop(t + 0.5); v.tyre.stop(t + 0.5);
    g.engines.delete(f);
  }
}
// A drop: wet fries hit the oil with a crash of sizzle.
function sfxDrop(x: number) {
  const g = graph();
  if (!g) return;
  const ac = g.ac, t = ac.currentTime + 0.005, n = ac.createBufferSource(), hp = ac.createBiquadFilter(), e = ac.createGain(), pn = ac.createStereoPanner();
  n.buffer = kit.noise; hp.type = 'highpass'; hp.frequency.value = jit(1800, 0.2);
  e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.5, t + 0.02); e.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
  pn.pan.value = panAt(x, 1.2, WELL_Z);
  n.connect(hp).connect(e).connect(pn).connect(g.bus);
  e.connect(g.verb);
  n.start(t, Math.random() * 0.5); n.stop(t + 1.2);
  sndTrack(n, t + 1.2);
}
// The wire basket rattles against the rim, never twice the same.
function sfxShake(x: number) {
  const g = graph();
  if (!g) return;
  const ac = g.ac;
  for (let i = 0; i < 9; i++) {
    const t = ac.currentTime + 0.01 + i * jit(0.07, 0.35), o = ac.createOscillator(), e = ac.createGain(), pn = ac.createStereoPanner();
    o.type = 'triangle'; o.frequency.value = jit(2300, 0.25);
    e.gain.setValueAtTime(jit(0.05, 0.5), t); e.gain.exponentialRampToValueAtTime(0.0001, t + jit(0.06, 0.4));
    pn.pan.value = panAt(x, 1.3, WELL_Z);
    o.connect(e).connect(pn).connect(g.bus);
    o.start(t); o.stop(t + 0.08);
    sndTrack(o, t + 0.08);
    crackle(g, t, x, 1.2);
  }
}
// The cone: a paper rustle, then the soft slap of sauce.
function sfxCone() {
  const g = graph();
  if (!g) return;
  const ac = g.ac, t = ac.currentTime + 0.01;
  const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), e = ac.createGain(), pn = ac.createStereoPanner();
  n.buffer = kit.noise; bp.type = 'bandpass'; bp.frequency.value = 1600; bp.Q.value = 0.8;
  e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.06, t + 0.05); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  pn.pan.value = panAt(CONE_AT.x, CONE_AT.y, CONE_AT.z);
  n.connect(bp).connect(e).connect(pn).connect(g.bus);
  n.start(t, Math.random()); n.stop(t + 0.45);
  sndTrack(n, t + 0.45);
  const o = ac.createOscillator(), oe = ac.createGain(), ts = t + 0.75;
  o.frequency.setValueAtTime(180, ts); o.frequency.exponentialRampToValueAtTime(70, ts + 0.08);
  oe.gain.setValueAtTime(0.0001, ts); oe.gain.exponentialRampToValueAtTime(0.08, ts + 0.005); oe.gain.exponentialRampToValueAtTime(0.0001, ts + 0.12);
  o.connect(oe).connect(pn);
  o.start(ts); o.stop(ts + 0.14);
  sndTrack(o, ts + 0.14);
}
// Each kick of the dud moped gives one engine cough.
function sfxCough(x: number, z: number) {
  const g = graph();
  if (!g) return;
  const ac = g.ac, t = ac.currentTime + 0.01, o = ac.createOscillator(), e = ac.createGain(), lp = ac.createBiquadFilter(), pn = ac.createStereoPanner();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(jit(90, 0.2), t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
  lp.type = 'lowpass'; lp.frequency.value = 500;
  e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.07, t + 0.02); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  pn.pan.value = panAt(x, 0.5, z);
  o.connect(lp).connect(e).connect(pn).connect(g.bus);
  o.start(t); o.stop(t + 0.32);
  sndTrack(o, t + 0.32);
}
// A hidden stage cuts every engine and scheduled sound.
function sndHush() {
  for (const n of sndVoices) { try { n.stop(); } catch (err) { /* already stopped */ } }
  sndVoices.clear();
  if (SND) { for (const [, v] of SND.engines) { try { v.o.stop(); v.o2.stop(); v.tyre.stop(); } catch (err) { /* stopped */ } } SND.engines.clear(); }
  kit.rest();
}

/* ---------- bar ---------- */
// Order is free while a basket is empty and no order runs.
function syncActions() {
  // The diorama has no order button; the fryer runs itself.
}
// Into the oil: raw fries for the blanch, blanched ones for the second fry.
function dropWell(w: Well) {
  if (w.fry === -1) w.fry = 0;
  w.stage = w.fry;
  w.inOil = true;
  w.t = 0;
  w.vy = -1.5;
  w.friesMat.uniforms.uAlb.value.set(...FRIES_COL[w.stage]);
  spit(w, reduced() ? 8 : 26);
  sfxDrop(w.x);
  // Wet fries flash a burst of steam.
  emitWell(w, reduced() ? 8 : 22, { speed: 0.8 });
  flare = 1;
  syncActions();
  wake();
}
act.drop = () => {
  const w = wells.find(o => !o.inOil && o.fry === 1) ?? wells.find(o => !o.inOil && o.fry === -1);
  if (!w) { flare = Math.max(flare, 0.2); wake(); return; }
  dropWell(w);
};
act.shake = () => {
  lastShake = performance.now();
  // In the oil: lift a little, shake, drop back; the boil kicks up again.
  const w = wells.filter(o => o.inOil).sort((a, b) => a.t - b.t)[0] ?? wells.find(o => o.fry >= 0);
  if (!w) { flare = Math.max(flare, 0.2); wake(); return; }
  w.shake = 1;
  sfxShake(w.x);
  if (w.inOil) { w.dip = 0.35; spit(w, reduced() ? 4 : 12); }
  // The shake throws a cloud toward the window.
  emitWell(w, reduced() ? 12 : (w.inOil ? 46 : 18), { speed: 0.7, size: 0.16, life: 7.5, out: w.inOil ? 0.5 : 0.25 });
  wake();
};
// Golden fries go into a cone under the sauce.
function fillWell(w: Well, sauce: string) {
  w.fry = -1;
  w.shake = 0.5;
  emitWell(w, 6, { speed: 0.4, size: 0.1 });
  setDollop(sauce);
  fillCone(sauce);
  sfxCone();
  syncActions();
  wake();
}
act.fill = () => {
  const w = wells.find(o => !o.inOil && o.fry === 2);
  if (w) fillWell(w, SAUCES[Math.floor(Math.random() * SAUCES.length)].value);
};
// One order: blanch, rest, second fry with a shake, then a cone.
let orderRun: OrderRun | null = null;
act.order = () => {
  if (orderRun) { act.shake(); return; }
  const w = wells.find(o => !o.inOil && o.fry === -1);
  if (!w) { flare = Math.max(flare, 0.2); wake(); return; }
  const sauce = SAUCES[Math.floor(Math.random() * SAUCES.length)].value;
  orderRun = { w, sauce, rest: 0, shook: false };
  dropWell(w);
  orderRun.tick = setInterval(stepOrder, 200);
};
function stepOrder() {
  const o = orderRun;
  if (!o) return;
  const w = o.w;
  // The blanched fries rest a moment on the hook, then go back in.
  if (!w.inOil && w.fry === 1 && (o.rest += 0.2) > 1.4) { o.rest = 0; dropWell(w); }
  if (w.inOil && w.stage === 1 && !o.shook && w.t > FRY[1].cook * 0.5) { o.shook = true; act.shake(); }
  if (!w.inOil && w.fry === 2 && (o.rest += 0.2) > 0.8) { endOrder(); fillWell(w, o.sauce); }
}
function endOrder() {
  if (orderRun) clearInterval(orderRun.tick);
  orderRun = null;
  syncActions();
}
act.sauce = v => { setDollop(v); wake(); };
// The neon dollop takes the colour of the sauce picked.
function setDollop(v: string) { const sc = SAUCES.find(o => o.value === v) ?? SAUCES[0]; const d = FRY_SIGN.find(o => o.role === 'dollop'); if (d) d.m.uniforms.uCol.value.set(...linFit(...sc.lch) as Vec3).multiplyScalar(1.2); }
setDollop('mayo');
act.neon = v => { setNeon(v); draw(); };
act.tilt = v => { tiltK = v; frame(); draw(); };
act.traffic = on => { traffic = on; wake(); };
// Camcorder: the handheld sway and the tape look of the late nineties.
act.camcorder = on => { camcorder = on; grade.uniforms.uDV.value = on ? 1 : 0; frame(); draw(); };
act.weather = v => { setWeather(v); wake(); draw(); };
setWeather(DAY ? 'dry' : ui.choice?.value ?? 'shift');
// The people are ink; ?people=line or haze shows the other looks.
const LOOKS: Record<string, number> = { ink: 0, line: 1, haze: 2 };
act.people = v => { figMat.uniforms.uStyle.value = LOOKS[v] ?? 0; draw(); };

act.people(QS.get('people') ?? 'ink');
act.moths = on => { mothsOn = on; mothMesh.visible = on; wake(); };
// Moths stay off: Tom found them too busy.
act.moths(false);
act.reset = () => {
  for (const w of wells) Object.assign(w, { fry: -1, stage: 0, inOil: false, t: 0, boil: SIMMER, foam: SIMMER, y: UP, vy: 0, shake: 0, dip: 0 });
  for (const d of drops) d.live = false;
  coneG.visible = false; coneState.t = -1; coneState.taker = null;
  // The view returns to the opening frame.
  look.ty = look.tp = 0; zoomT = 1;
  endOrder();
  setDollop('mayo');
  syncActions();
  wake();
};
syncActions();
// A light, steady breeze: steam leans a little; rain falls almost straight.
wind = 0.2;
tiltK = (ui.setting('tilt')?.value as number | undefined) ?? 0.4;
setNeon((ui.setting('neon')?.value as string | undefined) ?? 'red');
act.sign = v => { setSign(v); draw(); };
setSign(QS.get('sign') ?? (ui.setting('sign')?.value as string | undefined) ?? 'board');
traffic = (ui.setting('traffic')?.value as boolean | undefined) ?? true;
act.camcorder((ui.setting('camcorder')?.value as boolean | undefined) ?? true);
setLight();
// The vent plume starts 6 s old, so the first frame is a picture.
for (let i = 0; i < 180; i++) stepSteam(1 / 30);
stepSpatter(0);
poseFryer(0);
paintWins();

/* ---------- ready ---------- */
// The intro holds until shaders compile and the first frame draws.
resize();
Promise.all([renderer.compileAsync(scene, camera), loadSign()]).then(() => {
  draw();
  canvas.classList.add('on');
  markReady();
}, () => { canvas.classList.add('on'); markReady(); });
