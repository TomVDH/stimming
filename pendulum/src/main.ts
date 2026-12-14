import { initPage, audioKit, whenVisible, reduced, onReducedChange, onQuality, pixelRatio, stage, idle } from '../../shared/stim.js';
import type { KeyEntry } from '../../shared/stim.js';
import { NOISE_HASH, NOISE_VALUE } from '../../shared/noise.js';
import type * as Three from 'three';
type ThreeModule = typeof Three;
type Vec3Tuple = [number, number, number];
type Profile = [number, number, number, number, number];
type Hit = { n: number; at: number; amp: number };
type Rig = { K: number; CYCLE: number; GAP: number; BALL: number };
type AudioRig = { dry: GainNode; wet: GainNode; pad: GainNode };
stage('libs');
// Storage is optional; private windows can refuse it.
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch (err) { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch (err) { /* storage is optional */ } },
};
const COUNT_KEY = 'stimming.pendulum.count', VIEW_KEY = 'stimming.pendulum.view';
const COUNTS = ['12', '20', '32'];
const savedN = COUNTS.includes(store.get(COUNT_KEY)!) ? +store.get(COUNT_KEY)! : 20;
const CUBE = '<svg class="cube" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1l6 3.5v5L7 13 1 9.5v-5z"/><path class="cut" d="M7 7l6-3.5M7 7L1 3.5M7 7v6"/></svg>';
const coarse = matchMedia('(pointer: coarse)').matches;
type SkinId = 'lacquer' | 'glass' | 'oak' | 'brass' | 'lava' | 'void' | 'plasma';
const ROW_SKINS: SkinId[] = ['lacquer', 'glass', 'oak', 'brass'];
// Each load opens on a random skin from the row.
const SKIN0 = ROW_SKINS[Math.floor(Math.random() * ROW_SKINS.length)];
let skin: SkinId = SKIN0, rowSkin: SkinId = SKIN0;
const ui = initPage({ id: 'pendulum', bar: {
  settings: [{
    id: 'skin', label: 'Skin', type: 'choice' as const, display: 'segments' as const, value: SKIN0, persist: false,
    options: [{ value: 'lacquer', label: 'Lacquer' }, { value: 'glass', label: 'Glass' }, { value: 'oak', label: 'Oak' }, { value: 'brass', label: 'Brass' }],
    onPick: (v: string) => { rowSkin = v as SkinId; applySkin(rowSkin); },
  }],
  choice: { label: 'Pendulums', value: String(savedN), options: COUNTS.map(v => ({ value: v, label: v })), onPick: v => setCount(+v) },
  actions: [
    { verb: 'release', label: '<svg class="pat" viewBox="0 0 20 12" aria-hidden="true"></svg>Release', key: 'Space', onPress: () => release() },
    { verb: 'stop', key: 'Escape', onPress: () => stop() },
    { verb: 'iso', label: `${CUBE}Isometric`, key: 'V', onPress: () => setView(!isoOn) },
  ],
  quality: true,
  keys: [['drag', 'swing a ball'], ['drag', 'lift balls by their strings'], ['hold', 'rush time'], ...(coarse ? [] : [['shift', 'hold to rush time']])] as KeyEntry[],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Swing a ball'], ['drag', 'Lift balls by their strings'], ['hold', 'Rush time'], ['shift', 'Hold to rush time'],
    ['space', 'Release the row'], ['esc', 'Stop the row'], ['V', 'Switch the isometric view on and off']] as KeyEntry[],
} });
const relBtn = ui.action('release'), viewBtn = ui.action('iso');
ui.action('stop').disabled = true;
const panel = document.getElementById('stage')!;
let reduce = reduced();
onReducedChange(on => { reduce = on; });
const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

/* ---------- the machine: each count has its own tuned rig ---------- */
// Pendulum n swings K + n times per CYCLE seconds.
// GAP spaces the row; BALL is the bob radius in scene units.
// The longest string is 1 and swings in about 1.2 seconds.
const RIGS: Record<number, Rig> = {
  12: { K: 20, CYCLE: 24, GAP: 0.2, BALL: 0.068 },
  20: { K: 34, CYCLE: 40, GAP: 0.16, BALL: 0.058 },
  32: { K: 54, CYCLE: 64, GAP: 0.116, BALL: 0.046 },
};
const NMAX = 32;
// Gentle air drag; 0 keeps every later cycle exact too.
const DAMP = 0.012;
const H = 1 / 240;
const LEN = new Float64Array(NMAX), ZP = new Float64Array(NMAX), OM = new Float64Array(NMAX), OM2 = new Float64Array(NMAX);
const TH = new Float64Array(NMAX), VE = new Float64Array(NMAX), AIM = new Float64Array(NMAX), HOLD = new Uint8Array(NMAX);
let N = 0, rig = RIGS[20], vee = 0.05;
// Held balls ride springs: 1 is the hand, 2 the lift.
const HAND_K = 150, HAND_C = 2 * 0.85 * Math.sqrt(HAND_K), LIFT_K = 60, LIFT_C = 2 * Math.sqrt(LIFT_K);
const swing = () => (reduce ? 0.16 : 0.36);
const reach = () => (reduce ? 0.35 : 1.15);
let simT = 0, goAt = -1, stopAt = -1;

