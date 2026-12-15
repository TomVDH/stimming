import { intro as playIntro } from '../../shared/intro.js';
import { pageReady } from '../../shared/stim.js';
// The intro holds for the page, the font and the first frame.
playIntro({ ready: pageReady() });
import { slowTV } from '../../shared/slowtv.js';
import { FLARE } from '../../shared/flare.js';
import { moduleRows } from '../../shared/devrows.js';
import { fxPreset, fxStored } from '../../shared/fx-presets.js';
import { initPage, audioKit, sound, whenVisible, reduced, onReducedChange, fitCanvas, oklchRgb, onQuality, pixelRatio, stage as mark, type ChoiceSpec, type KeyEntry, type SettingRow, type ToggleRow } from '../../shared/stim.js';
import type * as ThreeNS from 'three';
import type { UnrealBloomPass as UnrealBloomPassType } from 'three/addons/postprocessing/UnrealBloomPass.js';

declare module 'three/addons/postprocessing/Pass.js' {
  interface Pass {
    render(renderer: ThreeNS.WebGLRenderer, writeBuffer: ThreeNS.WebGLRenderTarget | null, readBuffer: ThreeNS.WebGLRenderTarget, deltaTime: number, maskActive: boolean): void;
  }
}

type Lch = [number, number, number];
type Vec2 = [number, number];
type Vec3 = [number, number, number];
type PlateCoords = [number, number, number, number, number, number];
type WindSpec = [BiquadFilterType, number, number, number, number, number, number, number];
type SurfLayerSpec = [BiquadFilterType, number, number, number, number, number, number];
type CloudBar = [number, number, number, number];
type LegRodSpec = [number, number, number];
type DragMode = 'crank' | 'wind' | null;
type Look = {
  zen: Vec3; low: Vec3; hor: Vec3; scat: Vec3;
  sunC: Vec3; sunE: Vec3; lit: Vec3; dark: Vec3;
  amb: number; deep: Vec3; sand: Vec3; stars: number;
  rise: number; size: number;
  light: Vec3; lightK: number;
  sky: Vec3; skyK: number;
  flare: Vec3; flareK: number;
  cover: number; end: number; alien: number; hole: number; haze: number; ray: number;
};
type TodKey = Look & { t: number };
interface Leg {
  phase: number; flip: boolean;
  z: number; near: number;
  J: Float64Array;
  fx: number; down: boolean;
  tube: string; steel: string; joint: string;
}
interface Print { x: number; z: number; life: number }
interface BedLayer { f: BiquadFilterNode; g: GainNode }
interface Box { x0: number; y0: number; w: number; h: number }

mark('libs');

const stage = document.getElementById('stage')!, canvas = stage.querySelector<HTMLCanvasElement>('canvas:not(.sky)')!;
const skyCanvas = stage.querySelector<HTMLCanvasElement>('canvas.sky')!;
// Storage is optional; private windows can refuse it.
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch (err) { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch (err) { /* storage is optional */ } },
};
const TIME_KEY = 'stimming.walker.time', VIEW_KEY = 'stimming.walker.view';
const noCanvas = (): never => { stage.querySelector<HTMLElement>('.fail')!.hidden = false; mark('first-frame'); throw new Error('no canvas'); };
const ctx = canvas.getContext('2d') ?? noCanvas();

const PI = Math.PI, TAU = PI * 2;
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
let reduce = reduced();

/* ---------- colour ---------- */
// OKLCH triples become canvas colour strings.
const css = ([L, C, h]: Lch, a = 1) => {
  const [r, g, b] = oklchRgb(L, C, h);
  return `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)} / ${a})`;
};
const mix = (p: Lch, q: Lch, t: number): Lch => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
// The sun sits behind the walker, so near parts are darkest.
// Far parts take on the haze of the sky.
const BODY: Lch = [0.06, 0.012, 290], BODY_FAR: Lch = [0.13, 0.03, 320];
const STEEL: Lch = [0.07, 0.012, 280], STEEL_FAR: Lch = [0.14, 0.03, 315];
const PAD: Lch = [0.05, 0.01, 290], PAD_FAR: Lch = [0.11, 0.025, 320];
// RIM marks lit things: the held hub and blown sand.
// The vane is the one colour on the walker.
const RIM: Lch = [0.93, 0.11, 78], VANE: Lch = [0.36, 0.15, 26];

/* ---------- linkage ---------- */
// The thirteen leg lengths, in the published proportions.
const LEN = { a: 38, b: 41.5, c: 39.3, d: 40.1, e: 55.8, f: 39.4, g: 36.7, h: 65.7, i: 49, j: 50, k: 61.9, l: 7.8, m: 15 };
// The crank axle is the origin; y points up.
// The fixed pivot sits left of the axle and a little below it.
const BX = -LEN.a, BY = -LEN.l;
// Joint slots in a leg array: O, A, B, P1, P2, P3, P4, F.
const O = 0, A = 2, B = 4, P1 = 6, P2 = 8, P3 = 10, P4 = 12, F = 14;

// Two circles meet; side picks the point left (+1) or right (-1) of p to q.
function meet(J: Float64Array, p: number, r0: number, q: number, r1: number, side: number, o: number) {
  const dx = J[q] - J[p], dy = J[q + 1] - J[p + 1];
  const d2 = dx * dx + dy * dy, d = Math.sqrt(d2);
  const a = (r0 * r0 - r1 * r1 + d2) / (2 * d);
  const h = Math.sqrt(Math.max(0, r0 * r0 - a * a));
  const mx = J[p] + (a * dx) / d, my = J[p + 1] + (a * dy) / d;
  J[o] = mx - (side * h * dy) / d;
  J[o + 1] = my + (side * h * dx) / d;
}
// The solver fills J from the crank angle t.
// A flipped leg mirrors the frame and shares the same crank pin.
function solveLeg(t: number, flip: boolean, J: Float64Array) {
  const tt = flip ? PI - t : t;
  J[O] = 0; J[O + 1] = 0;
  J[A] = LEN.m * Math.cos(tt); J[A + 1] = LEN.m * Math.sin(tt);
  J[B] = BX; J[B + 1] = BY;
  meet(J, A, LEN.j, B, LEN.b, -1, P1);
  meet(J, B, LEN.d, P1, LEN.e, 1, P2);
  meet(J, A, LEN.k, B, LEN.c, 1, P4);
  meet(J, P2, LEN.f, P4, LEN.g, -1, P3);
  meet(J, P3, LEN.h, P4, LEN.i, -1, F);
  if (flip) for (let n = 0; n < 16; n += 2) J[n] = -J[n];
  return J;
}
// The foot loop of one unflipped leg, sampled once.
const LOOP = (() => {
  const J = new Float64Array(16), pts: Vec2[] = [];
  for (let n = 0; n <= 180; n++) { solveLeg((n / 180) * TAU, false, J); pts.push([J[F], J[F + 1]]); }
  return pts;
})();
// Ground stroke per crank radian, measured on the flat part of the loop.
const GEAR = (() => {
  const J = new Float64Array(16);
  solveLeg(-0.6, false, J); const x0 = J[F];
  solveLeg(0.6, false, J); return (J[F] - x0) / 1.2;
})();
// The leg geometry list: each entry is a rod between two joints.
// Plates are rigid triangles drawn as solid shapes with a cut window.
const PLATES = [[B, P1, P2], [P4, P3, F]];
const RODS = [[B, P4], [P2, P3], [A, P4], [A, P1]];

/* ---------- ground ---------- */
// Gentle dunes; heights are in leg units.
// The 3D beach is flat wet sand, so it sets dunes to zero.
let dunes = 1;
const ground = (x: number) => dunes * (3.2 * Math.sin(x * 0.011 + 0.4) + 1.6 * Math.sin(x * 0.027 + 2.1) + 0.7 * Math.sin(x * 0.063));

/* ---------- walker state ---------- */
// Depth step between sub-layers, in leg units.
// Far layers shift right and up on screen.
const DZ = 3.4, OX = 0.85, OY = 0.42;
let pairs = 6, legs: Leg[] = [];
function build(n: number) {
  pairs = n;
  const count = n * 2;
  legs = [];
  for (let s = 0; s < count; s++) {
    const pair = s >> 1, flip = s & 1;
    const near = 1 - s / (count - 1);
    const fade = near ** 1.25;
    legs.push({
      phase: (pair / n) * TAU, flip: !!flip,
      z: (s - (count - 1) / 2) * DZ, near,
      J: solveLeg((pair / n) * TAU + theta, !!flip, new Float64Array(16)),
      fx: 0, down: true,
      tube: css(mix(BODY_FAR, BODY, fade)), steel: css(mix(STEEL_FAR, STEEL, fade)), joint: css(mix(PAD_FAR, PAD, fade)),
    });
  }
  legs.forEach(L => { L.fx = L.J[F]; });
  settle();
}
let theta = 0, u = 0, bodyX = 0, bodyY = 92, camX = 0;
// The body rests on whichever foot sits lowest against the ground.
function settle() {
  let best = -1e9;
  for (const L of legs) {
    const need = ground(bodyX + L.J[F]) - L.J[F + 1];
    if (need > best) best = need;
  }
  bodyY = best;
}

/* ---------- wind ---------- */
// Wind is in units of a firm gust; one gust pushes WMAX leg units per second.
const WMAX = 200, DRAG = 2.36e-3, ROLL = 0.35, STICK = 6;
// The breeze blows on its own; now and then it dies down for a while.
let lullIn = 25 + Math.random() * 30, lullLeft = 0;
const LULL = 0.5;
let windUser = 0, keyWind = 0, breezeOn = true, breezeAmt = 0, wind = 0, rel = 0, simT = 0, puffT = 0;
const gust = (t: number) => 0.55 + 0.22 * Math.sin(0.31 * t) + 0.15 * Math.sin(0.83 * t + 1.7) + 0.1 * Math.sin(2.3 * t + 0.4);

/* ---------- vane ---------- */
// A long pennant flies from the mast top.
// It hangs limp in calm air and unfurls as the wind rises.
// vane is signed: its sign is the downwind side, its size the strength.
const MAST = 112, HOIST = 14, VN = 28;
const VX = new Float64Array(VN + 1), VY = new Float64Array(VN + 1);
let vane = 0;
// The solver fills VX and VY with the centre line, in leg units.
function vaneShape() {
  const v = Math.abs(vane), dir = vane < 0 ? -1 : 1;
  const len = 36 + 180 * v ** 0.7, ds = len / VN;
  const hang = -PI / 2, base = hang * (1 - v) ** 2 + 0.12 * v;
  // Gravity bends a slack tail toward the vertical.
  const sag = 0.5 * (1 - v) ** 2;
  const amp = reduce ? 0 : 0.18 * v, om = 4 + 8 * v;
  let x = 0, y = MAST - HOIST / 2;
  VX[0] = x; VY[0] = y;
  for (let i = 1; i <= VN; i++) {
    const f = i / VN;
    const phi = base + (hang - base) * sag * f + amp * (0.25 + 0.75 * f) * Math.sin(f * 9 - simT * om);
    x += Math.cos(phi) * ds; y += Math.sin(phi) * ds;
    VX[i] = dir * x; VY[i] = y;
  }
  return len;
}

/* ---------- streaks and prints ---------- */
const streaks = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), len: 0.3 + Math.random() * 0.7, sp: 0.6 + Math.random() * 0.8 }));
let prints: Print[] = [];
// Prints last long enough to leave a trail across the beach.
const PRINT_LIFE = 45, PRINT_MAX = 900;

/* ---------- sound ---------- */
// A crunch per footfall and a layered wind bed.
const kit = audioKit({ gain: 0.5, keys: new Set(['ArrowLeft', 'ArrowRight']), noiseSeconds: 4, sleepMs: 1200 });
let voices = 0, crunchAt = 0, bed: BedLayer[] | null = null, bedLevel = -1;
// Left alone for ten minutes, the breeze dies and the loop sleeps.
const tv = slowTV({
  toy: 'walker', calmMs: 0, notice: false, kit,
  onSettle: () => surfLevel(0, 4),
  onWake: () => { if (surf && sound.on) kit.wake(); surfLevel(1, 1); wake(); },
});
const surfLevel = (v: number, tau: number) => surf?.gain.setTargetAtTime(v, surf.context.currentTime, tau);
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
function track(src: AudioScheduledSourceNode, ...nodes: AudioNode[]) { voices++; src.onended = () => { voices--; nodes.forEach(n => n.disconnect()); }; }
function crunch(near: number) {
  const ac = kit.live(), out = kit.out, t0 = performance.now();
  if (!ac || !out || !kit.noise || voices > 12 || t0 - crunchAt < 35) return;
  crunchAt = t0;
  const t = ac.currentTime + 0.005, v = 0.05 + 0.09 * near;
  const src = ac.createBufferSource(); src.buffer = kit.noise;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700 * jit(0.25); f.Q.value = 0.9;
  const g = ac.createGain();
  // Two grains a few milliseconds apart give the sand its crunch.
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.006);
  g.gain.exponentialRampToValueAtTime(v * 0.25, t + 0.03);
  g.gain.exponentialRampToValueAtTime(v * 0.7, t + 0.042);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  src.connect(f); f.connect(g); g.connect(out);
  src.start(t, Math.random() * 1.6, 0.14);
  track(src, src, f, g);
}
// The wind bed has three looped noise layers.
// Slow LFOs gust each layer; no frame code runs.
// Each row: filter, Hz, Q, gain, Hz per wind, onset power, LFO Hz, pan.
const WIND: WindSpec[] = [
  ['lowpass', 140, 0.7, 0.16, 90, 1.2, 0.073, 0],
  ['bandpass', 260, 0.6, 0.1, 520, 1.5, 0.19, -0.3],
  ['bandpass', 750, 7, 0.07, 650, 3, 0.13, 0.35],
];
function windBed(level: number) {
  const ac = kit.live(), out = kit.out;
  if (!ac || !out || !kit.noise) return;
  if (!bed) bed = WIND.map(([type, f0, q, , , , rate, pan], i) => {
    const src = ac.createBufferSource(); src.buffer = kit.noise; src.loop = true; src.playbackRate.value = 1 - 0.07 * i;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q;
    const g = ac.createGain(); g.gain.value = 0;
    const sway = ac.createGain(); sway.gain.value = 1;
    const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
    src.connect(f); f.connect(g); g.connect(sway);
    if (p) { p.pan.value = pan; sway.connect(p); p.connect(out); } else sway.connect(out);
    // The gust moves loudness and pitch together.
    const lfo = ac.createOscillator(), amp = ac.createGain(), bend = ac.createGain();
    lfo.frequency.value = rate; amp.gain.value = 0.35; bend.gain.value = f0 * 0.18;
    lfo.connect(amp); amp.connect(sway.gain); lfo.connect(bend); bend.connect(f.frequency);
    src.start(ac.currentTime, i); lfo.start();
    return { f, g };
  });
  if (Math.abs(level - bedLevel) < 0.01) return;
  bedLevel = level;
  const t = ac.currentTime;
  const layers = bed;
  WIND.forEach(([, f0, , gain, span, power], i) => {
    layers[i].g.gain.setTargetAtTime(gain * level ** power, t, 0.4);
    layers[i].f.frequency.setTargetAtTime(f0 + span * level, t, 0.5);
  });
}

/* ---------- sea sound ---------- */
// A low surf bed plays while sound is on, quiet under everything.
// Slow LFOs swell it about every nine seconds; no frame code runs.
let surf: GainNode | null = null;
function seaSound() {
  const ac = kit.live(), out = kit.out;
  if (surf || !ac || !out || !kit.noise) return;
  surf = ac.createGain(); surf.gain.value = 0;
  surf.connect(out);
  surf.gain.setTargetAtTime(1, ac.currentTime, 2.5);
  // Each layer: filter type, centre, Q, level, swell rate, pan, playback rate.
  const LAYERS: SurfLayerSpec[] = [['lowpass', 320, 0.7, 0.05, 0.111, -0.35, 0.93], ['lowpass', 380, 0.7, 0.05, 0.104, 0.35, 1.05], ['bandpass', 1500, 0.6, 0.018, 0.111, 0, 0.98]];
  for (const [type, f0, q, level, rate, pan, pr] of LAYERS) {
    const src = ac.createBufferSource(); src.buffer = kit.noise; src.loop = true; src.playbackRate.value = pr;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q;
    const g = ac.createGain(); g.gain.value = level * 0.55;
    // The swell rides on the base level.
    const lfo = ac.createOscillator(), depth = ac.createGain();
    lfo.frequency.value = rate; depth.gain.value = level * 0.45;
    lfo.connect(depth); depth.connect(g.gain);
    const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
    src.connect(f); f.connect(g);
    if (p) { p.pan.value = pan; g.connect(p); p.connect(surf); } else g.connect(surf);
    src.start(ac.currentTime, Math.random() * 3); lfo.start();
  }
}
sound.onChange(on => { if (on) setTimeout(seaSound, 300); });
// A touch unlocks audio on lift, so both ends of a press try.
['pointerdown', 'pointerup'].forEach(e => addEventListener(e, () => setTimeout(seaSound, 300), { passive: true }));

