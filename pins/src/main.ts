import { initPage, sound, reduced, onReducedChange, oklchRgb, onQuality, pixelRatio, stage, idle, pageReady } from '../../shared/stim.js';
import type * as Three from 'three';
import type { RoomEnvironment as RoomEnvironmentType } from 'three/addons/environments/RoomEnvironment.js';
stage('libs');
import { intro as playIntro } from '../../shared/intro.js';

type ThreeModule = typeof Three;
type Lch = [number, number, number];
type Vec2 = [number, number];
interface Relief {
  f: (u: number, v: number, e: number) => number;
  k: number;
  y: number;
  tilt: number;
  mirror?: boolean;
  spin?: boolean;
}
interface Brush {
  x: number; y: number; lx: number; ly: number; ox: number; oy: number;
  p: number; r: number; d: number;
}
interface TextSetting {
  sc: number;
  lines: string[];
  m: TextMetrics[];
  asc: number;
  h: number;
}
interface GrabState {
  id: number; x0: number; y0: number; moved: number; done: boolean; side: number;
}
type DeviceOrientationPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};
// The intro holds until the page, its font and the first frame are in.
playIntro({ ready: pageReady() });
// The finish choice is remembered between visits.
const FINISH_KEY = 'stimming.pins.finish';
let savedFinish = 'chrome';
try { if (localStorage.getItem(FINISH_KEY) === 'anodised') savedFinish = 'anodised'; } catch (err) { /* storage is optional */ }
// Each dot shows the finish: plain steel, or the thin-film ramp.
const FINISHES = [
  { value: 'chrome', label: 'Chrome', dot: 'oklch(0.88 0.01 260)' },
  { value: 'anodised', label: 'Anodised', dot: 'linear-gradient(135deg, oklch(0.86 0.14 72), oklch(0.62 0.19 352) 35%, oklch(0.64 0.17 252) 65%, oklch(0.86 0.15 124))' },
];
const ui = initPage({ id: 'pins', bar: {
  choice: { label: 'Finish', value: savedFinish, options: FINISHES, onPick: v => setFinish(v) },
  // Shake and Flip live on the frame itself; Escape and Enter still work.
  actions: [{ verb: 'shuffle', onPress: () => shuffle() }],
  quality: true,
  keys: [['drag', 'draw in the pins'], ['click frame', 'shake the pins flat'], ['drag frame', 'turn the board over'], ['type', 'press a word']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Push the pins'], ['drag', 'Draw in the pins'], ['hold', 'Push the pins deeper'],
    ['click frame', 'Shake the pins flat'], ['drag frame', 'Turn the board over'], ['scroll', 'Zoom the view'],
    ['A-Z 0-9', 'Press a word'], ['backspace', 'Remove a letter'], ['← → ↑ ↓', 'Move the ring'], ['space', 'Push the pins'],
    ['enter', 'Turn the board over'], ['esc', 'Shake the pins flat']],
} });

const panel = document.getElementById('board')!;
let reduce = reduced();
onReducedChange(v => { reduce = v; });
const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------- sound: synthesised, started by the first gesture ---------- */
const MAXV = 40, LEAD = 0.004;
// Grains refill at RATE per second, up to BURST at once.
const RATE = 240, BURST = 24;
let ac: AudioContext | null = null, out: GainNode | null = null, noise: AudioBuffer | null = null, askedAt = -1e9, voices = 0, restT = 0;
let tokens = BURST, shimAcc = 0, fine: AudioBuffer[] = [], clack: AudioBuffer[] = [];
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// Busy moments soften each voice; the compressor catches the rest.
const level = () => 1 / (1 + 0.04 * voices);

