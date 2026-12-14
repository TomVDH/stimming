import { initPage, sound, oklchRgb, onQuality, pixelRatio, stage, idle, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import type * as Three from 'three';
import type { RoomEnvironment as RoomEnvironmentType } from 'three/addons/environments/RoomEnvironment.js';

type ThreeModule = typeof Three;
type Lch = [number, number, number];
type Vec2 = [number, number];
type Vec3 = [number, number, number];
type Vec4 = [number, number, number, number];
type ShiftRow = [Float32Array | Uint8Array, (() => number) | 0];
interface Spring2D { x: number; z: number; vx: number; vz: number; ax: number; az: number }
interface Drop {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  r: number; q: number; qv: number;
  free: number; pull: number;
  gone?: boolean; cling?: boolean;
}
type BridgeEnd =
  | { kind: 'drop'; d: Drop }
  | { kind: 'tip'; k: number }
  | { kind: 'mag'; ox: number; oz: number; r: number };
interface Bridge {
  a: BridgeEnd; b: BridgeEnd; u: number; snap: number;
  len0: number; rn0: number; rn: number; age: number; cut: number; lenCut: number;
}
interface FerroUniforms {
  uCells: { value: Three.DataTexture };
  uBulk: { value: Three.DataTexture };
  uL: { value: Three.Vector2 };
  uC: { value: Three.Vector2 };
  uLam: { value: number };
  uCrowd: { value: number };
  uG: { value: number };
  uRclip: { value: number };
  uEps: { value: number };
  uAmax: { value: number };
  uRin: { value: number };
}
interface GlowUniforms {
  uInner: { value: number };
  uInnerCol: { value: Three.Color };
}
interface GlowRig {
  sprite: Three.Sprite;
  light: Three.PointLight;
}
interface FluidSpec {
  base: Lch; glow: Lch; inner: number; irid: number; rough: number; light: number;
}

stage('libs');
// The fluid choice restores from its own key.
const FLUID_KEY = 'stimming.ferro.fluid';
let fluidNow = 'ink';
try { const v = localStorage.getItem(FLUID_KEY); if (v && ['ink', 'alien', 'magma', 'oil'].includes(v)) fluidNow = v; } catch (err) { /* storage is optional */ }
// Each fluid's dot shows its glow; Oil shows its film.
const ui = initPage({ id: 'ferro', bar: {
  choice: { label: 'Fluid', value: fluidNow,
    options: [
      { value: 'ink', label: 'Ink', key: '1', dot: 'oklch(0.86 0.09 215)' },
      { value: 'alien', label: 'Alien', key: '2', dot: 'oklch(0.86 0.23 150)' },
      { value: 'magma', label: 'Magma', key: '3', dot: 'oklch(0.72 0.2 45)' },
      { value: 'oil', label: 'Oil', key: '4', dot: 'linear-gradient(135deg, oklch(0.74 0.14 320), oklch(0.82 0.12 200), oklch(0.88 0.13 95))' },
    ],
    onPick: v => {
      setFluid(v);
      try { localStorage.setItem(FLUID_KEY, fluidNow); } catch (err) { /* storage is optional */ }
    } },
  // Field sets the resting strength, as scroll and pinch do.
  slider: { label: 'Field', min: 0.5, max: 1.7, step: 0.01, value: 1, onInput: v => setDial(v) },
  actions: [{ verb: 'drip', label: 'Drip', key: 'D', onPress: () => drip() }],
  quality: true,
  keys: [['move', 'move the glow'], ['hold', 'charge the field'], ['scroll', 'change the field'], ['space', 'switch the full field on and off']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['move', 'Move the glow'], ['hold', 'Charge the field'], ['hold + drag', 'Move the drops'], ['release', 'Release the drops'],
    ['scroll', 'Change the field'], ['← → ↑ ↓', 'Move the glow'], ['+ -', 'Change the field'], ['space', 'Switch the full field on and off'],
    ['esc', 'Remove the glow'], ['D', 'Add a drop'], ['1 2 3 4', 'Change the fluid']],
} });
const panel = document.getElementById('pool')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; wake(); });
const TAU = Math.PI * 2, S3 = Math.sqrt(3) / 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Small screens get a coarser mesh and larger spikes.
const small = Math.min(innerWidth, innerHeight) < 700;

/* ---------- sound: synthesised, started by the first gesture ---------- */
const MAXV = 14, LEAD = 0.004, HUMV = 0.065;
let ac: AudioContext | null = null, out: GainNode | null = null, noise: AudioBuffer | null = null, askedAt = -1e9, voices = 0, crackNext = 0, restT = 0;
let humG: GainNode | null = null, humF: AudioParam | null = null, humAt = -1, humTone = -1;
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// Busy moments soften each voice; the compressor catches the rest.
const level = () => 1 / (1 + 0.08 * voices);