/* ---------- layout ---------- */
// Every length below is in CSS pixels unless it says leg units.
let w = 1, h = 1, dpr = 1, s = 1, trackY = 1, horizonY = 1, seaY = 1, sunX = 1, sunY = 1, sunR = 1, focal = 1;
// The view eases between close (0) and wide (1).
// The close lens sets the world: camera height and leg size stay fixed.
/* ---------- time of day ---------- */
// One value runs afternoon (0), golden hour, sunset, dusk, to night (1).
// Each key holds linear colours, the sun height in radii and its size.
const TOD_KEYS: TodKey[] = [
  { t: 0, zen: [0.02, 0.07, 0.24], low: [0.16, 0.26, 0.42], hor: [0.5, 0.56, 0.6], scat: [0.55, 0.55, 0.5], sunC: [3, 2.9, 2.6], sunE: [2.6, 2.4, 2.1], lit: [0.8, 0.8, 0.82], dark: [0.24, 0.27, 0.33], amb: 0.6, deep: [0.008, 0.03, 0.05], sand: [0.8, 0.7, 0.6], stars: 0, rise: 14, size: 0.85, light: [1, 0.98, 0.94], lightK: 3.4, sky: [0.5, 0.62, 0.9], skyK: 0.9, flare: [1, 0.97, 0.9], flareK: 0, cover: 0, end: 0, alien: 0, hole: 0, haze: 0.4, ray: 0.7 },
  { t: 0.3, zen: [0.025, 0.05, 0.14], low: [0.36, 0.24, 0.22], hor: [1.1, 0.6, 0.25], scat: [1, 0.72, 0.42], sunC: [2.6, 1.5, 0.55], sunE: [1.8, 0.8, 0.25], lit: [1, 0.55, 0.3], dark: [0.1, 0.07, 0.1], amb: 0.2, deep: [0.006, 0.012, 0.022], sand: [0.5, 0.36, 0.3], stars: 0, rise: 1.8, size: 1, light: [1, 0.75, 0.5], lightK: 4.2, sky: [0.4, 0.3, 0.35], skyK: 0.35, flare: [1, 0.88, 0.7], flareK: 1, cover: 0, end: 0, alien: 0, hole: 0, haze: 0.55, ray: 0.15 },
  { t: 0.6, zen: [0.002, 0.003, 0.012], low: [0.22, 0.05, 0.09], hor: [1.1, 0.28, 0.06], scat: [1, 0.6, 0.3], sunC: [2.2, 1, 0.3], sunE: [1.2, 0.28, 0.04], lit: [1, 0.3, 0.12], dark: [0.006, 0.004, 0.01], amb: 0, deep: [0.004, 0.007, 0.014], sand: [0.32, 0.22, 0.26], stars: 0, rise: 0.35, size: 1, light: [1, 0.66, 0.39], lightK: 5, sky: [0.29, 0.16, 0.23], skyK: 0.18, flare: [1, 0.73, 0.49], flareK: 1, cover: 0, end: 0, alien: 0, hole: 0, haze: 0.5, ray: 0 },
  { t: 0.8, zen: [0.003, 0.005, 0.02], low: [0.07, 0.035, 0.08], hor: [0.55, 0.13, 0.06], scat: [0.6, 0.26, 0.16], sunC: [1.2, 0.3, 0.06], sunE: [0.8, 0.15, 0.03], lit: [0.45, 0.12, 0.1], dark: [0.008, 0.008, 0.016], amb: 0, deep: [0.003, 0.005, 0.012], sand: [0.12, 0.09, 0.12], stars: 0.12, rise: -1.4, size: 1, light: [0.9, 0.45, 0.35], lightK: 1.4, sky: [0.15, 0.1, 0.2], skyK: 0.12, flare: [1, 0.55, 0.4], flareK: 0, cover: 0, end: 0, alien: 0, hole: 0, haze: 0.45, ray: 0.05 },
  { t: 1, zen: [0.002, 0.004, 0.014], low: [0.01, 0.016, 0.04], hor: [0.04, 0.055, 0.09], scat: [0.5, 0.6, 0.8], sunC: [1.5, 1.55, 1.6], sunE: [1.1, 1.15, 1.25], lit: [0.14, 0.16, 0.22], dark: [0.006, 0.008, 0.016], amb: 0.25, deep: [0.002, 0.004, 0.01], sand: [0.05, 0.06, 0.09], stars: 1, rise: 3.2, size: 0.5, light: [0.6, 0.7, 1], lightK: 0.7, sky: [0.15, 0.2, 0.35], skyK: 0.2, flare: [0.75, 0.85, 1], flareK: 0.35, cover: 0, end: 0, alien: 0, hole: 0, haze: 0.3, ray: 0.1 },
];
// Two worlds sit off the day: the end of the world and an alien night.
const WORLDS: Record<string, Look | undefined> = {
  end: { zen: [0.03, 0.004, 0.002], low: [0.4, 0.055, 0.012], hor: [1.2, 0.22, 0.02], scat: [1, 0.3, 0.08], sunC: [1.7, 0.32, 0.05], sunE: [0.8, 0.07, 0.01], lit: [0.9, 0.18, 0.04], dark: [0.012, 0.004, 0.003], amb: 0, deep: [0.008, 0.002, 0.001], sand: [0.22, 0.07, 0.04], stars: 0, rise: 0.15, size: 2.6, light: [1, 0.28, 0.1], lightK: 4.5, sky: [0.3, 0.08, 0.05], skyK: 0.2, flare: [1, 0.3, 0.1], flareK: 0.55, cover: 0.08, end: 1, alien: 0, hole: 0, haze: 0.9, ray: 0 },
  hole: { zen: [0.001, 0.001, 0.004], low: [0.004, 0.004, 0.009], hor: [0.035, 0.028, 0.04], scat: [0.3, 0.22, 0.15], sunC: [0, 0, 0], sunE: [0, 0, 0], lit: [0.08, 0.06, 0.06], dark: [0.002, 0.002, 0.004], amb: 0.1, deep: [0.001, 0.002, 0.004], sand: [0.04, 0.035, 0.04], stars: 1.6, rise: 2.2, size: 1.0, light: [1, 0.72, 0.45], lightK: 1.2, sky: [0.1, 0.08, 0.08], skyK: 0.15, flare: [1, 0.86, 0.72], flareK: 0.9, cover: 0, end: 0, alien: 0, hole: 1, haze: 0.5, ray: 0 },
  alien: { zen: [0.004, 0.006, 0.022], low: [0.015, 0.05, 0.06], hor: [0.04, 0.24, 0.2], scat: [0.4, 1, 0.8], sunC: [0.9, 1.4, 1.2], sunE: [0.5, 0.9, 0.8], lit: [0.08, 0.26, 0.26], dark: [0.004, 0.008, 0.012], amb: 0.18, deep: [0.002, 0.01, 0.012], sand: [0.03, 0.08, 0.08], stars: 1.3, rise: 2.6, size: 0.7, light: [0.5, 1, 0.85], lightK: 0.9, sky: [0.1, 0.3, 0.3], skyK: 0.3, flare: [0.6, 1, 0.9], flareK: 0.5, cover: 0, end: 0, alien: 1, hole: 0, haze: 0.45, ray: 0 },
};
// Two looks blend key by key; numbers and colours both lerp.
function blendLook(A: Look, B: Look, f: number): Look {
  return {
    zen: mix(A.zen, B.zen, f), low: mix(A.low, B.low, f), hor: mix(A.hor, B.hor, f), scat: mix(A.scat, B.scat, f),
    sunC: mix(A.sunC, B.sunC, f), sunE: mix(A.sunE, B.sunE, f), lit: mix(A.lit, B.lit, f), dark: mix(A.dark, B.dark, f),
    amb: lerp(A.amb, B.amb, f), deep: mix(A.deep, B.deep, f), sand: mix(A.sand, B.sand, f), stars: lerp(A.stars, B.stars, f),
    rise: lerp(A.rise, B.rise, f), size: lerp(A.size, B.size, f),
    light: mix(A.light, B.light, f), lightK: lerp(A.lightK, B.lightK, f),
    sky: mix(A.sky, B.sky, f), skyK: lerp(A.skyK, B.skyK, f),
    flare: mix(A.flare, B.flare, f), flareK: lerp(A.flareK, B.flareK, f),
    cover: lerp(A.cover, B.cover, f), end: lerp(A.end, B.end, f), alien: lerp(A.alien, B.alien, f),
    hole: lerp(A.hole, B.hole, f), haze: lerp(A.haze, B.haze, f), ray: lerp(A.ray, B.ray, f),
  };
}
// The look of the day at t, between the two keys around it.
function todLook(t: number) {
  let i = 0;
  while (i < TOD_KEYS.length - 2 && t > TOD_KEYS[i + 1].t) i++;
  const A = TOD_KEYS[i], B = TOD_KEYS[i + 1];
  return blendLook(A, B, clamp((t - A.t) / (B.t - A.t), 0, 1));
}
// mood is the live look; a pick eases from moodA to moodB.
let tod = 0.6, todCycle = false, todPhase = 0;
let mood = todLook(tod), moodA = mood, moodB = mood, moodMix = 1;

let viewK = 1, viewTo = 1, depth = 1, shift = 0, horClose = 1, focalClose = 1, sunRClose = 1, camH = 0.1, kLeg = 0.001;
const bg = document.createElement('canvas'), bgc = bg.getContext('2d');
const wc = document.createElement('canvas'), wctx = wc.getContext('2d');
// Sky stops run from the zenith to the horizon.
// Hues past 360 keep the blend on the warm side.
const SKY: Lch[] = [[0.13, 0.04, 282], [0.2, 0.07, 300], [0.3, 0.11, 335], [0.48, 0.15, 380], [0.66, 0.15, 408], [0.8, 0.12, 434]];
const skyAt = (t: number) => {
  const x = clamp(t, 0, 1) * (SKY.length - 1), k = Math.min(SKY.length - 2, Math.floor(x));
  return mix(SKY[k], SKY[k + 1], x - k);
};
// The sky is flat bands with hard edges; bands thin toward the horizon.
const BANDS = 12;
const bandEdge = (k: number) => (k / BANDS) ** 0.62;
const bandAt = (y: number) => { let k = 0; while (k < BANDS - 1 && horizonY * bandEdge(k + 1) <= y) k++; return k; };
const SUN: Lch = [0.95, 0.08, 92], CLOUD: Lch = [0.24, 0.07, 310], LAND: Lch = [0.17, 0.04, 300], SEA: Lch = [0.25, 0.06, 300];
// Cloud bars: start and end in widths, height in horizon units, thickness in pixels.
const CLOUDS: CloudBar[] = [[0.04, 0.42, 0.3, 3], [0.38, 0.97, 0.45, 2], [0.5, 0.86, 0.7, 4], [0.1, 0.36, 0.78, 2.5], [0.44, 0.7, 0.88, 2]];
const PRINT = css([0.14, 0.03, 295]);
// The feet stand 8 px above the bar, and 64 px above the foot at least.
const footRoom = () => Math.max(64, ui.cover().bottom + 8);
let foot = 64;
function fit() {
  const r = fitCanvas(canvas, { budget: 2.6e6 });
  w = r.w; h = r.h; dpr = r.dpr;
  wc.width = bg.width = r.W; wc.height = bg.height = r.H;
  // The walker stays small in a wide, empty scene.
  s = Math.max(0.2, Math.min(h / 680, w / 520));
  foot = footRoom();
  trackY = Math.round(clamp(h * 0.85, h * 0.5, h - foot));
  // Close-up: the horizon crosses the body; the legs stand on wet sand.
  horClose = Math.max(20, Math.round(trackY - Math.max(96 * s, h * 0.2)));
  // A long lens: a large sun, low over the sea, behind the walker.
  focalClose = 2.2 * Math.max(w, h);
  sunRClose = clamp(Math.min(w, h) * 0.15, 30, 150);
  camH = (trackY - horClose) / focalClose; kLeg = s / focalClose;
  lens();
  if (sea) sea.fit(); else paintBackdrop();
  draw();
}
// The wide view uses a shorter lens and stands the walker far off.
// It sits small on the horizon, on the left third of the frame.
function lens() {
  const v = sea ? viewK * viewK * (3 - 2 * viewK) : 0;
  focal = lerp(focalClose, 1.6 * Math.max(w, h), v);
  horizonY = Math.round(lerp(horClose, h * 0.6, v));
  depth = lerp(1, 2.2, v);
  shift = lerp(0, w / 6, v);
  seaY = horizonY + Math.max(3, Math.round(h * 0.01));
  sunR = sunRClose * Math.max(0.75, focal / focalClose) * mood.size;
  // The sun sits right of the walker, so the shadow falls at an angle.
  sunX = w * lerp(0.6, 0.62, v); sunY = horizonY - sunR * mood.rise;
  sea?.lens();
}
// The sky, sun, sea and wet sand are painted once per resize.
function paintBackdrop() {
  const c = bgc;
  if (!c) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = css(SKY[0]); c.fillRect(0, 0, w, h);
  const bandColour = (k: number) => skyAt((k + 0.5) / BANDS);
  for (let k = 0; k < BANDS; k++) {
    const y0 = Math.floor(horizonY * bandEdge(k)), y1 = Math.ceil(horizonY * bandEdge(k + 1));
    c.fillStyle = css(bandColour(k)); c.fillRect(0, y0, w, y1 - y0 + 1);
  }
  c.save();
  c.beginPath(); c.rect(0, 0, w, horizonY); c.clip();
  // A huge low sun, part set, with slits cut across its lower half.
  c.fillStyle = css(SUN); c.beginPath(); c.arc(sunX, sunY, sunR, 0, TAU); c.fill();
  for (let k = 0; k < 5; k++) {
    const y = sunY + sunR * (-0.22 + k * 0.17), t = 1.5 + k * 1.8;
    c.fillStyle = css(bandColour(bandAt(y))); c.fillRect(sunX - sunR - 1, y, sunR * 2 + 2, t);
  }
  // Long thin cloud bars cross the sky and the sun.
  c.fillStyle = css(CLOUD);
  for (const [x0, x1, yf, t] of CLOUDS) { c.beginPath(); c.roundRect(x0 * w, horizonY * yf, (x1 - x0) * w, t, t / 2); c.fill(); }
  // A far headland with a small lighthouse.
  c.fillStyle = css(LAND);
  c.beginPath(); c.moveTo(0, horizonY - h * 0.035); c.lineTo(w * 0.16, horizonY - h * 0.022); c.lineTo(w * 0.3, horizonY + 1); c.lineTo(0, horizonY + 1); c.fill();
  const lx = w * 0.08, lt = horizonY - h * 0.03;
  c.fillRect(lx - 1.5, lt - 16, 3, 17); c.fillRect(lx - 2.5, lt - 19, 5, 3);
  c.fillStyle = css(RIM); c.fillRect(lx - 1, lt - 15, 2, 2);
  c.restore();
  // The sea is a thin dark band with sun glints on it.
  c.fillStyle = css(SEA); c.fillRect(0, horizonY, w, seaY - horizonY + 1);
  c.fillStyle = css(SUN);
  for (let k = 0; k < 7; k++) { const half = sunR * (0.15 + 0.6 * Math.sin(k * 2.3) ** 2); c.fillRect(sunX - half + Math.sin(k * 5.1) * sunR * 0.3, horizonY + 1 + (k % 3), half, 1); }
  // The wet sand mirrors the sky bands, darker and deeper toward the viewer.
  const sand = h - seaY;
  c.fillStyle = css(mix(SKY[1], [0.08, 0.02, 290], 0.5)); c.fillRect(0, seaY, w, sand);
  for (let k = BANDS - 1; k >= 0; k--) {
    const y0 = Math.floor(seaY + horizonY * (1 - bandEdge(k + 1))), y1 = Math.ceil(seaY + horizonY * (1 - bandEdge(k)));
    if (y0 > h) continue;
    const depth = clamp(((y0 + y1) / 2 - seaY) / sand, 0, 1), [L, C, hue] = bandColour(k);
    c.fillStyle = css([L * 0.8 * (1 - 0.45 * depth), C * 0.85, hue]); c.fillRect(0, y0, w, Math.min(y1, h) - y0 + 1);
  }
  // The sun reflects as a column of hard dashes.
  for (let k = 0; k < 24; k++) {
    const f = k / 24, y = seaY + 3 + sand * f ** 1.3, half = sunR * (0.7 - f * 0.4) * (0.45 + 0.55 * Math.sin(k * 2.7) ** 2);
    c.fillStyle = css(SUN, 0.85 * (1 - f) ** 1.4);
    c.fillRect(sunX - half, y, half * 2, 1 + f * 2.5);
  }
}

