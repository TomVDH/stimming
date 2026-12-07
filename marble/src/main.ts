import { initPage, sound } from '../../shared/stim.js';
// The comb and the print are declared below; the bar calls them on input.
const ui = initPage({ id: 'marble', bar: {
  actions: [
    { verb: 'comb', key: 'C', onPress: () => startComb() },
    { verb: 'print', key: 'P', onPress: () => startPrint() },
  ],
  keys: [['click', 'drop ink'], ['drag', 'swirl the ink'], ['space', 'drop ink at random'], ['arrows', 'swirl the ink']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Drop ink'], ['hold', 'Grow a drop of ink'], ['drag', 'Swirl the ink'], ['click', 'Send the print away sooner'],
    ['space', 'Drop ink at random'], ['space', 'Send the print away sooner'], ['← → ↑ ↓', 'Swirl the ink'], ['C', 'Comb the ink'], ['P', 'Print the ink']],
} });
const panel = document.getElementById('stage')!, canvas = panel.querySelector('canvas')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; });
const TAU = Math.PI * 2, PI = Math.PI, D2R = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const idle = () => new Promise<void>(r => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 800 }) : setTimeout(r, 50)));
const nextFrame = () => new Promise(r => requestAnimationFrame(r));
// Seeded random keeps the opening pattern the same on every load.
const rng: (s: number) => () => number = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ---------- colour: OKLCH in, linear sRGB out ---------- */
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
function linear(L: number, C: number, h: number) {
  let c = lin(L, C, h);
  for (let i = 0; i < 24 && (Math.min(...c) < -1e-4 || Math.max(...c) > 1.0001); i++) c = lin(L, (C *= 0.9), h);
  return c.map(v => clamp(v));
}
// Indigo, oxblood, ochre, deep teal and sumi black.
const INKS = [[0.35, 0.13, 266], [0.41, 0.145, 24], [0.75, 0.145, 76], [0.47, 0.085, 198], [0.22, 0.012, 255]];
const CREAM = linear(0.93, 0.036, 86), PAPER = linear(0.975, 0.013, 92);
const WOOD = linear(0.45, 0.075, 52), STEEL = linear(0.7, 0.012, 250);
let inkI = 0;
// Each drop varies a touch in tone, so repeated rings stay distinct.
function nextInk(R = Math.random) {
  const [L, C, h] = INKS[inkI++ % INKS.length];
  return linear(L + (R() - 0.5) * 0.05, C * (0.92 + 0.12 * R()), h + (R() - 0.5) * 6);
}

