import { initPage, sound, audioKit, linFit, onQuality, pixelRatio, stage, idle } from '../../shared/stim.js';
import type * as ToneNS from 'tone';
import { OUTPUT } from '../../shared/output.js';
import { fxValues, fxRows } from '../../shared/fxrows.js';
import { SKY } from '../../shared/sky.js';
import { dayAt, dayClock, photocell } from '../../shared/daytime.js';
import { DAYTIME_FX } from '../../shared/daytime-fx.js';
import { CAUSTICS_FX } from '../../shared/caustics-fx.js';
import { makeCaustics } from '../../shared/caustics.js';
import { LITTER_FX, LITTER_REACH } from '../../shared/litter-fx.js';
import { LITTER, litterUniforms } from '../../shared/litter.js';
import { POLLEN_FX } from '../../shared/pollen-fx.js';
import { POLLEN, pollenUniforms } from '../../shared/pollen.js';
import type { Caustics } from '../../shared/caustics.js';
import type { Prog as ProgramInfo } from '../../shared/gl.js';
import { RAYGI_FX } from '../../shared/raygi-fx.js';
import type { RayGIValues } from '../../shared/raygi.js';
import { makePoolRays, GI_GLSL } from './rays.js';
import type { PoolRays } from './rays.js';
stage('libs');
type Vec2 = [number, number];
type Vec3 = [number, number, number];
type Vec4 = [number, number, number, number];
type ThingId = 'ball' | 'anvil' | 'bell';
type ToolId = ThingId | 'cut';
type PoolId = keyof typeof POOLS;
// Each tool shows as a small solid stencil.
const stencil = (d: string) => `<svg class="solid" viewBox="0 0 16 16" aria-hidden="true">${d}</svg>`;
// The three things to throw come first, then Cut.
const TOOLS = [
  { value: 'ball', label: 'Ball', key: '1', icon: stencil('<path fill-rule="evenodd" d="M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm-.7 1.6C5.6 4.4 4.8 6.1 4.8 8s.8 3.6 2.5 4.9h1.4C7 11.6 6.2 9.9 6.2 8S7 4.4 8.7 3.1Z"/>') },
  { value: 'anvil', label: 'Anvil', key: '2', icon: stencil('<path d="M.8 3.6h9.6c2.3 0 4 .5 4.8 1.4-1.3.6-2.9 1-4.6 1.2L9.6 8v1.6h2.2v2.8H3.6V9.6h2.2V8C3.6 7.4 1.8 5.9.8 3.6Z"/>') },
  { value: 'bell', label: 'Kettlebell', key: '3', icon: stencil('<path fill-rule="evenodd" d="M5.2 1.6h5.6a2.2 2.2 0 0 1 2.2 2.2v2.6a5.6 5.6 0 0 1-1.2 7.8H4.2A5.6 5.6 0 0 1 3 6.4V3.8a2.2 2.2 0 0 1 2.2-2.2Zm.3 1.7v2a5.6 5.6 0 0 1 5 0v-2Z"/>') },
  { value: 'cut', label: 'Cut', key: 'X', icon: stencil('<path d="M1 6.5h4.6L8 11.2l2.4-4.7H15V14H1Z"/><path d="M7.2 1.5h1.6v6.2L8 9.3l-.8-1.6Z"/>') },
];
const POOL_OPTS = [{ value: 'lane', label: 'Lap' }, { value: 'plunge', label: 'Round' }, { value: 'lagoon', label: 'Bean' }];
// The sun at 13:00 and the moon at 1:00 stand in the same place.
// A stored Night opens at 1:00.
const NOON = 13, MIDNIGHT = 1;
const THING_KEY = 'stimming.pool.thing', MODE_KEY = 'stimming.pool.mode';
// Storage is optional; private windows can refuse it.
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch (err) { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch (err) { /* storage is optional */ } },
};
const savedThing: ThingId = (['ball', 'anvil', 'bell'] as const).includes(store.get(THING_KEY) as ThingId) ? store.get(THING_KEY) as ThingId : 'ball';
const savedTool: ToolId = store.get(MODE_KEY) === 'cut' ? 'cut' : savedThing;
// Handlers bind once the pool exists.
const act: { tool(v: string): void; clear(): void; rain(): void; pool(v: string): void; hour(v: number): void } = { tool() {}, clear() {}, rain() {}, pool() {}, hour() {} };
// Touch has no right button and no Shift key: two fingers move and zoom the view.
const RIGHT_DRAG: [string, string][] = matchMedia('(pointer: coarse)').matches ? [['two-finger drag', 'Move the view']] : [['right-drag', 'Look around'], ['shift + drag', 'Move the view']];
// The camera's place, in degrees and pool half-widths. The pool binds camRow once it exists.
let camRow: (key: CamKey | 'fov', v: number) => void = () => {}, camHome = () => {};
type CamKey = 'yaw' | 'tilt' | 'zoom' | 'x' | 'z';
const camSlider = (key: CamKey | 'fov', label: string, min: number, max: number, step: number, value: number) =>
  ({ type: 'slider' as const, id: `cam-${key}`, group: 'Camera', label, min, max, step, value, onInput: (v: number) => camRow(key, v) });
// The Dev rows write here; the light map copies it.
const csValues = fxValues(CAUSTICS_FX, 'pool');
let cs = null as unknown as Caustics;
const dtValues = fxValues(DAYTIME_FX, 'pool'), ltValues = fxValues(LITTER_FX, 'pool'), plValues = fxValues(POLLEN_FX, 'pool');
// The bounced light. ?gi=rays or ?gi=off picks it. Touch screens keep it off: no phone has a measured time.
const GI_MODELS = [{ value: 'rays', label: 'Ray traced' }, { value: 'off', label: 'Off' }];
const giValues = fxValues(RAYGI_FX, 'pool') as RayGIValues;
let giModel = GI_MODELS.find(m => m.value === new URLSearchParams(location.search).get('gi'))?.value ?? (matchMedia('(pointer: coarse)').matches ? 'off' : 'rays');
// giK fades the light in and out; gathering is true while rays still add light.
let rays: PoolRays | null = null, giK = 0, gathering = false;
const ui = initPage({ id: 'pool', bar: {
  choice: { label: 'Tool', value: savedTool, options: TOOLS, onPick: v => act.tool(v) },
  actions: [
    { verb: 'clear', key: 'C', onPress: () => act.clear() },
    { verb: 'rain', key: 'R', onPress: () => act.rain() },
  ],
  settings: [
    { type: 'choice', id: 'pool', label: 'Pool', value: 'lane', options: POOL_OPTS, persist: true, onPick: v => act.pool(v) },
    { type: 'slider', id: 'hour', label: 'Time', min: 0, max: 24, step: 0.05, value: store.get('stimming.pool.time') === 'night' ? MIDNIGHT : NOON, persist: true, onInput: v => act.hour(v) },
  ],
  dev: [
    camSlider('yaw', 'Turn', -180, 180, 1, 0),
    camSlider('tilt', 'Tilt', 6, 76, 1, 20),
    camSlider('zoom', 'Distance', 0.4, 1.5, 0.01, 1),
    camSlider('x', 'Position X', -1, 1, 0.01, 0),
    camSlider('z', 'Position Z', -1.2, 1.2, 0.01, 0),
    camSlider('fov', 'Field of view', 12, 50, 1, 22),
    { type: 'button', id: 'cam-home', group: 'Camera', label: 'Camera', text: 'Reset', onClick: () => camHome() },
    ...fxRows(DAYTIME_FX, dtValues, () => act.hour(clockHour()), { only: ['tau', 'cell'] }),
    ...fxRows(LITTER_FX, ltValues, () => wake()),
    ...fxRows(POLLEN_FX, plValues, () => wake()),
    ...fxRows(CAUSTICS_FX, csValues, () => { if (cs) { Object.assign(cs.values, csValues); wake(); } }),
    { type: 'choice', id: 'gi-model', group: 'Bounced light', label: 'Model', options: GI_MODELS, value: giModel, persist: false, onPick: v => setGi(v) },
    ...fxRows(RAYGI_FX, giValues, (key, v) => { rays?.tune(key as keyof RayGIValues, v); wake(); }),
  ],
  quality: true,
  keys: [['click', 'add an object'], ['drag', 'throw an object'], ['drag the deck', 'look around'], ['space', 'add an object at a random place']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Add an object'], ['hold', 'Hold an object over the water'], ['drag', 'Throw an object'], ['drag', 'Cut a trench with the Cut tool'],
    ['drag the deck', 'Look around'], ...RIGHT_DRAG, ['scroll', 'Zoom the view'], ['space', 'Add an object at a random place'], ['← → ↑ ↓', 'Look around'],
    ['1 2 3', 'Select an object'], ['X', 'Select the Cut tool'], ['C', 'Clear the pool'], ['R', 'Switch the rain on and off'],
    ['N', 'Change the time of day'], ['P', 'Select the next pool']],
} });
// Rain is a switch: its action stays pressed while it rains.
const rainB = ui.action('rain');
rainB.pressed = false;
const panel = document.getElementById('stage')!, canvas = panel.querySelector('canvas')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; wake(); });
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const nextFrame = () => new Promise<number>(r => requestAnimationFrame(r));
const rng = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const norm3 = (v: Vec3) => { const l = Math.hypot(...v); return v.map(x => x / l); };

/* ---------- colour: OKLCH in, linear sRGB out, fitted by culori ---------- */
const mul = (c: number[], k: number) => c.map(v => v * k);
const PAL = {
  SUN: mul(linFit(0.97, 0.045, 80), 2.6),
  AMB: mul(linFit(0.84, 0.07, 215), 0.62),
  // Pale water white for droplets and foam; each pool brings its own tiles.
  TW: linFit(0.88, 0.045, 205),
  SCAT: mul(linFit(0.66, 0.13, 196), 0.55),
  // Night: a cool moon and two warm-white pool lamps.
  MOON: mul(linFit(0.86, 0.035, 245), 0.24),
  AMBN: mul(linFit(0.5, 0.06, 262), 0.06),
  LAMPC: mul(linFit(0.9, 0.11, 192), 3.4),
  WGLOW: mul(linFit(0.62, 0.13, 200), 0.95),
  LENS: linFit(0.88, 0.015, 220),
  RIMC: linFit(0.74, 0.01, 250),
  // A beach ball: coral, white, cobalt, sun yellow and teal.
  BAR: linFit(0.64, 0.21, 30),
  BAW: linFit(0.96, 0.01, 95),
  BAB: linFit(0.5, 0.19, 262),
  BAY: linFit(0.88, 0.17, 95),
  BAT: linFit(0.72, 0.13, 182),
  // Cast iron, a ground steel face and an orange enamel bell.
  IRON: linFit(0.26, 0.012, 255),
  STEEL: linFit(0.6, 0.014, 245),
  BELL: linFit(0.7, 0.19, 45),
};
const f5 = (v: number) => v.toFixed(5);
const v3 = (c: number[]) => `vec3(${c.map(f5).join(', ')})`;

/* ---------- the pool: world units, y up, z toward the viewer ---------- */
const TILT = 20 * D2R, FOVY = 22 * D2R, PX = 1, HD = 0.045, RIM = 0.075, WAVE_C = 0.5;
let DEPTH = 0.45;
// Thick water: waves step slower, damp harder and lose fine detail first.
const C2 = 1.5, NU = 0.16, DAMP_RATE = 1.1, CELL_SPEED = Math.sqrt(C2 / 4);
let PZ = 0.62, NX = 256, NZ = 144, CELL = 2 / 256, SIMN = 256, aspect = 0, TILE = 2 / 28, SIM_HZ = 105, damp = 0.99;
// At 13:00 the sun stands high over the far left corner.
const NOON_DIR = norm3([-0.42, 1, -0.55]) as Vec3;
// Still water keeps a faint frozen relief.
// The relief keeps caustics on the floor.
const AMP0 = 0.6, SWELL_T = 2.7;
// The relief drifts gently forever, so the light on the floor keeps moving.
// Reduced motion freezes it.
const DRIFT = 1.5;
let swellT = SWELL_T;
/* ---------- pools: a shape, a depth and a palette each ---------- */
// Colours are OKLCH: two tiles, grout, ground, coping and coping joints.
// The ground is concrete, sandstone or lawn.
// Fixed pools keep their own proportions; ar is depth over width.
const POOLS = {
  lane: { shape: 0, depth: 0.45, ar: 0, tiles: [[0.88, 0.045, 205], [0.44, 0.17, 262]], grout: [0.3, 0.06, 255], deck: [0.7, 0.012, 85], cope: [0.9, 0.012, 90], joint: [0.6, 0.012, 85] },
  plunge: { shape: 1, depth: 0.7, ar: 1, tiles: [[0.93, 0.015, 95], [0.3, 0.05, 265]], grout: [0.52, 0.03, 260], deck: [0.7, 0.045, 68], cope: [0.88, 0.022, 82], joint: [0.58, 0.04, 66] },
  lagoon: { shape: 2, depth: 0.38, ar: 0.72, tiles: [[0.86, 0.09, 165], [0.56, 0.12, 178]], grout: [0.32, 0.06, 185], deck: [0.54, 0.1, 138], cope: [0.84, 0.03, 80], joint: [0.64, 0.03, 76] },
};
const POOL_IDS = Object.keys(POOLS) as PoolId[];
let poolId = ui.setting('pool').value as PoolId, shape = POOLS[poolId].shape;
DEPTH = POOLS[poolId].depth;
const smin2 = (a: number, b: number, k: number) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return lerp(b, a, h) - k * h * (1 - h); };
// Signed distance to the pool edge on the water plane: negative inside.
// The shader keeps a copy of this function.
function poolSd(x: number, z: number) {
  if (shape === 0) {
    const dx = Math.abs(x) - PX, dz = Math.abs(z) - PZ;
    return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
  }
  if (shape === 1) return Math.hypot(x, z) - PX;
  // A bean: two round lobes, joined smooth, with a bite from the near side.
  const qx = x / PX, qz = z / PX;
  const d = smin2(Math.hypot(qx + 0.42, qz + 0.08) - 0.58, Math.hypot(qx - 0.5, qz - 0.12) - 0.48, 0.3);
  return -smin2(-d, Math.hypot(qx, qz - 0.85) - 0.42, 0.2) * PX;
}
function poolGrad(x: number, z: number): Vec2 {
  const e = 0.002, gx = poolSd(x + e, z) - poolSd(x - e, z), gz = poolSd(x, z + e) - poolSd(x, z - e), l = Math.hypot(gx, gz) || 1;
  return [gx / l, gz / l];
}
// Moves a point inside the pool by at least margin m.
function inPool(x: number, z: number, m: number): Vec2 {
  for (let i = 0; i < 4; i++) {
    const d = poolSd(x, z);
    if (d <= -m) break;
    const [gx, gz] = poolGrad(x, z);
    x -= gx * (d + m);
    z -= gz * (d + m);
  }
  return [x, z];
}
// Finds where the field crosses level v along a ray from the centre.
function edgeAlong(dx: number, dz: number, v: number) {
  let a = 0, b = 3;
  for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (poolSd(dx * m, dz * m) < v) a = m; else b = m; }
  return a;
}
// The camera orbits the pool: yaw turns it, tilt leans it from straight down.
// x and z move it over the pool.
const TILT_MIN = 6 * D2R, TILT_LOW = 76 * D2R;
const cam: { p: Vec3; f: Vec3; r: Vec3; u: Vec3; tx: number; ty: number; dist: number; tz: number; fov: number } & Record<CamKey, number> = { p: [0, 0, 0], f: [0, 0, 0], r: [1, 0, 0], u: [0, 0, 0], tx: 1, ty: 1, yaw: 0, tilt: TILT, dist: 5, tz: 0, zoom: 1, x: 0, z: 0, fov: FOVY };
// The top of the frame stays under the horizon.
const tiltMax = () => Math.min(TILT_LOW, 87 * D2R - cam.fov / 2);
const ZOOM_MIN = 0.4, ZOOM_MAX = 1.5;
function place(A: number, dist: number, tz: number, yaw = cam.yaw) {
  const c = Math.cos(cam.tilt), s = Math.sin(cam.tilt), cy = Math.cos(yaw), sy = Math.sin(yaw);
  // The target sits tz toward the viewer from the pool centre.
  cam.p = [(tz + dist * s) * sy, dist * c, (tz + dist * s) * cy];
  cam.f = [-s * sy, -c, -s * cy];
  cam.r = [cy, 0, -sy];
  cam.u = [-c * sy, s, -c * cy];
  cam.ty = Math.tan(cam.fov / 2);
  cam.tx = cam.ty * A;
  cam.dist = dist;
  cam.tz = tz;
}
const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function project(x: number, y: number, z: number): Vec2 {
  const d: Vec3 = [x - cam.p[0], y - cam.p[1], z - cam.p[2]], zc = dot3(d, cam.f);
  return [dot3(d, cam.r) / (zc * cam.tx), dot3(d, cam.u) / (zc * cam.ty)];
}
// The bar at the foot holds this share of the stage height.
let foot = 0, footLaid = 0;
const footOf = (h: number) => Math.min(ui.cover().bottom / h, 0.4);
// The camera fits the pool and its rim over the bar.
function fitCam(A: number, pz: number, yaw = cam.yaw) {
  let dist = 5, tz = 0, xm = 1, y0 = -1, y1 = 1;
  const X = PX + RIM, Z = pz + RIM, room = 1 - foot;
  const pts: Vec2[] = shape === 0 ? [[-X, -Z], [X, -Z], [X, Z], [-X, Z]] : outline;
  for (let i = 0; i < 60; i++) {
    place(A, dist, tz, yaw);
    xm = 0; y0 = 1e9; y1 = -1e9;
    for (const [x, z] of pts) {
      const q = project(x, HD, z);
      xm = Math.max(xm, Math.abs(q[0]));
      y0 = Math.min(y0, q[1]);
      y1 = Math.max(y1, q[1]);
    }
    dist *= Math.max(xm, (y1 - y0) / 2 / room);
    tz -= ((y0 + y1) / 2 - foot) * pz * 0.6;
  }
  place(A, dist, tz, yaw);
  return { w: xm, h: (y1 - y0) / 2 / room };
}
// The front view sets the distance; a turn keeps it, so the view stays close.
// A tall stage views the bean from its side, so it fills the height.
let baseYaw = 0;
function frameCam(A: number) {
  fitCam(A, PZ, baseYaw);
  place(A, cam.dist * cam.zoom, cam.tz, cam.yaw);
  cam.p[0] += cam.x;
  cam.p[2] += cam.z;
}
interface Petal {
  x: number; z: number; vx: number; vz: number; a: number; w: number;
  L0: number; W0: number; L: number; Wd: number; type: number; hue: number; seed: number;
  K?: undefined;
}
type ObjKind = (typeof KIND)[ThingId];
interface PoolObj {
  K: ObjKind; s: number; x: number; y: number; z: number; vx: number; vy: number; vz: number;
  q: Vec4; w: Vec3; yaw: number; held: number | null; tx: number; tz: number;
  hist: { x: number; z: number; t: number }[]; wet: boolean; f: number; vsub: number; floor: boolean;
  grow: number; die: number; dying: boolean; bub: number; gurg: number; born: number;
  L?: undefined;
}
const petals: Petal[] = [], objs: PoolObj[] = [];
let petalScale = 1, outline: Vec2[] = [], lampZ: Vec2 = [-0.62, 0.62];
function layoutPool(A: number) {
  aspect = A;
  footLaid = foot;
  let pz = PX * POOLS[poolId].ar;
  // The lane pool takes its shape from the front view.
  if (shape === 0) {
    const tilt = cam.tilt;
    cam.tilt = TILT;
    pz = PX / (A * Math.cos(TILT));
    for (let i = 0; i < 14; i++) {
      const r = fitCam(A, pz, 0);
      pz *= (r.w / r.h) ** 0.8;
    }
    cam.tilt = tilt;
  }
  // Square cells keep ripples round.
  const long = Math.max(PX, pz), oz = PZ;
  NX = Math.round((SIMN * PX) / long);
  NZ = Math.round((SIMN * pz) / long);
  PZ = (PX * NZ) / NX;
  CELL = (2 * PX) / NX;
  SIM_HZ = WAVE_C / (CELL_SPEED * CELL);
  damp = Math.exp(-DAMP_RATE / SIM_HZ);
  TILE = (2 * PX) / Math.round((2 * PX) / 0.1);
  petalScale = A < 0.9 ? 1.3 : 1;
  // The rim outline frames the camera; the lamps sit on the end walls.
  outline = Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * TAU, r = edgeAlong(Math.cos(a), Math.sin(a), RIM);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  lampZ = [-edgeAlong(0, -1, 0), edgeAlong(0, 1, 0)];
  const yaw0 = shape === 2 && A < 0.8 ? Math.PI / 2 : 0;
  cam.yaw += yaw0 - baseYaw;
  goal.yaw += yaw0 - baseYaw;
  baseYaw = yaw0;
  steer();
  frameCam(A);
  for (const p of petals) {
    p.z = (p.z * PZ) / oz;
    p.L = p.L0 * petalScale;
    p.Wd = p.W0 * petalScale;
    [p.x, p.z] = inPool(p.x, p.z, 0.1);
  }
  for (const o of objs) { o.z = (o.z * PZ) / oz; [o.x, o.z] = inPool(o.x, o.z, 0.1); }
}

