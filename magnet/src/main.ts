import { initPage, sound, oklchLinear, onQuality, pixelRatio, stage, idle, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import type * as Three from 'three';
import type { RoomEnvironment as RoomEnvironmentType } from 'three/addons/environments/RoomEnvironment.js';

type ThreeModule = typeof Three;
type Lch = [number, number, number];
type Vec2 = [number, number];
type Vec3 = [number, number, number];
type ClumpKind = 'tight' | 'loose' | 'chain';
type TrailPoint = [number, number, number];
interface FinishSpec {
  value: string;
  label: string;
  metal: Vec3;
  tint: number;
  rough: number;
  coat: number;
}
interface SizeSpec {
  value: string;
  label: string;
  n: number;
  pull: number;
  pitch: number;
}
interface Bond {
  i: number;
  j: number;
  l: number;
  f: number;
}
interface Wall {
  nx: number;
  nz: number;
  c: number;
}
interface Guide {
  tx: Float64Array;
  tz: Float64Array;
  start: Float64Array;
  next: Int16Array;
  end: number;
  any?: boolean;
}
interface WandState {
  on: boolean;
  x: number;
  z: number;
  fx: number;
  fz: number;
  tx: number;
  tz: number;
  lx: number;
  lz: number;
  a: number;
  ta: number;
  s: number;
  n: number;
}
interface TablePoint {
  x: number;
  z: number;
}
interface FieldUniforms {
  [uniform: string]: Three.IUniform<unknown>;
  uB: { value: Three.Vector4[] };
  uN: { value: number };
  uMetal: { value: Three.Vector3 };
  uTint: { value: number };
  uInk: { value: Three.Vector3 };
  uWarm: { value: Three.Vector3 };
  uCool: { value: Three.Vector3 };
  uNorth: { value: Three.Vector3 };
  uSouth: { value: Three.Vector3 };
  uStep: { value: number };
  uHalf: { value: number };
  uWand: { value: Three.Vector4 };
  uShock: { value: Three.Vector4 };
  uP: { value: Float32Array };
  uField: { value: number };
}

stage('libs');
// Colour pairs: north then south, each as OKLCH [L, C, h].
const PAIRS: [Lch, Lch][] = [
  [[0.86, 0.1, 55], [0.84, 0.09, 258]], [[0.82, 0.11, 25], [0.82, 0.09, 190]], [[0.88, 0.14, 125], [0.8, 0.1, 300]],
  [[0.88, 0.12, 90], [0.74, 0.11, 275]], [[0.84, 0.11, 350], [0.84, 0.11, 150]], [[0.76, 0.15, 28], [0.86, 0.09, 205]],
  [[0.82, 0.13, 60], [0.76, 0.11, 285]], [[0.9, 0.09, 165], [0.78, 0.14, 330]], [[0.94, 0.04, 85], [0.76, 0.04, 255]],
  [[0.93, 0.13, 100], [0.74, 0.12, 310]],
];
// Metal is the linear base colour; tint is the share of the pole colour.
const FINISHES: FinishSpec[] = [
  { value: 'anodised', label: 'Anodised', metal: [1, 1, 1], tint: 1, rough: 0.13, coat: 0.35 },
  { value: 'nickel', label: 'Nickel', metal: [0.66, 0.64, 0.6], tint: 0.18, rough: 0.18, coat: 0.15 },
  { value: 'gold', label: 'Gold', metal: [0.85, 0.6, 0.2], tint: 0.18, rough: 0.2, coat: 0.15 },
  { value: 'black', label: 'Black chrome', metal: [0.035, 0.035, 0.035], tint: 0.18, rough: 0.08, coat: 1 },
];
// Bigger balls are fewer, pull harder and sound lower.
const SIZES: SizeSpec[] = [
  { value: 'small', label: 'Small', n: 48, pull: 1, pitch: 1 },
  { value: 'medium', label: 'Medium', n: 32, pull: 1.35, pitch: 0.92 },
  { value: 'large', label: 'Large', n: 20, pull: 1.7, pitch: 0.85 },
];
const FINISH_KEY = 'stimming.magnet.finish';
const stored = () => { try { return localStorage.getItem(FINISH_KEY); } catch (err) { return null; } };
const indexOf = <T extends { value: string }>(list: T[], v: string | null | undefined) => Math.max(0, list.findIndex(o => o.value === v));
let pairI = Math.floor(Math.random() * PAIRS.length), finishI = indexOf(FINISHES, stored()), sizeI = 0;
// Ring, Hexagon and Shuffle are one-shot verbs; Field lines sits in Settings.
const ui = initPage({ id: 'magnet', bar: {
  choice: {
    label: 'Finish', value: FINISHES[finishI].value, options: FINISHES.map(f => ({ value: f.value, label: f.label })),
    onPick: v => {
      finishI = indexOf(FINISHES, v);
      try { localStorage.setItem(FINISH_KEY, v); } catch (err) { /* private mode */ }
      applyLook();
    },
  },
  actions: [
    { verb: 'ring', label: 'Ring', key: 'R', onPress: () => makeRing() },
    { verb: 'hex', label: 'Hexagon', key: 'H', onPress: () => makeHex() },
    { verb: 'shuffle', key: 'S', onPress: () => { nextPair(); scatter(); } },
  ],
  settings: [
    { type: 'toggle', id: 'field', label: 'Field lines', value: true, persist: true, onToggle: v => setField(v) },
    { type: 'choice', id: 'size', label: 'Size', value: 'small', options: SIZES.map(z => ({ value: z.value, label: z.label })), display: 'segments', persist: true, onPick: v => setSize(v) },
  ],
  reset: () => restart(),
  quality: true,
  keys: [['drag', 'move a ball'], ['hold', 'raise a magnet'], ['double-click', 'flip a ball'], ['f', 'show and hide the field lines']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Move a ball'], ['release', 'Throw the ball'], ['hold', 'Raise a magnet'], ['hold + drag', 'Move the magnet'],
    ['double-click', 'Flip a ball'], ['double-click', 'Blast the balls apart'], ['F', 'Show and hide the field lines'],
    ['R', 'Form a ring'], ['H', 'Form a hex sheet'], ['S', 'Shuffle the balls and their colours'], ['← → ↑ ↓', 'Push the nearest cluster']],
} });
sizeI = indexOf(SIZES, ui.setting('size')?.value);
const panel = document.getElementById('table')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; });
const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------- sound: synthesised, started by the first gesture ---------- */
const MAXV = 16, LEAD = 0.004;
let ac: AudioContext | null = null, out: GainNode | null = null, noise: AudioBuffer | null = null, askedAt = -1e9, voices = 0, tickNext = 0, restT = 0;
let roll: GainNode | null = null, rollF: AudioParam | null = null, rollAt = 0, hum: GainNode | null = null, humF: [AudioParam, AudioParam] | null = null, humAt = 0, humN = 0;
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
    // The rolling rumble loops underneath, silent until balls run fast.
    const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), hp = ac.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    lp.type = 'lowpass';
    lp.frequency.value = 200;
    lp.Q.value = 0.9;
    hp.type = 'highpass';
    hp.frequency.value = 50;
    roll = ac.createGain();
    roll.gain.value = 0;
    src.connect(lp).connect(hp).connect(roll).connect(out);
    src.start();
    rollF = lp.frequency;
    // The magnet hums low while it is up.
    const h1 = ac.createOscillator(), h2 = ac.createOscillator(), hl = ac.createBiquadFilter();
    h1.type = 'triangle';
    h1.frequency.value = 55;
    h2.type = 'sine';
    h2.frequency.value = 110.6;
    hl.type = 'lowpass';
    hl.frequency.value = 420;
    hum = ac.createGain();
    hum.gain.value = 0;
    h1.connect(hl);
    h2.connect(hl);
    hl.connect(hum).connect(out);
    h1.start();
    h2.start();
    humF = [h1.frequency, h2.frequency];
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
// Once the table settles, the context sleeps until the next gesture.
function rest() {
  clearTimeout(restT);
  if (!ac || ac.state !== 'running') return;
  restT = setTimeout(() => {
    if (!raf && held < 0 && ac?.state === 'running') ac.suspend()?.catch(() => {});
  }, 1500);
}
const GESTURE_KEYS = new Set(['r', 'R', 's', 'S', 'f', 'F', 'h', 'H', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter']);
function unlock(e: Event) {
  if (!sound.on || (e.type === 'keydown' && !GESTURE_KEYS.has((e as KeyboardEvent).key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!ac && e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
  audio();
}
// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

// Snapping: a bright click of highpassed noise over a tiny ping.
function tick(amp: number, pitch: number, at = 0) {
  const a = live();
  if (!a || !out || voices >= MAXV) return;
  const t0 = a.currentTime + LEAD;
  let t = t0 + at;
  if (!at) {
    t = Math.max(t0, tickNext);
    // A burst of snaps thins to a rattle instead of a wall.
    if (t - t0 > 0.06) return;
    tickNext = t + 0.012 + Math.random() * 0.012;
  }
  const f = pitch * pitchK * jit(0.08), g = level() * amp * jit(0.12);
  const src = a.createBufferSource(), hp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  hp.type = 'highpass';
  hp.frequency.value = 3600 * f;
  hp.Q.value = 0.9;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.85 * g, t + 0.0004);
  ng.gain.setTargetAtTime(0, t + 0.0004, 0.0022);
  src.connect(hp).connect(ng).connect(out);
  src.start(t, Math.random() * 0.9, 0.03);
  // Two inharmonic partials make the ping read as steel.
  const o = a.createOscillator(), o2 = a.createOscillator(), og = a.createGain(), og2 = a.createGain();
  o.frequency.value = 4700 * f;
  o2.frequency.value = 4700 * f * 1.53;
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.06 * g, t + 0.001);
  og.gain.setTargetAtTime(0, t + 0.001, 0.014);
  og2.gain.setValueAtTime(0, t);
  og2.gain.linearRampToValueAtTime(0.03 * g, t + 0.001);
  og2.gain.setTargetAtTime(0, t + 0.001, 0.007);
  o.connect(og).connect(out);
  o2.connect(og2).connect(out);
  o.start(t);
  o2.start(t);
  o.stop(t + 0.09);
  o2.stop(t + 0.09);
  track(o, og, og2, ng);
}
// A chain snapping shut: a quick zipper of ticks, rising slightly.
function cascade(n: number, pitch = 1) {
  const a = live();
  if (!a) return;
  let at = 0.015, gap = 0.045;
  for (let k = 0; k < n; k++) {
    tick(0.95 - k * 0.04, pitch * (1 + k * 0.022), at);
    at += gap;
    gap = Math.max(0.01, gap * 0.8);
  }
  tickNext = a.currentTime + LEAD + at;
}
// The blast: a falling sine thump over a dark burst of noise.
function boom() {
  const a = live();
  if (!a || !out) return;
  const t = a.currentTime + LEAD, g = level();
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(36, t + 0.28);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.55 * g, t + 0.004);
  og.gain.setTargetAtTime(0, t + 0.004, 0.1);
  o.connect(og).connect(out);
  o.start(t);
  o.stop(t + 0.7);
  track(o, og);
  const src = a.createBufferSource(), lp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(2200, t);
  lp.frequency.exponentialRampToValueAtTime(180, t + 0.22);
  ng.gain.setValueAtTime(0.4 * g, t);
  ng.gain.setTargetAtTime(0, t, 0.05);
  src.connect(lp).connect(ng).connect(out);
  src.start(t, Math.random() * 0.5, 0.4);
  track(src, lp, ng);
}
// Fast rolling raises a low rumble; rest fades it out.
function rumble(e: number) {
  if (!roll || !rollF || !ac) return;
  const a = live(), v = a ? Math.min(1, e) : 0;
  if (Math.abs(v - rollAt) < 0.01) return;
  rollAt = v;
  roll.gain.setTargetAtTime(v * 0.12, ac.currentTime, 0.07);
  rollF.setTargetAtTime(150 + 300 * v, ac.currentTime, 0.1);
}
// The hum swells with the magnet and rises as it gathers balls.
function drone(s: number, n: number) {
  if (!hum || !humF || !ac) return;
  const v = live() ? s : 0;
  if (Math.abs(v - humAt) < 0.01 && n === humN) return;
  humAt = v;
  humN = n;
  hum.gain.setTargetAtTime(v * 0.07, ac.currentTime, 0.06);
  const f = 55 * pitchK * 2 ** (Math.min(n, 24) / 48);
  humF[0].setTargetAtTime(f, ac.currentTime, 0.15);
  humF[1].setTargetAtTime(f * 2.011, ac.currentTime, 0.15);
}

/* ---------- physics: 2D on the table, in ball radii ---------- */
// Arrays hold NMAX balls; N is the active count.
const NMAX = 48, H = 1 / 240, ITER = 3;
let N = NMAX;
// Attraction falls off steeply and ends RANGE past contact.
const RANGE = 2.2, G0 = 0.6, PULL0 = 850, TAIL = (1 + RANGE / G0) ** -4, REACH2 = (2 + RANGE) ** 2;
// Touching within SNAP forms a bond.
const SNAP2 = 2.03 ** 2, SOFT = 0.02, COOL = 0.3;
// Chain bonds are strongest; crowded bonds give way sooner.
const STRONG = 4000;
const VMAX = 70, BOUNCE = 0.35, DRIFT = 2.4, DRIFT_R2 = 100;
let PULL = PULL0, RING_R = 1 / Math.sin(Math.PI / N), pitchK = 1;
const X = new Float64Array(NMAX), Z = new Float64Array(NMAX), PX = new Float64Array(NMAX), PZ = new Float64Array(NMAX);
const VX = new Float64Array(NMAX), VZ = new Float64Array(NMAX), AX = new Float64Array(NMAX), AZ = new Float64Array(NMAX);
const UX = new Float64Array(NMAX), UZ = new Float64Array(NMAX), W = new Float64Array(NMAX).fill(1);
const deg = new Int8Array(NMAX), hitW = new Int8Array(NMAX), label = new Int16Array(NMAX), sizes = new Int16Array(NMAX);
const bonded = new Uint8Array(NMAX * NMAX), broke = new Float32Array(NMAX * NMAX).fill(-9);
const pairs = new Int16Array(NMAX * NMAX);
const bonds: Bond[] = [], walls: Wall[] = [];
let np = 0, simT = 0, loud = false, zLo = -10, zHi = 10;
let held = -1, hx = 0, hz = 0, fromX = 0, fromZ = 0;
let guide: Guide | null = null, flyUntil = 0, driftFrom = 0, driftUntil = 0;
// Each ball is a dipole lying on the table, at angle TH.
const TH = new Float64Array(NMAX), MX = new Float64Array(NMAX), MZ = new Float64Array(NMAX);
const BX = new Float64Array(NMAX), BZ = new Float64Array(NMAX);
// Dipoles carry spin, so they overshoot and wobble.
const OM = new Float64Array(NMAX);
let lastMove = 0;
// The magnet: a hex puck raised under a held pointer.
// WR is its contact radius; it pulls out to WREACH.
const WR = 2.5, WREACH = 17, WPULL0 = 520, WM = 4;
let WPULL = WPULL0;
const wand: WandState = { on: false, x: 0, z: 0, fx: 0, fz: 0, tx: 0, tz: 0, lx: 0, lz: 0, a: -Math.PI / 2, ta: -Math.PI / 2, s: 0, n: 0 };
const onWand = new Uint8Array(NMAX);
// A double tap on one ball flips it.
let tapI = -1, tapT = -1e9, downT = 0;
// A double click on the bare table blasts the balls outward.
let blankT = -1e9, blankX = 0, blankZ = 0;
const BLAST_R = 11, SHOCK_T = 0.9;
const shock = { x: 0, z: 0, t: -1 };
// Each snap flashes the field round its balls.
const P = new Float32Array(NMAX);
// A hit faster than SMASH knocks the struck ball loose.
// Magnetic pull alone closes at about 26, so only throws pass it.
const SMASH = 32;
// A size sets the ball count, the pull, the pitch and the ring.
function sizeVars(i: number) {
  const z = SIZES[i];
  N = z.n;
  PULL = PULL0 * z.pull;
  WPULL = WPULL0 * z.pull;
  pitchK = z.pitch;
  RING_R = 1 / Math.sin(Math.PI / N);
}
sizeVars(sizeI);

function addBond(i: number, j: number) {
  bonded[i * N + j] = bonded[j * N + i] = 1;
  deg[i]++; deg[j]++;
  bonds.push({ i, j, l: 0, f: 0 });
}
function cutBond(k: number) {
  const b = bonds[k];
  bonded[b.i * N + b.j] = bonded[b.j * N + b.i] = 0;
  broke[b.i * N + b.j] = broke[b.j * N + b.i] = simT;
  deg[b.i]--; deg[b.j]--;
  bonds[k] = bonds[bonds.length - 1];
  bonds.pop();
}
function cutAll() {
  bonded.fill(0);
  deg.fill(0);
  bonds.length = 0;
}
// The held ball's own bonds stay strong, so a strand pulls out.
const strength = (b: Bond) => (b.i === held || b.j === held ? STRONG : STRONG * (2 / Math.max(2, deg[b.i], deg[b.j])) ** 1.2);
// Shortest bond path between two balls; Infinity when apart.
function hops(i: number, j: number) {
  const seen = new Uint8Array(N);
  let front = [i];
  seen[i] = 1;
  for (let d = 1; front.length; d++) {
    const next: number[] = [];
    for (const a of front) for (let b = 0; b < N; b++) {
      if (!bonded[a * N + b] || seen[b]) continue;
      if (b === j) return d;
      seen[b] = 1;
      next.push(b);
    }
    front = next;
  }
  return Infinity;
}
// Labels each bonded cluster and counts its balls.
function clusters() {
  label.fill(-1);
  let c = 0;
  for (let s = 0; s < N; s++) {
    if (label[s] >= 0) continue;
    const stack = [s];
    label[s] = c;
    let n = 0;
    while (stack.length) {
      const a = stack.pop();
      if (a === undefined) break;
      n++;
      for (let b = 0; b < N; b++) if (bonded[a * N + b] && label[b] < 0) { label[b] = c; stack.push(b); }
    }
    sizes[c++] = n;
  }
  return c;
}

/* ---------- table edges ---------- */
// Walls are half-planes: inside where nx*x + nz*z >= c.
function inside(x: number, z: number): Vec2 {
  for (let k = 0; k < 2; k++) for (const q of walls) {
    const s = q.nx * x + q.nz * z - q.c;
    if (s < 0) { x -= s * q.nx; z -= s * q.nz; }
  }
  return [x, z];
}
// Left and right walls bound x at a given depth.
function xRange(z: number): Vec2 {
  const L = walls[0], R = walls[1];
  return [(L.c - L.nz * z) / L.nx, (R.c - R.nz * z) / R.nx];
}
function wallPass() {
  for (let i = 0; i < N; i++) {
    if (i === held) continue;
    for (let k = 0; k < 4; k++) {
      const q = walls[k], s = q.nx * X[i] + q.nz * Z[i] - q.c;
      if (s < 0) { X[i] -= s * q.nx; Z[i] -= s * q.nz; hitW[i] = k + 1; }
    }
  }
}
function bondPass() {
  for (const b of bonds) {
    const i = b.i, j = b.j, w = W[i] + W[j];
    if (!w) continue;
    const dx = X[j] - X[i], dz = Z[j] - Z[i], d = Math.hypot(dx, dz);
    if (d <= 2) continue;
    // A stretched bond tugs both ends back to contact.
    const lam = (d - 2) / (w + SOFT), s = lam / d;
    b.l += lam;
    X[i] += dx * s * W[i]; Z[i] += dz * s * W[i];
    X[j] -= dx * s * W[j]; Z[j] -= dz * s * W[j];
  }
}
// The puck is fixed: balls slide round it and never pass through.
function wandPass() {
  for (let i = 0; i < N; i++) {
    if (i === held) continue;
    let dx = X[i] - wand.x, dz = Z[i] - wand.z, d = Math.hypot(dx, dz);
    if (d >= WR) continue;
    if (d < 1e-6) { dx = 1; dz = 0; d = 1; }
    X[i] = wand.x + (dx / d) * WR;
    Z[i] = wand.z + (dz / d) * WR;
  }
}
// The magnet pulls hard up close and fades out at its reach.
function wandPull() {
  const k = wand.s;
  for (let i = 0; i < N; i++) {
    if (i === held) continue;
    const dx = wand.x - X[i], dz = wand.z - Z[i], d = Math.hypot(dx, dz);
    if (d > WREACH || d < 1e-6) continue;
    const a = (WPULL * k * Math.min(1, (WR / d) ** 2) * clamp((WREACH - d) / 5)) / d;
    AX[i] += dx * a;
    AZ[i] += dz * a;
  }
}
function contactPass() {
  for (let p = 0; p < np; p += 2) {
    const i = pairs[p], j = pairs[p + 1], w = W[i] + W[j];
    if (!w) continue;
    let dx = X[j] - X[i], dz = Z[j] - Z[i], d = Math.hypot(dx, dz);
    if (d >= 2) continue;
    if (d < 1e-6) { dx = 1e-6; dz = 0; d = 1e-6; }
    // Contacts push apart, so spheres never overlap.
    const s = (2 - d) / (w * d);
    X[i] -= dx * s * W[i]; Z[i] -= dz * s * W[i];
    X[j] += dx * s * W[j]; Z[j] += dz * s * W[j];
  }
}

/* ---------- one substep: forces, prediction, constraints ---------- */
function substep(k: number, n: number) {
  const fly = simT < flyUntil, drift = !reduce && simT >= driftFrom && simT < driftUntil;
  const [mu, visc] = friction(fly);
  AX.fill(0);
  AZ.fill(0);
  np = 0;
  for (let i = 0; i < N - 1; i++) {
    for (let j = i + 1; j < N; j++) {
      const dx = X[j] - X[i], dz = Z[j] - Z[i], d2 = dx * dx + dz * dz;
      if (d2 >= REACH2) continue;
      pairs[np++] = i;
      pairs[np++] = j;
      if (fly || guide || bonded[i * N + j]) continue;
      const d = Math.sqrt(d2) || 1e-6, q = 1 / (1 + Math.max(0, d - 2) / G0), q2 = q * q;
      const f = (PULL * Math.max(0, q2 * q2 - TAIL)) / d;
      AX[i] += dx * f; AZ[i] += dz * f; AX[j] -= dx * f; AZ[j] -= dz * f;
    }
  }
  if (drift) driftPull(mu);
  if (guide) steer();
  if (wand.on) {
    // The puck follows the pointer across the frame's substeps.
    const t = (k + 1) / n;
    wand.x = lerp(wand.fx, wand.tx, t);
    wand.z = lerp(wand.fz, wand.tz, t);
    wandPull();
  }
  for (let i = 0; i < N; i++) {
    PX[i] = X[i];
    PZ[i] = Z[i];
    hitW[i] = 0;
    if (i === held) {
      // The held ball follows the pointer across the frame's substeps.
      const t = (k + 1) / n;
      X[i] = lerp(fromX, hx, t);
      Z[i] = lerp(fromZ, hz, t);
      UX[i] = (X[i] - PX[i]) / H;
      UZ[i] = (Z[i] - PZ[i]) / H;
      continue;
    }
    let vx = VX[i] + AX[i] * H, vz = VZ[i] + AZ[i] * H;
    const s = Math.hypot(vx, vz);
    if (s > VMAX) { vx *= VMAX / s; vz *= VMAX / s; }
    UX[i] = vx;
    UZ[i] = vz;
    X[i] += vx * H;
    Z[i] += vz * H;
  }
  for (const b of bonds) b.l = 0;
  for (let it = 0; it < ITER; it++) { bondPass(); wallPass(); contactPass(); if (wand.on) wandPass(); }
  if (wand.on && loud) {
    // A ball landing on the puck clicks.
    for (let i = 0; i < N; i++) {
      const d = Math.hypot(X[i] - wand.x, Z[i] - wand.z), touch = d < WR + 0.02;
      if (touch && !onWand[i]) {
        const v = (UX[i] * (wand.x - X[i]) + UZ[i] * (wand.z - Z[i])) / (d || 1);
        tick(clamp(v / 14, 0.15, 1), 0.82);
      }
      onWand[i] = touch ? 1 : 0;
    }
  }
  for (let i = 0; i < N; i++) {
    let vx = (X[i] - PX[i]) / H, vz = (Z[i] - PZ[i]) / H;
    if (i !== held) {
      if (hitW[i]) {
        // Walls return a little of the incoming speed.
        const q = walls[hitW[i] - 1], u = UX[i] * q.nx + UZ[i] * q.nz;
        if (u < 0) { const dv = -BOUNCE * u - (vx * q.nx + vz * q.nz); vx += dv * q.nx; vz += dv * q.nz; }
      }
      if (!guide || simT < guide.start[i]) {
        // Rolling friction: a steady drag plus a little viscosity.
        const s = Math.hypot(vx, vz);
        if (s > 0) { const m = (Math.max(0, s - mu * H) / s) * (1 - visc * H); vx *= m; vz *= m; }
      }
    }
    VX[i] = vx;
    VZ[i] = vz;
  }
  for (let b = bonds.length - 1; b >= 0; b--) {
    const o = bonds[b];
    // Tension is smoothed, so one jolt alone rarely breaks a bond.
    o.f += (o.l / (H * H) - o.f) * 0.25;
    if (o.f > strength(o)) cutBond(b);
  }
  if (!fly) {
    for (let p = 0; p < np; p += 2) {
      const i = pairs[p], j = pairs[p + 1], ij = i * N + j;
      if (bonded[ij] || simT - broke[ij] < COOL) continue;
      // While a shape forms, only balls that have both arrived snap.
      // A ring bonds only its neighbours in order.
      if (guide && ((!guide.any && guide.next[i] !== j && guide.next[j] !== i) || !arrived(i) || !arrived(j))) continue;
      const dx = X[j] - X[i], dz = Z[j] - Z[i], d2 = dx * dx + dz * dz;
      if (d2 > SNAP2) continue;
      const d = Math.sqrt(d2), v = ((UX[i] - UX[j]) * dx + (UZ[i] - UZ[j]) * dz) / d;
      if (!guide && v > SMASH) smash(i, j, dx / d, dz / d, v);
      else snap(i, j, v);
    }
  }
  simT += H;
}
const arrived = (i: number) => guide !== null && (X[i] - guide.tx[i]) ** 2 + (Z[i] - guide.tz[i]) ** 2 < 0.09;
function snap(i: number, j: number, v: number) {
  const loop = loud ? hops(i, j) : Infinity;
  addBond(i, j);
  if (guide && !guide.any && bonds.length === N) guide = null;
  if (!loud) return;
  P[i] = Math.max(P[i], clamp(0.35 + v / 20));
  P[j] = Math.max(P[j], P[i]);
  // A chain closing on itself zips shut with a cascade.
  // Long loops ring low; short loops ring high.
  if (loop >= 5 && loop < Infinity) cascade(Math.min(12, 6 + (loop >> 3)), 1.45 - 0.75 * clamp((loop - 5) / 43));
  else tick(clamp(v / 14, 0.18, 1), 1);
}
// A hard hit cuts the struck ball's bonds and passes on the blow.
// The struck ball can smash the next one, as a chain reaction.
function smash(i: number, j: number, nx: number, nz: number, v: number) {
  const fwd = Math.hypot(UX[i], UZ[i]) >= Math.hypot(UX[j], UZ[j]);
  const a = fwd ? i : j, b = fwd ? j : i, s = fwd ? 1 : -1;
  broke[i * N + j] = broke[j * N + i] = simT;
  if (b === held) return;
  for (let k = bonds.length - 1; k >= 0; k--) if (bonds[k].i === b || bonds[k].j === b) cutBond(k);
  VX[b] += nx * s * v * 0.75;
  VZ[b] += nz * s * v * 0.75;
  if (a !== held) { VX[a] -= nx * s * v * 0.55; VZ[a] -= nz * s * v * 0.55; }
  OM[b] += (Math.random() * 2 - 1) * 14;
  if (!loud) return;
  P[a] = P[b] = 1;
  tick(1, 1.3);
}
// Ring: each ball eases toward its slot at a capped speed.
function steer() {
  const g = guide, gv = reduce ? 70 : 34, gw = reduce ? 14 : 7, gk = reduce ? 60 : 30;
  if (!g) return;
  for (let i = 0; i < N; i++) {
    if (i === held || simT < g.start[i]) continue;
    let ux = (g.tx[i] - X[i]) * gw, uz = (g.tz[i] - Z[i]) * gw;
    const s = Math.hypot(ux, uz);
    if (s > gv) { ux *= gv / s; uz *= gv / s; }
    AX[i] += (ux - VX[i]) * gk;
    AZ[i] += (uz - VZ[i]) * gk;
  }
}
// After a scatter, loners creep toward the nearest other cluster.
function driftPull(mu: number) {
  const ramp = clamp((simT - driftFrom) / 1.5);
  for (let i = 0; i < N; i++) {
    if (i === held || sizes[label[i]] > 3) continue;
    let best = -1, bd = DRIFT_R2;
    for (let j = 0; j < N; j++) {
      if (label[j] === label[i]) continue;
      const d2 = (X[j] - X[i]) ** 2 + (Z[j] - Z[i]) ** 2;
      if (d2 < bd) { bd = d2; best = j; }
    }
    if (best < 0) continue;
    const a = ((mu + DRIFT) * ramp) / Math.sqrt(bd);
    AX[i] += (X[best] - X[i]) * a;
    AZ[i] += (Z[best] - Z[i]) * a;
  }
}
function settle() {
  loud = false;
  for (let s = 0; s < 1400; s++) {
    substep(0, 1);
    if (s > 120 && s % 40 === 0 && fastest() < 0.03) break;
  }
  VX.fill(0);
  VZ.fill(0);
}
// Each ball turns its dipole toward the field of the others.
// Chains settle head to tail; closed rings circulate.
function orient(dt: number) {
  for (let i = 0; i < N; i++) { MX[i] = Math.cos(TH[i]); MZ[i] = Math.sin(TH[i]); BX[i] = BZ[i] = 0; }
  for (let i = 0; i < N - 1; i++) {
    for (let j = i + 1; j < N; j++) {
      const rx = X[i] - X[j], rz = Z[i] - Z[j], r2 = rx * rx + rz * rz;
      if (r2 > 100 || r2 < 1e-6) continue;
      const i3 = 1 / (r2 * Math.sqrt(r2));
      // The formula is even in r: one offset serves both balls.
      const mj = (3 * (MX[j] * rx + MZ[j] * rz)) / r2, mi = (3 * (MX[i] * rx + MZ[i] * rz)) / r2;
      BX[i] += (mj * rx - MX[j]) * i3;
      BZ[i] += (mj * rz - MZ[j]) * i3;
      BX[j] += (mi * rx - MX[i]) * i3;
      BZ[j] += (mi * rz - MZ[i]) * i3;
    }
  }
  if (wand.s > 0) {
    // The magnet is one strong dipole at the puck.
    const mx = Math.cos(wand.a) * WM * wand.s, mz = Math.sin(wand.a) * WM * wand.s;
    for (let i = 0; i < N; i++) {
      const rx = X[i] - wand.x, rz = Z[i] - wand.z, r2 = Math.max(6, rx * rx + rz * rz);
      if (r2 > 400) continue;
      const i3 = 1 / (r2 * Math.sqrt(r2)), m = (3 * (mx * rx + mz * rz)) / r2;
      BX[i] += (m * rx - mx) * i3;
      BZ[i] += (m * rz - mz) * i3;
    }
  }
  // Torque is a damped spring; reduced motion damps it fully.
  const K = 260, C = reduce ? 2 * Math.sqrt(K) : 9, sub = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = dt / sub;
  let top = 0;
  for (let i = 0; i < N; i++) {
    const b = Math.hypot(BX[i], BZ[i]);
    const g = b < 1e-4 ? 0 : K * Math.min(1, b / 0.06), ang = g ? Math.atan2(BZ[i], BX[i]) : 0;
    const th0 = TH[i];
    for (let s = 0; s < sub; s++) {
      OM[i] += (g * Math.sin(ang - TH[i]) - C * OM[i]) * h;
      TH[i] += OM[i] * h;
    }
    const step = Math.abs(TH[i] - th0);
    if (step > top) top = step;
  }
  return top;
}
// A flipped ball repels its neighbours, then whips round to realign.
function flip(i: number) {
  if (!ready) return;
  guide = null;
  TH[i] += Math.PI;
  // A pure half turn balances; a kick decides the way round.
  OM[i] = (Math.random() < 0.5 ? -1 : 1) * (reduce ? 2 : 9);
  for (let k = bonds.length - 1; k >= 0; k--) if (bonds[k].i === i || bonds[k].j === i) cutBond(k);
  for (let j = 0; j < N; j++) {
    if (j === i || j === held) continue;
    const dx = X[j] - X[i], dz = Z[j] - Z[i], d = Math.hypot(dx, dz);
    if (d > 4.5) continue;
    // Like poles face each other, so close neighbours spring away.
    const v = (reduce ? 4 : 11) * (1 - (d - 2) / 2.5);
    VX[j] += (dx / d) * v;
    VZ[j] += (dz / d) * v;
    VX[i] -= (dx / d) * v * 0.3;
    VZ[i] -= (dz / d) * v * 0.3;
  }
  P[i] = 1;
  tick(1, 0.6);
  tick(0.6, 0.45, 0.03);
  wake();
}
// The blast cuts bonds near the click and throws balls outward.
function blast(p: TablePoint) {
  if (!ready) return;
  guide = null;
  for (let k = bonds.length - 1; k >= 0; k--) {
    const b = bonds[k];
    if (Math.hypot(X[b.i] - p.x, Z[b.i] - p.z) < BLAST_R || Math.hypot(X[b.j] - p.x, Z[b.j] - p.z) < BLAST_R) cutBond(k);
  }
  for (let i = 0; i < N; i++) {
    if (i === held) continue;
    const dx = X[i] - p.x, dz = Z[i] - p.z, d = Math.hypot(dx, dz) || 1;
    if (d > BLAST_R) continue;
    const v = (reduce ? 14 : 46) * (1 - d / BLAST_R) ** 0.7 + 4;
    VX[i] += (dx / d) * v;
    VZ[i] += (dz / d) * v;
    OM[i] += (Math.random() * 2 - 1) * (reduce ? 3 : 18);
    P[i] = 1;
  }
  shock.x = p.x;
  shock.z = p.z;
  shock.t = reduce ? -1 : 0;
  // Nothing snaps for a moment, so the burst clears the centre.
  flyUntil = Math.max(flyUntil, simT + 0.25);
  boom();
  wake();
}
function fastest() {
  let top = 0;
  for (let i = 0; i < N; i++) top = Math.max(top, Math.hypot(VX[i], VZ[i]));
  return top;
}
function pick(x: number, z: number, reach: number) {
  let best = -1, bd = reach * reach;
  for (let i = 0; i < N; i++) {
    const d2 = (X[i] - x) ** 2 + (Z[i] - z) ** 2;
    if (d2 < bd) { bd = d2; best = i; }
  }
  return best;
}

/* ---------- first layout: three loose clumps ---------- */
function at(u: number, v: number): Vec2 {
  const z = lerp(zLo, zHi, (v + 1) / 2), [a, b] = xRange(z);
  return [lerp(a, b, (u + 1) / 2), z];
}
// Other clumps keep out of magnetic reach, so clumps stay apart.
function free(x: number, z: number, upto: number, own = 0) {
  for (let j = 0; j < upto; j++) if ((X[j] - x) ** 2 + (Z[j] - z) ** 2 < (j < own ? 25 : 3.9999)) return false;
  const [ix, iz] = inside(x, z);
  return Math.abs(ix - x) + Math.abs(iz - z) < 1e-9;
}
// Clumps grow ball by ball, each placed touching one already there.
function grow(n0: number, size: number, kind: ClumpKind, flip: number, cx: number, cz: number) {
  let n = n0;
  for (let k = 0; k < 40 && !free(cx, cz, n, n0); k++) { cx += (Math.random() - 0.5) * 4; cz += (Math.random() - 0.5) * 4; }
  X[n] = cx; Z[n] = cz; n++;
  // Chains set off up and away, bending gently as they go.
  let dir = kind === 'chain' ? (flip > 0 ? -0.75 : -Math.PI + 0.75) : Math.random() * TAU;
  for (let tries = 0; n < n0 + size && tries < size * 60; tries++) {
    let i: number, a: number;
    if (kind === 'chain') { i = n - 1; a = dir - 0.07 * flip + (Math.random() - 0.5) * 0.3; }
    else { i = n0 + Math.floor(Math.random() * (n - n0)); a = Math.random() * TAU; }
    const x = X[i] + 2 * Math.cos(a), z = Z[i] + 2 * Math.sin(a);
    if (!free(x, z, n, n0)) continue;
    if (kind !== 'chain') {
      let near = 0;
      for (let j = n0; j < n; j++) if ((X[j] - x) ** 2 + (Z[j] - z) ** 2 < 4.6) near++;
      if (near < 2 && Math.random() < (kind === 'tight' ? 0.85 : 0.35)) continue;
    }
    X[n] = x; Z[n] = z;
    if (i === n - 1) dir = a;
    n++;
  }
  return n;
}
// Three clumps sit off-centre; a coin flip mirrors the layout.
function seed() {
  if (!camera) return;
  const port = camera.aspect < 1.1, flip = Math.random() < 0.5 ? -1 : 1;
  const plan: [number, number, number, ClumpKind][] = port
    ? [[0.3, -0.55, 17, 'tight'], [-0.45, 0.02, 14, 'loose'], [-0.15, 0.82, 17, 'chain']]
    : [[-0.5, 0.15, 18, 'tight'], [0.1, -0.58, 14, 'loose'], [0.3, 0.75, 16, 'chain']];
  let n = 0;
  for (const [u, v, size, kind] of plan) n = grow(n, Math.round((size * N) / NMAX), kind, flip, ...at(u * flip, v));
  // Any ball that found no room lands somewhere free.
  for (let k = 0; n < N && k < 4000; k++) {
    const [x, z] = at(Math.random() * 2 - 1, Math.random() * 2 - 1);
    if (free(x, z, n)) { X[n] = x; Z[n] = z; n++; }
  }
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    if ((X[j] - X[i]) ** 2 + (Z[j] - Z[i]) ** 2 < SNAP2) addBond(i, j);
  }
  settle();
  // Dipoles start at random and relax before the first frame.
  for (let i = 0; i < N; i++) TH[i] = Math.random() * TAU;
  for (let k = 0; k < 300; k++) orient(1 / 30);
  OM.fill(0);
}

/* ---------- commands ---------- */
function drop() {
  if (wand.on) lower();
  if (held < 0) return;
  W[held] = 1;
  VX[held] = VZ[held] = 0;
  held = -1;
  ptrId = -1;
  panel.classList.remove('held');
}
// Ring: each ball gets a slot, in angle order round the centre.
// The ring zips shut both ways from the front.
function makeRing() {
  if (!ready) return;
  drop();
  cutAll();
  flyUntil = driftFrom = driftUntil = 0;
  let mx = 0, mz = 0;
  for (let i = 0; i < N; i++) { mx += X[i]; mz += Z[i]; }
  const R = RING_R, lo = zLo + R, hi = zHi - R;
  // The ring leans toward the balls but stays near mid-view.
  const cz = lo <= hi ? clamp((mz / N) * 0.3, lo, hi) : (zLo + zHi) / 2;
  const L = walls[0], Rw = walls[1];
  const xa = (L.c + R - L.nz * cz) / L.nx, xb = (Rw.c + R - Rw.nz * cz) / Rw.nx;
  const cx = xa <= xb ? clamp((mx / N) * 0.3, xa, xb) : (xa + xb) / 2;
  const ang = new Float64Array(N), order = [...Array(N).keys()];
  for (let i = 0; i < N; i++) ang[i] = Math.atan2(Z[i] - cz, X[i] - cx);
  order.sort((a, b) => ang[a] - ang[b]);
  const step = TAU / N;
  let sx = 0, sz = 0;
  order.forEach((i, k) => { sx += Math.cos(ang[i] - k * step); sz += Math.sin(ang[i] - k * step); });
  const a0 = Math.atan2(sz, sx), front = (((Math.round((Math.PI / 2 - a0) / step)) % N) + N) % N;
  const stagger = reduce ? 0.006 : 0.028;
  const g: Guide = { tx: new Float64Array(N), tz: new Float64Array(N), start: new Float64Array(N), next: new Int16Array(N), end: 0 };
  order.forEach((i, k) => {
    const a = a0 + k * step, off = Math.min((k - front + N) % N, (front - k + N) % N);
    g.tx[i] = cx + R * Math.cos(a);
    g.tz[i] = cz + R * Math.sin(a);
    g.start[i] = simT + off * stagger;
    g.next[i] = order[(k + 1) % N];
  });
  g.end = simT + (N / 2) * stagger + (reduce ? 1.2 : 2.8);
  guide = g;
  wake();
}
// Hexagon: the balls pack into a flat hex sheet that grows from the middle.
function makeHex() {
  if (!ready) return;
  drop();
  cutAll();
  flyUntil = driftFrom = driftUntil = 0;
  // Lattice cells sit two radii apart; the N nearest the centre make the sheet.
  const rot = Math.random() * (Math.PI / 3), c = Math.cos(rot), s = Math.sin(rot), cells: Vec2[] = [];
  for (let q = -7; q <= 7; q++) for (let r = -7; r <= 7; r++) {
    const u = 2 * (q + r / 2), v = r * Math.sqrt(3);
    cells.push([u * c - v * s, u * s + v * c]);
  }
  cells.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2 || Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  cells.length = N;
  let mx = 0, mz = 0, reach = 0;
  for (let i = 0; i < N; i++) { mx += X[i]; mz += Z[i]; }
  for (const [u, v] of cells) reach = Math.max(reach, Math.hypot(u, v));
  // The sheet leans toward the balls but stays clear of the walls.
  const lo = zLo + reach, hi = zHi - reach;
  const cz = lo <= hi ? clamp((mz / N) * 0.4, lo, hi) : (zLo + zHi) / 2;
  const [xa, xb] = xRange(cz);
  const cx = xa + reach <= xb - reach ? clamp((mx / N) * 0.4, xa + reach, xb - reach) : (xa + xb) / 2;
  const g: Guide = { tx: new Float64Array(N), tz: new Float64Array(N), start: new Float64Array(N), next: new Int16Array(N).fill(-1), end: 0, any: true };
  const free = new Uint8Array(N), stagger = reduce ? 0.004 : 0.022;
  // Outer cells pick first, so each takes the nearest ball still free.
  for (let k = N - 1; k >= 0; k--) {
    const x = cx + cells[k][0], z = cz + cells[k][1];
    let best = -1, bd = Infinity;
    for (let i = 0; i < N; i++) {
      const d2 = (X[i] - x) ** 2 + (Z[i] - z) ** 2;
      if (!free[i] && d2 < bd) { bd = d2; best = i; }
    }
    free[best] = 1;
    g.tx[best] = x;
    g.tz[best] = z;
    // Inner cells fill first, so the sheet grows outward.
    g.start[best] = simT + k * stagger;
  }
  g.end = simT + N * stagger + (reduce ? 1.2 : 2.8);
  guide = g;
  wake();
}
// Rolling friction: a steady drag and a viscous part.
// Reduced motion settles faster, except while a scatter is in flight.
const friction = (fly = false): Vec2 => (reduce && !fly ? [18, 3] : [10, 1.2]);
// Launch speed that rolls a ball exactly d before friction stops it.
function launch(d: number) {
  const [mu, c] = friction(true);
  let lo = 0, hi = VMAX;
  for (let k = 0; k < 30; k++) {
    const v = (lo + hi) / 2, s = (v - (mu / c) * Math.log(1 + (c * v) / mu)) / c;
    if (s < d) lo = v; else hi = v;
  }
  return lo;
}
// Scatter: bonds break and balls roll out to an even, jittered spread.
function scatter() {
  if (!ready) return;
  drop();
  guide = null;
  cutAll();
  const [xa, xb] = xRange((zLo + zHi) / 2);
  const cols = Math.max(3, Math.round(Math.sqrt((N * (xb - xa)) / (zHi - zLo)))), rows = Math.ceil(N / cols);
  const spots: Vec2[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const u = -0.9 + (1.8 * (c + 0.5 + (Math.random() - 0.5) * 0.6)) / cols;
    const v = -0.9 + (1.8 * (r + 0.5 + (Math.random() - 0.5) * 0.6)) / rows;
    spots.push(at(u, v));
  }
  const order = [...Array(N).keys()].sort(() => Math.random() - 0.5), used = new Uint8Array(spots.length);
  for (const i of order) {
    let best = 0, bd = Infinity;
    spots.forEach(([x, z], k) => { const d2 = (x - X[i]) ** 2 + (z - Z[i]) ** 2; if (!used[k] && d2 < bd) { bd = d2; best = k; } });
    used[best] = 1;
    const dx = spots[best][0] - X[i], dz = spots[best][1] - Z[i], d = Math.hypot(dx, dz) || 1, v = launch(d);
    VX[i] = (dx / d) * v;
    VZ[i] = (dz / d) * v;
  }
  // No snapping in flight; the drift gathers them afterwards.
  flyUntil = simT + 0.8;
  driftFrom = flyUntil + 0.4;
  driftUntil = reduce ? 0 : driftFrom + 12;
  wake();
}
// Reset lays out three fresh clumps, as on the first visit.
function restart() {
  if (!ready) return;
  drop();
  guide = null;
  cutAll();
  flyUntil = driftFrom = driftUntil = 0;
  shock.t = -1;
  OM.fill(0);
  P.fill(0);
  seed();
  aim = pick(...at(0, 0), Infinity);
  draw();
  wake();
}
// Arrows push the whole cluster of the aimed ball.
function nudge(dx: number, dz: number) {
  if (!ready) return;
  if (hoverPt) { aim = pick(hoverPt.x, hoverPt.z, Infinity); hoverPt = null; }
  if (aim < 0) aim = pick(...at(0, 0), Infinity);
  clusters();
  const l = label[aim], k = reduce ? 4 : 5;
  for (let j = 0; j < N; j++) {
    if (label[j] !== l || j === held) continue;
    VX[j] += dx * k;
    VZ[j] += dz * k;
    const s = Math.hypot(VX[j], VZ[j]);
    if (s > 16) { VX[j] *= 16 / s; VZ[j] *= 16 / s; }
  }
  wake();
}

/* ---------- rendering ---------- */
let THREE: ThreeModule | null = null, renderer: Three.WebGLRenderer | null = null, scene: Three.Scene | null = null, camera: Three.PerspectiveCamera | null = null;
let balls: Three.InstancedMesh<Three.SphereGeometry, Three.MeshPhysicalMaterial> | null = null;
let mark: Three.Mesh<Three.RingGeometry, Three.MeshBasicMaterial> | null = null;
let puck: Three.Mesh<Three.CylinderGeometry, Three.ShaderMaterial> | null = null;
let M: Three.TypedArray | null = null, F: FieldUniforms | null = null;
// The Settings row stores the field view in stimming.magnet.field.
let fieldOn = ui.setting('field').value;
function setField(on: boolean) {
  fieldOn = on;
  wake();
}
let ray: Three.Raycaster | null = null, plane: Three.Plane | null = null, ndc: Three.Vector2 | null = null, hitV: Three.Vector3 | null = null, tmp: Three.Vector3 | null = null;
let ready = false, seeded = false, kbd = false, aim = -1, hoverPt: TablePoint | null = null, ptrId = -1, trail: TrailPoint[] = [], gx = 0, gz = 0;
// The camera looks down at 56 degrees; margins keep spheres in frame.
const EL = (56 * Math.PI) / 180, SIDE = 1.1, NEAR = 1.3, FAR = 1.1 + 1 / Math.tan(EL);
let lowDpr = false;

// The table at a point: flux bands, field lines and contact shade.
// Lines are contours of the stream function of planar dipoles.
// The ball shader calls it too, to mirror the table.
const FIELD = /* glsl */ `
uniform vec4 uB[${NMAX}];
uniform int uN;
uniform vec4 uWand, uShock;
uniform vec4 uP[${NMAX / 4}];
uniform vec3 uInk, uWarm, uCool;
uniform float uStep, uHalf, uField;
vec3 tableShade(vec2 p) {
  float psi = 0.0, phi = 0.0, ao = 1.0, pk = 0.0;
  vec2 B = vec2(0.0);
  for (int i = 0; i < ${NMAX}; i++) {
    // Spare balls stay out of the sum.
    if (i >= uN) break;
    vec4 b = uB[i];
    vec2 r = p - b.xy;
    float d2 = dot(r, r);
    float q = 1.0 / max(d2, 0.6);
    float mr = dot(b.zw, r);
    psi += (b.z * r.y - b.w * r.x) * q;
    phi += mr * q;
    B += (2.0 * mr * q * r - b.zw) * q;
    ao *= 1.0 - 0.5 * exp(-0.9 * d2);
    // Four flash levels pack into each vec4.
    pk = max(pk, uP[i / 4][i - (i / 4) * 4] * exp(-0.06 * d2));
  }
  // The magnet adds one strong dipole and its own contact shade.
  vec2 rw = p - uWand.xy;
  float dw2 = dot(rw, rw), qw = 1.0 / max(dw2, 2.0), mw = dot(uWand.zw, rw);
  psi += (uWand.z * rw.y - uWand.w * rw.x) * qw;
  phi += mw * qw;
  B += (2.0 * mw * qw * rw - uWand.zw) * qw;
  float wk = length(uWand.zw) / ${WM.toFixed(1)};
  ao *= 1.0 - 0.6 * wk * exp(-0.5 * max(dw2 - 2.25, 0.0));
  float s = psi / uStep;
  float fw = max(fwidth(s), 1e-5);
  // Lines closer than a few pixels blend into a flat tone.
  float dense = smoothstep(0.2, 0.55, fw);
  // The blast shock is a ring band that runs out across the table.
  float sd = abs(length(p - uShock.xy) - uShock.z);
  float wave = uShock.w * (1.0 - smoothstep(0.0, 2.5, sd));
  // Lines show only where the field is strong; the shock shows weak field too.
  float lb = length(B);
  float strength = max(smoothstep(0.03, 0.3, lb), wave * smoothstep(0.001, 0.02, lb));
  // Snaps, shocks and the magnet lift the lines a little.
  // With the field off, nothing of the field shows.
  float lift = max(max(pk, wave), wk * exp(-dw2 / 90.0));
  float line = 1.0 - smoothstep(uHalf - 0.7, uHalf + 0.7, abs(fract(s) - 0.5) / fw);
  line = mix(line, 0.45, dense) * strength;
  // Alternate flux tubes take a faint tint; lines hide their edges.
  float band = mix(step(0.5, fract(s * 0.5 + 0.25)), 0.5, dense) * strength;
  // Lines run warm near north poles and cool near south poles.
  float pol = phi / (abs(phi) + 0.03);
  vec3 lc = mix(uCool, uWarm, 0.5 + 0.5 * pol);
  vec3 c = mix(uInk, lc, 0.015 * band * uField);
  c = mix(c, lc, (0.13 + 0.17 * lift) * line * uField);
  // A thin stroke marks the shock front.
  c = mix(c, lc, 0.2 * uShock.w * (1.0 - smoothstep(0.12, 0.3, sd)) * uField);
  // The far table falls away into shade.
  c *= mix(1.0, 0.7, smoothstep(30.0, 90.0, length(p)));
  return c * ao;
}
`;

// Budget caps drawing-buffer pixels, so big screens keep their frame rate.
function fitRenderer(r: Three.WebGLRenderer, el: HTMLElement, cap: number, onSize: (w: number, h: number) => void, budget = Infinity) {
  const apply = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    r.setPixelRatio(pixelRatio(w, h, { maxDpr: cap, budget, low: lowDpr }));
    r.setSize(w, h, false);
    onSize(w, h);
  };
  new ResizeObserver(apply).observe(el);
  addEventListener('perf-low', apply);
  // A new quality setting clears the slow-frame step and re-fits the renderer.
  onQuality(() => { lowDpr = false; slow = 0; apply(); });
  apply();
}
function orbit(d: number) {
  if (!camera) return;
  camera.position.set(0, 1 + d * Math.sin(EL), d * Math.cos(EL));
  camera.lookAt(0, 1, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
// Where a screen corner meets the plane through ball centres.
function corner(sx: number, sy: number): Vec2 {
  if (!camera || !tmp) return [0, 0];
  tmp.set(sx, sy, 0.5).unproject(camera).sub(camera.position);
  const t = (1 - camera.position.y) / tmp.y;
  return [camera.position.x + tmp.x * t, camera.position.z + tmp.z * t];
}
// The bar covers the stage edges, so the table stops short of them.
// It returns the bottom and top screen edges of the open table.
function pads(h: number): Vec2 {
  // The shell gives both strips, for either bar.
  const c = ui.cover();
  // Pads never take more than a third of a short stage.
  const top = Math.min(c.top, h / 3), bot = Math.max(h - c.bottom, (h * 2) / 3);
  return [-1 + (2 * (h - bot)) / h, 1 - (2 * top) / h];
}
// The last fit's pads show if a bar change needs a refit.
let lastPads: Vec2 = [-1, 1];
// The camera backs off until a full ring fits.
function fit(w: number, h: number) {
  if (!camera) return;
  camera.aspect = w / h;
  orbit(1);
  lastPads = pads(h);
  const [yb, yt] = lastPads;
  const bl = corner(-1, yb), tl = corner(-1, yt), need = 2 * RING_R + 2.4;
  orbit(Math.max((need / 2 + SIDE) / -bl[0], (need + NEAR + FAR) / (bl[1] - tl[1])));
  const c = [corner(-1, yb), corner(1, yb), corner(-1, yt), corner(1, yt)];
  const mx = (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4, mz = (c[0][1] + c[1][1] + c[2][1] + c[3][1]) / 4;
  walls.length = 0;
  const edge = (a: Vec2, b: Vec2, m: number) => {
    let nx = -(b[1] - a[1]), nz = b[0] - a[0];
    const l = Math.hypot(nx, nz);
    nx /= l; nz /= l;
    if (nx * (mx - a[0]) + nz * (mz - a[1]) < 0) { nx = -nx; nz = -nz; }
    walls.push({ nx, nz, c: nx * a[0] + nz * a[1] + m });
  };
  edge(c[0], c[2], SIDE);
  edge(c[1], c[3], SIDE);
  edge(c[2], c[3], FAR);
  edge(c[0], c[1], NEAR);
  zLo = c[2][1] + FAR;
  zHi = c[0][1] - NEAR;
}
// Colours come from the pair; the finish sets the ball metal.
function applyLook() {
  if (!F || !puck || !balls) return;
  const [n, s] = PAIRS[pairI], f = FINISHES[finishI];
  const c = (v: Lch, dl = 0, k = 1): Vec3 => {
    const [r, g, b] = oklchLinear(v[0] + dl, v[1] * k, v[2]);
    return [clamp(r), clamp(g), clamp(b)];
  };
  F.uNorth.value.set(...c(n));
  F.uSouth.value.set(...c(s));
  // The table field takes deeper, stronger pole colours.
  F.uWarm.value.set(...c(n, -0.1, 1.6));
  F.uCool.value.set(...c(s, -0.12, 1.65));
  puck.material.uniforms.uNorth.value.set(...c(n, -0.2, 2));
  puck.material.uniforms.uSouth.value.set(...c(s, -0.28, 2));
  F.uMetal.value.set(...f.metal);
  F.uTint.value = f.tint;
  balls.material.roughness = f.rough;
  balls.material.clearcoat = f.coat;
  wake();
}
// Shuffle picks a different pair.
function nextPair() {
  pairI = (pairI + 1 + Math.floor(Math.random() * (PAIRS.length - 1))) % PAIRS.length;
  applyLook();
}
// A size change deals the balls again and keeps the colours.
function setSize(v: string) {
  sizeI = indexOf(SIZES, v);
  sizeVars(sizeI);
  if (!ready || !balls || !F) return;
  drop();
  guide = null;
  cutAll();
  broke.fill(-9);
  onWand.fill(0);
  P.fill(0);
  OM.fill(0);
  VX.fill(0);
  VZ.fill(0);
  tapI = -1;
  balls.count = N;
  F.uN.value = N;
  const w = panel.clientWidth, h = panel.clientHeight;
  if (w && h) fit(w, h);
  // Every ball gets a free spot on the new table before the shuffle.
  let n = 0;
  for (let k = 0; n < N && k < 4000; k++) {
    const [x, z] = at(Math.random() * 2 - 1, Math.random() * 2 - 1);
    if (free(x, z, n)) { X[n] = x; Z[n] = z; n++; }
  }
  for (; n < N; n++) [X[n], Z[n]] = at(Math.random() * 2 - 1, Math.random() * 2 - 1);
  aim = pick(...at(0, 0), Infinity);
  scatter();
}
function draw() {
  if (!F || !M || !balls || !puck || !mark || !renderer || !scene || !camera) return;
  const B4 = F.uB.value;
  for (let i = 0; i < N; i++) {
    // Each ball turns about the vertical, so its local +x is its north.
    const o = i * 16, c = Math.cos(TH[i]), s = Math.sin(TH[i]);
    M[o] = c; M[o + 2] = s; M[o + 8] = -s; M[o + 10] = c;
    M[o + 12] = X[i]; M[o + 14] = Z[i];
    B4[i].set(X[i], Z[i], c, s);
  }
  balls.instanceMatrix.needsUpdate = true;
  const ms = wand.s;
  F.uWand.value.set(wand.x, wand.z, Math.cos(wand.a) * WM * ms, Math.sin(wand.a) * WM * ms);
  // The shock front runs out fast and thins as it goes.
  const st = shock.t / SHOCK_T;
  F.uShock.value.set(shock.x, shock.z, 3 + 46 * st, shock.t < 0 ? 0 : (1 - st) ** 1.5);
  puck.visible = ms > 0.01;
  if (puck.visible) {
    // The puck rises out of the table; its local +x is north.
    puck.position.set(wand.x, 1.4 * ms, wand.z);
    puck.scale.setScalar(ms);
    puck.rotation.y = -wand.a;
  }
  mark.visible = kbd && aim >= 0;
  if (mark.visible) mark.position.set(X[aim], 0.012, Z[aim]);
  renderer.render(scene, camera);
}

/* ---------- one loop, only while something moves ---------- */
let raf = 0, last = 0, acc = 0, quiet = 0, onScreen = true, slow = 0;
function wake() {
  quiet = 0;
  if (!raf && ready && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function frame(ms: number) {
  raf = 0;
  if (!F) return;
  const raw = Math.max(0, (ms - last) / 1000), dt = Math.min(raw, 1 / 30);
  last = ms;
  // Sustained slow frames drop the pixel ratio to 1.
  if (!lowDpr) {
    slow = raw > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 20) { lowDpr = true; dispatchEvent(new Event('perf-low')); }
  }
  acc += dt;
  const n = Math.min(8, Math.floor(acc / H));
  acc = n === 8 ? 0 : acc - n * H;
  if (held >= 0) { fromX = X[held]; fromZ = Z[held]; }
  if (wand.on) { wand.fx = wand.x; wand.fz = wand.z; }
  if (simT < driftUntil) clusters();
  loud = true;
  for (let k = 0; k < n; k++) substep(k, n);
  if (guide && simT > guide.end) guide = null;
  // The puck rises fast and sinks faster.
  const ws = wand.on ? 1 : 0;
  if (wand.s !== ws) wand.s = reduce ? ws : ws ? Math.min(1, wand.s + dt / 0.18) : Math.max(0, wand.s - dt / 0.12);
  // North swings round to lead the sweep.
  let da = wand.ta - wand.a;
  da -= TAU * Math.round(da / TAU);
  wand.a += da * (reduce ? 1 : 1 - Math.exp(-7 * dt));
  // The field fades in and out over a third of a second.
  const ft = fieldOn ? 1 : 0, fv = F.uField.value;
  if (fv !== ft) F.uField.value = reduce ? ft : ft ? Math.min(1, fv + dt / 0.35) : Math.max(0, fv - dt / 0.35);
  // Snap flashes fade in a fifth of a second.
  const fade = Math.exp(-dt / 0.2);
  let lit = 0;
  for (let i = 0; i < N; i++) {
    P[i] = P[i] > 0.01 ? P[i] * fade : 0;
    lit += P[i];
  }
  if (shock.t >= 0) {
    shock.t += dt;
    if (shock.t > SHOCK_T || reduce) shock.t = -1;
  }
  const turn = orient(dt);
  draw();
  let stuck = 0;
  for (let i = 0; i < N; i++) stuck += onWand[i];
  drone(wand.s, stuck);
  let e = 0, top = 0;
  for (let i = 0; i < N; i++) {
    const s = Math.hypot(VX[i], VZ[i]);
    if (s > top) top = s;
    if (i !== held && s > 5) e += s - 5;
  }
  rumble(e / 160);
  const moving = held >= 0 || wand.on || guide || simT < flyUntil || simT < driftFrom || top > 0.03
    || wand.s !== ws || F.uField.value !== ft || Math.abs(da) > 1e-3 || lit > 0 || shock.t >= 0;
  if (moving) lastMove = simT;
  // Dipoles keep turning a moment after the balls stop.
  const busy = moving || (turn > 1e-3 && simT - lastMove < 2.5);
  quiet = busy ? 0 : quiet + 1;
  if (quiet < 12) {
    if (onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  } else {
    VX.fill(0);
    VZ.fill(0);
    // A drift that has come to rest is over.
    if (simT >= driftFrom) driftUntil = 0;
    rumble(0);
    rest();
  }
}

/* ---------- input ---------- */
function toTable(e: PointerEvent): TablePoint | null {
  if (!ndc || !ray || !camera || !plane || !hitV) return null;
  const r = panel.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(plane, hitV) ? { x: hitV.x, z: hitV.z } : null;
}
// Pressing the empty table raises the magnet under the pointer.
function raise(p: TablePoint, e: PointerEvent) {
  guide = null;
  [wand.x, wand.z] = inside(p.x, p.z);
  wand.fx = wand.tx = wand.lx = wand.x;
  wand.fz = wand.tz = wand.lz = wand.z;
  if (wand.s < 0.01) wand.a = wand.ta = -Math.PI / 2;
  wand.on = true;
  ptrId = e.pointerId;
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  panel.classList.add('held');
  tick(0.8, 0.42);
  wake();
}
function lower(e?: PointerEvent) {
  // A short, still press counts as a tap toward a blast.
  const still = Math.hypot(wand.x - blankX, wand.z - blankZ) < 0.6;
  blankT = e && still && e.timeStamp - downT < 250 ? e.timeStamp : -1e9;
  wand.on = false;
  onWand.fill(0);
  ptrId = -1;
  panel.classList.remove('held');
  wake();
}
panel.addEventListener('pointerdown', e => {
  if (!ready || held >= 0 || wand.on || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const p = toTable(e);
  if (!p) return;
  const i = pick(p.x, p.z, e.pointerType === 'mouse' ? 1.5 : 2.6);
  if (i < 0) {
    if (e.timeStamp - blankT < 350 && Math.hypot(p.x - blankX, p.z - blankZ) < 3) {
      blankT = -1e9;
      return blast(p);
    }
    downT = e.timeStamp;
    raise(p, e);
    [blankX, blankZ] = [wand.x, wand.z];
    return;
  }
  if (i === tapI && e.timeStamp - tapT < 350) {
    tapI = -1;
    return flip(i);
  }
  downT = e.timeStamp;
  guide = null;
  held = aim = i;
  W[i] = 0;
  ptrId = e.pointerId;
  gx = X[i] - p.x;
  gz = Z[i] - p.z;
  hx = X[i];
  hz = Z[i];
  trail = [[e.timeStamp, hx, hz]];
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  panel.classList.add('held');
  wake();
});
panel.addEventListener('pointermove', e => {
  if (!ready) return;
  const p = toTable(e);
  if (!p) return;
  if (wand.on && e.pointerId === ptrId) {
    [wand.tx, wand.tz] = inside(p.x, p.z);
    const dx = wand.tx - wand.lx, dz = wand.tz - wand.lz;
    if (dx * dx + dz * dz > 0.25) {
      wand.ta = Math.atan2(dz, dx);
      wand.lx = wand.tx;
      wand.lz = wand.tz;
    }
    wake();
    return;
  }
  if (held >= 0 && e.pointerId === ptrId) {
    [hx, hz] = inside(p.x + gx, p.z + gz);
    trail.push([e.timeStamp, hx, hz]);
    if (trail.length > 10) trail.shift();
    wake();
    return;
  }
  if (e.pointerType === 'touch') return;
  hoverPt = p;
  panel.classList.toggle('grab', pick(p.x, p.z, 1.5) >= 0);
});
// Release keeps the pointer's last 90 ms of speed: a flick throws.
function letGo(e: PointerEvent, fling: boolean) {
  if (e.pointerId !== ptrId) return;
  if (wand.on) return lower(e);
  if (held < 0) return;
  const i = held;
  drop();
  const end = trail[trail.length - 1];
  // A short, still press counts as a tap toward a flip.
  const still = end && Math.hypot(end[1] - trail[0][1], end[2] - trail[0][2]) < 0.6;
  if (still && e.timeStamp - downT < 300) { tapI = i; tapT = e.timeStamp; }
  else tapI = -1;
  if (fling && end && e.timeStamp - end[0] < 80) {
    const first = trail.find(s => end[0] - s[0] <= 90) || end, dt = (end[0] - first[0]) / 1000;
    if (dt > 0.008) {
      let vx = (end[1] - first[1]) / dt, vz = (end[2] - first[2]) / dt;
      const s = Math.hypot(vx, vz);
      if (s > 60) { vx *= 60 / s; vz *= 60 / s; }
      VX[i] = vx;
      VZ[i] = vz;
    }
  }
  wake();
}
panel.addEventListener('pointerup', e => letGo(e, true));
panel.addEventListener('pointercancel', e => letGo(e, false));
panel.addEventListener('lostpointercapture', e => letGo(e, true));
panel.addEventListener('pointerleave', e => {
  if (e.pointerType === 'touch') return;
  hoverPt = null;
  panel.classList.remove('grab');
});
// The aim ring shows only for keyboard focus.
panel.addEventListener('focus', () => { kbd = panel.matches(':focus-visible'); if (ready) draw(); });
panel.addEventListener('blur', () => { kbd = false; if (ready) draw(); });
const ARROWS: Record<string, Vec2> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
// The shell binds R, H and S; F and the arrows stay here.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if ((e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable]')) return;
  const k = e.key;
  if (k === 'f' || k === 'F') {
    if (e.repeat) return;
    ui.setting('field').set(!fieldOn);
    setField(!fieldOn);
  } else if (ARROWS[k]) {
    // Arrows nudge only from the table or the bare page, so controls keep theirs.
    const at = document.activeElement;
    if (at !== panel && at !== document.body && at) return;
    e.preventDefault();
    if (at === panel) kbd = panel.matches(':focus-visible');
    nudge(...ARROWS[k]);
  }
});
sound.onChange(on => {
  if (on) audio();
  else if (ac) ac.suspend()?.catch(() => {});
});
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }).observe(panel);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

/* ---------- start: WebGL setup in idle slices ---------- */
function failed() {
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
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
  r.setClearColor(0x15161c);
  const canvas = r.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  const sc = new three.Scene();
  const cam = new three.PerspectiveCamera(30, 16 / 9, 1, 600);
  scene = sc;
  camera = cam;
  ray = new three.Raycaster();
  plane = new three.Plane(new three.Vector3(0, 1, 0), -1);
  ndc = new three.Vector2();
  hitV = new three.Vector3();
  tmp = new three.Vector3();
  await idle();

  // A grey studio: mid walls, bright panels, a black floor.
  // The ball shader draws the table into each lower half itself.
  const room = new RoomEnvironment();
  room.traverse(o => {
    if (!isRoomMesh(o) || !isStandardMat(o.material)) return;
    o.material.color.setScalar(0.3);
    // The clutter boxes would break up the highlights.
    if (o.material.side !== three.BackSide) o.visible = false;
  });
  const floor = new three.Mesh(new three.CircleGeometry(80, 48), new three.MeshBasicMaterial({ color: 0x000000 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.6;
  room.add(floor);
  // A long strip overhead draws one streak across every ball.
  const strip = new three.Mesh(new three.BoxGeometry(26, 0.35, 0.35), new three.MeshBasicMaterial());
  strip.material.color.setScalar(6);
  strip.position.set(0, 22, -5);
  room.add(strip);
  const pm = new three.PMREMGenerator(r);
  sc.environment = pm.fromScene(room, 0.03).texture;
  room.dispose();
  pm.dispose();

  // Colours are OKLCH, passed to the shaders as linear sRGB.
  const lin = (L: number, C: number, h: number) => {
    const [lr, lg, lb] = oklchLinear(L, C, h);
    return new three.Vector3(clamp(lr), clamp(lg), clamp(lb));
  };
  const f: FieldUniforms = {
    uB: { value: Array.from({ length: NMAX }, () => new three.Vector4()) },
    uN: { value: N },
    uMetal: { value: new three.Vector3(1, 1, 1) },
    uTint: { value: 1 },
    uInk: { value: lin(0.185, 0.014, 268) },
    uWarm: { value: lin(0.76, 0.16, 45) },
    uCool: { value: lin(0.72, 0.15, 262) },
    uNorth: { value: lin(0.86, 0.1, 55) },
    uSouth: { value: lin(0.84, 0.09, 258) },
    uStep: { value: 0.14 },
    uHalf: { value: 1 },
    uWand: { value: new three.Vector4() },
    uShock: { value: new three.Vector4() },
    uP: { value: P },
    uField: { value: fieldOn ? 1 : 0 },
  };
  F = f;
  // The table is unlit: its colour is the field itself.
  const table = new three.Mesh(
    new three.PlaneGeometry(900, 900),
    new three.ShaderMaterial({
      uniforms: f,
      vertexShader: /* glsl */ `
varying vec2 vXZ;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vXZ = wp.xz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,
      fragmentShader: /* glsl */ `
${FIELD}
varying vec2 vXZ;
void main() {
  gl_FragColor = vec4(tableShade(vXZ), 1.0);
  #include <colorspace_fragment>
  // A little noise hides banding in the dark tones.
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
}`,
    }),
  );
  table.rotation.x = -Math.PI / 2;
  sc.add(table);
  // A soft lamp pools light mid-table and sparks each ball.
  const lamp = new three.SpotLight(0xffffff, 3, 0, 0.5, 1, 0);
  lamp.position.set(-8, 120, -14);
  lamp.target.position.set(0, 0, 2);
  sc.add(lamp, lamp.target);

  // Anodised metal: a warm north half, a cool south half, a cut equator.
  const small = Math.min(innerWidth, innerHeight) < 700;
  const ballMat = new three.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 1, roughness: 0.13, clearcoat: 0.35, clearcoatRoughness: 0.06,
  });
  ballMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, f);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;')
      .replace('#include <project_vertex>', `#include <project_vertex>
vec4 wPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
wPos = instanceMatrix * wPos;
#endif
vWPos = (modelMatrix * wPos).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vLocal;
varying vec3 vWPos;
uniform vec3 uNorth, uSouth, uMetal;
uniform float uTint;
${FIELD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float poleSide = vLocal.x, poleW = max(fwidth(poleSide), 1e-4);
vec3 pole = mix(uSouth, uNorth, smoothstep(-poleW, poleW, poleSide));
diffuseColor.rgb = mix(uMetal, pole, uTint);
// A dark groove cuts the ball at its equator.
float groove = 1.0 - smoothstep(0.045, 0.045 + 1.5 * poleW, abs(poleSide));
diffuseColor.rgb *= 1.0 - 0.92 * groove;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.55, groove);')
      .replace('#include <opaque_fragment>', `{
  // Below the horizon each ball mirrors the drawn table, lines and all.
  vec3 wN = inverseTransformDirection(normal, viewMatrix);
  vec3 Rw = reflect(normalize(vWPos - cameraPosition), wN);
  vec2 hit = vWPos.xz + Rw.xz * (-vWPos.y / min(Rw.y, -1e-3));
  outgoingLight += tableShade(hit) * material.specularColor * smoothstep(0.0, -0.1, Rw.y);
}
#include <opaque_fragment>`);
  };
  ballMat.customProgramCacheKey = () => 'magnet-ball';
  const bm = new three.InstancedMesh(new three.SphereGeometry(1, small ? 40 : 64, small ? 28 : 44), ballMat, NMAX);
  balls = bm;
  bm.count = N;
  bm.instanceMatrix.setUsage(three.DynamicDrawUsage);
  bm.frustumCulled = false;
  const matArr = bm.instanceMatrix.array;
  M = matArr;
  for (let i = 0; i < NMAX; i++) matArr.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1], i * 16);
  sc.add(bm);
  // The magnet is a flat-shaded hex puck, split north and south.
  puck = new three.Mesh(
    new three.CylinderGeometry(1.5, 1.5, 2.8, 6),
    new three.ShaderMaterial({
      // The puck takes deeper pole colours than the bright balls.
      uniforms: { uNorth: { value: lin(0.66, 0.2, 38) }, uSouth: { value: lin(0.56, 0.18, 262) } },
      vertexShader: /* glsl */ `
varying vec3 vL;
varying vec3 vW;
void main() {
  vL = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,
      fragmentShader: /* glsl */ `
uniform vec3 uNorth, uSouth;
varying vec3 vL;
varying vec3 vW;
void main() {
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  float w = fwidth(vL.x);
  vec3 c = mix(uSouth, uNorth, smoothstep(-w, w, vL.x));
  // A black cut splits the poles, as on the balls.
  c *= 1.0 - 0.92 * (1.0 - smoothstep(0.07, 0.07 + 1.5 * w, abs(vL.x)));
  // The top is lit flat; each side face takes its own step of shade.
  c *= abs(n.y) > 0.5 ? 0.95 : 0.42 + 0.22 * abs(n.x);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
    }),
  );
  puck.visible = false;
  sc.add(puck);
  applyLook();
  // The keyboard aim ring keeps the dark-theme focus colour on the table.
  mark = new three.Mesh(new three.RingGeometry(1.36, 1.5, 48), new three.MeshBasicMaterial({ color: 0x40e2f3, toneMapped: false }));
  mark.rotation.x = -Math.PI / 2;
  mark.visible = false;
  sc.add(mark);

  panel.prepend(canvas);
  fitRenderer(r, panel, 2, (w, h) => {
    // Field lines keep one width in CSS pixels.
    f.uHalf.value = 0.8 * r.getPixelRatio();
    fit(w, h);
    if (ready) { draw(); wake(); }
  }, 2e6);
  // A bar that arrives, wraps or moves re-fits the table.
  ui.onCover(() => {
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    // A plain resize already has its fit from the renderer.
    const [yb, yt] = pads(h);
    if (yb === lastPads[0] && yt === lastPads[1]) return;
    fit(w, h);
    if (ready) { draw(); wake(); }
    // Before the first frame, the clumps go to the new table.
    else if (seeded) { cutAll(); seed(); aim = pick(...at(0, 0), Infinity); }
  });
  // A panel with no size yet still gets walls.
  if (!walls.length) fit(16, 9);
  await idle();
  seed();
  seeded = true;
  aim = pick(...at(0, 0), Infinity);
  // Async compile keeps the physical-material build off the main thread.
  await r.compileAsync(sc, cam);
  ready = true;
  draw();
  requestAnimationFrame(() => canvas.classList.add('on'));
  stage('first-frame');
}
start().catch(err => { console.error(err); failed(); });
// The intro holds until the page, its font and the first frame are in.
playIntro({ ready: pageReady() });
