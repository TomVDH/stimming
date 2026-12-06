import { initPage, sound, onQuality, pixelRatio } from '../../shared/stim.js';
import type * as Three from 'three';

type Vec2 = [number, number];
type Vec3 = [number, number, number];
type Quat = [number, number, number, number];
type QuaternionPair = [Quat, Quat];
type Snap = { l0: Quat; r0: Quat; l1: Quat; r1: Quat; s: number; v: number; rang: boolean; soft: boolean };
type Evert = { t: number; dur: number; done: number; sign: number };
type Trail = [number, number, number, number, number];
type Uniform<T> = { value: T };
type WireUniforms = { uKey: Uniform<Three.Vector3>; uDim: Uniform<number>; [key: string]: Uniform<Three.Color | Three.Vector3 | number> };
type PaneUniforms = Record<string, Uniform<Three.Color | Three.Vector3 | number>>;
type SliceUniforms = Record<string, Uniform<Three.Color | Three.Vector3 | number>>;

// The shell builds the bar from this spec; Settings holds Quality.
const ui = initPage({ id: 'tesseract', bar: {
  choice: {
    label: 'Shape', value: '0',
    options: [{ value: '0', label: 'Hypercube' }, { value: '1', label: '24-cell' }, { value: '2', label: '16-cell' }],
    onPick: v => setShape(Number(v)),
  },
  actions: [{ verb: 'evert', label: 'Invert', onPress: () => insideOut() }, { verb: 'slice', label: 'Slice', onPress: () => { if (ready) setSlice(!slicing); } }],
  quality: true,
  help: [['drag', 'Turn'], ['shift + drag', 'Turn in the fourth dimension'], ['two-finger drag', 'Turn in the fourth dimension'],
    ['double-click', 'Square up'], ['drag the rail', 'Set the slice depth'], ['I', 'Turn it inside out'], ['S', 'Slice']],
} });
const stage = document.getElementById('stage')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; wake(); });
const D2R = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const ease5 = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
const idle = () => new Promise<void>(r => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 800 }) : setTimeout(r, 50)));

