import { initPage, sound, audioKit, linFit, css, onQuality, pixelRatio, stage, idle } from '../../shared/stim.js';
import { createNoise2D } from 'simplex-noise';
import { bloomChain } from '../../shared/glow.js';
import { moduleRows, readRows } from '../../shared/devrows.js';
import type { SettingRow } from '../../shared/stim.js';
import type * as ToneLib from 'tone';

// A point is [x, y].
type Pt = number[];
// Name, L, C, hue, balance, warm-up seconds, trick kind.
type GasSpec = [string, number, number, number, number, number, number?];
interface Wall { name: string; kind: number; depth: number; metal: number; give?: number; sheen?: number; voice?: number; c: number[][] }
// Time, level, sound kind.
type Step = [number, number, number];
interface Shape { v: Float32Array; c: Float32Array; hit: Float32Array; arc: Float32Array; len: number; pan: number }
interface Tube extends Shape {
  ctrl: Pt[]; gas: number; on: boolean; keep: boolean; lvl: number; goal: number; show: number;
  seq: Step[] | null; si: number; struck: number; seed: boolean;
  shake: { t0: number; dx: number; dy: number; amp: number } | null;
  f1: number; f2: number; ph: number; crackAt: number; first: number; count: number;
}
// A free point moves with the pointer; a fixed one stays.
type CtrlPt = Pt & { fixed?: boolean };
interface Snap { at: Pt[]; dir: number; prev: number; len: number; last: Pt; turn: Pt | null }
type Pid = number | 'kb';
interface Draft extends Partial<Omit<Shape, 'arc' | 'v' | 'c'>> { v: Float32Array; c: Float32Array; raw: number[]; ctrl: CtrlPt[]; arc: number; pid: Pid; gas: number; count: number; snap?: Snap }
type Part = [Pt[], number, number];
type Voice = ReturnType<typeof take>;
type Glyph = [number, (w: number) => [Pt[], number][]];
type Uniforms = Record<string, WebGLUniformLocation | null>;
interface Program { p: WebGLProgram; v: WebGLShader; f: WebGLShader; u: Uniforms }
interface Programs { wall: Program; final: Program; tube: Program; clip: Program }
interface Target { tex: WebGLTexture; tex2: WebGLTexture | null; fb: WebGLFramebuffer; w: number; h: number }
interface Moth {
  t: Tube; fi: number; x: number; y: number; vx: number; vy: number; h: number; a: number; born: number; life: number;
  leave: boolean; out: Pt | null; ph: number; tick: number; flap?: number;
}
stage('libs');
const panel = document.getElementById('stage')!, canvas = panel.querySelector('canvas')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; motionPref(); dipLater(); faultLater(); mothLater(); wake(); });
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const nextFrame = () => new Promise(r => requestAnimationFrame(r));
// The sign strikes as the intro starts to clear.
const curtain = new Promise<void>(res => {
  const el = document.querySelector('.intro');
  if (!el) return res();
  let to = 0;
  const done = () => { mo.disconnect(); clearTimeout(to); setTimeout(res, 250); };
  const mo = new MutationObserver(() => { if (!el.isConnected) done(); });
  mo.observe(document.body, { childList: true, subtree: true });
  to = setTimeout(done, 7000);
});

/* ---------- colour: culori through the shared helpers ---------- */
const scale = (c: number[], k: number) => c.map(v => v * k);
// Each gas: name, OKLCH, a balance set by eye, and warm-up seconds.
// Pure neon burns red; the rest are argon and coated glass.
// Neon strikes at once; argon starts dim violet and warms up.
const GAS_SPEC: GasSpec[] = [
  ['Red', 0.63, 0.26, 30, 1.0, 0],
  ['Orange', 0.72, 0.22, 52, 0.85, 0],
  ['Gold', 0.82, 0.18, 82, 0.68, 1.4],
  ['Lemon', 0.9, 0.2, 108, 0.58, 1.5],
  ['Green', 0.84, 0.26, 148, 0.62, 1.8],
  ['Ice', 0.82, 0.15, 205, 0.72, 2.0],
  ['Blue', 0.52, 0.24, 266, 1.35, 2.4],
  ['Violet', 0.56, 0.26, 302, 1.15, 2.2],
  ['Pink', 0.64, 0.29, 350, 1.0, 0],
  ['White', 0.95, 0.035, 80, 0.55, 2.0],
  // Two trick tubes: Rainbow runs every hue, Candy twists stripes.
  ['Rainbow', 0.85, 0.05, 260, 0.75, 0, 1],
  ['Candy', 0.64, 0.29, 350, 1.0, 0, 2],
];
// Each gas is normalised to full strength, then balanced.
const GAS = GAS_SPEC.map(([, L, C, h, k]) => { const c = linFit(L, C, h), m = Math.max(...c); return c.map(v => (v / m) * k); });
const WARM = GAS_SPEC.map(g => g[5]), FX = GAS_SPEC.map(g => g[6] || 0);
// Cold argon glows a dim violet.
const COLD = (() => { const c = linFit(0.5, 0.22, 292), m = Math.max(...c); return c.map(v => (v / m) * 0.5); })();
const MIX = GAS.length;
// Mix hops between far hues, so neighbours contrast.
const MIX_ORDER = [0, 6, 3, 8, 5, 1, 7, 4, 9, 2];
// Each wall: name, shader kind, relief depth, metal, five colours.
// Give scales how hard a knock shakes the tubes.
const WALLS: Wall[] = [
  { name: 'Brick', kind: 0, depth: 0.14, metal: 0, c: [linFit(0.43, 0.1, 31), linFit(0.37, 0.07, 40), linFit(0.47, 0.1, 42), linFit(0.29, 0.03, 30), linFit(0.57, 0.012, 70)] },
  { name: 'Steel', kind: 1, depth: 0.17, metal: 1, give: 1.3, c: [linFit(0.74, 0.008, 240), linFit(0.47, 0.11, 48), linFit(0.32, 0.07, 36), linFit(0.6, 0.01, 240), [0, 0, 0]] },
  { name: 'Concrete', kind: 2, depth: 0.11, metal: 0, give: 0.7, c: [linFit(0.6, 0.008, 250), linFit(0.56, 0.016, 75), linFit(0.4, 0.012, 235), linFit(0.34, 0.01, 260), [0, 0, 0]] },
  { name: 'Tile', kind: 3, depth: 0.13, metal: 0, sheen: 3.5, c: [linFit(0.9, 0.018, 95), linFit(0.46, 0.1, 160), linFit(0.2, 0.01, 260), linFit(0.5, 0.012, 80), [0, 0, 0]] },
  { name: 'Sequins', kind: 4, depth: 0.5, metal: 1, give: 1.3, c: [linFit(0.66, 0.2, 350), linFit(0.82, 0.15, 85), linFit(0.72, 0.14, 195), linFit(0.16, 0.01, 300), [0, 0, 0]] },
  { name: 'Foam', kind: 5, depth: 0.3, metal: 0, give: 0.2, c: [linFit(0.3, 0.008, 270), linFit(0.5, 0.2, 300), linFit(0.1, 0.01, 280), [0, 0, 0], [0, 0, 0]] },
  // Voice picks which knock sound a wall uses.
  { name: 'Wet brick', kind: 6, voice: 0, depth: 0.15, metal: 0, give: 1, c: [linFit(0.34, 0.12, 28), linFit(0.28, 0.09, 36), linFit(0.38, 0.12, 38), linFit(0.2, 0.03, 28), linFit(0.3, 0.02, 60)] },
  { name: 'Wood panel', kind: 7, voice: 2, depth: 0.2, metal: 0, give: 0.6, c: [linFit(0.5, 0.1, 60), linFit(0.42, 0.09, 52), linFit(0.28, 0.07, 48), linFit(0.2, 0.06, 45), linFit(0.62, 0.09, 75)] },
  { name: 'Cinder block', kind: 8, voice: 2, depth: 0.2, metal: 0, give: 0.5, c: [linFit(0.55, 0.012, 245), linFit(0.62, 0.01, 235), linFit(0.76, 0.01, 230), linFit(0.32, 0.01, 250), linFit(0.9, 0.005, 95)] },
  { name: 'Glass block', kind: 9, voice: 3, depth: 0.2, metal: 0, give: 1.1, sheen: 3, c: [linFit(0.26, 0.05, 195), linFit(0.42, 0.07, 185), linFit(0.5, 0.008, 240), linFit(0.14, 0.04, 200), linFit(0.7, 0.03, 190)] },
  { name: 'Marble', kind: 10, voice: 3, depth: 0.05, metal: 0, give: 0.6, sheen: 2.5, c: [linFit(0.72, 0.008, 80), linFit(0.62, 0.012, 70), linFit(0.46, 0.01, 250), linFit(0.3, 0.01, 250), linFit(0.5, 0.01, 75)] },
  { name: 'Plaster', kind: 11, voice: 2, depth: 0.12, metal: 0, give: 0.7, c: [linFit(0.7, 0.04, 85), linFit(0.62, 0.06, 75), linFit(0.55, 0.09, 70), linFit(0.4, 0.09, 35), linFit(0.3, 0.03, 60)] },
  { name: 'Poster wall', kind: 12, voice: 2, depth: 0.1, metal: 0, give: 0.8, c: [linFit(0.34, 0.03, 45), linFit(0.62, 0.07, 80), linFit(0.5, 0.07, 195), linFit(0.52, 0.08, 20), linFit(0.82, 0.02, 85)] },
  { name: 'Velvet', kind: 13, voice: 2, depth: 0.12, metal: 0, give: 0.4, c: [linFit(0.36, 0.14, 12), linFit(0.52, 0.15, 15), linFit(0.58, 0.1, 20), linFit(0.12, 0.07, 10), [0, 0, 0]] },
  { name: 'Pegboard', kind: 14, voice: 2, depth: 0.15, metal: 0, give: 0.7, c: [linFit(0.44, 0.09, 58), linFit(0.5, 0.1, 62), linFit(0.24, 0.06, 52), linFit(0.04, 0.01, 50), linFit(0.6, 0.08, 68)] },
  { name: 'Cork board', kind: 15, voice: 2, depth: 0.08, metal: 0, give: 0.5, c: [linFit(0.58, 0.07, 70), linFit(0.5, 0.08, 62), linFit(0.3, 0.06, 55), linFit(0.22, 0.05, 50), linFit(0.7, 0.06, 78)] },
];
/* ---------- the bar: one spec for the shell ---------- */
// The Gas choice: one option per gas, then Mix.
// Rainbow, Candy and Mix show their stripes in the dot.
const GAS_DOTS: Record<number, string> = {
  10: 'linear-gradient(90deg, oklch(0.7 0.22 25), oklch(0.88 0.18 100), oklch(0.82 0.2 150), oklch(0.7 0.16 230), oklch(0.6 0.24 300))',
  11: 'repeating-linear-gradient(135deg, oklch(0.66 0.26 350) 0 2px, oklch(0.96 0.02 350) 2px 4px)',
  12: 'linear-gradient(90deg, oklch(0.66 0.22 30) 0 25%, oklch(0.86 0.18 100) 0 50%, oklch(0.8 0.2 150) 0 75%, oklch(0.6 0.2 266) 0)',
};
// The tray draws each gas as a glowing tube, 10 to 12 striped.
const GAS_GLOW: Record<number, string> = { 10: 'oklch(0.8 0.18 150)', 11: 'oklch(0.66 0.26 350)', 12: 'oklch(0.8 0.2 100)' };
const gasPreview = (i: number) => {
  const [, L, C, h] = GAS_SPEC[i] || [], base = GAS_DOTS[i] || css([L, C * 0.92, h]), glow = GAS_GLOW[i] || base;
  const g = (p: number) => `color-mix(in oklab, ${glow} ${p}%, transparent)`;
  return `<span aria-hidden="true" style="display:grid;place-items:center;width:100%;height:100%"><span style="display:block;width:70%;height:15%;border-radius:99px;transform:rotate(-35deg);background:${base};box-shadow:0 0 5px 1px ${g(90)},0 0 14px 4px ${g(50)}"></span></span>`;
};
// The thickness and the intensity come back on the next visit.
const THICK_KEY = 'stimming.neon.thick';
const savedThick = (() => { try { return clamp(parseFloat(localStorage.getItem(THICK_KEY) as string) || 1, 0.5, 2); } catch (err) { return 1; } })();
let thick = savedThick, glowK = 1;
// The glow chain's values. The Glow rows in Dev move them; they persist.
const GLOWSET = { threshold: 0, cap: 64, levels: 6, falloff: 0.2 };
const ui = initPage({ id: 'neon', bar: {
  choice: { label: 'Gas', display: 'stepper', ribbon: true, value: 6 as unknown as string, onPick: v => setGas(v as unknown as number),
    options: [...GAS_SPEC, ['Mix'] as unknown as GasSpec].map(([label, L, C, h], i) => ({ value: i as unknown as string, label, group: i >= 10 ? 'Stripes' : 'Gas', preview: gasPreview(i), size: 0.8, dot: GAS_DOTS[i] || css([L, C * 0.92, h]) })) },
  slider: { label: 'Thickness', min: 0.5, max: 2, step: 0.01, value: savedThick, onInput: v => setThick(v) },
  actions: [
    { verb: 'undo', onPress: () => undo() },
    { verb: 'clear', key: 'C', onPress: () => clearAll() },
  ],
  settings: [
    { type: 'choice', id: 'lights', label: 'Light show', value: '0', onPick: v => setShow(+v),
      options: ['Off', 'Chase', 'Rave', 'Storm'].map((label, i) => ({ value: String(i), label })) },
    { type: 'choice', id: 'wall', label: 'Wall', value: '0', persist: true, onPick: v => setWall(+v),
      options: WALLS.map(({ name: label }, i) => ({ value: String(i), label })) },
    { type: 'slider', id: 'glow', label: 'Intensity', min: 0.3, max: 2, step: 0.01, value: 1, persist: true, onInput: v => setGlow(v) },
    // Touch has no Shift key, so this row makes every drag straight.
    { type: 'toggle', id: 'straight', label: 'Straight tubes', value: false, persist: true, onToggle: v => { straightOn = v; } },
  ],
  reset: () => resetSign(),
  quality: true,
  dev: moduleRows('glow', GLOWSET, () => wake(), { only: ['threshold', 'cap', 'levels'] }) as SettingRow[],
  keys: [['drag', 'draw a tube'], ['shift + drag', 'draw a straight tube'], ['click', 'switch a tube on and off'], ['double-click', 'change the gas of a tube']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Draw a tube'], ['shift + drag', 'Draw a straight tube'], ['click', 'Switch a tube on and off'], ['double-click', 'Change the gas of a tube'], ['click', 'Knock on the wall'],
    ['← → ↑ ↓', 'Draw a tube'], ['shift ← → ↑ ↓', 'Move the pen'], ['space', 'End the tube'], ['space', 'Switch the nearest tube on and off'], ['backspace', 'Remove the last tube'], ['C', 'Clear the wall']],
} });
readRows(ui, 'glow', GLOWSET);
const AMB = scale(linFit(0.62, 0.07, 255), 0.26), KEY = scale(linFit(0.9, 0.03, 245), 0.7);
// The night light comes from the upper left; y points up.
const LAMB = (() => { const v = [-0.35, 0.6, 0.72], n = Math.hypot(...v); return v.map(x => x / n); })();
const LD = (() => { const n = Math.hypot(LAMB[0], LAMB[1]); return [LAMB[0] / n, LAMB[1] / n]; })();