function agm(a: number, b: number) {
  for (let k = 0; k < 8; k++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return a;
}
// Wide swings run slow by 1 / agm(1, cos(A / 2)).
// Drag shrinks the swing, so the first cycle averages that slowdown.
// The first realignment then lands at exactly one CYCLE.
function slowFor(A: number) {
  let pace = 0;
  for (let k = 0; k < 64; k++) pace += agm(1, Math.cos((A * Math.exp((-DAMP * rig.CYCLE * (k + 0.5)) / 128)) / 2)) / 64;
  return 1 / pace;
}
function tuneOne(n: number, A: number) {
  OM[n] = ((TAU * (rig.K + n)) / rig.CYCLE) * slowFor(Math.abs(A));
  OM2[n] = OM[n] * OM[n];
}

function acc(n: number, th: number, v: number, brake: number) {
  if (HOLD[n] === 1) return HAND_K * (AIM[n] - th) - HAND_C * v;
  if (HOLD[n] === 2) return LIFT_K * (AIM[n] - th) - LIFT_C * v;
  return -OM2[n] * Math.sin(th) - (DAMP + brake * OM[n]) * v;
}
// One RK4 step for every pendulum; bottom passes are logged.
// rt is the real time one step takes, so strikes keep their timing.
function step(h: number, at: number, hits: Hit[], rt: number) {
  // Stop ramps the brake up to critical damping.
  const brake = stopAt < 0 ? 0 : 2 * clamp((simT - stopAt) / 0.35);
  for (let n = 0; n < N; n++) {
    const th = TH[n], v = VE[n];
    const a1 = acc(n, th, v, brake);
    const v2 = v + 0.5 * h * a1, a2 = acc(n, th + 0.5 * h * v, v2, brake);
    const v3 = v + 0.5 * h * a2, a3 = acc(n, th + 0.5 * h * v2, v3, brake);
    const v4 = v + h * a3, a4 = acc(n, th + h * v3, v4, brake);
    TH[n] = th + (h / 6) * (v + 2 * v2 + 2 * v3 + v4);
    VE[n] = v + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    // Passing the bottom left to right strikes once per swing.
    if (!HOLD[n] && th < 0 && TH[n] >= 0 && VE[n] > 0) {
      const amp = 2 * Math.asin(Math.min(1, VE[n] / (2 * OM[n])));
      if (amp > 0.02) hits.push({ n, at: at + (rt * -th) / (TH[n] - th), amp });
    }
  }
  simT += h;
}
// A let-go never carries more energy than a swing to 75 degrees.
function cap(n: number) {
  const room = 2 * OM2[n] * (Math.cos(TH[n]) - Math.cos(1.3));
  const top = room > 0 ? Math.sqrt(room) : 0;
  VE[n] = clamp(VE[n], -top, top);
}
// Phase coherence: 1 when every swinging ball moves as one.
function coherence() {
  let sx = 0, sy = 0, k = 0;
  for (let n = 0; n < N; n++) {
    if (HOLD[n]) return NaN;
    const q = VE[n] / OM[n], a = Math.hypot(TH[n], q);
    if (a < 0.02) continue;
    sx += TH[n] / a;
    sy += q / a;
    k++;
  }
  return k >= N - 2 ? Math.hypot(sx, sy) / k : 0;
}

/* ---------- release patterns ---------- */
// Each pattern maps pendulum n of c to a lift from -1 to 1.
const PATS: [string, (n: number, c: number) => number][] = [
  ['line', () => 1],
  ['ramp', (n, c) => 1 - (2 * n) / (c - 1)],
  ['zip', n => (n % 2 ? -1 : 1)],
  ['wave', (n, c) => Math.cos((TAU * n) / (c - 1))],
];
let pat = 0;
// The chip glyph draws the next pattern as seven solid bars.
function showPattern() {
  const [name, f] = PATS[pat];
  let bars = '';
  for (let i = 0; i < 7; i++) {
    const v = f(i, 7), h = Math.max(1, Math.abs(v) * 5);
    bars += `<rect x="${i * 3}" y="${(v >= 0 ? 6 - h : 6).toFixed(2)}" width="2" height="${h.toFixed(2)}"/>`;
  }
  relBtn.label = `<svg class="pat" viewBox="0 0 20 12" aria-hidden="true">${bars}</svg>Release`;
}
showPattern();

/* ---------- commands ---------- */
// Release: the row rises to the pattern, then lets go together.
function release() {
  if (!ready || phase) return;
  endDrag();
  stopAt = -1;
  const a = swing(), f = PATS[pat][1];
  for (let n = 0; n < N; n++) { HOLD[n] = 2; AIM[n] = a * f(n, N); }
  goAt = simT + (reduce ? 0.8 : 1.05);
  pat = (pat + 1) % PATS.length;
  showPattern();
  wake();
}
function letGo() {
  goAt = -1;
  for (let n = 0; n < N; n++) {
    TH[n] = AIM[n];
    VE[n] = 0;
    HOLD[n] = 0;
    tuneOne(n, AIM[n]);
  }
  // The first realignment is a full cycle away.
  armed = false;
  rPrev = 1;
}
// Stop: a brake eases every ball to rest.
function stop() {
  if (!ready) return;
  endDrag();
  goAt = -1;
  HOLD.fill(0);
  stopAt = simT;
  wake();
}

/* ---------- sound: tuned bars, a room and a drone ---------- */
const kit = audioKit({ gain: 0.6, keys: new Set([' ', 'Enter']), noiseSeconds: 1, sleepMs: 4000 });
// D major pentatonic from D3: long strings sit low.
const ROOT = 146.83, STEPS = [0, 2, 4, 7, 9];
const PITCH = new Float64Array(NMAX), PAN = new Float64Array(NMAX);
const MAXV = 40, LEAD = 0.006;
let rigA: AudioRig | null = null, voices = 0, tokens = 8, tokenAt = 0, humAt = 0;
const jit: (x: number) => number = x => 1 + (Math.random() * 2 - 1) * x;

// A stereo room: noise that darkens and dies over the tail.
function room(a: AudioContext, sec: number) {
  const len = Math.round(a.sampleRate * sec), pre = Math.round(a.sampleRate * 0.012);
  const buf = a.createBuffer(2, len, a.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = pre; i < len; i++) {
      const t = i / len;
      lp += (0.6 - 0.48 * t) * (Math.random() * 2 - 1 - lp);
      d[i] = lp * (1 - t) ** 3;
    }
  }
  return buf;
}
// The bus builds once: a dry path, a reverb send and the drone.
function bus() {
  if (rigA) return rigA;
  const a = kit.ac!;
  const dry = a.createGain(), wet = a.createGain(), verb = a.createConvolver();
  dry.connect(kit.out!);
  verb.buffer = room(a, 2.6);
  wet.gain.value = 0.3;
  wet.connect(verb).connect(kit.out!);
  // The drone swells while the row moves as one.
  const pad = a.createGain(), lp = a.createBiquadFilter();
  pad.gain.value = 0;
  lp.type = 'lowpass';
  lp.frequency.value = 760;
  lp.Q.value = 0.4;
  lp.connect(pad);
  pad.connect(dry);
  pad.connect(wet);
  for (const [r, cents] of [[1, -6], [1, 6], [1.5, 0], [2, -3]]) {
    const o = a.createOscillator();
    o.type = 'triangle';
    o.frequency.value = ROOT * r;
    o.detune.value = cents;
    o.connect(lp);
    o.start();
  }
  rigA = { dry, wet, pad };
  return rigA;
}
function track(src: AudioScheduledSourceNode, ...tails: AudioNode[]) {
  voices++;
  src.onended = () => { voices--; tails.forEach(t => t.disconnect()); };
}
// A tuned bar: a sine, its fourth partial and a mallet tick.
// Soft strikes swell in slowly and skip the tick, like a pluck.
function chime(n: number, amp: number, at = 0, soft = false) {
  const a = kit.live();
  if (!a || voices >= MAXV || !(amp > 0)) return;
  const R = bus();
  const t = a.currentTime + LEAD + Math.max(0, at), f = PITCH[n] * jit(0.002);
  // High notes sit quieter, so the row sounds even.
  const g = (0.07 * amp * (300 / f) ** 0.25) / Math.sqrt(N / 12) / (1 + 0.03 * voices);
  const tau = 0.32 * (300 / f) ** 0.4, att = soft ? 0.014 : 0.0015, end = t + att + tau * 4.6;
  const pan = a.createStereoPanner();
  pan.pan.value = PAN[n];
  pan.connect(R.dry);
  pan.connect(R.wet);
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.value = f;
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(g, t + att);
  og.gain.setTargetAtTime(0, t + att, tau);
  o.connect(og).connect(pan);
  // The fourth partial gives the bar its woody ring.
  const o2 = a.createOscillator(), og2 = a.createGain();
  o2.frequency.value = f * 3.93;
  og2.gain.setValueAtTime(0, t);
  og2.gain.linearRampToValueAtTime(g * (soft ? 0.08 : 0.28) * Math.min(1, amp + 0.3), t + att);
  og2.gain.setTargetAtTime(0, t + att, tau * 0.16);
  o2.connect(og2).connect(pan);
  o.start(t);
  o2.start(t);
  o.stop(end);
  o2.stop(end);
  const tails = [og, og2, pan];
  if (!soft && kit.noise) {
    const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
    src.buffer = kit.noise;
    bp.type = 'bandpass';
    bp.frequency.value = Math.min(6000, f * 5);
    bp.Q.value = 1.2;
    ng.gain.setValueAtTime(0, t);
    ng.gain.linearRampToValueAtTime(g * 0.35, t + 0.0006);
    ng.gain.setTargetAtTime(0, t + 0.0006, 0.003);
    src.connect(bp).connect(ng).connect(pan);
    src.start(t, Math.random() * 0.9, 0.03);
    tails.push(bp, ng);
  }
  track(o, ...tails);
}
// Bottom passes from one frame, replayed with their own timing.
function chimes(list: Hit[]) {
  const a = kit.live();
  if (!a || !list.length) return;
  // A bucket refills 22 strikes a second, so crowds thin out.
  tokens = Math.min(8, tokens + (a.currentTime - tokenAt) * 22);
  tokenAt = a.currentTime;
  list.sort((p, q) => p.at - q.at);
  for (let i = 0; i < list.length;) {
    let j = i + 1;
    while (j < list.length && list[j].at - list[i].at < 0.006) j++;
    // Near-simultaneous passes share one chord of up to four notes.
    const k = j - i, take = Math.min(4, k), g = 1 / Math.sqrt(take);
    for (let m = 0; m < take && tokens >= 1; m++, tokens--) {
      const c = list[i + Math.floor(((m + 0.5) * k) / take)];
      chime(c.n, clamp(c.amp / 0.36) ** 0.7 * g, c.at);
    }
    i = j;
  }
}
// A small bell rings when the whole row lines up again.
function bell() {
  const a = kit.live();
  if (!a) return;
  const R = bus();
  const t = a.currentTime + LEAD, f = ROOT * 4, end = t + 6;
  const tone = a.createGain();
  tone.gain.value = 0.05;
  tone.connect(R.dry);
  tone.connect(R.wet);
  // Partials: ratio, level, decay; a detuned twin makes it shimmer.
  const parts = [[1, 1, 1.5], [1.0028, 0.55, 1.8], [2, 0.32, 0.8], [3.01, 0.18, 0.45], [4.17, 0.09, 0.3], [5.43, 0.05, 0.2]];
  const tails = [tone];
  let first: OscillatorNode = null!;
  for (const [r, lv, tau] of parts) {
    const o = a.createOscillator(), og = a.createGain();
    o.frequency.value = f * r;
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(lv, t + 0.004);
    og.gain.setTargetAtTime(0, t + 0.004, tau);
    o.connect(og).connect(tone);
    o.start(t);
    o.stop(end);
    tails.push(og);
    first = first || o;
  }
  track(first, ...tails);
}
// The drone follows coherence r and the mean swing a.
function hum(r: number, a: number) {
  const ac = kit.ac;
  if (!rigA || !ac || ac.state !== 'running') return;
  const target = 0.03 * r ** 3 * clamp(a / 0.25);
  if (target === humAt || (target > 0 && Math.abs(target - humAt) < 0.001)) return;
  humAt = target;
  rigA.pad.gain.setTargetAtTime(target, ac.currentTime, 0.35);
}