// One struck pin: a resonant click over two inharmonic partials.
function strike(f: number, ring: number, mix: number) {
  if (!ac) throw new Error('Audio is not initialized');
  const sr = ac.sampleRate, len = Math.floor(sr * 0.045), buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
  const fc = Math.min(f * 2.2, sr * 0.42), w = (TAU * fc) / sr, r = Math.exp((-Math.PI * fc) / (4 * sr));
  const a1 = 2 * r * Math.cos(w), a2 = -r * r, ke = Math.exp(-1 / (sr * 0.0006));
  let y1 = 0, y2 = 0, e = 1, top = 1e-9;
  for (let n = 0; n < len; n++) {
    const y = (Math.random() * 2 - 1) * e + a1 * y1 + a2 * y2;
    y2 = y1; y1 = y; e *= ke;
    d[n] = y;
    top = Math.max(top, Math.abs(y));
  }
  // Partial ratios follow a free steel bar: 1 and 2.76.
  const w1 = (TAU * f) / sr, w2 = (TAU * f * 2.76 * jit(0.02)) / sr;
  const k1 = Math.exp(-1 / (sr * ring)), k2 = Math.exp(-1 / (sr * ring * 0.5));
  let e1 = mix, e2 = mix * 0.6, peak = 1e-9;
  for (let n = 0; n < len; n++) {
    d[n] = d[n] / top + e1 * Math.sin(w1 * n) + e2 * Math.sin(w2 * n);
    e1 *= k1; e2 *= k2;
    peak = Math.max(peak, Math.abs(d[n]));
  }
  for (let n = 0; n < len; n++) d[n] *= (0.95 / peak) * Math.min(1, (len - n) / (len * 0.1));
  return buf;
}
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
    // One second of white noise feeds the knock and the sizzle.
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Fine ticks for sliding pins; lower clacks for landing ones.
    fine = Array.from({ length: 8 }, () => strike(3600 * jit(0.25), 0.006 * jit(0.3), 0.45));
    clack = Array.from({ length: 8 }, () => strike(2100 * jit(0.2), 0.014 * jit(0.3), 0.7));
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
// Once the pins settle, the context sleeps until the next gesture.
function rest() {
  clearTimeout(restT);
  if (!ac || ac.state !== 'running') return;
  restT = setTimeout(() => {
    if (!raf && !brushes.size && ac?.state === 'running') ac.suspend()?.catch(() => {});
  }, 1500);
}
// Typed characters count as gestures, as do these named keys.
const GESTURE_KEYS = new Set(['Enter', 'Backspace', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
function unlock(e: Event) {
  if (!sound.on || (e.type === 'keydown' && (e as KeyboardEvent).key.length !== 1 && !GESTURE_KEYS.has((e as KeyboardEvent).key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!ac && e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
  audio();
}
// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

// Each grain is one buffered tick; tokens and voices cap the rate.
function grain(a: AudioContext, set: AudioBuffer[], amp: number, t: number, rate: number) {
  if (!out || voices >= MAXV || tokens < 1) return;
  tokens--;
  const src = a.createBufferSource(), g = a.createGain();
  src.buffer = set[(Math.random() * set.length) | 0];
  src.playbackRate.value = rate * jit(0.1);
  g.gain.value = amp * level();
  src.connect(g).connect(out);
  src.start(t);
  track(src, g);
}
// Sliding pins shimmer; grain density follows how many move.
function shimmer(movers: number, speed: number, dt: number) {
  const a = live();
  if (!a || !movers) { shimAcc = 0; return; }
  shimAcc += Math.min(150, 3.4 * movers ** 0.7) * dt;
  const amp = 0.05 + 0.2 * clamp(speed / 24), t0 = a.currentTime + LEAD;
  for (; shimAcc >= 1; shimAcc--) grain(a, fine, amp * jit(0.5), t0 + Math.random() * dt, 1);
}
// Landing pins clack; a crowded frame plays a few, slightly louder.
function clatter(n: number, vmax: number, vsum: number, dt: number) {
  const a = live();
  if (!a || !n) return;
  const m = Math.min(n, 10), boost = 1 + 0.12 * Math.log2(n / m), vm = vsum / n, t0 = a.currentTime + LEAD;
  for (let k = 0; k < m; k++) {
    const q = clamp(lerp(vm, vmax, Math.random() ** 2) / 36);
    // Lighter landings ring a little higher.
    grain(a, clack, (0.05 + 0.45 * q ** 1.3) * boost, t0 + Math.random() * dt, 1.25 - 0.3 * q);
  }
}
// A dull knock of the frame.
function knock(a: AudioContext, t: number, amp: number) {
  if (!out) return;
  const k = a.createBufferSource(), lp = a.createBiquadFilter(), kg = a.createGain();
  k.buffer = noise;
  lp.type = 'lowpass';
  lp.frequency.value = 170;
  lp.Q.value = 1.2;
  kg.gain.setValueAtTime(0, t);
  kg.gain.linearRampToValueAtTime(amp * level(), t + 0.004);
  kg.gain.setTargetAtTime(0, t + 0.004, 0.035);
  k.connect(lp).connect(kg).connect(out);
  k.start(t, Math.random() * 0.5, 0.25);
  track(k, lp, kg);
}
// A turn: air swept past the frame, rising, then falling.
function whoosh(span: number) {
  const a = live();
  if (!a || !out) return;
  const t = a.currentTime + LEAD;
  const s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noise;
  s.loop = true;
  bp.type = 'bandpass';
  bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(260, t);
  bp.frequency.exponentialRampToValueAtTime(1500, t + span * 0.5);
  bp.frequency.exponentialRampToValueAtTime(380, t + span);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.3 * level(), t + span * 0.5);
  g.gain.linearRampToValueAtTime(0, t + span);
  s.connect(bp).connect(g).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + span + 0.05);
  track(s, bp, g);
}
// A landing: the frame knocks and every loose pin clacks once.
function thud() {
  const a = live();
  if (!a) return;
  knock(a, a.currentTime + LEAD, 1.1);
  clatter(40, 26, 40 * 16, 0.05);
}
// A shake: a dull knock of the frame, then a bright sizzle.
function rattle(span: number) {
  const a = live();
  if (!a || !out) return;
  const t = a.currentTime + LEAD;
  knock(a, t, 0.9);
  // The sizzle brightens as the wave crosses the board.
  const s = a.createBufferSource(), bp = a.createBiquadFilter(), sg = a.createGain();
  s.buffer = noise;
  s.loop = true;
  bp.type = 'bandpass';
  bp.Q.value = 0.8;
  bp.frequency.setValueAtTime(5200, t);
  bp.frequency.linearRampToValueAtTime(7800, t + span);
  sg.gain.setValueAtTime(0, t);
  sg.gain.linearRampToValueAtTime(0.06 * level(), t + 0.05);
  sg.gain.setTargetAtTime(0, t + span, 0.12);
  s.connect(bp).connect(sg).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + span + 0.8);
  track(s, bp, sg);
}

/* ---------- the grid: hex rows, one pin pitch apart ---------- */
const MAXN = 2600, TARGET = 2000, ROW = Math.sqrt(3) / 2;
// Heights are in pin pitches; at rest a little shaft shows.
const HMAX = 7, L0 = 0.3, HEAD_Z = 0.22;
// The frame: inner margin, border width, front lip.
const MARGIN = 0.8, BORDER = 2.1, LIP = 1, BEV = 0.2;
// Notch slot width and cap; the frame colour as OKLCH.
const NOTCH_W = 0.16, NOTCH_MAX = 160, FRAME_OKLCH: Lch = [0.7, 0.19, 45];
let cols = 0, rows = 0, N = 0, halfW = 0, halfH = 0;
const PX = new Float32Array(MAXN), PY = new Float32Array(MAXN);
const H = new Float32Array(MAXN), V = new Float32Array(MAXN), T = new Float32Array(MAXN), HP = new Float32Array(MAXN);
// B holds relief from the hand and the brushes.
// X holds relief from the typed letters.
const B = new Float32Array(MAXN), X = new Float32Array(MAXN);
// Per pin for the shader: occlusion, then neighbours' mean head height.
const SH = new Float32Array(MAXN * 2).fill(1);
const NB = new Int16Array(MAXN * 6), due = new Float64Array(MAXN), mode = new Uint8Array(MAXN), act = new Uint8Array(MAXN);
const SPRING = 0, FALL = 1, WAIT_FALL = 2, FADE = 3, WAIT_RISE = 4;
// Side 1 is the back: pins pushed out at the front sink in here.
const uSide = { value: 0 };
// Anodised heads take a thin-film hue that shifts with height.
const uAnod = { value: 0 }, uRamp: { value: Three.Color[] } = { value: [] };
// Ramp stops as OKLCH, from flat to RAMP_TOP pitches out.
const RAMP_TOP = 5;
const RAMP: Lch[] = [[0.86, 0.14, 72], [0.62, 0.19, 352], [0.52, 0.2, 296], [0.64, 0.17, 252], [0.8, 0.12, 196], [0.86, 0.15, 124]];
const disp = (i: number) => (uSide.value ? HMAX - H[i] : H[i]);

// Even rows sit a quarter pitch left, odd rows a quarter right.
const shift = (r: number) => (r & 1 ? 0.25 : -0.25);
// Nearest pin of a given grid, or -1 off the board.
function nearestIn(x: number, y: number, nc: number, nr: number) {
  const r = Math.round(((nr - 1) * ROW / 2 - y) / ROW);
  if (r < 0 || r >= nr) return -1;
  const c = Math.round(x + (nc - 1) / 2 - shift(r));
  return c < 0 || c >= nc ? -1 : r * nc + c;
}
const nearest = (x: number, y: number) => nearestIn(x, y, cols, rows);
function build(nc: number, nr: number) {
  // Old hand and brush relief carries over by position.
  const oc = cols, or = rows, old = N ? B.slice(0, N) : null;
  cols = nc; rows = nr; N = nc * nr;
  halfW = (nc - 1) / 2 + 0.25;
  halfH = ((nr - 1) * ROW) / 2;
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
    const i = r * nc + c;
    PX[i] = c - (nc - 1) / 2 + shift(r);
    PY[i] = halfH - r * ROW;
    const j = old ? nearestIn(PX[i], PY[i], oc, or) : -1;
    T[i] = H[i] = B[i] = old && j >= 0 ? old[j] : 0;
    X[i] = V[i] = 0;
    mode[i] = SPRING;
    act[i] = 0;
  }
  // Six neighbours per pin; -1 past the edge.
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
    const i = r * nc + c, k = i * 6, o = r & 1 ? 0 : -1;
    NB[k] = c > 0 ? i - 1 : -1;
    NB[k + 1] = c < nc - 1 ? i + 1 : -1;
    for (let s = 0; s < 4; s++) {
      const rr = r + (s < 2 ? -1 : 1), cc = c + o + (s & 1);
      NB[k + 2 + s] = rr >= 0 && rr < nr && cc >= 0 && cc < nc ? rr * nc + cc : -1;
    }
  }
  // The word sets again to fit the new grid.
  if (word || ground || relief) {
    ink();
    for (let i = 0; i < N; i++) T[i] = H[i] = target(i);
  }
  shade();
  place();
}
// Neighbours standing proud shade a pin and the foot of its shaft.
// A flipped board reads every pin from the back.
function shade() {
  const f = uSide.value ? -1 : 1, o = uSide.value ? HMAX : 0;
  for (let i = 0; i < N; i++) {
    let occ = 0, sum = 0, n = 0;
    for (let k = i * 6, e = k + 6; k < e; k++) {
      const j = NB[k];
      if (j < 0) continue;
      const d = f * (H[j] - H[i]) - 0.15;
      if (d > 0) occ += d;
      sum += o + f * H[j];
      n++;
    }
    SH[i * 2] = Math.max(0.34, 1 / (1 + 0.11 * occ));
    SH[i * 2 + 1] = L0 + sum / n;
  }
}

/* ---------- the opening relief: a hand pressed in from behind ---------- */
// Digits in palm widths: base x, base y, lean, length, radius, depth.
const DIGITS: [number, number, number, number, number, number][] = [
  [-0.31, 0.34, 9, 0.74, 0.1, 3.1],
  [-0.1, 0.38, 2, 0.86, 0.105, 3.3],
  [0.12, 0.36, -5, 0.78, 0.1, 3.1],
  [0.32, 0.28, -14, 0.6, 0.09, 2.8],
  [-0.4, -0.16, 52, 0.62, 0.125, 3],
];
// A rounded cross-section, like flesh pressed against pins.
const dome = (q: number) => (q < 1 ? (1 - q * q) ** 0.55 : 0);
// Distance to a segment, and how far along it the nearest point lies.
function seg(px: number, py: number, ax: number, ay: number, bx: number, by: number): Vec2 {
  const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
  return [Math.hypot(px - ax - dx * t, py - ay - dy * t), t];
}
function hand(u: number, v: number) {
  // The palm is a rounded square, slimmer toward the wrist.
  const a = 0.5 - 0.05 * clamp(-v / 0.5), q = ((Math.abs(u) / a) ** 2.8 + (Math.abs(v) / 0.5) ** 2.8) ** (1 / 2.8);
  let h = 3.4 * dome(q);
  for (const [bx, by, lean, len, rad, dep] of DIGITS) {
    const r = (lean * Math.PI) / 180, [d, t] = seg(u, v, bx, by, bx - Math.sin(r) * len, by + Math.cos(r) * len);
    // Fingertip pads press a little deeper.
    h = Math.max(h, dep * (0.9 + 0.14 * t) * dome(d / rad));
  }
  // The wrist fades out toward the board's edge.
  const [d, t] = seg(u, v, 0, -0.35, 0.03, -1.5);
  return Math.max(h, 2.6 * (1 - t) ** 1.6 * dome(d / 0.33));
}
function seedHand() {
  const bw = 2 * halfW, bh = 2 * halfH, port = bw < bh;
  const s = Math.min(0.42 * bh, 0.44 * bw), tilt = port ? -0.08 : -0.16;
  const cx = port ? 0.03 * bw : 0.15 * bw, cy = -0.4 * s, co = Math.cos(tilt), si = Math.sin(tilt);
  for (let i = 0; i < N; i++) {
    const x = PX[i] - cx, y = PY[i] - cy, h = hand((x * co + y * si) / s, (y * co - x * si) / s);
    // A hair of jitter keeps the print from looking machined.
    T[i] = B[i] = h > 0.02 ? Math.min(HMAX, h + (Math.random() - 0.5) * 0.08) : 0;
  }
}