/* ---------- sound: Tone.js voices on the shared audio kit ---------- */
const MAXHUM = 6, POOL = 6, LEAD = 0.004;
// Output scales: knocks and strikes lose 12 dB, the hum 16 dB.
const SFXLVL = 0.25, HUMLVL = 0.16;
// Hum filter cutoffs in Hz: cold and hot.
const HUMCOLD = 800, HUMHOT = 1500;
// Drawing, switching and clearing keys count as gestures.
const kit = audioKit({ keys: new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Backspace', 'c', 'C']) });
let Tone = null as unknown as typeof ToneLib, V = null as ReturnType<typeof build> | null, building = null as Promise<void> | null, poolAt = 0;
const hums = new Map<Tube, ReturnType<typeof humVoice>>();
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// Tone loads on the first live gesture; the voices follow.
function voices() {
  if (!kit.live()) return null;
  if (!V && !building) {
    building = kit.tone().then(T => {
      building = null;
      if (!T || V) return;
      Tone = T as typeof ToneLib;
      V = build();
      humSync();
    });
  }
  return V;
}
// A gesture starts Tone loading, so the first strike is heard.
['pointerup', 'keydown'].forEach(t => addEventListener(t, () => voices(), { capture: true, passive: true }));
// A small pool of panned voices: noise bursts, falling drops, sine rings.
function build() {
  const sfxBus = new Tone.Gain(SFXLVL).connect(kit.out as GainNode);
  const pool = Array.from({ length: POOL }, () => {
    const pan = new Tone.Panner(0).connect(sfxBus);
    const f = new Tone.Filter({ type: 'bandpass', frequency: 3000, Q: 1 }).connect(pan);
    const n = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.0005, decay: 0.01, sustain: 0, release: 0.002 } }).connect(f);
    const drop = new Tone.MembraneSynth({ pitchDecay: 0.05, octaves: 0.4, envelope: { attack: 0.002, decay: 0.1, sustain: 0, release: 0.02 } }).connect(pan);
    const ring = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.002, decay: 0.2, sustain: 0, release: 0.05 } }).connect(pan);
    ring.maxPolyphony = 6;
    return { pan, f, n, drop, ring };
  });
  return { pool, humBus: new Tone.Gain(HUMLVL).connect(kit.out as GainNode) };
}
// The next pool voice, panned to its place on the wall.
function take(x: number) {
  const v = (V as ReturnType<typeof build>).pool[poolAt++ % POOL];
  v.pan.pan.setValueAtTime(clamp(x, -1, 1) * 0.6, (kit.ac as AudioContext).currentTime);
  return v;
}
// A noise burst through the voice's filter.
function burst(v: Voice, t: number, type: BiquadFilterType, f: number, q: number, g: number, tau: number) {
  v.f.type = type;
  v.f.frequency.setValueAtTime(f, t);
  v.f.Q.setValueAtTime(q, t);
  v.n.envelope.decay = tau * 3;
  v.n.triggerAttackRelease(tau * 3, t, clamp(g));
}
// A sine that falls from f0 to f1 and dies away.
function drop(v: Voice, t: number, f0: number, f1: number, g: number, tau: number) {
  v.drop.octaves = Math.max(0.01, Math.log2(f0 / f1));
  v.drop.pitchDecay = tau * 3;
  v.drop.envelope.decay = tau * 5;
  v.drop.triggerAttackRelease(f1, tau * 5, t, clamp(g));
}
// A steady sine partial with its own decay.
function ring(v: Voice, t: number, f: number, g: number, tau: number) {
  v.ring.set({ envelope: { decay: tau * 4 } });
  v.ring.triggerAttackRelease(f, tau * 4, t, clamp(g));
}
// Ionising gas spits: a few tiny bright ticks.
function crackle(t: Tube, k: number) {
  if (!voices() || (kit.ac as AudioContext).currentTime < t.crackAt) return;
  t.crackAt = (kit.ac as AudioContext).currentTime + 0.025;
  const v = take(t.pan), t0 = (kit.ac as AudioContext).currentTime + LEAD, g = k * jit(0.15);
  for (let n = 2 + ((Math.random() * 4) | 0), i = 0; i < n; i++) {
    burst(v, t0 + i * 0.01 + Math.random() * 0.008, 'bandpass', rand(2200, 6000), 0.8, 0.13 * g * jit(0.3), rand(0.0012, 0.004));
  }
}
// The transformer takes the load with a soft thump.
function thump(t: Tube) {
  if (!voices()) return;
  const v = take(t.pan), t0 = (kit.ac as AudioContext).currentTime + LEAD, g = jit(0.08);
  drop(v, t0, 92 * jit(0.04), 70, 0.07 * g, 0.05);
  burst(v, t0, 'lowpass', 900, 0.7, 0.03 * g, 0.02);
}
// A switch snaps: a bright tick over a small body.
function click(x: number, k = 1) {
  if (!voices()) return;
  const v = take(x), t0 = (kit.ac as AudioContext).currentTime + LEAD, g = k * jit(0.08);
  burst(v, t0, 'bandpass', 3300 * jit(0.05), 1.3, 0.2 * g, 0.0022);
  ring(v, t0, 1500 * jit(0.04), 0.04 * g, 0.004);
  drop(v, t0 + 0.004, 130 * jit(0.05), 90, 0.06 * g, 0.022);
}
// A knuckle on the wall: each wall answers in its own voice.
function thud(x: number) {
  if (!voices()) return;
  const v = take(x), t0 = (kit.ac as AudioContext).currentTime + LEAD, g = jit(0.1), kind = WALLS[wallNow].voice ?? WALLS[wallNow].kind;
  if (kind === 1) {
    // The steel sheet booms and rings on a few loose partials.
    drop(v, t0, 74 * jit(0.05), 58, 0.16 * g, 0.09);
    for (const [f, k, tau] of [[187, 0.05, 0.16], [433, 0.035, 0.11], [761, 0.022, 0.08], [1290, 0.014, 0.05]]) ring(v, t0 + 0.002, f * jit(0.03), k * g, tau);
    burst(v, t0, 'bandpass', 2400, 0.9, 0.05 * g, 0.012);
  } else if (kind === 3) {
    // Tile gives a bright, hard tock.
    drop(v, t0, 380 * jit(0.05), 300, 0.11 * g, 0.018);
    burst(v, t0, 'bandpass', 3200, 1.4, 0.07 * g, 0.006);
  } else if (kind === 4) {
    // Sequins rattle: a soft thump under a spray of tiny ticks.
    drop(v, t0, 110 * jit(0.05), 70, 0.08 * g, 0.03);
    for (let i = 0; i < 14; i++) burst(v, t0 + i * 0.016 + Math.random() * 0.01, 'highpass', rand(5500, 9000), 0.7, 0.05 * g * jit(0.4), 0.002);
  } else if (kind === 5) {
    // Foam swallows the blow almost whole.
    drop(v, t0, 78 * jit(0.05), 60, 0.05 * g, 0.03);
    burst(v, t0, 'lowpass', 380, 0.7, 0.03 * g, 0.012);
  } else if (kind === 2) {
    // Concrete swallows the blow: a dead, short knock.
    drop(v, t0, 120 * jit(0.05), 64, 0.14 * g, 0.022);
    burst(v, t0, 'lowpass', 1700, 0.8, 0.08 * g, 0.007);
  } else {
    // Brick gives a dull thump with a gritty edge.
    drop(v, t0, 104 * jit(0.05), 66, 0.15 * g, 0.04);
    burst(v, t0, 'bandpass', 900, 0.9, 0.08 * g, 0.014);
  }
}
// Rave beats land on a soft kick.
function kick() {
  if (!voices()) return;
  const v = take(0), t0 = (kit.ac as AudioContext).currentTime + LEAD;
  drop(v, t0, 150, 46, 0.18, 0.05);
  burst(v, t0 + RBEAT / 2, 'highpass', 8000, 0.7, 0.03, 0.004);
}
// Thunder rolls in after the flash.
function thunder(delay: number) {
  if (!voices()) return;
  const v = take(rand(-0.7, 0.7)), t0 = (kit.ac as AudioContext).currentTime + delay;
  burst(v, t0, 'lowpass', 170, 0.7, 0.5, 0.5);
  drop(v, t0 + 0.05, 64, 30, 0.3, 0.3);
}
// Each lit tube buzzes: a soft transformer hum at twice the 50 Hz mains.
function humVoice(t: Tube) {
  const pan = new Tone.Panner(clamp(t.pan, -1, 1) * 0.6).connect((V as ReturnType<typeof build>).humBus);
  const g = new Tone.Gain(0).connect(pan);
  const lp = new Tone.Filter({ type: 'lowpass', frequency: HUMCOLD * jit(0.08), Q: 1 }).connect(g);
  // The scale keeps the new voice below the old one in level.
  const g1 = new Tone.Gain(0.6).connect(lp);
  const g2 = new Tone.Gain(0.05).connect(lp);
  // Partials 1 to 4 sit at 100, 200, 300 and 400 Hz.
  const o = new Tone.Oscillator({ frequency: 100 * jit(0.002), type: 'custom', partials: [1, 0.45, 0.2, 0.09] }).connect(g1).start();
  // A faint 50 Hz sine adds the mains line itself.
  const o2 = new Tone.Oscillator(50 * jit(0.002), 'sine').connect(g2).start();
  // A slow wobble under 0.5 percent keeps tubes from phase-locking.
  const lfo = new Tone.LFO({ frequency: rand(0.2, 0.6), min: -6, max: 6 }).start();
  lfo.connect(o.detune);
  lfo.connect(o2.detune);
  return { o, o2, g1, g2, lfo, lp, g, pan, last: 0, hot: -1 };
}
function humStop(v: ReturnType<typeof humVoice>) {
  const t = (kit.ac as AudioContext).currentTime;
  v.g.gain.cancelScheduledValues(t);
  v.g.gain.setTargetAtTime(0, t, 0.02);
  v.o.stop(t + 0.25);
  v.o2.stop(t + 0.25);
  v.lfo.stop(t + 0.25);
  setTimeout(() => [v.o, v.o2, v.lfo, v.g1, v.g2, v.lp, v.g, v.pan].forEach(n => n.dispose()), 500);
}
// Voices follow the most recent lit tubes; the sum is capped.
function humSync() {
  if (!V || !kit.ac) return;
  const lit: Tube[] = [];
  // A chase keeps its voices, so they do not churn each beat.
  for (let i = tubes.length - 1; i >= 0 && lit.length < MAXHUM; i--) if (tubes[i].lvl > 0.01 || tubes[i].seq || (chase && tubes[i].keep)) lit.push(tubes[i]);
  for (const [t, v] of hums) if (!lit.includes(t)) { humStop(v); hums.delete(t); }
  for (const t of lit) if (!hums.has(t)) hums.set(t, humVoice(t));
  const now = (kit.ac as AudioContext).currentTime, n = hums.size;
  V.humBus.gain.setTargetAtTime(HUMLVL * Math.min(1, 1.6 / Math.sqrt(Math.max(1, n))), now, 0.1);
  for (const [t, v] of hums) {
    const hot = t.seq ? 1 : 0;
    const g = 0.028 * Math.sqrt(clamp(t.len / 420, 0.4, 1.6)) * t.show * (hot ? 2.6 : 1);
    if (Math.abs(g - v.last) > 0.0008) { v.g.gain.setTargetAtTime(g, now, 0.006); v.last = g; }
    if (hot !== v.hot) { v.lp.frequency.setTargetAtTime(hot ? HUMHOT : HUMCOLD, now, hot ? 0.01 : 0.15); v.hot = hot; }
  }
}
// Once every tube is dark and still, the context sleeps.
const rest = () => kit.rest(() => !raf && !draft && !tubes.some(t => t.lvl > 0));
function sfx(t: Tube, kind: number, v: number) {
  if (kind === 1) crackle(t, 0.4 + 0.6 * v);
  else if (kind === 2) { crackle(t, 1); thump(t); }
  else if (kind === 3) click(t.pan);
}

/* ---------- tubes: control points in stage units, centred ---------- */
// Two dozen tubes keep a sign legible and the glow passes cheap.
const MAXT = 24;
let W = 0, H = 0, S = 1, R = 7, ROW = 60, pr = 1, gasNow = 6, mixAt = 0, wallNow = 0, chase = null as { t0: number; k: number } | null;
const tubes: Tube[] = [];
// The gas a new tube takes; Mix walks its own order.
const gasPick = () => (gasNow < MIX ? gasNow : MIX_ORDER[mixAt % MIX_ORDER.length]);
let draft = null as Draft | null, staticDirty = true, draftDirty = false;

// Centripetal Catmull-Rom through the control points, sampled densely.
function catmull(P: Pt[], step: number) {
  const n = P.length, out: number[] = [];
  if (n < 2) return n ? [P[0][0], P[0][1]] : out;
  const ext = (a: Pt, b: Pt) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  const k = (a: Pt, b: Pt) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i < n - 1; i++) {
    const p0 = i ? P[i - 1] : ext(P[0], P[1]), p1 = P[i], p2 = P[i + 1], p3 = i + 2 < n ? P[i + 2] : ext(P[n - 1], P[n - 2]);
    const t1 = k(p0, p1), t2 = t1 + k(p1, p2), t3 = t2 + k(p2, p3);
    const m = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < m; j++) {
      const t = t1 + (t2 - t1) * (j / m);
      for (let c = 0; c < 2; c++) {
        const a1 = ((t1 - t) * p0[c] + t * p1[c]) / t1;
        const a2 = ((t2 - t) * p1[c] + (t - t1) * p2[c]) / (t2 - t1);
        const a3 = ((t3 - t) * p2[c] + (t - t2) * p3[c]) / (t3 - t2);
        const b1 = ((t2 - t) * a1 + t * a2) / t2;
        const b2 = ((t3 - t) * a2 + (t - t1) * a3) / (t3 - t1);
        out.push(((t2 - t) * b1 + (t - t1) * b2) / (t2 - t1));
      }
    }
  }
  out.push(P[n - 1][0], P[n - 1][1]);
  return out;
}
// Even spacing along the curve.
function resample(d: number[], step: number) {
  const out = [d[0], d[1]];
  let need = step, px = d[0], py = d[1];
  for (let i = 2; i < d.length; i += 2) {
    const x = d[i], y = d[i + 1];
    let seg = Math.hypot(x - px, y - py);
    while (seg >= need) {
      const f = need / seg;
      px += (x - px) * f;
      py += (y - py) * f;
      out.push(px, py);
      seg -= need;
      need = step;
    }
    need -= seg;
    px = x;
    py = y;
  }
  const n = out.length, lx = d[d.length - 2], ly = d[d.length - 1];
  if (Math.hypot(lx - out[n - 2], ly - out[n - 1]) > step * 0.3) out.push(lx, ly);
  else if (n > 2) { out[n - 2] = lx; out[n - 1] = ly; }
  return out;
}
// Glass bends no tighter than a set radius; sharp turns relax.
function relax(d: number[], rho: number, step: number) {
  const n = d.length / 2, cmin = Math.cos(Math.min(1.2, step / rho));
  for (let it = 0; it < 48; it++) {
    let moved = false;
    for (let i = 1; i < n - 1; i++) {
      const ax = d[2 * i] - d[2 * i - 2], ay = d[2 * i + 1] - d[2 * i - 1];
      const bx = d[2 * i + 2] - d[2 * i], by = d[2 * i + 3] - d[2 * i + 1];
      const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      if (!la || !lb || (ax * bx + ay * by) / (la * lb) >= cmin) continue;
      d[2 * i] = lerp(d[2 * i], (d[2 * i - 2] + d[2 * i + 2]) / 2, 0.5);
      d[2 * i + 1] = lerp(d[2 * i + 1], (d[2 * i - 1] + d[2 * i + 3]) / 2, 0.5);
      moved = true;
    }
    if (!moved) break;
  }
}
// Builds a tube's strip, clips and hit points from CSS-pixel control points.
// The ninth float holds the blockout paint distance along the arc.
const FPV = 9;
function shape(ctrl: Pt[], id: number): Shape {
  const rp = R * pr, step = Math.max(1, 0.5 * rp);
  const d = resample(catmull(ctrl.map(([x, y]) => [x * pr, y * pr]), step * 0.5), step);
  relax(d, 1.3 * rp, step);
  const n = d.length / 2, arc = new Float32Array(n);
  for (let i = 1; i < n; i++) arc[i] = arc[i - 1] + Math.hypot(d[2 * i] - d[2 * i - 2], d[2 * i + 1] - d[2 * i - 1]);
  const L = arc[n - 1];
  const tan = (i: number) => {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    const x = d[2 * b] - d[2 * a], y = d[2 * b + 1] - d[2 * a + 1], l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  };
  // The strip is wider than the glass, so sleeves and edges fit.
  const E = 1.32 + 2 / rp, v = new Float32Array((n + 2) * 2 * FPV);
  let o = 0;
  const put = (x: number, y: number, tx: number, ty: number, al: number) => {
    for (const s of [E, -E]) {
      v[o++] = x - ty * s * rp; v[o++] = y + tx * s * rp; v[o++] = s; v[o++] = al;
      v[o++] = tx; v[o++] = ty; v[o++] = id; v[o++] = L; v[o++] = -1e4;
    }
  };
  const ta = tan(0), tb = tan(n - 1), ex = 1.4 * rp;
  put(d[0] - ta[0] * ex, d[1] - ta[1] * ex, ta[0], ta[1], -ex);
  for (let i = 0; i < n; i++) { const t = tan(i); put(d[2 * i], d[2 * i + 1], t[0], t[1], arc[i]); }
  put(d[2 * n - 2] + tb[0] * ex, d[2 * n - 1] + tb[1] * ex, tb[0], tb[1], L + ex);
  // Standoff clips sit at even spacing, clear of the electrodes.
  const at: number[] = [];
  if (L < 11 * rp) at.push(L / 2);
  else for (let k = Math.max(2, Math.round(L / (16 * rp)) + 1), i = 0; i < k; i++) at.push(4.8 * rp + (L - 9.6 * rp) * (i / (k - 1)));
  const c = new Float32Array(at.length * 5);
  let j = 0;
  at.forEach((a, k) => {
    while (j < n - 2 && arc[j + 1] < a) j++;
    const f = clamp((a - arc[j]) / Math.max(1e-6, arc[j + 1] - arc[j])), t = tan(j);
    c.set([lerp(d[2 * j], d[2 * j + 2], f), lerp(d[2 * j + 1], d[2 * j + 3], f), t[0], t[1], id], k * 5);
  });
  const hit = new Float32Array(d.length);
  for (let i = 0; i < d.length; i++) hit[i] = d[i] / pr;
  let cx = 0;
  for (let i = 0; i < n; i++) cx += d[2 * i];
  return { v, c, hit, arc, len: L / pr, pan: (cx / n / pr / W) * 2 - 1 };
}
// Where tubes cross, the lower glass takes black paint.
// A later tube, or a later run of one tube, lies on top.
function blockout() {
  const G = 2 * R, rp = R * pr, cells = new Map<number, number[]>(), spans = tubes.map((): Pt[] => []);
  const key = (x: number, y: number) => (Math.floor(x / G) + 2048) * 8192 + Math.floor(y / G) + 2048;
  // Each segment goes into every grid cell its box touches.
  tubes.forEach((t, a) => {
    const h = t.hit;
    for (let i = 0; i + 3 < h.length; i += 2) {
      const x0 = Math.min(h[i], h[i + 2]), x1 = Math.max(h[i], h[i + 2]);
      const y0 = Math.min(h[i + 1], h[i + 3]), y1 = Math.max(h[i + 1], h[i + 3]);
      for (let x = Math.floor(x0 / G); x <= Math.floor(x1 / G); x++) {
        for (let y = Math.floor(y0 / G); y <= Math.floor(y1 / G); y++) {
          const k = key(x * G, y * G);
          let list = cells.get(k);
          if (!list) cells.set(k, (list = []));
          list.push(a, i);
        }
      }
    }
  });
  // Lists keep tube order, so the first entry of a pair lies under.
  for (const [k, list] of cells) {
    for (let m = 0; m < list.length; m += 2) {
      for (let q = m + 2; q < list.length; q += 2) {
        const A = tubes[list[m]], B = tubes[list[q]], i = list[m + 1], j = list[q + 1];
        // Neighbour segments on one tube touch but do not cross.
        if (A === B && Math.abs(A.arc[i / 2] - A.arc[j / 2]) < 4 * rp) continue;
        const ha = A.hit, hb = B.hit;
        const rx = ha[i + 2] - ha[i], ry = ha[i + 3] - ha[i + 1], sx = hb[j + 2] - hb[j], sy = hb[j + 3] - hb[j + 1];
        const den = rx * sy - ry * sx;
        if (!den) continue;
        const qx = hb[j] - ha[i], qy = hb[j + 1] - ha[i + 1];
        const t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den;
        if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
        // Only the cell that holds the crossing counts it.
        if (key(ha[i] + rx * t, ha[i + 1] + ry * t) !== k) continue;
        // A shallow crossing hides a longer run of the lower tube.
        const sin = Math.abs(den) / (Math.hypot(rx, ry) * Math.hypot(sx, sy));
        const c = A.arc[i / 2] + (A.arc[i / 2 + 1] - A.arc[i / 2]) * t, half = rp * (1 / Math.max(sin, 0.35) + 1.1);
        spans[list[m]].push([c - half, c + half]);
      }
    }
  }
  tubes.forEach((t, a) => paintSpans(t.v, spans[a]));
}
// Each vertex gets its signed arc distance into the nearest paint span.
function paintSpans(v: Float32Array, spans: Pt[]) {
  spans.sort((p, q) => p[0] - q[0]);
  const m: Pt[] = [];
  for (const s of spans) {
    const l = m[m.length - 1];
    if (l && s[0] <= l[1]) l[1] = Math.max(l[1], s[1]);
    else m.push([s[0], s[1]]);
  }
  for (let o = 0; o < v.length; o += FPV) {
    const a = v[o + 3];
    let d = -1e4;
    for (const [s, e] of m) d = Math.max(d, Math.min(a - s, e - a));
    v[o + 8] = d;
  }
}
const toCss = ([u, v]: Pt) => [W / 2 + u * S, H / 2 + v * S];
function makeTube(ctrlUnits: Pt[], gas: number, on: boolean): Tube {
  return {
    ctrl: ctrlUnits, gas, on, keep: true, lvl: on ? 1 : 0, goal: on ? 1 : 0, show: on ? 1 : 0, seq: null, si: 0, struck: -1e9, seed: false, shake: null,
    f1: rand(2.2, 4.5), f2: rand(6, 11), ph: rand(0, TAU), crackAt: 0, v: null as unknown as Float32Array, c: null as unknown as Float32Array, hit: null as unknown as Float32Array, len: 0, pan: 0, first: 0, count: 0,
  } as unknown as Tube;
}
function shapeTube(t: Tube, id: number) {
  Object.assign(t, shape(t.ctrl.map(toCss), id));
}
// A polyline with round corners, sampled densely, in stage units.
// Each corner turns on an arc of radius r.
function bent(pts: Pt[], r: number, step = 0.005) {
  const out: Pt[] = [];
  const run = (a: Pt, b: Pt) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let i = 0; i < n; i++) out.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]);
  };
  let from = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1], b = pts[i + 1];
    const ux = a[0] - p[0], uy = a[1] - p[1], la = Math.hypot(ux, uy);
    const vx = b[0] - p[0], vy = b[1] - p[1], lb = Math.hypot(vx, vy);
    const th = Math.acos(clamp((ux * vx + uy * vy) / (la * lb), -1, 1));
    // A corner near a straight line needs no arc.
    if (th > Math.PI - 1e-3) continue;
    const tl = Math.min(r / Math.tan(th / 2), la / 2, lb / 2), rr = tl * Math.tan(th / 2);
    const p1 = [p[0] + (ux / la) * tl, p[1] + (uy / la) * tl], p2 = [p[0] + (vx / lb) * tl, p[1] + (vy / lb) * tl];
    run(from, p1);
    const bx = ux / la + vx / lb, by = uy / la + vy / lb, bl = Math.hypot(bx, by), dc = rr / Math.sin(th / 2);
    const c = [p[0] + (bx / bl) * dc, p[1] + (by / bl) * dc];
    const a0 = Math.atan2(p1[1] - c[1], p1[0] - c[0]);
    let da = Math.atan2(p2[1] - c[1], p2[0] - c[0]) - a0;
    if (da > Math.PI) da -= TAU;
    if (da < -Math.PI) da += TAU;
    const n = Math.max(2, Math.ceil((Math.abs(da) * rr) / step));
    for (let k = 0; k < n; k++) out.push([c[0] + rr * Math.cos(a0 + (da * k) / n), c[1] + rr * Math.sin(a0 + (da * k) / n)]);
    from = p2;
  }
  run(from, pts[pts.length - 1]);
  out.push(pts[pts.length - 1]);
  return out;
}
// Tube letters: a width, then strokes of points and a corner radius.
// Letters are 0.16 units tall; y points down.
// Each stroke is one tube; gaps leave room for the electrodes.
const LH = 0.08;
const GLYPHS: Record<string, Glyph> = {
  // O: a round box whose two ends meet on its left side.
  O: [0.112, w => [[[[0, 0.004], [0, LH], [w, LH], [w, -LH], [0, -LH], [0, -0.004]], 0.04]]],
  // P: the stem, then the bowl back toward it.
  P: [0.086, w => [[[[0, LH], [0, -LH], [w, -LH], [w, 0.006], [0.03, 0.006]], 0.036]]],
  // E: the top and middle bar in one stroke, the foot in another.
  E: [0.084, w => [[[[w, -LH], [0, -LH], [0, 0], [w * 0.88, 0]], 0.022], [[[0, 0.014], [0, LH], [w, LH]], 0.022]]],
  // N: up, across and up again.
  N: [0.1, w => [[[[0, LH], [0, -LH], [w, LH], [w, -LH]], 0.012]]],
  L: [0.076, w => [[[[0, -LH], [0, LH], [w, LH]], 0.022]]],
  A: [0.086, w => [[[[0, LH], [0, -LH], [w, -LH], [w, LH]], 0.03], [[[0.016, 0.004], [w - 0.016, 0.004]], 0]]],
  T: [0.124, w => [[[[0, -LH], [w, -LH]], 0], [[[w / 2, -LH + 0.016], [w / 2, LH]], 0]]],
  V: [0.09, w => [[[[0, -LH], [w / 2, LH], [w, -LH]], 0.008]]],
  C: [0.084, w => [[[[w, -LH], [0, -LH], [0, LH], [w, LH]], 0.036]]],
  Y: [0.09, w => [[[[0, -LH], [w / 2, 0], [w, -LH]], 0.008], [[[w / 2, 0.016], [w / 2, LH]], 0]]],
  S: [0.084, w => [[[[w, -LH], [0, -LH], [0, 0], [w, 0], [w, LH], [0, LH]], 0.03]]],
  I: [0, () => [[[[0, -LH], [0, LH]], 0]]],
  M: [0.11, w => [[[[0, LH], [0, -LH], [w / 2, 0.01], [w, -LH], [w, LH]], 0.01]]],
  G: [0.09, w => [[[[w, -LH], [0, -LH], [0, LH], [w, LH], [w, 0.006], [w * 0.5, 0.006]], 0.036]]],
  D: [0.096, w => [[[[0, -LH], [0, LH]], 0], [[[0.016, -LH], [w, -LH], [w, LH], [0.016, LH]], 0.045]]],
  H: [0.09, w => [[[[0, -LH], [0, LH]], 0], [[[w, -LH], [w, LH]], 0], [[[0.016, 0], [w - 0.016, 0]], 0]]],
  F: [0.08, w => [[[[w, -LH], [0, -LH], [0, LH]], 0.022], [[[0.016, 0], [w * 0.82, 0]], 0]]],
  R: [0.086, w => [[[[0, LH], [0, -LH], [w, -LH], [w, 0.006], [0.03, 0.006]], 0.036], [[[0.044, 0.024], [w, LH]], 0]]],
  K: [0.084, w => [[[[0, -LH], [0, LH]], 0], [[[w, -LH], [0.018, 0], [w, LH]], 0.006]]],
};
// The signs Reset and a quiet wall write in turn; a bar breaks the line.
const SIGNS = ['OPEN', 'OPEN|LATE', 'NO VACANCY', 'STIMMING', 'GOOD NIGHT', 'HELLO FROM|KOMODO'];
// Letters take these gases in turn; the frame is Blue.
const SIGN_GAS = [8, 2, 5, 0, 4, 7];
let signAt = 0;
// The sign: each line centred, all lines framed in one loop.
function sign(text = SIGNS[signAt]) {
  const h = LH, gap = 0.042, space = 0.05, lead = 2 * h + 0.07, parts: Part[] = [];
  const lines = text.split('|');
  let k = 0, W = 0;
  lines.forEach((line, row) => {
    const y = (row - (lines.length - 1) / 2) * lead, own: Part[] = [];
    let x = 0;
    for (const ch of line) {
      if (ch === ' ') { x += space; continue; }
      const [w, strokes] = GLYPHS[ch];
      const gas = SIGN_GAS[k++ % SIGN_GAS.length];
      for (const [pts, r] of strokes(w)) own.push([pts.map(([px, py]) => [x + px, py + y]), r, gas]);
      x += w + gap;
    }
    const lw = x - gap;
    W = Math.max(W, lw);
    for (const [pts, r, gas] of own) parts.push([pts.map(([px, py]) => [px - lw / 2, py]), r, gas]);
  });
  const half = (lines.length - 1) * lead / 2 + h, pad = 0.058;
  const L = -W / 2 - pad, T = -half - pad, Rt = W / 2 + pad, B = half + pad;
  // The frame is one loop with its ends at the foot.
  parts.push([[[-0.03, B], [L, B], [L, T], [Rt, T], [Rt, B], [0.03, B]], 0.05, 6]);
  return { parts, w: Rt - L, h: B - T, cx: 0 };
}
// The sign fits the stage and sits a touch above centre.
function seedSign(out = tubes) {
  const { parts, w, h, cx } = sign();
  // The sign stays two tube radii above the bar.
  const foot = ui.cover().bottom, room = Math.max(H - foot - 4 * R, 0.4 * H);
  const k = Math.min(1, (0.8 * W) / S / w, (0.62 * H) / S / h, room / S / h);
  const dy = Math.min(-0.035 * Math.min(S, H), H / 2 - foot - (k * h * S) / 2 - 2 * R) / S;
  for (const [pts, r, gas] of parts) {
    const t = makeTube(bent(pts, r).map(([x, y]) => [(x - cx) * k, y * k + dy]), gas, false);
    t.seed = true;
    out.push(t);
  }
}

