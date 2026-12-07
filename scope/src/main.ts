import { initPage, sound, audioKit, whenVisible, reduced, onReducedChange, fitCanvas, onQuality, oklchLinear, stage as mark } from '../../shared/stim.js';
import { FLASHGUARD } from '../../shared/flashguard.js';
mark('libs');
type Vec2 = [number, number];
type Vec3 = [number, number, number];
type NoteTuple = [number, number, number, number];
interface Shape { loop: Float32Array; perim: number; off: Vec2; flat: boolean; grow0: number; }
interface Knot { a: number; b: number; }
interface Voice { src: AudioBufferSourceNode; gain: GainNode; pitch: number; }
interface Chain { ac: AudioContext; in: BiquadFilterNode; }
type SynthKind = 'saws' | 'smooth' | 'rhodes' | 'scifi' | 'bit' | 'square' | 'saw8' | 'sine8' | 'tri' | 'fart' | 'bass' | 'strings' | 'wah' | 'vibe' | 'xylo' | 'steel' | 'kick' | 'tom' | 'clap' | 'hat' | 'open' | 'snare';
type SampleFullSpec = ['sample', number, number, number, number?, Record<number, number>?, Record<number, number>?];
type FullSpec = SampleFullSpec | [SynthKind, number];
interface PartSpec {
  tracks: string[]; tone?: string; drum?: string; env: string; decay?: number; lv?: number; lag?: number;
  keys?: number[]; skip?: number[]; range?: [number, number]; sweep?: [number, number, number]; poly?: number;
}
interface PartWithNotes extends PartSpec { notes: NoteTuple[]; }
interface SongArt { rows: string[]; at: number; hold: number; }
interface SongSpec {
  url: string; mp3?: string; kit?: string; velDiv?: number; off?: number; octUp?: number; snap?: boolean;
  drop?: string[]; from?: number; loop?: [number, number]; startFull?: boolean; mainVol?: number;
  title: string; artist: string; aside?: string; art?: SongArt; year: number | string; label: string;
  main: PartSpec; pos?: Vec2[]; parts: PartSpec[]; full?: Record<string, FullSpec>;
}
interface LoadedSong {
  dur: number; n: number; parts: PartWithNotes[];
  all: { t: number; e: number; k: number; v: number; tr: string }[];
  trackPart: Record<string, number>; kit?: string; pos: Vec2[]; title: string; artist: string;
  aside?: string; art?: SongArt; year: number | string; label: string; full?: Record<string, FullSpec>;
  mp3?: string; startFull?: boolean; off?: number; main: PartWithNotes;
}
interface PartSlot { note: NoteTuple | null; f: number; target: number; a: number; ph: number; ph2: number; vel: number; h?: Vec3; }
interface PartState {
  p: PartWithNotes; q: number; act: NoteTuple[]; minEnd: number; lv: number; kD: number; kS: number;
  noise: number; lx: number; ly: number; H: number[]; norm: number; slots: PartSlot[];
  x: number; y: number; isMain?: boolean; spin?: number;
}
interface TapeChunk {
  L: Float32Array<ArrayBuffer>; R: Float32Array<ArrayBuffer>; AL: Float32Array<ArrayBuffer>; AR: Float32Array<ArrayBuffer>;
  M: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>][]; K: Uint8Array[]; rate: number; played?: AudioContext | null;
}
interface FullChunk { AL?: Float32Array<ArrayBuffer>; AR?: Float32Array<ArrayBuffer>; rate?: number; played?: AudioContext | null; }
interface TapeWork {
  i: number; L: Float32Array<ArrayBuffer>; R: Float32Array<ArrayBuffer>; AL: Float32Array<ArrayBuffer>; AR: Float32Array<ArrayBuffer>;
  M: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>][]; K: Uint8Array[];
}
interface TapeBus { ac: AudioContext; scope: GainNode; mix: GainNode; sNorm: GainNode; mNorm: GainNode; }
interface TapeLive { on: boolean; t: number; last: number; }
interface Tape {
  id: string; t0: number; fullOn: boolean; mainVol: number; mainVolT?: number; next: number; lastC: number;
  work: TapeWork | null; chunks: Map<number, TapeChunk>; srcs: Set<AudioBufferSourceNode>;
  anchor: { ac: AudioContext; a0: number } | null; prev: Vec2 | null; mprev: (Vec2 | undefined)[];
  mpk: number[]; mg: number[]; mlit: number[]; live: (TapeLive | undefined)[]; lastRead: string[];
  full: Map<number, FullChunk>; bus: TapeBus | null; vol: number[]; volT: number[]; rate: number;
  wasMuted?: boolean | null; song?: LoadedSong; k?: { A: number; R: number; K: number };
  main?: PartState; mainK?: number; mainPk?: number; parts?: PartState[];
  loud?: Record<string, number>; norm?: Record<string, number>; mg0?: GainNode; pg?: GainNode[];
  quiet?: string; reads?: string[]; hover?: number; volTimer?: ReturnType<typeof setTimeout>;
}
interface SampleKitEntry { volume: number; sustained?: boolean; fade?: number; notes: Record<number, [number, number, number, number?]>; }
interface SampleKit { index: Record<number, SampleKitEntry>; buf: AudioBuffer; }
type Trace = { kind: 'pen'; s: Shape; perim: number; born: number; dieAt: number } | { kind: 'knot'; a: number; b: number; perim: number; born: number; dieAt: number };
interface Prog { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null>; }
interface Target { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number; }

// The Pitch slider is logarithmic: 0 is 40 hertz, 1000 is 400 hertz.
const toHz = (v: number) => 40 * 10 ** (v / 1000);
const fromHz = (f: number) => Math.round(1000 * Math.log10(f / 40));
// The handlers bind once the scope exists.
const act: { mode: (v: string) => void; pitch: (v: number) => void; shuffle: () => void; clear: () => void; reset: () => void; look: () => void; phos: (v: string) => void } = { mode() {}, pitch() {}, shuffle() {}, clear() {}, reset() {}, look() {}, phos() {} };
// The screen draws its own legend, so the key strip stays off.
const ui = initPage({ id: 'scope', bar: {
  choice: { label: 'Mode', value: 'knot', options: [{ value: 'knot', label: 'Knot' }, { value: 'pen', label: 'Pen' }], onPick: v => act.mode(v) },
  slider: { label: 'Pitch', min: 0, max: 1000, step: 1, value: fromHz(110), onInput: v => act.pitch(v) },
  actions: [
    { verb: 'shuffle', key: 'S', onPress: () => act.shuffle() },
    { verb: 'clear', key: 'C', onPress: () => act.clear() },
  ],
  // The phosphor lives in Settings; it shares its stored key with the P shortcut.
  settings: [{ type: 'choice', id: 'phosphor', label: 'Phosphor', persist: true, onPick: v => act.phos(v),
    value: (() => { try { return localStorage.getItem('stimming.scope.phosphor') ?? '5'; } catch { return '5'; } })(),
    options: ['P31 Green', 'P7 Radar', 'P3 Amber', 'P4 White', 'P1 Green', 'P2 Teal', 'P11 Blue', 'P19 Orange', 'P22 Red', 'P39 Long'].map((label, i) => ({ value: String(i), label })) }],
  // Dev: idle minis can hide after QUIET seconds; off keeps every mini up.
  dev: [{ type: 'toggle', id: 'autohide', label: 'Hide idle minis', value: false, persist: true, onToggle: () => act.look() }],
  reset: () => act.reset(),
  quality: true,
  keys: false as unknown as [],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Tie a knot'], ['click', 'Tie a knot'], ['drag', 'Draw a shape'], ['↑ ↓', 'Change the pitch'],
    ['space', 'Switch the spin on and off'], ['P', 'Change the phosphor'], ['S', 'Shuffle the shape'], ['C', 'Clear the screen']],
} });

const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const now = () => performance.now() / 1000;

mark('build');
const stage = document.getElementById('stage')!, canvas = stage.querySelector('canvas')!;
const sndTag = document.getElementById('snd-tag')!;
const spinTag = document.getElementById('spin-tag')!, phosTag = document.getElementById('phos-tag')!, fullTag = document.getElementById('full-tag')!, waveTag = document.getElementById('wave-tag')!, stopTag = document.getElementById('stop-tag')!;
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' })!;
const fail = (): never => { (stage.querySelector('.fail') as HTMLElement).hidden = false; ui.hideControls(); throw new Error('no webgl2'); };
if (!gl) fail();
// Half floats keep the afterglow smooth; bytes are the fallback.
const FLOAT = !!gl.getExtension('EXT_color_buffer_float');

/* ---------- signal space ---------- */
// The face is ten by ten divisions; five divisions are full scale.
const N = 1024;
const FADE = 0.04;
// The beam steps at this rate, sample by sample.
const SR = 48000;
// One spin takes SPIN_T seconds; a spinning voice holds one whole turn.
const SPIN_T = 12;
const KNOT_AMP = 4.2;
// The eye sits PERSP divisions in front of the face.
const PERSP = 16;
// Solids lean back a little, so their tops show.
const TILT = 0.3;
// A new solid pushes out its depth over GROW seconds.
const GROW = 0.55;

/* ---------- spin and projection ---------- */
let spinOn = !reduced(), theta0 = 0, thetaT0 = now();
const thetaAt = (t: number) => (spinOn && !reduced() ? theta0 + TAU * (t - thetaT0) / SPIN_T : theta0);
function setTheta(th: number) { theta0 = th; thetaT0 = now(); }
// Turn round the vertical axis, lean back, then project with perspective.
function project(x: number, y: number, z: number, th: number, ct: number, st: number, out: Vec2) {
  const c = Math.cos(th), s = Math.sin(th);
  const x1 = x * c + z * s, z1 = -x * s + z * c;
  const y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
  const p = PERSP / (PERSP - z2);
  out[0] = x1 * p; out[1] = y2 * p;
  return out;
}
// The grow curve overshoots a little, so a solid pops out.
const pop = (g: number) => 1 + 2.4 * (g - 1) ** 3 + 1.4 * (g - 1) ** 2;

/* ---------- shapes: paths of [x, y, z] in divisions ---------- */
function poly(n: number, rot = Math.PI / 2): Vec2[] {
  return Array.from({ length: n }, (_, i) => { const a = rot + i * TAU / n; return [Math.cos(a), Math.sin(a)]; });
}
function curve<T>(n: number, fn: (u: number) => T): T[] { return Array.from({ length: n }, (_, i) => fn(TAU * i / n)); }
const dist = (a: number[], b: number[]) => Math.hypot(...a.map((v, d) => b[d] - v));
// Arc-length resampling along a path; a closed path wraps to its start.
function resample(pts: number[][], n: number, closed: boolean) {
  const m = pts.length, segs = closed ? m : m - 1, cum = [0];
  for (let i = 0; i < segs; i++) cum.push(cum[i] + dist(pts[i], pts[(i + 1) % m]));
  const total = cum[segs], out: number[][] = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const at = closed ? (k / n) * total : (k / (n - 1)) * total;
    while (j < segs - 1 && cum[j + 1] < at) j++;
    const a = pts[j], b = pts[(j + 1) % m], t = clamp((at - cum[j]) / Math.max(cum[j + 1] - cum[j], 1e-9));
    out.push(a.map((v, d) => v + (b[d] - v) * t));
  }
  return { pts: out, perim: total };
}
// The beam slows through each turn, so corners and stroke ends burn bright.
// DWELL is the extra path, in divisions, spent per radian of turn.
const DWELL = 0.45;
function turnAt(a: number[], b: number[], c: number[]) {
  const u = b.map((v, d) => v - a[d]), w = c.map((v, d) => v - b[d]);
  const lu = Math.hypot(...u), lw = Math.hypot(...w);
  if (lu < 1e-9 || lw < 1e-9) return 0;
  return Math.acos(clamp(u.reduce((s, v, d) => s + v * w[d], 0) / (lu * lw), -1, 1));
}
function retime({ pts, perim }: { pts: number[][]; perim: number }) {
  const n = pts.length, ds = perim / n, turn = new Float32Array(n), cum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) turn[i] = turnAt(pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n]);
  for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + ds + DWELL * (turn[i] + turn[(i + 1) % n]) / 2;
  const loop = new Float32Array(N * 3), total = cum[n];
  let j = 0;
  for (let k = 0; k < N; k++) {
    const at = (k / N) * total;
    while (j < n - 1 && cum[j + 1] < at) j++;
    const t = clamp((at - cum[j]) / Math.max(cum[j + 1] - cum[j], 1e-9)), a = pts[j], b = pts[(j + 1) % n];
    for (let d = 0; d < 3; d++) loop[3 * k + d] = a[d] + (b[d] - a[d]) * t;
  }
  return { loop, perim };
}
// A shape is one closed 3D loop, an offset on the face, and its birth time.
function makeShape(path: number[][], { off = [0, 0], flat = false }: { off?: Vec2; flat?: boolean } = {}): Shape {
  return { ...retime(resample(path, 2 * N, true)), off, flat, grow0: now() };
}
// A flat outline becomes a solid: a front face, a back face, and struts at the corners.
// An open stroke becomes a ribbon: out along the front, back along the rear.
function extrude(outline: number[][], closed: boolean): Shape {
  const { pts } = resample(outline, 240, closed), m = pts.length;
  const cx = pts.reduce((s, p) => s + p[0], 0) / m, cy = pts.reduce((s, p) => s + p[1], 0) / m;
  const rms = Math.sqrt(pts.reduce((s, p) => s + (p[0] - cx) ** 2 + (p[1] - cy) ** 2, 0) / m);
  const d = Math.max(0.6, 0.38 * rms);
  // A corner is a sharp turn over a short window, and a local peak.
  const ang = (i: number) => turnAt(pts[(i - 3 + m) % m], pts[i], pts[(i + 3) % m]);
  let struts: number[] = [];
  for (let i = closed ? 0 : 3; i < (closed ? m : m - 3); i++) {
    const t = ang(i);
    if (t > 0.6 && t >= ang((i + 1) % m) && t >= ang((i - 1 + m) % m) && (!struts.length || i - struts[struts.length - 1] > 6)) struts.push(i);
  }
  // A smooth outline gets evenly spaced struts instead.
  if (struts.length < 3) struts = closed ? Array.from({ length: 8 }, (_, k) => Math.floor((k * m) / 8)) : [Math.floor(m / 3), Math.floor((2 * m) / 3)];
  const at = new Set(struts), F = (p: number[]) => [p[0] - cx, p[1] - cy, d], B = (p: number[]) => [p[0] - cx, p[1] - cy, -d];
  const path: number[][] = [];
  if (closed) {
    const s0 = struts[0];
    for (let k = 0; k <= m; k++) { const p = pts[(s0 + k) % m]; path.push(F(p)); if (k > 0 && k < m && at.has((s0 + k) % m)) path.push(B(p), F(p)); }
    for (let k = 0; k <= m; k++) path.push(B(pts[(s0 + k) % m]));
  } else {
    for (let i = 0; i < m; i++) { const p = pts[i]; path.push(F(p)); if (at.has(i)) path.push(B(p), F(p)); }
    for (let i = m - 1; i >= 0; i--) path.push(B(pts[i]));
  }
  return makeShape(path, { off: [cx, cy] });
}
// While the pen moves, the open stroke plays flat, out and back.
function flatStroke(pts: Vec2[]): Shape {
  const path = pts.concat(pts.slice(1, -1).reverse()).map(p => [p[0], p[1], 0]);
  return makeShape(path, { flat: true });
}
// A stroke closes when its end comes back near its start.
const pathLen = (pts: Vec2[]) => pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1], p) : 0), 0);
function fromStroke(pts: Vec2[]): Shape {
  const a = pts[0], b = pts[pts.length - 1], gap = dist(a, b);
  const closed = pts.length > 3 && gap < Math.max(0.5, 0.12 * pathLen(pts));
  return extrude(closed && gap < 0.2 ? pts.slice(0, -1) : pts, closed);
}
const PRESETS = [
  // A cube; the walk covers all twelve edges.
  () => {
    const v = [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]].map(p => p.map(c => c * 2));
    return makeShape([0, 1, 2, 3, 0, 4, 5, 6, 7, 4, 5, 1, 2, 6, 7, 3].map(i => v[i]));
  },
  // A five-point star, pushed out into a prism.
  () => extrude(poly(10).map((p, i) => [p[0] * (i % 2 ? 1.6 : 4), p[1] * (i % 2 ? 1.6 : 4)]), true),
  // A trefoil knot.
  () => makeShape(curve(480, u => [1.2 * (Math.sin(u) + 2 * Math.sin(2 * u)), 1.2 * (Math.cos(u) - 2 * Math.cos(2 * u)), -1.2 * Math.sin(3 * u)])),
  // A coil spring with a rod down its middle.
  () => {
    const path = Array.from({ length: 560 }, (_, i) => { const u = i / 559, a = TAU * 7 * u; return [2.2 * Math.cos(a), -3.4 + 6.8 * u, 2.2 * Math.sin(a)]; });
    return makeShape(path.concat([[0, 3.4, 0], [0, -3.4, 0]]));
  },
  // A heart, pushed out.
  () => extrude(curve(240, u => [0.22 * 16 * Math.sin(u) ** 3, 0.21 * (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) + 0.5]), true),
  // A square pyramid; the walk covers all eight edges.
  () => {
    const b = [[-2.2, -1.8, -2.2], [2.2, -1.8, -2.2], [2.2, -1.8, 2.2], [-2.2, -1.8, 2.2]], A = [0, 2.8, 0];
    return makeShape([b[0], b[1], b[2], b[3], b[0], A, b[1], b[2], A, b[3]]);
  },
  // A lightning bolt, as a ribbon.
  () => extrude([[-1.2, 4.2], [1.6, 0.8], [-0.9, 0.4], [2.2, -4.2]], false),
];
// The knot path length over one base cycle, in divisions.
function knotPerim(k: Knot) {
  let s = 0, px = 0, py = 0;
  for (let i = 0; i <= 2000; i++) {
    const u = TAU * i / 2000, x = KNOT_AMP * Math.sin(k.a * u + Math.PI / 4), y = KNOT_AMP * Math.sin(k.b * u);
    if (i) s += Math.hypot(x - px, y - py);
    px = x; py = y;
  }
  return s;
}

/* ---------- state ---------- */
// The phosphor choice comes back on the next visit.
const PHOS_KEY = 'stimming.scope.phosphor';
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage is off */ } } };
let mode = 'knot', presetIdx = 0, pitch = 110, phos = 0;
let pen: Shape | null = PRESETS[0]();
let knot: Knot | null = { a: 3, b: 2 }, pickCell: Vec2 = [3, 2];
// The figure turns while spin is on and a solid or knot is up.
const drifting = () => spinOn && !reduced() && (mode === 'knot' ? !!knot : !!pen && !pen.flat);

/* ---------- sound ---------- */
// The master gain and the level gain land near 0.2 overall.
const kit = audioKit({ gain: 0.55, noiseSeconds: 0 });
let chain: Chain | null = null, hooked: AudioContext | null = null, voice: Voice | null = null, dirty = true, visible = true;
function ensureChain(ac: AudioContext): Chain {
  if (chain?.ac === ac) return chain;
  // A low cut drops the offset; a gentle low pass softens sharp corners.
  const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 15; hp.Q.value = 0.5;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000; lp.Q.value = 0.5;
  const level = ac.createGain(); level.gain.value = 0.38;
  hp.connect(lp); lp.connect(level); level.connect(kit.out!);
  chain = { ac, in: hp };
  return chain;
}
// A still voice holds whole laps, about half a second of them.
// A spinning voice holds one whole turn, SPIN_T seconds.
function penWave(S: Shape, sr: number) {
  const spin = drifting() && !S.flat, th0 = thetaAt(now());
  const laps = spin ? Math.max(1, Math.round(pitch * SPIN_T)) : Math.max(1, Math.round(pitch * 0.5));
  const len = spin ? Math.round(SPIN_T * sr) : Math.round(laps * sr / pitch);
  const L = new Float32Array(len), R = new Float32Array(len), lp = S.loop, out: Vec2 = [0, 0];
  const ct = Math.cos(S.flat ? 0 : TILT), st = Math.sin(S.flat ? 0 : TILT);
  for (let k = 0; k < len; k++) {
    const ph = ((k * laps) / len % 1) * N, i = ph | 0, f = ph - i, j = i + 1 === N ? 0 : i + 1;
    const x = lp[3 * i] + (lp[3 * j] - lp[3 * i]) * f, y = lp[3 * i + 1] + (lp[3 * j + 1] - lp[3 * i + 1]) * f, z = lp[3 * i + 2] + (lp[3 * j + 2] - lp[3 * i + 2]) * f;
    if (S.flat) { out[0] = x; out[1] = y; } else project(x, y, z, spin ? th0 + TAU * k / len : th0, ct, st, out);
    L[k] = clamp((out[0] + S.off[0]) / 5, -1, 1);
    R[k] = clamp((out[1] + S.off[1]) / 5, -1, 1);
  }
  return { L, R, len, pitch };
}
// The knot is a curve on a cylinder; a turn of spin adds one cycle on the left.
// The higher tone sits at the pitch.
function knotWave(k: Knot, sr: number) {
  const spin = drifting(), T = spin ? SPIN_T : 1, len = Math.round(T * sr), th0 = thetaAt(now());
  const fb = Math.max(1, Math.round((pitch / Math.max(k.a, k.b)) * T)) / T, extra = spin ? 1 / T : 0;
  const L = new Float32Array(len), R = new Float32Array(len), A = KNOT_AMP / 5;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    L[i] = A * Math.sin(TAU * (k.a * fb + extra) * t + th0);
    R[i] = A * Math.sin(TAU * k.b * fb * t);
  }
  return { L, R, len, pitch };
}
function signal(sr: number) {
  if (tape) return null;
  if (mode === 'pen') return pen ? penWave(pen, sr) : null;
  return knot ? knotWave(knot, sr) : null;
}
function fade(v: Voice, at: number) {
  v.gain.gain.cancelScheduledValues(at);
  v.gain.gain.setValueAtTime(v.gain.gain.value, at);
  v.gain.gain.linearRampToValueAtTime(0, at + FADE);
  try { v.src.stop(at + FADE + 0.02); } catch (err) { /* the node already stopped */ }
}
// The voice follows the current shape; a new shape crossfades in.
function sync() {
  if (!visible || !sound.on || !dirty) return;
  const ac = kit.live();
  if (!ac) return;
  if (hooked !== ac) { hooked = ac; ac.addEventListener('statechange', () => { if (ac.state === 'running') sync(); }); }
  dirty = false;
  const at = ac.currentTime;
  if (voice) fade(voice, at);
  voice = null;
  const s = signal(ac.sampleRate);
  if (!s) return;
  const buf = ac.createBuffer(2, s.len, ac.sampleRate);
  buf.copyToChannel(s.L, 0); buf.copyToChannel(s.R, 1);
  const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(1, at + FADE);
  src.connect(gain); gain.connect(ensureChain(ac).in);
  src.start(at);
  voice = { src, gain, pitch: s.pitch };
}
function silence() {
  if (voice && kit.ac) fade(voice, kit.ac.currentTime);
  voice = null; dirty = true;
}
sound.onChange(on => { if (on) { dirty = true; sync(); } else silence(); paintHud(); });
sndTag.addEventListener('click', () => sound.set(true));
// The first gesture wakes the context; the voice joins once it runs.
['pointerup', 'keydown'].forEach(type => addEventListener(type, () => setTimeout(sync, 0), { passive: true }));