/* ---------- sky and sea shader ---------- */
// One fragment shader paints the sky, the sea and the wet sand.
// The beach is a flat plane seen through a long lens.
// The walker stands at depth 1; depth grows toward the horizon.
const SEA_FS = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uHor, uF, uTime, uWind, uSunR;
uniform vec3 uCamPos, uSD, uLp;
// Time of day: sky, sun, cloud, water and sand colours, and the star field.
uniform vec3 uZen, uLow, uHorC, uScat, uSunC, uSunE, uCloudLit, uCloudDark, uDeep, uSandLit;
uniform float uCloudAmb, uStars, uEnd, uAlien, uCover, uHole, uHaze, uRay;
uniform mat3 uRot;
vec3 SD;
// FH is the frame height in radians; sky falloffs scale with it.
float FH;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// Dave Hoskins' hash: no visible period over the star field.
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
// Value noise with its analytic gradient in .yz.
vec3 noised(vec2 x) {
  vec2 i = floor(x), f = fract(x), u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  float a = hash(i), b = hash(i + vec2(1, 0)), c = hash(i + vec2(0, 1)), d = hash(i + vec2(1, 1));
  return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y, du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx));
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = m * p; a *= 0.5; }
  return s;
}

#define SUNC uScat
// Clear sky: a dark zenith, a hot horizon, forward scatter round the sun.
// The long lens sees a narrow cone, so falloffs use the angle a to the sun.
vec3 skyBase(vec3 d, float a) {
  float E = max(d.y, 0.0) / FH, A = a / FH;
  // Side glow follows the bearing away from the sun.
  vec2 hd = normalize(d.xz + 1e-6), hs = normalize(SD.xz);
  float side = exp(-acos(clamp(dot(hd, hs), -1.0, 1.0)) / FH * 0.9);
  vec3 c = mix(uLow, uZen, smoothstep(0.0, 0.75, E));
  c = mix(c, uHorC * (0.2 + 0.8 * side), exp(-E * 4.5));
  c += SUNC * (0.06 * exp(-A * 2.5) + (0.4 * exp(-A * 9.0) + 0.2 * exp(-A * 45.0)) * (1.0 - 0.9 * uHole));
  return c;
}
// The ring shadow: a broad band with the rings' own gaps, 0 outside it.
// s runs across the band; 0 and 1 are its edges.
float ringShade(float s) {
  float inBand = smoothstep(0.0, 0.04, s) * (1.0 - smoothstep(0.96, 1.0, s));
  float rr = mix(1.5, 2.4, clamp(s, 0.0, 1.0));
  return inBand * (0.55 + 0.45 * sin(rr * 26.0)) * uAlien;
}
// The stratus deck: its colour and cover for a view ray.
// The planet and its rings read it too, so cloud passes in front of them.
vec4 deck(vec3 d, float a, float r, float disc, vec3 sun, bool withSun) {
  // The deck curves away, so its depth stays finite at the horizon.
  vec2 P = d.xz / (d.y + 0.05);
  vec2 uv = vec2(P.x * 0.3 + uTime * 0.01, P.y * 0.7);
  float n = fbm(uv + vec2(0.0, fbm(uv * 0.5) * 0.8));
  // The end of the world's deck is heavier and lumpier, densest up high.
  float Ec = max(d.y, 0.0) / FH;
  n = mix(n, n * 1.15 - 0.05 + 0.25 * (fbm(uv * 3.1 + 7.0) - 0.5), uEnd) + uEnd * 0.16 * smoothstep(0.15, 0.7, Ec);
  float cl = smoothstep(0.34 - uCover, 0.62 - uCover, n) * smoothstep(0.0, 0.025, d.y);
  // Cloud thins over the black hole, so its shadow reads.
  cl *= 1.0 - uHole * (1.0 - smoothstep(r * 1.0, r * 1.7, a));
  // The alien sky has no cloud; the deck fades out as the look eases in.
  cl *= 1.0 - uAlien;
  vec3 under = uCloudDark + uCloudLit * (uCloudAmb + 0.02 + 1.1 * (1.0 - 0.85 * uHole) * exp(-a / FH * 6.0) + 0.5 * exp(-max(d.y, 0.0) / FH * 7.0));
  // Thin edges near the sun catch a bright lining.
  under += SUNC * 3.5 * (1.0 - uHole) * exp(-a / FH * 16.0) * (1.0 - smoothstep(0.48, 0.68, n));
  // Thick cloud blocks the light and goes dark against the sun.
  under *= 1.0 - 0.8 * smoothstep(0.55, 0.8, n);
  // Menace: thick cloud goes near black up high; thin edges burn red from below.
  under *= 1.0 - uEnd * 0.6 * smoothstep(0.2, 0.7, Ec) * smoothstep(0.45, 0.75, n);
  under += vec3(0.7, 0.08, 0.01) * uEnd * 0.35 * (1.0 - smoothstep(0.42, 0.62, n)) * smoothstep(0.34, 0.45, n);
  // On the alien world the rings' shadow sweeps across the deck.
  under *= 1.0 - 0.6 * ringShade((P.x * 0.22 - P.y * 0.06) * 1.6 + 0.35);
  // Thin cloud lets the disc shine through.
  if (withSun) under += sun * disc * (1.0 - smoothstep(0.42, 0.75, n)) * 0.85 * (1.0 - uHole);
  // By day, cloud near the sun rolls off before it clips.
  under /= 1.0 + under * 1.2 * uRay * (1.0 - smoothstep(r, r * 2.5, a));
  return vec4(under, cl);
}
// Full sky: the base, the sun disc and a stratus deck lit from below.
vec3 sky(vec3 d, bool withSun) {
  float a = length(d - SD), r = uSunR;
  vec3 c = skyBase(d, a);
  float disc = 1.0 - smoothstep(r * 0.97, r, a);
  float limb = sqrt(max(0.0, 1.0 - (a / r) * (a / r)));
  // The limb darkens and reddens toward the edge.
  vec3 sun = mix(uSunE, uSunC, limb);
  // The dying sun is mottled and throws a ragged corona.
  if (uEnd > 0.0) {
    vec2 sp = (d.xy - SD.xy) / r;
    sun *= 1.0 - uEnd * 0.5 * smoothstep(0.45, 0.75, fbm(sp * 2.6 + 4.0));
    float rim = max(a - r, 0.0) / r;
    c += uSunC * uEnd * 0.5 * exp(-rim * 3.5) * (0.6 + 0.8 * fbm(vec2(atan(sp.y, sp.x) * 3.0, rim * 2.0)));
  }
  if (withSun) c = mix(c, sun, disc * (1.0 - uHole));
  // Haze: the air thickens toward the horizon in soft strata and veils a low sun.
  // Rayleigh tints it blue by day; the scale comes from how much it hides.
  float Eh = max(d.y, 0.0) / FH;
  float strata = 0.7 + 0.6 * fbm(vec2(atan(d.x, -d.z) / FH * 0.5 + uTime * 0.004, Eh * 16.0));
  float hz = clamp(exp(-Eh * 6.0) * uHaze * strata, 0.0, 0.88);
  vec3 hazeC = mix(mix(uHorC, uScat, 0.3) * 0.8, vec3(0.42, 0.52, 0.72), uRay);
  c = mix(c, hazeC, hz);
  // The end of the world bathes the whole sky in a low red light.
  c += uEnd * vec3(0.09, 0.012, 0.0) * (0.6 + 0.4 * exp(-Eh * 2.0));
  // The black hole is drawn by its own ray-traced quad over this sky.
  // The alien sky: a small second moon, a red giant, the corona and aurora curtains.
  // The ringed planet is a three.js mesh in front of this sky.
  if (uAlien > 0.0 && d.y > 0.0) {
    vec3 up = vec3(0.0, 1.0, 0.0);
    // Local coordinates round the main star, in main-star radii.
    vec3 r0 = normalize(cross(SD, up)), u0 = cross(r0, SD);
    vec2 uv = vec2(dot(d - SD, r0), dot(d - SD, u0)) / r;
    // A red giant hangs just beside the white star but far behind it: small, dim and hazed.
    vec3 G = normalize(SD + FH * vec3(0.21, 0.07, 0.0));
    vec2 gp = vec2(dot(G - SD, r0), dot(G - SD, u0)) / r;
    float rg = 0.42;
    // A sprawling, streaky corona swirls round the bright main star like an aurora.
    float rho = length(uv), phi = atan(uv.y, uv.x);
    float tw = phi + 0.9 * log(max(rho, 1.0)) + 0.15 * sin(rho * 0.8 - uTime * 0.05) - uTime * 0.012;
    float wisp = fbm(vec2(tw * 5.0, rho * 0.3 - uTime * 0.03)) * 0.7 + fbm(vec2(tw * 11.0 + 2.0, rho * 0.6)) * 0.3;
    float streak = pow(clamp(wisp, 0.0, 1.0), 2.4) * 2.6 + 0.3 * fbm(vec2(tw * 16.0, rho * 1.2));
    float reach = exp(-max(rho - 1.0, 0.0) / 3.6) * smoothstep(0.9, 1.15, rho);
    // The corona thins round the giant, so the giant stays clear.
    reach *= smoothstep(1.0, 2.6, length(uv - gp) / rg);
    vec3 auroraC = mix(vec3(0.25, 1.0, 0.7), vec3(0.9, 0.35, 1.0), smoothstep(0.35, 0.75, fbm(vec2(tw * 2.0 + 3.0, rho * 0.2))));
    c += auroraC * streak * reach * 0.8 * uAlien;
    // The giant: dim, mottled and darker at the limb.
    float gr = length(uv - gp) / rg;
    if (gr < 1.0) {
      float gl = sqrt(1.0 - gr * gr);
      vec3 gc = vec3(1.15, 0.3, 0.09) * (0.4 + 0.6 * gl) * (0.75 + 0.5 * fbm((uv - gp) * 4.0 + 9.0));
      c = mix(c, mix(gc, c, 0.12), uAlien * (1.0 - smoothstep(0.96, 1.0, gr)));
    }
    c += vec3(1.0, 0.25, 0.08) * uAlien * 0.12 * exp(-max(gr - 1.0, 0.0) * 3.0) * step(1.0, gr);
    vec3 M2 = normalize(SD + FH * vec3(0.5, 0.5, 0.0));
    float m2 = 1.0 - smoothstep(r * 0.36, r * 0.4, length(d - M2));
    c = mix(c, vec3(1.3, 0.85, 0.95), m2 * uAlien);
    // Aurora: soft green and magenta curtains that hang over the horizon.
    float ax = atan(d.x, -d.z) / FH;
    float curtain = fbm(vec2(ax * 1.6 + uTime * 0.03, 0.0)) * fbm(vec2(ax * 5.0, d.y / FH * 0.6));
    float hang = exp(-pow((d.y / FH - 0.45 - 0.15 * sin(ax * 1.3)) * 2.6, 2.0));
    c += mix(vec3(0.1, 0.9, 0.45), vec3(0.8, 0.2, 0.7), smoothstep(0.3, 0.7, d.y / FH)) * curtain * hang * 0.45 * uAlien;
  }
  if (d.y <= 0.0) return c;
  // Stars show at night, fixed to the sky.
  if (uStars > 0.0) {
    // A hash without a period, and a random spot in each cell, so stars never tile.
    vec2 q = d.xy / max(-d.z, 0.2) * 700.0, cell = floor(q), f = fract(q);
    float on = step(0.9955, hash12(cell));
    vec2 at = vec2(hash12(cell + 17.3), hash12(cell + 41.9)) * 0.7 + 0.15;
    float st = on * smoothstep(0.4, 0.0, length(f - at)) * (0.3 + 0.7 * hash12(cell + 5.1));
    vec3 tint = mix(vec3(0.9, 0.95, 1.0), mix(vec3(0.6, 1.0, 0.8), vec3(1.0, 0.6, 0.9), hash12(cell + 3.3)), uAlien);
    // No star shows through the black hole's shadow.
    float shade = 1.0 - uHole * (1.0 - smoothstep(r * 0.96, r * 1.02, length(d - SD)));
    c += tint * st * uStars * 0.7 * smoothstep(0.02, 0.12, d.y) * shade;
  }
  vec4 dk = deck(d, a, r, disc, sun, withSun);
  return mix(c, dk.rgb, dk.a * 0.94);
}