/* ---------- colour: OKLCH in, linear sRGB out ---------- */
function lin(L: number, C: number, h: number): Vec3Tuple {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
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
function linear([L, C, h]: Vec3Tuple): Vec3Tuple;
function linear([L, C, h]: Vec3Tuple): number[] {
  let c = lin(L, C, h);
  for (let i = 0; i < 24 && (Math.min(...c) < -1e-4 || Math.max(...c) > 1.0001); i++) c = lin(L, (C *= 0.92), h);
  return c.map(v => clamp(v));
}
// Series hues, red through magenta, on one smooth curve.
const HUES: Vec3Tuple[] = [
  [0.64, 0.2, 26], [0.74, 0.17, 52], [0.85, 0.16, 90], [0.8, 0.17, 148],
  [0.78, 0.13, 202], [0.64, 0.16, 252], [0.6, 0.2, 292], [0.67, 0.21, 328],
];
const cr = (a: number, b: number, c: number, d: number, t: number) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function rainbow(t: number) {
  const u = t * (HUES.length - 1), i = Math.min(HUES.length - 2, Math.floor(u)), f = u - i;
  const p = [HUES[Math.max(0, i - 1)], HUES[i], HUES[i + 1], HUES[Math.min(HUES.length - 1, i + 2)]];
  return [0, 1, 2].map(k => cr(p[0][k], p[1][k], p[2][k], p[3][k], f));
}

/* ---------- skins: bead material, trail, string and beam colours ---------- */
// Colours are OKLCH. A trail entry adds alpha as its fourth value.
type Trail = [number, number, number, number];
type SkinDef = { tone: (t: number, n: number) => Vec3Tuple; trail: (t: number, k: number) => Trail; string: Vec3Tuple; beam: { c: Vec3Tuple; rough: number; metal: number; alpha: number } };
// Each older dash is darker and a little cooler.
const dash = (L: number, C: number, h: number, k: number, a = 1): Trail => [L - 0.04 - 0.085 * k, C * (1 - 0.1 * k), h - 5 * k, a];
const rainTrail = (t: number, k: number) => { const [L, C, h] = rainbow(t); return dash(L, C, h, k); };
const GREY_BEAM = { c: [0.44, 0.016, 272] as Vec3Tuple, rough: 0.42, metal: 0.3, alpha: 0.8 };
const GREY_STRING: Vec3Tuple = [0.8, 0.012, 272];
const SKINS: Record<SkinId, SkinDef> = {
  lacquer: { tone: t => rainbow(t) as Vec3Tuple, trail: rainTrail, string: GREY_STRING, beam: GREY_BEAM },
  // Glass keeps the hue as a faint tint.
  glass: { tone: t => { const [, C, h] = rainbow(t); return [0.9, C * 0.8, h]; }, trail: rainTrail, string: GREY_STRING, beam: GREY_BEAM },
  // Oak varies only in tone from bead to bead.
  oak: { tone: (t, n) => [0.92 + 0.07 * Math.sin(n * 2.4), 0, 0], trail: (t, k) => dash(0.78, 0.14, 72, k), string: [0.72, 0.06, 75], beam: { c: [0.42, 0.045, 62], rough: 0.6, metal: 0.1, alpha: 0.85 } },
  brass: { tone: (t, n) => [0.97 - 0.03 * Math.sin(n * 1.9), 0, 0], trail: (t, k) => dash(0.86, 0.15, 92, k), string: [0.72, 0.1, 88], beam: { c: [0.46, 0.08, 78], rough: 0.35, metal: 0.8, alpha: 0.88 } },
  lava: { tone: () => [1, 0, 0], trail: (t, k) => dash(0.76, 0.2, 48, k), string: [0.62, 0.12, 40], beam: { c: [0.3, 0.025, 30], rough: 0.8, metal: 0.1, alpha: 0.85 } },
  // Void trails fade out through alpha, not only through colour.
  void: { tone: () => [1, 0, 0], trail: (t, k) => [0.5 - 0.055 * k, 0.2, 298, 1 - 0.24 * k], string: [0.5, 0.12, 300], beam: { c: [0.2, 0.03, 300], rough: 0.5, metal: 0.2, alpha: 0.85 } },
  plasma: { tone: () => [1, 0, 0], trail: (t, k) => dash(0.86, 0.17, 200 + 130 * t, k, 1), string: [0.85, 0.12, 215], beam: { c: [0.4, 0.05, 235], rough: 0.4, metal: 0.4, alpha: 0.85 } },
};
// Shared by the animated skins; the draw call writes it, so rest costs nothing.
const skinT = { value: 0 };
const HIDDEN: SkinId[] = ['lava', 'void', 'plasma'];
// Five taps on the beam inside three seconds step to the next hidden skin.
const TAPS = 5, TAP_MS = 3000;
let taps: number[] = [];
function beamTap(t: number) {
  taps.push(t);
  while (taps.length && t - taps[0] > TAP_MS) taps.shift();
  if (taps.length < TAPS) return;
  taps = [];
  const i = HIDDEN.indexOf(skin);
  applySkin(i < 0 ? HIDDEN[0] : i + 1 < HIDDEN.length ? HIDDEN[i + 1] : rowSkin);
}

/* ---------- trails: stencil afterimages in each swing plane ---------- */
// Each bob drags a flat band along its arc.
// The band is cut into dashes that narrow and darken with age.
const HIST = 60, BANDS = 5, SPAN = 0.5, CUT = 0.3;
const TRAIL_VS = /* glsl */ `
uniform float uNow, uGrow, uW, uSpan;
attribute vec3 aP;
varying float vAge, vOff, vN;
// position holds angle, sample time and side; aP holds length, z and index.
void main() {
  vAge = (uNow - position.y) / uSpan;
  vN = aP.z;
  vOff = position.z * uW;
  float r = aP.x * uGrow + vOff;
  // Newer samples sit a hair nearer the camera, so folds never fight.
  float z = aP.y + 0.004 * (1.0 - clamp(vAge, 0.0, 1.0));
  vec3 p = vec3(r * sin(position.x), -r * cos(position.x), z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const TRAIL_FS = /* glsl */ `
uniform sampler2D uBands;
uniform float uW;
varying float vAge, vOff, vN;
const float B = ${BANDS.toFixed(1)}, CUT = ${CUT.toFixed(2)};
void main() {
  float b = vAge * B, k = floor(b), f = b - k;
  // Derivatives come before any discard.
  float ew = max(fwidth(vOff), 1e-5), eb = max(fwidth(b), 1e-5);
  if (vAge < 0.0 || vAge >= 1.0) discard;
  // Older dashes step narrower.
  float w = uW * (1.0 - 0.6 * k / (B - 1.0));
  float a = clamp((w - abs(vOff)) / ew + 0.5, 0.0, 1.0)
          * clamp(min(f, 1.0 - CUT - f) / eb + 0.5, 0.0, 1.0);
  if (a <= 0.0) discard;
  vec4 c = texelFetch(uBands, ivec2(int(k), int(vN + 0.5)), 0);
  gl_FragColor = vec4(c.rgb, a * c.a);
  #include <colorspace_fragment>
}`;

/* ---------- strings: flat quads of fixed screen width ---------- */
// aSide.x picks the edge; aSide.y flips the far end's direction.
// Both ends then offset to the same side of the string.
const STRING_VS = /* glsl */ `
uniform vec2 uRes;
uniform float uPx;
attribute vec3 aOther;
attribute vec2 aSide;
varying float vT;
void main() {
  // vT runs 0 at the beam to 1 at the bead.
  vT = 0.5 - 0.5 * aSide.y;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vec4 o = projectionMatrix * modelViewMatrix * vec4(aOther, 1.0);
  vec2 d = normalize((o.xy / o.w - p.xy / p.w) * uRes + 1e-6) * aSide.y;
  p.xy += vec2(-d.y, d.x) * aSide.x * uPx / uRes * p.w;
  gl_Position = p;
}`;
const STRING_FS = /* glsl */ `
uniform vec3 uColor;
uniform float uAlpha;
varying float vT;
void main() {
  // The string fades in from the beam down to the bead.
  gl_FragColor = vec4(uColor, uAlpha * mix(0.04, 1.0, smoothstep(0.0, 0.9, vT)));
  #include <colorspace_fragment>
}`;
// String width in CSS pixels.
const STRING_PX = 1;

/* ---------- the beam: a dark I-section ---------- */
// Flange width and thickness, web thickness, overall height.
// The lower flange breaks at each hanger, so every V has a slot.
const FW = 0.064, FT = 0.009, WEB = 0.014, BH = 0.05;

/* ---------- rendering ---------- */
let THREE: ThreeModule = null!, renderer: Three.WebGLRenderer = null!, scene: Three.Scene = null!, camera: Three.PerspectiveCamera | Three.OrthographicCamera = null!, persp: Three.PerspectiveCamera = null!, iso: Three.OrthographicCamera = null!, balls: Three.InstancedMesh = null!, strings: Three.Mesh<Three.BufferGeometry, Three.ShaderMaterial> = null!, bar: Three.InstancedMesh = null!, M: Three.TypedArray = null!, SP: Float32Array = null!, SO: Float32Array = null!;
let trails: Three.Mesh<Three.BufferGeometry, Three.ShaderMaterial> = null!, TP: Float32Array = null!, BT: Float32Array<ArrayBuffer> = null!, bandTex: Three.DataTexture = null!;
let ray: Three.Raycaster = null!, ndc: Three.Vector2 = null!, tmp: Three.Vector3 = null!, look: Three.Vector3 = null!, ready = false, lowDpr = false, pw = 1, ph = 1;
// The camera sits past the long end, off-axis, above the bar.
// Wide and tall panels each get their own yaw and lens.
const YAW = [0.4, 0.14], FOV = [28, 40], EYE = -0.06, AIM0: Vec3Tuple = [0, -0.76, 0];
let yaw = YAW[0], yLo = -0.8, yHi = 0.8;
// The bar's strips at the last fit; -1 means no fit yet.
let barTop = -1, barFoot = -1;
let frame0: Three.Vector3[] = [];

// A lacquered bead: a sphere with a cut groove, a flat top and a neck.
// Each strip keeps its own normals, so the cut edges stay crisp.
// Strip points are radius, height, normal radius, normal height, shade.
function bead(seg: number) {
  const G = 0.16, IN = 0.8, TOP = 1.2, NECK = 0.17, g0 = Math.asin(G), t0 = (66 * Math.PI) / 180;
  const arc = (a0: number, a1: number, k: number, s: number): Profile[] => Array.from({ length: k + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / k;
    return [Math.cos(a), Math.sin(a), Math.cos(a), Math.sin(a), s];
  });
  const ce = Math.cos(g0), rt = Math.cos(t0), yt = Math.sin(t0);
  const strips: Profile[][] = [
    arc(-Math.PI / 2, -g0, 16, 1),
    [[ce, -G, 0, 1, 0.3], [IN, -G, 0, 1, 0.3]],
    [[IN, -G, 1, 0, 0.16], [IN, G, 1, 0, 0.16]],
    [[IN, G, 0, -1, 0.3], [ce, G, 0, -1, 0.3]],
    arc(g0, t0, 12, 1),
    [[rt, yt, 0, 1, 0.85], [NECK, yt, 0, 1, 0.85]],
    [[NECK, yt, 1, 0, 0.4], [NECK, TOP, 1, 0, 0.4]],
    [[NECK, TOP, 0, 1, 0.4], [0, TOP, 0, 1, 0.4]],
  ];
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  for (const strip of strips) {
    const base = pos.length / 3, P = strip.length;
    for (let i = 0; i <= seg; i++) {
      const a = (TAU * i) / seg, s = Math.sin(a), c = Math.cos(a);
      for (const [r, y, nr, ny, k] of strip) {
        pos.push(r * s, y, r * c);
        nor.push(nr * s, ny, nr * c);
        col.push(k, k, k);
      }
    }
    // Profiles run bottom to top, so these faces wind outward.
    for (let i = 0; i < seg; i++) {
      for (let j = 0; j < P - 1; j++) {
        const a = base + i * P + j, b = a + P;
        idx.push(a, b, a + 1, b + 1, a + 1, b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
// The trail mesh holds HIST samples per pendulum, two vertices each.
// Indices run far row to near row and old to new.
// Depth then sorts the dashes; blending only softens their edges.
function makeTrails() {
  TP = new Float32Array(NMAX * HIST * 6);
  const TA = new Float32Array(NMAX * HIST * 6), idx = new Uint16Array(NMAX * (HIST - 1) * 6);
  let q = 0;
  for (let n = NMAX - 1; n >= 0; n--) {
    for (let i = HIST - 2; i >= 0; i--) {
      const a = (n * HIST + i) * 2;
      idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], q);
      q += 6;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(TP, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aP', new THREE.BufferAttribute(TA, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  BT = new Float32Array(BANDS * NMAX * 4);
  bandTex = new THREE.DataTexture(BT, BANDS, NMAX, THREE.RGBAFormat, THREE.FloatType);
  bandTex.minFilter = bandTex.magFilter = THREE.NearestFilter;
  bandTex.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uNow: { value: 0 }, uGrow: { value: 0 }, uW: { value: 0.05 }, uSpan: { value: SPAN }, uBands: { value: bandTex } },
    vertexShader: TRAIL_VS,
    fragmentShader: TRAIL_FS,
    side: THREE.DoubleSide,
    transparent: true,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  return mesh;
}
// Each string has four corners; each corner knows the far end.
function makeStrings() {
  const V = NMAX * 2 * 4;
  SP = new Float32Array(V * 3);
  SO = new Float32Array(V * 3);
  const side = new Float32Array(V * 2), idx = new Uint16Array(NMAX * 2 * 6);
  for (let i = 0; i < NMAX * 2; i++) {
    side.set([-1, 1, 1, 1, -1, -1, 1, -1], i * 8);
    const a = i * 4;
    idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(SP, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aOther', new THREE.BufferAttribute(SO, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aSide', new THREE.BufferAttribute(side, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uPx: { value: STRING_PX }, uAlpha: { value: 0.42 }, uColor: { value: new THREE.Color().setRGB(...linear([0.8, 0.012, 272])) } },
    vertexShader: STRING_VS,
    fragmentShader: STRING_FS,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  return mesh;
}
// Writes string i from end a to end b.
function putString(i: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  for (let k = 0; k < 4; k++) {
    const p = (i * 4 + k) * 3, near = k < 2;
    SP[p] = near ? ax : bx; SP[p + 1] = near ? ay : by; SP[p + 2] = near ? az : bz;
    SO[p] = near ? bx : ax; SO[p + 1] = near ? by : ay; SO[p + 2] = near ? bz : az;
  }
}
// Unit boxes make the beam: top flange, web, then lower flange pieces.
function makeBeam() {
  // Dark gunmetal, half sunk into the stage, with a soft sheen.
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.3, transparent: true, opacity: 0.8 });
  mat.color.setRGB(...linear([0.44, 0.016, 272]));
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, NMAX + 3);
  mesh.frustumCulled = false;
  return mesh;
}
// Seven bead materials, all built at start so a swap never compiles.
// Each patched material gets its own program key.
function patch(mat: Three.Material, key: string, o: { head?: string; color?: string; emit?: string; opaque?: string }) {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = sh => {
    sh.uniforms.uT = skinT;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLoc;\nvarying float vSeed;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;\nvSeed = float(gl_InstanceID);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uT;\nvarying vec3 vLoc;\nvarying float vSeed;\n${NOISE_HASH}\n${NOISE_VALUE}\n${o.head ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.color ?? ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${o.emit ?? ''}`)
      .replace('#include <opaque_fragment>', o.opaque ?? '#include <opaque_fragment>');
  };
  return mat;
}
const VIEW_DIR = 'vec3 vd = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition);';
function makeSkins() {
  const sk = {} as Record<SkinId, Three.Material>;
  const srgb = (r: number, g: number, b: number) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
  sk.lacquer = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.24, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 });
  // Glass: a dim tinted body, strong reflections, and alpha that rises with the edge and the glints.
  sk.glass = patch(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color().setScalar(0.22), vertexColors: true, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02,
    envMapIntensity: 1.8, transparent: true, depthWrite: false,
  }), 'pend-glass', {
    opaque: `${VIEW_DIR}
      float fr = pow(1.0 - clamp(abs(dot(normal, vd)), 0.0, 1.0), 2.5);
      // A marble focuses the key into a bright tinted crescent below.
      float cau = pow(clamp(0.5 - 0.5 * normal.y, 0.0, 1.0), 3.0) * (1.0 - fr);
      outgoingLight += vColor.rgb * (0.6 * cau + 0.35 * fr);
      float ga = clamp(0.2 + 0.55 * fr + max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), 0.2, 1.0);
      gl_FragColor = vec4(outgoingLight / ga, ga);`,
  });
  // Oak: growth rings around the swing axis, with fine fibre and a satin oil coat.
  sk.oak = patch(new THREE.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.5, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.35,
  }), 'pend-oak', {
    color: `{
      vec3 q = vLoc;
      float rr = length(q.xy - 0.3 * vec2(sin(vSeed * 2.3), cos(vSeed * 1.7)));
      float ring = rr * 7.0 + 1.6 * (nsValue3(q * 1.7 + vSeed * 5.3) - 0.5) + vSeed * 0.43;
      float late = pow(fract(ring), 2.5);
      float fibre = nsValue3(vec3(q.x * 38.0, q.y * 38.0, q.z * 3.0) + vSeed);
      vec3 honey = pow(vec3(0.80, 0.55, 0.27), vec3(2.2)), dark = pow(vec3(0.52, 0.31, 0.13), vec3(2.2));
      diffuseColor.rgb *= mix(honey, dark, late * 0.65) * (0.9 + 0.2 * fibre);
    }`,
  });
  sk.brass = new THREE.MeshStandardMaterial({ color: srgb(0.9, 0.7, 0.3), vertexColors: true, roughness: 0.18, metalness: 1, envMapIntensity: 1.4 });
  // Lava: dark crust over glowing seams from the edges of a 3D cell pattern.
  sk.lava = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85, metalness: 0 }), 'pend-lava', {
    head: `float lavaK = 0.0;
      vec2 cells(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        float d1 = 9.0, d2 = 9.0;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
          vec3 g = vec3(float(x), float(y), float(z));
          float d = length(g + nsHash33(i + g) - f);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        return vec2(d1, d2);
      }`,
    color: `{
      vec2 c = cells(vLoc * 3.2 + vSeed * 7.13);
      float rk = nsValue3(vLoc * 9.0 + vSeed);
      lavaK = 1.0 - smoothstep(0.0, 0.11, c.y - c.x + 0.04 * (rk - 0.5));
      diffuseColor.rgb *= vec3(0.11, 0.09, 0.08) * (0.6 + 0.8 * rk);
    }`,
    emit: 'totalEmissiveRadiance += vec3(1.7, 0.42, 0.06) * lavaK * (0.85 + 0.15 * sin(uT * 1.6 + vSeed));',
  });
  // Void: black, unlit, with a thin violet rim at grazing angles.
  sk.void = patch(new THREE.MeshLambertMaterial({ color: 0x000000, vertexColors: true }), 'pend-void', {
    emit: `{
      ${VIEW_DIR}
      float fr = pow(1.0 - clamp(abs(dot(normal, vd)), 0.0, 1.0), 5.0);
      totalEmissiveRadiance += vec3(0.42, 0.12, 1.0) * fr * 0.9;
    }`,
  });
  // Plasma: a warped noise swirl that drifts from cyan to magenta; it moves with row time.
  sk.plasma = patch(new THREE.MeshStandardMaterial({ color: new THREE.Color().setScalar(0.02), vertexColors: true, roughness: 0.3, metalness: 0 }), 'pend-plasma', {
    emit: `{
      ${VIEW_DIR}
      vec3 p = vLoc * 2.0 + vSeed * 3.7;
      float t = uT * 0.9;
      vec3 w = vec3(nsValue3(p + vec3(t, 0.0, 0.0)), nsValue3(p + vec3(0.0, t, 5.0)), nsValue3(p + vec3(3.0, t, t)));
      float s = nsValue3(p * 1.6 + w * 2.2 + t * 0.5);
      float b = 0.5 + 0.5 * sin(s * 9.0 + t * 2.0);
      float fr = pow(1.0 - clamp(abs(dot(normal, vd)), 0.0, 1.0), 3.0);
      totalEmissiveRadiance += mix(vec3(0.0, 0.9, 1.0), vec3(1.0, 0.1, 0.85), smoothstep(0.25, 0.75, s)) * (0.5 + 1.6 * b * b + fr);
    }`,
  });
  return sk;
}
let skinMat: Record<SkinId, Three.Material> = null!;
function shapeBeam() {
  const len = (N - 1) * rig.GAP + 0.24, s = vee + 0.008, m = new THREE.Matrix4();
  let i = 0;
  const box = (x: number, y: number, z: number, w: number, h: number, d: number) => bar.setMatrixAt(i++, m.makeScale(w, h, d).setPosition(x, y, z));
  box(0, BH - FT / 2, 0, FW, FT, len);
  box(0, BH / 2, 0, WEB, BH - 2 * FT, len);
  // The loop runs n down, so z rises along the beam.
  let from = -len / 2;
  for (let n = N - 1; n >= 0; n--) {
    box(0, FT / 2, (from + ZP[n] - s) / 2, FW, FT, ZP[n] - s - from);
    from = ZP[n] + s;
  }
  box(0, FT / 2, (from + len / 2) / 2, FW, FT, len / 2 - from);
  bar.count = i;
  bar.instanceMatrix.needsUpdate = true;
}
// New samples enter at slot 0; older ones shift one slot along.
// Each row's last sample spills into the next row's slot 0.
// The fresh write then replaces it, and the side values keep their order.
function push() {
  TP.copyWithin(6, 0, N * HIST * 6 - 6);
  for (let n = 0; n < N; n++) {
    const o = n * HIST * 6;
    TP[o] = TP[o + 3] = TH[n];
    TP[o + 1] = TP[o + 4] = simT;
  }
}
// Bob and dash colours: each dash is darker and a little cooler.
function paint() {
  const col = new THREE.Color(), sk = SKINS[skin];
  for (let n = 0; n < N; n++) {
    const t = n / (N - 1);
    balls.setColorAt(n, col.setRGB(...linear(sk.tone(t, n))));
    for (let k = 0; k < BANDS; k++) {
      const [L, C, h, a] = sk.trail(t, k);
      BT.set([...linear([L, C, h]), a], (n * BANDS + k) * 4);
    }
  }
  balls.instanceColor!.needsUpdate = true;
  bandTex.needsUpdate = true;
}
// A swap changes uniforms and the bead material only; every program is already compiled.
function applySkin(id: SkinId) {
  skin = id;
  if (!balls) return;
  const sk = SKINS[id], bm = bar.material as Three.MeshStandardMaterial;
  balls.material = skinMat[id];
  bm.color.setRGB(...linear(sk.beam.c));
  bm.roughness = sk.beam.rough;
  bm.metalness = sk.beam.metal;
  bm.opacity = sk.beam.alpha;
  strings.material.uniforms.uColor.value.setRGB(...linear(sk.string));
  paint();
  if (ready) draw(false);
}