/* ---------- the frozen relief: a few long, shallow crossing waves ---------- */
const WAVES = [[14, 0.15, 0.036], [79, 0.115, 0.03], [141, 0.17, 0.04], [205, 0.13, 0.033], [262, 0.1, 0.027], [326, 0.16, 0.038]]
  .map(([deg, lam, c], i) => {
    const k = TAU / lam;
    return { dx: Math.cos(deg * D2R), dz: Math.sin(deg * D2R), k, w: k * c, amp: 2.1 / (k * k), ph: i * 2.399 };
  });

/* ---------- sound: Tone.js voices on the shared audio kit ---------- */
type TimedSynth = ToneNS.Synth & { last?: number };
type TimedNoiseSynth = ToneNS.NoiseSynth & { last?: number };
interface Vox { p: ToneNS.Panner; f: ToneNS.Filter; a: TimedSynth; b: TimedSynth; n: TimedNoiseSynth }
interface RingVoice { p: ToneNS.Panner; f: ToneNS.Filter; syn: TimedSynth[] }
interface Voices {
  vox: Vox[]; rings: RingVoice[]; at: number; ra: number;
  lapG: ToneNS.Gain; patG: ToneNS.Gain; swishG: ToneNS.Gain; swishF: ToneNS.Filter;
}
const LEAD = 0.004;
const GESTURE_KEYS = new Set([' ', 'Enter', 'r', 'R', 'n', 'N', 'c', 'C', 'x', 'X', 'p', 'P', '1', '2', '3', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const kit = audioKit({ gain: 0.55, keys: GESTURE_KEYS });
let V: Voices | null = null, T = null as unknown as typeof ToneNS, toneLoad: Promise<void> | null = null, plopNext = 0, tickNext = 0, slapNext = 0, gurgleNext = 0;
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// The shared kit loads Tone on its own context, so mute and sleep still hold.
// The first live call starts the load; voices answer once it lands.
function voices() {
  if (!kit.live()) return null;
  if (V) return V;
  toneLoad ||= kit.tone().then(m => {
    toneLoad = null;
    if (m && !V) { T = m; V = buildVoices(); }
  });
  return null;
}
// Each voice is two tones and a filtered noise, panned as one.
// Voices take turns, so overlapping splashes keep their own place.
const NVOX = 10, NRING = 2;
function buildVoices(): Voices | null {
  const out = kit.out;
  if (!out) return null;
  const env = { attack: 0.004, decay: 0.1, sustain: 0, release: 0.02 };
  const vox: Vox[] = Array.from({ length: NVOX }, () => {
    const p = new T.Panner(0).connect(out), f = new T.Filter({ type: 'bandpass', frequency: 1000, Q: 1 }).connect(p);
    return {
      p, f,
      a: new T.Synth({ oscillator: { type: 'sine' }, envelope: env }).connect(p),
      b: new T.Synth({ oscillator: { type: 'sine' }, envelope: env }).connect(p),
      n: new T.NoiseSynth({ noise: { type: 'white' }, envelope: env }).connect(f),
    };
  });
  // Iron rings: inharmonic triangle partials through a soft lowpass.
  const rings: RingVoice[] = Array.from({ length: NRING }, () => {
    const p = new T.Panner(0).connect(out), f = new T.Filter({ type: 'lowpass', frequency: 2000, Q: 0.6 }).connect(p);
    return { p, f, syn: Array.from({ length: 4 }, () => new T.Synth({ oscillator: { type: 'triangle' }, envelope: env }).connect(f)) };
  });
  // Two quiet beds: slow lapping and rain hiss.
  // Thick water laps low and slow.
  const lapG = new T.Gain(0).connect(out), lapAm = new T.Gain(0.65).connect(lapG);
  const lapBand = new T.Filter({ type: 'bandpass', frequency: 340, Q: 0.9 });
  lapBand.chain(new T.Filter({ type: 'lowpass', frequency: 900, Q: 0.5 }), lapAm);
  new T.LFO(0.17, 220, 460).connect(lapBand.frequency).start();
  new T.LFO(0.43, 0.33, 0.97).connect(lapAm.gain).start();
  new T.Noise({ type: 'brown', playbackRate: 0.85, volume: -6 }).connect(lapBand).start();
  const patG = new T.Gain(0).connect(out);
  new T.Noise({ type: 'white', volume: -8 }).chain(new T.Filter({ type: 'highpass', frequency: 3200, Q: 0.6 }), patG).start();
  // The trench hiss: band noise that brightens and swells with speed.
  const swishG = new T.Gain(0).connect(out), swishF = new T.Filter({ type: 'bandpass', frequency: 500, Q: 1.1 }).connect(swishG);
  new T.Noise({ type: 'white', volume: -4 }).connect(swishF).start();
  return { vox, rings, at: 0, ra: 0, lapG, patG, swishG, swishF };
}
function voice(t: number, x: number): Vox {
  if (!V) throw new Error('Pool: voices not ready');
  const v = V.vox[V.at++ % NVOX];
  v.p.pan.setValueAtTime(clamp(x, -1, 1) * 0.7, t);
  return v;
}
// Tone refuses two starts at one instant on one synth.
// Each start moves just past the last; a refusal never stops the frame.
function startAt(syn: { last?: number }, t: number) {
  t = Math.max(t, (syn.last || 0) + 0.002);
  syn.last = t;
  return t;
}
// A tone that glides from f0 to f1, then dies with time constant tau.
function glide(syn: TimedSynth, t: number, f0: number, f1: number, ramp: number, g: number, tau: number) {
  t = startAt(syn, t);
  try {
    syn.envelope.decay = tau * 4;
    syn.triggerAttackRelease(f0, tau * 4, t, clamp(g));
    syn.frequency.exponentialRampToValueAtTime(f1, t + ramp);
  } catch (err) { /* a dropped note is fine */ }
}
// A noise burst through the voice filter, with an optional sweep.
function burst(v: Vox, t: number, type: BiquadFilterType, f: number, q: number, g: number, tau: number, to = 0, sweep = 0) {
  t = startAt(v.n, t);
  v.f.type = type;
  v.f.Q.setValueAtTime(q, t);
  v.f.frequency.setValueAtTime(f, t);
  if (to) v.f.frequency.exponentialRampToValueAtTime(to, t + sweep);
  try {
    v.n.envelope.decay = tau * 4;
    v.n.triggerAttackRelease(tau * 4, t, clamp(g));
  } catch (err) { /* a dropped burst is fine */ }
}
// A plop: a bubble's rising ring, with spray for bigger drops.
// Bigger drops ring lower and longer.
function plop(x: number, s: number) {
  if (!voices() || !kit.ac) return;
  const t = kit.ac.currentTime + LEAD;
  if (t < plopNext && s < 0.9) return;
  plopNext = t + 0.035;
  const g = lerp(0.45, 1, s) * jit(0.12), v = voice(t, x), f0 = lerp(1150, 280, s) * jit(0.07);
  glide(v.a, t, f0, f0 * lerp(2.3, 1.7, s), lerp(0.045, 0.1, s), 0.34 * g, lerp(0.024, 0.065, s));
  if (s > 0.3) burst(v, t, 'bandpass', lerp(2600, 1300, s) * jit(0.1), 0.8, 0.07 * g * s, 0.03 + 0.08 * s);
}
// A heavy thing: a wash, a deep thump and one big bubble.
// The size of the sploosh follows the splash power.
function sploosh(x: number, S: number) {
  if (!voices() || !kit.ac) return;
  const t = kit.ac.currentTime + LEAD, k = clamp(S / 1.5), g = lerp(0.6, 1.1, k), v = voice(t, x);
  burst(v, t, 'lowpass', 2800 * jit(0.08), 0.7, 0.5 * g, 0.12 + 0.16 * k, lerp(520, 300, k), 0.3 + 0.25 * k);
  glide(v.a, t, lerp(130, 80, k) * jit(0.05), 36, 0.3, 0.62 * g, 0.08 + 0.05 * k);
  const f0 = lerp(380, 170, k) * jit(0.06);
  glide(v.b, t + 0.05 + 0.04 * k, f0, f0 * 1.9, 0.16, 0.22 * g, 0.06);
}
// A raindrop or a falling droplet: a tiny high plink.
function tick(x: number, s = Math.random()) {
  if (!voices() || !kit.ac) return;
  const t = kit.ac.currentTime + LEAD;
  if (t < tickNext) return;
  tickNext = t + rand(0.035, 0.09);
  const f = lerp(2700, 1500, s) * jit(0.08);
  glide(voice(t, x).a, t, f, f * 1.8, 0.025, 0.07 * lerp(0.3, 0.6, s) * jit(0.2), 0.012);
}
// A bubble lets go under water: a short low chirp.
function gurgle(x: number, s = Math.random()) {
  if (!voices() || !kit.ac) return;
  const t = kit.ac.currentTime + LEAD;
  if (t < gurgleNext) return;
  gurgleNext = t + rand(0.045, 0.12);
  const f = lerp(820, 300, s) * jit(0.12);
  glide(voice(t, x).a, t, f, f * lerp(1.7, 1.4, s), lerp(0.04, 0.07, s), 0.13 * jit(0.25), lerp(0.018, 0.04, s));
}
// Iron meets tile under water: a muffled ring over a thud.
// Each shape rings with its own inharmonic partials.
const RINGS: Record<number, { f: number; p: Vec3[] }> = {
  1: { f: 420, p: [[1, 1, 0.45], [2.41, 0.62, 0.3], [3.93, 0.42, 0.2], [5.62, 0.28, 0.13]] },
  2: { f: 300, p: [[1, 1, 0.3], [2.72, 0.5, 0.17], [5.18, 0.3, 0.1]] },
};
function clank(x: number, vel: number, type: number) {
  if (!voices() || !V || !kit.ac) return;
  const t = kit.ac.currentTime + LEAD, e = clamp(vel / 0.5, 0.15, 1), R = RINGS[type] || RINGS[1];
  const r = V.rings[V.ra++ % NRING];
  r.p.pan.setValueAtTime(clamp(x, -1, 1) * 0.7, t);
  r.f.frequency.setValueAtTime(1400 + 1000 * e, t);
  R.p.forEach(([k, amp, tau], i) => {
    const f = R.f * k * jit(0.012);
    glide(r.syn[i], t, f, f * 0.995, 0.3, 0.2 * amp * e, tau);
  });
  glide(voice(t, x).a, t, 110, 42, 0.12, 0.45 * e, 0.05);
}
// Water slaps a wall: a short wash sweeping down.
function slap(x: number, e: number) {
  if (!voices() || !kit.ac) return;
  const t = kit.ac.currentTime + LEAD;
  if (t < slapNext) return;
  slapNext = t + rand(0.3, 0.8);
  burst(voice(t, x), t, 'bandpass', 820 * jit(0.1), 1.4, 0.08 * e * jit(0.2), 0.08, 240, 0.18);
}
// Bed levels change only when they move by a step.
let bedLap = -1, bedPat = -1;
function bedLevel(e: number) {
  const lap = Math.round(clamp(e * 5, 0, 0.45) * 100) / 100, pat = raining ? 0.05 : 0;
  if ((lap === bedLap && pat === bedPat) || !voices() || !V || !kit.ac) return;
  const t = kit.ac.currentTime;
  V.lapG.gain.setTargetAtTime(lap, t, 0.25);
  V.patG.gain.setTargetAtTime(pat, t, 0.5);
  bedLap = lap;
  bedPat = pat;
}

/* ---------- shaders ---------- */
const NPM = 14, NOB = 10, NKICK = 6;
const CONSTS = `
${Object.entries(PAL).map(([k, c]) => `const vec3 ${k} = ${v3(c)};`).join('\n')}
const vec3 SIG = vec3(0.85, 0.19, 0.11), SIGS = vec3(0.45);
// Petals and leaves let some light through; twigs and bark do not.
const vec3 PETAL_T = vec3(0.55, 0.3, 0.36), KEY_T = vec3(0.42, 0.34, 0.16), LEAF_T = vec3(0.12, 0.2, 0.06), FLT_T = vec3(0.05);
const float BAND = 0.1, WLH = 0.075, GW = 0.045, COPE_W = 0.07, MEN = 0.06, MEN_L = 0.02, VSW = 0.55;
const float CAUS_K = 3.0, LAMPX = 0.0, LAMPY = -0.19, LENS_E = 2.6, BALL_R = 0.058;
const int NPM = ${NPM}, NOB = ${NOB};`;
const SWELL = `
const vec4 WV[6] = vec4[6](${WAVES.map(v => `vec4(${f5(v.dx)}, ${f5(v.dz)}, ${f5(v.k)}, ${f5(v.w)})`).join(', ')});
const vec2 WA[6] = vec2[6](${WAVES.map(v => `vec2(${f5(v.amp)}, ${f5(v.ph)})`).join(', ')});
// Height and slope of the frozen relief.
vec3 swell(vec2 p) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    vec4 w = WV[i];
    float ph = w.z * dot(w.xy, p) - w.w * uT + WA[i].y, a = WA[i].x * uAmp;
    s.x += a * sin(ph);
    s.yz += a * w.z * cos(ph) * w.xy;
  }
  return s;
}`;
// The pool edge as a distance field; the JS poolSd matches it.
const SHAPE = `
uniform int uShape;
float sminP(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float poolSd(vec2 p) {
  if (uShape == 0) {
    vec2 d = abs(p) - uPool.xy;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  }
  if (uShape == 1) return length(p) - uPool.x;
  vec2 q = p / uPool.x;
  float d = sminP(length(q - vec2(-0.42, -0.08)) - 0.58, length(q - vec2(0.5, 0.12)) - 0.48, 0.3);
  return -sminP(-d, length(q - vec2(0.0, 0.85)) - 0.42, 0.2) * uPool.x;
}
// The outward unit normal of the edge.
vec2 poolGrad(vec2 p) {
  const vec2 e = vec2(0.002, 0.0);
  return normalize(vec2(poolSd(p + e) - poolSd(p - e), poolSd(p + e.yx) - poolSd(p - e.yx)) + 1e-7);
}`;
const PETAL_U = `uniform vec4 uPA[${NPM}], uPB[${NPM}];
uniform int uNP;`;
const PETAL_FN = `
// Returns the distance to floater i in world units.
// q gets the local coordinates.
float petalSd(vec2 p, int i, out vec2 q) {
  vec4 A = uPA[i], B = uPB[i];
  vec2 d = p - A.xy;
  q = vec2(dot(d, A.zw), dot(d, vec2(-A.w, A.z))) / B.xy;
  // Far off, the circle round the piece is near enough.
  float far = length(d) - ${LITTER_REACH} * B.x;
  return far > 0.12 ? far : ltDist(q, B.z, B.w) * B.x;
}
float petals(vec2 p, out int k, out vec2 q) {
  float best = 1e3;
  vec2 lq;
  k = -1;
  q = vec2(0.0);
  for (int i = 0; i < uNP; i++) {
    float s = petalSd(p, i, lq);
    if (s < best) { best = s; k = i; q = lq; }
  }
  return best;
}
// The part of a floater that touches the water. A leaf holds its teeth and tips clear of it.
float touchSd(vec2 p, int i) {
  vec4 A = uPA[i], B = uPB[i];
  vec2 q, d = p - A.xy;
  if (B.z > 2.5 && B.z < 3.5) return petalSd(p, i, q);
  q = vec2(dot(d, A.zw), dot(d, vec2(-A.w, A.z))) / B.x;
  // A maple key floats on its two seeds.
  if (B.z > 4.5 && B.z < 5.5) return (length(vec2(q.x + 0.245, max(abs(q.y) - 0.17, 0.0))) - 0.13) * B.x;
  // A bee floats on its back.
  if (B.z > 6.5) return (length(vec2(max(abs(q.x + 0.1) - 0.5, 0.0), q.y)) - 0.2) * B.x;
  // The willow leaf is a rod; the wide leaves are ovals.
  if (B.z > 0.5 && B.z < 1.5) return (length(vec2(max(abs(q.x) - 0.7, 0.0), q.y)) - 0.11) * B.x;
  vec2 r = B.z < 0.5 ? vec2(0.86, 0.4) : B.z < 2.5 ? vec2(0.5, 0.46) : B.z < 4.5 ? vec2(0.8, 0.6) : vec2(0.68, 0.46);
  if (B.z > 1.5 && B.z < 2.5) q.x += 0.12;
  float k0 = length(q / r), k1 = length(q / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-3) * B.x;
}
// Water climbs a floater's edge.
// The surface slopes up toward the floater.
vec2 meniscus(vec2 p, int k, float near) {
  if (k < 0 || near > 0.12) return vec2(0.0);
  float s = touchSd(p, k);
  if (s <= 0.0 || s > 0.12) return vec2(0.0);
  vec2 n = vec2(touchSd(p + vec2(0.002, 0.0), k) - s, touchSd(p + vec2(0.0, 0.002), k) - s) / 0.002;
  // The rise starts flat at the edge, so light bends gently.
  float x = s / MEN_L;
  return -MEN * x * exp(1.0 - x) * n;
}`;
// Thrown things: a ball, an anvil and a kettlebell as distance fields.
// A holds centre and scale; B holds shape and bound radius.
// R turns local points into world points.
const OBJ_U = `uniform vec4 uOA[${NOB}], uOB[${NOB}];
uniform mat3 uOR[${NOB}];
uniform int uNO;`;
const OBJ_FN = `
float sdBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
// An anvil: foot, waist, flat face and a horn toward +x.
// Two holes cut the face: a square one and a round one.
float sdAnvil(vec3 p) {
  float foot = sdBox(p - vec3(0.0, -0.046, 0.0), vec3(0.06, 0.01, 0.042), 0.003);
  float waist = sdBox(p - vec3(0.0, -0.012, 0.0), vec3(0.034, 0.026, 0.022), 0.004);
  float face = sdBox(p - vec3(-0.006, 0.031, 0.0), vec3(0.068, 0.017, 0.034), 0.003);
  vec3 h = p - vec3(0.055, 0.0, 0.0);
  float t = clamp(h.x / 0.095, 0.0, 1.0);
  float horn = (length(vec2(h.y - mix(0.03, 0.04, t), h.z)) - mix(0.03, 0.002, t)) * 0.92;
  horn = max(horn, max(-h.x, h.x - 0.095));
  horn = max(horn, p.y - 0.048);
  float d = smin(smin(foot, waist, 0.008), face, 0.006);
  d = smin(d, horn, 0.005);
  d = max(d, -sdBox(p - vec3(-0.05, 0.04, 0.0), vec3(0.0065, 0.02, 0.0065), 0.0));
  d = max(d, -max(length(p.xz - vec2(-0.03, 0.0)) - 0.0045, 0.014 - p.y));
  return d;
}
// A kettlebell: a ball with a flat base and an arched handle.
float sdBell(vec3 p) {
  float body = max(length(p) - 0.05, -p.y - 0.04);
  vec3 q = p - vec3(0.0, 0.05, 0.0);
  float handle = length(vec2(length(q.xy) - 0.034, q.z)) - 0.0085;
  return smin(body, handle, 0.01);
}
vec3 objLocal(int i, vec3 p) { return ((p - uOA[i].xyz) * uOR[i]) / uOA[i].w; }
float objSd(int i, vec3 p) {
  vec3 lp = objLocal(i, p);
  float ty = uOB[i].x, d;
  if (ty < 0.5) d = length(lp) - BALL_R;
  else if (ty < 1.5) d = sdAnvil(lp);
  else d = sdBell(lp);
  return d * uOA[i].w;
}
vec3 objNormal(int i, vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float e = 0.0005;
  return normalize(k.xyy * objSd(i, p + k.xyy * e) + k.yyx * objSd(i, p + k.yyx * e)
    + k.yxy * objSd(i, p + k.yxy * e) + k.xxx * objSd(i, p + k.xxx * e));
}
// Marches each object inside its bound sphere and keeps the nearest.
// cov is the pixel coverage, so silhouettes stay smooth.
float traceObjs(vec3 ro, vec3 rd, float tmax, float pa, float t0, out int id, out float cov) {
  float best = tmax;
  id = -1;
  cov = 0.0;
  for (int i = 0; i < uNO; i++) {
    vec4 A = uOA[i];
    if (A.w < 0.01) continue;
    float br = uOB[i].y * A.w;
    vec3 oc = ro - A.xyz;
    float b = dot(oc, rd), h = b * b - dot(oc, oc) + br * br;
    if (h <= 0.0) continue;
    h = sqrt(h);
    float t = max(-b - h, 0.0), t1 = min(-b + h, best), c = 0.0, tc = t;
    for (int k = 0; k < 80; k++) {
      if (t > t1) break;
      float d = objSd(i, ro + rd * t), px = pa * (t0 + t);
      float e = 1.0 - d / px;
      if (e > c) { c = e; tc = t; }
      if (d < 0.25 * px) { c = 1.0; tc = t; break; }
      t += max(d * 0.85, 0.2 * px);
    }
    c = clamp(c, 0.0, 1.0);
    if (c > 0.0 && tc < best) { best = tc; id = i; cov = c; }
  }
  return best;
}
// Soft shadow: the ray grazes objects and darkens by its nearest pass.
float shadowObjs(vec3 ro, vec3 rd, float tmax, float k) {
  float res = 1.0;
  for (int i = 0; i < uNO; i++) {
    vec4 A = uOA[i];
    if (A.w < 0.01) continue;
    float br = uOB[i].y * A.w;
    vec3 oc = ro - A.xyz;
    float b = dot(oc, rd), h = b * b - dot(oc, oc) + br * br;
    if (h <= 0.0) continue;
    h = sqrt(h);
    float t = max(-b - h, 0.002), t1 = min(-b + h, tmax);
    for (int s = 0; s < 40; s++) {
      if (t > t1) break;
      float d = objSd(i, ro + rd * t);
      res = min(res, k * d / t);
      if (res < 0.001) return 0.0;
      t += clamp(d, 0.002, 0.04);
    }
  }
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}`;
const NOISE = `
float hash(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;
const TONE = `
${OUTPUT}
vec3 srgb(vec3 c) { return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }`;
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;`;
const TRI = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
// One wave step: neighbours pull each cell.
// Viscosity smooths the velocity field, so fine ripples die first.
// Clamped edges reflect waves like walls.
// Each cutter holds a hole open and heaps a rim ahead of its motion.
const SIM_FS = `${HEAD}
uniform sampler2D uSim;
uniform float uDamp;
uniform vec4 uPool;
uniform vec4 uCut[4];
uniform vec2 uCutV[4];
uniform int uNC;
out vec4 o;
${SHAPE}
vec2 cellW(ivec2 q) { return ((vec2(q) + 0.5) / vec2(textureSize(uSim, 0)) * 2.0 - 1.0) * uPool.xy; }
// A neighbour beyond the edge mirrors this cell, so walls reflect.
vec2 nb(ivec2 q, ivec2 m, vec2 c) {
  q = clamp(q, ivec2(0), m);
  return poolSd(cellW(q)) > 0.0 ? c : texelFetch(uSim, q, 0).xy;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(uSim, 0) - 1;
  vec4 c = texelFetch(uSim, p, 0);
  if (poolSd(cellW(p)) > 0.0) { o = vec4(0.0); return; }
  vec2 s = nb(p + ivec2(1, 0), m, c.xy) + nb(p - ivec2(1, 0), m, c.xy) + nb(p + ivec2(0, 1), m, c.xy) + nb(p - ivec2(0, 1), m, c.xy);
  float v = (c.y + (s.x * 0.25 - c.x) * ${C2.toFixed(3)} + (s.y * 0.25 - c.y) * ${NU.toFixed(3)}) * uDamp;
  float h = (c.x + v) * 0.99985;
  vec2 w = (gl_FragCoord.xy / vec2(textureSize(uSim, 0)) * 2.0 - 1.0) * uPool.xy;
  for (int i = 0; i < uNC; i++) {
    vec4 C = uCut[i];
    float r = C.z, hole = 1.0 - smoothstep(0.45 * r, r, length(w - C.xy));
    float dr = (length(w - C.xy - uCutV[i] * 0.06) - 1.25 * r) / (0.4 * r);
    float rim = exp(-dr * dr);
    // The hole pulls hard; the rim only leans, so water still flows.
    float k = hole * 0.45 + rim * 0.06;
    h += (C.w * (0.25 * rim - hole) - h) * k;
    v *= 1.0 - k;
  }
  o = vec4(h, v, c.zw);
}`;
// Slopes go into B and A for the light passes.
const GRAD_FS = `${HEAD}
uniform sampler2D uSim;
uniform float uCell;
uniform vec4 uPool;
out vec4 o;
${SHAPE}
vec2 cellW(ivec2 q) { return ((vec2(q) + 0.5) / vec2(textureSize(uSim, 0)) * 2.0 - 1.0) * uPool.xy; }
float hb(ivec2 q, ivec2 m, float c) {
  q = clamp(q, ivec2(0), m);
  return poolSd(cellW(q)) > 0.0 ? c : texelFetch(uSim, q, 0).x;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(uSim, 0) - 1;
  vec4 c = texelFetch(uSim, p, 0);
  float r = hb(p + ivec2(1, 0), m, c.x), l = hb(p - ivec2(1, 0), m, c.x);
  float u = hb(p + ivec2(0, 1), m, c.x), d = hb(p - ivec2(0, 1), m, c.x);
  o = vec4(c.xy, (r - l) / (2.0 * uCell), (u - d) / (2.0 * uCell));
}`;
// Drops dent the surface.
// A moving finger pushes water ahead of it.
const DIST_FS = `${HEAD}
uniform sampler2D uSim;
uniform vec4 uPool;
uniform vec4 uDrop[16], uSeg[16];
uniform vec2 uSegK[16];
uniform int uND, uNS;
out vec4 o;
float bump(vec2 d, float r) {
  float x = length(d) / r;
  return x < 1.0 ? 0.5 + 0.5 * cos(3.14159265 * x) : 0.0;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 w = (gl_FragCoord.xy / vec2(textureSize(uSim, 0)) * 2.0 - 1.0) * uPool.xy;
  vec4 c = texelFetch(uSim, p, 0);
  for (int i = 0; i < uND; i++) c.x += uDrop[i].w * bump(w - uDrop[i].xy, uDrop[i].z);
  for (int i = 0; i < uNS; i++) c.x += uSegK[i].y * (bump(w - uSeg[i].zw, uSegK[i].x) - bump(w - uSeg[i].xy, uSegK[i].x));
  o = c;
}`;
// Each floater's pixel and each object's pixel read the water under it.
// The last pixel sums the wave energy.
const PROBE_FS = `${HEAD}
uniform sampler2D uSim;
uniform vec4 uPool;
uniform vec4 uPA[${NPM}], uOA[${NOB}];
uniform int uNP, uNO;
out vec4 o;
void main() {
  int i = int(gl_FragCoord.x);
  if (i < ${NPM}) { o = i < uNP ? texture(uSim, uPA[i].xy / uPool.xy * 0.5 + 0.5) : vec4(0.0); return; }
  if (i < ${NPM + NOB}) { int j = i - ${NPM}; o = j < uNO ? texture(uSim, uOA[j].xz / uPool.xy * 0.5 + 0.5) : vec4(0.0); return; }
  vec2 n = vec2(textureSize(uSim, 0));
  vec3 e = vec3(0.0);
  for (int y = 0; y < 32; y++) {
    for (int x = 0; x < 32; x++) {
      vec4 c = texelFetch(uSim, ivec2((vec2(x, y) + 0.5) / 32.0 * n), 0);
      e.xy += vec2(c.y * c.y, dot(c.zw, c.zw));
      e.z = max(e.z, abs(c.x));
    }
  }
  o = vec4(e.xy / 1024.0, e.z, 0.0);
}`;
// White water in the first channel: foam rides the slopes, spreads a little and fades.
// Torn, fast water and cut trenches whip up new foam.
const FOAM_FS = `${HEAD}
uniform sampler2D uSim, uFoam;
uniform vec4 uPool;
uniform float uDt;
uniform vec4 uCut[4];
uniform vec2 uCutV[4];
uniform int uNC;
// Each splash: its place, its age and its power.
uniform vec4 uKick[${NKICK}];
out vec4 o;
${SHAPE}
${POLLEN}
void main() {
  vec2 n = vec2(textureSize(uFoam, 0)), uv = gl_FragCoord.xy / n, w = (uv * 2.0 - 1.0) * uPool.xy;
  if (poolSd(w) > 0.0) { o = vec4(0.0); return; }
  vec4 s = texture(uSim, uv);
  // Foam slides downhill on the waves it rides.
  float f = texture(uFoam, uv + s.zw * 0.12 * uDt / (2.0 * uPool.xy)).r;
  vec2 px = 1.0 / n;
  float nb = texture(uFoam, uv + vec2(px.x, 0.0)).r + texture(uFoam, uv - vec2(px.x, 0.0)).r
           + texture(uFoam, uv + vec2(0.0, px.y)).r + texture(uFoam, uv - vec2(0.0, px.y)).r;
  f = mix(f, nb * 0.25, 0.12);
  float src = smoothstep(0.5, 1.3, length(s.zw)) * 8.0 + smoothstep(0.0012, 0.007, abs(s.y)) * 5.0;
  for (int i = 0; i < uNC; i++) {
    float d = length(w - uCut[i].xy), r = uCut[i].z;
    src += (1.0 - smoothstep(0.8 * r, 2.0 * r, d)) * (2.0 + 25.0 * length(uCutV[i]));
  }
  f = (f + src * uDt) * exp(-uDt / 2.5);
  // The pollen rides the same waves, in the other three channels.
  vec2 flow = clamp(-s.zw, -1.2, 1.2);
  float spread = 0.0, torn = src * 0.7;
  // A splash shoves the dust outward, on the ring that runs from it.
  for (int i = 0; i < ${NKICK}; i++) {
    vec4 k = uKick[i];
    if (k.w <= 0.0 || k.z > 3.0) continue;
    vec2 d = w - k.xy;
    float r = max(length(d), 1e-3), a = r - ${f5(WAVE_C)} * k.z, push = k.w * 2.6 * exp(-r / 0.55) * exp(-a * a * 150.0);
    flow += d / r * push;
    spread += push * (1.0 / r - 300.0 * a - 1.0 / 0.55);
    torn += k.w * 10.0 * exp(-dot(d, d) * 260.0) * exp(-k.z * 8.0);
  }
  for (int i = 0; i < uNC; i++) { vec2 d = w - uCut[i].xy; flow += uCutV[i] * exp(-dot(d, d) / (3.0 * uCut[i].z * uCut[i].z)); }
  float gather = -((texture(uSim, uv + vec2(px.x, 0.0)).z - texture(uSim, uv - vec2(px.x, 0.0)).z) * n.x / uPool.x
                 + (texture(uSim, uv + vec2(0.0, px.y)).w - texture(uSim, uv - vec2(0.0, px.y)).w) * n.y / uPool.y) * 0.25 + clamp(spread, -8.0, 8.0);
  o = vec4(min(f, 1.5), plCarry(texture(uFoam, plFrom(uv, flow, 2.0 * uPool.xy, uDt)).yzw, flow, gather, torn, uDt));
}`;
// What the shared caustics needs: the water's height and slope, then the light it lets through.
const CAUS_SURFACE = `
uniform sampler2D uSim, uFoam;
uniform ivec2 uN;
uniform vec4 uPool;
uniform float uT, uAmp;
${PETAL_U}
${CONSTS}
${SHAPE}
${SWELL}
${LITTER}
${PETAL_FN}
// The floater at this point, for csTint().
int gK;
float gPs;
vec3 csSurface(vec2 p, vec2 uv) {
  vec4 s = textureLod(uSim, uv, 0.0);
  vec3 sw = swell(p);
  vec2 q;
  gPs = petals(p, gK, q);
  // Live ripples bend the light harder than the still relief does.
  return vec3(s.x + sw.x, s.zw * CAUS_K + sw.yz + meniscus(p, gK, gPs));
}`;
const CAUS_TINT = `
vec3 csTint(vec2 p, vec2 uv) {
  float cov = smoothstep(0.016, -0.012, gPs), ty = uPB[max(gK, 0)].z;
  // Light fades over the last cells to soften wall shadows.
  vec3 t = mix(vec3(1.0), ty < 2.5 ? LEAF_T : ty > 6.5 ? KEY_T : ty < 3.5 || ty > 5.5 ? FLT_T : ty < 4.5 ? PETAL_T : KEY_T, cov) * smoothstep(0.0, 5.0 * uPool.x / float(uN.x), -poolSd(p));
  // Foam scatters the light, so the floor under it goes dim.
  return t * (1.0 - 0.7 * clamp(textureLod(uFoam, uv, 0.0).r, 0.0, 1.0));
}`;
// The light at this hour: the sun or the moon above and under the water, the sky's fill, the water's own glow.
const LIGHT_U = `uniform vec3 uSunC, uSunW, uAmbC, uScat;
uniform float uLamp, uExpo, uRim, uLow, uGlint;`;
// The view: one ray per pixel through deck, wall, water and tile.
// The ray also meets the thrown things.
const viewFS = (caustics: string) => `${HEAD}
uniform sampler2D uSim, uFoam;
uniform vec2 uRes, uTan;
uniform vec3 uCam, uFwd, uRight, uUp, uSun, uRl;
// The sky: where the sun and the moon stand, and the palette.
uniform vec3 uSunD, uMoonD, uZen, uMid, uBand, uAnti;
uniform vec4 uPool;
uniform float uT, uAmp, uTile, uSeed, uDark, uHmax;
${LIGHT_U}
uniform vec3 uTileA, uTileB, uGrout, uDeckC, uCopeC, uJointC;
uniform vec2 uLampZ;
${PETAL_U}
${OBJ_U}
out vec4 o;
${CONSTS}
${SHAPE}
${SKY}
${NOISE}
${SWELL}
${LITTER}
${POLLEN}
${PETAL_FN}
${OBJ_FN}
${TONE}
${caustics}
${GI_GLSL}
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float joint(float x, float w) {
  float d = abs(fract(x) - 0.5), fw = fwidth(x);
  return smoothstep(0.5 - w - fw, 0.5 - w + fw, d);
}
// The stars are bright enough to show in the water.
vec3 sky(vec3 d) {
  vec3 c = skDusk(d, uSunD, uZen, uMid, uBand, uAnti);
  return uDark > 0.0 ? mix(c, skNight(d, uMoonD) + skStarField(d, uT) * 7.0, uDark) : c;
}
// The tile coordinate along a wall.
// Round walls wrap a whole number of tiles.
float wallU(vec3 P, vec3 N) {
  if (uShape == 0) return abs(N.x) > 0.5 ? P.z + uPool.y : P.x + uPool.x;
  float n = max(round(6.2831853 * uPool.x * (uShape == 1 ? 1.0 : 0.78) / uTile), 1.0);
  return (atan(P.z, P.x) / 6.2831853 + 0.5) * n * uTile;
}
// Two-tone tiles with cut joints: face 0 is the floor, face 1 a wall.
// Dark tiles edge the floor, mark the lanes and band the waterline.
vec3 tiles(vec2 fq, float face) {
  vec2 g = fq / uTile, id = floor(g), f = fract(g), fw = fwidth(g);
  vec2 cen = (id + 0.5) * uTile;
  float dark;
  if (face < 0.5) {
    vec2 cc = cen - uPool.xy;
    dark = step(-poolSd(cc), BAND);
    // The plunge has a ring and a dot; the lagoon is a checker.
    if (uShape == 1) dark = max(dark, max(step(abs(length(cc) - 0.5 * uPool.x), uTile * 0.5), step(length(cc), uTile * 0.8)));
    if (uShape == 2) dark = max(dark, mod(id.x + id.y, 2.0));
    // Lanes run along the long side and end in a cross bar.
    bool lx = uPool.x >= uPool.y;
    float along = lx ? cen.x - uPool.x : cen.y - uPool.y, hl = lx ? uPool.x : uPool.y;
    float ia = lx ? id.y : id.x, side = lx ? uPool.y : uPool.x;
    // Two lanes, each one tile wide, sit at a quarter and three quarters.
    float lane = min(abs(ia - floor(side * 0.5 / uTile)), abs(ia - floor(side * 1.5 / uTile)));
    float reach = hl - abs(along);
    float stripe = step(lane, 0.5) * step(3.0 * uTile, reach);
    float bar = step(lane, 1.5) * step(abs(reach - 3.5 * uTile), uTile * 0.5);
    if (uShape == 0) dark = max(dark, max(stripe, bar));
  } else {
    dark = max(step(cen.y, BAND), step(uPool.z - WLH, cen.y));
  }
  vec3 c = mix(uTileA, uTileB, dark);
  vec2 e2 = min(f, 1.0 - f), m = smoothstep(GW - fw, GW + fw, e2);
  vec3 res = mix(uGrout, c, m.x * m.y);
  // Far tiles blend to their mean so the grid never shimmers.
  vec3 avg = mix(c, uGrout, 0.25);
  return mix(res, avg, smoothstep(0.35, 0.8, max(fw.x, fw.y)));
}
// One flat ground colour, a pale coping band with cut joints.
// At night the lit water washes the coping nearest it.
vec3 deck(vec3 Q, float e) {
  float fe = fwidth(e);
  float cope = 1.0 - smoothstep(COPE_W - fe, COPE_W + fe, e);
  vec3 c = mix(uDeckC, uCopeC, cope);
  bool sideX = abs(Q.x) - uPool.x > abs(Q.z) - uPool.y;
  float jc = joint(wallU(Q, vec3(sideX ? 1.0 : 0.0, 0.0, 0.0)) / 0.4, 0.014) * cope;
  float jr = 1.0 - smoothstep(0.004 - fe, 0.004 + fe, abs(e - COPE_W));
  c = mix(c, uJointC, max(jc, jr));
  return c * (uSunC * uSun.y + uAmbC * 0.8 + WGLOW * uLamp * 0.22 * exp(-max(e, 0.0) / 0.07));
}
// The part of the water the sun or the moon reaches.
// The wall's shadow edge has a narrow penumbra.
float reach(vec2 cp) {
  float e = poolSd(cp);
  // A low sun also throws the shadow of the rim on the water.
  if (uRim > 0.0) e = max(e, poolSd(cp + normalize(uSun.xz) * uRim));
  return clamp(-e / 0.012, 0.0, 1.0);
}
vec3 caustic(vec2 cp) { return csAt(cp) * reach(cp); }
// A low moon's shadow does not dim the lamps.
float lampCz(vec3 cz, vec2 cp) { return lum(cz) + (1.0 - reach(cp)) * (1.0 - uLow); }
// Sun or moon light reaches P under water, then air above.
// Objects on either leg cast the shadow.
float sunShadow(vec3 P) {
  vec3 L = -uRl;
  float ts = max(-P.y, 0.0) / L.y;
  float s = shadowObjs(P, L, ts, 7.0);
  if (s < 0.01) return 0.0;
  return s * shadowObjs(P + L * ts, uSun, 1.2, 14.0);
}
// Two lamps sit in the end walls and face into the pool.
float lampFall(vec3 P, float sz, out vec3 L, out float d) {
  vec3 v = vec3(LAMPX, LAMPY, sz < 0.0 ? uLampZ.x : uLampZ.y) - P;
  d = length(v);
  L = v / max(d, 1e-4);
  float r = 0.16 + 0.24 * max(uPool.x, uPool.y);
  // The far lamp shows; the near one is a dimmer fill.
  return smoothstep(-0.1, 0.65, sz * L.z) / (1.0 + d * d / (r * r)) * (sz < 0.0 ? 1.0 : 0.55);
}
float lampGlow(vec3 P) {
  vec3 L;
  float d;
  return lampFall(P, -1.0, L, d) + lampFall(P, 1.0, L, d);
}
// Lamp light breaks on the ripples, so caustics glow on tile.
vec3 lampLight(vec3 P, vec3 N, float cz) {
  if (uLamp < 0.001) return vec3(0.0);
  vec3 L1, L2;
  float d1, d2;
  float a1 = lampFall(P, -1.0, L1, d1), a2 = lampFall(P, 1.0, L2, d2);
  float l1 = a1 * (0.2 + 0.8 * max(dot(N, L1), 0.0)), l2 = a2 * (0.2 + 0.8 * max(dot(N, L2), 0.0));
  // The nearer lamp casts the object shadows.
  if (uNO > 0) {
    if (a1 >= a2) l1 *= shadowObjs(P, L1, d1 - 0.06, 8.0);
    else l2 *= shadowObjs(P, L2, d2 - 0.06, 8.0);
  }
  return LAMPC * uLamp * (l1 + l2) * mix(1.0, cz * 1.15, 0.8);
}
// Paint and finish for each thing, from its local point and normal.
vec3 objMat(int i, vec3 lp, vec3 ln, out float gloss, out float spec) {
  float ty = uOB[i].x;
  if (ty < 0.5) {
    // A beach ball: six painted gores and two white caps.
    vec3 u = lp / BALL_R;
    float a = (atan(u.z, u.x) / 6.2831853 + 0.5) * 6.0, id = floor(a);
    vec3 c = id < 1.0 ? BAR : id < 2.0 ? BAW : id < 3.0 ? BAB : id < 4.0 ? BAY : id < 5.0 ? BAW : BAT;
    float cap = smoothstep(0.885, 0.9, abs(u.y));
    float cut = 1.0 - smoothstep(0.006, 0.014, abs(abs(u.y) - 0.872));
    c = mix(c, BAW, cap) * (1.0 - 0.7 * cut);
    gloss = 70.0;
    spec = 0.45;
    return c;
  }
  if (ty < 1.5) {
    // Cast iron, with the face and horn top ground to bright steel.
    float face = step(0.0465, lp.y) * smoothstep(0.75, 0.95, ln.y);
    gloss = mix(22.0, 160.0, face);
    spec = mix(0.25, 1.1, face);
    return mix(IRON, STEEL, face);
  }
  // Orange enamel on the bell, bare iron on the handle and base.
  float bare = max(step(0.0515, length(lp)) * step(0.02, lp.y), step(lp.y, -0.0392));
  float groove = 1.0 - smoothstep(0.0012, 0.0026, abs(lp.y + 0.006));
  gloss = mix(60.0, 26.0, bare);
  spec = mix(0.5, 0.3, bare);
  return mix(BELL, IRON, max(bare, groove * 0.85));
}
// Above the water a thing takes sun or moon and sky.
// Below it takes caustics, lamp light and the water's tint.
vec3 shadeObj(int i, vec3 P, vec3 rd) {
  vec3 N = objNormal(i, P);
  vec3 lp = objLocal(i, P), ln = N * uOR[i];
  float gloss, spec;
  vec3 alb = objMat(i, lp, ln, gloss, spec), h = reflect(rd, N), c;
  float fr = 0.04 + 0.96 * pow(1.0 - clamp(dot(-rd, N), 0.0, 1.0), 5.0);
  if (P.y >= 0.0) {
    float sh = shadowObjs(P + N * 0.003, uSun, 2.0, 12.0);
    vec3 below = WGLOW * uLamp * 0.7 * max(-N.y, 0.0) + LAMPC * uLamp * 0.03;
    c = alb * (uSunC * max(dot(N, uSun), 0.0) * sh + uAmbC * (0.55 + 0.45 * N.y) + below);
    c += spec * (uSunC * pow(max(dot(h, uSun), 0.0), gloss) * sh * (gloss + 8.0) / 40.0 + sky(h) * fr * 0.5);
  } else {
    float depth = -P.y;
    vec2 cp = csPoint(P);
    vec3 cz = caustic(cp);
    float sh = sunShadow(P + N * 0.003), fall = exp(-SIG.g * depth / -uRl.y);
    vec3 sunL = cz * uSunW * max(dot(N, -uRl), 0.0) * exp(-SIG * depth / -uRl.y) * sh;
    vec3 ambL = uAmbC * (0.55 + 0.45 * N.y) * exp(-SIG * (depth * 1.2 + 0.1));
    c = alb * (sunL + ambL + lampLight(P + N * 0.003, N, lampCz(cz, cp)));
    c += spec * 0.6 * uSunW * pow(max(dot(h, -uRl), 0.0), gloss) * (gloss + 8.0) / 40.0 * lum(cz) * fall * sh;
  }
  return c;
}
vec3 turnTo(vec3 v, vec2 c) { return vec3(v.x * c.x + v.z * c.y, v.y, v.z * c.x - v.x * c.y); }
vec3 turnBack(vec3 v, vec2 c) { return vec3(v.x * c.x - v.z * c.y, v.y, v.z * c.x + v.x * c.y); }
// The nearest leaf or twig on the ray. x is its length, yz the leaf's point, w the cover.
vec4 traceLitter(vec3 rd, float pa, out int id) {
  vec4 best = vec4(1e5, 0.0, 0.0, 0.0);
  id = -1;
  for (int i = 0; i < uNP; i++) {
    vec4 A = uPA[i], B = uPB[i];
    vec3 o = uCam - vec3(A.x, 0.0, A.y);
    float near = -dot(o, rd);
    if (length(o + rd * near) > (${LITTER_REACH} + 0.2) * B.x + uHmax) continue;
    // The piece rides on the water and leans with it.
    vec4 w = texture(uSim, A.xy / uPool.xy * 0.5 + 0.5);
    vec2 lean = clamp(w.zw, -0.6, 0.6);
    vec3 ro = vec3(o.x, o.y - w.x - dot(lean, o.xz), o.z), dir = vec3(rd.x, rd.y - dot(lean, rd.xz), rd.z);
    vec4 h = ltTrace(turnTo(ro, A.zw) / B.x, turnTo(dir, A.zw), B.z, B.w, near * pa / B.x);
    if (h.x > 0.0 && h.x * B.x < best.x) { best = vec4(h.x * B.x, h.yzw); id = i; }
  }
  return best;
}
vec3 shadeLitter(int i, vec4 h, vec3 rd, float pa) {
  vec4 A = uPA[i], B = uPB[i];
  vec3 v = turnTo(rd, A.zw), P = uCam + rd * h.x;
  Litter m = ltShade(h.yz, v, B.z, B.w, h.x * pa / B.x);
  // The rim and the thrown things keep the sun off.
  float sh = reach(clamp(P.xz, -uPool.xy, uPool.xy)) * (uNO > 0 ? shadowObjs(P + vec3(0.0, 0.004, 0.0), uSun, 2.0, 12.0) : 1.0);
  // Sunlit water and tiles throw light up from below.
  vec3 above = uAmbC + uSunC * 0.1 + WGLOW * uLamp * 0.3, below = uAmbC * 0.7 + uSunC * 0.3 + WGLOW * uLamp * 1.2;
  vec3 b = turnBack(reflect(v, m.coatNormal), A.zw);
  return ltLight(m, -v, turnTo(uSun, A.zw)) * uSunC * sh + ltFill(m, above, below) + mix(below, sky(b), smoothstep(-0.1, 0.15, b.y)) * ltGloss(m, -v);
}
void main() {
  vec2 ndc = gl_FragCoord.xy / uRes * 2.0 - 1.0, PH = uPool.xy;
  vec3 rd = normalize(uFwd + ndc.x * uTan.x * uRight + ndc.y * uTan.y * uUp);
  float D = uPool.z, HD = uPool.w, pa = 2.0 * uTan.y / uRes.y;

  // The ray meets the deck plane at the pool's open top.
  float tQ = (HD - uCam.y) / rd.y;
  vec3 Q = uCam + rd * tQ;
  float eq = poolSd(Q.xz);
  float mDeck = clamp(eq / max(fwidth(eq), 1e-6) + 0.5, 0.0, 1.0);
  vec3 deckC = deck(Q, eq);

  // Above the water the ray can meet a dry wall.
  float t0 = -uCam.y / rd.y;
  vec3 W = uCam + rd * t0;
  float ew = poolSd(W.xz);
  float mDry = clamp(ew / max(fwidth(ew), 1e-6) + 0.5, 0.0, 1.0);
  // The ray walks in from the deck edge until it meets the wall.
  vec3 Pd = Q;
  float lh = max(length(rd.xz), 1e-4);
  for (int i = 0; i < 12; i++) {
    float e = poolSd(Pd.xz);
    if (e > -1e-4) break;
    Pd += rd * (-e / lh);
  }
  vec2 gd = poolGrad(Pd.xz);
  vec3 Nd = vec3(-gd.x, 0.0, -gd.y);
  float tDry = length(Pd - uCam);
  vec3 dry = tiles(vec2(wallU(Pd, Nd), Pd.y + D), 1.0) * (uSunC * max(dot(Nd, uSun), 0.0) + uAmbC + WGLOW * uLamp * 0.35);

  // Tall waves and cut holes march the ray onto the true surface.
  vec2 wp = clamp(W.xz, -PH, PH);
  float hS = 0.0;
  if (uHmax > 0.0015) {
    float ta = (uHmax - uCam.y) / rd.y, tb = (-uHmax - uCam.y) / rd.y, tp = ta, dp = uHmax;
    for (int i = 1; i <= 20; i++) {
      float t = mix(ta, tb, float(i) / 20.0);
      vec3 X = uCam + rd * t;
      float dd = X.y - texture(uSim, clamp(X.xz, -PH, PH) / PH * 0.5 + 0.5).x;
      if (dd < 0.0) {
        t = mix(tp, t, dp / (dp - dd));
        wp = clamp((uCam + rd * t).xz, -PH, PH);
        break;
      }
      tp = t;
      dp = dd;
    }
  }
  // Ripples, the frozen relief and each floater's meniscus tilt the surface.
  vec4 s = texture(uSim, wp / PH * 0.5 + 0.5);
  hS = s.x;
  int k;
  vec2 q;
  float ps = petals(wp, k, q);
  vec2 g = clamp(s.zw + swell(wp).yz * VSW + meniscus(wp, k, ps), -2.0, 2.0);
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  float F = 0.02 + 0.98 * pow(1.0 - clamp(-dot(rd, n), 0.0, 1.0), 5.0);
  vec3 rf = reflect(rd, n);
  rf.y = abs(rf.y);
  float sd = max(dot(rf, uSun), 0.0);
  vec3 refl = sky(rf) + uSunC * uGlint * (pow(sd, 2600.0) * 320.0 + pow(sd, 180.0) * 5.0);

  // Below, the ray meets the floor or a wall.
  vec3 tr = refract(rd, n, 0.75);
  float tf = (-D - hS) / tr.y;
  vec3 S0 = vec3(wp.x, hS, wp.y);
  // Under water the ray walks the field to the wall, or stops at the floor.
  float tw = 0.0, lt = max(length(tr.xz), 1e-4);
  for (int i = 0; i < 24; i++) {
    float e = poolSd(S0.xz + tr.xz * tw);
    if (e > -1e-4 || tw > tf) break;
    tw += -e / lt;
  }
  float th = min(tf, tw);
  vec3 P = S0 + tr * th;
  vec3 N;
  vec2 fq;
  float face, ao;
  if (tf <= tw) {
    N = vec3(0.0, 1.0, 0.0);
    fq = P.xz + PH;
    face = 0.0;
    ao = mix(0.42, 1.0, smoothstep(0.0, 0.3, -poolSd(P.xz)));
  } else {
    vec2 gw = poolGrad(P.xz);
    N = vec3(-gw.x, 0.0, -gw.y);
    fq = vec2(wallU(P, N), P.y + D);
    face = 1.0;
    ao = mix(0.5, 1.0, smoothstep(0.0, 0.3, P.y + D));
  }
  vec3 alb = tiles(fq, face);
  // A lamp lens with a steel ring sits in the far wall.
  float onFar = face * step(0.5, N.z) * step(P.z, 0.0), lr = length(vec2(P.x - LAMPX, P.y - LAMPY));
  float ring = onFar * (1.0 - smoothstep(0.052, 0.056, lr)), lens = onFar * (1.0 - smoothstep(0.038, 0.042, lr));
  alb = mix(mix(alb, RIMC, ring), LENS, lens);
  float depth = max(-P.y, 0.0);
  vec2 cp = csPoint(P);
  vec3 cz = caustic(cp);
  // Floater shadows blur with depth.
  int k2;
  vec2 q2;
  float soft = 0.006 + 0.05 * depth;
  float sh = 1.0 - 0.5 * smoothstep(soft, -0.3 * soft, petals(cp, k2, q2));
  float osh = uNO > 0 ? sunShadow(P + N * 0.002) : 1.0;
  // Bright lines sharpen and the shade between them deepens.
  vec3 sunL = csLit(cz) * uSunW * max(dot(N, -uRl), 0.0) * exp(-SIG * depth / -uRl.y) * osh;
  vec3 ambL = uAmbC * 0.6 * ao * sh * exp(-SIG * (depth * 1.2 + 0.1));
  vec3 lampL = lampLight(P + N * 0.002, N, lampCz(cz, cp)) * mix(1.0, ao, 0.6) * sh;
  vec3 emit = LAMPC * LENS_E * uLamp * lens * (0.8 + 0.2 * cos(lr * 150.0));
  // By day sunlit water scatters blue.
  // By night the lamps light the water from within.
  vec3 scat = uScat + WGLOW * lampGlow(S0 + tr * th * 0.5) * uLamp;
  vec3 under = (alb * (sunL + ambL + lampL + poolGi(P, face)) + emit) * exp(-SIG * th) + scat * (1.0 - exp(-SIGS * th));
  // Sunk and floating things show through the bent surface.
  if (uNO > 0) {
    int ui;
    float ua;
    float tu = traceObjs(S0, tr, th, pa, t0, ui, ua);
    if (ui >= 0) under = mix(under, shadeObj(ui, S0 + tr * tu, tr) * exp(-SIG * tu) + scat * (1.0 - exp(-SIGS * tu)), ua);
  }
  vec3 water = mix(under, refl, F);
  // Pollen lies on the water, matt and in the same light.
  vec4 film = texture(uFoam, wp / PH * 0.5 + 0.5);
  if (uPlA.x > 0.0) {
    vec2 dust = plFilm(wp, film.yzw, pa * t0);
    water = mix(water, plColor(dust.y) * (uSunC * (0.06 + 0.36 * max(dot(n, uSun), 0.0) * reach(wp)) + uAmbC * 0.8 + WGLOW * uLamp * 0.4), dust.x);
  }
  // White water: a lace whose holes close as the foam thickens.
  // The lace edge is hard, like a cut stencil.
  float fo = clamp(film.r, 0.0, 1.0);
  if (fo > 0.01) {
    vec2 fp = wp * 64.0 + vec2(uT * 0.4, -uT * 0.3);
    float e = 0.62 * vnoise(fp) + 0.38 * vnoise(fp * 2.7 + 13.1) - (1.0 - fo);
    float lace = clamp(e / max(fwidth(e), 1e-4) + 0.5, 0.0, 1.0);
    vec3 foamC = TW * (uSunC * (0.35 + 0.4 * max(dot(n, uSun), 0.0)) + uAmbC * 1.5 + WGLOW * uLamp * 0.9);
    water = mix(water, foamC, lace * 0.95);
  }

  vec3 col = mix(mix(water, dry, mDry), deckC, mDeck);
  // The leaves and twigs lie on the water, in front of the far wall and rim.
  float tEnd = mDeck > 0.5 ? tQ : mDry > 0.5 ? tDry : t0;
  int li;
  vec4 leaf = traceLitter(rd, pa, li);
  if (li >= 0 && (leaf.x < tEnd || mDeck + mDry < 0.5)) {
    col = mix(col, shadeLitter(li, leaf, rd, pa), leaf.w);
    if (leaf.w > 0.5) tEnd = min(tEnd, leaf.x);
  }
  // Things in the air sit in front of all of it.
  if (uNO > 0) {
    int oi;
    float oa;
    float to = traceObjs(uCam, rd, tEnd, pa, 0.0, oi, oa);
    if (oi >= 0) col = mix(col, shadeObj(oi, uCam + rd * to, rd), oa);
  }
  col = ouAces(col * uExpo);
  o = vec4(srgb(col) + (hash(gl_FragCoord.xy + uSeed) - 0.5) / 255.0, 1.0);
}`;
// Spray and bubbles draw as round points over the view.
// Under water a point looks shallower through the surface.
const PART_VS = `${HEAD}
in vec4 aP;
in vec2 aK;
uniform vec3 uCam, uFwd, uRight, uUp;
uniform vec2 uRes, uTan;
out float vK, vA;
void main() {
  vec3 p = aP.xyz;
  if (p.y < 0.0) p.y *= 0.75;
  vec3 d = p - uCam;
  float zc = dot(d, uFwd);
  gl_Position = vec4(dot(d, uRight) / (zc * uTan.x), dot(d, uUp) / (zc * uTan.y), 0.0, 1.0);
  gl_PointSize = max(aP.w * uRes.y / (zc * uTan.y), 1.5);
  vK = aK.x;
  vA = aK.y;
}`;
const PART_FS = `${HEAD}
in float vK, vA;
${LIGHT_U}
out vec4 o;
${CONSTS}
${TONE}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  q.y = -q.y;
  float r = length(q);
  if (r > 1.0) discard;
  vec3 c;
  float a;
  if (vK < 0.5) {
    // A droplet: lit on its upper side, darker toward the rim.
    vec3 nq = vec3(q, sqrt(max(1.0 - r * r, 0.0)));
    float lit = 0.55 + 0.45 * max(dot(nq, normalize(vec3(-0.45, 0.55, 0.7))), 0.0);
    c = TW * (uSunC * mix(0.34, 0.6, uLamp) + uAmbC + WGLOW * 0.55 * uLamp) * lit;
    a = 1.0 - smoothstep(0.72, 1.0, r);
  } else {
    // A bubble: a thin bright rim and one hard highlight.
    vec3 w = uScat * 2.4 + uAmbC * 0.5 + (WGLOW * 1.6 + LAMPC * 0.2) * uLamp;
    float rim = smoothstep(0.58, 0.84, r) * (1.0 - smoothstep(0.88, 1.0, r));
    float hl = 1.0 - smoothstep(0.14, 0.24, length(q - vec2(-0.3, 0.32)));
    c = w * (0.7 + 0.8 * rim) + TW * hl * min(uSunC.g + uAmbC.g + 0.8 * uLamp, 1.2);
    a = max(rim * 0.75, hl) + 0.08;
  }
  a *= vA;
  o = vec4(srgb(ouAces(c * uExpo)) * a, a);
}`;

/* ---------- WebGL ---------- */
type Programs = Record<'sim' | 'grad' | 'dist' | 'probe' | 'caus' | 'view' | 'part' | 'foam', ProgramInfo>;
interface Target { tex: WebGLTexture | null; fb: WebGLFramebuffer | null; w: number; h: number; ok: boolean }
interface ParallelShaderCompile { COMPLETION_STATUS_KHR: number }
interface UniformArgs {
  '1f': [number];
  '2f': [number, number];
  '4f': [number, number, number, number];
  '1i': [number];
  '2i': [number, number];
  '3fv': [Float32List];
}
let gl = null as unknown as WebGL2RenderingContext, P = null as unknown as Programs, SIMFMT = 0, vaoEmpty: WebGLVertexArrayObject | null = null, vaoPart: WebGLVertexArrayObject | null = null, partBuf: WebGLBuffer | null = null, pbo: WebGLBuffer | null = null, fence: WebGLSync | null = null;
let foam = [null, null] as unknown as Target[], fcur = 0, foamUntil = 0, pollenUntil = 0, foamDirty = false;
let sim = [null, null] as unknown as Target[], cur = 0, probeT = null as unknown as Target, ready = false, simActive = false, simAcc = 0;
const PW = NPM + NOB + 1, EI = (NPM + NOB) * 4;
const probeData = new Float32Array(PW * 4);
const PA = new Float32Array(NPM * 4), PB = new Float32Array(NPM * 4);
const OA = new Float32Array(NOB * 4), OB = new Float32Array(NOB * 4), OR = new Float32Array(NOB * 9);
const MAXP = 900, PBUF = new Float32Array(MAXP * 6);

function compile(vs: string, fs: string, attrs: string[] = []): ProgramInfo {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) throw new Error('shader failed');
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram();
  if (!p) throw new Error('program failed');
  const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  attrs.forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  return { p, v, f, u: {} };
}
function target(w: number, h: number, fmt: number, filter: number): Target {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { tex, fb, w, h, ok };
}
function freeTarget(t: Target | null | undefined) {
  if (!t) return;
  gl.deleteTexture(t.tex);
  gl.deleteFramebuffer(t.fb);
}
// Weak GPUs get a coarser wave grid.
function pickSimSize() {
  let name: string = gl.getParameter(gl.RENDERER) || '';
  if (/WebKit WebGL/.test(name)) {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) name = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || name;
  }
  const weak = /Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Mesa|Basic Render/i.test(name) || matchMedia('(pointer: coarse)').matches;
  return weak ? 176 : 256;
}
async function initGL() {
  const ctx = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  if (!ctx) throw new Error('unsupported');
  gl = ctx;
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('unsupported');
  const par = gl.getExtension('KHR_parallel_shader_compile') as ParallelShaderCompile | null;
  // Full floats keep small ripples clean when they filter smoothly.
  SIMFMT = gl.getExtension('OES_texture_float_linear') ? gl.RGBA32F : gl.RGBA16F;
  const test = target(4, 4, SIMFMT, gl.LINEAR);
  if (!test.ok) SIMFMT = gl.RGBA16F;
  freeTarget(test);
  if (!SIMN || SIMN === 256) SIMN = pickSimSize();
  cs = makeCaustics(gl, { surface: CAUS_SURFACE, tint: CAUS_TINT, values: csValues });
  const progs: Programs = {
    sim: compile(TRI, SIM_FS), grad: compile(TRI, GRAD_FS), dist: compile(TRI, DIST_FS),
    probe: compile(TRI, PROBE_FS), caus: cs.programs.caustics, view: compile(TRI, viewFS(cs.glsl)),
    part: compile(PART_VS, PART_FS, ['aP', 'aK']), foam: compile(TRI, FOAM_FS),
  };
  // Polling lets the driver link off the main thread.
  const all = Object.values(progs);
  if (par) while (!gl.isContextLost() && !all.every(q => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR))) await nextFrame();
  for (const q of all) {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(q.f) || gl.getShaderInfoLog(q.v) || gl.getProgramInfoLog(q.p) || 'link failed');
    const n: number = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(q.p, i);
      if (!info) continue;
      const name = info.name.replace(/\[0\]$/, '');
      q.u[name] = gl.getUniformLocation(q.p, name)!;
    }
  }
  P = progs;
  vaoEmpty = gl.createVertexArray();
  pbo = gl.createBuffer();
  probeT = target(PW, 1, gl.RGBA32F, gl.NEAREST);
  // Spray and bubbles stream through one buffer: position, size, kind, alpha.
  vaoPart = gl.createVertexArray();
  partBuf = gl.createBuffer();
  gl.bindVertexArray(vaoPart);
  gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
  gl.bufferData(gl.ARRAY_BUFFER, PBUF.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  fence = null;
}
function setU<K extends keyof UniformArgs>(pr: ProgramInfo, name: string, type: K, ...v: UniformArgs[K]) {
  const l = pr.u[name];
  if (l != null) (gl[('uniform' + type) as `uniform${K}`] as (loc: WebGLUniformLocation, ...args: UniformArgs[K]) => void)(l, ...v);
}
// A new pool shape needs new grids and new uniforms.
function allocPool() {
  sim.forEach(freeTarget);
  foam.forEach(freeTarget);
  sim = [target(NX, NZ, SIMFMT, gl.LINEAR), target(NX, NZ, SIMFMT, gl.LINEAR)];
  cur = 0;
  KICKS.fill(0);
  cs.size(NX, NZ, SIMN >= 256 ? 4 : 3);
  foam = [target(NX, NZ, gl.RGBA16F, gl.LINEAR), target(NX, NZ, gl.RGBA16F, gl.LINEAR)];
  fcur = 0;
  for (const pr of Object.values(P)) {
    gl.useProgram(pr.p);
    setU(pr, 'uPool', '4f', PX, PZ, DEPTH, HD);
    setU(pr, 'uCell', '1f', CELL);
    setU(pr, 'uDamp', '1f', damp);
    setU(pr, 'uN', '2i', NX, NZ);
    setU(pr, 'uTile', '1f', TILE);
    setU(pr, 'uSim', '1i', 0);
    setU(pr, 'uFoam', '1i', 2);
    setU(pr, 'uGi', '1i', 3);
    setU(pr, 'uT', '1f', SWELL_T);
    setU(pr, 'uAmp', '1f', AMP0);
    setU(pr, 'uShape', '1i', shape);
  }
  // Each pool brings its own palette and lamp places.
  const pl = POOLS[poolId], col = (c: number[]) => linFit(c);
  gl.useProgram(P.view.p);
  setU(P.view, 'uTileA', '3fv', col(pl.tiles[0]));
  setU(P.view, 'uTileB', '3fv', col(pl.tiles[1]));
  setU(P.view, 'uGrout', '3fv', col(pl.grout));
  setU(P.view, 'uDeckC', '3fv', col(pl.deck));
  setU(P.view, 'uCopeC', '3fv', col(pl.cope));
  setU(P.view, 'uJointC', '3fv', col(pl.joint));
  setU(P.view, 'uLampZ', '2f', lampZ[0], lampZ[1]);
  camUniforms();
  simActive = false;
  dropQ.length = segQ.length = 0;
  probeData.fill(0);
}
function camUniforms() {
  for (const pr of [P.view, P.part]) {
    gl.useProgram(pr.p);
    setU(pr, 'uCam', '3fv', cam.p);
    setU(pr, 'uFwd', '3fv', cam.f);
    setU(pr, 'uRight', '3fv', cam.r);
    setU(pr, 'uUp', '3fv', cam.u);
    setU(pr, 'uTan', '2f', cam.tx, cam.ty);
  }
}
function simPass(pr: ProgramInfo) {
  const dst = sim[cur ^ 1];
  gl.useProgram(pr.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
  gl.viewport(0, 0, dst.w, dst.h);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, sim[cur].tex);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  cur ^= 1;
}
// Queued drops and finger strokes, flat: four and six floats each.
const dropQ: number[] = [], segQ: number[] = [];
function simulate(dt: number) {
  gl.bindVertexArray(vaoEmpty);
  gl.disable(gl.BLEND);
  const pr = P.dist;
  while (dropQ.length || segQ.length) {
    const nd = Math.min(16, dropQ.length / 4), ns = Math.min(16, segQ.length / 6);
    gl.useProgram(pr.p);
    if (nd) gl.uniform4fv(pr.u.uDrop, dropQ.slice(0, nd * 4));
    if (ns) {
      const sg: number[] = [], sk: number[] = [];
      for (let i = 0; i < ns; i++) { sg.push(...segQ.slice(i * 6, i * 6 + 4)); sk.push(segQ[i * 6 + 4], segQ[i * 6 + 5]); }
      gl.uniform4fv(pr.u.uSeg, sg);
      gl.uniform2fv(pr.u.uSegK, sk);
    }
    gl.uniform1i(pr.u.uND, nd);
    gl.uniform1i(pr.u.uNS, ns);
    dropQ.splice(0, nd * 4);
    segQ.splice(0, ns * 6);
    simPass(pr);
  }
  simAcc += dt * SIM_HZ;
  const n = Math.min(4, Math.floor(simAcc));
  simAcc -= n;
  if (simAcc > 1) simAcc = 0;
  gl.useProgram(P.sim.p);
  gl.uniform1i(P.sim.u.uNC, nCut);
  if (nCut) {
    gl.uniform4fv(P.sim.u.uCut, CUT);
    gl.uniform2fv(P.sim.u.uCutV, CUTV);
  }
  for (let i = 0; i < n; i++) simPass(P.sim);
  simPass(P.grad);
}
// Readback is asynchronous: a fence marks when the pixels are ready.
function pollProbe() {
  if (!fence) return false;
  const st = gl.clientWaitSync(fence, 0, 0);
  if (st === gl.TIMEOUT_EXPIRED) return false;
  gl.deleteSync(fence);
  fence = null;
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
  gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, probeData);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  return true;
}
function probe() {
  gl.useProgram(P.probe.p);
  gl.uniform4fv(P.probe.u.uPA, PA);
  gl.uniform1i(P.probe.u.uNP, petals.length);
  gl.uniform4fv(P.probe.u.uOA, OA);
  gl.uniform1i(P.probe.u.uNO, nObj);
  gl.bindFramebuffer(gl.FRAMEBUFFER, probeT.fb);
  gl.viewport(0, 0, probeT.w, 1);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, sim[cur].tex);
  gl.bindVertexArray(vaoEmpty);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  // A fresh buffer per read keeps Chrome's readback path quiet.
  gl.deleteBuffer(pbo);
  pbo = gl.createBuffer();
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
  gl.bufferData(gl.PIXEL_PACK_BUFFER, probeData.byteLength, gl.STREAM_READ);
  gl.readPixels(0, 0, probeT.w, 1, gl.RGBA, gl.FLOAT, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
}
// Foam steps while the water moves and for a while after.
// Old foam clears once, so no ghost lace stays behind.
// The last splashes: place, age and power of each.
const KICKS = new Float32Array(NKICK * 4);
let kickAt = 0;
function shove(x: number, z: number, power: number) {
  KICKS.set([x, z, 0, power], kickAt * 4);
  kickAt = (kickAt + 1) % NKICK;
}
function stepFoam(dt: number) {
  for (let i = 0; i < NKICK; i++) KICKS[i * 4 + 2] += dt;
  // The pollen drifts back for longer than the foam lasts.
  if (simActive || cutters.size) { foamUntil = clock + 8; pollenUntil = clock + Math.min(4.5 / plValues.heal, 60); }
  if (clock >= Math.max(foamUntil, pollenUntil)) {
    if (foamDirty) {
      for (const t of foam) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
      foamDirty = false;
    }
    return;
  }
  const pr = P.foam, dst = foam[fcur ^ 1];
  gl.useProgram(pr.p);
  for (const [name, v] of Object.entries(pollenUniforms(plValues))) gl.uniform4fv(pr.u[name], v);
  gl.uniform1f(pr.u.uDt, dt);
  gl.uniform4fv(pr.u.uKick, KICKS);
  gl.uniform1i(pr.u.uNC, nCut);
  if (nCut) {
    gl.uniform4fv(pr.u.uCut, CUT);
    gl.uniform2fv(pr.u.uCutV, CUTV);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
  gl.viewport(0, 0, dst.w, dst.h);
  gl.disable(gl.BLEND);
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, foam[fcur].tex);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, sim[cur].tex);
  gl.bindVertexArray(vaoEmpty);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  fcur ^= 1;
  foamDirty = true;
}
// A settled pool stops stepping and clears its last ripples.
function settle() {
  simActive = false;
  for (const t of sim) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  probeData.fill(0);
}
function packPetals() {
  petals.forEach((p, i) => {
    PA[i * 4] = p.x; PA[i * 4 + 1] = p.z; PA[i * 4 + 2] = Math.cos(p.a); PA[i * 4 + 3] = Math.sin(p.a);
    PB[i * 4] = p.L; PB[i * 4 + 1] = p.Wd; PB[i * 4 + 2] = p.type; PB[i * 4 + 3] = p.hue;
  });
}
// Each thing packs its centre, scale, shape and rotation.
let nObj = 0;
const backOut = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
function packObjs() {
  nObj = Math.min(objs.length, NOB);
  for (let i = 0; i < nObj; i++) {
    const o = objs[i], K = o.K, sc = o.s * backOut(o.grow) * (o.dying ? Math.max(0, o.die) ** 1.5 : 1);
    OA.set([o.x, o.y, o.z, Math.max(sc, 0.001)], i * 4);
    OB.set([K.type, K.bound, 0, 0], i * 4);
    qmat(o.q, OR, i * 9);
  }
}
function packParts() {
  const n = Math.min(parts.length, MAXP);
  for (let i = 0; i < n; i++) {
    const p = parts[i], j = i * 6;
    PBUF[j] = p.x; PBUF[j + 1] = p.y; PBUF[j + 2] = p.z; PBUF[j + 3] = p.r;
    PBUF[j + 4] = p.kind;
    PBUF[j + 5] = Math.min(1, p.age / 0.04) * (p.kind ? 0.9 : 1);
  }
  return n;
}
const ease = (t: number) => t * t * (3 - 2 * t);
/* ---------- the bounced light ---------- */
const mix3 = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], t));
let giAsked = false;
async function setGi(id: string) {
  giModel = id;
  ui.setting('gi-model')?.set(id);
  if (id === 'rays' && !giAsked) {
    giAsked = true;
    const off = () => { rays = null; gathering = giAsked = false; void setGi('off'); };
    rays = await makePoolRays(gl, { values: giValues, absorb: [0.85, 0.19, 0.11], paint: PAL, lost: off }).catch(err => { console.error(err); return null; });
    if (!rays) off();
  }
  wake();
}
function bounce(dt: number) {
  const to = rays && giModel === 'rays' ? 1 : 0;
  giK = reduce || dt === 0 ? (dt ? to : giK) : to > giK ? Math.min(to, giK + dt / 0.6) : Math.max(to, giK - dt / 0.6);
  gathering = false;
  if (!rays || !to) return;
  const pl = POOLS[poolId];
  gathering = rays.frame({
    px: PX, pz: PZ, depth: DEPTH, shape, tile: TILE, lampZ, calm: cs.calm,
    sun: now.sunW as Vec3, sky: now.amb as Vec3, lamp: mul(PAL.LAMPC, ease(lampK)) as Vec3,
    tileA: linFit(pl.tiles[0]), tileB: linFit(pl.tiles[1]), grout: linFit(pl.grout),
    count: nObj, at: OA, kind: OB, turn: OR,
  });
}
function render(dt: number) {
  packPetals();
  packObjs();
  if (simActive) simulate(dt);
  if (simActive && !fence) probe();
  stepFoam(dt);
  cs.values.disp = csValues.disp * now.low;
  cs.draw({ area: [PX, PZ], depth: DEPTH, light: now.key, host: ({ u }) => {
    gl.uniform1f(u.uT, swellT);
    gl.uniform4fv(u.uPA, PA);
    gl.uniform4fv(u.uPB, PB);
    gl.uniform1i(u.uNP, petals.length);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, foam[fcur].tex);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sim[cur].tex);
  } });
  bounce(dt);
  gl.useProgram(P.view.p);
  lightU(P.view);
  for (const [name, v] of Object.entries({ ...litterUniforms(ltValues), ...pollenUniforms(plValues) })) gl.uniform4fv(P.view.u[name], v);
  gl.uniform3fv(P.view.u.uSun, now.key);
  gl.uniform3fv(P.view.u.uSunD, now.sun);
  gl.uniform3fv(P.view.u.uMoonD, now.moon);
  for (const [name, key] of SKY_U) gl.uniform3fv(P.view.u[name], now.sky[key]);
  gl.uniform1f(P.view.u.uDark, now.dark);
  gl.uniform1f(P.view.u.uGiOn, rays ? ease(giK) : 0);
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, rays?.map?.tex ?? null);
  gl.uniform2f(P.view.u.uRes, canvas.width, canvas.height);
  gl.uniform1f(P.view.u.uSeed, (clock * 61.7) % 97);
  gl.uniform1f(P.view.u.uT, swellT);
  // The march runs only while the water stands tall.
  const hTop = simActive ? probeData[EI + 2] : 0;
  gl.uniform1f(P.view.u.uHmax, Math.max(cutGlow, hTop > 0.004 ? hTop * 1.5 + 0.002 : 0));
  gl.uniform4fv(P.view.u.uPA, PA);
  gl.uniform4fv(P.view.u.uPB, PB);
  gl.uniform1i(P.view.u.uNP, petals.length);
  gl.uniform4fv(P.view.u.uOA, OA);
  gl.uniform4fv(P.view.u.uOB, OB);
  gl.uniformMatrix3fv(P.view.u.uOR, false, OR);
  gl.uniform1i(P.view.u.uNO, nObj);
  gl.uniform3fv(P.view.u.uRl, cs.calm);
  cs.bind(P.view, 1);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, sim[cur].tex);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.bindVertexArray(vaoEmpty);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  // Spray and bubbles blend over the finished view.
  const np = packParts();
  if (np) {
    gl.useProgram(P.part.p);
    gl.uniform2f(P.part.u.uRes, canvas.width, canvas.height);
    lightU(P.part);
    gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, PBUF, 0, np * 6);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(vaoPart);
    gl.drawArrays(gl.POINTS, 0, np);
    gl.disable(gl.BLEND);
  }
  gl.bindVertexArray(null);
}