/* ---------- the tape: a song on the scope's own voice ---------- */
// Every note plays a curve as its waveform, as Pen mode plays a shape.
// The shape runs one lap per cycle: x to the left ear, y to the right.
// Each voice is a soft analogue tone: a few harmonics, no harsh edges.
// The left ear gets the tone; the right ear gets it a quarter turn on.
// One note draws a circle; a chord ties a steady Lissajous rosette.
// The main scope plays the sung line; each mini in the ring plays one part, up to three notes.
// The drums are a falling sine ring and soft bursts of noise.
// Gentle harmonics keep every figure round: sharp upper partials draw squares and diamonds.
const TONES: Record<string, number[]> = {
  soft: [1, 0.1], warm: [1, 0.2, 0.05], saw: [1, 0.25, 0.08],
  square: [1, 0, 0.12], tri: [1, 0, -0.06], bass: [1, 0.25, 0.05],
};
// Twelve minis: the ring without its corners. Fourteen: the ring without its side middles.
// Clockwise from the top left; the drums take the middle three of the bottom row.
const R12: Vec2[] = [[-2, 4], [0, 4], [2, 4], [4, 2], [4, 0], [4, -2], [2, -4], [0, -4], [-2, -4], [-4, -2], [-4, 0], [-4, 2]];
const R14: Vec2[] = [[-4, 4], [-2, 4], [0, 4], [2, 4], [4, 4], [4, 2], [4, -2], [4, -4], [2, -4], [0, -4], [-2, -4], [-4, -4], [-4, -2], [-4, 2]];
// Ten minis in an even ring: three top, three bottom, two each side.
// The INVISIBLE portrait: a man in a beret, saluting. Denser marks are brighter.
const SNAKE = [
  '                                                 . :.                   ..... ... .... .........   .',
  '                                          ..    .  ---=++*%#++=====-::      .        .. .. ....... .',
  '                                                 *#*+=+*#**+-----::-======.  .       ....  ........',
  '                                       ..      # .:=**#+-.   :.:-.    :::-=    .. .....   ..........',
  '                                       .     %=-::+#*-.    ..---.---       .....  .  . ...... ..  ..',
  '                                    ......  #=---*#+:  ......:--::=:.  ..    ...                  ..',
  '                                    .. ..  #*==+*#-  +=   .....:::::    . .  ....   ...      . .....',
  '                         ...        .. .  #*+++*+=*%@@*+%+ ..   ...:          . ...     .      ... .',
  '                         ...  . .  .. . .%***#%@@%%%*%@@@+                 .-       .     .       ..',
  '                         ..........  .. ##@@%#@@@@@@%@@#            .:-: ..  -       ..     ..',
  '                         . .......     @@@@##@@@@@#=++=.      .:..==+++-.    +      ..        .',
  '                         .....      @@@@@@%%%@%##*:.    .-=+++=-=++====-.    -. ..       ..   .',
  '                                 %@@@@%@@%#%*++==-.:-=+++++==-=++++=----=:  -+  .  ... .     .   .',
  '                .        . .. *@@@#%@@#**++=-:.   .::---=--:-+=--:::::::-:  :*. ....  ..   ..   . .',
  '              ....     .   #@@@@@%%@#+++++#- ##++- .....  -+-.    .-..-==: .-+.     ..  ..     . .',
  '           .     ......*%@@@@@@@%********%#-#@@++-:-::.  +#-:.::------===: :=*..        ..        .',
  '                .   #@@@@@@@@@#++****++- #+:*@@#+-.     *@@------========: :==::  .',
  '            .  .#@@@@@@%@@@@%*++**+++=::.=@%-@@%=. ::=#@@@*:---====+=====. ---           ..    .....',
  '   ..          @@###%%%%%%#*+**+==+-----::@@-*@%*+@@@#+@@@-==---========- :=:-:  .     .      ..:. .',
  '..  %@#  :-:----...-+*#*++++++=-==..:---:=+*-.%@-%@@=::#=--=-.:-====--=-     =-.        .       .',
  '*#%#*=  :::=====++++============---:----.=++-:+**@@*+****+....:-=-=+=::.     .=:.      .      .  ...',
  '*+=-:. .-::.=====+=+=========------::::..=+=+---*@%**====-:::--:...-+:       .---  .   .        .',
  '::....:::-:::-----===-=+*+=::===--::::..+*=.--.:+@#*-.:=-::::---:...=:        .--:         ..     --',
  '...:::::..::::::     .-==*+:.--=-=-::-::+#-:==:.-*#*::#%+-----====:::.    :+:::-::::::.    .  ..:---',
  ':.............   -= :::==+=:..:--=--:-:.=+-=.#+-::+*:-*=-:...:----:..    . ----::-::.::::.    ---::.',
  '..::::::::::.  -%++*+=::..  ..:--=-::::.  ++ *@+-.:--+#*=--:. .....    .-:  :-::--:. .:::-:::::--:::',
  ':::::::::..  :*@=-:-====+=-::::..:-=-  .=%#-  @@%-  :==-:.  ...      .---:   :-:::::::...::-::::::-:',
  '::::::..   :*@@+--  .   .:-=+==-:    :#%%%+-   +@@#-. ...    .     .-=---:     .:::-:-:...::::::::::',
  '::.:.   :+%%##* +. ....    .:-=+***++%%#*+=-. ...=%@#=:         .:-===-::         .    .:--:      .:',
  '....  =%%%#==+- =  ........     .....:==-:--.  :-..=#%%*=.....:-====----:          :::.:-:.::::.',
  '.... .%#=.-==::-: ..............           ::  .---::+#= .-.....:-=---::               ...',
  '..     :-  ..:--:.:.......................  .   :---:::: :+:::. .-::--::',
  '. ...           ...................  .........   ---::--=. :::..---::--.',
  '.............. .  .  ............     .........   :-::-:-: .:. -:::::::',
  '......... ................. ....        ..  .. .   -:-:::-. . .-:::::-',
  '......... ...........                    ...        --:::: :....::::::',
  '................  .....                   .::....    :::- .:... :::-:                              .',
  '............. ....   ..                     ......    --- .:.:: .:-:',
  '..................    .                         ..     -: .....  --               ::  .',
  '.......  .........                                      .........-.               .:  : .- ====:',
  '.....................                                    ...::...           :-     =-=+=..--. :-:',
  '.......  .... ..  .                                       .::::.            .-:  .=:     -   : ::',
  '....... ........                                           .::.              .- .-       .. .=-',
  '.................                                           ..                               :: .',
];
// The YAKUZA portrait: a man in a pale suit, looking down.
const KIRYU = [
  '.......  .................  ....:.. ...... ....                   :-::::...................:::::::::',
  '           ............    ...... .........                        .-----------::--:--::::.:::::::::',
  '    .               ..   .:..............                            ....::---:..::::::-:..:::::::::',
  '    ..    ..      ..  .. ...    ..                                   .:.....:-:..:::::::....::::::::',
  '                      .. ..:...  ...                                  --:....::.............::::::::',
  '                     ::.....::..  ...                                 :--:...::...:.........::::..::',
  '          .          .: :    ...                                      .--..:--:.............::::.:::',
  '                       +@@+.                                          :-::::-::.............::::::::',
  '                       %@@@@@+:                                       :-::::::::...........:::::::::',
  '                       @@@@@@@@@%+======++**#**++++=-                 --:......:::.........::::::::.',
  '                       @@@@@@@@@@@@@@@@@@%%%##**++++=.               :-:. .......::........:::::....',
  '                      :@@@@@@@@@%%%%#####*****+++====.              .:::. ..................::...::.',
  '                      #@@@@@@@%%%%%%##%%#####**++====            ..:--::. ......... .......::.......',
  '                      :*@@@@@@%%%@%%%%%%%%#*+++++===--.         --:===-............... . ..:........',
  '                      +%:-*%@@@#@@#%@##%%#*+*#%#++======-     .==.:=+=:..:::.::::::::::. ...........',
  '                      @@*.   -+*@%+%%####*+*+=-:.::----=+:    == .:==:..      ..........  ..........',
  '                      %@@#=.   .=*=-:         ....:--====-   :+=.:---:....::.... . ....   ..........',
  '                .-==++%@@@@##%%#%@%:..:. .   ::.:-=++====-  :==-===*+==-::::::::::.::::   ..........',
  '   .--==++*##%%%%%%%%%%%@@@@@@@@@@*---=+*++++==++++++==-:. :==++= -#*+++=----::::::::::::::::::.....',
  '*%%%%%%###%%%#%%%%%%%%%%%@@@@%%@@%=-===*#%%%%##**++==-:....-::.:  :#*++++=-===------::::::::::::::::',
  '%########%%%%%%%%%%%%%%%%@@%#+#@@*----=+++**+++++=-::..::.:::-: . :#*++++=-========----------:::::::',
  '%%%%%%%%%%%%%%%%%%%%%%%%%%@@##@@@*---:.-==+++==--:::::--..:::-:.. :#*++++=-=================-------:',
  '######%%%%%%%%%%%%%%%%%@@ +@@@@@#=-=-. -=======---------..:-::: . -#*+++*=-=========================',
  '%###%%%%%%%%%%%%%%%%%%@@=  @@@%*:..:--=++=====---------: :--..... =#*+***=-=========================',
  '%###%%%%%%%%%%%%%%%%%@@%   *%%%@#%#==========---::---:  .--::..   *#++***============++++++++++++===',
  '%#*##%%%%%%%###%%%%%%@@     %%*#*+------:--=--:::--.   :--::::.   ##++***===========+++++++++++++++*',
  '@#*##%%%%%%%###%%%%%@@:     =%+==---:.:::---:::-:.  .::--:::::.  -#*++***+========++=+++++++++++=+*+',
  '@%**#%%@@@%%###%%%%@@=   .   #@@#**+=--------::...::::::::::::.  *#++**+*+==========+++++++++==++***',
  '-@#+#%@@@@%%###%%%@@+   ..    *@%#%#*++=--:.......::::::::::..  .#*++**+*+-=========+++++++=+*#%%%@@',
  ' *@**%@@@@%####%%@@+ .  .. .    .:-=-:::.   ...  .::-::::::.:.  .#*++*++**===========+++===+*%@@%@@-',
  '- *#=#@@@@%###%%@@+.:  :.. .        ..:-===:.::::---:::::::::   .#*++*+++*===========+++===*%@%%@@:',
  '+-.:-=#@@@@%*#%@@*.:  ::.....   ...... .-+##=:-+*#*-...:::::     *++**+=+*===========+++==+#%%#@*..=',
  '+-:..:=%@@%#**%@*.:  :-..::..    :::::.:-+#%+::*%@#:.-==-:.      +*++++=+*===========++==-=##*#- =#%',
  '*+--:.:=#@%%##%+ .         ..    ..::::=++**+--*%%*+#%%#**-  .   -*++++==++==========++=--=*==.-#@@@',
  '*+==-:.:=#%%%#:   ..:=+*#%#: ::    ....:-=====-+#####****+--::.  :*+++===++==========++=====:.-#@@@@',
  '+==--:. :+#%%#=+%@@%%@@@@@@-  -.   .....::-=====*#*+++=-.:==----::+*++====++=======-=======..:==*%@@',
  '==--:::. :*###%@%*++*#%%%@%+        .:::::::---=+****-      .=---:-++==============-===----+*##**#%@',
  '----::::. :***##*+=+*#%%%%%*:     ..  :::::::::-=+**#=       %#=--:++---==---====------:+%@@@@@@@%#%',
  '===--::::. .++*##+==+*##%%@%+      ....::::::::::-=+#*      =%*=---+**=---------------:.#@@@@@@@@@%%',
  '++=-::::::.  =*#%#=-=*###%%%#:     ...:..-::::::::-+*- ::.. #%+----=+****++===------::.-%@@@@@@@@@@@',
  '*=-::::::...  =*#%*--+####%%%+      .::-..--:::::-+*=.:-::. *@+:---:=+*******+=-----:. =@@@@@@%%@@@@',
  '=-.::::::.... .+*##+:=*###%%%#-     .::-: .-::::.-+=:==-::  *@+::--.::-+*****+::----:. +@@@@@@@%%%%%',
  '::::::::.....  :=*##=-+####%%#+.    .:::=: :::::.-=--=-.:   *@=::--:-=+****#*-.:-::::. -%@@@@@@@@@@%',
  ':::::::......   -=*##=-+####%%*-.   ..::#*  :::..:--::...   *@=::::::=+****#+:.::::::. -#%@@@@@@@@%%',
  ':::::::.....    .-=*#*--*###%%#=:    ...::.  ::..:--   ..   *@+.:::::-=+**##=.:::::::. +##%@@@@@@@%%',
  '::::::.....       :=*#*-=*###%%*-.    ..:::.  ....:-.  .--:.+@+:::::::=++*#*. ::::::: .%%##%@@@@@@%%',
];
const R10: Vec2[] = [[-2, 4], [0, 4], [2, 4], [4, 2], [4, -2], [2, -4], [0, -4], [-2, -4], [-4, -2], [-4, 2]];
const SONGS: Record<string, SongSpec> = {
  stars: {
    url: 'messages.mid',
    main: { tracks: ['Strings MAIN VOCALS'], tone: 'warm', env: 'pad' },
    // The ring runs clockwise from the top left, the busiest parts first.
    // Levels: bright and high parts sit lower, so the mix stays easy on the ear.
    // The three drums sit in the middle of the bottom row.
    parts: [
      { tracks: ['Synthesizer MAIN SAW CHORDS'], tone: 'saw', env: 'pad' },
      { tracks: ['Bass Guitar MAIN FART BASS'], tone: 'saw', env: 'pad' },
      { tracks: ['Synthesizer BASS SLINE'], tone: 'bass', env: 'pad', lv: 2.2 },
      { tracks: ['Smooth Synth MAIN CHORDS'], tone: 'tri', env: 'pad' },
      { tracks: ['Rhodes MAIN CHORDS'], tone: 'soft', env: 'pluck', decay: 1.2, lv: 0.8 },
      { tracks: ['Synthesizer VOCAL WAW SAW'], tone: 'saw', env: 'pad', lv: 0.8 },
      { tracks: ['Synthesizer SOLO BIT'], tone: 'tri', env: 'pad', lv: 0.6 },
      { tracks: ['Steel Drums MAIN'], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.55 },
      { tracks: ['Scifi MAIN'], tone: 'soft', env: 'pad', lv: 0.6 },
      { tracks: ['909 Drum Kit HI', '909 Drum Kit OPEN'], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['909 Drum Kit SNS', 'Electric Drum Kit EXTRAS'], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Electric Drum Kit KICKS', 'Electric Drum Kit TOMS', '2023 Drum Kit TOMS'], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Synthesizer MAIN TRI HIG NOTES'], tone: 'tri', env: 'pad', lv: 0.55 },
      { tracks: ['Vibraphone MAIN SHORTS'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.6 },
      { tracks: ['Synthesizer SQUARE LICKS'], tone: 'square', env: 'pad', lv: 0.6 },
      { tracks: ['Xylophone MAIN'], tone: 'soft', env: 'pluck', decay: 0.25, lv: 0.5 },
    ],
    kit: 'messages-kit',
    title: 'Messages from the Stars', artist: 'The Rah Band · arr. Wezz', year: 1983, label: 'TMT Records',
  },
  // Das Model, codeword MODEL: the site's own render is its full mix (O); it starts on the scope voice like every song.
  // Eight minis in an even ring; the kick and the snare split one drum track.
  model: {
    url: 'model.mid', mp3: 'model.mp3',
    // The smooth synth carries the tune; it takes the main scope.
    main: { tracks: ['Smooth Synth (Classic)'], tone: 'soft', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Synth Bass (Classic)'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['8-Bit Triangle'], tone: 'tri', env: 'pad', lv: 0.8 },
      { tracks: ['Muted E-Guitar'], tone: 'warm', env: 'pluck', decay: 0.3 },
      { tracks: ['Koto'], tone: 'soft', env: 'pluck', decay: 0.6, lv: 0.6 },
      { tracks: ['Electric Drum Kit'], keys: [47], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Electric Drum Kit'], skip: [47], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Flute (Classic)'], tone: 'soft', env: 'pad', lv: 0.7 },
      { tracks: ['Trombone (Classic)'], tone: 'warm', env: 'pad', lv: 0.7 },
    ],
    kit: 'model-kit',
    title: 'Das Model', artist: 'Kraftwerk · arr. gurkin4', year: 1978, label: 'Kling Klang / EMI',
  },
  // An Online Sequencer export writes each note at kit note + 24 (off), volumes to 50 (velDiv).
  // Its notes sound an octave above their MIDI numbers, so the scope voice lifts them (octUp).
  // MONDAY: Blue Monday; doubled tracks share a mini; the 909 kit maps GM notes back to kit notes.
  monday: {
    url: 'monday.mid', kit: 'monday-kit', velDiv: 50, off: 24, octUp: 12, snap: true,
    title: 'Blue Monday', artist: 'New Order', year: 1983, label: 'Factory Records',
    // The electric piano plays the vocal line; it sings on the main scope.
    main: { tracks: ['Elec. Piano (Classic)'], tone: 'warm', env: 'pad' },
    pos: R12,
    parts: [
      // The sequenced bass rides the iconic beat: each note strikes and dies, so it stays on the beat.
      { tracks: ['Synth Bass (Classic)'], tone: 'bass', env: 'pluck', decay: 0.12, lv: 2 },
      // The riff is written as 27 ms notes; a short ring keeps its 16ths crisp.
      // It strikes at once while the kick's punch builds, so it sits 12 ms late to land with it.
      { tracks: ['Sitar', 'Church Organ (Classic)', 'Acoustic Gtr (Classic)'], tone: 'warm', env: 'pluck', decay: 0.1, lag: 0.012 },
      { tracks: ['Pop Synth (Classic)'], tone: 'soft', env: 'pad', lv: 0.8 },
      { tracks: ['8-Bit Sawtooth'], tone: 'saw', env: 'pad', lv: 0.5 },
      { tracks: ['Scifi'], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Smooth Synth (Classic)'], tone: 'tri', env: 'pad', lv: 0.8 },
      // The song is its drums: they sit well forward, the later beats most of all.
      { tracks: ['909 Drum Kit'], keys: [42, 46, 49, 59], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.8 },
      { tracks: ['909 Drum Kit'], keys: [37, 38, 39], drum: 'snare', env: 'hit', decay: 0.12, lv: 1.6 },
      { tracks: ['909 Drum Kit'], keys: [35, 36], drum: 'kick', env: 'hit', decay: 0.25, lv: 2.2 },
      { tracks: ['909 Drum Kit'], keys: [41, 43, 45, 47, 48, 50], drum: 'kick', env: 'hit', decay: 0.18, lv: 2 },
      { tracks: ['Muted E-Guitar', 'Bass Guitar (Classic)'], tone: 'bass', env: 'pad', lv: 1.2 },
      { tracks: ['8-Bit Sine'], tone: 'soft', env: 'pad', lv: 0.5 },
    ],
    full: {
      'Scifi': ['sample', 0.3, 7, 0], 'Sitar': ['sample', -0.2, 22, 0], 'Pop Synth (Classic)': ['sample', 0.2, 30, 0],
      'Church Organ (Classic)': ['sample', 0.1, 28, 0], 'Acoustic Gtr (Classic)': ['sample', -0.1, 1, 0], 'Bass Guitar (Classic)': ['sample', 0, 5, 0],
      '8-Bit Sine': ['sine8', 0.1], '8-Bit Sawtooth': ['saw8', 0.2],
      '909 Drum Kit': ['sample', 0, 42, 0, 24, { 35: 5, 36: 4, 38: 8, 41: 9, 43: 10, 45: 11, 47: 12, 48: 13, 50: 14, 37: 15, 39: 16, 42: 18, 46: 20, 49: 21, 59: 22 },
        { 35: 1.4, 45: 2, 38: 1.8, 42: 1.8 }],
    },
  },
  // AROUND: an Online Sequencer export.
  around: {
    url: 'around.mid', kit: 'around-kit', velDiv: 50, off: 24, octUp: 12,
    title: 'You Spin Me Round', artist: 'Dead or Alive', year: 1984, label: 'Epic Records',
    // The electric piano carries the tune; it takes the main scope.
    main: { tracks: ['Elec. Piano (Classic)'], tone: 'soft', env: 'pad' },
    pos: R10,
    parts: [
      { tracks: ['Smooth Synth (Classic)'], tone: 'tri', env: 'pad', lv: 0.8 },
      { tracks: ['Grand Piano (Classic)'], tone: 'soft', env: 'pluck', decay: 1 },
      { tracks: ['Synth Pluck (Classic)'], tone: 'warm', env: 'pluck', decay: 0.4, lv: 0.7 },
      { tracks: ['Harpsichord'], tone: 'warm', env: 'pluck', decay: 0.5, lv: 0.7 },
      { tracks: ['Slap Bass'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['Electric Drum Kit'], keys: [42, 44, 46, 49], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Electric Drum Kit'], keys: [38, 39, 40, 41], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Electric Drum Kit'], keys: [35, 36], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Ragtime Piano'], tone: 'soft', env: 'pluck', decay: 0.6, lv: 0.7 },
      { tracks: ['Trombone (Classic)'], tone: 'warm', env: 'pad', lv: 0.7 },
    ],
    full: { 'Electric Drum Kit': ['sample', 0, 31, 0, 24] },
  },
  // PLASTIC: an Online Sequencer export; doubled tracks share a mini; twelve minis, no corners.
  plastic: {
    url: 'plastic.mid', kit: 'plastic-kit', velDiv: 50, off: 24, octUp: 12, snap: true,
    // Doubled tracks are dropped, so each part plays once.
    drop: ['Muted E-Guitar', 'Violin (Classic)', '8-Bit Triangle'],
    title: 'Plastic Love', artist: 'Mariya Takeuchi', year: 1984, label: 'Moon Records',
    // The 8-bit square carries the tune; it takes the main scope and sings one note at a time.
    main: { tracks: ['8-Bit Square'], tone: 'warm', env: 'pad' },
    pos: R14,
    parts: [
      { tracks: ['Electric Guitar'], tone: 'warm', env: 'pluck', decay: 0.4 },
      { tracks: ['Koto', 'Dist. Guitar (Classic)'], tone: 'warm', env: 'pluck', decay: 0.4 },
      { tracks: ['Grand Piano'], tone: 'soft', env: 'pluck', decay: 1 },
      { tracks: ['Elec. Piano (Classic)'], tone: 'soft', env: 'pluck', decay: 1 },
      { tracks: ['Synth Pluck (Classic)'], tone: 'warm', env: 'pluck', decay: 0.5, lv: 0.7 },
      { tracks: ['8-Bit Sine', '8-Bit Sawtooth'], tone: 'saw', env: 'pad', lv: 0.5 },
      { tracks: ['Trombone (Classic)'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Violin'], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Electric Drum Kit'], keys: [42, 44, 46, 49, 51, 56, 57, 76], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Electric Drum Kit'], keys: [38, 40], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['2023 Drum Kit', 'Electric Drum Kit'], keys: [27, 36], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Electric Drum Kit', 'Electric Drum Kit 2'], keys: [41, 43, 45, 47, 48, 50], drum: 'kick', env: 'hit', decay: 0.18 },
      { tracks: ['Pizzicato', 'Cello'], tone: 'warm', env: 'pluck', decay: 0.5, lv: 0.7 },
      { tracks: ['Bass'], tone: 'bass', env: 'pad', lv: 1.6 },
    ],
    full: {
      'Elec. Piano (Classic)': ['sample', -0.15, 0, 0], 'Grand Piano': ['sample', 0.15, 41, 0], 'Violin (Classic)': ['sample', 0, 11, 0],
      'Synth Pluck (Classic)': ['sample', 0.1, 6, 0], 'Electric Guitar': ['sample', -0.25, 4, 0], 'Muted E-Guitar': ['sample', 0.25, 35, 0],
      'Trombone (Classic)': ['sample', 0.1, 10, 0], 'Koto': ['sample', 0.3, 33, 0], 'Pizzicato': ['sample', -0.3, 20, 0],
      'Dist. Guitar (Classic)': ['sample', -0.2, 38, 0], 'Cello': ['sample', -0.1, 45, 0], 'Violin': ['sample', 0.1, 46, 0], 'Bass': ['sample', 0, 48, 0],
      '8-Bit Triangle': ['tri', 0], '8-Bit Square': ['square', -0.2], '8-Bit Sine': ['sine8', 0.1], '8-Bit Sawtooth': ['saws', 0.2],
      'Electric Drum Kit': ['sample', 0.1, 31, 0, 24], 'Electric Drum Kit 2': ['sample', -0.1, 31, 0, 24], '2023 Drum Kit': ['sample', 0, 53, 0, 24],
    },
  },
  // WHIRLING: a partial arrangement; the song ends with its last note.
  whirling: {
    url: 'whirling.mid', kit: 'whirling-kit',
    title: 'Whirling-In-Rags 8 AM', artist: 'British Sea Power · arr. fallh0und', year: 2019, label: 'ZA/UM',
    main: { tracks: ['Jazz Guitar'], tone: 'warm', env: 'pad' },
    pos: R12,
    parts: [
      { tracks: ['Distortion Guitar'], tone: 'saw', env: 'pad', lv: 0.7 },
      { tracks: ['Acoustic Guitar'], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Grand Piano'], tone: 'soft', env: 'pluck', decay: 1 },
      { tracks: ['Rhodes'], tone: 'soft', env: 'pluck', decay: 1.2, lv: 0.8 },
      { tracks: ['Violin'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Cello'], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Electric Drum Kit'], keys: [54], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Electric Drum Kit'], keys: [50], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Electric Drum Kit'], keys: [48], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Trombone'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Lucent Choir'], tone: 'soft', env: 'pad', lv: 0.7 },
      { tracks: ['Bass', 'Muted E-Guitar'], tone: 'bass', env: 'pad', lv: 1.6 },
    ],
    full: {
      'Bass': ['sample', 0, 48, 0], 'Jazz Guitar': ['sample', 0, 32, 0], 'Acoustic Guitar': ['sample', -0.2, 58, 0],
      'Grand Piano': ['sample', 0.15, 41, 0], 'Distortion Guitar': ['sample', 0.2, 44, 0], 'Violin': ['sample', -0.1, 46, 0],
      'Rhodes': ['sample', -0.3, 62, 0], 'Cello': ['sample', -0.2, 45, 0], 'Trombone': ['sample', 0.1, 51, 0], 'Lucent Choir': ['sample', 0, 59, 0],
    },
  },
  // DOTA: the full arrangement; the doubled guitars share the main scope, four minis.
  dota: {
    url: 'dota.mid', kit: 'dota-kit',
    title: 'DotA', artist: 'Basshunter · arr. Blubbpaule', year: 2006, label: 'Warner Music Sweden',
    // The voice track sings on the main scope; the pluck and the sawtooth split by register.
    main: { tracks: ['Voice'], tone: 'warm', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Synth Pluck (Classic)'], range: [77, 127], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.7 },
      { tracks: ['Synth Pluck (Classic)'], range: [74, 76], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.7 },
      { tracks: ['Synth Pluck (Classic)'], range: [0, 73], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.7 },
      { tracks: ['EDM Kit (E)'], keys: [56], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['EDM Kit (E)'], keys: [40], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['EDM Kit (E)'], keys: [43, 47, 53], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Sawtooth Beat'], range: [0, 51], tone: 'bass', env: 'pad', lv: 1.4 },
      { tracks: ['Sawtooth Beat'], range: [52, 127], tone: 'saw', env: 'pad', lv: 0.5 },
    ],
    full: { 'EDM Kit (E)': ['sample', 0, 60, 0], 'Synth Pluck (Classic)': ['sample', 0.15, 6, 0], 'Sawtooth Beat': ['saws', -0.1], 'Voice': ['square', 0] },
  },
  // SOVIET: one piano track; the main scope sings its top line, eight minis split the rest by register.
  soviet: {
    url: 'soviet.mid', kit: 'soviet-kit',
    title: 'Soviet March', artist: 'James Hannigan · Red Alert 3', year: 2008, label: 'Electronic Arts',
    main: { tracks: ['Elec. Piano (Classic)'], tone: 'soft', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Elec. Piano (Classic)'], range: [88, 127], tone: 'soft', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [80, 87], tone: 'soft', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [75, 79], tone: 'soft', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [70, 74], tone: 'soft', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [65, 69], tone: 'warm', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [60, 64], tone: 'warm', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [54, 59], tone: 'warm', env: 'pad', lv: 1.2 },
      { tracks: ['Elec. Piano (Classic)'], range: [0, 53], tone: 'bass', env: 'pad', lv: 1.6 },
    ],
  },
  // KINO: the lead guitar's top line on the main scope; guitars and bass split by register into twelve minis.
  kino: {
    url: 'kino.mid', kit: 'kino-kit',
    title: 'Группа крови (Blood Type)', artist: 'Кино (Kino) · arr. 166femm', year: 1988, label: 'Self-released (magnitizdat)',
    // The lead guitar plays four-note chords: the main voice sings all four.
    main: { tracks: ['Distortion Guitar'], tone: 'saw', env: 'pad', poly: 4 },
    pos: R12,
    parts: [
      // The acoustic strums up to seven notes: five register minis hold them all.
      { tracks: ['Acoustic Guitar'], range: [79, 127], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Acoustic Guitar'], range: [74, 78], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Acoustic Guitar'], range: [69, 73], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Acoustic Guitar'], range: [64, 68], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Acoustic Guitar'], range: [0, 63], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Smooth Synth'], tone: 'tri', env: 'pad', lv: 0.8 },
      { tracks: ['2013 Drum Kit'], keys: [50, 52], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['2023 Drum Kit'], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['2013 Drum Kit'], keys: [43], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['2013 Drum Kit'], keys: [56, 57, 60], drum: 'hat', env: 'hit', decay: 0.3, lv: 0.4 },
      { tracks: ['Bass Guitar'], range: [46, 127], tone: 'bass', env: 'pad', lv: 1.4 },
      { tracks: ['Bass Guitar'], range: [0, 45], tone: 'bass', env: 'pad', lv: 1.6 },
    ],
    full: {
      'Acoustic Guitar': ['sample', -0.2, 58, 0], 'Distortion Guitar': ['sample', 0.15, 44, 0], 'Bass Guitar': ['sample', 0, 54, 0],
      'Smooth Synth': ['sample', 0.2, 52, 0], '2013 Drum Kit': ['sample', 0, 40, 0], '2023 Drum Kit': ['sample', 0, 53, 0],
    },
  },
  // TOCCATA: an organ piece for orchestra; the top line on the main scope, the full ring split by register.
  toccata: {
    url: 'toccata.mid', kit: 'toccata-kit',
    title: 'Toccata and Fugue in D minor, BWV 565', artist: 'J. S. Bach · arr. Drake', year: 'c. 1704', label: 'public domain',
    main: { tracks: ['Violin', 'Strings'], tone: 'warm', env: 'pad' },
    // The violin doubles the strings note for note, so the strings take eleven registers.
    parts: [
      { tracks: ['Strings'], range: [90, 127], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [84, 89], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [79, 83], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [75, 78], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [71, 74], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [67, 70], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [63, 66], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [59, 62], tone: 'warm', env: 'pad', lv: 1 },
      { tracks: ['Strings'], range: [55, 58], tone: 'warm', env: 'pad', lv: 1 },
      { tracks: ['Strings'], range: [50, 54], tone: 'warm', env: 'pad', lv: 1 },
      { tracks: ['Strings'], range: [0, 49], tone: 'bass', env: 'pad', lv: 1.3 },
      { tracks: ['Brass'], range: [70, 127], tone: 'saw', env: 'pad', lv: 0.6 },
      { tracks: ['Brass'], range: [0, 69], tone: 'saw', env: 'pad', lv: 0.7 },
      { tracks: ['Violin (Classic)'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Vibraphone'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.6 },
      { tracks: ['Concert Harp'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.7 },
    ],
    full: {
      'Strings': ['sample', 0, 47, 0], 'Violin': ['sample', -0.2, 46, 0], 'Brass': ['sample', 0.2, 61, 0],
      'Violin (Classic)': ['sample', -0.3, 11, 0], 'Vibraphone': ['sample', 0.3, 34, 0], 'Concert Harp': ['sample', 0.25, 18, 0],
    },
  },
  // CHOPIN: one piano; the right hand's top line on the main scope, eight minis by register.
  // Its aside, a small note, runs up the left edge.
  chopin: {
    url: 'chopin.mid', kit: 'chopin-kit', aside: '<3 BYY',
    title: 'Minute Waltz, Op. 64 No. 1', artist: 'Frédéric Chopin · arr. BrayKen2010', year: 1847, label: 'public domain',
    main: { tracks: ['Grand Piano'], tone: 'soft', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Grand Piano'], range: [92, 127], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [87, 91], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [82, 86], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [78, 81], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [74, 77], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [69, 73], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [62, 68], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [0, 61], tone: 'bass', env: 'pluck', decay: 1, lv: 1.3 },
    ],
    full: { 'Grand Piano': ['sample', 0, 41, 0] },
  },
  // INVISIBLE: the e-piano's top line on the main scope; the drums take the bottom.
  // At 5 s an ASCII portrait pixelates in over the scopes, holds 9 s and fades.
  invisible: {
    url: 'invisible.mid', kit: 'invisible-kit',
    title: 'Invisible', artist: 'Duran Duran · arr. horsecel', year: 2021, label: 'Tape Modern · BMG',
    art: { rows: SNAKE, at: 5, hold: 9 },
    main: { tracks: ['Electric Piano'], tone: 'soft', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Electric Piano'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.8 },
      { tracks: ['Synthesizer'], tone: 'saw', env: 'pad', lv: 0.6 },
      { tracks: ['8-Bit Square'], tone: 'square', env: 'pad', lv: 0.5 },
      { tracks: ['Pop Synth'], tone: 'soft', env: 'pad', lv: 0.6 },
      { tracks: ['2023 Drum Kit'], keys: [39], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['2023 Drum Kit'], keys: [45], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['2023 Drum Kit'], keys: [55, 60], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Slap Bass'], tone: 'bass', env: 'pad', lv: 1.6 },
    ],
    full: { 'Electric Piano': ['sample', 0, 43, 0], '2023 Drum Kit': ['sample', 0, 53, 0], 'Slap Bass': ['sample', 0, 29, 0],
      'Pop Synth': ['sample', 0.15, 57, 0], 'Synthesizer': ['saws', -0.2], '8-Bit Square': ['square', 0.2] },
  },
  // YAKUZA: the brass sings the vocal line on the main scope; strings and piano split by register.
  // At 5 s an ASCII portrait pixelates in over the scopes, holds 9 s and fades.
  yakuza: {
    url: 'yakuza.mid', kit: 'yakuza-kit',
    title: 'ばかみたい (Baka Mitai)', artist: 'Takaya Kuroda · arr. RiceLover423', year: 2015, label: 'Sega · Yakuza 0',
    art: { rows: KIRYU, at: 5, hold: 9 },
    main: { tracks: ['Brass'], tone: 'warm', env: 'pad' },
    pos: R12,
    parts: [
      { tracks: ['Strings'], range: [84, 127], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Grand Piano'], range: [80, 127], tone: 'soft', env: 'pluck', decay: 1, lv: 0.7 },
      { tracks: ['Strings'], range: [0, 83], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Jazz Guitar'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.7 },
      { tracks: ['Acoustic Guitar'], tone: 'soft', env: 'pluck', decay: 0.6, lv: 0.7 },
      { tracks: ['Trombone'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Electric Drum Kit'], keys: [54, 56, 57, 58, 61], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Electric Drum Kit'], keys: [47, 48], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Electric Drum Kit'], keys: [49, 50, 52], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Bass Guitar'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['Grand Piano'], range: [0, 79], tone: 'soft', env: 'pluck', decay: 1, lv: 0.7 },
      { tracks: ['8-Bit Triangle'], tone: 'tri', env: 'pad', lv: 0.6 },
    ],
    full: { 'Electric Drum Kit': ['sample', 0, 31, 0], 'Strings': ['sample', 0, 47, 0], 'Grand Piano': ['sample', 0.15, 41, 0], 'Brass': ['sample', 0.1, 61, 0],
      'Bass Guitar': ['sample', 0, 54, 0], 'Jazz Guitar': ['sample', -0.2, 32, 0], 'Acoustic Guitar': ['sample', 0.2, 58, 0], 'Trombone': ['sample', -0.1, 51, 0],
      '8-Bit Triangle': ['tri', 0] },
  },
  // DENTAKU: the synth melody and the trombone vocal take turns; both sing on the main scope.
  dentaku: {
    url: 'dentaku.mid', kit: 'dentaku-kit',
    title: '電卓 (Dentaku)', artist: 'Kraftwerk · arr. anonymous', year: 1981, label: 'Kling Klang · EMI',
    main: { tracks: ['Synthesizer', 'Trombone (Classic)'], tone: 'warm', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Synth Pluck (Classic)'], range: [73, 127], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.7 },
      { tracks: ['Synthesizer', 'Smooth Synth'], tone: 'saw', env: 'pad', lv: 0.5 },
      { tracks: ['8-Bit Sawtooth'], tone: 'saw', env: 'pad', lv: 0.5 },
      { tracks: ['Drum Kit'], keys: [44, 47, 48], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Drum Kit'], keys: [52], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['Drum Kit'], keys: [40, 54], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Synth Bass'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['Synth Pluck (Classic)'], range: [0, 72], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.7 },
    ],
    full: { 'Drum Kit': ['sample', 0, 2, 0], 'Synth Pluck (Classic)': ['sample', -0.15, 6, 0], 'Trombone (Classic)': ['sample', 0.1, 10, 0],
      'Synth Bass': ['sample', 0, 56, 0], 'Smooth Synth': ['sample', 0.2, 52, 0],
      'Synthesizer': ['saws', -0.2], '8-Bit Sawtooth': ['saws', 0.2] },
  },
  // TOUR: the synth pluck's tune on the main scope; the breathing is left out of the file.
  // The arrangement is 100 beats; it plays twice.
  tour: {
    url: 'tour.mid', kit: 'tour-kit', loop: [100 * 60 / 130, 2],
    title: 'Tour de France', artist: 'Kraftwerk · arr. Arustyteakettle', year: 1983, label: 'Kling Klang · EMI',
    main: { tracks: ['Synth Pluck (Classic)'], tone: 'warm', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Scifi'], tone: 'soft', env: 'pad', lv: 0.6 },
      { tracks: ['Smooth Synth (Classic)'], range: [60, 127], tone: 'tri', env: 'pad', lv: 0.7 },
      { tracks: ['Smooth Synth (Classic)'], range: [0, 59], tone: 'tri', env: 'pad', lv: 0.7 },
      { tracks: ['Drum Kit'], keys: [40, 50, 51], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Drum Kit'], keys: [44, 48], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['Drum Kit'], keys: [39, 42], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Bass Guitar (Classic)'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['8-Bit Triangle', 'Grand Piano (Classic)'], tone: 'tri', env: 'pad', lv: 0.6 },
    ],
    full: { 'Drum Kit': ['sample', 0, 2, 0], 'Smooth Synth (Classic)': ['sample', 0.1, 3, 0], 'Scifi': ['sample', -0.2, 7, 0],
      'Synth Pluck (Classic)': ['sample', 0.2, 6, 0], 'Bass Guitar (Classic)': ['sample', 0, 5, 0], 'Grand Piano (Classic)': ['sample', 0, 8, 0],
      '8-Bit Triangle': ['tri', 0] },
  },
  // TASCHENRECHNER: the 8-bit square's tune on the main scope; bass and sawtooth on top, the drums below.
  taschenrechner: {
    url: 'taschenrechner.mid', kit: 'taschenrechner-kit',
    title: 'Taschenrechner', artist: 'Kraftwerk · arr. anonymous', year: 1981, label: 'Kling Klang · EMI',
    main: { tracks: ['8-Bit Square'], tone: 'warm', env: 'pad' },
    pos: [[-2, 4], [2, 4], [-3, -4], [0, -4], [3, -4]],
    parts: [
      { tracks: ['8-Bit Sawtooth'], tone: 'saw', env: 'pad', lv: 0.5 },
      { tracks: ['Synth Bass'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['8-Bit Drum Kit'], keys: [45], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['8-Bit Drum Kit'], keys: [43], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['8-Bit Drum Kit'], keys: [44], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
    ],
    full: { '8-Bit Drum Kit': ['sample', 0, 39, 0], 'Synth Bass': ['sample', 0, 56, 0], '8-Bit Square': ['square', -0.2], '8-Bit Sawtooth': ['saws', 0.2] },
  },
  // AUTOBAHN: the lead lines take turns on the main scope; the cello carries the doubled strings, by register.
  // The pizzicato and the classic cello double the cello note for note; they play in the full mix only.
  autobahn: {
    url: 'autobahn.mid', kit: 'autobahn-kit',
    title: 'Autobahn', artist: 'Kraftwerk · arr. richz', year: 1974, label: 'Philips · Kling Klang',
    main: { tracks: ['Violin (Classic)', 'Flute (Classic)', 'Electric Guitar', 'Sitar', 'Trombone (Classic)'], tone: 'warm', env: 'pad' },
    pos: R14,
    parts: [
      { tracks: ['Cello'], range: [84, 127], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [77, 83], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [72, 76], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [67, 71], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [62, 66], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [55, 61], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [0, 54], tone: 'bass', env: 'pad', lv: 1.2 },
      { tracks: ['Bass Guitar (Classic)', 'Slap Bass', '8-Bit Triangle'], tone: 'bass', env: 'pad', lv: 1.4 },
      { tracks: ['808 Drum Kit'], keys: [47, 48, 50, 51], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['808 Drum Kit'], keys: [39, 40, 41], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['808 Drum Kit'], keys: [42, 43, 44, 45], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Koto', 'Concert Harp'], tone: 'soft', env: 'pluck', decay: 0.5, lv: 0.7 },
      { tracks: ['Music Box'], tone: 'soft', env: 'pluck', decay: 0.6, lv: 0.6 },
      { tracks: ['Violin (Classic)', 'Flute (Classic)', 'Electric Guitar', 'Sitar', 'Trombone (Classic)'], tone: 'warm', env: 'pad', lv: 0.6 },
    ],
    full: { '808 Drum Kit': ['sample', 0, 36, 0], 'Pizzicato': ['sample', -0.3, 20, 0], 'Cello': ['sample', 0.1, 45, 0], 'Cello (Classic)': ['sample', -0.1, 12, 0],
      'Music Box': ['sample', 0.25, 26, 0], 'Violin (Classic)': ['sample', 0.15, 11, 0], 'Bass Guitar (Classic)': ['sample', 0, 5, 0], 'Slap Bass': ['sample', 0, 29, 0],
      'Koto': ['sample', -0.25, 33, 0], 'Sitar': ['sample', 0.2, 22, 0], 'Trombone (Classic)': ['sample', -0.15, 10, 0], 'Flute (Classic)': ['sample', 0.1, 23, 0],
      'Electric Guitar': ['sample', -0.2, 4, 0], 'Concert Harp': ['sample', 0, 18, 0], '8-Bit Triangle': ['tri', 0] },
  },
  // ANNA: one electric piano; its tune sings on the main scope, its bass on two minis below.
  // The arrangement is 24 beats; it plays twice.
  anna: {
    url: 'anna.mid', kit: 'anna-kit', loop: [24 * 60 / 110, 2],
    title: 'Boten Anna', artist: 'Basshunter · arr. anonymous', year: 2006, label: 'Warner Music Sweden',
    main: { tracks: ['Elec. Piano (Classic)'], range: [63, 127], tone: 'warm', env: 'pad' },
    pos: [[-3, -4], [3, -4]],
    parts: [
      { tracks: ['Elec. Piano (Classic)'], range: [0, 47], tone: 'bass', env: 'pluck', decay: 0.4, lv: 1.4 },
      { tracks: ['Elec. Piano (Classic)'], range: [48, 62], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.9 },
    ],
    full: { 'Elec. Piano (Classic)': ['sample', 0, 0, 0] },
  },
  // BEAT: doubled tracks share a mini; the drums take the bottom three.
  beat: {
    url: 'beat.mid', kit: 'beat-kit',
    title: 'Smalltown Boy', artist: 'Bronski Beat · arr. Wezz', year: 1984, label: 'London Records',
    main: { tracks: ['Synth Pluck VOCAL'], tone: 'warm', env: 'pad' },
    pos: R12,
    parts: [
      { tracks: ['Bass Guitar MAIN', 'Synth Bass MAIN', 'Pop Synth BASS'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['Smooth Synth MAIN', 'Clean Guitar M'], tone: 'tri', env: 'pad', lv: 0.8 },
      { tracks: ['Pop Synth M'], tone: 'saw', env: 'pad', lv: 0.7 },
      { tracks: ['Scifi MAIN'], tone: 'soft', env: 'pad', lv: 0.6 },
      { tracks: ['Xylophone MAIN'], tone: 'soft', env: 'pluck', decay: 0.25, lv: 0.5 },
      { tracks: ['Violin L'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Electric Drum Kit H', '909 Drum Kit H'], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['909 Drum Kit SNARE', '2013 Drum Kit SNARE', 'Electric Drum Kit SNARE'], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      // The kick clicks at 320 Hz and drops to a 48 Hz thud within 12 ms, so it lands on the beat.
      { tracks: ['Electric Drum Kit KICK', '909 Drum Kit KICK'], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['Electric Drum Kit TOM'], drum: 'kick', env: 'hit', decay: 0.18 },
      { tracks: ['Electric Drum Kit TAM'], drum: 'hat', env: 'hit', decay: 0.08, lv: 0.35 },
      { tracks: ['Flute VOCAL', '8-Bit Sine VOCAL'], tone: 'soft', env: 'pad', lv: 0.6 },
    ],
  },
};
// FUGUE: the Toccata song from the fugue's first entry, at 153.75 s.
SONGS.fugue = { ...SONGS.toccata, from: 153.6, title: 'Fugue in D minor, BWV 565' };
// CIAO: one piano; the top line on the main scope, eight minis by register.
// Every note has velocity 31, so velDiv lifts it to the other songs' level.
SONGS.ciao = {
  url: 'ciao.mid', kit: 'ciao-kit', velDiv: 40, off: 24, octUp: 12,
  title: 'Bella ciao', artist: 'Manu Pilas · arr. PianoMasterBRO', year: 2018, label: 'trad. Italian folk song',
  main: { tracks: ['Grand Piano (Classic)'], tone: 'soft', env: 'pad' },
  pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
  parts: [
    { tracks: ['Grand Piano (Classic)'], range: [84, 127], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
    { tracks: ['Grand Piano (Classic)'], range: [77, 83], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
    { tracks: ['Grand Piano (Classic)'], range: [72, 76], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
    { tracks: ['Grand Piano (Classic)'], range: [67, 71], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
    { tracks: ['Grand Piano (Classic)'], range: [60, 66], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
    { tracks: ['Grand Piano (Classic)'], range: [52, 59], tone: 'warm', env: 'pluck', decay: 1 },
    { tracks: ['Grand Piano (Classic)'], range: [45, 51], tone: 'warm', env: 'pad', lv: 1.2 },
    { tracks: ['Grand Piano (Classic)'], range: [0, 44], tone: 'bass', env: 'pad', lv: 1.6 },
  ],
  full: { 'Grand Piano (Classic)': ['sample', 0, 8, 0] },
};
// ZOMBIES: the pianos carry the tune on the main scope; twelve minis hold the band.
// The two basses double each other, so one part holds both, split by register.
SONGS.zombies = {
  url: 'zombies.mid', kit: 'zombies-kit', off: 24, octUp: 12,
  title: 'Graze the Roof', artist: 'Laura Shigihara · arr. Woods', year: 2009, label: 'PopCap Games',
  main: { tracks: ['Grand Piano (Classic)', 'Elec. Piano (Classic)'], tone: 'soft', env: 'pad' },
  pos: R12,
  parts: [
    { tracks: ['Flute (Classic)'], tone: 'warm', env: 'pad', lv: 0.8 },
    { tracks: ['8-Bit Sine'], range: [60, 127], tone: 'tri', env: 'pad', lv: 0.6 },
    { tracks: ['8-Bit Sine'], range: [0, 59], tone: 'tri', env: 'pad', lv: 0.7 },
    { tracks: ['Muted E-Guitar'], range: [63, 127], tone: 'warm', env: 'pluck', decay: 0.4 },
    { tracks: ['Muted E-Guitar'], range: [0, 62], tone: 'warm', env: 'pluck', decay: 0.4 },
    { tracks: ['8-Bit Square'], tone: 'saw', env: 'pad', lv: 0.5 },
    { tracks: ['Vibraphone', 'Music Box', 'Grand Piano'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.7 },
    { tracks: ['Electric Drum Kit'], keys: [42, 44, 46], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
    { tracks: ['Electric Drum Kit'], keys: [30, 39], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
    { tracks: ['Electric Drum Kit'], keys: [35, 36], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
    { tracks: ['Bass Guitar (Classic)', 'Slap Bass'], range: [41, 127], tone: 'bass', env: 'pad', lv: 1.4 },
    { tracks: ['Bass Guitar (Classic)', 'Slap Bass'], range: [0, 40], tone: 'bass', env: 'pad', lv: 1.6 },
  ],
  full: {
    'Grand Piano (Classic)': ['sample', 0, 8, 0], 'Elec. Piano (Classic)': ['sample', -0.15, 0, 0], 'Flute (Classic)': ['sample', -0.1, 23, 0],
    'Muted E-Guitar': ['sample', 0.25, 35, 0], 'Vibraphone': ['sample', 0.3, 34, 0], 'Music Box': ['sample', 0.3, 26, 0], 'Grand Piano': ['sample', 0.15, 41, 0],
    'Electric Drum Kit': ['sample', 0, 31, 0], 'Bass Guitar (Classic)': ['sample', 0, 5, 0], 'Slap Bass': ['sample', 0, 29, 0],
    '8-Bit Sine': ['sine8', 0.1], '8-Bit Square': ['square', -0.2],
  },
};
// Chunks of CH seconds; control steps every millisecond.
// The main voice starts at MAIN_START on its bar, -5 dB, in every song.
// The main figure fills MAIN_SCALE divisions, inside the ring of minis.
const MAIN_START = 10 ** (-5 / 20);
const CH = 3, CR = 1000, MAIN_SCALE = 2.6, MAIN_MIX = 0.55, PART_MIX = 0.15;
// Sixteen slots ring the face edge, two divisions apart, clockwise from top left.
const MINI_POS: Vec2[] = [[-4, 4], [-2, 4], [0, 4], [2, 4], [4, 4], [4, 2], [4, 0], [4, -2], [4, -4], [2, -4], [0, -4], [-2, -4], [-4, -4], [-4, -2], [-4, 0], [-4, 2]], MINI_R = 0.85;
// The mini traces stop at the inner edge of the volume ring, about 0.085 divisions inside the bezel.
const MINI_MASK = MINI_R * 1.1 - 0.085;
// The bezels fade in over 0.8 s when the song starts and out over 0.5 s.
const bezel = { on: false, t: -1e9, n: 0, pos: MINI_POS };
// The bezels, readouts and minis fade out while a song's art shows.
const bezelAlpha = (t: number) => (reduced() ? +bezel.on : bezel.on ? clamp((t - bezel.t) / 0.8) : 1 - clamp((t - bezel.t) / 0.5)) * (1 - artDim(t));
const bezelMoving = (t: number) => !reduced() && t - bezel.t < (bezel.on ? 0.8 : 0.5);
// Minis keep every MS-th sample for the beam.
const MS = 2;
// A sine table with linear steps is cheaper than Math.sin per sample.
const SIN = Float32Array.from({ length: 4097 }, (_, i) => Math.sin(TAU * i / 4096));
const sine = (ph: number) => { const x = ph * 4096, i = x | 0; return SIN[i] + (SIN[i + 1] - SIN[i]) * (x - i); };
const HZ = Array.from({ length: 128 }, (_, k) => 440 * 2 ** ((k - 69) / 12));
let tape: Tape | null = null, typed = '';
// The codewords are the song keys.
const WORDS = Object.keys(SONGS);
const songCache: Record<string, LoadedSong> = {};
// A small reader for a type 0 or 1 MIDI file: notes in seconds, by track name.
function readMidi(buf: ArrayBuffer) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  const ntrk = dv.getUint16(10), div = dv.getUint16(12), tempo: [number, number][] = [], raw: { name: string; notes: NoteTuple[] }[] = [];
  let p = 14;
  for (let n = 0; n < ntrk; n++) {
    let q = p + 8, tick = 0, run = 0, name = '';
    const end = q + dv.getUint32(p + 4), on = new Map<number, [number, number]>(), notes: NoteTuple[] = [];
    p = end;
    const vlq = () => { let v = 0, b; do { b = u8[q++]; v = v * 128 + (b & 127); } while (b & 128); return v; };
    const close = (key: number, at: number) => { const o = on.get(key); if (o) { on.delete(key); notes.push([o[0], at - o[0], key % 128, o[1]]); } };
    while (q < end) {
      tick += vlq();
      const b = u8[q];
      if (b === 0xff) {
        const ty = u8[q + 1]; q += 2;
        const l = vlq();
        if (ty === 3) name = String.fromCharCode(...u8.subarray(q, q + l)).trim();
        if (ty === 0x51) tempo.push([tick, (u8[q] << 16) | (u8[q + 1] << 8) | u8[q + 2]]);
        q += l; continue;
      }
      if (b === 0xf0 || b === 0xf7) { q++; q += vlq(); continue; }
      if (b & 128) { run = b; q++; }
      const st = run & 0xf0, key = (run & 15) * 128 + u8[q], vel = u8[q + 1];
      q += st === 0xc0 || st === 0xd0 ? 1 : 2;
      if (st === 0x90 && vel) { close(key, tick); on.set(key, [tick, vel]); }
      else if (st === 0x80 || st === 0x90) close(key, tick);
    }
    raw.push({ name, notes });
  }
  tempo.sort((a, b) => a[0] - b[0]);
  if (!tempo.length || tempo[0][0]) tempo.unshift([0, 500000]);
  const sec = (tk: number) => {
    let s = 0, i = 0;
    for (; i + 1 < tempo.length && tempo[i + 1][0] <= tk; i++) s += (tempo[i + 1][0] - tempo[i][0]) * tempo[i][1];
    return (s + (tk - tempo[i][0]) * tempo[i][1]) / div / 1e6;
  };
  const tracks = new Map<string, NoteTuple[]>();
  let dur = 0;
  for (const tr of raw) {
    const list = tracks.get(tr.name) || [];
    for (const [t0, d, k, v] of tr.notes) { const t = sec(t0), e = sec(t0 + d); list.push([t, e, k, v / 127]); dur = Math.max(dur, e); }
    tracks.set(tr.name, list);
  }
  return { tracks, dur: dur + 1, beat: tempo[0][1] / 1e6 };
}
const SNAP = 0.15;
// Each part keeps its notes in milliseconds, sorted by start.
// A part may keep only some keys, skip some, or keep a pitch range, to split one track.
const msNotes = (tracks: Map<string, NoteTuple[]>, names: string[], p?: PartSpec): NoteTuple[] => names.flatMap(nm => tracks.get(nm) || [])
  .filter(([, , k]) => (!p?.keys || p.keys.includes(k)) && (!p?.skip || !p.skip.includes(k)) && (!p?.range || (k >= p.range[0] && k <= p.range[1])))
  .map(([t, e, k, v]): NoteTuple => [Math.round(t * CR), Math.max(Math.round(t * CR) + 1, Math.round(e * CR)), k, v]).sort((a, b) => a[0] - b[0] || a[2] - b[2])
  // Layered tracks repeat a note; one copy plays, so copies do not comb or flam.
  .filter((x, i, a) => !i || a[i - 1][0] !== x[0] || a[i - 1][2] !== x[2]);
async function loadSong(id: string): Promise<LoadedSong> {
  if (songCache[id]) return songCache[id];
  const S = SONGS[id], res = await fetch(S.url);
  if (!res.ok) throw new Error(`no ${S.url}`);
  const midi = readMidi(await res.arrayBuffer()), { tracks, beat } = midi;
  // A song with from starts there: earlier notes drop, the rest move back.
  if (S.from) {
    for (const [nm, list] of tracks) tracks.set(nm, list.filter(x => x[0] >= S.from!).map(([a, b, k, v]): NoteTuple => [a - S.from!, b - S.from!, k, v]));
    midi.dur -= S.from;
  }
  // A looped song repeats its notes every loop[0] seconds, loop[1] times in all.
  if (S.loop) {
    const [L, times] = S.loop;
    for (const list of tracks.values()) {
      const one = list.slice();
      for (let r = 1; r < times; r++) for (const [a, b, k, v] of one) list.push([a + L * r, b + L * r, k, v]);
    }
    midi.dur = L * times + 1;
  }
  const dur = midi.dur, n = Math.ceil(dur * CR);
  // A snapped song pulls each note within SNAP of a 16th onto the grid, so spread chords land on the beat.
  if (S.snap) {
    const g = beat / 4;
    for (const list of tracks.values()) for (const x of list) {
      const q = Math.round(x[0] / g) * g, dt = q - x[0];
      if (Math.abs(dt) <= SNAP * g) { x[0] = q; x[1] += dt; }
    }
  }
  // Volumes scale to the 0..76 range the other songs use.
  for (const name of S.drop || []) tracks.delete(name);
  const vk = 76 / (S.velDiv || 76);
  if (vk !== 1) for (const list of tracks.values()) for (const x of list) x[3] = Math.min(1, x[3] * vk);
  const lift = (p: PartSpec, list: NoteTuple[]): NoteTuple[] => (S.octUp && !p.drum ? list.map(([a, b, k, v]): NoteTuple => [a, b, Math.min(127, k + S.octUp!), v]) : list);
  // Across the scope voice a note plays once: the main voice first, then the parts in ring order.
  // A part whose notes another part already plays drops them, so layered tracks never comb.
  const seen = new Set<string>(), once = (p: PartSpec, list: NoteTuple[]) => (p.drum ? list : list.filter(([a, , k]) => { const id = `${a}:${k}`; if (seen.has(id)) return false; seen.add(id); return true; }));
  // The main voice sings its top note only: just those notes count as taken, so the rest of a chord reaches the minis.
  // The main voice takes the same note filters as a part: keys, skip and range.
  const mainAll = lift(S.main, msNotes(tracks, S.main.tracks, S.main));
  // One sweep in start order: a note stays if fewer than POLY sounding notes sit above it when it starts.
  // Notes that start together are taken highest first, so a chord's lower notes never count as the top.
  const poly = S.main.poly || 1, mainNotes: NoteTuple[] = [];
  let act: NoteTuple[] = [];
  for (const x of [...mainAll].sort((a, b) => a[0] - b[0] || b[2] - a[2])) {
    act = act.filter(y => y[1] > x[0]);
    if (act.filter(y => y[2] > x[2]).length < poly) mainNotes.push(x);
    act.push(x);
  }
  for (const [a, , k] of mainNotes) seen.add(`${a}:${k}`);
  // A part's lag, in seconds, delays its notes in the scope voice.
  const lag = (p: PartSpec, list: NoteTuple[]): NoteTuple[] => (p.lag ? list.map(([a, b, k, v]): NoteTuple => [a + Math.round(p.lag! * CR), b + Math.round(p.lag! * CR), k, v]) : list);
  const parts = S.parts.map(p => ({ ...p, notes: lag(p, once(p, lift(p, msNotes(tracks, p.tracks, p)))) }));
  // The full mix reads every note of every track, sorted by start.
  const all = [...tracks].flatMap(([tr, list]) => list.map(([t, e, k, v]) => ({ t, e, k, v, tr }))).sort((a, b) => a.t - b.t);
  // Each track knows its mini, so the full mix can follow the mini's volume.
  const trackPart: Record<string, number> = {};
  S.main.tracks.forEach(tr => { trackPart[tr] = -1; });
  S.parts.forEach((p, m) => p.tracks.forEach(tr => { trackPart[tr] ??= m; }));
  return (songCache[id] = { dur, n, parts, all, trackPart, kit: S.kit, pos: S.pos || MINI_POS, title: S.title, artist: S.artist, aside: S.aside, art: S.art, year: S.year, label: S.label, full: S.full, mp3: S.mp3, startFull: S.startFull, off: S.off, main: { ...S.main, notes: mainNotes } });
}
// A part voice: up to SLOTS notes, lowest in slot 0, each with its own envelope.
// DETUNE 1 keeps each figure still: a roll smears chords into a filled square.
const SLOTS = 4, DETUNE = 1;
// The main voice's right channel keeps the note's pitch and changes its harmonic recipe by pitch class.
// Harmonics belong to the note, so the key holds, yet each note ties its own knot.
const MAIN_HARM: Vec3[] = [[1, 0, 0], [0.6, 0.5, 0], [0.5, 0, 0.5], [0.4, 0.4, 0.3], [0.7, 0.3, 0], [0.5, 0.2, 0.4],
  [0.3, 0.7, 0], [0.6, 0, 0.3], [0.4, 0.5, 0.2], [0.8, 0, 0.2], [0.3, 0.3, 0.5], [0.5, 0.5, 0.5]];
function partState(p: PartWithNotes, i: number, kf: (tau: number) => number): PartState {
  const H = TONES[p.tone!] || TONES.soft, norm = 1 / H.reduce((a, h) => a + Math.abs(h), 0);
  return { p, q: 0, act: [], minEnd: Infinity, lv: p.lv || 1, kD: kf(p.decay || 0.3), kS: p.sweep?.[2] ? kf(p.sweep[2]) : 0, noise: 1 + i, lx: 0, ly: 0, H, norm,
    slots: Array.from({ length: SLOTS }, () => ({ note: null, f: 0, target: 0, a: 0, ph: 0, ph2: 0.25, vel: 0 })), x: 0, y: 0 };
}
// The active notes at control step c, sorted by pitch, fill the slots.
// A pad dips and swells on a new note; a pluck or a hit strikes.
function partStep(P: PartState, c: number) {
  const N = P.p.notes;
  let grew = false;
  while (P.q < N.length && N[P.q][0] <= c) { const x = N[P.q++]; P.act.push(x); P.minEnd = Math.min(P.minEnd, x[1]); grew = true; }
  if (P.minEnd <= c) { P.act = P.act.filter(x => x[1] > c); P.minEnd = P.act.reduce((m, x) => Math.min(m, x[1]), Infinity); grew = true; }
  if (!grew) return;
  P.act.sort((a, b) => a[2] - b[2]);
  const n = P.p.drum ? Math.min(1, P.act.length) : P.act.length;
  for (let s = 0; s < SLOTS; s++) {
    // The main voice sings its top POLY notes; one by default, so it draws one clean knot.
    const top = P.isMain ? P.p.poly || 1 : 0;
    const v = P.slots[s], x = s >= n ? null : P.p.drum ? (s ? null : P.act[n - 1]) : top ? (s < top && n - 1 - s >= 0 ? P.act[n - 1 - s] : null) : P.act[s];
    if (x === v.note) continue;
    if (x) {
      const f = HZ[x[2]];
      v.target = f; v.f = P.p.drum === 'kick' ? f * 3 : f;
      // A kick with a sweep falls from its first pitch to its second, whatever the key.
      // Its third value is the fall time in seconds.
      if (P.p.sweep) { v.f = P.p.sweep[0]; v.target = P.p.sweep[1] / 0.6; }
      v.a = P.p.env === 'pad' ? v.a * 0.3 : x[3];
      // A struck note restarts its cycle, so its first peak lands on the beat.
      if (P.p.env !== 'pad') { v.ph = 0; v.ph2 = 0.25; }
      v.vel = x[3];
      if (P.isMain) v.h = MAIN_HARM[x[2] % 12];
    }
    v.note = x;
  }
}
// The tone at phase ph: its harmonics, summed and scaled to a peak near one.
function toneAt(P: PartState, ph: number) {
  const H = P.H;
  let y = 0;
  for (let h = 0; h < H.length; h++) if (H[h]) y += H[h] * sine(((h + 1) * ph) % 1);
  return y * P.norm;
}
// One sample of one part: it sets the spot P.x, P.y in full scale units.
function partSample(P: PartState, rate: number, k: { A: number; R: number; K: number }) {
  const env = P.p.env, drum = P.p.drum;
  let x = 0, y = 0;
  for (const v of P.slots) {
    if (!v.f) continue;
    if (v.note) { if (env === 'pad') v.a += (v.vel - v.a) * k.A; else v.a -= v.a * P.kD; }
    else v.a -= v.a * (env === 'pad' ? k.R : P.kD);
    if (v.a < 1e-4) continue;
    if (drum === 'kick') v.f += (v.target * 0.6 - v.f) * (P.kS || k.K);
    v.ph = (v.ph + v.f / rate) % 1;
    if (drum) {
      // The kick is a ring that shrinks as its pitch falls; the snare and hat are soft noise.
      P.noise = (P.noise * 16807) % 2147483647; const r1 = P.noise / 1073741823.5 - 1;
      P.noise = (P.noise * 16807) % 2147483647; const r2 = P.noise / 1073741823.5 - 1;
      P.lx += (r1 - P.lx) * 0.3; P.ly += (r2 - P.ly) * 0.3;
      const cx = sine(v.ph), cy = sine((v.ph + 0.25) % 1);
      if (drum === 'kick') { x += v.a * cx; y += v.a * cy; }
      else if (drum === 'snare') { x += v.a * (0.6 * cx + 0.9 * P.lx); y += v.a * (0.6 * cy + 0.9 * P.ly); }
      else { x += v.a * 1.4 * P.lx; y += v.a * 1.4 * P.ly; }
    } else {
      v.ph2 = (v.ph2 + v.f * DETUNE / rate) % 1;
      x += v.a * toneAt(P, v.ph);
      if (v.h) { const h = v.h; y += v.a * (h[0] * sine((v.ph + 0.25) % 1) + h[1] * sine((2 * v.ph + 0.25) % 1) + h[2] * sine((3 * v.ph + 0.25) % 1)) / (h[0] + h[1] + h[2]); }
      else y += v.a * toneAt(P, v.ph2);
    }
  }
  P.x = x; P.y = y;
}
// Loudness levelling: each path's level is measured per chunk before it plays, and gained toward LOUD_RMS.
// The level rises fast and falls slowly, so a quiet intro is not pumped up; the gain stays within 0.15x to 3x.
const LOUD_RMS = 0.08;
function meanSq(A: Float32Array, B: Float32Array) {
  let e = 0;
  for (let i = 0; i < A.length; i += 8) e += A[i] * A[i] + B[i] * B[i];
  return e / (2 * Math.ceil(A.length / 8));
}
function level(T: Tape, k: string, rms: number) {
  if (rms < 1e-4) return;
  T.loud ||= {}; T.norm ||= {};
  const first = !T.loud[k], L0 = T.loud[k] || rms;
  T.loud[k] = rms > L0 ? 0.5 * L0 + 0.5 * rms : 0.92 * L0 + 0.08 * rms;
  T.norm[k] = clamp(LOUD_RMS / T.loud[k], 0.15, 3);
  const g = T.bus?.[k === 's' ? 'sNorm' : 'mNorm'];
  if (g && first) g.gain.setValueAtTime(T.norm[k], g.context.currentTime);
  else if (g) g.gain.setTargetAtTime(T.norm[k], g.context.currentTime, 1);
}
// The tape renders its next chunk a slice at a time, BUDGET samples per frame.
// The voice state carries across, so joins stay smooth.
const BUDGET = 4000;
function renderStep(T: Tape, budget: number) {
  const S = T.song!, rate = T.rate, len = Math.round(CH * rate), nm = T.parts!.length;
  let W = T.work;
  if (!W) {
    W = T.work = { i: 0, L: new Float32Array(len), R: new Float32Array(len), AL: new Float32Array(len), AR: new Float32Array(len),
      M: T.parts!.map((): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] => [new Float32Array(Math.ceil(len / MS)), new Float32Array(Math.ceil(len / MS))]),
      // The readouts keep each voice's lowest note every 10 ms; index nm is the main voice.
      K: Array.from({ length: T.parts!.length + 1 }, () => new Uint8Array(CH * 100)) };
  }
  const t0 = T.next * CH, k = T.k!, end = Math.min(len, W.i + budget), main = T.main!;
  for (let i = W.i; i < end; i++) {
    const c = Math.min(S.n - 1, Math.floor((t0 + i / rate) * CR));
    if (c !== T.lastC) {
      T.lastC = c; partStep(main, c);
      for (const P of T.parts!) partStep(P, c);
      const ki = Math.floor((c - Math.round(t0 * CR)) / 10);
      if (ki >= 0 && ki < CH * 100) [...T.parts!, main].forEach((P, m) => { W.K[m][ki] = P.slots[0].note?.[2] || 0; });
    }
    partSample(main, rate, k);
    W.L[i] = main.x; W.R[i] = main.y;
    // Each part plays from its own stored buffer through its own gain, so its volume is live.
    const al = MAIN_MIX * main.x, ar = MAIN_MIX * main.y;
    for (let m = 0; m < nm; m++) {
      const P = T.parts![m];
      partSample(P, rate, k);
      if (i % MS === 0) { W.M[m][0][i / MS] = P.x; W.M[m][1][i / MS] = P.y; }
    }
    W.AL[i] = al; W.AR[i] = ar;
  }
  W.i = end;
  if (end < len) return false;
  T.chunks.set(T.next, { L: W.L, R: W.R, AL: W.AL, AR: W.AR, M: W.M, K: W.K, rate });
  // The scope voice's loudness: the main voice plus each part at its base level.
  let e = meanSq(W.AL, W.AR);
  W.M.forEach(([X, Y], m) => { const l = T.parts![m].lv * PART_MIX; e += l * l * meanSq(X, Y); });
  level(T, 's', Math.sqrt(e));
  T.work = null; T.next++;
  return true;
}
// The tape keeps two chunks ahead and drops the old ones.
function feedTape(t: number) {
  if (!tape!.t0) return;
  const s = t - tape!.t0, j = Math.floor(s / CH), me = tape!;
  if (s > me.song!.dur) { setTimeout(() => { if (tape === me) changed(); }, 0); return; }
  if (me.next <= j + 2 && me.next * CH < me.song!.dur && renderStep(me, BUDGET)) playChunk(me.next - 1);
  feedFull(j);
  for (const i of me.chunks.keys()) if (i < j - 1) me.chunks.delete(i);
}
// The tape runs through its own soft low pass before the shared chain; 6 kHz keeps the top register.
let tapeLp: BiquadFilterNode | null = null;
function tapeIn(ac: AudioContext) {
  if (tapeLp?.context !== ac) { tapeLp = ac.createBiquadFilter(); tapeLp.type = 'lowpass'; tapeLp.frequency.value = 6000; tapeLp.Q.value = 0.5; tapeLp.connect(ensureChain(ac).in); }
  return tapeLp;
}
// Chunk j plays at a fixed offset from one audio anchor, so the joins are seamless.
function playChunk(j: number, full = false) {
  const ch = full ? tape?.full.get(j) : tape?.chunks.get(j), ac = kit.live(), A = tape?.anchor;
  if (!ch?.AL || !ac || A?.ac !== ac || ch.played === ac) return;
  const at = A.a0 + j * CH;
  if (at + CH <= ac.currentTime) return;
  ch.played = ac;
  const buf = ac.createBuffer(2, ch.AL.length, ch.rate!);
  buf.copyToChannel(ch.AL, 0); buf.copyToChannel(ch.AR!, 1);
  const src = ac.createBufferSource(); src.buffer = buf; src.connect(full ? tapeBus(ac, true) : mainGain(ac));
  const when = Math.max(at, ac.currentTime), off = Math.max(0, ac.currentTime - at);
  src.start(when, off);
  tape!.srcs.add(src); src.onended = () => tape?.srcs.delete(src);
  if (full) return;
  // The minis: each part's stored shape is its sound, at half rate, through its own gain.
  (ch as TapeChunk).M.forEach(([X, Y], m) => {
    const pb = ac.createBuffer(2, X.length, ch.rate! / MS);
    pb.copyToChannel(X, 0); pb.copyToChannel(Y, 1);
    const ps = ac.createBufferSource(); ps.buffer = pb; ps.connect(partGain(ac, m));
    ps.start(when, off);
    tape!.srcs.add(ps); ps.onended = () => tape?.srcs.delete(ps);
  });
}
// The main voice has its own live gain, set by scrolling on the main scope.
function mainGain(ac: AudioContext) {
  if (tape!.mg0?.context !== ac) { const g = ac.createGain(); g.gain.value = tape!.mainVol ?? 1; g.connect(tapeBus(ac, false)); tape!.mg0 = g; }
  return tape!.mg0;
}
// A mini's level: its part level times the volume set on it, from 0 to 1.
const partLevel = (m: number) => tape!.parts![m].lv * PART_MIX * (tape!.vol[m] ?? 1);
function partGain(ac: AudioContext, m: number) {
  tape!.pg ||= [];
  if (tape!.pg[m]?.context !== ac) { const g = ac.createGain(); g.gain.value = partLevel(m); g.connect(tapeBus(ac, false)); tape!.pg[m] = g; }
  return tape!.pg[m];
}
// Sound on: the tape joins at the current song time.
function hearTape() {
  if (!tape?.t0 || !sound.on) return;
  const ac = kit.live();
  if (!ac) { if (kit.ac) kit.ac.addEventListener('statechange', hearTape, { once: true }); return; }
  if (tape.anchor?.ac === ac) return;
  tape.anchor = { ac, a0: ac.currentTime - (now() - tape.t0) };
  for (const j of tape.chunks.keys()) playChunk(j);
  for (const j of tape.full.keys()) playChunk(j, true);
}
function muteTape() {
  if (!tape) return;
  for (const s of tape.srcs) { try { s.stop(); } catch (err) { /* the source already stopped */ } }
  tape.srcs.clear(); tape.anchor = null;
  for (const ch of tape.chunks.values()) ch.played = null;
  for (const ch of tape.full.values()) ch.played = null;
}
sound.onChange(on => {
  // A change made by hand during a song is the listener's choice; the song keeps it.
  if (tape && !autoSound) tape.wasMuted = null;
  if (on) hearTape(); else muteTape();
});
// A song turns sound on by itself, and turns it back off when it ends if it was off before.
let autoSound = false;
function setSoundAuto(v: boolean) { autoSound = true; sound.set(v); autoSound = false; }
async function startTape(id: string) {
  const rate = kit.ac?.sampleRate || 48000;
  const me: Tape = tape = { id, t0: 0, fullOn: !!SONGS[id].startFull, mainVol: SONGS[id].mainVol ?? MAIN_START, next: 0, lastC: -1, work: null, chunks: new Map(), srcs: new Set(), anchor: null, prev: null, mprev: [], mpk: [], mg: [], mlit: [], live: [], lastRead: [], full: new Map(), bus: null, vol: [], volT: [], rate };
  me.wasMuted = !sound.on;
  if (!sound.on) setSoundAuto(true);
  paintHud(); dirty = true; sync();
  try { me.song = await loadSong(id); } catch (err) { console.warn('scope: song failed', id, err); if (tape === me) changed(); return; }
  if (tape !== me) return;
  const kf = (tau: number) => 1 - Math.exp(-1 / (tau * rate));
  me.k = { A: kf(0.01), R: kf(0.08), K: kf(0.04) };
  me.main = partState(me.song.main, 0, kf);
  me.main.isMain = true;
  me.mainK = MAIN_SCALE / 5;
  me.main.spin = drifting() ? TAU / SPIN_T : 0;
  me.parts = me.song.parts.map((p, i) => partState(p, i + 1, kf));
  renderStep(me, Infinity); renderStep(me, Infinity);
  bezel.on = true; bezel.t = now(); bezel.n = me.parts.length; bezel.pos = me.song.pos;
  me.t0 = now();
  paintHud(); hearTape(); poke();
}
// The readouts follow the song ten times a second; a change repaints the HUD.
let readT = 0;
function readoutsMoved(t: number) {
  if (!tape?.t0 || t - readT < 0.1) return false;
  readT = t;
  const s = t - tape.t0, j = Math.floor(s / CH), ch = tape.chunks.get(j);
  if (!ch?.K) return false;
  const ki = clamp(Math.floor((s - j * CH) * 100), 0, CH * 100 - 1);
  const reads = ch.K.map((K, m) => {
    const k = K[ki], p = m < tape!.parts!.length ? tape!.parts![m].p : null;
    // A mini wakes on its first note and sleeps after QUIET seconds without one.
    if (p) {
      const L = tape!.live[m] || (tape!.live[m] = { on: false, t: -1e9, last: -1e9 });
      if (k) { L.last = t; if (!L.on) { L.on = true; L.t = t; } }
      else if (L.on && t - L.last > QUIET) { L.on = false; L.t = t; }
    }
    // A readout holds its last note while its mini is awake, so it never blinks.
    if (p?.drum) return '';
    if (k) tape!.lastRead[m] = `${noteOf(HZ[k])} ${Math.round(HZ[k])}`;
    return !p || !autoHide() || tape!.live[m]?.on ? tape!.lastRead[m] || '' : '';
  });
  // A mini with no note now is silent; its steady dot is drawn on the HUD.
  const quiet = ch.K.slice(0, tape.parts!.length).map(K => (K[ki] ? 0 : 1)).join('');
  const moved = reads.join() !== tape.reads?.join() || quiet !== tape.quiet || tape.live.some(L => L && t - L.t < 0.8);
  tape.quiet = quiet;
  tape.reads = reads;
  return moved;
}
// With Hide idle minis on, a mini fades in over 0.8 s as it wakes and out over 0.5 s as it sleeps.
const QUIET = 5;
const autoHide = () => !!ui.setting('autohide')?.value;
function miniAlpha(m: number, t: number) {
  if (!autoHide()) return tape ? bezelAlpha(t) : 0;
  const L = tape?.live[m];
  if (!L) return 0;
  const a = reduced() ? +L.on : L.on ? clamp((t - L.t) / 0.8) : 1 - clamp((t - L.t) / 0.5);
  return a * bezelAlpha(t);
}
// A fade ramps both buses down over TAPE_OUT seconds, then stops the sources.
const TAPE_OUT = 0.5;
// Stop fades the song out to an empty, silent face.
function stopTape() {
  if (!tape) return;
  endTape(true);
  if (mode === 'pen') pen = null; else knot = null;
  changed();
}
function endTape(fade = false) {
  if (!tape) return;
  // Sound goes back off after the fade, unless another song has started by then.
  if (tape.wasMuted) setTimeout(() => { if (!tape && sound.on) setSoundAuto(false); }, (fade ? TAPE_OUT : 0) * 1000 + 100);
  const B = tape.bus, ac = B?.ac;
  if (fade && ac && ac.state === 'running') {
    const at = ac.currentTime;
    for (const g of [B.scope.gain, B.mix.gain]) { g.cancelScheduledValues(at); g.setValueAtTime(g.value, at); g.linearRampToValueAtTime(0, at + TAPE_OUT); }
    for (const s of tape.srcs) { try { s.stop(at + TAPE_OUT + 0.02); } catch (err) { /* the source already stopped */ } }
  } else muteTape();
  tape = null;
  if (bezel.on) { bezel.on = false; bezel.t = now(); }
  paintHud();
}
// The beam reads the main voice: left drives x, right drives y.
// Brightness follows the beam's speed, as in Pen mode.
function tapeSample(t: number) {
  let x = 0, y = 0;
  const s = t - tape!.t0, j = Math.floor(s / CH), ch = tape!.t0 ? tape!.chunks.get(j) : null;
  if (ch) {
    const i = Math.min(ch.L.length - 1, Math.max(0, Math.floor((s - j * CH) * ch.rate)));
    // A slow peak follower keeps stacked notes inside MAIN_SCALE divisions.
    const pk = Math.max(Math.abs(ch.L[i]), Math.abs(ch.R[i]));
    tape!.mainPk = Math.max(pk, (tape!.mainPk || 1) * (1 - 0.5 / SR));
    const g = 5 * tape!.mainK! / Math.max(1, tape!.mainPk);
    x = ch.L[i] * g; y = ch.R[i] * g;
  }
  pt[0] = (CX + clamp(x, -5, 5) * DIV) * K;
  pt[1] = (CY + clamp(y, -5, 5) * DIV) * K;
  const pv = tape!.prev || (tape!.prev = [pt[0], pt[1]]);
  const v = Math.hypot(pt[0] - pv[0], pt[1] - pv[1]) * SR;
  pv[0] = pt[0]; pv[1] = pt[1]; shown = null;
  // Light follows the beam's travel with a near-zero floor: no cusp can overheat and bloom into a square.
  // A trace that shrinks to the centre between notes dims, so its resting spot cannot either.
  const r = Math.hypot(x, y);
  return IK * sigma * Math.max(v, 30) * (0.03 + 0.97 * clamp(r / 0.3));
}

// Each mini draws its part's shape at every beam step, as the main beam does.
// A peak follower scales each shape to fill its circle; it may run past the edge.
// The bezel masks all outside it: those segments carry no light.
// Brightness follows the spot's speed; the minis fade in with their bezels.
const MINI_FILL = 1.15;
// Wave mode: each mini draws its left channel, about three cycles, centred on a rising zero crossing.
// The trace shows the part's real loudness and runs edge to edge, clipped by the bezel.
const WAVE_MS = 0.02, WAVE_PTS = 140, WAVE_GAIN = 1.6, WAVE_KEY = 'stimming.scope.miniwave';
let miniWave = store.get(WAVE_KEY) === '1';
function miniWaves(t: number, n: number) {
  let o = n;
  const s = t - tape!.t0, j = Math.floor(s / CH), ch = tape!.chunks.get(j);
  if (!ch) return 0;
  const srate = ch.rate / MS, at = (s - j * CH) * srate, win20 = WAVE_MS * srate;
  for (let m = 0; m < tape!.parts!.length && o + WAVE_PTS < MAXSEG; m++) {
    const fade = miniAlpha(m, t);
    if (!fade) continue;
    const A = ch.M[m][0], P0 = tape!.song!.pos[m], cx = (CX + P0[0] * DIV) * K, cy = (CY + P0[1] * DIV) * K, r = MINI_R * DIV * K, rm = MINI_MASK * DIV * K;
    // The sweep shows about three cycles: rising crossings in the last 20 ms give the period.
    let cross = 0;
    for (let i = Math.max(1, Math.floor(at - win20)); i < Math.min(A.length, at); i++) if (A[i - 1] < 0 && A[i] >= 0) cross++;
    const win = cross >= 3 ? 3 * win20 / cross : win20;
    // The trigger, a rising zero crossing, sits at the middle; the wave spreads both ways.
    let trig = Math.max(1, Math.floor(at - 1.5 * win));
    for (let i = Math.floor(at - win / 2); i > trig; i--) if (A[i - 1] < 0 && A[i] >= 0) { trig = i; break; }
    const i0 = Math.max(0, trig - win / 2);
    let pk = 0;
    for (let q = 0; q <= WAVE_PTS; q++) pk = Math.max(pk, Math.abs(A[Math.min(A.length - 1, Math.floor(i0 + q / WAVE_PTS * win))]));
    // A fixed scale: the trace's height is the part's own loudness.
    const g = WAVE_GAIN, quiet = pk < 0.01;
    // A silent mini draws nothing here; its centre dot lives on the HUD.
    if (quiet) continue;
    let px = 0, py = 0;
    for (let q = 0; q <= WAVE_PTS; q++) {
      const u = q / WAVE_PTS, v = quiet ? 0 : spline(A, Math.min(A.length - 1, i0 + u * win));
      const X = cx + (u * 2 - 1) * r * 1.15, Y = cy + v * g * r;
      if (q) {
        // The bezel masks the trace: a segment with an end outside it carries no light.
        const out = Math.hypot(X - cx, Y - cy) > rm || Math.hypot(px - cx, py - cy) > rm;
        const e = out ? 0 : fade * IK * sigma * Math.hypot(X - px, Y - py) * (quiet ? 0.5 : 1.5), k5 = o * 5;
        inst[k5] = px; inst[k5 + 1] = py; inst[k5 + 2] = X; inst[k5 + 3] = Y; inst[k5 + 4] = e;
        o++;
      }
      px = X; py = Y;
    }
  }
  return o - n;
}
function toggleWave() {
  if (!tape?.t0) return;
  miniWave = !miniWave; store.set(WAVE_KEY, miniWave ? '1' : '0');
  paintHud(); poke();
}
// A Catmull-Rom spline through the stored samples: the beam bends, as a real beam does.
function spline(A: Float32Array, fi: number) {
  const i = fi | 0, t = fi - i, n = A.length - 1;
  const p0 = A[Math.max(0, i - 1)], p1 = A[i], p2 = A[Math.min(n, i + 1)], p3 = A[Math.min(n, i + 2)];
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
}
// Each mini's light per frame rises in 0.1 s and falls over 0.6 s, so it never breathes with each note.
// A ceiling stops any mini outshining a small steady circle, so nothing strobes.
const MINI_EASE = 0.6;
function miniDraw(t1: number, n: number) {
  if (!tape?.t0) return 0;
  if (miniWave) return miniWaves(t1 + n / SR, n);
  let o = n;
  const dt = n / SR, kE = 1 - Math.exp(-dt / MINI_EASE), kUp = 1 - Math.exp(-dt / 0.1);
  for (let m = 0; m < tape.parts!.length; m++) {
    const P0 = tape.song!.pos[m], cx = (CX + P0[0] * DIV) * K, cy = (CY + P0[1] * DIV) * K, r = MINI_R * DIV * K, rm = MINI_MASK * DIV * K, fade = miniAlpha(m, t1);
    if (!fade) continue;
    // The snare and hat bursts draw at half light.
    const noisy = tape.parts![m].p.drum === 'hat' || tape.parts![m].p.drum === 'snare';
    const o0 = o;
    let raw = 0;
    for (let k = 1; k <= n && o < MAXSEG - 1; k++) {
      const s = t1 + k / SR - tape.t0, j = Math.floor(s / CH), ch = tape.chunks.get(j);
      if (!ch) continue;
      const A = ch.M[m], fi = clamp((s - j * CH) * ch.rate / MS, 0, A[0].length - 1);
      const lx = spline(A[0], fi), ly = spline(A[1], fi), pk = Math.max(Math.abs(lx), Math.abs(ly));
      // The peak rises at once and falls over about a second.
      // The size eases toward it over about 0.4 s, so no shape jumps.
      tape.mpk[m] = Math.max(pk, (tape.mpk[m] || 0) * (1 - 1 / SR));
      const gt = MINI_FILL / Math.max(0.05, tape.mpk[m]);
      tape.mg[m] = tape.mg[m] ? tape.mg[m] + (gt - tape.mg[m]) * (2.5 / SR) : gt;
      const g = tape.mg[m], x = cx + lx * g * r, y = cy + ly * g * r;
      const pv = tape.mprev[m] || (tape.mprev[m] = [x, y]);
      const v = Math.hypot(x - pv[0], y - pv[1]) * SR;
      const out = Math.hypot(x - cx, y - cy) > rm || Math.hypot(pv[0] - cx, pv[1] - cy) > rm;
      // A trace near the centre dims, so a resting or shrinking burst cannot pile into a hot square.
      const near = 0.03 + 0.97 * clamp(Math.hypot(x - cx, y - cy) / (0.12 * r));
      const e = out || pk < 0.01 ? 0 : IK * sigma * Math.max(v, 30) * (noisy ? 0.3 : 0.6) * near / SR, q = o * 5;
      raw += e;
      inst[q] = pv[0]; inst[q + 1] = pv[1]; inst[q + 2] = x; inst[q + 3] = y; inst[q + 4] = e;
      pv[0] = x; pv[1] = y; o++;
    }
    // The limiter: ease the frame's light, cap it, and scale this mini's segments to match.
    const cap = IK * sigma * TAU * r * 150 * 0.6 * dt;
    const tgt = Math.min(raw, cap), L0 = tape.mlit[m] || 0;
    const L = tape.mlit[m] = L0 + (tgt - L0) * (tgt > L0 ? kUp : kE);
    const sc = raw > 0 ? fade * L / raw : 0;
    for (let q = o0; q < o; q++) inst[q * 5 + 4] *= sc;
  }
  return o - n;
}

/* ---------- the full mix: every track of the MIDI, on proper instruments ---------- */
// O fades between the scope voice and this mix; both run on one clock.
// Chunks render offline, each from the start of any note still held at its edge.
const FULL_GAIN = 0.3, FULL_FADE = 0.8, BASS_DB = 6;
// Each track: an instrument and a pan. The Proton wobble is left out.
// A sampled track plays the sequencer's own recordings: [kind, pan, kit id, detune in semitones].
// The Synthesizer tracks are the sequencer's live synth; they play on page synths.
const FULL: Record<string, FullSpec> = {
  'Synthesizer MAIN SAW CHORDS': ['saws', -0.2], 'Synthesizer SOLO BIT': ['bit', 0.1],
  'Synthesizer SQUARE LICKS': ['square', -0.25], 'Synthesizer MAIN TRI HIG NOTES': ['tri', 0.25],
  'Synthesizer BASS SLINE': ['bass', 0], 'Synthesizer VOCAL WAW SAW': ['wah', -0.1],
  'Smooth Synth MAIN CHORDS': ['sample', 0.2, 52, 0], 'Rhodes MAIN CHORDS': ['sample', -0.3, 62, 0], 'Scifi MAIN': ['sample', 0.3, 7, 0],
  'Bass Guitar MAIN FART BASS': ['sample', 0, 54, -12], 'Strings MAIN VOCALS': ['sample', 0, 47, 0],
  'Vibraphone MAIN SHORTS': ['sample', 0.35, 34, 0], 'Xylophone MAIN': ['sample', -0.35, 19, 0], 'Steel Drums MAIN': ['sample', 0.3, 21, 0],
  'Electric Drum Kit KICKS': ['sample', 0, 31, 0], 'Electric Drum Kit TOMS': ['sample', -0.3, 31, 0], '2023 Drum Kit TOMS': ['sample', 0.3, 53, 0],
  'Electric Drum Kit EXTRAS': ['sample', 0.1, 31, 0], '909 Drum Kit HI': ['sample', 0.3, 42, 0], '909 Drum Kit OPEN': ['sample', 0.3, 42, 0],
  '909 Drum Kit SNS': ['sample', 0, 42, 1],
  'Synth Bass (Classic)': ['sample', 0, 27, 0], 'Smooth Synth (Classic)': ['sample', 0.2, 3, 0], 'Muted E-Guitar': ['sample', -0.25, 35, 0],
  'Electric Drum Kit': ['sample', 0, 31, 0], '8-Bit Triangle': ['tri', 0], 'Koto': ['sample', 0.3, 33, 0],
  'Flute (Classic)': ['sample', -0.1, 23, 0], 'Trombone (Classic)': ['sample', 0.1, 10, 0],
  'Harpsichord': ['sample', -0.2, 17, 0], 'Synth Pluck (Classic)': ['sample', 0.1, 6, 0], 'Slap Bass': ['sample', 0, 29, 0],
  'Grand Piano (Classic)': ['sample', 0.15, 8, 0], 'Elec. Piano (Classic)': ['sample', -0.15, 0, 0], 'Ragtime Piano': ['sample', 0.25, 25, 0],
  'Bass Guitar MAIN': ['sample', 0, 54, 0], 'Synth Bass MAIN': ['sample', 0, 56, 0], 'Pop Synth BASS': ['sample', 0, 57, 0],
  '909 Drum Kit H': ['sample', 0.3, 42, 0], 'Electric Drum Kit H': ['sample', 0.3, 31, 0], 'Electric Drum Kit TAM': ['sample', 0.25, 31, 0],
  'Flute VOCAL': ['sample', -0.1, 23, 0], '8-Bit Sine VOCAL': ['sine8', 0.1], 'Synth Pluck VOCAL': ['sample', 0, 6, 0],
  '909 Drum Kit SNARE': ['sample', 0, 42, 0], '2013 Drum Kit SNARE': ['sample', 0, 40, 0], 'Electric Drum Kit SNARE': ['sample', 0, 31, 0],
  '909 Drum Kit KICK': ['sample', 0, 42, 0], 'Electric Drum Kit KICK': ['sample', 0, 31, 0], 'Electric Drum Kit TOM': ['sample', -0.3, 31, 0],
  'Smooth Synth MAIN': ['sample', 0.2, 52, 0], 'Clean Guitar M': ['sample', -0.2, 49, 0], 'Pop Synth M': ['sample', 0.15, 57, 0],
  'Violin L': ['sample', -0.4, 46, 0],
};
// Each song's sample kit: one bundle of the notes it uses, and its index.
// The index gives, per kit and note: bundle start, length, semitone shift, weight.
const sampleKits = new Map<string, Promise<SampleKit | null>>();
function loadKit(name?: string): Promise<SampleKit | null> {
  if (!name) return Promise.resolve(null);
  if (!sampleKits.has(name)) sampleKits.set(name, Promise.all([
    fetch(`${name}.json`).then(r => r.json()),
    fetch(`${name}.mp3`).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(2, 1, 44100).decodeAudioData(b)),
  ]).then(([index, buf]) => ({ index, buf })).catch(() => null));
  return sampleKits.get(name)!;
}
// The song file holds key + 24 below the sequencer's note numbers, less the track's detune.
// The sequencer's MIDI velocity scale is 76, so v * 127 / 76 is its note volume.
function sampleNote(c: OfflineAudioContext, out: AudioNode, K: SampleKit, ins: SampleFullSpec, k: number, v: number, t: number, d: number, base = 36) {
  // The fifth field moves the note base for files whose drums sit elsewhere.
  // The sixth field maps GM drum notes back to kit notes for a kit with its own drum map.
  // The seventh field lifts single drum notes: { GM note: gain }.
  const [, , kid, det, off = base, map, lift] = ins, kit = K.index[kid], e = kit?.notes[map?.[k] ?? k - off - det];
  if (!e) return;
  const [start, len, shift, wgt] = e, src = c.createBufferSource(), g = c.createGain();
  src.buffer = K.buf; src.detune.value = (shift + det) * 100;
  g.gain.value = Math.min(4, v * 127 / 76 * kit.volume * (wgt || 1) * (lift?.[k] ?? 1));
  if (kit.sustained) g.gain.setTargetAtTime(0, t + d, kit.fade || 0.1);
  src.connect(g); g.connect(out); src.start(t, start, len);
}
function fosc(c: OfflineAudioContext, type: OscillatorType, f: number, t: number, end: number, dest: AudioNode, detune = 0) {
  const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune;
  o.connect(dest); o.start(t); o.stop(end); return o;
}
// A hit decays from its peak; a held note ramps in, holds, and releases.
function fhit(c: OfflineAudioContext, dest: AudioNode, t: number, peak: number, dec: number) {
  const g = c.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dec);
  g.connect(dest); return g;
}
function fheld(c: OfflineAudioContext, dest: AudioNode, t: number, a: number, peak: number, d: number, rel: number): [GainNode, number] {
  const g = c.createGain(), h = Math.max(a, d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + h); g.gain.linearRampToValueAtTime(0, t + h + rel);
  g.connect(dest); return [g, t + h + rel + 0.01];
}
function ffilt(c: OfflineAudioContext, type: BiquadFilterType, f: number, q: number, dest: AudioNode) {
  const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b;
}
// The hiss offset comes from the start time, so every chunk renders the same hiss.
function fhiss(c: OfflineAudioContext, noise: AudioBuffer, t: number, end: number, dest: AudioNode) {
  const s = c.createBufferSource(); s.buffer = noise; s.loop = true;
  s.connect(dest); s.start(t, (t * 7.13 + 0.37) % 0.9); s.stop(end);
}
// One note of one instrument, at time t for d seconds, at level v.
function fullNote(c: OfflineAudioContext, out: AudioNode, noise: AudioBuffer, kind: string, k: number, v: number, t: number, d: number) {
  const f = HZ[k];
  switch (kind) {
    case 'saws': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 2400, 0.7, out), t, 0.01, v * 0.5, d, 0.12); fosc(c, 'sawtooth', f, t, e, g, -7); fosc(c, 'sawtooth', f, t, e, g, 7); return; }
    case 'smooth': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 2000, 0.5, out), t, 0.03, v * 0.6, d, 0.2); fosc(c, 'triangle', f, t, e, g); fosc(c, 'sine', f * 2, t, e, g); return; }
    case 'rhodes': { fosc(c, 'sine', f, t, t + 1.5, fhit(c, out, t, v * 0.7, 1.4)); fosc(c, 'sine', f * 2, t, t + 0.5, fhit(c, out, t, v * 0.25, 0.4)); return; }
    case 'scifi': {
      const [g, e] = fheld(c, out, t, 0.05, v * 0.5, d, 0.3), o = fosc(c, 'sine', f, t, e, g);
      const lfo = c.createOscillator(), dep = c.createGain(); lfo.frequency.value = 5.5; dep.gain.value = 8;
      lfo.connect(dep); dep.connect(o.detune); lfo.start(t); lfo.stop(e); return;
    }
    case 'bit': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 3500, 0.5, out), t, 0.005, v * 0.35, d, 0.08); fosc(c, 'square', f, t, e, g); return; }
    case 'square': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 2800, 0.5, out), t, 0.005, v * 0.35, d, 0.1); fosc(c, 'square', f, t, e, g); return; }
    // The site's 8-bit voices: a hard 2 ms start and a 30 ms tail, so short notes stay short.
    case 'saw8': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 3200, 0.5, out), t, 0.002, v * 0.3, d, 0.03); fosc(c, 'sawtooth', f, t, e, g); return; }
    case 'sine8': { const [g, e] = fheld(c, out, t, 0.002, v * 0.35, d, 0.03); fosc(c, 'sine', f, t, e, g); return; }
    case 'tri': { const [g, e] = fheld(c, out, t, 0.005, v * 0.6, d, 0.15); fosc(c, 'triangle', f, t, e, g); return; }
    case 'fart': {
      const lp = ffilt(c, 'lowpass', 300, 4, out), [g, e] = fheld(c, lp, t, 0.005, v * 0.7, d, 0.06);
      lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(400, t + 0.2);
      fosc(c, 'sawtooth', f, t, e, g); return;
    }
    case 'bass': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 900, 0.8, out), t, 0.005, v * 0.8, d, 0.06); fosc(c, 'sawtooth', f, t, e, g); fosc(c, 'sine', f / 2, t, e, g); return; }
    case 'strings': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 3200, 0.5, out), t, 0.08, v * 0.45, d, 0.35); fosc(c, 'sawtooth', f, t, e, g, -6); fosc(c, 'sawtooth', f, t, e, g, 6); return; }
    case 'wah': {
      const bp = ffilt(c, 'bandpass', 500, 4, out), [g, e] = fheld(c, bp, t, 0.02, v * 0.9, d, 0.1);
      bp.frequency.setValueAtTime(500, t); bp.frequency.linearRampToValueAtTime(1800, t + Math.max(0.05, d));
      fosc(c, 'sawtooth', f, t, e, g); return;
    }
    case 'vibe': { fosc(c, 'sine', f, t, t + 1.3, fhit(c, out, t, v * 0.6, 1.2)); fosc(c, 'sine', f * 4, t, t + 0.4, fhit(c, out, t, v * 0.12, 0.3)); return; }
    case 'xylo': { fosc(c, 'sine', f, t, t + 0.4, fhit(c, out, t, v * 0.6, 0.35)); fosc(c, 'sine', f * 3.93, t, t + 0.15, fhit(c, out, t, v * 0.15, 0.1)); return; }
    case 'steel': { fosc(c, 'sine', f, t, t + 0.7, fhit(c, out, t, v * 0.6, 0.6)); fosc(c, 'sine', f * 2, t, t + 0.3, fhit(c, out, t, v * 0.2, 0.25)); fosc(c, 'sine', f * 3.01, t, t + 0.2, fhit(c, out, t, v * 0.1, 0.15)); return; }
    case 'kick': { const o = fosc(c, 'sine', 150, t, t + 0.45, fhit(c, out, t, v * 1.2, 0.4)); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); return; }
    case 'tom': { const o = fosc(c, 'sine', f * 2, t, t + 0.35, fhit(c, out, t, v * 0.7, 0.3)); o.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.2); return; }
    case 'clap': { for (const dt of [0, 0.012, 0.024]) fhiss(c, noise, t + dt, t + dt + 0.1, ffilt(c, 'bandpass', 1200, 1.5, fhit(c, out, t + dt, v * 0.5, 0.08))); return; }
    case 'hat': { fhiss(c, noise, t, t + 0.06, ffilt(c, 'highpass', 7000, 0.7, fhit(c, out, t, v * 0.25, 0.05))); return; }
    case 'open': { fhiss(c, noise, t, t + 0.4, ffilt(c, 'highpass', 7000, 0.7, fhit(c, out, t, v * 0.25, 0.35))); return; }
    case 'snare': { fhiss(c, noise, t, t + 0.2, ffilt(c, 'bandpass', 1800, 0.8, fhit(c, out, t, v * 0.6, 0.18))); fosc(c, 'triangle', 185, t, t + 0.1, fhit(c, out, t, v * 0.4, 0.08)); return; }
  }
}
// Renders full chunk j: the notes of the window, kept from j*CH.
// A song with its own render plays slices of it in place of the page mix.
const renders = new Map<string, Promise<AudioBuffer | null>>();
function loadRender(url: string): Promise<AudioBuffer | null> {
  if (!renders.has(url)) renders.set(url, fetch(url).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(2, 1, 44100).decodeAudioData(b)).catch(() => null));
  return renders.get(url)!;
}
async function renderFull(song: LoadedSong, j: number, rate: number): Promise<FullChunk> {
  if (song.mp3) {
    const buf = await loadRender(song.mp3);
    if (!buf) return {};
    const sr = buf.sampleRate, a = Math.min(buf.length, Math.round(j * CH * sr)), b = Math.min(buf.length, Math.round((j + 1) * CH * sr));
    const L = new Float32Array(Math.round(CH * sr)), R = new Float32Array(L.length);
    L.set(buf.getChannelData(0).subarray(a, b)); R.set(buf.getChannelData(buf.numberOfChannels > 1 ? 1 : 0).subarray(a, b));
    return { AL: L, AR: R, rate: sr };
  }
  const from = j * CH, all = song.all, K = await loadKit(song.kit);
  let pre = 1.5;
  for (const n of all) { if (n.t >= from) break; if (n.e > from) pre = Math.max(pre, from - n.t + 0.1); }
  pre = Math.min(pre, 15);
  const t0 = from - pre, c = new OfflineAudioContext(2, Math.ceil((CH + pre) * rate), rate);
  const noise = c.createBuffer(1, rate, rate), nd = noise.getChannelData(0);
  for (let i = 0, x = 1; i < nd.length; i++) { x = (x * 16807) % 2147483647; nd[i] = x / 1073741823.5 - 1; }
  const master = c.createGain(); master.gain.value = FULL_GAIN; master.connect(c.destination);
  const buses = new Map<string, StereoPannerNode>();
  let lo = 0, hi = all.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (all[m].t < t0) lo = m + 1; else hi = m; }
  for (let i = lo; i < all.length && all[i].t < from + CH; i++) {
    const n = all[i], ins = song.full?.[n.tr] || FULL[n.tr];
    if (!ins) continue;
    if (!buses.has(n.tr)) {
      // A track takes the volume set on its mini; the change reaches the full mix within a chunk or two.
      const p = c.createStereoPanner(), v = c.createGain(), m = song.trackPart?.[n.tr];
      p.pan.value = ins[1]; v.gain.value = m === -1 ? tape?.mainVol ?? MAIN_START : m == null ? 1 : tape?.vol[m] ?? 1;
      p.connect(v); v.connect(master); buses.set(n.tr, p);
    }
    if (ins[0] === 'sample') { if (K) sampleNote(c, buses.get(n.tr)!, K, ins, n.k, n.v, n.t - t0, n.e - n.t, song.off ?? 36); }
    else fullNote(c, buses.get(n.tr)!, noise, ins[0], n.k, n.v, n.t - t0, n.e - n.t);
  }
  const buf = await c.startRendering(), a = Math.round(pre * rate);
  return { AL: buf.getChannelData(0).slice(a), AR: buf.getChannelData(1).slice(a), rate };
}
// The full mix keeps two chunks ahead while sound is on.
function feedFull(j: number) {
  const me = tape!;
  if (!sound.on) return;
  for (let i = j; i <= j + 2 && i * CH < me.song!.dur; i++) {
    if (me.full.has(i)) continue;
    me.full.set(i, {});
    renderFull(me.song!, i, me.rate).then(ch => { if (tape !== me) return; me.full.set(i, ch); if (ch.AL) level(me, 'm', Math.sqrt(meanSq(ch.AL, ch.AR!))); playChunk(i, true); });
  }
  for (const i of me.full.keys()) if (i < j - 1) me.full.delete(i);
}
// Two buses: the scope voice and the full mix; O crossfades their gains.
function tapeBus(ac: AudioContext, full: boolean) {
  if (tape!.bus?.ac !== ac) {
    const scope = ac.createGain(), mix = ac.createGain();
    scope.gain.value = tape!.fullOn ? 0 : 1; mix.gain.value = tape!.fullOn ? 1 : 0;
    // A low shelf lifts the bass of both, BASS_DB below about 150 Hz.
    const shelf = (to: AudioNode) => { const f = ac.createBiquadFilter(); f.type = 'lowshelf'; f.frequency.value = 150; f.gain.value = BASS_DB; f.connect(to); return f; };
    // Each path has a level gain that evens loudness across songs.
    const sNorm = ac.createGain(), mNorm = ac.createGain();
    sNorm.gain.value = tape!.norm?.s ?? 1; mNorm.gain.value = tape!.norm?.m ?? 1;
    scope.connect(sNorm); mix.connect(mNorm);
    sNorm.connect(shelf(tapeIn(ac))); mNorm.connect(shelf(ensureChain(ac).in));
    tape!.bus = { ac, scope, mix, sNorm, mNorm };
  }
  return full ? tape!.bus.mix : tape!.bus.scope;
}
function toggleFull() {
  if (!tape?.t0) return;
  tape.fullOn = !tape.fullOn;
  paintHud();
  const B = tape.bus, ac = B?.ac;
  if (!ac) return;
  const at = ac.currentTime, T = reduced() ? 0.05 : FULL_FADE;
  for (const [g, to] of [[B.scope.gain, tape.fullOn ? 0 : 1], [B.mix.gain, tape.fullOn ? 1 : 0]] as [AudioParam, number][]) {
    g.cancelScheduledValues(at); g.setValueAtTime(g.value, at); g.linearRampToValueAtTime(to, at + T);
  }
}