/* ---------- strike, flicker and switch ---------- */
function strike(t: Tube, now: number, quick: boolean) {
  t.on = true;
  const seq: Step[] = [];
  let at = now + (quick ? 0.03 : 0.16);
  const n = reduce ? 1 : quick ? 1 + ((Math.random() * 2) | 0) : 3 + ((Math.random() * 3) | 0);
  for (let k = 0; k < n; k++) {
    const v = rand(0.3, 0.9) * (0.45 + (0.55 * (k + 1)) / n);
    seq.push([at, v, 1]);
    at += rand(0.025, 0.08);
    seq.push([at, rand(0, 0.08), 0]);
    at += rand(0.05, 0.22) * (reduce ? 0.4 : 1);
  }
  seq.push([at, 1, 2]);
  if (!reduce) seq.push([at + rand(0.05, 0.09), 0.8, 0], [at + 0.13, 1, 0]);
  t.seq = seq;
  t.si = 0;
}
function cut(t: Tube, now: number) {
  t.on = false;
  t.seq = reduce ? [[now, 0, 3]] : [[now, 0.32, 3], [now + 0.04, 0.9, 0], [now + 0.075, 0, 0]];
  t.si = 0;
}
function toggle(t: Tube) {
  const now = performance.now() / 1000;
  // In a chase, a click takes a tube out of the show.
  // A second click brings it back.
  if (chase) t.keep = !t.on;
  if (t.on) cut(t, now);
  else strike(t, now, true);
  wake();
}

/* ---------- knock: a rap on the wall jolts the tubes near it ---------- */
function knock(x: number, y: number) {
  const now = performance.now() / 1000;
  thud((x / W) * 2 - 1);
  for (const t of tubes) {
    const h = t.hit;
    let bd = Infinity;
    for (let i = 0; i < h.length; i += 2) bd = Math.min(bd, (h[i] - x) ** 2 + (h[i + 1] - y) ** 2);
    // Near tubes jump hard; far ones only shiver, a beat later.
    const k = Math.exp(-Math.sqrt(bd) / (0.2 * S));
    if (k < 0.12) continue;
    // The tube jumps away from the knock, then rings down.
    if (!reduce) {
      const c = t.hit.length / 2, cx = t.hit[c & ~1] - x, cy = t.hit[(c & ~1) + 1] - y, l = Math.hypot(cx, cy) || 1;
      t.shake = { t0: now, dx: cx / l, dy: cy / l, amp: k * 0.8 * R * (WALLS[wallNow].give || 1) };
    }
    if (!t.on && k < 0.45) continue;
    const seq: Step[] = [];
    let at = now + 0.012 + (1 - k) * 0.06;
    for (let j = 0, n = reduce ? 1 : 1 + Math.round(k * 4); j < n; j++) {
      if (t.on) {
        seq.push([at, rand(0.04, 0.6) * (1 - 0.6 * k), j ? 0 : 1]);
        at += rand(0.02, 0.06);
        seq.push([at, 1, 0]);
      } else {
        // A dark tube close by catches a stray spark.
        seq.push([at, rand(0.25, 0.7) * k, 1]);
        at += rand(0.015, 0.04);
        seq.push([at, 0, 0]);
      }
      at += rand(0.03, 0.12);
    }
    t.seq = seq;
    t.si = 0;
  }
  wake();
}

/* ---------- chase: the sign runs its show, one beat at a time ---------- */
const BEAT = 0.17;
// One show: each tube alone, then filling up, then two slow flashes.
// Flashes hold two beats, so they stay under three a second.
function chaseOn(k: number, i: number, n: number) {
  k %= 2 * n + 12;
  if (k < n) return i === k;
  if (k < 2 * n) return i <= k - n;
  k -= 2 * n;
  return k >= 8 || ((k >> 1) & 1) === 0;
}
function chaseStep(now: number) {
  const k = Math.floor((now - (chase as { t0: number }).t0) / BEAT);
  if (k === (chase as { k: number }).k) return;
  (chase as { k: number }).k = k;
  const cast = tubes.filter(t => t.keep);
  let flips = 0, pan = 0;
  cast.forEach((t, i) => {
    const want = chaseOn(k, i, cast.length);
    if (want === t.on) return;
    t.on = want;
    t.seq = null;
    t.goal = want ? 1 : 0;
    flips++;
    pan += t.pan;
  });
  // One relay tick per beat that changes anything.
  if (flips) click(pan / flips, 0.45);
}
function setChase(on: boolean) {
  on = on && !reduce && ready;
  if (!!chase === on) return;
  const now = performance.now() / 1000;
  if (on) {
    // The show casts the lit tubes, or every tube if none glow.
    const any = tubes.some(t => t.on);
    tubes.forEach(t => { t.keep = any ? t.on : true; });
    chase = { t0: now, k: -1 };
  } else {
    chase = null;
    // The sign settles back to the tubes in the show.
    for (const t of tubes) {
      if (t.keep && !t.on) strike(t, now, true);
      else if (!t.keep && t.on) cut(t, now);
      t.keep = true;
    }
  }
  humSync();
  wake();
}

/* ---------- shows: Chase, Rave and Storm ---------- */
const RBEAT = 0.5;
const STORM = linFit(0.95, 0.04, 250);
let show = 0, rave = null as { t0: number; k: number; hue: number; at: number; col: number[] } | null, hueShift = 0, lightDirty = true;
const storm = { at: -1e9, timer: 0 };
const light = { amb: AMB, key: KEY };
function setShow(k: number) {
  k = reduce || !ready ? 0 : k;
  show = k;
  setChase(k === 1);
  rave = k === 2 ? { t0: performance.now() / 1000, k: -1, hue: rand(0, 360), at: -1e9, col: AMB } : null;
  stormLater(k === 3 ? 0.8 : -1);
  ui.setting('lights').set(String(k));
  syncActs();
  lightDirty = true;
  wake();
}
// Rave pulses the room in a new hue each beat.
// Storm throws lightning: two cold flashes, a power dip, thunder.
// Flashes stay under three a second.
function lights(now: number, dt: number) {
  let amb = AMB, key = KEY, busy = false;
  if (rave) {
    const k = Math.floor((now - rave.t0) / RBEAT);
    if (k !== rave.k) {
      rave.k = k;
      rave.hue = (rave.hue + rand(100, 240)) % 360;
      rave.col = linFit(0.72, 0.22, rave.hue);
      rave.at = now;
      kick();
    }
    const p = Math.exp(-(now - rave.at) / 0.2);
    amb = AMB.map((v, i) => v * (1 - 0.5 * p) + (rave as { col: number[] }).col[i] * 0.5 * p);
    key = KEY.map((v, i) => v * (1 - 0.6 * p) + (rave as { col: number[] }).col[i] * 0.9 * p);
    hueShift += dt * 0.6;
    busy = true;
  }
  const age = now - storm.at;
  if (age < 0.6) {
    const f = age < 0.06 ? 1 : age < 0.11 ? 0.12 : age < 0.16 ? 0.75 : 0.75 * Math.exp(-(age - 0.16) / 0.08);
    amb = amb.map((v, i) => v + STORM[i] * 1.3 * f);
    key = key.map((v, i) => v + STORM[i] * 1.6 * f);
    busy = true;
  }
  if (amb !== light.amb || key !== light.key || busy) { light.amb = amb; light.key = key; lightDirty = true; }
  return busy;
}
function stormLater(sec: number) {
  clearTimeout(storm.timer);
  if (sec < 0) return;
  storm.timer = setTimeout(() => {
    if (show !== 3) return;
    if (visible) {
      const now = performance.now() / 1000;
      storm.at = now;
      // The flash browns out the sign for a blink.
      for (const t of tubes) {
        if (!t.on || t.seq) continue;
        t.seq = [[now + 0.02, 0.3, 0], [now + 0.09, 1, 0], [now + 0.14, 0.45, 0], [now + 0.21, 1, 0]];
        t.si = 0;
      }
      thunder(rand(0.35, 1.3));
      wake();
    }
    stormLater(rand(3, 8));
  }, sec * 1000);
}

/* ---------- WebGL ---------- */
const TRI = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const NOISE = `
float hash12(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash22(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.07 + 13.7; a *= 0.5; }
  return s / 0.9375;
}`;
// The wall's material, baked once per size and kind.
// It holds albedo, gloss, normal, height and shade.
const WALLGEN_FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uRow, uDepth;
uniform int uKind;
uniform vec3 uC0, uC1, uC2, uC3, uC4, uLamb;
layout(location = 0) out vec4 oA;
layout(location = 1) out vec4 oB;
${NOISE}
const mat2 TURN = mat2(0.8, -0.6, 0.6, 0.8);
float sdBox(vec2 q, vec2 b, float r) { vec2 d = abs(q) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
// One inside a soft edge at distance w, zero outside.
float band(float d, float w, float aa) { return 1.0 - smoothstep(w - aa, w + aa, d); }

/* Brick: staggered courses in a sunken mortar bed. */
const float BW = 3.15, MORT = 0.12;
void cell(vec2 p, out vec2 id, out vec2 q) {
  float row = floor(p.y);
  float x = p.x + mod(row, 2.0) * 0.5 * BW + (hash12(vec2(row, 3.7)) - 0.5) * 0.24;
  float col = floor(x / BW);
  id = vec2(col, row);
  q = vec2(x - (col + 0.5) * BW, p.y - row - 0.5);
}
// Brick faces stand near one; the mortar sinks near zero.
float brickH(vec2 p, out vec2 id, out float face) {
  vec2 q;
  cell(p, id, q);
  vec2 rn = hash22(id), rm = hash22(id + 17.3);
  vec2 hb = vec2(BW * 0.5, 0.5) - MORT * 0.5 - vec2(rn.x * 0.035, rn.y * 0.02);
  float d = sdBox(q - (rm - 0.5) * vec2(0.04, 0.025), hb, 0.04 + 0.07 * rn.y);
  // Chips and worn corners roughen the outline.
  d += (fbm(p * 4.3 + rn * 31.0) - 0.5) * 0.08;
  face = smoothstep(0.0, 0.1, -d);
  // A turned grid hides the noise lattice.
  vec2 r = TURN * p;
  float tilt = dot(q, (rm - 0.5) * vec2(0.03, 0.09));
  float surf = (fbm(r * 5.0 + rm * 23.0) - 0.5) * 0.1 + (vnoise(r * 16.0) - 0.5) * 0.035;
  float pit = smoothstep(0.78, 0.96, vnoise(r * 11.0 + rn * 7.0));
  float hb2 = 0.78 + 0.16 * rn.x + tilt + surf - 0.1 * pit;
  float hm = 0.1 + (vnoise(r * 26.0) - 0.5) * 0.07 + (vnoise(r * 8.0) - 0.5) * 0.06;
  return mix(hm, hb2, face);
}
void brickMat(vec2 p, out vec3 alb, out float gloss) {
  vec2 id;
  float face;
  brickH(p, id, face);
  float k = hash12(id + 11.3), k2 = hash12(id + 5.1);
  vec3 b = mix(uC0, uC1, smoothstep(0.15, 0.7, k));
  b = mix(b, uC2, step(0.86, k));
  b = mix(b, uC3, step(0.92, k2));
  b *= 0.6 + 0.65 * fbm(p * 2.6 + id * 1.7);
  // Fired clay shows darker flecks.
  b *= 1.0 - 0.35 * smoothstep(0.6, 0.85, vnoise(p * 23.0 + 4.0));
  alb = mix(uC4 * (0.72 + 0.5 * vnoise(p * 17.0)), b, face);
  // Grime gathers in broad patches and runs down in streaks.
  alb *= mix(0.55, 1.05, fbm(p * 0.21 + 3.0)) * (0.85 + 0.25 * vnoise(vec2(p.x * 1.7, p.y * 0.08)));
  gloss = face * smoothstep(0.5, 0.72, fbm(p * 0.33 + 41.0)) * 0.9 + 0.05;
}

/* Corrugated steel: sine ridges, lapped sheets, screws on the rails. */
const float CP = 0.44, SHW = 3.08, SHH = 4.6, PUR = 2.3;
vec2 sheetOf(vec2 p) { return vec2(floor((p.x - 0.5 * CP) / SHW), floor(p.y / SHH)); }
vec2 screwAt(vec2 p) { return vec2(floor(p.x / (2.0 * CP) + 0.5) * 2.0 * CP, (floor(p.y / PUR) + 0.5) * PUR); }
float steelH(vec2 p) {
  vec2 sh = sheetOf(p);
  float c = 0.5 - 0.5 * cos(6.2831853 * p.x / CP);
  // Alternate sheets lie on top, so each lap shows an edge.
  float h = 0.3 + 0.52 * c + 0.05 * mod(sh.x + sh.y, 2.0);
  // Old sheets wave and carry the odd dent.
  vec2 r = TURN * p;
  h += (fbm(r * 0.4 + sh * 7.3) - 0.5) * 0.18;
  h -= 0.22 * smoothstep(0.72, 0.95, vnoise(r * 0.9 + sh * 3.1));
  // A screw and its washer sit in every other trough.
  float d = length(p - screwAt(p));
  h += 0.1 * band(d, 0.085, 0.01) + 5.0 * sqrt(max(0.0, 0.0025 - d * d));
  return h;
}
void steelMat(vec2 p, float h, out vec3 alb, out float gloss) {
  vec2 sh = sheetOf(p);
  // Zinc spangle: flakes of slightly different sheen.
  vec2 g = p * 6.0, gi = floor(g), gf = fract(g);
  float best = 9.0, flake = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j)), r = o + hash22(gi + o) - gf;
    float d = dot(r, r);
    if (d < best) { best = d; flake = hash12(gi + o + 0.7); }
  }
  vec3 steel = mix(uC0, uC3, hash12(sh + 2.3)) * (0.84 + 0.26 * flake);
  // Rust runs down from some screws and rings others.
  vec2 sc = screwAt(p), dv = p - sc;
  float rs = hash12(sc * 1.7 + 0.3);
  float wob = (vnoise(vec2(p.y * 3.0, sc.x * 9.0)) - 0.5) * 0.08;
  float wd = 0.03 + 0.05 * min(max(-dv.y, 0.0), 1.6);
  float run = band(abs(dv.x + wob), wd, 0.02) * step(dv.y, 0.06) * exp(min(dv.y, 0.0) * mix(3.2, 0.6, rs)) * step(0.4, rs);
  float ring = band(length(dv), 0.11, 0.04) * step(0.25, rs);
  // Water sits on each lap; broad patches bloom here and there.
  float lap = band(mod(p.y, SHH), 0.22, 0.12) * smoothstep(0.4, 0.7, fbm(p * vec2(1.6, 5.0) + 9.0));
  float spot = smoothstep(0.6, 0.8, fbm(p * 0.42 + sh * 5.0 + 17.0));
  float rust = clamp(max(max(run, ring), max(lap, spot)) * (0.55 + 0.7 * fbm(p * 7.0)), 0.0, 1.0);
  alb = mix(steel, mix(uC1, uC2, fbm(p * 9.0 + 3.0)), rust);
  // Grime streaks down the troughs.
  alb *= mix(0.72, 1.0, smoothstep(0.3, 0.7, h)) * (0.82 + 0.3 * vnoise(vec2(p.x * 5.0, p.y * 0.18)));
  // Sheet edges and laps show as dark cuts.
  float ex = abs(fract((p.x - 0.5 * CP) / SHW + 0.5) - 0.5) * SHW;
  float ey = abs(fract(p.y / SHH + 0.5) - 0.5) * SHH;
  alb *= mix(0.3, 1.0, smoothstep(0.0, 0.03, min(ex, ey)));
  gloss = mix(0.5 + 0.4 * flake, 0.07, rust);
}

