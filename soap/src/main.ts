import type * as THREE_NS from 'three';
import type { RoomEnvironment as RoomEnvironmentT } from 'three/addons/environments/RoomEnvironment.js';
import { initPage, sound, onQuality, pixelRatio, stage as loadStage, idle } from '../../shared/stim.js';

type Vec2 = [number, number];
type Vec3 = [number, number, number];
type Quat = [number, number, number, number];
interface SoapBase {
  name: string; hard: number; a: Vec3; sub: Vec3; rough: number; spec: number; sheen: number;
  trans: number; wrap: number; chalk: number; ink: Vec3;
  glass?: number; wax?: number; glow?: number; clear?: number;
}
type SoapSpeck = { speck?: undefined; sp?: undefined } | { speck: Vec2; sp: Vec3 };
type SoapSpec = ((SoapBase & { mode: 0; b?: Vec3; c?: Vec3 }) | (SoapBase & { mode: 1 | 2; b: Vec3; c: Vec3 })) & SoapSpeck;
interface Box3I { lo: Vec3; hi: Vec3; }
interface TipSpec { foot: Vec3; axis: Vec3; hc: number; d: number; k2: number; tall: number; w: number; }
interface TipState extends TipSpec { th: number; bounced: boolean; }
interface LaunchField { nx: number; ny: number; nz: number; push: number; wx: number; wy: number; wz: number; fx: number; fy: number; fz: number; tip?: TipSpec; }
interface HeldState { ring: number; base: Vec3 | null; sink: number; to: number; t: number; at: number; chip: boolean; }
interface Piece {
  id: number; cells: number[]; mesh: THREE_NS.Mesh | null;
  start: number; n: number; ncell: number;
  q: Quat; c0: Vec3; c: Vec3;
  awake: boolean; dead: boolean; still: number; age: number; impact: number; snd: number;
  frozen?: boolean; held?: HeldState | null; kin?: TipState | null; release?: boolean; soft?: boolean;
  slow?: boolean; wind?: number; blow?: boolean; gk?: number; lc?: Vec3 | null; lq?: Quat | null; pops?: number;
}
interface Shaving {
  mesh: THREE_NS.Mesh; geo: THREE_NS.BufferGeometry; dir: number;
  T: Vec3; N: Vec3; W: Vec3; Tl: Vec3; Nl: Vec3; Wl: Vec3; O: Vec3; Or: Vec3;
  L: number; Lmax: number; R: number; Wd: number; th: number; cup: number; drift: number;
  seed: number; side: number; growing: boolean; rest: boolean; fade: number; calm: number;
  cx: number; cy: number; Rout: number;
  v?: THREE_NS.Vector3; axis?: THREE_NS.Vector3; ang?: number; w?: number; reach?: number;
  blow?: boolean; gk?: number;
}
interface StageRay { o: Vec3; d: Vec3; }
interface VoxelHit { a: number; sg: number; F: number; t: number; }
interface StrokeFront { ray: StageRay | null; x: number; y: number; pc: Piece; a: number; }
interface StrokePress { rings: number[][][]; x: number; y: number; t0: number; }
interface StrokeBase {
  pc: Piece; box: Box3I; outside: boolean; a: number; sg: number; F: number; t: number; p: number; c: number;
  lo: number; hi: number; s: number; s0: number; smin: number; smax: number;
  pts: Vec3[]; ray: StageRay | null; cols: Uint8Array; worn: Uint8Array; surf: Int8Array;
  done: boolean; dead: boolean; mode: string; shave: Shaving | null; gap: number;
  moved: number; speed: number; dirT: number; id: number; front: StrokeFront | null; born: number;
  deep: boolean; cut: number; cutAny?: boolean; held?: boolean;
}
interface UserStroke extends StrokeBase { kind: 'user'; press?: StrokePress | null; }
interface AutoStroke extends StrokeBase { kind: 'auto'; press?: undefined; from?: number; to?: number; t0?: number; dur?: number; }
interface PeekStroke extends StrokeBase { kind: 'peek'; press?: undefined; }
type Stroke = UserStroke | AutoStroke | PeekStroke;
type PlanStep = ['top' | 'front', number, number, number] | ['press'];
interface PressState {
  rings: number[][][]; mode: 'tap' | 'hold' | 'auto'; ring: number; next: number;
  go: boolean; goAt: number; sched: boolean; held: Piece[]; center: Vec3 | null; rung: number;
}
interface PreviewCfg { pc: Piece; a: number; sg: number; F: number; t: number; p: number; c: number; thru: boolean; faint: boolean; }
interface HoverState { pc: Piece; a: number; sg: number; F: number; q: Vec3; }
interface SweepState { t0: number; old: THREE_NS.Group | null; mats: THREE_NS.Material[]; dur: number; inAt: number; }
interface GustState { t0: number; }

loadStage('libs');
const panel = document.getElementById('table')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; });
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const nowS = () => performance.now() / 1000;

/* ---------- colour: OKLCH in, sRGB out ---------- */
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
const gam = (x: number) => (x = clamp(x), x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
function rgb([L, C, h]: Vec3): Vec3 {
  let c = lin(L, C, h);
  // Chroma shrinks until the colour fits sRGB.
  for (let i = 0; i < 24 && (Math.min(c[0], c[1], c[2]) < -1e-4 || Math.max(c[0], c[1], c[2]) > 1.0001); i++) c = lin(L, (C *= 0.9), h);
  return [gam(c[0]), gam(c[1]), gam(c[2])];
}
// Each soap: colours, finish, light and inner pattern, all OKLCH.
// mode: 0 plain, 1 three layers, 2 marbled swirl.
// speck: share of tiny cells that hold a fleck, and their size.
// trans: light through thin parts; chalk: a pale outer skin.
// clear: a cloudy soap glows where thin and deepens where thick.
// glass: a truly clear soap; glow: the soft light at its edges.
// hard: how the soap cracks, 0 wet squelch to 1 dry crunch.
const SOAPS: SoapSpec[] = [
  { name: 'Mint', hard: 0.75, a: [0.8, 0.18, 160], sub: [0.58, 0.2, 160], rough: 0.62, spec: 0.5, sheen: 0.45, trans: 1.6, wrap: 0.6, chalk: 0, mode: 0, ink: [0.3, 0.07, 165] },
  { name: 'Amber', hard: 0.05, a: [0.78, 0.16, 74], sub: [0.72, 0.17, 66], rough: 0.1, spec: 1, sheen: 0.05, trans: 2.4, wrap: 0.9, chalk: 0, glass: 0.88, wax: 0.6, glow: 0.5, mode: 0, speck: [0.03, 2], sp: [0.88, 0.09, 80], ink: [0.27, 0.06, 50] },
  { name: 'Charcoal', hard: 1, a: [0.31, 0.008, 260], sub: [0.24, 0.012, 260], rough: 0.74, spec: 0.45, sheen: 0.35, trans: 0.25, wrap: 0.3, chalk: 0, glow: 0.08, mode: 0, speck: [0.05, 4.2], sp: [0.86, 0.03, 90], ink: [0.9, 0.05, 95] },
  { name: 'Layers', hard: 0.5, a: [0.94, 0.03, 95], b: [0.7, 0.19, 12], c: [0.52, 0.21, 300], sub: [0.62, 0.15, 340], rough: 0.55, spec: 0.5, sheen: 0.4, trans: 1.5, wrap: 0.6, chalk: 0, mode: 1, ink: [0.25, 0.06, 300] },
  // Coral is frosted: light sinks in, scatters and glows back out.
  { name: 'Coral', hard: 0.18, a: [0.85, 0.12, 42], sub: [0.52, 0.2, 20], rough: 0.4, spec: 0.7, sheen: 0.2, trans: 4.5, wrap: 1, chalk: 0, glass: 0.15, wax: 0.35, glow: 1.4, clear: 0.65, mode: 0, ink: [0.3, 0.08, 25] },
  { name: 'Swirl', hard: 0.28, a: [0.8, 0.11, 300], b: [0.5, 0.21, 306], c: [0.95, 0.03, 300], sub: [0.55, 0.14, 300], rough: 0.5, spec: 0.55, sheen: 0.4, trans: 1.7, wrap: 0.6, chalk: 0, mode: 2, ink: [0.25, 0.06, 300] },
];
const css = ([L, C, h]: Vec3) => `oklch(${L} ${C} ${h})`;
// The chip dot hints at each soap's pattern.
function swatchCss(v: SoapSpec) {
  if (v.mode === 1) return `linear-gradient(${css(v.c)} 0 33%, ${css(v.a)} 0 66%, ${css(v.b)} 0)`;
  if (v.mode === 2) return `repeating-linear-gradient(135deg, ${css(v.a)} 0 3px, ${css(v.b)} 0 5px)`;
  if (v.speck) return `radial-gradient(circle at 30% 40%, ${css(v.sp)} 0 1.2px, transparent 1.6px), radial-gradient(circle at 72% 65%, ${css(v.sp)} 0 1.2px, transparent 1.6px), ${css(v.a)}`;
  return css(v.a);
}
let soapAt = Math.floor(Math.random() * SOAPS.length);
// A pick slides a fresh bar of that soap in.
// A pick during the load waits for the first bar to settle.
function setSoap(i: number) {
  if (i === soapAt) return;
  soapAt = i;
  if (ready) newBar();
}
const coarse = matchMedia('(pointer: coarse)').matches;
const ui = initPage({ id: 'soap', bar: {
  choice: { label: 'Soap', value: String(soapAt),
    options: SOAPS.map((v, i) => ({ value: String(i), label: v.name, key: String(i + 1), dot: swatchCss(v) })),
    onPick: v => setSoap(+v) },
  actions: [
    { verb: 'new', label: 'New', key: 'N', onPress: () => newBar() },
    { verb: 'blow', label: 'Blow', key: 'B', onPress: () => blow() },
  ],
  quality: true,
  keys: coarse
    ? [['drag', 'score the soap'], ['drag from the mat', 'slice through the soap'], ['tap a cube', 'pop a scored cube'], ['hold a cube', 'spread the crack']]
    : [['drag', 'score the soap'], ['shift + drag', 'slice through the soap'], ['ctrl + click', 'pop the whole grid'], ['space', 'make the next cut']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Score the soap'], ['drag back and forth', 'Cut a score deeper'], ['drag from the mat', 'Slice through the soap'],
    ['shift + drag', 'Slice through the soap'], ['click', 'Pop a scored cube'], ['hold', 'Spread the crack'], ['release', 'Pop the cracked cubes'],
    ['ctrl + click', 'Pop the whole grid'], ['space', 'Make the next cut'], ['enter', 'Pop the whole grid'],
    ['B', 'Blow the small pieces off the mat'], ['N', 'Start a new bar'], ['1 2 3 4 5 6', 'Change the soap']],
} });

/* ---------- sound: synthesised, started by the first gesture ---------- */
const MAXV = 16, LEAD = 0.004;
let ac: AudioContext | null = null, out: GainNode | null = null, noise: AudioBuffer | null = null, askedAt = -1e9, voices = 0, tickNext = 0, thunkNext = 0, restT = 0;
let scrapeLo: GainNode | null = null, scrapeHi: GainNode | null = null, scrapeF: AudioParam | null = null, scrapeAt = 0;
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// Busy moments soften each voice; the compressor catches the rest.
const level = () => 1 / (1 + 0.08 * voices);

function audio() {
  if (!ac) {
    const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (err) { return; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.12;
    out = ac.createGain();
    out.gain.value = 0.6;
    out.connect(comp);
    comp.connect(ac.destination);
    // One second of white noise feeds every burst.
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // The scrape loops underneath, silent until the blade moves.
    const src = ac.createBufferSource(), body = ac.createBiquadFilter(), edge = ac.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    body.type = 'bandpass';
    body.frequency.value = 1800;
    body.Q.value = 0.8;
    edge.type = 'bandpass';
    edge.frequency.value = 6400;
    edge.Q.value = 1.3;
    scrapeLo = ac.createGain();
    scrapeHi = ac.createGain();
    scrapeLo.gain.value = scrapeHi.gain.value = 0;
    src.connect(body).connect(scrapeLo).connect(out);
    src.connect(edge).connect(scrapeHi).connect(out);
    src.start();
    scrapeF = body.frequency;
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
// Once the board settles, the context sleeps until the next gesture.
function rest() {
  clearTimeout(restT);
  if (!ac || ac.state !== 'running') return;
  restT = setTimeout(() => {
    if (!raf && !stroke && ac!.state === 'running') ac!.suspend()?.catch(() => {});
  }, 1500);
}
const GESTURE_KEYS = new Set([' ', 'n', 'N', 'b', 'B', 'Enter', '1', '2', '3', '4', '5', '6']);
function unlock(e: Event) {
  if (!sound.on || (e.type === 'keydown' && !GESTURE_KEYS.has((e as KeyboardEvent).key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!ac && e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
  audio();
}
// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

// The blade's scrape: bandpassed noise that follows its speed.
function scrape(v: number) {
  if (!scrapeLo) return;
  const s = live() ? clamp(v / 42) : 0;
  if (Math.abs(s - scrapeAt) < 0.01) return;
  scrapeAt = s;
  const t = ac!.currentTime, hd = hardness();
  scrapeLo.gain.setTargetAtTime(0.2 * s ** 0.8, t, 0.03);
  // Soft soap hums low; hard soap hisses bright.
  scrapeHi!.gain.setTargetAtTime(lerp(0.015, 0.09, hd) * s, t, 0.02);
  scrapeF!.setTargetAtTime(lerp(800, 1600, hd) + 1700 * s, t, 0.05);
}
// Crumbs: a tiny bandpassed tick, thinned when they pile up.
function crumb(amp: number, at = 0, pitch = 1) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t0 = a.currentTime + LEAD;
  let t = t0 + at;
  if (!at) {
    t = Math.max(t0, tickNext);
    if (t - t0 > 0.06) return;
    tickNext = t + 0.011 + Math.random() * 0.014;
  }
  const f = pitch * jit(0.25), g = level() * amp * jit(0.2);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  bp.type = 'bandpass';
  bp.frequency.value = 2900 * f;
  bp.Q.value = 1.8;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.9 * g, t + 0.0005);
  ng.gain.setTargetAtTime(0, t + 0.0005, 0.0035 + Math.random() * 0.003);
  src.connect(bp).connect(ng).connect(out!);
  src.start(t, Math.random() * 0.9, 0.04);
  track(src, ng, bp);
}
// Cubes breaking off: a short crumbly patter.
function crumble(n: number) {
  const a = live();
  if (!a) return;
  let at = 0.004;
  for (let k = 0; k < n; k++) {
    crumb(0.85 - k * 0.05, at, rnd(0.8, 1.3));
    at += rnd(0.008, 0.03);
  }
  tickNext = a.currentTime + LEAD + at;
}
// The soap's own hardness, 0 wet to 1 dry.
const hardness = () => SOAPS[Math.max(0, barSoap)].hard;
// A cube cracking free: one noise burst, then grit.
// Hard soaps snap bright and gritty; soft soaps squelch low.
function crunch(amp: number, at = 0) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const hd = hardness(), t = a.currentTime + LEAD + at, g = level() * amp * jit(0.15);
  const f = lerp(620, 2300, hd) * jit(0.15);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  bp.type = 'bandpass';
  bp.Q.value = lerp(0.9, 1.5, hd);
  // A soft soap's pitch falls, so it sounds wet.
  bp.frequency.setValueAtTime(f * lerp(1.9, 1, hd), t);
  bp.frequency.exponentialRampToValueAtTime(f * lerp(0.5, 0.9, hd), t + 0.07);
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.75 * g, t + 0.0015);
  ng.gain.setTargetAtTime(0, t + 0.0015, lerp(0.035, 0.011, hd));
  src.connect(bp).connect(ng).connect(out!);
  src.start(t, Math.random() * 0.8, 0.2);
  track(src, ng, bp);
  const n = Math.round(1 + 5 * hd);
  let dt = 0.004;
  for (let k = 0; k < n; k++) {
    crumb(amp * (0.6 - k * 0.06), at + dt, rnd(0.8, 1.35));
    dt += rnd(0.004, 0.016);
  }
}
// Pressure on the grid: fine high ticks as the scores give.
function creak(n: number) {
  const hd = hardness();
  let at = 0.002;
  for (let k = 0; k < n; k++) {
    crumb(lerp(0.12, 0.38, hd), at, rnd(1.2, 1.8) * lerp(0.6, 1, hd));
    at += rnd(0.006, 0.02);
  }
}
// Landing: a soft low knock and a dull slap on the mat.
function thunk(s: number, big: boolean) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t0 = a.currentTime + LEAD, t = Math.max(t0, thunkNext);
  if (t - t0 > 0.08) return;
  thunkNext = t + 0.05;
  const f = jit(0.06) * (big ? 1 : 1.45), g = level() * (0.3 + 0.7 * clamp(s)) * jit(0.1);
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.setValueAtTime(170 * f, t);
  o.frequency.exponentialRampToValueAtTime(78 * f, t + 0.09);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.55 * g, t + 0.004);
  og.gain.setTargetAtTime(0, t + 0.004, big ? 0.05 : 0.03);
  o.connect(og).connect(out!);
  o.start(t);
  o.stop(t + 0.32);
  const src = a.createBufferSource(), lp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  lp.type = 'lowpass';
  lp.frequency.value = 680 * f;
  lp.Q.value = 0.7;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.5 * g, t + 0.002);
  ng.gain.setTargetAtTime(0, t + 0.002, 0.016);
  src.connect(lp).connect(ng).connect(out!);
  src.start(t, Math.random() * 0.8, 0.12);
  track(o, og, ng, lp);
}
// The gust: breathy noise that swells, sweeps left to right, then fades.
function gustSound() {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD, d = reduce ? 0.5 : GUST_DUR;
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), hp = a.createBiquadFilter(), ng = a.createGain(), air = a.createGain();
  const pan = a.createStereoPanner ? a.createStereoPanner() : null;
  src.buffer = noise;
  src.loop = true;
  bp.type = 'bandpass';
  bp.Q.value = 0.7;
  bp.frequency.setValueAtTime(320, t);
  bp.frequency.exponentialRampToValueAtTime(1300, t + d * 0.35);
  bp.frequency.exponentialRampToValueAtTime(420, t + d);
  hp.type = 'highpass';
  hp.frequency.value = 3200;
  air.gain.value = 0.25;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.32, t + d * 0.3);
  ng.gain.setTargetAtTime(0, t + d * 0.45, d * 0.2);
  src.connect(bp).connect(ng);
  src.connect(hp).connect(air).connect(ng);
  if (pan) {
    pan.pan.setValueAtTime(-0.7, t);
    pan.pan.linearRampToValueAtTime(0.7, t + d);
    ng.connect(pan).connect(out!);
  } else ng.connect(out!);
  src.start(t, Math.random() * 0.5);
  src.stop(t + d * 1.6);
  track(src, ng, bp, hp, air, ...(pan ? [pan] : []));
}
// The sweep: a soft brush of filtered noise.
function whoosh() {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD, src = a.createBufferSource(), lp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(500, t);
  lp.frequency.exponentialRampToValueAtTime(1600, t + 0.35);
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.12, t + 0.22);
  ng.gain.setTargetAtTime(0, t + 0.3, 0.08);
  src.connect(lp).connect(ng).connect(out!);
  src.start(t, 0, 0.8);
  track(src, ng, lp);
}