function audio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (err) { return; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.12;
    out = ac.createGain();
    out.gain.value = 0.55;
    out.connect(comp);
    comp.connect(ac.destination);
    // One second of white noise feeds every burst.
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // The hum: a buzzing fundamental and a beating octave, lowpassed.
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g1 = ac.createGain(), g2 = ac.createGain();
    const lp = ac.createBiquadFilter();
    o1.type = 'sawtooth';
    o1.frequency.value = 50;
    o2.frequency.value = 100.6;
    g1.gain.value = 0.5;
    g2.gain.value = 0.8;
    lp.type = 'lowpass';
    lp.frequency.value = 150;
    lp.Q.value = 0.9;
    humG = ac.createGain();
    humG.gain.value = 0;
    o1.connect(g1).connect(lp);
    o2.connect(g2).connect(lp);
    lp.connect(humG).connect(out);
    o1.start();
    o2.start();
    humF = lp.frequency;
  }
  if (ac.state !== 'running') { askedAt = performance.now(); ac.resume()?.catch(() => {}); }
}
// A context still waking queues sounds for a moment.
function live() {
  if (!sound.on || !ac || ac.state === 'closed') return null;
  return ac.state === 'running' || performance.now() - askedAt < 250 ? ac : null;
}
function track(src: AudioScheduledSourceNode, ...tails: AudioNode[]) {
  voices++;
  src.onended = () => { voices--; tails.forEach(n => n.disconnect()); };
}
// Once the field is gone, the context sleeps until the next gesture.
function rest() {
  clearTimeout(restT);
  if (!ac || ac.state !== 'running') return;
  restT = setTimeout(() => {
    if (!raf && Fs.x < 0.01 && ac?.state === 'running') ac.suspend()?.catch(() => {});
  }, 1500);
}
const GESTURE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', 'd', 'D', '-', '=', '+']);
function unlock(e: Event) {
  if (!sound.on || (e.type === 'keydown' && !GESTURE_KEYS.has((e as KeyboardEvent).key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!ac && e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
  audio();
}
// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

// Field strength sets the hum's level and brightness.
function hum(v: number, bright: number) {
  if (!humG || !humF || !ac) return;
  const lv = live() ? v : 0;
  if (Math.abs(lv - humAt) < 0.004 && Math.abs(bright - humTone) < 0.02) return;
  humAt = lv;
  humTone = bright;
  const t = ac.currentTime;
  humG.gain.cancelScheduledValues(t);
  humG.gain.setTargetAtTime(lv * HUMV, t, 0.12);
  humF.setTargetAtTime(150 + 450 * bright, t, 0.2);
}
// A wet bead: a falling sine blip over a soft noise tick.
function crackle(amp: number) {
  const a = live();
  if (!a || !out || voices >= MAXV) return;
  const t0 = a.currentTime + LEAD, t = Math.max(t0, crackNext);
  // A burst of new spikes thins to a patter.
  if (t - t0 > 0.07) return;
  crackNext = t + 0.018 + Math.random() * 0.03;
  const g = level() * amp * jit(0.25), f = 1250 * jit(0.3);
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 0.4, t + 0.035);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.06 * g, t + 0.002);
  og.gain.setTargetAtTime(0, t + 0.002, 0.01);
  o.connect(og).connect(out);
  o.start(t);
  o.stop(t + 0.07);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  bp.type = 'bandpass';
  bp.frequency.value = 2400 * jit(0.25);
  bp.Q.value = 1.3;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.09 * g, t + 0.0006);
  ng.gain.setTargetAtTime(0, t + 0.0006, 0.004);
  src.connect(bp).connect(ng).connect(out);
  src.start(t, Math.random() * 0.9, 0.025);
  track(o, og, bp, ng);
}
// A wet blip: one sine glides between two pitches.
function bloop(f0: number, f1: number, dur: number, amp: number) {
  const a = live();
  if (!a || !out || voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level() * amp;
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(g, t + 0.003);
  og.gain.setTargetAtTime(0, t + 0.003, dur * 0.4);
  o.connect(og).connect(out);
  o.start(t);
  o.stop(t + dur * 2.5 + 0.02);
  track(o, og);
}
// A spike throws a bead: an upward slurp over a wet click.
const slurp = () => { bloop(260 * jit(0.15), 760 * jit(0.1), 0.07, 0.07); crackle(0.5); };
// A bead pinches off the hanging blob.
const pinch = () => bloop(520 * jit(0.1), 980, 0.045, 0.05);
// Two beads merge: a low blop, deeper for big beads.
const blop = (r: number) => { const f = clamp(380 * (RSPIT / r), 160, 700) * jit(0.08); bloop(f, f * 0.6, 0.06, 0.06); };
// A bead lands in the pool: a rising plip.
function plip(r: number, sp: number) {
  const f = clamp(620 * (RSPIT / r) ** 0.8, 260, 1300) * jit(0.1);
  bloop(f * 0.6, f * 1.8, 0.05, 0.05 + 0.05 * clamp(sp / 3));
}

/* ---------- the field and the spike lattice ---------- */
// The dish's inner radius is 1; the fluid rests at y = 0.
const RIN = 1, K = 9, KW = 2 * K + 1, RHO = 0.7;
// Lattice spacing, hover spike height, mesh vertices per spacing.
const LAM = small ? 0.16 : 0.15, A0 = LAM * 1.05, MESH_N = small ? 10 : 14;
// Field falloff, spike threshold, hover and pressed strengths.
const SIG2 = 0.42 ** 2, FC = 0.36, HOVER = 1, STRONG = 2;
// Crowding radius in lattice units; lean falloff and maximum.
const CS2 = 3.2 ** 2, SIGL = 0.3, LEANMAX = 0.22;
// The scroll dial sets the resting field; a hold charges it to STRONG.
const DMIN = 0.5, DMAX = 1.7, CHARGE_UP = 2.6, CHARGE_DOWN = 6;
// pen holds the stylus pressure while pressed, else -1.
const mag = { x: 0, z: 0, present: false, pressed: false, locked: false, via: '', dial: HOVER, charge: 0, pen: -1 };
const Fs = { x: 0, v: 0 };
// E is the field envelope; it follows the magnet on a spring.
// L is the window centre, always a node of the fixed world lattice.
const E: Spring2D = { x: 0, z: 0, vx: 0, vz: 0, ax: 0, az: 0 }, L = { x: 0, z: 0, i: 0, j: 0 };
// Crowding radius in world units, squared.
const CW2 = CS2 * LAM * LAM;
let crowdNow = 0, idleAmt = 0, stirT = 0, tNow = 0, amax = 0;

// One cell per lattice point, axial coordinates within K rings.
const NC = 1 + 3 * K * (K + 1);
const CU = new Float32Array(NC), CV = new Float32Array(NC), CR = new Float32Array(NC);
const CI = new Int16Array(NC), CJ = new Int16Array(NC), SRC = new Int16Array(NC);
const CF = new Float32Array(NC), WA = new Float32Array(NC), WS = new Float32Array(NC), PH = new Float32Array(NC);
const A = new Float32Array(NC), VA = new Float32Array(NC), SX = new Float32Array(NC), SZ = new Float32Array(NC);
const VSX = new Float32Array(NC), VSZ = new Float32Array(NC), COFF = new Int32Array(NC), FORM = new Uint8Array(NC);
// Each cell's crowded world position and crowding weight.
const NX = new Float32Array(NC), NZ = new Float32Array(NC), CE = new Float32Array(NC);
const CD = new Float32Array(KW * KW * 4), CIDX = new Int16Array(KW * KW).fill(-1);
let nc = 0;
for (let j = -K; j <= K; j++) for (let i = -K; i <= K; i++) {
  if (Math.abs(i + j) > K) continue;
  CI[nc] = i;
  CJ[nc] = j;
  CU[nc] = i + j / 2;
  CV[nc] = j * S3;
  CR[nc] = Math.hypot(CU[nc], CV[nc]);
  // Cells near the texture edge never rise.
  CF[nc] = smooth(7.6, 5.6, CR[nc]);
  COFF[nc] = ((j + K) * KW + i + K) * 4;
  CIDX[(j + K) * KW + i + K] = nc;
  // Each spike springs at its own slightly different rate.
  WA[nc] = jit(0.15);
  WS[nc] = jit(0.18);
  PH[nc] = Math.random() * TAU;
  nc++;
}

// Spikes stand on fixed world nodes; the window steps whole cells.
// Cell state moves with the step, so no spike slides.
const SHIFT: ShiftRow[] = [[A, 0], [VA, 0], [SX, 0], [SZ, 0], [VSX, 0], [VSZ, 0], [FORM, 0], [NX, 0], [NZ, 0], [CE, 0],
  [WA, () => jit(0.15)], [WS, () => jit(0.18)], [PH, () => Math.random() * TAU]];
function anchor(x: number, z: number) {
  const fj = z / (S3 * LAM), fi = x / LAM - 0.5 * fj, fk = -fi - fj;
  let ri = Math.round(fi), rj = Math.round(fj);
  const rk = Math.round(fk), di0 = Math.abs(ri - fi), dj0 = Math.abs(rj - fj), dk0 = Math.abs(rk - fk);
  if (di0 > dj0 && di0 > dk0) ri = -rj - rk;
  else if (dj0 > dk0) rj = -ri - rk;
  const di = ri - L.i, dj = rj - L.j;
  if (!di && !dj) return;
  // The window holds until the envelope is well past the cell edge.
  if (Math.hypot(x - L.x, z - L.z) < 0.62 * LAM) return;
  for (let k = 0; k < nc; k++) {
    const i = CI[k] + di, j = CJ[k] + dj;
    SRC[k] = Math.abs(i) <= K && Math.abs(j) <= K ? CIDX[(j + K) * KW + i + K] : -1;
  }
  for (const [arr, fill] of SHIFT) {
    const old = arr.slice();
    for (let k = 0; k < nc; k++) arr[k] = SRC[k] >= 0 ? old[SRC[k]] : fill ? fill() : 0;
  }
  // SPT stores times; a new cell has never thrown.
  const spt = SPT.slice();
  for (let k = 0; k < nc; k++) SPT[k] = SRC[k] >= 0 ? spt[SRC[k]] : -9;
  // Necks on a spike tip follow that spike to its new cell.
  for (const br of bridges) for (const e of [br.a, br.b]) {
    if (e.kind !== 'tip' || e.k < 0) continue;
    const i = CI[e.k] - di, j = CJ[e.k] - dj;
    e.k = Math.abs(i) <= K && Math.abs(j) <= K ? CIDX[(j + K) * KW + i + K] : -1;
  }
  L.i = ri;
  L.j = rj;
  L.x = (ri + rj / 2) * LAM;
  L.z = rj * S3 * LAM;
}

function spring2(s: Spring2D, tx: number, tz: number, w: number, z: number, h: number) {
  s.ax = w * w * (tx - s.x) - 2 * z * w * s.vx;
  s.az = w * w * (tz - s.z) - 2 * z * w * s.vz;
  s.vx += s.ax * h;
  s.vz += s.az * h;
  s.x += s.vx * h;
  s.z += s.vz * h;
}
// Spikes swell, sway and melt on their own springs.
function cellsStep(h: number, F: number, crowd: number, atten: number, mx: number, mz: number) {
  const wr = reduce ? 22 : 10, zr = reduce ? 1 : 0.32, wf = reduce ? 18 : 6.5, zf = reduce ? 1 : 0.8;
  const ws = reduce ? 20 : 13, zs = reduce ? 1 : 0.16;
  let busy = false, top = 0;
  for (let k = 0; k < nc; k++) {
    // A strong field packs the nodes toward the envelope centre.
    const bx = L.x + CU[k] * LAM - E.x, bz = L.z + CV[k] * LAM - E.z, b2 = bx * bx + bz * bz;
    const ce = Math.exp(-b2 / CW2), s = 1 - crowd * ce, dx = bx * s, dz = bz * s, x = E.x + dx, z = E.z + dz;
    NX[k] = x;
    NZ[k] = z;
    CE[k] = ce;
    // The field falls off like a dipole's; spikes need a threshold.
    const f = F / (1 + (dx * dx + dz * dz) / SIG2) ** 1.5;
    let at = 0;
    if (f > FC) {
      at = A0 * ((f - FC) / (1 - FC)) ** 0.7 * atten * CF[k] * smooth(0.95, 0.74, Math.hypot(x, z));
      // The idle ripple runs outward from the envelope centre.
      if (idleAmt) at *= 1 + 0.1 * idleAmt * Math.sin(tNow * 2.3 - (Math.sqrt(b2) / LAM) * 1.1 + PH[k] * 0.35);
    }
    const up = at > A[k], om = (up ? wr : wf) * WA[k], ze = up ? zr : zf;
    VA[k] += (om * om * (at - A[k]) - 2 * ze * om * VA[k]) * h;
    A[k] += VA[k] * h;
    if (at === 0 && Math.abs(A[k]) < 1e-5 && Math.abs(VA[k]) < 1e-4) { A[k] = 0; VA[k] = 0; }
    // Spikes lean toward the magnet, most at middle distance.
    const lx = mx - x, lz = mz - z, lr = Math.hypot(lx, lz);
    let tx = 0, tz = 0;
    if (lr > 1e-5) {
      const q = lr / SIGL, m = (2 * LEANMAX * q) / (1 + q * q) / lr;
      tx = lx * m;
      tz = lz * m;
    }
    if (A[k] < 1e-4 && at === 0) {
      SX[k] = tx; SZ[k] = tz; VSX[k] = VSZ[k] = 0;
    } else {
      // Each tip sways on its own spring as the lean target moves.
      const os = ws * WS[k];
      VSX[k] += (os * os * (tx - SX[k]) - 2 * zs * os * VSX[k]) * h;
      VSZ[k] += (os * os * (tz - SZ[k]) - 2 * zs * os * VSZ[k]) * h;
      SX[k] += VSX[k] * h;
      SZ[k] += VSZ[k] * h;
      if (Math.abs(tx - SX[k]) + Math.abs(tz - SZ[k]) > 2e-3 || Math.abs(VSX[k]) + Math.abs(VSZ[k]) > 2e-2) busy = true;
    }
    if (Math.abs(at - A[k]) > 1e-4 || Math.abs(VA[k]) > 1e-3) busy = true;
    if (A[k] > top) top = A[k];
    // A spike crossing half height makes a wet click.
    if (!FORM[k]) {
      if (A[k] > 0.45 * A0 && VA[k] > 0) { FORM[k] = 1; crackle(clamp(VA[k] / (A0 * 6), 0.15, 1)); }
    } else if (A[k] < 0.2 * A0) FORM[k] = 0;
  }
  amax = top;
  return busy;
}

/* ---------- the pool: a shallow-water heightfield ---------- */
const G = small ? 96 : 128, DX = (2 * RIN) / G;
const H = new Float32Array(G * G), V = new Float32Array(G * G), P = new Float32Array(G * G), PHI = new Float32Array(G * G);
let IN = new Int32Array(0), NL = new Int32Array(0), NR = new Int32Array(0), NU = new Int32Array(0), ND = new Int32Array(0);
let GXW = new Float32Array(0), GZW = new Float32Array(0), ACC = new Float32Array(0), FO = new Int32Array(0), FI = new Int32Array(0);
let NIN = 0, pOn = false;
function simInit() {
  const ins = new Uint8Array(G * G), at = (i: number) => -RIN + (i + 0.5) * DX, list: number[] = [];
  for (let z = 0; z < G; z++) for (let x = 0; x < G; x++) {
    if (Math.hypot(at(x), at(z)) < RIN) { ins[z * G + x] = 1; list.push(z * G + x); }
  }
  NIN = list.length;
  IN = Int32Array.from(list);
  NL = new Int32Array(NIN); NR = new Int32Array(NIN); NU = new Int32Array(NIN); ND = new Int32Array(NIN);
  GXW = new Float32Array(NIN); GZW = new Float32Array(NIN); ACC = new Float32Array(NIN);
  // Wall neighbours point back at the cell: no flow through the wall.
  for (let m = 0; m < NIN; m++) {
    const k = IN[m], x = k % G, z = (k / G) | 0;
    NL[m] = x > 0 && ins[k - 1] ? k - 1 : k;
    NR[m] = x < G - 1 && ins[k + 1] ? k + 1 : k;
    NU[m] = z > 0 && ins[k - G] ? k - G : k;
    ND[m] = z < G - 1 && ins[k + G] ? k + G : k;
    GXW[m] = at(x);
    GZW[m] = at(z);
  }
  // Wall cells copy their nearest fluid cell, so sampling stays smooth.
  const fo: number[] = [], fi: number[] = [];
  for (let z = 0; z < G; z++) for (let x = 0; x < G; x++) {
    const k = z * G + x;
    if (ins[k] || Math.hypot(at(x), at(z)) > RIN + 3 * DX) continue;
    let best = -1, bd = Infinity;
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) {
      const xx = x + a, zz = z + b;
      if (xx < 0 || zz < 0 || xx >= G || zz >= G || !ins[zz * G + xx]) continue;
      if (a * a + b * b < bd) { bd = a * a + b * b; best = zz * G + xx; }
    }
    if (best >= 0) { fo.push(k); fi.push(best); }
  }
  FO = Int32Array.from(fo);
  FI = Int32Array.from(fi);
}
// The pull is a pressure head: a tight mound, a broad swell.
function pressure(F: number) {
  if (F < 1e-4) {
    if (pOn) { P.fill(0); pOn = false; }
    return;
  }
  pOn = true;
  const hm = 0.05 * F, hb = 0.018 * F, ex = E.x, ez = E.z;
  for (let m = 0; m < NIN; m++) {
    const dx = GXW[m] - ex, dz = GZW[m] - ez, d2 = dx * dx + dz * dz;
    P[IN[m]] = hm * Math.exp(-d2 / 0.073) + hb * Math.exp(-d2 / 0.38);
  }
}
// Waves carry the pool toward the pull; volume is conserved.
function simulate(dt: number) {
  const n = Math.max(1, Math.ceil(dt * 180 - 1e-6)), h = dt / n;
  const c2 = 1.21 / (DX * DX), nu = 0.0035 / (DX * DX), damp = 1 - (reduce ? 9 : 2.4) * h;
  let top = 0;
  for (let s = 0; s < n; s++) {
    for (let m = 0; m < NIN; m++) { const k = IN[m]; PHI[k] = H[k] - P[k]; }
    for (let m = 0; m < NIN; m++) {
      const k = IN[m], a = NL[m], b = NR[m], c = NU[m], d = ND[m];
      ACC[m] = c2 * (PHI[a] + PHI[b] + PHI[c] + PHI[d] - 4 * PHI[k]) + nu * (V[a] + V[b] + V[c] + V[d] - 4 * V[k]);
    }
    top = 0;
    for (let m = 0; m < NIN; m++) {
      const k = IN[m], v = (V[k] + ACC[m] * h) * damp;
      V[k] = v;
      H[k] += v * h;
      if (v > top) top = v; else if (-v > top) top = -v;
    }
  }
  for (let m = 0; m < FO.length; m++) H[FO[m]] = H[FI[m]];
  return top;
}