/* Board-formed concrete: plank prints, fins, tie holes and bugholes. */
const float BH = 1.15, TIE = 3.45, PW = 6.9;
vec2 tieAt(vec2 p) { return (floor(p / TIE) + 0.5) * TIE; }
float concH(vec2 p, out float hole) {
  float b = floor(p.y / BH), fy = fract(p.y / BH);
  // Formwork panels shift every third plank.
  float px = (p.x + floor(b / 3.0) * 2.3) / PW;
  float bs = hash12(vec2(b, floor(px)) + 4.1);
  // Each plank sat a little proud or shy and cupped.
  float h = 0.62 + (bs - 0.5) * 0.1 - 0.035 * sin(fy * 3.14159);
  // Wood grain prints into the face along each plank.
  vec2 w = vec2(p.x * 0.5 + bs * 40.0, p.y * 7.0);
  w.y += (fbm(vec2(p.x * 0.3, b) + bs * 9.0) - 0.5) * 2.4;
  h += (fbm(w) - 0.5) * 0.12 + (vnoise(vec2(p.x * 2.0, p.y * 26.0) + bs * 3.0) - 0.5) * 0.05;
  // Grout leaks through each joint into a thin fin.
  float dj = min(fy, 1.0 - fy) * BH;
  h += 0.09 * band(dj, 0.025, 0.012) * (0.4 + 0.8 * vnoise(vec2(p.x * 5.0, b * 3.0)));
  // Panel joints leave a narrow ridge.
  float dp = abs(fract(px + 0.5) - 0.5) * PW;
  h += 0.06 * band(dp, 0.02, 0.012);
  // Bugholes are small pits where air was trapped.
  vec2 bc = floor(p / 0.42), bf = fract(p / 0.42), bh = hash22(bc + 31.0);
  float bug = step(bh.x, 0.2) * band(length(bf - 0.2 - 0.6 * hash22(bc + 5.0)) * 0.42, 0.015 + 0.035 * bh.y, 0.008);
  h -= 0.3 * bug;
  // A form tie leaves a cone-shaped hole.
  float d = length(p - tieAt(p)), r = 0.11;
  hole = band(d, r, 0.012);
  return mix(h, 0.3 + 0.3 * d / r, hole);
}
void concMat(vec2 p, float h, float hole, out vec3 alb, out float gloss) {
  float b = floor(p.y / BH);
  vec3 c = mix(uC0, uC1, fbm(p * 0.6 + 5.0));
  // Each plank takes its own tone.
  c *= (0.9 + 0.18 * hash12(vec2(b, 8.0))) * (0.82 + 0.34 * fbm(p * 2.7 + 1.0));
  // Sand and fine stone speckle the face.
  c *= 0.88 + 0.24 * hash12(floor(p * 38.0));
  // Rain stains run down from each tie hole.
  vec2 tc = tieAt(p), dv = p - tc;
  float wob = (vnoise(vec2(p.y * 2.0, tc.x)) - 0.5) * 0.2;
  float st = band(abs(dv.x + wob), 0.08 + 0.09 * min(max(-dv.y, 0.0), 3.0), 0.06) * step(dv.y, 0.0) * exp(dv.y * 0.45);
  c = mix(c, uC2, st * 0.65);
  // Broad water marks drift down the wall.
  c *= mix(0.72, 1.06, fbm(vec2(p.x * 0.8, p.y * 0.1) + 2.0));
  alb = mix(c, uC3, hole * 0.6);
  gloss = 0.05 + 0.12 * smoothstep(0.55, 0.85, fbm(p * 0.37 + 3.0));
}

/* Glazed tile: running bond, a green band with a black liner, sunken grout. */
const float TW = 1.5, TH = 0.75;
float tileH(vec2 p, out vec2 id, out float face) {
  float row = floor(p.y / TH);
  float x = p.x + mod(row, 2.0) * 0.5 * TW, col = floor(x / TW);
  id = vec2(col, row);
  vec2 q = vec2(x - (col + 0.5) * TW, p.y - (row + 0.5) * TH);
  float d = sdBox(q, vec2(TW, TH) * 0.5 - 0.035, 0.05);
  face = smoothstep(0.0, 0.015, -d);
  // Bullnose edges round down into the grout.
  float dome = sqrt(clamp(-d / 0.09, 0.0, 1.0));
  // The glaze pools unevenly, so reflections wobble.
  vec2 r = TURN * p;
  float wave = (vnoise(r * 1.7 + id * 3.1) - 0.5) * 0.05 + (hash12(id) - 0.5) * 0.03;
  float grout = 0.12 + (vnoise(r * 30.0) - 0.5) * 0.04;
  return mix(grout, 0.7 + 0.15 * dome + wave, face);
}
void tileMat(vec2 p, out vec3 alb, out float gloss) {
  vec2 id;
  float face;
  tileH(p, id, face);
  vec3 g = uC0 * (0.92 + 0.12 * hash12(id + 2.0));
  if (id.y == -6.0 || id.y == -7.0) g = uC1 * (0.85 + 0.25 * hash12(id + 7.0));
  else if (id.y == -5.0) g = uC2;
  // Contour lines of noise read as crazing in the glaze.
  float craze = smoothstep(0.025, 0.0, abs(vnoise(p * 7.0 + id * 1.3) - 0.5)) * 0.3;
  g *= 1.0 - craze;
  vec3 grout = uC3 * (0.7 + 0.5 * vnoise(p * 21.0)) * mix(0.55, 1.0, fbm(p * 0.4 + 5.0));
  alb = mix(grout, g, face) * mix(0.75, 1.0, fbm(p * 0.25 + 11.0));
  gloss = face * (0.9 - craze) + 0.04;
}

/* Sequins: tilted discs hang in rows; a lower row lies over the row above. */
const float SQX = 0.36, SQY = 0.26, SQR = 0.24;
bool seqTop(vec2 p, out vec2 id, out vec2 q) {
  float r0 = floor(p.y / SQY);
  for (int j = -1; j <= 1; j++) {
    float row = r0 + float(j), off = mod(row, 2.0) * 0.5 * SQX, cx = floor((p.x - off) / SQX);
    for (int i = 1; i >= -1; i--) {
      vec2 c = vec2((cx + float(i) + 0.5) * SQX + off, (row + 0.5) * SQY), d = p - c;
      if (dot(d, d) < SQR * SQR) { id = vec2(cx + float(i), row); q = d; return true; }
    }
  }
  return false;
}
float seqH(vec2 p) {
  vec2 id, q;
  if (!seqTop(p, id, q)) return 0.05;
  float rr = length(q) / SQR;
  // A punched hole shows the backing cloth.
  if (rr < 0.14) return 0.2;
  // Each disc tilts its own way and cups a little.
  return 0.55 + dot(q, (hash22(id) - 0.5) * 1.3) + 0.08 * rr * rr;
}
void seqMat(vec2 p, out vec3 alb, out float gloss) {
  vec2 id, q;
  bool on = seqTop(p, id, q);
  vec2 tilt = hash22(id) - 0.5;
  // Holographic film shifts hue with each disc's tilt.
  float a = fract(atan(tilt.y, tilt.x) / 6.2831853 + 0.3 * hash12(id + 9.0)) * 3.0;
  vec3 c = a < 1.0 ? mix(uC0, uC1, a) : a < 2.0 ? mix(uC1, uC2, a - 1.0) : mix(uC2, uC0, a - 2.0);
  float disc = on && length(q) > 0.14 * SQR ? 1.0 : 0.0;
  alb = mix(uC3 * (0.7 + 0.6 * vnoise(p * 40.0)), c, disc);
  gloss = mix(0.04, 0.94, disc);
}

/* Acoustic foam: pyramid panels and wedge panels in two tones. */
const float FP = 2.0, FC = 0.5;
float foamH(vec2 p, out float tone, out float seam) {
  vec2 pi = floor(p / FP), pf = p / FP - pi;
  tone = mod(pi.x + pi.y, 2.0);
  seam = min(min(pf.x, 1.0 - pf.x), min(pf.y, 1.0 - pf.y)) * FP;
  vec2 q = fract(p / FC) - 0.5;
  // Wedge panels run their ridges up the wall.
  float h = tone > 0.5 ? 1.0 - 2.0 * abs(q.x) : 1.0 - 2.0 * max(abs(q.x), abs(q.y));
  // Peaks round off; open cells pock the faces.
  h = 0.15 + 0.78 * h * (1.0 - 0.25 * h * h) + (vnoise(TURN * p * 40.0) - 0.5) * 0.06;
  return h * smoothstep(0.0, 0.05, seam);
}
void foamMat(vec2 p, out vec3 alb, out float gloss) {
  float tone, seam;
  foamH(p, tone, seam);
  alb = mix(uC0, uC1, tone) * (0.75 + 0.35 * vnoise(p * 55.0));
  alb = mix(uC2, alb, smoothstep(0.0, 0.05, seam));
  gloss = 0.01;
}

/* Wet brick: brick relief under a film of water. */
void wetMat(vec2 p, out vec3 alb, out float gloss) {
  vec2 id, q, id2;
  float face;
  brickH(p, id, face);
  cell(p, id2, q);
  float k = hash12(id + 11.3), k2 = hash12(id + 5.1);
  vec3 b = mix(uC0, uC1, smoothstep(0.15, 0.7, k));
  b = mix(b, uC2, step(0.86, k));
  b = mix(b, uC3, step(0.92, k2));
  b *= 0.6 + 0.65 * fbm(p * 2.6 + id * 1.7);
  b *= 1.0 - 0.35 * smoothstep(0.6, 0.85, vnoise(p * 23.0 + 4.0));
  alb = mix(uC4 * (0.72 + 0.5 * vnoise(p * 17.0)), b, face);
  // Water runs down in long streaks.
  float run = smoothstep(0.42, 0.62, fbm(vec2(p.x * 2.3, p.y * 0.16) + 7.0));
  // Puddles gather low on each brick.
  float low = 1.0 - smoothstep(-0.5, 0.05, q.y);
  float pud = low * smoothstep(0.3, 0.6, fbm(p * vec2(1.1, 2.0) + 19.0));
  // Mortar joints hold water; dry patches stay matte.
  float wet = max(run, max(pud, (1.0 - face) * 0.9));
  wet *= smoothstep(0.2, 0.5, fbm(p * 0.27 + 33.0));
  alb *= mix(1.0, 0.6, wet);
  alb = mix(vec3(dot(alb, vec3(0.3, 0.59, 0.11))), alb, 1.0 + 0.3 * wet);
  gloss = 0.06 + 0.88 * smoothstep(0.3, 0.6, wet);
}

/* Wood panel: tongue-and-groove boards with grain, knots and satin varnish. */
const float WBW = 0.9, WG = 0.07;
// Grain runs up each board; a knot bends it round an ellipse.
float woodGrain(vec2 p, float bid, out float knot) {
  vec2 b = hash22(vec2(bid, 3.1));
  float cy = floor((p.y + b.y * 6.0) / 6.0);
  vec2 kh = hash22(vec2(bid, cy) + 9.0);
  float has = step(0.5, hash12(vec2(bid, cy) + 21.0));
  vec2 kp = vec2((bid + 0.5) * WBW + (kh.x - 0.5) * 0.24, (cy + 0.25 + 0.5 * kh.y) * 6.0 - b.y * 6.0);
  vec2 dv = (p - kp) / vec2(0.1, 0.18);
  float r = length(dv);
  knot = has * (1.0 - smoothstep(0.8, 1.1, r));
  vec2 w = vec2(p.x * 6.0 + b.x * 50.0, p.y * 0.5 + b.y * 30.0);
  w.x += (fbm(vec2(p.x * 1.2 + b.x * 9.0, p.y * 0.3)) - 0.5) * 3.0 + has * exp(-r * r * 0.12) * dv.x * 1.2;
  float ring = 0.5 + 0.5 * sin(6.2831853 * (w.x * 0.6 + 1.5 * fbm(w * vec2(0.5, 0.25) + 3.0)));
  return mix(ring, 0.5 + 0.5 * sin(r * 16.0), knot);
}
// Each board edge dips into a V-groove.
float woodH(vec2 p, out float bid, out float de) {
  float bx = p.x / WBW, knot;
  bid = floor(bx);
  de = (0.5 - abs(fract(bx) - 0.5)) * WBW;
  float g = woodGrain(p, bid, knot);
  return 0.35 + 0.5 * clamp(de / WG, 0.0, 1.0) + (hash12(vec2(bid, 1.3)) - 0.5) * 0.05 + (g - 0.5) * 0.035 - 0.04 * knot;
}
void woodMat(vec2 p, out vec3 alb, out float gloss) {
  float bid, de, knot;
  woodH(p, bid, de);
  float g = woodGrain(p, bid, knot);
  float k = hash12(vec2(bid, 7.7));
  vec3 c = mix(uC0, uC1, k) * (0.88 + 0.24 * hash12(vec2(bid, 2.2)));
  // Some boards cut pale sapwood.
  c = mix(c, uC4, step(0.82, k) * 0.4);
  // Dark late-wood lines mark the rings.
  c = mix(c, uC2, smoothstep(0.5, 1.0, g) * 0.6);
  // Fine fibres run the length of the board.
  c *= 0.9 + 0.2 * vnoise(vec2(p.x * 45.0, p.y * 1.2));
  c = mix(c, uC3, knot * 0.75);
  float v = clamp(de / WG, 0.0, 1.0);
  alb = c * mix(0.2, 1.0, v);
  gloss = mix(0.08, 0.46, v) * (0.85 + 0.3 * fbm(p * vec2(2.0, 0.4) + bid)) * (1.0 - 0.3 * knot);
}

/* Cinder block: big porous blocks in running bond with recessed mortar. */
const float CW = 2.0;
void blockCell(vec2 p, out vec2 id, out vec2 q) {
  float row = floor(p.y);
  float x = p.x + mod(row, 2.0) * 0.5 * CW;
  float col = floor(x / CW);
  id = vec2(col, row);
  q = vec2(x - (col + 0.5) * CW, p.y - row - 0.5);
}
// Two scales of pits mark the coarse face.
float cinderPit(vec2 p) {
  vec2 r = TURN * p;
  return max(smoothstep(0.7, 0.9, vnoise(r * 24.0)), 0.8 * smoothstep(0.78, 0.94, vnoise(r * 47.0 + 5.0)));
}
float cinderH(vec2 p, out vec2 id, out float face) {
  vec2 q;
  blockCell(p, id, q);
  vec2 rn = hash22(id);
  float d = sdBox(q, vec2(CW * 0.5, 0.5) - 0.03, 0.02);
  face = smoothstep(0.0, 0.03, -d);
  vec2 r = TURN * p;
  float hb = 0.8 + (rn.x - 0.5) * 0.06 + (fbm(r * 7.0 + rn * 19.0) - 0.5) * 0.1 + (vnoise(r * 70.0) - 0.5) * 0.03 - 0.16 * cinderPit(p);
  float hm = 0.62 + (vnoise(r * 30.0) - 0.5) * 0.05;
  return mix(hm, hb, face);
}
void cinderMat(vec2 p, out vec3 alb, out float gloss) {
  vec2 id, q;
  float face;
  cinderH(p, id, face);
  blockCell(p, id, q);
  float k = hash12(id + 4.4);
  vec3 c = mix(uC0, uC1, k) * (0.85 + 0.3 * fbm(p * 1.4 + id * 2.0));
  // Aggregate shows as light and dark specks.
  float s = hash12(floor(p * 46.0));
  c *= 0.82 + 0.3 * s;
  c = mix(c, uC2, step(0.94, s) * 0.7);
  c = mix(c, uC3, step(s, 0.04) * 0.7);
  float pit = cinderPit(p);
  c *= 1.0 - 0.45 * pit;
  // Chalky salts stain the foot of some blocks.
  float low = 1.0 - smoothstep(-0.5, 0.0, q.y);
  float eff = low * step(0.45, hash12(id + 3.3)) * smoothstep(0.3, 0.7, fbm(p * vec2(2.5, 6.0) + id * 3.0));
  c = mix(c, uC4 * (0.8 + 0.3 * vnoise(p * 30.0)), eff * 0.75 * (1.0 - 0.6 * pit));
  vec3 mort = uC2 * (0.75 + 0.4 * vnoise(p * 25.0)) * 0.8;
  alb = mix(mort, c, face);
  gloss = 0.03;
}

/* Glass block: square pillowed blocks in stack bond, moulded with ribs. */
const float GBS = 1.6;
void glassCell(vec2 p, out vec2 id, out vec2 q) {
  id = floor(p / GBS);
  q = (p / GBS - id - 0.5) * GBS;
}
// Each block carries vertical, horizontal or ring ribs.
float glassRib(vec2 q, vec2 id) {
  float v = hash12(id + 2.2);
  float u = v < 0.4 ? q.x : v < 0.8 ? q.y : length(q);
  return sin(u * 44.0 + 6.0 * v);
}
float glassH(vec2 p, out vec2 id, out float face) {
  vec2 q;
  glassCell(p, id, q);
  float d = sdBox(q, vec2(GBS * 0.5 - 0.06), 0.08);
  face = smoothstep(0.0, 0.05, -d);
  // The face domes up from the joint.
  float pil = 1.0 - clamp(dot(q, q) / 0.64, 0.0, 1.0);
  float hb = 0.6 + 0.2 * pil * (2.0 - pil) + 0.03 * glassRib(q, id) * (0.4 + 0.6 * pil);
  float hm = 0.2 + (vnoise(p * 30.0) - 0.5) * 0.04;
  return mix(hm, hb, face);
}
void glassMat(vec2 p, out vec3 alb, out float gloss) {
  vec2 id, q;
  float face;
  glassH(p, id, face);
  glassCell(p, id, q);
  float rib = glassRib(q, id);
  float k = hash12(id + 6.1);
  // Dark glass deepens in the centre and brightens at the rim.
  float rim = smoothstep(0.2, 0.8, dot(q, q) / 0.64);
  vec3 g = mix(uC3, uC0, 0.5 + 0.5 * k);
  g = mix(g, uC1, rim * 0.6 + 0.12 * (0.5 + 0.5 * rib));
  // Seed bubbles hang inside the glass.
  vec2 bc = floor(p * 18.0);
  float bub = step(0.985, hash12(bc)) * (1.0 - smoothstep(0.1, 0.35, length(fract(p * 18.0) - 0.5)));
  g = mix(g, uC4, bub * 0.6);
  vec3 mort = uC2 * (0.65 + 0.4 * vnoise(p * 22.0)) * mix(0.6, 1.0, fbm(p * 0.5 + 3.0));
  alb = mix(mort, g, face);
  gloss = face * 0.92 + 0.03;
}