/* ---------- the relief library: objects Shuffle presses in ---------- */
// A flat object: full depth inside, a rounded bevel e wide at the edge.
const slab = (d: number, dep: number, e: number) => (d < 0 ? dep * Math.min(1, -d / e) ** 0.5 : 0);
// Signed distance to a box of half sizes bx, by.
function box(px: number, py: number, bx: number, by: number) {
  const qx = Math.abs(px) - bx, qy = Math.abs(py) - by;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
}
const cap = (u: number, v: number, ax: number, ay: number, bx: number, by: number, r: number) => seg(u, v, ax, ay, bx, by)[0] - r;
// A face seen from the front, egg-shaped and wider at the brow.
function face(u: number, v: number) {
  const a = 0.48 - 0.1 * clamp(-v / 0.7), q = Math.hypot(u / a, (v - 0.02) / 0.68);
  let h = 2.7 * dome(q);
  // The ears sit at the sides; the neck runs down off the board.
  for (const sx of [-1, 1]) h = Math.max(h, 1.7 * dome(cap(u, v, sx * 0.47, 0.2, sx * 0.47, -0.02, 0) / 0.09));
  h = Math.max(h, 1.9 * dome(cap(u, v, 0, -0.55, 0, -1.4, 0) / 0.24));
  if (q >= 1) return h;
  // A brow ridge, then deep eye sockets under it.
  h += 0.5 * dome(cap(u, v, -0.3, 0.29, 0.3, 0.29, 0) / 0.1);
  for (const sx of [-1, 1]) h -= 1.4 * dome(Math.hypot(u - sx * 0.19, v - 0.15) / 0.14);
  for (const sx of [-1, 1]) h += 0.35 * dome(Math.hypot(u - sx * 0.24, v + 0.12) / 0.17);
  // The nose grows from the brow to a round tip.
  const [dn, tn] = seg(u, v, 0, 0.22, 0, -0.12);
  h += (0.4 + 1.1 * tn) * dome(dn / (0.07 + 0.05 * tn));
  // Full lips, parted by a dark slit.
  h += 0.6 * dome(cap(u, v, -0.14, -0.33, 0.14, -0.33, 0) / 0.08);
  h -= 0.9 * dome(cap(u, v, -0.15, -0.33, 0.15, -0.33, 0) / 0.035);
  return Math.max(0, h);
}
// A dinner fork: handle, neck, head and four tines.
function fork(u: number, v: number, e: number) {
  let d = Math.min(cap(u, v, 0, -1.05, 0, -0.15, 0.085), cap(u, v, 0, -0.2, 0, 0.12, 0.06));
  d = Math.min(d, box(u, v - 0.24, 0.27, 0.1) - 0.04);
  for (const x of [-0.24, -0.08, 0.08, 0.24]) d = Math.min(d, cap(u, v, x, 0.3, x, 0.95, 0.045));
  return slab(d, 2.6, e);
}
// A spur gear: eight chunky teeth on a rim, a sunken web, a hub and bore.
function gear(u: number, v: number, e: number) {
  const r = Math.hypot(u, v), a = Math.atan2(v, u);
  const d = Math.max(r - (0.58 + 0.18 * clamp(Math.cos(a * 8) * 2.2 + 0.5)), 0.17 - r);
  // The web between rim and hub sits lower than both.
  const web = r > 0.3 && r < 0.46 ? 1.2 : 0;
  return Math.max(0, slab(d, 2.6, e) - web * Math.min(1, (r - 0.3) / 0.03, (0.46 - r) / 0.03));
}
// An old key: a ring bow, a collar, a long shaft and a notched bit.
function key(u: number, v: number, e: number) {
  let d = Math.abs(Math.hypot(u, v - 0.62) - 0.26) - 0.085;
  d = Math.min(d, cap(u, v, 0, 0.36, 0, -0.95, 0.075), cap(u, v, -0.13, 0.28, 0.13, 0.28, 0.06));
  d = Math.min(d, Math.max(box(u - 0.2, v + 0.78, 0.14, 0.16), -box(u - 0.28, v + 0.78, 0.08, 0.05)));
  return slab(d, 2.4, e);
}
// k scales each object; y places it; tilt turns it; spin turns it at random.
const RELIEFS: Relief[] = [
  { f: hand, k: 1, y: -0.4, tilt: -0.16, mirror: true },
  { f: face, k: 1.12, y: 0.08, tilt: 0 },
  { f: fork, k: 1.15, y: 0, tilt: -0.6, mirror: true },
  { f: gear, k: 1.3, y: 0, tilt: 0, spin: true },
  { f: key, k: 1.1, y: 0.02, tilt: 0.7, mirror: true },
];
// The hand is on the board at load.
let relief: Relief | null = null, shown = 0, reliefTilt = 0, reliefFlip = 1;
// Read the relief as height under each pin, as ink() does for words.
function carve() {
  if (!relief) return;
  const bw = 2 * halfW, bh = 2 * halfH, s = Math.min(0.42 * bh, 0.44 * bw) * relief.k, e = 1.1 / s;
  const co = Math.cos(reliefTilt), si = Math.sin(reliefTilt), cy = relief.y * s, f = wordSide ? -1 : 1;
  for (let i = 0; i < N; i++) {
    const x = f * PX[i], y = PY[i] - cy, h = relief.f((reliefFlip * (x * co + y * si)) / s, (y * co - x * si) / s, e);
    X[i] = h > 0.02 ? Math.min(TEXT_D, h + grit(i)) : 0;
  }
}
// Shuffle presses a different object from behind, rising from below.
function shuffle() {
  if (!ready || flipT >= 0) return;
  let k;
  do k = (Math.random() * RELIEFS.length) | 0; while (k === shown);
  shown = k;
  relief = RELIEFS[k];
  reliefTilt = relief.spin ? Math.random() * TAU : relief.tilt + (Math.random() - 0.5) * 0.24;
  reliefFlip = relief.mirror && Math.random() < 0.5 ? -1 : 1;
  wordSide = uSide.value;
  ground = wordSide ? TEXT_D : 0;
  B.fill(0, 0, N);
  for (const b of brushes.values()) b.d = 0.6;
  setWord('', 0.5);
  stampSound();
}
// Pins rise into the print from the wrist up.
function intro() {
  seedHand();
  for (let i = 0; i < N; i++) {
    if (reduce || !T[i]) { H[i] = T[i]; continue; }
    H[i] = 0;
    mode[i] = WAIT_RISE;
    act[i] = 1;
    due[i] = simT + 0.15 + (0.55 * (PY[i] + halfH)) / (2 * halfH) + Math.random() * 0.06;
  }
  shade();
}

/* ---------- pins: friction holds them, a spring settles them ---------- */
const STEP = 1 / 240, G = 190, BOUNCE = 0.36, VSTOP = 3, KICK = 9;
let simT = 0, impN = 0, impMax = 0, impSum = 0;
function integrate() {
  // Reduced motion settles critically damped and faster.
  const w = reduce ? TAU * 9 : TAU * 5.5, kk = w * w, cc = 2 * (reduce ? 1 : 0.6) * w, fade = Math.exp(-STEP / 0.05);
  for (let i = 0; i < N; i++) {
    if (!act[i]) continue;
    let m = mode[i];
    if (m === WAIT_FALL || m === WAIT_RISE) {
      if (simT < due[i]) continue;
      // The jolt hops every pin forward before it drops.
      if (m === WAIT_FALL) { V[i] = Math.max(V[i], 0) + KICK * (0.5 + Math.random()); m = FALL; }
      else m = SPRING;
      mode[i] = m;
    }
    if (m === FALL) {
      V[i] -= G * STEP;
      H[i] += V[i] * STEP;
      if (H[i] <= 0) {
        H[i] = 0;
        const v = -V[i];
        if (v > VSTOP) {
          V[i] = v * BOUNCE;
          impN++;
          impSum += v;
          if (v > impMax) impMax = v;
        } else { V[i] = 0; mode[i] = SPRING; }
      }
    } else if (m === FADE) {
      H[i] *= fade;
      if (H[i] < 0.004) { H[i] = 0; mode[i] = SPRING; }
    } else {
      V[i] += (kk * (T[i] - H[i]) - cc * V[i]) * STEP;
      H[i] += V[i] * STEP;
      if (Math.abs(T[i] - H[i]) < 0.002 && Math.abs(V[i]) < 0.03) { H[i] = T[i]; V[i] = 0; act[i] = 0; }
    }
  }
  simT += STEP;
}