/* ---------- drops: beads that leap, hang, merge and splash ---------- */
// Gravity, magnet underside height at hover, pull strength.
const GRAV = 5.5, YA = 0.62, KP = 18;
// Each unit of field brings the magnet this much closer.
const DIP = 0.07;
// Beads gather under the glow in this radius and height.
const MR = 0.068, MH = 0.14;
// Bead cap, beads per press, thrown size, drip size.
const NDROP = 16, SPITS = 4, RSPIT = 0.046, RDRIP = 0.07;
const drops: Drop[] = [], SPT = new Float32Array(NC).fill(-9);
const spit = { left: 0, next: 0, was: false };
// pullY is the glow's underside; beads cling just below it.
let pullX = 0, pullY = YA, pullZ = 0, pullF = 0, crownK = -1;
// Lift raises the glow out of frame.
const lift = { x: 2.6, v: 0 };
// The magnet hovers lower near the rim.
// It hovers lowest near the back rim.
function hoverY(x: number, z: number) {
  const o = Math.max(0, Math.hypot(x, z) - 0.55);
  return YA - 0.5 * o * o * (z < 0 ? 1.7 : 1);
}

// Pool height at a point, bilinear, as the shader reads it.
function bulkAt(x: number, z: number) {
  const gx = clamp((x * 0.5 + 0.5) * G - 0.5, 0, G - 1.001), gz = clamp((z * 0.5 + 0.5) * G - 0.5, 0, G - 1.001);
  const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, k = j * G + i;
  return (H[k] * (1 - fx) + H[k + 1] * fx) * (1 - fz) + (H[k + G] * (1 - fx) + H[k + G + 1] * fx) * fz;
}
// The nearest spike's height at a point; crownK keeps its cell.
function crownAt(x: number, z: number) {
  crownK = -1;
  if (amax < 1e-4) return 0;
  const px = x - E.x, pz = z - E.z;
  let qx = px, qz = pz;
  // Two passes undo the crowding near the envelope centre.
  for (let it = 0; it < 2; it++) {
    const s = 1 - crowdNow * Math.exp(-(qx * qx + qz * qz) / CW2);
    qx = px / s;
    qz = pz / s;
  }
  const u = (E.x + qx - L.x) / LAM, v = (E.z + qz - L.z) / LAM;
  const fj = v / S3, fi = u - 0.5 * fj, fk = -fi - fj;
  let ri = Math.round(fi), rj = Math.round(fj);
  const rk = Math.round(fk), di = Math.abs(ri - fi), dj = Math.abs(rj - fj), dk = Math.abs(rk - fk);
  if (di > dj && di > dk) ri = -rj - rk;
  else if (dj > dk) rj = -ri - rk;
  if (Math.abs(ri) > K || Math.abs(rj) > K) return 0;
  const k = CIDX[(rj + K) * KW + ri + K];
  if (k < 0 || A[k] <= 0) return 0;
  const q = Math.hypot(u - CU[k], v - CV[k]) / RHO;
  if (q >= 1) return 0;
  crownK = k;
  const b = 1 - q * q;
  return A[k] * b * b * b;
}
// World position of a spike's tip.
function tipOf(k: number): Vec3 {
  const x = NX[k], z = NZ[k], a = Math.max(0, A[k]);
  let sx = SX[k], sz = SZ[k];
  const sl = Math.hypot(sx, sz);
  if (sl > 0.35) { sx *= 0.35 / sl; sz *= 0.35 / sl; }
  return [x + sx * a, bulkAt(x, z) + a, z + sz * a];
}
// A free bead ignores the magnet and other beads for a moment.
function addDrop(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, free = 0) {
  if (drops.length >= NDROP) return null;
  const d: Drop = { x, y, z, vx, vy, vz, r, q: 0, qv: 0, free, pull: 0 };
  drops.push(d);
  return d;
}
// A tall spike throws a bead from its tip toward the magnet.
function spitOne() {
  let pk = -1, best = -1;
  for (let k = 0; k < nc; k++) {
    if (A[k] < 0.7 * amax || tNow - SPT[k] < 0.8) continue;
    const s = A[k] * (0.6 + Math.random() * 0.8);
    if (s > best) { best = s; pk = k; }
  }
  if (pk < 0) return;
  const [x, y, z] = tipOf(pk), r = RSPIT * jit(0.12);
  const dx = pullX - x, dy = pullY - r - y, dz = pullZ - z, l = Math.hypot(dx, dy, dz) || 1;
  const d = addDrop(x, y + r * 0.5, z, (dx / l) * 1.4, (dy / l) * 1.4 + 0.5, (dz / l) * 1.4, r);
  if (!d) return;
  // A neck holds the bead to the tip; the spike stretches up.
  SPT[pk] = tNow;
  VA[pk] += 0.5;
  bridge({ kind: 'tip', k: pk }, { kind: 'drop', d }, 0.66, 0.12);
  slurp();
}
// A landing bead dents the pool; the dent rings outward.
function splash(x: number, z: number, amp: number) {
  for (let m = 0; m < NIN; m++) {
    const dx = GXW[m] - x, dz = GZW[m] - z, d2 = dx * dx + dz * dz;
    if (d2 < 0.03) V[IN[m]] -= amp * Math.exp(-d2 / 0.0035);
  }
}
function dropsStep(dt: number) {
  if (!drops.length) return false;
  const n = Math.max(1, Math.ceil(dt * 240 - 1e-6)), h = dt / n, wq = 26, zq = 0.14;
  for (let s = 0; s < n; s++) {
    for (const d of drops) {
      let ax = 0, ay = -GRAV, az = 0, drag = 0.4, pull = 0;
      // The magnet pulls beads up under it; a long reach lets go.
      if (pullF > 0 && d.free <= 0) {
        const dx = pullX - d.x, dy = pullY - 0.35 * d.r - d.y, dz = pullZ - d.z, l2 = dx * dx + dy * dy + dz * dz;
        pull = pullF * Math.exp(-l2 / 0.15);
        const m = (KP * pull) / Math.sqrt(0.0144 + l2);
        ax += dx * m;
        ay += dy * m;
        az += dz * m;
        drag += 7 * pull;
      }
      d.pull = pull;
      d.vx += (ax - drag * d.vx) * h;
      d.vy += (ay - drag * d.vy) * h;
      d.vz += (az - drag * d.vz) * h;
      d.x += d.vx * h;
      d.y += d.vy * h;
      d.z += d.vz * h;
      d.free -= h;
      // A bead stops just under the glow and hangs there.
      if (lift.x < 0.5 && d.y > pullY - 0.8 * d.r && d.y < pullY + MH && Math.hypot(d.x - pullX, d.z - pullZ) < MR + 0.5 * d.r) {
        d.y = pullY - 0.8 * d.r;
        if (d.vy > 0) { d.qv -= d.vy * 3; d.vy = 0; }
      }
      // Each bead wobbles on its own squash spring.
      d.qv += (-wq * wq * d.q - 2 * zq * wq * d.qv) * h;
      d.q += d.qv * h;
      // The dish wall keeps every bead inside.
      const rr = Math.hypot(d.x, d.z), lim = RIN - d.r;
      if (rr > lim) {
        const nx = d.x / rr, nz = d.z / rr, vn = d.vx * nx + d.vz * nz;
        d.x = nx * lim;
        d.z = nz * lim;
        if (vn > 0) { d.vx -= 1.5 * vn * nx; d.vz -= 1.5 * vn * nz; }
      }
    }
  }
  // Touching beads merge into one bead of the same volume.
  for (let i = 0; i < drops.length; i++) {
    const a = drops[i];
    for (let j = drops.length - 1; j > i; j--) {
      const b = drops[j], rs = (a.r + b.r) * 0.85;
      if (a.free > 0 || b.free > 0) continue;
      if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 > rs * rs) continue;
      const va = a.r ** 3, vb = b.r ** 3, wa = va / (va + vb), wb = 1 - wa;
      a.x = a.x * wa + b.x * wb;
      a.y = a.y * wa + b.y * wb;
      a.z = a.z * wa + b.z * wb;
      a.vx = a.vx * wa + b.vx * wb;
      a.vy = a.vy * wa + b.vy * wb;
      a.vz = a.vz * wa + b.vz * wb;
      a.r = Math.cbrt(va + vb);
      a.qv += 4;
      b.gone = true;
      drops.splice(j, 1);
      blop(a.r);
    }
  }
  // A blob too heavy for the magnet drips from its underside.
  for (let i = 0, n0 = drops.length; i < n0; i++) {
    const d = drops[i];
    if (d.r <= RDRIP || d.pull < 0.5 || drops.length >= NDROP) continue;
    const r2 = d.r * 0.68;
    d.r = Math.cbrt(d.r ** 3 - r2 ** 3);
    d.qv -= 5;
    const c = addDrop(d.x, d.y - d.r - r2 * 0.6, d.z, d.vx, d.vy - 0.5, d.vz, r2, 0.4);
    if (c) bridge({ kind: 'drop', d }, { kind: 'drop', d: c }, 0.6, 0.16);
  }
  // A clinging bead that loses the field falls.
  // A neck joins it to the magnet until it snaps.
  for (const d of drops) {
    if (d.pull > 0.55 && Math.abs(d.y - (pullY - 0.8 * d.r)) < 0.05) d.cling = true;
    else if (d.cling && d.pull < 0.3) {
      d.cling = false;
      const ox = clamp(d.x - pullX, -0.035, 0.035), oz = clamp(d.z - pullZ, -0.035, 0.035);
      bridge({ kind: 'mag', ox, oz, r: 0.014 }, { kind: 'drop', d }, 0.5, 0.2);
    }
  }
  // Falling beads land on the pool or a spike and rejoin the fluid.
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    if (d.vy > 0) continue;
    const top = bulkAt(d.x, d.z) + crownAt(d.x, d.z), k = crownK;
    if (d.y - d.r * 0.4 > top) continue;
    const sp = Math.hypot(d.vx, d.vy, d.vz), vol = (d.r / RSPIT) ** 3;
    splash(d.x, d.z, Math.min(0.7, 0.12 * vol ** 0.6 * (0.4 + sp)));
    // A hit spike ducks and springs back.
    if (k >= 0) VA[k] -= Math.min(3, sp) * 0.6 * Math.cbrt(vol);
    d.gone = true;
    drops.splice(i, 1);
    // A big bead landing hard splits into smaller ones.
    if (sp > 1.6 && d.r > 0.045) {
      const kids = d.r > 0.06 ? 3 : 2, a0 = Math.random() * TAU;
      for (let c = 0; c < kids; c++) {
        const a = a0 + (c / kids) * TAU + (Math.random() - 0.5) * 0.6, hs = 0.35 + Math.random() * 0.35;
        addDrop(d.x, top + d.r * 0.8, d.z, Math.cos(a) * hs, 0.55 + 0.18 * sp, Math.sin(a) * hs, d.r * 0.6, 0.15);
      }
    }
    plip(d.r, sp);
  }
  for (const d of drops) {
    if (Math.abs(d.vx) + Math.abs(d.vy) + Math.abs(d.vz) > 4e-3 || Math.abs(d.qv) > 3e-3 || Math.abs(d.q) > 1e-3) return true;
  }
  return false;
}
// Drip: a big drop falls from above the magnet, or anywhere.
function drip() {
  if (!ready) return;
  const r = 0.062 * jit(0.08);
  // A low magnet sheds the drop from its underside.
  if (lift.x < 0.25 && Math.hypot(pullX, pullZ) < 0.9) {
    const d = addDrop(pullX, pullY - r * 0.9, pullZ, 0, -0.1, 0, r, 0.7);
    if (!d) return;
    d.qv = -3;
    bridge({ kind: 'mag', ox: 0, oz: 0, r: 0.014 }, { kind: 'drop', d }, 0.55, 0.2);
    wake();
    return;
  }
  // Otherwise the drop falls from above the frame.
  const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * 0.55;
  const d = addDrop(Math.cos(a) * rr, 1.7, Math.sin(a) * rr, 0, -0.6, 0, r);
  if (!d) return;
  d.qv = 4;
  pinch();
  wake();
}