/* ---------- floaters: the shared Leaf litter ---------- */
// The kinds are LITTER_KINDS, by number.
// Each kind gives a length and a width in world units.
const FLOAT_KIND: ((R: () => number) => Vec2)[] = [
  // Beech, willow, maple, twig: half the length.
  R => { const l = 0.074 + 0.014 * R(); return [l, l]; },
  R => { const l = 0.086 + 0.016 * R(); return [l, l]; },
  R => { const l = 0.08 + 0.016 * R(); return [l, l]; },
  R => { const l = 0.07 + 0.035 * R(); return [l, l]; },
  // A petal, a maple key, a bark chip, then a bee.
  R => { const l = 0.048 + 0.01 * R(); return [l, l]; },
  R => { const l = 0.05 + 0.008 * R(); return [l, l]; },
  R => { const l = 0.018 + 0.016 * R(); return [l, l]; },
  R => { const l = 0.03 + 0.004 * R(); return [l, l]; },
];
function seedPetals() {
  petals.length = 0;
  const R = rng(Math.floor(Math.random() * 1e9)), types = [0, 1, 2, 4, 4, 3, 3, 5, 5, 6, 6, 6, 6, 7];
  types.forEach((type, i) => {
    let x = 0, z = 0;
    for (let tries = 0; tries < 80; tries++) {
      x = (R() * 2 - 1) * PX;
      z = (R() * 2 - 1) * PZ;
      if (poolSd(x, z) < -0.2 && !petals.some(p => Math.hypot(p.x - x, p.z - z) < 0.22)) break;
    }
    const [L0, W0] = FLOAT_KIND[type](R);
    petals.push({ x, z, vx: 0, vz: 0, a: R() * TAU, w: 0, L0, W0, L: L0 * petalScale, Wd: W0 * petalScale, type, hue: R(), seed: i * 1.7 });
  });
}
const SLOPE_G = 2.2;
function stepPetals(dt: number) {
  petals.forEach((p, i) => {
    // Floaters slide down ripple slopes; still water holds them still.
    let ax = -SLOPE_G * probeData[i * 4 + 2], az = -SLOPE_G * probeData[i * 4 + 3];
    // Walls push back softly.
    const wd = poolSd(p.x, p.z) + 0.06 + p.L;
    if (wd > 0) { const [gx, gz] = poolGrad(p.x, p.z); ax -= 40 * wd * gx; az -= 40 * wd * gz; }
    p.vx += ax * dt;
    p.vz += az * dt;
    // Thick water drags them to a stop sooner.
    const k = Math.exp(-2.2 * dt), sp = Math.hypot(p.vx, p.vz);
    p.vx *= k * (sp > 1 ? 1 / sp : 1);
    p.vz *= k * (sp > 1 ? 1 / sp : 1);
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.w *= Math.exp(-2.5 * dt);
    p.a += p.w * dt;
  });
  // Floaters nudge each other apart, and floating things push them aside.
  const push = (a: Petal, bx: number, bz: number, lim: number, mb: number) => {
    const dx = a.x - bx, dz = a.z - bz, d = Math.hypot(dx, dz) || 1e-4;
    if (d >= lim) return;
    const k = ((lim - d) / d) * mb * Math.min(1, dt * 20);
    a.x += dx * k;
    a.z += dz * k;
  };
  for (let i = 0; i < petals.length; i++) {
    for (let j = i + 1; j < petals.length; j++) {
      const a = petals[i], b = petals[j], lim = (a.L + b.L) * 0.9, ax = a.x, az = a.z;
      push(a, b.x, b.z, lim, 0.5);
      push(b, ax, az, lim, 0.5);
    }
    for (const o of objs) if (o.K.float && o.f > 0) push(petals[i], o.x, o.z, waterline(o) + petals[i].L * 0.7, 1);
  }
}
const petalsMoving = () => petals.some(p => Math.hypot(p.vx, p.vz) > 0.003 || Math.abs(p.w) > 0.02);