/* Marble: large polished slabs, hairline seams, warped veins. */
const vec2 MSZ = vec2(4.0, 3.0);
void marbleCell(vec2 p, out vec2 id, out float sd) {
  float row = floor(p.y / MSZ.y);
  vec2 g = vec2(p.x + mod(row, 2.0) * 1.7, p.y) / MSZ;
  id = floor(g);
  vec2 f = g - id;
  sd = min(min(f.x, 1.0 - f.x) * MSZ.x, min(f.y, 1.0 - f.y) * MSZ.y);
}
float marbleH(vec2 p) {
  vec2 id;
  float sd;
  marbleCell(p, id, sd);
  return 0.6 - 0.25 * (1.0 - smoothstep(0.0, 0.03, sd)) + (hash12(id) - 0.5) * 0.03;
}
void marbleMat(vec2 p, out vec3 alb, out float gloss) {
  vec2 id;
  float sd;
  marbleCell(p, id, sd);
  vec2 pp = TURN * (p + hash22(id) * 40.0) * 0.35;
  // Domain warp bends every vein.
  vec2 w = vec2(fbm(pp + 1.7), fbm(pp + 8.3)) - 0.5;
  float thin = 1.0 - smoothstep(0.0, 0.03, abs(fbm(pp * 0.9 + 2.2 * w) - 0.5));
  float bold = (1.0 - smoothstep(0.0, 0.045, abs(fbm(pp * 0.45 + 3.0 * w + 5.0) - 0.5))) * smoothstep(0.45, 0.7, fbm(pp * 0.3 + 9.0));
  float soft = (1.0 - smoothstep(0.0, 0.12, abs(fbm(pp * 1.7 + 4.0 * w + 2.0) - 0.5))) * 0.35;
  float cloud = smoothstep(0.35, 0.7, fbm(pp * 1.3 + 4.0 * w));
  vec3 c = mix(uC0, uC1, cloud * 0.6);
  c = mix(c, uC2, clamp(thin * 0.7 + soft * 0.5, 0.0, 1.0));
  c = mix(c, uC3, bold * 0.85);
  float seam = smoothstep(0.0, 0.03, sd);
  alb = mix(uC4 * 0.8, c, seam);
  gloss = mix(0.4, 0.86, seam) * (0.93 + 0.07 * vnoise(p * 4.0));
}

/* Plaster: troweled lime in shell strokes, hairline cracks, chipped patches. */
const float TS = 1.3;
// One layer of crescent strokes; each cell turns its own way.
float trowel(vec2 p, float seed, out float tone) {
  vec2 g = TURN * p / TS + seed;
  vec2 id = floor(g), q = fract(g) - 0.5;
  vec2 rn = hash22(id + seed * 3.1);
  float a = rn.x * 6.2831853;
  q += (rn.yx - 0.5) * 0.3;
  tone = rn.y;
  float s = length(q) - 0.42, t = length(q - vec2(cos(a), sin(a)) * 0.2) - 0.42;
  return smoothstep(0.0, 0.06, -s) * smoothstep(0.0, 0.06, t);
}
// Chipped patches expose the base coat.
float plasterChip(vec2 p) {
  float n = vnoise(p * 0.9 + 3.0) + 0.5 * vnoise(p * 2.6 + 7.0);
  return smoothstep(1.24, 1.27, n);
}
float plasterH(vec2 p) {
  float t1, t2;
  float c = max(trowel(p, 0.0, t1), trowel(p + vec2(0.55, 0.4), 5.0, t2));
  float h = 0.6 + (vnoise(p * 0.5) - 0.5) * 0.12 + 0.07 * c;
  return mix(h, 0.3 + (vnoise(p * 14.0) - 0.5) * 0.06, plasterChip(p));
}
void plasterMat(vec2 p, out vec3 alb, out float gloss) {
  float t1, t2;
  float c1 = trowel(p, 0.0, t1), c2 = trowel(p + vec2(0.55, 0.4), 5.0, t2);
  float chip = plasterChip(p);
  vec3 pl = mix(uC0, uC1, fbm(p * 0.35 + 2.0));
  pl = mix(pl, uC2, 0.35 * fbm(p * 1.1 + 8.0));
  // Each stroke leaves a slightly different tone.
  pl *= 0.92 + 0.16 * (c1 * (t1 - 0.5) + c2 * (t2 - 0.5)) + 0.04;
  // Hairline cracks follow contour lines of noise.
  float cr = smoothstep(0.012, 0.0, abs(fbm(TURN * p * 0.8 + 11.0) - 0.5)) * smoothstep(0.55, 0.75, vnoise(p * 0.3 + 4.0));
  pl = mix(pl, uC4, cr * 0.8);
  vec3 base = uC3 * (0.7 + 0.6 * vnoise(p * 18.0));
  alb = mix(pl, base, chip);
  // Burnished strokes shine; chips stay dull.
  float burn = max(c1 * t1, c2 * t2);
  gloss = mix(0.1 + 0.2 * burn, 0.02, chip);
}

/* Poster: torn paper sheets in two layers over bare wall. */
// Returns a signed distance to one torn sheet; negative is paper.
float sheetAt(vec2 p, float seed, vec2 off, out vec2 id, out vec2 q) {
  vec2 sz = vec2(2.4, 3.2);
  vec2 g = (p + off) / sz;
  id = floor(g) + seed * 17.0;
  q = (fract(g) - 0.5) * sz;
  vec2 r = hash22(id);
  vec2 hb = sz * (vec2(0.32, 0.33) + 0.14 * r);
  float sd = sdBox(q, hb, 0.0) + (vnoise(p * 3.0 + seed * 9.0) - 0.5) * 0.1 + (vnoise(p * 17.0) - 0.5) * 0.03;
  // Some cells hold no sheet.
  if (hash12(id + 4.0) > 0.85) sd += 2.0;
  return sd;
}
float posterH(vec2 p) {
  vec2 id, q;
  float a = sheetAt(p, 0.0, vec2(0.0), id, q);
  float b = sheetAt(p, 1.0, vec2(1.3, 1.7), id, q);
  float ca = 1.0 - smoothstep(-0.02, 0.02, a);
  float cb = 1.0 - smoothstep(-0.02, 0.02, b);
  float h = 0.25 + (vnoise(p * 3.0) - 0.5) * 0.1;
  // Sheet edges curl up a little.
  h = mix(h, 0.45 + 0.04 * vnoise(p * 8.0) + 0.05 * (1.0 - smoothstep(0.0, 0.2, -a)), ca);
  h = mix(h, 0.62 + 0.04 * vnoise(p * 8.0 + 5.0) + 0.05 * (1.0 - smoothstep(0.0, 0.2, -b)), cb);
  return h;
}
// Paper colour with abstract blocks and bars of ink.
vec3 posterPaper(vec2 id, vec2 q, vec2 p) {
  float pick = hash12(id + 1.0);
  vec3 base = pick < 0.33 ? uC1 : pick < 0.66 ? uC2 : uC3;
  vec3 ink = pick < 0.33 ? uC3 : pick < 0.66 ? uC1 : uC2;
  vec2 r = hash22(id + 7.0);
  float blk = 1.0 - smoothstep(0.0, 0.03, sdBox(q - (r - 0.5) * 1.6, vec2(0.45 + 0.5 * r.x, 0.4 + 0.5 * r.y), 0.0));
  float bar = 1.0 - smoothstep(0.0, 0.03, abs(q.y - (r.y - 0.5) * 2.6) - 0.08 - 0.1 * r.x);
  vec3 c = mix(base, ink, blk);
  c = mix(c, base * 0.45, bar * (1.0 - blk) * step(0.4, r.x));
  // Sun fade and damp stains.
  return c * (0.8 + 0.3 * fbm(p * 0.7 + 3.0));
}
void posterMat(vec2 p, out vec3 alb, out float gloss) {
  vec2 ia, qa, ib, qb;
  float a = sheetAt(p, 0.0, vec2(0.0), ia, qa);
  float b = sheetAt(p, 1.0, vec2(1.3, 1.7), ib, qb);
  float ca = 1.0 - smoothstep(-0.02, 0.02, a);
  float cb = 1.0 - smoothstep(-0.02, 0.02, b);
  vec3 wall = uC0 * (0.7 + 0.5 * fbm(p * 1.3)) * (0.9 + 0.2 * vnoise(p * 26.0));
  vec3 pa = posterPaper(ia, qa, p);
  vec3 pb = posterPaper(ib, qb, p);
  // Torn edges show pale paper fibre and wet paste.
  float ea = 1.0 - smoothstep(0.0, 0.06, -a);
  float eb = 1.0 - smoothstep(0.0, 0.06, -b);
  pa = mix(pa, uC4, ea * 0.7);
  pb = mix(pb, uC4, eb * 0.7);
  alb = mix(wall, pa, ca);
  alb = mix(alb, pb, cb);
  float g = mix(0.03, 0.1 + 0.25 * ea, ca);
  gloss = mix(g, 0.1 + 0.25 * eb, cb);
}

/* Velvet: wine fabric in broad vertical folds. */
float velvetFold(vec2 p) {
  return sin(p.x * 2.8 + 0.9 * sin(p.y * 0.3 + p.x * 0.5));
}
float velvetH(vec2 p) {
  return 0.5 + 0.22 * velvetFold(p) + 0.06 * sin(p.x * 6.5 + 2.0 * sin(p.y * 0.2));
}
void velvetMat(vec2 p, out vec3 alb, out float gloss) {
  float f = velvetFold(p);
  // Ridges catch light; valleys go deep.
  vec3 c = mix(uC3, uC0, 0.5 + 0.5 * f);
  c = mix(c, uC1, smoothstep(0.5, 1.0, f) * 0.5);
  // Fine pile runs along the fold.
  float pile = vnoise(vec2(p.x * 80.0, p.y * 6.0)) * 0.6 + vnoise(p * 45.0) * 0.4;
  c *= 0.85 + 0.3 * pile;
  // Pile sheen shows where the fold turns away.
  float slope = abs(cos(p.x * 2.8 + 0.9 * sin(p.y * 0.3 + p.x * 0.5)));
  c = mix(c, uC2, 0.18 * slope);
  alb = c;
  gloss = 0.08 + 0.17 * slope;
}

/* Pegboard: hardboard with a square grid of deep round holes. */
const float PEG = 0.5;
float pegHole(vec2 p) {
  vec2 q = (fract(p / PEG) - 0.5) * PEG;
  return length(q) - 0.09;
}
float pegboardH(vec2 p) {
  float d = pegHole(p);
  float h = 0.6 + (vnoise(p * 20.0) - 0.5) * 0.03;
  return mix(0.12, h, smoothstep(-0.01, 0.01, d));
}
void pegboardMat(vec2 p, out vec3 alb, out float gloss) {
  float d = pegHole(p);
  // Colour drifts slowly across the board.
  vec3 c = mix(uC0, uC1, fbm(p * 0.25 + 6.0));
  // Faint fibre grain.
  float fib = vnoise(vec2(p.x * 70.0, p.y * 55.0)) - 0.5;
  c *= 0.93 + 0.14 * fib + 0.05 * vnoise(p * 9.0);
  c = mix(c, uC4, 0.1 * smoothstep(0.55, 0.8, vnoise(p * 40.0)));
  // Hole rims darken, then the hole goes black.
  c = mix(c, uC2, 0.5 * (1.0 - smoothstep(0.0, 0.05, d)));
  float hole = 1.0 - smoothstep(-0.01, 0.01, d);
  alb = mix(c, uC3, hole);
  gloss = mix(0.15, 0.02, hole);
}

/* Cork: tan granules with pits of several sizes. */
float corkH(vec2 p) {
  float pit = smoothstep(0.68, 0.82, vnoise(p * 30.0 + 3.0));
  return 0.5 + (vnoise(p * 22.0) - 0.5) * 0.25 + (vnoise(p * 60.0) - 0.5) * 0.08 - 0.2 * pit;
}
void corkMat(vec2 p, out vec3 alb, out float gloss) {
  float pit = smoothstep(0.68, 0.82, vnoise(p * 30.0 + 3.0));
  float big = smoothstep(0.72, 0.9, vnoise(p * 9.0 + 11.0));
  float grain = vnoise(p * 70.0);
  vec3 c = mix(uC0, uC1, vnoise(p * 22.0));
  c = mix(c, uC4, 0.35 * smoothstep(0.6, 0.85, grain));
  c *= 0.9 + 0.2 * fbm(p * 1.5);
  c = mix(c, uC2, pit * 0.7);
  c = mix(c, uC3, big * 0.6);
  // A few pin holes sit in a coarse grid.
  vec2 cell = floor(p / 3.0);
  vec2 pq = fract(p / 3.0) * 3.0 - 1.5 - (hash22(cell + 2.0) - 0.5) * 1.5;
  float pin = step(0.7, hash12(cell)) * (1.0 - smoothstep(0.02, 0.04, length(pq)));
  alb = mix(c, uC3 * 0.5, pin);
  gloss = 0.05;
}