// The sun reflects as a lobe whose width grows with unresolved slope.
// Far water then shows a smooth glitter column, not noise.
#define SUNG (uSunC * 1.1)
vec3 reflectSky(vec3 d, vec3 n, float sig2) {
  vec3 r = reflect(d, n); r.y = abs(r.y);
  vec3 q = r - SD;
  float s2 = 4.0 * sig2 + uSunR * uSunR;
  return sky(r, false) + SUNG * exp(-dot(q, q) / (2.0 * s2)) * (uSunR * uSunR / s2);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  float cx = uRes.x / uDpr * 0.5;
  FH = uRes.y / uDpr / uF;
  SD = uSD;
  // The ray leaves the level camera; uRot turns it into the world.
  vec3 d = normalize(uRot * vec3((px.x - cx) / uF, (uHor - px.y) / uF, -1.0));
  vec3 col;
  // Near the black hole, supermassive waves stand on the far horizon.
  float wall = 0.0, wallB = 0.0, ax = atan(d.x, -d.z) / FH;
  vec3 hazeW = mix(mix(uHorC, uScat, 0.3) * 0.8, vec3(0.42, 0.52, 0.72), uRay);
  if (uHole > 0.0 && d.y >= 0.0) {
    // The back wall spans the whole horizon and heaves slowly.
    float s = ax + 0.1 - uTime * 0.012;
    // Folded sines give sharp tips, so the crests read as water, not hills.
    // The skew leans each crest forward, as on a breaking wave.
    float xa = s * 1.9 + 0.6; xa += 0.38 * sin(2.0 * xa);
    float sw = (0.25 + 0.6 * pow(1.0 - abs(sin(xa)), 1.6) + 0.15 * pow(1.0 - abs(sin(s * 5.3 + uTime * 0.04)), 2.0)) * (0.88 + 0.12 * sin(uTime * 0.12));
    // A nearer, lower set rolls the other way.
    float s2 = ax + uTime * 0.02;
    float xb = s2 * 2.7; xb -= 0.38 * sin(2.0 * xb);
    float sb = 0.25 + 0.75 * pow(1.0 - abs(sin(xb)), 1.8);
    // The waves dip under the hole, so the black sphere stays clear.
    float off = (ax - atan(SD.x, -SD.z) / FH) / 0.4;
    float dip = 1.0 - 0.62 * exp(-off * off);
    // Crests are ragged where they break.
    float rag = 0.012 * noise(vec2(ax * 40.0, uTime * 0.3)) + 0.004 * noise(vec2(ax * 140.0, uTime * 0.6));
    wall = uHole * FH * dip * (0.3 * sw + rag);
    wallB = uHole * FH * dip * (0.13 * sb + rag * 0.6);
    wall = max(wall, wallB);
  }
  if (d.y >= wall) {
#ifdef WAVE_ONLY
    discard;
#endif
    col = sky(d, true);
    // Spray hangs as mist just above a crest.
    if (wall > 0.0) col = mix(col, hazeW * 1.1, uHole * 0.6 * exp(-(d.y - wall) / (FH * 0.03)) * smoothstep(FH * 0.04, FH * 0.16, wall));
  } else if (d.y >= 0.0) {
    // The wave face: dark water that mirrors the sky above it.
    bool front = d.y < wallB;
    float h01 = clamp(d.y / max(front ? wallB : wall, 1e-4), 0.0, 1.0);
    vec3 face = mix(uDeep * 1.5, sky(normalize(vec3(d.x, (1.0 - h01) * 0.12 * FH + 0.01 * FH, d.z)), false) * 0.3, 0.12 + 0.4 * h01 * h01);
    if (front) face *= 0.55;
    // Long swell lines run across the face, parallel to the crest.
    face *= 0.65 + 0.8 * smoothstep(0.35, 0.8, noise(vec2(ax * 2.5 + h01 * 1.5, h01 * 42.0 - uTime * 0.6)));
    // The crest is a thin line of white water.
    face += vec3(0.8, 0.77, 0.75) * 0.5 * exp(-(1.0 - h01) * 34.0) * (0.45 + 0.55 * noise(vec2(ax * 80.0, 1.0)));
    // The disc lights the faces nearest the hole in warm light.
    face += vec3(1.0, 0.58, 0.25) * 0.22 * exp(-length(d - SD) / FH * 2.6) * h01 * h01;
    // The foot of each wave melts into the far water.
    col = mix(face, hazeW * 0.5, exp(-h01 * 7.0) * (front ? 0.8 : 0.0));
  } else {
#ifdef WAVE_ONLY
    discard;
#endif
    // The ray meets the beach plane at distance t.
    float t = min(uCamPos.y / -d.y, 900.0);
    vec3 W = uCamPos + d * t;
    // The beach runs along x; z grows away from the viewer.
    float X = W.x, z = -W.z;
    vec2 p = vec2(X, z);
    // World size of one pixel along the ground.
    float foot = t / (uF * max(-d.y, 1e-4));
    // The swash runs up fast and drains back slowly, about every nine seconds.
    float ph = fract(uTime / 9.0);
    float run = sin(3.14159 * pow(ph, 0.4));
    float zS = 2.8 - 1.15 * run + 0.18 * (noise(vec2(X * 5.0, 3.0)) - 0.5) + 0.04 * sin(X * 13.0 + uTime * 0.6);
    float into = z - zS;
    vec3 n;
    float wet;
    if (into > 0.0) {
      // Sea: noise swells stretched along the shore, filtered by footprint.
      // Detail too fine for a pixel moves into the roughness sig2.
      vec2 g = vec2(0.0);
      float sig2 = 0.0008, fr = 1.6, amp = 0.16 * (0.8 + 0.4 * min(uWind, 1.0));
      for (int i = 0; i < 7; i++) {
        float fi = float(i), an = 0.45 * sin(fi * 2.4), ca = cos(an), sa = sin(an);
        vec2 rp = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);
        vec2 q = fr * vec2(rp.x * 0.3, rp.y) + vec2(fi * 7.1, fi * 3.3 + uTime * (0.2 + 0.5 / (fi + 1.0)));
        vec2 gq = noised(q).yz * vec2(0.3, 1.0);
        vec2 gp = vec2(ca * gq.x + sa * gq.y, -sa * gq.x + ca * gq.y);
        float wgt = 1.0 - smoothstep(0.15, 0.5, foot * fr);
        g += gp * amp * wgt;
        sig2 += (1.0 - wgt) * amp * amp * 0.35;
        fr *= 1.9; amp *= 0.7;
      }
      // The hole's tide adds long, heavy swells.
      g += uHole * vec2(0.04 * sin(X * 0.7), 0.32 * cos(z * 0.9 - uTime * 0.35)) * (1.0 - smoothstep(0.3, 1.0, foot * 0.9));
      // The thin swash sheet lies almost flat.
      float sheet = smoothstep(0.0, 0.5, into);
      g *= sheet; sig2 *= sheet;
      n = normalize(vec3(-g.x, 1.0, -g.y));
      float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(-d, n), 0.0, 1.0), 5.0);
      col = mix(uDeep, reflectSky(d, n, sig2), F);
      // Breakers roll in as foam lines, and lace marks the swash edge.
      float lace = smoothstep(0.3, 0.7, noise(p * vec2(26.0, 70.0)));
      float roll = pow(max(sin((into * 3.0 - uTime * 0.28) * 6.283), 0.0), 10.0) * exp(-into * 0.8) * smoothstep(0.0, 0.25, into);
      float edge = exp(-into * 18.0);
      float foam = clamp((roll * 0.8 + edge) * (0.45 + 0.75 * lace), 0.0, 1.0);
      foam *= 1.0 - smoothstep(0.3, 1.0, foot * 6.0);
      vec3 fc = vec3(0.22, 0.15, 0.18) + SUNC * 0.6 * exp(-length(d - SD) / FH * 2.0);
      col = mix(col, fc, foam * 0.85);
      // On the alien world drifting blooms of plankton light the water.
      if (uAlien > 0.0) {
        float bloom = smoothstep(0.42, 0.72, fbm(p * vec2(1.5, 3.6) + vec2(uTime * 0.02, -uTime * 0.035)));
        // Fine sparks twinkle inside the blooms and fade with distance.
        float spark = smoothstep(0.7, 0.86, noise(p * vec2(24.0, 62.0) + uTime * 0.12)) * (1.0 - smoothstep(0.1, 0.5, foot * 22.0));
        // Blooms dim the reflection, so the electric blue reads against the aurora.
        col *= 1.0 - 0.6 * bloom * uAlien;
        vec3 glow = mix(vec3(0.03, 0.3, 0.95), vec3(0.05, 0.8, 1.0), bloom * bloom);
        col += glow * uAlien * (0.03 + bloom * (0.4 + spark * 1.6) + foam * 1.2) * exp(-into * 0.08);
      }
    } else {
      // Wet sand: dark grains, low ripples, glossy film and pools.
      float back = -into;
      float aaG = 1.0 - smoothstep(0.1, 0.6, foot * 180.0);
      float grain = noise(p * vec2(240.0, 480.0)) * aaG;
      // Pools lie in long patches along the shore.
      float pool = smoothstep(0.55, 0.6, fbm(p * vec2(1.4, 4.0) + 3.0));
      float film = exp(-back * 5.0);
      float aaR = 1.0 - smoothstep(0.2, 0.8, foot * 45.0 / 6.283);
      float rip = cos(z * 45.0 + (noise(p * vec2(3.0, 6.0)) + 0.5 * noise(p * vec2(11.0, 19.0))) * 12.0) * 0.025 * noise(p * vec2(4.0, 2.0)) * aaR * (1.0 - pool) * (1.0 - film);
      n = normalize(vec3(0.0, 1.0, rip));
      wet = clamp(0.3 * smoothstep(0.4, 1.1, z) + pool + film, 0.0, 1.0);
      vec3 sand = vec3(0.3, 0.2, 0.15) * (0.75 + 0.5 * grain) * mix(1.0, 0.5, wet);
      sand *= uSandLit;
      float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(-d, n), 0.0, 1.0), 5.0);
      // Pools are mirrors; open wet sand blurs the reflection.
      col = mix(sand, reflectSky(d, n, mix(0.02, 0.0003, max(pool, film))), F * wet * 0.95);
      // Alien pools and the swash film hold a soft glow.
      if (uAlien > 0.0) col += vec3(0.015, 0.16, 0.14) * uAlien * max(pool, film) * (0.5 + 0.5 * noise(p * vec2(9.0, 20.0)));
    }
    // The rings' shadow crosses the beach and sea in a slanting band.
    col *= 1.0 - 0.5 * ringShade((X * 0.3 + z * 0.55 - 0.15) / 1.3);
    // Far water fades into the horizon haze.
    vec3 hd = normalize(vec3(d.x, 0.0, d.z));
    vec3 hazeFar = mix(mix(uHorC, uScat, 0.3) * 0.8, vec3(0.42, 0.52, 0.72), uRay);
    col = mix(col, hazeFar, (1.0 - exp(-t * 0.02 * uHaze)) * 0.9);
  }
  // Exposure; the post pass grades the frame.
  col = 1.0 - exp(-col * 1.15);
  gl_FragColor = vec4(col, 1.0);
}`;
/* ---------- lens and grade ---------- */
// The flare's Dev values feed the post shader.
const flareK = [1, 1, 1, 1];
// The haze pass marches each pixel toward the hole at quarter size.
// Pixels inside the shadow see only shadow, so the hole stays black.
const HAZE_FS = `
uniform sampler2D tColor;
uniform vec2 uHole;
varying vec2 vUv;
const int STEPS = 28;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  float start = hash(gl_FragCoord.xy);
  vec3 sum = vec3(0.0);
  for (int i = 0; i < STEPS; i++) {
    // Steps bunch toward the hole, where the light is, to cut grain.
    float left = 1.0 - (float(i) + start) / float(STEPS);
    vec3 s = texture2D(tColor, mix(uHole, vUv, left * left)).rgb;
    sum += min(max(s - 0.6, 0.0), vec3(3.0)) * left * 2.0;
  }
  gl_FragColor = vec4(sum / float(STEPS), 1.0);
}`;
// The post pass adds the sun flare, then grades the whole frame.
// The flare is shared/flare.js, with taller and harder streaks here.
// Depth taps round the sun hide it where the walker covers it.
const POST_FS = `
uniform sampler2D tColor, tDepth, tHaze, tMask;
uniform vec2 uSun;
uniform float uAspect, uGain, uBand, uHard;
uniform vec2 uHazeR;
uniform vec3 uFlareCol;
// Flare Dev values: size, veil, streak, ghosts.
uniform vec4 uFk;
varying vec2 vUv;
${FLARE}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec3 base = texture2D(tColor, vUv).rgb;
  // The sky writes no depth; any nearer sample covers the sun.
  float seen = 0.0;
  for (int k = 0; k < 9; k++) {
    seen += texture2D(tDepth, flRingTap(uSun, uAspect, k)).r > 0.9999 ? 1.0 : 0.0;
  }
  float cover = seen / 9.0;
  vec3 col = uFlareCol;
  vec2 d = flOffset(vUv, uSun, uAspect, uFk.x);
  // A wide veil of haze and a soft orb.
  vec3 add = col * flVeil(d, FL_VEIL) * uFk.y;
  // uBand makes the streak far taller and deeper for the end of the world.
  float tall = 1.0 + 3.0 * uBand;
  float line = flStreak(d, mix(vec3(0.9, 0.3, 0.07), vec3(0.45, 0.3, 0.16), uBand), vec3(34.0, 9.0, 2.6) / tall, 1.4);
  // A hard flare: a razor-thin, bright core instead of soft bands.
  line = mix(line, flStreak(d, vec3(1.6, 0.12, 0.0), vec3(220.0, 30.0, 1.0), 1.4), uHard);
  vec3 streak = mix(mix(col, FL_COOL, 0.25), col, uBand) * line * uFk.z;
  // The black hole has no glass ghosts; its light scatters as haze.
  add += mix(col, col * FL_ORANGE, 0.4) * flGhosts(vUv, uSun, uAspect, uFk.x, 1.0, 1.0) * 0.12 * uFk.w * (1.0 - uHard);
  add *= cover * uGain;
  // A ring of taps melts the haze pass's grain into fuzz.
  if (uHard > 0.01) {
    vec3 haze = texture2D(tHaze, vUv).rgb;
    for (int k = 0; k < 8; k++) {
      float a = float(k) * 0.7854;
      haze += texture2D(tHaze, vUv + vec2(cos(a), sin(a)) * uHazeR).rgb;
    }
    add += haze / 9.0 * 1.6 * uHard * uGain;
    // Veil and haze stop at the hole's footprint; the hole stays opaque.
    add *= 1.0 - texture2D(tMask, vUv).a;
  }
  // The streak alone crosses in front of the hole.
  add += streak * cover * uGain;
  // Haze sits lighter on the near walker than on the far sky.
  add *= texture2D(tDepth, vUv).r > 0.9999 ? 1.0 : 0.3;
  vec3 c = flScreen(base, add);
  // Deeper bands tint the frame like a filter, not just add light.
  float lum = clamp(dot(add, vec3(0.3, 0.5, 0.2)) * 2.2, 0.0, 1.0);
  c = mix(c, mix(base, uFlareCol * 0.55, lum), uBand * 0.6);
  // The lens darkens toward the corners.
  vec2 vq = (vUv - 0.5) * vec2(uAspect, 1.0);
  c *= mix(1.0, 0.45, smoothstep(0.25, 0.95, length(vq)));
  // Gamma, an S-curve for contrast, then dither against banding.
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.65);
  c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;