/* ---------- necks: liquid bridges that thin, snap and recoil ---------- */
// Bridge cap, recoil time, bridge pull-back strength.
const NBR = 8, CUT_T = 0.13, BT = 30;
const bridges: Bridge[] = [], EA: Vec4 = [0, 0, 0, 0], EB: Vec4 = [0, 0, 0, 0];
// u sets the break point, from end a to end b.
function bridge(a: BridgeEnd, b: BridgeEnd, u: number, snap: number) {
  if (bridges.length >= NBR) bridges.shift();
  const br: Bridge = { a, b, u, snap, len0: 0, rn0: 0, rn: 0, age: 0, cut: -1, lenCut: 0 };
  ends(br);
  br.len0 = Math.min(Math.hypot(EB[0] - EA[0], EB[1] - EA[1], EB[2] - EA[2]), snap * 0.5);
  br.rn0 = br.rn = 0.75 * Math.min(EA[3], EB[3]);
  bridges.push(br);
}
// Centre and neck radius of one end.
// The result is false when the bead is gone.
function endRaw(e: BridgeEnd, out: Vec4) {
  if (e.kind === 'drop') {
    if (e.d.gone) return false;
    out[0] = e.d.x; out[1] = e.d.y; out[2] = e.d.z; out[3] = e.d.r;
  } else if (e.kind === 'tip') {
    // The spike can leave the window; its neck then lets go.
    if (e.k < 0) return false;
    const t = tipOf(e.k);
    out[0] = t[0]; out[1] = t[1] - 0.05; out[2] = t[2]; out[3] = 0.026;
  } else {
    out[0] = pullX + e.ox; out[1] = pullY + 0.006; out[2] = pullZ + e.oz; out[3] = e.r;
  }
  return true;
}
// Neck ends: a bead's end sits inside it, facing the other end.
function ends(br: Bridge): [boolean, boolean] {
  const okA = endRaw(br.a, EA), okB = endRaw(br.b, EB);
  const dx = EB[0] - EA[0], dy = EB[1] - EA[1], dz = EB[2] - EA[2], l = Math.hypot(dx, dy, dz) || 1;
  for (const [e, P, s] of [[br.a, EA, 1], [br.b, EB, -1]] satisfies [BridgeEnd, Vec4, number][]) {
    if (e.kind !== 'drop') continue;
    const r = P[3], m = Math.min(0.5 * r, 0.45 * l) * s;
    P[0] += (dx / l) * m; P[1] += (dy / l) * m; P[2] += (dz / l) * m;
    P[3] = 0.8 * r;
  }
  return [okA, okB];
}
function snap(br: Bridge, len: number, both: boolean) {
  br.cut = 0;
  br.lenCut = len;
  pinch();
  // Each side recoils: beads wobble, a spike drops back down.
  for (const e of [br.a, br.b]) {
    if (e.kind === 'drop' && !e.d.gone) e.d.qv += 7;
    if (e.kind === 'tip' && e.k >= 0) { A[e.k] *= 0.6; VA[e.k] = -1.3; FORM[e.k] = 0; }
  }
  // A long neck leaves one tiny satellite bead behind.
  if (both && br.a.kind !== 'tip' && len > 0.08 && drops.length < NDROP) {
    const u = br.u, x = EA[0] + (EB[0] - EA[0]) * u, y = EA[1] + (EB[1] - EA[1]) * u, z = EA[2] + (EB[2] - EA[2]) * u;
    addDrop(x, y, z, 0, -0.2, 0, 0.013, 0.25);
  }
}
function bridgesStep(dt: number) {
  for (let i = bridges.length - 1; i >= 0; i--) {
    const br = bridges[i], [okA, okB] = ends(br);
    const dx = EB[0] - EA[0], dy = EB[1] - EA[1], dz = EB[2] - EA[2], len = Math.hypot(dx, dy, dz);
    br.age += dt;
    if (br.cut >= 0) {
      br.cut += reduce ? dt * 2 : dt;
      if (br.cut > CUT_T || (!okA && !okB)) bridges.splice(i, 1);
      continue;
    }
    // The neck thins as it stretches, fastest just before it breaks.
    const f = clamp((br.snap - len) / (br.snap - br.len0));
    br.rn = br.rn0 * Math.sqrt(f);
    if (!okA || !okB || f < 0.05 || br.age > 0.9) { snap(br, len, okA && okB); continue; }
    // Surface tension holds each bead back toward the other end.
    const k = (BT * Math.max(0, len - br.len0) * f * dt) / (len || 1);
    if (br.a.kind === 'drop') { br.a.d.vx += dx * k; br.a.d.vy += dy * k; br.a.d.vz += dz * k; }
    if (br.b.kind === 'drop') { br.b.d.vx -= dx * k; br.b.d.vy -= dy * k; br.b.d.vz -= dz * k; }
  }
  return bridges.length > 0;
}

