import { initPage, sound } from '../../shared/stim.js';
const panel = document.getElementById('stage')!, canvas = panel.querySelector('canvas')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; wake(); });
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const sign = () => (Math.random() < 0.5 ? -1 : 1);
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const idle = () => new Promise<void>(r => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 800 }) : setTimeout(r, 50)));
const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

/* ---------- colour: OKLCH in, sRGB out ---------- */
function lin(L: number, C: number, h: number) {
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
function rgb(L: number, C: number, h: number) {
  let c = lin(L, C, h);
  for (let i = 0; i < 24 && (Math.min(...c) < -1e-4 || Math.max(...c) > 1.0001); i++) c = lin(L, (C *= 0.9), h);
  return c.map(v => { v = clamp(v); return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)); });
}
const css = (L: number, C: number, h: number, a = 1) => { const [r, g, b] = rgb(L, C, h); return `rgb(${r} ${g} ${b} / ${a})`; };
const WHITE = [255, 255, 255];
const mix = (a: number[], b: number[], t: number) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const col = (c: number[], a: number) => `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0} / ${clamp(a).toFixed(3)})`;
// Each light runs from its fast tint to its slow tint in nine steps.
const LIGHTS = ([
  [[0.7, 0.21, 302], [0.62, 0.21, 272], [0.74, 0.23, 336]],
  [[0.76, 0.17, 32], [0.7, 0.2, 14], [0.83, 0.16, 64]],
  [[0.86, 0.15, 168], [0.8, 0.13, 212], [0.9, 0.19, 145]],
  [[0.96, 0.02, 260], [0.88, 0.05, 250], [0.97, 0.05, 85]],
] satisfies [number, number, number][][]).map(([b, f, s]) => {
  const base = rgb(...b), fast = rgb(...f), slow = rgb(...s), glow: string[] = [], core: string[] = [];
  for (let i = 0; i <= 8; i++) {
    const c = mix(fast, slow, i / 8);
    glow.push(`rgb(${c.map(v => v | 0).join(' ')} / `);
    core.push(`rgb(${mix(c, WHITE, 0.18).map(v => v | 0).join(' ')} / `);
  }
  return {
    base, hot: mix(base, WHITE, 0.6),
    glow: (i: number, a: number) => glow[i] + a.toFixed(3) + ')',
    core: (i: number, a: number) => core[i] + a.toFixed(3) + ')',
  };
});

/* ---------- sound: synthesised, started by the first gesture ---------- */
const MAXV = 16, LEAD = 0.004;
type Panner = StereoPannerNode | (GainNode & { pan?: AudioParam });
type Bed = { g: GainNode, f: AudioParam, p: AudioParam | null };
let ac: AudioContext | null = null, out: GainNode | null = null, noise: AudioBuffer | null = null, askedAt = -1e9, voices = 0, restT = 0;
let scratch: Bed | null = null, swish: Bed[] = [], tickAt = 0, grabAt = 0, tokAt = 0, tapAt = 0;
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// Busy moments soften each voice; the compressor catches the rest.
const level = () => 1 / (1 + 0.08 * voices);