/* ---------- three.js world ---------- */
// three draws the sky, sea and a solid 3D walker through one long lens.
// The walker stands at distance 1; one leg unit is s / focal world units.
// The camera views from an angle, so the leg stack shows its depth.
const YAW = 0.5, DZ3 = 8;
// The cast shadow uses a higher sun, so it stays on screen.
// Its bearing swings aside, so the shadow falls at an angle.
const SHADOW_ELEV = 0.18, SHADOW_TURN = -0.2;
let THREE: typeof ThreeNS | null = null, UnrealBloomPass: typeof UnrealBloomPassType | null = null;
try {
  THREE = await import('three');
  ({ UnrealBloomPass } = await import('../../shared/flashguard-three.js').then(() => import('three/addons/postprocessing/UnrealBloomPass.js')));
} catch (err) { console.warn('three did not load; the flat scene shows instead.', err); }
mark('build');
// A rod between two joints, as joint slots and a radius in leg units.
const LEG_RODS: LegRodSpec[] = [[O, B, 1.6], [O, A, 1.5], [B, P1, 1.2], [P1, P2, 1.2], [P2, B, 1.2], [B, P4, 1.2], [P2, P3, 1.2], [P4, P3, 1.2], [P3, F, 1.2], [F, P4, 1.2], [A, P4, 1.1], [A, P1, 1.1]];
const LEG_JOINTS = [A, B, P1, P2, P3, P4, F];
const MAX_LEGS = 16, FRAME_RODS = 6;
const sea = (() => {
  if (!THREE || !UnrealBloomPass) return null;
  dunes = 0;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: skyCanvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (err) { console.warn(err); return null; }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = true;
  // The post pass does gamma and grade, so the target holds linear light.
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 0.004, 60);
  camera.rotation.order = 'YXZ';

  // The sky and sea fill the frame behind everything and write no depth.
  const U = {
    uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: 1 }, uHor: { value: 1 }, uF: { value: 1 },
    uTime: { value: 0 }, uWind: { value: 0 }, uSunR: { value: 0.05 },
    uZen: { value: new THREE.Vector3() }, uLow: { value: new THREE.Vector3() }, uHorC: { value: new THREE.Vector3() }, uScat: { value: new THREE.Vector3() },
    uSunC: { value: new THREE.Vector3() }, uSunE: { value: new THREE.Vector3() }, uCloudLit: { value: new THREE.Vector3() }, uCloudDark: { value: new THREE.Vector3() },
    uDeep: { value: new THREE.Vector3() }, uSandLit: { value: new THREE.Vector3() }, uCloudAmb: { value: 0 }, uStars: { value: 0 }, uEnd: { value: 0 }, uAlien: { value: 0 }, uCover: { value: 0 }, uHole: { value: 0 }, uHaze: { value: 0.5 }, uRay: { value: 0 },
    uLp: { value: new THREE.Vector3(1, 0, 0) },
    uCamPos: { value: new THREE.Vector3() }, uSD: { value: new THREE.Vector3(0, 0, -1) }, uRot: { value: new THREE.Matrix3() },
  };
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: SEA_FS,
  }));
  back.frustumCulled = false; back.renderOrder = -10;
  scene.add(back);

  // The alien ringed planet is real geometry far out in the sky.
  // The white star lights it; the sky's cloud deck passes in front of it.
  const SKY_LIB = SEA_FS.slice(0, SEA_FS.indexOf('void main() {'));
  const skyVS = 'varying vec3 vW, vO; varying vec3 vN; void main() { vO = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  // The planet is opaque and draws first; the ring then depth-tests against it.
  const planetMat = new THREE.ShaderMaterial({
    uniforms: U, vertexShader: skyVS,
    fragmentShader: SKY_LIB + `
varying vec3 vW, vO, vN;
void main() {
  FH = uRes.y / uDpr / uF; SD = uSD;
  vec3 d = normalize(vW - cameraPosition);
  vec3 n = normalize(vN);
  // A gibbous phase: lit from the star's side, a soft terminator, a faint night side.
  float lit = smoothstep(-0.25, 0.55, dot(n, uLp));
  // Fine latitude bands, wavy, with a few dark storms; they fade toward the poles.
  float lat = asin(clamp(vO.y, -1.0, 1.0)), lon = atan(vO.z, vO.x);
  float wob = fbm(vec2(lon * 1.5, lat * 8.0)) * 1.6;
  float band = 0.5 + 0.5 * sin(lat * 22.0 + wob * 2.0) * (0.6 + 0.4 * sin(lat * 7.0 + 1.0));
  band = mix(0.5, band, 0.85 * (1.0 - pow(abs(vO.y), 4.0)));
  float storm = smoothstep(0.78, 0.9, fbm(vec2(lon * 3.0, lat * 12.0) + 5.0));
  vec3 base = mix(vec3(0.42, 0.27, 0.46), vec3(0.82, 0.6, 0.45), band);
  base = mix(base, vec3(0.22, 0.1, 0.2), storm * 0.6);
  // Limb darkening: the edge of the face sinks into shadow.
  float face = max(dot(n, -d), 0.0);
  vec3 body = base * (0.05 + 1.0 * lit) * (0.45 + 0.55 * pow(face, 0.4));
  // A thin bright limb on the lit side only.
  body += vec3(0.25, 0.7, 0.6) * pow(1.0 - face, 18.0) * 0.5 * lit;
  // The sky's haze sits faintly in front.
  vec3 hz = mix(mix(uHorC, uScat, 0.3) * 0.8, vec3(0.42, 0.52, 0.72), uRay);
  body = mix(body, hz * 0.6, 0.12);
  vec4 dk = deck(d, length(d - SD), uSunR, 0.0, vec3(0.0), false);
  gl_FragColor = vec4(mix(body, dk.rgb, dk.a * 0.55), 1.0);
}`,
  });
  const ringMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: skyVS,
    fragmentShader: SKY_LIB + `
varying vec3 vW, vO, vN;
void main() {
  FH = uRes.y / uDpr / uF; SD = uSD;
  vec3 d = normalize(vW - cameraPosition);
  float rr = length(vO.xy), f = (rr - 1.5) / 0.9;
  float a = smoothstep(0.0, 0.04, f) * (1.0 - smoothstep(0.96, 1.0, f)) * (0.55 + 0.45 * sin(rr * 26.0));
  // We see the rings' shaded side, so they stand dark against the glow.
  // Dust scatters a little warm light toward us near the star.
  vec3 col = vec3(0.035, 0.03, 0.03) + vec3(0.5, 0.42, 0.34) * 0.18 * exp(-length(d - SD) / FH * 3.0);
  vec4 dk = deck(d, length(d - SD), uSunR, 0.0, vec3(0.0), false);
  gl_FragColor = vec4(mix(col, dk.rgb, dk.a * 0.94), a * 0.92 * uAlien);
}`,
  });
  const planet = new THREE.Group(), tilt = new THREE.Group();
  // The rings open only a little, so where they cross the planet they read as a band.
  tilt.rotation.set(PI / 2 - 0.22, 0, -0.32, 'ZXY');
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), planetMat);
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.4, 160, 1), ringMat);
  // The ring lies in the sphere's equator.
  orb.rotation.x = -PI / 2;
  tilt.add(orb, ringMesh); planet.add(tilt);
  orb.renderOrder = -6; ringMesh.renderOrder = -5;
  scene.add(planet);

  // The supermassive black hole, ported from the Galaxy toy.
  // A shadow with a hot rim, and a particle disc on Kepler orbits.
  // Lensing bends the far side of the disc over the top of the hole.
  const DISK_N = 32768, TRAIL = 7;
  const HU = {
    uC: { value: new THREE.Vector3() }, uR: { value: 1 }, uW: { value: 1 }, uShadow: { value: 1 }, uHorN: { value: 0 }, uRot: { value: new THREE.Matrix3() },
    uTime: U.uTime, uVis: { value: 0 }, uGain: { value: 1 }, uPxSize: { value: 2.4 }, uRingDir: { value: new THREE.Vector2(1, 0) },
  };
  const diskGeo = new THREE.BufferGeometry();
  const ids = new Float32Array(DISK_N * TRAIL);
  for (let i = 0; i < ids.length; i++) ids[i] = i;
  diskGeo.setAttribute('aId', new THREE.BufferAttribute(ids, 1));
  diskGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ids.length * 3), 3));
  const diskMat = new THREE.ShaderMaterial({
    uniforms: HU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
attribute float aId;
uniform vec3 uC; uniform float uHorN; uniform float uR, uW, uShadow, uTime, uVis, uGain, uPxSize; uniform mat3 uRot;
varying vec3 vCol;
varying float vY;
const float TAU = 6.2831853, TRAIL = ${TRAIL}.0;
const vec3 HOT = vec3(1.0, 0.86, 0.66), AMBER = vec3(1.0, 0.43, 0.11), EMBER = vec3(0.75, 0.1, 0.04), ICE = vec3(0.56, 0.74, 1.0);
float h1(float n) { vec3 p3 = fract(vec3(n) * vec3(0.1031, 0.103, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main() {
  float base = floor(aId / TRAIL), lag = aId - base * TRAIL;
  // Radius in horizon units, with two cut gaps; inner orbits spin fastest.
  float dr = mix(1.75, 6.4, pow(h1(base + 101.0), 1.7));
  float gap = step(0.14, abs(dr - 3.0)) * step(0.1, abs(dr - 4.6));
  float th = h1(base + 7450.0) * TAU + (uTime - lag * 0.08) * pow(dr, -1.5) * 2.4;
  vec3 P = uC + uRot * (vec3(cos(th) * dr, (h1(base + 22.0) - 0.5) * dr * 0.06, sin(th) * dr) * uR);
  // The point, carried along its sight line into the lens plane, then pushed out.
  vec3 D = uC - cameraPosition; float dL = length(D);
  vec3 rel = P - cameraPosition; float s = max(dot(rel, D) / dL, 1e-3);
  float behind = max(s - dL, 0.0);
  vec3 u = cameraPosition + rel * (dL / s) - uC; float ul = max(length(u), 1e-5);
  float re2 = uW * behind / s, root = sqrt(ul * ul + re2 * 4.0), ul2 = (ul + root) * 0.5;
  vec3 p = cameraPosition + (uC + u * (ul2 / ul) - cameraPosition) * (s / dL);
  float mu = min((ul * ul + re2 * 2.0) / max(ul * root, 1e-6), 3.0);
  // The traced shadow is a solid sphere; no far-side point shows inside it.
  bool hidden = behind > 0.0 && ul2 < uShadow;
  // Doppler: the approaching side brightens and shifts toward blue.
  vec3 toCam = normalize(cameraPosition - P);
  float beta = dot(uRot * vec3(-sin(th), 0.0, cos(th)), toCam) * inversesqrt(dr) * 0.5;
  float dop = 1.0 / (1.0 - beta);
  float heat = smoothstep(1.75, 6.4, dr);
  float tail = pow(1.0 - lag / TRAIL, 1.3) * 0.4;
  float edgeFade = smoothstep(1.75, 2.15, dr) * (1.0 - smoothstep(3.4, 6.4, dr) * 0.95);
  vec3 col = mix(mix(HOT * 1.05, AMBER, smoothstep(0.0, 0.55, heat)), EMBER, smoothstep(0.55, 1.0, heat));
  float clump = pow(sin(h1(base + 7450.0) * TAU * 7.0 + dr * 5.0) * 0.5 + 0.5, 3.0) * 0.75 + 0.25;
  vCol = mix(col, ICE * 1.4, clamp(beta * 1.6, 0.0, 0.6)) * pow(dop, 3.0) * clump * mu * uGain * tail * edgeFade * uVis;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  vY = gl_Position.y / gl_Position.w;
  gl_PointSize = (hidden || gap < 0.5 || uVis < 0.002) ? 0.0 : uPxSize * (1.0 - lag * 0.07);
}`,
    fragmentShader: `
uniform float uHorN;
varying vec3 vCol;
varying float vY;
void main() { if (vY < uHorN) discard; float d = length(gl_PointCoord - 0.5) * 2.0; float a = max(1.0 - d, 0.0); gl_FragColor = vec4(vCol * a * a, 1.0); }`,
  });
  const disk = new THREE.Points(diskGeo, diskMat);
  disk.frustumCulled = false; disk.renderOrder = -3;
  // The hole itself: Tom's Event Horizon shader, ray traced on a quad that faces us.
  // Rays bend along Schwarzschild geodesics; the disc is Novikov-Thorne with Doppler beaming.
  // The disc's whole footprint and the shadow block the sky behind them.
  const ehMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uVis: HU.uVis, uHorN: HU.uHorN },
    transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vQ; varying float vY; void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vY = gl_Position.y / gl_Position.w; }',
    fragmentShader: `
uniform float uTime, uVis, uHorN;
varying vec2 vQ;
varying float vY;
const float PI = 3.14159265359, RS = 1.0, ISCO = 3.0, DISK_IN = 2.2, DISK_OUT = 14.0;
float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float gNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5; mat2 rot = mat2(0.866, 0.5, -0.5, 0.866);
  for (int i = 0; i < 4; i++) { v += a * gNoise(p); p = rot * p * 2.03 + vec2(47.0, 13.0); a *= 0.49; }
  return v;
}
vec3 bbColor(float t) {
  t = clamp(t, 0.0, 2.5);
  vec3 c = mix(vec3(1.0, 0.18, 0.0), vec3(1.0, 0.55, 0.12), smoothstep(0.0, 0.3, t));
  c = mix(c, vec3(1.0, 0.93, 0.82), smoothstep(0.3, 0.8, t));
  return mix(c, vec3(0.65, 0.82, 1.0), smoothstep(0.8, 1.8, t));
}
vec4 shadeDisk(vec3 hit, vec3 vel, float time, out vec3 fill) {
  float r = length(hit.xz);
  fill = vec3(0.0);
  if (r < DISK_IN * 0.5 || r > DISK_OUT * 1.05) return vec4(0.0);
  float tProfile = pow(ISCO / r, 0.75) * pow(max(0.001, 1.0 - sqrt(ISCO / r)), 0.25) * sqrt(max(0.01, 1.0 - RS / r));
  float lr = log2(max(r, 0.1));
  float omega = max(sqrt(0.5 * RS / (r * r * r)), 0.04) * 10.0, rotAngle = time * omega;
  float ca = cos(rotAngle), sa = sin(rotAngle);
  vec2 rotXZ = vec2(hit.x * ca - hit.z * sa, hit.x * sa + hit.z * ca);
  float turb = 0.25 + 0.75 * fbm(rotXZ * 1.2 + vec2(lr * 3.0));
  turb *= 0.7 + 0.3 * gNoise(rotXZ * 3.5 + vec2(100.0 + time * 0.15, time * 0.105));
  float ring1 = sin(r * 10.0 + rotAngle * r * 0.3) * 0.5 + 0.5, ring2 = sin(r * 20.0 - rotAngle * r * 0.15) * 0.5 + 0.5;
  turb *= 0.5 + 0.5 * (ring1 * 0.55 + ring2 * 0.45);
  float orbSpeed = sqrt(0.5 * RS / max(r, DISK_IN));
  float dop = max(0.15, 1.0 + 2.0 * dot(normalize(vel), normalize(vec3(-hit.z, 0.0, hit.x))) * orbSpeed);
  float I = tProfile * turb * 6.0;
  I *= smoothstep(DISK_IN * 0.7, DISK_IN * 1.2, r) * (0.35 + 0.65 * smoothstep(ISCO * 0.85, ISCO * 1.2, r)) * (1.0 - smoothstep(DISK_OUT * 0.55, DISK_OUT, r));
  vec3 col = bbColor(tProfile * pow(dop, 1.8) * 1.2) * I * dop * dop * dop;
  // Smooth gas under the rings fills their gaps, so no sky shows through.
  fill = bbColor(tProfile * pow(dop, 1.8) * 1.2) * (0.14 + tProfile * 1.3) * min(dop * dop, 2.5);
  return vec4(col, clamp(I * 1.3, 0.0, 0.96));
}
void main() {
  // The hole sets behind the sea.
  if (vY < uHorN) discard;
  // The quad's corners map to the shader's view; the edge fades to our sky.
  vec2 uv = vQ * 0.55;
  float camR = 28.0, orbit = uTime * 0.055 * 0.3, tilt = 0.25;
  vec3 eye = vec3(camR * cos(orbit) * cos(tilt), camR * sin(tilt), camR * sin(orbit) * cos(tilt));
  vec3 fwd = normalize(-eye), rt = normalize(cross(fwd, vec3(0.0, 1.0, 0.0))), up = cross(rt, fwd);
  vec3 pos = eye, vel = normalize(fwd + uv.x * rt + uv.y * up);
  vec3 Lv = cross(pos, vel); float gravCoeff = -1.5 * RS * dot(Lv, Lv);
  vec4 acc4 = vec4(0.0); vec3 glow = vec3(0.0); float solid = 0.0; vec3 gas = vec3(0.0); bool absorbed = false; int crossings = 0; float minR = 1000.0;
  for (int i = 0; i < 200; i++) {
    float r = length(pos), h = 0.16 * clamp(r - 0.4 * RS, 0.06, 3.5);
    vec3 a = (gravCoeff / (r * r * r * r * r)) * pos;
    vec3 p1 = pos + vel * h + 0.5 * a * h * h;
    float r1 = length(p1);
    vec3 a1 = (gravCoeff / (r1 * r1 * r1 * r1 * r1)) * p1;
    vec3 v1 = vel + 0.5 * (a + a1) * h;
    minR = min(minR, r1);
    if (pos.y * p1.y < 0.0 && acc4.a < 0.97) {
      vec3 hit = mix(pos, p1, pos.y / (pos.y - p1.y));
      vec3 fill;
      vec4 dc = shadeDisk(hit, vel, uTime * 0.3, fill);
      // The gas body is opaque; only its outer rim feathers into the sky.
      float hr = length(hit.xz);
      float body = smoothstep(DISK_IN * 0.5, DISK_IN * 0.7, hr) * (1.0 - smoothstep(DISK_OUT * 0.6, DISK_OUT * 0.95, hr));
      gas += fill * body * (1.0 - solid);
      solid += body * (1.0 - solid);
      if (crossings >= 2) dc *= 0.15;
      acc4.rgb += dc.rgb * dc.a * (1.0 - acc4.a); acc4.a += dc.a * (1.0 - acc4.a);
      glow += dc.rgb * 0.04 * max(dot(dc.rgb, vec3(0.3, 0.5, 0.2)) * dc.a - 0.3, 0.0);
      crossings++;
    }
    if (r1 < 6.0) {
      float pd = abs(r1 - 1.5 * RS);
      glow += vec3(0.8, 0.6, 0.35) * (1.0 / (1.0 + pd * pd * 20.0)) * h * 0.001 / max(r1 * r1, 0.2);
      glow += vec3(0.5, 0.25, 0.08) * max(exp(-(r1 - RS) * 3.5) * h * 0.003, 0.0);
    }
    if (r1 < RS * 0.35) { absorbed = true; break; }
    if (r1 > 25.0 && r1 > r) break;
    if (r1 > 55.0) break;
    pos = p1; vel = v1;
  }
  vec3 col = acc4.rgb + gas * (1.0 - acc4.a);
  float ringDist = abs(minR - 1.5 * RS);
  col.r += exp(-(ringDist + 0.08) * (ringDist + 0.08) * 35.0) * 0.03;
  col.b += exp(-(ringDist - 0.08) * (ringDist - 0.08) * 35.0) * 0.035;
  col += glow;
  // Its own filmic curve, then back to linear light for our grade.
  col *= 1.4;
  col = (col * (col + 0.0245786) - 0.000090537) / (col * (0.983729 * col + 0.4329510) + 0.238081);
  col = pow(clamp(col, 0.0, 1.0), vec3(2.0));
  float alpha = absorbed ? 1.0 : max(solid, clamp(acc4.a, 0.0, 1.0));
  float edge = 1.0 - smoothstep(0.8, 1.0, max(abs(vQ.x), abs(vQ.y)));
  gl_FragColor = vec4(col, alpha) * edge * uVis;
}`,
  });
  const ehMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ehMat);
  ehMesh.frustumCulled = false; ehMesh.renderOrder = -4;
  scene.add(ehMesh, disk);
  // The same shader redraws only the waves, in front of the hole and behind the walker.
  const waveMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, transparent: true,
    // The written depth makes the post pass veil the waves only lightly.
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.999, 1.0); }',
    fragmentShader: '#define WAVE_ONLY\n' + SEA_FS,
  }));
  waveMesh.frustumCulled = false; waveMesh.renderOrder = -2;
  scene.add(waveMesh);
  // A twin in its own scene renders the mask without lights or shadows.
  const ehMask = new THREE.Mesh(ehMesh.geometry, ehMat);
  ehMask.frustumCulled = false;
  const maskScene = new THREE.Scene();
  maskScene.add(ehMask);
  const diskM = new THREE.Matrix4();

  // Backlit tubes: dark faces, a warm rim where the low sun grazes them.
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x0b0908, roughness: 0.42, metalness: 0.25 });
  const vaneMat = new THREE.MeshStandardMaterial({ color: 0x7c1a10, emissive: 0x2c0602, roughness: 0.85, side: THREE.DoubleSide });
  const rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 10), rodMat, MAX_LEGS * LEG_RODS.length + FRAME_RODS);
  const joints = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), rodMat, MAX_LEGS * LEG_JOINTS.length + 1);
  rods.castShadow = joints.castShadow = true;
  rods.frustumCulled = joints.frustumCulled = false;
  const vaneGeo = new THREE.BufferGeometry();
  const vanePos = new Float32Array((VN + 1) * 2 * 3);
  vaneGeo.setAttribute('position', new THREE.BufferAttribute(vanePos, 3));
  const idx = [];
  for (let i = 0; i < VN; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  vaneGeo.setIndex(idx);
  const vaneMesh = new THREE.Mesh(vaneGeo, vaneMat);
  vaneMesh.castShadow = true; vaneMesh.frustumCulled = false;
  const walker = new THREE.Group();
  walker.add(rods, joints, vaneMesh);
  scene.add(walker);

  // The wet sand mirrors the walker; the copy shares every matrix.
  const mirrorMat = new THREE.MeshBasicMaterial({ color: 0x060404, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  // The reflection shows only on water: pools, the swash film and the sea.
  // Each fragment finds where its view ray meets the sand, then reads the same pool noise.
  mirrorMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uMCam: U.uCamPos, uMTime: U.uTime });
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'varying vec3 vMirrorW;\nvoid main() {')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 mw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mw = instanceMatrix * mw;
        #endif
        vMirrorW = (modelMatrix * mw).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', `varying vec3 vMirrorW;
        uniform vec3 uMCam;
        uniform float uMTime;
        float mhash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float mnoise(vec2 p) {
          vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
          return mix(mix(mhash(i), mhash(i + vec2(1, 0)), u.x), mix(mhash(i + vec2(0, 1)), mhash(i + vec2(1, 1)), u.x), u.y);
        }
        float mfbm(vec2 p) {
          float a = 0.5, s = 0.0;
          mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
          for (int i = 0; i < 5; i++) { s += a * mnoise(p); p = m * p; a *= 0.5; }
          return s;
        }
        void main() {`)
      .replace('#include <opaque_fragment>', `
        float tt = uMCam.y / max(uMCam.y - vMirrorW.y, 1e-5);
        vec2 G = mix(uMCam.xz, vMirrorW.xz, tt), q = vec2(G.x, -G.y);
        float pool = smoothstep(0.55, 0.6, mfbm(q * vec2(1.4, 4.0) + 3.0));
        float run = sin(3.14159 * pow(fract(uMTime / 9.0), 0.4));
        float zS = 2.8 - 1.15 * run + 0.18 * (mnoise(vec2(q.x * 5.0, 3.0)) - 0.5) + 0.04 * sin(q.x * 13.0 + uMTime * 0.6);
        float film = exp(-max(zS - q.y, 0.0) * 5.0);
        diffuseColor.a *= clamp(max(pool, film), 0.0, 1.0);
        #include <opaque_fragment>`);
  };
  const mRods = new THREE.InstancedMesh(rods.geometry, mirrorMat, rods.count);
  const mJoints = new THREE.InstancedMesh(joints.geometry, mirrorMat, joints.count);
  mRods.instanceMatrix = rods.instanceMatrix; mJoints.instanceMatrix = joints.instanceMatrix;
  mRods.frustumCulled = mJoints.frustumCulled = false;
  const mVane = new THREE.Mesh(vaneGeo, mirrorMat);
  mVane.frustumCulled = false;
  const mirror = new THREE.Group();
  mirror.add(mRods, mJoints, mVane);
  scene.add(mirror);

  // Footprints lie flat on the sand and shrink as they fill in.
  const printGeo = new THREE.CircleGeometry(1, 14); printGeo.rotateX(-PI / 2);
  const printMesh = new THREE.InstancedMesh(printGeo, new THREE.MeshBasicMaterial({ color: 0x030100, transparent: true, opacity: 0.72, depthWrite: false }), PRINT_MAX);
  printMesh.frustumCulled = false;
  scene.add(printMesh);

  // The ground only catches the shadow; the shader paints its look.
  const groundMat = new THREE.ShadowMaterial({ color: 0x080404, opacity: 0.62, depthWrite: false });
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), groundMat);
  groundMesh.rotation.x = -PI / 2; groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  const sun = new THREE.DirectionalLight(0xffa864, 5);
  const skyLight = new THREE.HemisphereLight(0x4a2a3a, 0x3a2014, 0.18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.0004; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -0.4, right: 0.4, top: 0.4, bottom: -0.4, near: 0.05, far: 8 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  scene.add(skyLight);

  // The scene renders to a target; the post pass reads its colour and depth.
  const rt = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  rt.depthTexture = new THREE.DepthTexture(1, 1);
  // The black hole's haze renders small, so it stays soft and cheap.
  const hazeRt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  // The hole's alpha renders alone at quarter size, so flare light can stop at its edge.
  const maskRt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const postU = { tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, tHaze: { value: hazeRt.texture }, tMask: { value: maskRt.texture }, uHazeR: { value: new THREE.Vector2() }, uFk: { value: flareK }, uSun: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 }, uGain: { value: 1 }, uFlareCol: { value: new THREE.Vector3(1, 0.73, 0.49) }, uBand: { value: 0 }, uHard: { value: 0 } };
  // three's bloom spreads the sun, the horizon glow and the glitter.
  // It adds onto the scene target before the flare and grade pass.
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.75, 0.86);
  const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const screenQuad = (uniforms: Record<string, ThreeNS.IUniform>, fragmentShader: string) => {
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms, fragmentShader, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    }));
    quad.frustumCulled = false;
    return quad;
  };
  postScene.add(screenQuad(postU, POST_FS));
  const hazeScene = new THREE.Scene();
  const hazeU = { tColor: postU.tColor, uHole: { value: new THREE.Vector2(0.5, 0.5) } };
  hazeScene.add(screenQuad(hazeU, HAZE_FS));

  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3();
  let nRod = 0, nJoint = 0;
  function rod(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number) {
    _a.set(ax, ay, az); _b.set(bx, by, bz);
    _d.subVectors(_b, _a); const len = _d.length() || 1e-6; _d.divideScalar(len);
    _q.setFromUnitVectors(UP, _d); _s.set(r, len, r);
    _m.compose(_a.add(_b).multiplyScalar(0.5), _q, _s);
    rods.setMatrixAt(nRod++, _m);
  }
  function ball(x: number, y: number, z: number, r: number) {
    _m.makeScale(r, r, r).setPosition(x, y, z);
    joints.setMatrixAt(nJoint++, _m);
  }
  // A leg's local depth: near legs sit toward the camera.
  const legZ = (L: { z: number }) => (-L.z / DZ) * DZ3;
  let k = 1;
  return {
    legZ,
    fit() {
      const pr = pixelRatio(w, h, { budget: 1.3e6 });
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      const W = Math.round(w * pr), H = Math.round(h * pr);
      U.uRes.value.set(W, H); U.uDpr.value = W / w;
      rt.setSize(W, H);
      hazeRt.setSize(Math.ceil(W / 4), Math.ceil(H / 4));
      maskRt.setSize(Math.ceil(W / 4), Math.ceil(H / 4));
      postU.uHazeR.value.set(10 / W, 10 / H);
      postU.uAspect.value = w / h;
      bloom.setSize(W, H);
      this.lens();
    },
    // The principal point sits on the horizon line.
    lens() {
      const half = Math.max(horizonY, h - horizonY);
      camera.fov = (2 * Math.atan(half / focal) * 180) / PI;
      camera.aspect = w / (2 * half);
      camera.setViewOffset(w, 2 * half, 0, half - horizonY, w, h);
    },
    // Leg-unit point to screen pixels, through the live camera.
    project(lx: number, ly: number, lz: number): Vec2 {
      _v.set(bodyX * k + lx * k, ly * k, -1 + lz * k).project(camera);
      return [((_v.x + 1) / 2) * w, ((1 - _v.y) / 2) * h];
    },
    render() {
      k = kLeg;
      // The walker and shore stay put; the camera pulls back to the view depth.
      // A sideways step puts the walker off centre in the wide view.
      const tx = camX * k, tz = -1, sx = (shift / focal) * depth;
      camera.position.set(tx + Math.sin(YAW) * depth + Math.cos(YAW) * sx, camH, tz + Math.cos(YAW) * depth - Math.sin(YAW) * sx);
      camera.rotation.set(0, YAW, 0);
      camera.updateMatrixWorld();
      // The sun is fixed on screen; its world bearing follows the camera.
      const sd = new THREE.Vector3((sunX - w / 2) / focal, (horizonY - sunY) / focal, -1).normalize().applyQuaternion(camera.quaternion);
      U.uCamPos.value.copy(camera.position);
      U.uRot.value.setFromMatrix4(camera.matrixWorld);
      U.uSD.value.copy(sd);
      U.uHor.value = horizonY; U.uF.value = focal; U.uTime.value = simT; U.uWind.value = Math.abs(wind); U.uSunR.value = sunR / focal;
      postU.uSun.value.set(sunX / w, 1 - sunY / h);
      // The look of this time of day drives sky, water, sand, lights and flare.
      const look = mood, V = (u: { value: ThreeNS.Vector3 }, a: Vec3) => u.value.set(a[0], a[1], a[2]);
      V(U.uZen, look.zen); V(U.uLow, look.low); V(U.uHorC, look.hor); V(U.uScat, look.scat);
      V(U.uSunC, look.sunC); V(U.uSunE, look.sunE); V(U.uCloudLit, look.lit); V(U.uCloudDark, look.dark);
      V(U.uDeep, look.deep); V(U.uSandLit, look.sand); U.uCloudAmb.value = look.amb; U.uStars.value = look.stars;
      U.uEnd.value = look.end; U.uAlien.value = look.alien; U.uCover.value = look.cover;
      U.uHole.value = look.hole;
      U.uHaze.value = look.haze; U.uRay.value = look.ray;
      sun.color.setRGB(...look.light); sun.intensity = look.lightK;
      skyLight.color.setRGB(...look.sky); skyLight.intensity = look.skyK;
      V(postU.uFlareCol, look.flare); postU.uBand.value = look.end; postU.uHard.value = look.hole;
      // The flare fades as the sun sinks behind the sea.
      postU.uGain.value = look.flareK * clamp((horizonY - sunY) / sunR + 0.5, 0, 1);
      // The shadow light shares the sun bearing at a higher angle.
      const flat = Math.hypot(sd.x, sd.z), c0 = Math.cos(SHADOW_TURN), s0 = Math.sin(SHADOW_TURN);
      const hx = sd.x / flat, hz = sd.z / flat;
      _d.set(hx * c0 + hz * s0, Math.tan(Math.max(SHADOW_ELEV, sd.y * 1.4)), -hx * s0 + hz * c0).normalize();
      sun.target.position.set(bodyX * k + 0.08 * Math.sin(YAW), 0, -1 + 0.25);
      sun.position.copy(sun.target.position).addScaledVector(_d, 3);

      // Build every rod and joint of the walker in leg units.
      nRod = 0; nJoint = 0;
      const zs = legs.map(legZ), zmin = Math.min(...zs) - 2, zmax = Math.max(...zs) + 2;
      for (const L of legs) {
        const J = L.J, z = legZ(L), yy = (q: number) => bodyY + J[q + 1];
        for (const [a, b, r] of LEG_RODS) rod(J[a], yy(a), z, J[b], yy(b), z, r);
        for (const q of LEG_JOINTS) ball(J[q], yy(q), z, q === F ? 2.2 : 1.9);
      }
      rod(0, bodyY, zmin, 0, bodyY, zmax, 2.4);
      rod(BX, bodyY + BY, zmin, BX, bodyY + BY, zmax, 1.8);
      rod(-BX, bodyY + BY, zmin, -BX, bodyY + BY, zmax, 1.8);
      rod(BX, bodyY + BY, zmax, -BX, bodyY + BY, zmax, 1.5);
      rod(BX, bodyY + BY, zmin, -BX, bodyY + BY, zmin, 1.5);
      rod(0, bodyY, 0, 0, bodyY + MAST + 3, 0, 1.3);
      ball(0, bodyY + MAST + 3, 0, 2.2);
      rods.count = mRods.count = nRod; joints.count = mJoints.count = nJoint;
      rods.instanceMatrix.needsUpdate = joints.instanceMatrix.needsUpdate = true;

      // The vane ribbon follows its centre line and tapers to the tip.
      vaneShape();
      for (let i = 0; i <= VN; i++) {
        const a = Math.max(0, i - 1), b = Math.min(VN, i + 1);
        const tx2 = VX[b] - VX[a], ty2 = VY[b] - VY[a], tl = Math.hypot(tx2, ty2) || 1;
        const half = (HOIST * (1 - (0.6 * i) / VN)) / 2, nx = (-ty2 / tl) * half, ny = (tx2 / tl) * half;
        vanePos.set([VX[i] + nx, bodyY + VY[i] + ny, 0, VX[i] - nx, bodyY + VY[i] - ny, 0], i * 6);
      }
      vaneGeo.attributes.position.needsUpdate = true;
      vaneGeo.computeVertexNormals();

      walker.position.set(bodyX * k, 0, -1); walker.scale.setScalar(k);
      mirror.position.copy(walker.position); mirror.scale.set(k, -k, k);

      let n = 0;
      for (const p of prints) {
        if (n >= PRINT_MAX) break;
        // The low camera squashes the sand, so prints run deep across the rows.
        // A fresh print is a dark oval; it fills in and shrinks with age.
        const r = (0.35 + 0.65 * p.life ** 0.6) * k;
        _m.makeScale(r * 6.5, 1, r * 8).setPosition(p.x * k, 0.00005, -1 + legZ(p) * k);
        printMesh.setMatrixAt(n++, _m);
      }
      printMesh.count = n; printMesh.instanceMatrix.needsUpdate = true;
      groundMesh.position.set(tx, 0, -1);
      // The black hole sits thirty units out along the sun bearing.
      disk.visible = ehMesh.visible = waveMesh.visible = look.hole > 0.01;
      if (disk.visible) {
        // The quad spans about six tenths of the frame height each side of the hole.
        const S = 0.5 * (h / focal) * 30 * mood.size, RSw = S / 15.4;
        HU.uC.value.copy(camera.position).addScaledVector(sd, 30);
        ehMesh.position.copy(HU.uC.value); ehMesh.scale.setScalar(S); ehMesh.quaternion.copy(camera.quaternion);
        // Galaxy's particles sparkle over the traced disc, at its tilt and size.
        const R = 1.5 * RSw;
        HU.uR.value = R; HU.uW.value = 29 * R; HU.uVis.value = look.hole;
        HU.uShadow.value = 0.18 * S; HU.uHorN.value = 1 - (2 * horizonY) / h;
        // The near side tilts below the hole, as on the traced disc.
        diskM.makeRotationAxis(_a.set(1, 0, 0).applyQuaternion(camera.quaternion), 0.25);
        HU.uRot.value.setFromMatrix4(diskM);
        HU.uGain.value = 0.35 * clamp((160 * sunR * sunR) / DISK_N, 0.08, 2.5);
        HU.uPxSize.value = 1.5 * renderer.getPixelRatio();
        // The flare springs from the disc's near side, below the shadow, so the streak misses it.
        _b.copy(HU.uC.value).addScaledVector(_a.set(1, 0, 0).applyQuaternion(camera.quaternion), -0.42 * S)
          .addScaledVector(_a.set(0, 1, 0).applyQuaternion(camera.quaternion), -0.1 * S).project(camera);
        postU.uSun.value.lerp(new THREE.Vector2((_b.x + 1) / 2, (_b.y + 1) / 2), look.hole);
        _b.copy(HU.uC.value).project(camera);
        hazeU.uHole.value.set((_b.x + 1) / 2, (_b.y + 1) / 2);
      }
      // The planet keeps its place in the sky, thirty units out along its bearing.
      planet.visible = look.alien > 0.5;
      if (planet.visible) {
        const PL = _v.copy(sd).addScaledVector(_a.set(1, 0, 0).applyQuaternion(camera.quaternion), -0.5 * h / focal).addScaledVector(_b.set(0, 1, 0), 0.3 * h / focal).normalize();
        planet.position.copy(camera.position).addScaledVector(PL, 30);
        planet.scale.setScalar((sunR / focal) * 1.9 * 30);
        planet.lookAt(camera.position);
        // The star lights the planet from its side and a little in front: a gibbous phase.
        U.uLp.value.copy(PL).multiplyScalar(-0.35).addScaledVector(_b.copy(sd).sub(PL).normalize(), 1.0).normalize();
      }

      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      bloom.strength = 0.7 * (0.4 + 0.6 * look.flareK) * (1 - 0.6 * look.hole);
      bloom.render(renderer, null, rt, 0, false);
      if (look.hole > 0.01) {
        renderer.setRenderTarget(hazeRt); renderer.render(hazeScene, postCam);
        ehMask.position.copy(ehMesh.position); ehMask.scale.copy(ehMesh.scale); ehMask.quaternion.copy(ehMesh.quaternion);
        const clearA = renderer.getClearAlpha();
        renderer.setClearAlpha(0);
        renderer.setRenderTarget(maskRt); renderer.render(maskScene, camera);
        renderer.setClearAlpha(clearA);
      }
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCam);
    },
  };
})();