/* ---------- brushes: a soft round press from behind ---------- */
const brushes = new Map<number | string, Brush>(), R_MOUSE = 3.5, R_TOUCH = 4.2;
// Depth starts just past the pins under it, then grows while held.
function press(id: number | string, x: number, y: number, p: number, r: number) {
  const j = nearest(x, y);
  const b: Brush = { x, y, lx: x, ly: y, ox: 0, oy: 0, p, r, d: Math.min(HMAX, (j >= 0 ? T[j] : 0) + 1.1 * p) };
  brushes.set(id, b);
  // A tap lifts before the next frame, so it stamps at once.
  stamp(b);
  wake();
  return b;
}
// Holding longer pushes deeper, easing toward the pins' full travel.
function sculpt(dt: number) {
  for (const b of brushes.values()) {
    b.d += (HMAX - b.d) * (1 - Math.exp(-0.55 * b.p * dt));
    stamp(b);
  }
}
// A capsule from the last point to this one; brush relief never moves back.
function stamp(b: Brush) {
  const { x, y, lx, ly, r, d } = b, ex = x - lx, ey = y - ly, l2 = ex * ex + ey * ey || 1e-9, r2 = r * r;
  const r0 = Math.max(0, Math.floor((halfH - Math.max(y, ly) - r) / ROW));
  const r1 = Math.min(rows - 1, Math.ceil((halfH - Math.min(y, ly) + r) / ROW));
  const xa = Math.min(x, lx) - r + (cols - 1) / 2, xb = Math.max(x, lx) + r + (cols - 1) / 2;
  for (let row = r0; row <= r1; row++) {
    const s = shift(row), c0 = Math.max(0, Math.ceil(xa - s)), c1 = Math.min(cols - 1, Math.floor(xb - s));
    for (let c = c0, i = row * cols + c0; c <= c1; c++, i++) {
      const px = PX[i] - lx, py = PY[i] - ly, t = clamp((px * ex + py * ey) / l2);
      const qx = px - ex * t, qy = py - ey * t, q = (qx * qx + qy * qy) / r2;
      if (q >= 1) continue;
      const h = Math.min(HMAX, d * (1 - q) * (1 - q));
      if (h <= B[i]) continue;
      B[i] = h;
      if (h > T[i] + 1e-3) { T[i] = h; mode[i] = SPRING; act[i] = 1; }
    }
  }
  b.lx = x;
  b.ly = y;
}

/* ---------- shake: the pins drop back in a sweeping wave ---------- */
let joltAt = -9, flip = 1, joltDir = -1;
// The frame rattles sideways and dies out in about half a second.
const jolt = () => {
  const t = simT - joltAt;
  return t > 0.6 || reduce ? 0 : joltDir * 0.4 * Math.exp(-t / 0.12) * Math.sin(TAU * 7 * t);
};
// A knock sets the side: 1 is the screen's left edge, -1 its right.
function shake(side = 0) {
  if (!ready) return;
  // The wave starts at the knocked side; a knock pushes the frame away.
  flip = side ? side * (board ? board.scale.x : 1) : -flip;
  joltDir = side || -flip;
  word = '';
  ground = 0;
  relief = null;
  for (let i = 0; i < N; i++) {
    T[i] = B[i] = X[i] = 0;
    if (reduce) {
      // Reduced motion: the relief fades flat, with no wave.
      if (H[i] > 0) { mode[i] = FADE; act[i] = 1; }
      continue;
    }
    const u = (flip > 0 ? PX[i] + halfW : halfW - PX[i]) / (2 * halfW), v = (halfH - PY[i]) / (2 * halfH);
    due[i] = simT + 0.05 + 0.5 * (0.8 * u + 0.2 * v) + Math.random() * 0.05;
    mode[i] = WAIT_FALL;
    act[i] = 1;
  }
  if (!reduce) joltAt = simT;
  // Hands still pressing start again from shallow.
  for (const b of brushes.values()) b.d = 0.6;
  rattle(reduce ? 0.25 : 0.6);
  wake();
}