// Sets up a count: lengths, tuning, notes and the scene.
function build(c: number) {
  N = c;
  rig = RIGS[c];
  vee = rig.GAP * 0.32;
  const D = Math.min(N, 15);
  for (let n = 0; n < NMAX; n++) { TH[n] = VE[n] = AIM[n] = 0; HOLD[n] = 0; }
  for (let n = 0; n < N; n++) {
    LEN[n] = (rig.K / (rig.K + n)) ** 2;
    ZP[n] = ((N - 1) / 2 - n) * rig.GAP;
    tuneOne(n, swing());
    const d = Math.round((n * (D - 1)) / (N - 1));
    PITCH[n] = ROOT * 2 ** ((12 * Math.floor(d / 5) + STEPS[d % 5]) / 12);
    PAN[n] = ((2 * n) / (N - 1) - 1) * 0.6;
  }
  goAt = stopAt = -1;
  armed = false;
  rPrev = 0;
  if (!balls) return;
  balls.count = N;
  for (let n = 0; n < NMAX; n++) M.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], n * 16);
  paint();
  strings.geometry.setDrawRange(0, N * 2 * 6);
  // Trail history starts long expired, at rest.
  const g = trails.geometry, TA = g.attributes.aP.array;
  for (let n = 0; n < N; n++) {
    for (let i = 0; i < HIST * 2; i++) {
      const v = (n * HIST * 2 + i) * 3;
      TA[v] = LEN[n]; TA[v + 1] = ZP[n]; TA[v + 2] = n;
      TP[v] = 0; TP[v + 1] = -1e4; TP[v + 2] = i % 2 ? 1 : -1;
    }
  }
  g.attributes.aP.needsUpdate = true;
  g.attributes.position.needsUpdate = true;
  g.setDrawRange((NMAX - N) * (HIST - 1) * 6, N * (HIST - 1) * 6);
  shapeBeam();
  frame0 = framePoints();
  fit(pw, ph);
}