/* ---------- the bar: a grid of soap cells ---------- */
// One cell is two thirds of a world unit, about four millimetres.
// The stage group scales cells to the world.
const K = 2 / 3;
// Physics time runs TS times faster, so falls keep their real pace.
// Speeds in cells grow by TS for the same reason.
const TS = 1 / Math.sqrt(K);
const NX = 24, NY = 12, NZ = 15, NC = NX * NY * NZ, SY = NX, SZ = NX * NY;
const OX = NX / 2, OZ = NZ / 2;
const DIM = [NX, NY, NZ], STRIDE = [1, SY, SZ];
const COORD = [new Uint8Array(NC), new Uint8Array(NC), new Uint8Array(NC)];
for (let id = 0; id < NC; id++) { COORD[0][id] = id % NX; COORD[1][id] = ((id / NX) | 0) % NY; COORD[2][id] = (id / SZ) | 0; }
// Each cell belongs to one piece.
// Piece 0 is the bar on the board.
const owner = new Int16Array(NC);
// Each cell's bond to its +x, +y and +z neighbour.
// Bond values: 0 whole, 1 scored, 2 cut, 3 crumbled.
const bond = [new Uint8Array(NC), new Uint8Array(NC), new Uint8Array(NC)];
// The face each score came in from.
const scoredFrom = [new Uint8Array(NC), new Uint8Array(NC), new Uint8Array(NC)];
const scorePlanes: Set<number>[] = [new Set(), new Set(), new Set()];
// The stroke axis that cut each bond, plus one; 0 means no blade.
const chatAx = [new Uint8Array(NC), new Uint8Array(NC), new Uint8Array(NC)];
// Chatter ridge spacing in cells for each cut plane; 0 means unset.
const chatPitch = [new Float32Array(NX + 1), new Float32Array(NY + 1), new Float32Array(NZ + 1)];
// A score is a fixed two cells deep; only a slice cuts through.
const SCORE = 2;
const co = [0, 0, 0];
const at3 = () => co[0] + SY * co[1] + SZ * co[2];
let pieces: Piece[] = [], bar = null as unknown as Piece;
// Bounds of the bar on the board, and each column's height.
const box: Box3I = { lo: [0, 0, 0], hi: [NX - 1, NY - 1, NZ - 1] };
const colTop = new Int8Array(NX * NZ);

function measure() {
  box.lo = [99, 99, 99];
  box.hi = [-1, -1, -1];
  colTop.fill(0);
  for (const id of bar.cells) {
    for (let a = 0; a < 3; a++) {
      const c = COORD[a][id];
      if (c < box.lo[a]) box.lo[a] = c;
      if (c > box.hi[a]) box.hi[a] = c;
    }
    const k = COORD[0][id] + NX * COORD[2][id], j = COORD[1][id] + 1;
    if (j > colTop[k]) colTop[k] = j;
  }
}
// Face d lies across axis d >> 1.
// Even faces point up their axis.
// Returns 0 hidden, 1 original skin, 2 cut face.
function exposure(id: number, d: number, ch: number) {
  const a = d >> 1, c = COORD[a][id];
  if (d & 1) {
    if (c === 0) return 1;
    const n = id - STRIDE[a];
    return owner[n] !== ch || bond[a][n] ? 2 : 0;
  }
  if (c === DIM[a] - 1) return 1;
  const n = id + STRIDE[a];
  return owner[n] !== ch || bond[a][id] ? 2 : 0;
}
// Connected groups of cells, joined by whole bonds.
const mark = new Int32Array(NC), seen = new Int32Array(NC);
let stampN = 0;
function groups(cells: number[]) {
  const tag = ++stampN;
  for (const id of cells) mark[id] = tag;
  const outG: number[][] = [];
  for (const id of cells) {
    if (seen[id] === tag) continue;
    const g = [id];
    seen[id] = tag;
    for (let h = 0; h < g.length; h++) {
      const c = g[h];
      for (let a = 0; a < 3; a++) {
        const k = COORD[a][c];
        if (k < DIM[a] - 1 && !bond[a][c]) {
          const n = c + STRIDE[a];
          if (mark[n] === tag && seen[n] !== tag) { seen[n] = tag; g.push(n); }
        }
        if (k > 0) {
          const n = c - STRIDE[a];
          if (!bond[a][n] && mark[n] === tag && seen[n] !== tag) { seen[n] = tag; g.push(n); }
        }
      }
    }
    outG.push(g);
  }
  return outG;
}
// A scored piece breaking free sheds its scored layer as crumbs.
function crumbleCells(cells: number[]) {
  const tag = ++stampN;
  for (const id of cells) mark[id] = tag;
  let dirs = 0;
  for (const id of cells) for (let a = 0; a < 3; a++) {
    if (bond[a][id] !== 1 || COORD[a][id] >= DIM[a] - 1) continue;
    if (mark[id + STRIDE[a]] === tag) dirs |= 1 << scoredFrom[a][id];
  }
  if (!dirs) return [cells];
  const lo = [99, 99, 99], hi = [-1, -1, -1];
  for (const id of cells) for (let a = 0; a < 3; a++) {
    const c = COORD[a][id];
    if (c < lo[a]) lo[a] = c;
    if (c > hi[a]) hi[a] = c;
  }
  for (let d = 0; d < 6; d++) {
    if (!(dirs & (1 << d))) continue;
    const a = d >> 1, edge = d & 1 ? lo[a] + SCORE : hi[a] - SCORE + 1;
    if (edge <= lo[a] || edge > hi[a]) continue;
    for (const id of cells) {
      if (COORD[a][id] === edge - 1 && mark[id + STRIDE[a]] === tag && !bond[a][id]) bond[a][id] = 3;
    }
  }
  return groups(cells);
}

/* ---------- surface: a smooth skin with crisp cuts ---------- */
// Each cell face is split S x S, so edges can round.
const S = 3, LX = NX * S + 1, LY = NY * S + 1, LXY = LX * LY, NL = LXY * (NZ * S + 1), LM = [1, LX, LXY];
// The bar's skin is a rounded box.
// RAD is its edge radius in cells.
const RAD = 2.25, GD = 0.12, HX = OX - RAD, HY = NY / 2 - RAD, HZ = OZ - RAD;
const lGen = new Int32Array(NL), lDone = new Int32Array(NL), lMask = new Uint16Array(NL);
const lPos = new Float32Array(NL * 3), lThin = new Float32Array(NL), lAo = new Float32Array(NL);
const vGen = new Int32Array(NL * 7), vAt = new Int32Array(NL * 7);
const faceBuf = new Int32Array(NC * 6), corner = new Int32Array((S + 1) * (S + 1));
const NRM = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
let gen = 0, vCap = 0, iCap = 0, vPos = null as unknown as Float32Array, vSoap = null as unknown as Float32Array, vChat = null as unknown as Float32Array, vIdx = null as unknown as Uint32Array;