/* ---------- type: a word in B612, pressed in from behind ---------- */
// Letters stand TEXT_D pitches out of the face.
// The ink canvas has PPU pixels per pin pitch.
const TEXT_D = 4.4, PPU = 10, WORD_MAX = 14, FONT = '900 100px B612, sans-serif';
// Lines sit this many ems apart.
const PITCH = 0.98;
// Letters, digits and a few marks press; space stays the brush key.
const GLYPH = /^[\p{L}\p{N}!?&@#$%*+=.,:;'"/()<>-]$/u;
let word = '', wordSide = 0, ground = 0, inkCv: HTMLCanvasElement | null = null, inkCx: CanvasRenderingContext2D | null = null;
// A front word pushes letters out of a flat face.
// A back word first pushes the field to mid travel.
// Its letters then press out of the back from the front.
const target = (i: number) => Math.max(B[i], wordSide ? ground - X[i] : X[i]);
// A fixed hair of jitter per pin, so retyping does not twitch the face.
const grit = (i: number) => ((Math.imul(i + 1, 2654435761) >>> 0) / 4294967296 - 0.5) * 0.07;
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Equal runs of letters per line; the count with the biggest type wins.
function setting(text: string, wl: number, hl: number, cap: number) {
  const cx = inkCx;
  if (!cx) return null;
  cx.font = FONT;
  const capA = cx.measureText('H').actualBoundingBoxAscent;
  let best: TextSetting | null = null;
  for (let k = 1; k <= Math.min(3, text.length); k++) {
    const n = Math.ceil(text.length / k), lines: string[] = [];
    for (let s = 0; s < text.length; s += n) lines.push(text.slice(s, s + n));
    if (lines.length !== k) continue;
    const m = lines.map(l => cx.measureText(l));
    const w = Math.max(...m.map(q => q.actualBoundingBoxLeft + q.actualBoundingBoxRight));
    const asc = Math.max(capA, m[0].actualBoundingBoxAscent), desc = Math.max(0, m[k - 1].actualBoundingBoxDescent);
    const h = asc + desc + (k - 1) * PITCH * 100;
    const sc = Math.min(wl / w, hl / h, cap / capA);
    // An extra line must earn a clearly bigger size.
    if (!best || sc > best.sc * 1.04) best = { sc, lines, m, asc, h };
  }
  return best;
}
// Draw the word, then read its ink as height under each pin.
function ink() {
  X.fill(0, 0, N);
  if (relief) return carve();
  if (!word) return;
  const pad = 1, W = Math.ceil((2 * halfW + 2 * pad) * PPU), Hc = Math.ceil((2 * halfH + 2 * pad) * PPU);
  if (!inkCv) { inkCv = document.createElement('canvas'); inkCx = inkCv.getContext('2d', { willReadFrequently: true }); }
  const cx = inkCx;
  if (!cx) return;
  if (inkCv.width !== W || inkCv.height !== Hc) { inkCv.width = W; inkCv.height = Hc; }
  cx.clearRect(0, 0, W, Hc);
  const bw = 2 * halfW * PPU, bh = 2 * halfH * PPU;
  // One line keeps its capitals under 62 percent of the board.
  const L = setting(word, 0.9 * bw, 0.86 * bh, 0.62 * bh);
  if (!L) return;
  const { sc, lines, m, asc, h } = L;
  cx.save();
  cx.translate(W / 2, Hc / 2);
  cx.scale(sc, sc);
  cx.font = FONT;
  cx.fillStyle = '#fff';
  cx.textBaseline = 'alphabetic';
  cx.textAlign = 'left';
  lines.forEach((l, k) => {
    const q = m[k];
    cx.fillText(l, -(q.actualBoundingBoxRight - q.actualBoundingBoxLeft) / 2, -h / 2 + asc + k * PITCH * 100);
  });
  cx.restore();
  const px = cx.getImageData(0, 0, W, Hc).data;
  const at = (x: number, y: number) => {
    const ix = x | 0, iy = y | 0;
    return ix < 0 || iy < 0 || ix >= W || iy >= Hc ? 0 : px[(iy * W + ix) * 4 + 3];
  };
  // Seven taps over a pin head give soft shoulders on each stroke.
  const r = 0.36 * PPU, tap: Vec2[] = [[0, 0]];
  for (let k = 0; k < 6; k++) tap.push([r * Math.cos((k * TAU) / 6), r * Math.sin((k * TAU) / 6)]);
  // The back reads mirrored, so a word typed there samples flipped.
  const f = wordSide ? -1 : 1;
  for (let i = 0; i < N; i++) {
    const cx = (f * PX[i] + halfW + pad) * PPU, cy = (halfH + pad - PY[i]) * PPU;
    let a = 0;
    for (const [dx, dy] of tap) a += at(cx + dx, cy + dy);
    const v = smooth(0.1, 0.75, a / (7 * 255));
    X[i] = v > 0.01 ? Math.min(HMAX, v * TEXT_D + grit(i)) : 0;
  }
}
// Letter pins press out in a wave from below.
// Pins with nothing behind them drop back.
// Spread is how long the wave takes to cross the board.
function setWord(next: string, spread = 0.14) {
  word = next;
  ink();
  const lo = halfH, span = 2 * halfH;
  for (let i = 0; i < N; i++) {
    const t = target(i);
    if (Math.abs(t - T[i]) < 1e-3) continue;
    // Toward the viewer means out of the face in view.
    const out = wordSide ? t < T[i] : t > T[i], letter = X[i] > 0.05;
    T[i] = t;
    act[i] = 1;
    if (reduce) mode[i] = SPRING;
    else if (out && letter && Math.abs(V[i]) < 0.5) {
      mode[i] = WAIT_RISE;
      V[i] = 0;
      due[i] = simT + 0.02 + (spread * (PY[i] + lo)) / span + Math.random() * 0.035;
    } else if (!out && t === 0 && H[i] > 0.4) {
      // A pin with nothing behind it falls back and clacks.
      mode[i] = FALL;
      V[i] = Math.min(V[i], 0);
    } else mode[i] = SPRING;
  }
  wake();
}
// The first letter of a word clears the board for it.
function typeKey(ch: string) {
  if (!ready || flipT >= 0) return;
  if (!word || wordSide !== uSide.value) {
    relief = null;
    wordSide = uSide.value;
    ground = wordSide ? TEXT_D : 0;
    word = '';
    B.fill(0, 0, N);
    for (const b of brushes.values()) b.d = 0.6;
  } else if (word.length >= WORD_MAX) return;
  setWord(word + ch);
  stampSound();
}
function backKey() {
  if (!ready || flipT >= 0 || !word || wordSide !== uSide.value) return;
  setWord(word.slice(0, -1));
}
// A letter lands as a dull push on the back of the frame.
function stampSound() {
  const a = live();
  if (a) knock(a, a.currentTime + LEAD, 0.55);
}
// A late font sets the word again in B612.
document.fonts?.load(FONT).then(() => { if (word && ready) setWord(word); }).catch(() => {});

/* ---------- flip: the board turns over to show its back ---------- */
// Pins pushed out on one face sink in on the other.
const FLIP_S = 1.05;
let flipT = -1, flipDir = 1, swapped = false;
// Ease in and out, with a small wind-up and a small overshoot.
function swing(t: number) {
  const c = 1.1 * 1.525;
  return t < 0.5 ? ((2 * t) ** 2 * ((c + 1) * 2 * t - c)) / 2 : ((2 * t - 2) ** 2 * ((c + 1) * (2 * t - 2) + c) + 2) / 2;
}
// A drag sets the turn: 1 swings the board toward the right, -1 left.
function flipBoard(dir = 0) {
  if (!ready || flipT >= 0) return;
  brushes.clear();
  if (reduce) { turn(); thud(); draw(); wake(); return; }
  flipT = 0;
  swapped = false;
  flipDir = dir || -flipDir;
  backs(true);
  whoosh(FLIP_S);
  wake();
}
// The mirror shows the other face; heights now read from the back.
function turn() {
  if (!board || !hAttr || !sAttr) return;
  uSide.value = 1 - uSide.value;
  board.scale.x = uSide.value ? -1 : 1;
  shade();
  hAttr.needsUpdate = sAttr.needsUpdate = true;
  // The aim point keeps its place on screen.
  kb.x = -kb.x;
}
// Edge on, the face swaps for its mirror image.
function spin(dt: number) {
  if (flipT < 0 || !board) return;
  flipT = Math.min(1, flipT + dt / FLIP_S);
  const a = Math.PI * swing(flipT);
  if (!swapped && a >= Math.PI / 2) { turn(); swapped = true; }
  board.rotation.y = flipDir * (swapped ? a - Math.PI : a);
  // The board backs away while it turns; the near edge stays visible.
  board.position.z = -0.85 * halfW * Math.abs(Math.sin(a));
  if (flipT < 1) return;
  flipT = -1;
  board.rotation.y = 0;
  board.position.z = 0;
  backs(false);
  // The landing rattles the frame.
  joltAt = simT;
  thud();
}

/* ---------- rendering ---------- */
let THREE: ThreeModule | null = null, renderer: Three.WebGLRenderer | null = null, scene: Three.Scene | null = null, camera: Three.PerspectiveCamera | null = null, board: Three.Group | null = null, mark: Three.Mesh | null = null;
let shafts: Three.InstancedMesh | null = null, heads: Three.InstancedMesh | null = null, shaftsB: Three.InstancedMesh | null = null, headsB: Three.InstancedMesh | null = null, hAttr: Three.InstancedBufferAttribute | null = null, sAttr: Three.InstancedBufferAttribute | null = null;
let frameMesh: Three.Mesh<Three.BufferGeometry, Three.MeshStandardMaterial> | null = null, plate: Three.Mesh | null = null, notches: Three.InstancedMesh | null = null;
// Back pins show only while the board turns.
const backs = (on: boolean) => { if (shaftsB && headsB) shaftsB.visible = headsB.visible = on; };
let ray: Three.Raycaster | null = null, ndc: Three.Vector2 | null = null, tmp: Three.Vector3 | null = null, ready = false, kbd = false;
// The camera looks down 24 degrees onto the upright board.
const EL = (24 * Math.PI) / 180, FOV = 26;
// The rig keeps the fitted view; the cursor wobbles it, the wheel backs it off.
const rig = { d: 150, ty: 0, yaw: 0, pitch: 0, zoom: 1, tyaw: 0, tpitch: 0, tzoom: 1 };
const WOBBLE_YAW = 0.07, WOBBLE_PITCH = 0.045, ZOOM_MAX = 1.3;
let lowDpr = false;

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
// Counter-clockwise rounded rectangle from half sizes.
function rounded<T extends Three.Path>(p: T, w: number, h: number, r: number): T {
  p.moveTo(-w + r, -h);
  p.lineTo(w - r, -h);
  p.absarc(w - r, -h + r, r, -Math.PI / 2, 0);
  p.lineTo(w, h - r);
  p.absarc(w - r, h - r, r, 0, Math.PI / 2);
  p.lineTo(-w + r, h);
  p.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI);
  p.lineTo(-w, -h + r);
  p.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
  return p;
}
// Pins take their grid spots; the frame and plate refit around them.
function place() {
  const nMesh = notches;
  if (!THREE || !shafts || !heads || !shaftsB || !headsB || !hAttr || !sAttr || !frameMesh || !plate || !nMesh) return;
  const M = shafts.instanceMatrix.array;
  for (let i = 0; i < N; i++) { M[i * 16 + 12] = PX[i]; M[i * 16 + 13] = PY[i]; }
  shafts.instanceMatrix.needsUpdate = true;
  shafts.count = heads.count = shaftsB.count = headsB.count = N;
  hAttr.needsUpdate = sAttr.needsUpdate = true;
  const iw = halfW + MARGIN, ih = halfH + MARGIN, shape = rounded(new THREE.Shape(), iw + BORDER, ih + BORDER, 1.5);
  // The bevel narrows the hole, so it starts a bevel wider.
  shape.holes.push(rounded(new THREE.Path(), iw + BEV, ih + BEV, 0.6));
  // The frame is equally deep on both faces of the plate.
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 2 * LIP - 2 * BEV, bevelEnabled: true, bevelThickness: BEV, bevelSize: BEV, bevelSegments: 3, curveSegments: 10,
  });
  g.translate(0, 0, BEV - LIP);
  frameMesh.geometry.dispose();
  frameMesh.geometry = g;
  plate.geometry.dispose();
  plate.geometry = new THREE.PlaneGeometry(2 * iw + 0.6, 2 * ih + 0.6);
  // Ruler notches cut the lip every 5 pins; every 10th runs long.
  // Each slot passes through the frame, so both faces show it.
  const m = new THREE.Matrix4(), at = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  let n = 0;
  const cut = (x: number, y: number, w: number, h: number) => { if (n < NOTCH_MAX) nMesh.setMatrixAt(n++, m.compose(at.set(x, y, 0), q, sc.set(w, h, 2 * LIP + 0.006))); };
  const len = (k: number) => (k % 2 ? 0.7 : 1.25);
  for (let k = -Math.floor(halfW / 5); 5 * k <= halfW; k++) {
    const y = ih + BEV + len(k) / 2;
    cut(5 * k, y, NOTCH_W, len(k));
    cut(5 * k, -y, NOTCH_W, len(k));
  }
  for (let k = -Math.floor(halfH / (5 * ROW)); 5 * k * ROW <= halfH; k++) {
    const x = iw + BEV + len(k) / 2;
    cut(x, 5 * k * ROW, len(k), NOTCH_W);
    cut(-x, 5 * k * ROW, len(k), NOTCH_W);
  }
  nMesh.count = n;
  nMesh.instanceMatrix.needsUpdate = true;
}
function aimCam(d: number, ty: number, yaw = 0, pitch = 0) {
  if (!camera) return;
  const el = EL + pitch;
  camera.position.set(d * Math.cos(el) * Math.sin(yaw), ty + d * Math.sin(el), d * Math.cos(el) * Math.cos(yaw));
  camera.lookAt(0, ty, 0);
  camera.updateMatrixWorld();
}
function bounds(pts: Three.Vector3[]): [number, number, number, number] {
  if (!tmp || !camera) return [0, 0, 0, 0];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pts) {
    tmp.copy(p).project(camera);
    x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x);
    y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y);
  }
  return [x0, x1, y0, y1];
}
// The frame keeps this margin where no bar part stands.
const CLEAR_MIN = 38;
// The last fit's strips show if a bar change needs a refit.
let clear: [number, number] = [0, 0];
// Pixels the bar takes from the top and the foot of the stage.
function rowsClear(): [number, number] {
  const c = ui.cover();
  return [Math.max(CLEAR_MIN, c.top) + 4, Math.max(CLEAR_MIN, c.bottom) + 4];
}
// The grid follows the panel's shape; the camera backs off until the frame fits.
function fit(w: number, h: number) {
  if (!THREE || !camera) return;
  const A = (w / h) * 0.92;
  let nr = Math.round(Math.sqrt(TARGET / (A * ROW))), nc = Math.round(TARGET / nr);
  nc = clamp(nc, 16, 72);
  nr = clamp(nr, 16, 72);
  while (nc * nr > MAXN) nr--;
  if (!N || Math.abs(nc - cols) > 1 || Math.abs(nr - rows) > 1) build(nc, nr);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const fw = halfW + MARGIN + BORDER + BEV, fh = halfH + MARGIN + BORDER + BEV, pts: Three.Vector3[] = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) for (const z of [-LIP, LIP]) pts.push(new THREE.Vector3(sx * fw, sy * fh, z));
    pts.push(new THREE.Vector3(sx * halfW, -halfH, L0 + HMAX + HEAD_Z));
  }
  // The frame is a control, so it stays clear of the bar.
  clear = rowsClear();
  const [top, bot] = clear, padT = (2 * top) / h, padB = (2 * bot) / h;
  const span = 1.94 - padT - padB, mid = (padB - padT) / 2 - 0.03;
  let d = 150, ty = 0;
  for (let it = 0; it < 4; it++) {
    let lo = 20, hi = 3000;
    for (let k = 0; k < 30; k++) {
      d = (lo + hi) / 2;
      aimCam(d, ty);
      const [x0, x1, y0, y1] = bounds(pts);
      if (Math.max(-x0, x1) <= 0.95 && y1 - y0 <= span) hi = d; else lo = d;
    }
    d = hi;
    aimCam(d, ty);
    // Recentre: an NDC offset becomes a shift along the board.
    const [, , y0, y1] = bounds(pts);
    ty += (((y0 + y1) / 2 - mid) * d * Math.tan((FOV * Math.PI) / 360)) / Math.cos(EL);
  }
  rig.d = d;
  rig.ty = ty;
  pose();
  camera.near = Math.max(1, d - 90);
  camera.far = d * ZOOM_MAX + 90;
  camera.updateProjectionMatrix();
}
const pose = () => aimCam(rig.d * rig.zoom, rig.ty, rig.yaw, rig.pitch);
// The rig eases toward its targets; true while it still moves.
function ease(dt: number) {
  const k = 1 - Math.exp(-dt / 0.16);
  const gap = Math.abs(rig.tyaw - rig.yaw) + Math.abs(rig.tpitch - rig.pitch) + Math.abs(rig.tzoom - rig.zoom);
  if (gap < 1e-4) return false;
  rig.yaw += (rig.tyaw - rig.yaw) * k;
  rig.pitch += (rig.tpitch - rig.pitch) * k;
  rig.zoom += (rig.tzoom - rig.zoom) * k;
  pose();
  return true;
}
function draw(dirty = true) {
  if (!hAttr || !sAttr || !board || !mark || !renderer || !scene || !camera) return;
  if (dirty) hAttr.needsUpdate = sAttr.needsUpdate = true;
  board.position.x = jolt();
  mark.visible = kbd;
  if (kbd) {
    const j = nearest(kb.x, kb.y);
    mark.position.set(kb.x, kb.y, L0 + HEAD_Z + 0.3 + (j >= 0 ? disp(j) : 0));
    mark.scale.setScalar(brushes.has('key') ? 0.86 : 1);
  }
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
  const raw = Math.max(0, (ms - last) / 1000), dt = Math.min(raw, 1 / 30);
  last = ms;
  // Sustained slow frames drop the pixel ratio to 1.
  if (!lowDpr) {
    slow = raw > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 20) { lowDpr = true; dispatchEvent(new Event('perf-low')); }
  }
  steer(dt);
  const swaying = ease(dt);
  spin(dt);
  sculpt(dt);
  HP.set(H.subarray(0, N));
  acc += dt;
  const n = Math.min(8, Math.floor(acc / STEP));
  acc = n === 8 ? 0 : acc - n * STEP;
  impN = impSum = impMax = 0;
  for (let k = 0; k < n; k++) integrate();
  let movers = 0, sp = 0, awake = 0;
  for (let i = 0; i < N; i++) {
    const s = Math.abs(H[i] - HP[i]);
    if (s > 0.6 * dt) { movers++; sp += s; }
    awake += act[i];
  }
  const dirty = movers > 0 || awake > 0;
  if (dirty) shade();
  tokens = Math.min(BURST, tokens + RATE * dt);
  shimmer(movers, movers && dt ? sp / movers / dt : 0, dt);
  clatter(impN, impMax, impSum, dt);
  draw(dirty);
  const busy = swaying || awake || brushes.size || kb.keys.size || simT - joltAt < 0.6 || flipT >= 0;
  quiet = busy ? 0 : quiet + 1;
  if (quiet < 4) {
    if (onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  } else rest();
}