// Budget caps drawing-buffer pixels, so big screens keep their frame rate.
function fitRenderer(cap: number, onSize: (w: number, h: number) => void, budget = Infinity) {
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
// Points that must stay in view: bar ends and every ball's swing.
function framePoints() {
  const b = rig.BALL * 1.25, half = ((N - 1) / 2) * rig.GAP + 0.12;
  const pts: Vec3Tuple[] = [[0, BH, half], [0, BH, -half]];
  const s = Math.sin(0.42), c = Math.cos(0.42);
  for (let n = 0; n < N; n++) {
    const L = LEN[n];
    pts.push([L * s + b, -L * c, ZP[n]], [-L * s - b, -L * c, ZP[n]], [0, -L - b, ZP[n]]);
  }
  return pts.map(p => new THREE.Vector3(...p));
}
// Places the camera at distance d; returns the row's screen box.
function place(d: number, box: number[]) {
  const k = d / Math.hypot(yaw, 1);
  persp.position.set(look.x + yaw * k, EYE, look.z + k);
  persp.lookAt(look);
  persp.updateMatrixWorld();
  box[0] = box[1] = Infinity;
  box[2] = box[3] = -Infinity;
  for (const p of frame0) {
    tmp.copy(p).applyMatrix4(persp.matrixWorldInverse);
    if (tmp.z > -0.1) return false;
    tmp.applyMatrix4(persp.projectionMatrix);
    box[0] = Math.min(box[0], tmp.x); box[2] = Math.max(box[2], tmp.x);
    box[1] = Math.min(box[1], tmp.y); box[3] = Math.max(box[3], tmp.y);
  }
  return (box[2] - box[0]) / 2 <= 0.88 && box[3] - box[1] <= yHi - yLo;
}
// The warp tag sits beside the top bar parts, or under them.
function placeWarp(w: number, c: ReturnType<typeof ui.cover>) {
  const tops = c.rects.filter(r => r.y1 <= c.top);
  let room = Infinity, y0 = c.top;
  for (const r of tops) {
    room = Math.min(room, Math.max(r.x0 - w / 2, w / 2 - r.x1));
    y0 = Math.min(y0, r.y0);
  }
  const y = tops.length && room > 48 ? y0 + (c.top - y0 - 22) / 2 : c.top + 8;
  warpEl.style.top = `${Math.round(y)}px`;
}
// Both views fit the row into the same screen box.
// The bar's top and foot strips bound that box.
function fit(w: number, h: number) {
  pw = w;
  ph = h;
  const c = ui.cover();
  barTop = c.top;
  barFoot = c.bottom;
  placeWarp(w, c);
  yHi = Math.min(0.88, 1 - (2 * (barTop + 8)) / h);
  yLo = Math.max(-0.9, -1 + (2 * (barFoot + 8)) / h);
  // A stage lower than the two strips keeps a least box.
  if (yHi - yLo < 0.5) {
    const mid = clamp((yHi + yLo) / 2, -0.65, 0.63);
    yHi = mid + 0.25;
    yLo = mid - 0.25;
  }
  look.set(...AIM0);
  fitPersp(w, h);
  fitIso(w / h);
}
// Back off until the row fits; a lens shift centres it above the bar.
function fitPersp(w: number, h: number) {
  persp.aspect = w / h;
  const tall = w / h < 1;
  persp.fov = FOV[+tall];
  yaw = YAW[+tall];
  persp.updateProjectionMatrix();
  const box = [0, 0, 0, 0];
  let lo = 0.5, hi = 40;
  for (let k = 0; k < 36; k++) {
    const d = (lo + hi) / 2;
    if (place(d, box)) hi = d; else lo = d;
  }
  place(hi, box);
  const e = persp.projectionMatrix.elements;
  e[8] += (box[0] + box[2]) / 2;
  e[9] += (box[1] + box[3]) / 2 - (yLo + yHi) / 2;
  persp.projectionMatrixInverse.copy(persp.projectionMatrix).invert();
}
// The iso view looks down the cube diagonal, with no perspective.
// Its frame scales so the row's box fills the same screen box.
function fitIso(a: number) {
  iso.position.set(look.x + 10, look.y + 10, look.z + 10);
  iso.lookAt(look);
  iso.updateMatrixWorld();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of frame0) {
    tmp.copy(p).applyMatrix4(iso.matrixWorldInverse);
    x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x);
    y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y);
  }
  const sy = Math.max((x1 - x0) / 1.76 / a, (y1 - y0) / (yHi - yLo)), sx = sy * a;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - ((yLo + yHi) / 2) * sy;
  iso.left = cx - sx; iso.right = cx + sx;
  iso.top = cy + sy; iso.bottom = cy - sy;
  iso.updateProjectionMatrix();
}
function ballAt(n: number, v: Three.Vector3) {
  const L = LEN[n] * grow;
  return v.set(L * Math.sin(TH[n]), -L * Math.cos(TH[n]), ZP[n]);
}
function draw(fresh: boolean) {
  const pop = clamp(grow * 1.6), s = Math.max(1e-5, rig.BALL * pop);
  for (let n = 0; n < N; n++) {
    const sn = Math.sin(TH[n]), c = Math.cos(TH[n]), L = LEN[n] * grow;
    const x = L * sn, y = -L * c, z = ZP[n], o = n * 16;
    // The bead turns with its string and scales to its rig.
    M[o] = s * c; M[o + 1] = s * sn; M[o + 4] = -s * sn; M[o + 5] = s * c; M[o + 10] = s;
    M[o + 12] = x; M[o + 13] = y; M[o + 14] = z;
    // Two strings in a V rise from the neck tip into the beam's slot.
    const tx = x - sn * s * 1.2, ty = y + c * s * 1.2;
    putString(n * 2, 0, FT, z + vee, tx, ty, z);
    putString(n * 2 + 1, 0, FT, z - vee, tx, ty, z);
  }
  balls.instanceMatrix.needsUpdate = true;
  strings.geometry.attributes.position.needsUpdate = true;
  strings.geometry.attributes.aOther.needsUpdate = true;
  if (fresh) trails.geometry.attributes.position.needsUpdate = true;
  const u = trails.material.uniforms;
  u.uNow.value = simT;
  skinT.value = simT;
  u.uGrow.value = grow;
  u.uW.value = rig.BALL * 0.95 * pop;
  renderer.render(scene, camera);
}