/* ---------- disturbances ---------- */
const later: { at: number; fn: () => void }[] = [];
let clock = 0, lastPoke = 0, raining = false, rainAcc = 0, energy = 0;
const after = (s: number, fn: () => void) => later.push({ at: clock + s, fn });
function runLater() {
  for (let i = later.length - 1; i >= 0; i--) {
    if (later[i].at > clock) continue;
    const fn = later[i].fn;
    later.splice(i, 1);
    fn();
  }
}
function poke() {
  if (!simActive) { simActive = true; simAcc = 0; }
  lastPoke = clock;
  wake();
}
const STR = 3;
const inX = (x: number) => clamp(x, -PX + 0.01, PX - 0.01), inZ = (z: number) => clamp(z, -PZ + 0.01, PZ - 0.01);
// Thick water cannot hold a ripple finer than a few cells.
function addDrop(x: number, z: number, r: number, s: number) {
  dropQ.push(inX(x), inZ(z), Math.max(r, 3 * CELL), s * STR);
  poke();
}
// The ring reaches each floater and floating thing and shoves it outward.
function kick(x: number, z: number, power: number) {
  shove(x, z, clamp(power * 8));
  for (const p of [...petals, ...objs.filter(o => o.K.float)]) {
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1e-3;
    if (d < 0.02) continue;
    const m = (power * Math.exp(-d / 0.5)) / (0.12 + d) * (p.K ? 0.6 : 1);
    after(d / WAVE_C, () => {
      p.vx += (dx / d) * m;
      p.vz += (dz / d) * m;
      if (p.w != null && !p.K) p.w += (Math.random() - 0.5) * m * 8;
    });
  }
}
// Sound pans with where a thing sits on screen.
const pan = (x: number, z = 0) => clamp(project(x, 0, z)[0], -1, 1);
function raindrop() {
  let x = 0, z = 0;
  for (let i = 0; i < 6; i++) { x = rand(-1, 1) * PX; z = rand(-1, 1) * PZ; if (poolSd(x, z) < 0) break; }
  addDrop(x, z, 0.014, -0.0042 * rand(0.6, 1.3));
  shove(x, z, 0.12);
  if (Math.random() < 0.55) tick(pan(x, z));
}
/* ---------- cutting: a press opens a hole, a drag ploughs a trench ---------- */
// Radius and depth are world units; the pool is 0.45 deep.
interface Cutter { x: number; z: number; tx: number; tz: number; vx: number; vz: number; k: number; sp: number }
const CUT_R = 0.055, CUT_D = 0.085, NCUT = 4;
const cutters = new Map<number, Cutter>(), CUT = new Float32Array(NCUT * 4), CUTV = new Float32Array(NCUT * 2);
let nCut = 0, cutGlow = 0, swishOn = false;
function startCut(id: number, x: number, z: number) {
  if (cutters.size >= NCUT) return;
  const [cx, cz] = inPool(x, z, 0.01);
  cutters.set(id, { x: cx, z: cz, tx: x, tz: z, vx: 0, vz: 0, k: 0, sp: 0 });
  plop(pan(x, z), 0.75);
  poke();
}
// The hole collapses: a gulp, a rebound and a few bubbles.
function endCut(id: number) {
  const c = cutters.get(id);
  if (!c) return;
  cutters.delete(id);
  plop(pan(c.x, c.z), 0.95);
  for (let i = 0; i < 6; i++) bubble(c.x + rand(-0.03, 0.03), -rand(0.02, 0.09), c.z + rand(-0.03, 0.03), rand(0.004, 0.009));
  poke();
}
function stepCuts(dt: number) {
  let fast = 0;
  nCut = 0;
  for (const c of cutters.values()) {
    const ox = c.x, oz = c.z;
    // The blade lags the finger a touch, so quick strokes stay smooth.
    const f = 1 - Math.exp(-dt * 40);
    [c.x, c.z] = inPool(lerp(c.x, c.tx, f), lerp(c.z, c.tz, f), 0.01);
    const vx = dt > 0 ? (c.x - ox) / dt : 0, vz = dt > 0 ? (c.z - oz) / dt : 0;
    c.vx = lerp(c.vx, vx, 0.3);
    c.vz = lerp(c.vz, vz, 0.3);
    c.sp = Math.hypot(c.vx, c.vz);
    c.k = Math.min(1, c.k + dt / (reduce ? 0.05 : 0.14));
    fast = Math.max(fast, c.sp);
    const vs = Math.min(1, 0.6 / Math.max(c.sp, 1e-3)), r = CUT_R * petalScale;
    CUT.set([c.x, c.z, r, CUT_D * c.k], nCut * 4);
    CUTV.set([c.vx * vs, c.vz * vs], nCut * 2);
    nCut++;
    // A fast blade throws spray off both cheeks of the trench.
    if (c.sp > 0.35 && !reduce) {
      const n = Math.min(6, Math.floor(c.sp * dt * 90 + Math.random()));
      const ux = c.vx / c.sp, uz = c.vz / c.sp;
      for (let i = 0; i < n; i++) {
        const side = Math.random() < 0.5 ? -1 : 1, out = rand(0.25, 0.55) * Math.min(c.sp, 2);
        spray(c.x + ux * r * 0.8 - uz * side * r * 0.9, c.z + uz * r * 0.8 + ux * side * r * 0.9,
          -uz * side * out + ux * c.sp * 0.25, rand(0.35, 0.8) * Math.min(c.sp, 1.6), ux * side * out + uz * c.sp * 0.25, rand(0.003, 0.007));
      }
      if (Math.random() < dt * c.sp * 6) bubble(c.x - ux * r, -rand(0.01, 0.06), c.z - uz * r, rand(0.003, 0.007));
    }
    // The blade shoves floaters and floating things aside.
    for (const p of [...petals, ...objs.filter(o => o.K.float && o.f > 0)]) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1e-3, R = r * 1.6 + (p.L || waterline(p as PoolObj));
      if (d >= R) continue;
      const w = (1 - d / R) ** 2;
      p.vx += ((dx / d) * 1.2 + c.vx * 0.6 - p.vx * 0.5) * w;
      p.vz += ((dz / d) * 1.2 + c.vz * 0.6 - p.vz * 0.5) * w;
      if (p.w != null && !p.K) p.w += (dx * c.vz - dz * c.vx) * w * 40;
    }
  }
  if (nCut) { cutGlow = CUT_D * 1.35; poke(); }
  else cutGlow *= Math.exp(-dt / 1.2);
  // The hiss follows the fastest blade, and falls silent once.
  if ((nCut || swishOn) && voices() && V && kit.ac) {
    const e = nCut ? clamp(fast / 1.6) : 0, t = kit.ac.currentTime;
    V.swishG.gain.setTargetAtTime(0.16 * e * e + (nCut ? 0.012 : 0), t, 0.05);
    V.swishF.frequency.setTargetAtTime(380 + 1500 * e, t, 0.06);
    swishOn = nCut > 0;
  }
}
/* ---------- orbit: the view turns around the pool ---------- */
// A drag on the deck, or a right drag, turns and tilts the view. Shift and a drag move it.
// A let-go keeps a little spin that slows to a stop.
let turn: { id: number; x: number; y: number; t: number; v: number; slide: boolean } | null = null, spin = 0;
// The hand sets the goal; the camera follows on a spring with no overshoot.
const CAM_KEYS: CamKey[] = ['yaw', 'tilt', 'zoom', 'x', 'z'];
const goal: Record<CamKey, number> = { yaw: 0, tilt: TILT, zoom: 1, x: 0, z: 0 }, rate: Record<CamKey, number> = { yaw: 0, tilt: 0, zoom: 0, x: 0, z: 0 };
let camMoves = false;
function steer() {
  goal.tilt = clamp(goal.tilt, TILT_MIN, tiltMax());
  goal.zoom = clamp(goal.zoom, ZOOM_MIN, ZOOM_MAX);
  // Close up, the view reaches the pool's edge; far out, it stays on the centre.
  const r = Math.hypot(goal.x, goal.z);
  if (r > 1e-6) {
    const k = Math.min(1, edgeAlong(goal.x / r, goal.z / r, 0) * (ZOOM_MAX - goal.zoom) / (ZOOM_MAX - ZOOM_MIN) / r);
    goal.x *= k;
    goal.z *= k;
  }
  camMoves = true;
  wake();
}
// The ground follows the hand; dx and dy are stage pixels.
function slideView(dx: number, dy: number) {
  const kx = (2 * cam.dist * cam.tx) / W, ky = (2 * cam.dist * cam.ty) / H / Math.max(Math.cos(cam.tilt), 0.3);
  const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
  goal.x -= dx * kx * c + dy * ky * s;
  goal.z += dx * kx * s - dy * ky * c;
  steer();
}
function aim() {
  frameCam(aspect);
  if (ready) camUniforms();
  showCam();
}
function stepCam(dt: number) {
  if (spin && !turn) {
    goal.yaw += spin * dt;
    spin *= Math.exp(-3.5 * dt);
    if (Math.abs(spin) < 0.01) spin = 0;
    camMoves = true;
  }
  if (!camMoves || !dt) return;
  // Firm under the hand, soft after it.
  const w = turn || pinch ? 22 : 9, q = Math.exp(-w * dt);
  camMoves = spin !== 0;
  for (const k of CAM_KEYS) {
    const d = cam[k] - goal[k], j = (rate[k] + w * d) * dt;
    cam[k] = goal[k] + (d + j) * q;
    rate[k] = (rate[k] - w * j) * q;
    if (reduce || (Math.abs(cam[k] - goal[k]) < 1e-4 && Math.abs(rate[k]) < 1e-3)) { cam[k] = goal[k]; rate[k] = 0; }
    else camMoves = true;
  }
  aim();
}
// The Dev rows show where the camera goes.
const deg = (a: number) => Math.round(a / D2R);
function showCam() {
  for (const k of CAM_KEYS) ui.setting(`cam-${k}`)?.set(k === 'yaw' ? deg(Math.atan2(Math.sin(goal.yaw), Math.cos(goal.yaw))) : k === 'tilt' ? deg(goal.tilt) : +goal[k].toFixed(2));
}
camRow = (key, v) => {
  spin = 0;
  if (key === 'fov') cam.fov = v * D2R;
  // The turn takes the short way round.
  else if (key === 'yaw') goal.yaw = v * D2R + TAU * Math.round((goal.yaw - v * D2R) / TAU);
  else goal[key] = key === 'tilt' ? v * D2R : v;
  steer();
};
camHome = () => {
  cam.fov = FOVY;
  ui.setting('cam-fov')?.set(deg(FOVY));
  spin = 0;
  Object.assign(goal, { yaw: baseYaw + TAU * Math.round((goal.yaw - baseYaw) / TAU), tilt: TILT, zoom: 1, x: 0, z: 0 });
  steer();
};
function setRain(v: boolean) {
  raining = v;
  rainB.pressed = v;
  if (v) wake();
}