/* ---------- colour: OKLCH in, linear and gamma sRGB out ---------- */
function lin(L: number, C: number, h: number): Vec3 {
  const a = C * Math.cos(h * D2R), b = C * Math.sin(h * D2R);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
// Chroma shrinks until the colour fits sRGB.
function linRGB([L, C, h]: Vec3) {
  let c = lin(L, C, h);
  for (let i = 0; i < 24 && (Math.min(...c) < -1e-4 || Math.max(...c) > 1.0001); i++) c = lin(L, (C *= 0.9), h);
  return c.map(x => clamp(x));
}
const gam = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
const srgb = (lch: Vec3): Vec3 => {
  const rgb = linRGB(lch);
  return [gam(rgb[0]), gam(rgb[1]), gam(rgb[2])];
};

/* ---------- sound: synthesised, started by the first gesture ---------- */
// Turning makes no sound; only arrivals ring.
const LEAD = 0.004;
let ac: AudioContext | null = null, out: GainNode | null = null, askedAt = -1e9, chimeAt = -1e9, loudAt = -1e9;

function audio() {
  if (!ac) {
    const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (err) { return; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.12;
    out = ac.createGain();
    out.gain.value = 0.55;
    out.connect(comp);
    comp.connect(ac.destination);
  }
  if (ac.state !== 'running') { askedAt = performance.now(); ac.resume()?.catch(() => {}); }
}
// A context still waking queues sounds for a moment.
function live() {
  if (!sound.on || !ac || ac.state === 'closed') return null;
  return ac.state === 'running' || performance.now() - askedAt < 250 ? ac : null;
}
const GESTURE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', ' ', 'Enter', 'i', 'I', 's', 'S']);
function unlock(e: Event) {
  if (!sound.on || (e instanceof KeyboardEvent && !GESTURE_KEYS.has(e.key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!ac && e instanceof PointerEvent && e.type === 'pointerdown' && e.pointerType !== 'mouse') return;
  audio();
}
// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

// A small glass bell: a pure tone with three bright partials.
function bell(f: number, g: number, at = 0) {
  const a = live();
  if (!a || !out) return;
  const t = a.currentTime + LEAD + at;
  for (const [m, k, d] of [[1, 1, 1.5], [2.76, 0.35, 0.8], [5.4, 0.16, 0.4], [8.93, 0.07, 0.22]]) {
    const o = a.createOscillator(), og = a.createGain();
    o.frequency.value = f * m;
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(g * k, t + 0.004);
    og.gain.setTargetAtTime(0, t + 0.004, d / 4);
    o.connect(og).connect(out);
    o.start(t);
    o.stop(t + d * 1.6);
    o.onended = () => og.disconnect();
  }
  loudAt = performance.now();
}
// Settling square rings once, at most twice a second.
function chime() {
  const now = performance.now();
  if (now - chimeAt < 500) return;
  chimeAt = now;
  bell(659.3, 0.085);
}
// Coming out inside out lands on a low open fifth.
function landed() {
  chimeAt = performance.now();
  bell(392, 0.08);
  bell(587.3, 0.06, 0.09);
}
// A short struck tone; tau sets how fast it dies.
function ping(a: AudioContext, f: number, g: number, tau: number, type: OscillatorType = 'triangle', at = 0) {
  if (!out) return;
  const t = a.currentTime + LEAD + at, o = a.createOscillator(), og = a.createGain();
  o.type = type;
  o.frequency.value = f;
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(g, t + 0.002);
  og.gain.setTargetAtTime(0, t + 0.002, tau);
  o.connect(og).connect(out);
  o.start(t);
  o.stop(t + tau * 8);
  o.onended = () => og.disconnect();
  loudAt = performance.now();
}
// Notes climb a pentatonic scale from G4.
const PENTA = [0, 2, 4, 7, 9];
const note = (n: number) => 392 * 2 ** ((PENTA[n % 5] + 12 * Math.floor(n / 5)) / 12);
// The slice needle ticks as it passes a vertex level.
let tickAt = -1e9;
function tick(n: number) {
  const a = live(), now = performance.now();
  if (!a || now - tickAt < 40) return;
  tickAt = now;
  ping(a, note(n), 0.05, 0.03);
}
// A vertex that passes through w = 0 plucks its own note.
// Fast turns rattle like a freewheel; the limit keeps it sparse.
let passAt = -1e9;
function pass(k: number, speed: number) {
  const a = live(), now = performance.now();
  if (!a || now - passAt < 55) return;
  passAt = now;
  ping(a, note(5 + ((k * 7) % 10)), 0.022 + 0.018 * clamp(speed / 4), 0.045);
}
// A detent lands with a dry click and a low knock.
function clack() {
  const a = live();
  if (!a) return;
  chimeAt = performance.now();
  ping(a, 2100, 0.018, 0.004, 'square');
  ping(a, 150, 0.09, 0.025, 'sine');
}
// A quiet toy lets the context sleep until the next gesture.
function nap() {
  if (!ac || ac.state !== 'running' || ptrs.size) return;
  const now = performance.now();
  if (now - loudAt > 2200 && now - lastIn > 2200) ac.suspend()?.catch(() => {});
}

/* ---------- shapes: one set of 24 points makes all three ---------- */
// Corners sit at (±½, ±½, ±½, ±½), so the circumradius is 1.
// Apexes sit on the axes; they are the 24-cell's other eight vertices.
// The 16-cell keeps only the apexes.
// Cell index: axis * 2, plus 1 on the negative side.
const cellOf = (a: number, bit: number) => a * 2 + (bit ? 0 : 1);
const NV = 24, BASE = new Float64Array(NV * 4);
for (let i = 0; i < 16; i++) for (let a = 0; a < 4; a++) BASE[i * 4 + a] = (i >> a) & 1 ? 0.5 : -0.5;
// Edges: 32 of the tesseract, 64 to the apexes, 24 between apexes.
const EDGES: number[] = [];
for (let i = 0; i < 16; i++) for (let a = 0; a < 4; a++) { const j = i ^ (1 << a); if (i < j) EDGES.push(i, j); }
for (let k = 0; k < 8; k++) for (let i = 0; i < 16; i++) if (cellOf(k >> 1, (i >> (k >> 1)) & 1) === k) EDGES.push(i, 16 + k);
for (let k = 0; k < 8; k++) for (let l = k + 1; l < 8; l++) if (k >> 1 !== l >> 1) EDGES.push(16 + k, 16 + l);
const NE = EDGES.length / 2;
// Squares: four corners in turn, then the two cells they bound.
const SQ = [];
for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
  const [c, d] = [0, 1, 2, 3].filter(x => x !== a && x !== b);
  for (let m = 0; m < 4; m++) {
    const bc = m & 1, bd = m >> 1, o = (bc << c) | (bd << d);
    SQ.push([o, o | (1 << a), o | (1 << a) | (1 << b), o | (1 << b), cellOf(c, bc), cellOf(d, bd)]);
  }
}
// Triangles of the 24-cell: a tesseract edge and one apex.
const TR = [];
for (let e = 0; e < 32; e++) {
  const i = EDGES[e * 2], j = EDGES[e * 2 + 1], a = Math.log2(i ^ j);
  for (let b = 0; b < 4; b++) if (b !== a) TR.push([i, j, 16 + cellOf(b, (i >> b) & 1)]);
}
// Triangles of the 16-cell: three apexes on three different axes.
const T16 = [];
for (let skip = 0; skip < 4; skip++) {
  const axes = [0, 1, 2, 3].filter(a => a !== skip);
  for (let m = 0; m < 8; m++) T16.push(axes.map((a, q) => 16 + a * 2 + ((m >> q) & 1)));
}
// Solid pieces for the slice, as flat lists of edge pairs.
// Up to the 24-cell: a pyramid on each square of each cube.
const PYR: number[][] = [];
for (const [a, b, c, d, c1, c2] of SQ) {
  for (const k of [c1, c2]) PYR.push([a, b, b, c, c, d, d, a, a, 16 + k, b, 16 + k, c, 16 + k, d, 16 + k]);
}
// From the 24-cell on: four tetrahedra under each corner.
const TET: number[][] = [];
for (let i = 0; i < 16; i++) for (let skip = 0; skip < 4; skip++) {
  const v = [i];
  for (let b = 0; b < 4; b++) if (b !== skip) v.push(16 + cellOf(b, (i >> b) & 1));
  TET.push([v[0], v[1], v[0], v[2], v[0], v[3], v[1], v[2], v[1], v[3], v[2], v[3]]);
}

/* ---------- 4D turning: a rotation is a pair of unit quaternions ---------- */
// A point v turns to L·v·R; quaternions are [x, y, z, w].
const QL: Quat = [0, 0, 0, 1], QR: Quat = [0, 0, 0, 1];
const copy4 = (q: Quat): Quat => [q[0], q[1], q[2], q[3]];
function qmul(a: Quat, b: Quat, o: Quat) {
  const ax = a[0], ay = a[1], az = a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3];
  o[0] = aw * bx + ax * bw + ay * bz - az * by;
  o[1] = aw * by - ax * bz + ay * bw + az * bx;
  o[2] = aw * bz + ax * by - ay * bx + az * bw;
  o[3] = aw * bw - ax * bx - ay * by - az * bz;
  return o;
}
const dot4 = (a: Quat, b: Quat) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
function norm4(q: Quat) { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; for (let i = 0; i < 4; i++) q[i] /= l; }
const tqa: Quat = [0, 0, 0, 1], tqb: Quat = [0, 0, 0, 1];
// Planes are XY, XZ, YZ, XW, YW, ZW.
// The first axis turns toward the second.
function turn(p: number, th: number, L = QL, R = QR) {
  const s = Math.sin(th / 2), c = Math.cos(th / 2);
  tqa[0] = tqa[1] = tqa[2] = tqb[0] = tqb[1] = tqb[2] = 0;
  tqa[3] = tqb[3] = c;
  if (p === 0) { tqa[2] = s; tqb[2] = -s; }
  else if (p === 1) { tqa[1] = -s; tqb[1] = s; }
  else if (p === 2) { tqa[0] = s; tqb[0] = -s; }
  else tqa[p - 3] = tqb[p - 3] = -s;
  qmul(tqa, L, L);
  qmul(R, tqb, R);
}
const M = new Float64Array(16), EB: Quat[] = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]], tq: Quat = [0, 0, 0, 0];
// Columns are the turned basis vectors.
function matrix(L = QL, R = QR, out = M) {
  for (let j = 0; j < 4; j++) {
    qmul(L, EB[j], tq);
    qmul(tq, R, tq);
    for (let r = 0; r < 4; r++) out[j * 4 + r] = tq[r];
  }
  return out;
}
// The 192 turns that map the tesseract onto itself.
// The 24-cell and the 16-cell share every one of them.
const SYM = (() => {
  const seen = new Set<string>(), list: QuaternionPair[] = [], m = new Float64Array(16);
  const key = (L: Quat, R: Quat) => Array.from(matrix(L, R, m), v => Math.round(v)).join();
  const queue: QuaternionPair[] = [[[0, 0, 0, 1], [0, 0, 0, 1]]];
  seen.add(key(...queue[0]));
  while (queue.length) {
    const pair = queue.shift();
    if (!pair) break;
    const [L, R] = pair;
    list.push([L, R]);
    for (let p = 0; p < 6; p++) {
      const L2 = copy4(L), R2 = copy4(R);
      turn(p, Math.PI / 2, L2, R2);
      const k = key(L2, R2);
      if (!seen.has(k)) { seen.add(k); queue.push([L2, R2]); }
    }
  }
  return list;
})();
// Square poses: the hypercube cell-first, the others turned 45° through W.
function pose(w45: boolean): QuaternionPair {
  const L: Quat = [0, 0, 0, 1], R: Quat = [0, 0, 0, 1];
  if (w45) turn(3, Math.PI / 4, L, R);
  turn(1, 0.62, L, R);
  turn(2, 0.4, L, R);
  return [L, R];
}
const HOME = [pose(false), pose(true), pose(true)];
function slerp(a: Quat, b: Quat, t: number, o: Quat) {
  const d = clamp(dot4(a, b), -1, 1), th = Math.acos(d);
  let wa = 1 - t, wb = t;
  if (th > 1e-5) { const s = Math.sin(th); wa = Math.sin((1 - t) * th) / s; wb = Math.sin(t * th) / s; }
  for (let i = 0; i < 4; i++) o[i] = a[i] * wa + b[i] * wb;
  norm4(o);
}

/* ---------- motion state ---------- */
// Angular speeds in rad/s, by plane.
const om = new Float64Array(6);
// Idle drift: an isoclinic double turn, equal in XZ and YW.
// The shape yaws and rolls through W at one rate, a steady self-everting loop.
const IDLE = [0, 0.1, 0, 0, 0.1, 0], IDLE_WAIT = 4000;
// A flick that slows near a square pose falls into it.
// The score is about cos² of half the turn left; 0.97 is about 20°.
const DETENT_SPEED = 0.35, DETENT_SCORE = 0.97;
// An idle slice sweeps the full depth in W once every eight seconds.
const SWEEP = (2 * Math.PI) / 8;
// Depth runs from far (0) to near (1) in W; the ends stay clear of the tips.
const DEP_LO = 0.02, DEP_HI = 0.98, DEP_AMP = (DEP_HI - DEP_LO) / 2;
const ptrs = new Map<number, Vec2>();
let shape = 0, mu = 0, snap: Snap | null = null, evert: Evert | null = null, flip = 1, idleAmt = 0, lastIn = -1e9, dirty = true;
let slicing = false, cut = 0, phase = 0, dep = 0.5, depGoal = 0.5, railHeld = false, sweepAmt = 0, armed = false;
let tapT = -1e9, tapX = 0, tapY = 0, downT = 0, downX = 0, downY = 0, moved = false;
let cx = 0, cy = 0, trail: Trail[] = [];
Object.assign(QL, HOME[0][0]);
Object.assign(QR, HOME[0][1]);
const touch = () => { lastIn = performance.now(); };