/* ---------- one step of everything ---------- */
const ARROWS: Record<string, Vec2> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const keys = new Set<string>();
function step(dt: number) {
  tNow += dt;
  if (keys.size) {
    let kx = 0, kz = 0;
    for (const k of keys) { kx += ARROWS[k][0]; kz += ARROWS[k][1]; }
    const l = Math.hypot(kx, kz);
    if (l) {
      let x = mag.x + (kx / l) * 0.85 * dt, z = mag.z + (kz / l) * 0.85 * dt;
      const r = Math.hypot(x, z);
      if (r > 0.95) { x *= 0.95 / r; z *= 0.95 / r; }
      mag.x = x;
      mag.z = z;
      stirT = tNow;
    }
  }
  // Off the dish the field fades; the pattern stays inside.
  const reach = smooth(1.55, 1.05, Math.hypot(mag.x, mag.z));
  // A hold charges the field smoothly; a pen sets the charge by pressure.
  const held = mag.locked ? 1 : mag.pressed ? (mag.pen >= 0 ? mag.pen : 1) : 0;
  const rate = mag.pen >= 0 ? 14 : held > mag.charge ? CHARGE_UP : CHARGE_DOWN;
  mag.charge += (held - mag.charge) * (1 - Math.exp(-rate * dt));
  if (Math.abs(held - mag.charge) < 1e-3) mag.charge = held;
  const Ft = mag.present ? (mag.dial + mag.charge * (STRONG - mag.dial)) * reach : 0;
  let mx = mag.x, mz = mag.z;
  const mr = Math.hypot(mx, mz);
  if (mr > 1.02) { mx *= 1.02 / mr; mz *= 1.02 / mr; }
  // With nothing raised, the pattern jumps straight to the magnet.
  if (Fs.x < 0.02 && amax < 1e-3) {
    E.x = mx; E.z = mz;
    E.vx = E.vz = 0;
  }
  if (reduce || !mag.present) idleAmt = 0;
  else {
    const since = tNow - stirT;
    idleAmt = since < 2.5 ? 1 : Math.exp(-(since - 2.5) / 1.6);
    if (idleAmt < 0.01) idleAmt = 0;
  }
  const n = Math.max(1, Math.ceil(dt * 120 - 1e-6)), h = dt / n;
  const wF = reduce ? 14 : 7.5, zF = reduce ? 1 : 0.5;
  const wE = reduce ? 24 : 15, zE = reduce ? 1 : 0.9;
  let busy = false;
  for (let s = 0; s < n; s++) {
    Fs.v += (wF * wF * (Ft - Fs.x) - 2 * zF * wF * Fs.v) * h;
    Fs.x += Fs.v * h;
    // The envelope follows the magnet; spikes rise ahead and melt behind.
    spring2(E, mx, mz, wE, zE, h);
    anchor(E.x, E.z);
    const F = Math.max(0, Fs.x);
    // A stronger field packs the spikes closer together.
    crowdNow = 0.2 * smooth(0.3, STRONG, F);
    // A fast magnet outruns the fluid, so its spikes sink.
    const sp = Math.hypot(E.vx, E.vz);
    if (cellsStep(h, F, crowdNow, 1 / (1 + (sp / 2.2) ** 2), mx, mz)) busy = true;
  }
  // Beads hang under the envelope once the field passes hover strength.
  pullF = smooth(1.25, 1.85, Fs.x);
  // Off the dish or without a field, the magnet lifts away.
  const wl = reduce ? 16 : 8, zl = reduce ? 1 : 0.85;
  lift.v += (wl * wl * ((mag.present ? (1 - reach) * 1.8 : 2.6) - lift.x) - 2 * zl * wl * lift.v) * dt;
  lift.x += lift.v * dt;
  pullX = E.x;
  pullZ = E.z;
  // A stronger field means a closer magnet.
  pullY = hoverY(E.x, E.z) - DIP * (clamp(Fs.x, DMIN, STRONG) - HOVER) + Math.max(0, lift.x);
  // Each strong press lets the crown throw a few beads.
  const strong = Ft > 1.5;
  if (strong && !spit.was) { spit.left = SPITS; spit.next = tNow + 0.28; }
  spit.was = strong;
  if (strong && spit.left > 0 && tNow >= spit.next && pullF > 0.8 && amax > 0.75 * A0) {
    spitOne();
    spit.left--;
    spit.next = tNow + 0.2 + Math.random() * 0.2;
  }
  if (dropsStep(dt)) busy = true;
  if (bridgesStep(dt)) busy = true;
  if (Math.abs(lift.v) > 1e-3) busy = true;
  pressure(Math.max(0, Fs.x));
  const top = simulate(dt);
  hum(clamp(Fs.x / STRONG), clamp((Fs.x - HOVER) / (STRONG - HOVER)));
  return busy || mag.charge !== held || keys.size > 0 || idleAmt > 0 || top > 1.2e-4 || (strong && spit.left > 0) ||
    Math.abs(Fs.x - Ft) > 1e-4 || Math.abs(Fs.v) > 1e-3 ||
    Math.abs(E.x - mx) + Math.abs(E.z - mz) > 1e-4 || Math.abs(E.vx) + Math.abs(E.vz) > 1e-3;
}

/* ---------- rendering ---------- */
let THREE: ThreeModule | null = null, renderer: Three.WebGLRenderer | null = null, scene: Three.Scene | null = null, camera: Three.PerspectiveCamera | null = null;
let U: FerroUniforms | null = null, cellTex: Three.DataTexture | null = null, bulkTex: Three.DataTexture | null = null, dropMesh: Three.InstancedMesh | null = null;
let glow: GlowRig | null = null, groove: Three.Mesh<Three.RingGeometry, Three.MeshBasicMaterial> | null = null, neckMesh: Three.InstancedMesh | null = null;
let NA: Three.InstancedBufferAttribute | null = null, NB2: Three.InstancedBufferAttribute | null = null, NN: Three.InstancedBufferAttribute | null = null;
let ray: Three.Raycaster | null = null, plane: Three.Plane | null = null, ndc: Three.Vector2 | null = null, hitV: Three.Vector3 | null = null, tmp: Three.Vector3 | null = null;
let ready = false, lowDpr = false;

// The surface: lattice coordinates in, displaced world position out.
const VERT = /* glsl */ `
uniform sampler2D uCells;
uniform sampler2D uBulk;
uniform vec2 uL, uC;
uniform float uLam, uCrowd, uG, uRclip, uEps, uAmax;
varying vec2 vXZ;
varying float vTip;
const float S3 = 0.8660254;
const float RHO = ${RHO.toFixed(3)};
const int KC = ${K};
const float CS2 = ${CS2.toFixed(3)};
const ivec2 NB[7] = ivec2[7](ivec2(0, 0), ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1), ivec2(1, -1), ivec2(-1, 1));
// Pool height, bilinear, plus the meniscus climbing the wall.
float bulkAt(vec2 xz) {
  vec2 g = clamp((xz * 0.5 + 0.5) * uG - 0.5, vec2(0.0), vec2(uG - 1.001));
  ivec2 i = ivec2(g);
  vec2 f = g - vec2(i);
  float a = texelFetch(uBulk, i, 0).r;
  float b = texelFetch(uBulk, i + ivec2(1, 0), 0).r;
  float c = texelFetch(uBulk, i + ivec2(0, 1), 0).r;
  float d = texelFetch(uBulk, i + ivec2(1, 1), 0).r;
  float men = 0.011 * exp(-max(0.0, ${RIN.toFixed(3)} - length(xz)) / 0.028);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y) + men;
}
// One spike: a rounded bump when weak, a concave cone when strong.
float kern(float r, float sh) {
  float x = r / RHO;
  float b = 1.0 - x * x;
  float rt = mix(0.22, 0.05, sh);
  float xs = (sqrt(x * x + rt * rt) - rt) / (sqrt(1.0 + rt * rt) - rt);
  float cone = pow(max(1.0 - xs, 0.0), mix(1.6, 3.0, sh));
  return mix(b * b * b, cone, sh);
}
vec3 surf(vec2 u, out float hs) {
  // A strong field packs the nodes toward the envelope centre.
  vec2 base = uL + u * uLam - uC;
  base = uC + base * (1.0 - uCrowd * exp(-dot(base, base) / (CS2 * uLam * uLam)));
  vec2 shear = vec2(0.0);
  hs = 0.0;
  if (uAmax > 0.0 && dot(u, u) < float((KC + 1) * (KC + 1))) {
    // Nearest lattice point by cube rounding, then its six neighbours.
    float j = u.y / S3, i = u.x - 0.5 * j, k = -i - j;
    float ri = floor(i + 0.5), rj = floor(j + 0.5), rk = floor(k + 0.5);
    float di = abs(ri - i), dj = abs(rj - j), dk = abs(rk - k);
    if (di > dj && di > dk) ri = -rj - rk;
    else if (dj > dk) rj = -ri - rk;
    for (int n = 0; n < 7; n++) {
      vec2 cij = vec2(ri, rj) + vec2(NB[n]);
      vec2 c = vec2(cij.x + 0.5 * cij.y, cij.y * S3);
      float r = length(u - c);
      if (r >= RHO) continue;
      ivec2 t = ivec2(cij) + KC;
      if (t.x < 0 || t.y < 0 || t.x > 2 * KC || t.y > 2 * KC) continue;
      vec4 cd = texelFetch(uCells, t, 0);
      if (cd.x <= 0.0) continue;
      float h = cd.x * kern(r, cd.y);
      hs += h;
      // Lean and sway shear each spike sideways with height.
      shear += cd.zw * h;
    }
  }
  return vec3(base.x + shear.x, bulkAt(base) + hs, base.y + shear.y);
}
// Normals come from central differences of the same surface.
void ferro(vec2 u, out vec3 p, out vec3 n) {
  float hs, hx;
  p = surf(u, hs);
  vec3 tx = surf(u + vec2(uEps, 0.0), hx) - surf(u - vec2(uEps, 0.0), hx);
  vec3 tz = surf(u + vec2(0.0, uEps), hx) - surf(u - vec2(0.0, uEps), hx);
  n = normalize(cross(tz, tx));
  // Vertices past the wall fold onto it, so they draw nothing.
  float r = length(p.xz);
  if (r > uRclip) p.xz *= uRclip / r;
  vXZ = p.xz;
  // Tip height, 0 on the pool and 1 on a tall spike.
  vTip = clamp(hs / ${(A0 * 1.8).toFixed(4)}, 0.0, 1.0);
}
`;

// A neck is a tube from end a to end b.
// The tube is thinnest at u.
const NECK = /* glsl */ `
attribute vec4 iA;
attribute vec4 iB;
attribute vec2 iN;
void neck(vec3 g, out vec3 p, out vec3 n) {
  vec3 ax = iB.xyz - iA.xyz;
  float L = max(length(ax), 1e-5);
  vec3 w = ax / L;
  vec3 h = abs(w.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 e1 = normalize(cross(h, w));
  vec3 e2 = cross(w, e1);
  // The radius eases from each end down to the neck.
  float t = g.y, u = iN.y, rn = iN.x;
  float re = mix(iA.w, iB.w, t);
  bool lo = t < u;
  float span = lo ? max(u, 1e-3) : max(1.0 - u, 1e-3);
  float s = lo ? (u - t) / span : (t - u) / span;
  float ds = lo ? -1.0 / span : 1.0 / span;
  float r = rn + (re - rn) * s * s;
  float dr = (iB.w - iA.w) * s * s + (re - rn) * 2.0 * s * ds;
  vec3 rad = g.x * e1 + g.z * e2;
  p = iA.xyz + ax * t + rad * r;
  n = normalize(rad - w * (dr / L));
}
`;