/* ---------- the hour ---------- */
let clock24 = dayClock({ hour: ui.setting('hour').value as number, wrap: false }), lampK = 0;
function clockHour() { return clock24.target; }
// The sun's path turns about the pool, so 13:00 has the light of NOON_DIR.
const TURN = Math.atan2(NOON_DIR[0], -NOON_DIR[2]) - Math.atan2(dayAt(NOON).sun[0], -dayAt(NOON).sun[2]);
const swing = ([x, y, z]: number[]): Vec3 => [x * Math.cos(TURN) - z * Math.sin(TURN), y, z * Math.cos(TURN) + x * Math.sin(TURN)];
const smooth = (a: number, b: number, x: number) => ease(clamp((x - a) / (b - a)));
// The light that enters calm water, for the height of the sun or the moon.
const enter = (y: number) => ((1 - 0.98 * (1 - y) ** 5) * y) / Math.sqrt(1 - (1 - y * y) / 1.333 ** 2);
// The glow by the sun counts while there is daylight.
const fill = (d: ReturnType<typeof dayAt>) => d.sky.zen.map((v, i) => v + d.sky.mid[i] + d.sky.anti[i] + smooth(0.05, 0.3, d.day) * d.sky.band[i]);
const ratio = (a: number[], b: number[]) => a.map((v, i) => v / b[i]);
const tint = (a: number[], b: number[]) => a.map((v, i) => v * b[i]);
const AT_NOON = dayAt(NOON), NOON_FILL = fill(AT_NOON), NOON_LIGHT = mul(AT_NOON.light, AT_NOON.level);
// The lamps come on just after sunset.
const LAMPS_ON = 0.72;
function lightAt(hour: number) {
  const d = dayAt(hour, { moon: 'high' }), sun = swing(d.sun), moon = swing(d.moon), dark = d.stars;
  const sky = ratio(fill(d), NOON_FILL);
  // The sun has set before the moon gives light, so the key never swings across the sky.
  const byDay = d.sunUp > 0, from = byDay ? sun : moon;
  const key = norm3([from[0], Math.max(from[1], 0.03), from[2]]) as Vec3;
  const sunC = byDay ? mul(tint(PAL.SUN, ratio(mul(d.light, d.level), NOON_LIGHT)), d.sunUp) : mul(PAL.MOON, smooth(0.5, 1, d.night));
  const amb = tint(PAL.AMB, sky), meter = (sun: number[], y: number, a: number[]) => sun[1] * y + a[1];
  const low = Math.min(key[1] / NOON_DIR[1], 1), sunW = mul(sunC, enter(key[1]) / enter(NOON_DIR[1]));
  return {
    sun, moon, key, sunC, sunW, sky: d.sky, dark,
    amb: mix3(amb, PAL.AMBN, dark),
    scat: PAL.SCAT.map((v, i) => v * ((byDay ? 0.6 * sunW[i] / PAL.SUN[i] : 0) + 0.4 * sky[i] * (1 - dark))),
    // The eye opens as the light goes, until the lamps take over.
    expo: lerp(0.8 * Math.min((meter(PAL.SUN, NOON_DIR[1], PAL.AMB) / Math.max(meter(sunC, key[1], amb), 1e-3)) ** 0.45, 3), 1, dark),
    // A low sun or moon shines through more air: its glint and its rainbow edges fade.
    low, glint: byDay ? low : low ** 2.5,
    rim: HD * Math.max(Math.hypot(key[0], key[2]) / key[1] - Math.hypot(NOON_DIR[0], NOON_DIR[2]) / NOON_DIR[1], 0),
    lamps: photocell(1 - d.day, LAMPS_ON, dtValues.cell),
  };
}
let now = lightAt(clock24.hour);
const SKY_U = [['uZen', 'zen'], ['uMid', 'mid'], ['uBand', 'band'], ['uAnti', 'anti']] as const;
function lightU({ u }: ProgramInfo) {
  gl.uniform3fv(u.uSunC, now.sunC);
  gl.uniform3fv(u.uSunW, now.sunW);
  gl.uniform3fv(u.uAmbC, now.amb);
  gl.uniform3fv(u.uScat, now.scat);
  gl.uniform1f(u.uLamp, ease(lampK));
  gl.uniform1f(u.uExpo, now.expo);
  gl.uniform1f(u.uRim, now.rim);
  gl.uniform1f(u.uLow, now.low);
  gl.uniform1f(u.uGlint, now.glint);
}
function relight() {
  now = lightAt(clock24.hour);
  document.documentElement.dataset.time = now.lamps > 0.5 ? 'night' : 'day';
}
// to can pass 24, so the day runs on through midnight.
function setHour(to: number) {
  clock24 = dayClock({ hour: clock24.hour, tau: dtValues.tau, wrap: false });
  clock24.to(to);
  // Reduced motion switches at once.
  if (reduce) clock24.snap();
  relight();
  if (reduce) lampK = now.lamps;
  wake();
}
function stepHour(dt: number) {
  if (clock24.moving) {
    if (!clock24.step(dt)) clock24.snap();
    relight();
  }
  if (lampK !== now.lamps) lampK = reduce ? now.lamps : now.lamps > lampK ? Math.min(now.lamps, lampK + dt / 0.8) : Math.max(now.lamps, lampK - dt / 0.8);
}
// N runs the day on to midnight or to noon.
function nextHour() {
  const h = clock24.target, to = h >= 6 && h < 18 ? MIDNIGHT : NOON;
  ui.setting('hour').set(to);
  setHour(to > clock24.hour ? to : to + 24);
}
relight();
lampK = now.lamps;