/* ---------- motion ---------- */
let mode: DragMode = null, handTurn = 0, camLock = 0;
function step(dt: number) {
  simT += dt;
  // Cycle swings the hour back and forth, two minutes each way.
  if (todCycle && !reduce) {
    todPhase += (dt * PI) / 120;
    tod = (1 - Math.cos(todPhase)) / 2;
    const day = todLook(tod);
    // The look on screen eases into the cycle, so a jump never shows.
    if (moodMix < 1) { moodMix = Math.min(1, moodMix + dt * 0.5); mood = blendLook(moodA, day, moodMix * moodMix * (3 - 2 * moodMix)); }
    else mood = day;
    cycleName();
    lens();
  } else if (moodMix < 1) {
    // A picked look eases in over about two seconds.
    moodMix = reduce ? 1 : Math.min(1, moodMix + dt * 0.5);
    mood = blendLook(moodA, moodB, moodMix * moodMix * (3 - 2 * moodMix));
    lens();
  }
  // The view eases between close and wide over about a second.
  if (viewK !== viewTo) {
    viewK = reduce ? viewTo : clamp(viewK + Math.sign(viewTo - viewK) * dt / 1.1, 0, 1);
    lens();
  }
  // Wind sums the drag gust, the arrow keys and the breeze.
  windUser *= Math.exp(-dt / (mode === 'wind' ? 0.35 : 0.8));
  if (Math.abs(windUser) < 0.004) windUser = 0;
  // A lull lasts 6 to 15 s and comes every 25 to 55 s.
  // The walker strolls through a lull.
  if (lullLeft > 0) { lullLeft -= dt; if (lullLeft <= 0) lullIn = 25 + Math.random() * 30; }
  else if ((lullIn -= dt) <= 0) lullLeft = 6 + Math.random() * 9;
  breezeOn = lullLeft <= 0;
  // Slow TV drops the breeze to nothing.
  const out = tv.state === 'settle' || tv.state === 'sleep';
  const aim = out ? 0 : breezeOn ? 1 : LULL;
  breezeAmt = aim > breezeAmt ? Math.min(aim, breezeAmt + dt / 4) : Math.max(aim, breezeAmt - dt / 2.5);
  const target = clamp(windUser + keyWind * 1.1 + breezeAmt * gust(simT), -1.8, 1.8);
  wind += (target - wind) * (1 - Math.exp(-dt * 6));
  if (Math.abs(wind) < 0.003 && target === 0) wind = 0;

  let dTheta;
  if (mode === 'crank') {
    // The hand sets the crank; the speed it leaves carries on after release.
    dTheta = handTurn; handTurn = 0;
    const uHand = (-GEAR * dTheta) / dt;
    u += (uHand - u) * (1 - Math.exp(-dt * 18));
  } else {
    // Drag grows with the square of the wind against the body.
    const r = wind * WMAX - u;
    const push = DRAG * r * Math.abs(r);
    if (u === 0 && Math.abs(push) <= STICK) {
      // Static friction holds the walker still in a weak wind.
    } else {
      u += (push - ROLL * u - STICK * Math.sign(u)) * dt;
      if (Math.abs(u) < 1.2 && Math.abs(push) <= STICK) u = 0;
    }
    dTheta = (-u / GEAR) * dt;
  }
  rel += (clamp((wind * WMAX - u) / WMAX, -1.5, 1.5) - rel) * (1 - Math.exp(-dt * 4));
  if (Math.abs(rel) < 0.002 && wind === 0 && u === 0) rel = 0;
  // The vane follows the wind the walker feels, with a slow lag.
  vane += (clamp(rel / 0.45, -1, 1) - vane) * (1 - Math.exp(-dt * 1.8));
  if (Math.abs(vane) < 0.004 && rel === 0) vane = 0;
  theta += dTheta;
  if (theta > 1e4 || theta < -1e4) theta %= TAU;

  // Each foot keeps its old x so the planted one can push the body.
  let lead: Leg | null = null, best = -1e9;
  for (const L of legs) {
    L.fx = L.J[F];
    solveLeg(theta + L.phase, L.flip, L.J);
    const need = ground(bodyX + L.J[F]) - L.J[F + 1];
    if (need > best) { best = need; lead = L; }
  }
  // The planted foot stays put, so the body moves the other way.
  if (lead) bodyX -= lead.J[F] - lead.fx;
  settle();

  // Prints and sounds follow each footfall and each crank dead centre.
  for (const L of legs) {
    const fx = bodyX + L.J[F], gap = bodyY + L.J[F + 1] - ground(fx);
    const down = gap < 0.7;
    if (down && !L.down && dTheta !== 0) {
      prints.push({ x: fx, z: L.z, life: 1 });
      crunch(L.near);
    }
    L.down = down;
  }
  for (const p of prints) p.life -= dt / PRINT_LIFE;
  if (prints.length > PRINT_MAX) prints.splice(0, prints.length - PRINT_MAX);
  if (prints.length && prints[0].life <= 0) prints = prints.filter(p => p.life > 0);

  // The camera trails the walker.
  // While the hand cranks, the camera holds the hub under the pointer.
  const camWas = camX;
  if (mode === 'crank') camX = bodyX + camLock;
  else camX = reduce ? bodyX : camX + (bodyX - camX) * (1 - Math.exp(-dt * 3));

  // Streaks ride the wind and slide with the camera.
  const pan = ((camX - camWas) * s) / w;
  if (!reduce) for (const k of streaks) {
    k.x += wind * k.sp * 0.9 * dt - pan;
    if (k.x > 1.15) { k.x -= 1.3; k.y = Math.random(); }
    if (k.x < -0.15) { k.x += 1.3; k.y = Math.random(); }
  }
  windBed(clamp(Math.abs(wind), 0, 1.5) / 1.5);
}