// Budget caps drawing-buffer pixels, so big screens keep their frame rate.
function fitRenderer(renderer: Three.WebGLRenderer, panel: HTMLElement, cap: number, onSize: (w: number, h: number) => void, budget = Infinity) {
  const apply = () => {
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(pixelRatio(w, h, { maxDpr: cap, budget, low: lowDpr }));
    renderer.setSize(w, h, false);
    onSize(w, h);
  };
  new ResizeObserver(apply).observe(panel);
  addEventListener('perf-low', apply);
  // A new quality setting clears the slow-frame step and re-fits the renderer.
  onQuality(() => { lowDpr = false; slow = 0; apply(); });
  apply();
}
// A lattice-aligned triangle grid: every spike tip is a vertex.
function buildPool(n: number) {
  if (!THREE) throw new Error('Three is not initialized');
  // Past S0 the grid thins out quadratically to reach the far wall.
  const S0 = 8, KQ = 0.25, need = (2 * 1.03 + 0.12) / LAM;
  const sMax = S0 + (-1 + Math.sqrt(1 + 4 * KQ * (need - S0))) / (2 * KQ);
  const N = Math.ceil(1.6 * sMax * n) + 2, W = 2 * N + 1;
  const map = new Int32Array(W * W).fill(-1), tmpPos: number[] = [];
  let nv = 0;
  for (let q = -N; q <= N; q++) for (let p = -N; p <= N; p++) {
    const sx = (p + q / 2) / n, sz = (q * S3) / n, s = Math.hypot(sx, sz);
    if (s > sMax + 1.5 / n) continue;
    const f = s > S0 ? (s + KQ * (s - S0) ** 2) / s : 1;
    map[(q + N) * W + p + N] = nv++;
    tmpPos.push(sx * f, sz * f, 0);
  }
  const idx = new Uint32Array(nv * 6);
  let ni = 0;
  for (let q = -N; q < N; q++) for (let p = -N; p < N; p++) {
    const o = (q + N) * W + p + N, a = map[o], b = map[o + 1], c = map[o + W], d = map[o + W + 1];
    // Wound to face up, toward the camera.
    if (a >= 0 && b >= 0 && c >= 0) { idx[ni++] = a; idx[ni++] = c; idx[ni++] = b; }
    if (b >= 0 && c >= 0 && d >= 0) { idx[ni++] = b; idx[ni++] = c; idx[ni++] = d; }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(tmpPos, 3));
  geo.setIndex(new THREE.BufferAttribute(idx.subarray(0, ni), 1));
  return geo;
}
// The dish's base sits on a plinth; the fluid floor is above it.
const PLINTH_Y = -0.13, PLINTH_R = 1.22, FLOOR_Y = -0.1;
// The rim, the back of the plinth and the top spike set the framing.
// The front of the base can go under the bar.
const FIT: Vec3[] = [[0, 0.34, 0]];
for (let k = 0; k < 64; k++) {
  const a = (k / 64) * TAU, c = Math.cos(a), s = Math.sin(a);
  FIT.push([c * 1.04, 0.08, s * 1.04]);
  if (s < 0.2) FIT.push([c * PLINTH_R, PLINTH_Y, s * PLINTH_R]);
}
// The magnet's top stays in frame over most of the dish.
// Near the back rim the frame can cut its top.
for (let z = -0.55; z <= 0.951; z += 0.05) FIT.push([0, hoverY(0, z) + DIP * (HOVER - DMIN) + MH + 0.01, z - MR]);
// The last fit's foot strip shows if a bar change needs a refit.
let foot = 0;
function fitCamera(w: number, h: number) {
  const cam = camera, t = tmp;
  if (!cam || !t) return;
  const port = w / h < 1.1, el = ((port ? 45 : 32) * Math.PI) / 180;
  cam.aspect = w / h;
  cam.fov = port ? 32 : 27;
  cam.updateProjectionMatrix();
  const mxN = port ? 0.97 : 0.94, myN = port ? 0.92 : 0.93;
  // The dish fits the band above the bar's strip at the foot.
  foot = ui.cover().bottom;
  // A tall bar on a short stage takes 40% at most.
  const lift = Math.min(foot / h, 0.4);
  let off = 0, d = 5;
  // The target slides along the camera's up vector to centre the dish.
  const place = () => {
    const ty = off * Math.cos(el), tz = -off * Math.sin(el);
    cam.position.set(0, ty + d * Math.sin(el), tz + d * Math.cos(el));
    cam.lookAt(0, ty, tz);
    cam.updateMatrixWorld();
  };
  const box = () => {
    let x1 = 0, y0 = Infinity, y1 = -Infinity;
    for (const p of FIT) {
      t.set(p[0], p[1], p[2]).project(cam);
      x1 = Math.max(x1, Math.abs(t.x));
      y0 = Math.min(y0, t.y);
      y1 = Math.max(y1, t.y);
    }
    return [x1, y0, y1];
  };
  for (let pass = 0; pass < 4; pass++) {
    let lo = 0.5, hi = 60;
    for (let it = 0; it < 30; it++) {
      d = (lo + hi) / 2;
      place();
      const [x1, y0, y1] = box();
      if (Math.max(x1 / mxN, (y1 - y0) / 2 / (myN * (1 - lift))) > 1) lo = d; else hi = d;
    }
    d = hi;
    place();
    const [, y0, y1] = box();
    // The band's centre sits above the stage's centre by the lift.
    off += ((y0 + y1) / 2 - lift) * d * Math.tan((cam.fov * Math.PI) / 360);
  }
  place();
}
function draw() {
  if (!cellTex || !bulkTex || !U || !renderer || !scene || !camera) return;
  for (let k = 0; k < nc; k++) {
    const a = A[k] > 0 ? A[k] : 0, o = COFF[k], sh = Math.min(1, a / (A0 * 1.25)) ** 0.6;
    // Shear stays below the flank slope, so no spike folds over.
    const lim = Math.min(0.35, (0.8 * RHO * (1 - crowdNow * CE[k]) * LAM) / (Math.max(a, 1e-4) * (1.2 + 1.4 * sh)));
    let sx = SX[k], sz = SZ[k];
    const sl = Math.hypot(sx, sz);
    if (sl > lim) { sx *= lim / sl; sz *= lim / sl; }
    CD[o] = a;
    CD[o + 1] = sh;
    CD[o + 2] = sx;
    CD[o + 3] = sz;
  }
  cellTex.needsUpdate = true;
  bulkTex.needsUpdate = true;
  U.uL.value.set(L.x, L.z);
  U.uC.value.set(E.x, E.z);
  U.uCrowd.value = crowdNow;
  U.uAmax.value = amax > 1e-5 ? amax : 0;
  drawDrops();
  drawGlow();
  drawNecks();
  renderer.render(scene, camera);
}
// The glow brightens and swells with the field.
// It fades as it lifts away.
function drawGlow() {
  if (!glow) return;
  const s = clamp(Fs.x / STRONG), fade = clamp(1 - lift.x / 1.2);
  glow.sprite.visible = fade > 0.01;
  glow.sprite.position.set(pullX, pullY + 0.03, pullZ);
  glow.sprite.scale.setScalar(0.3 + 0.16 * s);
  glow.sprite.material.opacity = (0.22 + 0.4 * s) * fade;
  glow.light.position.set(pullX + LT.off[0], pullY + LT.off[1], pullZ + LT.off[2]);
  glow.light.intensity = LT.i * lightK * (0.3 + s) * fade;
}
function drawNecks() {
  const na = NA, nb = NB2, nn = NN;
  if (!na || !nb || !nn || !neckMesh) return;
  let n = 0;
  const put = (ax: number, ay: number, az: number, ar: number, bx: number, by: number, bz: number, brr: number, rn: number, u: number) => {
    na.array.set([ax, ay, az, ar], n * 4);
    nb.array.set([bx, by, bz, brr], n * 4);
    nn.array.set([rn, u], n * 2);
    n++;
  };
  for (const br of bridges) {
    const [okA, okB] = ends(br);
    const dx = EB[0] - EA[0], dy = EB[1] - EA[1], dz = EB[2] - EA[2], l = Math.hypot(dx, dy, dz) || 1;
    if (br.cut < 0) { put(EA[0], EA[1], EA[2], EA[3], EB[0], EB[1], EB[2], EB[3], br.rn, br.u); continue; }
    // After the snap each half pulls back into its own end.
    const tau = clamp(br.cut / CUT_T), e = (1 - tau) * (1 - tau), shrink = 1 - 0.5 * tau, tip = 0.0015;
    const la = Math.min(br.u * br.lenCut * e, l * br.u) / l, lb = Math.min((1 - br.u) * br.lenCut * e, l * (1 - br.u)) / l;
    if (okA && la > 1e-3) put(EA[0], EA[1], EA[2], EA[3] * shrink, EA[0] + dx * la, EA[1] + dy * la, EA[2] + dz * la, tip, tip, 1);
    if (okB && lb > 1e-3) put(EB[0] - dx * lb, EB[1] - dy * lb, EB[2] - dz * lb, tip, EB[0], EB[1], EB[2], EB[3] * shrink, tip, 0);
  }
  neckMesh.count = n;
  na.needsUpdate = nb.needsUpdate = nn.needsUpdate = true;
}
// Beads stretch along their motion and toward the magnet, then wobble.
function drawDrops() {
  if (!dropMesh) return;
  const M = dropMesh.instanceMatrix.array;
  drops.forEach((d, i) => {
    let wx = d.vx * 0.12, wy = d.vy * 0.12, wz = d.vz * 0.12;
    if (d.pull > 0) {
      const dx = pullX - d.x, dy = pullY - d.y, dz = pullZ - d.z, k = (0.35 * d.pull) / (Math.hypot(dx, dy, dz) || 1);
      wx += dx * k;
      wy += dy * k;
      wz += dz * k;
    }
    const wl = Math.hypot(wx, wy, wz);
    let ax = 0, ay = 1, az = 0;
    if (wl > 1e-3) { ax = wx / wl; ay = wy / wl; az = wz / wl; }
    const kp = (1 + Math.min(0.6, wl)) * (1 + clamp(d.q, -0.5, 0.5)), kq = 1 / Math.sqrt(kp), r = d.r, o = i * 16;
    // The frame b, a, c is right-handed, so the winding holds.
    const hx = Math.abs(ay) > 0.9 ? 1 : 0, hy = 1 - hx;
    let bx = hy * az, by = -hx * az, bz = hx * ay - hy * ax;
    const bl = Math.hypot(bx, by, bz);
    bx /= bl; by /= bl; bz /= bl;
    const cx = by * az - bz * ay, cy = bz * ax - bx * az, cz = bx * ay - by * ax;
    M[o] = bx * kq * r; M[o + 1] = by * kq * r; M[o + 2] = bz * kq * r; M[o + 3] = 0;
    M[o + 4] = ax * kp * r; M[o + 5] = ay * kp * r; M[o + 6] = az * kp * r; M[o + 7] = 0;
    M[o + 8] = cx * kq * r; M[o + 9] = cy * kq * r; M[o + 10] = cz * kq * r; M[o + 11] = 0;
    M[o + 12] = d.x; M[o + 13] = d.y; M[o + 14] = d.z; M[o + 15] = 1;
  });
  dropMesh.count = drops.length;
  dropMesh.instanceMatrix.needsUpdate = true;
}