/* ---------- thrown things ---------- */
// Sizes are world units; density is relative to the water.
const G = 4.5, HOV = 0.3, CAP = 8, E_REF = 0.016, KD = 0.32;
const KIND = {
  ball: { type: 0, size: 1, bound: 0.062, rho: 0.3, vol: (4 / 3) * Math.PI * 0.058 ** 3, lo: 0.058, hi: 0.058, foot: 0.058, float: true },
  anvil: { type: 1, size: 1.15, bound: 0.16, rho: 7.8, vol: 1.0e-3, lo: 0.056, hi: 0.048, foot: 0.12, float: false },
  bell: { type: 2, size: 1.15, bound: 0.1, rho: 7.2, vol: 5.4e-4, lo: 0.04, hi: 0.092, foot: 0.058, float: false },
};
let thing: ThingId = savedThing, mode: 'throw' | 'cut' = 'throw', objMoving = false;
// Picks a thing to throw, or 'cut'.
function setTool(v: string) {
  mode = v === 'cut' ? 'cut' : 'throw';
  if (mode === 'throw') { thing = v as ThingId; store.set(THING_KEY, v); }
  store.set(MODE_KEY, mode);
  document.documentElement.dataset.mode = mode;
  if (ui.choice) ui.choice.set(v);
}
setTool(savedTool);