// Looks for a cut across plane b beside a lattice point.
// Returns 0 none, 1 a piece's edge, 2 an inner score.
function severedNear(a: number, b: number, lu: number, lv: number, ch: number) {
  const u = (a + 1) % 3, v = (a + 2) % 3;
  const u0 = Math.floor(lu / S), v0 = Math.floor(lv / S);
  const u1 = lu % S ? u0 : u0 - 1, v1 = lv % S ? v0 : v0 - 1;
  let best = 0;
  for (let cu = u1; cu <= u0; cu++) for (let cv = v1; cv <= v0; cv++) {
    if (cu < 0 || cu >= DIM[u] || cv < 0 || cv >= DIM[v]) continue;
    co[a] = b - 1; co[u] = cu; co[v] = cv;
    const lo = at3(), ol = owner[lo] === ch, oh = owner[lo + STRIDE[a]] === ch;
    if ((!ol && !oh) || !bond[a][lo]) continue;
    if (ol && oh) return 2;
    best = 1;
  }
  return best;
}
// Smooth 3D value noise, zero to one.
function hash3(x: number, y: number, z: number) {
  let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) & 0xffff) / 0xffff;
}
function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t: number) => t * t * (3 - 2 * t), u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const c = (i: number, j: number, k: number) => hash3(xi + i, yi + j, zi + k);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v), lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
// Points past the rounded skin slide onto it.
// Axes set in lock stay put.
// nrm, when given, gets the skin normal.
const SK: Vec3 = [0, 0, 0];
function skin(P: Vec3, lock: number, nrm: Vec3 | null) {
  let x = P[0], y = P[1], z = P[2], moved = false;
  for (let it = 0; it < 6; it++) {
    const py = y - NY / 2;
    const qx = Math.max(Math.abs(x) - HX, 0), qy = Math.max(Math.abs(py) - HY, 0), qz = Math.max(Math.abs(z) - HZ, 0);
    const len = Math.hypot(qx, qy, qz), sd = len - RAD;
    if (sd <= 1e-4) break;
    const gx = lock & 1 ? 0 : (qx / len) * Math.sign(x), gy = lock & 2 ? 0 : (qy / len) * Math.sign(py), gz = lock & 4 ? 0 : (qz / len) * Math.sign(z);
    const g2 = gx * gx + gy * gy + gz * gz;
    if (g2 < 1e-6) break;
    x -= (gx * sd) / g2; y -= (gy * sd) / g2; z -= (gz * sd) / g2;
    moved = true;
  }
  P[0] = x; P[1] = y; P[2] = z;
  if (nrm && moved) {
    const py = y - NY / 2;
    const qx = Math.max(Math.abs(x) - HX, 0) * Math.sign(x), qy = Math.max(Math.abs(py) - HY, 0) * Math.sign(py), qz = Math.max(Math.abs(z) - HZ, 0) * Math.sign(z);
    const l = Math.hypot(qx, qy, qz);
    if (l > 1e-6) { nrm[0] = qx / l; nrm[1] = qy / l; nrm[2] = qz / l; }
  }
  return moved;
}
// Position, thinness and shading of one lattice point.
function lattice(L: number, ch: number) {
  lDone[L] = gen;
  const lx = L % LX, ly = ((L / LX) | 0) % LY, lz = (L / LXY) | 0;
  const mask = lMask[L], cm = mask >> 6, all = (mask | cm) & 63;
  let x = lx / S - OX, y = ly / S, z = lz / S - OZ;
  // Points on cut planes stay on their plane.
  SK[0] = x; SK[1] = y; SK[2] = z;
  const edge = skin(SK, (cm & 3 ? 1 : 0) | (cm & 12 ? 2 : 0) | (cm & 48 ? 4 : 0), null);
  x = SK[0]; y = SK[1]; z = SK[2];
  let nx = 0, ny = 0, nz = 0;
  for (let d = 0; d < 6; d++) if (all & (1 << d)) { nx += NRM[d][0]; ny += NRM[d][1]; nz += NRM[d][2]; }
  const nl = Math.hypot(nx, ny, nz);
  // The old skin is worn: shallow dips, a little deeper on the edges.
  // Cut faces stay flat and fresh.
  if (!cm && nl > 0) {
    const w = (edge ? 0.05 : 0.02) * noise3(x * 0.6, y * 0.6, z * 0.6) ** 2;
    x -= (nx / nl) * w; y -= (ny / nl) * w; z -= (nz / nl) * w;
  }
  // Thickness inward sets how much light shines through.
  let thick = 9;
  if (nl > 0) {
    const ix = -nx / nl, iy = -ny / nl, iz = -nz / nl;
    for (let t = 0.5; t < 9; t += 0.5) {
      const ci = Math.floor(x + OX + ix * t), cj = Math.floor(y + iy * t), ck = Math.floor(z + OZ + iz * t);
      if (ci < 0 || ci >= NX || cj < 0 || cj >= NY || ck < 0 || ck >= NZ || owner[ci + SY * cj + SZ * ck] !== ch) { thick = t; break; }
    }
  }
  lThin[L] = Math.exp(-thick / 3.3);
  // Cut edges get a soft bevel.
  // Scores get a dark hairline groove.
  const lc = [lx, ly, lz];
  let gx = 0, gy = 0, gz = 0, ao = 1;
  for (let a = 0; a < 3; a++) {
    const m = lc[a] % S;
    let b, k;
    if (m === 0) { b = lc[a] / S; k = 1; }
    else if (m === 1) { b = (lc[a] - 1) / S; k = 0.3; }
    else if (m === S - 1) { b = (lc[a] + 1) / S; k = 0.3; }
    else continue;
    if (b <= 0 || b >= DIM[a]) continue;
    const kind = severedNear(a, b, lc[(a + 1) % 3], lc[(a + 2) % 3], ch);
    if (!kind) continue;
    let dx = 0, dy = 0, dz = 0;
    for (let d = 0; d < 6; d++) if ((all & (1 << d)) && d >> 1 !== a) { dx -= NRM[d][0]; dy -= NRM[d][1]; dz -= NRM[d][2]; }
    const dl = Math.hypot(dx, dy, dz);
    if (!dl) continue;
    const g = (GD * k) / dl;
    gx += dx * g; gy += dy * g; gz += dz * g;
    if (kind === 2) ao *= k === 1 ? 0.5 : 0.9;
  }
  const gl = Math.hypot(gx, gy, gz);
  if (gl > GD * 1.2) { const s = (GD * 1.2) / gl; gx *= s; gy *= s; gz *= s; }
  lPos[L * 3] = x + gx;
  lPos[L * 3 + 1] = y + gy;
  lPos[L * 3 + 2] = z + gz;
  lAo[L] = ao;
}
// One mesh per piece; shared vertices keep the skin smooth.
// Cut faces get their own vertices, so cut edges stay crisp.
function buildGeometry(ch: number, cells: number[], bottom: boolean) {
  gen++;
  let nf = 0;
  for (const id of cells) for (let d = 0; d < 6; d++) {
    if (!bottom && d === 3 && COORD[1][id] === 0) continue;
    const e = exposure(id, d, ch);
    if (!e) continue;
    faceBuf[nf++] = (id << 4) | (d << 1) | (e - 1);
    const a = d >> 1, u = (a + 1) % 3, v = (a + 2) % 3, bit = e === 1 ? 1 << d : 64 << d;
    const base = (COORD[a][id] + (d & 1 ? 0 : 1)) * S * LM[a] + COORD[u][id] * S * LM[u] + COORD[v][id] * S * LM[v];
    for (let sv = 0; sv <= S; sv++) for (let su = 0; su <= S; su++) {
      const L = base + su * LM[u] + sv * LM[v];
      if (lGen[L] !== gen) { lGen[L] = gen; lMask[L] = 0; }
      lMask[L] |= bit;
    }
  }
  const maxV = nf * (S + 1) * (S + 1), maxI = nf * S * S * 6;
  if (maxV > vCap) { vCap = maxV; vPos = new Float32Array(vCap * 3); vSoap = new Float32Array(vCap * 3); vChat = new Float32Array(vCap * 2); }
  if (maxI > iCap) { iCap = maxI; vIdx = new Uint32Array(iCap); }
  let nv = 0, ni = 0;
  for (let f = 0; f < nf; f++) {
    const fb = faceBuf[f], id = fb >> 4, d = (fb >> 1) & 7, isCut = fb & 1, grp = isCut ? 1 + d : 0;
    const a = d >> 1, u = (a + 1) % 3, v = (a + 2) % 3;
    const base = (COORD[a][id] + (d & 1 ? 0 : 1)) * S * LM[a] + COORD[u][id] * S * LM[u] + COORD[v][id] * S * LM[v];
    // A blade cut carries chatter: its axis and the plane's ridge pitch.
    const plane = COORD[a][id] + (d & 1 ? 0 : 1), ax = isCut ? chatAx[a][d & 1 ? id - STRIDE[a] : id] - 1 : -1;
    const pitch = ax >= 0 ? chatPitch[a][plane] || 0.3 : 0;
    for (let sv = 0; sv <= S; sv++) for (let su = 0; su <= S; su++) {
      const L = base + su * LM[u] + sv * LM[v], key = L * 7 + grp;
      if (vGen[key] !== gen) {
        vGen[key] = gen;
        vAt[key] = nv;
        if (lDone[L] !== gen) lattice(L, ch);
        vPos[nv * 3] = lPos[L * 3];
        vPos[nv * 3 + 1] = lPos[L * 3 + 1];
        vPos[nv * 3 + 2] = lPos[L * 3 + 2];
        vSoap[nv * 3] = isCut;
        vSoap[nv * 3 + 1] = lThin[L];
        vSoap[nv * 3 + 2] = lAo[L];
        // Ridge phase runs along the stroke axis, in ridges.
        const along = ax === u ? COORD[u][id] * S + su : COORD[v][id] * S + sv;
        vChat[nv * 2] = pitch ? along / S / pitch + 0.37 * plane : 0;
        vChat[nv * 2 + 1] = pitch;
        nv++;
      }
      corner[sv * (S + 1) + su] = vAt[key];
    }
    for (let sv = 0; sv < S; sv++) for (let su = 0; su < S; su++) {
      const p0 = corner[sv * (S + 1) + su], p1 = corner[sv * (S + 1) + su + 1];
      const p2 = corner[(sv + 1) * (S + 1) + su + 1], p3 = corner[(sv + 1) * (S + 1) + su];
      if (d & 1) { vIdx[ni++] = p0; vIdx[ni++] = p2; vIdx[ni++] = p1; vIdx[ni++] = p0; vIdx[ni++] = p3; vIdx[ni++] = p2; }
      else { vIdx[ni++] = p0; vIdx[ni++] = p1; vIdx[ni++] = p2; vIdx[ni++] = p0; vIdx[ni++] = p2; vIdx[ni++] = p3; }
    }
  }
  // Area-weighted normals.
  const pos = vPos.slice(0, nv * 3), nrm = new Float32Array(nv * 3);
  for (let i = 0; i < ni; i += 3) {
    const a = vIdx[i] * 3, b = vIdx[i + 1] * 3, c = vIdx[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
    const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx;
    nrm[a] += cx; nrm[a + 1] += cy; nrm[a + 2] += cz;
    nrm[b] += cx; nrm[b + 1] += cy; nrm[b + 2] += cz;
    nrm[c] += cx; nrm[c + 1] += cy; nrm[c + 2] += cz;
  }
  for (let i = 0; i < nv * 3; i += 3) {
    const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1;
    nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('aSoap', new THREE.BufferAttribute(vSoap.slice(0, nv * 3), 3));
  g.setAttribute('aChat', new THREE.BufferAttribute(vChat.slice(0, nv * 2), 2));
  // Pieces sit in the bar's frame, so rest is the position.
  g.setAttribute('aRest', g.attributes.position);
  g.setIndex(new THREE.BufferAttribute(nv < 65536 ? Uint16Array.from(vIdx.subarray(0, ni)) : vIdx.slice(0, ni), 1));
  g.computeBoundingSphere();
  return g;
}

/* ---------- pieces: particles held rigid by shape matching ---------- */
const PMAX = 60000;
const PX = new Float32Array(PMAX), PY = new Float32Array(PMAX), PZ = new Float32Array(PMAX);
const QX = new Float32Array(PMAX), QY = new Float32Array(PMAX), QZ = new Float32Array(PMAX);
const VX = new Float32Array(PMAX), VY = new Float32Array(PMAX), VZ = new Float32Array(PMAX);
const RX = new Float32Array(PMAX), RY = new Float32Array(PMAX), RZ = new Float32Array(PMAX);
const PR = new Float32Array(PMAX), PO = new Int32Array(PMAX);
// PS marks particles that touch other pieces.
// PT marks particles touching the board last substep.
const PS = new Uint8Array(PMAX), PT = new Uint8Array(PMAX);
let pN = 0;
const awake: Piece[] = [];
// Units are cells; gravity runs a little slower than real.
const GRAV = 700, SUBH = 1 / 360, MU_S = 0.75, MU_K = 0.5;
// Mat size in world units, then in cells.
// Its top is y = 0.
const BW = 40, BD = 26, BT = 0.5, BWc = BW / K, BDc = BD / K, BTc = BT / K;
const HT = 4096, hStart = new Int32Array(HT + 1), hList = new Int32Array(PMAX);
const hashOf = (x: number, y: number, z: number) => (Math.imul(x, 92837111) ^ Math.imul(y, 689287499) ^ Math.imul(z, 283923481)) & (HT - 1);
const RM9 = new Float64Array(9);
function rot(w: number, x: number, y: number, z: number) {
  const r = RM9;
  r[0] = 1 - 2 * (y * y + z * z); r[1] = 2 * (x * y - w * z); r[2] = 2 * (x * z + w * y);
  r[3] = 2 * (x * y + w * z); r[4] = 1 - 2 * (x * x + z * z); r[5] = 2 * (y * z - w * x);
  r[6] = 2 * (x * z - w * y); r[7] = 2 * (y * z + w * x); r[8] = 1 - 2 * (x * x + y * y);
  return r;
}
function spawn(cells: number[]): Piece {
  const pc: Piece = { id: pieces.length, cells, mesh: null, start: 0, n: 0, ncell: cells.length, q: [1, 0, 0, 0], c0: [0, 0, 0], c: [0, 0, 0], awake: false, dead: false, still: 0, age: 0, impact: 0, snd: -1 };
  pieces.push(pc);
  for (const id of cells) owner[id] = pc.id;
  return pc;
}
// Particles at cell centres, plus the extreme corners for the board.
// A child of a moved piece starts in its parent's pose.
function arm(pc: Piece, f: LaunchField, loose: boolean, parent: Piece | null = null) {
  pc.start = pN;
  for (const c of pc.cells) {
    const p = pN++;
    PX[p] = COORD[0][c] + 0.5 - OX; PY[p] = COORD[1][c] + 0.5; PZ[p] = COORD[2][c] + 0.5 - OZ;
    PR[p] = 0.5; PO[p] = pc.id; PT[p] = 0;
    let s = 0;
    for (let d = 0; d < 6 && !s; d++) if (exposure(c, d, pc.id)) s = 1;
    PS[p] = s;
  }
  for (let sx = -1; sx <= 1; sx += 2) for (let sy = -1; sy <= 1; sy += 2) for (let sz = -1; sz <= 1; sz += 2) {
    let best = -1e9, bx = 0, by = 0, bz = 0;
    for (const c of pc.cells) {
      const x = COORD[0][c] + (sx > 0 ? 1 : 0) - OX, y = COORD[1][c] + (sy > 0 ? 1 : 0), z = COORD[2][c] + (sz > 0 ? 1 : 0) - OZ;
      const v = sx * x + sy * y + sz * z;
      if (v > best) { best = v; bx = x; by = y; bz = z; }
    }
    const p = pN++;
    PX[p] = bx; PY[p] = by; PZ[p] = bz; PR[p] = 0; PO[p] = pc.id; PS[p] = 0; PT[p] = 0;
  }
  pc.n = pN - pc.start;
  let cx = 0, cy = 0, cz = 0;
  for (let p = pc.start; p < pN; p++) { cx += PX[p]; cy += PY[p]; cz += PZ[p]; }
  cx /= pc.n; cy /= pc.n; cz /= pc.n;
  pc.c0 = [cx, cy, cz];
  pc.c = [cx, cy, cz];
  for (let p = pc.start; p < pN; p++) { RX[p] = PX[p] - cx; RY[p] = PY[p] - cy; RZ[p] = PZ[p] - cz; }
  if (parent) {
    const r = rot(...parent.q).slice(), o = parent.c0, c = parent.c;
    for (let p = pc.start; p < pN; p++) {
      const x = PX[p] - o[0], y = PY[p] - o[1], z = PZ[p] - o[2];
      PX[p] = c[0] + r[0] * x + r[1] * y + r[2] * z;
      PY[p] = c[1] + r[3] * x + r[4] * y + r[5] * z;
      PZ[p] = c[2] + r[6] * x + r[7] * y + r[8] * z;
    }
    const x = cx - o[0], y = cy - o[1], z = cz - o[2];
    pc.q = parent.q.slice() as Quat;
    pc.c = [c[0] + r[0] * x + r[1] * y + r[2] * z, c[1] + r[3] * x + r[4] * y + r[5] * z, c[2] + r[6] * x + r[7] * y + r[8] * z];
    [cx, cy, cz] = pc.c;
  }
  // Crumbs get their own little jolt and spin.
  // Physics time runs fast.
  // So speeds grow by TS and spins shrink by TS.
  const k = reduce ? 0.4 : 1, kv = k * TS, kw = k / TS;
  let jx = 0, jy = 0, jz = 0, wx = 0, wy = 0, wz = 0;
  if (loose) {
    jx = rnd(-2.5, 2.5) * kv; jy = rnd(2, 6) * kv; jz = rnd(-2.5, 2.5) * kv;
    wx = rnd(-6, 6) * kw; wy = rnd(-3, 3) * kw; wz = rnd(-6, 6) * kw;
  }
  for (let p = pc.start; p < pN; p++) {
    const x = PX[p], y = PY[p], z = PZ[p];
    QX[p] = x; QY[p] = y; QZ[p] = z;
    const rx = x - f.fx, ry = y - f.fy, rz = z - f.fz, sx = x - cx, sy = y - cy, sz = z - cz;
    VX[p] = f.nx * f.push + (f.wy * rz - f.wz * ry) + jx + (wy * sz - wz * sy);
    VY[p] = f.ny * f.push + (f.wz * rx - f.wx * rz) + jy + (wz * sx - wx * sz);
    VZ[p] = f.nz * f.push + (f.wx * ry - f.wy * rx) + jz + (wx * sy - wy * sx);
  }
  // A slab tips exactly about its foot, then joins the others.
  if (f.tip && !loose) pc.kin = { ...f.tip, th: 0, bounced: false };
  const mesh = new THREE.Mesh(buildGeometry(pc.id, pc.cells, true), barMat);
  mesh.matrixAutoUpdate = false;
  stage.add(mesh);
  pc.mesh = mesh;
  place(pc);
  wakePiece(pc);
}
// A piece cut apart hands its cells on and leaves the board.
function retire(pc: Piece) {
  pc.dead = true;
  pc.ncell = pc.n = 0;
  pc.cells = [];
  pc.mesh!.removeFromParent();
  pc.mesh!.geometry.dispose();
  const i = awake.indexOf(pc);
  if (i >= 0) awake.splice(i, 1);
  pc.awake = false;
}
function wakePiece(pc: Piece) {
  if (pc.awake || pc === bar || pc.frozen || pc.dead || pc.held) return;
  pc.awake = true;
  pc.still = 0;
  pc.age = 0;
  for (let p = pc.start, e = p + pc.n; p < e; p++) { QX[p] = PX[p]; QY[p] = PY[p]; QZ[p] = PZ[p]; }
  awake.push(pc);
}
function hashBuild() {
  hStart.fill(0);
  for (const pc of pieces) {
    if (pc === bar || pc.frozen) continue;
    for (let p = pc.start, e = p + pc.ncell; p < e; p++) if (PS[p]) hStart[hashOf(Math.floor(PX[p]), Math.floor(PY[p]), Math.floor(PZ[p]))]++;
  }
  for (let i = 1; i <= HT; i++) hStart[i] += hStart[i - 1];
  for (const pc of pieces) {
    if (pc === bar || pc.frozen) continue;
    for (let p = pc.start, e = p + pc.ncell; p < e; p++) if (PS[p]) hList[--hStart[hashOf(Math.floor(PX[p]), Math.floor(PY[p]), Math.floor(PZ[p]))]] = p;
  }
}
// Static friction holds small slips.
// Kinetic friction trims larger ones.
function rub(p: number, nx: number, ny: number, nz: number, pen: number, wa: number, q: number, wb: number) {
  let rx = PX[p] - QX[p], ry = PY[p] - QY[p], rz = PZ[p] - QZ[p];
  if (q >= 0) { rx -= PX[q] - QX[q]; ry -= PY[q] - QY[q]; rz -= PZ[q] - QZ[q]; }
  const rn = rx * nx + ry * ny + rz * nz;
  const tx = rx - rn * nx, ty = ry - rn * ny, tz = rz - rn * nz, tl = Math.hypot(tx, ty, tz);
  if (tl < 1e-9) return;
  const k = tl < MU_S * pen ? 1 : Math.min(1, (MU_K * pen) / tl);
  PX[p] -= tx * k * wa; PY[p] -= ty * k * wa; PZ[p] -= tz * k * wa;
  if (q >= 0) { PX[q] += tx * k * wb; PY[q] += ty * k * wb; PZ[q] += tz * k * wb; }
}
function board(p: number, pc: Piece, first: boolean) {
  const x = PX[p], z = PZ[p], floor = Math.abs(x) < BWc / 2 && Math.abs(z) < BDc / 2 ? 0 : -BTc;
  const pen = floor + PR[p] - PY[p];
  if (pen <= 0) { if (first) PT[p] = 0; return; }
  if (first) {
    if (!PT[p] && VY[p] < -10 * TS) pc.impact = Math.max(pc.impact, -VY[p]);
    PT[p] = 1;
  }
  PY[p] += pen;
  rub(p, 0, 1, 0, pen, 1, -1, 0);
}
// Sphere against the cells of the bar on the board.
function barHit(p: number) {
  const r = PR[p];
  let x = PX[p] + OX, y = PY[p], z = PZ[p] + OZ;
  if (x < box.lo[0] - 1 || x > box.hi[0] + 2 || y > box.hi[1] + 2 || z < box.lo[2] - 1 || z > box.hi[2] + 2) return;
  const x0 = x, y0 = y, z0 = z;
  const i0 = Math.max(0, Math.floor(x - r)), i1 = Math.min(NX - 1, Math.floor(x + r));
  const j0 = Math.max(0, Math.floor(y - r)), j1 = Math.min(NY - 1, Math.floor(y + r));
  const k0 = Math.max(0, Math.floor(z - r)), k1 = Math.min(NZ - 1, Math.floor(z + r));
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
    if (owner[i + SY * j + SZ * k] !== bar.id) continue;
    const dx = x - clamp(x, i, i + 1), dy = y - clamp(y, j, j + 1), dz = z - clamp(z, k, k + 1), d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-10) {
      const d = Math.sqrt(d2), s = (r - d) / d;
      x += dx * s; y += dy * s; z += dz * s;
    } else {
      // A centre inside a cell leaves by its nearest face.
      const f = [x - i, i + 1 - x, y - j, j + 1 - y, z - k, k + 1 - z];
      let m = 0;
      for (let q = 1; q < 6; q++) if (f[q] < f[m]) m = q;
      const push = f[m] + r;
      if (m === 0) x -= push; else if (m === 1) x += push; else if (m === 2) y -= push; else if (m === 3) y += push; else if (m === 4) z -= push; else z += push;
    }
  }
  const mx = x - x0, my = y - y0, mz = z - z0, ml = Math.hypot(mx, my, mz);
  if (!ml) return;
  PX[p] = x - OX; PY[p] = y; PZ[p] = z - OZ;
  rub(p, mx / ml, my / ml, mz / ml, ml, 1, -1, 0);
}
function contacts(first: boolean) {
  for (const pc of awake) for (let p = pc.start, e = p + pc.ncell; p < e; p++) {
    if (!PS[p]) continue;
    const ix = Math.floor(PX[p]), iy = Math.floor(PY[p]), iz = Math.floor(PZ[p]);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const h = hashOf(ix + a, iy + b, iz + c);
      for (let k = hStart[h], ke = hStart[h + 1]; k < ke; k++) {
        const q = hList[k], o = pieces[PO[q]];
        if (o === pc) continue;
        let dx = PX[p] - PX[q], dy = PY[p] - PY[q], dz = PZ[p] - PZ[q];
        const d2 = dx * dx + dy * dy + dz * dz;
        // A tipping slab shoves crumbs aside but stops at anything big.
        if (pc.kin) { if (d2 < 0.8 && o.ncell * 4 >= pc.ncell) pc.release = true; continue; }
        if ((o.awake && !o.kin && q < p) || d2 >= 1 || d2 < 1e-12) continue;
        const d = Math.sqrt(d2), pen = 1 - d;
        dx /= d; dy /= d; dz /= d;
        if (first) {
          const vn = (VX[p] - VX[q]) * dx + (VY[p] - VY[q]) * dy + (VZ[p] - VZ[q]) * dz;
          if (vn < -20 * TS) pc.impact = Math.max(pc.impact, -vn * 0.6);
          if (!o.awake && vn < -9 * TS) wakePiece(o);
        }
        // Lighter pieces give way more.
        const wa = o.awake && !o.kin ? o.ncell / (o.ncell + pc.ncell) : 1, wb = 1 - wa;
        PX[p] += dx * pen * wa; PY[p] += dy * pen * wa; PZ[p] += dz * pen * wa;
        if (wb) { PX[q] -= dx * pen * wb; PY[q] -= dy * pen * wb; PZ[q] -= dz * pen * wb; }
        rub(p, dx, dy, dz, pen, wa, wb ? q : -1, wb);
      }
    }
  }
}
// The best rotation from rest to now, refined from last step's.
function match(pc: Piece) {
  const s = pc.start, e = s + pc.n, n = pc.n;
  let cx = 0, cy = 0, cz = 0;
  for (let p = s; p < e; p++) { cx += PX[p]; cy += PY[p]; cz += PZ[p]; }
  cx /= n; cy /= n; cz /= n;
  let a00 = 0, a01 = 0, a02 = 0, a10 = 0, a11 = 0, a12 = 0, a20 = 0, a21 = 0, a22 = 0;
  for (let p = s; p < e; p++) {
    const x = PX[p] - cx, y = PY[p] - cy, z = PZ[p] - cz, rx = RX[p], ry = RY[p], rz = RZ[p];
    a00 += x * rx; a01 += x * ry; a02 += x * rz;
    a10 += y * rx; a11 += y * ry; a12 += y * rz;
    a20 += z * rx; a21 += z * ry; a22 += z * rz;
  }
  let [qw, qx, qy, qz] = pc.q;
  for (let it = 0; it < 4; it++) {
    const r = rot(qw, qx, qy, qz);
    const ox = r[3] * a20 - r[6] * a10 + r[4] * a21 - r[7] * a11 + r[5] * a22 - r[8] * a12;
    const oy = r[6] * a00 - r[0] * a20 + r[7] * a01 - r[1] * a21 + r[8] * a02 - r[2] * a22;
    const oz = r[0] * a10 - r[3] * a00 + r[1] * a11 - r[4] * a01 + r[2] * a12 - r[5] * a02;
    const den = Math.abs(r[0] * a00 + r[3] * a10 + r[6] * a20 + r[1] * a01 + r[4] * a11 + r[7] * a21 + r[2] * a02 + r[5] * a12 + r[8] * a22) + 1e-9;
    const wx = ox / den, wy = oy / den, wz = oz / den, w = Math.hypot(wx, wy, wz);
    if (w < 1e-9) break;
    const hs = Math.sin(w / 2) / w, dw = Math.cos(w / 2), dx = wx * hs, dy = wy * hs, dz = wz * hs;
    const nw = dw * qw - dx * qx - dy * qy - dz * qz;
    const nx = dw * qx + dx * qw + dy * qz - dz * qy;
    const ny = dw * qy - dx * qz + dy * qw + dz * qx;
    const nz = dw * qz + dx * qy - dy * qx + dz * qw;
    const l = Math.hypot(nw, nx, ny, nz);
    qw = nw / l; qx = nx / l; qy = ny / l; qz = nz / l;
  }
  pc.q[0] = qw; pc.q[1] = qx; pc.q[2] = qy; pc.q[3] = qz;
  pc.c[0] = cx; pc.c[1] = cy; pc.c[2] = cz;
  const r = rot(qw, qx, qy, qz);
  for (let p = s; p < e; p++) {
    const rx = RX[p], ry = RY[p], rz = RZ[p];
    PX[p] = cx + r[0] * rx + r[1] * ry + r[2] * rz;
    PY[p] = cy + r[3] * rx + r[4] * ry + r[5] * rz;
    PZ[p] = cz + r[6] * rx + r[7] * ry + r[8] * rz;
  }
}
// A tipping slab turns about its foot under gravity's torque.
function tip(pc: Piece, h: number) {
  const k = pc.kin!;
  k.w += ((GRAV * (k.hc * Math.sin(k.th) - k.d * Math.cos(k.th))) / k.k2) * h;
  k.th += k.w * h;
  if (k.th >= Math.PI / 2) {
    // Flat on its face: one small bounce, then it rests.
    k.th = Math.PI / 2;
    pc.impact = Math.max(pc.impact, k.w * k.tall * (k.bounced ? 0.5 : 1));
    if (!k.bounced && k.w > 2 * TS && !reduce) { k.w *= -0.2; k.bounced = true; }
    else pc.soft = true;
  }
  const s = Math.sin(k.th / 2), q = pc.q, F = k.foot, o = pc.c0;
  q[0] = Math.cos(k.th / 2); q[1] = k.axis[0] * s; q[2] = 0; q[3] = k.axis[2] * s;
  const r = rot(q[0], q[1], q[2], q[3]);
  for (let p = pc.start, e = p + pc.n; p < e; p++) {
    const x = o[0] + RX[p] - F[0], y = o[1] + RY[p] - F[1], z = o[2] + RZ[p] - F[2];
    QX[p] = PX[p]; QY[p] = PY[p]; QZ[p] = PZ[p];
    PX[p] = F[0] + r[0] * x + r[1] * y + r[2] * z;
    PY[p] = F[1] + r[3] * x + r[4] * y + r[5] * z;
    PZ[p] = F[2] + r[6] * x + r[7] * y + r[8] * z;
  }
  const x = o[0] - F[0], y = o[1] - F[1], z = o[2] - F[2];
  pc.c[0] = F[0] + r[0] * x + r[1] * y + r[2] * z;
  pc.c[1] = F[1] + r[3] * x + r[4] * y + r[5] * z;
  pc.c[2] = F[2] + r[6] * x + r[7] * y + r[8] * z;
}
function substep(h: number) {
  const damp = 1 - (reduce ? 2.4 : 0.35) * h;
  for (const pc of awake) {
    if (pc.kin) { tip(pc, h); continue; }
    // A nearly still piece is damped hard, so piles stop jittering.
    const dk = pc.slow && !pc.wind ? 1 - 9 * h : damp;
    // The gust pushes high particles harder, so crumbs tumble.
    const wa = (pc.wind || 0) * 1300 * h, wl = (pc.wind || 0) * 520 * h, cy = pc.c[1];
    for (let p = pc.start, e = p + pc.n; p < e; p++) {
      VY[p] -= GRAV * h;
      if (wa) {
        const k = 1 + 0.6 * (PY[p] - cy);
        VX[p] += GUST_DIR[0] * wa * k; VZ[p] += GUST_DIR[1] * wa * k; VY[p] += wl;
      }
      VX[p] *= dk; VY[p] *= dk; VZ[p] *= dk;
      QX[p] = PX[p]; QY[p] = PY[p]; QZ[p] = PZ[p];
      PX[p] += VX[p] * h; PY[p] += VY[p] * h; PZ[p] += VZ[p] * h;
    }
  }
  hashBuild();
  for (let it = 0; it < 2; it++) {
    for (const pc of awake) {
      if (pc.kin) continue;
      for (let p = pc.start, e = p + pc.n; p < e; p++) {
        board(p, pc, !it);
        if (PS[p]) barHit(p);
      }
    }
    contacts(!it);
    for (const pc of awake) if (!pc.kin) match(pc);
  }
  const ih = 1 / h;
  for (const pc of awake) {
    // Landing soaks up most of the swing.
    // A collision just lets go.
    const keep = pc.soft ? 0.08 : 1;
    if (pc.soft || pc.release) pc.kin = null;
    pc.soft = pc.release = false;
    for (let p = pc.start, e = p + pc.n; p < e; p++) {
      let vx = (PX[p] - QX[p]) * ih * keep, vy = (PY[p] - QY[p]) * ih * keep, vz = (PZ[p] - QZ[p]) * ih * keep;
      const s2 = vx * vx + vy * vy + vz * vz;
      const cap = 160 * TS;
      if (s2 > cap * cap) { const k = cap / Math.sqrt(s2); vx *= k; vy *= k; vz *= k; }
      VX[p] = vx; VY[p] = vy; VZ[p] = vz;
    }
  }
}
function place(pc: Piece) {
  const r = rot(...pc.q), c = pc.c, o = pc.c0;
  pc.mesh!.matrix.set(
    r[0], r[1], r[2], c[0] - (r[0] * o[0] + r[1] * o[1] + r[2] * o[2]),
    r[3], r[4], r[5], c[1] - (r[3] * o[0] + r[4] * o[1] + r[5] * o[2]),
    r[6], r[7], r[8], c[2] - (r[6] * o[0] + r[7] * o[1] + r[8] * o[2]),
    0, 0, 0, 1,
  );
  pc.mesh!.matrixWorldNeedsUpdate = true;
}
function physics(dt: number) {
  if (!awake.length) return false;
  // A frame with no time passed has nothing to step.
  if (dt < 1e-4) return true;
  const n = Math.min(16, Math.max(1, Math.ceil(dt / SUBH - 0.01)));
  for (const pc of awake) pc.wind = gust && pc.blow ? windAt(pc.c[0], pc.c[2]) * pc.gk! : 0;
  for (let s = 0; s < n; s++) substep(dt / n);
  const t = nowS();
  for (let k = awake.length - 1; k >= 0; k--) {
    const pc = awake[k];
    pc.age += dt;
    // Rest is judged by this frame's movement and turn.
    const c = pc.c, q = pc.q, lc = pc.lc || (pc.lc = c.slice() as Vec3), lq = pc.lq || (pc.lq = q.slice() as Quat);
    const lin = Math.hypot(c[0] - lc[0], c[1] - lc[1], c[2] - lc[2]) / dt;
    const turn = (2 * Math.acos(Math.min(1, Math.abs(lq[0] * q[0] + lq[1] * q[1] + lq[2] * q[2] + lq[3] * q[3])))) / dt;
    for (let i = 0; i < 4; i++) { lq[i] = q[i]; if (i < 3) lc[i] = c[i]; }
    const motion = lin + 3 * turn;
    pc.still = motion < 0.7 * TS ? pc.still + 1 : 0;
    pc.slow = motion < 3 * TS;
    place(pc);
    // Landings: slabs thunk, crumbs tick.
    if (pc.impact > 12 * TS && t - pc.snd > 0.09) {
      pc.snd = t;
      if (pc.ncell >= 80) thunk(pc.impact / (95 * TS), pc.ncell >= 200);
      // A popped cube crunches on its first two landings.
      else if ((pc.pops as number) > 0) { pc.pops!--; crunch(clamp(pc.impact / (70 * TS)) * 0.5); }
      else crumb(clamp(pc.impact / (60 * TS)) * 0.75, 0, pc.ncell > 20 ? 0.85 : 1.15);
    }
    pc.impact = 0;
    // A blown crumb leaves once it is well past the mat's edge.
    if (pc.blow && offMat(pc.c[0], pc.c[2], gust ? 10 : 1) && (!gust || pc.c[1] < 0)) { retire(pc); continue; }
    // Reduced motion settles pieces sooner.
    if (!pc.kin && !pc.wind && (pc.still > (reduce ? 6 : 14) || pc.age > (reduce ? 3 : 6))) {
      pc.awake = false;
      pc.slow = false;
      pc.lc = pc.lq = null;
      for (let p = pc.start, e = p + pc.n; p < e; p++) VX[p] = VY[p] = VZ[p] = 0;
      awake.splice(k, 1);
    }
  }
  return true;
}
// The knife's push: away from the bar, tipping over the outer foot.
function launchField(cells: number[], st: Stroke): LaunchField {
  const lo: Vec3 = [99, 99, 99], hi: Vec3 = [-1, -1, -1], m: Vec3 = [0, 0, 0];
  for (const id of cells) for (let a = 0; a < 3; a++) {
    const c = COORD[a][id];
    if (c < lo[a]) lo[a] = c;
    if (c > hi[a]) hi[a] = c;
    m[a] += c + 0.5;
  }
  for (let a = 0; a < 3; a++) m[a] /= cells.length;
  const k = reduce ? 0.6 : 1;
  const f: LaunchField = { nx: 0, ny: 0, nz: 0, push: 0, wx: 0, wy: 0, wz: 0, fx: m[0] - OX, fy: m[1], fz: m[2] - OZ };
  // A moved piece just eases apart along the cut.
  if (st.pc !== bar) return nudge(m, st);
  if (st.p !== 1) {
    const a = st.p, side = m[a] > st.c ? 1 : -1, n: Vec3 = [0, 0, 0];
    n[a] = side;
    const thick = hi[a] - lo[a] + 1, tall = hi[1] - lo[1] + 1, tips = thick < tall * 0.9;
    const foot: Vec3 = [m[0], lo[1], m[2]];
    foot[a] = side > 0 ? hi[a] + 1 : lo[a];
    f.fx = foot[0] - OX; f.fy = foot[1]; f.fz = foot[2] - OZ;
    f.nx = n[0]; f.nz = n[2];
    f.push = (tips ? 1.5 : 4 * k) * TS;
    // Spin from the energy that lifts the centre over the foot.
    const hc = m[1] - lo[1], rc = Math.hypot(hc, Math.abs(foot[a] - m[a]));
    const need = Math.sqrt(2 * GRAV * (rc - hc)) / rc, spin = tips ? need * rnd(1.25, 1.45) : need * 0.35 * k;
    f.wx = n[2] * spin;
    f.wz = -n[0] * spin;
    if (tips && lo[1] === 0) {
      // Inertia about the foot, per unit mass, from the cells.
      let k2 = 1 / 6;
      for (const id of cells) k2 += ((COORD[a][id] + 0.5 - foot[a]) ** 2 + (COORD[1][id] + 0.5) ** 2) / cells.length;
      const eng = Math.sqrt((2 * GRAV * (rc - hc)) / k2);
      f.tip = { foot: [f.fx, f.fy, f.fz], axis: [n[2], 0, -n[0]], hc, d: Math.abs(foot[a] - m[a]), k2, tall, w: eng * rnd(1.15, 1.35) };
    }
  } else {
    // Under a horizontal cut, pieces skid on with the blade.
    f.push = rnd(12, 20) * k * TS;
    if (st.t === 0) f.nx = st.dirT; else f.nz = st.dirT;
    f.ny = 0.15;
  }
  return f;
}
// A moved piece's halves ease apart along the cut normal.
function nudge(m: Vec3, st: Stroke): LaunchField {
  const n: Vec3 = [0, 0, 0], w: Vec3 = [0, 0, 0];
  n[st.p] = m[st.p] > st.c ? 1 : -1;
  dirToStage(st.pc, n, w);
  return { nx: w[0], ny: w[1] + 0.3, nz: w[2], push: (reduce ? 1.2 : 2.5) * TS, wx: 0, wy: 0, wz: 0, fx: 0, fy: 0, fz: 0 };
}
function split(st: Stroke) {
  const pc = st.pc, onBoard = pc === bar, comps = groups(pc.cells);
  if (comps.length < 2) { dirty.add(pc); return; }
  // On the board, the part standing widest stays put.
  // Elsewhere the largest part barely moves.
  let keep = 0, best = -1;
  comps.forEach((cs, k) => {
    let foot = 0;
    if (onBoard) for (const id of cs) if (COORD[1][id] === 0) foot++;
    const sc = foot * 65536 + cs.length;
    if (sc > best) { best = sc; keep = k; }
  });
  // Particles run out after many cuts.
  // Then the cut waits for a new bar.
  if (!onBoard && pN + pc.cells.length + 8 * (comps.length + 8) > PMAX) { dirty.add(pc); return; }
  const made: [Piece, LaunchField, boolean][] = [], flat = st.p === 1;
  if (onBoard) bar.cells = comps[keep];
  else retire(pc);
  comps.forEach((cs, k) => {
    if (onBoard && k === keep) return;
    const whole = launchField(cs, st), parts = crumbleCells(cs);
    if (!onBoard && k === keep) whole.push *= 0.2;
    // Crumbs ride half the slab's swing, so they pile close by.
    const ride = flat || !onBoard ? whole : { ...whole, push: whole.push * 0.5, wx: whole.wx * 0.5, wz: whole.wz * 0.5 };
    let low = 99;
    for (const id of cs) low = Math.min(low, COORD[1][id]);
    for (const part of parts) {
      const base = parts.length === 1 || (onBoard ? part.some(id => COORD[1][id] === low) : part.length * 2 > cs.length);
      made.push([spawn(part), base && !flat && onBoard ? launchField(part, st) : ride, (flat && onBoard) || !base]);
    }
  });
  measure();
  for (const [npc, f, loose] of made) arm(npc, f, loose, onBoard ? null : pc);
  if (onBoard) rebuild(bar);
  // Pieces near the cut, or stacked off the board, may lose support.
  const near = made.map(m => m[0].c);
  for (const o of pieces) {
    if (o.dead || !o.cells.length) continue;
    if (o.c && (o.c[1] > 3.3 || near.some(c => Math.abs(c[0] - o.c[0]) + Math.abs(c[2] - o.c[2]) < 13.5))) wakePiece(o);
  }
  for (const sh of shavings) if (!sh.growing) sh.rest = false;
  const crumbs = made.filter(m => m[2]).length;
  crumb(0.9, 0, 0.8);
  if (crumbs) crumble(Math.min(14, 3 + crumbs * 2));
}
// Scored pieces rebuild their skin a few times a second.
const dirty = new Set<Piece>();
function rebuild(pc: Piece) {
  dirty.delete(pc);
  if (pc.dead || !pc.mesh) return;
  const g = buildGeometry(pc.id, pc.cells, pc !== bar);
  pc.mesh.geometry.dispose();
  pc.mesh.geometry = g;
}
function rebuildDirty() {
  for (const pc of [...dirty]) rebuild(pc);
}