/* ---------- one loop, only while something moves ---------- */
let raf = 0, last = 0, quiet = 0, onScreen = true, slow = 0;
function wake() {
  quiet = 0;
  // The next hum update applies even if the level looks unchanged.
  humAt = -1;
  if (!raf && ready && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function frame(ms: number) {
  raf = 0;
  const raw = Math.max(0, (ms - last) / 1000), dt = Math.min(raw, 1 / 30);
  last = ms;
  // Sustained slow frames drop the pixel ratio to 1.
  if (!lowDpr) {
    slow = raw > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 20) { lowDpr = true; dispatchEvent(new Event('perf-low')); }
  }
  const busy = step(dt);
  draw();
  quiet = busy ? 0 : quiet + 1;
  if (quiet < 10) {
    if (onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  } else if (Fs.x < 0.01) rest();
  else if (humG && ac && humAt > 0 && live()) {
    // A steady field settles to a quieter hum.
    humG.gain.setTargetAtTime(humAt * HUMV * 0.45, ac.currentTime + 1.2, 1.5);
  }
}

/* ---------- input ---------- */
let ptrId = -1, resumeAt = 0;
function aimAt(e: MouseEvent) {
  if (!ndc || !ray || !camera || !plane || !hitV) return false;
  const r = panel.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(plane, hitV)) return false;
  mag.x = hitV.x;
  mag.z = hitV.z;
  return true;
}
function stir() {
  stirT = tNow;
  wake();
}
// Two fingers pinch the field strength; touches holds each finger.
const touches = new Map<number, Vec2>();
let pinchD = 0;
const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
panel.addEventListener('pointermove', e => {
  if (touches.has(e.pointerId)) {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) {
      const d = spread();
      if (pinchD > 0 && d > 0) turnDial(Math.log(d / pinchD) * 0.9);
      pinchD = d;
    }
  }
  if (!ready || (e.pointerType === 'touch' && e.pointerId !== ptrId)) return;
  if (!aimAt(e)) return;
  mag.via = 'pointer';
  mag.present = true;
  if (e.pointerId === ptrId) mag.pen = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : -1;
  // After a first gesture, hovering wakes a sleeping context.
  if (ac && sound.on && ac.state === 'suspended' && e.timeStamp - resumeAt > 500) { resumeAt = e.timeStamp; audio(); }
  stir();
});
panel.addEventListener('pointerdown', e => {
  if (!ready || (e.pointerType === 'mouse' && e.button !== 0)) return;
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    // A second finger starts a pinch; the field stops charging.
    if (touches.size > 1) {
      pinchD = touches.size === 2 ? spread() : 0;
      mag.pressed = false;
      stir();
      return;
    }
  }
  aimAt(e);
  mag.via = 'pointer';
  mag.present = true;
  mag.pressed = true;
  mag.pen = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : -1;
  ptrId = e.pointerId;
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  stir();
});
function release(e: PointerEvent) {
  touches.delete(e.pointerId);
  if (touches.size < 2) pinchD = 0;
  if (e.pointerId !== ptrId) return;
  ptrId = -1;
  mag.pressed = false;
  mag.pen = -1;
  const r = panel.getBoundingClientRect();
  const over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  // A lifted finger takes the magnet with it.
  if (e.pointerType === 'touch' || !over) mag.present = false;
  stir();
}
panel.addEventListener('pointerup', release);
panel.addEventListener('pointercancel', release);
panel.addEventListener('lostpointercapture', release);
// Scroll over the dish turns the resting field up or down.
function turnDial(by: number) {
  mag.dial = clamp(mag.dial + by, DMIN, DMAX);
  ui.slider?.set(mag.dial);
  stir();
}
// The Field slider sets the dial directly.
function setDial(v: number) {
  mag.dial = clamp(v, DMIN, DMAX);
  if (!ready) return;
  // A lifted magnet comes back over the dish, so the change shows.
  if (!mag.present) {
    const r = Math.hypot(mag.x, mag.z);
    if (r > 0.6) { mag.x *= 0.6 / r; mag.z *= 0.6 / r; }
    mag.via = 'key';
    mag.present = true;
  }
  stir();
}
panel.addEventListener('wheel', e => {
  if (!ready) return;
  e.preventDefault();
  const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
  if (aimAt(e)) { mag.via = 'pointer'; mag.present = true; }
  turnDial(-dy * 0.0016);
}, { passive: false });
panel.addEventListener('pointerleave', e => {
  if (e.pointerType === 'touch' || mag.pressed || mag.via !== 'pointer') return;
  mag.present = false;
  stir();
});
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || !ready) return;
  const t = e.target as Element | null;
  if (t?.closest?.('input, textarea, select, [contenteditable]')) return;
  if (ARROWS[e.key]) {
    e.preventDefault();
    keys.add(e.key);
    if (mag.via !== 'pointer' || !mag.present) { mag.via = 'key'; mag.present = true; }
    stir();
  } else if (e.key === ' ') {
    if (t?.closest?.('button, a')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (!mag.present) { mag.via = 'key'; mag.present = true; }
    mag.locked = !mag.locked;
    stir();
  } else if (e.key === 'Escape') {
    mag.present = mag.locked = false;
    keys.clear();
    stir();
  } else if (e.key === '-' || e.key === '=' || e.key === '+') {
    if (!mag.present) { mag.via = 'key'; mag.present = true; }
    turnDial(e.key === '-' ? -0.15 : 0.15);
  }
});
addEventListener('keyup', e => { keys.delete(e.key); });
addEventListener('blur', () => keys.clear());
sound.onChange(on => {
  if (on) { audio(); wake(); }
  else if (ac) ac.suspend()?.catch(() => {});
});
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }).observe(panel);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

/* ---------- the glow: a faint light where the magnet acts ---------- */
// Two studio panels carry these warm and cool hues into the streaks.
const WARM: Lch = [0.6, 0.21, 27], COOL: Lch = [0.56, 0.17, 256];
const GLOW: Lch = [0.86, 0.09, 215];
// The light sits a little in front of the glow, toward the camera.
// The flanks that face the camera then reflect it.
const LT = { off: [0, -0.1, 0.45], i: 10 };
function buildGlow(): GlowRig {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  if (!g || !THREE) throw new Error('Glow is not initialized');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  // The falloff is soft and has no edge.
  for (const [t, a] of [[0, 1], [0.12, 0.6], [0.3, 0.2], [0.55, 0.06], [1, 0]]) gr.addColorStop(t, `rgba(255 255 255 / ${a})`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const [cr, cg, cb] = oklchRgb(...GLOW);
  const col = new THREE.Color().setRGB(cr, cg, cb, THREE.SRGBColorSpace);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(cv), color: col, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false,
  }));
  sprite.renderOrder = 2;
  sprite.visible = false;
  // The light gives every spike a highlight in the glow's hue.
  // Its short reach keeps the table and rim dark.
  const light = new THREE.PointLight(col, 0, 1.3, 2);
  return { sprite, light };
}