/* ---------- the beam's signal ---------- */
// Traces crossfade like the voices; each one knows its own shape.
let traces: Trace[] = [];
const weight = (v: Trace, t: number) => clamp((t - v.born) / FADE) * (v.dieAt ? clamp(1 - (t - v.dieAt) / FADE) : 1);
// Every change of shape goes through here: the beam and the voice follow.
function changed({ first = false } = {}) {
  endTape();
  const t = now();
  traces.forEach(v => { if (!v.dieAt) v.dieAt = t; });
  const born = first ? t - FADE : t;
  if (mode === 'pen' && pen) traces.push({ kind: 'pen', s: pen, perim: pen.perim, born, dieAt: 0 });
  if (mode === 'knot' && knot) traces.push({ kind: 'knot', a: knot.a, b: knot.b, perim: knotPerim(knot), born, dieAt: 0 });
  // Clear does nothing on an empty face.
  const clearBtn = ui.action('clear');
  if (clearBtn) clearBtn.disabled = mode === 'pen' ? !pen : !knot;
  paintHud();
  dirty = true; sync();
  poke();
}

/* ---------- phosphors ---------- */
// Flash and glow colours, fast and slow decay, the slow share and gains.
const lin = (c: Vec3) => oklchLinear(...c).map(x => Math.max(0, x));
const PHOS = [
  { name: 'P31 GREEN', flash: lin([0.9, 0.21, 145]), glow: lin([0.6, 0.17, 150]), tf: 0.045, ts: 0.4, slow: 0.12, gain: [1, 0.9, 0.34] },
  { name: 'P7 RADAR', flash: lin([0.88, 0.1, 250]), glow: lin([0.8, 0.17, 105]), tf: 0.03, ts: 1.5, slow: 0.05, gain: [0.9, 0.7, 0.3] },
  { name: 'P3 AMBER', flash: lin([0.86, 0.15, 72]), glow: lin([0.6, 0.17, 52]), tf: 0.05, ts: 0.35, slow: 0.12, gain: [1, 0.9, 0.34] },
  { name: 'P4 WHITE', flash: lin([0.95, 0.03, 240]), glow: lin([0.62, 0.09, 258]), tf: 0.05, ts: 0.28, slow: 0.1, gain: [1, 0.9, 0.3] },
  // Six more classic phosphors: colour from the tube type, decay from its persistence.
  { name: 'P1 GREEN', flash: lin([0.88, 0.2, 135]), glow: lin([0.62, 0.17, 140]), tf: 0.05, ts: 0.6, slow: 0.15, gain: [1, 0.9, 0.34] },
  { name: 'P2 TEAL', flash: lin([0.9, 0.14, 175]), glow: lin([0.65, 0.13, 170]), tf: 0.06, ts: 1.2, slow: 0.2, gain: [1, 0.9, 0.34] },
  { name: 'P11 BLUE', flash: lin([0.82, 0.15, 255]), glow: lin([0.5, 0.17, 262]), tf: 0.03, ts: 0.2, slow: 0.08, gain: [1, 0.9, 0.3] },
  { name: 'P19 ORANGE', flash: lin([0.85, 0.16, 60]), glow: lin([0.6, 0.16, 45]), tf: 0.06, ts: 2, slow: 0.2, gain: [1, 0.9, 0.34] },
  { name: 'P22 RED', flash: lin([0.75, 0.2, 28]), glow: lin([0.5, 0.18, 25]), tf: 0.04, ts: 0.3, slow: 0.1, gain: [1, 0.9, 0.34] },
  { name: 'P39 LONG', flash: lin([0.9, 0.18, 140]), glow: lin([0.7, 0.16, 140]), tf: 0.08, ts: 2.5, slow: 0.25, gain: [1, 0.9, 0.34] },
];
// P2 TEAL is the scope's standard colour.
const PHOS_DEFAULT = PHOS.findIndex(p => p.name === 'P2 TEAL');
const savedPhos = store.get(PHOS_KEY);
phos = savedPhos === null ? PHOS_DEFAULT : clamp(Math.floor(Number(savedPhos) || 0), 0, PHOS.length - 1);
// The tube bulges a little; the pointer maps through the same curve.
const WARP = 0.045;
// Colour fringing grows with distance from the centre.
const FRINGE = 0.011;