/* ---------- input ---------- */
function force(e: PointerEvent) {
  // Mouse buttons report 0.5; pens and some screens report real force.
  const p = e.pressure;
  return e.pointerType === 'mouse' || !p || p === 0.5 ? 1 : clamp(0.35 + 1.3 * p, 0.35, 1.65);
}
function rayAt(e: PointerEvent) {
  if (!ndc || !ray || !camera) throw new Error('Renderer is not initialized');
  const r = panel.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(ndc, camera);
  return ray.ray;
}
// Where a ray meets the plate, in the board's own terms.
function onPlate(rr: Three.Ray): Vec2 {
  if (!board) return [0, 0];
  const o = rr.origin, d = rr.direction, t = -o.z / d.z;
  return [(o.x + d.x * t - board.position.x) * board.scale.x, o.y + d.y * t];
}
// Where a ray first touches the pin heads, marching down from the top.
function march(rr: Three.Ray): Vec2 | null {
  if (!board) return null;
  const o = rr.origin, d = rr.direction, top = L0 + HMAX + HEAD_Z + 0.5;
  for (let k = 0; k <= 48; k++) {
    const z = top * (1 - k / 48), t = (z - o.z) / d.z, x = (o.x + d.x * t - board.position.x) * board.scale.x, y = o.y + d.y * t;
    const j = nearest(x, y);
    if (j >= 0 && z <= L0 + HEAD_Z + disp(j)) return [x, y];
  }
  return null;
}
const onPins = (rr: Three.Ray): Vec2 => march(rr) || onPlate(rr);
// The grab zone runs past the frame's edge, so a finger finds it.
const GRAB_PAD = 1.6;
// Where a ray meets the frame's front face, as screen x; null off the frame.
// A pin standing in front of the frame wins the press.
function onFrame(rr: Three.Ray) {
  if (!board) return null;
  const o = rr.origin, d = rr.direction, t = (LIP - o.z) / d.z;
  const x = o.x + d.x * t - board.position.x, y = o.y + d.y * t;
  const ax = Math.abs(x), ay = Math.abs(y), iw = halfW + MARGIN, ih = halfH + MARGIN;
  const ow = iw + BORDER + BEV + GRAB_PAD, oh = ih + BORDER + BEV + GRAB_PAD;
  if (ax > ow || ay > oh || (ax < iw && ay < ih) || march(rr)) return null;
  return x;
}
// A click on the frame shakes the pins flat.
// A sideways drag on the frame turns the board over.
const KNOCK_MOVE = 8, TURN_DRAG = 28;
let grab: GrabState | null = null;
function grabMove(e: PointerEvent) {
  if (!grab || grab.id !== e.pointerId || grab.done) return;
  const dx = e.clientX - grab.x0, dy = e.clientY - grab.y0;
  grab.moved = Math.max(grab.moved, Math.hypot(dx, dy));
  if (Math.abs(dx) < TURN_DRAG || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
  grab.done = true;
  flipBoard(Math.sign(dx));
}
function grabEnd(e: PointerEvent) {
  if (!grab || grab.id !== e.pointerId) return;
  if (e.type === 'pointerup' && !grab.done && grab.moved < KNOCK_MOVE) shake(grab.side);
  grab = null;
  panel.classList.remove('grabbing');
}
// The frame warms and the cursor opens over it.
let overFrame = false;
function hover(on: boolean) {
  if (on === overFrame) return;
  overFrame = on;
  panel.classList.toggle('on-frame', on);
  if (frameMesh) frameMesh.material.emissiveIntensity = on ? 0.16 : 0;
  draw(false);
}
// The press lands on the pin you see, then follows the pointer without drifting.
function begin(e: PointerEvent) {
  const rr = rayAt(e), [px, py] = onPlate(rr), [sx, sy] = onPins(rr);
  const b = press(e.pointerId, sx, sy, force(e), e.pointerType === 'touch' ? R_TOUCH : R_MOUSE);
  b.ox = sx - px;
  b.oy = sy - py;
}
// A touch waits a moment; a second finger in time makes it a pinch.
const PINCH_WAIT = 90;
const fingers = new Map<number, PointerEvent>();
let pend: { id: number; timer: number } | null = null, pinch: { d0: number; z0: number } | null = null;
const spread = () => { const [a, b] = fingers.values(); return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1; };
panel.addEventListener('pointerdown', e => {
  if (!ready || flipT >= 0 || (e.pointerType === 'mouse' && e.button !== 0)) return;
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  const fx = grab || fingers.size ? null : onFrame(rayAt(e));
  if (fx !== null) {
    grab = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: 0, done: false, side: fx < 0 ? 1 : -1 };
    panel.classList.add('grabbing');
    return;
  }
  if (e.pointerType !== 'touch') return begin(e);
  fingers.set(e.pointerId, e);
  if (fingers.size === 2 && pend) {
    clearTimeout(pend.timer);
    pend = null;
    pinch = { d0: spread(), z0: rig.tzoom };
    return;
  }
  if (pinch) return;
  const id = e.pointerId;
  pend = { id, timer: setTimeout(() => { pend = null; const f = fingers.get(id); if (f) begin(f); }, PINCH_WAIT) };
});
// Fingers pinched together back the camera off.
panel.addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId)) return;
  fingers.set(e.pointerId, e);
  if (!pinch || fingers.size < 2) return;
  rig.tzoom = clamp((pinch.z0 * pinch.d0) / spread(), 1, ZOOM_MAX);
  wake();
});
// A finger that lifts while waiting still taps the pins.
function release(e: PointerEvent) {
  const f = fingers.get(e.pointerId);
  if (!f || !fingers.delete(e.pointerId)) return;
  if (pend && pend.id === e.pointerId) { clearTimeout(pend.timer); pend = null; if (e.type === 'pointerup') begin(f); }
  if (pinch && fingers.size < 2) pinch = null;
}
(['pointerup', 'pointercancel'] satisfies ('pointerup' | 'pointercancel')[]).forEach(t => panel.addEventListener(t, release));
(['pointerup', 'pointercancel', 'lostpointercapture'] satisfies ('pointerup' | 'pointercancel' | 'lostpointercapture')[]).forEach(t => panel.addEventListener(t, grabEnd));
panel.addEventListener('pointermove', e => {
  grabMove(e);
  if (e.pointerType === 'mouse' && ready && !grab && !brushes.size) hover(flipT < 0 && onFrame(rayAt(e)) !== null);
});
panel.addEventListener('pointermove', e => {
  const b = brushes.get(e.pointerId);
  if (!b) return;
  const [px, py] = onPlate(rayAt(e));
  b.x = px + b.ox;
  b.y = py + b.oy;
  b.p = force(e);
  wake();
});
function lift(e: PointerEvent) { if (brushes.delete(e.pointerId)) wake(); }
// A mouse over the board sways the camera a little; a press holds it still.
panel.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || reduce || brushes.size || !ready) return;
  const r = panel.getBoundingClientRect();
  rig.tyaw = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1) * WOBBLE_YAW;
  rig.tpitch = clamp(1 - ((e.clientY - r.top) / r.height) * 2, -1, 1) * WOBBLE_PITCH;
  wake();
});
panel.addEventListener('pointerleave', e => {
  if (e.pointerType !== 'mouse') return;
  rig.tyaw = rig.tpitch = 0;
  if (ready) hover(false);
  wake();
});
// Tilting a phone sways the camera; the rest pose drifts to how it is held.
const TILT_FULL = 20;
let tiltRest: number[] | null = null, tiltAsked = false;
function tilt(e: DeviceOrientationEvent) {
  if (reduce || !ready || e.beta == null || e.gamma == null) return;
  // A sideways screen swaps the two tilt axes.
  const a = screen.orientation?.angle ?? window.orientation ?? 0;
  const side = a === 90 ? [e.beta, -e.gamma] : a === -90 || a === 270 ? [-e.beta, e.gamma] : [e.gamma, e.beta];
  if (!tiltRest) tiltRest = side.slice();
  tiltRest[0] += (side[0] - tiltRest[0]) * 0.01;
  tiltRest[1] += (side[1] - tiltRest[1]) * 0.01;
  const yaw = clamp((side[0] - tiltRest[0]) / TILT_FULL, -1, 1) * WOBBLE_YAW;
  const pitch = clamp((tiltRest[1] - side[1]) / TILT_FULL, -1, 1) * WOBBLE_PITCH;
  // Small changes wait, so a still phone lets the loop sleep.
  if (Math.abs(yaw - rig.tyaw) + Math.abs(pitch - rig.tpitch) < 0.002) return;
  rig.tyaw = yaw;
  rig.tpitch = pitch;
  wake();
}
// iOS asks for motion access on the first touch; others listen at once.
function listenTilt() {
  if (tiltAsked || typeof DeviceOrientationEvent === 'undefined') return;
  tiltAsked = true;
  const ask = (DeviceOrientationEvent as DeviceOrientationPermission).requestPermission;
  if (typeof ask !== 'function') return addEventListener('deviceorientation', tilt);
  ask.call(DeviceOrientationEvent).then(r => { if (r === 'granted') addEventListener('deviceorientation', tilt); }).catch(() => {});
}
addEventListener('pointerup', e => { if (e.pointerType === 'touch') listenTilt(); }, { passive: true });
// Wheel or pinch backs the camera off; at a limit the page scrolls on.
panel.addEventListener('wheel', e => {
  if (!ready) return;
  const z = clamp(rig.tzoom * Math.exp(e.deltaY * (e.ctrlKey ? 0.006 : 0.0015)), 1, ZOOM_MAX);
  if (Math.abs(z - rig.tzoom) < 1e-4) return;
  e.preventDefault();
  rig.tzoom = z;
  wake();
}, { passive: false });
panel.addEventListener('pointerup', lift);
panel.addEventListener('pointercancel', lift);
panel.addEventListener('lostpointercapture', lift);
panel.addEventListener('contextmenu', e => e.preventDefault());