float height(vec2 p) {
  float hole, t, s;
  vec2 id;
  float face;
  if (uKind == 12) return posterH(p);
  if (uKind == 13) return velvetH(p);
  if (uKind == 14) return pegboardH(p);
  if (uKind == 15) return corkH(p);
  if (uKind == 9) return glassH(p, id, face);
  if (uKind == 10) return marbleH(p);
  if (uKind == 11) return plasterH(p);
  if (uKind == 7) return woodH(p, t, s);
  if (uKind == 8) return cinderH(p, id, face);
  if (uKind == 1) return steelH(p);
  if (uKind == 2) return concH(p, hole);
  if (uKind == 3) return tileH(p, id, face);
  if (uKind == 4) return seqH(p);
  if (uKind == 5) return foamH(p, t, s);
  return brickH(p, id, face);
}
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRow + vec2(0.37, 0.21);
  float e = 1.0 / uRow;
  float h = height(p), hx = height(p + vec2(e, 0.0)), hy = height(p + vec2(0.0, e));
  vec3 n = normalize(vec3(-(hx - h) / e * uDepth, -(hy - h) / e * uDepth, 1.0));
  // The night light skims the relief; raised edges shade the hollows.
  vec2 ld = normalize(uLamb.xy);
  float tanE = uLamb.z / length(uLamb.xy), occ = 0.0;
  for (int i = 1; i <= 4; i++) {
    float t = float(i * i) * 0.012;
    occ = max(occ, (height(p + ld * t) - h) * uDepth - t * tanE);
  }
  float vis = 1.0 - smoothstep(0.0, 0.03, occ) * 0.75;
  vec3 alb;
  float gloss, hole;
  if (uKind == 1) steelMat(p, h, alb, gloss);
  else if (uKind == 2) { concH(p, hole); concMat(p, h, hole, alb, gloss); }
  else if (uKind == 3) tileMat(p, alb, gloss);
  else if (uKind == 4) seqMat(p, alb, gloss);
  else if (uKind == 5) foamMat(p, alb, gloss);
  else if (uKind == 6) wetMat(p, alb, gloss);
  else if (uKind == 7) woodMat(p, alb, gloss);
  else if (uKind == 8) cinderMat(p, alb, gloss);
  else if (uKind == 9) glassMat(p, alb, gloss);
  else if (uKind == 10) marbleMat(p, alb, gloss);
  else if (uKind == 11) plasterMat(p, alb, gloss);
  else if (uKind == 12) posterMat(p, alb, gloss);
  else if (uKind == 13) velvetMat(p, alb, gloss);
  else if (uKind == 14) pegboardMat(p, alb, gloss);
  else if (uKind == 15) corkMat(p, alb, gloss);
  else brickMat(p, alb, gloss);
  float ao = mix(0.5, 1.0, smoothstep(0.05, 0.75, h));
  oA = vec4(alb, gloss);
  oB = vec4(n.xy * 0.5 + 0.5, clamp(h, 0.0, 1.0), vis * ao);
}`;
// Shared lighting: the wall under night light and neon, then the camera.
const LIGHT = `
uniform sampler2D uGA, uGB, uGlow, uHalo, uEm;
uniform vec2 uRes, uShOff;
uniform vec3 uAmb, uLamb, uKey;
uniform float uLift, uRefl, uMetal, uSheen, uWallK, uBloom, uHaloK, uExpo;
${NOISE}
// The shared chain sums its levels to six; the old pyramid summed to four.
// This scale keeps the wall light where it was.
vec3 glowAt(vec2 p) { return texture(uGlow, p).rgb * 0.68; }
vec3 wallAt(vec2 fc) {
  ivec2 top = ivec2(uRes) - 1, ip = clamp(ivec2(fc), ivec2(0), top);
  vec4 A = texelFetch(uGA, ip, 0), B = texelFetch(uGB, ip, 0);
  vec3 n = vec3(B.xy * 2.0 - 1.0, 0.0);
  n.z = sqrt(max(0.0, 1.0 - dot(n.xy, n.xy)));
  vec2 uv = (vec2(ip) + 0.5) / uRes;
  // Glossy parts of a metal wall are bare steel; rust stays matte.
  float metal = uMetal * smoothstep(0.25, 0.5, A.a), rough = 1.0 - A.a;
  // Glaze raises the sheen of a plain wall.
  vec3 dif = A.rgb * (1.0 - 0.9 * metal), F0 = mix(vec3(0.04 * uSheen), A.rgb, metal);
  // Night light falls from above; tubes and clips shade it.
  float sky = (0.55 + 0.6 * uv.y) * B.w * (1.0 - 0.7 * clamp(texture(uEm, uv + uShOff).a * 1.4, 0.0, 1.0));
  float ndl = max(dot(n, uLamb), 0.0);
  vec3 col = uAmb * dif * sky * (0.25 + 0.95 * ndl);
  vec3 H = normalize(uLamb + vec3(0.0, 0.0, 1.0));
  float sp = pow(max(dot(n, H), 0.0), mix(90.0, 6.0, rough)) * mix(0.9, 0.08, rough);
  col += F0 * sky * (uAmb * (0.4 + 1.5 * ndl) + uKey * sp);
  // Neon light: glow sampled a little way along the slope.
  // It shows how much a face turns toward the tubes.
  // Each channel reads its own glow, so two colours light opposite slopes.
  vec3 g = glowAt(uv);
  vec3 gb = glowAt(uv + n.xy * uLift / uRes);
  vec3 neon = clamp(g + (gb - g) * 2.2, g * 0.12, g * 3.0);
  col += neon * uWallK * dif * mix(0.7, 1.0, B.w);
  // Near tubes: the halo slope gives the light direction.
  vec2 hs = vec2(2.0 * uLift) / uRes;
  vec3 h0 = texture(uHalo, uv).rgb;
  float hl = dot(h0, vec3(0.3, 0.55, 0.15)) + 1e-3;
  float hx = dot(texture(uHalo, uv + vec2(hs.x, 0.0)).rgb - texture(uHalo, uv - vec2(hs.x, 0.0)).rgb, vec3(0.3, 0.55, 0.15));
  float hy = dot(texture(uHalo, uv + vec2(0.0, hs.y)).rgb - texture(uHalo, uv - vec2(0.0, hs.y)).rgb, vec3(0.3, 0.55, 0.15));
  vec2 rg = vec2(hx, hy) / hl;
  rg *= min(1.0, 2.0 / max(length(rg), 1e-4));
  vec3 L = normalize(vec3(rg * 0.6, 1.0));
  // Faces toward a tube brighten; faces away darken. Flat wall stays.
  float lam = clamp(dot(n, L) / L.z, 0.0, 2.5);
  col += h0 * (lam - 1.0) * 1.3 * uWallK * dif * B.w;
  // Glossy faces catch a tube highlight; rough faces spread it.
  vec3 Hn = normalize(L + vec3(0.0, 0.0, 1.0));
  float spn = pow(max(dot(n, Hn), 0.0), mix(140.0, 8.0, rough)) * mix(1.2, 0.06, rough);
  col += h0 * F0 * spn * 3.2 * uWallK * B.w;
  // Gloss and bare steel mirror the tubes, bent by the relief.
  vec2 ro = n.xy * uRefl / uRes;
  vec3 sharp = mix(texture(uHalo, uv + ro).rgb, texture(uEm, uv + ro).rgb, A.a);
  vec3 refl = mix(glowAt(uv + ro * 0.7), sharp, A.a * A.a);
  col += refl * uWallK * F0 * A.a * 1.4 * mix(0.75, 1.0, B.w);
  return col;
}
// Polished metal mirrors the neon around it.
vec3 metal(vec3 n, vec2 uv, float base) {
  vec3 R = reflect(vec3(0.0, 0.0, -1.0), n);
  vec3 env = glowAt(uv + R.xy * 0.03) * uWallK + texture(uHalo, uv + R.xy * 0.01).rgb * uWallK * 0.5;
  float sp = pow(max(dot(R, uLamb), 0.0), 40.0);
  return base * (env * 0.9 + uAmb * (0.3 + 0.7 * max(dot(n, uLamb), 0.0))) + uKey * sp * base * 1.5;
}
vec3 srgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
// Bloom, vignette, a soft shoulder, then display colour.
vec3 finish(vec3 c, vec2 fc) {
  vec2 uv = fc / uRes, v = uv - 0.5;
  c += glowAt(uv) * uBloom + texture(uHalo, uv).rgb * uHaloK;
  c *= 1.0 - 0.8 * dot(v, v);
  c = 1.0 - exp(-c * uExpo);
  return srgb(c) + (hash12(fc + 3.1) - 0.5) / 255.0;
}`;
const FINAL_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
${LIGHT}
out vec4 o;
void main() { o = vec4(finish(wallAt(gl_FragCoord.xy), gl_FragCoord.xy), 1.0); }`;
const TUBE_VS = `#version 300 es
layout(location = 0) in vec4 aA;
layout(location = 1) in vec4 aB;
layout(location = 2) in float aP;
uniform vec2 uView;
uniform vec2 uShake[${MAXT}];
out vec2 vSA;
out vec2 vT;
out float vP;
flat out int vId;
flat out float vLen;
void main() {
  vSA = aA.zw;
  vP = aP;
  vT = aB.xy;
  vId = int(aB.z + 0.5);
  vLen = aB.w;
  vec2 pos = aA.xy + uShake[vId];
  gl_Position = vec4(pos.x / uView.x * 2.0 - 1.0, 1.0 - pos.y / uView.y * 2.0, 0.0, 1.0);
}`;
// Mode 0 shades the tube; mode 1 writes only light and cover.
const TUBE_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
${LIGHT}
uniform vec4 uGas[${MAXT}];
uniform float uR, uRpx, uMode, uEmK, uHue;
uniform float uFx[${MAXT}];
// OKLCH in, linear sRGB out, scaled to its brightest channel.
vec3 hueLin(float L, float C, float h) {
  float a = C * cos(h), b = C * sin(h);
  vec3 q = vec3(L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b);
  q = q * q * q;
  vec3 c = max(vec3(0.0), vec3(4.0767416621 * q.x - 3.3077115913 * q.y + 0.2309699292 * q.z, -1.2684380046 * q.x + 2.6097574011 * q.y - 0.3413193965 * q.z, -0.0041960863 * q.x - 0.7034186147 * q.y + 1.707614701 * q.z));
  return c / max(max(c.r, c.g), max(c.b, 1e-4));
}
in vec2 vSA;
in vec2 vT;
in float vP;
flat in int vId;
flat in float vLen;
out vec4 o;
void main() {
  float s = vSA.x, a = vSA.y;
  float ck = clamp(vLen / (14.0 * uR), 0.45, 1.0);
  // Very short bars keep shorter electrodes, so their gas still shows.
  ck *= clamp(vLen / (9.0 * uR), 0.4, 1.0);
  float e0 = a / uR, e1 = (vLen - a) / uR, e = min(e0, e1);
  float outward = e0 < e1 ? -1.0 : 1.0;
  float cap0 = 0.35 * ck, cap1 = 2.7 * ck;
  bool sleeve = e > cap0 && e < cap1;
  vec2 q = vec2(max(-e, 0.0), s);
  float rr = length(q), rad = sleeve ? 1.2 : 1.0, aw = 1.0 / uRpx;
  float cov = 1.0 - smoothstep(rad - aw, rad + aw, rr);
  if (cov <= 0.002) discard;
  vec4 gas = uGas[vId];
  vec3 gc = gas.rgb;
  float fx = uFx[vId];
  // Rainbow gas runs every hue along the tube.
  if (fx > 0.5 && fx < 1.5) gc = hueLin(0.75, 0.2, a / (uR * 6.5) + uHue) * 0.9;
  // Candy gas twists pink and white stripes round the tube.
  else if (fx > 1.5) gc = mix(gas.rgb, vec3(0.62, 0.58, 0.55), smoothstep(-0.04, 0.04, abs(fract((a + s * uR * 1.8) / (uR * 7.0)) - 0.5) - 0.25));
  // Gas glows past a short dark space beyond each sleeve.
  float act = gas.w * smoothstep(cap1, cap1 + 1.6 * ck, e);
  // Blockout paint stops the light at a hard cut.
  float paint = sleeve ? 0.0 : clamp(vP + 0.5, 0.0, 1.0);
  act *= 1.0 - paint;
  const float inner = 0.84;
  float chord = sqrt(max(0.0, inner * inner - s * s)) / inner;
  // Bright gas clips to a hot core with a little white.
  vec3 em = gc * (0.5 + 1.2 * chord + 5.0 * pow(chord, 6.0)) + 0.6 * pow(chord, 18.0);
  em *= act * uEmK;
  if (uMode > 0.5) { o = vec4(em, cov); return; }
  // The cross-section gives a screen-space normal; y points up.
  vec2 t = normalize(vec2(vT.x, -vT.y)), pp = normalize(vec2(-vT.y, -vT.x));
  vec2 nl = vec2(q.x * outward, s) / rad;
  float nz = sqrt(max(0.0, 1.0 - dot(nl, nl)));
  vec3 N = normalize(vec3(t * nl.x + pp * nl.y, nz));
  vec2 fc = gl_FragCoord.xy, uv = fc / uRes;
  vec3 R = reflect(vec3(0.0, 0.0, -1.0), N);
  vec3 col;
  if (sleeve) {
    // Electrode sleeves are brushed steel with two rolled grooves.
    float gr = exp(-pow((e - cap0 - 0.55 * ck) * 7.0, 2.0)) + exp(-pow((e - cap1 + 0.45 * ck) * 7.0, 2.0));
    col = metal(N, uv, 0.42) * (1.0 - 0.6 * gr) * (0.45 + 0.55 * nz);
  } else {
    float F = 0.04 + 0.96 * pow(1.0 - nz, 5.0);
    // Dark glass flips and squeezes the scene behind it, lit tubes too.
    // Lit gas hides its own light, so only dark glass looks far.
    float clear = 1.0 - clamp(gas.w * 3.0, 0.0, 1.0);
    vec2 fl = -N.xy * uR * mix(0.85, 2.7, clear);
    vec2 fuv = (fc + fl) / uRes;
    // The glass also carries the near halo, as a light pipe does.
    vec3 bg = wallAt(fc + fl) + (texture(uEm, fuv).rgb * 0.8 + texture(uHalo, fuv).rgb * 0.7) * clear;
    vec3 tint = mix(vec3(1.0), gas.rgb / max(max(gas.r, gas.g), max(gas.b, 1e-3)), 0.12);
    // The glass wall, seen edge-on, darkens and tints the rim.
    float band = smoothstep(inner - 0.08, inner + 0.05, rr);
    // The rim bends in the light of tubes beside it.
    bg += texture(uEm, (fc + N.xy * uR * 1.7) / uRes).rgb * band * 0.9;
    col = bg * tint * (1.0 - F) * mix(0.96, 0.62, band);
    vec3 env = glowAt(uv + R.xy * 0.04) * uWallK * 0.5 + uKey * 0.06;
    float k1 = pow(max(dot(R, uLamb), 0.0), 140.0), k2 = pow(max(dot(R, normalize(uLamb * vec3(-1.0, -0.7, 1.0))), 0.0), 26.0);
    col += F * env * 1.3 + uKey * (k1 * 1.6 + k2 * 0.1);
    col += smoothstep(0.05, 0.0, abs(rr - inner)) * (env * 0.25 + uKey * 0.05);
    // An electrode wire shows through the clear tip.
    if (e < cap0 && e > -0.6 && abs(s) < 0.3) col = mix(col, metal(normalize(vec3(pp * s * 2.0, 0.8)), uv, 0.25), 0.75);
    // Black enamel keeps only the sheen of the glass.
    vec3 enamel = vec3(0.004) + uAmb * 0.04 * max(dot(N, uLamb), 0.0) + F * env * 0.7 + uKey * k1 * 0.9;
    col = mix(col, enamel, paint);
    col += em + gc * act * uEmK * 0.3 * band;
  }
  o = vec4(finish(col, fc), cov);
}`;
const CLIP_VS = `#version 300 es
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aC;
layout(location = 2) in float aId;
uniform vec2 uView;
uniform vec2 uShake[${MAXT}];
uniform float uR, uSize;
out vec2 vL;
flat out vec2 vT;
void main() {
  vec2 t = aC.zw, p = vec2(-t.y, t.x);
  vL = aCorner * uSize;
  vT = t;
  // Clips ride with their tube; the pen has no tube.
  vec2 pos = aC.xy + (t * vL.x + p * vL.y) * uR + (aId < -0.5 ? vec2(0.0) : uShake[int(aId + 0.5)]);
  gl_Position = vec4(pos.x / uView.x * 2.0 - 1.0, 1.0 - pos.y / uView.y * 2.0, 0.0, 1.0);
}`;
// Modes: standoff base, strap, shadow cover, pen ring.
const CLIP_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
${LIGHT}
uniform float uRpx, uMode;
uniform vec4 uPen;
in vec2 vL;
flat in vec2 vT;
out vec4 o;
void main() {
  vec2 l = vL, fc = gl_FragCoord.xy, uv = fc / uRes;
  float aw = 1.0 / uRpx;
  vec2 t = normalize(vec2(vT.x, -vT.y)), pp = normalize(vec2(-vT.y, -vT.x));
  if (uMode > 2.5) {
    // The pen is a flat stencil cross; a gap cuts its centre.
    vec2 m = abs(l);
    float hw = 1.5 * aw, arm = 1.0 - smoothstep(3.0 - aw, 3.0 + aw, max(m.x, m.y));
    float bar = max(1.0 - smoothstep(hw - aw, hw + aw, m.y), 1.0 - smoothstep(hw - aw, hw + aw, m.x));
    float cross = bar * arm * smoothstep(1.0 - aw, 1.0 + aw, max(m.x, m.y)) * uPen.w;
    if (cross <= 0.002) discard;
    o = vec4(srgb(uPen.rgb / max(max(uPen.r, uPen.g), max(uPen.b, 1e-3))), cross);
    return;
  }
  float d = length(l), rb = 1.5;
  float cov = 1.0 - smoothstep(rb - aw, rb + aw, d);
  if (uMode > 1.5) { o = vec4(0.0, 0.0, 0.0, cov * 0.8); return; }
  if (uMode < 0.5) {
    if (cov <= 0.002) discard;
    // A shallow dome with a rolled rim.
    float rim = smoothstep(0.72, 0.96, d / rb);
    vec2 nl = l / rb * mix(0.3, 1.5, rim);
    vec3 n = normalize(vec3(t * nl.x + pp * nl.y, 1.0));
    o = vec4(finish(metal(n, uv, 0.3) * (1.0 - 0.35 * rim), fc), cov);
    return;
  }
  // The strap wraps over the tube, then drops to the base.
  float hw = 0.22, ay = abs(l.y);
  float c2 = (1.0 - smoothstep(hw - aw, hw + aw, abs(l.x))) * (1.0 - smoothstep(1.42 - aw, 1.42 + aw, ay));
  if (c2 <= 0.002) discard;
  float y = l.y / 1.07;
  vec3 nl = ay < 1.07 ? vec3(0.0, y, sqrt(max(0.0, 1.0 - y * y))) : vec3(0.0, sign(l.y) * 0.85, 0.5);
  nl.x = l.x / hw * 0.45;
  vec3 n = normalize(vec3(t * nl.x + pp * nl.y, nl.z));
  o = vec4(finish(metal(n, uv, 0.62), fc), c2);
}`;
const LIGHT_U = ['uGA', 'uGB', 'uGlow', 'uHalo', 'uEm', 'uRes', 'uShOff', 'uAmb', 'uLamb', 'uKey', 'uLift', 'uRefl', 'uMetal', 'uSheen', 'uWallK', 'uBloom', 'uHaloK', 'uExpo'];
const LOOK: Record<string, number> = { uWallK: 1.0, uBloom: 0.05, uHaloK: 0.2, uExpo: 1.0, emit: 1.6 };
// The glow is the shared bloomChain; level 0 is the near halo.
let bloom = null as ReturnType<typeof bloomChain> | null;

let gl = null as unknown as WebGL2RenderingContext, P = null as unknown as Programs, emptyVao = null as WebGLVertexArrayObject | null, quadBuf = null as WebGLBuffer | null, ready = false;
let tubeVao = null as WebGLVertexArrayObject | null, tubeBuf = null as WebGLBuffer | null, tubeCap = 0, draftVao = null as WebGLVertexArrayObject | null, draftBuf = null as WebGLBuffer | null, draftCap = 0;
let clipVao = null as WebGLVertexArrayObject | null, clipBuf = null as WebGLBuffer | null, clipCap = 0, draftClipVao = null as WebGLVertexArrayObject | null, draftClipBuf = null as WebGLBuffer | null, draftClipCap = 0;
let penVao = null as WebGLVertexArrayObject | null, penBuf = null as WebGLBuffer | null, nClips = 0, nDraftClips = 0;
let gbuf = null as unknown as Target, E = null as unknown as Target;
const gasU = new Float32Array(MAXT * 4), fxU = new Float32Array(MAXT), shakeU = new Float32Array(MAXT * 2);

function compile(vs: string, fs: string): Program {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type) as WebGLShader;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram(), v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  return { p, v, f, u: {} };
}
function uni(prog: Program, names: string[]) {
  for (const n of names) prog.u[n] = gl.getUniformLocation(prog.p, n);
}
function texParams(min: number) {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, min);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
function target(w: number, h: number, fmt: number, filter: number, extra?: boolean): Target {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
  texParams(filter);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  let tex2 = null;
  if (extra) {
    tex2 = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex2);
    gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
    texParams(filter);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tex2, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, tex2, fb, w, h };
}
function freeTarget(t: Target | null) {
  if (!t) return;
  gl.deleteTexture(t.tex);
  if (t.tex2) gl.deleteTexture(t.tex2);
  gl.deleteFramebuffer(t.fb);
}
async function initGL() {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext;
  if (!gl) throw new Error('WebGL 2 unavailable');
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('Float targets unavailable');
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const progs = {
    wall: compile(TRI, WALLGEN_FS), final: compile(TRI, FINAL_FS), tube: compile(TUBE_VS, TUBE_FS),
    clip: compile(CLIP_VS, CLIP_FS),
  };
  // Polling lets the driver link off the main thread.
  const all = Object.values(progs);
  if (par) while (!gl.isContextLost() && !all.every(q => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR))) await nextFrame();
  for (const q of all) {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(q.f) || gl.getShaderInfoLog(q.v) || gl.getProgramInfoLog(q.p) || 'link failed');
  }
  P = progs;
  uni(P.wall, ['uRes', 'uRow', 'uDepth', 'uKind', 'uLamb', 'uC0', 'uC1', 'uC2', 'uC3', 'uC4']);
  uni(P.final, LIGHT_U);
  uni(P.tube, [...LIGHT_U, 'uView', 'uShake', 'uGas', 'uFx', 'uHue', 'uR', 'uRpx', 'uMode', 'uEmK']);
  uni(P.clip, [...LIGHT_U, 'uView', 'uShake', 'uR', 'uSize', 'uRpx', 'uMode', 'uPen']);
  gl.useProgram(P.wall.p);
  gl.uniform3fv(P.wall.u.uLamb, LAMB);
  for (const q of [P.final, P.tube, P.clip]) {
    gl.useProgram(q.p);
    ['uGA', 'uGB', 'uGlow', 'uHalo'].forEach((n, i) => gl.uniform1i(q.u[n], i));
    // The sharp emission sits on unit 6.
    gl.uniform1i(q.u.uEm, 6);
    gl.uniform3fv(q.u.uAmb, AMB);
    gl.uniform3fv(q.u.uLamb, LAMB);
    gl.uniform3fv(q.u.uKey, KEY);
    for (const k of ['uWallK', 'uBloom', 'uHaloK', 'uExpo']) gl.uniform1f(q.u[k], LOOK[k]);
  }
  gl.useProgram(P.tube.p);
  gl.uniform1f(P.tube.u.uEmK, LOOK.emit * glowK);
  // A new context needs a new chain.
  bloom = bloomChain(gl, { max: 6 });

  emptyVao = gl.createVertexArray();
  quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const strip = (buf: WebGLBuffer) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, FPV * 4, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, FPV * 4, 16);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, FPV * 4, 32);
    return vao;
  };
  const inst = (buf: WebGLBuffer) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
    gl.vertexAttribDivisor(2, 1);
    return vao;
  };
  tubeBuf = gl.createBuffer();
  draftBuf = gl.createBuffer();
  clipBuf = gl.createBuffer();
  draftClipBuf = gl.createBuffer();
  penBuf = gl.createBuffer();
  tubeVao = strip(tubeBuf);
  draftVao = strip(draftBuf);
  clipVao = inst(clipBuf);
  draftClipVao = inst(draftClipBuf);
  penVao = inst(penBuf);
  gl.bindVertexArray(null);
  tubeCap = draftCap = clipCap = draftClipCap = 0;
  staticDirty = true;
  draftDirty = !!draft;
}
// Grows a buffer when needed, then writes the data.
function upload(buf: WebGLBuffer | null, data: Float32Array, cap: number) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  if (data.byteLength > cap) {
    cap = Math.max(data.byteLength * 1.5, 4096) | 0;
    gl.bufferData(gl.ARRAY_BUFFER, cap, gl.DYNAMIC_DRAW);
  }
  if (data.byteLength) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
  return cap;
}
function rebuildStatic() {
  staticDirty = false;
  blockout();
  let nv = 0, nc = 0;
  for (const t of tubes) { nv += t.v.length; nc += t.c.length; }
  const vv = new Float32Array(nv), cc = new Float32Array(nc);
  let o = 0, k = 0;
  for (const t of tubes) {
    t.first = o / FPV;
    t.count = t.v.length / FPV;
    vv.set(t.v, o);
    cc.set(t.c, k);
    o += t.v.length;
    k += t.c.length;
  }
  tubeCap = upload(tubeBuf, vv, tubeCap);
  clipCap = upload(clipBuf, cc, clipCap);
  nClips = nc / 5;
}
function rebuildDraft() {
  draftDirty = false;
  if (!draft || draft.ctrl.length < 2) { nDraftClips = 0; if (draft) draft.count = 0; return; }
  Object.assign(draft, shape(draft.ctrl, tubes.length));
  draft.count = draft.v.length / FPV;
  draftCap = upload(draftBuf, draft.v, draftCap);
  draftClipCap = upload(draftClipBuf, draft.c, draftClipCap);
  nDraftClips = draft.c.length / 5;
}
// A fresh canvas gets a fresh wall and fresh glow targets.
function allocTargets() {
  [gbuf, E].forEach(freeTarget);
  const cw = canvas.width, ch = canvas.height;
  // Half floats keep smooth normals free of banding.
  gbuf = target(cw, ch, gl.RGBA16F, gl.NEAREST, true);
  E = target(Math.ceil(cw / 2), Math.ceil(ch / 2), gl.RGBA16F, gl.LINEAR);
  bakeWall();
  // Units 2 and 3 take the glow each frame.
  [gbuf.tex, gbuf.tex2].forEach((tx, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx); });
  gl.activeTexture(gl.TEXTURE0);
  for (const q of [P.final, P.tube, P.clip]) {
    gl.useProgram(q.p);
    gl.uniform2f(q.u.uRes, cw, ch);
  }
  for (const q of [P.tube, P.clip]) {
    gl.useProgram(q.p);
    gl.uniform2f(q.u.uView, cw, ch);
  }
  radiusU();
}
// The tube radius sets the shadow, lift and reflection reach.
function radiusU() {
  const rp = R * pr;
  for (const q of [P.final, P.tube, P.clip]) {
    gl.useProgram(q.p);
    gl.uniform2f(q.u.uShOff, (LD[0] * 2.9 * rp) / canvas.width, (LD[1] * 2.9 * rp) / canvas.height);
    gl.uniform1f(q.u.uLift, 3 * rp);
    gl.uniform1f(q.u.uRefl, 6 * rp);
  }
  for (const q of [P.tube, P.clip]) {
    gl.useProgram(q.p);
    gl.uniform1f(q.u.uR, rp);
  }
}