/* ---------- drawing ---------- */
// Leg units map to the screen through the body and the depth offset.
let cx = 0, cy = 0;
const X = (lx: number, z: number) => cx + (lx + z * OX) * s;
const Y = (ly: number, z: number) => cy - (ly + z * OY) * s;
let hubHover = false;
function hub() {
  const near = legs[0], far = legs[legs.length - 1];
  if (sea) {
    const [x, y] = sea.project(0, bodyY, sea.legZ(near) + 2), [fx, fy] = sea.project(0, bodyY, sea.legZ(far) - 2);
    return { x, y, fx, fy };
  }
  return { x: X(0, near.z), y: Y(0, near.z), fx: X(0, far.z), fy: Y(0, far.z) };
}

// A tube first cuts a gap through whatever lies behind it, then fills.
function tube(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, width: number, color: string, gap: number) {
  if (gap > 0) {
    c.globalCompositeOperation = 'destination-out';
    c.lineWidth = width + gap * 2;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.globalCompositeOperation = 'source-over';
  }
  c.strokeStyle = color; c.lineWidth = width;
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
}
// A plate is a solid triangle with a smaller triangle cut from its middle.
function plate(c: CanvasRenderingContext2D, pts: PlateCoords, width: number, color: string, gap: number) {
  const [ax, ay, bx, by, qx, qy] = pts;
  const tri = () => { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(qx, qy); c.closePath(); };
  if (gap > 0) {
    c.globalCompositeOperation = 'destination-out';
    c.lineWidth = width + gap * 2; tri(); c.fill(); c.stroke();
    c.globalCompositeOperation = 'source-over';
  }
  c.fillStyle = color; c.strokeStyle = color; c.lineWidth = width; tri(); c.fill(); c.stroke();
  // The window shrinks toward the incentre, inset past the tube edge.
  const la = Math.hypot(bx - qx, by - qy), lb = Math.hypot(ax - qx, ay - qy), lc = Math.hypot(ax - bx, ay - by), per = la + lb + lc;
  const ix = (la * ax + lb * bx + lc * qx) / per, iy = (la * ay + lb * by + lc * qy) / per;
  const area = Math.abs((bx - ax) * (qy - ay) - (qx - ax) * (by - ay)) / 2, rin = (2 * area) / per;
  const k = (rin - width * 0.9) / rin;
  if (k <= 0.15) return;
  c.globalCompositeOperation = 'destination-out';
  c.beginPath();
  c.moveTo(ix + (ax - ix) * k, iy + (ay - iy) * k); c.lineTo(ix + (bx - ix) * k, iy + (by - iy) * k); c.lineTo(ix + (qx - ix) * k, iy + (qy - iy) * k);
  c.closePath(); c.fill();
  c.globalCompositeOperation = 'source-over';
}
// A joint is a solid disc; its pin is a hole cut through to the sky.
function joint(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, pin?: string | null) {
  c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  if (!pin) c.globalCompositeOperation = 'destination-out';
  else c.fillStyle = pin;
  c.beginPath(); c.arc(x, y, r * 0.4, 0, TAU); c.fill();
  c.globalCompositeOperation = 'source-over';
}
// The vane is one solid shape with a swallowtail and cut seams.
function drawVane(c: CanvasRenderingContext2D, tw: number, gap: number) {
  const len = vaneShape(), top: Vec2[] = [], bot: Vec2[] = [];
  for (let i = 0; i <= VN; i++) {
    const a = Math.max(0, i - 1), b = Math.min(VN, i + 1);
    const tx = VX[b] - VX[a], ty = VY[b] - VY[a], tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl, ny = tx / tl, half = (HOIST * (1 - (0.6 * i) / VN)) / 2;
    top.push([X(VX[i] + nx * half, 0), Y(VY[i] + ny * half, 0)]);
    bot.push([X(VX[i] - nx * half, 0), Y(VY[i] - ny * half, 0)]);
  }
  const notch = [X(VX[VN - 3], 0), Y(VY[VN - 3], 0)];
  const shape = () => {
    c.beginPath();
    top.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.lineTo(notch[0], notch[1]);
    for (let i = VN; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]);
    c.closePath();
  };
  c.fillStyle = css(VANE); shape(); c.fill();
  // Seams cut across a long vane; each runs a little past both edges.
  if (len < 70) return;
  c.globalCompositeOperation = 'destination-out';
  c.lineWidth = Math.max(1, 0.7 * s); c.lineCap = 'butt';
  c.beginPath();
  for (const f of [0.3, 0.55, 0.8]) {
    const i = Math.round(f * VN), [ax, ay] = top[i], [bx, by] = bot[i], mx = (ax + bx) / 2, my = (ay + by) / 2;
    c.moveTo(mx + (ax - mx) * 1.4, my + (ay - my) * 1.4); c.lineTo(mx + (bx - mx) * 1.4, my + (by - my) * 1.4);
  }
  c.stroke();
  c.globalCompositeOperation = 'source-over';
  c.lineCap = 'round';
}

function drawWalker() {
  const c = wctx;
  if (!c) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, wc.width, wc.height);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.lineCap = 'round'; c.lineJoin = 'round';
  // Backlit parts merge into one solid silhouette, so nothing cuts gaps.
  const tw = Math.max(1.6, 2.5 * s), gap = 0, jr = Math.max(1.6, 2.1 * s);
  const near = legs[0].z, far = legs[legs.length - 1].z, mid = legs[legs.length >> 1];
  const steelMid = mid.steel;

  // The shaft and the two frame rails run front to back.
  for (const bx of [BX, -BX]) tube(c, X(bx, far), Y(BY, far), X(bx, near), Y(BY, near), tw * 1.1, steelMid, gap);
  tube(c, X(0, far), Y(0, far), X(0, near), Y(0, near), tw * 1.5, steelMid, gap);

  // A tall mast stands on the shaft and carries the vane.
  tube(c, X(0, 0), Y(0, 0), X(0, 0), Y(MAST + 3, 0), tw * 0.9, steelMid, gap);
  drawVane(c, tw, gap);
  joint(c, X(0, 0), Y(MAST + 3, 0), jr * 1.1, mid.joint);

  // Legs draw from the far side to the near side.
  for (let n = legs.length - 1; n >= 0; n--) {
    const L = legs[n], J = L.J, z = L.z;
    const px = (q: number) => X(J[q], z), py = (q: number) => Y(J[q + 1], z);
    tube(c, px(O), py(O), px(B), py(B), tw * 1.3, L.steel, gap);
    tube(c, px(O), py(O), px(A), py(A), tw * 1.15, L.steel, gap);
    plate(c, [px(B), py(B), px(P1), py(P1), px(P2), py(P2)], tw, L.tube, gap);
    tube(c, px(B), py(B), px(P4), py(P4), tw, L.tube, gap);
    tube(c, px(P2), py(P2), px(P3), py(P3), tw, L.tube, gap);
    plate(c, [px(P4), py(P4), px(P3), py(P3), px(F), py(F)], tw, L.tube, gap);
    tube(c, px(A), py(A), px(P4), py(P4), tw, L.tube, gap);
    tube(c, px(A), py(A), px(P1), py(P1), tw, L.tube, gap);
    for (const q of [B, P1, P2, P3, P4]) joint(c, px(q), py(q), jr, L.tube);
    joint(c, px(A), py(A), jr * 1.1, L.steel);
    // The foot is a flat dark pad.
    c.fillStyle = L.joint;
    c.beginPath(); c.roundRect(px(F) - 2.6 * s, py(F) - 1.1 * s, 5.2 * s, 2.2 * s, 1.1 * s); c.fill();
  }
  // The near hub is the handle; it lights while hovered or held.
  const H = hub(), lit = hubHover || mode === 'crank';
  c.globalCompositeOperation = 'destination-out';
  c.beginPath(); c.arc(H.x, H.y, 5.4 * s + gap, 0, TAU); c.fill();
  c.globalCompositeOperation = 'source-over';
  c.strokeStyle = lit ? css(RIM) : legs[0].tube; c.lineWidth = Math.max(1.5, 1.5 * s);
  c.beginPath(); c.arc(H.x, H.y, 4.4 * s, 0, TAU); c.stroke();
  joint(c, H.x, H.y, jr * 1.2, legs[0].joint, lit ? css(RIM) : null);
}