// The nearest square pose goes to NL and NR; the return is its score.
const NL: Quat = [0, 0, 0, 1], NR: Quat = [0, 0, 0, 1], tL: Quat = [0, 0, 0, 0], tR: Quat = [0, 0, 0, 0];
function nearest() {
  const H = HOME[shape];
  let best = -Infinity;
  for (const [gL, gR] of SYM) {
    qmul(H[0], gL, tL);
    qmul(gR, H[1], tR);
    const sc = dot4(QL, tL) * dot4(QR, tR);
    if (sc > best) { best = sc; for (let i = 0; i < 4; i++) { NL[i] = tL[i]; NR[i] = tR[i]; } }
  }
  // Both halves flip together, so the turn stays the same.
  if (dot4(QL, NL) < 0) for (let i = 0; i < 4; i++) { NL[i] = -NL[i]; NR[i] = -NR[i]; }
  return best;
}
// A spring carries the shape into the pose in NL and NR.
// A detent springs softer and starts with the spin's own speed.
function snapTo(soft = false, v = 0) {
  snap = { l0: copy4(QL), r0: copy4(QR), l1: copy4(NL), r1: copy4(NR), s: 0, v, rang: false, soft };
  evert = null;
  armed = false;
  om.fill(0);
}
// Double-click snaps to the nearest square pose with a spring.
function snapHome() {
  if (!ready) return;
  nearest();
  snapTo();
  idleAmt = 0;
  touch();
  wake();
}
// Inside out: half a turn through X and W.
// The far cell swaps places with the near cell.
// Each press turns the other way.
function insideOut() {
  if (!ready) return;
  snap = null;
  om.fill(0);
  idleAmt = 0;
  flip = -flip;
  evert = { t: 0, dur: reduce ? 0.6 : 2.8, done: 0, sign: flip };
  touch();
  wake();
}
function setShape(s: number) {
  shape = s;
  touch();
  wake();
}
function setSlice(on: boolean) {
  slicing = on;
  ui.action('slice').pressed = on;
  // A new slice starts at the middle depth.
  if (on && cut === 0) dep = depGoal = 0.5;
  rail.classList.toggle('on', on);
  rail.tabIndex = on ? 0 : -1;
  if (!on && document.activeElement === rail) stage.focus();
  touch();
  wake();
}
// One frame of motion; true when anything changed.
function step(dt: number) {
  const now = performance.now();
  let any = false;
  const want = !reduce && !ptrs.size && !railHeld && !snap && !evert && now - lastIn > IDLE_WAIT;
  idleAmt = want ? Math.min(1, idleAmt + dt * 0.4) : Math.max(0, idleAmt - dt * 3);
  // The sweep stops at once on input, so the depth stays put.
  sweepAmt = want ? Math.min(1, sweepAmt + dt * 0.4) : 0;
  // Friction is gentle; reduced motion stops sooner.
  const fr = Math.exp(-(reduce ? 5 : 1.1) * dt), drift = ease(idleAmt);
  for (let p = 0; p < 6; p++) {
    if (om[p]) { om[p] *= fr; if (Math.abs(om[p]) < 0.012) om[p] = 0; }
    const th = (om[p] + drift * IDLE[p]) * dt;
    if (th) { turn(p, th); any = true; }
  }
  // A slow spin within reach of a square pose falls into it.
  if (armed) {
    const sp = Math.hypot(...om);
    if (!sp || ptrs.size || snap || evert) armed = false;
    else if (sp < DETENT_SPEED) {
      const sc = nearest();
      if (sc > DETENT_SCORE) {
        const left = 2 * Math.acos(Math.sqrt(clamp(sc)));
        snapTo(true, Math.min(4, sp / Math.max(left, 0.04)));
      }
    }
  }
  if (evert) {
    evert.t = Math.min(evert.dur, evert.t + dt);
    const u = evert.t / evert.dur, th = evert.sign * Math.PI * ease5(u);
    turn(3, th - evert.done);
    evert.done = th;
    if (u >= 1) { evert = null; landed(); }
    any = true;
  }
  if (snap) {
    // A light underdamped spring; reduced motion lands critically damped.
    // A detent lands firmer, with less bounce.
    const k = reduce ? 320 : snap.soft ? 140 : 95, c = 2 * (reduce ? 1 : snap.soft ? 0.72 : 0.58) * Math.sqrt(k);
    for (let n = 0; n < 4; n++) { snap.v += (k * (1 - snap.s) - c * snap.v) * (dt / 4); snap.s += snap.v * (dt / 4); }
    if (!snap.rang && snap.s > 0.96) { snap.rang = true; if (snap.soft) clack(); else chime(); }
    slerp(snap.l0, snap.l1, snap.s, QL);
    slerp(snap.r0, snap.r1, snap.s, QR);
    if (Math.abs(1 - snap.s) < 2e-4 && Math.abs(snap.v) < 2e-3) {
      Object.assign(QL, snap.l1);
      Object.assign(QR, snap.r1);
      snap = null;
    }
    any = true;
  }
  if (mu !== shape) {
    const d = dt / (reduce ? 0.45 : 1.6);
    mu = mu < shape ? Math.min(shape, mu + d) : Math.max(shape, mu - d);
    any = true;
  }
  const goal = slicing ? 1 : 0;
  if (cut !== goal) {
    const d = dt / (reduce ? 0.15 : 0.5);
    cut = cut < goal ? Math.min(goal, cut + d) : Math.max(goal, cut - d);
    any = true;
  }
  // The user sets the depth; the sweep takes over only when idle.
  // Reduced motion never sweeps, so sweepAmt stays at zero.
  if (slicing) {
    const sw = ease(sweepAmt);
    if (sw > 0) {
      phase += dt * SWEEP * sw;
      dep = depGoal = 0.5 + DEP_AMP * Math.sin(phase);
      any = true;
    } else {
      if (dep !== depGoal) {
        dep += (depGoal - dep) * (1 - Math.exp(-dt * (reduce ? 60 : 22)));
        if (Math.abs(depGoal - dep) < 1e-4) dep = depGoal;
        any = true;
      }
      // The phase follows the depth, so the sweep resumes from here.
      phase = Math.asin(clamp((dep - 0.5) / DEP_AMP, -1, 1));
    }
  }
  norm4(QL);
  norm4(QR);
  return any;
}