/* ---------- shavings: thick curls that roll up ahead of the blade ---------- */
// Each ring of a curl has eight points.
// They go round a thin, cupped section.
const SH_M = 72, SH_R = 8, SH_C = [-1, -0.45, 0.45, 1];
let shavings: Shaving[] = [];
function shavingGeometry() {
  const g = new THREE.BufferGeometry(), n = SH_M * SH_R;
  const dyn = () => new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', dyn());
  g.setAttribute('normal', dyn());
  g.setAttribute('aRest', dyn());
  // Shavings read as fresh cut, thin and clean.
  const soap = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { soap[i * 3] = 0.7; soap[i * 3 + 1] = 1; soap[i * 3 + 2] = 1; }
  g.setAttribute('aSoap', new THREE.BufferAttribute(soap, 3));
  g.setAttribute('aChat', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const idx = [];
  for (let k = 0; k < SH_M - 1; k++) for (let j = 0; j < SH_R; j++) {
    const a = k * SH_R + j, b = k * SH_R + ((j + 1) % SH_R), c = a + SH_R, d = b + SH_R;
    idx.push(a, c, b, b, c, d);
  }
  g.setIndex(idx);
  return g;
}
function curlStart(st: Stroke, dir: number): Shaving {
  const Tl: Vec3 = [0, 0, 0], Nl: Vec3 = [0, 0, 0];
  Tl[st.t] = dir;
  Nl[st.a] = st.sg;
  const Wl: Vec3 = [Tl[1] * Nl[2] - Tl[2] * Nl[1], Tl[2] * Nl[0] - Tl[0] * Nl[2], Tl[0] * Nl[1] - Tl[1] * Nl[0]];
  const T = dirToStage(st.pc, Tl, [0, 0, 0]), N = dirToStage(st.pc, Nl, [0, 0, 0]), W = dirToStage(st.pc, Wl, [0, 0, 0]);
  const geo = shavingGeometry(), mesh = new THREE.Mesh(geo, shaveMat);
  mesh.frustumCulled = false;
  stage.add(mesh);
  const sh: Shaving = {
    mesh, geo, dir, T, N, W, Tl, Nl, Wl, O: [0, 0, 0], Or: [0, 0, 0], L: 0,
    Lmax: rnd(7, 13), R: rnd(0.6, 0.85), Wd: rnd(1.9, 2.8), th: rnd(0.16, 0.24), cup: rnd(0.07, 0.15), drift: rnd(-0.4, 0.4),
    seed: rnd(0, TAU), side: rnd(-0.35, 0.35), growing: true, rest: false, fade: 0, calm: 0, cx: 0, cy: 0, Rout: 0.8,
  };
  shavings.push(sh);
  // Old shavings make room.
  if (shavings.length > 46) {
    const old = shavings.find(s => !s.growing && !s.fade && s.rest) || shavings.find(s => !s.growing && !s.fade);
    if (old) old.fade = 1;
  }
  return sh;
}
// Rises up the blade, then rolls into a coil.
// The coil winds tighter toward its free end.
function shapeCurl(sh: Shaving) {
  const g = sh.geo, pos = g.attributes.position.array, rest = g.attributes.aRest.array;
  const L = Math.max(sh.L, 0.05), R = sh.R * (1 + 0.04 * Math.min(L, 10)), cx = R + 0.05, cy = R * 0.9, tail = cy;
  const [Ox, Oy, Oz] = sh.O, T = sh.T, N = sh.N, W = sh.W, Tl = sh.Tl, Nl = sh.Nl, Wl = sh.Wl, Or = sh.Or, ht = sh.th * 0.5;
  for (let k = 0; k < SH_M; k++) {
    const s = (L * k) / (SH_M - 1);
    let u, v, nu, nv, turn = 0;
    if (s <= tail) { u = 0.05 * (s / tail); v = s; nu = -1; nv = 0; }
    else {
      const th = (s - tail) / (R * 0.9);
      turn = th / TAU;
      const r = R * Math.max(0.3, 1 - 0.2 * turn), ph = Math.PI - th;
      nu = Math.cos(ph); nv = Math.sin(ph);
      u = cx + r * nu; v = cy + r * nv;
    }
    // The free end tapers; the edges tear a little.
    const tip = clamp((L - s) / 1.8), foot = clamp(s / 0.6);
    const hw = sh.Wd * 0.5 * (0.55 + 0.45 * tip * (2 - tip)) * (0.85 + 0.15 * foot);
    const drift = sh.drift * turn, back = -(L - s) * 1.05;
    for (let j = 0; j < SH_R; j++) {
      const top = j < 4, c = top ? SH_C[j] : SH_C[7 - j], edge = Math.abs(c) === 1;
      const rag = edge ? 1 + 0.09 * Math.sin(s * 6.3 + sh.seed + (c > 0 ? 0 : 2.1)) + 0.05 * Math.sin(s * 17.1 + sh.seed * 3) : 1;
      const ww = c * hw * rag + drift + sh.side;
      // The section cups; its edges thin so it reads as one sliver.
      const off = (1 - c * c) * sh.cup + (top ? ht : -ht) * (edge ? 0.45 : 1);
      const uu = u + nu * off, vv = v + nv * off, o = (k * SH_R + j) * 3;
      pos[o] = Ox + T[0] * uu + N[0] * vv + W[0] * ww;
      pos[o + 1] = Oy + T[1] * uu + N[1] * vv + W[1] * ww;
      pos[o + 2] = Oz + T[2] * uu + N[2] * vv + W[2] * ww;
      // Rest is where this soap sat before the blade lifted it.
      for (let i = 0; i < 3; i++) rest[o + i] = Or[i] + Tl[i] * back + Wl[i] * (c * hw + sh.side) - Nl[i] * 0.25;
    }
  }
  g.attributes.position.needsUpdate = true;
  g.attributes.aRest.needsUpdate = true;
  g.computeVertexNormals();
  sh.cx = cx; sh.cy = cy; sh.Rout = R + ht;
}
// A finished curl lets go and rolls away.
function loose(sh: Shaving) {
  sh.growing = false;
  if (sh.L < 2.1) return dropShaving(sh);
  const T = sh.T, N = sh.N, W = sh.W;
  const C = [0, 1, 2].map(i => sh.O[i] + T[i] * sh.cx + N[i] * sh.cy);
  const pos = sh.geo.attributes.position.array;
  for (let i = 0; i < pos.length; i += 3) { pos[i] -= C[0]; pos[i + 1] -= C[1]; pos[i + 2] -= C[2]; }
  sh.geo.attributes.position.needsUpdate = true;
  sh.mesh.position.set(C[0], C[1], C[2]);
  const k = (reduce ? 0.5 : 1) * TS;
  sh.v = new THREE.Vector3(T[0], T[1], T[2]).multiplyScalar(rnd(3, 6) * k)
    .add(new THREE.Vector3(N[0], N[1], N[2]).multiplyScalar(rnd(1, 2.6) * k))
    .add(new THREE.Vector3(W[0], W[1], W[2]).multiplyScalar(rnd(-1.2, 1.2) * k));
  sh.axis = new THREE.Vector3(W[0], W[1], W[2]).normalize();
  sh.ang = 0;
  sh.w = (sh.v.x * -W[2] + sh.v.z * W[0]) / sh.Rout;
  sh.reach = Math.abs(W[1]) * sh.Wd * 0.5 + Math.sqrt(Math.max(0, 1 - W[1] * W[1])) * (sh.Rout + 0.05);
  sh.rest = false;
}
function dropShaving(sh: Shaving) {
  const i = shavings.indexOf(sh);
  if (i >= 0) shavings.splice(i, 1);
  sh.mesh.removeFromParent();
  sh.geo.dispose();
}
// The board, or the top of the bar where it stands.
function groundAt(x: number, z: number) {
  let g = Math.abs(x) < BWc / 2 && Math.abs(z) < BDc / 2 ? 0 : -BTc;
  const i = Math.floor(x + OX), k = Math.floor(z + OZ);
  if (i >= 0 && i < NX && k >= 0 && k < NZ) g = Math.max(g, colTop[i + NX * k]);
  return g;
}
function updateShavings(dt: number) {
  let busy = false;
  for (let i = shavings.length - 1; i >= 0; i--) {
    const sh = shavings[i];
    if (sh.fade) {
      sh.fade = Math.max(0, sh.fade - dt * 4);
      sh.mesh.scale.setScalar(sh.fade);
      if (!sh.fade) dropShaving(sh);
      busy = true;
      continue;
    }
    if (sh.growing || sh.rest) continue;
    busy = true;
    const p = sh.mesh.position, v = sh.v!;
    // A gust lifts and tumbles the curl across the mat.
    const wnd = sh.blow ? windAt(p.x, p.z) * sh.gk! : 0;
    if (wnd) {
      v.x += GUST_DIR[0] * 900 * wnd * dt;
      v.z += GUST_DIR[1] * 900 * wnd * dt;
      v.y += 420 * wnd * dt * (0.7 + 0.6 * Math.sin(sh.seed + p.x * 0.7));
      sh.ang! += 14 * wnd * dt * sh.gk!;
    }
    if (sh.blow && (offMat(p.x, p.z, gust ? 10 : 1) || p.y > 80)) { dropShaving(sh); continue; }
    v.y -= 340 * dt;
    v.multiplyScalar(Math.exp(-0.8 * dt));
    p.addScaledVector(v, dt);
    const g = groundAt(p.x, p.z), low = p.y - sh.reach!;
    let grounded = false;
    if (low < g) {
      p.y = g + sh.reach!;
      grounded = true;
      if (v.y < -3 * TS) {
        if (v.y < -16 * TS) crumb(clamp(-v.y / (140 * TS)) * 0.22, 0, 1.7);
        v.y *= -0.2;
      } else v.y = 0;
      const f = Math.exp(-(reduce ? 10 : 3.5) * dt);
      v.x *= f;
      v.z *= f;
    }
    // On the ground the curl rolls with its speed.
    const W = sh.W, rdx = -W[2], rdz = W[0];
    if (grounded && Math.hypot(rdx, rdz) > 0.3) sh.w = (v.x * rdx + v.z * rdz) / sh.Rout;
    sh.ang! += sh.w! * dt;
    sh.mesh.quaternion.setFromAxisAngle(sh.axis!, sh.ang!);
    if (grounded && !wnd && v.lengthSq() < 0.1 * TS * TS) { if (++sh.calm > 8) { sh.rest = true; v.set(0, 0, 0); } }
    else sh.calm = 0;
  }
  return busy;
}

/* ---------- frames: each piece maps grid cells to the stage ---------- */
// Grid coordinates are the bar's original cell indices.
// The bar never moves; other pieces carry a turn and a shift.
function toStage(pc: Piece, g: Vec3, out: Vec3): Vec3 {
  const x = g[0] - OX, y = g[1], z = g[2] - OZ;
  if (pc === bar) { out[0] = x; out[1] = y; out[2] = z; return out; }
  const r = rot(...pc.q), o = pc.c0, c = pc.c, dx = x - o[0], dy = y - o[1], dz = z - o[2];
  out[0] = c[0] + r[0] * dx + r[1] * dy + r[2] * dz;
  out[1] = c[1] + r[3] * dx + r[4] * dy + r[5] * dz;
  out[2] = c[2] + r[6] * dx + r[7] * dy + r[8] * dz;
  return out;
}
function dirToStage(pc: Piece, v: Vec3, out: Vec3): Vec3 {
  if (pc === bar) { out[0] = v[0]; out[1] = v[1]; out[2] = v[2]; return out; }
  const r = rot(...pc.q), x = v[0], y = v[1], z = v[2];
  out[0] = r[0] * x + r[1] * y + r[2] * z;
  out[1] = r[3] * x + r[4] * y + r[5] * z;
  out[2] = r[6] * x + r[7] * y + r[8] * z;
  return out;
}
// A stage ray in a piece's grid coordinates.
function rayIn(rs: StageRay, pc: Piece): StageRay {
  if (pc === bar) return { o: [rs.o[0] + OX, rs.o[1], rs.o[2] + OZ], d: rs.d };
  const r = rot(...pc.q), c = pc.c, o0 = pc.c0, d = rs.d;
  const dx = rs.o[0] - c[0], dy = rs.o[1] - c[1], dz = rs.o[2] - c[2];
  return {
    o: [r[0] * dx + r[3] * dy + r[6] * dz + o0[0] + OX, r[1] * dx + r[4] * dy + r[7] * dz + o0[1], r[2] * dx + r[5] * dy + r[8] * dz + o0[2] + OZ],
    d: [r[0] * d[0] + r[3] * d[1] + r[6] * d[2], r[1] * d[0] + r[4] * d[1] + r[7] * d[2], r[2] * d[0] + r[5] * d[1] + r[8] * d[2]],
  };
}
function bounds(pc: Piece): Box3I {
  if (pc === bar) return box;
  const lo: Vec3 = [99, 99, 99], hi: Vec3 = [-1, -1, -1];
  for (const id of pc.cells) for (let a = 0; a < 3; a++) {
    const c = COORD[a][id];
    if (c < lo[a]) lo[a] = c;
    if (c > hi[a]) hi[a] = c;
  }
  return { lo, hi };
}
// Resting pieces big enough to cut, the bar first.
const CUT_MIN = 40;
function cuttable() {
  return pieces.filter(pc => (pc === bar ? pc.cells.length > 0 : !pc.dead && !pc.frozen && !pc.held && !pc.awake && !pc.kin && pc.ncell >= CUT_MIN));
}
// The nearest piece a stage ray meets, with its face.
function hitAny(rs: StageRay) {
  let best: { pc: Piece; hit: VoxelHit; r: StageRay } | null = null;
  for (const pc of cuttable()) {
    const r = rayIn(rs, pc), h = voxelHit(r, pc);
    if (h && (!best || h.t < best.hit.t)) best = { pc, hit: h, r };
  }
  return best;
}
// The grid axis that points up now, if the piece lies square.
function upAxis(pc: Piece): Vec2 | null {
  if (pc === bar) return [1, 1];
  const r = rot(...pc.q), up = [r[3], r[4], r[5]];
  let a = 0;
  for (let i = 1; i < 3; i++) if (Math.abs(up[i]) > Math.abs(up[a])) a = i;
  return Math.abs(up[a]) > 0.85 ? [a, Math.sign(up[a])] : null;
}

/* ---------- strokes: score as you drag, slice when you swipe through ---------- */
let stroke: Stroke | null = null, queued = 0, planAt = 0;
function makeStroke(kind: 'user'): UserStroke;
function makeStroke(kind: 'auto'): AutoStroke;
function makeStroke(kind: 'peek'): PeekStroke;
function makeStroke(kind: 'user' | 'auto' | 'peek'): Stroke {
  return {
    kind, pc: bar, box, outside: false, a: -1, sg: 0, F: 0, t: -1, p: -1, c: 0, lo: 0, hi: -1, s: 0, s0: 0, smin: 1e9, smax: -1e9,
    pts: [], ray: null, cols: new Uint8Array(64), worn: new Uint8Array(64), surf: new Int8Array(64).fill(127), done: false, dead: false,
    mode: '', shave: null, gap: 0.45, moved: 0, speed: 0, dirT: 1, id: -1, front: null, born: nowS(),
    deep: false, cut: SCORE,
  };
}
function bindFace(st: Stroke, hit: VoxelHit, prev: StageRay | null) {
  st.a = hit.a;
  st.sg = hit.sg;
  st.F = hit.F;
  if (prev) { const q = onPlane(rayIn(prev, st.pc), st.a, st.F); if (q) st.pts.push(q); }
}
// The piece's span along the stroke, beside plane c.
function span(st: Stroke) {
  let lo = 99, hi = -1;
  for (const id of st.pc.cells) {
    const cp = COORD[st.p][id];
    if (cp !== st.c - 1 && cp !== st.c) continue;
    const ct = COORD[st.t][id];
    if (ct < lo) lo = ct;
    if (ct > hi) hi = ct;
  }
  st.lo = lo;
  st.hi = hi;
}
// The nearest cell plane, pulled onto an earlier score nearby.
// Returns -1 when the piece is one cell thin.
function snapPlane(bx: Box3I, p: number, ref: number) {
  if (bx.lo[p] + 1 > bx.hi[p]) return -1;
  let c = Math.round(ref), near = 1.2;
  for (const k of scorePlanes[p]) if (Math.abs(ref - k) < near) { near = Math.abs(ref - k); c = k; }
  return clamp(c, bx.lo[p] + 1, bx.hi[p]);
}
// The axis locks to the stroke's main direction.
// The line snaps to the grid.
function settle(st: Stroke) {
  const p0 = st.pts[0], p1 = st.pts[st.pts.length - 1], u = (st.a + 1) % 3, v = (st.a + 2) % 3;
  const du = p1[u] - p0[u], dv = p1[v] - p0[v];
  if (Math.hypot(du, dv) < (st.outside ? 0.45 : 1.05)) return false;
  st.t = Math.abs(du) >= Math.abs(dv) ? u : v;
  st.p = st.t === u ? v : u;
  st.dirT = (st.t === u ? du : dv) >= 0 ? 1 : -1;
  st.c = snapPlane(st.box, st.p, (st.outside ? p1 : p0)[st.p]);
  if (st.c < 0) { st.dead = true; return true; }
  span(st);
  if (st.lo > st.hi) { st.dead = true; return true; }
  st.s = st.s0 = p0[st.t];
  for (const q of st.pts) { st.smin = Math.min(st.smin, q[st.t]); st.smax = Math.max(st.smax, q[st.t]); }
  return true;
}
function follow(st: Stroke, rs: StageRay) {
  if (st.a < 0 || st.dead) return;
  const q = onPlane(rayIn(rs, st.pc), st.a, st.F);
  if (!q) return;
  if (st.t < 0) {
    st.pts.push(q);
    if (!settle(st) || st.dead) return;
  }
  push(st, q[st.t]);
}
// The outermost cell beside the line, as a face coordinate.
function surfAt(st: Stroke, i: number) {
  i = clamp(i, st.lo, st.hi);
  if (st.surf[i] !== 127) return st.surf[i];
  co[st.t] = i;
  let top = -1;
  for (let m = 0; m < DIM[st.a]; m++) {
    co[st.a] = m;
    co[st.p] = st.c - 1;
    const lo = at3();
    co[st.p] = st.c;
    if (owner[lo] === st.pc.id || owner[at3()] === st.pc.id) { if (st.sg > 0) top = m; else if (top < 0) top = m; }
  }
  return (st.surf[i] = top < 0 ? st.F : st.sg > 0 ? top + 1 : top);
}
// Cuts one column down to depth cells under the face.
// Returns 0 no cut, 1 a deeper groove, 2 a fresh score.
function scoreColumn(st: Stroke, i: number, depth: number) {
  const a = st.a, p = st.p, top = surfAt(st, i) - (st.sg > 0 ? 1 : 0), id = st.pc.id;
  let cut = 0, fresh = false;
  co[st.t] = i;
  for (let k = 0; k < depth; k++) {
    const m = top - k * st.sg;
    if (m < 0 || m >= DIM[a]) break;
    co[a] = m;
    co[p] = st.c - 1;
    const lo = at3();
    if (owner[lo] !== id || owner[lo + STRIDE[p]] !== id || bond[p][lo]) continue;
    bond[p][lo] = 1;
    scoredFrom[p][lo] = a * 2 + (st.sg > 0 ? 0 : 1);
    chatAx[p][lo] = st.t + 1;
    if (!k) fresh = true;
    cut++;
  }
  return cut ? (fresh ? 2 : 1) : 0;
}
// The blade sinks this many cells per cell it travels through soap.
const BITE = 0.3;
// The share of the piece's bonds across the stroke's plane that are cut.
function cutShare(st: Stroke) {
  const id = st.pc.id;
  let all = 0, cut = 0;
  for (const c of st.pc.cells) {
    if (COORD[st.p][c] !== st.c - 1 || owner[c + STRIDE[st.p]] !== id) continue;
    all++;
    if (bond[st.p][c]) cut++;
  }
  return all ? cut / all : 0;
}
const severed = (st: Stroke) => cutShare(st) >= 1;
// A cut this deep snaps the rest when the blade lifts.
const SNAP = 0.7;
function push(st: Stroke, s: number) {
  if (st.dead) return;
  s = clamp(s, st.lo - 7.5, st.hi + 9);
  const s0 = st.s, ds = s - s0, lo0 = st.smin, hi0 = st.smax;
  st.s = s;
  if (Math.abs(ds) > 0.02) st.dirT = ds > 0 ? 1 : -1;
  if (s < st.smin) st.smin = s;
  if (s > st.smax) st.smax = s;
  if (st.done) return;
  const inside = s > st.lo - 0.05 && s < st.hi + 1.05;
  // Travel through soap sinks the blade; a deep stroke drops it to the mat.
  const full = st.box.hi[st.a] - st.box.lo[st.a] + 1;
  if (st.deep || st.outside) st.cut = full;
  else if (inside) st.cut = Math.min(full, st.cut + Math.abs(ds) * BITE);
  // The blade cuts each column it crosses down to its depth.
  // st.cols holds each column's depth, so a column cuts only when deeper.
  // A groove cut deeper peels no curl.
  const d = Math.floor(st.cut), i0 = Math.max(st.lo, Math.floor(Math.min(s0, s))), i1 = Math.min(st.hi, Math.floor(Math.max(s0, s)));
  let changed = false;
  for (let i = i0; i <= i1; i++) {
    if (st.cols[i] >= d) continue;
    st.cols[i] = d;
    const r = scoreColumn(st, i, d);
    if (r) changed = true;
    if (r !== 2) st.worn[i] = 1;
  }
  if (changed) {
    st.cutAny = true;
    dirty.add(st.pc);
    scorePlanes[st.p].add(st.c);
    pitchOf(st);
    // A cut that reaches all the way down parts the soap.
    if (severed(st)) { through(st); return; }
  }
  // Fresh travel is new ground beyond this stroke's reach, on unscored soap.
  let fresh = s > hi0 ? s - Math.max(s0, hi0) : s < lo0 ? Math.min(s0, lo0) - s : 0;
  if (st.worn[clamp(Math.floor(s), 0, 63)]) fresh = 0;
  if (inside) st.moved += fresh > 0 ? Math.abs(ds) : Math.abs(ds) * 0.3;
  // The preset path cuts right through once it crosses the piece.
  const thru = st.kind === 'auto' && st.mode === 'through';
  if (thru && st.smin <= st.lo + 0.35 && st.smax >= st.hi + 0.65) { through(st); return; }
  shaveAlong(st, ds, inside, Math.max(0, fresh));
}
// The blade chatters at a steady rate, so a fast stroke spaces ridges wide.
// The first stroke on a plane sets its pitch, so ridges never seam.
function pitchOf(st: Stroke) {
  const P = chatPitch[st.p];
  if (!P[st.c]) P[st.c] = lerp(0.25, 0.8, clamp(((st.smax - st.smin) / Math.max(0.05, nowS() - st.born) - 5) / 70));
}
function through(st: Stroke) {
  st.done = true;
  const id = st.pc.id;
  for (const c of st.pc.cells) {
    if (COORD[st.p][c] !== st.c - 1) continue;
    if (owner[c + STRIDE[st.p]] !== id) continue;
    bond[st.p][c] = 2;
    if (!chatAx[st.p][c]) chatAx[st.p][c] = st.t + 1;
  }
  pitchOf(st);
  const f = surfAt(st, Math.floor(st.s)), bx = st.box;
  bl.to = st.sg > 0 ? f - bx.lo[st.a] : bx.hi[st.a] + 1 - f;
  if (st.shave) { loose(st.shave); st.shave = null; }
  split(st);
}
// Only fresh travel peels a curl; a pass along an old groove makes none.
function shaveAlong(st: Stroke, ds: number, inside: boolean, fresh: number) {
  if (!ds) return;
  const dir = ds > 0 ? 1 : -1;
  if (st.shave && (st.shave.dir !== dir || !inside || !fresh)) { loose(st.shave); st.shave = null; st.gap = rnd(0.6, 1.5); }
  if (!inside || !fresh) return;
  st.gap -= fresh;
  if (!st.shave && st.gap <= 0 && st.s > st.lo + 0.45 && st.s < st.hi + 0.55) st.shave = curlStart(st, dir);
  const sh = st.shave;
  if (!sh) return;
  sh.L += fresh * 0.9;
  edgePoint(st, sh.O, sh.Or);
  shapeCurl(sh);
  if (sh.L >= sh.Lmax) { loose(sh); st.shave = null; st.gap = rnd(0.75, 2.4); }
}
// Where the blade meets the soap, on the stage.
// rest, when given, gets the same point in the bar's frame.
const EP: Vec3 = [0, 0, 0];
function edgePoint(st: Stroke, out: Vec3, rest?: Vec3) {
  EP[st.t] = clamp(st.s, st.lo - 1.8, st.hi + 3.3);
  EP[st.p] = st.c;
  EP[st.a] = surfAt(st, Math.floor(st.s));
  if (rest) { rest[0] = EP[0] - OX; rest[1] = EP[1]; rest[2] = EP[2] - OZ; }
  return toStage(st.pc, EP, out);
}
function endStroke() {
  const st = stroke;
  if (!st) return;
  if (st.shave) { loose(st.shave); st.shave = null; }
  if (st.kind === 'user' && st.cutAny && !st.done && !st.dead && cutShare(st) >= SNAP) through(st);
  stroke = null;
  scrape(0);
  wake();
}

/* ---------- the preset path for Space ---------- */
// Face, stroke axis, line, and whether it cuts through.
const PLAN: PlanStep[] = [
  ['top', 0, 3, 0], ['top', 0, 6, 0], ['top', 0, 9, 0], ['top', 0, 12, 0],
  ['top', 2, 21, 1], ['top', 2, 18, 1], ['top', 2, 15, 1],
  ['top', 2, 12, 0], ['top', 2, 9, 0], ['top', 2, 6, 0], ['top', 2, 3, 0],
  ['press'],
  ['front', 0, 9, 1],
  ['top', 2, 12, 1], ['top', 2, 8, 1], ['top', 2, 3, 1],
];
// An auto stroke on a piece.
// Null when the line misses the piece.
function aim(pc: Piece, a: number, sg: number, t: number, p: number, c: number, thru: number): AutoStroke | null {
  const st = makeStroke('auto'), bx = bounds(pc);
  st.pc = pc;
  st.box = bx;
  st.a = a;
  st.sg = sg;
  st.F = sg > 0 ? bx.hi[a] + 1 : bx.lo[a];
  st.t = t;
  st.p = p;
  st.c = c;
  span(st);
  if (st.lo > st.hi) return null;
  st.mode = thru ? 'through' : 'score';
  return st;
}
// The plan on the bar comes first.
// Then Space halves the biggest resting piece.
function planNext(consume: boolean): AutoStroke | { press: number[][][] } | null {
  for (let i = planAt; i < PLAN.length; i++) {
    const [face, t, c, thru] = PLAN[i], a = face === 'top' ? 1 : 2, p = 3 - a - t!;
    if (consume) planAt = i + 1;
    // The press step pops the scored grid, if one is there.
    if (face === 'press') {
      const rings = gridPlan();
      if (rings) return { press: rings };
      continue;
    }
    if (c! < box.lo[p] + 1 || c! > box.hi[p]) continue;
    const st = aim(bar, a, 1, t!, p, c!, thru!);
    if (st) return st;
  }
  const list = cuttable().sort((x, y) => y.cells.length - x.cells.length);
  for (const pc of list) {
    const up = upAxis(pc);
    if (!up) continue;
    const bx = bounds(pc), [a, sg] = up, u = (a + 1) % 3, v = (a + 2) % 3;
    // The cut crosses the piece's longest side.
    const p = bx.hi[u] - bx.lo[u] >= bx.hi[v] - bx.lo[v] ? u : v;
    if (bx.hi[p] - bx.lo[p] < 3) continue;
    const st = aim(pc, a, sg, 3 - a - p, p, Math.round((bx.lo[p] + bx.hi[p] + 1) / 2), 1);
    if (st) return st;
  }
  return null;
}
function nextCut() {
  if (!ready || sweep || press) return;
  if (stroke) { if (stroke.kind === 'auto') queued = 1; return; }
  const st = planNext(true);
  if (!st) { newBar(); return; }
  if (st.press) { startPress(st.press, 'auto'); return; }
  st.from = st.s = st.s0 = st.lo - 3.75;
  st.to = st.hi + 5.25;
  st.t0 = nowS();
  st.dur = (reduce ? 0.2 : 0.4) + (st.hi - st.lo + 1) * (reduce ? 0.008 : 0.022);
  stroke = st;
  wake();
}
function updateAuto(now: number) {
  const st = stroke;
  if (!st || st.kind !== 'auto') return false;
  const u = clamp((now - st.t0!) / st.dur!), e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
  push(st, lerp(st.from!, st.to!, e));
  if (u >= 1) {
    endStroke();
    if (queued) { queued = 0; nextCut(); }
  }
  return true;
}
function finishAuto() {
  if (stroke?.kind !== 'auto') return;
  push(stroke, stroke.to!);
  endStroke();
  queued = 0;
}

/* ---------- press: a scored grid pops its cubes loose ---------- */
// A tile is one scored cube in the bar's top two layers.
// Scores close it on every side; whole soap holds it below.
// A press sinks the tile; holding spreads the crack ring by ring.
// Letting go pops each sunk cube up and out, in a wave.
const TILE_MAX = 96, TILES_MAX = 64, SINK = 0.45, HOLD = 0.16, RING_DT = 0.22;
const tMark = new Int32Array(NC), tHas = new Int32Array(NC), inTile = new Uint8Array(NC);
const ZERO: LaunchField = { nx: 0, ny: 0, nz: 0, push: 0, wx: 0, wy: 0, wz: 0, fx: 0, fy: 0, fz: 0 };
let tStamp = 0, tileOk = false, press: PressState | null = null;
// How far a bar cell sits under its column's top.
const depthOf = (id: number) => colTop[COORD[0][id] + NX * COORD[2][id]] - 1 - COORD[1][id];
// The bond from a cell to its neighbour at step s along axis a.
const bondTo = (id: number, a: number, s: number) => (s > 0 ? bond[a][id] : bond[a][id - STRIDE[a]]);
// Floods the cells of one tile from a seed.
// tileOk tells if they make a closed, scored cube.
function floodTile(seed: number, tag: number) {
  tileOk = false;
  if (owner[seed] !== bar.id || depthOf(seed) >= SCORE || COORD[1][seed] === 0) return [];
  const tile = [seed];
  tMark[seed] = tag;
  for (let h = 0; h < tile.length; h++) {
    const c = tile[h];
    // A tile on the mat has nothing to crack free from.
    if (COORD[1][c] === 0) return tile;
    for (let a = 0; a < 3; a++) for (let s = -1; s <= 1; s += 2) {
      const k = COORD[a][c] + s;
      if (k < 0 || k >= DIM[a]) continue;
      const n = c + s * STRIDE[a];
      if (tMark[n] === tag || owner[n] !== bar.id || bondTo(c, a, s) || depthOf(n) >= SCORE) continue;
      tMark[n] = tag;
      tile.push(n);
      if (tile.length > TILE_MAX) return tile;
    }
  }
  // Each side neighbour must lie across a score.
  let scored = false;
  for (const c of tile) for (let a = 0; a < 3; a += 2) for (let s = -1; s <= 1; s += 2) {
    const k = COORD[a][c] + s;
    if (k < 0 || k >= DIM[a]) continue;
    const n = c + s * STRIDE[a];
    if (owner[n] !== bar.id || tMark[n] === tag) continue;
    if (!bondTo(c, a, s)) return tile;
    scored = true;
  }
  tileOk = scored;
  return tile;
}
// The pressed tile, then rings of scored tiles around it.
// Null when the press lands on no closed cube.
function pressPlan(seed: number): number[][][] | null {
  const plan = ++tStamp, first = floodTile(seed, ++tStamp);
  if (!tileOk) return null;
  for (const id of first) tHas[id] = plan;
  const rings: number[][][] = [[first]];
  let count = 1;
  for (let r = 0; r < rings.length && count < TILES_MAX; r++) {
    const next: number[][] = [];
    for (const tile of rings[r]) for (const c of tile) for (let a = 0; a < 3; a += 2) for (let s = -1; s <= 1; s += 2) {
      const k = COORD[a][c] + s;
      if (k < 0 || k >= DIM[a] || count >= TILES_MAX) continue;
      const n = c + s * STRIDE[a];
      if (owner[n] !== bar.id || Math.abs(tHas[n]) === plan || !bondTo(c, a, s) || depthOf(n) >= SCORE) continue;
      const t = floodTile(n, ++tStamp);
      // A failed flood marks its cells, so no seed retries them.
      for (const id of t) tHas[id] = tileOk ? plan : -plan;
      if (tileOk) { next.push(t); count++; }
    }
    if (next.length) rings.push(next);
  }
  return rings;
}
// The bar's top cell under a point on its top face.
function seedAt(q: Vec3, F: number) {
  const i = Math.floor(q[0]), k = Math.floor(q[2]);
  if (i < 0 || i >= NX || k < 0 || k >= NZ || F < 1 || F > NY) return -1;
  const id = i + SY * (F - 1) + SZ * k;
  return owner[id] === bar.id ? id : -1;
}
// For keys: the pressable cube nearest the bar's middle.
function gridPlan() {
  if (!bar?.cells.length) return null;
  const cx = (box.lo[0] + box.hi[0] + 1) / 2, cz = (box.lo[2] + box.hi[2] + 1) / 2, cols: Vec2[] = [];
  for (let i = box.lo[0]; i <= box.hi[0]; i++) for (let k = box.lo[2]; k <= box.hi[2]; k++) {
    if (colTop[i + NX * k]) cols.push([(i + 0.5 - cx) ** 2 + (k + 0.5 - cz) ** 2, i + SY * (colTop[i + NX * k] - 1) + SZ * k]);
  }
  cols.sort((x, y) => x[0] - y[0]);
  for (const [, id] of cols) {
    const rings = owner[id] === bar.id ? pressPlan(id) : null;
    if (rings) return rings;
  }
  return null;
}
// Frees tiles from the bar and holds each where it sat.
function carve(tiles: number[][], ring: number, now: number) {
  const hd = hardness(), held: Piece[] = [];
  for (const t of tiles) for (const id of t) inTile[id] = 1;
  // Hard soaps chip a corner crumb off some cubes.
  for (const t of tiles) {
    if (t.length < 8 || Math.random() > hd * 0.55) continue;
    const sx = Math.random() < 0.5 ? -1 : 1, sz = Math.random() < 0.5 ? -1 : 1;
    let c = -1, best = -1e9;
    for (const id of t) {
      if (depthOf(id)) continue;
      const v = sx * COORD[0][id] + sz * COORD[2][id];
      if (v > best) { best = v; c = id; }
    }
    if (c < 0) continue;
    for (let a = 0; a < 3; a++) for (let s = -1; s <= 1; s += 2) {
      const k = COORD[a][c] + s;
      if (k >= 0 && k < DIM[a] && inTile[c + s * STRIDE[a]]) bond[a][s > 0 ? c : c - STRIDE[a]] = 3;
    }
  }
  // The soap under each cube lets go.
  for (const t of tiles) for (const id of t) {
    const n = id - SY;
    if (owner[n] === bar.id && !inTile[n]) bond[1][n] = 2;
  }
  const comps = groups(bar.cells), isTile = comps.map(cs => inTile[cs[0]]);
  for (const t of tiles) for (const id of t) inTile[id] = 0;
  // The part standing widest stays the bar.
  let keep = -1, best = -1;
  comps.forEach((cs, k) => {
    if (isTile[k]) return;
    let foot = 0;
    for (const id of cs) if (COORD[1][id] === 0) foot++;
    const sc = foot * 65536 + cs.length;
    if (sc > best) { best = sc; keep = k; }
  });
  if (keep < 0) return held;
  bar.cells = comps[keep];
  const made: Piece[] = [];
  comps.forEach((cs, k) => {
    if (k === keep) return;
    const pc = spawn(cs);
    if (isTile[k]) pc.held = { ring, base: null, sink: 0, to: SINK * (ring ? 0.7 : 1) * (reduce ? 0.5 : 1), t: now, at: 0, chip: cs.length < 4 };
    made.push(pc);
  });
  measure();
  for (const pc of made) {
    arm(pc, ZERO, false);
    if (pc.held) { pc.held.base = pc.c.slice() as Vec3; held.push(pc); }
  }
  rebuild(bar);
  return held;
}
// The next ring of tiles sinks under the press.
function sinkRing(now: number) {
  const pr = press!, r = pr.ring + 1;
  if (r >= pr.rings.length) return;
  const tiles = pr.rings[r].filter(t => t.every(id => owner[id] === bar.id));
  let need = 0;
  for (const t of tiles) need += t.length + 30;
  if (!tiles.length || pN + need > PMAX) { pr.rings.length = r; return; }
  pr.ring = r;
  const got = carve(tiles, r, now);
  pr.held.push(...got);
  if (!pr.center) {
    const c: Vec3 = [0, 0, 0];
    for (const pc of got) for (let i = 0; i < 3; i++) c[i] += pc.held!.base![i] / got.length;
    pr.center = c;
  }
  creak(Math.min(9, 2 + tiles.length * 2));
}
// mode: tap pops one cube, hold spreads until release, auto spreads it all.
function startPress(rings: number[][][], mode: 'tap' | 'hold' | 'auto') {
  const now = nowS();
  press = { rings, mode, ring: -1, next: now, go: mode === 'tap', goAt: now + 0.07, sched: false, held: [], center: null, rung: -1 };
  sinkRing(now);
  if (press.ring < 0) { press = null; return; }
  press.next = now + (mode === 'auto' ? 0.09 : RING_DT);
  hover = null;
  wake();
}
// One cube jumps free: up, out from the press, tumbling outward.
function pop(pc: Piece, pr: PressState) {
  const h = pc.held!, c = pc.c, k = reduce ? 0.3 : 1;
  pc.held = null;
  c[0] = h.base![0]; c[1] = h.base![1]; c[2] = h.base![2];
  let rx = c[0] - pr.center![0], rz = c[2] - pr.center![2];
  const rl = Math.hypot(rx, rz);
  if (rl < 0.5) { const a = rnd(0, TAU); rx = Math.cos(a); rz = Math.sin(a); } else { rx /= rl; rz /= rl; }
  // Speeds are cells per physics second; 85 lifts about five cells.
  const up = k * (h.chip ? rnd(70, 100) : h.ring ? rnd(55, 72) * Math.max(0.7, 1 - 0.07 * h.ring) : rnd(80, 94));
  const out = k * (h.chip ? rnd(18, 34) : h.ring ? rnd(13, 26) : rnd(3, 8));
  const spin = k * (h.chip ? rnd(18, 34) : rnd(9, 18));
  const wx = rz * spin + rnd(-2, 2) * k, wy = rnd(-3, 3) * k, wz = -rx * spin + rnd(-2, 2) * k;
  for (let p = pc.start, e = p + pc.n; p < e; p++) {
    const sx = PX[p] - c[0], sy = PY[p] - c[1], sz = PZ[p] - c[2];
    VX[p] = rx * out + (wy * sz - wz * sy);
    VY[p] = up + (wz * sx - wx * sz);
    VZ[p] = rz * out + (wx * sy - wy * sx);
  }
  pc.pops = 2;
  place(pc);
  wakePiece(pc);
  // Each ring cracks with one crunch, louder for more cubes.
  if (h.ring > pr.rung) {
    pr.rung = h.ring;
    const n = pr.rings[h.ring].length;
    crunch(Math.min(1, 0.62 + 0.08 * n));
    if (n > 3) crunch(0.45, rnd(0.015, 0.03));
  }
}
function updatePress(now: number, dt: number) {
  const pr = press;
  if (!pr) return false;
  if (!pr.go) {
    // The crack spreads one ring at a time.
    if (now >= pr.next && pr.ring < pr.rings.length - 1) {
      sinkRing(now);
      pr.next = now + (pr.mode === 'auto' ? 0.09 : RING_DT);
    }
    if (pr.mode === 'auto' && pr.ring >= pr.rings.length - 1 && now >= pr.next) { pr.go = true; pr.goAt = now; }
  }
  // Release starts the pops from the middle out.
  if (pr.go && !pr.sched && now >= pr.goAt) {
    pr.sched = true;
    for (const pc of pr.held) if (pc.held) pc.held.at = now + pc.held.ring * (reduce ? 0.02 : 0.045) + rnd(0, 0.02);
  }
  const e = 1 - Math.exp(-dt * 30);
  let left = 0;
  for (const pc of pr.held) {
    const h = pc.held;
    if (!h || pc.dead || pc.frozen) continue;
    if (pr.sched && now >= h.at) { pop(pc, pr); continue; }
    left++;
    h.sink += (h.to - h.sink) * e;
    // Held cubes shiver, more the longer they wait.
    const amp = reduce || pr.sched ? 0 : Math.min(0.05, 0.012 + 0.03 * (now - h.t));
    pc.c[0] = h.base![0] + rnd(-amp, amp);
    pc.c[1] = h.base![1] - h.sink;
    pc.c[2] = h.base![2] + rnd(-amp, amp);
    place(pc);
  }
  if (pr.sched && !left) {
    press = null;
    // Shavings on the bar may now fall into the holes.
    for (const sh of shavings) if (!sh.growing) sh.rest = false;
  }
  return true;
}

/* ---------- three.js ---------- */
let THREE = null as unknown as typeof THREE_NS, renderer = null as unknown as THREE_NS.WebGLRenderer, scene = null as unknown as THREE_NS.Scene, camera = null as unknown as THREE_NS.PerspectiveCamera, stage = null as unknown as THREE_NS.Group, blade = null as unknown as THREE_NS.Mesh, ray = null as unknown as THREE_NS.Raycaster, ndc = null as unknown as THREE_NS.Vector2, vtmp = null as unknown as THREE_NS.Vector3;
let barMat = null as unknown as THREE_NS.MeshPhysicalMaterial, shaveMat = null as unknown as THREE_NS.MeshPhysicalMaterial, ready = false, sweep: SweepState | null = null, lowDpr = false;
const bl: { on: number; depth: number; to: number; pos: Vec3; X: Vec3; Y: Vec3 } = { on: 0, depth: SCORE, to: SCORE, pos: [0, 0, 0], X: [1, 0, 0], Y: [0, 1, 0] };
// The camera looks down at 34 degrees from the front right.
const EL = 34 * D2R, AZ = 26 * D2R, FOV = 30, SW = 70;
let tgt = null as unknown as THREE_NS.Vector3;

function soapMaterial(v: SoapSpec, side: THREE_NS.Side) {
  const col = (c: Vec3) => new THREE.Color().setRGB(...rgb(c), THREE.SRGBColorSpace);
  const [L, C, h] = v.a, sp = v.speck || [0, 1];
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: v.rough, metalness: 0, specularIntensity: v.spec,
    sheen: v.sheen, sheenRoughness: 0.6, sheenColor: col([Math.min(0.97, L + 0.1), C * 0.4, h]),
    // A thin waxy coat gives the broad, soft sheen.
    clearcoat: v.wax ?? 0.3, clearcoatRoughness: 0.42, side,
  });
  // Glycerin is truly clear; light through it takes the soap's tint.
  if (v.glass) {
    m.transmission = v.glass;
    m.thickness = 7;
    m.ior = 1.47;
    m.attenuationColor = col(v.sub);
    m.attenuationDistance = 9;
  }
  const u = {
    uSub: { value: col(v.sub) }, uWrap: { value: v.wrap }, uTrans: { value: v.trans }, uCutRough: { value: Math.min(v.rough * 0.55, 0.3) },
    uA: { value: col(v.a) }, uB: { value: col(v.b || v.a) }, uC: { value: col(v.c || v.a) }, uSpeck: { value: col(v.sp || v.a) },
    uSpeckK: { value: new THREE.Vector2(sp[0], sp[1]) }, uMode: { value: v.mode }, uChalk: { value: v.chalk },
    uClear: { value: v.clear || 0 }, uGlow: { value: v.glow ?? 0.35 },
  };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aSoap;\nattribute vec3 aRest;\nattribute vec2 aChat;\nvarying vec3 vSoap;\nvarying vec3 vRest;\nvarying vec2 vChat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSoap = aSoap;\n\tvRest = aRest;\n\tvChat = aChat;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + SOAP_PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + SOAP_COLOR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor * ( 0.9 + 0.25 * soapM ), uCutRough, vSoap.x );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SOAP_CHAT)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + SOAP_RIM)
      .replace('#include <transmission_fragment>', THREE.ShaderChunk.transmission_fragment.replace('material.thickness = thickness;', 'material.thickness = thickness * ( 1.0 - 0.85 * vSoap.y );'))
      .replace('#include <lights_fragment_begin>', soapLights());
  };
  m.customProgramCacheKey = () => (v.glass ? 'soap-glass' : 'soap');
  return m;
}
// vSoap: x fresh cut, y thinness, z groove shading.
// vRest: the point's place in the bar before any cut.
const SOAP_PARS = `
uniform vec3 uSub;
uniform float uWrap;
uniform float uTrans;
uniform float uCutRough;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uSpeck;
uniform vec2 uSpeckK;
uniform float uMode;
uniform float uChalk;
uniform float uClear;
uniform float uGlow;
varying vec3 vSoap;
varying vec3 vRest;
varying vec2 vChat;
float soapHash( vec3 p ) {
	p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );
	p += dot( p, p.yxz + 33.33 );
	return fract( ( p.x + p.y ) * p.z );
}
float soapNoise( vec3 p ) {
	vec3 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	float a = mix( mix( soapHash( i ), soapHash( i + vec3( 1.0, 0.0, 0.0 ) ), f.x ), mix( soapHash( i + vec3( 0.0, 1.0, 0.0 ) ), soapHash( i + vec3( 1.0, 1.0, 0.0 ) ), f.x ), f.y );
	float b = mix( mix( soapHash( i + vec3( 0.0, 0.0, 1.0 ) ), soapHash( i + vec3( 1.0, 0.0, 1.0 ) ), f.x ), mix( soapHash( i + vec3( 0.0, 1.0, 1.0 ) ), soapHash( i + vec3( 1.0 ) ), f.x ), f.y );
	return mix( a, b, f.z );
}
// The soap's own colour at a point in the bar.
vec3 soapBase( vec3 r ) {
	vec3 c = uA;
	if ( uMode > 1.5 ) {
		// Marbling: bands folded by noise run through the bar.
		float w = r.x * 0.22 + r.z * 0.12 + r.y * 0.1 + 2.4 * soapNoise( r * 0.12 ) + 0.7 * soapNoise( r * 0.36 + 7.0 );
		float b = sin( w * 3.1 );
		c = mix( uA, uB, smoothstep( 0.35, 0.75, b ) );
		c = mix( c, uC, smoothstep( 0.7, 0.95, - b ) * 0.8 );
	} else if ( uMode > 0.5 ) {
		// Three poured layers with slightly wavy seams.
		float y = r.y / ${NY}.0 + 0.03 * ( soapNoise( vec3( r.x * 0.15, 0.0, r.z * 0.15 ) + 3.0 ) - 0.5 );
		c = mix( uB, uA, smoothstep( 0.325, 0.345, y ) );
		c = mix( c, uC, smoothstep( 0.66, 0.68, y ) );
	}
	// Flecks sit in tiny cells all through the bar.
	if ( uSpeckK.x > 0.0 ) {
		vec3 g = r * uSpeckK.y, gi = floor( g );
		vec3 j = vec3( soapHash( gi + 1.7 ), soapHash( gi + 4.3 ), soapHash( gi + 9.1 ) );
		float d = length( fract( g ) - 0.25 - 0.5 * j );
		float on = step( 1.0 - uSpeckK.x, soapHash( gi ) );
		c = mix( c, uSpeck, on * ( 1.0 - smoothstep( 0.14, 0.24, d ) ) );
	}
	return c;
}
vec3 soapScatter( vec3 L, vec3 lit, vec3 raw, vec3 N, vec3 V, vec3 base ) {
	float ndl = dot( N, L );
	float wrap = max( 0.0, ( ndl + uWrap ) / ( 1.0 + uWrap ) ) - max( 0.0, ndl );
	vec3 col = lit * wrap * mix( base, uSub, 0.55 );
	vec3 H = normalize( L + N * 0.4 );
	// Clear soaps pass some light even where they are thick.
	float tr = pow( saturate( dot( V, - H ) ), 3.0 ) * ( vSoap.y + 0.04 * uTrans ) * uTrans;
	col += raw * tr * mix( base, uSub, 0.4 );
	return col * RECIPROCAL_PI;
}
`;
// The old skin is dull and mottled; a fresh cut is clean and brighter.
// Grooves sink to a deeper tone.
const SOAP_COLOR = `
	vec3 soapC = soapBase( vRest );
	float soapM = soapNoise( vRest * 1.3 + 5.0 );
	vec3 soapSkin = mix( soapC, vec3( 1.0 ), uChalk ) * ( 0.97 + 0.03 * soapM );
	diffuseColor.rgb = mix( soapSkin, soapC * 1.08, vSoap.x );
	diffuseColor.rgb *= mix( mix( uSub, vec3( 0.55 ), 0.35 ), vec3( 1.0 ), vSoap.z );
	// A clear soap deepens toward its sub tone where light travels far.
	diffuseColor.rgb = mix( diffuseColor.rgb, mix( uSub * 0.7, diffuseColor.rgb * 1.15, smoothstep( 0.0, 0.6, vSoap.y ) ), uClear );
	// Knife chatter: lopsided ridges across each blade cut, wobbled by noise.
	// Ridges finer than about six pixels fade out.
	float soapChatK = step( 0.001, vChat.y ) * ( 1.0 - smoothstep( 0.15, 0.35, fwidth( vChat.x ) ) );
	float soapPh = vChat.x + 0.35 * soapNoise( vRest * 0.9 + 11.0 );
	float soapW = 6.2832 * soapPh;
	float soapChat = 0.5 + 0.4 * ( sin( soapW ) + 0.35 * sin( 2.0 * soapW ) );
	diffuseColor.rgb *= 1.0 - 0.18 * soapChatK * ( 1.0 - soapChat );
`;
// The ridge height bends the normal, as a bump map does.
// The slope is exact, so fine ridges never break into pixel blocks.
// Height scales with pitch, so every ridge has the same slope.
const SOAP_CHAT = `
	float soapDh = 0.06 * vChat.y * soapChatK * 2.513 * ( cos( soapW ) + 0.7 * cos( 2.0 * soapW ) );
	vec3 soapPx = dFdx( - vViewPosition ), soapPy = dFdy( - vViewPosition );
	vec3 soapR1 = cross( soapPy, normal ), soapR2 = cross( normal, soapPx );
	float soapDet = dot( soapPx, soapR1 ) * faceDirection;
	vec3 soapG = sign( soapDet ) * soapDh * ( dFdx( soapPh ) * soapR1 + dFdy( soapPh ) * soapR2 );
	normal = normalize( abs( soapDet ) * normal - soapG );
`;
// Light scattered inside glows softly at grazing edges and thin parts.
const SOAP_RIM = `
	float soapNV = saturate( dot( normal, normalize( vViewPosition ) ) );
	totalEmissiveRadiance += uSub * pow( 1.0 - soapNV, 3.0 ) * ( 0.25 + vSoap.y ) * uGlow;
`;
// Wrap light and light through thin parts join each direct light.
function soapLights() {
  const call = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  return THREE.ShaderChunk.lights_fragment_begin
    .replace('IncidentLight directLight;', 'IncidentLight directLight;\nvec3 soapRaw = vec3( 0.0 );')
    .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n\t\tsoapRaw = directLight.color;')
    .split(call).join(call + '\n\t\treflectedLight.directDiffuse += soapScatter( directLight.direction, directLight.color, soapRaw, geometryNormal, geometryViewDir, material.diffuseColor );');
}
// The mat is one flat green-grey slab.
// Its grid is cut into it as gaps; the print is drawn in the shader.
const MAT: Vec3 = [0.36, 0.05, 165], MAT_GAP: Vec3 = [0.17, 0.02, 165];
const MAT_PARS = `
uniform vec3 uBase;
uniform vec3 uGap;
uniform vec2 uHalf;
varying vec2 vMat;
// Gaps w wide every step units, antialiased by their size on screen.
// A grid finer than a few pixels fades, so it never shimmers.
float matGrid( vec2 p, float step, float w ) {
	vec2 q = p / step, fw = max( fwidth( q ), vec2( 1e-5 ) );
	vec2 d = abs( fract( q + 0.5 ) - 0.5 ), hw = vec2( 0.5 * w / step );
	vec2 l = 1.0 - smoothstep( hw - fw, hw + fw, d );
	return max( l.x, l.y ) * ( 1.0 - smoothstep( 0.08, 0.3, max( fw.x, fw.y ) ) );
}
vec3 matColor( vec2 p ) {
	vec2 a = abs( p );
	// A heavy border gap frames the grid inside a solid margin.
	float m = max( a.x - ( uHalf.x - 1.4 ), a.y - ( uHalf.y - 1.4 ) ), fm = max( fwidth( m ), 1e-5 );
	float inner = 1.0 - smoothstep( - fm, fm, m );
	float border = 1.0 - smoothstep( 0.11 - fm, 0.11 + fm, abs( m ) );
	float g = matGrid( p, 2.0, 0.09 ) * inner;
	return mix( uBase, uGap, clamp( g + border, 0.0, 1.0 ) );
}
`;
function matMaterials() {
  const lin = (c: Vec3) => new THREE.Color().setRGB(...rgb(c), THREE.SRGBColorSpace);
  const top = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  const u = { uBase: { value: lin(MAT) }, uGap: { value: lin(MAT_GAP) }, uHalf: { value: new THREE.Vector2(BW / 2, BD / 2) } };
  top.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvMat = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + MAT_PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb = matColor( vMat );');
  };
  top.customProgramCacheKey = () => 'mat';
  const edge = new THREE.MeshStandardMaterial({ color: lin(MAT_GAP), roughness: 0.95, metalness: 0 });
  return { top, edge };
}
// A tall cleaver: taller than the bar, so it cuts right down to the mat.
const BLADE_H = 10.5;
function bladeGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-8, 0);
  s.lineTo(2.6, 0);
  s.quadraticCurveTo(4, 0.3, 4, 2);
  s.lineTo(4, BLADE_H);
  s.lineTo(-8, BLADE_H);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -0.05);
  // Bright honed edge and spine bevel; the flat darkens upward.
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), k = y < 0.32 || y > BLADE_H - 0.1 ? 1 : lerp(1, 0.6, clamp((y - 0.3) / (BLADE_H - 0.4)));
    col[i * 3] = k; col[i * 3 + 1] = k * 1.01; col[i * 3 + 2] = k * 1.03;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function aimAt(d: number) {
  camera.position.set(tgt.x + d * Math.cos(EL) * Math.sin(AZ), tgt.y + d * Math.sin(EL), tgt.z + d * Math.cos(EL) * Math.cos(AZ));
  camera.lookAt(tgt);
  camera.updateMatrixWorld();
}
// The picture keeps at least this strip clear at the top and the foot.
const CLEAR_MIN = 56;
// The last fit's strips show if a bar change needs a refit.
let clearTop = CLEAR_MIN, clearFoot = CLEAR_MIN;
// The camera backs off until the bar and its landing room fit.
function fit(w: number, h: number) {
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const k = clamp((w / h - 0.8) / 0.98), X = lerp(10.5, 14, k), Z0 = -6.5, Z1 = lerp(8.5, 8, k);
  // The shell says how much of the stage its bar covers.
  const c = ui.cover();
  clearTop = Math.max(CLEAR_MIN, c.top);
  clearFoot = Math.max(CLEAR_MIN, c.bottom);
  const yTop = Math.min(0.92, 1 - (2 * clearTop) / h), yFoot = Math.min(0.92, 1 - (2 * clearFoot) / h);
  let lo = 8, hi = 300;
  for (let it = 0; it < 28; it++) {
    const d = (lo + hi) / 2;
    aimAt(d);
    let ok = true;
    for (const x of [-X, X]) for (const y of [0, 8.6]) for (const z of [Z0, Z1]) {
      vtmp.set(x, y, z).project(camera);
      if (Math.abs(vtmp.x) > 0.95 || vtmp.y > yTop || vtmp.y < -yFoot) ok = false;
    }
    if (ok) hi = d; else lo = d;
  }
  aimAt(hi);
}
// Budget caps drawing-buffer pixels, so big screens keep their frame rate.
function fitRenderer(cap: number, onSize: (w: number, h: number) => void, budget: number) {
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
// A ray from a screen point, in the stage's cell units.
function rayAt(cx: number, cy: number): StageRay {
  const r = panel.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2);
  ray.setFromCamera(ndc, camera);
  const o = ray.ray.origin, d = ray.ray.direction, sp = stage.position;
  return { o: [(o.x - sp.x) / K, (o.y - sp.y) / K, (o.z - sp.z) / K], d: [d.x, d.y, d.z] };
}
function onPlane(r: StageRay, a: number, F: number): Vec3 | null {
  const d = r.d[a];
  if (Math.abs(d) < 1e-6) return null;
  const t = (F - r.o[a]) / d;
  if (t <= 0) return null;
  return [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t, r.o[2] + r.d[2] * t];
}
// Walks along the ray to the piece's first cell.
// t is how far along the ray the hit lies.
function voxelHit(r: StageRay, pc: Piece): VoxelHit | null {
  const o = r.o, d = r.d;
  let t0 = 0, t1 = Infinity, ax = -1;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < 0 || o[a] > DIM[a]) return null; continue; }
    let ta = -o[a] / d[a], tb = (DIM[a] - o[a]) / d[a];
    if (ta > tb) [ta, tb] = [tb, ta];
    if (ta > t0) { t0 = ta; ax = a; }
    if (tb < t1) t1 = tb;
  }
  if (t0 > t1 || ax < 0) return null;
  const ci = [0, 0, 0], step = [0, 0, 0], tMax = [0, 0, 0], tDel = [0, 0, 0];
  for (let a = 0; a < 3; a++) {
    ci[a] = clamp(Math.floor(o[a] + d[a] * (t0 + 1e-6)), 0, DIM[a] - 1);
    step[a] = d[a] > 0 ? 1 : -1;
    tMax[a] = Math.abs(d[a]) < 1e-9 ? Infinity : ((d[a] > 0 ? ci[a] + 1 : ci[a]) - o[a]) / d[a];
    tDel[a] = Math.abs(d[a]) < 1e-9 ? Infinity : Math.abs(1 / d[a]);
  }
  let last = ax, tc = t0;
  for (let guard = 0; guard < 128; guard++) {
    if (owner[ci[0] + SY * ci[1] + SZ * ci[2]] === pc.id) {
      const sg = -step[last];
      return { a: last, sg, F: sg > 0 ? ci[last] + 1 : ci[last], t: tc };
    }
    const m = tMax[0] < tMax[1] ? (tMax[0] < tMax[2] ? 0 : 2) : tMax[1] < tMax[2] ? 1 : 2;
    if (tMax[m] > t1) return null;
    tc = tMax[m];
    ci[m] += step[m];
    if (ci[m] < 0 || ci[m] >= DIM[m]) return null;
    last = m;
    tMax[m] += tDel[m];
  }
  return null;
}