// The wall bakes once per size and once per kind.
function bakeWall() {
  const cw = canvas.width, ch = canvas.height, w = WALLS[wallNow];
  gl.bindFramebuffer(gl.FRAMEBUFFER, gbuf.fb);
  gl.viewport(0, 0, cw, ch);
  gl.disable(gl.BLEND);
  gl.useProgram(P.wall.p);
  gl.uniform2f(P.wall.u.uRes, cw, ch);
  gl.uniform1f(P.wall.u.uRow, ROW * pr);
  gl.uniform1i(P.wall.u.uKind, w.kind);
  gl.uniform1f(P.wall.u.uDepth, w.depth);
  w.c.forEach((c, i) => gl.uniform3fv(P.wall.u[`uC${i}`], c));
  gl.bindVertexArray(emptyVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  for (const q of [P.final, P.tube, P.clip]) {
    gl.useProgram(q.p);
    gl.uniform1f(q.u.uMetal, w.metal);
    gl.uniform1f(q.u.uSheen, w.sheen || 1);
  }
}

/* ---------- drawing ---------- */
function drawTubes(mode: number, rpx: number) {
  gl.useProgram(P.tube.p);
  gl.uniform1f(P.tube.u.uMode, mode);
  gl.uniform1f(P.tube.u.uRpx, rpx);
  gl.uniform4fv(P.tube.u.uGas, gasU);
  gl.uniform1fv(P.tube.u.uFx, fxU);
  gl.uniform1f(P.tube.u.uHue, hueShift);
  gl.uniform2fv(P.tube.u.uShake, shakeU);
  gl.bindVertexArray(tubeVao);
  for (const t of tubes) gl.drawArrays(gl.TRIANGLE_STRIP, t.first, t.count);
  if (draft && draft.count) {
    gl.bindVertexArray(draftVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, draft.count);
  }
}
function drawClips(mode: number, rpx: number, size: number) {
  gl.useProgram(P.clip.p);
  gl.uniform1f(P.clip.u.uMode, mode);
  gl.uniform1f(P.clip.u.uRpx, rpx);
  gl.uniform1f(P.clip.u.uSize, size);
  gl.uniform2fv(P.clip.u.uShake, shakeU);
  if (nClips) { gl.bindVertexArray(clipVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nClips); }
  if (draft && nDraftClips) { gl.bindVertexArray(draftClipVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nDraftClips); }
}
function render() {
  const cw = canvas.width, ch = canvas.height, rp = R * pr;
  const now = performance.now() / 1000;
  for (let i = 0; i < tubes.length; i++) {
    const t = tubes[i], g = GAS[t.gas], dur = WARM[t.gas];
    // Argon climbs from cold violet to its full colour.
    const w = reduce || !dur ? 1 : clamp((now - t.struck) / dur), e = w * w * (3 - 2 * w);
    for (let c = 0; c < 3; c++) gasU[i * 4 + c] = lerp(COLD[c], g[c], e) * (0.4 + 0.6 * e);
    gasU[i * 4 + 3] = t.show;
    fxU[i] = FX[t.gas];
  }
  if (draft) { gasU.set([...GAS[draft.gas], 0], tubes.length * 4); fxU[tubes.length] = FX[draft.gas]; }
  // A show changes the room light; the programs hear of it once.
  if (lightDirty) {
    lightDirty = false;
    for (const q of [P.final, P.tube, P.clip]) {
      gl.useProgram(q.p);
      gl.uniform3fv(q.u.uAmb, light.amb);
      gl.uniform3fv(q.u.uKey, light.key);
    }
  }

  // Light and cover go to a half-size target.
  // Unit 6 lets go of it first.
  // So no pass samples its own target.
  gl.activeTexture(gl.TEXTURE6);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, E.fb);
  gl.viewport(0, 0, E.w, E.h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendEquation(gl.FUNC_ADD);
  gl.blendFunc(gl.ONE, gl.ONE);
  drawTubes(1, rp / 2);
  drawClips(2, rp / 2, 1.6);
  gl.disable(gl.BLEND);

  // The shared bloom chain blurs the light.
  // It binds units 0 and 1, so the wall goes back on them.
  const glow = (bloom as ReturnType<typeof bloomChain>).render(E.tex, E.w, E.h, GLOWSET);
  [gbuf.tex, gbuf.tex2, glow, (bloom as ReturnType<typeof bloomChain>).mip(0).tex].forEach((tx, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx); });
  gl.bindVertexArray(emptyVao);
  gl.activeTexture(gl.TEXTURE6);
  gl.bindTexture(gl.TEXTURE_2D, E.tex);
  gl.activeTexture(gl.TEXTURE0);

  // The wall, then clips, glass and straps over it.
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, cw, ch);
  gl.useProgram(P.final.p);
  gl.bindVertexArray(emptyVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  drawClips(0, rp, 1.6);
  drawTubes(0, rp);
  drawClips(1, rp, 1.6);
  if (pen.a > 0.01) {
    gl.bindBuffer(gl.ARRAY_BUFFER, penBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([pen.x * pr, pen.y * pr, 1, 0, -1]), gl.DYNAMIC_DRAW);
    gl.useProgram(P.clip.p);
    const g = GAS[gasPick()];
    gl.uniform4f(P.clip.u.uPen, g[0], g[1], g[2], pen.a);
    gl.uniform1f(P.clip.u.uMode, 3);
    gl.uniform1f(P.clip.u.uRpx, rp);
    gl.uniform1f(P.clip.u.uSize, 3.2);
    gl.bindVertexArray(penVao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
  }
  gl.disable(gl.BLEND);
}

/* ---------- one loop: alive while tubes glow, at rest when dark ---------- */
// Simplex noise gives fresh gas an organic shimmer.
const shimmer = createNoise2D();
let raf = 0, last = 0, visible = false, onScreen = false, lowDpr = false, slow = 0, frames = 0, drawn = 0;
const pen = { x: 0, y: 0, a: 0, seen: -1e9, keys: new Set<string>(), shift: false };
function update(now: number, dt: number) {
  let busy = !!draft;
  for (const t of tubes) {
    if (t.seq) {
      while (t.si < t.seq.length && t.seq[t.si][0] <= now) {
        const [, v, s] = t.seq[t.si++];
        t.goal = v;
        if (s) sfx(t, s, v);
        // The full strike starts the shimmer and the argon warm-up.
        if (s === 2) t.struck = now;
      }
      if (t.si >= t.seq.length) { t.seq = null; t.goal = t.on ? 1 : 0; }
      busy = true;
    }
    // Gas lights fast and fades with a short afterglow.
    const tau = t.goal > t.lvl ? 0.01 : t.on || t.seq ? 0.018 : 0.05;
    t.lvl = t.goal + (t.lvl - t.goal) * Math.exp(-dt / tau);
    if (Math.abs(t.lvl - t.goal) < 2e-3) t.lvl = t.goal;
    else busy = true;
    let sh = 1;
    // Fresh gas shimmers for a moment, then holds still.
    const k = reduce || t.lvl <= 0 ? 0 : 1 - (now - t.struck) / 1.6;
    if (k > 0) {
      sh = 1 + k * (0.04 * shimmer(t.f1 * now, t.ph) + 0.014 * shimmer(23.7 * now, t.ph + 7));
      busy = true;
    }
    // Argon keeps the loop awake until it is warm.
    if (t.on && !reduce && now - t.struck < WARM[t.gas]) busy = true;
    t.show = t.lvl * sh;
  }
  // Shaken tubes swing in device pixels; the array stays zero elsewhere.
  shakeU.fill(0);
  tubes.forEach((t, i) => {
    const sk = t.shake;
    if (!sk) return;
    const age = now - sk.t0;
    if (age > 0.45) { t.shake = null; return; }
    const v = sk.amp * pr * Math.exp(-age / 0.09) * Math.sin(TAU * 16 * age);
    shakeU[i * 2] = sk.dx * v;
    shakeU[i * 2 + 1] = sk.dy * v;
    busy = true;
  });
  if (chase) { chaseStep(now); busy = true; }
  if (lights(now, dt)) busy = true;
  // Held arrows steer the keyboard pen.
  if (pen.keys.size) {
    let dx = 0, dy = 0;
    if (pen.keys.has('ArrowLeft')) dx--;
    if (pen.keys.has('ArrowRight')) dx++;
    if (pen.keys.has('ArrowUp')) dy--;
    if (pen.keys.has('ArrowDown')) dy++;
    const l = Math.hypot(dx, dy) || 1, v = 0.32 * S * dt;
    pen.x = clamp(pen.x + (dx / l) * v, 2 * R, W - 2 * R);
    pen.y = clamp(pen.y + (dy / l) * v, 2 * R, H - 2 * R);
    pen.seen = now;
    if (!pen.shift) {
      if (!draft) beginDraft(pen.x, pen.y, 'kb');
      if ((draft as unknown as Draft).pid === 'kb') addPoint(pen.x, pen.y);
    }
    busy = true;
  }
  const want = now - pen.seen < 2.5 ? 1 : 0;
  pen.a += (want - pen.a) * (1 - Math.exp(-dt / (want ? 0.05 : 0.4)));
  if (Math.abs(pen.a - want) > 0.005) busy = true;
  else pen.a = want;
  if (pen.a > 0) busy = busy || want === 1;
  if (mothStep(now, dt)) busy = true;
  return busy;
}
function frame(ms: number) {
  raf = 0;
  if (!visible) return;
  const now = ms / 1000, raw = Math.max(0, (ms - last) / 1000), dt = Math.min(raw, 1 / 20);
  last = ms;
  // Sustained slow frames drop the pixel ratio to 1.
  if (!lowDpr && ++frames > 30) {
    slow = raw > 0.024 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40) { lowDpr = true; fit(); }
  }
  const busy = update(now, dt);
  if (staticDirty) rebuildStatic();
  if (draftDirty) rebuildDraft();
  render();
  drawMoth();
  humSync();
  if (++drawn === 2) { canvas.classList.add('on'); stage('first-frame'); }
  // Input during the frame may have queued the next one already.
  if ((busy || drawn < 3) && !raf) raf = requestAnimationFrame(frame);
  else if (!raf) rest();
}
function wake() {
  if (!visible || raf) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
// Now and then a lit tube dips for a blink.
// A timer wakes the loop, so a still sign costs no frames.
let dipT = 0;
function dipLater() {
  clearTimeout(dipT);
  if (!visible || reduce) return;
  dipT = setTimeout(() => {
    const now = performance.now() / 1000;
    const pool = chase ? [] : tubes.filter(t => t.on && !t.seq && t.lvl === 1);
    if (pool.length) {
      const t = pool[(Math.random() * pool.length) | 0];
      t.seq = [[now, 0.84, 0], [now + rand(0.03, 0.07), 1, 0]];
      t.si = 0;
      wake();
    }
    dipLater();
  }, rand(3, 9) * 1000);
}
/* ---------- eggs: a failing tube and a moth ---------- */
// Now and then one lit tube starts to fail; a tap fixes it.
let bad = null as Tube | null, faultT = 0, burstT = 0;
function faultNow() {
  if (bad || chase || show || reduce) return;
  const pool = tubes.filter(t => t.on && !t.seq && t.lvl === 1);
  if (!pool.length) return;
  bad = pool[(Math.random() * pool.length) | 0];
  stutter();
}
function faultLater() {
  clearTimeout(faultT);
  if (!visible || reduce) return;
  faultT = setTimeout(() => { faultNow(); faultLater(); }, rand(60, 150) * 1000);
}
// A failing tube stutters in bursts of one to three dips.
// Dips stay a third of a second apart, under three a second.
function stutter() {
  clearTimeout(burstT);
  if (!bad || !tubes.includes(bad) || !bad.on || reduce) { bad = null; return; }
  if (visible && !bad.seq && !chase) {
    const now = performance.now() / 1000, seq: Step[] = [];
    let at = now;
    for (let k = 0, n = 1 + ((Math.random() * 3) | 0); k < n; k++) {
      seq.push([at, rand(0.05, 0.4), k ? 0 : 1]);
      at += rand(0.04, 0.1);
      seq.push([at, rand(0.7, 1), 0]);
      at += rand(0.34, 0.5);
    }
    // Some bursts drop out for a moment, then strike again.
    if (Math.random() < 0.3) seq.push([at, 0, 0], [at + rand(0.4, 1.1), 1, 1]);
    else seq.push([at, 1, 0]);
    bad.seq = seq;
    bad.si = 0;
    wake();
  }
  burstT = setTimeout(stutter, rand(1.5, 4.5) * 1000);
}
// The fix is one clean strike.
function fixTube(t: Tube) {
  bad = null;
  clearTimeout(burstT);
  const now = performance.now() / 1000;
  t.seq = [[now, 0, 0], [now + 0.12, 1, 2]];
  t.si = 0;
  wake();
}

// Now and then a moth finds the brightest tube and circles it.
// It draws on a 2D layer, so it costs frames only while it flies.
const mothCv = panel.querySelector<HTMLCanvasElement>('canvas.moth')!, mctx = mothCv.getContext('2d') as CanvasRenderingContext2D;
let moth = null as Moth | null, mothT = 0, mothDrawn = false;
function mothLater() {
  clearTimeout(mothT);
  if (!visible || reduce) return;
  mothT = setTimeout(() => { if (!moth) mothIn(); mothLater(); }, rand(90, 240) * 1000);
}
// Brightness is gas luminance, weighted by tube length.
function brightest() {
  let best = null, bv = 0;
  for (const t of tubes) {
    if (!t.on || t.lvl < 0.9 || !t.hit) continue;
    const g = GAS[t.gas], v = (0.3 * g[0] + 0.55 * g[1] + 0.15 * g[2]) * Math.sqrt(t.hit.length);
    if (v > bv) { bv = v; best = t; }
  }
  return best;
}
function mothIn() {
  const t = brightest();
  if (!t || chase || reduce) return;
  const left = Math.random() < 0.5, now = performance.now() / 1000;
  moth = {
    t, fi: rand(0, t.hit.length / 2 - 1), x: left ? -24 : W + 24, y: rand(0.1, 0.5) * H, vx: 0, vy: 0, h: 0,
    a: rand(0, TAU), born: now, life: rand(18, 30), leave: false, out: null, ph: rand(0, 100), tick: 0,
  };
  wake();
}
const hitAt = (t: Tube, f: number) => { const i = 2 * clamp(Math.round(f), 0, t.hit.length / 2 - 1); return [t.hit[i], t.hit[i + 1]]; };
function mothStep(now: number, dt: number) {
  const m = moth;
  if (!m) return mothDrawn;
  if (!tubes.includes(m.t) || !m.t.on || chase || now - m.born > m.life) m.leave = true;
  let gx, gy;
  if (m.leave) {
    if (!m.out) { const a = rand(0, TAU); m.out = [W / 2 + Math.cos(a) * W, H / 2 + Math.sin(a) * H]; }
    [gx, gy] = m.out;
  } else {
    // The orbit centre drifts slowly along the tube.
    m.fi = clamp(m.fi + dt * 10 * shimmer(now * 0.2, m.ph), 0, m.t.hit.length / 2 - 1);
    const [cx, cy] = hitAt(m.t, m.fi);
    m.a += dt * (2.6 + 1.6 * shimmer(now * 0.7, m.ph + 3));
    // The orbit tightens now and then, so the moth bumps the glass.
    const r = S * (0.015 + 0.05 * Math.max(0, shimmer(now * 0.45, m.ph + 9) * 0.5 + 0.5));
    gx = cx + Math.cos(m.a) * r;
    gy = cy + Math.sin(m.a) * r * 0.75;
    if (Math.hypot(m.x - cx, m.y - cy) < 2.4 * R && now > m.tick) { click(m.t.pan, 0.12); m.tick = now + 0.7; }
  }
  // Erratic flight: a spring toward the goal, plus noise.
  const j = S * 1.6;
  m.vx += ((gx - m.x) * 14 - m.vx * 5 + shimmer(now * 4, m.ph + 20) * j) * dt;
  m.vy += ((gy - m.y) * 14 - m.vy * 5 + shimmer(now * 4, m.ph + 40) * j) * dt;
  const sp = Math.hypot(m.vx, m.vy), top = S * 0.9;
  if (sp > top) { m.vx *= top / sp; m.vy *= top / sp; }
  m.x += m.vx * dt;
  m.y += m.vy * dt;
  // The head turns smoothly toward the flight.
  if (sp > 4) {
    let d = Math.atan2(m.vy, m.vx) + Math.PI / 2 - m.h;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    m.h += d * Math.min(1, dt * 9);
  }
  m.flap = Math.abs(Math.sin(now * TAU * 13 + m.ph));
  if (m.leave && (m.x < -60 || m.x > W + 60 || m.y < -60 || m.y > H + 60)) moth = null;
  return true;
}
function drawMoth() {
  if (!moth && !mothDrawn) return;
  if (mothCv.width !== canvas.width || mothCv.height !== canvas.height) {
    mothCv.width = canvas.width;
    mothCv.height = canvas.height;
  }
  mctx.setTransform(1, 0, 0, 1, 0, 0);
  mctx.clearRect(0, 0, mothCv.width, mothCv.height);
  mothDrawn = !!moth;
  if (!moth) return;
  const m = moth, k = canvas.width / W, s = Math.max(7, S * 0.019);
  mctx.setTransform(k, 0, 0, k, 0, 0);
  const [cx, cy] = hitAt(m.t, m.fi);
  const lx = m.x - cx, ly = m.y - cy, ld = Math.hypot(lx, ly) || 1, ux = lx / ld, uy = ly / ld;
  const g = GAS[m.t.gas], gm = Math.max(...g, 1e-3);
  const rgb = g.map(v => Math.round(255 * Math.pow(Math.min(1, v / gm), 1 / 2.2))).join(',');
  const near = clamp((S * 0.12) / ld, 0, 1);
  // The shadow falls on the wall, away from the tube.
  const sx = m.x + ux * ld * 0.3, sy = m.y + uy * ld * 0.3, sr = s * (2.2 + ld / (S * 0.05));
  const sg = mctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
  sg.addColorStop(0, `rgba(0,0,0,${0.5 * near})`);
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  mctx.fillStyle = sg;
  mctx.fillRect(sx - sr, sy - sr, 2 * sr, 2 * sr);
  // The side toward the tube takes its colour; the far side stays dark.
  const lg = mctx.createLinearGradient(m.x - ux * s * 2, m.y - uy * s * 2, m.x + ux * s * 2, m.y + uy * s * 2);
  lg.addColorStop(0, `rgba(${rgb},${0.35 + 0.5 * near})`);
  lg.addColorStop(0.5, 'rgb(46,38,32)');
  lg.addColorStop(1, 'rgb(14,11,10)');
  mctx.fillStyle = lg;
  const c = Math.cos(m.h), sn = Math.sin(m.h);
  const at = (x: number, y: number) => [m.x + x * c - y * sn, m.y + x * sn + y * c];
  const wing = (x: number, y: number, rx: number, ry: number, rot: number) => { const [px, py] = at(x, y); mctx.beginPath(); mctx.ellipse(px, py, Math.max(0.5, rx), ry, m.h + rot, 0, TAU); mctx.fill(); };
  // Wings fold up as they beat, so their span shrinks.
  const f = 0.3 + 0.7 * (m.flap ?? 1);
  for (const sd of [-1, 1]) {
    wing(sd * 0.95 * s * f, -0.1 * s, 1.0 * s * f, 0.5 * s, sd * -0.35);
    wing(sd * 0.62 * s * f, 0.5 * s, 0.66 * s * f, 0.4 * s, sd * 0.4);
  }
  wing(0, 0, 0.22 * s, 0.95 * s, 0);
  // Two feathered antennae.
  mctx.strokeStyle = lg;
  mctx.lineWidth = Math.max(0.6, s * 0.08);
  for (const sd of [-1, 1]) {
    const [ax, ay] = at(0, -0.85 * s), [bx, by] = at(sd * 0.55 * s, -1.6 * s);
    mctx.beginPath();
    mctx.moveTo(ax, ay);
    mctx.lineTo(bx, by);
    mctx.stroke();
  }
}
// Dev mode can call either egg at once.
if (new URLSearchParams(location.search).has('dev')) (window as Window & { neonEggs?: unknown }).neonEggs = { fault: faultNow, moth: mothIn, where: () => moth && { x: moth.x | 0, y: moth.y | 0, leave: moth.leave }, bad: () => bad && bad.hit.slice(0, 2) };
// Off screen or hidden, the wall pauses and goes quiet.
function sync() {
  const v = ready && onScreen && !document.hidden;
  if (v === visible) return;
  visible = v;
  dipLater();
  faultLater();
  mothLater();
  if (v) {
    wake();
    if (sound.on && kit.ac && kit.ac.state !== 'running') kit.wake();
  } else {
    cancelAnimationFrame(raf);
    raf = 0;
    if (kit.ac && kit.ac.state === 'running') kit.ac.suspend()?.catch(() => {});
  }
}

/* ---------- layout ---------- */
function layout(w: number, h: number) {
  const first = !W;
  W = w;
  H = h;
  S = (w + h) / 2;
  R = clamp(0.0078 * S, 4.5, 9.5) * thick;
  ROW = clamp(S / 13.5, 24, 80);
  if (first) { pen.x = w / 2; pen.y = h * 0.68; }
  pen.x = clamp(pen.x, 0, w);
  pen.y = clamp(pen.y, 0, h);
}
// Thickness rescales the tubes, then every tube reshapes.
function setThick(v: number) {
  thick = v;
  try { localStorage.setItem(THICK_KEY, String(v)); } catch (err) { /* private mode */ }
  if (!W) return;
  layout(W, H);
  reshape();
  if (!ready) return;
  radiusU();
  wake();
}
// Intensity scales the tube emission only, never the wall.
function setGlow(v: number) {
  glowK = v;
  if (!ready) return;
  gl.useProgram(P.tube.p);
  gl.uniform1f(P.tube.u.uEmK, LOOK.emit * glowK);
  wake();
}
function reshape() {
  tubes.forEach(shapeTube);
  staticDirty = true;
  draftDirty = !!draft;
}
function fit() {
  const w = panel.clientWidth, h = panel.clientHeight;
  if (!w || !h) return;
  rect = null;
  // A larger pixel budget keeps the tubes crisp on desktop.
  const p = pixelRatio(w, h, { low: lowDpr, budget: 4.2e6 });
  const cw = Math.round(w * p), ch = Math.round(h * p);
  const sized = w !== W || h !== H;
  if (sized) layout(w, h);
  if (canvas.width === cw && canvas.height === ch && !sized) return;
  canvas.width = cw;
  canvas.height = ch;
  pr = cw / w;
  reshape();
  if (!ready) return;
  allocTargets();
  // A resized canvas is blank until drawn, so draw now.
  if (visible) { rebuildStatic(); rebuildDraft(); render(); wake(); }
}

/* ---------- input: drag draws, a click switches ---------- */
let rect = null as DOMRect | null;
addEventListener('scroll', () => { rect = null; }, { passive: true });
function local(e: MouseEvent) {
  const r = rect || (rect = panel.getBoundingClientRect());
  return [e.clientX - r.left, e.clientY - r.top];
}
function beginDraft(x: number, y: number, pid: Pid, snap = false) {
  draft = { raw: [x, y], ctrl: [[x, y]], arc: 0, pid, gas: gasPick(), count: 0, v: null as unknown as Float32Array, c: null as unknown as Float32Array };
  if (snap) draft.snap = { at: [[x, y]], dir: -1, prev: -1, len: 0, last: [x, y], turn: null };
  draftDirty = true;
  syncActs();
  wake();
}
// A snapped stroke runs in one of eight directions, 0 to 7.
const OCT = Math.PI / 4;
const octOf = (x: number, y: number) => (Math.round(Math.atan2(y, x) / OCT) + 8) % 8;
const octVec = (i: number) => [Math.cos(i * OCT), Math.sin(i * OCT)];
// The pointer pulls a straight run from the last corner.
// Recent motion in a new direction sets the next corner.
function snapPoint(x: number, y: number) {
  const s = (draft as Draft).snap as Snap;
  let a = s.at[s.at.length - 1];
  // A short run still turns with the pointer.
  if (s.dir < 0 || s.len < 3 * R) {
    if (s.dir < 0 && Math.hypot(x - a[0], y - a[1]) < 2 * R) return;
    const d = octOf(x - a[0], y - a[1]);
    // A run never folds straight back on the last one.
    if (s.prev < 0 || (d - s.prev + 8) % 8 !== 4) s.dir = d;
  }
  // Motion samples set apart show where the hand starts to turn.
  const [lx, ly] = s.last, back = (s.dir + 4) % 8;
  if (Math.hypot(x - lx, y - ly) >= 1.6 * R) {
    const m = octOf(x - lx, y - ly);
    if (!s.turn && m !== s.dir && m !== back) s.turn = [lx, ly];
    s.last = [x, y];
  }
  // A hand back on the run has not turned.
  const [ux, uy] = octVec(s.dir), off = Math.abs((x - a[0]) * uy - (y - a[1]) * ux);
  if (off < R) s.turn = null;
  // The whole turn, not one sample, picks the new direction.
  const td = s.turn ? octOf(x - s.turn[0], y - s.turn[1]) : -1;
  // A turn held for a short way, clear of the run, sets a corner.
  if (s.turn && td !== s.dir && td !== back && off >= 2 * R && Math.hypot(x - s.turn[0], y - s.turn[1]) >= 3 * R) {
    const k = (s.turn[0] - a[0]) * ux + (s.turn[1] - a[1]) * uy;
    if (k >= 2 * R) {
      s.at.push((a = [a[0] + ux * k, a[1] + uy * k]));
      s.prev = s.dir;
      s.dir = td;
    } else if (s.prev < 0 || (td - s.prev + 8) % 8 !== 4) {
      // A turn close to the corner aims the run again instead.
      s.dir = td;
    }
    s.turn = null;
  }
  const [dx, dy] = octVec(s.dir);
  s.len = Math.max(0, (x - a[0]) * dx + (y - a[1]) * dy);
  const pts = s.at.slice();
  if (s.len > 1) pts.push([a[0] + dx * s.len, a[1] + dy * s.len]);
  let arc = 0;
  for (let i = 1; i < pts.length; i++) arc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  // Corners turn on a glass bend wider than the tube.
  (draft as Draft).ctrl = pts.length < 2 ? pts : bent(pts, 2.5 * R, Math.max(2, 0.5 * R));
  (draft as Draft).arc = arc;
  draftDirty = true;
}
// Control points follow the raw path at a steady spacing.
function addPoint(x: number, y: number) {
  if ((draft as Draft).snap) { snapPoint(x, y); return; }
  const r = (draft as Draft).raw, n = r.length, step = Math.hypot(x - r[n - 2], y - r[n - 1]);
  if (step < 1.5) return;
  r.push(x, y);
  (draft as Draft).arc += step;
  const sp = Math.max(10, 2.6 * R), c = (draft as Draft).ctrl;
  let tail = c[c.length - 1];
  if (c.length > 1 && !tail.fixed) c.pop();
  tail = c[c.length - 1];
  if (Math.hypot(x - tail[0], y - tail[1]) >= sp) {
    const p: CtrlPt = [x, y];
    p.fixed = true;
    c.push(p);
    // Light smoothing settles the newest joints.
    for (let i = Math.max(1, c.length - 4); i < c.length - 1; i++) {
      c[i][0] = lerp(c[i][0], (c[i - 1][0] + c[i + 1][0]) / 2, 0.3);
      c[i][1] = lerp(c[i][1], (c[i - 1][1] + c[i + 1][1]) / 2, 0.3);
    }
  } else c.push([x, y]);
  draftDirty = true;
  // A very long stroke strikes and a new tube carries on.
  if ((draft as Draft).arc > 3.2 * S) {
    const pid = (draft as Draft).pid;
    endDraft();
    beginDraft(x, y, pid);
  }
}
function endDraft() {
  const d = draft;
  draft = null;
  draftDirty = false;
  if (!d || d.arc < 5 * R || d.ctrl.length < 2) { syncActs(); return false; }
  if (tubes.length >= MAXT - 1) tubes.shift();
  const t = makeTube(d.ctrl.map(([x, y]) => [(x - W / 2) / S, (y - H / 2) / S]), d.gas, false);
  tubes.push(t);
  if (gasNow === MIX) mixAt++;
  syncActs();
  tubes.forEach(shapeTube);
  staticDirty = true;
  strike(t, performance.now() / 1000, false);
  wake();
  return true;
}
function cancelDraft() {
  draft = null;
  draftDirty = false;
  syncActs();
  wake();
}
// The nearest tube within reach, or null.
function pick(x: number, y: number, reach: number) {
  let best = null, bd = reach * reach;
  for (const t of tubes) {
    const h = t.hit;
    for (let i = 0; i < h.length; i += 2) {
      const d = (h[i] - x) ** 2 + (h[i + 1] - y) ** 2;
      if (d < bd) { bd = d; best = t; }
    }
  }
  return best;
}
let press = null as { id: number; x: number; y: number; t: number; touch: boolean; moved: boolean } | null;
panel.addEventListener('pointerdown', e => {
  if (!ready || press || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const [x, y] = local(e);
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  if (draft && draft.pid === 'kb') endDraft();
  press = { id: e.pointerId, x, y, t: e.timeStamp, touch: e.pointerType !== 'mouse', moved: false };
  pen.seen = -1e9;
});
panel.addEventListener('pointermove', e => {
  if (!press || e.pointerId !== press.id) return;
  const list = e.getCoalescedEvents?.() || [];
  for (const c of list.length ? list : [e]) {
    const [x, y] = local(c);
    if (!press.moved) {
      if (Math.hypot(x - press.x, y - press.y) < (press.touch ? 9 : 5)) continue;
      press.moved = true;
      beginDraft(press.x, press.y, press.id, straightOn || c.shiftKey);
    }
    if (draft && draft.pid === press.id) addPoint(x, y);
  }
});
function lift(e: PointerEvent) {
  if (!press || e.pointerId !== press.id) return;
  const p = press;
  press = null;
  if (e.type === 'pointercancel') { if (draft && draft.pid === p.id) cancelDraft(); return; }
  if (p.moved) { if (draft && draft.pid === p.id) endDraft(); return; }
  // A tap on the moth sends it away.
  if (moth && Math.hypot(p.x - moth.x, p.y - moth.y) < (p.touch ? 30 : 20)) { moth.leave = true; wake(); return; }
  const t = pick(p.x, p.y, R * 1.3 + (p.touch ? 12 : 5));
  if (!t) { knock(p.x, p.y); return; }
  // A tap on the failing tube fixes it.
  if (t === bad) { fixTube(t); return; }
  // A second tap on one tube fills it with the next gas.
  if (lastTap && lastTap.t === t && e.timeStamp - lastTap.at < 340) {
    lastTap = null;
    swapGas(t);
    return;
  }
  lastTap = { t, at: e.timeStamp };
  toggle(t);
}
let lastTap = null as { t: Tube; at: number } | null;
function swapGas(t: Tube) {
  t.gas = (t.gas + 1) % MIX;
  t.keep = true;
  strike(t, performance.now() / 1000, true);
  wake();
}
panel.addEventListener('pointerup', lift);
panel.addEventListener('pointercancel', lift);
panel.addEventListener('contextmenu', e => e.preventDefault());

function undo() {
  if (draft) { cancelDraft(); return; }
  const t = tubes.pop();
  if (!t) return;
  if (t.lvl > 0) click(t.pan);
  staticDirty = true;
  syncActs();
  humSync();
  wake();
}
function clearAll() {
  clearTimeout(writeT);
  // Chase needs tubes; Rave and Storm play on.
  if (show === 1) setShow(0);
  if (draft) cancelDraft();
  if (!tubes.length) return;
  if (tubes.some(t => t.lvl > 0)) click(0);
  tubes.length = 0;
  staticDirty = true;
  syncActs();
  humSync();
  wake();
}
// Reset stops the show and writes the next sign.
// The sign writes itself one tube at a time, frame last.
let writeT = 0;
function resetSign() {
  if (!ready) return;
  clearTimeout(writeT);
  setShow(0);
  if (draft) cancelDraft();
  if (tubes.some(t => t.lvl > 0)) click(0);
  tubes.length = 0;
  signAt = (signAt + 1) % SIGNS.length;
  const queue: Tube[] = [];
  seedSign(queue);
  const step = () => {
    // A drawn tube or a cleared wall stops the writing.
    if (tubes.some(t => !t.seed)) return;
    const n = reduce ? queue.length : 1;
    const now = performance.now() / 1000;
    for (const t of queue.splice(0, n)) {
      tubes.push(t);
      strike(t, now, reduce);
    }
    reshape();
    syncActs();
    humSync();
    wake();
    if (queue.length) writeT = setTimeout(step, 220);
  };
  step();
}
// A quiet wall writes the next sign each minute.
// Drawn tubes, a show or a hidden page hold it back.
const QUIET = 60000;
let quietT = 0;
function quietArm() {
  clearTimeout(quietT);
  quietT = setTimeout(quietWrite, QUIET);
}
function quietWrite() {
  if (ready && onScreen && !document.hidden && !draft && !show && tubes.every(t => t.seed)) resetSign();
  quietArm();
}
addEventListener('pointerdown', quietArm, true);
addEventListener('keydown', quietArm, true);
// Undo and Clear rest while the wall is bare.
function syncActs() {
  const bare = !tubes.length && !draft;
  ui.action('undo').disabled = bare;
  ui.action('clear').disabled = bare && show !== 1;
}
/* ---------- the bar: Gas, Undo and Clear; Settings holds the rest ---------- */
function setGas(i: number) {
  i = clamp(i, 0, MIX);
  if (i === gasNow) return;
  gasNow = i;
  if (draft) draft.gas = gasPick();
  pen.seen = performance.now() / 1000;
  wake();
}
function setWall(i: number) {
  wallNow = (i + WALLS.length) % WALLS.length;
  if (!ready) return;
  bakeWall();
  // The swap dips the power for a blink.
  const now = performance.now() / 1000;
  let any = null as Tube | null;
  for (const t of tubes) {
    if (!t.on || t.seq) continue;
    t.seq = reduce ? [[now, 0.6, 0], [now + 0.05, 1, 0]] : [[now, 0.1, 0], [now + 0.05, 0.7, 0], [now + 0.08, 0.2, 0], [now + 0.13, 1, 0]];
    t.si = 0;
    any = t;
  }
  if (any) thump(any);
  wake();
}
// Persisted rows come back before the first frame.
setWall(+ui.setting('wall').value);
setGlow(+ui.setting('glow').value || 1);
let straightOn: boolean = ui.setting('straight').value;
// Reduced motion stops the show and rests the Light show row.
function motionPref() {
  ui.setting('lights').disabled = reduce;
  if (reduce) setShow(0);
}
motionPref();
syncActs();
const ARROWS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
addEventListener('keydown', e => {
  // Cmd or Ctrl with Z also undoes.
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z' && !e.defaultPrevented) {
    if ((e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    if (!e.repeat) undo();
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if ((e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
  const onButton = (e.target as Element).closest?.('button, a');
  if (ARROWS.has(e.key)) {
    e.preventDefault();
    if (!ready) return;
    pen.shift = e.shiftKey;
    // Shift lifts the pen; a keyboard stroke ends first.
    if (e.shiftKey && draft && draft.pid === 'kb') endDraft();
    pen.keys.add(e.key);
    pen.seen = performance.now() / 1000;
    wake();
  } else if (e.key === ' ') {
    if (onButton) return;
    e.preventDefault();
    if (e.repeat || !ready) return;
    pen.seen = performance.now() / 1000;
    // Space ends a keyboard stroke, or else switches the nearest tube.
    if (draft && draft.pid === 'kb') { endDraft(); return; }
    const t = pick(pen.x, pen.y, 1e6);
    if (t) toggle(t);
    else wake();
  } else if (e.key === 'Backspace') {
    e.preventDefault();
    if (!e.repeat) undo();
  }
});
addEventListener('keyup', e => {
  pen.keys.delete(e.key);
  if (e.key === 'Shift') pen.shift = false;
});
addEventListener('blur', () => pen.keys.clear());

// The kit wakes and sleeps the context; the hum follows it on.
sound.onChange(on => { if (on) { voices(); humSync(); } });

/* ---------- start: shaders link while the wall is laid out ---------- */
function failed() {
  ready = false;
  sync();
  canvas.hidden = true;
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls();
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; sync(); });
canvas.addEventListener('webglcontextrestored', async () => {
  try {
    await initGL();
    allocTargets();
    ready = true;
    sync();
  } catch (err) { console.error(err); failed(); }
});
async function boot() {
  await idle();
  stage('build');
  fit();
  if (!W) {
    layout(1160, 652);
    canvas.width = 1160;
    canvas.height = 652;
  }
  seedSign();
  syncActs();
  reshape();
  // Bar v3 mounts late; an untouched, unlit sign seeds again.
  const seeded = tubes.length;
  const stopCover = ui.onCover(() => {
    if (draft || tubes.length !== seeded || tubes.some(t => !t.seed || t.on)) return;
    tubes.length = 0;
    seedSign();
    reshape();
  });
  try { await initGL(); } catch (err) { console.error(err); failed(); return; }
  allocTargets();
  ready = true;
  new ResizeObserver(fit).observe(panel);
  // A new quality setting clears the slow-frame step.
  onQuality(() => { lowDpr = false; slow = 0; frames = 0; fit(); });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(panel);
  document.addEventListener('visibilitychange', sync);
  await curtain;
  stopCover();
  // The seeded tubes strike one by one, left to right, frame last.
  const now = performance.now() / 1000;
  tubes.filter(t => t.seed && !t.on).forEach((t, i) => strike(t, now + (reduce ? 0 : i * 0.22), reduce));
  wake();
  quietArm();
}
if (document.readyState === 'complete') boot();
else addEventListener('load', boot, { once: true });