/* ---------- projection: 4D perspective, then the 3D camera ---------- */
// The 4D eye sits at w = 2, so nearer looks bigger.
const D4 = 2, BOUND = 1.27;
const P = new Float32Array(NV * 3), R4 = new Float64Array(NV * 3), Wv = new Float64Array(NV), Sv = new Float64Array(NV);
const wSide = new Array(NV).fill(false);
let rise = 0, apex = 0, grow = 0, fade = 1, grow16 = 0, sqA = 1, trA = 0, t16A = 0, m2e = 0, sliceH = 0, wLo = -1, wHi = 1;
function project() {
  matrix();
  // First morph: apexes rise from the cell centres into the 24-cell.
  // Second morph: corners sink into the 16-cell's cells and vanish.
  const m1 = clamp(mu), m2 = clamp(mu - 1);
  m2e = ease(m2);
  rise = ease(clamp(m1 / 0.75));
  apex = 1 - (1 - clamp((m1 - 0.04) / 0.6)) ** 3;
  grow = apex * (1 - ease(clamp(m2 / 0.7)));
  fade = 1 - ease(clamp(m2 / 0.6));
  grow16 = ease(clamp((m2 - 0.2) / 0.8));
  sqA = 1 - ease(clamp((m1 - 0.15) / 0.6));
  trA = ease(clamp((m1 - 0.3) / 0.7)) * (1 - ease(clamp(m2 / 0.6)));
  t16A = ease(clamp((m2 - 0.35) / 0.65));
  const ap = 0.5 + 0.5 * rise, cs = 1 - 0.5 * m2e;
  for (let k = 0; k < NV; k++) {
    let b0, b1, b2, b3;
    if (k < 16) { b0 = BASE[k * 4] * cs; b1 = BASE[k * 4 + 1] * cs; b2 = BASE[k * 4 + 2] * cs; b3 = BASE[k * 4 + 3] * cs; }
    else {
      const a = (k - 16) >> 1, v = (k - 16) & 1 ? -ap : ap;
      b0 = a === 0 ? v : 0; b1 = a === 1 ? v : 0; b2 = a === 2 ? v : 0; b3 = a === 3 ? v : 0;
    }
    const x = M[0] * b0 + M[4] * b1 + M[8] * b2 + M[12] * b3;
    const y = M[1] * b0 + M[5] * b1 + M[9] * b2 + M[13] * b3;
    const z = M[2] * b0 + M[6] * b1 + M[10] * b2 + M[14] * b3;
    const w = M[3] * b0 + M[7] * b1 + M[11] * b2 + M[15] * b3;
    const s = D4 / (D4 - w);
    R4[k * 3] = x; R4[k * 3 + 1] = y; R4[k * 3 + 2] = z;
    P[k * 3] = x * s; P[k * 3 + 1] = y * s; P[k * 3 + 2] = z * s;
    Wv[k] = w;
    Sv[k] = s;
  }
  // A shown vertex that changes side of w = 0 plucks its note.
  // The idle drift stays silent, so the context can sleep.
  const quiet = idleAmt > 0 || !sound.on;
  let hit = -1;
  for (let k = 0; k < NV; k++) {
    const side = Wv[k] > 0;
    if (side !== wSide[k] && !quiet && (k < 16 ? fade > 0.05 : mu > 0 && apex > 0.05)) hit = k;
    wSide[k] = side;
  }
  if (hit >= 0) pass(hit, Math.hypot(...om) + (evert ? 2 : 0));
  // The slice level lies between the nearest and farthest points in W.
  wLo = Infinity; wHi = -Infinity;
  for (let k = 0; k < NV; k++) { if (Wv[k] < wLo) wLo = Wv[k]; if (Wv[k] > wHi) wHi = Wv[k]; }
  sliceH = lerp(wLo, wHi, dep);
}