/* ---------- counts: the row retracts, then the new row drops in ---------- */
let grow = 0, phase = 0, phaseT = 0, from = 0, nextN = 20, dropped = false;
const backOut: (u: number) => number = u => { const v = u - 1; return 1 + v * v * (2.9 * v + 1.9); };
function drop() {
  dropped = true;
  phase = 2;
  phaseT = 0;
  // Each new bob rings as it lands, long strings first.
  if (kit.live()) for (let n = 0; n < N; n++) chime(n, 0.4, 0.18 + (n * 0.5) / N, true);
  wake();
}
function tween(dt: number) {
  phaseT += dt;
  if (phase === 1) {
    const u = clamp(phaseT / (reduce ? 0.12 : 0.3));
    grow = from * (1 - u * u * u);
    if (u >= 1) { build(nextN); drop(); }
  } else {
    const u = clamp(phaseT / (reduce ? 0.2 : 0.9));
    grow = reduce ? 1 - (1 - u) ** 3 : backOut(u);
    if (u >= 1) { grow = 1; phase = 0; }
  }
}
function setCount(c: number) {
  if (!RIGS[c]) return;
  store.set(COUNT_KEY, String(c));
  nextN = c;
  if (!ready || (c === N && phase !== 1)) return;
  endDrag();
  goAt = stopAt = -1;
  HOLD.fill(0);
  if (phase === 1) return;
  if (grow > 0.001) { phase = 1; phaseT = 0; from = grow; wake(); }
  else { build(c); drop(); }
}