/* quaternions: [w, x, y, z] */
const qmul = (a: Vec4, b: Vec4): Vec4 => [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
const qaxis = (ax: Vec3, a: number): Vec4 => { const s = Math.sin(a / 2); return [Math.cos(a / 2), ax[0] * s, ax[1] * s, ax[2] * s]; };
function qint(q: Vec4, w: Vec3, dt: number) {
  const d = qmul([0, w[0], w[1], w[2]], q);
  for (let i = 0; i < 4; i++) q[i] += 0.5 * dt * d[i];
  const l = Math.hypot(...q);
  for (let i = 0; i < 4; i++) q[i] /= l;
}
// The matrix goes out column by column for GLSL.
function qmat(q: Vec4, out: Float32Array, o: number) {
  const [w, x, y, z] = q;
  out[o] = 1 - 2 * (y * y + z * z); out[o + 1] = 2 * (x * y + w * z); out[o + 2] = 2 * (x * z - w * y);
  out[o + 3] = 2 * (x * y - w * z); out[o + 4] = 1 - 2 * (x * x + z * z); out[o + 5] = 2 * (y * z + w * x);
  out[o + 6] = 2 * (x * z + w * y); out[o + 7] = 2 * (y * z - w * x); out[o + 8] = 1 - 2 * (x * x + y * y);
}
const upOf = ([w, x, y, z]: Vec4): Vec3 => [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)];
// A ball's waterline circle; other things use their footprint.
function waterline(o: PoolObj) {
  const s = o.s;
  if (!o.K.float) return o.K.foot * s * 0.8;
  const r = 0.058 * s;
  return Math.sqrt(Math.max(r * r - o.y * o.y, (r * 0.4) ** 2));
}
// Tall phone pools draw things a little larger, like the floaters.
function makeObj(kind: ThingId, x: number, z: number): PoolObj {
  const yaw = rand(0, TAU);
  return {
    K: KIND[kind], s: KIND[kind].size * petalScale, x, y: HOV, z, vx: 0, vy: 0, vz: 0, q: qaxis([0, 1, 0], yaw), w: [0, 0, 0], yaw,
    held: null, tx: x, tz: z, hist: [], wet: false, f: 0, vsub: 0, floor: false,
    grow: 0, die: 1, dying: false, bub: 0, gurg: 0, born: clock,
  };
}
function retire(o: PoolObj) {
  if (o.dying) return;
  o.dying = true;
  // A sunk thing lets go of its last air as it goes.
  if (o.y < -0.05) {
    for (let i = 0; i < 6; i++) bubble(o.x + rand(-0.03, 0.03), o.y + rand(0, 0.04), o.z + rand(-0.03, 0.03), rand(0.004, 0.009));
    gurgle(pan(o.x, o.z), 0.7);
  }
}
// Over the cap, the oldest thing sinks away.
function addObj(o: PoolObj) {
  const alive = objs.filter(p => !p.dying);
  if (alive.length >= CAP) retire(alive.find(p => p.held == null) || alive[0]);
  while (objs.length >= NOB) objs.splice(Math.max(0, objs.findIndex(p => p.dying)), 1);
  objs.push(o);
  wake();
}
function release(o: PoolObj, vx: number, vz: number) {
  const K = o.K, sp = Math.hypot(vx, vz);
  o.held = null;
  o.vx = vx;
  o.vz = vz;
  // A real flick lobs the thing up a little.
  o.vy = sp > 0.5 ? Math.min(0.9, sp * 0.3) : 0;
  const tum = K.float ? 3 : 0.3 + sp * 1.2;
  o.w = [rand(-1, 1) * tum, rand(-1, 1) * tum * 0.6, rand(-1, 1) * tum];
  wake();
}
function holdStep(o: PoolObj, dt: number) {
  const R = o.K.foot * o.s;
  const [tx, tz] = inPool(o.tx, o.tz, R);
  const k = 1 - Math.exp(-28 * dt), nx = o.x + (tx - o.x) * k, nz = o.z + (tz - o.z) * k;
  if (dt > 0) {
    o.vx = lerp(o.vx, (nx - o.x) / dt, 0.4);
    o.vz = lerp(o.vz, (nz - o.z) / dt, 0.4);
  }
  o.x = nx;
  o.z = nz;
  o.y = HOV + 0.006 * Math.sin(clock * 5 + o.born);
  o.vy = 0;
  // The held thing leans into its motion; a ball spins slowly.
  const sp = Math.hypot(o.vx, o.vz), lean = Math.min(0.45, sp * 0.16);
  if (o.K.float) o.yaw += dt * 0.8;
  o.q = qmul(sp > 1e-4 ? qaxis([o.vz / sp, 0, -o.vx / sp], lean) : [1, 0, 0, 0], qaxis([0, 1, 0], o.yaw));
}
// The splash scales with the energy the thing brings in.
function impact(o: PoolObj) {
  const K = o.K, s = o.s, m = K.rho * K.vol * s ** 3, v = Math.hypot(o.vx, o.vy, o.vz);
  const S = clamp((0.5 * m * v * v / E_REF) ** 0.35, 0.06, 1.5);
  splash(o.x, o.z, S, K.foot * s * (K.float ? 1 : 0.6), o);
}
function splash(x: number, z: number, S: number, r: number, o: PoolObj) {
  const k = S / 1.5;
  // A crater opens, then the water rebounds into a jet.
  addDrop(x, z, lerp(0.045, 0.14, k), -lerp(0.003, 0.02, k));
  after(lerp(0.1, 0.22, k), () => {
    addDrop(x, z, lerp(0.025, 0.055, k), lerp(0.002, 0.011, k));
    column(x, z, S);
  });
  // The crown throws droplets out and up.
  const n = Math.round(6 + 80 * k);
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), rr = r * rand(0.7, 1.1), out = rand(0.2, 0.85) * (0.45 + k), up = rand(0.5, 1.5) * (0.6 + 0.9 * k);
    spray(x + Math.cos(a) * rr, z + Math.sin(a) * rr, Math.cos(a) * out + o.vx * 0.25, up, Math.sin(a) * out + o.vz * 0.25, rand(0.003, 0.008) * (0.8 + 0.6 * k));
  }
  // Air dragged under comes back up as bubbles.
  const nb = Math.round(3 + 30 * k);
  for (let i = 0; i < nb; i++) bubble(x + rand(-r, r), -rand(0.01, 0.06 + 0.12 * k), z + rand(-r, r), rand(0.003, 0.011));
  kick(x, z, 0.025 + 0.1 * k);
  if (S < 0.55) plop(pan(x, z), clamp(lerp(0.3, 1, S / 0.55)));
  else sploosh(pan(x, z), S);
}
// The rebound jet: a narrow column of heavier drops.
function column(x: number, z: number, S: number) {
  const k = S / 1.5, n = Math.round(2 + 46 * k * k);
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), out = rand(0, 0.16);
    spray(x + rand(-0.01, 0.01), z + rand(-0.01, 0.01), Math.cos(a) * out, rand(0.7, 1.05) * (0.8 + 1.6 * k), Math.sin(a) * out, rand(0.004, 0.011) * (0.8 + 0.5 * k));
  }
}
// Iron lands on tile: the floor puffs out a few bubbles.
function landed(o: PoolObj, v: number) {
  const n = Math.round(3 + 8 * clamp(v / 0.5));
  for (let i = 0; i < n; i++) bubble(o.x + rand(-0.05, 0.05), -DEPTH + 0.02, o.z + rand(-0.05, 0.05), rand(0.003, 0.007));
}
function stepObjs(dt: number) {
  objMoving = false;
  for (let i = objs.length - 1; i >= 0; i--) {
    const o = objs[i], K = o.K, s = o.s;
    o.grow = Math.min(1, o.grow + dt / 0.22);
    if (o.grow < 1) objMoving = true;
    if (o.dying) {
      o.die -= dt / 0.45;
      objMoving = true;
      if (o.die <= 0) { objs.splice(i, 1); continue; }
    }
    if (o.held != null) { holdStep(o, dt); objMoving = true; continue; }
    // The probe lags a frame or two; the heights are tiny.
    const pi = (NPM + i) * 4, hw = simActive && i < NOB ? probeData[pi] : 0;
    const gx = simActive && i < NOB ? probeData[pi + 2] : 0, gz = simActive && i < NOB ? probeData[pi + 3] : 0;
    let f;
    // A ball floats on level water.
// Its own dent must not sink it.
    if (K.float) {
      const r = 0.058 * s, h = clamp(-(o.y - r), 0, 2 * r);
      f = (h * h * (3 * r - h)) / (4 * r * r * r);
    } else f = clamp((hw - (o.y - K.lo * s)) / ((K.lo + K.hi) * s), 0, 1);
    if (f > 0 && !o.wet) { o.wet = true; impact(o); }
    else if (f === 0 && o.wet && o.y - K.lo * s > hw + 0.02) o.wet = false;
    o.f = f;
    // Displaced water leaves as a ring.
    const vsub = f * K.vol * s ** 3, dV = vsub - o.vsub;
    o.vsub = vsub;
    if (Math.abs(dV) > 4e-7 && !o.dying) {
      const R = Math.max(waterline(o) * 1.3, 3 * CELL);
      dropQ.push(inX(o.x), inZ(o.z), R, (-dV / (0.934 * R * R)) * KD);
      poke();
    }
    // Gravity, buoyancy and thick-water drag.
    const sp = Math.hypot(o.vx, o.vy, o.vz);
    const ay = -G + (G * f) / K.rho;
    const dragV = f * (K.float ? 8 + 4 * sp : 2.5 + 13 * sp), dragH = f * (K.float ? 2 + 2 * sp : 2.5 + 13 * sp);
    o.vy = (o.vy + ay * dt) * Math.exp(-dragV * dt);
    const ax = K.float ? -2.2 * gx * f : 0, az = K.float ? -2.2 * gz * f : 0;
    o.vx = (o.vx + ax * dt) * Math.exp(-dragH * dt);
    o.vz = (o.vz + az * dt) * Math.exp(-dragH * dt);
    if (o.floor) { const kf = Math.exp(-7 * dt); o.vx *= kf; o.vz *= kf; }
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.z += o.vz * dt;
    // Heavy things come to rest on the floor, upright.
    if (!K.float) {
      const u = upOf(o.q), lo = K.lo * s * Math.abs(u[1]) + K.foot * s * 0.7 * Math.sqrt(Math.max(0, 1 - u[1] * u[1]));
      const yf = -DEPTH + lo;
      if (o.y <= yf) {
        o.y = yf;
        if (o.vy < -0.1) { clank(pan(o.x, o.z), -o.vy, K.type); landed(o, -o.vy); o.vy *= -0.12; }
        else o.vy = Math.max(o.vy, 0);
        o.floor = true;
      } else if (o.y > yf + 0.004) o.floor = false;
    }
    // Walls keep everything inside the pool.
    const R = K.foot * s, wd = poolSd(o.x, o.z) + R;
    if (wd > 0) {
      const [gx, gz] = poolGrad(o.x, o.z), vn = o.vx * gx + o.vz * gz;
      o.x -= gx * wd;
      o.z -= gz * wd;
      if (vn > 0) { o.vx -= 1.35 * vn * gx; o.vz -= 1.35 * vn * gz; }
    }
    // Water damps spin, a ball rolls with its drift, iron stands up.
    const w = o.w;
    if (f > 0) {
      const kw = Math.exp(-(K.float ? 2.5 : 5) * f * dt);
      w[0] *= kw; w[1] *= kw; w[2] *= kw;
      if (K.float) {
        const r = 0.058 * s, m = 1 - Math.exp(-3 * dt);
        w[0] += (o.vz / r - w[0]) * m;
        w[2] += (-o.vx / r - w[2]) * m;
      } else {
        const u = upOf(o.q), kr = o.floor ? 90 : 30;
        w[0] += -u[2] * kr * dt;
        w[2] += u[0] * kr * dt;
      }
    }
    if (o.floor) { const kw = Math.exp(-10 * dt); w[0] *= kw; w[1] *= kw; w[2] *= kw; }
    qint(o.q, w, dt);
    // A sinking thing trails bubbles and gurgles.
    if (!K.float && o.y < -0.03 && !o.floor && !o.dying) {
      const rate = clamp(-o.vy / 0.4, 0, 1.5);
      o.bub += dt * 36 * rate;
      while (o.bub >= 1) {
        o.bub--;
        bubble(o.x + rand(-0.03, 0.03), o.y + K.hi * s * rand(0.2, 1), o.z + rand(-0.03, 0.03), rand(0.0025, 0.008));
      }
      o.gurg -= dt;
      if (rate > 0.25 && o.gurg <= 0) { o.gurg = rand(0.08, 0.22); gurgle(pan(o.x, o.z), rand(0.3, 0.9)); }
    }
    const still = Math.hypot(o.vx, o.vy, o.vz) < 0.004 && Math.hypot(...w) < 0.03;
    if (!still || (!K.float && !o.floor) || (K.float && f === 0)) objMoving = true;
  }
  // Things push each other apart where they overlap.
  for (let i = 0; i < objs.length; i++) {
    for (let j = i + 1; j < objs.length; j++) {
      const a = objs[i], b = objs[j];
      if (a.held != null || b.held != null || a.dying || b.dying) continue;
      const ra = a.K.foot * a.s, rb = b.K.foot * b.s;
      const ha = (a.K.lo + a.K.hi) * a.s, hb = (b.K.lo + b.K.hi) * b.s;
      if (Math.abs(a.y - b.y) > (ha + hb) * 0.5) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-4, lim = (ra + rb) * 0.85;
      if (d >= lim) continue;
      const nx = dx / d, nz = dz / d, k = (lim - d) * 0.5;
      a.x -= nx * k; a.z -= nz * k;
      b.x += nx * k; b.z += nz * k;
      const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (rv < 0) {
        a.vx += nx * rv * 0.6; a.vz += nz * rv * 0.6;
        b.vx -= nx * rv * 0.6; b.vz -= nz * rv * 0.6;
      }
      objMoving = true;
    }
  }
}