/* ---------- rendering ---------- */
let THREE: typeof Three, renderer: Three.WebGLRenderer, scene: Three.Scene, camera: Three.PerspectiveCamera, ready = false, lowDpr = false, pxW = 0.005;
let tubes: Three.Mesh<Three.InstancedBufferGeometry, Three.ShaderMaterial>, balls: Three.Mesh<Three.InstancedBufferGeometry, Three.ShaderMaterial>, panes: Three.Mesh<Three.BufferGeometry, Three.ShaderMaterial>, slice: Three.Mesh<Three.BufferGeometry, Three.ShaderMaterial>, wireU: WireUniforms, dim: Uniform<number>, paneU: PaneUniforms, sliceU: SliceUniforms;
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
// The camera backs off until any pose fits the shorter side.
function fit(w: number, h: number) {
  camera.aspect = w / h;
  const v = (camera.fov * D2R) / 2, half = Math.min(v, Math.atan(Math.tan(v) * camera.aspect));
  const d = BOUND / Math.sin(Math.atan(Math.tan(half) * 0.94));
  camera.position.set(0, 0, d);
  // One CSS pixel at the object's distance, in world units.
  pxW = (2 * d * Math.tan(v)) / h;
  camera.near = Math.max(0.1, d - 4);
  camera.far = d + 4;
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
// Thickness follows the 4D perspective hard: the near cell is fat, the far one thin.
// The 16-cell's few edges run thicker.
const radius = (k: number) => lerp(lerp(0.027, 0.022, rise), 0.028, m2e) * Sv[k] ** 1.6;
const tw = (k: number) => clamp((Wv[k] + 1) / 2);

// Panes: squares, then 24-cell triangles, then 16-cell triangles, flat-shaded and sorted.
const FACES = [...SQ.map(f => f.slice(0, 4)), ...TR, ...T16];
const KIND = [...SQ.map(() => 0), ...TR.map(() => 1), ...T16.map(() => 2)];
const NF = FACES.length, FAT = new Int32Array(NF + 1);
for (let f = 0; f < NF; f++) FAT[f + 1] = FAT[f] + FACES[f].length;
const PV = FAT[NF];
const paneP = new Float32Array(PV * 3), paneN = new Float32Array(PV * 3), paneW = new Float32Array(PV), paneK = new Float32Array(PV);
const paneI = new Uint16Array(NF * 6), order = new Int16Array(NF), depth = new Float32Array(NF);
for (let f = 0; f < NF; f++) { order[f] = f; for (let v = FAT[f]; v < FAT[f + 1]; v++) paneK[v] = KIND[f]; }

// Writes vertex k's position and a radius at offset o.
function vec(arr: { [index: number]: number }, o: number, k: number, r: number) {
  arr[o] = P[k * 3]; arr[o + 1] = P[k * 3 + 1]; arr[o + 2] = P[k * 3 + 2]; arr[o + 3] = r;
}
function draw() {
  project();
  const ta = tubes.geometry.attributes, A = ta.aA.array, B = ta.aB.array, T = ta.aT.array, on = mu > 0 ? NE : 32;
  for (let e = 0; e < on; e++) {
    const i = EDGES[e * 2], j = EDGES[e * 2 + 1], g = e < 32 ? fade : e < 96 ? grow : grow16;
    vec(A, e * 4, i, radius(i) * g);
    vec(B, e * 4, j, radius(j) * g);
    T[e * 2] = tw(i);
    T[e * 2 + 1] = tw(j);
  }
  tubes.geometry.instanceCount = on;
  ta.aA.needsUpdate = ta.aB.needsUpdate = ta.aT.needsUpdate = true;
  const ba = balls.geometry.attributes, nb = mu > 0 ? NV : 16;
  for (let k = 0; k < nb; k++) {
    vec(ba.aS.array, k * 4, k, radius(k) * 1.42 * (k < 16 ? fade : apex));
    ba.aW.array[k] = tw(k);
  }
  balls.geometry.instanceCount = nb;
  ba.aS.needsUpdate = ba.aW.needsUpdate = true;
  // The wire dims to a ghost while a slice shows.
  dim.value = 1 - 0.62 * ease(cut);
  drawPanes();
  drawSlice();
  drawRail();
  renderer.render(scene, camera);
}
// Faint panes sort back to front each frame.
function drawPanes() {
  const cz = camera.position.z, keep = 1 - ease(cut);
  const alpha: Vec3 = [sqA * keep, trA * keep, t16A * keep];
  for (let f = 0; f < NF; f++) {
    const vs = FACES[f], o = FAT[f], n = vs.length;
    let mx = 0, my = 0, mz = 0;
    for (let v = 0; v < n; v++) {
      const k = vs[v];
      paneP[(o + v) * 3] = P[k * 3]; paneP[(o + v) * 3 + 1] = P[k * 3 + 1]; paneP[(o + v) * 3 + 2] = P[k * 3 + 2];
      paneW[o + v] = tw(k);
      mx += P[k * 3]; my += P[k * 3 + 1]; mz += P[k * 3 + 2];
    }
    // Squares use their diagonals; projected squares stay planar.
    const a = vs[0] * 3, b = vs[1] * 3, c = vs[2] * 3, d = (n === 4 ? vs[3] : vs[0]) * 3, e0 = n === 4 ? a : b;
    const ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2];
    const vx = P[d] - P[e0], vy = P[d + 1] - P[e0 + 1], vz = P[d + 2] - P[e0 + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    for (let v = 0; v < n; v++) { paneN[(o + v) * 3] = nx; paneN[(o + v) * 3 + 1] = ny; paneN[(o + v) * 3 + 2] = nz; }
    mx /= n; my /= n; mz /= n;
    depth[f] = mx * mx + my * my + (mz - cz) * (mz - cz);
  }
  order.sort((p, q) => depth[q] - depth[p] || p - q);
  let m = 0;
  for (let i = 0; i < NF; i++) {
    const f = order[i], o = FAT[f];
    if (alpha[KIND[f]] < 0.002) continue;
    if (FACES[f].length === 4) { paneI.set([o, o + 1, o + 2, o, o + 2, o + 3], m); m += 6; }
    else { paneI[m++] = o; paneI[m++] = o + 1; paneI[m++] = o + 2; }
  }
  const g = panes.geometry;
  g.setDrawRange(0, m);
  if (g.index) g.index.needsUpdate = g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.wt.needsUpdate = true;
  if (paneU.uMix.value instanceof THREE.Vector3) paneU.uMix.value.set(...alpha);
}

/* ---------- the slice: where a 3D hyperplane cuts the shape ---------- */
// Each solid piece cut at w = h gives one flat polygon.
// The polygons tile the cut, a solid in ordinary 3D space.
// Cut points lie on the drawn edges, inside the wire.
// A seam between two polygons that meet at an angle opens a gap.
// Flat seams stay shut, so each cell of the shape reads as one stencil.
const NCELL = Math.max(PYR.length, TET.length), NK = NV * NV;
const GAP_PX = 3;
const sliceP = new Float32Array(NCELL * 12 * 3), sliceN = new Float32Array(NCELL * 12 * 3);
const cutP = new Float64Array(NCELL * 8 * 3), cutK = new Int32Array(NCELL * 8), cutN = new Uint8Array(NCELL);
const polyN = new Float64Array(NCELL * 3), polyC = new Float64Array(NCELL * 3), polyB = new Float64Array(NCELL * 6);
const polyX = new Float64Array(NCELL * 16), polyK = new Uint8Array(NCELL), mate = new Int16Array(NCELL * 8);
const seam = new Map();
const ord = [0, 0, 0, 0, 0, 0, 0, 0], ang = new Float64Array(8), inX = new Float64Array(8), inY = new Float64Array(8);
const eNx = new Float64Array(8), eNy = new Float64Array(8), eD = new Float64Array(8);
function drawSlice() {
  const g = slice.geometry;
  slice.visible = cut > 0.002;
  if (!slice.visible) return;
  sliceU.uAmt.value = ease(cut);
  const cells = mu > 1 ? TET : PYR, h = sliceH, s = D4 / (D4 - h);
  let gx = 0, gy = 0, gz = 0, gn = 0;
  // Pass one: cut points per piece, and their mean, which lies inside.
  // Each cut point keeps the key of the edge it lies on.
  for (let c = 0; c < cells.length; c++) {
    const E = cells[c], o = c * 24;
    let k = 0;
    for (let e = 0; e < E.length && k < 8; e += 2) {
      const i = E[e], j = E[e + 1], wi = Wv[i], wj = Wv[j];
      if (wi >= h === wj >= h) continue;
      const t = (h - wi) / (wj - wi);
      const x = (R4[i * 3] + (R4[j * 3] - R4[i * 3]) * t) * s;
      const y = (R4[i * 3 + 1] + (R4[j * 3 + 1] - R4[i * 3 + 1]) * t) * s;
      const z = (R4[i * 3 + 2] + (R4[j * 3 + 2] - R4[i * 3 + 2]) * t) * s;
      let dup = false;
      for (let q = 0; q < k && !dup; q++) dup = Math.abs(cutP[o + q * 3] - x) + Math.abs(cutP[o + q * 3 + 1] - y) + Math.abs(cutP[o + q * 3 + 2] - z) < 1e-7;
      if (dup) continue;
      cutP[o + k * 3] = x; cutP[o + k * 3 + 1] = y; cutP[o + k * 3 + 2] = z;
      cutK[c * 8 + k] = i < j ? i * NV + j : j * NV + i;
      gx += x; gy += y; gz += z; gn++;
      k++;
    }
    cutN[c] = k;
  }
  let m = 0;
  if (gn) {
    gx /= gn; gy /= gn; gz /= gn;
    seam.clear();
    mate.fill(-1);
    // Pass two: each polygon in turn order about its outward normal.
    for (let c = 0; c < cells.length; c++) {
      const k = cutN[c], o = c * 24;
      polyK[c] = 0;
      if (k < 3) continue;
      let px = 0, py = 0, pz = 0;
      for (let q = 0; q < k; q++) { px += cutP[o + q * 3]; py += cutP[o + q * 3 + 1]; pz += cutP[o + q * 3 + 2]; }
      px /= k; py /= k; pz /= k;
      const ux = cutP[o] - px, uy = cutP[o + 1] - py, uz = cutP[o + 2] - pz;
      let nx = 0, ny = 0, nz = 0, best = 0;
      for (let q = 1; q < k; q++) {
        const vx = cutP[o + q * 3] - px, vy = cutP[o + q * 3 + 1] - py, vz = cutP[o + q * 3 + 2] - pz;
        const cx2 = uy * vz - uz * vy, cy2 = uz * vx - ux * vz, cz2 = ux * vy - uy * vx, l2 = cx2 * cx2 + cy2 * cy2 + cz2 * cz2;
        if (l2 > best) { best = l2; nx = cx2; ny = cy2; nz = cz2; }
      }
      const ul = Math.hypot(ux, uy, uz);
      if (best < 1e-14 || ul < 1e-9) continue;
      const nl = Math.sqrt(best);
      nx /= nl; ny /= nl; nz /= nl;
      // The normal points away from the middle of the solid.
      if (nx * (px - gx) + ny * (py - gy) + nz * (pz - gz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const ex = ux / ul, ey = uy / ul, ez = uz / ul;
      const fx = ny * ez - nz * ey, fy = nz * ex - nx * ez, fz = nx * ey - ny * ex;
      for (let q = 0; q < k; q++) {
        const vx = cutP[o + q * 3] - px, vy = cutP[o + q * 3 + 1] - py, vz = cutP[o + q * 3 + 2] - pz;
        ang[q] = Math.atan2(vx * fx + vy * fy + vz * fz, vx * ex + vy * ey + vz * ez);
        ord[q] = q;
      }
      for (let q = 1; q < k; q++) {
        const v = ord[q];
        let r = q - 1;
        while (r >= 0 && ang[ord[r]] > ang[v]) { ord[r + 1] = ord[r]; r--; }
        ord[r + 1] = v;
      }
      polyK[c] = k;
      polyN[c * 3] = nx; polyN[c * 3 + 1] = ny; polyN[c * 3 + 2] = nz;
      polyC[c * 3] = px; polyC[c * 3 + 1] = py; polyC[c * 3 + 2] = pz;
      polyB[c * 6] = ex; polyB[c * 6 + 1] = ey; polyB[c * 6 + 2] = ez;
      polyB[c * 6 + 3] = fx; polyB[c * 6 + 4] = fy; polyB[c * 6 + 5] = fz;
      for (let r = 0; r < k; r++) {
        const v = ord[r], vx = cutP[o + v * 3] - px, vy = cutP[o + v * 3 + 1] - py, vz = cutP[o + v * 3 + 2] - pz;
        polyX[(c * 8 + r) * 2] = vx * ex + vy * ey + vz * ez;
        polyX[(c * 8 + r) * 2 + 1] = vx * fx + vy * fy + vz * fz;
        // Two polygons that share both edge keys share this seam.
        const a = cutK[c * 8 + v], b = cutK[c * 8 + ord[(r + 1) % k]];
        if (a === b) continue;
        const key = a < b ? a * NK + b : b * NK + a, other = seam.get(key);
        if (other === undefined) seam.set(key, c * 8 + r);
        else { mate[other] = c; mate[c * 8 + r] = other >> 3; }
      }
    }
    // Pass three: each edge moves inward by its gap, then the polygon fans out.
    const G = GAP_PX * pxW;
    for (let c = 0; c < cells.length; c++) {
      const k = polyK[c];
      if (!k) continue;
      const nx = polyN[c * 3], ny = polyN[c * 3 + 1], nz = polyN[c * 3 + 2], X = c * 16;
      for (let r = 0; r < k; r++) {
        const r2 = (r + 1) % k;
        const dx = polyX[X + r2 * 2] - polyX[X + r * 2], dy = polyX[X + r2 * 2 + 1] - polyX[X + r * 2 + 1];
        const l = Math.hypot(dx, dy) || 1;
        eNx[r] = -dy / l; eNy[r] = dx / l;
        const p = mate[c * 8 + r];
        // A crease of about five degrees or more opens the seam fully.
        const dn = p < 0 ? -1 : nx * polyN[p * 3] + ny * polyN[p * 3 + 1] + nz * polyN[p * 3 + 2];
        eD[r] = G * ease(clamp((1 - dn) / 0.004));
      }
      for (let r = 0; r < k; r++) {
        const r0 = (r + k - 1) % k, x = polyX[X + r * 2], y = polyX[X + r * 2 + 1];
        const det = eNx[r0] * eNy[r] - eNy[r0] * eNx[r];
        let ox, oy;
        if (Math.abs(det) < 0.05) { const d = Math.max(eD[r0], eD[r]); ox = eNx[r] * d; oy = eNy[r] * d; }
        else { ox = (eD[r0] * eNy[r] - eNy[r0] * eD[r]) / det; oy = (eNx[r0] * eD[r] - eD[r0] * eNx[r]) / det; }
        // A small polygon shrinks toward its middle but never turns over.
        const ol = Math.hypot(ox, oy), cap = 0.45 * Math.hypot(x, y);
        if (ol > cap) { ox *= cap / ol; oy *= cap / ol; }
        inX[r] = x + ox; inY[r] = y + oy;
      }
      const px = polyC[c * 3], py = polyC[c * 3 + 1], pz = polyC[c * 3 + 2], B = c * 6;
      for (let q = 1; q < k - 1; q++) {
        for (let t = 0; t < 3; t++) {
          const v = t === 0 ? 0 : q + t - 1, a = inX[v], b = inY[v];
          sliceP[m * 3] = px + polyB[B] * a + polyB[B + 3] * b;
          sliceP[m * 3 + 1] = py + polyB[B + 1] * a + polyB[B + 4] * b;
          sliceP[m * 3 + 2] = pz + polyB[B + 2] * a + polyB[B + 5] * b;
          sliceN[m * 3] = nx; sliceN[m * 3 + 1] = ny; sliceN[m * 3 + 2] = nz;
          m++;
        }
      }
    }
  }
  g.setDrawRange(0, m);
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
}

/* ---------- the rail: a notch for each vertex level in W ---------- */
const rail = document.getElementById('rail')!, railTrack = rail.querySelector<HTMLElement>('.track')!, needle = rail.querySelector<HTMLElement>('.needle')!;
const notches = Array.from({ length: NV }, () => {
  const n = document.createElement('span');
  n.className = 'notch';
  n.hidden = true;
  railTrack.append(n);
  return n;
});
const lvU = new Float64Array(NV), lvN = new Uint8Array(NV), lvTmp = new Float64Array(NV);
let nLv = 0, shownDep = -1, railDep = -1;
function drawRail() {
  if (cut <= 0.002) { railDep = -1; return; }
  // A level gathers the shown vertices that share one depth in W.
  const span = wHi - wLo || 1;
  let n = 0;
  for (let k = 0; k < NV; k++) {
    if (k < 16 ? fade < 0.05 : mu === 0 || apex < 0.05) continue;
    lvTmp[n++] = (Wv[k] - wLo) / span;
  }
  const vals = lvTmp.subarray(0, n).sort();
  nLv = 0;
  for (let q = 0; q < n; q++) {
    if (nLv && vals[q] - lvU[nLv - 1] < 0.006) { lvN[nLv - 1]++; continue; }
    lvU[nLv] = vals[q];
    lvN[nLv++] = 1;
  }
  for (let q = 0; q < NV; q++) {
    const el = notches[q];
    if (q >= nLv) { el.hidden = true; continue; }
    el.hidden = false;
    el.style.top = `${((1 - lvU[q]) * 100).toFixed(2)}%`;
    // More vertices on one level make a longer notch.
    el.style.setProperty('--len', `${Math.min(30, 8 + 3 * lvN[q])}px`);
    el.classList.toggle('hot', Math.abs(lvU[q] - dep) < 0.012);
  }
  needle.style.top = `${((1 - dep) * 100).toFixed(2)}%`;
  // Only a depth the user moves ticks as it passes a level.
  if (railDep >= 0 && sweepAmt === 0 && railDep !== dep) {
    const a = Math.min(railDep, dep), b = Math.max(railDep, dep);
    for (let q = 0; q < nLv; q++) if (lvU[q] > a && lvU[q] <= b) { tick(q); break; }
  }
  railDep = dep;
  const v = Math.round(dep * 100);
  if (v !== shownDep) { shownDep = v; rail.setAttribute('aria-valuenow', String(v)); }
}

/* ---------- theme ---------- */
const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
function cssRGB(str: string): Vec3 {
  probe.fillStyle = '#000';
  probe.fillStyle = str;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}
// Far in W sinks toward the ink stage; near in W stands out.
// Wire and panes share this ramp: colour always means depth in W.
const RAMP: Vec3[] = [[0.5, 0.16, 300], [0.72, 0.14, 222], [0.92, 0.12, 165]];
// Each wire band shifts the ramp: lit is lighter, shade is much darker.
const BAND = { L: [0.06, 0.7], S: [-0.08, 1], D: [-0.32, 0.95] };
// The slice is one hot colour in three flat tones, and a dark inside.
const CUT: Vec3[] = [[0.86, 0.15, 72], [0.73, 0.19, 46], [0.55, 0.18, 30], [0.27, 0.07, 28]];
function theme() {
  if (!renderer) return;
  const [r, g, b] = cssRGB(getComputedStyle(stage).backgroundColor);
  renderer.setClearColor(new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace));
  RAMP.forEach(([L, C, h], i) => {
    for (const [b, [dl, dc]] of Object.entries(BAND)) {
      const value = wireU[`u${b}${i}`].value;
      if (value instanceof THREE.Color) value.setRGB(...srgb([clamp(L + dl, 0, 0.97), C * dc, h]));
    }
    const value = paneU[`uP${i}`].value;
    if (value instanceof THREE.Color) value.setRGB(...srgb([L, C, h]));
  });
  ['uLit', 'uSide', 'uShade', 'uIn'].forEach((u, i) => {
    const value = sliceU[u].value;
    if (value instanceof THREE.Color) value.setRGB(...srgb(CUT[i]));
  });
  // Stacked panes add up, so each stays faint.
  paneU.uAlpha.value = 0.1;
  paneU.uRim.value = 0.22;
  if (ready) draw();
}

/* ---------- one loop, only while something moves ---------- */
let raf = 0, last = 0, onScreen = true, slow = 0, idleT = 0;
function wake() {
  clearTimeout(idleT);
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
  if (step(dt)) dirty = true;
  if (dirty) { draw(); dirty = false; }
  nap();
  const busy = ptrs.size || snap || evert || mu !== shape || idleAmt > 0 || om.some(Boolean)
    || cut !== (slicing ? 1 : 0) || dep !== depGoal || railHeld;
  if (busy) {
    if (onScreen && !document.hidden) raf = requestAnimationFrame(frame);
    return;
  }
  // At rest, a timer brings the idle drift back.
  if (!reduce) idleT = setTimeout(wake, Math.max(0, lastIn + IDLE_WAIT - performance.now()) + 30);
  setTimeout(nap, 2400);
}

/* ---------- input ---------- */
const local = (e: PointerEvent): Vec2 => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function centre(): Vec2 {
  let x = 0, y = 0;
  for (const p of ptrs.values()) { x += p[0]; y += p[1]; }
  return [x / ptrs.size, y / ptrs.size];
}
stage.addEventListener('pointerdown', e => {
  if (!ready || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const q = local(e);
  ptrs.set(e.pointerId, q);
  try { stage.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  [cx, cy] = centre();
  trail = [];
  // A grab catches the spin, and stops a turn inside out.
  om.fill(0);
  evert = null;
  touch();
  stage.classList.add('held');
  if (ptrs.size === 1) {
    if (e.timeStamp - tapT < 340 && Math.hypot(q[0] - tapX, q[1] - tapY) < 30) { tapT = -1e9; snapHome(); }
    downT = e.timeStamp; downX = q[0]; downY = q[1]; moved = false;
  } else moved = true;
  wake();
});
stage.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  const q = local(e);
  ptrs.set(e.pointerId, q);
  const [nx, ny] = centre(), dx = nx - cx, dy = ny - cy;
  cx = nx; cy = ny;
  if (!moved && Math.hypot(q[0] - downX, q[1] - downY) > 5) moved = true;
  if (!moved || (!dx && !dy)) return;
  snap = null;
  // Dragging across the object's radius turns it about a radian.
  const k = 1 / (0.42 * Math.min(stage.clientWidth, stage.clientHeight)), four = ptrs.size > 1 || e.shiftKey;
  const px = four ? 3 : 1, py = four ? 4 : 2, ax = -dx * k, ay = dy * k;
  turn(px, ax);
  turn(py, ay);
  trail.push([e.timeStamp, px, ax, py, ay]);
  while (trail.length && e.timeStamp - trail[0][0] > 110) trail.shift();
  touch();
  dirty = true;
  wake();
});
// Release keeps the last 100 ms of pointer speed: a flick spins.
function letGo(e: PointerEvent) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  touch();
  if (ptrs.size) { [cx, cy] = centre(); trail = []; return; }
  stage.classList.remove('held');
  const end = trail[trail.length - 1];
  if (e.type !== 'pointercancel' && end && e.timeStamp - end[0] < 70) {
    const span = Math.max(0.03, (end[0] - trail[0][0]) / 1000 + 1 / 60);
    for (const [, px, ax, py, ay] of trail) { om[px] += ax / span; om[py] += ay / span; }
    for (let p = 0; p < 6; p++) om[p] = clamp(om[p], -8, 8);
    armed = om.some(Boolean);
  }
  trail = [];
  if (!moved && e.timeStamp - downT < 300) { tapT = e.timeStamp; tapX = downX; tapY = downY; }
  wake();
}
stage.addEventListener('pointerup', letGo);
stage.addEventListener('pointercancel', letGo);
stage.addEventListener('lostpointercapture', letGo);

// Arrows flick it; Shift flicks it through the fourth dimension.
// I turns it inside out; S shows the slice.
const ARROWS: Record<string, Vec2> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  const target = e.target as HTMLElement | null;
  if (target?.closest('input, textarea, select, [contenteditable]')) return;
  const k = e.key;
  if (ARROWS[k]) {
    e.preventDefault();
    if (!ready) return;
    const [dx, dy] = ARROWS[k], kick = reduce ? 0.7 : 1.1, cap = 3.2;
    if (dx) { const p = e.shiftKey ? 3 : 1; om[p] = clamp(om[p] - dx * kick, -cap, cap); }
    if (dy) { const p = e.shiftKey ? 4 : 2; om[p] = clamp(om[p] + dy * kick, -cap, cap); }
    snap = null;
    evert = null;
    armed = true;
    touch();
    wake();
  } else if ((k === ' ' || k === 'Enter') && e.target === stage) {
    e.preventDefault();
    if (!e.repeat) snapHome();
  } else if ((k === 'i' || k === 'I') && !e.repeat) insideOut();
  else if ((k === 's' || k === 'S') && !e.repeat && ready) setSlice(!slicing);
});
// The rail and the wheel set the slice depth.
const railU = (e: PointerEvent) => {
  const r = railTrack.getBoundingClientRect();
  return clamp(1 - (e.clientY - r.top) / r.height, DEP_LO, DEP_HI);
};
function setDepth(u: number) {
  depGoal = clamp(u, DEP_LO, DEP_HI);
  sweepAmt = 0;
  touch();
  wake();
}
rail.addEventListener('pointerdown', e => {
  e.stopPropagation();
  if (!slicing || (e.pointerType === 'mouse' && e.button !== 0)) return;
  try { rail.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  railHeld = true;
  setDepth(railU(e));
});
rail.addEventListener('pointermove', e => { if (railHeld) setDepth(railU(e)); });
const railUp = () => { if (!railHeld) return; railHeld = false; touch(); wake(); };
rail.addEventListener('pointerup', railUp);
rail.addEventListener('pointercancel', railUp);
rail.addEventListener('lostpointercapture', railUp);
// Up is near in W; Page keys jump to the next vertex level.
rail.addEventListener('keydown', e => {
  const k = e.key;
  let u = null;
  if (k === 'ArrowUp' || k === 'ArrowRight') u = depGoal + (e.shiftKey ? 0.1 : 0.02);
  else if (k === 'ArrowDown' || k === 'ArrowLeft') u = depGoal - (e.shiftKey ? 0.1 : 0.02);
  else if (k === 'Home') u = DEP_HI;
  else if (k === 'End') u = DEP_LO;
  else if (k === 'PageUp') { u = DEP_HI; for (let q = 0; q < nLv; q++) if (lvU[q] > depGoal + 0.013) { u = lvU[q]; break; } }
  else if (k === 'PageDown') { u = DEP_LO; for (let q = nLv - 1; q >= 0; q--) if (lvU[q] < depGoal - 0.013) { u = lvU[q]; break; } }
  if (u === null) return;
  e.preventDefault();
  e.stopPropagation();
  setDepth(u);
});
stage.addEventListener('wheel', e => {
  if (!slicing || !ready) return;
  e.preventDefault();
  const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
  setDepth(depGoal - px * 0.0015);
}, { passive: false });
sound.onChange(on => {
  if (on) audio();
  else ac?.suspend()?.catch(() => {});
});
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }).observe(stage);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