// Keyboard: a press point steered by arrows, Space pushes.
const kb = { x: 0, y: 0, keys: new Map<string, number>() };
const DIRS: Record<string, Vec2> = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
// Arrows follow the screen, so the mirrored back turns x around.
function moveKb(dx: number, dy: number) {
  kb.x = clamp(kb.x + dx * (board ? board.scale.x : 1), -halfW, halfW);
  kb.y = clamp(kb.y + dy, -halfH, halfH);
  const b = brushes.get('key');
  if (b) { b.x = kb.x; b.y = kb.y; }
}
// A tap steps one pitch; holding glides after a short pause.
function steer(dt: number) {
  if (!kb.keys.size) return;
  const now = performance.now();
  let dx = 0, dy = 0;
  for (const [k, t] of kb.keys) if (now - t > 160) { dx += DIRS[k][0]; dy += DIRS[k][1]; }
  if (!dx && !dy) return;
  const s = (15 * dt) / Math.hypot(dx, dy);
  moveKb(dx * s, dy * s);
}
// The aim ring shows only for keyboard focus.
panel.addEventListener('focus', () => { kbd = panel.matches(':focus-visible'); if (ready) draw(false); });
panel.addEventListener('blur', () => {
  kbd = false;
  kb.keys.clear();
  brushes.delete('key');
  if (ready) { draw(false); wake(); }
});
panel.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || !ready) return;
  const k = e.key;
  if (DIRS[k]) {
    e.preventDefault();
    kbd = true;
    if (!e.repeat && !kb.keys.has(k)) { kb.keys.set(k, performance.now()); moveKb(...DIRS[k]); }
    wake();
  } else if (k === ' ') {
    e.preventDefault();
    kbd = true;
    if (!e.repeat && !brushes.has('key') && flipT < 0) press('key', kb.x, kb.y, 1, R_MOUSE);
    wake();
  }
});
panel.addEventListener('keyup', e => {
  if (DIRS[e.key]) { kb.keys.delete(e.key); wake(); }
  else if (e.key === ' ' && brushes.delete('key')) wake();
});
// Typing presses letters; Enter flips; Escape shakes flat.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  const t = e.target as Element | null;
  // Keys inside a shell sheet belong to the sheet.
  if (t?.closest?.('input, textarea, select, [contenteditable]')) return;
  const k = e.key;
  if (k === 'Escape') {
    if (!e.repeat) shake();
  } else if (k === 'Enter') {
    // A focused button or link keeps its own Enter.
    if (t?.closest?.('button, a, summary')) return;
    e.preventDefault();
    if (!e.repeat) flipBoard();
  } else if (k === 'Backspace') {
    e.preventDefault();
    backKey();
  } else if (GLYPH.test(k)) {
    e.preventDefault();
    typeKey(k);
  }
});
function setFinish(v: string) {
  uAnod.value = v === 'anodised' ? 1 : 0;
  try { localStorage.setItem(FINISH_KEY, v); } catch (err) { /* storage is optional */ }
  if (ready) draw(false);
}
uAnod.value = savedFinish === 'anodised' ? 1 : 0;
sound.onChange(on => {
  if (on) audio();
  else if (ac) ac.suspend()?.catch(() => {});
});
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }).observe(panel);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