// Dashed contour rows give the sand depth, parallax and the dune shape.
const ROWS = Array.from({ length: 10 }, (_, k) => (k + 0.6) / 10);
function drawSand() {
  const c = ctx;
  c.lineCap = 'butt';
  // Sea swell lines drift slowly with the camera.
  c.strokeStyle = css([0.5, 0.08, 330], 0.35); c.lineWidth = 1;
  for (let k = 0; k < 3; k++) {
    const y = horizonY + ((seaY - horizonY) * (k + 0.5)) / 3;
    c.setLineDash([6 + k * 5, 10 + k * 9]); c.lineDashOffset = camX * s * (0.03 + k * 0.02);
    c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
  }
  for (let k = 0; k < ROWS.length; k++) {
    const f = ROWS[k] ** 1.7, y0 = seaY + (h - seaY) * f, par = 0.2 + 1.5 * f;
    // Dark ripple dashes break up the mirror of the wet sand.
    c.strokeStyle = css([0.16, 0.035, 300], 0.25 + 0.4 * f);
    c.lineWidth = 0.8 + f * 1.2;
    const dash = 4 + 26 * f;
    c.setLineDash([dash, dash * (1.4 + (k % 3) * 0.7)]);
    c.lineDashOffset = camX * s * par;
    c.beginPath();
    for (let sx = -8; sx <= w + 8; sx += 8) {
      const xw = camX + (sx - w / 2) / (s * par);
      const y = y0 - ground(xw) * s * par * 0.6;
      sx < 0 ? c.moveTo(sx, y) : c.lineTo(sx, y);
    }
    c.stroke();
  }
  c.setLineDash([]);
}
function drawPrints() {
  const c = ctx, rx = 2.7 * s, ry = Math.max(0.8, 0.85 * s);
  for (const p of prints) {
    const x = w / 2 + (p.x - camX + p.z * OX) * s;
    if (x < -20 || x > w + 20) continue;
    const y = trackY - (ground(p.x) + p.z * OY) * s;
    // A print fills in: it shallows, then fades.
    const d = p.life ** 0.7;
    c.globalAlpha = 0.75 * d;
    c.fillStyle = PRINT;
    c.beginPath(); c.ellipse(x, y + ry * 0.4, rx, ry * (0.5 + 0.5 * d), 0, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}
// The wet sand mirrors the walker, fading with distance from the feet.
// Each strip is thin, so it copies unflipped from its mirror row.
// Wind shakes the strips sideways.
function drawReflection(mirror: number, box: Box) {
  const c = ctx, Ym = Math.round(mirror * dpr), H = canvas.height;
  const span = Math.min(H - Ym, Ym - box.y0);
  if (span <= 2) return;
  const st = Math.max(1, Math.round(1.5 * dpr)), shake = Math.min(1, Math.abs(wind)) * 2 * dpr;
  for (let d = 0; d < span;) {
    const f = d / span, sy = Ym - d - st;
    if (sy < 0) break;
    c.globalAlpha = 0.62 * (1 - f) ** 1.5;
    const dx = shake ? Math.sin(d * 0.21 + simT * 5) * shake : 0;
    c.drawImage(wc, box.x0, sy, box.w, st, box.x0 + dx, Ym + d, box.w, st);
    d += st;
  }
  c.globalAlpha = 1;
}
function drawStreaks() {
  const a = clamp(Math.abs(wind), 0, 1.4);
  if (reduce || a < 0.02) return;
  const c = ctx, dir = Math.sign(wind);
  c.strokeStyle = css(RIM, 0.14 * Math.min(1, a)); c.lineWidth = 1; c.lineCap = 'round';
  c.beginPath();
  const count = Math.round(streaks.length * Math.min(1, 0.25 + a * 0.6));
  // Blown sand and spray stay low over the beach.
  const top = Math.max(10, horizonY - h * 0.04);
  for (let n = 0; n < count; n++) {
    const k = streaks[n], x = k.x * w, y = top + k.y * (h - top), len = (20 + 90 * a) * k.len;
    c.moveTo(x, y); c.lineTo(x - dir * len, y);
  }
  c.stroke();
}
function draw() {
  if (!legs.length) return;
  cx = w / 2 + (bodyX - camX) * s;
  cy = trackY - bodyY * s;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (sea) {
    // three draws the scene; the 2D layer keeps only overlays.
    sea.render();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawStreaks();
    return;
  }
  // Fallback: the flat stencil scene in 2D.
  ctx.drawImage(bg, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawSand();
  drawWalker();
  // Every copy of the walker touches only the box around it.
  const W = canvas.width, H = canvas.height;
  const x0 = clamp(Math.floor((cx - 260 * s) * dpr), 0, W), x1 = clamp(Math.ceil((cx + 260 * s) * dpr), 0, W);
  const y0 = clamp(Math.floor((cy - 200 * s) * dpr), 0, H), y1 = clamp(Math.ceil((cy + 120 * s) * dpr), 0, H);
  const box = { x0, y0, w: x1 - x0, h: y1 - y0 };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawReflection(trackY - ground(bodyX) * s, box);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawPrints();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (box.w > 0 && box.h > 0) ctx.drawImage(wc, x0, y0, box.w, box.h, x0, y0, box.w, box.h);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawStreaks();
}

/* ---------- loop ---------- */
// The loop runs while anything moves, until slow TV sleeps.
let raf = 0, last = 0, visible = true;
const busy = () => mode === 'crank' || u !== 0 || windUser !== 0 || keyWind !== 0 || breezeAmt > 0 || breezeOn
  || Math.abs(wind) > 0.003 || Math.abs(camX - bodyX) > 0.05 || vane !== 0 || viewK !== viewTo || (todCycle && !reduce) || moodMix < 1;
function frame(now: number) {
  raf = 0;
  const dt = clamp((now - last) / 1000, 0.001, 0.05);
  last = now;
  step(dt);
  draw();
  if (visible && busy() && tv.running()) raf = requestAnimationFrame(frame);
  // The surf keeps the context awake; without it, audio sleeps when idle.
  else { windBed(0); if (!surf) kit.rest(() => !raf); }
}
function wake() {
  if (raf || !visible) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
whenVisible(stage, v => {
  visible = v;
  if (v) { wake(); if (surf && sound.on) kit.wake(); } else { windBed(0); if (surf) kit.ac?.suspend()?.catch(() => {}); }
});

/* ---------- input ---------- */
const local = (e: PointerEvent): Vec2 => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
// The hub catches a press near it or along the shaft behind it.
function onHub([x, y]: Vec2) {
  const H = hub(), R = Math.max(22, 8 * s);
  if (Math.hypot(x - H.x, y - H.y) < R) return true;
  const dx = H.fx - H.x, dy = H.fy - H.y, t = clamp(((x - H.x) * dx + (y - H.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(x - (H.x + dx * t), y - (H.y + dy * t)) < Math.max(14, 4 * s);
}
const angleAt = ([x, y]: Vec2) => { const H = hub(); return Math.atan2(H.y - y, x - H.x); };
let lastAng = 0, lastX = 0, lastT = 0, downX = 0, downT = 0, moved = 0;
canvas.addEventListener('pointerdown', e => {
  const p = local(e);
  canvas.setPointerCapture(e.pointerId);
  if (onHub(p)) { mode = 'crank'; camLock = camX - bodyX; lastAng = angleAt(p); handTurn = 0; canvas.classList.add('turning'); }
  else { mode = 'wind'; lastX = downX = p[0]; lastT = downT = e.timeStamp; moved = 0; }
  wake();
});
canvas.addEventListener('pointermove', e => {
  const p = local(e);
  if (mode === 'crank') {
    let d = angleAt(p) - lastAng;
    d -= TAU * Math.round(d / TAU);
    lastAng += d; handTurn += d;
    wake();
  } else if (mode === 'wind') {
    const dt = Math.max(8, e.timeStamp - lastT) / 1000, vx = (p[0] - lastX) / dt;
    moved += Math.abs(p[0] - lastX);
    lastX = p[0]; lastT = e.timeStamp;
    // A fast stroke is a firm gust; the gust grows quickly and fades slowly.
    const want = clamp(vx / (w * 0.55), -1.7, 1.7);
    const grow = Math.abs(want) > Math.abs(windUser) || Math.sign(want) !== Math.sign(windUser);
    windUser += (want - windUser) * (grow ? 0.35 : 0.06);
    wake();
  } else {
    const on = onHub(p);
    if (on !== hubHover) { hubHover = on; canvas.classList.toggle('grab', on); if (!raf) draw(); }
  }
});
function release(e: PointerEvent) {
  // A quick tap away from the hub puffs air toward the walker.
  if (mode === 'wind' && moved < 6 && e.timeStamp - downT < 350) {
    const p = local(e), dir = Math.sign(w / 2 + (bodyX - camX) * s - p[0]) || 1;
    windUser = clamp(windUser + dir * 0.8, -1.7, 1.7);
  }
  mode = null;
  canvas.classList.remove('turning');
  wake();
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('pointerleave', () => { if (!mode && hubHover) { hubHover = false; canvas.classList.remove('grab'); if (!raf) draw(); } });

/* ---------- controls ---------- */
// Time of day holds eight looks: five hours of the day, then three other worlds.
const TIMES: [string, string][] = [['0', 'Noon'], ['0.3', 'Golden hour'], ['0.6', 'Sunset'], ['0.8', 'Dusk'], ['1', 'Night'],
  ['end', 'End of the world'], ['alien', 'Alien night'], ['hole', 'Black hole']];
const lookOf = (v: string) => WORLDS[v] ?? todLook(Number(v));
// The flat 2D scene has no time of day and no camera move.
const storedTime = store.get(TIME_KEY);
const savedTime = sea && storedTime !== null && TIMES.some(([v]) => v === storedTime) ? storedTime : '0.6';
// Flare Dev rows scale the look's own flare; 1 keeps it.
const FLARE_KEYS = ['size', 'veil', 'streak', 'ghost'];
const flareCfg: Record<string, number> = { size: 1, veil: 1, streak: 1, ghost: 1, ...fxPreset('walker', 'flare'), ...fxStored('walker', 'flare', FLARE_KEYS) };
const setFlare = () => FLARE_KEYS.forEach((k, i) => { flareK[i] = flareCfg[k]; });
setFlare();
const flareRows = moduleRows('flare', flareCfg, () => { setFlare(); draw(); wake(); }, { only: FLARE_KEYS }) as SettingRow[];
const ui = initPage({ id: 'walker', bar: {
  // The three worlds stand under their own heading in the list.
  choice: sea ? ({ label: 'Time of day', display: 'stepper', value: savedTime,
    options: TIMES.map(([value, label]) => ({ value, label, ...(WORLDS[value] && { group: 'Other worlds' }) })), onPick: v => pickTime(v) } satisfies ChoiceSpec) : undefined,
  // Close-up swaps the far wide shot for the near one.
  actions: sea ? [{ verb: 'close', label: 'Close-up', key: 'V', onPress: () => setWide(viewTo === 0) }] : [],
  settings: [
    { type: 'choice', id: 'legs', label: 'Legs', value: '6', persist: true,
      options: [{ value: '4', label: '8' }, { value: '6', label: '12' }], onPick: v => { build(+v); draw(); wake(); } },
    ...(sea ? [{ type: 'toggle', id: 'cycle', label: 'Day cycle', value: false, persist: true, onToggle: on => setCycle(on) } satisfies ToggleRow] : []),
  ],
  reset: () => reset(),
  quality: true,
  dev: [...tv.devRows(), ...flareRows],
  keys: [['drag', 'blow a gust of wind'], ['drag the hub', 'turn the crank'], ['← →', 'blow a steady wind'],
    ...(sea ? ([['V', 'switch the close-up on and off']] satisfies KeyEntry[]) : [])],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Blow a gust of wind'], ['click', 'Blow a puff of wind'], ['drag hub', 'Turn the crank'],
    ['← →', 'Blow a steady wind'], ...(sea ? ([['V', 'Switch the close-up on and off']] satisfies KeyEntry[]) : []), ['R', 'Reset the toy']],
} });

// Wide stands the walker far off; Close is the near view.
function setWide(on: boolean, ease = true) {
  viewTo = on ? 1 : 0;
  if (!ease) { viewK = viewTo; lens(); }
  const close = ui.action('close');
  if (close) close.pressed = !on;
  if (ease) store.set(VIEW_KEY, on ? 'wide' : 'close');
  wake();
}
// A picked time eases in over about two seconds and stops the cycle.
function pickTime(v: string, ease = true) {
  if (ease) store.set(TIME_KEY, v);
  moodA = mood; moodB = lookOf(v); moodMix = ease ? 0 : 1;
  if (!ease) mood = moodB;
  if (!WORLDS[v]) tod = Number(v);
  if (todCycle) { todCycle = false; ui.setting('cycle')?.set(false); }
  lens();
  wake();
}
// Cycle swings the hour slowly between noon and night.
function setCycle(on: boolean) {
  todCycle = on;
  todPhase = Math.acos(clamp(1 - 2 * tod, -1, 1));
  if (on) { moodA = mood; moodMix = 0; }
  wake();
}
// While the day cycles, the Time of day list names the nearest hour.
function cycleName() {
  let best = 0;
  for (let k = 1; k < 5; k++) if (Math.abs(+TIMES[k][0] - tod) < Math.abs(+TIMES[best][0] - tod)) best = k;
  if (ui.choice && ui.choice.value !== TIMES[best][0]) ui.choice.set(TIMES[best][0]);
}
function reset() {
  theta = 0; u = 0; bodyX = 0; camX = 0; windUser = 0; keyWind = 0; wind = 0; rel = 0; vane = 0; prints = [];
  breezeOn = true; breezeAmt = 0; lullLeft = 0; lullIn = 25 + Math.random() * 30;
  build(pairs);
  draw();
  wake();
}

// The arrow keys gust and R resets; text fields and sheets keep their keys.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if ((e.target as Element | null)?.closest?.('input, textarea, select')) return;
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); keyWind = k === 'ArrowRight' ? 1 : -1; wake(); }
  else if ((k === 'r' || k === 'R') && !e.repeat) reset();
});
addEventListener('keyup', e => {
  if ((e.key === 'ArrowLeft' && keyWind < 0) || (e.key === 'ArrowRight' && keyWind > 0)) keyWind = 0;
});
addEventListener('blur', () => { keyWind = 0; });

onReducedChange(on => { reduce = on; camX = bodyX; if (!raf) draw(); });

/* ---------- start ---------- */
build(+ui.setting('legs').value || 6);
new ResizeObserver(fit).observe(stage);
onQuality(fit);
fit();
// The scene fits again when the bar changes its height.
ui.onCover(() => { if (footRoom() !== foot) fit(); });
// The saved time and view return at once, with no ease.
if (sea) {
  pickTime(savedTime, false);
  setWide(store.get(VIEW_KEY) !== 'close', false);
  if (ui.setting('cycle')?.value) setCycle(true);
}
mark('first-frame');
// The breeze starts the walk once the page is up.
wake();

/* ---------- vignette figure ---------- */
// One leg at a set crank angle, drawn from the same solver.
(() => {
  const svg = document.getElementById('leg')!;
  const J = solveLeg(0.9, false, new Float64Array(16));
  // Leg units map into the 300 by 220 view box.
  const k = 1.6, ox = 224, oy = 64;
  const P = (q: number) => `${(ox + J[q] * k).toFixed(1)} ${(oy - J[q + 1] * k).toFixed(1)}`;
  const line = (p: number, q: number, cls = '') => `<line class="${cls}" x1="${(ox + J[p] * k).toFixed(1)}" y1="${(oy - J[p + 1] * k).toFixed(1)}" x2="${(ox + J[q] * k).toFixed(1)}" y2="${(oy - J[q + 1] * k).toFixed(1)}"/>`;
  const loop = LOOP.map(([x, y], n) => `${n ? 'L' : 'M'}${(ox + x * k).toFixed(1)} ${(oy - y * k).toFixed(1)}`).join('') + 'Z';
  const joints = [O, A, B, P1, P2, P3, P4].map(q => { const [x, y] = P(q).split(' '); return `<circle cx="${x}" cy="${y}" r="3.2"/>`; }).join('');
  const [fx, fy] = P(F).split(' ');
  svg.innerHTML = `
    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="${ox}" cy="${oy}" r="${LEN.m * k}" stroke-width="1" opacity="0.35" stroke-dasharray="3 4"/>
      <path d="${loop}" stroke-width="1.25" opacity="0.55"/>
      <path d="M${P(B)}L${P(P1)}L${P(P2)}Z M${P(P4)}L${P(P3)}L${P(F)}Z" stroke-width="3.2"/>
      <g stroke-width="3.2">${line(B, P4)}${line(P2, P3)}${line(A, P4)}${line(A, P1)}</g>
      <g stroke-width="4" opacity="0.55">${line(O, B)}${line(O, A)}</g>
    </g>
    <g fill="var(--bg)" stroke="currentColor" stroke-width="1.5">${joints}<circle cx="${fx}" cy="${fy}" r="3.2"/></g>
    <path d="M${ox - 8} ${oy - 8}L${ox + 8} ${oy + 8}M${ox + 8} ${oy - 8}L${ox - 8} ${oy + 8}" stroke="currentColor" stroke-width="1" opacity="0.4"/>`;
})();