/* ---------- start: WebGL setup in idle slices ---------- */
function failed() {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false;
}
// Tubes and balls take their place and size from instance attributes.
// TUBE picks the tube body; without it the mesh is a ball.
const WIRE_VS = `
#ifdef TUBE
attribute vec4 aA;
attribute vec4 aB;
attribute vec2 aT;
#else
attribute vec4 aS;
attribute float aW;
#endif
varying vec3 vN;
varying float vT;
void main() {
#ifdef TUBE
  vec3 ax = aB.xyz - aA.xyz;
  ax /= max(length(ax), 1e-6);
  vec3 e1 = normalize(cross(abs(ax.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), ax));
  vec3 e2 = cross(e1, ax);
  float h = position.y + 0.5;
  vec3 p = mix(aA.xyz, aB.xyz, h) + (e1 * position.x + e2 * position.z) * mix(aA.w, aB.w, h);
  vN = e1 * normal.x + e2 * normal.z;
  vT = mix(aT.x, aT.y, h);
#else
  vec3 p = position * aS.w + aS.xyz;
  vN = normal;
  vT = aW;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
// The wire takes the slice's language: three flat bands, no gloss.
// Each band has its own depth ramp; the band edge is antialiased.
const WIRE_FS = `
uniform vec3 uKey;
uniform float uDim;
uniform vec3 uL0; uniform vec3 uL1; uniform vec3 uL2;
uniform vec3 uS0; uniform vec3 uS1; uniform vec3 uS2;
uniform vec3 uD0; uniform vec3 uD1; uniform vec3 uD2;
varying vec3 vN;
varying float vT;
vec3 ramp(vec3 a, vec3 b, vec3 c) { return vT < 0.5 ? mix(a, b, vT * 2.0) : mix(b, c, vT * 2.0 - 1.0); }
void main() {
  float d = dot(normalize(vN), uKey), fw = fwidth(d);
  float lit = smoothstep(0.45 - fw, 0.45 + fw, d), side = smoothstep(-0.15 - fw, -0.15 + fw, d);
  vec3 c = mix(ramp(uD0, uD1, uD2), mix(ramp(uS0, uS1, uS2), ramp(uL0, uL1, uL2), lit), side);
  gl_FragColor = vec4(c * uDim, 1.0);
}`;
function instanced(base: Three.BufferGeometry, attrs: [string, number, number][]) {
  const g = new THREE.InstancedBufferGeometry();
  g.setIndex(base.index);
  g.setAttribute('position', base.attributes.position);
  g.setAttribute('normal', base.attributes.normal);
  for (const [name, size, n] of attrs) {
    g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage));
  }
  g.instanceCount = 0;
  return g;
}
const PANE_VS = `
attribute float wt;
attribute float kind;
varying vec3 vP;
varying vec3 vN;
varying float vW;
varying float vK;
void main() {
  vP = position; vN = normal; vW = wt; vK = kind;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`;
// Glass: a faint tint of the depth ramp, firmer at grazing angles.
const PANE_FS = `
uniform vec3 uMix;
uniform float uAlpha;
uniform float uRim;
uniform vec3 uP0;
uniform vec3 uP1;
uniform vec3 uP2;
varying vec3 vP;
varying vec3 vN;
varying float vW;
varying float vK;
void main() {
  float m = vK < 0.5 ? uMix.x : vK < 1.5 ? uMix.y : uMix.z;
  vec3 v = normalize(cameraPosition - vP);
  vec3 n = normalize(vN);
  float nv = dot(n, v);
  if (nv < 0.0) { n = -n; nv = -nv; }
  float f = pow(1.0 - nv, 4.0);
  float a = m * (uAlpha + uRim * f);
  vec3 c = vW < 0.5 ? mix(uP0, uP1, vW * 2.0) : mix(uP1, uP2, vW * 2.0 - 1.0);
  gl_FragColor = vec4(c * a, a);
}`;
const SLICE_VS = `
varying vec3 vN;
void main() {
  vN = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`;
// The slice is a stencil: each face takes one flat tone.
// Through a cut gap the hollow inside shows one dark tone.
const SLICE_FS = `
uniform vec3 uKey;
uniform vec3 uLit;
uniform vec3 uSide;
uniform vec3 uShade;
uniform vec3 uIn;
uniform float uAmt;
varying vec3 vN;
void main() {
  float d = dot(normalize(vN), uKey);
  vec3 c = d > 0.45 ? uLit : d > -0.15 ? uSide : uShade;
  if (!gl_FrontFacing) c = uIn;
  gl_FragColor = vec4(c * uAmt, uAmt);
}`;
async function start() {
  try {
    THREE = await import('three');
  } catch (err) {
    console.error(err);
    return failed();
  }
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.error(err);
    return failed();
  }
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 50);
  await idle();

  // The key light sits up and to the left, behind the viewer.
  const keyDir = new THREE.Vector3(-2.4, 4, 3.2).normalize();
  dim = { value: 1 };
  wireU = { uKey: { value: keyDir }, uDim: dim };
  for (const b of 'LSD') for (let i = 0; i < 3; i++) wireU[`u${b}${i}`] = { value: new THREE.Color() };
  const wire = (defines: Record<string, string>) => new THREE.ShaderMaterial({ uniforms: wireU, vertexShader: WIRE_VS, fragmentShader: WIRE_FS, defines });
  const small = Math.min(innerWidth, innerHeight) < 700;
  tubes = new THREE.Mesh(
    instanced(new THREE.CylinderGeometry(1, 1, 1, small ? 20 : 30, 1, true), [['aA', 4, NE], ['aB', 4, NE], ['aT', 2, NE]]),
    wire({ TUBE: '' }),
  );
  balls = new THREE.Mesh(
    instanced(new THREE.SphereGeometry(1, small ? 28 : 40, small ? 18 : 26), [['aS', 4, NV], ['aW', 1, NV]]),
    wire({}),
  );
  tubes.frustumCulled = balls.frustumCulled = false;

  paneU = {
    uMix: { value: new THREE.Vector3(1, 0, 0) },
    uAlpha: { value: 0.1 }, uRim: { value: 0.22 },
    uP0: { value: new THREE.Color() }, uP1: { value: new THREE.Color() }, uP2: { value: new THREE.Color() },
  };
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(paneP, 3).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('normal', new THREE.BufferAttribute(paneN, 3).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('wt', new THREE.BufferAttribute(paneW, 1).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('kind', new THREE.BufferAttribute(paneK, 1));
  pg.setIndex(new THREE.BufferAttribute(paneI, 1).setUsage(THREE.DynamicDrawUsage));
  // Premultiplied blending lets the highlight add light without dimming it.
  const premul = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  panes = new THREE.Mesh(pg, new THREE.ShaderMaterial({
    uniforms: paneU, vertexShader: PANE_VS, fragmentShader: PANE_FS,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, ...premul,
  }));
  panes.frustumCulled = false;
  panes.renderOrder = 1;

  sliceU = {
    uKey: { value: keyDir }, uAmt: { value: 0 },
    uLit: { value: new THREE.Color() }, uSide: { value: new THREE.Color() }, uShade: { value: new THREE.Color() },
    uIn: { value: new THREE.Color() },
  };
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sliceP, 3).setUsage(THREE.DynamicDrawUsage));
  sg.setAttribute('normal', new THREE.BufferAttribute(sliceN, 3).setUsage(THREE.DynamicDrawUsage));
  sg.setDrawRange(0, 0);
  // The shown slice is opaque and writes depth.
  // The wire behind it stays hidden.
  slice = new THREE.Mesh(sg, new THREE.ShaderMaterial({
    uniforms: sliceU, vertexShader: SLICE_VS, fragmentShader: SLICE_FS, side: THREE.DoubleSide, ...premul,
  }));
  slice.frustumCulled = false;
  slice.visible = false;
  scene.add(tubes, balls, slice, panes);
  theme();

  stage.prepend(canvas);
  fitRenderer(renderer, stage, 2, (w, h) => {
    fit(w, h);
    if (ready) { draw(); wake(); }
  }, 2.4e6);
  if (!camera.position.z) fit(16, 9);
  await idle();
  // Async compile keeps the shader build off the main thread.
  await renderer.compileAsync(scene, camera);
  ready = true;
  draw();
  requestAnimationFrame(() => canvas.classList.add('on'));
  wake();
}
start().catch(err => { console.error(err); failed(); });

import { intro as playIntro } from '../../shared/intro.js';
// The intro holds until the page and its font have loaded.
const loaded = new Promise<void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready]) });