/* ---------- start: WebGL setup in idle slices ---------- */
// Reads the --focus token as OKLCH; a fixed cyan backs it up.
function focusRgb() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--focus');
  const m = v.match(/oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/);
  return m ? oklchRgb(parseFloat(m[1]) / (m[2] ? 100 : 1), +m[3], +m[4]) : oklchRgb(0.84, 0.13, 205);
}
function failed() {
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls();
}
// Nearer pins catch more of the front lamp.
const LAMP = 'mix(0.7, 1.14, smoothstep(0.0, 5.0, pinP))';
// pinP is how far a pin stands out of the face in view.
// Back pins stand out by the rest of their travel.
const pinP = (back: boolean) => `float pinP = ${back ? `mix(${HMAX.toFixed(1)} - pinH, pinH, uSide)` : `mix(pinH, ${HMAX.toFixed(1)} - pinH, uSide)`};`;
const ATTRS = 'uniform float uSide;\nattribute float pinH;\nattribute vec2 pinS;\n';
// Shafts stretch from the plate to the head; pinH is the push.
const patchShaft = (back: boolean) => (s: Three.WebGLProgramParametersWithUniforms) => {
  s.uniforms.uSide = uSide;
  s.vertexShader = ATTRS + 'varying vec2 vS;\nvarying float vZ;\n' + s.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>\n${pinP(back)}\ntransformed.z *= ${(L0 + 0.06).toFixed(3)} + pinP;\n`
      + (back ? 'vS = vec2(0.8, -100.0);' : `vS = vec2(pinS.x * ${LAMP}, pinS.y);`) + '\nvZ = transformed.z;',
  );
  // Shaft feet below the neighbours' heads sit in shadow.
  s.fragmentShader = 'varying vec2 vS;\nvarying float vZ;\n' + s.fragmentShader.replace(
    '#include <opaque_fragment>',
    'outgoingLight *= vS.x * mix(0.2, 1.0, smoothstep(vS.y - 1.6, vS.y + 0.5, vZ));\n#include <opaque_fragment>',
  );
};
// The thin-film ramp blends its stops by how far a pin stands out.
const ANOD = `uniform float uAnod;
uniform vec3 uRamp[${RAMP.length}];
vec3 anod(float p) {
  float t = clamp(p / ${RAMP_TOP.toFixed(1)}, 0.0, 1.0) * ${(RAMP.length - 1).toFixed(1)};
  vec3 c = uRamp[0];
  for (int k = 0; k < ${RAMP.length - 1}; k++) c = mix(c, uRamp[k + 1], clamp(t - float(k), 0.0, 1.0));
  return c;
}
`;
// Front heads ride on the shaft; back heads hang below the plate.
const patchHead = (back: boolean) => (s: Three.WebGLProgramParametersWithUniforms) => {
  s.uniforms.uSide = uSide;
  s.uniforms.uAnod = uAnod;
  s.uniforms.uRamp = uRamp;
  s.vertexShader = ATTRS + 'varying float vAO;\nvarying float vP;\n' + s.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>\n${pinP(back)}\ntransformed.z ${back ? '-=' : '+='} ${L0.toFixed(3)} + pinP;\nvP = pinP;\nvAO = ${back ? '0.8' : `pinS.x * ${LAMP}`};`,
  );
  s.fragmentShader = `varying float vAO;\nvarying float vP;\n${ANOD}` + s.fragmentShader.replace(
    '#include <opaque_fragment>',
    'outgoingLight *= vAO;\n#include <opaque_fragment>',
  ).replace(
    '#include <color_fragment>',
    '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, anod(vP), uAnod);',
  );
};
// A copy mirrored through the plate, with its winding put right.
function mirrorZ(g: Three.BufferGeometry) {
  g = g.clone().scale(1, 1, -1);
  if (!g.index) throw new Error('Geometry has no index');
  const ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  return g;
}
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
    r = new three.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer = r;
  } catch (err) {
    console.error(err);
    return failed();
  }
  r.toneMapping = three.NeutralToneMapping;
  r.setClearColor(0x000000, 0);
  const canvas = r.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  const sc = new three.Scene();
  const cam = new three.PerspectiveCamera(FOV, 16 / 9, 1, 2000);
  scene = sc;
  camera = cam;
  ray = new three.Raycaster();
  ndc = new three.Vector2();
  tmp = new three.Vector3();
  await idle();

  // A dim wall behind the viewer gives the chrome dark centres and bright rims.
  const room = new RoomEnvironment();
  const wall = new three.Mesh(new three.PlaneGeometry(24, 22), new three.MeshBasicMaterial({ color: 0x1a1c21 }));
  wall.position.set(0, 9, 14.4);
  wall.rotation.y = Math.PI;
  room.add(wall);
  const pm = new three.PMREMGenerator(r);
  sc.environment = pm.fromScene(room, 0.03).texture;
  room.dispose();
  pm.dispose();
  // The key light sits up and left in front; nearer pins catch more.
  sc.environmentIntensity = 0.72;
  const key = new three.SpotLight(0xfff4e8, 1700, 0, 0.75, 0.9, 1.6);
  key.position.set(-28, 52, 64);
  sc.add(key, key.target);
  await idle();

  const bd = new three.Group();
  board = bd;
  sc.add(bd);
  plate = new three.Mesh(
    new three.PlaneGeometry(1, 1),
    new three.MeshStandardMaterial({ color: 0x0e1013, metalness: 0.3, roughness: 0.78 }),
  );
  // The frame is a jig powder-coated in safety orange.
  const [or, og, ob] = oklchRgb(...FRAME_OKLCH);
  frameMesh = new three.Mesh(
    new three.BufferGeometry(),
    new three.MeshStandardMaterial({
      color: new three.Color().setRGB(or, og, ob, three.SRGBColorSpace), metalness: 0.05, roughness: 0.55,
      // The emissive term lights up only while the pointer is over the frame.
      emissive: new three.Color().setRGB(or, og, ob, three.SRGBColorSpace), emissiveIntensity: 0,
    }),
  );
  // Notches are cut gaps, so they show the dark of the slot.
  notches = new three.InstancedMesh(new three.BoxGeometry(1, 1, 1), new three.MeshBasicMaterial({ color: 0x0b0c0f }), NOTCH_MAX);
  notches.frustumCulled = false;
  bd.add(plate, frameMesh, notches);

  // Slim brushed-steel shafts, one unit long before stretching.
  const small = Math.min(innerWidth, innerHeight) < 700;
  const shaftGeo = new three.CylinderGeometry(0.07, 0.07, 1, 6, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  // Domed chrome heads with a narrow rim, turned on a lathe.
  const prof: Vec2[] = [[0.1, -0.04], [0.44, -0.04], [0.45, -0.01], [0.45, 0.02]];
  for (let k = 1; k <= 6; k++) { const a = (k / 6) * (Math.PI / 2); prof.push([0.44 * Math.cos(a), 0.03 + (HEAD_Z - 0.03) * Math.sin(a)]); }
  const headGeo = new three.LatheGeometry(prof.map(([rad, z]) => new three.Vector2(rad, z)), small ? 12 : 18).rotateX(Math.PI / 2);
  // The back pins are mirror copies; they show only mid-turn.
  const shaftGeoB = mirrorZ(shaftGeo), headGeoB = mirrorZ(headGeo);
  hAttr = new three.InstancedBufferAttribute(H, 1).setUsage(three.DynamicDrawUsage);
  sAttr = new three.InstancedBufferAttribute(SH, 2).setUsage(three.DynamicDrawUsage);
  for (const g of [shaftGeo, headGeo, shaftGeoB, headGeoB]) { g.setAttribute('pinH', hAttr); g.setAttribute('pinS', sAttr); }
  uRamp.value = RAMP.map(c => { const [cr, cg, cb] = oklchRgb(...c); return new three.Color().setRGB(cr, cg, cb, three.SRGBColorSpace); });
  const metal = (color: number, roughness: number, patch: (s: Three.WebGLProgramParametersWithUniforms) => void, keyName: string) => {
    const m = new three.MeshStandardMaterial({ color, metalness: 1, roughness });
    m.onBeforeCompile = patch;
    // Each variant needs its own program.
    m.customProgramCacheKey = () => keyName;
    return m;
  };
  shafts = new three.InstancedMesh(shaftGeo, metal(0xb4b8bf, 0.36, patchShaft(false), 'shaft'), MAXN);
  heads = new three.InstancedMesh(headGeo, metal(0xe6e8ec, 0.09, patchHead(false), 'head'), MAXN);
  shaftsB = new three.InstancedMesh(shaftGeoB, metal(0xb4b8bf, 0.36, patchShaft(true), 'shaft-back'), MAXN);
  headsB = new three.InstancedMesh(headGeoB, metal(0xe6e8ec, 0.09, patchHead(true), 'head-back'), MAXN);
  // All four meshes share one set of grid spots.
  heads.instanceMatrix = shaftsB.instanceMatrix = headsB.instanceMatrix = shafts.instanceMatrix;
  for (const m of [shafts, heads, shaftsB, headsB]) m.frustumCulled = false;
  bd.add(shafts, heads, shaftsB, headsB);
  // The keyboard aim ring takes the --focus token colour.
  const [fr, fg, fb] = focusRgb();
  mark = new three.Mesh(
    new three.RingGeometry(R_MOUSE - 0.22, R_MOUSE, 64),
    new three.MeshBasicMaterial({
      color: new three.Color().setRGB(fr, fg, fb, three.SRGBColorSpace),
      toneMapped: false, depthTest: false, depthWrite: false, transparent: true,
    }),
  );
  mark.renderOrder = 2;
  mark.visible = false;
  bd.add(mark);

  panel.prepend(canvas);
  fitRenderer(r, panel, 1.5, (w, h) => {
    fit(w, h);
    if (ready) { draw(); wake(); }
  }, 1.4e6);
  // A panel with no size yet still gets a grid.
  if (!N) fit(16, 9);
  // A bar that arrives, wraps or moves refits the camera.
  ui.onCover(() => {
    if (!panel.clientWidth || !panel.clientHeight) return;
    const [top, bot] = rowsClear();
    // A plain resize already has its fit from the renderer.
    if (top === clear[0] && bot === clear[1]) return;
    fit(panel.clientWidth, panel.clientHeight);
    if (ready) { draw(); wake(); }
  });
  kb.x = -0.5 * halfW;
  await idle();
  intro();
  // Async compile keeps the shader build off the main thread.
  // The back pins compile now, so the first flip does not stall.
  backs(true);
  await r.compileAsync(sc, cam);
  backs(false);
  ready = true;
  draw();
  requestAnimationFrame(() => { canvas.classList.add('on'); stage('first-frame'); wake(); });
}
start().catch(err => { console.error(err); failed(); });