/* ---------- the blade ---------- */
// The blade lives in the world.
// Its pose follows the piece it cuts.
function updateBlade(dt: number) {
  const st = stroke, show = !!(st && st.t >= 0 && !st.dead);
  if (show) {
    if (!bl.on) bl.depth = bl.to = SCORE;
    bl.on = Math.min(1, bl.on + dt / 0.09);
    if (!st.done) bl.to = st.cut;
    bl.depth += (bl.to - bl.depth) * (1 - Math.exp(-dt * 28));
    edgePoint(st, bl.pos);
    const x: Vec3 = [0, 0, 0], y: Vec3 = [0, 0, 0];
    x[st.t] = st.dirT;
    y[st.a] = st.sg;
    dirToStage(st.pc, x, bl.X);
    dirToStage(st.pc, y, bl.Y);
  } else {
    if (bl.on <= 0) { blade.visible = false; return false; }
    bl.on = Math.max(0, bl.on - dt / 0.14);
  }
  const X = bl.X, N = bl.Y, B = [X[1] * N[2] - X[2] * N[1], X[2] * N[0] - X[0] * N[2], X[0] * N[1] - X[1] * N[0]];
  // The blade leans a little, the way a hand holds it.
  const cr = Math.cos(0.14), sr = Math.sin(0.14);
  const Y = [0, 1, 2].map(i => N[i] * cr + B[i] * sr), Z = [0, 1, 2].map(i => B[i] * cr - N[i] * sr);
  const lift = (1 - bl.on) * 3.2 - bl.depth * K, sp = stage.position;
  const p = [sp.x + bl.pos[0] * K, sp.y + bl.pos[1] * K, sp.z + bl.pos[2] * K];
  blade.matrix.set(
    X[0], Y[0], Z[0], p[0] + Y[0] * lift,
    X[1], Y[1], Z[1], p[1] + Y[1] * lift,
    X[2], Y[2], Z[2], p[2] + Y[2] * lift,
    0, 0, 0, 1,
  );
  blade.matrixWorldNeedsUpdate = true;
  blade.visible = bl.on > 0;
  return (bl.on > 0 && bl.on < 1) || Math.abs(bl.to - bl.depth) > 0.02;
}