/* ---------- spray and bubbles ---------- */
interface SprayPart { kind: 0; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; age: number; seed: number }
interface BubblePart { kind: 1; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; r0: number; age: number; seed: number }
type Part = SprayPart | BubblePart;
const parts: Part[] = [];
function spray(x: number, z: number, vx: number, vy: number, vz: number, r: number) {
  if (parts.length >= MAXP) parts.shift();
  parts.push({ kind: 0, x, y: 0.004, z, vx, vy, vz, r, age: 0, seed: 0 });
}
function bubble(x: number, y: number, z: number, r: number) {
  if (parts.length >= MAXP) parts.shift();
  parts.push({ kind: 1, x, y: Math.max(y, -DEPTH + r), z, vx: rand(-0.05, 0.05), vy: 0, vz: rand(-0.05, 0.05), r, r0: r, age: 0, seed: rand(0, TAU) });
}
function stepParts(dt: number) {
  let drops = 0;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.age += dt;
    if (p.kind === 0) {
      p.vy -= G * dt;
      const k = Math.exp(-0.5 * dt);
      p.vx *= k;
      p.vz *= k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (Math.abs(p.x) > PX) { p.x = Math.sign(p.x) * PX; p.vx *= -0.3; }
      if (Math.abs(p.z) > PZ) { p.z = Math.sign(p.z) * PZ; p.vz *= -0.3; }
      // A droplet falls back: a tiny ring and sometimes a plink.
      if (p.y < 0 && p.vy < 0) {
        if (drops < 10 && Math.random() < 0.5) { dropQ.push(inX(p.x), inZ(p.z), Math.max(p.r * 3, 3 * CELL), -0.0016 * STR * (p.r / 0.007)); drops++; }
        if (Math.random() < 0.12) tick(pan(p.x, p.z), rand(0.3, 0.9));
        parts.splice(i, 1);
        continue;
      }
    } else {
      // A bubble rises at a speed set by its size.
// It wobbles as it goes.
      const rise = 0.14 + p.r * 16;
      p.vy += (rise - p.vy) * (1 - Math.exp(-5 * dt));
      const k = Math.exp(-3 * dt);
      p.vx *= k;
      p.vz *= k;
      p.x += (p.vx + Math.sin(p.age * 9 + p.seed) * 0.03) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + Math.cos(p.age * 7 + p.seed) * 0.03) * dt;
      p.r = Math.min(p.r * (1 + 0.12 * dt), p.r0 * 1.35);
      if (p.y > -p.r) {
        if (drops < 10 && Math.random() < 0.6) { dropQ.push(inX(p.x), inZ(p.z), 3 * CELL, 0.001 * STR); drops++; }
        if (Math.random() < 0.18) gurgle(pan(p.x, p.z), clamp(p.r / 0.011));
        parts.splice(i, 1);
        continue;
      }
    }
    if (p.age > 7) parts.splice(i, 1);
  }
  if (drops) poke();
}

/* ---------- one loop: it runs only while something moves ---------- */
// The canvas starts small and grows once this many frames draw with no lost context.
const CLEAN_FRAMES = 60;
let warm = false;
let raf = 0, inFrame = false, running = false, onScreen = false, lastDraw = 0, drawn = 0, slowN = 0, busyN = 0, lowDpr = false, quiet = 0;
let W = 0, H = 0;
const busy = () => simActive || raining || objMoving || holds.size > 0 || parts.length > 0 || turn || camMoves || cutters.size > 0 || clock < foamUntil || later.length > 0
  || dropQ.length > 0 || segQ.length > 0 || clock24.moving || lampK !== now.lamps;
function wake() {
  // A frame in progress schedules its own successor.
  if (!running || !ready || raf || inFrame) return;
  lastDraw = performance.now();
  raf = requestAnimationFrame(frame);
}
let settled = true;
const drifting = () => !reduce;
function frame(now: number) {
  raf = 0;
  if (!running || !ready) return;
  const lively = busy() || petalsMoving();
  // A pool that only drifts draws at 30 fps.
  if (!lively && now - lastDraw < 31) { raf = requestAnimationFrame(frame); return; }
  const raw = Math.max(0, (now - lastDraw) / 1000), dt = Math.min(raw, 1 / 20);
  lastDraw = now;
  // Sustained slow frames drop the bounced light, then the pixel ratio, then the grid.
  if (lively && ++busyN > 30) {
    slowN = raw > 0.024 ? slowN + 1 : Math.max(0, slowN - 1);
    if (slowN > 45) {
      slowN = 0;
      busyN = 0;
      if (giModel === 'rays') void setGi('off');
      else if (!lowDpr) { lowDpr = true; fit(); }
      else if (SIMN > 160) { SIMN = 160; layoutPool(aspect); allocPool(); }
    }
  }
  // A thrown error must not leave the loop marked busy forever.
  inFrame = true;
  try {
    step(dt);
    render(dt);
  } finally {
    inFrame = false;
  }
  // The canvas fades in once its first frame is up.
  if (++drawn === 1) { stage('first-frame'); requestAnimationFrame(() => canvas.classList.add('on')); }
  if (!warm && drawn >= CLEAN_FRAMES && !gl.isContextLost()) { warm = true; fit(); }
  const still = !busy() && !petalsMoving();
  if (!still || drifting() || !warm || gathering) raf = requestAnimationFrame(frame);
  // Once the action stops, the sound sleeps; only the drift goes on.
  if (still && !settled) {
    busyN = 0;
    bedLevel(0);
    kit.rest(() => !busy());
  }
  settled = still;
}
function step(dt: number) {
  clock += dt;
  if (!reduce) swellT += dt * DRIFT;
  if (pollProbe()) energy = Math.sqrt(probeData[EI + 1]);
  stepHour(dt);
  runLater();
  if (raining) {
    rainAcc += dt * (reduce ? 6 : 10);
    while (rainAcc >= 1) { rainAcc--; raindrop(); }
  }
  stepCam(dt);
  stepCuts(dt);
  syncClear();
  stepObjs(dt);
  stepParts(dt);
  stepPetals(dt);
  // Lively water slaps the walls now and then.
  if (simActive && energy > 0.03 && Math.random() < dt * clamp(energy * 10, 0, 3)) slap(rand(-0.8, 0.8), clamp(energy * 3, 0.2, 1));
  bedLevel(simActive ? energy : 0);
  // Quiet water for a moment means the ripples have died.
  if (simActive && clock - lastPoke > 0.8 && !dropQ.length && !segQ.length) {
    quiet = energy < 0.005 && probeData[EI + 2] < 0.0008 ? quiet + dt : 0;
    if (quiet > 0.5) { settle(); quiet = 0; energy = 0; }
  }
}
// Off screen or hidden, the pool pauses and goes quiet.
function sync() {
  const run = ready && onScreen && !document.hidden;
  if (run === running) return;
  running = run;
  if (run) {
    wake();
    if (sound.on && kit.ac && kit.ac.state !== 'running') kit.wake();
  } else {
    cancelAnimationFrame(raf);
    raf = 0;
    if (kit.ac && kit.ac.state === 'running') kit.ac.suspend()?.catch(() => {});
  }
}
function fit() {
  const w = panel.clientWidth, h = panel.clientHeight;
  if (!w || !h) return;
  rect = null;
  W = w;
  H = h;
  foot = footOf(h);
  // A cold start ignores the High setting.
  const p = warm ? pixelRatio(w, h, { low: lowDpr }) : pixelRatio(w, h, { maxDpr: 1, budget: 0.45e6, quality: 'standard' });
  const cw = Math.round(w * p), ch = Math.round(h * p);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  if (!ready) return;
  // A new shape rebuilds the pool.
  // A small change only reframes it.
  // The lap pool takes its shape from the room over the bar.
  if (Math.abs(w / h / aspect - 1) > 0.02 || (shape === 0 && Math.abs(foot - footLaid) > 0.01)) { layoutPool(w / h); allocPool(); }
  else { frameCam(w / h); camUniforms(); }
  if (running) render(0);
}

/* ---------- input ---------- */
let rect: DOMRect | null = null;
addEventListener('scroll', () => { rect = null; }, { passive: true });
function local(e: { clientX: number; clientY: number }): Vec2 {
  const r = rect || (rect = panel.getBoundingClientRect());
  return [e.clientX - r.left, e.clientY - r.top];
}
// A stage point lands on a level plane at height y.
function planeAt(px: number, py: number, y: number): Vec2 {
  const nx = (px / W) * 2 - 1, ny = 1 - (py / H) * 2;
  const d = [0, 1, 2].map(i => cam.f[i] + nx * cam.tx * cam.r[i] + ny * cam.ty * cam.u[i]);
  const t = (y - cam.p[1]) / d[1];
  return [cam.p[0] + d[0] * t, cam.p[2] + d[2] * t];
}
// The wheel or a pinch zooms; the turn keeps the zoom.
function zoomTo(z: number) {
  goal.zoom = z;
  steer();
}
panel.addEventListener('wheel', e => {
  if (!ready) return;
  e.preventDefault();
  zoomTo(goal.zoom * Math.exp(e.deltaY * (e.deltaMode ? 0.05 : 0.0015)));
}, { passive: false });
// Two fingers zoom and move the view; the first finger's drop, cut or turn is let go.
const touches = new Map<number, Vec2>();
let pinch: { d0: number; z0: number; mx: number; my: number } | null = null;
function dropAction(id: number) {
  const o = holds.get(id);
  if (o) { holds.delete(id); retire(o); }
  if (cutters.has(id)) endCut(id);
  if (turn && turn.id === id) turn = null;
}
function pinchStart() {
  const [a, b] = [...touches.values()];
  for (const id of touches.keys()) dropAction(id);
  pinch = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z0: goal.zoom, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 };
}
function pinchMove() {
  if (!pinch) return;
  const [a, b] = [...touches.values()];
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  slideView(mx - pinch.mx, my - pinch.my);
  pinch.mx = mx;
  pinch.my = my;
  zoomTo(pinch.z0 * (pinch.d0 / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1)));
}
const onWater = (e: PointerEvent) => {
  const [x, z] = planeAt(...local(e), 0);
  return poolSd(x, z) < 0;
};
// Each pointer holds one thing over the water until it lets go.
const holds = new Map<number, PoolObj>();
panel.addEventListener('pointerdown', e => {
  if (!ready || (e.pointerType === 'mouse' && e.button > 2)) return;
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) { pinchStart(); return; }
    if (touches.size > 2 || pinch) return;
  }
  if (e.button === 2 || e.shiftKey || !onWater(e)) {
    if (!turn) turn = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, v: 0, slide: e.shiftKey };
    spin = 0;
    panel.style.cursor = 'grabbing';
    wake();
    return;
  }
  if (e.button !== 0) return;
  if (mode === 'cut') {
    const [x, z] = planeAt(...local(e), 0);
    startCut(e.pointerId, x, z);
    return;
  }
  const [x, z] = planeAt(...local(e), HOV), R = KIND[thing].foot * KIND[thing].size * petalScale;
  const o = makeObj(thing, ...inPool(x, z, R));
  o.held = e.pointerId;
  o.tx = x;
  o.tz = z;
  o.hist = [{ x, z, t: e.timeStamp }];
  holds.set(e.pointerId, o);
  addObj(o);
});
panel.addEventListener('pointermove', e => {
  if (touches.has(e.pointerId)) {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && touches.size === 2) { pinchMove(); return; }
  }
  if (turn && turn.id === e.pointerId) {
    // Half the stage width turns the view half a circle.
    const k = (Math.PI / Math.max(W, 1)) * 1.6, dx = e.clientX - turn.x, dy = e.clientY - turn.y, dt = Math.max(e.timeStamp - turn.t, 1) / 1000;
    if (turn.slide) slideView(dx, dy);
    else {
      goal.yaw -= dx * k;
      goal.tilt -= dy * k * 0.6;
      turn.v = lerp(turn.v, (-dx * k) / dt, 0.4);
      steer();
    }
    turn.x = e.clientX;
    turn.y = e.clientY;
    turn.t = e.timeStamp;
    return;
  }
  const ct = cutters.get(e.pointerId);
  if (ct) {
    [ct.tx, ct.tz] = planeAt(...local(e), 0);
    return;
  }
  const o = holds.get(e.pointerId);
  // A free mouse shows where a drag turns the view.
  if (!o) { if (!turn && e.pointerType === 'mouse' && ready) panel.style.cursor = onWater(e) ? '' : 'grab'; return; }
  const list = e.getCoalescedEvents?.() || [];
  for (const c of list.length ? list : [e]) {
    const [x, z] = planeAt(...local(c), HOV);
    o.tx = x;
    o.tz = z;
    o.hist.push({ x, z, t: c.timeStamp });
  }
  while (o.hist.length > 2 && o.hist[o.hist.length - 1].t - o.hist[0].t > 100) o.hist.shift();
});
// The last tenth of a second of motion sets the throw.
function letGo(e: PointerEvent, fling: boolean) {
  if (touches.delete(e.pointerId) && pinch) {
    if (!touches.size) pinch = null;
    return;
  }
  if (turn && turn.id === e.pointerId) {
    spin = fling && !reduce && e.timeStamp - turn.t < 80 ? clamp(turn.v, -4, 4) : 0;
    turn = null;
    panel.style.cursor = '';
    wake();
    return;
  }
  if (cutters.has(e.pointerId)) { endCut(e.pointerId); return; }
  const o = holds.get(e.pointerId);
  if (!o) return;
  holds.delete(e.pointerId);
  let vx = 0, vz = 0;
  const h = o.hist, a = h[0], b = h[h.length - 1], dts = (b.t - a.t) / 1000;
  if (fling && dts > 0.012 && e.timeStamp - b.t < 80) {
    vx = (b.x - a.x) / dts;
    vz = (b.z - a.z) / dts;
    const sp = Math.hypot(vx, vz), cap = 3.2;
    if (sp < 0.3) vx = vz = 0;
    else if (sp > cap) { vx *= cap / sp; vz *= cap / sp; }
  }
  release(o, vx, vz);
}
panel.addEventListener('pointerup', e => letGo(e, true));
(['pointercancel', 'lostpointercapture'] as const).forEach(t => panel.addEventListener(t, e => letGo(e, false)));
panel.addEventListener('contextmenu', e => e.preventDefault());
// Space tosses the chosen thing in at a random spot.
function toss() {
  const R = KIND[thing].foot * KIND[thing].size * petalScale;
  let x = 0, z = 0;
  for (let i = 0; i < 12; i++) { x = rand(-1, 1) * PX; z = rand(-1, 1) * PZ; if (poolSd(x, z) < -R - 0.1) break; }
  const o = makeObj(thing, ...inPool(x, z, R + 0.05));
  addObj(o);
  release(o, rand(-0.5, 0.5), rand(-0.4, 0.4));
}
function clearPool() {
  objs.forEach(retire);
  syncClear();
  wake();
}
// A new pool empties the water and rebuilds the grids.
// With no id, the next pool in the list comes up.
function nextPool(id: string = POOL_IDS[(POOL_IDS.indexOf(poolId) + 1) % POOL_IDS.length]) {
  if (id === poolId || !POOLS[id as PoolId]) return;
  poolId = id as PoolId;
  shape = POOLS[poolId].shape;
  DEPTH = POOLS[poolId].depth;
  ui.setting('pool').set(poolId);
  if (!ready) return;
  objs.length = parts.length = later.length = 0;
  holds.clear();
  cutters.clear();
  layoutPool(aspect);
  seedPetals();
  allocPool();
  plop(0, 0.5);
  wake();
}
act.tool = setTool;
act.clear = clearPool;
act.rain = () => setRain(!raining);
act.pool = nextPool;
act.hour = setHour;
// Clear lights only while something is in the pool.
let clearOn = true;
function syncClear() {
  const on = objs.some(o => !o.dying);
  if (on !== clearOn) { clearOn = on; ui.action('clear').disabled = !on; }
}
syncClear();
// The shell binds C, R and the tool keys; the pool keeps the rest.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if ((e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
  const k = e.key;
  if (k === 'n' || k === 'N') { if (!e.repeat) nextHour(); }
  else if (k === 'p' || k === 'P') { if (!e.repeat) nextPool(); }
  else if (k === ' ') {
    // Buttons and links keep Space for themselves.
    if ((e.target as Element).closest?.('button, a')) return;
    e.preventDefault();
    if (!e.repeat && ready) { if (mode !== 'throw') setTool(thing); toss(); }
  } else if (k.startsWith('Arrow')) {
    // Arrows turn and tilt the view a step.
    e.preventDefault();
    if (!ready) return;
    if (k === 'ArrowLeft' || k === 'ArrowRight') spin = reduce ? 0 : (k === 'ArrowLeft' ? 1 : -1) * 2.2;
    if (reduce && (k === 'ArrowLeft' || k === 'ArrowRight')) goal.yaw += (k === 'ArrowLeft' ? 1 : -1) * 0.4;
    if (k === 'ArrowUp' || k === 'ArrowDown') goal.tilt += (k === 'ArrowUp' ? 1 : -1) * 6 * D2R;
    steer();
  }
});

/* ---------- start: shaders link while the page settles ---------- */
function failed() {
  ready = false;
  sync();
  canvas.hidden = true;
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
  if (ui.choice) ui.choice.disabled = true;
  (['clear', 'rain'] as const).forEach(v => { ui.action(v).disabled = true; });
}
// A lost context stops the toy; it never starts again by itself.
let gone = false;
canvas.addEventListener('webglcontextlost', () => {
  gone = true;
  fence = null;
  panel.querySelector<HTMLElement>('.fail')!.textContent = 'The graphics stopped. Reload the page to start again.';
  failed();
});
async function boot() {
  await idle();
  stage('build');
  fit();
  if (!W) { W = 1160; H = 652; }
  try { await initGL(); } catch (err) {
    if (!(err instanceof Error) || err.message !== 'unsupported') console.error(err);
    failed();
    return;
  }
  if (gone) return;
  layoutPool(W / H);
  seedPetals();
  allocPool();
  ready = true;
  if (giModel === 'rays') void setGi('rays');
  new ResizeObserver(fit).observe(panel);
  // Bar v3 mounts after the first fit; the pool then fits again.
  ui.onCover(() => { if (footOf(H) !== foot) fit(); });
  // A new quality setting clears the slow-frame step.
  onQuality(() => { lowDpr = false; slowN = 0; fit(); });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(panel);
  document.addEventListener('visibilitychange', sync);
}
if (document.readyState === 'complete') boot();
else addEventListener('load', boot, { once: true });