/* ---------- one loop, only while something moves ---------- */
let raf = 0, last = 0, onScreen = true, slow = 0, armed = false, rPrev = 0, sub = 0, quietAt = -1e9;
const hits: Hit[] = [];

/* ---------- time warp: hold to rush the row ---------- */
// Hold on empty stage, or hold Shift, to run time fast.
// The warp brakes back to real time as the row lines up.
const WARP_DELAY = 120;
let warp = 1, shiftHeld = false, pressAt = 0, warpShown = '';
const warpMax = () => (reduce ? 3 : 6);
const warpEl = document.getElementById('warp')!;
function warpTo(dt: number) {
  const hand = ptr >= 0 && !solo && performance.now() - pressAt > WARP_DELAY;
  // A caught string, a lift or a stop holds time at its real pace.
  const on = (shiftHeld || hand) && goAt < 0 && stopAt < 0 && !HOLD.some(Boolean);
  const target = on ? 1 + (warpMax() - 1) * clamp((0.9 - Math.max(0, rPrev)) / 0.4) : 1;
  // Warp builds slowly and drops fast.
  warp += (target - warp) * (1 - Math.exp(-dt / (target > warp ? 0.4 : 0.08)));
  if (Math.abs(warp - target) < 0.005) warp = target;
}
// The readout writes only when its rounded value changes.
function showWarp(w: number) {
  const t = w > 1.05 ? `${w.toFixed(1)}×` : '';
  if (t === warpShown) return;
  warpShown = t;
  warpEl.classList.toggle('on', !!t);
  if (t) (warpEl.lastChild as Text).data = t;
}
function wake() {
  if (!raf && ready && onScreen) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function frame(ms: number) {
  raf = 0;
  const raw = Math.max(0, (ms - last) / 1000), dt = Math.min(raw, 0.05);
  last = ms;
  // Sustained slow frames drop the pixel ratio to 1.
  if (!lowDpr) {
    slow = raw > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 20) { lowDpr = true; dispatchEvent(new Event('perf-low')); }
  }
  if (phase) tween(dt);
  warpTo(dt);
  const sd = dt * warp, steps = Math.ceil(sd / H - 1e-6), h = steps ? sd / steps : 0, rt = h / warp;
  hits.length = 0;
  let fresh = false;
  for (let k = 0; k < steps; k++) {
    step(h, k * rt, hits, rt);
    if (goAt >= 0 && simT >= goAt - 1e-9) letGo();
    // Trails sample every second step, 120 times a second.
    if (++sub >= 2) { sub = 0; push(); fresh = true; }
  }
  chimes(hits);
  // The bell rings at the peak of a return to full coherence.
  const r = coherence();
  if (Number.isNaN(r)) rPrev = 0;
  else {
    if (r < 0.4) armed = true;
    if (armed && rPrev > 0.97 && r < rPrev) { armed = false; bell(); }
    rPrev = r;
  }
  let busy = ptr >= 0 || goAt >= 0 || phase > 0, moving = false, sum = 0;
  for (let n = 0; n < N; n++) {
    if (HOLD[n]) { busy = true; continue; }
    // Swings under a pixel come to rest.
    const a = Math.hypot(TH[n], VE[n] / OM[n]);
    if (a < 0.0015) TH[n] = VE[n] = 0;
    else { moving = true; sum += a; }
  }
  if (!moving) stopAt = -1;
  if (busy || moving) quietAt = simT;
  hum(Number.isNaN(r) ? 0 : r, sum / N);
  showWarp(moving ? warp : 1);
  showStop((moving || goAt >= 0) && stopAt < 0);
  draw(fresh);
  // The loop runs on until the last dash has faded.
  if (busy || moving || simT - quietAt < SPAN) {
    if (onScreen) raf = requestAnimationFrame(frame);
  } else {
    warp = 1;
    showStop(false);
    hum(0, 0);
    kit.rest(() => !raf && ptr < 0);
  }
}

/* ---------- input ---------- */
let ptr = -1, solo = false, px0 = 0, py0 = 0;
const A2: [number, number] = [0, 0], B2: [number, number] = [0, 0], V3 = { x: 0, y: 0 };
function local(e: PointerEvent) {
  const r = panel.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}
function screen(v: Three.Vector3, o: [number, number]) {
  tmp.copy(v).project(camera);
  o[0] = (tmp.x + 1) * 0.5 * pw;
  o[1] = (1 - tmp.y) * 0.5 * ph;
  return o;
}
// A ball's radius on screen, in panel pixels.
function radiusPx(v: Three.Vector3) {
  if (camera === iso) return (rig.BALL * ph) / (iso.top - iso.bottom);
  return (rig.BALL / camera.position.distanceTo(v)) * (ph / 2 / Math.tan(((camera as Three.PerspectiveCamera).fov * Math.PI) / 360));
}
// The nearest ball under the pointer, or -1.
function pick(x: number, y: number) {
  let best = -1, bd = Infinity;
  const v = new THREE.Vector3();
  for (let n = 0; n < N; n++) {
    ballAt(n, v);
    const [sx, sy] = screen(v, A2), rp = radiusPx(v), d = camera.position.distanceTo(v);
    if (Math.hypot(sx - x, sy - y) < rp * 1.3 + 4 && d < bd) { bd = d; best = n; }
  }
  return best;
}
// The beam's top line on screen, with a tap margin.
function onBeam(x: number, y: number) {
  const v = new THREE.Vector3(0, BH * 0.5, 0), half = ((N - 1) / 2) * rig.GAP + 0.12;
  const k = radiusPx(v) / rig.BALL;
  const [ax, ay] = screen(v.set(0, BH * 0.5, -half), A2), [bx, by] = screen(v.set(0, BH * 0.5, half), B2);
  return segDist(x, y, ax, ay, bx, by) < Math.max(10, BH * 0.6 * k);
}
function grab(n: number) {
  HOLD[n] = 1;
  AIM[n] = TH[n];
}
const side = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
function segDist(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}
// Sweeping catches every pendulum whose string the pointer crosses.
// Each caught string plucks its note, so a sweep strums the row.
function sweep(x0: number, y0: number, x1: number, y1: number) {
  const v = new THREE.Vector3();
  for (let n = 0; n < N; n++) {
    if (HOLD[n]) continue;
    const [ax, ay] = screen(v.set(0, 0, ZP[n]), A2);
    ballAt(n, v);
    const rp = radiusPx(v), [bx0, by0] = screen(v, B2), l = Math.hypot(bx0 - ax, by0 - ay) || 1;
    const bx = bx0 + ((bx0 - ax) / l) * rp, by = by0 + ((by0 - ay) / l) * rp;
    const crossed = side(x0, y0, x1, y1, ax, ay) * side(x0, y0, x1, y1, bx, by) <= 0
      && side(ax, ay, bx, by, x0, y0) * side(ax, ay, bx, by, x1, y1) <= 0;
    if (crossed || segDist(x1, y1, ax, ay, bx, by) < Math.max(4, rp * 0.6)) {
      grab(n);
      chime(n, 0.5, 0, true);
    }
  }
}
// Held balls aim at the pointer's ray where it meets their plane.
function aimAll(x: number, y: number) {
  ndc.set((x / pw) * 2 - 1, 1 - (y / ph) * 2);
  ray.setFromCamera(ndc, camera);
  const o = ray.ray.origin, d = ray.ray.direction, top = reach();
  for (let n = 0; n < N; n++) {
    if (HOLD[n] !== 1 || Math.abs(d.z) < 1e-6) continue;
    const t = (ZP[n] - o.z) / d.z;
    if (t <= 0) continue;
    V3.x = o.x + d.x * t;
    V3.y = o.y + d.y * t;
    if (solo) AIM[n] = clamp(Math.atan2(V3.x, -V3.y), -top, top);
    else {
      // A swept ball rises to the pointer's height, on its side.
      const a = Math.acos(clamp(-V3.y / LEN[n], -1, 1));
      const sg = Math.abs(V3.x) > 1e-4 ? Math.sign(V3.x) : Math.sign(TH[n]) || 1;
      AIM[n] = sg * Math.min(top, a);
    }
  }
}
function endDrag() {
  if (ptr < 0) return;
  ptr = -1;
  for (let n = 0; n < N; n++) if (HOLD[n] === 1) { HOLD[n] = 0; cap(n); }
  panel.classList.remove('held');
  wake();
}
panel.addEventListener('pointerdown', e => {
  if (!ready || phase || ptr >= 0 || (e.pointerType === 'mouse' && e.button !== 0)) return;
  // Grabbing cancels a lift or a stop in progress.
  if (goAt >= 0) { goAt = -1; HOLD.fill(0); }
  stopAt = -1;
  const [x, y] = local(e), i = pick(x, y);
  // A tap on the beam counts toward the hidden skins and grabs nothing.
  if (i < 0 && onBeam(x, y)) { beamTap(e.timeStamp); return; }
  ptr = e.pointerId;
  pressAt = performance.now();
  solo = i >= 0;
  if (solo) { grab(i); chime(i, 0.3, 0, true); }
  else sweep(x, y, x, y);
  aimAll(x, y);
  px0 = x;
  py0 = y;
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  panel.classList.add('held');
  wake();
});
panel.addEventListener('pointermove', e => {
  if (!ready) return;
  const [x, y] = local(e);
  if (e.pointerId === ptr) {
    if (!solo) sweep(px0, py0, x, y);
    aimAll(x, y);
    px0 = x;
    py0 = y;
    wake();
    return;
  }
  if (e.pointerType === 'touch' || ptr >= 0 || phase) return;
  panel.classList.toggle('grab', pick(x, y) >= 0);
});
const letPtr: (e: PointerEvent) => void = e => { if (e.pointerId === ptr) endDrag(); };
panel.addEventListener('pointerup', letPtr);
panel.addEventListener('pointercancel', letPtr);
panel.addEventListener('lostpointercapture', letPtr);
panel.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') panel.classList.remove('grab'); });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if ((e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
  if (e.key === 'Shift') { shiftHeld = true; wake(); }
});
addEventListener('keyup', e => { if (e.key === 'Shift') shiftHeld = false; });
addEventListener('blur', () => { shiftHeld = false; });
// Stop is live while the row swings or lifts, and not yet braking.
let stopLive = false;
function showStop(on: boolean) {
  if (on === stopLive) return;
  stopLive = on;
  ui.action('stop').disabled = !on;
}
// The Isometric chip swaps the swinging camera for a fixed isometric view.
let isoOn = store.get(VIEW_KEY) === 'iso';
function setView(on: boolean) {
  isoOn = on;
  store.set(VIEW_KEY, on ? 'iso' : 'persp');
  viewBtn.pressed = on;
  if (!persp) return;
  camera = on ? iso : persp;
  if (ready) draw(false);
}
viewBtn.pressed = isoOn;
nextN = savedN;
whenVisible(panel, on => { onScreen = on; if (on) wake(); });