/* ---------- preview: a line shows where each cut will land ---------- */
// Scores draw dashed; slices draw solid and drop down both ends.
let pv = null as unknown as THREE_NS.Mesh, pvMat = null as unknown as THREE_NS.MeshBasicMaterial, pvKey = '', hover: HoverState | null = null, kbFocus = false;
const INK: Vec3 = [0, 0, 0];
// What to show now: a stroke's line or a hover cross.
// With keyboard focus, it shows the next Space cut.
function previewWant(): PreviewCfg[] | null {
  if (!ready || sweep || press) return null;
  const st = stroke;
  if (st) {
    if (st.dead || st.done || st.a < 0 || st.kind === 'peek') return null;
    if (st.t < 0) return st.pts.length ? crossAt(st.pc, st.a, st.sg, st.F, st.pts[0]) : null;
    return [{ pc: st.pc, a: st.a, sg: st.sg, F: st.F, t: st.t, p: st.p, c: st.c, thru: st.kind === 'auto' ? st.mode === 'through' : st.outside, faint: false }];
  }
  if (hover) return crossAt(hover.pc, hover.a, hover.sg, hover.F, hover.q);
  if (kbFocus) {
    const n = planNext(false);
    if (n && !n.press) return [{ pc: n.pc, a: n.a, sg: n.sg, F: n.F, t: n.t, p: n.p, c: n.c, thru: n.mode === 'through', faint: true }];
  }
  return null;
}
// Both lines a press here could cut, one per drag direction.
function crossAt(pc: Piece, a: number, sg: number, F: number, q: Vec3): PreviewCfg[] | null {
  const bx = bounds(pc), out: PreviewCfg[] = [];
  for (const p of [(a + 1) % 3, (a + 2) % 3]) {
    const c = snapPlane(bx, p, q[p]);
    if (c >= 0) out.push({ pc, a, sg, F, t: 3 - a - p, p, c, thru: false, faint: true });
  }
  return out.length ? out : null;
}
const previewKey = (want: PreviewCfg[] | null) => (want ? want.map(w => [w.pc.id, w.pc.cells.length, w.a, w.sg, w.t, w.p, w.c, w.thru, w.faint].join(':')).join('|') : '');
// The line's segments in grid coordinates, each with its outward axis.
function cutPath(cfg: PreviewCfg) {
  const st = makeStroke('peek'), segs: [Vec3, Vec3, Vec3][] = [];
  Object.assign(st, { pc: cfg.pc, box: bounds(cfg.pc), a: cfg.a, sg: cfg.sg, F: cfg.F, t: cfg.t, p: cfg.p, c: cfg.c });
  span(st);
  if (st.lo > st.hi) return segs;
  const { a, t, sg, box: bx } = st;
  const pt = (tv: number, av: number): Vec3 => { const P: Vec3 = [0, 0, 0]; P[t] = tv; P[a] = av; P[st.p] = st.c; return P; };
  const up: Vec3 = [0, 0, 0], lo: Vec3 = [0, 0, 0], hi: Vec3 = [0, 0, 0];
  up[a] = sg; lo[t] = -1; hi[t] = 1;
  let prev: number | null = null;
  for (let i = st.lo; i <= st.hi; i++) {
    const f = surfAt(st, i);
    if (prev !== null && prev !== f) segs.push([pt(i, prev), pt(i, f), up]);
    segs.push([pt(i, f), pt(i + 1, f), up]);
    prev = f;
  }
  const f0 = surfAt(st, st.lo), f1 = surfAt(st, st.hi), far = sg > 0 ? bx.lo[a] : bx.hi[a] + 1;
  const d0 = cfg.thru ? far : f0 - sg * SCORE, d1 = cfg.thru ? far : f1 - sg * SCORE;
  segs.unshift([pt(st.lo, d0), pt(st.lo, f0), lo]);
  segs.push([pt(st.hi + 1, f1), pt(st.hi + 1, d1), hi]);
  return segs;
}
// Flat ink strips laid on the skin, hugging its rounded edges.
const PV_W = 0.26, PV_DASH = 0.8, PV_GAP = 0.5, PV_STEP = 0.3, PV_LIFT = 0.07;
function previewGeometry(list: PreviewCfg[]) {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], P: Vec3 = [0, 0, 0], n: Vec3 = [0, 0, 0];
  const corner = (A: Vec3, B: Vec3, f: number, side: number, cfg: PreviewCfg, out: Vec3, alpha: number) => {
    for (let i = 0; i < 3; i++) P[i] = A[i] + (B[i] - A[i]) * f;
    P[cfg.p] += side;
    P[0] -= OX; P[2] -= OZ;
    n[0] = out[0]; n[1] = out[1]; n[2] = out[2];
    skin(P, 1 << cfg.p, n);
    pos.push(P[0] + n[0] * PV_LIFT, P[1] + n[1] * PV_LIFT, P[2] + n[2] * PV_LIFT);
    col.push(INK[0], INK[1], INK[2], alpha);
  };
  for (const cfg of list) {
    const w = (cfg.faint ? 0.6 : 1) * PV_W * 0.5, alpha = cfg.faint ? 0.6 : 0.95, period = PV_DASH + PV_GAP;
    let run = 0;
    for (const [A, B, out] of cutPath(cfg)) {
      const len = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
      let s = 0;
      while (s < len - 1e-6) {
        // Each step ends at a dash edge or a short stride.
        // A minimum step stops a stall on tiny slivers.
        const ph = run % period, dash = cfg.thru || ph < PV_DASH - 1e-4;
        const room = cfg.thru ? PV_STEP : dash ? Math.min(PV_STEP, PV_DASH - ph) : period - ph;
        const e = Math.min(len, s + Math.max(room, 1e-3));
        if (dash) {
          const b = pos.length / 3;
          corner(A, B, s / len, -w, cfg, out, alpha);
          corner(A, B, s / len, w, cfg, out, alpha);
          corner(A, B, e / len, -w, cfg, out, alpha);
          corner(A, B, e / len, w, cfg, out, alpha);
          idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
        run += e - s;
        s = e;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}
function updatePreview() {
  const want = previewWant(), key = previewKey(want);
  if (key !== pvKey) {
    pvKey = key;
    pv.geometry.dispose();
    pv.geometry = want ? previewGeometry(want) : new THREE.BufferGeometry();
  }
  pv.visible = !!want;
  if (!want) return;
  // The ink rides on its piece, inside the stage.
  stage.updateMatrix();
  const pc = want[0].pc;
  if (pc === bar) pv.matrix.copy(stage.matrix);
  else pv.matrix.multiplyMatrices(stage.matrix, pc.mesh!.matrix);
  pv.matrixWorldNeedsUpdate = true;
}
// The pointer's hover shows a cross; it repaints only on change.
function setHover(x: number | null, y: number | null) {
  let h: HoverState | null = null;
  if (ready && !sweep && x !== null) {
    const hit = hitAny(rayAt(x, y!));
    const q = hit && onPlane(hit.r, hit.hit.a, hit.hit.F);
    if (q) h = { pc: hit.pc, a: hit.hit.a, sg: hit.hit.sg, F: hit.hit.F, q };
  }
  hover = h;
  // A pressable cube shows a hand.
  let can = false;
  if (h && !press && h.pc === bar && h.a === 1 && h.sg > 0) {
    const id = seedAt(h.q, h.F);
    if (id >= 0) { floodTile(id, ++tStamp); can = tileOk; }
  }
  if (renderer) renderer.domElement.style.cursor = can ? 'pointer' : '';
  if (previewKey(previewWant()) !== pvKey) wake();
}

/* ---------- blow: a gust clears shavings and crumbs off the mat ---------- */
// The gust front sweeps across the mat; things move once it reaches them.
let gust: GustState | null = null;
const GUST_DUR = 1.5, GUST_DIR: Vec2 = (() => { const l = Math.hypot(0.94, 0.34); return [0.94 / l, -0.34 / l]; })();
// Wind strength at a stage point now, zero to one.
function windAt(x: number, z: number) {
  if (!gust) return 0;
  const u = (nowS() - gust.t0) / GUST_DUR;
  if (u >= 1) return 0;
  const front = -45 + 140 * u, d = x * GUST_DIR[0] + z * GUST_DIR[1];
  return clamp((front - d) / 10) * (1 - clamp((u - 0.7) / 0.3));
}
const offMat = (x: number, z: number, pad: number) => Math.abs(x) > BWc / 2 + pad || Math.abs(z) > BDc / 2 + pad;
// Pieces too small to cut count as crumbs; bigger pieces stay put.
const isCrumb = (pc: Piece) => pc !== bar && !pc.dead && !pc.frozen && !pc.held && pc.ncell < CUT_MIN;
function blow() {
  if (!ready || sweep) return;
  gustSound();
  const crumbs = pieces.filter(isCrumb), flakes = shavings.filter(sh => !sh.growing && !sh.fade);
  if (reduce) {
    // Reduced motion lets them vanish without the flight.
    for (const sh of flakes) sh.fade = 1;
    for (const pc of crumbs) retire(pc);
    wake();
    return;
  }
  gust = { t0: nowS() };
  for (const pc of crumbs) {
    pc.blow = true;
    pc.age = 0;
    pc.gk = rnd(0.7, 1.3);
    if (!pc.kin) wakePiece(pc);
  }
  for (const sh of flakes) {
    sh.blow = true;
    sh.rest = false;
    sh.calm = 0;
    sh.gk = rnd(0.7, 1.4);
  }
  wake();
}

/* ---------- a new bar: sweep the board, slide the next one in ---------- */
let barSoap = -1;
function resetBar() {
  owner.fill(0);
  for (const b of bond) b.fill(0);
  for (const c of chatAx) c.fill(0);
  for (const c of chatPitch) c.fill(0);
  for (const s of scorePlanes) s.clear();
  dirty.clear();
  pN = 0;
  awake.length = 0;
  planAt = 0;
  barSoap = soapAt;
  const v = SOAPS[soapAt];
  barMat = soapMaterial(v, THREE.FrontSide);
  shaveMat = soapMaterial(v, THREE.DoubleSide);
  const ink = new THREE.Color().setRGB(...rgb(v.ink), THREE.SRGBColorSpace);
  INK[0] = ink.r; INK[1] = ink.g; INK[2] = ink.b;
  pvKey = '-';
  bar = { id: 0, cells: Array.from({ length: NC }, (_, i) => i), mesh: null, frozen: false, dead: false, q: [1, 0, 0, 0], c: [0, 0, 0], c0: [0, 0, 0] } as Piece;
  pieces = [bar];
  shavings = [];
  measure();
  bar.mesh = new THREE.Mesh(buildGeometry(0, bar.cells, false), barMat);
  stage.add(bar.mesh);
}
function makeStage() {
  stage = new THREE.Group();
  stage.scale.setScalar(K);
  scene.add(stage);
}
function newBar(first = false) {
  if (!ready || sweep) return;
  if (stroke?.kind === 'auto') finishAuto();
  if (stroke) endStroke();
  queued = 0;
  hover = null;
  gust = null;
  press = null;
  const old = first ? null : stage, mats = [barMat, shaveMat];
  for (const pc of pieces) pc.frozen = true;
  makeStage();
  resetBar();
  stage.position.x = reduce && !first ? 0 : SW;
  sweep = { t0: nowS(), old, mats: first ? [] : mats, dur: reduce ? 0.35 : first ? 0.9 : 1.1, inAt: first ? 0 : reduce ? 0 : 0.32 };
  if (!first) whoosh();
  wake();
}
const outBack = (u: number) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
function updateSweep(now: number) {
  if (!sweep) return false;
  const u = clamp((now - sweep.t0) / sweep.dur);
  if (sweep.old) {
    // Reduced motion swaps the bars without the slide.
    const k = reduce ? 1 : clamp(u / 0.5);
    sweep.old.position.x = -SW * k * k * k;
    sweep.old.visible = k < 1;
  }
  const k2 = clamp((u - sweep.inAt) / (1 - sweep.inAt));
  stage.position.x = reduce ? 0 : SW * (1 - outBack(k2));
  if (u >= 1) {
    stage.position.x = 0;
    if (sweep.old) {
      sweep.old.traverse(o => (o as THREE_NS.Mesh).geometry?.dispose());
      sweep.old.removeFromParent();
      for (const m of sweep.mats) m.dispose();
    }
    sweep = null;
    // A soap picked mid-sweep arrives next.
    if (barSoap !== soapAt) newBar();
  }
  return true;
}

/* ---------- one loop, only while something moves ---------- */
let raf = 0, last = 0, onScreen = true, slow = 0, builtAt = 0;
function wake() {
  if (!raf && ready && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function frame(ms: number) {
  raf = 0;
  const raw = Math.max(0, (ms - last) / 1000), dt = Math.min(raw, 1 / 30), now = ms / 1000;
  last = ms;
  // Sustained slow frames drop the pixel ratio to 1.
  if (!lowDpr) {
    slow = raw > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 20) { lowDpr = true; dispatchEvent(new Event('perf-low')); }
  }
  let busy = updateAuto(nowS());
  if (gust) { busy = true; if (nowS() - gust.t0 > GUST_DUR) gust = null; }
  // The scrape follows the blade's speed through the soap.
  const st = stroke;
  if (st) {
    // A piece knocked loose mid-stroke drops the stroke.
    if (st.pc !== bar && !st.done && (st.pc.awake || st.pc.dead)) st.dead = true;
    const inst = st.moved / Math.max(dt, 1 / 240);
    st.moved = 0;
    st.speed += (inst - st.speed) * (inst > st.speed ? 0.5 : 0.25);
    if (st.speed < 0.05) st.speed = 0;
    scrape(st.done || st.dead ? 0 : st.speed * K);
    if (st.speed > 4.5 && !st.done && Math.random() < st.speed * K * dt * 0.3) crumb(rnd(0.08, 0.22), 0, rnd(1, 1.6));
    if (st.speed > 0) busy = true;
    // A still hold on a scored cube becomes a press.
    if (st.press && !press && nowS() - st.press.t0 > HOLD) {
      startPress(st.press.rings, 'hold');
      st.press = null;
      st.dead = st.held = true;
    }
    if (st.press) busy = true;
  }
  if (updatePress(nowS(), dt)) busy = true;
  if (physics(dt * TS)) busy = true;
  if (updateShavings(dt * TS)) busy = true;
  if (updateBlade(dt)) busy = true;
  if (updateSweep(nowS())) busy = true;
  // Scores show up as the blade passes, a few times a second.
  if (dirty.size && (!stroke || now - builtAt > 0.07)) { rebuildDirty(); builtAt = now; }
  if (dirty.size) busy = true;
  updatePreview();
  renderer.render(scene, camera);
  // A wake in this frame may have queued the next one.
  if (busy && onScreen && !document.hidden) { if (!raf) raf = requestAnimationFrame(frame); }
  else if (!raf) { scrape(0); rest(); }
}

/* ---------- input ---------- */
panel.addEventListener('pointerdown', e => {
  // A Mac reports Ctrl-click as the right button.
  if (!ready || sweep || press || (e.pointerType === 'mouse' && e.button !== 0 && !(e.ctrlKey && e.button === 2))) return;
  if (stroke) { if (stroke.kind !== 'auto') return; finishAuto(); }
  hover = null;
  const rs = rayAt(e.clientX, e.clientY), h = hitAny(rs), st = makeStroke('user');
  st.id = e.pointerId;
  st.outside = !h;
  st.deep = e.shiftKey;
  st.ray = rs;
  if (h) {
    st.pc = h.pc;
    st.box = bounds(h.pc);
    bindFace(st, h.hit, null);
    const q = onPlane(h.r, st.a, st.F);
    if (q) st.pts.push(q);
    // A press on a scored cube of the bar's top may pop it.
    const id = q && h.pc === bar && st.a === 1 && st.sg > 0 ? seedAt(q, st.F) : -1, rings = id >= 0 ? pressPlan(id) : null;
    // Ctrl-click pops the whole grid from that cube.
    if (rings && e.ctrlKey) { startPress(rings, 'auto'); wake(); return; }
    if (rings) st.press = { rings, x: e.clientX, y: e.clientY, t0: nowS() };
  }
  stroke = st;
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  wake();
});
panel.addEventListener('pointermove', e => {
  const st = stroke;
  if (!st) { if (e.pointerType === 'mouse') setHover(e.clientX, e.clientY); return; }
  if (st.kind !== 'user' || e.pointerId !== st.id) return;
  if (e.shiftKey) st.deep = true;
  // A real move turns a press into a drag.
  if (st.press && Math.hypot(e.clientX - st.press.x, e.clientY - st.press.y) > 9) st.press = null;
  const list = e.getCoalescedEvents?.() || [];
  for (const c of list.length ? list : [e]) {
    const rs = rayAt(c.clientX, c.clientY);
    if (st.a < 0) { enter(st, rs, c.clientX, c.clientY); if (st.a < 0) continue; }
    follow(st, rs);
  }
  wake();
});
panel.addEventListener('contextmenu', e => e.preventDefault());
panel.addEventListener('pointerleave', e => { if (!stroke && e.pointerType === 'mouse') setHover(null, null); });
// A swipe from outside binds to the first piece it crosses.
// A top face binds at once.
// A side face binds after a real drag along it.
function enter(st: Stroke, rs: StageRay, x: number, y: number) {
  const h = hitAny(rs);
  if (h) {
    const n: Vec3 = [0, 0, 0];
    n[h.hit.a] = h.hit.sg;
    dirToStage(h.pc, n, n);
    const bind = (from: StageRay | null) => { st.pc = h.pc; st.box = bounds(h.pc); bindFace(st, h.hit, from); };
    if (n[1] > 0.7) bind(st.ray);
    else {
      if (!st.front || st.front.pc !== h.pc || st.front.a !== h.hit.a) st.front = { ray: st.ray, x, y, pc: h.pc, a: h.hit.a };
      if (Math.hypot(x - st.front.x, y - st.front.y) > 28) bind(st.front.ray);
    }
  }
  st.ray = rs;
}
// A tap on a scored cube pops it; a held press lets go.
function release(e: PointerEvent) {
  const st = stroke;
  if (st?.kind !== 'user' || e.pointerId !== st.id) return;
  if (st.press && !press && st.t < 0) startPress(st.press.rings, 'tap');
  else if (st.held && press?.mode === 'hold') { press.go = true; press.goAt = nowS(); }
  endStroke();
}
panel.addEventListener('pointerup', release);
panel.addEventListener('pointercancel', release);
panel.addEventListener('lostpointercapture', release);
// Keyboard focus shows where Space will cut next.
panel.addEventListener('focus', () => { kbFocus = panel.matches(':focus-visible'); wake(); });
panel.addEventListener('blur', () => { kbFocus = false; wake(); });

/* ---------- keys: the shell binds N, B and 1 to 6 ---------- */
addEventListener('keydown', e => {
  if (!ready || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  // Buttons, links and the Settings sheet keep their own keys.
  if (e.target instanceof Element && e.target.closest('button, a, input, select, textarea')) return;
  if (e.key === ' ') { e.preventDefault(); if (!e.repeat) nextCut(); }
  else if (e.key === 'Enter') {
    // Enter pops the whole grid from its middle.
    const rings = !e.repeat && !press && !sweep && !stroke ? gridPlan() : null;
    if (rings) startPress(rings, 'auto');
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
  (panel.querySelector('.fail') as HTMLElement).hidden = false;
  ui.hideControls?.();
}
async function start() {
  let RoomEnvironment: typeof RoomEnvironmentT;
  try {
    THREE = await import('three');
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
  } catch (err) {
    console.error(err);
    return failed();
  }
  loadStage('build');
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.error(err);
    return failed();
  }
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 1, 500);
  ray = new THREE.Raycaster();
  ndc = new THREE.Vector2();
  vtmp = new THREE.Vector3();
  tgt = new THREE.Vector3(0, 2.4, 0.6);
  await idle();

  // Soft studio light for the wax and the steel.
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  scene.environmentIntensity = 0.55;
  // The key light comes from the left, grazing the front face.
  const key = new THREE.DirectionalLight(0xfff3e6, 2.5);
  key.position.set(-26, 40, 8);
  scene.add(key, key.target);
  // The mat is a square slab; the cut grid covers its top only.
  const { top, edge } = matMaterials();
  const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(BW, BT, BD), [edge, edge, top, edge, edge, edge]);
  boardMesh.position.y = -BT / 2;
  scene.add(boardMesh);
  blade = new THREE.Mesh(bladeGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.2, envMapIntensity: 2.2 }));
  blade.matrixAutoUpdate = false;
  scene.add(blade);
  pvMat = new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  pv = new THREE.Mesh(new THREE.BufferGeometry(), pvMat);
  pv.matrixAutoUpdate = false;
  pv.renderOrder = 2;
  pv.visible = false;
  pv.frustumCulled = false;
  scene.add(pv);
  makeStage();
  await idle();
  resetBar();
  stage.position.x = reduce ? 0 : SW;

  panel.prepend(canvas);
  fitRenderer(1.5, (w, h) => {
    fit(w, h);
    if (ready) { renderer.render(scene, camera); wake(); }
  }, 1.4e6);
  // Bar v3 mounts after the first fit, and a bar may wrap to more rows.
  ui.onCover(() => {
    const c = ui.cover(), w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h || (Math.max(CLEAR_MIN, c.top) === clearTop && Math.max(CLEAR_MIN, c.bottom) === clearFoot)) return;
    fit(w, h);
    if (ready) { renderer.render(scene, camera); wake(); }
  });
  if (!camera.aspect) fit(16, 9);
  await idle();
  // Async compile keeps the shader build off the main thread.
  const probe = new THREE.Mesh(shavingGeometry(), shaveMat);
  probe.position.y = -60;
  scene.add(probe);
  blade.matrix.makeTranslation(0, -60, 0);
  blade.visible = true;
  try { await renderer.compileAsync(scene, camera); } catch (err) { /* first render compiles instead */ }
  probe.removeFromParent();
  probe.geometry.dispose();
  blade.visible = false;
  ready = true;
  sweep = { t0: nowS(), old: null, mats: [], dur: reduce ? 0.01 : 0.9, inAt: 0 };
  renderer.render(scene, camera);
  requestAnimationFrame(() => { canvas.classList.add('on'); loadStage('first-frame'); });
  wake();
}
start().catch(err => { console.error(err); failed(); });