function audio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (err) { return; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 6; comp.ratio.value = 4;
    comp.attack.value = 0.003; comp.release.value = 0.15;
    out = ac.createGain();
    out.gain.value = 0.6;
    out.connect(comp);
    comp.connect(ac.destination);
    // Two seconds of white noise feed every voice.
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    beds();
  }
  if (ac.state !== 'running') { askedAt = performance.now(); ac.resume()?.catch(() => {}); }
}
// A context still waking queues sounds for a moment.
function live() {
  if (!sound.on || !ac || ac.state === 'closed') return null;
  return ac.state === 'running' || performance.now() - askedAt < 250 ? ac : null;
}
function pan(a: AudioContext, x: number): Panner {
  const p: Panner = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
  if (p.pan) p.pan.value = clamp(x, -1, 1) * 0.6;
  p.connect(out!);
  return p;
}
// Looping noise beds: the pen hiss and one swish per pendulum.
function bed(type: string, f: number, q: number, x: number) {
  const src = ac!.createBufferSource(), hp = ac!.createBiquadFilter(), bp = ac!.createBiquadFilter(), g = ac!.createGain();
  src.buffer = noise;
  src.loop = true;
  hp.type = 'highpass';
  hp.frequency.value = type === 'scratch' ? 900 : 140;
  bp.type = type === 'scratch' ? 'bandpass' : 'lowpass';
  bp.frequency.value = f;
  bp.Q.value = q;
  g.gain.value = 0;
  const p = pan(ac!, x);
  src.connect(hp).connect(bp).connect(g).connect(p);
  src.start(0, Math.random() * 1.5);
  return { g, f: bp.frequency, p: p.pan || null };
}
function beds() {
  scratch = bed('scratch', 2600, 0.8, 0);
  swish = [bed('swish', 500, 0.5, -0.8), bed('swish', 500, 0.5, 0.8)];
}
function hush() {
  if (!ac || !scratch) return;
  const t = ac.currentTime;
  [scratch, ...swish].forEach(v => v.g.gain.setTargetAtTime(0, t, 0.04));
}
// Once the pen rests, the context sleeps until the next gesture.
function rest() {
  clearTimeout(restT);
  if (!ac || ac.state !== 'running') return;
  hush();
  restT = setTimeout(() => {
    if (!raf && !grabs.size && ac!.state === 'running') ac!.suspend()?.catch(() => {});
  }, 1500);
}
const GESTURE_KEYS = new Set([' ', 'c', 'C', 'n', 'N', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter']);
function unlock(e: Event) {
  if (!sound.on || (e.type === 'keydown' && !GESTURE_KEYS.has((e as KeyboardEvent).key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!ac && e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
  audio();
}
// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

function track(src: AudioScheduledSourceNode, ...tails: AudioNode[]) {
  voices++;
  src.onended = () => { voices--; tails.forEach(n => n.disconnect()); };
}
// A short sine with an optional glide.
function tone(a: AudioContext, x: number, t: number, f: number, g: number, tau: number, f1 = f) {
  const o = a.createOscillator(), og = a.createGain(), p = pan(a, x);
  o.frequency.setValueAtTime(f, t);
  if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + tau * 2.5);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(g, t + 0.003);
  og.gain.setTargetAtTime(0, t + 0.003, tau);
  o.connect(og).connect(p);
  o.start(t);
  o.stop(t + tau * 8 + 0.02);
  track(o, og, p);
}
// A noise burst through one filter; it tidies itself up.
function hiss(a: AudioContext, x: number, t: number, type: BiquadFilterType, f: number, q: number, g: number, tau: number, len: number, f1 = f, att = 0.0006) {
  const src = a.createBufferSource(), fl = a.createBiquadFilter(), ng = a.createGain(), p = pan(a, x);
  src.buffer = noise;
  fl.type = type;
  fl.frequency.setValueAtTime(f, t);
  if (f1 !== f) fl.frequency.exponentialRampToValueAtTime(f1, t + len);
  fl.Q.value = q;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(g, t + att);
  ng.gain.setTargetAtTime(0, t + att, tau);
  src.connect(fl).connect(ng).connect(p);
  src.start(t, Math.random() * 1.2, len);
  track(src, fl, ng, p);
}
const sx = (x: number) => (W ? (x / W) * 2 - 1 : 0);
// Grabbing a dot: a small bright tick.
function sfxGrab(x: number) {
  const a = live(), now = performance.now();
  if (!a || voices > MAXV || now - grabAt < 60) return;
  grabAt = now;
  const t = a.currentTime + LEAD, l = level();
  tone(a, sx(x), t, 1850 * jit(0.04), 0.03 * l, 0.03);
  tone(a, sx(x), t, 2930 * jit(0.04), 0.016 * l, 0.018);
  hiss(a, sx(x), t, 'highpass', 4200, 0.7, 0.025 * l * jit(0.1), 0.004, 0.03);
}
// Letting go: a soft tock as the pendulum swings free.
function sfxLetGo(x: number) {
  const a = live(), now = performance.now();
  if (!a || voices > MAXV || now - tokAt < 70) return;
  tokAt = now;
  const t = a.currentTime + LEAD, l = level();
  tone(a, sx(x), t, 230 * jit(0.04), 0.07 * l, 0.045, 150);
  hiss(a, sx(x), t, 'lowpass', 900, 0.7, 0.05 * l * jit(0.1), 0.012, 0.06);
}
// The pen touches down and lights up.
function sfxTap(x: number) {
  const a = live(), now = performance.now();
  if (!a || voices > MAXV || now - tapAt < 90) return;
  tapAt = now;
  const t = a.currentTime + LEAD, l = level();
  hiss(a, sx(x), t, 'bandpass', 3000 * jit(0.05), 1.1, 0.07 * l, 0.006, 0.04);
  tone(a, sx(x), t, 320 * jit(0.05), 0.035 * l, 0.02, 220);
}
// One spark crackles under the pen.
function sfxTick(x: number, v: number) {
  const a = live(), now = performance.now();
  if (!a || voices > MAXV - 4 || now - tickAt < 16) return;
  tickAt = now;
  hiss(a, sx(x), a.currentTime + LEAD, 'highpass', 3600 * jit(0.15), 0.9, (0.008 + 0.014 * v) * level() * jit(0.3), 0.0025, 0.02);
}
// Clearing breathes the light away.
function sfxClear() {
  const a = live();
  if (!a || voices > MAXV) return;
  const t = a.currentTime + LEAD, d = reduce ? 0.2 : 0.75;
  hiss(a, 0.3, t, 'bandpass', 2600, 0.6, 0.06 * jit(0.08), d * 0.45, d + 0.3, 520, d * 0.3);
  tone(a, -0.2, t, 660 * jit(0.03), 0.018, d * 0.3, 330);
}
// A new light colour chimes in.
function sfxInk() {
  const a = live();
  if (!a || voices > MAXV) return;
  const t = a.currentTime + LEAD;
  tone(a, 0, t, 520 * jit(0.04), 0.04, 0.05, 900);
  tone(a, 0, t + 0.05, 1250 * jit(0.04), 0.012, 0.03);
}
// The beds follow the pen speed and the dot speeds.
function voice(dt: number, touching: boolean) {
  const a = live();
  if (!a || !scratch) return;
  const t = a.currentTime, sv = touching ? clamp(pen.sp / 7) : 0;
  scratch.g.gain.setTargetAtTime(0.09 * sv ** 0.75 * jit(0.22), t, 0.03);
  scratch.f.setTargetAtTime((1400 + 2800 * sv) * jit(0.06), t, 0.04);
  if (scratch.p) scratch.p.setTargetAtTime(clamp(sx(penX()), -1, 1) * 0.5, t, 0.08);
  // Sparks crackle under a fast pen.
  if (touching && Math.random() < pen.sp * 2.4 * dt) sfxTick(penX(), sv);
  P.forEach((p, k) => {
    const u = clamp(Math.abs(vel(p)) / p.w, 0, 1.2);
    swish[k].g.gain.setTargetAtTime(0.05 * u * u, t, 0.06);
    swish[k].f.setTargetAtTime(380 + 900 * u, t, 0.06);
  });
}

/* ---------- the mechanism: two lateral pendulums and a rotary table ---------- */
// The faster pendulum swings at about 1.7 Hz.
const OMEGA = 10.5, PEN_MIN = 0.04, REST = 0.015;
const RATIOS = [[2, 3], [3, 4], [1, 2], [3, 2], [4, 3], [2, 1], [3, 5], [1, 1], [5, 4]];
let ri = Math.floor(Math.random() * RATIOS.length);
const mkPend = () => ({ a: 0, ph: 0, w: OMEGA, d: 0.1, held: false, hp: 0, hv: 0, tgt: 0, off: 0, key: 0, bob: 0.5, bobT: 0.5, lf: 0 });
type Pendulum = ReturnType<typeof mkPend>;
const P = [mkPend(), mkPend()];
const rot = { a: 0, ph: 0, w: OMEGA, d: 0.12, dir: 1 };
const table = { ang: 0, rate: 0 };
const pos = (p: Pendulum) => (p.held ? p.hp : p.a * Math.sin(p.ph));
const vel = (p: Pendulum) => (p.held ? p.hv : p.a * (p.w * Math.cos(p.ph) - p.d * Math.sin(p.ph)));
const amp = (p: Pendulum) => (p.held ? Math.abs(p.hp) : p.a);
const energy = () => amp(P[0]) + amp(P[1]) + rot.a;
// Position and velocity set the amplitude and phase of a damped swing.
function setState(p: Pendulum, x: number, v: number) {
  let c = (v + p.d * x) / p.w;
  const cm = Math.sqrt(Math.max(0, 1.15 * 1.15 - x * x));
  c = clamp(c, -cm, cm);
  p.a = Math.hypot(x, c);
  p.ph = Math.atan2(x, c);
}
// A longer pendulum has its dot lower on the thread.
function tune(p: Pendulum, w: number, d: number) {
  const x = pos(p), v = vel(p);
  p.w = w;
  p.d = d;
  p.bobT = clamp((OMEGA - w) / (OMEGA * 0.5));
  if (!p.held) setState(p, x, v);
}
// Ratios near small integers, slightly detuned, make the figures precess.
function newRatio() {
  ri = (ri + 1 + (Math.random() < 0.3 ? 1 : 0)) % RATIOS.length;
  const [nx, ny] = RATIOS[ri], m = Math.max(nx, ny), det = sign() * rnd(0.004, 0.011);
  tune(P[0], ((OMEGA * nx) / m) * (1 - det / 2), rnd(0.05, 0.08));
  tune(P[1], ((OMEGA * ny) / m) * (1 + det / 2), rnd(0.05, 0.08));
}
// A resting partner gets a push, so every release draws a figure.
function push(q: Pendulum) {
  const A = rnd(0.5, 0.85);
  let ph = Math.asin(clamp(pos(q) / A, -1, 1));
  if (Math.random() < 0.5) ph = Math.PI - ph;
  q.a = A;
  q.ph = ph;
}
function startLayer(k: number) {
  if (k >= 0 && !P[1 - k].held && P[1 - k].a < 0.4) push(P[1 - k]);
  rot.a = rnd(0.05, 0.13);
  rot.ph = rnd(0, TAU);
  rot.dir = sign();
  rot.w = P[Math.random() < 0.5 ? 0 : 1].w * (1 + rnd(-0.012, 0.012));
  rot.d = rnd(0.06, 0.1);
  table.rate = sign() * rnd(0.015, 0.04);
  drawing = true;
}
function advance(h: number, E: number) {
  for (const p of P) {
    if (p.held) continue;
    p.ph += p.w * h;
    p.a *= Math.exp(-p.d * h);
  }
  rot.ph += rot.w * h;
  rot.a *= Math.exp(-rot.d * h);
  // The table turns slowly while the swing has energy.
  table.ang += table.rate * h * clamp(E / 0.4);
}
// The pen sits where the pendulums and the turning table put it.
const q = { x: 0, y: 0 };
function penAt(o: { x: number, y: number }) {
  const x = pos(P[0]) + rot.a * Math.sin(rot.ph), y = -pos(P[1]) + rot.a * Math.cos(rot.ph) * rot.dir;
  const c = Math.cos(table.ang), s = Math.sin(table.ang);
  o.x = c * x - s * y;
  o.y = s * x + c * y;
  return o;
}

/* ---------- layout and cached surfaces ---------- */
type Layout = {
  port: boolean, cx: number, cy: number, sw: number, k: number, R: number,
  pend: { px: number, py: number, len: number, th: number }[], S: number, wB: number,
};
type Sheet = { c: HTMLCanvasElement, g: CanvasRenderingContext2D };
type Bloom = { c: HTMLCanvasElement, g: CanvasRenderingContext2D };
let W = 0, H = 0, pr = 1, lowDpr = false, ctx: CanvasRenderingContext2D | null = null, ready = false;
const L = {} as Layout, SHEET_PX = Math.sqrt(1.2e6);
let bgC: HTMLCanvasElement | null = null, sheet: Sheet | null = null, sheetG: CanvasRenderingContext2D | null = null, BL: Bloom[] = [], dirty = true;
// The drawing fills the middle; a dot hangs near each side edge.
function layout() {
  const port = W / H < 1.1;
  L.port = port;
  L.cx = W / 2;
  L.cy = H / 2;
  const sw = port ? clamp(W * 0.11, 30, 80) : clamp(W * 0.12, 60, 150);
  L.sw = sw;
  L.k = port ? clamp(W / 420, 0.78, 1) : clamp(H / 600, 0.8, 1.2);
  L.R = port ? 0.31 * Math.min(W, H) : 0.335 * Math.min(H, W - 2 * sw);
  const py = H * (port ? 0.045 : 0.065), len = H * (port ? 0.6 : 0.63);
  const th = Math.min(0.4, Math.asin(Math.min(0.9, (sw * (port ? 0.9 : 0.55)) / len)));
  L.pend = [{ px: sw * 0.5, py, len, th }, { px: W - sw * 0.5, py, len, th }];
  // The sheet is square and wide enough to turn freely.
  L.S = Math.ceil(3.6 * L.R);
  L.wB = clamp(L.R / 150, 0.75, 1.3);
}
// The stage: a deep violet pool fading to near black, dithered against banding.
function makeBg() {
  const c = mk(Math.round(W * pr), Math.round(H * pr)), g = c.getContext('2d')!;
  const cw = c.width, ch = c.height;
  const gr = g.createRadialGradient(cw * 0.5, ch * 0.46, 0, cw * 0.5, ch * 0.5, Math.hypot(cw, ch) * 0.62);
  gr.addColorStop(0, css(0.2, 0.04, 292));
  gr.addColorStop(0.45, css(0.155, 0.03, 284));
  gr.addColorStop(1, css(0.1, 0.018, 272));
  g.fillStyle = gr;
  g.fillRect(0, 0, cw, ch);
  const n = 128, t = mk(n, n), tg = t.getContext('2d')!, id = tg.createImageData(n, n), d = id.data;
  for (let i = 0; i < n * n; i++) {
    const v = Math.random(), o = i * 4, w = v < 0.5 ? 0 : 255;
    d[o] = d[o + 1] = d[o + 2] = w;
    d[o + 3] = Math.abs(v - 0.5) * 9;
  }
  tg.putImageData(id, 0, 0);
  g.fillStyle = g.createPattern(t, 'repeat')!;
  g.fillRect(0, 0, cw, ch);
  return c;
}
function makeSheet() {
  const n = Math.max(2, Math.round(L.S * Math.min(pr, SHEET_PX / L.S))), c = mk(n, n), g = c.getContext('2d')!, f = n / L.S;
  g.setTransform(f, 0, 0, f, n / 2, n / 2);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'butt';
  g.lineJoin = 'round';
  return { c, g };
}
// The bloom chain halves the light four times.
function makeBloom() {
  const n = sheet!.c.width;
  BL = [2, 4, 8, 16, 32].map(dv => {
    const m = Math.max(2, Math.round(n / dv)), c = mk(m, m);
    return { c, g: c.getContext('2d', { alpha: false })! };
  });
}

/* ---------- light: width and brightness follow the pen speed ---------- */
type History = { ci: number, s: number, e: number, pts: Float32Array, x?: never, y?: never } | { ci: number, x: number, y: number, pts?: never, s?: never, e?: never };
let inkI = 0, drawing = false, hist: History[] = [], histN = 0, quiet = false;
const HIST_MAX = 1.6e6;
// A slow pen lays a wide, bright line.
const slowness = (v: number) => 1 / (1 + (v / 2.4) ** 2);
// The light dims as the swing runs down, so the centre never burns out.
const dim = () => clamp(energy() / 0.7) ** 1.3;
function strokeRun(g: CanvasRenderingContext2D, pts: ArrayLike<number>, s: number, ci: number, live: boolean, e = 1) {
  const path = new Path2D(), R = L.R;
  path.moveTo(pts[0] * R, pts[1] * R);
  for (let i = 2; i < pts.length; i += 2) path.lineTo(pts[i] * R, pts[i + 1] * R);
  const j = Math.round(s * 8), w = L.wB * (1.05 + 1.3 * s) * (0.55 + 0.45 * e), al = (0.26 + 0.66 * s) * e, lt = LIGHTS[ci];
  // A wide faint pass gives every line its glow.
  g.lineWidth = w * 4.2;
  g.strokeStyle = lt.glow(j, al * 0.11);
  g.stroke(path);
  g.lineWidth = w;
  g.strokeStyle = lt.core(j, al * 0.8);
  g.stroke(path);
  if (!live) return;
  dirty = true;
  record({ ci, s, e, pts: Float32Array.from(pts) }, pts.length);
}
function blot(g: CanvasRenderingContext2D, x: number, y: number, ci: number, live: boolean) {
  const R = L.R, r = L.wB * 1.5, lt = LIGHTS[ci];
  g.fillStyle = lt.glow(8, 0.12);
  g.beginPath(); g.arc(x * R, y * R, r * 3.2, 0, TAU); g.fill();
  g.fillStyle = lt.core(8, 0.6);
  g.beginPath(); g.arc(x * R, y * R, r, 0, TAU); g.fill();
  if (!live) return;
  dirty = true;
  record({ ci, x, y }, 3);
}
function record(o: History, n: number) {
  if (histN + n > HIST_MAX) return;
  histN += n;
  hist.push(o);
}
// A resize redraws every stroke at the new scale.
function replay() {
  for (const h of hist) {
    if (h.pts) strokeRun(sheetG!, h.pts, h.s, h.ci, false, h.e);
    else blot(sheetG!, h.x, h.y, h.ci, false);
  }
}
let run: number[] = [], runSum = 0, runN = 0, inkOn = false, lx = 0, ly = 0, vS = -1;
function inkPoint(x: number, y: number, h: number) {
  if (!quiet) trailPush(x, y);
  if (!inkOn) {
    inkOn = true;
    run = [x, y];
    runSum = runN = 0;
    lx = x; ly = y; vS = -1;
    return;
  }
  const v = Math.hypot(x - lx, y - ly) / h;
  vS = vS < 0 ? v : lerp(vS, v, 0.3);
  const s = slowness(vS);
  // Long runs keep joins rare, since additive joins glow as beads.
  if (runN && (runN >= 20 || Math.abs(s - runSum / runN) > 0.06)) inkStroke();
  run.push(x, y);
  runSum += s;
  runN++;
  lx = x; ly = y;
}
function inkStroke() {
  if (runN) strokeRun(sheetG!, run, runSum / runN, inkI, true, dim());
  const n = run.length;
  run = n ? [run[n - 2], run[n - 1]] : [];
  runSum = runN = 0;
}
function inkUp() {
  if (inkOn) inkStroke();
  inkOn = false;
  trailBreak();
}

/* ---------- the hot trail: fresh light cools behind the pen ---------- */
const TRAIL = 0.9;
let trail: number[] = [], tr0 = 0, trLast = -1e9, clock = 0;
function trailPush(x: number, y: number) {
  const n = trail.length;
  // Points closer than a pixel add nothing.
  if (n >= 3 && !Number.isNaN(trail[n - 3]) && Math.hypot(x - trail[n - 3], y - trail[n - 2]) * L.R < 1.5) return;
  trail.push(x, y, clock);
  trLast = clock;
}
function trailBreak() {
  const n = trail.length;
  if (n && !Number.isNaN(trail[n - 3])) trail.push(NaN, NaN, NaN);
}
function trailPrune() {
  const old = clock - TRAIL;
  while (tr0 < trail.length && (Number.isNaN(trail[tr0]) || trail[tr0 + 2] < old)) tr0 += 3;
  if (tr0 >= trail.length) { trail.length = 0; tr0 = 0; } else if (tr0 > 3000) { trail.splice(0, tr0); tr0 = 0; }
}
const trailLive = () => clock - trLast < TRAIL && trail.length > tr0;
// Chunks of points share one age and one stroke.
function drawTrail(g: CanvasRenderingContext2D, soft: boolean) {
  const n = trail.length, R = L.R, lt = LIGHTS[inkI], w = L.wB * 1.6;
  g.lineCap = 'butt';
  g.lineJoin = 'round';
  let i = tr0;
  while (i < n) {
    if (Number.isNaN(trail[i])) { i += 3; continue; }
    const path = new Path2D();
    path.moveTo(trail[i] * R, trail[i + 1] * R);
    let j = i + 3, cnt = 0, t = trail[i + 2];
    while (j < n && cnt < 24 && !Number.isNaN(trail[j])) {
      path.lineTo(trail[j] * R, trail[j + 1] * R);
      t = trail[j + 2];
      j += 3;
      cnt++;
    }
    const a = (1 - clamp((clock - t) / TRAIL)) ** 2;
    if (cnt && a > 0.01) {
      if (soft) {
        g.lineWidth = w * 5;
        g.strokeStyle = col(lt.base, a * 0.1);
        g.stroke(path);
      }
      g.lineWidth = w;
      g.strokeStyle = col(lt.hot, a * 0.75);
      g.stroke(path);
    }
    i = cnt && j < n && !Number.isNaN(trail[j]) ? j - 3 : j;
  }
}

/* ---------- simulation step ---------- */
type Auto = { t: number, pull: number, gap: number, first: number, x0: number[], to: number[], rel: boolean[] };
type Fade = { t: number, dur: number, old: Sheet };
type Flash = { x: number, y: number, t: number };
const pen = { x: 0, y: 0, lift: 1, sp: 0, touch: false };
let auto: Auto | null = null, fade: Fade | null = null, flash: Flash | null = null, colT = 1, colFrom = 0, hov = -1;
// Reduced motion keeps the drawing still on screen.
const dispAng = () => (reduce ? 0 : table.ang);
function toScreen(x: number, y: number) {
  const a = dispAng(), c = Math.cos(a), s = Math.sin(a);
  return [L.cx + (c * x + s * y) * L.R, L.cy + (c * y - s * x) * L.R];
}
const penX = () => toScreen(pen.x, pen.y)[0];
const bobX = (k: number) => L.pend[k].px + Math.sin(pos(P[k]) * L.pend[k].th) * L.pend[k].len;
function step(dt: number, offline = false) {
  let busy = false;
  clock += dt;
  // Held dots follow the hand, easing so they never jump.
  for (const p of P) {
    if (!p.held) continue;
    busy = true;
    if (p.key) p.tgt = clamp(p.tgt + p.key * dt * 1.4, -0.95, 0.95);
    const prev = p.hp;
    p.hp = lerp(p.hp, p.tgt, 1 - Math.exp(-dt * 26));
    p.hv = lerp(p.hv, (p.hp - prev) / Math.max(dt, 1e-3), 0.4);
  }
  if (auto) { busy = true; stepAuto(dt); }
  for (const p of P) {
    const d = p.bobT - p.bob, lt = p.held ? 1 : 0;
    if (Math.abs(d) > 1e-3) { p.bob += reduce ? d : d * (1 - Math.exp(-dt * 6)); busy = true; } else p.bob = p.bobT;
    if (p.lf !== lt) { p.lf = clamp(p.lf + Math.sign(lt - p.lf) * dt * 8); busy = true; }
  }
  const held = P[0].held || P[1].held || !!auto;
  const E = energy();
  if (drawing && !held && E < PEN_MIN) drawing = false;
  const want = drawing && !held && !fade, lt = want ? 0 : 1;
  if (pen.lift !== lt) {
    pen.lift = offline ? lt : clamp(pen.lift + Math.sign(lt - pen.lift) * dt * (reduce ? 20 : 7));
    busy = true;
  }
  const touch = want && pen.lift < 0.08;
  if (touch !== pen.touch) {
    pen.touch = touch;
    if (touch) {
      penAt(q);
      blot(sheetG!, q.x, q.y, inkI, true);
      inkPoint(q.x, q.y, 1);
      if (!offline) {
        sfxTap(penX());
        flash = { x: q.x, y: q.y, t: 0 };
      }
    } else inkUp();
  }
  if (E > REST || held) {
    busy = true;
    const n = clamp(Math.ceil((pen.sp * L.R * dt) / 1.2), 1, 64), h = dt / n;
    for (let i = 0; i < n; i++) {
      advance(h, E);
      if (touch) { penAt(q); inkPoint(q.x, q.y, h); }
    }
  } else if (E > 0) {
    P.forEach(p => { p.a = 0; });
    rot.a = 0;
  }
  penAt(q);
  pen.sp = dt > 0 ? Math.hypot(q.x - pen.x, q.y - pen.y) / dt : 0;
  pen.x = q.x;
  pen.y = q.y;
  if (offline) return busy;
  if (fade) {
    busy = dirty = true;
    fade.t += dt / fade.dur;
    if (fade.t >= 1) fade = null;
  }
  trailPrune();
  if (trailLive()) busy = dirty = true;
  else if (trail.length) { trail.length = 0; tr0 = 0; dirty = true; }
  if (flash) {
    busy = true;
    flash.t += dt / (reduce ? 0.3 : 0.6);
    if (flash.t >= 1) flash = null;
  }
  if (colT < 1) { colT = Math.min(1, colT + dt / (reduce ? 0.15 : 0.5)); busy = true; }
  return busy;
}

/* ---------- gestures: grab, pull, let go ---------- */
function grab(k: number) {
  const p = P[k];
  if (!P[0].held && !P[1].held) newRatio();
  p.held = true;
  p.hp = p.tgt = pos(p);
  p.hv = 0;
  p.key = 0;
  sfxGrab(bobX(k));
}
function letGo(k: number, fling: boolean) {
  const p = P[k];
  if (!p.held) return;
  p.held = false;
  p.key = 0;
  setState(p, p.hp, fling ? clamp(p.hv, -1.2 * p.w, 1.2 * p.w) : 0);
  sfxLetGo(bobX(k));
  if (!P[0].held && !P[1].held && !auto) startLayer(k);
}
// Space: an unseen hand pulls both dots, then lets go.
function randomSwing() {
  if (!ready || grabs.size || auto) return;
  P.forEach(p => { if (p.held) letGo(P.indexOf(p), false); });
  newRatio();
  const first = Math.random() < 0.5 ? 0 : 1;
  auto = { t: 0, pull: reduce ? 0.18 : 0.42, gap: rnd(0.08, 0.55), first, x0: [pos(P[0]), pos(P[1])], to: [sign() * rnd(0.6, 0.95), sign() * rnd(0.55, 0.95)], rel: [false, false] };
  P.forEach(p => { p.held = true; p.hp = p.tgt = pos(p); p.hv = 0; p.key = 0; });
  sfxGrab(W / 2);
  wake();
}
function stepAuto(dt: number) {
  const A = auto!;
  A.t += dt;
  const e = easeIO(clamp(A.t / A.pull));
  for (let k = 0; k < 2; k++) {
    if (A.rel[k]) continue;
    P[k].tgt = lerp(A.x0[k], A.to[k], e);
    const at = A.pull + 0.1 + (k === A.first ? 0 : A.gap);
    if (A.t >= at) {
      A.rel[k] = true;
      P[k].hp = P[k].tgt;
      P[k].held = false;
      setState(P[k], P[k].hp, 0);
      sfxLetGo(bobX(k));
    }
  }
  if (A.rel[0] && A.rel[1]) { auto = null; startLayer(-1); }
}
// A hand on a dot takes over from the unseen hand.
function endAuto() {
  if (!auto) return;
  P.forEach((p, k) => {
    if (auto!.rel[k]) return;
    p.held = false;
    setState(p, p.hp, 0);
  });
  auto = null;
}
// Clear: the old light swells and fades while a fresh sheet waits.
function clearSheet() {
  if (!ready) return;
  inkUp();
  const old = sheet!;
  sheet = makeSheet();
  sheetG = sheet.g;
  hist = [];
  histN = 0;
  fade = { t: 0, dur: reduce ? 0.25 : 1.2, old };
  pen.touch = false;
  dirty = true;
  sfxClear();
  wake();
}
function setInk(i: number) {
  if (i === inkI) return;
  if (inkOn) inkStroke();
  colFrom = inkI;
  inkI = i;
  colT = 0;
  sfxInk();
  wake();
}

/* ---------- drawing the scene ---------- */
// Bloom strength per level; the half-size level only feeds the rest.
const BLA = [0, 1, 1, 0.9, 0.8];
function drawOld(g: CanvasRenderingContext2D) {
  const S = L.S, e = easeOut(fade!.t), sc = reduce ? 1 : 1 + 0.07 * e;
  g.globalAlpha = 1 - e;
  g.drawImage(fade!.old.c, (-S / 2) * sc, (-S / 2) * sc, S * sc, S * sc);
  g.globalAlpha = 1;
}
function bloom() {
  const [b0, b1] = BL, S = L.S;
  let g = b0.g, n = b0.c.width;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.fillStyle = '#000';
  g.fillRect(0, 0, n, n);
  g.drawImage(sheet!.c, 0, 0, n, n);
  g.globalCompositeOperation = 'lighter';
  g.setTransform(n / S, 0, 0, n / S, n / 2, n / 2);
  if (fade) drawOld(g);
  drawTrail(g, false);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // Squaring the light keeps crossings and drops lone lines.
  g = b1.g;
  n = b1.c.width;
  g.globalCompositeOperation = 'source-over';
  g.drawImage(b0.c, 0, 0, n, n);
  g.globalCompositeOperation = 'multiply';
  g.drawImage(b0.c, 0, 0, n, n);
  g.globalCompositeOperation = 'source-over';
  for (let i = 2; i < BL.length; i++) BL[i].g.drawImage(BL[i - 1].c, 0, 0, BL[i].c.width, BL[i].c.height);
}
function draw() {
  const g = ctx!, S = L.S, h = S / 2;
  if (dirty) { bloom(); dirty = false; }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.drawImage(bgC!, 0, 0);
  // The whole drawing turns with the table.
  g.setTransform(pr, 0, 0, pr, 0, 0);
  g.translate(L.cx, L.cy);
  g.rotate(-dispAng());
  g.globalCompositeOperation = 'lighter';
  for (let i = 1; i < BL.length; i++) {
    g.globalAlpha = BLA[i];
    g.drawImage(BL[i].c, -h, -h, S, S);
  }
  g.globalAlpha = 1;
  if (fade) drawOld(g);
  g.drawImage(sheet!.c, -h, -h, S, S);
  drawTrail(g, true);
  g.setTransform(pr, 0, 0, pr, 0, 0);
  g.lineCap = 'round';
  drawHandle(g, 0);
  drawHandle(g, 1);
  drawFlash(g);
  drawPen(g);
  g.globalCompositeOperation = 'source-over';
}
// The current light, crossfading after a colour change.
const hcol = () => (colT < 1 ? mix(LIGHTS[colFrom].base, LIGHTS[inkI].base, easeOut(colT)) : LIGHTS[inkI].base);
function glowDot(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: number[], a: number) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col(c, a));
  gr.addColorStop(0.16, col(c, a * 0.55));
  gr.addColorStop(0.45, col(c, a * 0.14));
  gr.addColorStop(1, col(c, 0));
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
// A handle: a thread of light with a soft dot that swings on it.
function drawHandle(g: CanvasRenderingContext2D, k: number) {
  const Q = L.pend[k], p = P[k], s = L.k, c = hcol(), hc = mix(c, WHITE, 0.6);
  const ang = clamp(pos(p), -1.2, 1.2) * Q.th, by = Q.len * (0.74 + 0.26 * p.bob), end = Q.len + 16 * s;
  const sn = Math.sin(ang), cs = Math.cos(ang), bx = Q.px + sn * by, bY = Q.py + cs * by;
  const sp = clamp(Math.abs(vel(p)) / (p.w * 0.8)), hot = Math.max(p.lf, hov === k && !grabs.size ? 0.5 : 0);
  // A faint arc spans the swing that is left.
  const a = clamp(amp(p), 0, 1.15) * Q.th, phi = Math.PI / 2 - ang;
  if (a > 0.004) {
    g.strokeStyle = col(c, 0.1 + 0.12 * hot);
    g.lineWidth = 1;
    g.beginPath(); g.arc(Q.px, Q.py, by, Math.PI / 2 - a, Math.PI / 2 + a); g.stroke();
  }
  const tg = g.createLinearGradient(Q.px, Q.py, Q.px + sn * end, Q.py + cs * end);
  tg.addColorStop(0, col(c, 0.12));
  tg.addColorStop(by / end, col(c, 0.45 + 0.3 * sp + 0.25 * hot));
  tg.addColorStop(1, col(c, 0.1));
  g.strokeStyle = tg;
  g.lineWidth = (1 + 0.6 * hot) * s;
  g.beginPath(); g.moveTo(Q.px, Q.py); g.lineTo(Q.px + sn * end, Q.py + cs * end); g.stroke();
  // A fast dot smears along its arc.
  const back = clamp(vel(p) * Q.th * 0.07, -0.3, 0.3);
  if (Math.abs(back * by) > 2) {
    for (let i = 0; i < 4; i++) {
      const f0 = phi + (back * i) / 4, f1 = phi + (back * (i + 1)) / 4;
      g.strokeStyle = col(c, 0.32 * (1 - i / 4) ** 2);
      g.lineWidth = (7 - i) * s;
      g.beginPath();
      g.moveTo(Q.px + Math.cos(f0) * by, Q.py + Math.sin(f0) * by);
      g.lineTo(Q.px + Math.cos(f1) * by, Q.py + Math.sin(f1) * by);
      g.stroke();
    }
  }
  glowDot(g, bx, bY, (30 + 18 * hot + 12 * sp) * s, c, 0.6 + 0.35 * hot);
  g.fillStyle = col(hc, 0.9 + 0.1 * hot);
  g.beginPath(); g.arc(bx, bY, (4.2 + 2 * hot) * s, 0, TAU); g.fill();
  g.fillStyle = col(c, 0.5);
  g.beginPath(); g.arc(Q.px, Q.py, 2 * s, 0, TAU); g.fill();
}
// The pen touching down sends out one ring of light.
function drawFlash(g: CanvasRenderingContext2D) {
  if (!flash) return;
  const [x, y] = toScreen(flash.x, flash.y), t = flash.t, e = reduce ? 0.3 : easeOut(t), s = L.k, c = hcol();
  glowDot(g, x, y, (26 + 16 * e) * s, c, 0.5 * (1 - t) ** 2);
  g.strokeStyle = col(mix(c, WHITE, 0.4), 0.5 * (1 - t) ** 2);
  g.lineWidth = (1.6 * (1 - t) + 0.4) * s;
  g.beginPath(); g.arc(x, y, (5 + 32 * e) * s, 0, TAU); g.stroke();
}
// The pen is a point of light; a lifted pen dims to a ring.
function drawPen(g: CanvasRenderingContext2D) {
  const [x, y] = toScreen(pen.x, pen.y), s = L.k, on = 1 - pen.lift, c = hcol(), w = slowness(pen.sp);
  glowDot(g, x, y, (10 + 22 * on * (0.45 + 0.55 * w)) * s, c, 0.22 + 0.5 * on);
  if (pen.lift > 0.02) {
    g.strokeStyle = col(c, 0.4 * pen.lift);
    g.lineWidth = 1;
    g.beginPath(); g.arc(x, y, 6 * s, 0, TAU); g.stroke();
  }
  g.fillStyle = col(mix(c, WHITE, 0.7), 0.55 + 0.45 * on);
  g.beginPath(); g.arc(x, y, (1.5 + 1.3 * on) * s, 0, TAU); g.fill();
}

/* ---------- one loop, only while something moves ---------- */
let raf = 0, last = 0, onScreen = true, slow = 0;
function wake() {
  if (!raf && ready && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function frame(ms: number) {
  raf = 0;
  const raw = Math.max(0, (ms - last) / 1000), dt = Math.min(raw, 1 / 30);
  last = ms;
  // Sustained slow frames drop the pixel ratio to 1.
  if (!lowDpr) {
    slow = raw > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 20) { lowDpr = true; fit(); }
  }
  const busy = step(dt);
  draw();
  voice(dt, pen.touch);
  if (busy && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  else rest();
}

/* ---------- input ---------- */
let rect: DOMRect | null = null;
addEventListener('scroll', () => { rect = null; }, { passive: true });
function local(e: PointerEvent) {
  const r = rect || (rect = panel.getBoundingClientRect());
  return [e.clientX - r.left, e.clientY - r.top];
}
// A point grabs a dot near it or anywhere in its edge band.
function hitBob(x: number, y: number) {
  for (let k = 0; k < 2; k++) {
    const Q = L.pend[k], ang = pos(P[k]) * Q.th, by = Q.len * (0.74 + 0.26 * P[k].bob);
    const bx = Q.px + Math.sin(ang) * by, byy = Q.py + Math.cos(ang) * by;
    if (Math.hypot(x - bx, y - byy) < Math.max(36, 30 * L.k)) return k;
  }
  if (y < L.pend[0].py - 10) return -1;
  const band = L.sw * (L.port ? 1.3 : 1.1);
  if (x < band) return 0;
  if (x > W - band) return 1;
  return -1;
}
function aimAt(k: number, x: number, y: number) {
  const Q = L.pend[k], p = P[k];
  const a = Math.atan2(x - Q.px, Math.max(8, y - Q.py)) / Q.th;
  return clamp(a + p.off, -1.1, 1.1);
}
function hover(k: number) {
  if (k === hov) return;
  hov = k;
  wake();
}
const grabs = new Map();
panel.addEventListener('pointerdown', e => {
  if (!ready || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const [x, y] = local(e);
  const k = hitBob(x, y);
  endAuto();
  if (k < 0 || P[k].held) return;
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  grabs.set(e.pointerId, k);
  grab(k);
  const Q = L.pend[k];
  P[k].off = 0;
  P[k].off = P[k].hp - clamp(Math.atan2(x - Q.px, Math.max(8, y - Q.py)) / Q.th, -1.1, 1.1);
  P[k].tgt = aimAt(k, x, y);
  panel.style.cursor = 'grabbing';
  wake();
});
panel.addEventListener('pointermove', e => {
  const k = grabs.get(e.pointerId);
  if (k === undefined) {
    if (e.pointerType === 'mouse' && ready && !grabs.size) {
      const [x, y] = local(e), h = hitBob(x, y);
      panel.style.cursor = h >= 0 ? 'grab' : '';
      hover(h);
    }
    return;
  }
  const [x, y] = local(e);
  P[k].tgt = aimAt(k, x, y);
  wake();
});
panel.addEventListener('pointerleave', () => { if (!grabs.size) hover(-1); });
const lift = (e: Event) => {
  const k = grabs.get((e as PointerEvent).pointerId);
  if (k === undefined) return;
  grabs.delete((e as PointerEvent).pointerId);
  letGo(k, e.type === 'pointerup');
  panel.style.cursor = grabs.size ? 'grabbing' : 'grab';
  wake();
};
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => panel.addEventListener(t, lift));
panel.addEventListener('contextmenu', e => e.preventDefault());
// Arrow keys pull the dots; the pen follows the arrow.
const ARROWS: Record<string, number[]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, 1], ArrowDown: [1, -1] };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if ((e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]')) return;
  const key = e.key;
  if (key === ' ') {
    // Buttons and links keep Space for themselves.
    if ((e.target as HTMLElement).closest?.('button, a')) return;
    e.preventDefault();
    if (!e.repeat) randomSwing();
  } else if (key === 'n' || key === 'N') {
    if (!e.repeat) clearSheet();
  } else if (ARROWS[key]) {
    e.preventDefault();
    if (e.repeat || !ready) return;
    endAuto();
    const [k, d] = ARROWS[key], p = P[k];
    if (p.held && !p.key) return;
    if (!p.held) grab(k);
    p.key = d;
    wake();
  }
});
addEventListener('keyup', e => {
  const a = ARROWS[e.key];
  if (a && P[a[0]].key === a[1]) { letGo(a[0], false); wake(); }
});
addEventListener('blur', () => { P.forEach((p, k) => { if (p.key) letGo(k, false); }); wake(); });

// The bar mounts after every function and state it calls exists.
const ui = initPage({ id: 'harmono', bar: {
  choice: { label: 'Light', value: String(inkI), onPick: v => setInk(+v), options: [
    { value: '0', label: 'Violet', dot: 'oklch(0.7 0.21 302)' },
    { value: '1', label: 'Coral', dot: 'oklch(0.76 0.17 32)' },
    { value: '2', label: 'Mint', dot: 'oklch(0.86 0.15 168)' },
    { value: '3', label: 'White', dot: 'oklch(0.96 0.02 260)' },
  ] },
  actions: [{ verb: 'clear', key: 'C', onPress: () => clearSheet() }],
  keys: [['drag', 'pull a dot'], ['release', 'draw'], ['space', 'start a random swing'], ['C', 'clear the drawing']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Pull a dot'], ['release', 'Draw'], ['space', 'Start a random swing'],
    ['← →', 'Pull the left dot'], ['↑ ↓', 'Pull the right dot'], ['C', 'Clear the drawing']],
} });
sound.onChange(on => {
  if (on) audio();
  else if (ac) { hush(); ac.suspend()?.catch(() => {}); }
});
new IntersectionObserver(([e]) => { onScreen = e!.isIntersecting; if (onScreen) wake(); }).observe(panel);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

/* ---------- sizing ---------- */
function build() {
  layout();
  bgC = makeBg();
  sheet = makeSheet();
  sheetG = sheet.g;
  makeBloom();
  dirty = true;
}
function fit() {
  const w = panel.clientWidth, h = panel.clientHeight;
  if (!w || !h) return false;
  const npr = Math.min(devicePixelRatio || 1, lowDpr ? 1 : 2, Math.sqrt(1.4e6 / (w * h)));
  if (w === W && h === H && npr === pr && bgC) return true;
  W = w;
  H = h;
  pr = npr;
  canvas.width = Math.round(w * pr);
  canvas.height = Math.round(h * pr);
  rect = null;
  inkUp();
  fade = null;
  build();
  replay();
  pen.touch = false;
  if (ready) draw();
  return true;
}
// Reduced motion starts with a finished figure instead of a live one.
function predraw() {
  newRatio();
  P[0].a = rnd(0.65, 0.9);
  P[0].ph = Math.PI / 2;
  P[1].a = rnd(0.6, 0.9);
  P[1].ph = Math.PI / 2 + rnd(0.4, 1.3);
  startLayer(-1);
  quiet = true;
  for (let i = 0; i < 5000 && drawing; i++) step(1 / 60, true);
  inkUp();
  quiet = false;
  P.forEach(p => { p.a = 0; });
  rot.a = 0;
  drawing = false;
  pen.touch = false;
  pen.lift = 1;
  penAt(q);
  pen.x = q.x;
  pen.y = q.y;
  trail.length = 0;
  tr0 = 0;
}

/* ---------- start ---------- */
function failed() {
  ready = false;
  canvas.hidden = true;
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls();
}
async function boot() {
  await idle();
  try { ctx = canvas.getContext('2d', { alpha: false }); } catch (err) { ctx = null; }
  if (!ctx) return failed();
  if (!fit()) {
    W = 1160; H = 652; pr = 1;
    canvas.width = W; canvas.height = H;
    build();
  }
  ready = true;
  if (reduce) predraw();
  draw();
  requestAnimationFrame(() => canvas.classList.add('on'));
  let fitT = 0;
  new ResizeObserver(() => { clearTimeout(fitT); fitT = setTimeout(() => { if (fit()) wake(); }, 80); }).observe(panel);
  if (!reduce) setTimeout(randomSwing, 700);
}
if (document.readyState === 'complete') boot();
else addEventListener('load', boot, { once: true });