/* ---------- start: WebGL setup in idle slices ---------- */
function failed() {
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls();
}
// The row drops in once the intro card has gone.
function introGone() {
  return new Promise<void>(r => {
    const el = document.querySelector('.intro');
    if (!el || !el.parentNode) return r();
    const mo = new MutationObserver(() => { if (!el.isConnected) { mo.disconnect(); r(); } });
    mo.observe(el.parentNode, { childList: true });
    setTimeout(() => { mo.disconnect(); r(); }, 6000);
  });
}
// A studio for reflections: three soft boxes in a dark dome.
// Each bead's clear coat catches one broad key and one rim strip.
function studio() {
  const env = new THREE.Scene(), parts: (Three.BufferGeometry | Three.Material)[] = [];
  const add = (geo: Three.BufferGeometry, color: Three.Color, side: Three.Side, x = 0, y = 0, z = 0) => {
    const mat = new THREE.MeshBasicMaterial({ color, side });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (x || y || z) mesh.lookAt(0, 0, 0);
    env.add(mesh);
    parts.push(geo, mat);
  };
  add(new THREE.SphereGeometry(30, 32, 16), new THREE.Color().setRGB(0.014, 0.013, 0.022), THREE.BackSide);
  // The key box sits up and left, behind the viewer.
  add(new THREE.PlaneGeometry(16, 10), new THREE.Color().setScalar(5), THREE.DoubleSide, -9, 14, 12);
  // A tall strip at the far end draws a rim down every bead.
  add(new THREE.PlaneGeometry(3, 22), new THREE.Color().setRGB(2.2, 2.3, 2.6), THREE.DoubleSide, 16, 2, -6);
  // A faint, cool floor bounce lifts the undersides.
  add(new THREE.PlaneGeometry(26, 8), new THREE.Color().setRGB(0.32, 0.36, 0.5), THREE.DoubleSide, 0, -16, 4);
  return { env, dispose: () => parts.forEach(p => p.dispose()) };
}
async function start() {
  try {
    THREE = await import('three');
  } catch (err) {
    console.error(err);
    return failed();
  }
  stage('build');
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
  persp = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  iso = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
  camera = isoOn ? iso : persp;
  ray = new THREE.Raycaster();
  ndc = new THREE.Vector2();
  tmp = new THREE.Vector3();
  look = new THREE.Vector3();
  await idle();

  const pm = new THREE.PMREMGenerator(renderer);
  const room = studio();
  scene.environment = pm.fromScene(room.env, 0.04).texture;
  scene.environmentIntensity = 0.8;
  room.dispose();
  pm.dispose();
  // A warm key from upper left gives each bead one crisp highlight.
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.color.setRGB(...linear([0.97, 0.03, 75]));
  key.position.set(-2.5, 3, 3.5);
  // A cool rim from the far end cuts each bead's outline.
  const rim = new THREE.DirectionalLight(0xffffff, 1.6);
  rim.color.setRGB(...linear([0.8, 0.12, 255]));
  rim.position.set(2.5, 1.2, -4);
  scene.add(key, rim);

  bar = makeBeam();
  scene.add(bar);

  // Lacquer is a clear coat over the rainbow; the other skins swap in by name.
  const small = Math.min(innerWidth, innerHeight) < 700;
  skinMat = makeSkins();
  balls = new THREE.InstancedMesh(bead(small ? 32 : 48), skinMat[skin], NMAX);
  balls.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  balls.frustumCulled = false;
  // Glass blends, so it draws after the trails.
  balls.renderOrder = 1;
  M = balls.instanceMatrix.array;
  balls.setColorAt(0, new THREE.Color(1, 1, 1));
  scene.add(balls);

  strings = makeStrings();
  scene.add(strings);

  trails = makeTrails();
  scene.add(trails);

  applySkin(skin);
  build(nextN);
  panel.prepend(canvas);
  fitRenderer(2, (w, h) => {
    const su = strings.material.uniforms;
    renderer.getDrawingBufferSize(su.uRes.value);
    su.uPx.value = STRING_PX * renderer.getPixelRatio();
    fit(w, h);
    if (ready) draw(false);
  }, 2.2e6);
  if (pw === 1) fit(16, 9);
  // Bar v3 mounts late and can wrap; new strips refit the row.
  ui.onCover(() => {
    const c = ui.cover();
    if (pw <= 1 || (c.top === barTop && c.bottom === barFoot)) return;
    fit(pw, ph);
    if (ready) draw(false);
  });
  await idle();
  // Async compile keeps the physical-material build off the main thread.
  // Empty stand-ins carry the other skins, so every program compiles now.
  const stand = (Object.keys(skinMat) as SkinId[]).filter(id => id !== skin).map(id => {
    const m = new THREE.InstancedMesh(balls.geometry, skinMat[id], 1);
    m.count = 0;
    m.setColorAt(0, new THREE.Color(1, 1, 1));
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  await renderer.compileAsync(scene, camera);
  for (const m of stand) { scene.remove(m); m.dispose(); }
  ready = true;
  draw(false);
  requestAnimationFrame(() => canvas.classList.add('on'));
  stage('first-frame');
  // A count picked during the intro builds that row first.
  if (nextN !== N) build(nextN);
  await introGone();
  if (!dropped) drop();
}
start().catch(err => { console.error(err); failed(); });