/* ---------- sound: synthesised, started by the first gesture ---------- */
const MAXV = 14, LEAD = 0.004;
type Panner = StereoPannerNode | (GainNode & { pan?: AudioParam });
type Swish = { lo: BiquadFilterNode, hi: BiquadFilterNode, g: GainNode, k: number };
let ac: AudioContext = null!, out: GainNode = null!, noise: AudioBuffer = null!, askedAt = -1e9, voices = 0, plipNext = 0, restT = 0, swish: Swish = null!;
const jit: (x: number) => number = x => 1 + (Math.random() * 2 - 1) * x;
// Busy moments soften each voice; the compressor catches the rest.
const level = () => 1 / (1 + 0.07 * voices);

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
    // Two seconds of white noise feed every burst and the swish.
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    swishVoice();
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
// Once the tray settles, the context sleeps until the next gesture.
function rest() {
  clearTimeout(restT);
  if (!ac || ac.state !== 'running') return;
  restT = setTimeout(() => {
    if (!raf && !ptrs.size && ac.state === 'running') ac.suspend()?.catch(() => {});
  }, 1500);
}
const GESTURE_KEYS = new Set(['c', 'C', 'p', 'P', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter']);
function unlock(e: Event) {
  if (!sound.on || (e.type === 'keydown' && !GESTURE_KEYS.has((e as KeyboardEvent).key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!ac && e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
  audio();
}
// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

// Each voice pans with its place on the tray.
function bus(a: AudioContext, x: number): Panner {
  const p: Panner = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
  if (p.pan) p.pan.value = clamp(x, -1, 1) * 0.6;
  p.connect(out);
  return p;
}
// A drop lands: a small rising bubble over a soft thump.
function plip(x: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD;
  if (t < plipNext) return;
  plipNext = t + 0.035;
  const f = rand(430, 640), g = level() * jit(0.12), end = bus(a, x);
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 2.2 * jit(0.06), t + 0.055);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.2 * g, t + 0.004);
  og.gain.setTargetAtTime(0, t + 0.006, 0.026);
  o.connect(og).connect(end);
  o.start(t);
  o.stop(t + 0.22);
  const b = a.createOscillator(), bg = a.createGain();
  b.frequency.setValueAtTime(170 * jit(0.08), t);
  b.frequency.exponentialRampToValueAtTime(85, t + 0.06);
  bg.gain.setValueAtTime(0, t);
  bg.gain.linearRampToValueAtTime(0.22 * g, t + 0.003);
  bg.gain.setTargetAtTime(0, t + 0.004, 0.022);
  b.connect(bg).connect(end);
  b.start(t);
  b.stop(t + 0.2);
  track(o, og, end);
  track(b, bg);
}
// The swish: looped noise through a broad and a narrow band.
function swishVoice() {
  const src = ac.createBufferSource(), lo = ac.createBiquadFilter(), hi = ac.createBiquadFilter();
  const g = ac.createGain(), rg = ac.createGain();
  src.buffer = noise;
  src.loop = true;
  lo.type = 'bandpass'; lo.frequency.value = 400; lo.Q.value = 0.7;
  hi.type = 'bandpass'; hi.frequency.value = 900; hi.Q.value = 4.5;
  g.gain.value = 0;
  rg.gain.value = 0.55;
  src.connect(lo).connect(g);
  src.connect(hi).connect(rg).connect(g);
  g.connect(out);
  src.start();
  swish = { lo, hi, g, k: 0 };
}
// Loudness and brightness follow the stroke's speed.
function swishTo(speed: number) {
  if (!swish) return;
  const k = live() ? clamp(speed / 1.6) : 0;
  if (k < 0.01 && swish.k < 0.01) return;
  swish.k = k;
  const t = ac.currentTime;
  swish.g.gain.setTargetAtTime(0.32 * k ** 0.7, t, 0.07);
  swish.lo.frequency.setTargetAtTime(300 + 650 * k, t, 0.08);
  swish.hi.frequency.setTargetAtTime((650 + 1000 * k) * jit(0.2), t, 0.04);
}
// Paper rustle: crackling noise under a soft swell.
function rustle(dur: number, amp: number, f: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD, sr = a.sampleRate, n = Math.round(sr * dur);
  const buf = a.createBuffer(1, n, sr), d = buf.getChannelData(0), dec = Math.exp(-1 / (sr * 0.011));
  let env = 0;
  for (let i = 0; i < n; i++) {
    const sw = Math.sin((PI * i) / n) ** 1.4;
    if (Math.random() < (110 * sw) / sr) env = Math.max(env, 0.3 + 0.7 * Math.random());
    env *= dec;
    d[i] = (Math.random() * 2 - 1) * sw * (0.2 + env);
  }
  const src = a.createBufferSource(), hp = a.createBiquadFilter(), bp = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf;
  hp.type = 'highpass'; hp.frequency.value = 450;
  bp.type = 'bandpass'; bp.frequency.value = f * jit(0.08); bp.Q.value = 0.55;
  g.gain.value = amp * level() * jit(0.1);
  src.connect(hp).connect(bp).connect(g).connect(out);
  src.start(t);
  track(src, hp, bp, g);
}

/* ---------- the tray: units of tray height, y up ---------- */
const MAXD = 8, MAXR = 6, MAXT = 4, MAXS = 6, JACOBI = 24;
// A tap lays this much ink; holding adds more each second.
// Tines grip the water loosely, so ink slips past and folds.
const GRIP = 0.4;
const TAP_R = 0.07, FLUX = 0.05, AMAX = PI * 0.36 * 0.36, SPREAD = 0.1, SETTLE = 2.2;
let TA = 16 / 9;
type Drop = { x: number, y: number, col: number[], seed: number, A: number, prev: number, T: number, held: boolean, a0?: number };
type Ripple = { x: number, y: number, t: number, r0: number, amp: number, T?: never, A?: never, prev?: never };
type InkDrop = { x: number, y: number, col: number[], seed: number, A: number, prev: number, a0?: number };
type Comb = { axis: number, dir: number, span: number, M: number, t: number, dur: number, sp: number, phase: number, pos: number, prev: number, v: number, o: number };
type Stylus = { x: number, y: number, px: number, py: number, vx: number, vy: number, r: number, o: number };
type Stroke = Stylus & { horiz: boolean, dir: number, lane: number, t: number, dur: number, amp: number, cyc: number };
type Sheet = { t: number, T: Record<string, number>, at: Record<string, number>, end: number, took: boolean, cue: number, h: number, c: number, s: number, op: number, wet: number, dx?: number };
const drops: Drop[] = [], ripples: Ripple[] = [], ghosts: Stylus[] = [], strokes: Stroke[] = [];
let comb: Comb | null = null, combN = 0, sheet: Sheet | null = null, flowT = 0, speed = 0, spaceDrop: Drop | null = null;

function addDrop(x: number, y: number, held: boolean) {
  if (drops.length >= MAXD) return null;
  const r = TAP_R * rand(0.86, 1.14);
  const d = { x, y, col: nextInk(), seed: rand(0, 97), A: 0, prev: 0, T: PI * r * r, held };
  drops.push(d);
  if (!reduce) {
    if (ripples.length >= MAXR) ripples.shift();
    ripples.push({ x, y, t: 0, r0: r * 0.7, amp: 0.05 });
  }
  plip((x / TA) * 2 - 1);
  wake();
  return d;
}
// Ink spreads fast, then slows; held ink keeps pouring.
function stepDrops(dt: number) {
  const k = 1 - Math.exp(-dt / SPREAD);
  for (const d of drops) {
    d.prev = d.A;
    if (d.held) d.T = Math.min(AMAX, d.T + FLUX * dt);
    d.A += (d.T - d.A) * k;
    if (!d.held && d.T - d.A < 0.005 * d.T) d.A = d.T;
  }
}
function stepRipples(dt: number) {
  for (let i = ripples.length - 1; i >= 0; i--) if ((ripples[i].t += dt) > 1.3) ripples.splice(i, 1);
}

// The rake runs left, down, right, then up, offset on the return.
function startComb() {
  if (!ready || comb || sheet) return;
  const k = combN++ % 4, axis = k % 2, dir = k === 0 || k === 3 ? 1 : -1, span = axis ? 1 : TA, M = 0.07;
  comb = { axis, dir, span, M, t: 0, dur: 1.2 + 0.75 * span, sp: 0.05, phase: k >= 2 ? 0.5 : 0, pos: 0, prev: 0, v: 0, o: 0 };
  comb.pos = comb.prev = dir > 0 ? -M : span + M;
  chips();
  wake();
}
function stepComb(dt: number) {
  const c = comb;
  if (!c) return;
  c.t = Math.min(1, c.t + dt / c.dur);
  const e = sstep(0, 1, c.t), L = c.span + 2 * c.M;
  c.prev = c.pos;
  c.pos = c.dir > 0 ? -c.M + L * e : c.span + c.M - L * e;
  c.v = (c.pos - c.prev) / dt;
  c.o = Math.min(sstep(0, 0.05, c.t), 1 - sstep(0.95, 1, c.t));
  speed = Math.max(speed, Math.abs(c.v));
  flowT = SETTLE;
  if (c.t >= 1) { comb = null; chips(); }
}

// Arrow keys draw a wavy stylus line through the tray.
const lanes = { h: 0, v: 0 };
function laneAt(n: number, span: number, gap: number) {
  const most = Math.max(0, Math.floor((span / 2 - 0.1) / gap)), i = n % (2 * most + 1);
  return span / 2 + (i === 0 ? 0 : i % 2 ? (i + 1) / 2 : -i / 2) * gap;
}
function stroke(key: string) {
  const horiz = key === 'ArrowLeft' || key === 'ArrowRight', dir = key === 'ArrowRight' || key === 'ArrowUp' ? 1 : -1;
  const lane = horiz ? laneAt(lanes.h++, 1, 0.14) : laneAt(lanes.v++, TA, 0.14);
  const s = { horiz, dir, lane, t: 0, dur: 0.8 + 0.4 * (horiz ? TA : 1), amp: rand(0.05, 0.08) * (Math.random() < 0.5 ? -1 : 1), cyc: rand(1, 1.6), vx: 0, vy: 0, r: 0.009, o: 0 } as Stroke;
  [s.x, s.y] = strokeAt(s);
  s.px = s.x;
  s.py = s.y;
  strokes.push(s);
  wake();
}
function strokeAt(s: Stroke) {
  const e = sstep(0, 1, s.t), span = s.horiz ? TA : 1, a = -0.05 + (span + 0.1) * (s.dir > 0 ? e : 1 - e);
  const b = s.lane + s.amp * Math.sin(TAU * s.cyc * e);
  return s.horiz ? [a, b] : [b, a];
}

/* ---------- the print: paper down, soak, turn over, hold, lift ---------- */
const PHASES = (): Record<string, number> => (reduce
  ? { down: 0.25, wet: 0.35, rest: 0.15, flip: 0.45, hold: 1.6, away: 0.3 }
  : { down: 0.75, wet: 0.7, rest: 0.3, flip: 1.05, hold: 1.7, away: 0.7 });
function startPrint() {
  if (!ready || sheet) return;
  const T = PHASES();
  let acc = 0;
  const at: Record<string, number> = {};
  for (const k of ['down', 'wet', 'rest', 'flip', 'hold', 'away']) at[k] = (acc += T[k]) - T[k];
  sheet = { t: 0, T, at, end: acc, took: false, cue: 0, h: 1, c: 1, s: 0, op: 0, wet: 0 };
  for (const d of drops) d.held = false;
  spaceDrop = null;
  ptrs.clear();
  strokes.length = 0;
  comb = null;
  rustle(0.75, 0.5, 2600);
  chips();
  wake();
}
function stepSheet(dt: number) {
  const S = sheet;
  if (!S) return;
  S.t += dt;
  const { T, at } = S, t = S.t;
  S.c = 1; S.s = 0; S.wet = 0; S.op = 1; S.h = 0; S.dx = 0;
  if (t < at.wet) {
    const u = t / T.down;
    // The sheet glides in from the upper right as it comes down.
    S.h = reduce ? 0 : (1 - u) ** 2;
    S.dx = S.h;
    S.op = sstep(0, reduce ? 1 : 0.7, u);
  } else if (!S.took) { S.took = true; takePrint(); }
  if (t >= at.wet) S.wet = sstep(0, 1, (t - at.wet) / T.wet);
  if (t >= at.flip && t < at.hold) {
    const u = (t - at.flip) / T.flip, th = PI * sstep(0, 1, u);
    if (S.cue < 1) { S.cue = 1; rustle(0.95, 0.65, 3200); }
    S.c = Math.cos(th);
    S.s = Math.sin(th);
    S.h = reduce ? 0.1 * u : 0.3 * Math.sin(PI * u) + 0.1 * sstep(0, 1, u);
  } else if (t >= at.hold) {
    S.c = -1;
    S.h = 0.1;
  }
  if (t >= at.away) {
    const u = (t - at.away) / T.away;
    if (S.cue < 2) { S.cue = 2; rustle(0.5, 0.3, 1800); }
    S.h = reduce ? 0.1 : 0.1 + 0.9 * u * u;
    S.op = 1 - sstep(reduce ? 0 : 0.25, 1, u);
    // A skim across the tray clears the ink the paper missed.
    skim(lerp(-0.1, TA + 0.1, u));
  }
  if (t >= S.end) { sheet = null; chips(); }
}
// A tap while the print holds sends it away sooner.
function skipHold() {
  if (sheet && sheet.t >= sheet.at.hold && sheet.t < sheet.at.away) sheet.t = sheet.at.away;
}

/* ---------- WebGL ---------- */
const TRI = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 o;
`;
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
const COPY_FS = HEAD + `
uniform sampler2D uSrc;
uniform vec4 uMap;
void main() {
  vec2 q = vUv * uMap.xy + uMap.zw;
  o = q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 ? vec4(0.0) : texture(uSrc, q);
}`;
// The paper lifts the ink it covers; a skim later clears the rest.
const SKIM_FS = HEAD + `
uniform sampler2D uSrc;
uniform float uA, uSweep;
void main() {
  vec2 S = vec2(uA, 1.0), p = vUv * S, d = abs(p - 0.5 * S) - (0.5 * S - 0.045);
  float under = 1.0 - smoothstep(-0.002, 0.002, max(d.x, d.y));
  float swept = 1.0 - smoothstep(uSweep - 0.05, uSweep, p.x);
  o = texture(uSrc, vUv) * (1.0 - max(under, swept));
}`;
// Styli and tines drag the water around them toward their own speed.
const FORCE_FS = HEAD + `
uniform sampler2D uVel;
uniform float uA, uK;
uniform int uN;
uniform vec4 uSeg[${MAXS}];
uniform vec4 uSegV[${MAXS}];
uniform vec4 uComb, uCombB;
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-10), 0.0, 1.0));
}
void main() {
  vec2 v = texture(uVel, vUv).xy, p = vUv * vec2(uA, 1.0);
  for (int i = 0; i < ${MAXS}; i++) {
    if (i >= uN) break;
    float d = seg(p, uSeg[i].xy, uSeg[i].zw) / uSegV[i].z;
    v = mix(v, uSegV[i].xy, uK * uSegV[i].w * exp(-d * d));
  }
  if (uComb.w > 0.0) {
    bool ax = uComb.x < 0.5;
    float along = ax ? p.y : p.x, mov = ax ? p.x : p.y;
    float t = (fract(along / uCombB.x - uCombB.y) - 0.5) * uCombB.x;
    float m = mov - clamp(mov, min(uComb.y, uComb.z), max(uComb.y, uComb.z));
    float d = length(vec2(m, t)) / uCombB.w;
    v = mix(v, ax ? vec2(uCombB.z, 0.0) : vec2(0.0, uCombB.z), uK * uComb.w * exp(-d * d));
  }
  o = vec4(v, 0.0, 1.0);
}`;
// Thick water: velocity carries itself, spreads a little and dies away.
const ADV_FS = HEAD + `
uniform sampler2D uVel;
uniform vec2 uTex;
uniform float uA, uDt, uDamp, uVisc;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), s = textureSize(uVel, 0);
  if (c.x == 0 || c.y == 0 || c.x == s.x - 1 || c.y == s.y - 1) { o = vec4(0.0); return; }
  vec2 v = texture(uVel, vUv).xy, b = vUv - uDt * v / vec2(uA, 1.0);
  vec2 n = texture(uVel, b).xy;
  vec2 avg = 0.25 * (texture(uVel, b + vec2(uTex.x, 0.0)).xy + texture(uVel, b - vec2(uTex.x, 0.0)).xy
    + texture(uVel, b + vec2(0.0, uTex.y)).xy + texture(uVel, b - vec2(0.0, uTex.y)).xy);
  o = vec4(mix(n, avg, uVisc) * uDamp, 0.0, 1.0);
}`;
const DIV_FS = HEAD + `
uniform sampler2D uVel;
uniform vec2 uH;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), s = textureSize(uVel, 0) - 1;
  float L = texelFetch(uVel, clamp(c - ivec2(1, 0), ivec2(0), s), 0).x;
  float R = texelFetch(uVel, clamp(c + ivec2(1, 0), ivec2(0), s), 0).x;
  float B = texelFetch(uVel, clamp(c - ivec2(0, 1), ivec2(0), s), 0).y;
  float T = texelFetch(uVel, clamp(c + ivec2(0, 1), ivec2(0), s), 0).y;
  o = vec4(0.5 * ((R - L) / uH.x + (T - B) / uH.y), 0.0, 0.0, 1.0);
}`;
// One Jacobi sweep; clamped reads keep the walls closed.
const JAC_FS = HEAD + `
uniform sampler2D uP, uDiv;
uniform vec2 uH;
uniform float uKeep;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), s = textureSize(uP, 0) - 1;
  float L = texelFetch(uP, clamp(c - ivec2(1, 0), ivec2(0), s), 0).x;
  float R = texelFetch(uP, clamp(c + ivec2(1, 0), ivec2(0), s), 0).x;
  float B = texelFetch(uP, clamp(c - ivec2(0, 1), ivec2(0), s), 0).x;
  float T = texelFetch(uP, clamp(c + ivec2(0, 1), ivec2(0), s), 0).x;
  vec2 k = 1.0 / (uH * uH);
  float p = (((L + R) * k.x + (B + T) * k.y) * uKeep - texelFetch(uDiv, c, 0).x) / (2.0 * (k.x + k.y));
  o = vec4(p, 0.0, 0.0, 1.0);
}`;
const GRAD_FS = HEAD + `
uniform sampler2D uP, uVel;
uniform vec2 uH;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), s = textureSize(uP, 0) - 1;
  if (c.x == 0 || c.y == 0 || c.x == s.x || c.y == s.y) { o = vec4(0.0); return; }
  float L = texelFetch(uP, c - ivec2(1, 0), 0).x, R = texelFetch(uP, c + ivec2(1, 0), 0).x;
  float B = texelFetch(uP, c - ivec2(0, 1), 0).x, T = texelFetch(uP, c + ivec2(0, 1), 0).x;
  o = vec4(texelFetch(uVel, c, 0).xy - 0.5 * vec2((R - L) / uH.x, (T - B) / uH.y), 0.0, 1.0);
}`;
const CUBIC = `
// Catmull-Rom from nine bilinear taps: far less smear than one.
vec4 cubic(sampler2D t, vec2 q) {
  vec2 sz = vec2(textureSize(t, 0)), s = q / vec2(uA, 1.0) * sz, t1 = floor(s - 0.5) + 0.5, f = s - t1;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2;
  vec2 p0 = (t1 - 1.0) / sz, p3 = (t1 + 2.0) / sz, p12 = (t1 + w2 / w12) / sz;
  return (texture(t, vec2(p0.x, p0.y)) * w0.x + texture(t, vec2(p12.x, p0.y)) * w12.x + texture(t, vec2(p3.x, p0.y)) * w3.x) * w0.y
    + (texture(t, vec2(p0.x, p12.y)) * w0.x + texture(t, vec2(p12.x, p12.y)) * w12.x + texture(t, vec2(p3.x, p12.y)) * w3.x) * w12.y
    + (texture(t, vec2(p0.x, p3.y)) * w0.x + texture(t, vec2(p12.x, p3.y)) * w12.x + texture(t, vec2(p3.x, p3.y)) * w3.x) * w3.y;
}
// The four texels around a point bound any value read there.
void bounds(sampler2D t, vec2 q, out vec4 lo, out vec4 hi) {
  ivec2 m = textureSize(t, 0) - 1, i = ivec2(floor(q / vec2(uA, 1.0) * vec2(m + 1) - 0.5));
  vec4 a = texelFetch(t, clamp(i, ivec2(0), m), 0), b = texelFetch(t, clamp(i + ivec2(1, 0), ivec2(0), m), 0);
  vec4 c = texelFetch(t, clamp(i + ivec2(0, 1), ivec2(0), m), 0), d = texelFetch(t, clamp(i + ivec2(1, 1), ivec2(0), m), 0);
  lo = min(min(a, b), min(c, d));
  hi = max(max(a, b), max(c, d));
}
`;
// A spreading drop maps old ink outward, keeping every area.
// Old radius d moves to sqrt(d² + rb² - ra²).
const DROPS = `
uniform vec4 uC[${MAXD}];
uniform vec4 uInk[${MAXD}];
uniform int uN;
uniform float uE, uA, uDt;
uniform sampler2D uVel;
${NOISE}
${CUBIC}
vec2 unpush(vec2 q, out vec4 over, out float keep) {
  over = vec4(0.0);
  keep = 1.0;
  for (int k = ${MAXD - 1}; k >= 0; k--) {
    if (k >= uN) continue;
    vec2 r = q - uC[k].xy;
    float d2 = dot(r, r), rb = sqrt(uC[k].w);
    float a = 1.0 - smoothstep(rb - uE, rb + uE, sqrt(d2));
    if (a > 0.0) {
      // Pigment settles unevenly; the flow later stretches this grain.
      float g = 0.6 * vnoise(q * 46.0 + uInk[k].w) + 0.4 * vnoise(q * 150.0 + uInk[k].w);
      over += keep * a * vec4(uInk[k].rgb * (0.93 + 0.14 * g), 1.0);
      keep *= 1.0 - a;
    }
    q = uC[k].xy + r * sqrt(max(0.0, 1.0 - (uC[k].w - uC[k].z) / max(d2, 1e-12)));
  }
  return q;
}
vec2 push(vec2 q) {
  for (int k = 0; k < ${MAXD}; k++) {
    if (k >= uN) break;
    vec2 r = q - uC[k].xy;
    q = uC[k].xy + r * sqrt(1.0 + (uC[k].w - uC[k].z) / max(dot(r, r), 1e-12));
  }
  return q;
}
vec2 vel(vec2 q) { return texture(uVel, q / vec2(uA, 1.0)).xy; }
vec2 back(vec2 q) { return q - uDt * vel(q - 0.5 * uDt * vel(q)); }
vec2 fwd(vec2 q) { return q + uDt * vel(q + 0.5 * uDt * vel(q)); }
`;
// MacCormack, step one: a backward trace, read through the cubic.
const DYE_A_FS = HEAD + DROPS + `
uniform sampler2D uDye;
void main() {
  vec4 over, lo, hi;
  float keep;
  vec2 p = vUv * vec2(uA, 1.0), q = unpush(p, over, keep);
  if (keep < 1e-4) { o = over; return; }
  q = back(q);
  // Ink that barely moves stays put, exactly.
  vec2 m = (q - p) * float(textureSize(uDye, 0).y);
  if (dot(m, m) < 4e-4) { o = over + keep * texelFetch(uDye, ivec2(gl_FragCoord.xy), 0); return; }
  bounds(uDye, q, lo, hi);
  o = over + keep * clamp(cubic(uDye, q), lo, hi);
}`;
// Step two: trace forward, halve the error, clamp to the source cell.
// Slow ink skips the correction, which would only add grain.
const DYE_B_FS = HEAD + DROPS + `
uniform sampler2D uDye, uPred;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 pred = texelFetch(uPred, c, 0), over, lo, hi;
  float keep;
  vec2 p = vUv * vec2(uA, 1.0), q = back(unpush(p, over, keep));
  float m = length(q - p) * float(textureSize(uDye, 0).y), w = smoothstep(0.15, 0.6, m);
  if (keep < 0.999 || w <= 0.0) { o = pred; return; }
  bounds(uDye, q, lo, hi);
  o = clamp(pred + 0.5 * w * (texelFetch(uDye, c, 0) - cubic(uPred, push(fwd(p)))), lo, hi);
}`;
// The two most different of four samples are the inks meeting here.
const PAIR = `
float pair(vec4 l, vec4 r, vec4 b, vec4 t, out vec4 P0, out vec4 P1) {
  float best = dot(l - r, l - r), k;
  P0 = l; P1 = r;
  k = dot(b - t, b - t); if (k > best) { best = k; P0 = b; P1 = t; }
  k = dot(l - t, l - t); if (k > best) { best = k; P0 = l; P1 = t; }
  k = dot(l - b, l - b); if (k > best) { best = k; P0 = l; P1 = b; }
  k = dot(r - t, r - t); if (k > best) { best = k; P0 = r; P1 = t; }
  k = dot(r - b, r - b); if (k > best) { best = k; P0 = r; P1 = b; }
  return best;
}`;
// Each fresh copy pulls wide, soft edges back toward their two inks.
// Edges already narrow are left alone, so they never turn jagged.
const STEEP_FS = HEAD + PAIR + `
uniform sampler2D uSrc;
float at(vec4 v, vec4 P0, vec4 P1, float best) { return dot(v - P0, P1 - P0) / best; }
void main() {
  vec2 tx = 1.0 / vec2(textureSize(uSrc, 0)), x = vec2(tx.x, 0.0), y = vec2(0.0, tx.y);
  vec4 c = texture(uSrc, vUv), P0, P1;
  float best = pair(texture(uSrc, vUv - 3.0 * x), texture(uSrc, vUv + 3.0 * x), texture(uSrc, vUv - 3.0 * y), texture(uSrc, vUv + 3.0 * y), P0, P1);
  if (best > 0.02) {
    float f = clamp(at(c, P0, P1, best), 0.0, 1.0);
    float sx = abs(at(texture(uSrc, vUv + 1.5 * x), P0, P1, best) - at(texture(uSrc, vUv - 1.5 * x), P0, P1, best));
    float sy = abs(at(texture(uSrc, vUv + 1.5 * y), P0, P1, best) - at(texture(uSrc, vUv - 1.5 * y), P0, P1, best));
    c += 0.5 * smoothstep(0.95, 0.6, max(sx, sy)) * (smoothstep(0.0, 1.0, f) - f) * (P1 - P0);
  }
  o = c;
}`;
// Moving water without new drops: track where each pixel's ink came from.
// Ink is read once from a still copy, so edges stay sharp.
const MAP_FS = HEAD + `
uniform sampler2D uMap, uVel;
uniform float uA, uDt;
vec2 vel(vec2 q) { return texture(uVel, q / vec2(uA, 1.0)).xy; }
void main() {
  vec2 S = vec2(uA, 1.0), p = vUv * S, q = p - uDt * vel(p - 0.5 * uDt * vel(p));
  o = vec4(q - p + texture(uMap, q / S).xy, 0.0, 1.0);
}`;
const WARP_FS = HEAD + `
uniform sampler2D uDye, uMap;
uniform float uA;
${CUBIC}
void main() {
  vec2 q = vUv * vec2(uA, 1.0) + texture(uMap, vUv).xy;
  vec4 lo, hi;
  bounds(uDye, q, lo, hi);
  o = clamp(cubic(uDye, q), lo, hi);
}`;
const COMP_FS = HEAD + PAIR + `
uniform sampler2D uDye, uVel, uPrint;
uniform vec2 uRes, uTexel;
uniform float uA, uPr, uRad;
uniform vec3 uCream, uPaper, uWood, uSteel;
uniform vec4 uRip[${MAXR}];
uniform int uNRip, uNTip;
uniform vec4 uRake, uRakeB;
uniform vec4 uTip[${MAXT}];
uniform vec4 uSheet;
uniform vec3 uSheet2;
${NOISE}
float fbm(vec2 p) { return 0.55 * vnoise(p) + 0.3 * vnoise(p * 2.03 + 7.1) + 0.15 * vnoise(p * 4.1 + 2.3); }
float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
vec3 srgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
// The rake: a wooden bar trailing a row of steel tines.
// In rake space, x follows the motion and y the bar.
vec2 rakeSpace(vec2 p) { return uRake.x < 0.5 ? vec2(p.x - uRake.y, p.y) : vec2(p.y - uRake.y, p.x); }
float rakeTine(vec2 q) {
  float t = (fract(q.y / uRakeB.x - uRakeB.y) - 0.5) * uRakeB.x;
  return seg(vec2(q.x, t), vec2(0.0), vec2(uRake.w * 0.032, 0.0)) - 0.0021;
}
float rakeBar(vec2 q) { return abs(q.x - uRake.w * 0.032) - 0.0062; }
// A stylus needle leans down and to the right.
float needle(vec2 q) { return seg(q, vec2(0.0), vec2(0.03, -0.048)) - 0.0019; }
vec4 paperInk(vec2 u, float r) {
  vec2 t = uTexel * r;
  return 0.4 * texture(uPrint, u) + 0.15 * (texture(uPrint, u + vec2(t.x, t.y)) + texture(uPrint, u - vec2(t.x, t.y))
    + texture(uPrint, u + vec2(t.x, -t.y)) + texture(uPrint, u - vec2(t.x, -t.y)));
}
void main() {
  vec2 uv = vUv, S = vec2(uA, 1.0), p = uv * S, fc = gl_FragCoord.xy, mid = 0.5 * S;
  float px = 1.0 / uRes.y;
  // The surface tilts with drop ripples and with the flow.
  vec2 n = vec2(0.0);
  for (int i = 0; i < ${MAXR}; i++) {
    if (i >= uNRip) break;
    vec2 r = p - uRip[i].xy;
    float d = length(r) + 1e-5, s = d - uRip[i].z;
    n += uRip[i].w * exp(-s * s * 700.0) * sin(150.0 * s) * r / d;
  }
  n += 0.02 * texture(uVel, uv).xy;
  vec2 su = uv - n * 0.004 / S;
  vec4 c = texture(uDye, su), P0, P1;
  vec4 l = texture(uDye, su - vec2(1.5 * uTexel.x, 0.0)), r = texture(uDye, su + vec2(1.5 * uTexel.x, 0.0));
  vec4 b = texture(uDye, su - vec2(0.0, 1.5 * uTexel.y)), t = texture(uDye, su + vec2(0.0, 1.5 * uTexel.y));
  // Edges show steeper than stored.
  float best = pair(l, r, b, t, P0, P1), edge = 0.0, both = 0.0, hue = 0.0;
  if (best > 0.02) {
    float f = clamp(dot(c - P0, P1 - P0) / best, 0.0, 1.0), g = smoothstep(0.12, 0.88, f);
    c += (g - f) * (P1 - P0);
    edge = 4.0 * g * (1.0 - g);
    both = smoothstep(0.6, 0.9, min(P0.a, P1.a));
    hue = smoothstep(0.03, 0.15, length(P1.rgb - P0.rgb));
  }
  // The size is pale and faintly clouded.
  vec3 water = uCream * (0.955 + 0.07 * fbm(p * 2.3 + 3.1) + 0.02 * vnoise(p * 40.0));
  vec3 ink = c.rgb / max(c.a, 1e-3);
  vec3 col = mix(water, ink, clamp(c.a, 0.0, 1.0));
  // Where two inks meet, a fine pale vein parts them.
  col = mix(col, water, 0.42 * edge * both * hue);
  // Ink edges on open water darken a little, like a dried rim.
  col *= 1.0 - 0.14 * edge * (1.0 - both);
  // Soft light from the upper left, falling off to the corners.
  vec2 cp = (p - mid) / S.y;
  col *= 1.03 + 0.07 * dot(cp, vec2(-0.6, 0.8)) - 0.14 * pow(length((uv - 0.5) * 1.3), 3.0);
  // Crests facing the light glint; the far sides shade.
  float slope = dot(n, vec2(-0.6, 0.8)) * 16.0;
  col *= 1.0 - 0.18 * clamp(-slope, 0.0, 1.0);
  col += 0.2 * pow(clamp(slope, 0.0, 1.0), 2.0);
  // A window above the tray reflects as a broad soft sheen.
  vec2 R = cp / 1.6 + 1.6 * n;
  float win = 1.0 - smoothstep(0.0, 0.12, box(R - vec2(-0.22, 0.16), vec2(0.16, 0.08)));
  col += vec3(1.0, 0.985, 0.95) * 0.035 * win;

  // The rake, its shadow and the dimples its tines press in.
  if (uRake.z > 0.0) {
    vec2 q = rakeSpace(p), qs = rakeSpace(p - vec2(0.012, -0.014));
    float sh = min(rakeTine(qs), rakeBar(qs));
    col *= 1.0 - 0.26 * uRake.z * (1.0 - smoothstep(-0.003, 0.009, sh));
    float tt = (fract(q.y / uRakeB.x - uRakeB.y) - 0.5) * uRakeB.x, dt = length(vec2(q.x, tt));
    col *= 1.0 - 0.3 * uRake.z * exp(-dt * dt / 2.5e-5);
    col += 0.12 * uRake.z * exp(-pow((dt - 0.0068) / 0.0016, 2.0));
    // Round steel catches a bright line down its middle.
    float tn = rakeTine(q), cy = sqrt(clamp(-tn / 0.0021, 0.0, 1.0));
    col = mix(col, uSteel * (0.35 + 0.65 * cy) + 0.45 * pow(cy, 10.0), uRake.z * smoothstep(px, -px, tn));
    float br = rakeBar(q), across = (q.x - uRake.w * 0.032) / 0.0062, cb = sqrt(max(0.0, 1.0 - across * across));
    vec3 wood = uWood * (0.45 + 0.65 * cb + 0.12 * vnoise(vec2(q.y * 140.0, across * 2.0)))
      + 0.14 * pow(max(0.0, 1.0 - 2.5 * abs(across + 0.35 * sign(uRake.w))), 2.0);
    col = mix(col, wood, uRake.z * smoothstep(px, -px, br));
  }
  // Each stylus: a shadow, a dimple and a steel needle.
  for (int i = 0; i < ${MAXT}; i++) {
    if (i >= uNTip) break;
    vec2 q = p - uTip[i].xy;
    float a = uTip[i].z, dn = length(q);
    col *= 1.0 - 0.24 * a * (1.0 - smoothstep(-0.002, 0.008, needle(q - vec2(0.012, -0.014))));
    col *= 1.0 - 0.3 * a * exp(-dn * dn / 3e-5);
    col += 0.12 * a * exp(-pow((dn - 0.0075) / 0.0018, 2.0));
    float nd = needle(q), cy = sqrt(clamp(-nd / 0.0019, 0.0, 1.0));
    col = mix(col, uSteel * (0.35 + 0.65 * cy) + 0.45 * pow(cy, 10.0), a * smoothstep(px, -px, nd));
  }
  // The tray wall shades the water's edge; a meniscus catches light.
  vec2 css = fc / uPr, hc = 0.5 * uRes / uPr;
  float e = -(box(css - hc, hc - uRad) - uRad);
  col *= 1.0 - 0.2 * exp(-e / 16.0) - 0.08 * exp(-e / 4.0);
  col += 0.05 * exp(-pow((e - 2.5) / 1.3, 2.0));

  // The paper sheet, turning about its vertical middle.
  if (uSheet.w > 0.001) {
    float h = uSheet.x, cs = uSheet.y, sn = uSheet.z, op = uSheet.w;
    vec2 hs = mid - 0.045;
    float sc = 1.0 + 0.14 * h, wx = max(abs(cs), 1e-4) * hs.x * sc;
    vec2 so = vec2(0.018, -0.026) * (0.2 + 2.6 * h);
    float bl = 0.004 + 0.07 * h;
    vec2 mc = mid + vec2(0.16, 0.2) * uSheet2.y;
    float sd = box(p - mc - so, vec2(wx, hs.y * sc));
    col *= 1.0 - op * (0.14 + 0.2 * h) * (1.0 - smoothstep(-bl, bl, sd));
    vec2 X = p - mc;
    float lx = X.x / (cs < 0.0 ? -wx : wx), pz = 1.0 + 0.16 * lx * sn, ly = X.y / (hs.y * sc * pz);
    float edge = max((abs(lx) - 1.0) * wx, (abs(ly) - 1.0) * hs.y * sc * pz);
    float cov = op * (1.0 - smoothstep(-px, px, edge));
    if (cov > 0.0) {
      vec2 pp = mid + vec2(lx, ly) * hs, pu = pp / S;
      float fib = 0.5 * vnoise(pp * vec2(700.0, 210.0)) + 0.3 * vnoise(pp * 320.0) + 0.2 * vnoise(pp * 60.0);
      vec3 paper = uPaper * (0.965 + 0.06 * fib), pc;
      if (cs >= 0.0) {
        // Wet ink shows faintly through the back as the paper soaks.
        vec4 s = paperInk(pu, 3.0);
        float wet = 1.0 - smoothstep(-0.12, 0.0, lx - (2.3 * uSheet2.x - 1.15) + 0.06 * vnoise(vec2(ly * 6.0, 1.0)));
        pc = mix(paper, s.rgb / max(s.a, 1e-3), 0.24 * s.a * wet) * (1.0 - 0.05 * wet);
      } else {
        // The print side: ink taken into the paper's grain.
        vec4 s = paperInk(pu, 0.7);
        pc = mix(paper, (s.rgb / max(s.a, 1e-3)) * (0.97 + 0.07 * fib), s.a * (0.9 + 0.06 * fib));
      }
      vec3 nv = sign(cs + 1e-6) * vec3(sn, 0.0, cs);
      pc *= 0.86 + 0.17 * dot(nv, normalize(vec3(-0.45, 0.35, 0.82)));
      col = mix(col, pc, cov);
    }
  }
  o = vec4(srgb(col) + (hash(fc + 7.0) - 0.5) / 255.0, 1.0);
}`;

type Program = { p: WebGLProgram, v: WebGLShader, f: WebGLShader, u: Record<string, WebGLUniformLocation | null> };
type Target = { tex: WebGLTexture, fb: WebGLFramebuffer, w: number, h: number, r?: undefined };
type Pair = { r: Target, w: Target, swap(): void, tex?: undefined, fb?: undefined };
let gl: WebGL2RenderingContext = null!, P: Record<string, Program> = null!, vao: WebGLVertexArrayObject = null!, ready = false, FMT: Record<string, number> = null!;
let dye: Pair = null!, pred: Target = null!, base: Target = null!, disp: Pair = null!, vel: Pair = null!, pres: Pair = null!, div: Target = null!, printT: Target | null = null;
let DW = 0, DH = 0, SW = 0, SH = 0, quality = 0, BAKE = 0.2;
// Quality steps shrink the ink grid and then the canvas.
const DS = [1, 0.78, 0.6], QS = [1, 0.9, 0.75];

function compile(vs: string, fs: string) {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram()!, v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  return { p, v, f, u: {} };
}
// Every active uniform gets its location, arrays by their first element.
function locate(prog: Program) {
  const n = gl.getProgramParameter(prog.p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(prog.p, i)!.name;
    prog.u[name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog.p, name);
  }
}
function renderable(fmt: number) {
  const t = gl.createTexture()!, fb = gl.createFramebuffer()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, 4, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);
  gl.deleteTexture(t);
  return ok;
}
async function initGL() {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' })!;
  if (!gl) throw new Error('WebGL 2 unavailable');
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('float targets unavailable');
  if (!renderable(gl.RGBA16F)) throw new Error('RGBA16F is not renderable');
  // Narrow formats save bandwidth where the driver allows them.
  FMT = { ink: gl.RGBA16F, vel: renderable(gl.RG16F) ? gl.RG16F : gl.RGBA16F, one: renderable(gl.R16F) ? gl.R16F : gl.RGBA16F };
  // Full floats hold the flow map exactly; halves need rebaking sooner.
  const f32 = gl.getExtension('OES_texture_float_linear') && renderable(gl.RG32F);
  FMT.map = f32 ? gl.RG32F : FMT.vel;
  BAKE = f32 ? 0.15 : 0.1;
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const progs = {
    copy: compile(TRI, COPY_FS), force: compile(TRI, FORCE_FS), adv: compile(TRI, ADV_FS), div: compile(TRI, DIV_FS),
    jac: compile(TRI, JAC_FS), grad: compile(TRI, GRAD_FS), dyeA: compile(TRI, DYE_A_FS), dyeB: compile(TRI, DYE_B_FS), map: compile(TRI, MAP_FS), skim: compile(TRI, SKIM_FS), warp: compile(TRI, WARP_FS), steep: compile(TRI, STEEP_FS), comp: compile(TRI, COMP_FS),
  };
  // Polling lets the driver link off the main thread.
  const all = Object.values(progs);
  if (par) while (!gl.isContextLost() && !all.every(q => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR))) await nextFrame();
  for (const q of all) {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(q.f) || gl.getShaderInfoLog(q.v) || gl.getProgramInfoLog(q.p) || 'link failed');
    locate(q);
  }
  P = progs;
  gl.useProgram(P.comp.p);
  gl.uniform3fv(P.comp.u.uCream, CREAM);
  gl.uniform3fv(P.comp.u.uPaper, PAPER);
  gl.uniform3fv(P.comp.u.uWood, WOOD);
  gl.uniform3fv(P.comp.u.uSteel, STEEL);
  vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.disable(gl.BLEND);
  dye = pred = base = disp = vel = pres = div = printT = null!;
  DW = DH = SW = SH = 0;
}
function target(w: number, h: number, fmt: number) {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const t = { tex, fb, w, h };
  wipe(t);
  return t;
}
function pair(w: number, h: number, fmt: number) {
  return { r: target(w, h, fmt), w: target(w, h, fmt), swap() { [this.r, this.w] = [this.w, this.r]; } };
}
function free(t: Target | Pair | null) {
  if (!t) return;
  if (t.r) { free(t.r); free(t.w); return; }
  gl.deleteTexture(t.tex!);
  gl.deleteFramebuffer(t.fb!);
}
function wipe(t: Target) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
}
function bind(prog: Program, name: string, unit: number, t: Target) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.uniform1i(prog.u[name], unit);
}
function draw(dst: Target | null) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
  gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function copy(src: Target, dst: Target, map = [1, 1, 0, 0]) {
  gl.useProgram(P.copy.p);
  bind(P.copy, 'uSrc', 0, src);
  gl.uniform4fv(P.copy.u.uMap, map);
  draw(dst);
}
// Grids follow the tray's shape.
// Small changes stretch the ink.
// Big changes crop the ink or enlarge it to cover.
function alloc(A: number, ch: number) {
  const dh = Math.round(Math.min(ch, Math.sqrt(1.1e6 / A)) * DS[quality]), dw = Math.round(dh * A);
  const sh = clamp(Math.round(dh / 2.8), 80, 300), sw = Math.round(sh * A);
  const oA = TA;
  TA = A;
  if (dw !== DW || dh !== DH) {
    const nd = pair(dw, dh, FMT.ink);
    const k = A / oA, near = k > 0.8 && k < 1.25;
    if (dye) {
      copy(dye.r, nd.r, near ? [1, 1, 0, 0] : k < 1 ? [k, 1, (1 - k) / 2, 0] : [1, 1 / k, 0, 0.5 - 0.5 / k]);
      // Enlarged ink has soft edges; a few steepening passes restore them.
      for (let i = 0; i < (k > 1.25 ? 6 : 0); i++) {
        gl.useProgram(P.steep.p);
        bind(P.steep, 'uSrc', 0, nd.r);
        draw(nd.w);
        nd.swap();
      }
    }
    free(dye);
    free(pred);
    free(base);
    free(disp);
    dye = nd;
    pred = target(dw, dh, FMT.ink);
    base = target(dw, dh, FMT.ink);
    disp = pair(dw, dh, FMT.map);
    mode = '';
    DW = dw;
    DH = dh;
    // Live drops and ripples move with the ink.
    for (const o of [...drops, ...ripples]) {
      if (near) o.x *= k;
      else if (k < 1) o.x += (A - oA) / 2;
      else {
        o.x *= k;
        o.y = 0.5 + (o.y - 0.5) * k;
        if (o.T) { o.T *= k * k; o.A *= k * k; o.prev *= k * k; }
      }
    }
  }
  if (sw !== SW || sh !== SH) {
    free(vel);
    free(pres);
    free(div);
    vel = pair(sw, sh, FMT.vel);
    pres = pair(sw, sh, FMT.one);
    div = target(sw, sh, FMT.one);
    SW = sw;
    SH = sh;
  }
}

/* ---------- one frame of fluid ---------- */
const segA = new Float32Array(MAXS * 4), segV = new Float32Array(MAXS * 4);
let nSeg = 0;
function simStep(dt: number) {
  const hx = TA / SW, hy = 1 / SH, k = 1 - Math.exp(-dt * 40);
  if (nSeg || comb) {
    const f = P.force;
    gl.useProgram(f.p);
    bind(f, 'uVel', 0, vel.r);
    gl.uniform1f(f.u.uA, TA);
    gl.uniform1f(f.u.uK, k);
    gl.uniform1i(f.u.uN, nSeg);
    gl.uniform4fv(f.u.uSeg, segA);
    gl.uniform4fv(f.u.uSegV, segV);
    if (comb) {
      gl.uniform4f(f.u.uComb, comb.axis, comb.prev, comb.pos, GRIP);
      gl.uniform4f(f.u.uCombB, comb.sp, comb.phase, comb.v, 0.0085);
    } else gl.uniform4f(f.u.uComb, 0, 0, 0, 0);
    draw(vel.w);
    vel.swap();
  }
  // The flow dies quickly, and faster still as it settles.
  const tau = flowT < 0.6 ? lerp(0.06, 0.38, flowT / 0.6) : 0.38;
  const a = P.adv;
  gl.useProgram(a.p);
  bind(a, 'uVel', 0, vel.r);
  gl.uniform2f(a.u.uTex, 1 / SW, 1 / SH);
  gl.uniform1f(a.u.uA, TA);
  gl.uniform1f(a.u.uDt, dt);
  gl.uniform1f(a.u.uDamp, Math.exp(-dt / tau));
  gl.uniform1f(a.u.uVisc, 1 - Math.exp(-dt * 7));
  draw(vel.w);
  vel.swap();
  gl.useProgram(P.div.p);
  bind(P.div, 'uVel', 0, vel.r);
  gl.uniform2f(P.div.u.uH, hx, hy);
  draw(div);
  const j = P.jac;
  gl.useProgram(j.p);
  bind(j, 'uDiv', 1, div);
  gl.uniform2f(j.u.uH, hx, hy);
  for (let i = 0; i < JACOBI; i++) {
    bind(j, 'uP', 0, pres.r);
    gl.uniform1f(j.u.uKeep, i ? 1 : 0.8);
    draw(pres.w);
    pres.swap();
  }
  const g = P.grad;
  gl.useProgram(g.p);
  bind(g, 'uP', 0, pres.r);
  bind(g, 'uVel', 1, vel.r);
  gl.uniform2f(g.u.uH, hx, hy);
  draw(vel.w);
  vel.swap();
}
const dropC = new Float32Array(MAXD * 4), dropI = new Float32Array(MAXD * 4);
function dropUniforms(list: InkDrop[], dt: number, still: boolean) {
  list.forEach((d, i) => {
    dropC.set([d.x, d.y, (still ? d.a0 || 0 : d.prev) / PI, d.A / PI], i * 4);
    dropI.set([...d.col, d.seed], i * 4);
  });
  for (const q of [P.dyeA, P.dyeB]) {
    gl.useProgram(q.p);
    gl.uniform4fv(q.u.uC, dropC);
    gl.uniform4fv(q.u.uInk, dropI);
    gl.uniform1i(q.u.uN, list.length);
    gl.uniform1f(q.u.uE, 0.8 / DH);
    gl.uniform1f(q.u.uA, TA);
    gl.uniform1f(q.u.uDt, dt);
  }
}
// Moving water with growing drops: ink is carried frame by frame.
let mode = '', bakeT = 0;
function dyeStep(dt: number, list: InkDrop[] = drops) {
  mode = 'step';
  dropUniforms(list, dt, false);
  gl.useProgram(P.dyeA.p);
  bind(P.dyeA, 'uDye', 0, dye.r);
  bind(P.dyeA, 'uVel', 1, vel.r);
  draw(pred);
  gl.useProgram(P.dyeB.p);
  bind(P.dyeB, 'uDye', 0, dye.r);
  bind(P.dyeB, 'uVel', 1, vel.r);
  bind(P.dyeB, 'uPred', 2, pred);
  draw(dye.w);
  dye.swap();
}
// In still water, growing drops redraw from one fixed copy.
// Each drop then resamples the ink once, not once per frame.
function dyeStill() {
  if (mode !== 'still') {
    mode = 'still';
    copy(dye.r, base);
    for (const d of drops) d.a0 = d.prev;
  }
  dropUniforms(drops, 0, true);
  gl.useProgram(P.dyeA.p);
  bind(P.dyeA, 'uDye', 0, base);
  bind(P.dyeA, 'uVel', 1, vel.r);
  draw(dye.w);
  dye.swap();
}
// The flow map restarts from a fresh copy now and then.
function dyeFlow(dt: number) {
  bakeT -= dt;
  if (mode !== 'map' || bakeT <= 0) {
    mode = 'map';
    bakeT = BAKE;
    gl.useProgram(P.steep.p);
    bind(P.steep, 'uSrc', 0, dye.r);
    draw(base);
    wipe(disp.r);
  }
  gl.useProgram(P.map.p);
  bind(P.map, 'uMap', 0, disp.r);
  bind(P.map, 'uVel', 1, vel.r);
  gl.uniform1f(P.map.u.uA, TA);
  gl.uniform1f(P.map.u.uDt, dt);
  draw(disp.w);
  disp.swap();
  gl.useProgram(P.warp.p);
  bind(P.warp, 'uDye', 0, base);
  bind(P.warp, 'uMap', 1, disp.r);
  gl.uniform1f(P.warp.u.uA, TA);
  draw(dye.w);
  dye.swap();
}
// The paper takes the ink; the tray is left as fresh water.
function skim(x: number) {
  gl.useProgram(P.skim.p);
  bind(P.skim, 'uSrc', 0, dye.r);
  gl.uniform1f(P.skim.u.uA, TA);
  gl.uniform1f(P.skim.u.uSweep, x);
  draw(dye.w);
  dye.swap();
}
function takePrint() {
  if (!printT || printT.w !== DW || printT.h !== DH) { free(printT); printT = target(DW, DH, FMT.ink); }
  copy(dye.r, printT);
  skim(-1);
  [vel.r, vel.w, pres.r, pres.w].forEach(wipe);
  drops.length = 0;
  ripples.length = 0;
  flowT = 0;
  mode = '';
}
// The opening tray: rings dropped in turn round a few centres.
// Batches of drops compose exactly.
// The ink is then read only a few times.
function seed() {
  const R = rng(1102), pts: [number, number, number][] = [], list: InkDrop[] = [];
  for (let tries = 0; pts.length < Math.round(4 * TA + 1) && tries < 400; tries++) {
    const x = (0.12 + 0.76 * R()) * TA, y = 0.14 + 0.72 * R();
    if (pts.every(q => Math.hypot(q[0] - x, q[1] - y) > 0.3)) pts.push([x, y, 3 + Math.floor(R() * 4)]);
  }
  const put = (x: number, y: number, r: number) => list.push({ x, y, col: nextInk(R), seed: R() * 97, prev: 0, A: PI * r * r });
  for (let round = 0; round < 6; round++) {
    for (const q of pts) if (round < q[2]) put(q[0] + (R() - 0.5) * 0.01, q[1] + (R() - 0.5) * 0.01, round ? 0.04 + 0.03 * R() : 0.06 + 0.03 * R());
  }
  for (let i = 0; i < Math.round(9 * TA); i++) put(R() * TA, R(), 0.015 + 0.02 * R());
  for (let i = 0; i < list.length; i += MAXD) dyeStep(0, list.slice(i, i + MAXD));
}

/* ---------- drawing ---------- */
const ripU = new Float32Array(MAXR * 4), tipU = new Float32Array(MAXT * 4);
function render() {
  const c = P.comp;
  gl.useProgram(c.p);
  bind(c, 'uDye', 0, dye.r);
  bind(c, 'uVel', 1, vel.r);
  bind(c, 'uPrint', 2, printT || dye.r);
  gl.uniform2f(c.u.uRes, canvas.width, canvas.height);
  gl.uniform2f(c.u.uTexel, 1 / DW, 1 / DH);
  gl.uniform1f(c.u.uA, TA);
  gl.uniform1f(c.u.uPr, canvas.width / Math.max(1, panel.clientWidth));
  gl.uniform1f(c.u.uRad, 18);
  ripples.forEach((q, i) => {
    const amp = q.amp * Math.exp(-q.t / 0.42) * sstep(0, 0.05, q.t);
    ripU.set([q.x, q.y, q.r0 + 0.3 * q.t, amp], i * 4);
  });
  gl.uniform4fv(c.u.uRip, ripU);
  gl.uniform1i(c.u.uNRip, ripples.length);
  let nt = 0;
  for (const s of [...ptrs.values(), ...strokes, ...ghosts]) {
    if (nt >= MAXT || !(s.o > 0)) continue;
    tipU.set([s.x, s.y, s.o, 0], nt++ * 4);
  }
  gl.uniform4fv(c.u.uTip, tipU);
  gl.uniform1i(c.u.uNTip, nt);
  if (comb) gl.uniform4f(c.u.uRake, comb.axis, comb.pos, comb.o, -comb.dir);
  else gl.uniform4f(c.u.uRake, 0, 0, 0, 1);
  gl.uniform4f(c.u.uRakeB, comb ? comb.sp : 1, comb ? comb.phase : 0, 0, 0);
  if (sheet) gl.uniform4f(c.u.uSheet, sheet.h, sheet.c, sheet.s, sheet.op);
  else gl.uniform4f(c.u.uSheet, 0, 1, 0, 0);
  gl.uniform3f(c.u.uSheet2, sheet ? sheet.wet : 0, sheet ? sheet.dx! : 0, 0);
  draw(null);
}

/* ---------- input ---------- */
type PointerState = Stylus & { mode: string, cx: number, cy: number, x0: number, y0: number, t: number, drop: Drop | null, slop: number };
const ptrs = new Map<number, PointerState>();
const HOLD = 0.13;
let rect: DOMRect | null = null;
addEventListener('scroll', () => { rect = null; }, { passive: true });
function toTray(cx: number, cy: number) {
  const r = rect || (rect = panel.getBoundingClientRect());
  return [((cx - r.left) / r.width) * TA, 1 - (cy - r.top) / r.height];
}
panel.addEventListener('pointerdown', e => {
  if (!ready || (e.pointerType === 'mouse' && e.button !== 0)) return;
  if (sheet) { skipHold(); return; }
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  const [x, y] = toTray(e.clientX, e.clientY);
  // A pointer waits briefly: a still press drops ink, a move stirs.
  ptrs.set(e.pointerId, {
    mode: 'wait', cx: e.clientX, cy: e.clientY, x0: x, y0: y, x, y, px: x, py: y, vx: 0, vy: 0, t: 0, o: 0, drop: null,
    slop: e.pointerType === 'mouse' ? 5 : 10, r: e.pointerType === 'touch' ? 0.011 : 0.0085,
  });
  wake();
});
panel.addEventListener('pointermove', e => {
  const s = ptrs.get(e.pointerId);
  if (!s) return;
  [s.x, s.y] = toTray(e.clientX, e.clientY);
  const far = Math.hypot(e.clientX - s.cx, e.clientY - s.cy);
  if (s.mode === 'wait' && far > s.slop) {
    s.mode = 'stir';
    s.px = s.x0;
    s.py = s.y0;
  } else if (s.mode === 'drop' && far > s.slop * 2.5) {
    // Dragging out of a growing drop stops it and starts a swirl.
    if (s.drop) s.drop.held = false;
    s.drop = null;
    s.mode = 'stir';
    s.px = s.x;
    s.py = s.y;
  }
});
function lift(e: Event) {
  const s = ptrs.get((e as PointerEvent).pointerId);
  if (!s) return;
  ptrs.delete((e as PointerEvent).pointerId);
  if (s.mode === 'wait' && e.type === 'pointerup') addDrop(s.x0, s.y0, false);
  if (s.drop) s.drop.held = false;
  if (s.mode === 'stir') ghosts.push(s);
  wake();
}
['pointerup', 'pointercancel'].forEach(t => panel.addEventListener(t, lift));
panel.addEventListener('lostpointercapture', lift);
panel.addEventListener('contextmenu', e => e.preventDefault());

// A stylus drags water along the segment it moved this frame.
function stylus(s: Stylus, dt: number) {
  const k = 1 - Math.exp(-dt * 30);
  s.vx = lerp(s.vx, (s.x - s.px) / dt, k);
  s.vy = lerp(s.vy, (s.y - s.py) / dt, k);
  const v = Math.hypot(s.vx, s.vy);
  if (v > 5) { s.vx *= 5 / v; s.vy *= 5 / v; }
  if (nSeg < MAXS) {
    segA.set([s.px, s.py, s.x, s.y], nSeg * 4);
    segV.set([s.vx, s.vy, s.r, 1], nSeg * 4);
    nSeg++;
  }
  s.px = s.x;
  s.py = s.y;
  s.o = Math.min(1, s.o + dt * 9);
  speed = Math.max(speed, Math.min(v, 5));
  flowT = SETTLE;
}
function stepInput(dt: number) {
  nSeg = 0;
  for (const s of ptrs.values()) {
    s.t += dt;
    if (s.mode === 'wait' && s.t > HOLD) {
      s.drop = addDrop(s.x0, s.y0, true);
      s.mode = 'drop';
    }
    if (s.mode === 'stir') stylus(s, dt);
  }
  for (let i = strokes.length - 1; i >= 0; i--) {
    const s = strokes[i];
    s.t = Math.min(1, s.t + dt / s.dur);
    [s.x, s.y] = strokeAt(s);
    stylus(s, dt);
    if (s.t >= 1) { strokes.splice(i, 1); ghosts.push(s); }
  }
  for (let i = ghosts.length - 1; i >= 0; i--) if ((ghosts[i].o -= dt * 6) <= 0) ghosts.splice(i, 1);
}

const ARROWS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if ((e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]')) return;
  const k = e.key;
  // The bar binds C and P to Comb and Print.
  if (k === ' ') {
    // Buttons and links keep Space for themselves.
    if ((e.target as HTMLElement).closest?.('button, a')) return;
    e.preventDefault();
    if (e.repeat || !ready) return;
    if (sheet) { skipHold(); return; }
    spaceDrop = addDrop(rand(0.12, 0.88) * TA, rand(0.12, 0.88), true);
  } else if (ARROWS.has(k)) {
    e.preventDefault();
    if (ready && !sheet && strokes.length < 3) stroke(k);
  }
});
// Holding Space keeps the ink pouring.
function letGo() {
  if (spaceDrop) spaceDrop.held = false;
  spaceDrop = null;
}
addEventListener('keyup', e => { if (e.key === ' ') letGo(); });
addEventListener('blur', letGo);
function chips() {
  const off = !ready || !!sheet;
  ui.action('print').disabled = off;
  ui.action('comb').disabled = off || !!comb;
}
chips();
sound.onChange(on => {
  if (on) audio();
  else if (ac) ac.suspend()?.catch(() => {});
});

/* ---------- one loop, running only while something moves ---------- */
let raf = 0, last = 0, running = false, onScreen = false, slow = 0, frames = 0;
const busy = () => ptrs.size || drops.length || flowT > 0 || comb || sheet || strokes.length || ripples.length || ghosts.length;
function frame(now: number) {
  raf = 0;
  if (!running || !ready) return;
  const raw = Math.max(0, (now - last) / 1000), dt = clamp(raw, 1 / 240, 1 / 30);
  last = now;
  // Sustained slow frames step the grids down.
  if (quality < 2 && ++frames > 40) {
    slow = raw > 0.026 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40) { quality++; slow = frames = 0; fit(); }
  }
  speed = 0;
  stepInput(dt);
  stepComb(dt);
  stepDrops(dt);
  stepSheet(dt);
  const flowing = flowT > 0;
  if (flowing) {
    simStep(dt);
    flowT -= dt;
    if (flowT <= 0) [vel.r, vel.w, pres.r, pres.w].forEach(wipe);
  }
  if (flowing && drops.length) dyeStep(dt);
  else if (flowing) dyeFlow(dt);
  else if (drops.length) dyeStill();
  else mode = '';
  // A finished drop leaves the list.
  // Still water then takes a fresh copy.
  for (let i = drops.length - 1; i >= 0; i--) {
    if (drops[i].held || drops[i].A !== drops[i].T) continue;
    drops.splice(i, 1);
    if (mode === 'still') mode = '';
  }
  stepRipples(dt);
  render();
  canvas.classList.add('on');
  swishTo(speed);
  if (busy()) raf = requestAnimationFrame(frame);
  else { swishTo(0); rest(); }
}
function wake() {
  if (!running || !ready || raf) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
// Off screen or hidden, the tray pauses and goes quiet.
function sync() {
  const run = ready && onScreen && !document.hidden;
  if (run === running) return;
  running = run;
  if (run) {
    render();
    canvas.classList.add('on');
    if (busy()) wake();
  } else {
    cancelAnimationFrame(raf);
    raf = 0;
    swishTo(0);
    if (ac && ac.state === 'running') ac.suspend()?.catch(() => {});
  }
}
function fit() {
  const w = panel.clientWidth, h = panel.clientHeight;
  if (!w || !h) return;
  rect = null;
  const p = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.4e6 / (w * h))) * QS[quality];
  const cw = Math.round(w * p), ch = Math.round(h * p);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  if (!ready) { TA = w / h; return; }
  alloc(w / h, ch);
  // A resized canvas is blank until drawn, so draw now.
  if (running) render();
}

/* ---------- start: shaders link before the first paint ---------- */
function failed() {
  ready = false;
  sync();
  canvas.hidden = true;
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
  chips();
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; sync(); });
canvas.addEventListener('webglcontextrestored', async () => {
  try {
    await initGL();
    alloc(TA, canvas.height);
    seed();
    ready = true;
    sync();
  } catch (err) { console.error(err); failed(); }
});
async function boot() {
  await idle();
  fit();
  if (!canvas.width) { canvas.width = 1160; canvas.height = 652; }
  try {
    await initGL();
    alloc(TA, canvas.height);
    seed();
  } catch (err) { console.error(err); failed(); return; }
  ready = true;
  chips();
  new ResizeObserver(fit).observe(panel);
  new IntersectionObserver(([e]) => { onScreen = e!.isIntersecting; sync(); }).observe(panel);
  document.addEventListener('visibilitychange', sync);
}
if (document.readyState === 'complete') boot();
else addEventListener('load', boot, { once: true });