/* ---------- shaders ---------- */
const QUAD_VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
// Afterglow: each channel fades at its own rate.
const DECAY = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uDecay; uniform float uEps;
${FLASHGUARD}
void main() { o = vec4(fgSafe(vec3(max(texture(uSrc, vUv).rg * uDecay - uEps, 0.0), 0.0)).xy, 0.0, 1.0); }`;
// Ghosting, after Sonar: the face keeps the brighter of now and a fading past.
// It leaves a soft trail and evens out flicker between frames.
const GHOST = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc, uOld; uniform float uK;
${FLASHGUARD}
void main() { o = vec4(fgSafe(vec3(max(texture(uSrc, vUv).rg, texture(uOld, vUv).rg * uK), 0.0)).xy, 0.0, 1.0); }`;
// One quad per sample step; it covers the segment plus the beam's spread.
const BEAM_VS = `#version 300 es
in vec2 aCorner; in vec4 aSeg; in float aE;
uniform vec2 uRes; uniform float uSigma;
out vec2 vP; flat out vec4 vSeg; flat out float vE;
void main() {
  vec2 a = aSeg.xy, b = aSeg.zw, d = b - a;
  float l = length(d);
  vec2 u = l > 1e-4 ? d / l : vec2(1.0, 0.0), n = vec2(-u.y, u.x);
  float r = uSigma * 4.0;
  vec2 p = (aCorner.x < 0.0 ? a - u * r : b + u * r) + n * aCorner.y * r;
  vP = p; vSeg = aSeg; vE = aE;
  gl_Position = vec4(p / uRes * 2.0 - 1.0, 0.0, 1.0);
}`;
// A gaussian spot swept along the segment: the exposure integrates exactly.
// A short segment holds the same energy, so slow beams burn brighter.
// The spot falls to zero at the quad's side, so a hot spot shows no edge.
const BEAM_FS = `#version 300 es
precision highp float;
in vec2 vP; flat in vec4 vSeg; flat in float vE;
uniform float uSigma; uniform vec2 uW;
out vec4 o;
float erf1(float x) {
  float s = sign(x); x = abs(x);
  float t = 1.0 + x * (0.278393 + x * (0.230389 + x * (0.000972 + x * 0.078108)));
  t *= t; t *= t;
  return s - s / t;
}
void main() {
  vec2 a = vSeg.xy, d = vSeg.zw - a;
  float l = length(d);
  vec2 u = l > 1e-4 ? d / l : vec2(1.0, 0.0);
  float len = max(l, 0.05 * uSigma);
  vec2 w = vP - a;
  float s = dot(w, u), perp2 = max(dot(w, w) - s * s, 0.0);
  float k = 0.70710678 / uSigma;
  float along = erf1((len - s) * k) + erf1(s * k);
  float side = max(exp(-perp2 / (2.0 * uSigma * uSigma)) - 3.3546e-4, 0.0);
  float e = vE / len * side * along / (5.0132565 * uSigma);
  o = vec4(e * uW, 0.0, 0.0);
}`;
// Four bilinear taps average a four by four block.
// A soft knee caps hot light at about six, the level of a bright line.
const DOWN = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uTexel, uGain;
${FLASHGUARD}
vec2 knee(vec2 x) { vec2 q = x * uGain / 6.0; q *= q; return x * inversesqrt(sqrt(1.0 + q * q)); }
// The guard keeps broken light out of the bloom.
vec2 tap(vec2 d) { return knee(fgSafe(vec3(texture(uSrc, vUv + uTexel * d).rg, 0.0)).xy); }
void main() {
  vec2 s = tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0))
         + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0));
  o = vec4(s * 0.25, 0.0, 1.0);
}`;
// A true gaussian, one axis per pass, so a halo is round at any brightness.
// uTaps holds the offset and weight of the centre tap, then of each tap pair.
const BLUR = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uDir; uniform vec2 uTaps[9];
void main() {
  vec2 s = texture(uSrc, vUv).rg * uTaps[0].y;
  for (int i = 1; i < 9; i++) s += (texture(uSrc, vUv + uDir * uTaps[i].x).rg + texture(uSrc, vUv - uDir * uTaps[i].x).rg) * uTaps[i].y;
  o = vec4(s, 0.0, 1.0);
}`;
// The bloom kernel: sigma 3.9 bloom texels, out to four sigma.
// Each bilinear tap merges two texels, so 17 taps cover 33 texels.
const BLOOM_TAPS = (() => {
  const S = 3.9, w = (i: number) => Math.exp(-i * i / (2 * S * S)), t = [0, w(0)];
  for (let i = 1; i < 16; i += 2) { const a = w(i), b = w(i + 1); t.push(i + b / (a + b), a + b); }
  let sum = t[1];
  for (let i = 3; i < t.length; i += 2) sum += 2 * t[i];
  return new Float32Array(t.map((v, i) => (i % 2 ? v / sum : v)));
})();
// The screen: one bulged tube face behind dusty glass.
// The beam and the HUD both emit through fringe, grille and scanlines.
const SCREEN = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uAccum, uBloom, uHud, uGlass;
uniform vec2 uRes;
uniform float uDpr, uTime, uWarp, uFringe, uPower;
uniform vec3 uFlash, uGlow, uGain, uTint;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
// Barrel curvature: the face bulges, so the content squeezes to the edges.
vec2 warp(vec2 uv) {
  vec2 as = vec2(uRes.x / uRes.y, 1.0), c = (uv - 0.5) * as;
  return c * (1.0 + uWarp * dot(c, c)) / as + 0.5;
}
vec3 phosphor(vec2 uv) {
  vec2 e = texture(uAccum, uv).rg;
  float a = 1.0 - exp(-e.r * uGain.x), b = 1.0 - exp(-e.g * uGain.y);
  float hot = 1.0 - exp(-e.r * uGain.x * 0.08);
  return uFlash * a + uGlow * b + vec3(0.9, 0.95, 1.0) * hot * hot * 0.9;
}
void main() {
  vec2 uv0 = gl_FragCoord.xy / uRes, uv = warp(uv0);
  // Power-on: a dot opens to a line, then the raster opens to full height.
  vec2 open = vec2(max(0.002, smoothstep(0.0, 0.3, uPower)), max(0.002, smoothstep(0.22, 0.78, uPower)));
  uv = (uv - 0.5) / open + 0.5;
  // Past the edge of the warped face the tube is black.
  vec2 edge = min(uv, 1.0 - uv) * uRes;
  float inside = clamp(min(edge.x, edge.y) / (2.0 * uDpr), 0.0, 1.0);

  // Each colour lands a little apart, more so away from centre.
  vec2 ca = (uv - 0.5) * uFringe + vec2(0.7 * uDpr / uRes.x, 0.0);
  vec3 beam = vec3(phosphor(uv + ca).r, phosphor(uv).g, phosphor(uv - ca).b);
  vec3 hud = vec3(texture(uHud, uv + ca * 1.4).r, texture(uHud, uv).r, texture(uHud, uv - ca * 1.4).r) * uTint;
  // Where the HUD's blue exceeds its green, the art dims the beam.
  vec4 hv = texture(uHud, uv);
  float cover = clamp(hv.b - hv.g, 0.0, 1.0);
  vec3 light = beam * (1.0 - cover) + hud;

  // Aperture grille and scanlines follow the bulged raster.
  vec2 pw = uv * uRes;
  float m = floor(mod(pw.x / max(1.0, floor(uDpr + 0.5)), 3.0));
  vec3 grille = vec3(m == 0.0, m == 1.0, m == 2.0) * 0.75 + 0.42;
  float lum = clamp(dot(light, vec3(0.3, 0.6, 0.1)), 0.0, 1.0);
  float sy = fract(pw.y / (3.0 * uDpr)) - 0.5, sw = mix(0.2, 0.52, lum);
  light *= grille * exp(-sy * sy / (sw * sw)) * 1.55;

  // Halation: the beam's bloom and a wide halo round the HUD.
  vec2 bl = texture(uBloom, uv).rg;
  vec3 halo = (uFlash * (1.0 - exp(-bl.r * uGain.x)) + uGlow * (1.0 - exp(-bl.g * uGain.y))) * uGain.z * (1.0 - 0.85 * cover);
  halo += uTint * (textureLod(uHud, uv, 3.5).r * 0.3 + textureLod(uHud, uv, 5.5).r * 0.18);

  // Unlit phosphor is a dim grey-green with the grille just visible.
  vec3 col = vec3(0.010, 0.013, 0.012) * mix(vec3(1.0), grille, 0.5);
  // A faint band rolls down the raster.
  float roll = exp(-pow((fract(uv0.y + uTime * 0.07) - 0.5) * 9.0, 2.0)) * 0.03;
  col += light * (1.0 + roll) + halo * (1.0 + roll);

  // Smudges on the glass spread the halo; dust blocks light and catches it.
  vec2 gl2 = texelFetch(uGlass, ivec2(gl_FragCoord.xy), 0).rg;
  float du = gl2.r, sm = gl2.g;
  float glowLum = dot(halo, vec3(0.3, 0.6, 0.1));
  col += halo * sm * 1.1 + vec3(0.006, 0.007, 0.007) * sm;
  col = col * (1.0 - 0.5 * du) + du * (0.008 + 0.7 * glowLum) * vec3(0.9, 0.9, 0.85);

  // The corners fall off; a broad dull sheen sits high on the left.
  vec2 c = (uv0 - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  col *= 1.0 - 0.38 * smoothstep(0.25, 1.1, dot(c, c));
  col += (1.0 - smoothstep(0.0, 0.85, length((uv0 - vec2(0.22, 0.86)) * vec2(0.8, 1.5)))) * 0.008;
  col *= 1.0 + 0.012 * sin(uTime * 113.0);
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.006;
  col *= inside * (1.0 + 3.0 * (1.0 - smoothstep(0.55, 1.0, uPower)));
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  o = vec4(col, 1.0);
}`;
// The glass: dust in red, smudges in green; it renders once per layout.
const GLASS = `#version 300 es
precision highp float;
out vec4 o;
uniform float uDpr;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
// Specks of dust and a few soft motes sit on the glass, in CSS pixels.
float dust(vec2 p) {
  vec2 c = floor(p / 7.0);
  float d = 0.0;
  if (hash(c) > 0.94) {
    vec2 o = vec2(hash(c + 3.1), hash(c + 7.7)) * 7.0;
    float r = 0.45 + 1.1 * hash(c + 1.3);
    d += (1.0 - smoothstep(r * 0.4, r, length(p - c * 7.0 - o))) * (0.35 + 0.65 * hash(c + 9.2));
  }
  vec2 c2 = floor(p / 53.0);
  if (hash(c2 + 17.0) > 0.82) {
    vec2 o = vec2(hash(c2 + 5.3), hash(c2 + 2.9)) * 53.0;
    float r = 2.0 + 4.0 * hash(c2 + 8.1);
    d += (1.0 - smoothstep(0.0, r, length(p - c2 * 53.0 - o))) * 0.3;
  }
  return d;
}
float smudge(vec2 p) {
  float n = vnoise(p / 190.0) * 0.6 + vnoise(p / 64.0) * 0.28 + vnoise(p / 21.0) * 0.12;
  return smoothstep(0.56, 0.86, n);
}
void main() {
  vec2 css = gl_FragCoord.xy / uDpr;
  o = vec4(clamp(dust(css), 0.0, 1.0), smudge(css), 0.0, 1.0);
}`;
const SCREEN_VS = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

function program(vs: string, fs: string, attrs: string[]): Prog {
  const p = gl.createProgram()!;
  ([[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]).forEach(([type, src]) => {
    const sh = gl.createShader(type)!; gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); fail(); }
    gl.attachShader(p, sh);
  });
  attrs.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); fail(); }
  const u: Record<string, WebGLUniformLocation | null> = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const name = gl.getActiveUniform(p, i)!.name; u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}
const P = {
  decay: program(QUAD_VS, DECAY, ['aPos']),
  ghost: program(QUAD_VS, GHOST, ['aPos']),
  beam: program(BEAM_VS, BEAM_FS, ['aCorner', 'aSeg', 'aE']),
  down: program(QUAD_VS, DOWN, ['aPos']),
  blur: program(QUAD_VS, BLUR, ['aPos']),
  screen: program(SCREEN_VS, SCREEN, ['aPos']),
  glass: program(SCREEN_VS, GLASS, ['aPos']),
};

const quadVao = gl.createVertexArray();
gl.bindVertexArray(quadVao);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

// Segment data: a then b in pixels, then energy.
const MAXSEG = 18000;
const inst = new Float32Array(MAXSEG * 5);
const beamVao = gl.createVertexArray();
gl.bindVertexArray(beamVao);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const instBuf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
gl.enableVertexAttribArray(1);
gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0);
gl.vertexAttribDivisor(1, 1);
gl.enableVertexAttribArray(2);
gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
gl.vertexAttribDivisor(2, 1);
gl.bindVertexArray(null);

/* ---------- targets ---------- */
function target(w: number, h: number): Target {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  if (FLOAT) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, fb, w, h };
}
const drop = (t: { tex: WebGLTexture; fb: WebGLFramebuffer }) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); };
const clearAcc = () => acc.forEach(a => { gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); });

/* ---------- the HUD: graticule, readouts and hints, all lit in phosphor ---------- */
// The art's marks, darkest first.
// The scopes start to fade ART_LEAD seconds before the art; all edges ease.
const RAMP = ' .:-=+*#%@', ART_LEAD = 1, ART_IN = 1.8, ART_OUT = 2.2;
const ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
// The art's look at song time s: opacity, scope dimming and block size; null when off.
// The blocks step from 12 cells down to 1 as it comes in.
function artLook(s: number) {
  const A = tape!.song!.art!, u = s - A.at, end = ART_IN + A.hold;
  if (u < -ART_LEAD || u > end + ART_OUT) return null;
  const out = 1 - ease((u - end) / ART_OUT), p = clamp(u / ART_IN);
  const dim = u < end ? ease((u + ART_LEAD) / (ART_LEAD + ART_IN * 0.5)) : out;
  if (reduced()) return { a: u < 0 ? 0 : out, dim, block: 1 };
  const steps = [12, 10, 8, 6, 5, 4, 3, 2, 1];
  return { a: u < 0 ? 0 : u < ART_IN ? ease(p) : out, dim, block: steps[Math.min(steps.length - 1, Math.floor(p * steps.length))] };
}
// How far the scopes fade under a song's art, 0 to 1.
function artDim(t: number) {
  if (!tape?.song?.art || !tape.t0) return 0;
  return artLook(t - tape.t0)?.dim ?? 0;
}
// The HUD repaints every frame while the art or the scopes move, and once at each edge.
let artKey = '';
function artMoving(t: number) {
  const A = tape?.song?.art;
  if (!A || !tape!.t0) return false;
  const u = t - tape!.t0 - A.at, end = ART_IN + A.hold;
  const ramp = (u >= -ART_LEAD && u < ART_IN) || (u > end && u < end + ART_OUT);
  const key = u < -ART_LEAD ? 'pre' : u > end + ART_OUT ? 'post' : ramp ? 'ramp' : 'hold';
  if (key !== artKey) { artKey = key; return true; }
  return ramp;
}
// A 2D canvas holds grey levels; the screen shader turns them into light.
const hud = document.createElement('canvas'), hctx = hud.getContext('2d')!;
const hudTex = gl.createTexture();
const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const noteOf = (f: number) => { const n = Math.round(69 + 12 * Math.log2(f / 440)); return `${NOTES[(n % 12 + 12) % 12]}${Math.floor(n / 12) - 1}`; };
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
// Each hint shows until its gesture has been used once.
const taught = { pen: false, knot: false };
const grey = (v: number) => `rgb(${Math.round(v * 255)} ${Math.round(v * 255)} ${Math.round(v * 255)})`;
const FINE = matchMedia('(pointer: fine)');
// A keycap is a hairline box round a key name, lit dimmer than the text.
function measureCap(g: CanvasRenderingContext2D, key: string, size: number) {
  g.font = `700 ${size}px ${MONO}`;
  return g.measureText(key).width + 8;
}
function keycap(g: CanvasRenderingContext2D, key: string, x: number, y: number, size: number) {
  const fill = g.fillStyle, font = g.font, w = measureCap(g, key, size), hgt = size + 6;
  g.strokeStyle = grey(0.42); g.lineWidth = 1;
  g.strokeRect(Math.round(x) + 0.5, Math.round(y - 2) + 0.5, Math.round(w), hgt);
  g.fillStyle = grey(0.55); g.textBaseline = 'top';
  g.fillText(key, x + 4, y + 1);
  g.fillStyle = fill; g.font = font;
  return w;
}
// Content space to screen space: the inverse of the shader's warp.
function unwarp(x: number, y: number): Vec2 {
  const w = canvas.clientWidth, h = canvas.clientHeight, as = w / h;
  const tx = (x / w - 0.5) * as, ty = 0.5 - y / h;
  let sx = tx, sy = ty;
  for (let i = 0; i < 6; i++) { const f = 1 + WARP * (sx * sx + sy * sy); sx = tx / f; sy = ty / f; }
  return [(sx / as + 0.5) * w, (0.5 - sy) * h];
}
// A clear button covers a tag where the bulge shows it on screen.
function placeTag(el: HTMLElement, x: number, y: number, tw: number, th: number) {
  const [x0, y0] = unwarp(x - 8, y - 6), [x1, y1] = unwarp(x + tw + 8, y + th + 6);
  Object.assign(el.style, { left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` });
}
function paintHud() {
  if (!acc.length) return;
  const w = canvas.clientWidth, h = canvas.clientHeight, g = hctx, d = cssDiv, [cx, cy] = cssC;
  if (hud.width !== canvas.width || hud.height !== canvas.height) { hud.width = canvas.width; hud.height = canvas.height; }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  // Graticule: faint lines, cut centre bars with fine ticks, bright corner brackets.
  g.fillStyle = grey(0.075);
  for (let i = -Math.ceil(cx / d) - 1; i <= Math.ceil(cx / d) + 1; i++) g.fillRect(Math.round(cx + i * d) - 0.5, 0, 1, h);
  for (let j = -Math.ceil(h / d) - 1; j <= Math.ceil(h / d) + 1; j++) g.fillRect(0, Math.round(cy + j * d) - 0.5, w, 1);
  const t = clamp(d * 0.07, 2.5, 5), gap = Math.max(3, t);
  g.fillStyle = grey(0.3);
  for (let i = -5; i < 5; i++) {
    const a = i * d + gap / 2, b = (i + 1) * d - gap / 2;
    g.fillRect(cx + a, cy - t / 2, b - a, t);
    g.fillRect(cx - t / 2, cy + a, t, b - a);
    for (let k = 1; k < 5; k++) {
      const s = (i + k / 5) * d, tl = d * 0.12;
      g.fillRect(cx + s - 0.5, cy - tl, 1, 2 * tl);
      g.fillRect(cx - tl, cy + s - 0.5, 2 * tl, 1);
    }
  }
  // While a song with minis plays, each mini gets a thin round bezel.
  const ba = bezelAlpha(now());
  if (ba > 0) {
    const tn = now();
    g.lineWidth = 1;
    bezel.pos.slice(0, bezel.n).forEach(([mx, my], m) => {
      const a = miniAlpha(m, tn);
      if (!a) return;
      // The mini blacks out the graticule inside it, then draws its bezel.
      g.beginPath(); g.arc(cx + mx * d, cy - my * d, MINI_R * d * 1.1, 0, TAU);
      g.fillStyle = `rgba(0, 0, 0, ${a})`; g.fill();
      g.strokeStyle = grey(0.35 * a); g.stroke();
      // The hovered mini wears a very faint glow ring just outside its bezel.
      if (tape?.hover === m) {
        g.save(); g.shadowColor = grey(0.5 * a); g.shadowBlur = d * 0.25;
        g.beginPath(); g.arc(cx + mx * d, cy - my * d, MINI_R * d * 1.1 + 3, 0, TAU);
        g.strokeStyle = grey(0.22 * a); g.lineWidth = 2; g.stroke(); g.restore(); g.lineWidth = 1;
      }
      // A silent mini shows a steady dot at its centre, on the HUD, so no flare elsewhere moves it.
      if (tape?.quiet?.[m] === '1') { g.beginPath(); g.arc(cx + mx * d, cy - my * d, Math.max(1.5, d * 0.035), 0, TAU); g.fillStyle = grey(0.6 * a); g.fill(); }
      // The volume: a thick arc inside the bezel, clockwise from the top; full ring at full volume.
      const vol = tape?.vol?.[m] ?? 1, hot = tape && tn - (tape.volT?.[m] ?? -9) < 1.5, lw = Math.max(2.5, d * 0.07);
      if (vol > 0.001) {
        g.beginPath(); g.arc(cx + mx * d, cy - my * d, MINI_R * d * 1.1 - lw / 2 - 1, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, vol));
        g.lineWidth = lw; g.strokeStyle = grey((hot ? 0.75 : 0.28) * a); g.stroke();
        // A boost past 100 % draws a second, brighter ring just inside the first.
        if (vol > 1.001) {
          g.beginPath(); g.arc(cx + mx * d, cy - my * d, MINI_R * d * 1.1 - lw * 1.5 - 2, -Math.PI / 2, -Math.PI / 2 + TAU * (vol - 1) / 0.5);
          g.strokeStyle = grey((hot ? 0.95 : 0.45) * a); g.stroke();
        }
        g.lineWidth = 1;
      }
    });
    // The song's title and artist run up the right edge of the face, turned a quarter.
    const song = tape?.song;
    if (song?.title) {
      const fs = Math.round(clamp(d * 0.34, 12, 18));
      g.save(); g.translate(cx + 6.6 * d, cy); g.rotate(-Math.PI / 2);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `800 ${fs}px B612, system-ui, sans-serif`; g.fillStyle = grey(0.8 * ba);
      g.fillText(song.title.toUpperCase(), 0, -fs * 0.6);
      g.font = `700 ${Math.max(10, fs - 3)}px ${MONO}`; g.fillStyle = grey(0.55 * ba);
      g.fillText(song.artist.toUpperCase(), 0, fs * 0.7);
      if (song.year) { g.fillStyle = grey(0.42 * ba); g.fillText(`${song.year} · ${song.label}`.toUpperCase(), 0, fs * 1.8); }
      g.restore();
      // A song's aside runs up the left edge, small, turned the same way.
      if (song.aside) {
        g.save(); g.translate(cx - 6.6 * d, cy); g.rotate(-Math.PI / 2);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `700 ${Math.max(10, fs - 3)}px ${MONO}`; g.fillStyle = grey(0.55 * ba);
        g.fillText(song.aside, 0, 0);
        g.restore();
      }
    }
    // The main voice's volume: a horizontal bar under the main figure, filled from the left.
    if (tape?.t0) {
      const bw = 3.2 * d, bh = Math.max(2.5, d * 0.07), bx = cx - bw / 2, by = cy + 2.85 * d, mv = tape.mainVol ?? 1, hot = tn - (tape.mainVolT ?? -9) < 1.5;
      g.fillStyle = grey(0.12 * ba); g.fillRect(bx, by, bw, bh);
      g.fillStyle = grey((hot ? 0.75 : 0.32) * ba); g.fillRect(bx, by, bw * mv, bh);
    }
    // Each mini's readout sits outside the ring: above, below, or to the side.
    // The main voice reads out under its figure, above its volume bar.
    if (tape?.reads) {
      const fs = Math.round(clamp(d * 0.34, 12, 18)), gap = 0.2 * d + fs * 0.6;
      g.font = `700 ${fs}px ${MONO}`; g.textBaseline = 'middle';
      tape.reads.forEach((txt, m) => {
        if (!txt && !(m < bezel.n && tn - (tape!.volT?.[m] ?? -9) < 1.5) && !(m === bezel.n && tn - (tape!.mainVolT ?? -9) < 1.5)) return;
        if (m === bezel.n) {
          // While its volume moves, the main voice reads out in dB.
          if (tn - (tape!.mainVolT ?? -9) < 1.5) { const v = tape!.mainVol ?? 1; txt = v < 0.001 ? 'MUTE' : `${(20 * Math.log10(v)).toFixed(0)} dB`; }
          if (txt) { g.fillStyle = grey(0.85 * ba); g.textAlign = 'center'; g.fillText(`▸ ${txt}`, cx, cy + 2.5 * d); }
          return;
        }
        g.fillStyle = grey(0.8 * miniAlpha(m, tn));
        // While its volume moves, a mini reads out in dB.
        if (tn - (tape!.volT?.[m] ?? -9) < 1.5) { const v = tape!.vol[m] ?? 1; txt = v < 0.001 ? 'MUTE' : `${(20 * Math.log10(v)).toFixed(0)} dB`; }
        const [mx, my] = bezel.pos[m], ex = MINI_R * 1.1 * d, x = cx + mx * d, y = cy - my * d;
        if (my === 4) { g.textAlign = 'center'; g.fillText(txt, x, y - ex - gap); }
        // The bottom corners read out to the side; the rest of the bottom row reads below.
        else if (my === -4 && Math.abs(mx) < 4) { g.textAlign = 'center'; g.fillText(txt, x, y + ex + gap); }
        else { g.textAlign = mx < 0 ? 'right' : 'left'; g.fillText(txt, x + (mx < 0 ? -1 : 1) * (ex + 0.15 * d), y); }
      });
    }
  }
  // A song's art pixelates in at art.at seconds, holds art.hold seconds and fades.
  const song = tape?.song, art = song?.art && tape!.t0 ? artLook(now() - tape!.t0) : null;
  if (art) {
    const R = song!.art!.rows, cols = Math.max(...R.map(r => r.length)), cw = 9.6 * d / cols, b = art.block;
    g.font = `700 100px ${MONO}`;
    const fs = 100 * cw / g.measureText('M').width;
    g.font = `700 ${fs}px ${MONO}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    const x0 = cx - cols * cw / 2, y0 = cy - R.length * cw;
    // The blue channel covers the face: the screen pass dims the beam by it.
    // Both passes add light, so the HUD under them stays.
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = `rgb(0 0 ${Math.round(255 * art.dim)})`; g.fillRect(0, 0, w, h);
    // Each level draws in its own pass: denser marks are brighter.
    // The marks are red only; the screen reads light from red.
    const lv = R.map((_, y) => Array.from({ length: cols }, (_, x) => {
      // A coarse block shows one mark: the mean level of its cells.
      const by = y - y % b, bx = x - x % b;
      let sum = 0, n = 0;
      for (let yy = by; yy < Math.min(R.length, by + b); yy++) for (let xx = bx; xx < Math.min(cols, bx + b); xx++) { sum += Math.max(0, RAMP.indexOf(R[yy][xx] ?? ' ')); n++; }
      return Math.round(sum / n);
    }));
    for (let L = 1; L < RAMP.length; L++) {
      g.fillStyle = `rgb(${Math.round(255 * art.a * (0.3 + 0.7 * L / 9))} 0 0)`;
      for (let y = 0; y < R.length; y++) {
        const row = lv[y].map(k => (k === L ? RAMP[k] : ' ')).join('');
        if (row.trim()) g.fillText(row, x0, y0 + (y + 0.5) * 2 * cw);
      }
    }
    g.globalCompositeOperation = 'source-over';
  }
  const arm = d * 0.55, bt = clamp(d * 0.09, 2.5, 5), e = 5 * d;
  g.fillStyle = grey(0.55);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = cx + sx * e, y = cy + sy * e;
    g.fillRect(sx < 0 ? x : x - arm, sy < 0 ? y : y - bt, arm, bt);
    g.fillRect(sx < 0 ? x : x - bt, sy < 0 ? y : y - arm, bt, arm);
  }
  // In Knot mode the face is a KG by KG picker with numbered edges.
  const big = Math.round(clamp(d * 0.5, 17, 28)), small = Math.round(clamp(d * 0.28, 11, 15));
  if (mode === 'knot' && !tape) {
    if (knot && picking) {
      g.fillStyle = grey(0.07);
      g.fillRect(cx + (-5 + KC * (pickCell[0] - 1)) * d, cy + (5 - KC * pickCell[1]) * d, KC * d, KC * d);
    }
    // The edge numbers light the picked cell, or the knot's own ratio.
    const lit = picking ? pickCell : knot ? [knot.a, knot.b] : [0, 0];
    g.font = `700 ${small}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    // A dense grid labels every second or third cell, and always the lit ones.
    const every = KG > 16 ? 3 : KG > 10 ? 2 : 1;
    for (let n = 1; n <= KG; n++) {
      if (n % every && n !== 1 && n !== lit[0] && n !== lit[1]) continue;
      const at = -5 + (n - 0.5) * KC;
      g.fillStyle = grey(lit[0] === n ? 0.85 : 0.32);
      g.fillText(String(n), cx + at * d, cy + 4.7 * d);
      g.fillStyle = grey(lit[1] === n ? 0.85 : 0.32);
      g.fillText(String(n), cx - 4.7 * d, cy - at * d);
    }
  }
  // Readouts: the mode on the left, the pitch and its note on the right.
  // They sit under the bar's top strip.
  const pad = 18, top = hudTop;
  g.textBaseline = 'top'; g.textAlign = 'left';
  g.fillStyle = grey(0.92); g.font = `800 ${big}px B612, system-ui, sans-serif`;
  const label = tape ? (tape.fullOn ? 'FULL' : 'TAPE') : mode === 'pen' ? 'PEN' : 'KNOT';
  g.fillText(label, pad, top);
  if (mode === 'knot' && knot && !tape) {
    const lw = g.measureText(`${label} `).width;
    g.font = `700 ${big}px ${MONO}`;
    g.fillText(`${knot.a}:${knot.b}`, pad + lw, top);
  }
  // In Knot mode the grid size reads out small after the ratio.
  if (mode === 'knot' && !tape) {
    const rw = g.measureText(knot ? `${label} ${knot.a}:${knot.b} ` : `${label} `).width + 6;
    g.font = `700 ${small}px ${MONO}`; g.fillStyle = grey(0.5);
    g.fillText(`${KG}×${KG}`, pad + rw, top + (big - small) * 0.6);
    g.fillStyle = grey(0.92);
  }
  // Two tappable tags sit under the mode: spin, then the phosphor.
  // A mouse screen adds each tag's key as a keycap.
  g.font = `700 ${small}px ${MONO}`;
  const tagY = [top + big + 8, top + big + small + 18], kc = small - 3;
  // The phosphor sits in Settings; the spin tag hides while a song plays.
  phosTag.hidden = true;
  spinTag.hidden = !!tape?.t0;
  if (!tape?.t0) {
    const spinTxt = reduced() ? '⟳ SPIN —' : spinOn ? '⟳ SPIN ON' : '⟳ SPIN OFF';
    g.fillStyle = grey(spinOn && !reduced() ? 0.85 : 0.45); g.fillText(spinTxt, pad, tagY[0]);
    let sw = g.measureText(spinTxt).width;
    if (FINE.matches && !reduced()) sw += 10 + keycap(g, 'SPACE', pad + sw + 10, tagY[0], kc);
    placeTag(spinTag, pad, tagY[0], sw, small);
    spinTag.setAttribute('aria-pressed', String(spinOn && !reduced()));
  }
  // While a song plays, a third tag switches the scope voice and the full mix.
  fullTag.hidden = !tape?.t0;
  if (tape?.t0) {
    const fy = tagY[0], ft = tape.fullOn ? '◑ FULL MIX' : '◑ SCOPE VOICE';
    g.fillStyle = grey(0.75); g.fillText(ft, pad, fy);
    let fw = g.measureText(ft).width;
    if (FINE.matches) fw += 10 + keycap(g, 'O', pad + fw + 10, fy, kc);
    placeTag(fullTag, pad, fy, fw, small);
    fullTag.setAttribute('aria-pressed', String(tape.fullOn));
  }
  // A fourth tag switches the minis between curves and waves.
  waveTag.hidden = !tape?.t0;
  if (tape?.t0) {
    const wy = tagY[1], wt = miniWave ? '∿ MINI WAVES' : '◇ MINI CURVES';
    g.fillStyle = grey(0.75); g.fillText(wt, pad, wy);
    let ww = g.measureText(wt).width;
    if (FINE.matches) ww += 10 + keycap(g, 'W', pad + ww + 10, wy, kc);
    placeTag(waveTag, pad, wy, ww, small);
    waveTag.setAttribute('aria-pressed', String(miniWave));
  }
  // A fifth tag stops the song: it fades out to an empty, silent face.
  stopTag.hidden = !tape?.t0;
  if (tape?.t0) {
    const sy = tagY[1] + small + 10, st = '✕ STOP';
    g.fillStyle = grey(0.75); g.fillText(st, pad, sy);
    let sw2 = g.measureText(st).width;
    if (FINE.matches) sw2 += 10 + keycap(g, 'X', pad + sw2 + 10, sy, kc);
    placeTag(stopTag, pad, sy, sw2, small);
  }
  g.textAlign = 'right';
  g.fillStyle = grey(0.92); g.font = `700 ${big}px ${MONO}`;
  g.fillText(`${Math.round(pitch)} Hz`, w - pad, top);
  g.fillStyle = grey(0.5); g.font = `700 ${small}px ${MONO}`;
  const note = noteOf(pitch);
  g.fillText(note, w - pad, top + big + 6);
  // The arrow keys step the pitch by a semitone.
  if (FINE.matches) {
    const nw = g.measureText(note).width, x = w - pad - nw - 10;
    g.textAlign = 'left';
    const dn = measureCap(g, '↓', kc);
    keycap(g, '↓', x - dn, top + big + 6, kc);
    keycap(g, '↑', x - dn - 4 - measureCap(g, '↑', kc), top + big + 6, kc);
    g.textAlign = 'right';
  }
  // The sound tag invites a press while the toy is muted.
  sndTag.hidden = sound.on;
  if (!sound.on) {
    const txt = FINE.matches ? '♪ SOUND OFF · CLICK' : '♪ SOUND OFF · TAP', y = top + big + small + 16;
    // After power-on the reminder blinks a few times, then holds.
    const bt = now() - sndBlink.t0, on = bt > SND_BLINK || Math.floor(bt / 0.35) % 2 === 0;
    g.fillStyle = grey(on ? 0.62 : 0.2); g.font = `700 ${small}px ${MONO}`;
    g.fillText(txt, w - pad, y);
    const tw = g.measureText(txt).width;
    placeTag(sndTag, w - pad - tw, y, tw, small);
  }
  // A hint sits at the top of the face until the gesture is used.
  const hint = tape ? '' : mode === 'pen' ? (!taught.pen || !pen ? 'DRAG ANYWHERE TO DRAW' : '') : (!taught.knot || !knot ? 'DRAG ACROSS THE GRID TO TIE A KNOT' : '');
  if (hint && !stroke) {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = grey(0.7); g.font = `700 ${small}px ${MONO}`;
    g.fillText(`▸ ${hint}`, cx, cy - 4.55 * d);
  }
  // The easter egg hint glitches in at the bottom left, holds, and glitches away.
  // The first showing lists every codeword, one per line, bottom up.
  if (egg.t0 >= 0 && !tape) {
    const lines = egg.all ? WORDS.slice().reverse() : [egg.word], T = egg.all ? EGG_LIST_T : EGG_T;
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 ${small}px ${MONO}`;
    lines.forEach((w, i) => {
      // Each line starts a little later than the line below it.
      const p = (now() - egg.t0 - i * 0.06) / (T - (lines.length - 1) * 0.06);
      if (p < 0) return;
      const rough = reduced() ? 0 : p < 0.15 ? 1 - p / 0.15 : p > 0.7 ? Math.min(1, (p - 0.7) / 0.3) : Math.random() < 0.05 ? 0.5 : 0;
      const txt = [...`>/ "${w}"`].map(ch => (ch !== ' ' && Math.random() < rough * 0.6 ? GLYPHS[Math.random() * GLYPHS.length | 0] : ch)).join('');
      const jx = rough ? (Math.random() - 0.5) * 0.4 * d * rough : 0;
      g.fillStyle = grey(0.7 * (rough && Math.random() < rough * 0.5 ? 0.3 : 1));
      g.fillText(txt, cx - 4.6 * d + jx, cy + 4.55 * d - i * small * 1.35);
    });
  }
  gl.bindTexture(gl.TEXTURE_2D, hudTex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hud);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
  gl.generateMipmap(gl.TEXTURE_2D);
  if (!raf && visible) settle();
}

/* ---------- layout ---------- */
// The face is square and sits between the bar's strips; the screen runs full bleed.
// Face geometry is in device pixels, y up.
// TRAIL shortens every phosphor's slow afterglow; GHOST_K is how much of the last frame lingers.
const GHOST_K = 0.35, TRAIL = 0.6;
let acc: Target[] = [], blm: Target[] = [], ghost: Target[] = [], gi = 0, ai = 0, dpr = 1, CX = 0, CY = 0, DIV = 1, K = 1, sigma = 1;
let cssC: Vec2 = [0, 0], cssDiv = 1, hudTop = 18, sizeKey = '';
// The bar's top and foot strips, in stage pixels, at the last layout.
let barTop = 0, barBot = 0;
function layout() {
  const { w, h, W, H } = fitCanvas(canvas, { budget: 2.6e6 });
  dpr = W / w;
  const m = clamp(Math.min(w, h) * 0.05, 14, 40), cov = ui.cover();
  const top = barTop = cov.top, bot = barBot = cov.bottom;
  // The readouts start under the bar's top strip.
  hudTop = Math.max(18, top + 10);
  const yBot = h - Math.max(m / 2, bot + 12);
  // With no room beside the face, the face drops below a strip for the HUD.
  let yTop = Math.max(m, top + 12), size = Math.max(60, Math.min(w - 2 * m, yBot - yTop));
  if ((w - size) / 2 < 190) { yTop = hudTop + 82; size = Math.max(60, Math.min(w - 2 * m, yBot - yTop)); }
  cssDiv = size / 10;
  cssC = [w / 2, (yTop + yBot) / 2];
  CX = cssC[0] * dpr; CY = (h - cssC[1]) * dpr; DIV = cssDiv * dpr;
  // A new size rebuilds the targets; a bar change only moves the face.
  const key = `${W}x${H}`;
  if (key === sizeKey && acc.length) { clearAcc(); paintHud(); restart(); return; }
  sizeKey = key;
  // The phosphor layer covers the whole screen, within a budget.
  K = Math.min(1, Math.sqrt(1.6e6 / (W * H)));
  const AW = Math.max(16, Math.round(W * K)), AH = Math.max(16, Math.round(H * K));
  K = AW / W;
  sigma = 1.5 * dpr * K * clamp(cssDiv / 70, 0.85, 1.35);
  [...acc, ...blm, ...ghost].forEach(drop);
  acc = [target(AW, AH), target(AW, AH)];
  ghost = [target(AW, AH), target(AW, AH)]; gi = 0;
  const BW = Math.max(4, Math.round(AW / 4)), BH = Math.max(4, Math.round(AH / 4));
  blm = [target(BW, BH), target(BW, BH)];
  ai = 0;
  paintGlass(W, H);
  paintHud();
  restart();
}
// The beam restarts in the new pixel space, so no stray streak shows.
// At rest, paintHud has already settled the face.
function restart() {
  if (raf) { tS = now(); sample(ph, tS); last = [pt[0], pt[1]]; }
}

/* ---------- passes ---------- */
// Dust and smudges never move, so they bake into a texture.
let glass: { tex: WebGLTexture; fb: WebGLFramebuffer } | null = null;
function paintGlass(W: number, H: number) {
  if (glass) drop(glass);
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST));
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.viewport(0, 0, W, H);
  gl.useProgram(P.glass.p); gl.bindVertexArray(quadVao);
  gl.uniform1f(P.glass.u.uDpr, dpr);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  glass = { tex, fb };
}
function decayPass(dt: number) {
  const ph = PHOS[phos], src = acc[ai], dst = acc[1 - ai];
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h);
  gl.useProgram(P.decay.p); gl.bindVertexArray(quadVao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
  gl.uniform1i(P.decay.u.uSrc, 0);
  gl.uniform2f(P.decay.u.uDecay, Math.exp(-dt / ph.tf), Math.exp(-dt / (ph.ts * TRAIL)));
  gl.uniform1f(P.decay.u.uEps, FLOAT ? 0 : 0.6 / 255);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  ai = 1 - ai;
}
function beamPass(count: number, wf: number, ws: number) {
  if (!count) return;
  const dst = acc[ai];
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h);
  gl.useProgram(P.beam.p); gl.bindVertexArray(beamVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, count * 5);
  gl.uniform2f(P.beam.u.uRes, dst.w, dst.h);
  gl.uniform1f(P.beam.u.uSigma, sigma);
  gl.uniform2f(P.beam.u.uW, wf, ws);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  gl.disable(gl.BLEND);
}
function quadPass(prog: Prog, dst: Target, src: Target, set: (u: Record<string, WebGLUniformLocation | null>) => void) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h);
  gl.useProgram(prog.p); gl.bindVertexArray(quadVao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
  gl.uniform1i(prog.u.uSrc, 0);
  set(prog.u);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
let drew = false;
function present(t: number) {
  // The ghost pass keeps the brighter of now and the past at GHOST_K; reduced motion skips the trail.
  const gNew = ghost[1 - gi];
  gl.bindFramebuffer(gl.FRAMEBUFFER, gNew.fb); gl.viewport(0, 0, gNew.w, gNew.h);
  gl.useProgram(P.ghost.p); gl.bindVertexArray(quadVao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, acc[ai].tex);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ghost[gi].tex);
  gl.uniform1i(P.ghost.u.uSrc, 0); gl.uniform1i(P.ghost.u.uOld, 1);
  gl.uniform1f(P.ghost.u.uK, reduced() ? 0 : GHOST_K);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.activeTexture(gl.TEXTURE0);
  gi = 1 - gi;
  const src = gNew, ph = PHOS[phos];
  quadPass(P.down, blm[0], src, b => { gl.uniform2f(b.uTexel, 1 / src.w, 1 / src.h); gl.uniform2f(b.uGain, ph.gain[0], ph.gain[1]); });
  quadPass(P.blur, blm[1], blm[0], b => { gl.uniform2f(b.uDir, 1 / blm[0].w, 0); gl.uniform2fv(b['uTaps[0]'], BLOOM_TAPS); });
  quadPass(P.blur, blm[0], blm[1], b => { gl.uniform2f(b.uDir, 0, 1 / blm[0].h); gl.uniform2fv(b['uTaps[0]'], BLOOM_TAPS); });
  const u = P.screen.u;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(P.screen.p); gl.bindVertexArray(quadVao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, blm[0].tex);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hudTex);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, glass!.tex);
  gl.uniform1i(u.uAccum, 0); gl.uniform1i(u.uBloom, 1); gl.uniform1i(u.uHud, 2); gl.uniform1i(u.uGlass, 3);
  gl.uniform2f(u.uRes, canvas.width, canvas.height);
  gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uTime, t % 1000);
  gl.uniform1f(u.uWarp, WARP); gl.uniform1f(u.uFringe, FRINGE);
  gl.uniform1f(u.uPower, clamp((t - powerT0) / 0.9));
  gl.uniform3fv(u.uFlash, ph.flash); gl.uniform3fv(u.uGlow, ph.glow); gl.uniform3fv(u.uGain, ph.gain);
  // The HUD glows in a blend of the flash and glow colours.
  gl.uniform3fv(u.uTint, ph.flash.map((f, i) => (f * 0.45 + ph.glow[i] * 0.8) * 0.9));
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.activeTexture(gl.TEXTURE0);
  if (!drew) { drew = true; mark('first-frame'); }
}

/* ---------- the beam reads the traces ---------- */
// Exposure per unit of line stays steady across shapes and pitches.
const IK = 1.2, IDOT = 300;
const pt: Vec2 = [0, 0];
// ph counts laps at the pitch; it wraps at a multiple of every knot cycle.
let ph = 0;
// Chop mode: each block of 64 steps shows one trace, picked by weight.
// The beam blanks while it jumps between traces.
// No trace, or a fading one, leaves the spot parked at centre.
let sn = 0, shown: Trace | null = null, lastG = -1, ctG = 1, stG = 0;
const xy: Vec2 = [0, 0];
function sample(phase: number, t: number) {
  if (tape) return tapeSample(t);
  const r = (Math.floor(sn++ / 64) * 0.6180339887) % 1;
  let total = 0;
  for (const v of traces) total += weight(v, t);
  let pick: Trace | null = null, run = 0;
  for (const v of traces) {
    run += weight(v, t) / Math.max(1, total);
    if (r < run) { pick = v; break; }
  }
  let x = 0, y = 0, I;
  if (pick?.kind === 'pen') {
    const S = pick.s, L = S.loop, f = (phase % 1) * N, i = f | 0, q = f - i, j = i + 1 === N ? 0 : i + 1;
    x = L[3 * i] + (L[3 * j] - L[3 * i]) * q; y = L[3 * i + 1] + (L[3 * j + 1] - L[3 * i + 1]) * q;
    if (!S.flat) {
      // A new solid pushes its depth and lean out as it is born.
      const g = pop(clamp((t - S.grow0) / GROW)), z = L[3 * i + 2] + (L[3 * j + 2] - L[3 * i + 2]) * q;
      if (g !== lastG) { lastG = g; ctG = Math.cos(TILT * g); stG = Math.sin(TILT * g); }
      project(x, y, z * g, thetaAt(t), ctG, stG, xy);
      x = xy[0]; y = xy[1];
    }
    x += S.off[0]; y += S.off[1];
    I = IK * sigma * Math.max(pick.perim * DIV * K, 20) * pitch;
  } else if (pick) {
    const top = Math.max(pick.a, pick.b), u = TAU * phase / top;
    x = KNOT_AMP * Math.sin(pick.a * u + thetaAt(t)); y = KNOT_AMP * Math.sin(pick.b * u);
    I = IK * sigma * Math.max(pick.perim * DIV * K, 20) * pitch / top;
  } else I = IDOT * sigma * sigma;
  pt[0] = (CX + clamp(x, -5, 5) * DIV) * K;
  pt[1] = (CY + clamp(y, -5, 5) * DIV) * K;
  const blank = pick !== shown;
  shown = pick;
  return blank ? 0 : I;
}

let tS = 0, last: Vec2 = [0, 0];
function sweep(t: number) {
  if (t - tS > 0.1) { tS = t - 0.1; sample(ph, tS); last = [pt[0], pt[1]]; }
  const n = Math.min(4000, Math.floor((t - tS) * SR)), step = pitch / SR, t1 = tS;
  for (let k = 0; k < n; k++) {
    ph += step;
    if (ph >= 3600) ph -= 3600;
    const e = sample(ph, tS + (k + 1) / SR) / SR, o = k * 5;
    inst[o] = last[0]; inst[o + 1] = last[1]; inst[o + 2] = pt[0]; inst[o + 3] = pt[1]; inst[o + 4] = e;
    last[0] = pt[0]; last[1] = pt[1];
  }
  tS += n / SR;
  return tape ? n + miniDraw(t1, n) : n;
}

// At rest the face shows the steady glow of one full lap.
function settle() {
  clearAcc();
  const P0 = PHOS[phos], dtF = 1 / 60, ss = (tau: number) => dtF / (1 - Math.exp(-dtF / tau));
  const v = traces.find(x => !x.dieAt), t = now();
  if (v) {
    const top = v.kind === 'knot' ? Math.max(v.a, v.b) : 1, laps = pitch / top;
    const n = Math.min(MAXSEG, Math.ceil(SR / laps)), step = top / n;
    let p = ph;
    sample(p, t); let a = [pt[0], pt[1]];
    for (let k = 0; k < n; k++) {
      p += step;
      const e = sample(p, t) / SR, o = k * 5;
      inst[o] = a[0]; inst[o + 1] = a[1]; inst[o + 2] = pt[0]; inst[o + 3] = pt[1]; inst[o + 4] = e * (SR / laps) / n;
      a = [pt[0], pt[1]];
    }
    beamPass(n, laps * ss(P0.tf), laps * P0.slow * ss(P0.ts * TRAIL));
  } else {
    const e = sample(ph, t);
    inst.set([pt[0], pt[1], pt[0], pt[1], e], 0);
    beamPass(1, ss(P0.tf), P0.slow * ss(P0.ts * TRAIL));
  }
  present(t);
}

/* ---------- loop ---------- */
// A still shape settles after a short spell; a turning one draws every frame.
const STILL = 2.5;
let raf = 0, lastFrame = 0, lastInput = 0, stroke: Vec2[] | null = null, picking = false, sliding = false;
function frame() {
  raf = 0;
  const t = now(), busy = stroke || picking || sliding;
  const dt = clamp(t - lastFrame, 0, 0.25);
  lastFrame = t;
  traces = traces.filter(v => !v.dieAt || t < v.dieAt + FADE);
  if (bezelMoving(t) || readoutsMoved(t) || artMoving(t)) paintHud();
  const n = sweep(t), P0 = PHOS[phos];
  decayPass(dt);
  beamPass(n, 1, P0.slow);
  present(t);
  if (tape) feedTape(t);
  if (!visible) return;
  if (tape || busy || drifting() || traces.length > 1 || t - lastInput < STILL) raf = requestAnimationFrame(frame);
  else settle();
}
function poke() {
  lastInput = now();
  if (raf || !visible || !acc.length) return;
  const t = now();
  lastFrame = t; tS = t; sample(ph, t); last = [pt[0], pt[1]];
  raf = requestAnimationFrame(frame);
}
whenVisible(stage, v => {
  visible = v;
  if (v) { if (kit.ac) kit.wake(); dirty = true; sync(); poke(); }
  else { cancelAnimationFrame(raf); raf = 0; if (tape) changed(); silence(); kit.ac?.suspend()?.catch(() => {}); }
});

/* ---------- pointer ---------- */
// The pointer maps through the same bulge as the face.
function toDiv(e: PointerEvent | WheelEvent): Vec2 {
  const r = canvas.getBoundingClientRect(), as = r.width / r.height;
  let x = ((e.clientX - r.left) / r.width - 0.5) * as, y = 0.5 - (e.clientY - r.top) / r.height;
  const f = 1 + WARP * (x * x + y * y);
  x = (x * f / as + 0.5) * r.width; y = (0.5 - y * f) * r.height;
  return [clamp((x - cssC[0]) / cssDiv, -5, 5), clamp((cssC[1] - y) / cssDiv, -5, 5)];
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
// The ratio picker splits the face into KG by KG cells, KC divisions wide.
// Horizontal scroll steps KG through KGRIDS.
const KGRIDS = [5, 9, 12, 24];
let KG = 9, KC = 10 / KG;
function stepGrid(dir: number) {
  const i = clamp(KGRIDS.indexOf(KG) + dir, 0, KGRIDS.length - 1);
  if (KGRIDS[i] === KG) return;
  KG = KGRIDS[i]; KC = 10 / KG;
  paintHud(); poke();
}
// A ratio such as 4:2 ties the same knot as 2:1.
function pick(p: Vec2) {
  const ca = 1 + clamp(Math.floor((p[0] + 5) / KC), 0, KG - 1), cb = 1 + clamp(Math.floor((p[1] + 5) / KC), 0, KG - 1);
  const g = gcd(ca, cb), a = ca / g, b = cb / g;
  taught.knot = true;
  if (pickCell[0] !== ca || pickCell[1] !== cb) { pickCell = [ca, cb]; paintHud(); }
  if (knot && knot.a === a && knot.b === b) return;
  knot = { a, b };
  changed();
}
let strokeLen = 0, lastBuild = 0, before: Shape | null = null;
// One wheel notch moves a volume by 5 %; a trackpad's small steps move it less.
const wheelStep = (e: WheelEvent) => Math.sign(e.deltaY) * Math.min(0.05, Math.abs(e.deltaY) * (e.deltaMode ? 0.02 : 0.0005));
// Hovering a mini lights a faint ring round it, to show it answers the pointer.
canvas.addEventListener('pointermove', e => {
  if (!tape?.t0 || e.buttons) return;
  const p = toDiv(e), m = tape.song!.pos.findIndex(([x, y]) => Math.hypot(p[0] - x, p[1] - y) <= MINI_R * 1.1);
  const h = m >= 0 && m < tape.parts!.length ? m : -1;
  if (h !== tape.hover) { tape.hover = h; paintHud(); poke(); }
});
canvas.addEventListener('pointerleave', () => { if (tape && tape.hover !== -1) { tape.hover = -1; paintHud(); poke(); } });
// Scrolling on a mini sets its volume, 0 to 1; the arc and a dB readout show it.
// Without a song, scrolling in Knot mode steps the pitch a semitone per notch.
// Scrolling sideways steps the picker's grid.
let wheelAcc = 0, wheelAccX = 0;
canvas.addEventListener('wheel', e => {
  if (!tape && mode === 'knot' && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
    e.preventDefault();
    wheelAccX += e.deltaMode ? e.deltaX * 33 : e.deltaX;
    while (Math.abs(wheelAccX) >= 100) { stepGrid(wheelAccX > 0 ? 1 : -1); wheelAccX -= Math.sign(wheelAccX) * 100; }
    return;
  }
  if (!tape && mode === 'knot') {
    e.preventDefault();
    // A mouse notch reports about 100 px or 3 lines: one semitone.
    wheelAcc += e.deltaMode ? e.deltaY * 33 : e.deltaY;
    while (Math.abs(wheelAcc) >= 100) { stepPitch(wheelAcc < 0 ? 1 : -1); wheelAcc -= Math.sign(wheelAcc) * 100; }
    return;
  }
  if (!tape?.t0) return;
  const p = toDiv(e), m = tape.song!.pos.findIndex(([x, y]) => Math.hypot(p[0] - x, p[1] - y) <= MINI_R * 1.1);
  // The main scope's area, inside the ring, sets the main voice's volume.
  if (m < 0 && Math.abs(p[0]) <= 2.9 && Math.abs(p[1]) <= 2.9) {
    e.preventDefault();
    tape.mainVol = clamp((tape.mainVol ?? 1) - wheelStep(e)); tape.mainVolT = now();
    tape.mg0?.gain.setTargetAtTime(tape.mainVol, tape.mg0.context.currentTime, 0.03);
    paintHud(); poke();
    clearTimeout(tape.volTimer); tape.volTimer = setTimeout(() => { paintHud(); poke(); }, 1600);
    return;
  }
  if (m < 0 || m >= tape.parts!.length) return;
  e.preventDefault();
  // A mini's volume runs from mute to 150 %.
  const v = clamp((tape.vol[m] ?? 1) - wheelStep(e), 0, 1.5);
  tape.vol[m] = v; tape.volT[m] = now();
  const g = tape.pg?.[m];
  if (g) g.gain.setTargetAtTime(partLevel(m), g.context.currentTime, 0.03);
  paintHud(); poke();
  clearTimeout(tape.volTimer); tape.volTimer = setTimeout(() => { paintHud(); poke(); }, 1600);
}, { passive: false });
canvas.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  canvas.setPointerCapture(e.pointerId);
  // A press during a song does nothing; the STOP tag or X ends it.
  if (tape) return;
  const p = toDiv(e);
  if (mode === 'pen') { before = pen; stroke = [p]; strokeLen = 0; lastBuild = 0; }
  else { picking = true; pick(p); }
  poke();
});
canvas.addEventListener('pointermove', e => {
  if (picking) { pick(toDiv(e)); poke(); return; }
  if (!stroke) return;
  for (const ev of e.getCoalescedEvents?.() || [e]) {
    const p = toDiv(ev), q = stroke[stroke.length - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < 0.04) continue;
    stroke.push(p); strokeLen += d;
  }
  // While the pen moves, the open stroke plays out and back.
  const t = now();
  if (strokeLen > 0.3 && t - lastBuild > 0.05) { lastBuild = t; pen = flatStroke(stroke.slice()); changed(); }
  poke();
});
function lift() {
  if (picking) { picking = false; paintHud(); poke(); return; }
  if (!stroke) return;
  const s = stroke; stroke = null;
  if (strokeLen > 0.3 && s.length > 1) { taught.pen = true; pen = fromStroke(s); setTheta(0); changed(); }
  else { pen = before; if (lastBuild) changed(); }
  poke();
}
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);

/* ---------- controls ---------- */
let pitchT = 0;
function setPitch(f: number) {
  pitch = clamp(f, 40, 400);
  paintHud();
  // Playback rate moves the pitch now; a fresh buffer follows at rest.
  if (voice && kit.ac) voice.src.playbackRate.setValueAtTime(pitch / voice.pitch, kit.ac.currentTime);
  sliding = true;
  clearTimeout(pitchT);
  pitchT = setTimeout(() => { sliding = false; dirty = true; sync(); poke(); }, 160);
  poke();
}
act.pitch = v => setPitch(toHz(v));
function stepPitch(dir: number) {
  const f = clamp(pitch * 2 ** (dir / 12), 40, 400);
  ui.slider!.set(fromHz(f));
  setPitch(f);
}
act.mode = v => {
  if (v === mode) return;
  mode = v;
  changed();
};
function shuffle() {
  if (mode === 'pen') {
    let k = presetIdx;
    while (k === presetIdx) k = Math.floor(Math.random() * PRESETS.length);
    presetIdx = k;
    pen = PRESETS[k]();
    setTheta(0);
  } else {
    const pairs: Vec2[] = [];
    for (let a = 1; a <= KG; a++) for (let b = 1; b <= KG; b++) if (gcd(a, b) === 1 && !(knot && knot.a === a && knot.b === b)) pairs.push([a, b]);
    const [a, b] = pairs[Math.floor(Math.random() * pairs.length)];
    knot = { a, b };
  }
  changed();
}
function clear() {
  if (mode === 'pen') pen = null; else knot = null;
  changed();
}
function setPhosphor(i: string | number) {
  phos = clamp(Math.floor(Number(i) || 0), 0, PHOS.length - 1);
  store.set(PHOS_KEY, String(phos));
  if (ui.setting('phosphor')?.value !== String(phos)) ui.setting('phosphor')?.set(String(phos));
  paintHud(); poke();
}
const nextPhosphor = () => setPhosphor((phos + 1) % PHOS.length);
act.phos = setPhosphor;
// Spin freezes the figure where it stands, or sets it turning again.
function toggleSpin() {
  if (reduced()) return;
  const th = thetaAt(now());
  spinOn = !spinOn; setTheta(th);
  paintHud(); dirty = true; sync(); poke();
}
// Reset returns to the first visit: Knot 3:2 (the cube waits in Pen), 110 hertz, teal, turning.
function resetAll() {
  mode = 'knot'; ui.choice!.set('knot');
  presetIdx = 0; pen = PRESETS[0](); knot = { a: 3, b: 2 }; pickCell = [3, 2];
  setPhosphor(PHOS_DEFAULT);
  spinOn = !reduced(); setTheta(0);
  ui.slider!.set(fromHz(110));
  setPitch(110);
  changed();
}
spinTag.addEventListener('click', toggleSpin);
fullTag.addEventListener('click', toggleFull);
stopTag.addEventListener('click', () => stopTape());
waveTag.addEventListener('click', toggleWave);
// The egg hint shows every 45 to 90 s, for EGG_T seconds, while no song plays; it names each codeword in turn.
// Its HUD repaints only while it shows.
// The first showing, soon after start, lists all codewords for EGG_LIST_T seconds.
const EGG_T = 2.6, EGG_LIST_T = 7, GLYPHS = '#%&/<>_|01';
const egg = { t0: -1, n: Math.floor(Math.random() * 5), word: 'stars', all: true };
function scheduleEgg(ms = 45000 + Math.random() * 45000) { setTimeout(showEgg, ms); }
function showEgg() {
  // The list waits until the tube has been on for 1.5 s.
  if (egg.all && !(now() - powerT0 > 1.5)) { scheduleEgg(500); return; }
  if (!visible || tape || document.hidden) { scheduleEgg(egg.all ? 3000 : undefined); return; }
  // Each later showing names one codeword, in turn.
  if (!egg.all) egg.word = WORDS[egg.n++ % WORDS.length];
  egg.t0 = now();
  const iv = setInterval(() => {
    if (now() - egg.t0 > (egg.all ? EGG_LIST_T : EGG_T)) { clearInterval(iv); egg.t0 = -1; egg.all = false; paintHud(); scheduleEgg(); return; }
    paintHud(); poke();
  }, 70);
}
scheduleEgg(2500);
// Typing "hint" lists every codeword again, while no song plays.
function hintEgg() {
  if (tape) return;
  egg.all = true;
  if (egg.t0 >= 0) { egg.t0 = now(); return; }
  egg.t0 = now();
  const iv = setInterval(() => {
    if (now() - egg.t0 > EGG_LIST_T) { clearInterval(iv); egg.t0 = -1; egg.all = false; paintHud(); return; }
    paintHud(); poke();
  }, 70);
}
phosTag.addEventListener('click', nextPhosphor);
Object.assign(act, { shuffle, clear, reset: resetAll, look: () => { paintHud(); poke(); } });
// The shell binds S and C; the page binds the arrows, Space and P.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat && !e.key.startsWith('Arrow')) return;
  // Text fields keep their keys; a focused slider or button does not.
  if ((e.target as Element).closest?.('input:not([type=range], [type=checkbox], [type=radio], [type=button]), textarea, select')) return;
  const k = e.key.toLowerCase();
  // Typing a song's codeword plays it; the same word or Escape stops it.
  if (k.length === 1) typed = (typed + k).slice(-16);
  const word = WORDS.find(w => typed.endsWith(w)) || '';
  if (word) { typed = ''; const was = tape?.id; if (tape) changed(); if (was !== word) startTape(word); return; }
  if (typed.endsWith('hint')) { typed = ''; hintEgg(); return; }
  if (k === 'escape' && tape) { changed(); return; }
  // O fades between the scope voice and the full mix while the song plays.
  if (k === 'o' && tape) { toggleFull(); return; }
  // X stops the song.
  if (k === 'x' && tape?.t0) { stopTape(); return; }
  // W switches the minis between curves and waves.
  if (k === 'w' && tape) { toggleWave(); return; }
  if ((k === 'arrowup' || k === 'arrowdown') && document.activeElement === stage) { e.preventDefault(); stepPitch(k === 'arrowup' ? 1 : -1); }
  else if (k === 'p') nextPhosphor();
  else if (k === ' ' && !(e.target as Element).closest?.('button, a')) { e.preventDefault(); toggleSpin(); }
});
onReducedChange(() => { if (reduced()) spinOn = false; changed(); });

/* ---------- power-on ---------- */
const SND_BLINK = 2.8, sndBlink = { t0: -1e9 };
// The tube stays dark under the intro and switches on as it clears.
let powerT0 = Infinity;
function powerOn() { if (powerT0 === Infinity) { powerT0 = now(); poke(); blinkSound(); } }
// The sound reminder blinks four times; the HUD repaints only while it blinks.
function blinkSound() {
  if (sound.on || reduced()) return;
  sndBlink.t0 = now();
  const iv = setInterval(() => { paintHud(); poke(); if (now() - sndBlink.t0 > SND_BLINK) clearInterval(iv); }, 175);
}
if (reduced() || !document.querySelector('.intro')) powerT0 = -1e9;
else {
  const mo = new MutationObserver(() => { if (!document.querySelector('.intro')) { mo.disconnect(); powerOn(); } });
  mo.observe(document.body, { childList: true });
  setTimeout(powerOn, 8000);
}

/* ---------- start ---------- */
// The scope always opens on the cube with sound off; the HUD reminder invites it on.
if (sound.on) sound.set(false);
document.fonts.ready.then(paintHud);
FINE.addEventListener?.('change', paintHud);
new ResizeObserver(layout).observe(stage);
// A bar that arrives, wraps or moves refits the face.
ui.onCover(() => {
  const cov = ui.cover();
  // A plain resize already has its layout from the stage observer.
  if (cov.top !== barTop || cov.bottom !== barBot) layout();
});
onQuality(layout);
layout();
changed({ first: true });

/* ---------- the vignette figure ---------- */
// Box centre 250,112; one division is 24 units.
(function figure() {
  const svg = document.getElementById('figure')!, f = (n: number) => n.toFixed(1);
  let grid = '', path = '', left = '', below = '';
  for (let i = 1; i < 10; i++) grid += `M${130 + i * 24} 16V208`;
  for (let i = 1; i < 8; i++) grid += `M130 ${16 + i * 24}H370`;
  for (let i = 0; i <= 160; i++) {
    const u = TAU * i / 160, x = Math.sin(3 * u + 0.5), y = Math.sin(2 * u), c = i ? 'L' : 'M';
    path += `${c}${f(250 + x * 96)} ${f(112 - y * 80)}`;
    left += `${c}${f(112 - (i / 160) * 92)} ${f(112 - y * 80)}`;
    below += `${c}${f(250 + x * 96)} ${f(224 + (i / 160) * 66)}`;
  }
  svg.innerHTML = `<path class="grid" d="${grid}"/><path class="axis" d="M130 112H370M250 16V208"/>`
    + `<path class="wave" d="${left}"/><path class="wave" d="${below}"/><path class="trace" d="${path}"/>`
    + `<text x="20" y="226">R</text><text x="378" y="292">L</text>`;
})();