/* ---------- fluids: plain ink, two that glow inside, one oily ---------- */
// base and glow are OKLCH; inner sets the core glow; irid sets the film.
// light scales the glow's point light; fluids that glow need less.
const FLUIDS: Record<string, FluidSpec> = {
  ink: { base: [0.07, 0.003, 270], glow: [0.86, 0.09, 215], inner: 0, irid: 0, rough: 0.07, light: 1 },
  alien: { base: [0.05, 0.02, 165], glow: [0.86, 0.23, 150], inner: 0.9, irid: 0, rough: 0.05, light: 0.3 },
  magma: { base: [0.04, 0.01, 35], glow: [0.72, 0.2, 45], inner: 2.2, irid: 0, rough: 0.08, light: 0.08 },
  oil: { base: [0.08, 0.006, 280], glow: [0.93, 0.02, 250], inner: 0, irid: 1, rough: 0.05, light: 1 },
};
let GLU: GlowUniforms | null = null, lightK = 1;
const inks: Three.MeshPhysicalMaterial[] = [];
// Light from inside: thin tips and grazing rims glow brightest.
function innerGlow(shader: Three.WebGLProgramParametersWithUniforms, tip: string) {
  if (GLU) Object.assign(shader.uniforms, GLU);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uInner;\nuniform vec3 uInnerCol;')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
\tfloat tipG = ${tip}, ndv = abs(dot(normal, normalize(vViewPosition)));
\ttotalEmissiveRadiance += uInnerCol * uInner * (0.004 + 1.5 * pow(tipG, 2.5) + 0.25 * pow(1.0 - ndv, 7.0));`);
}
// One fluid part with the inner glow and its own program.
function inkPart(params: Three.MeshPhysicalMaterialParameters, tip: string, key: string) {
  if (!THREE) throw new Error('Three is not initialized');
  const m = new THREE.MeshPhysicalMaterial(params);
  m.onBeforeCompile = shader => innerGlow(shader, tip);
  m.customProgramCacheKey = () => key;
  inks.push(m);
  return m;
}
function setFluid(name: string) {
  fluidNow = FLUIDS[name] ? name : 'ink';
  if (!glow || !THREE || !GLU || !groove) return;
  const f = FLUIDS[fluidNow], [gr, gg, gb] = oklchRgb(...f.glow), col = new THREE.Color().setRGB(gr, gg, gb, THREE.SRGBColorSpace);
  for (const m of inks) {
    const [br, bg, bb] = oklchRgb(...f.base);
    m.color.setRGB(br, bg, bb, THREE.SRGBColorSpace);
    m.roughness = f.rough;
    m.iridescence = f.irid;
    m.iridescenceIOR = 2;
    m.iridescenceThicknessRange = [200, 700];
  }
  GLU.uInner.value = f.inner;
  lightK = f.light;
  GLU.uInnerCol.value.copy(col);
  // The glow, its light and the groove take the fluid's hue.
  glow.sprite.material.color.copy(col);
  glow.light.color.copy(col);
  groove.material.color.copy(col).multiplyScalar(0.55);
  if (ready) { draw(); wake(); }
}
/* ---------- start: WebGL setup in idle slices ---------- */
// Only the logo and the name stay beside the fail line.
function failed() {
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls();
}
const isRoomMesh = (o: Three.Object3D): o is Three.Mesh<Three.BufferGeometry, Three.MeshStandardMaterial | Three.MeshBasicMaterial> =>
  'isMesh' in o && o.isMesh === true;
const isStandardMat = (m: Three.MeshStandardMaterial | Three.MeshBasicMaterial): m is Three.MeshStandardMaterial =>
  'isMeshStandardMaterial' in m && m.isMeshStandardMaterial === true;
async function start() {
  let three: ThreeModule, RoomEnvironment: typeof RoomEnvironmentType;
  try {
    three = await import('three');
    THREE = three;
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
  } catch (err) {
    console.error(err);
    return failed();
  }
  stage('build');
  let r: Three.WebGLRenderer;
  try {
    r = new three.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer = r;
  } catch (err) {
    console.error(err);
    return failed();
  }
  r.toneMapping = three.NeutralToneMapping;
  r.setClearColor(0x121316);
  const canvas = r.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  const sc = new three.Scene();
  const cam = new three.PerspectiveCamera(27, 16 / 9, 0.1, 100);
  scene = sc;
  camera = cam;
  ray = new three.Raycaster();
  plane = new three.Plane(new three.Vector3(0, 1, 0), 0);
  ndc = new three.Vector2();
  hitV = new three.Vector3();
  tmp = new three.Vector3();
  await idle();

  // The room's light panels give every spike a crisp reflection.
  const room = new RoomEnvironment();
  // Dark walls make it a studio, so the black reads as black.
  room.traverse(o => {
    if (!isRoomMesh(o)) return;
    if (isStandardMat(o.material)) {
      o.material.color.setScalar(0.06);
      // The clutter boxes would block the low panels.
      if (o.material.side !== three.BackSide) o.visible = false;
    }
    // The side panel dims; the one the mirror faces goes.
    else if (o.position.x > 10) o.material.color.setScalar(4);
    else if (o.position.z < -10) o.visible = false;
  });
  const panelBox = (w: number, h: number, d: number, v: number, x: number, y: number, z: number, ry = 0) => {
    const m = new three.Mesh(new three.BoxGeometry(w, h, d), new three.MeshBasicMaterial());
    m.material.color.setScalar(v);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    room.add(m);
  };
  // Long strips behind the dish draw a line across the mirror.
  // One sits in view from each camera height.
  // Each strip sits at one camera elevation: 32 or 45 degrees.
  panelBox(26, 0.2, 0.2, 4, 0, 11.1, -17.8);
  panelBox(30, 0.26, 0.26, 4, 0, 18.4, -18.4);
  // Low panels light the steep flanks, not the flat pool.
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * TAU + 0.2;
    panelBox(2.2, 3.2, 0.1, k % 3 ? 4 : 6.5, Math.sin(a) * 12.5, 1.9, Math.cos(a) * 12.5, a);
  }
  // Two panels carry the pole colours into the spike streaks.
  room.children.slice(-9).forEach((m, k) => {
    if (!isRoomMesh(m)) return;
    if (k === 2) { const [wr, wg, wb] = oklchRgb(...WARM); m.material.color.setRGB(wr, wg, wb, three.SRGBColorSpace).multiplyScalar(6); }
    if (k === 7) { const [cr, cg, cb] = oklchRgb(...COOL); m.material.color.setRGB(cr, cg, cb, three.SRGBColorSpace).multiplyScalar(6); }
  });
  // No extra blur: bright panels would bloom across the mirror.
  const pm = new three.PMREMGenerator(r);
  sc.environment = pm.fromScene(room, 0).texture;
  room.dispose();
  pm.dispose();
  // A soft spot pools light on the dish and sparks each spike.
  const key = new three.SpotLight(0xfff4ea, 9, 0, 0.36, 1, 0);
  key.position.set(-1.7, 7, 2.6);
  key.target.position.set(0, 0, 0);
  // A cool back light catches the far flanks.
  const back = new three.DirectionalLight(0xdde6ff, 1.6);
  back.position.set(3, 2.2, -3.2);
  sc.add(key, key.target, back);

  const table = new three.Mesh(
    new three.CircleGeometry(40, 64),
    new three.MeshStandardMaterial({ color: 0x101114, roughness: 0.9, metalness: 0, envMapIntensity: 0.25 }),
  );
  table.rotation.x = -Math.PI / 2;
  table.position.y = PLINTH_Y - 0.09;
  sc.add(table);
  // A chamfered steel plinth carries the dish.
  const lathe = (pts: Vec2[]) => new three.LatheGeometry(pts.map(([x, y]) => new three.Vector2(x, y)), 160);
  const py = PLINTH_Y, pr = PLINTH_R, [pr0, pg0, pb0] = oklchRgb(0.24, 0.01, 265);
  const plinth = new three.Mesh(
    lathe([[0, py - 0.09], [pr - 0.03, py - 0.09], [pr, py - 0.06], [pr, py - 0.025], [pr - 0.025, py], [0, py]]),
    new three.MeshPhysicalMaterial({
      color: new three.Color().setRGB(pr0, pg0, pb0, three.SRGBColorSpace),
      metalness: 0.6, roughness: 0.42, clearcoat: 0.15, clearcoatRoughness: 0.4, side: three.DoubleSide,
    }),
  );
  sc.add(plinth);
  // A cut groove rings the plinth top and carries the glow's hue.
  groove = new three.Mesh(new three.RingGeometry(pr - 0.085, pr - 0.072, 160), new three.MeshBasicMaterial());
  groove.rotation.x = -Math.PI / 2;
  groove.position.y = py + 0.0008;
  sc.add(groove);
  // A thin glass petri dish: straight wall, rounded lip, flat floor.
  const glass = new three.MeshPhysicalMaterial({
    color: 0x1c2028, metalness: 0, roughness: 0.04, ior: 1.5, specularIntensity: 1, envMapIntensity: 1.6,
    transparent: true, depthWrite: false, side: three.DoubleSide,
  });
  glass.onBeforeCompile = shader => {
    // Glass shows through face on and mirrors at grazing angles.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n\tdiffuseColor.a = mix(0.06, 0.92, pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0));');
  };
  glass.customProgramCacheKey = () => 'ferro-glass';
  const dish = new three.Mesh(lathe([[0, py], [1.024, py], [1.03, py + 0.006], [1.03, 0.062], [1.027, 0.071],
    [1.0195, 0.0755], [1.0065, 0.0725], [1.0005, 0.064], [0.9995, FLOOR_Y], [0, FLOOR_Y]]), glass);
  dish.renderOrder = 1;
  sc.add(dish);
  await idle();

  simInit();
  const cTex = new three.DataTexture(CD, KW, KW, three.RGBAFormat, three.FloatType);
  const bTex = new three.DataTexture(H, G, G, three.RedFormat, three.FloatType);
  cellTex = cTex;
  bulkTex = bTex;
  for (const t of [cTex, bTex]) { t.minFilter = t.magFilter = three.NearestFilter; t.needsUpdate = true; }
  const uniforms: FerroUniforms = {
    uCells: { value: cTex }, uBulk: { value: bTex }, uL: { value: new three.Vector2() }, uC: { value: new three.Vector2() },
    uLam: { value: LAM }, uCrowd: { value: 0 }, uG: { value: G }, uRclip: { value: RIN + 0.02 },
    uEps: { value: 0.35 / MESH_N }, uAmax: { value: 0 }, uRin: { value: RIN + 0.003 },
  };
  U = uniforms;
  GLU = { uInner: { value: 0 }, uInnerCol: { value: new three.Color() } };
  // Deep black with a clear coat: pure ink, no film sheen.
  const INK: Three.MeshPhysicalMaterialParameters = {
    color: 0x030304, metalness: 0, roughness: 0.07, ior: 1.6, specularIntensity: 1,
    clearcoat: 0.6, clearcoatRoughness: 0.05, envMapIntensity: 2,
  };
  const ink = new three.MeshPhysicalMaterial(INK);
  inks.push(ink);
  ink.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT)
      .replace('#include <beginnormal_vertex>', 'vec3 fPos;\nvec3 objectNormal;\nferro(position.xy, fPos, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = fPos;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vXZ;\nuniform float uRin;')
      .replace('#include <common>', '#include <common>\nvarying float vTip;')
      .replace('void main() {', 'void main() {\n\tif (dot(vXZ, vXZ) > uRin * uRin) discard;');
    innerGlow(shader, 'vTip');
  };
  ink.customProgramCacheKey = () => 'ferro-ink';
  const fluid = new three.Mesh(buildPool(MESH_N), ink);
  fluid.frustumCulled = false;
  sc.add(fluid);
  // The fluid's side shows through the glass wall.
  const body = new three.Mesh(new three.CylinderGeometry(RIN, RIN, 0.012 - FLOOR_Y, 160, 1, true), inkPart(INK, '0.0', 'ferro-body'));
  body.position.y = (0.012 + FLOOR_Y) / 2;
  sc.add(body);
  // Loose beads share the fluid's finish.
  dropMesh = new three.InstancedMesh(new three.SphereGeometry(1, 28, 18), inkPart(INK, '0.55', 'ferro-drop'), NDROP);
  dropMesh.instanceMatrix.setUsage(three.DynamicDrawUsage);
  dropMesh.frustumCulled = false;
  dropMesh.count = 0;
  sc.add(dropMesh);
  // Necks: one tube per bridge, two while a snapped neck recoils.
  const ring = 18, segs = 28, gp: number[] = [], gi: number[] = [];
  for (let j = 0; j <= segs; j++) for (let i = 0; i <= ring; i++) {
    const a = (i / ring) * TAU;
    gp.push(Math.cos(a), j / segs, Math.sin(a));
  }
  // Wound to face outward.
  for (let j = 0; j < segs; j++) for (let i = 0; i < ring; i++) {
    const a = j * (ring + 1) + i, b = a + 1, c = a + ring + 1, d = c + 1;
    gi.push(a, b, c, b, d, c);
  }
  const ng = new three.BufferGeometry();
  ng.setAttribute('position', new three.Float32BufferAttribute(gp, 3));
  ng.setIndex(gi);
  NA = new three.InstancedBufferAttribute(new Float32Array(NBR * 2 * 4), 4).setUsage(three.DynamicDrawUsage);
  NB2 = new three.InstancedBufferAttribute(new Float32Array(NBR * 2 * 4), 4).setUsage(three.DynamicDrawUsage);
  NN = new three.InstancedBufferAttribute(new Float32Array(NBR * 2 * 2), 2).setUsage(three.DynamicDrawUsage);
  ng.setAttribute('iA', NA);
  ng.setAttribute('iB', NB2);
  ng.setAttribute('iN', NN);
  const neckInk = new three.MeshPhysicalMaterial(INK);
  inks.push(neckInk);
  neckInk.onBeforeCompile = shader => {
    innerGlow(shader, '0.8');
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + NECK)
      .replace('#include <beginnormal_vertex>', 'vec3 nPos;\nvec3 objectNormal;\nneck(position, nPos, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = nPos;');
  };
  neckInk.customProgramCacheKey = () => 'ferro-neck';
  neckMesh = new three.InstancedMesh(ng, neckInk, NBR * 2);
  neckMesh.frustumCulled = false;
  neckMesh.count = 0;
  sc.add(neckMesh);
  glow = buildGlow();
  sc.add(glow.sprite, glow.light);
  setFluid(fluidNow);

  panel.prepend(canvas);
  fitRenderer(r, panel, 1.5, (w, h) => {
    fitCamera(w, h);
    if (ready) { draw(); wake(); }
  }, 1.4e6);
  if (!panel.clientWidth) fitCamera(16, 9);
  // A bar that arrives, wraps or moves refits the camera.
  ui.onCover(() => {
    const w = panel.clientWidth, h = panel.clientHeight;
    // A plain resize already has its fit from the renderer.
    if (!w || !h || ui.cover().bottom === foot) return;
    fitCamera(w, h);
    if (ready) { draw(); wake(); }
  });
  await idle();
  // Async compile keeps the shader build off the main thread.
  await r.compileAsync(sc, cam);
  ready = true;
  // The page opens with a magnet resting over the middle.
  if (!mag.via) { mag.via = 'intro'; mag.present = true; mag.x = 0; mag.z = 0.05; }
  draw();
  requestAnimationFrame(() => canvas.classList.add('on'));
  stage('first-frame');
  stir();
}
start().catch(err => { console.error(err); failed(); });
// The intro holds until the page, its font and the first frame are in.
playIntro({ ready: pageReady() });
