import type * as THREE_NS from 'three';
import type { RoomEnvironment as RoomEnvironmentT } from 'three/addons/environments/RoomEnvironment.js';
import type { RoundedBoxGeometry as RoundedBoxGeometryT } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { EffectComposer as EffectComposerT } from 'three/addons/postprocessing/EffectComposer.js';
import type { RenderPass as RenderPassT } from 'three/addons/postprocessing/RenderPass.js';
import type { UnrealBloomPass as UnrealBloomPassT } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { OutputPass as OutputPassT } from 'three/addons/postprocessing/OutputPass.js';
import type * as ToneNS from 'tone';
import { initPage, audioKit, linFit, onQuality, pixelRatio, stage, idle } from '../../shared/stim.js';

type Vec2 = [number, number];
type Vec3 = [number, number, number];
type Vec4 = [number, number, number, number];
type GlassKind = 'annealed' | 'tempered' | 'laminated' | 'armored' | 'reeded' | 'dichroic' | 'shuttle' | 'stained' | 'rice' | 'ice' | 'obsidian' | 'mirror' | 'molten' | 'crystal' | 'gold';
type BreakMode = 'annealed' | 'tempered' | 'laminated' | 'armored' | 'rice';
type ToolKind = 'hammer' | 'gun' | 'brick' | 'fork' | 'ball' | 'trace' | 'cut' | 'magnet' | 'brush';
interface Seg { ax: number; ay: number; bx: number; by: number; ta: number; tb: number; w: number; g: number; m: number; x0: number; x1: number; y0: number; y1: number; }
type RadialPt = [number, number, number, number];
type Branch = [number, number, number, number, number];
interface WebInfo { x: number; y: number; end: number; ticks: number[]; rNext: number; }
interface Body {
  p: Vec3; q: Vec4; v: Vec3; w: Vec3; im: number; ii: Vec3;
  cp: Float32Array; poly: number[]; size: number; cx: number; cy: number; edge: boolean;
  iw: Float64Array; rel: number; hit: number; still: number; lain: number; sleep: boolean;
  hang?: boolean; brick?: false; layer: number; sweep?: number;
}
interface BrickBody {
  p: Vec3; q: Vec4; v: Vec3; w: Vec3; im: number; ii: Vec3;
  cp: Float32Array; size: number; iw: Float64Array; rel: number; hit: number; still: number; lain: number; sleep: boolean;
  brick: true; flying: boolean; t: number; acc: number; steps: number; trk: Float32Array[]; ri: number; rr: number; power?: number;
}
interface Contact { rx: number; ry: number; rz: number; nx: number; ny: number; nz: number; d: number; kn: number; kt: number; tgt: number; jn: number; jx: number; jy: number; jz: number; }
interface SimState { t: number; acc: number; steps: number; active: boolean; }
interface HeightField { nx: number; nz: number; h: Float32Array; }
interface PendingShatter { at: number; x: number; y: number; push?: number; stage?: number; polys?: number[][]; drop?: number; }
type RewindState = { phase: 'A'; s: number; t: number; rate: number } | { phase: 'B'; rate: number; c0: number } | { phase: 'fade'; t: number };
interface BulgeState { x: number; y: number; k: number; web: WebInfo; acc: number; pops: number; }
interface FlashState { t0: number; x: number; y: number; z: number; s: number; }
interface UseState { at: { x: number; y: number }; t0: number; wind?: boolean; }
interface LookSpec { face: Vec3; side: Vec3; abs: Vec3; quench: number; hold: string; armor?: number; reed?: number; dich?: number; craze?: boolean; stain?: number; rice?: number; }

stage('libs');
const KINDS: GlassKind[] = ['annealed', 'tempered', 'laminated', 'armored', 'reeded', 'dichroic', 'shuttle', 'stained', 'rice', 'ice', 'obsidian', 'mirror', 'molten', 'crystal', 'gold'];
// Each glass breaks like one of five; several share annealed or armored breaks.
const MODE: Record<GlassKind, BreakMode> = {
  ice: 'tempered', obsidian: 'annealed', mirror: 'annealed', molten: 'annealed', crystal: 'annealed', gold: 'annealed',
  annealed: 'annealed', tempered: 'tempered', laminated: 'laminated', armored: 'armored', reeded: 'annealed',
  dichroic: 'annealed', shuttle: 'armored', stained: 'annealed', rice: 'rice',
};
let glass: GlassKind = 'annealed';
const mode = () => MODE[glass];
try { const v = localStorage.getItem('stimming.glass.kind'); if (KINDS.includes(v as GlassKind)) glass = v as GlassKind; } catch (err) { /* storage is optional */ }
const panel = document.getElementById('stage')!;

/* ---------- the bar ---------- */
const TOOL_KEYS: ToolKind[] = ['hammer', 'gun', 'brick', 'fork', 'ball', 'trace', 'cut', 'magnet', 'brush'];
let tool: ToolKind = 'hammer', slowMotion = false;
let frozen = false, bullet = false, layers = 1, backdrop = 'city';
try {
  const saved = localStorage.getItem('stimming.glass.tool') as ToolKind;
  if (TOOL_KEYS.includes(saved)) tool = saved;
} catch { /* Storage is optional. */ }
const toolPreview = (paths: string) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${paths}</svg>`;
const toolOptions = [
  { value: 'hammer', label: 'Hammer', preview: toolPreview('<path d="M20 12L30 4L44 18L36 26L20 12ZM25 18L5 38L10 43L30 23Z"/>') },
  { value: 'gun', label: 'Gun', preview: toolPreview('<path d="M5 11H43V21H22L16 38H6L12 21H5ZM22 21H30Q30 30 19 30M9 15H16"/>') },
  { value: 'brick', label: 'Brick', preview: toolPreview('<path d="M4 24L30 10L44 17V28L18 42L4 35ZM4 24L18 31L44 17M18 31V42"/><path d="M15 23L18 22M22 19L25 18M29 15L32 14"/>') },
  { value: 'fork', label: 'Tuning fork', preview: toolPreview('<path d="M15 5V23a9 9 0 0 0 18 0V5M24 32V44M8 10V20M40 10V20"/>') },
  { value: 'ball', label: 'Wrecking ball', preview: toolPreview('<circle cx="20" cy="30" r="13"/><path d="M26 18L34 4M14 29Q14 25 19 24"/>') },
  { value: 'trace', label: 'Chain crack', preview: toolPreview('<path d="M4 38L17 29L14 22L30 16L42 5M17 29L29 32L37 41M30 16L32 24L43 22M14 22L9 10"/>') },
  { value: 'cut', label: 'Cutter', preview: toolPreview('<path d="M9 35L13 26L34 5L42 13L21 34L9 35ZM13 26L21 34M6 42H16M22 42H29M35 42H42"/>') },
  { value: 'magnet', label: 'Magnet', preview: toolPreview('<path d="M8 7V26A16 16 0 0 0 40 26V7H31V26A7 7 0 0 1 17 26V7ZM8 16H17M31 16H40"/>') },
  { value: 'brush', label: 'Brush', preview: toolPreview('<path d="M21 22L34 6Q40 3 41 10L27 26M13 18L33 30L27 43L4 30ZM10 24L30 36M15 28L11 34M21 31L17 37"/>') },
];
const ico = (d: string) => `<svg viewBox="0 0 16 16">${d}</svg>`;
const GLASSES = [
  { value: 'annealed', label: 'Window', icon: ico('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M5.2 9.6l4.4-4.4"/>') },
  { value: 'tempered', label: 'Tempered', icon: ico('<rect x="2.5" y="2.5" width="11" height="11"/><circle class="solid" cx="5.8" cy="5.8" r="1"/><circle class="solid" cx="10.2" cy="5.8" r="1"/><circle class="solid" cx="5.8" cy="10.2" r="1"/><circle class="solid" cx="10.2" cy="10.2" r="1"/>') },
  { value: 'laminated', label: 'Laminated', icon: ico('<rect x="2.5" y="3" width="11" height="4.2"/><rect x="2.5" y="8.8" width="11" height="4.2"/>') },
  { value: 'armored', label: 'Armored', icon: ico('<rect x="1.8" y="1.8" width="12.4" height="12.4"/><rect x="4.6" y="4.6" width="6.8" height="6.8"/>') },
  { value: 'reeded', label: 'Ribbed', icon: ico('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M5.3 2.5v11M8 2.5v11M10.7 2.5v11"/>') },
  { value: 'shuttle', label: 'Shuttle', icon: ico('<path d="M2.2 5h11.6l-1.8 6.5H4z"/><path d="M5.2 7.2h5.6"/>') },
  { value: 'stained', label: 'Stained', icon: ico('<circle cx="8" cy="8" r="5.8"/><path d="M8 2.2v11.6M2.2 8h11.6M3.9 3.9l8.2 8.2"/>') },
  { value: 'rice', label: 'Sugar', icon: ico('<rect x="2.5" y="2.5" width="11" height="11"/><path class="solid" d="M5 5.5l1.8 1-0.6 0.9-1.8-1zM9.6 9l1.8 1-0.6 0.9-1.8-1zM9.4 4.6l1 1.6-0.9 0.5-1-1.6z"/>') },
  { value: 'dichroic', label: 'Rainbow', icon: ico('<rect x="2.5" y="2.5" width="11" height="11"/><path class="solid" d="M2.5 13.5L13.5 2.5v11z"/>') },
];
for (const [i,label] of ['Ice','Obsidian','Mirror','Molten','Crystal','Kintsugi'].entries()) {
  GLASSES.push({value: KINDS[9+i], label, icon: ico([
    '<path d="M8 1V15M2 4L14 12M2 12L14 4"/>','<path class="solid" d="M2 13L6 3L13 2L14 12L8 15Z"/>',
    '<ellipse cx="8" cy="8" rx="5" ry="7"/><path d="M6 8L9 5"/>','<path d="M8 1Q19 15 8 15Q-3 15 8 1Z"/>',
    '<path d="M1 6L5 2H11L15 6L8 15ZM1 6H15M5 6L8 15L11 6"/>','<path d="M2 2H14V14H2ZM9 2L6 7L10 10L8 14M6 7L2 9"/>',
  ][i]) });
}
const ui = initPage({
  id: 'glass',
  bar: {
    choice: { label: 'Glass', display: 'tray', ribbon: true, value: glass, options: GLASSES.map(o=>({...o,preview:o.icon})), onPick: v => { setGlass(v); stir(); } },
    actions: [
      { verb: 'tool', label: toolOptions[TOOL_KEYS.indexOf(tool)].label, key: 'T', tray: {
        ribbon: true, title: 'Tool', closeKey: 'T', options: toolOptions, get: () => tool, onPick: setTool,
      } },
      { verb: 'slow', label: 'Slow motion', rail: false, key: 'L', onPress: () => {
        slowMotion = !slowMotion;
        ui.action('slow').pressed = slowMotion;
        if (slowMotion) { bullet = false; ui.action('bullet').pressed = false; }
      } },
      { verb: 'bullet', label: 'Bullet time', rail: false, key: 'B', onPress: () => {
        bullet = !bullet;
        ui.action('bullet').pressed = bullet;
        if (bullet) { slowMotion = false; ui.action('slow').pressed = false; }
      } },
      { verb: 'freeze', label: 'Freeze', rail: false, key: 'F', onPress: () => freeze(!frozen) },
      { verb: 'rewind', label: 'Rewind', key: 'R', onPress: () => { rewind(); stir(); } },
    ],
    settings: [
      {type:'choice',id:'view',label:'Backdrop',value:'city',options:[
        {value:'city',label:'Night city'}, {value:'tokyo',label:'Tokyo'}, {value:'aquarium',label:'Aquarium'},
        {value:'cathedral',label:'Cathedral'}, {value:'space',label:'Deep space'},
      ],onPick: v=>{ backdrop=v; if (ready) changeView(); }},
      {type:'choice',id:'layers',label:'Panes',value:'1',options:['1','2','3'].map(value=>({value,label:value})),
        onPick: v=>{layers=Number(v); if (ready) { endUse(); heal(); stir(); } }},
    ],
    quality: true,
    keys: [['click', 'use the tool'], ['hold', 'hit the pane hard'], ['1–9', 'select a tool'], ['arrows', 'move the aim']],
    help: [['click', 'Use the tool'], ['hold', 'Hit harder with the hammer'], ['hold + drag', 'Move the aim'], ['click shard', 'Flick a hanging shard loose'],
      ['1–9', 'Select a tool'], ['← → ↑ ↓', 'Move the aim'], ['space', 'Use the tool'],
      ['L', 'Toggle quarter speed'], ['B','Slow the impact'], ['F','Freeze and scrub the replay'],
      ['click','Tap with the tuning fork to hear the glass'], ['hold','Ring the tuning fork until the pane breaks'], ['drag','Pull the wrecking ball back, then release'],
      ['drag','Draw a chain crack or trace a cutout. Tap the cutout to punch it out.'],
      ['drag','Gather and throw shards with the magnet, or sweep with the brush'], ['R', 'Rewind the pane']],
  },
});
ui.action('slow').pressed = false;
ui.action('bullet').pressed = false;
ui.action('freeze').pressed = false;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; });
const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/* ---------- sound: the shared kit owns the context; Tone.js plays the shot ---------- */
const MAXV = 24, LEAD = 0.004;
let out: GainNode | null = null, noise: AudioBuffer | null = null, voices = 0, tinkNext = 0, Tone: typeof ToneNS | null = null;
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// Busy moments soften each voice; the compressor catches the rest.
const level = () => 1 / (1 + 0.06 * voices);
const GESTURE_KEYS = new Set(['r', 'R', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', '1', '2', '3']);
const kit = audioKit({ keys: GESTURE_KEYS });
// A live context, or null while muted; the first call loads Tone and the shot.
function live() {
  const a = kit.live();
  if (!a) return null;
  out = kit.out;
  noise = kit.noise;
  if (!Tone) loadTone();
  return a;
}
function track(src: AudioScheduledSourceNode, ...tails: AudioNode[]) {
  voices++;
  src.onended = () => { voices--; tails.forEach(n => n.disconnect()); };
}
// Once the pane settles, the context sleeps until the next gesture.
const rest = () => kit.rest(() => !raf && ptr < 0);
// The first sound waits one frame, so the crack draws first.
const afterPaint = (fn: () => void) => requestAnimationFrame(() => setTimeout(fn, 0));
const sfx = (fn: () => void) => (kit.ac ? fn() : afterPaint(fn));

// Each voice pans with its place on the pane.
function bus(a: AudioContext, x: number) {
  const p: AudioNode & { pan?: AudioParam } = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
  if (p.pan) p.pan.value = clamp(x, -1, 1) * 0.6;
  p.connect(out!);
  return p;
}
// A noise burst through one filter; it tidies itself up.
function burst(a: AudioContext, dst: AudioNode, t: number, type: BiquadFilterType, f: number, q: number, g: number, tau: number, len: number) {
  const src = a.createBufferSource(), fl = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  fl.type = type;
  fl.frequency.value = f;
  fl.Q.value = q;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(g, t + 0.0005);
  ng.gain.setTargetAtTime(0, t + 0.0005, tau);
  src.connect(fl).connect(ng).connect(dst);
  src.onended = () => ng.disconnect();
  src.start(t, Math.random() * 0.8, len);
}
// Inharmonic partials ring like a struck plate.
function partials(a: AudioContext, dst: AudioNode, t: number, f0: number, ratios: number[], gains: number[], decays: number[], g: number, swell = 0): [OscillatorNode, GainNode[]] {
  const gs: GainNode[] = [];
  let first: OscillatorNode | null = null;
  ratios.forEach((r, k) => {
    const o = a.createOscillator(), og = a.createGain(), end = swell ? t + swell : t + decays[k] * 6;
    o.frequency.value = f0 * r * jit(0.004);
    if (swell) {
      // Reversed: the ring grows out of silence and stops dead.
      og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(gains[k] * g, end - 0.012);
      og.gain.linearRampToValueAtTime(0, end);
    } else {
      og.gain.setValueAtTime(0, t);
      og.gain.linearRampToValueAtTime(gains[k] * g, t + 0.002);
      og.gain.setTargetAtTime(0, t + 0.002, decays[k]);
    }
    o.connect(og).connect(dst);
    o.start(t);
    o.stop(end + 0.01);
    gs.push(og);
    if (!first) first = o;
  });
  return [first!, gs];
}
const RING = [1, 1.593, 2.135, 2.917, 4.15], RING_G = [0.07, 0.05, 0.04, 0.028, 0.02], RING_D = [0.42, 0.28, 0.2, 0.12, 0.07];

// Each glass voices a crack: pitch, ring length, knock and snap.
// Tempered rings high and long; the laminate's interlayer deadens it.
const VOICE: Record<BreakMode, { f: number; ring: number; knock: number; snap: number }> = {
  annealed: { f: 1, ring: 1, knock: 1, snap: 1 },
  tempered: { f: 1.45, ring: 1.5, knock: 0.5, snap: 0.9 },
  laminated: { f: 0.78, ring: 0.28, knock: 1.4, snap: 0.75 },
  armored: { f: 0.62, ring: 0.2, knock: 1.8, snap: 0.55 },
  rice: { f: 0.7, ring: 0.06, knock: 1.3, snap: 1.25 },
};
// A crack: a sharp snap, a dull knock and a glassy ring.
// Ticks follow the crack as it runs.
function crackSound(x: number, hard: boolean, ticks: number[], kind: BreakMode = mode()) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const V = VOICE[kind], t = a.currentTime + LEAD, g = level() * (hard ? 1 : 0.78), d = bus(a, x), k = (hard ? 1.35 : 1) * V.ring;
  burst(a, d, t, 'bandpass', 3400 * V.f * jit(0.1), 0.8, 1.1 * g * V.snap, hard ? 0.009 : 0.006, 0.08);
  burst(a, d, t, 'highpass', 7000, 0.7, 0.6 * g * V.snap, 0.0025, 0.03);
  burst(a, d, t, 'lowpass', hard ? 240 : 380, 0.9, (hard ? 0.9 : 0.45) * g * V.knock, 0.03, 0.2);
  const [o, gs] = partials(a, d, t + 0.001, (hard ? 1500 : 2100) * V.f * jit(0.12), RING, RING_G, RING_D.map(v => v * k), g);
  ticks.forEach((dt, i) => burst(a, d, t + dt, 'highpass', rnd(5200, 8200), 0.8, (0.3 - i * 0.016) * g * jit(0.3), 0.0015, 0.02));
  track(o, ...gs, d);
}
// Tempered glass crazes: one bang, then a crackle runs across the pane.
function crazeSound(x: number, dur: number) {
  crackSound(x, true, [], 'tempered');
  const a = live();
  if (!a) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, x);
  burst(a, d, t + 0.003, 'bandpass', 5200, 0.5, 0.7 * g, dur * 0.5, dur + 0.1);
  for (let i = 0; i < 40; i++) {
    burst(a, d, t + dur * (i / 40) ** 0.7 + Math.random() * 0.01, 'highpass', rnd(4800, 9000), 0.8, rnd(0.08, 0.22) * g, 0.0012, 0.015);
  }
  setTimeout(() => d.disconnect(), (dur + 0.6) * 1000);
}
// The dice pour out: a gritty hiss under a falling patter.
function pourSound(dur: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, 0);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  src.loop = true;
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(6200, t);
  bp.frequency.exponentialRampToValueAtTime(3000, t + dur);
  bp.Q.value = 0.7;
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(0.16 * g, t + 0.12);
  ng.gain.setTargetAtTime(0, t + 0.3, dur / 3);
  src.connect(bp).connect(ng).connect(d);
  src.start(t);
  src.stop(t + dur * 1.6);
  for (let i = 0; i < 36; i++) {
    burst(a, d, t + dur * Math.random() ** 1.4, 'highpass', rnd(5000, 9000), 0.8, rnd(0.05, 0.16) * g, 0.0015, 0.02);
  }
  track(src, bp, ng, d);
}
// The laminate stretches: a dry crunch and a low creak.
function popSound(x: number, k: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level() * (0.55 + 0.25 * k), d = bus(a, x);
  burst(a, d, t, 'highpass', rnd(5600, 8000), 0.8, 0.4 * g, 0.0015, 0.02);
  burst(a, d, t, 'bandpass', rnd(800, 1100), 4, 0.8 * g, 0.03, 0.12);
  burst(a, d, t + 0.004, 'lowpass', 170 + 40 * k, 1.2, 0.8 * g, 0.05, 0.25);
  const [o, gs] = partials(a, d, t + 0.001, 1500 * jit(0.1), RING, RING_G.map(v => v * 0.6), RING_D.map(v => v * 0.22), g);
  track(o, ...gs, d);
}
// Shards landing: a tiny tick and a short high ring.
// Smaller shards ring higher.
function tinkle(size: number, sp: number, x: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t0 = a.currentTime + LEAD, t = Math.max(t0, tinkNext);
  // A rush of hits thins to a patter instead of a wall.
  if (t - t0 > 0.07) return;
  tinkNext = t + 0.01 + Math.random() * 0.014;
  const g = level() * clamp(sp / 3, 0.12, 0.8) * jit(0.2), d = bus(a, x), s = clamp(size / 0.1, 0.6, 1.6);
  // Sugar chunks land with a dull tock, not a ring.
  if (mode() === 'rice') {
    burst(a, d, t, 'bandpass', rnd(900, 1500) / s, 2, 0.7 * g, 0.012, 0.05);
    burst(a, d, t, 'lowpass', 300, 1, 0.4 * g, 0.02, 0.06);
    setTimeout(() => d.disconnect(), 300);
    return;
  }
  burst(a, d, t, 'highpass', 6000, 0.7, 0.35 * g, 0.0015, 0.02);
  const [o, gs] = partials(a, d, t, clamp(4200 * (0.1 / size) ** 0.35, 2400, 8500) * jit(0.08), [1, 1.47, 2.09], [0.1, 0.07, 0.045], [0.08 * s, 0.05 * s, 0.03 * s], g);
  track(o, ...gs, d);
}
// The burst: a hard crack, a wide crash and rings scattering.
function shatterSound(x: number) {
  crackSound(x, true, []);
  const a = live();
  if (!a) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, x);
  burst(a, d, t + 0.004, 'bandpass', 2600, 0.45, 0.9 * g, 0.09, 0.6);
  burst(a, d, t + 0.01, 'highpass', 5500, 0.5, 0.5 * g, 0.05, 0.5);
  let first: OscillatorNode | null = null;
  const all: GainNode[] = [];
  for (let k = 0; k < 9 && voices + k < MAXV; k++) {
    const [o, gs] = partials(a, d, t + 0.012 + k * 0.022 + Math.random() * 0.03, rnd(2600, 7200), [1, 1.47, 2.09], [0.06, 0.04, 0.03], [0.09, 0.06, 0.035], g);
    first = first || o;
    all.push(...gs);
  }
  if (first) track(first, ...all, d);
  else setTimeout(() => d.disconnect(), 800);
}
// A soft clipper gives the synthesised shot its punch.
const drive = new Float32Array(1024).map((_, i) => Math.tanh(((i / 1023) * 2 - 1) * 3.2) / Math.tanh(3.2));
// Tone.js gives the gun a room and plays the recorded shot.
let room: ToneNS.Gain | null = null, shotBuf: ToneNS.ToneAudioBuffer | null = null, toneAsked = false;
function loadTone() {
  if (toneAsked) return;
  toneAsked = true;
  kit.tone().then(T => {
    if (!T) { toneAsked = false; return; }
    Tone = T;
    room = new T.Gain(0.3).connect(new T.Reverb({ decay: 1.3, preDelay: 0.006, wet: 1 }).connect(kit.out!));
    shotBuf = new T.ToneAudioBuffer('gunshot.wav');
  }).catch(() => { toneAsked = false; });
}
// A shot: the recording, pitched a touch for variety, then the casing.
function gunSound(x: number, auto = false) {
  const a = live();
  if (!a) return;
  if (shotBuf?.loaded) return playShot(a, x, auto);
  if (voices >= MAXV - 2) return;
  const t = a.currentTime + LEAD, g = level() * (auto ? 0.8 : 1), d = bus(a, x);
  const sh = a.createWaveShaper(), pre = a.createGain();
  sh.curve = drive;
  pre.gain.value = 1.6;
  pre.connect(sh).connect(d);
  if (room) Tone!.connect(sh, room);
  burst(a, pre, t, 'highpass', 5000, 0.7, 0.9 * g, 0.0012, 0.01);
  burst(a, pre, t + 0.0008, 'bandpass', 2600 * jit(0.08), 0.6, 1.4 * g, 0.009, 0.05);
  burst(a, pre, t + 0.001, 'lowpass', 900, 0.7, 1.1 * g, 0.035, 0.2);
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.setValueAtTime(170 * jit(0.06), t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(1.3 * g, t + 0.003);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(og).connect(pre);
  o.start(t);
  o.stop(t + 0.24);
  track(o, og, pre, sh, d);
  // The brass casing lands a moment later and rings twice.
  if (!auto || Math.random() < 0.3) {
    const tc = t + rnd(0.32, 0.48), dc = bus(a, clamp(x + 0.5, -1, 1));
    for (const [dt, k] of [[0, 1], [rnd(0.07, 0.11), 0.45]]) {
      const [oc, gs] = partials(a, dc, tc + dt, 4300 * jit(0.05), [1, 1.52, 2.36], [0.05, 0.035, 0.02], [0.09, 0.06, 0.04], g * k);
      track(oc, ...gs);
    }
    setTimeout(() => dc.disconnect(), 1200);
  }
}
// Each shot chokes the one before with a short fade, as a real gun's tail is cut.
// Shots skip the voice count, so full auto never goes quiet.
let lastShot: ToneNS.Player | null = null;
function playShot(a: AudioContext, x: number, auto: boolean) {
  const t = a.currentTime + LEAD, pan = new Tone!.Panner(clamp(x * 0.5, -1, 1) * 0.6).connect(kit.out!);
  lastShot?.stop(t);
  const p = new Tone!.Player({ url: shotBuf!, fadeOut: 0.03, playbackRate: rnd(0.95, 1.05), volume: auto ? -0.7 : 1.2 }).connect(pan);
  p.connect(room!);
  p.onstop = () => { if (lastShot === p) lastShot = null; setTimeout(() => { p.dispose(); pan.dispose(); }, 100); };
  p.start(t);
  lastShot = p;
  if (voices < MAXV - 4) casing(a, x, t, auto ? 0.8 : 1, auto);
}
// The brass casing lands a moment later and rings twice.
function casing(a: AudioContext, x: number, t: number, g: number, auto: boolean) {
  if (auto && Math.random() > 0.3) return;
  const tc = t + rnd(0.32, 0.48), dc = bus(a, clamp(x + 0.5, -1, 1));
  for (const [dt, k] of [[0, 1], [rnd(0.07, 0.11), 0.45]]) {
    const [oc, gs] = partials(a, dc, tc + dt, 4300 * jit(0.05), [1, 1.52, 2.36], [0.05, 0.035, 0.02], [0.09, 0.06, 0.04], g * k);
    track(oc, ...gs);
  }
  setTimeout(() => dc.disconnect(), 1200);
}
// A round glancing off armored glass whines away.
function ricochetSound(x: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD + 0.01, g = level(), d = bus(a, x * 0.5 + rnd(-0.3, 0.3));
  const o = a.createOscillator(), og = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(rnd(2600, 3400), t);
  o.frequency.exponentialRampToValueAtTime(rnd(700, 1000), t + 0.38);
  lfo.frequency.value = rnd(28, 40);
  lg.gain.value = 60;
  lfo.connect(lg).connect(o.frequency);
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.09 * g, t + 0.02);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  o.connect(og).connect(d);
  o.start(t);
  lfo.start(t);
  o.stop(t + 0.45);
  lfo.stop(t + 0.45);
  track(o, og, lg, d);
}
// A thrown brick: air rushing past, loudest as it arrives.
function swishSound(dur: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, 0);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  src.loop = true;
  bp.type = 'bandpass';
  bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(380, t);
  bp.frequency.exponentialRampToValueAtTime(1300, t + dur);
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(0.2 * g, t + dur);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
  src.connect(bp).connect(ng).connect(d);
  src.start(t);
  src.stop(t + dur + 0.08);
  track(src, bp, ng, d);
}
// A brick hits: a heavy thud under a dry clack.
function thudSound(x: number, k: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level() * clamp(k, 0.1, 1.2), d = bus(a, x);
  burst(a, d, t, 'lowpass', 130, 1, 1.4 * g, 0.07, 0.3);
  burst(a, d, t, 'bandpass', rnd(420, 560), 2.5, 0.7 * g, 0.025, 0.1);
  setTimeout(() => d.disconnect(), 600);
}
// Rewinding: noise rising through a sweeping band, rings swelling backwards.
function whoosh(dur: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD, end = t + dur, g = level(), d = bus(a, 0);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  src.loop = true;
  bp.type = 'bandpass';
  bp.Q.value = 1.1;
  bp.frequency.setValueAtTime(420, t);
  bp.frequency.exponentialRampToValueAtTime(5600, end);
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(0.24 * g, end - 0.015);
  ng.gain.linearRampToValueAtTime(0, end + 0.01);
  src.connect(bp).connect(ng).connect(d);
  src.start(t);
  src.stop(end + 0.02);
  const [, gs] = partials(a, d, t, rnd(2200, 2600), [1, 1.47, 2.09, 2.93], [0.035, 0.028, 0.02, 0.014], [0, 0, 0, 0], g, dur);
  track(src, bp, ng, ...gs, d);
}
// Cracks unzipping: ticks bunch up, then a reversed ring closes the pane.
function unzipSound(dur: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, 0);
  for (let i = 0; i < 12; i++) {
    const at = dur * (1 - ((12 - i) / 12) ** 1.6);
    burst(a, d, t + at, 'highpass', rnd(5200, 8200), 0.8, (0.1 + i * 0.012) * g * jit(0.3), 0.0015, 0.02);
  }
  const [o, gs] = partials(a, d, t, rnd(1900, 2300), RING, RING_G.map(v => v * 0.7), RING_D, g, dur);
  track(o, ...gs, d);
}

/* ---------- cracks: line segments in pane coordinates, y up ---------- */
// The frame is FH tall; its width follows the panel's shape.
const FH = 2, FB = 0.07, FD = 0.08, T = 0.026, GLOW = 0.05;
let FW = 3.6, PW = FW - 2 * FB, PH = FH - 2 * FB, S = PH;
// Each segment: ends, birth times on the crack clock, width and glint.
const segs: Seg[] = [], tips: Vec3[] = [];
// A coarse grid finds nearby segments quickly.
const GC = 0.12, cells = new Map<number, Seg[]>();
let mark0 = 0;
const cellKey = (i: number, j: number) => (i + 500) * 1000 + j + 500;
let cClock = 0, growEnd = -1, damage = 0, limit = 5, lastWeb: WebInfo | null = null;
const L2X = -0.6, L2Y = 0.8;

// Where p→q first meets a crack or the edge, as a fraction.
function firstHit(px: number, py: number, qx: number, qy: number): [number, boolean] {
  const rx = qx - px, ry = qy - py, hx = PW / 2, hy = PH / 2;
  let best = 1, hit = false;
  const edge = (t: number) => { if (t < best) { best = t; hit = true; } };
  if (qx > hx) edge((hx - px) / rx);
  if (qx < -hx) edge((-hx - px) / rx);
  if (qy > hy) edge((hy - py) / ry);
  if (qy < -hy) edge((-hy - py) / ry);
  const x0 = Math.min(px, qx), x1 = Math.max(px, qx), y0 = Math.min(py, qy), y1 = Math.max(py, qy);
  mark0++;
  for (let i = Math.floor(x0 / GC); i <= Math.floor(x1 / GC); i++) {
    for (let j = Math.floor(y0 / GC); j <= Math.floor(y1 / GC); j++) {
      for (const s of cells.get(cellKey(i, j)) || []) {
        if (s.m === mark0 || s.x1 < x0 || s.x0 > x1 || s.y1 < y0 || s.y0 > y1) continue;
        s.m = mark0;
        const sx = s.bx - s.ax, sy = s.by - s.ay, den = rx * sy - ry * sx;
        if (Math.abs(den) < 1e-14) continue;
        const wx = s.ax - px, wy = s.ay - py, t = (wx * sy - wy * sx) / den, u = (wx * ry - wy * rx) / den;
        if (t > 1e-6 && t < best && u >= -1e-9 && u <= 1 + 1e-9) { best = t; hit = true; }
      }
    }
  }
  return [Math.max(0, best), hit];
}
// Lead came: cell edges that stop cracks and bound shards, never drawn.
const came: Seg[] = [];
let cellSeeds: Vec3[] = [];
function addSeg(ax: number, ay: number, bx: number, by: number, ta: number, tb: number, w: number, hidden = false) {
  const l = Math.hypot(bx - ax, by - ay) || 1;
  // Cracks across the light catch more of it.
  const g = (0.3 + 0.7 * Math.abs((-(by - ay) / l) * L2X + ((bx - ax) / l) * L2Y) ** 3) * rnd(0.55, 1);
  const s: Seg = { ax, ay, bx, by, ta, tb, w, g, m: 0, x0: Math.min(ax, bx), x1: Math.max(ax, bx), y0: Math.min(ay, by), y1: Math.max(ay, by) };
  (hidden ? came : segs).push(s);
  for (let i = Math.floor(s.x0 / GC); i <= Math.floor(s.x1 / GC); i++) for (let j = Math.floor(s.y0 / GC); j <= Math.floor(s.y1 / GC); j++) {
    const k = cellKey(i, j);
    if (cells.has(k)) cells.get(k)!.push(s); else cells.set(k, [s]);
  }
}
// A crack runs on, wandering, until it reaches len or meets another.
function grow(x: number, y: number, dir: number, len: number, t0: number, rate: (d: number) => number, w: number, wander: number, branches: Branch[] | null) {
  const step = S * 0.034, pts: RadialPt[] = [[x, y, 0, t0 + rate(0)]];
  let d = 0;
  while (d < len - 1e-6) {
    dir += (Math.random() - 0.5) * wander;
    const l = Math.min(step * rnd(0.6, 1.4), len - d);
    const [f, hit] = firstHit(x, y, x + Math.cos(dir) * l, y + Math.sin(dir) * l);
    const qx = x + Math.cos(dir) * l * f, qy = y + Math.sin(dir) * l * f;
    if (l * f > 1e-7) {
      addSeg(x, y, qx, qy, t0 + rate(d), t0 + rate(d + l * f), w);
      d += l * f;
      x = qx;
      y = qy;
      pts.push([x, y, d, t0 + rate(d)]);
    }
    if (hit) return { x, y, dir, pts, open: false };
    if (branches && d > S * 0.06 && Math.random() < 0.08) {
      branches.push([x, y, dir + (Math.random() < 0.5 ? -1 : 1) * rnd(0.35, 0.75), (len - d) * rnd(0.3, 0.75), t0 + rate(d)]);
    }
  }
  return { x, y, dir, pts, open: true };
}
// Where a radial first reaches radius r from the centre.
function onRadial(pts: RadialPt[], cx: number, cy: number, r: number): Vec3 | null {
  let pd = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay, , ta] = pts[i - 1], [bx, by, , tb] = pts[i], dd = Math.hypot(bx - cx, by - cy);
    if (dd >= r) {
      const f = clamp((r - pd) / Math.max(1e-9, dd - pd));
      return [lerp(ax, bx, f), lerp(ay, by, f), lerp(ta, tb, f)];
    }
    pd = dd;
  }
  return null;
}
// One ring of a web: arcs between neighbouring radials at radius r.
// The arcs sag slightly inward and stop at any crack.
function ringAt(cx: number, cy: number, rads: RadialPt[][], r: number, skip: number, w: number) {
  const n = rads.length;
  for (let k = 0; k < n; k++) {
    if (Math.random() < skip) continue;
    let A = onRadial(rads[k], cx, cy, r), B = onRadial(rads[(k + 1) % n], cx, cy, r);
    if (!A || !B) continue;
    if (Math.random() < 0.5) [A, B] = [B, A];
    const aa = Math.atan2(A[1] - cy, A[0] - cx);
    let ab = Math.atan2(B[1] - cy, B[0] - cx) - aa;
    ab -= Math.round(ab / TAU) * TAU;
    if (Math.abs(ab) > 1.6) continue;
    let x = A[0], y = A[1], t = Math.max(A[2], B[2]) + rnd(0.01, 0.05);
    const parts = 3;
    for (let p = 1; p <= parts; p++) {
      const sag = p < parts ? r * rnd(0.92, 0.98) : 0;
      const qx = p < parts ? cx + Math.cos(aa + (ab * p) / parts) * sag : B[0];
      const qy = p < parts ? cy + Math.sin(aa + (ab * p) / parts) * sag : B[1];
      const [f, hit] = firstHit(x, y, qx, qy);
      const ex = lerp(x, qx, f), ey = lerp(y, qy, f), dt = Math.hypot(ex - x, ey - y) / (S * 2.2);
      if (dt > 0) addSeg(x, y, ex, ey, t, t + dt, w);
      x = ex;
      y = ey;
      t += dt;
      if (hit) break;
    }
  }
}
// Web shapes per glass: radial count, reach, rings and run time.
// Tempered shows only a small bruise until it crazes.
// The laminate's web is dense, with many close rings.
const WEB: Record<BreakMode, (hard: boolean) => { n: number; len: () => number; r1: number; gr: number; m: number; skip: (j: number) => number; T1: number; wander: number; branch: boolean }> = {
  annealed: hard => ({
    n: hard ? 11 + Math.floor(Math.random() * 4) : 7 + Math.floor(Math.random() * 5),
    len: () => S * (hard ? rnd(0.9, 1.7) : rnd(0.14, 0.42) * (Math.random() < 0.3 ? 2.2 : 1)),
    r1: S * rnd(0.03, 0.05), gr: rnd(1.55, 1.85), m: hard ? 5 : 2 + Math.floor(Math.random() * 3),
    skip: j => 0.12 + 0.08 * j, T1: hard ? 0.3 : 0.55, wander: 0.3, branch: true,
  }),
  tempered: () => ({
    n: 4 + Math.floor(Math.random() * 3), len: () => S * rnd(0.014, 0.045),
    r1: S * rnd(0.008, 0.012), gr: 1.7, m: 1, skip: () => 0.3, T1: 0.12, wander: 0.5, branch: false,
  }),
  // Armored glass only bruises: a tight bullseye of short cracks.
  armored: hard => ({
    n: (hard ? 10 : 7) + Math.floor(Math.random() * 4), len: () => S * rnd(0.015, hard ? 0.06 : 0.035),
    r1: S * rnd(0.008, 0.012), gr: 1.45, m: hard ? 4 : 3, skip: () => 0.15, T1: 0.14, wander: 0.4, branch: false,
  }),
  // Sugar glass splits at once into a few big chunks.
  rice: () => ({
    n: 5 + Math.floor(Math.random() * 3), len: () => S * rnd(1.2, 2),
    r1: S * rnd(0.1, 0.16), gr: 2.2, m: 1, skip: () => 0.3, T1: 0.1, wander: 0.22, branch: false,
  }),
  laminated: hard => ({
    n: (hard ? 20 : 14) + Math.floor(Math.random() * 6),
    len: () => S * rnd(0.26, 0.6) * (Math.random() < 0.3 ? 1.6 : 1),
    r1: S * rnd(0.018, 0.028), gr: rnd(1.36, 1.5), m: hard ? 8 : 5 + Math.floor(Math.random() * 3),
    skip: j => 0.04 + 0.05 * j, T1: 0.5, wander: 0.36, branch: true,
  }),
};
// A web: radial cracks with branches, linked by ring cracks.
function web(cx: number, cy: number, hard: boolean): WebInfo {
  const W = WEB[mode()](hard), t0 = cClock, T1 = W.T1 * (reduce ? 0.5 : 1);
  const rate = (d: number) => T1 * (d / S) ** 0.8;
  const n = W.n, a0 = Math.random() * TAU, rads: RadialPt[][] = [], branches: Branch[] | null = W.branch ? [] : null;
  for (let k = 0; k < n; k++) {
    const ang = a0 + (k + rnd(-0.3, 0.3)) * (TAU / n);
    const r = grow(cx, cy, ang, W.len(), t0, rate, 1, W.wander, branches);
    rads.push(r.pts);
    if (r.open && mode() !== 'tempered' && mode() !== 'armored') tips.push([r.x, r.y, r.dir]);
  }
  for (const [x, y, dir, len, tb] of branches || []) {
    const r = grow(x, y, dir, len, tb, d => rate(d) * 0.8, 0.8, 0.3, null);
    if (r.open) tips.push([r.x, r.y, r.dir]);
  }
  // Rings sit at roughly geometric radii.
  for (let j = 0; j < W.m; j++) ringAt(cx, cy, rads, W.r1 * W.gr ** j, W.skip(j), 0.7);
  let end = t0;
  for (const s of segs) if (s.tb > end) end = s.tb;
  growEnd = Math.max(growEnd, end);
  // The crack's run ticks as it goes, quicker near the start.
  const ticks: number[] = [];
  for (let i = 0; i < 12; i++) ticks.push(rate(S * 0.5 * ((i + 1) / 12) ** 1.5) * rnd(0.85, 1.15));
  return { x: cx, y: cy, end, ticks, rNext: W.r1 * W.gr ** W.m };
}
// Tempered glass crazes at once into small dice.
// Dice are Voronoi cells of a jittered grid of seeds.
// A crack wave runs out from the impact over every cell edge.
// Seeds clump into blocks; each block falls as one body.
function craze(cx: number, cy: number, t0: number, cap: number) {
  const n0 = cap < CAPS ? 900 : 1500, c = Math.sqrt((PW * PH) / n0);
  const nx = Math.max(4, Math.round(PW / c)), ny = Math.max(4, Math.round(PH / c)), cw = PW / nx, ch = PH / ny;
  const hx = PW / 2, hy = PH / 2, N = nx * ny, SX = new Float64Array(N), SY = new Float64Array(N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    SX[j * nx + i] = -hx + (i + 0.5 + rnd(-0.42, 0.42)) * cw;
    SY[j * nx + i] = -hy + (j + 0.5 + rnd(-0.42, 0.42)) * ch;
  }
  // Points closer than TOL are one vertex, so neighbours share corners.
  const TOL = 1e-7, CELL = 1e-6, grid = new Map<number, number[]>(), VX: number[] = [], VY: number[] = [];
  const vid = (x: number, y: number) => {
    const gx = Math.round(x / CELL), gy = Math.round(y / CELL);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const g = grid.get((gx + a) * 4e7 + gy + b);
      if (g) for (const v of g) if (Math.abs(VX[v] - x) < TOL && Math.abs(VY[v] - y) < TOL) return v;
    }
    const v = VX.length, key = gx * 4e7 + gy;
    VX.push(x);
    VY.push(y);
    if (grid.has(key)) grid.get(key)!.push(v); else grid.set(key, [v]);
    return v;
  };
  // Keep the part of polygon P where a·x + b·y ≤ k.
  const clip = (P: Vec2[], a: number, b: number, k: number) => {
    const out: Vec2[] = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], d1 = a * p[0] + b * p[1] - k, d2 = a * q[0] + b * q[1] - k;
      if (d1 <= 0) out.push(p);
      if ((d1 < 0 && d2 > 0) || (d1 > 0 && d2 < 0)) { const f = d1 / (d1 - d2); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
    }
    return out;
  };
  // Each cell: a box, cut by the bisector to each near seed.
  const cellV: number[][] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, px = SX[k], py = SY[k];
    const x0 = Math.max(-hx, px - 2.5 * cw), x1 = Math.min(hx, px + 2.5 * cw), y0 = Math.max(-hy, py - 2.5 * ch), y1 = Math.min(hy, py + 2.5 * ch);
    let P: Vec2[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    for (let b = Math.max(0, j - 2); b <= Math.min(ny - 1, j + 2); b++) for (let a = Math.max(0, i - 2); a <= Math.min(nx - 1, i + 2); a++) {
      const m = b * nx + a;
      if (m === k) continue;
      P = clip(P, SX[m] - px, SY[m] - py, (SX[m] ** 2 + SY[m] ** 2 - px * px - py * py) / 2);
    }
    const ids: number[] = [];
    for (const [x, y] of P) { const v = vid(x, y); if (ids[ids.length - 1] !== v) ids.push(v); }
    while (ids.length > 1 && ids[0] === ids[ids.length - 1]) ids.pop();
    cellV.push(ids);
  }
  // Cracks run along every cell edge inside the pane.
  const far = Math.max(...[[-hx, -hy], [hx, -hy], [-hx, hy], [hx, hy]].map(([x, y]) => Math.hypot(x - cx, y - cy)));
  const waveT = reduce ? 0.1 : 0.26, speed = far / waveT;
  const tAt = (x: number, y: number) => t0 + Math.hypot(x - cx, y - cy) / speed;
  const onRim = (u: number, v: number) => (Math.abs(VX[u] - VX[v]) < TOL && Math.abs(Math.abs(VX[u]) - hx) < TOL) || (Math.abs(VY[u] - VY[v]) < TOL && Math.abs(Math.abs(VY[u]) - hy) < TOL);
  const drawn = new Set<number>(), first = segs.length;
  cellV.forEach((ids, k) => {
    for (let e = 0; e < ids.length; e++) {
      const u = ids[e], v = ids[(e + 1) % ids.length], key = u < v ? u * 1e6 + v : v * 1e6 + u;
      if (drawn.has(key) || onRim(u, v)) continue;
      drawn.add(key);
      addSeg(VX[u], VY[u], VX[v], VY[v], tAt(VX[u], VY[u]), tAt(VX[v], VY[v]), 0);
    }
    // Near the impact each die splits again, into wedges.
    if (Math.hypot(SX[k] - cx, SY[k] - cy) < S * 0.12) {
      for (const u of ids) addSeg(SX[k], SY[k], VX[u], VY[u], tAt(SX[k], SY[k]), tAt(VX[u], VY[u]), 0);
    }
  });
  // The fine net glints less than a running crack.
  for (let i = first; i < segs.length; i++) segs[i].g *= 0.5;
  // The outline of a set of cells: edges that no neighbour cancels.
  const outline = (list: number[]) => {
    const dir = new Map<number, Vec2>();
    for (const k of list) {
      const ids = cellV[k];
      for (let e = 0; e < ids.length; e++) {
        const u = ids[e], v = ids[(e + 1) % ids.length];
        if (dir.has(v * 1e6 + u)) dir.delete(v * 1e6 + u); else dir.set(u * 1e6 + v, [u, v]);
      }
    }
    const next = new Map<number, number>();
    for (const [u, v] of dir.values()) { if (next.has(u)) return null; next.set(u, v); }
    const start = next.keys().next().value, p: number[] = [];
    let u: number | undefined = start;
    do { p.push(VX[u!], VY[u!]); u = next.get(u!); } while (u !== undefined && u !== start && p.length <= 2 * next.size);
    return u === start && p.length === 2 * next.size ? p : null;
  };
  const cellPoly = (k: number) => cellV[k].flatMap(v => [VX[v], VY[v]]);
  // Blocks tile the seed grid: single dice near the impact, bigger far off.
  const own = new Uint8Array(N);
  let polys: number[][] = [];
  for (let bias = 0; bias < 4; bias++) {
    own.fill(0);
    polys = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (own[j * nx + i]) continue;
      const d = Math.hypot(SX[j * nx + i] - cx, SY[j * nx + i] - cy) / S;
      const mx = 1 + Math.min(2 + bias, Math.floor(d * 3.2 + bias + Math.random() * 1.2));
      let w = Math.min(nx - i, 1 + Math.floor(Math.random() * mx)), h = Math.min(ny - j, 1 + Math.floor(Math.random() * mx));
      const free = (w2: number, h2: number) => { for (let b = j; b < j + h2; b++) for (let a = i; a < i + w2; a++) if (own[b * nx + a]) return false; return true; };
      while (w > 1 && !free(w, 1)) w--;
      while (h > 1 && !free(w, h)) h--;
      const list: number[] = [];
      for (let b = j; b < j + h; b++) for (let a = i; a < i + w; a++) { own[b * nx + a] = 1; list.push(b * nx + a); }
      const p = list.length > 1 ? outline(list) : null;
      // A block whose outline will not close falls as single dice.
      if (p) polys.push(p); else for (const k of list) polys.push(cellPoly(k));
    }
    if (polys.length <= cap) break;
  }
  return { polys, end: t0 + waveT };
}
// Seeds on a jittered grid, in pane units 0 to 1, with a colour each.
function makeCells() {
  let sd = 7;
  const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const cols = Math.max(3, Math.round(Math.sqrt((NCELL * PW) / PH))), rows = Math.floor(NCELL / cols);
  cellSeeds = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) cellSeeds.push([(i + 0.5 + (r() - 0.5) * 0.7) / cols, (j + 0.5 + (r() - 0.5) * 0.7) / rows, Math.floor(r() * 6)]);
  while (cellSeeds.length < NCELL) cellSeeds.push([99, 99, 0]);
}
// The came: each cell's Voronoi outline, shared edges once.
function addCame() {
  came.length = 0;
  if (glass !== 'stained') return;
  const hx = PW / 2, hy = PH / 2, P: Vec2[] = cellSeeds.filter(c => c[0] < 2).map(([u, v]) => [(u - 0.5) * PW, (v - 0.5) * PH]);
  const clip = (Q: Vec2[], a: number, b: number, k: number) => {
    const o: Vec2[] = [];
    for (let i = 0; i < Q.length; i++) {
      const p = Q[i], q = Q[(i + 1) % Q.length], d1 = a * p[0] + b * p[1] - k, d2 = a * q[0] + b * q[1] - k;
      if (d1 <= 0) o.push(p);
      if ((d1 < 0 && d2 > 0) || (d1 > 0 && d2 < 0)) { const f = d1 / (d1 - d2); o.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
    }
    return o;
  };
  const seen = new Set<string>(), key = (x: number, y: number) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)}`;
  for (const [px, py] of P) {
    let Q: Vec2[] = [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]];
    for (const [qx, qy] of P) if (qx !== px || qy !== py) Q = clip(Q, qx - px, qy - py, (qx * qx + qy * qy - px * px - py * py) / 2);
    for (let i = 0; i < Q.length; i++) {
      const [ax, ay] = Q[i], [bx, by] = Q[(i + 1) % Q.length];
      // Edges on the frame and edges seen twice add nothing.
      if ((Math.abs(ax - bx) < 1e-7 && Math.abs(Math.abs(ax) - hx) < 1e-7) || (Math.abs(ay - by) < 1e-7 && Math.abs(Math.abs(ay) - hy) < 1e-7)) continue;
      const k = [key(ax, ay), key(bx, by)].sort().join('|');
      if (seen.has(k) || Math.hypot(bx - ax, by - ay) < 1e-6) continue;
      seen.add(k);
      addSeg(ax, ay, bx, by, 0, 0, 0, true);
    }
  }
}
// At the burst, every open end runs to the next crack.
function extend(t: number) {
  const now = () => 0;
  for (const [x, y, dir] of tips.splice(0)) grow(x, y, dir, 99, t, now, 0.9, 0.12, null);
}

/* ---------- shards: faces of the crack graph ---------- */
// Segments split wherever they cross.
// Each face is walked counter-clockwise around the graph.
function arrange() {
  const hx = PW / 2, hy = PH / 2;
  const L: Vec4[] = [[-hx, -hy, hx, -hy], [hx, -hy, hx, hy], [hx, hy, -hx, hy], [-hx, hy, -hx, -hy]];
  for (const s of segs) L.push([s.ax, s.ay, s.bx, s.by]);
  for (const s of came) L.push([s.ax, s.ay, s.bx, s.by]);
  const n = L.length, cuts = L.map(() => [0, 1]);
  const order = [...Array(n).keys()].sort((i, j) => Math.min(L[i][0], L[i][2]) - Math.min(L[j][0], L[j][2]));
  for (let ii = 0; ii < n; ii++) {
    const a = L[order[ii]], ax1 = Math.max(a[0], a[2]), ay0 = Math.min(a[1], a[3]), ay1 = Math.max(a[1], a[3]);
    const rx = a[2] - a[0], ry = a[3] - a[1];
    for (let jj = ii + 1; jj < n; jj++) {
      const b = L[order[jj]];
      if (Math.min(b[0], b[2]) > ax1 + 1e-9) break;
      if (Math.min(b[1], b[3]) > ay1 + 1e-9 || Math.max(b[1], b[3]) < ay0 - 1e-9) continue;
      const sx = b[2] - b[0], sy = b[3] - b[1], den = rx * sy - ry * sx;
      if (Math.abs(den) < 1e-14) continue;
      const wx = b[0] - a[0], wy = b[1] - a[1], t = (wx * sy - wy * sx) / den, u = (wx * ry - wy * rx) / den;
      const et = 1e-7 / (Math.hypot(rx, ry) || 1), eu = 1e-7 / (Math.hypot(sx, sy) || 1);
      if (t < -et || t > 1 + et || u < -eu || u > 1 + eu) continue;
      cuts[order[ii]].push(clamp(t));
      cuts[order[jj]].push(clamp(u));
    }
  }
  // Points closer than TOL are one vertex.
  const TOL = 2e-6, CELL = 1e-5, grid = new Map<number, number[]>(), VX: number[] = [], VY: number[] = [];
  const vid = (x: number, y: number) => {
    const gx = Math.round(x / CELL), gy = Math.round(y / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const c = grid.get((gx + i) * 4e6 + gy + j);
      if (c) for (const v of c) if (Math.abs(VX[v] - x) < TOL && Math.abs(VY[v] - y) < TOL) return v;
    }
    const v = VX.length, k = gx * 4e6 + gy;
    VX.push(x);
    VY.push(y);
    if (grid.has(k)) grid.get(k)!.push(v); else grid.set(k, [v]);
    return v;
  };
  const adj: number[][] = [], edges = new Set<number>();
  const link = (u: number, v: number) => {
    if (u === v) return;
    const k = u < v ? u * 1e6 + v : v * 1e6 + u;
    if (edges.has(k)) return;
    edges.add(k);
    (adj[u] ||= []).push(v);
    (adj[v] ||= []).push(u);
  };
  L.forEach((s, i) => {
    const c = cuts[i].sort((p, q) => p - q);
    let prev = vid(s[0], s[1]);
    for (let k = 1; k < c.length; k++) {
      if (c[k] - c[k - 1] < 1e-9 && k < c.length - 1) continue;
      const v = vid(lerp(s[0], s[2], c[k]), lerp(s[1], s[3], c[k]));
      link(prev, v);
      prev = v;
    }
  });
  // Dead ends bound no face.
  const nv = VX.length, deg = new Int32Array(nv), gone = new Uint8Array(nv), stack: number[] = [];
  for (let v = 0; v < nv; v++) { deg[v] = adj[v] ? adj[v].length : 0; if (deg[v] === 1) stack.push(v); }
  while (stack.length) {
    const v = stack.pop()!;
    if (gone[v] || deg[v] !== 1) continue;
    gone[v] = 1;
    deg[v] = 0;
    for (const u of adj[v]) if (!gone[u]) { deg[u]--; if (deg[u] === 1) stack.push(u); }
  }
  // Neighbours sorted by angle, counter-clockwise.
  const nb: number[][] = [];
  for (let v = 0; v < nv; v++) {
    if (gone[v] || !adj[v]) continue;
    nb[v] = adj[v].filter(u => !gone[u]).sort((p, q) => Math.atan2(VY[p] - VY[v], VX[p] - VX[v]) - Math.atan2(VY[q] - VY[v], VX[q] - VX[v]));
  }
  const seen = new Set<number>(), polys: number[][] = [];
  for (let u = 0; u < nv; u++) {
    if (!nb[u]) continue;
    for (const v0 of nb[u]) {
      if (seen.has(u * 1e6 + v0)) continue;
      const poly: number[] = [];
      let a = u, b = v0, guard = 0, area = 0;
      do {
        seen.add(a * 1e6 + b);
        poly.push(VX[a], VY[a]);
        area += VX[a] * VY[b] - VX[b] * VY[a];
        const l = nb[b], i = l.indexOf(a), c = l[(i - 1 + l.length) % l.length];
        a = b;
        b = c;
      } while ((a !== u || b !== v0) && ++guard < 20000);
      if (area > 2e-6 && guard < 20000) polys.push(poly);
    }
  }
  return polys;
}
const polyArea = (p: number[]) => { let a = 0; for (let i = 0, n = p.length; i < n; i += 2) { const j = (i + 2) % n; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a / 2; };
// Big faces get hidden cracks of their own before they fall.
function splitBig(polys: number[][], t: number, amax: number) {
  let added = 0;
  for (const p of polys) {
    const area = polyArea(p);
    if (area < amax) continue;
    const pts: THREE_NS.Vector2[] = [];
    for (let i = 0; i < p.length; i += 2) pts.push(new THREE.Vector2(p[i], p[i + 1]));
    const tris = THREE.ShapeUtils.triangulateShape(pts, []);
    const cuts = Math.min(5, Math.ceil(Math.log2(area / amax)));
    for (let c = 0; c < cuts; c++) {
      // A random inside point: a triangle by area, then a point.
      let pick = Math.random() * area, tri = tris[0];
      for (const tr of tris) {
        const [A, B, C] = tr.map(i => pts[i]);
        pick -= Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2;
        if (pick <= 0) { tri = tr; break; }
      }
      let u = Math.random(), v = Math.random();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const [A, B, C] = tri.map(i => pts[i]);
      const x = A.x + (B.x - A.x) * u + (C.x - A.x) * v, y = A.y + (B.y - A.y) * u + (C.y - A.y) * v;
      const dir = Math.random() * Math.PI;
      grow(x, y, dir, 99, t, () => 0, 0.85, 0.1, null);
      grow(x, y, dir + Math.PI, 99, t, () => 0, 0.85, 0.1, null);
      added++;
    }
  }
  return added;
}

/* ---------- shard bodies: rigid plates over a height field ---------- */
// Contacts are solved on velocity, with accumulated impulses.
// A thin skin catches a contact one step before it touches.
const H = 1 / 240, REC = 4, CAP = 720, HS = 0.012, MU = 0.5, ITER = 5, SKIN = 0.003, SLOP = 0.0006;
let bodies: Body[] = [], frames: Float32Array[] = [], sim: SimState | null = null, hf: HeightField | null = null;
// Floor bounds, set when the camera is fitted.
let XB = 2, ZMAX = 0.6, Z0 = -0.4;
const qrot = <T extends number[] | Float64Array>(q: Vec4, x: number, y: number, z: number, o: T, k = 0): T => {
  const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
  const cx = qy * z - qz * y + qw * x, cy = qz * x - qx * z + qw * y, cz = qx * y - qy * x + qw * z;
  o[k] = x + 2 * (qy * cz - qz * cy);
  o[k + 1] = y + 2 * (qz * cx - qx * cz);
  o[k + 2] = z + 2 * (qx * cy - qy * cx);
  return o;
};
const tv: Vec3 = [0, 0, 0], kv: Vec3 = [0, 0, 0], pv: Vec3 = [0, 0, 0];
// The world inverse inertia is R·diag(ii)·Rᵀ, built once per step.
function inertia(b: Body | BrickBody) {
  const [x, y, z, w] = b.q, I = b.iw, d = b.ii;
  const R = [
    1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y),
  ];
  for (let i = 0; i < 3; i++) for (let j = i; j < 3; j++) {
    I[3 * i + j] = I[3 * j + i] = R[3 * i] * d[0] * R[3 * j] + R[3 * i + 1] * d[1] * R[3 * j + 1] + R[3 * i + 2] * d[2] * R[3 * j + 2];
  }
}
function iinv(b: Body | BrickBody, x: number, y: number, z: number, o: Vec3) {
  const I = b.iw;
  o[0] = I[0] * x + I[1] * y + I[2] * z;
  o[1] = I[3] * x + I[4] * y + I[5] * z;
  o[2] = I[6] * x + I[7] * y + I[8] * z;
  return o;
}
// Effective mass along n at arm r: 1/m + (r×n)·I⁻¹(r×n).
function kOf(b: Body | BrickBody, rx: number, ry: number, rz: number, nx: number, ny: number, nz: number) {
  const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx;
  iinv(b, cx, cy, cz, kv);
  return b.im + cx * kv[0] + cy * kv[1] + cz * kv[2];
}
function hfInit() {
  const nx = Math.ceil((2 * XB) / HS), nz = Math.ceil((ZMAX - Z0) / HS);
  hf = { nx, nz, h: new Float32Array(nx * nz) };
  // The frame's bottom bar is a sill shards can land on.
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = -XB + (i + 0.5) * HS, z = Z0 + (j + 0.5) * HS;
    if (Math.abs(x) <= FW / 2 && Math.abs(z) <= FD / 2) hf.h[j * nx + i] = FB;
  }
}
const cellH = (i: number, j: number) => (i < 0 || j < 0 || i >= hf!.nx || j >= hf!.nz ? 0 : hf!.h[j * hf!.nx + i]);
// Bilinear reads keep cell edges from rocking small shards.
function ground(x: number, z: number) {
  const u = (x + XB) / HS - 0.5, w = (z - Z0) / HS - 0.5, i = Math.floor(u), j = Math.floor(w), fu = u - i, fw = w - j;
  const a = cellH(i, j) + (cellH(i + 1, j) - cellH(i, j)) * fu, b = cellH(i, j + 1) + (cellH(i + 1, j + 1) - cellH(i, j + 1)) * fu;
  return a + (b - a) * fw;
}
// A resting shard raises the floor under its outline.
function stamp(b: Body) {
  const n = b.poly.length / 2, W = new Float64Array(n * 3);
  for (let k = 0; k < n; k++) {
    qrot(b.q, b.poly[2 * k], b.poly[2 * k + 1], 0, W, 3 * k);
    W[3 * k] += b.p[0]; W[3 * k + 1] += b.p[1]; W[3 * k + 2] += b.p[2];
  }
  const N = qrot(b.q, 0, 0, 1, [0, 0, 0]), flat = Math.abs(N[1]) > 0.25;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, top = -1e9;
  for (let k = 0; k < n; k++) {
    x0 = Math.min(x0, W[3 * k]); x1 = Math.max(x1, W[3 * k]);
    z0 = Math.min(z0, W[3 * k + 2]); z1 = Math.max(z1, W[3 * k + 2]);
    top = Math.max(top, W[3 * k + 1]);
  }
  const i0 = Math.max(0, Math.floor((x0 + XB) / HS)), i1 = Math.min(hf!.nx - 1, Math.floor((x1 + XB) / HS));
  const j0 = Math.max(0, Math.floor((z0 - Z0) / HS)), j1 = Math.min(hf!.nz - 1, Math.floor((z1 - Z0) / HS));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = -XB + (i + 0.5) * HS, z = Z0 + (j + 0.5) * HS;
    let inside = false;
    for (let k = 0, m = n - 1; k < n; m = k++) {
      const zk = W[3 * k + 2], zm = W[3 * m + 2];
      if ((zk > z) !== (zm > z) && x < ((W[3 * m] - W[3 * k]) * (z - zk)) / (zm - zk) + W[3 * k]) inside = !inside;
    }
    if (!inside) continue;
    const y = flat ? b.p[1] - (N[0] * (x - b.p[0]) + N[2] * (z - b.p[2])) / N[1] + T / (2 * Math.abs(N[1])) : top;
    const c = j * hf!.nx + i;
    if (y > hf!.h[c]) hf!.h[c] = Math.min(y, top + T);
  }
}
// A pool of contacts, refilled for each body each step.
const CT: Contact[] = Array.from({ length: 96 }, () => ({ rx: 0, ry: 0, rz: 0, nx: 0, ny: 0, nz: 0, d: 0, kn: 1, kt: 1, tgt: 0, jn: 0, jx: 0, jy: 0, jz: 0 }));
let nCT = 0;
function contact(b: Body | BrickBody, rx: number, ry: number, rz: number, nx: number, ny: number, nz: number, d: number) {
  if (nCT >= CT.length) return;
  const c = CT[nCT++];
  c.rx = rx; c.ry = ry; c.rz = rz; c.nx = nx; c.ny = ny; c.nz = nz; c.d = d;
  c.jn = c.jx = c.jy = c.jz = 0;
  c.kn = kOf(b, rx, ry, rz, nx, ny, nz);
}
function pointVel(b: Body | BrickBody, c: Contact) {
  const v = b.v, w = b.w;
  pv[0] = v[0] + w[1] * c.rz - w[2] * c.ry;
  pv[1] = v[1] + w[2] * c.rx - w[0] * c.rz;
  pv[2] = v[2] + w[0] * c.ry - w[1] * c.rx;
  return pv[0] * c.nx + pv[1] * c.ny + pv[2] * c.nz;
}
function push(b: Body | BrickBody, c: Contact, jx: number, jy: number, jz: number) {
  const v = b.v, w = b.w;
  v[0] += jx * b.im; v[1] += jy * b.im; v[2] += jz * b.im;
  iinv(b, c.ry * jz - c.rz * jy, c.rz * jx - c.rx * jz, c.rx * jy - c.ry * jx, kv);
  w[0] += kv[0]; w[1] += kv[1]; w[2] += kv[2];
}
// The solver returns the hardest landing speed, for the sound.
function solve(b: Body | BrickBody) {
  let hit = 0;
  for (let i = 0; i < nCT; i++) {
    const c = CT[i], vn = pointVel(b, c);
    // A gap may close this step, but no more.
    c.tgt = c.d > 0 ? -c.d / H : 0;
    // A hard landing bounces a little.
    if (-vn * H >= c.d) {
      hit = Math.max(hit, -vn);
      if (vn < -1.1) c.tgt = -0.28 * vn;
    }
    const tx = pv[0] - c.nx * vn, ty = pv[1] - c.ny * vn, tz = pv[2] - c.nz * vn, ts = Math.hypot(tx, ty, tz);
    c.kt = ts > 1e-6 ? kOf(b, c.rx, c.ry, c.rz, tx / ts, ty / ts, tz / ts) : c.kn;
  }
  for (let it = 0; it < ITER; it++) {
    for (let i = 0; i < nCT; i++) {
      const c = CT[i];
      let vn = pointVel(b, c);
      const jn = Math.max(c.jn + (c.tgt - vn) / c.kn, 0), dj = jn - c.jn;
      c.jn = jn;
      if (dj) push(b, c, c.nx * dj, c.ny * dj, c.nz * dj);
      // Friction cancels the slide, inside the cone.
      vn = pointVel(b, c);
      const ox = c.jx, oy = c.jy, oz = c.jz;
      let ax = ox - (pv[0] - c.nx * vn) / c.kt, ay = oy - (pv[1] - c.ny * vn) / c.kt, az = oz - (pv[2] - c.nz * vn) / c.kt;
      const lim = MU * c.jn, al = Math.hypot(ax, ay, az);
      if (al > lim) { const k = lim / al; ax *= k; ay *= k; az *= k; }
      c.jx = ax; c.jy = ay; c.jz = az;
      push(b, c, ax - ox, ay - oy, az - oz);
    }
  }
  return hit;
}
const grav = () => (reduce ? 17 : 8.4);
function substep() {
  const g = grav(), now = sim!.t;
  let moving = 0;
  for (const b of bodies) {
    if (b.sleep || b.hang) continue;
    moving++;
    if (now < b.rel) continue;
    if (b.sweep) {
      b.p[0] += H*b.sweep;
      b.p[1] -= H*.6;
      if (Math.abs(b.p[0])>XB+b.size || b.p[1]<-b.size) b.sleep=true;
    } else if (tool==='magnet' && using) {
      const a = now*4 + b.cx*31 + b.cy*15, r = .07+.25*Math.abs(Math.sin(b.cy*21));
      const target = [using.at.x+Math.sin(a)*r,1+using.at.y+Math.cos(a)*r,.23+.12*Math.sin(b.cx*20)];
      for(let j=0;j<3;j++) {
        b.v[j] += ((target[j]-b.p[j])*95-b.v[j]*13)*H;
        b.p[j] += b.v[j]*H;
      }
    } else stepBody(b, glass==='molten' ? g*.36 : g, now);
  }
  sim!.t += H;
  return moving;
}
// One body, one step: gravity, contacts, damping, sleep.
function stepBody(b: Body | BrickBody, g: number, now: number) {
  const p = b.p, q = b.q, v = b.v, w = b.w;
  v[1] -= g * H;
  inertia(b);
  // Contacts: hull points near the floor or a wall.
  // The skin grows with speed, so fast shards never sink in.
  const skin = SKIN + (Math.hypot(v[0], v[1], v[2]) + Math.hypot(w[0], w[1], w[2]) * b.size) * H * 1.5;
  const P = b.cp, n = P.length / 3;
  let onFloor = false, py = 0, pxl = 0, pxr = 0, pzf = 0, pzb = 0;
  nCT = 0;
  for (let k = 0; k < n; k++) {
    qrot(q, P[3 * k], P[3 * k + 1], P[3 * k + 2], tv);
    const rx = tv[0], ry = tv[1], rz = tv[2], x = rx + p[0], y = ry + p[1], z = rz + p[2];
    const d = y - ground(x, z);
    if (d < skin) { contact(b, rx, ry, rz, 0, 1, 0, d); onFloor = true; py = Math.max(py, -d); }
    if (x < -XB + skin) { contact(b, rx, ry, rz, 1, 0, 0, x + XB); pxl = Math.max(pxl, -XB - x); }
    if (x > XB - skin) { contact(b, rx, ry, rz, -1, 0, 0, XB - x); pxr = Math.max(pxr, x - XB); }
    if (z > ZMAX - skin) { contact(b, rx, ry, rz, 0, 0, -1, ZMAX - z); pzf = Math.max(pzf, z - ZMAX); }
    if (z < Z0 + skin) { contact(b, rx, ry, rz, 0, 0, 1, z - Z0); pzb = Math.max(pzb, Z0 - z); }
  }
  const hit = nCT ? solve(b) : 0;
  if (hit > 0.6 && now - b.hit > 0.05) { b.hit = now; if (b.brick) thudSound(p[0] / XB, hit / 4); else tinkle(b.size, hit, p[0] / XB); }
  // Contact damping: rocking dies quickly, slow shards settle.
  if (onFloor) {
    const s2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, w2 = w[0] ** 2 + w[1] ** 2 + w[2] ** 2;
    const kl = Math.exp(-(s2 < 0.04 ? 9 : 1.2) * H), ka = Math.exp(-(w2 < 4 ? 14 : 5) * H);
    v[0] *= kl; v[1] *= kl; v[2] *= kl;
    w[0] *= ka; w[1] *= ka; w[2] *= ka;
  }
  p[0] += v[0] * H; p[1] += v[1] * H; p[2] += v[2] * H;
  // Spin advances the orientation, renormalised each step.
  const dx = 0.5 * H * (w[0] * q[3] + w[1] * q[2] - w[2] * q[1]), dy = 0.5 * H * (w[1] * q[3] + w[2] * q[0] - w[0] * q[2]);
  const dz = 0.5 * H * (w[2] * q[3] + w[0] * q[1] - w[1] * q[0]), dw = -0.5 * H * (w[0] * q[0] + w[1] * q[1] + w[2] * q[2]);
  q[0] += dx; q[1] += dy; q[2] += dz; q[3] += dw;
  const ql = Math.hypot(q[0], q[1], q[2], q[3]);
  q[0] /= ql; q[1] /= ql; q[2] /= ql; q[3] /= ql;
  // Overlap eases out by position alone, so it adds no speed.
  const ease = (e: number) => (e > SLOP ? Math.min(e - SLOP, 0.006) * 0.35 : 0);
  p[1] += ease(py);
  p[0] += ease(pxl) - ease(pxr);
  p[2] += ease(pzb) - ease(pzf);
  // A shard sleeps once it rests or has lain long enough.
  const s2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, w2 = w[0] ** 2 + w[1] ** 2 + w[2] ** 2;
  b.still = onFloor && s2 < 0.006 && w2 < 0.6 ? b.still + H : 0;
  if (onFloor) b.lain += H;
  if (b.still > 0.1 || (b.lain > 2.2 && s2 < 0.09 && w2 < 2) || now - b.rel > 6) {
    b.sleep = true;
    v.fill(0);
    w.fill(0);
    if (!b.brick) stamp(b);
  }
}
function record() {
  // Keep the live pose at the end even after a long magnet gesture.
  if (frames.length >= CAP) frames.pop();
  const f = new Float32Array(bodies.length * 7);
  bodies.forEach((b, i) => { f.set(b.p, i * 7); f.set(b.q, i * 7 + 3); });
  frames.push(f);
}
// Playback reads recorded frames, blending between neighbours.
function applyFrame(s: number) {
  const i0 = Math.floor(s), i1 = Math.min(frames.length - 1, i0 + 1), f = s - i0, A = frames[i0], B = frames[i1];
  bodies.forEach((b, i) => {
    const o = i * 7, sg = A[o + 3] * B[o + 3] + A[o + 4] * B[o + 4] + A[o + 5] * B[o + 5] + A[o + 6] * B[o + 6] < 0 ? -1 : 1;
    for (let k = 0; k < 3; k++) b.p[k] = lerp(A[o + k], B[o + k], f);
    for (let k = 0; k < 4; k++) b.q[k] = lerp(A[o + 3 + k], sg * B[o + 3 + k], f);
    const ql = Math.hypot(...b.q);
    for (let k = 0; k < 4; k++) b.q[k] /= ql;
  });
}
function stepSim(dt: number) {
  sim!.acc += dt;
  const n = Math.min(8, Math.floor(sim!.acc / H));
  sim!.acc = n === 8 ? 0 : sim!.acc - n * H;
  let moving = 1;
  for (let k = 0; k < n && moving; k++) {
    moving = substep();
    if (++sim!.steps % REC === 0) record();
  }
  if (!moving) { record(); sim!.active = false; }
}

/* ---------- shaders ---------- */
// Stained glass: seed count for the cells.
const NCELL = 44;
const DITHER = `float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;
const GLASS_FS = `
uniform float uFinish, uStretch;
uniform sampler2D tGold;
uniform vec3 uWave;
uniform mat4 projectionMatrix;
uniform sampler2D tBack, tCrack;
uniform samplerCube tEnv;
uniform vec2 uRes, uTexel, uPane;
uniform vec4 uBoxA, uBoxB;
uniform vec3 uKey, uAbs, uFlashC;
uniform vec4 uFlash;
uniform vec2 uFlashS;
uniform float uRefr, uOpacity, uCrackK, uEdge, uEnvI, uWallZ, uLine, uDisp, uBend, uQuench, uReed, uDich, uArmor, uStain, uRice;
uniform vec3 uCells[${NCELL}], uPal[6];
varying vec3 vWorld, vNormal;
varying vec2 vPuv;
varying float vSide, vFade;
${DITHER}
// A softbox panel with soft edges, cut by mullions into cells.
float panel(vec2 q, vec4 b, float cols) {
  vec2 d = abs(q - b.xy) - b.zw;
  float m = 1.0 - smoothstep(-0.004, 0.004, max(d.x, d.y));
  vec2 cell = 2.0 * b.zw / vec2(cols, 3.0);
  vec2 f = (0.5 - abs(fract((q - b.xy + b.zw) / cell) - 0.5)) * cell;
  return m * smoothstep(0.0022, 0.0042, min(f.x, f.y));
}
// Two softboxes hang behind the viewer.
vec3 studio(vec3 R) {
  vec2 q = R.xy / max(R.z, 0.05);
  return uKey * smoothstep(0.05, 0.3, R.z) * (panel(q, uBoxA, 2.0) + 0.6 * panel(q, uBoxB, 1.0));
}
void main() {
  vec3 N0 = normalize(vNormal);
  if (!gl_FrontFacing) N0 = -N0;
  vec3 V = normalize(cameraPosition - vWorld);
  // Crack field: ridge in R, cut gap in G, lit edge in B.
  vec4 ck4 = texture2D(tCrack, vPuv);
  vec3 ck = ck4.rgb * uCrackK;
  float hole = ck4.a * uCrackK * (1.0 - vSide);
  vec2 cg = vec2(
    texture2D(tCrack, vPuv + vec2(uTexel.x, 0.0)).r - texture2D(tCrack, vPuv - vec2(uTexel.x, 0.0)).r,
    texture2D(tCrack, vPuv + vec2(0.0, uTexel.y)).r - texture2D(tCrack, vPuv - vec2(0.0, uTexel.y)).r) * uCrackK;
  // Reeded glass: vertical flutes, each a shallow half cylinder.
  float fl = (fract(vPuv.x * uPane.x / 0.055) - 0.5) * uReed * (1.0 - vSide);
  // Stained glass: the nearest seed picks the colour; lead runs on the cell edges.
  vec3 stain = vec3(1.0);
  float lead = 0.0, cid = 0.0;
  vec2 tilt = vec2(0.0);
  if (uStain > 0.0) {
    vec2 q = vPuv * uPane, c1 = vec2(1e3), c2 = vec2(1e3);
    float d1 = 1e9, d2 = 1e9;
    for (int i = 0; i < ${NCELL}; i++) {
      vec2 c = uCells[i].xy * uPane;
      float d = dot(q - c, q - c);
      if (d < d1) { d2 = d1; c2 = c1; d1 = d; c1 = c; cid = uCells[i].z; }
      else if (d < d2) { d2 = d; c2 = c; }
    }
    // Distance to the bisector between the two nearest seeds.
    float e = dot(q - 0.5 * (c1 + c2), normalize(c1 - c2)), ea = fwidth(e);
    lead = (1.0 - smoothstep(0.008 - ea, 0.008 + ea, e)) * uStain;
    for (int k = 0; k < 6; k++) if (float(k) == cid) stain = mix(vec3(1.0), uPal[k], uStain);
    // Each piece sits at its own slight tilt and has its own ripple.
    tilt = (vec2(fract(cid * 0.37 + c1.x * 3.1), fract(c1.y * 5.3 + 0.2)) - 0.5) * 0.06 * uStain;
    tilt += vec2(sin(q.y * 23.0 + c1.x * 9.0) + 0.6 * sin(q.x * 31.0 + q.y * 11.0), sin(q.x * 19.0 - c1.y * 7.0) + 0.6 * sin(q.y * 29.0 - q.x * 13.0)) * 0.004 * uStain;
  }
  // Cracks tilt the surface beside them, so reflections break there.
  vec3 N = normalize(N0 + vec3(cg * uBend * (1.0 - vSide) + vec2(fl * 1.6, 0.0) + tilt * (1.0 - vSide), 0.0));
  float cosT = clamp(dot(N, V), 0.0, 1.0);
  // Float glass is never quite flat.
  vec2 wav = vec2(sin(vPuv.y * 23.0 + vPuv.x * 5.0), sin(vPuv.x * 17.0 - vPuv.y * 7.0)) * 0.006;
  vec3 Nv = normalize((viewMatrix * vec4(N0, 0.0)).xyz);
  vec2 suv = gl_FragCoord.xy / uRes;
  float wave = abs(length((vPuv - .5) * uPane - uWave.xy) - uWave.z);
  float ripple = (1.0 - smoothstep(.0,.04,wave)) * (1.0-smoothstep(.55,1.6,uWave.z));
  vec2 off = -(Nv.xy * (1.0 + vSide * 2.0) + wav) * uRefr + cg * 30.0 / uRes;
  off += ripple * .028 * normalize(vPuv - .5 - uWave.xy/uPane + .00001);
  if (uFinish == 4.) off += wav * (3. + 18.*uStretch);
  // Each flute bends the city sideways and repeats it.
  off.x -= fl * 0.05;
  off -= tilt * 0.35;
  // Sugar glass is cast sugar: it ripples more than float glass.
  off += vec2(sin(vPuv.y * 31.0 + vPuv.x * 9.0), sin(vPuv.x * 27.0 - vPuv.y * 13.0)) * 0.007 * uRice;
  // Dispersion: red bends least, blue bends most.
  vec2 dsp = off * uDisp;
  vec3 back = vec3(texture2D(tBack, suv + off - dsp).r, texture2D(tBack, suv + off).g, texture2D(tBack, suv + off + dsp).b);
  // Sugar is faintly cloudy: the view softens and a milky haze lifts it.
  if (uRice > 0.0) {
    vec3 soft = (texture2D(tBack, suv + off + vec2(0.005, 0.002)).rgb + texture2D(tBack, suv + off - vec2(0.002, 0.005)).rgb + texture2D(tBack, suv + off + vec2(-0.004, 0.004)).rgb) / 3.0;
    back = mix(back, (back + 2.0 * soft) / 3.0, uRice) + vec3(0.03, 0.026, 0.018) * uRice;
  }
  // Coloured glass passes its own hue and glows faintly with scattered light.
  back = mix(back, back * stain * 1.5 + stain * 0.03, uStain);
  // Light through glass turns green with path length.
  // Side walls are the longest paths.
  float rim = min(min(vPuv.x, 1.0 - vPuv.x) * uPane.x, min(vPuv.y, 1.0 - vPuv.y) * uPane.y);
  float path = mix(1.0 / max(cosT, 0.2), 20.0, vSide) + ck.r * 5.0 + uEdge * 14.0 * smoothstep(mix(0.035, 0.1, uArmor), 0.0, rim) + uArmor * 1.6;
  vec3 tint = exp(-uAbs * path);
  float F = max(0.04 + 0.96 * pow(1.0 - cosT, 5.0), vSide * 0.2);
  vec3 R = reflect(-V, N);
  vec3 env = textureCube(tEnv, R).rgb * uEnvI + studio(R);
  // Armored glass is many layers: each inner face adds a faint ghost.
  env += uArmor * 0.45 * studio(R + vec3(0.0, 0.012, 0.0));
  // Reflections aimed at the back wall pick up its colours.
  if (R.z < -0.02) {
    vec4 c = projectionMatrix * viewMatrix * vec4(vWorld + R * ((uWallZ - vWorld.z) / R.z), 1.0);
    vec2 ruv = c.xy / c.w * 0.5 + 0.5;
    float k = smoothstep(-0.02, -0.25, R.z) * smoothstep(1.25, 1.0, ruv.y);
    env = mix(env, texture2D(tBack, clamp(ruv, 0.0, 1.0)).rgb * 1.15, k);
  }
  env *= mix(vec3(1.0), vec3(0.55, 1.0, 0.8), vSide);
  // Tempering leaves a lattice of quench marks, seen only in reflections.
  vec2 qm = vPuv * uPane / 0.26;
  float spots = smoothstep(0.35, 0.8, abs(sin(qm.x * 3.14159) * sin(qm.y * 3.14159)));
  env *= 1.0 - 0.4 * uQuench * spots;
  vec3 L = normalize(vec3(-0.45, 0.75, 0.5));
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 300.0) * 5.0;
  // Cracks are hard dark cut gaps with one lit edge.
  // Crack walls darken the glass beside them.
  float face = uLine * (1.0 - vSide), gap = ck.g * face, lit = ck.b * face;
  // Dichroic: a thin film reflects one colour and passes the rest.
  // A thick film turns colour quickly with angle: dents and shards shimmer.
  float sinT = sqrt(max(0.0, 1.0 - cosT * cosT)) / 1.45, cosTt = sqrt(1.0 - sinT * sinT);
  float dnm = 840.0 + 120.0 * (0.5 + 0.5 * sin(vPuv.x * 3.1 + vPuv.y * 1.7 + 0.8));
  vec3 film = sin(6.2832 * 1.45 * dnm * cosTt / vec3(640.0, 540.0, 450.0));
  film *= film;
  vec3 Fr = mix(vec3(F), 0.04 + 0.32 * film, uDich), Ft = mix(vec3(1.0 - F), 1.0 - 0.42 * film, uDich);
  vec3 col = (back * tint * Ft * (1.0 - 0.35 * ck.r * (1.0 - ck.g)) + (env + uDich * 0.04) * Fr + spec) * (1.0 - 0.93 * gap) + lit * vec3(0.9, 1.0, 0.96) * 1.5;
  // Lead came is opaque: dark grey with a dull sheen of the room.
  col = mix(col, vec3(0.016, 0.016, 0.018) + env * 0.12, lead * (1.0 - vSide));
  if (uFinish == 1.) {
    float frost = (1. - smoothstep(.01,.32,rim)) * (.46+.5*hash(floor(vPuv*uPane*400.)));
    col = mix(col,vec3(.52,.82,1.),clamp(frost + ck.r*.6 + .12,0.,.93));
  }
  if (uFinish == 2.) col = col*.18 + env*(.08+.36*film) + lit*vec3(.35,.22,.7);
  if (uFinish == 3.) {
    vec2 mirror = vec2(1.-suv.x,suv.y) + Nv.xy*.82 + cg*.09;
    col = (env*.47 + texture2D(tBack,clamp(mirror,.0,1.)).rgb*.68 + .055) * (1.-gap) + lit;
  }
  if (uFinish == 4.) col += vec3(.86,.112,.014) * (.27+.67*uStretch+ck.r+vSide);
  if (uFinish == 5.) col += film * (vSide*.76 + lit + .025);
  if (uFinish == 6.) col = mix(col,vec3(1.5,.74,.09)+spec,texture2D(tGold,vPuv).r);
  col += ripple * vec3(.36,.55,.73);
  if (uEdge == 0.) col += pow(max(0.,dot(R,normalize(vec3(.42,.55,.73)))),650.)*4.;
  // The muzzle flash is a point light, shaded on the glass.
  // Two GGX lobes: a broad bright sheen and a hot core inside it.
  if (uFlash.w > 0.0) {
    vec3 Lf = uFlash.xyz - vWorld;
    float df2 = dot(Lf, Lf);
    Lf *= inversesqrt(df2);
    vec3 Hf = normalize(Lf + V);
    float nh = max(dot(N, Hf), 0.0), nl = max(dot(N, Lf), 0.0), vh = max(dot(V, Hf), 0.0);
    float nh2 = nh * nh, a1 = 0.025, a2 = 0.0015;
    float d1 = a1 / (3.14159 * pow(nh2 * (a1 - 1.0) + 1.0, 2.0));
    float d2 = a2 / (3.14159 * pow(nh2 * (a2 - 1.0) + 1.0, 2.0));
    float fs = 0.04 + 0.96 * pow(1.0 - vh, 5.0);
    // Dichroic glass throws the flash back in its film colour.
    vec3 ftint = mix(vec3(1.0), 0.3 + 1.6 * film, uDich);
    vec3 fc = uFlashC * uFlash.w;
    col += fc * ftint * (0.3 * d1 + 0.25 * d2) * fs * nl * 25.0 / df2 * (1.0 - vSide * 0.4);
    // The glass warms a little, and crack edges flare.
    col += fc * (0.01 * (1.0 - gap) + lit * 3.0);
  }
  gl_FragColor = vec4(col, uOpacity * vFade * (1.0 - smoothstep(0.3, 0.7, hole)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
}`;
const PANE_VS = `
uniform float uStretch;
uniform vec4 uFlex;
uniform vec4 uDent[8];
uniform vec2 uPane;
uniform float uSag;
varying vec3 vWorld, vNormal;
varying vec2 vPuv;
varying float vSide, vFade;
void main() {
  // The impact dents the pane.
  // The dent's slope bends the light.
  vec3 p = position;
  vec2 d = p.xy - uFlex.xy;
  float s2 = uFlex.w * uFlex.w, g = uFlex.z * exp(-dot(d, d) / s2), z = g;
  vec2 grad = -2.0 * g * d / s2;
  // A broken laminate keeps a dent where it was struck.
  for (int i = 0; i < 8; i++) {
    vec4 D = uDent[i];
    vec2 e = p.xy - D.xy;
    float r2 = D.w * D.w, h = D.z * exp(-dot(e, e) / r2);
    z += h;
    grad -= 2.0 * h * e / r2;
  }
  // It also bows between the frame bars.
  vec2 u = 2.0 * p.xy / uPane, b = 1.0 - u * u;
  z += uSag * b.x * b.y;
  grad += uSag * vec2(-4.0 * u.x / uPane.x * b.y, -4.0 * u.y / uPane.y * b.x);
  p.z += z;
  p.y -= uStretch * b.x * b.y * (.35 + .12*sin(p.x*13.));
  vec3 n = normalize(vec3(-grad, 1.0));
  vPuv = position.xy / uPane + 0.5;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * n);
  vSide = 0.0;
  vFade = 1.0;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const SHARD_VS = `
uniform sampler2D tXf;
attribute vec2 aPuv;
attribute float aSid, aSide;
varying vec3 vWorld, vNormal;
varying vec2 vPuv;
varying float vSide, vFade;
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  // Each shard's place and turn come from a float texture.
  int i = int(aSid + 0.5) * 2;
  vec4 P = texelFetch(tXf, ivec2(i, 0), 0), Q = texelFetch(tXf, ivec2(i + 1, 0), 0);
  vWorld = qrot(Q, position) + P.xyz;
  vNormal = qrot(Q, normal);
  vPuv = aPuv;
  vSide = aSide;
  vFade = P.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`;
const CRACK_VS = `
attribute vec4 aInfo;
varying float vCross, vT, vCore, vGlint;
void main() {
  vCross = aInfo.x; vT = aInfo.y; vCore = aInfo.z; vGlint = aInfo.w;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const CRACK_FS = `
uniform float uTime;
varying float vCross, vT, vCore, vGlint;
void main() {
  if (vT > uTime) discard;
  float a = abs(vCross), ridge = (1.0 - a) * (1.0 - a), aa = 0.5 * fwidth(vCross);
  // A hard gap sits on the centre line.
  float gap = 1.0 - smoothstep(vCore - aa, vCore + aa, a);
  // One edge catches the light: the side the glint's sign names.
  float s = vCross * sign(vGlint);
  float lit = smoothstep(vCore - aa, vCore + aa, s) * (1.0 - smoothstep(vCore * 1.75 - aa, vCore * 1.75 + aa, s));
  gl_FragColor = vec4(ridge, gap, lit * abs(vGlint), 0.0);
}`;
// The muzzle flash: hard stencil rays around a round core.
const FLASH_VS = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// The muzzle flash: a blown-out globe with six faint spikes.
const FLASH_FS = `
uniform float uK, uSeed;
uniform vec3 uCore, uRay;
varying vec2 vUv;
void main() {
  vec2 q = vUv * 2.0 - 1.0;
  float r = length(q), a = atan(q.y, q.x) + uSeed * 6.28;
  float globe = exp(-r * r * 16.0);
  float spike = pow(abs(cos(a * 3.0)), 40.0) * (1.0 - smoothstep(0.1, 0.95, r));
  // A tight warm haze, so the bloom has light to spread.
  float haze = exp(-r * r * 8.0) * 0.2;
  float m = (globe * 2.4 + 0.35 * spike + haze) * (1.0 - smoothstep(0.75, 1.0, r));
  vec3 col = mix(uRay, uCore, min(1.0, globe * 1.5)) * m * uK;
  gl_FragColor = vec4(col, 1.0);
}`;
// Bullet holes: an open hole in a frosted cone of crushed glass.
// Alpha marks the hole; the glass there is gone.
const HOLE_VS = `
attribute vec4 aHole;
varying vec2 vQ;
varying float vT, vSeed, vStuck;
void main() {
  vQ = position.xy;
  vT = aHole.w;
  vSeed = fract(aHole.x * 13.7 + aHole.y * 7.3);
  vStuck = step(aHole.z, 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(aHole.xy + position.xy * abs(aHole.z) * 3.4, 0.0, 1.0);
}`;
const HOLE_FS = `
uniform float uTime;
varying vec2 vQ;
varying float vT, vSeed, vStuck;
void main() {
  if (vT > uTime) discard;
  float d = length(vQ) * 3.4, a = atan(vQ.y, vQ.x), aa = fwidth(d);
  // Ragged outlines: a few lobes, different for each hole.
  float n1 = 0.5 + 0.5 * sin(a * 5.0 + vSeed * 40.0) * sin(a * 3.0 - vSeed * 17.0);
  float n2 = 0.5 + 0.5 * sin(a * 9.0 - vSeed * 23.0);
  float hr = 0.85 + 0.25 * n1, cr = 2.1 + 0.8 * n2 + 0.3 * n1;
  float hole = 1.0 - smoothstep(hr - aa, hr + aa, d);
  float cone = (1.0 - smoothstep(cr - aa, cr + aa, d)) * (1.0 - hole);
  // A thin dark lip rims the hole.
  float lip = cone * (1.0 - smoothstep(hr + 0.14 - aa, hr + 0.14 + aa, d));
  // The cone's frost faces the light on one side.
  float lit = 0.6 + 0.4 * dot(normalize(vQ + 1e-5), vec2(-0.6, 0.8));
  float frost = cone * lit * mix(0.26, 0.08, smoothstep(hr, cr, d));
  // A stuck round: no hole, a dark lead splat with a bright rim.
  if (vStuck > 0.5) {
    float splat = hole;
    frost = (cone + splat) * lit * mix(0.36, 0.12, smoothstep(hr, cr, d)) * (1.0 - splat * 0.7);
    gl_FragColor = vec4(cone * 0.9 + splat, max(lip, splat * 0.85), frost, 0.0);
    return;
  }
  gl_FragColor = vec4(cone * 0.8, lip, frost, hole);
}`;
const WORLD_VS = `
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
// A night city far behind the pane, out of focus.
// Three tower rows: far, middle and near. Farther rows blur more.
const NBF = 44, NBM = 34, NBN = 24, XS = 5.2, BWF = (2 * XS) / NBF, BWM = (2 * XS) / NBM, BWN = (2 * XS) / NBN;
const f5 = (v: number) => v.toFixed(5);
// One tower row as a mask; neighbouring soft boxes sum to one.
const ROW = (name: string, arr: string, n: number, bw: number, blur: number, seed: number) => `
float ${name}(vec2 p) {
  float i = floor((p.x + ${f5(XS)}) / ${f5(bw)}), m = 0.0;
  for (int k = -1; k <= 1; k++) {
    float j = i + float(k);
    m += tower(p, -${f5(XS)} + j * ${f5(bw)}, ${f5(bw)}, ${arr}[int(clamp(j, 0.0, ${n - 1}.0))], ${f5(blur)}, j + ${seed}.0);
  }
  return min(m, 1.0);
}`;
const WALL_FS = `
uniform sampler2D tView;
uniform vec2 uViewSize;
uniform vec3 uSkyTop, uSkyLow, uHaze, uFar, uMid, uNear, uWinA, uWinB, uWinC;
uniform float uFarR[${NBF}], uMidR[${NBM}], uNearR[${NBN}];
varying vec3 vW;
float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return s;
}
// One tower: a soft box. Some towers step in near the roof.
float tower(vec2 p, float l, float bw, float h, float blur, float seed) {
  float set = step(0.55, h21(vec2(seed, 7.0)));
  float cut = h - set * (0.07 + 0.16 * h21(vec2(seed, 3.0)));
  float ins = set * bw * (0.14 + 0.14 * h21(vec2(seed, 5.0)));
  float base = smoothstep(-blur, blur, p.x - l) * smoothstep(-blur, blur, l + bw - p.x);
  float crown = smoothstep(-blur, blur, p.x - l - ins) * smoothstep(-blur, blur, l + bw - ins - p.x);
  return mix(crown, base, smoothstep(cut + blur, cut - blur, p.y)) * smoothstep(h + blur, h - blur, p.y);
}
${ROW('rowF', 'uFarR', NBF, BWF, 0.075, 0)}
${ROW('rowM', 'uMidR', NBM, BWM, 0.06, 100)}
${ROW('rowN', 'uNearR', NBN, BWN, 0.045, 200)}
// Homes light single windows; offices light whole floors.
vec3 windows(vec2 p, vec2 cell, float seed, float bw) {
  float tw = floor((p.x + ${f5(XS)}) / bw);
  vec2 g = p / cell, id = floor(g), q = abs(fract(g) - 0.5);
  float office = step(0.62, h21(vec2(tw, seed + 2.0)));
  float home = step(0.72, h21(id + seed)) * (1.0 - smoothstep(-0.3, 0.3, max(q.x - 0.24, q.y - 0.28)));
  float flr = step(0.55, h21(vec2(tw, id.y) + seed)) * (1.0 - smoothstep(-0.26, 0.26, q.y - 0.2));
  float on = mix(home, flr * 0.7, office) * (0.4 + 0.6 * h21(id.yx + seed * 1.7));
  float k = h21(vec2(tw, seed));
  return (k < 0.55 ? uWinA : k < 0.86 ? uWinB : uWinC) * on;
}
void main() {
  float x = vW.x, y = vW.y;
  if (uViewSize.x > 0.) {
    vec2 uv = vec2(x,y-.94)/uViewSize+.5;
    gl_FragColor = vec4(texture2D(tView,uv).rgb*.49,1.);
    return;
  }
  // Sky: deep at the top, a sodium haze over the rooftops.
  vec3 col = mix(uSkyLow, uSkyTop, smoothstep(0.5, 3.4, y));
  // A low cloud deck catches the city's glow from below.
  float deck = smoothstep(0.48, 0.8, fbm(vec2(x * 0.42 + 3.1, y * 1.4))) * smoothstep(3.6, 1.7, y) * smoothstep(0.9, 1.9, y);
  col += uHaze * (0.85 * exp(-max(y - 0.35, 0.0) * 1.6) + 0.2 * deck);
  // Far towers sink into the haze; each nearer row is darker and sharper.
  col = mix(col, mix(uFar, col, 0.3) + windows(vec2(x, y), vec2(0.055, 0.065), 3.0, ${f5(BWF)}) * 0.28, rowF(vW.xy));
  col += uHaze * 0.22 * exp(-max(y - 0.15, 0.0) * 2.6);
  col = mix(col, uMid + windows(vec2(x + 0.013, y), vec2(0.07, 0.082), 7.0, ${f5(BWM)}) * 0.5, rowM(vW.xy));
  col += uHaze * 0.1 * exp(-max(y, 0.0) * 4.0);
  col = mix(col, uNear + windows(vec2(x + 0.02, y), vec2(0.09, 0.105), 11.0, ${f5(BWN)}) * 0.8 * smoothstep(0.08, 0.3, y), rowN(vW.xy));
  // Street glow rises off the road.
  col += uHaze * 0.32 * exp(-max(y, 0.0) * 6.0);
  gl_FragColor = vec4(col, 1.0);
}`;
// Bokeh: each light is a hexagonal aperture with an onion-ring cut.
const BOKEH_VS = `
attribute vec4 aA;
attribute vec4 aB;
attribute float aTw;
uniform float uT;
varying vec2 vQ, vEye;
varying vec3 vCol;
void main() {
  float x = aA.x;
  // Moving lights wrap around beyond the city's edges.
  if (aB.w != 0.0) x = mod(aA.x + aB.w * uT + ${XS.toFixed(2)}, ${(2 * XS).toFixed(2)}) - ${XS.toFixed(2)};
  float tw = 1.0 + aTw * (0.55 * sin(uT * 0.8 + aA.w) + 0.45 * sin(uT * 2.1 + aA.w * 2.7));
  vCol = aB.rgb * max(tw, 0.0);
  vQ = position.xy;
  vec4 c = projectionMatrix * viewMatrix * vec4(x, aA.y, ${(-1.5 + 0.02).toFixed(2)}, 1.0);
  vEye = c.xy / c.w;
  vec3 p = vec3(x + position.x * aA.z, aA.y + position.y * aA.z, ${(-1.5 + 0.02).toFixed(2)});
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const BOKEH_FS = `
varying vec2 vQ, vEye;
varying vec3 vCol;
void main() {
  // Six blades, turned slightly, set the disc's outline.
  vec2 q = mat2(0.978, -0.208, 0.208, 0.978) * vQ * 1.06;
  q = abs(q);
  float d = max(q.x * 0.8660254 + q.y * 0.5, q.y);
  float aa = fwidth(d) * 1.2;
  float disc = 1.0 - smoothstep(0.9 - aa - 0.03, 0.9, d);
  // Off-axis discs clip to a cat's eye, as the lens barrel cuts them.
  float e = length(vQ * 0.94 + vEye * 0.34), ea = fwidth(e) * 1.2;
  disc *= 1.0 - smoothstep(0.98 - ea - 0.02, 0.98, e);
  // A soft rim, a faint inner cut and a slight colour fringe at the edge.
  float rim = 0.84 + 0.22 * smoothstep(0.5, 0.88, d);
  float cut = 1.0 - 0.22 * exp(-pow((d - 0.66) / 0.03, 2.0));
  vec3 fringe = mix(vec3(1.0), vec3(1.06, 0.95, 1.05), smoothstep(0.72, 0.9, d));
  gl_FragColor = vec4(vCol * fringe * disc * rim * cut, 1.0);
}`;
const FLOOR_FS = `
uniform vec3 uBase, uPool, uSpill;
uniform vec2 uPoolC;
uniform float uPoolR, uWallZ;
varying vec3 vW;
void main() {
  // A soft pool of light lies where shards land.
  // The city's glow spills onto the floor near the wall.
  vec2 q = (vW.xz - uPoolC) / vec2(uPoolR, uPoolR * 0.45);
  vec3 col = uBase + uPool * exp(-dot(q, q)) + uSpill * exp(-(vW.z - uWallZ) * 1.6);
  gl_FragColor = vec4(col, 1.0);
}`;
// The frame is powder-coated steel: mitred corners and a fine grain.
// The seam constant is half the difference of width and height.
function frameShader(m: THREE_NS.MeshPhysicalMaterial, seam: { value: number }) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uSeam = seam;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLoc;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLoc;\nuniform float uSeam;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  // Mitre joints run from each inner corner to the outer one.
  float sd = abs(abs(vLoc.x) - abs(vLoc.y) - uSeam);
  float seamK = mix(0.12, 1.0, smoothstep(0.0, fwidth(sd) * 1.5 + 0.0004, sd - 0.0006));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  // Orange peel: the coat's roughness varies in a fine grain.
  roughnessFactor = clamp(roughnessFactor * (0.82 + 0.36 * fract(sin(dot(floor(vLoc.xy * 320.0), vec2(12.9898, 78.233))) * 43758.5453)), 0.05, 1.0);`)
      .replace('#include <opaque_fragment>', 'outgoingLight *= seamK;\n#include <opaque_fragment>');
  };
}
// A ring with a bevel: outer and inner half sizes, depth and bevel.
function ringGeo(ox: number, oy: number, ix: number, iy: number, depth: number, bev: number) {
  const s = new THREE.Shape([[-ox, -oy], [ox, -oy], [ox, oy], [-ox, oy]].map(([x, y]) => new THREE.Vector2(x, y)));
  s.holes.push(new THREE.Path([[-ix, -iy], [-ix, iy], [ix, iy], [ix, -iy]].map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 1 });
  return g.translate(0, 0, -depth / 2 + bev);
}
// The backdrop target is drawn once per frame behind everything.
const BACK_VS = `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BACK_FS = `
uniform sampler2D tBack;
uniform vec2 uRes;
${DITHER}
void main() {
  gl_FragColor = vec4(texture2D(tBack, gl_FragCoord.xy / uRes).rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
}`;

/* ---------- rendering ---------- */
let THREE = null as unknown as typeof THREE_NS, renderer = null as unknown as THREE_NS.WebGLRenderer, scene = null as unknown as THREE_NS.Scene, camera = null as unknown as THREE_NS.PerspectiveCamera, built = false;
let backRT = null as unknown as THREE_NS.WebGLRenderTarget, crackRT = null as unknown as THREE_NS.WebGLRenderTarget, crackScene = null as unknown as THREE_NS.Scene, crackCam = null as unknown as THREE_NS.OrthographicCamera, crackMesh = null as unknown as THREE_NS.Mesh, crackMat = null as unknown as THREE_NS.ShaderMaterial;
let wall = null as unknown as THREE_NS.Mesh, floor = null as unknown as THREE_NS.Mesh, wallMat = null as unknown as THREE_NS.ShaderMaterial, floorMat = null as unknown as THREE_NS.ShaderMaterial, frameG = null as unknown as THREE_NS.Group, frameMat: THREE_NS.MeshPhysicalMaterial | null = null, beadMat = null as unknown as THREE_NS.MeshPhysicalMaterial, pane = null as unknown as THREE_NS.Mesh, paneMat = null as unknown as THREE_NS.ShaderMaterial;
// The bead's width on the pane; the seam uniform is shared.
const BEAD = 0.014, seamU = { value: 0 };
let bokeh = null as unknown as THREE_NS.Mesh, bokehMat = null as unknown as THREE_NS.ShaderMaterial, bgQuad = null as unknown as THREE_NS.Mesh, bgMat = null as unknown as THREE_NS.ShaderMaterial, backDirty = true;
let shardMesh = null as unknown as THREE_NS.Mesh, shardMat = null as unknown as THREE_NS.ShaderMaterial, xfTex = null as unknown as THREE_NS.DataTexture, mark = null as unknown as THREE_NS.Mesh;
let ray = null as unknown as THREE_NS.Raycaster, ndc = null as unknown as THREE_NS.Vector2, hitV = null as unknown as THREE_NS.Vector3, tmpV = null as unknown as THREE_NS.Vector3, paneP = null as unknown as THREE_NS.Plane, floorP = null as unknown as THREE_NS.Plane, dbs = null as unknown as THREE_NS.Vector2;
const FOV = 28, MT = 0.055, WALLZ = -1.5, CAPS = 512, CLEAR = 0x121318;
let lowDpr = false, composer = null as unknown as EffectComposerT, bloom = null as unknown as UnrealBloomPassT;
// The muzzle flash: world place and strength; angular size and turn.
const flashU = { value: null as unknown as THREE_NS.Vector4 }, flashS = { value: null as unknown as THREE_NS.Vector2 };
let flashMesh = null as unknown as THREE_NS.Group, flashCore = null as unknown as THREE_NS.Mesh<THREE_NS.PlaneGeometry, THREE_NS.ShaderMaterial>, flashLight = null as unknown as THREE_NS.PointLight, flash: FlashState | null = null, flashT = 0;

/* ---------- the city: rooflines and lights, the same on every visit ---------- */
// OKLCH in, linear light out, scaled by k.
const lin = (L: number, C: number, h: number, k = 1): Vec3 => linFit(L, C, h).map(v => v * k) as Vec3;
let cseed = 11;
const crand = () => (cseed = (cseed * 16807) % 2147483647) / 2147483647;
const cr = (a: number, b: number) => a + crand() * (b - a);
function city() {
  cseed = 11;
  const far: number[] = [], mid: number[] = [], near: number[] = [];
  for (let i = 0; i < NBF; i++) far.push(0.7 + 0.95 * crand() ** 1.6 + (crand() < 0.08 ? 0.45 : 0));
  for (let i = 0; i < NBM; i++) mid.push(0.42 + 0.7 * crand() ** 1.5);
  for (let i = 0; i < NBN; i++) near.push(0.2 + 0.5 * crand() ** 1.4);
  const nearAt = (x: number) => near[clamp(Math.floor((x + XS) / BWN), 0, NBN - 1)];
  // Each light: x, y, radius, phase; colour, speed; twinkle.
  const A: number[] = [], B: number[] = [], TW: number[] = [];
  const add = (x: number, y: number, r: number, c: Vec3, sp = 0, tw = 0) => { A.push(x, y, r, crand() * TAU); B.push(...c, sp); TW.push(tw); };
  const head = lin(0.96, 0.025, 90, 0.36), tail = lin(0.6, 0.17, 27, 0.4), sodium = lin(0.8, 0.11, 68, 0.22);
  // A quiet palette: warm and cool whites, amber, one muted teal.
  const hues = [lin(0.82, 0.08, 72, 0.12), lin(0.92, 0.02, 250, 0.11), lin(0.8, 0.045, 200, 0.1), lin(0.94, 0.03, 85, 0.12), lin(0.74, 0.06, 40, 0.1)];
  // Traffic: head lights run one way, tail lights the other.
  for (let x = -XS; x < XS; x += cr(0.7, 1.5)) { const y = 0.075 + cr(-0.006, 0.006); add(x, y, 0.06, head, 0.42); add(x + 0.09, y, 0.06, head, 0.42); }
  for (let x = -XS; x < XS; x += cr(0.8, 1.6)) { const y = 0.14; add(x, y, 0.05, tail, -0.33); add(x + 0.09, y, 0.05, tail, -0.33); }
  for (let x = -XS; x < XS; x += cr(0.5, 1.1)) add(x, 0.21, 0.04, crand() < 0.5 ? head : tail, 0.19, 0.05);
  // Street lamps: a sodium row above the road.
  for (let x = -XS + cr(0, 0.4); x < XS; x += cr(0.62, 0.9)) add(x, 0.46 + cr(-0.03, 0.03), 0.11, sodium, 0, 0.03);
  // City lights sit inside the near towers or just above them.
  for (let i = 0; i < 36; i++) {
    const x = cr(-XS, XS), top = Math.max(0.4, nearAt(x) + 0.35);
    add(x, cr(0.3, top), cr(0.035, 0.09), hues[Math.floor(crand() * hues.length)], 0, crand() < 0.3 ? cr(0.1, 0.3) : cr(0, 0.06));
  }
  // Aviation lights blink on the five tallest towers.
  [...far.keys()].sort((a, b) => far[b] - far[a]).slice(0, 5)
    .forEach(i => add(-XS + (i + 0.5) * BWF, far[i] + 0.05, 0.035, lin(0.6, 0.2, 28, 0.45), 0, 0.95));
  // A few huge, faint discs: lights close to the lens.
  for (let i = 0; i < 4; i++) add(cr(-XS, XS), cr(0.5, 2), cr(0.26, 0.42), hues[i % hues.length].map(v => v * 0.2) as Vec3, cr(0.02, 0.05) * (crand() < 0.5 ? -1 : 1));
  return { far, mid, near, A, B, TW };
}

// Budget caps drawing-buffer pixels, so big screens keep their frame rate.
function fitRenderer(renderer: THREE_NS.WebGLRenderer, panel: HTMLElement, cap: number, onSize: (w: number, h: number) => void, budget = Infinity) {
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
  // Bar v3 mounts after the first fit, and a bar can wrap.
  ui.onCover(() => { const [t, b] = strips(); if (t !== topPx || b !== botPx) apply(); });
}
const ndcOf = (x: number, y: number, z: number) => tmpV.set(x, y, z).project(camera);
// The camera looks straight ahead; a lens shift keeps verticals upright.
// The frame fills the panel; a strip of floor shows below it.
// The bar's parts take at least these pixels at the top and the foot.
const TOPPX = 60, BOTPX = 58;
// The two strips of the last fit, in stage pixels.
let topPx = TOPPX, botPx = BOTPX;
const strips = () => { const c = ui.cover(); return [Math.max(TOPPX, Math.ceil(c.top)), Math.max(BOTPX, Math.ceil(c.bottom))]; };
function fit(w: number, h: number) {
  [topPx, botPx] = strips();
  // The frame fits the band between the bar's parts.
  const A = w / h, band = h > 200 ? (h - topPx - botPx) / h : 1;
  const kh = Math.min(A < 1.1 ? 0.68 : 0.77, Math.max(0.45, band)), e5 = 1 / Math.tan((FOV * Math.PI) / 360);
  camera.aspect = A;
  const fw = Math.round(((FH * A * 0.93) / kh) * 50) / 50;
  if (fw !== FW || !built) {
    FW = fw;
    PW = FW - 2 * FB;
    PH = FH - 2 * FB;
    S = Math.min(PW, PH);
    build();
  }
  const d = (FH * e5) / (2 * kh), ey = FH * 0.66;
  camera.position.set(0, ey, FD / 2 + d);
  camera.rotation.set(0, 0, 0);
  camera.updateProjectionMatrix();
  // The frame sits in the middle of that band.
  const mt = h > 200 ? Math.max(0, topPx + (h - topPx - botPx - kh * h) / 2) / h : MT;
  camera.projectionMatrix.elements[9] = (e5 * (FH - ey)) / d - (1 - 2 * mt);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
  ray.setFromCamera(ndc.set(0, -1), camera);
  if (ray.ray.intersectPlane(floorP, hitV)) ZMAX = Math.max(FD / 2 + 0.2, hitV.z - 0.06);
  ray.setFromCamera(ndc.set(1, -1), camera);
  if (ray.ray.intersectPlane(floorP, hitV)) XB = Math.max(FW / 2, hitV.x * 0.97);
  // The floor runs back almost to the city wall.
  Z0 = WALLZ + 0.1;
  floorMat.uniforms.uPoolC.value.set(0, (FD / 2 + ZMAX) / 2);
  floorMat.uniforms.uPoolR.value = FW * 0.42;
  // Softbox reflections, in reflected slope units on the pane.
  const cz = camera.position.z, box = (x: number, y: number, hw: number, hh: number): Vec4 => [x / cz, (y - ey) / cz, hw / cz, hh / cz];
  for (const m of [paneMat, shardMat]) {
    m.uniforms.uBoxA.value.set(...box(-0.27 * PW, FH * 0.8, 0.075 * PW, 0.36 * FH));
    m.uniforms.uBoxB.value.set(...box(0.33 * PW, FH * 0.86, 0.03 * PW, 0.3 * FH));
  }
  hfInit();
  homeZ = camera.position.z;
  fitView();
}
// New frame, pane and backdrop for a new panel shape.
function build() {
  built = true;
  pane.geometry.dispose();
  pane.geometry = new THREE.PlaneGeometry(PW, PH, 240, 135).translate(0, 0, T / 2);
  pane.position.set(0, FH / 2, 0);
  for (const m of [paneMat, shardMat]) m.uniforms.uPane.value.set(PW, PH);
  makeCells();
  for (const m of [paneMat, shardMat]) cellSeeds.forEach((c, i) => m.uniforms.uCells.value[i].set(...c));
  while (frameG.children.length) { const c = frameG.children.pop() as THREE_NS.Mesh; c.geometry.dispose(); }
  // The frame's lip overlaps the pane by its bevel.
  const fb = 0.005, frame = new THREE.Mesh(ringGeo(FW / 2 - fb, FH / 2 - fb, PW / 2 + fb, PH / 2 + fb, FD, fb), frameMat!);
  // A glazing bead holds the pane, set back inside the frame.
  const bead = new THREE.Mesh(ringGeo(PW / 2 + 0.002, PH / 2 + 0.002, PW / 2 - BEAD, PH / 2 - BEAD, 0.013, 0.003), beadMat);
  frame.position.set(0, FH / 2, 0);
  bead.position.set(0, FH / 2, T / 2 + 0.0075);
  frameG.add(frame, bead);
  seamU.value = (FW - FH) / 2;
  Object.assign(crackCam, { left: -PW / 2, right: PW / 2, top: PH / 2, bottom: -PH / 2 });
  crackCam.updateProjectionMatrix();
  heal(true);
}
// Each crack becomes a ribbon: a soft ridge around a thin core.
function ribbons() {
  const n = segs.length, m = Math.max(1, n), tex = PW / crackRT.width;
  const pos = new Float32Array(m * 12), info = new Float32Array(m * 16), idx = new Uint32Array(m * 6);
  if (!n) info.fill(1e9);
  for (let i = 0; i < n; i++) {
    const s = segs[i], dx = s.bx - s.ax, dy = s.by - s.ay, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    const hw = tex * (3 + 6 * s.w), core = (tex * (0.85 + 0.9 * s.w)) / hw, ex = hw * 0.35;
    const c = [[s.ax - ux * ex, s.ay - uy * ex, s.ta], [s.bx + ux * ex, s.by + uy * ex, s.tb]];
    // The wall that faces away from the light catches it.
    const litSide = -uy * L2X + ux * L2Y < 0 ? 1 : -1;
    for (let k = 0; k < 4; k++) {
      const [x, y, t] = c[k >> 1], side = k & 1 ? -1 : 1;
      pos.set([x - uy * hw * side, y + ux * hw * side, 0], (i * 4 + k) * 3);
      info.set([side, t, core, litSide * s.g * (0.55 + 0.45 * s.w)], (i * 4 + k) * 4);
    }
    idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  crackMesh.geometry.dispose();
  crackMesh.geometry = g;
  crackDirty = true;
}
function renderCracks() {
  crackMat.uniforms.uTime.value = cClock;
  renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(crackRT);
  renderer.render(crackScene, crackCam);
  renderer.setRenderTarget(null);
  renderer.setClearColor(CLEAR, 1);
}
// The backdrop goes to a target that the glass bends.
// It redraws only while the city drifts or the size changes.
function renderBack() {
  const vis = [pane.visible, shardMesh.visible, mark.visible, brickMesh.visible, flashMesh.visible];
  pane.visible = shardMesh.visible = mark.visible = bgQuad.visible = flashMesh.visible = false;
  // A brick in front of the glass must not show again through it.
  brickMesh.visible = !!brick && brick.p[2] < -0.02;
  wall.visible = floor.visible = true;
  bokeh.visible = backdrop === 'city';
  extras.visible = false;
  renderer.setRenderTarget(backRT);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  wall.visible = floor.visible = bokeh.visible = false;
  bgQuad.visible = true;
  extras.visible = true;
  [pane.visible, shardMesh.visible, mark.visible, brickMesh.visible, flashMesh.visible] = vis;
  backDirty = false;
}
function onSize(w: number, h: number) {
  fit(w, h);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  renderer.getDrawingBufferSize(dbs);
  backRT.setSize(dbs.x, dbs.y);
  for (const m of [paneMat, shardMat, bgMat]) m.uniforms.uRes.value.copy(dbs);
  const px = ((ndcOf(PW / 2, FH / 2, T / 2).x - ndcOf(-PW / 2, FH / 2, T / 2).x) / 2) * dbs.x;
  // The crack field renders at 1.5 times the pane's pixels, for crisp lines.
  const cw = Math.round(clamp(px * 1.5, 256, 3072)), ch = Math.round((cw * PH) / PW);
  if (crackRT.width !== cw || crackRT.height !== ch) crackRT.setSize(cw, ch);
  for (const m of [paneMat, shardMat]) m.uniforms.uTexel.value.set(1 / cw, 1 / ch);
  ribbons();
  // The first backdrop waits for the async compile.
  if (ready) { renderBack(); draw(); wake(); }
}

/* ---------- shards from faces ---------- */
function buildShards(polys: number[][], cap = CAPS) {
  bodies = [];
  const P: number[] = [], Nn: number[] = [], U: number[] = [], SID: number[] = [], SIDE: number[] = [], I: number[] = [];
  polys.sort((a, b) => polyArea(b) - polyArea(a));
  for (let layer=0;layer<layers;layer++) for (const poly of polys.slice(0,cap)) {
    const area = polyArea(poly), n0 = poly.length / 2;
    let gx = 0, gy = 0;
    for (let i = 0; i < n0; i++) {
      const j = (i + 1) % n0, c = poly[2 * i] * poly[2 * j + 1] - poly[2 * j] * poly[2 * i + 1];
      gx += (poly[2 * i] + poly[2 * j]) * c;
      gy += (poly[2 * i + 1] + poly[2 * j + 1]) * c;
    }
    gx /= 6 * area;
    gy /= 6 * area;
    // Points on a straight run add nothing; drop them.
    const pts: Vec2[] = [];
    for (let i = 0; i < n0; i++) {
      const a = (i - 1 + n0) % n0, b = (i + 1) % n0;
      const ax = poly[2 * i] - poly[2 * a], ay = poly[2 * i + 1] - poly[2 * a + 1], bx = poly[2 * b] - poly[2 * i], by = poly[2 * b + 1] - poly[2 * i + 1];
      if (Math.abs(ax * by - ay * bx) > 1e-10) pts.push([poly[2 * i] - gx, poly[2 * i + 1] - gy]);
    }
    if (pts.length < 3) continue;
    const tris = THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), []);
    if (!tris.length) continue;
    const id = bodies.length, n = pts.length, vb = P.length / 3;
    const puv = (x: number, y: number) => U.push((x + gx) / PW + 0.5, (y + gy) / PH + 0.5);
    for (const z of [T / 2, -T / 2]) for (const [x, y] of pts) {
      P.push(x, y, z); Nn.push(0, 0, Math.sign(z)); puv(x, y); SID.push(id); SIDE.push(0);
    }
    let sxx = 0, syy = 0;
    for (const t of tris) {
      const [A, B, C] = t.map(i => pts[i]), cr = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      const [i0, i1, i2] = cr > 0 ? t : [t[0], t[2], t[1]], ta = Math.abs(cr) / 2;
      I.push(vb + i0, vb + i1, vb + i2, vb + n + i0, vb + n + i2, vb + n + i1);
      sxx += (ta / 6) * (A[0] ** 2 + B[0] ** 2 + C[0] ** 2 + A[0] * B[0] + B[0] * C[0] + C[0] * A[0]);
      syy += (ta / 6) * (A[1] ** 2 + B[1] ** 2 + C[1] ** 2 + A[1] * B[1] + B[1] * C[1] + C[1] * A[1]);
    }
    // Side walls face outward from the counter-clockwise outline.
    for (let k = 0; k < n; k++) {
      const [ax, ay] = pts[k], [bx, by] = pts[(k + 1) % n], l = Math.hypot(bx - ax, by - ay) || 1, sb = P.length / 3;
      for (const [x, y, z] of [[ax, ay, T / 2], [bx, by, T / 2], [bx, by, -T / 2], [ax, ay, -T / 2]]) {
        P.push(x, y, z); Nn.push((by - ay) / l, -(bx - ax) / l, 0); puv(x, y); SID.push(id); SIDE.push(1);
      }
      I.push(sb, sb + 2, sb + 1, sb, sb + 3, sb + 2);
    }
    const m = area * T, step = Math.max(1, Math.ceil(n / 10)), cp: number[] = [];
    for (let k = 0; k < n; k += step) cp.push(pts[k][0], pts[k][1], T / 2, pts[k][0], pts[k][1], -T / 2);
    const edge = pts.some(([x, y]) => Math.abs(x + gx) > PW / 2 - 1e-4 || Math.abs(y + gy) > PH / 2 - 1e-4);
    bodies.push({
      layer, p: [gx, FH / 2 + gy, -layer*.16], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], im: 1 / m,
      ii: [1 / (m * (syy / area + T * T / 12)), 1 / (m * (sxx / area + T * T / 12)), 1 / (m * ((sxx + syy) / area))],
      cp: new Float32Array(cp), poly: pts.flat(), size: Math.sqrt(area), cx: gx, cy: gy, edge,
      iw: new Float64Array(9), rel: 0, hit: -1, still: 0, lain: 0, sleep: false,
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute('aPuv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('aSid', new THREE.Float32BufferAttribute(SID, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(SIDE, 1));
  g.setIndex(I);
  shardMesh.geometry.dispose();
  shardMesh.geometry = g;
  return bodies.length > 0;
}
function upload(fade = 1) {
  const d = xfTex.image.data as unknown as Float32Array;
  bodies.forEach((b, i) => {
    d[i * 8] = b.p[0]; d[i * 8 + 1] = b.p[1]; d[i * 8 + 2] = b.p[2]; d[i * 8 + 3] = fade;
    d[i * 8 + 4] = b.q[0]; d[i * 8 + 5] = b.q[1]; d[i * 8 + 6] = b.q[2]; d[i * 8 + 7] = b.q[3];
  });
  xfTex.needsUpdate = true;
}

/* ---------- the pane: whole, cracked, shattered, rewinding ---------- */
let state = 'whole', pending: PendingShatter | null = null, rw: RewindState | null = null, crackDirty = true, lastCT = NaN;
let ready = false, kbd = false, bulge: BulgeState | null = null, sag = 0, sagGoal = 0, bendK = 1;
const aim = { x: 0, y: 0 }, flex = { x: 0, y: 0, a: 0, t: 9 };
// Dents in the laminate: place, depth now, depth wanted, radius.
const dents = Array.from({ length: 8 }, () => ({ x: 0, y: 0, sink: 0, goal: 0, r: 1 }));
const DMAX = 0.16;
const showChip = () => { ui.action('rewind').disabled = state === 'whole' && !rw && !brick && !ballState; };
function flexAt(x: number, y: number, a: number) { flex.x = x; flex.y = y; flex.a = a * (reduce ? 0.4 : 1); flex.t = 0; }
// Small screens drop to fewer shards.
const capNow = () => (panel.clientWidth < 640 ? 320 : CAPS);
// A blow deepens the nearest dent, or starts a new one.
function dentAt(x: number, y: number, sink: number, r: number) {
  let k = dents.findIndex(D => D.goal > 0 && Math.hypot(D.x - x, D.y - y) < D.r * 0.6);
  if (k < 0) {
    k = 0;
    dents.forEach((D, i) => { if (D.goal < dents[k].goal) k = i; });
    Object.assign(dents[k], { x, y, sink: 0, goal: 0, r });
  }
  const D = dents[k];
  D.goal = Math.min(DMAX, D.goal + sink);
  D.r = Math.max(D.r, r);
  return k;
}

function tap(x: number, y: number, hard = false) {
  if (ready && !rw && state === 'shattered') { knock(x, y); return; }
  if (!ready || rw || pending || state === 'shattered') return;
  impact(x,y);
  if (glass==='molten') { dentAt(x,y,.14,.24); sagGoal=.1; }
  const w = web(x, y, hard), kind = mode();
  lastWeb = w;
  state = 'cracked';
  if (kind === 'armored') {
    // Armored glass takes the blow and holds; a shuttle's outer pane may craze.
    bruise(x, y, hard ? 2 : 1);
  } else if (kind === 'laminated') {
    // The interlayer holds: each blow dents it, and the pane bows more.
    dentAt(x, y, hard ? 0.045 : 0.022, S * 0.14);
    sagGoal = Math.min(0.05, sagGoal + 0.006);
  } else damage += hard ? limit : 1;
  flexAt(x, y, kind === 'tempered' || kind === 'armored' ? -0.006 : hard ? -0.02 : -0.012);
  sfx(() => crackSound(x / (PW / 2), hard, w.ticks, kind));
  // Enough damage and the pane goes once this crack has run.
  if (damage >= limit) pending = { at: w.end, x, y };
  ribbons();
  showChip();
  wake();
}
// Holding on: the pane gives way where it was struck.
// The laminate does not give way; it bulges under the finger.
function press(x: number, y: number) {
  if (!ready || rw || pending || state !== 'cracked' || mode() === 'armored') return;
  if (mode() === 'laminated') {
    if (lastWeb) bulge = { x, y, k: dentAt(x, y, 0, S * 0.14), web: lastWeb, acc: 0.24, pops: 0 };
  } else pending = { at: cClock, x, y };
  wake();
}
function release() { bulge = null; }
// A ring torn in the stretched laminate, with short spokes inside it.
// It crosses older cracks, since both glass layers break.
function freeRing(cx: number, cy: number, r: number, r0: number, t: number) {
  const n = Math.max(10, Math.round((TAU * r) / (S * 0.04))), a0 = Math.random() * TAU, P: Vec2[] = [];
  for (let k = 0; k < n; k++) {
    const a = a0 + ((k + rnd(-0.25, 0.25)) * TAU) / n, rr = r * rnd(0.94, 1.05);
    P.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  const hx = PW / 2 - 1e-3, hy = PH / 2 - 1e-3, inside = ([x, y]: Vec2) => Math.abs(x) < hx && Math.abs(y) < hy;
  for (let k = 0; k < n; k++) {
    const A = P[k], B = P[(k + 1) % n], ta = t + rnd(0, 0.04);
    if (Math.random() < 0.1 || !inside(A) || !inside(B)) continue;
    addSeg(A[0], A[1], B[0], B[1], ta, ta + Math.hypot(B[0] - A[0], B[1] - A[1]) / (S * 2.2), 0.6);
    if (Math.random() < 0.35) {
      const a = Math.atan2(A[1] - cy, A[0] - cx), ia: Vec2 = [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0];
      if (inside(ia)) addSeg(ia[0], ia[1], A[0], A[1], t, t + (r - r0) / (S * 2.2), 0.45);
    }
  }
}
// While held, the dent sinks and widens; rings pop out around it.
function stepBulge(dt: number) {
  const D = dents[bulge!.k], W = bulge!.web, rMax = S * 0.45;
  D.goal = Math.min(DMAX, D.goal + 0.075 * dt);
  D.r = Math.min(S * 0.3, D.r + S * 0.1 * dt);
  bulge!.acc += dt;
  if (bulge!.acc > 0.3 && W.rNext < rMax) {
    bulge!.acc = 0;
    freeRing(bulge!.x, bulge!.y, W.rNext, W.rNext / 1.18, cClock);
    W.rNext *= 1.18;
    growEnd = Math.max(growEnd, cClock + 0.12);
    ribbons();
    popSound(bulge!.x / (PW / 2), Math.min(1, bulge!.pops++ / 5));
  }
  if (D.goal >= DMAX && W.rNext >= rMax) bulge = null;
}
// The burst runs over a few frames so no single frame stalls.
function shatter() {
  if (mode() === 'tempered') return burstTempered();
  const p = pending!, t = cClock;
  try {
    if (!p.stage) {
      // Unfinished cracks finish at once.
      for (const s of segs) { s.ta = Math.min(s.ta, t); s.tb = Math.min(s.tb, t); }
      extend(t);
      growEnd = Math.max(growEnd, t + 0.02);
      ribbons();
      shatterSound(p.x / (PW / 2));
      flex.t = 9;
      p.polys = arrange();
      p.stage = 1;
      return;
    }
    if (p.stage < 3) {
      // Big faces split along hidden cracks of their own.
      if (splitBig(p.polys!, t, (PW * PH) / (mode() === 'rice' ? 22 : glass==='obsidian' ? 150 : glass==='molten' ? 26 : 80))) { p.polys = arrange(); ribbons(); p.stage++; }
      else p.stage = 3;
      return;
    }
    pending = null;
    if (!buildShards(p.polys!, capNow())) throw new Error('No shards');
  } catch (err) {
    console.error(err);
    pending = null;
    return;
  }
  // Near pieces go first: outward, forward, tipping toward the viewer.
  // A thrown brick drives the near pieces back, away from the viewer.
  const k = p.push || 0;
  for (const b of bodies) {
    const dx = b.cx - p.x, dy = b.cy - p.y, d = Math.hypot(dx, dy) || 1;
    const near = Math.exp(-d / (0.4 * S)), small = clamp(0.25 / b.size, 0.6, 2);
    b.rel = (0.02 + (0.24 - 0.16 * k) * clamp(d / (1.2 * S)) + Math.random() * 0.06 + (b.edge ? 0.08 : 0)) * (reduce ? 0.5 : 1);
    b.v = [(dx / d) * (0.1 + (0.4 + 0.5 * k) * near), (dy / d) * 0.3 * near + 0.1, lerp(rnd(0.35, 0.9) + 0.7 * near, rnd(-0.1, 0.3) - 2.6 * near, k)];
    b.w = [rnd(1.5, 4.5) * small * (1 + k), rnd(-2, 2) * small, rnd(-2.5, 2.5) * small * (1 + k)];
  }
  hang(p, (mode() === 'rice' ? 0 : glass === 'stained' ? 1 : 0.85) * (1 - 0.6 * k));
  drop();
}
// Pieces held by the frame, far from the blow, stay put.
// Some of them let go a few seconds later.
function hang(p: { x: number; y: number }, k: number) {
  for (const b of bodies) {
    if (!b.edge) continue;
    const d = Math.hypot(b.cx - p.x, b.cy - p.y) / S;
    if (Math.random() >= k * clamp(d - 0.25)) continue;
    if (Math.random() < 0.3) b.rel = rnd(1.4, 4.5) * (reduce ? 0.5 : 1);
    else b.hang = true;
  }
}
// A hanging piece under the blow comes loose and falls.
function knock(x: number, y: number) {
  if (!sim) return false;
  for (const b of bodies) {
    if (!b.hang) continue;
    const P = b.poly, n = P.length / 2, px = x - b.cx, py = y - b.cy;
    let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      if ((P[2 * i + 1] > py) !== (P[2 * j + 1] > py) && px < ((P[2 * j] - P[2 * i]) * (py - P[2 * i + 1])) / (P[2 * j + 1] - P[2 * i + 1]) + P[2 * i]) inside = !inside;
    }
    if (!inside) continue;
    b.hang = false;
    b.rel = sim.t;
    flicked = b;
    b.v = [rnd(-0.15, 0.15), rnd(-0.1, 0.1), rnd(-0.5, 0.5)];
    b.w = [rnd(-4, 4), rnd(-3, 3), rnd(-4, 4)];
    sim.active = true;
    sfx(() => tinkle(b.size, 2.4, x / (PW / 2)));
    wake();
    return true;
  }
  return false;
}
// Tempered: the craze runs, the pane hangs a beat, then pours out.
function burstTempered() {
  const p = pending!, t = cClock;
  try {
    if (!p.stage) {
      for (const s of segs) { s.ta = Math.min(s.ta, t); s.tb = Math.min(s.tb, t); }
      const cz = craze(p.x, p.y, t, capNow());
      p.polys = cz.polys;
      p.drop = cz.end + (reduce ? 0.15 : 0.4);
      growEnd = Math.max(growEnd, p.drop);
      ribbons();
      crazeSound(p.x / (PW / 2), cz.end - t);
      flexAt(p.x, p.y, -0.006);
      p.stage = 1;
      return;
    }
    if (p.stage === 1) {
      // Bodies build while the crazed pane still hangs.
      if (!buildShards(p.polys!, capNow())) throw new Error('No shards');
      p.stage = 2;
      return;
    }
    if (t < p.drop!) return;
    pending = null;
  } catch (err) {
    console.error(err);
    pending = null;
    return;
  }
  // The pane pours from the bottom up, like a curtain dropping.
  for (const b of bodies) {
    const up = (b.cy + PH / 2) / PH, d = Math.hypot(b.cx - p.x, b.cy - p.y) / S;
    const near = Math.exp(-d / 0.35) * (p.push || 0);
    b.rel = (0.02 + 0.55 * up * (1 - near) + 0.06 * d + Math.random() * 0.06) * (reduce ? 0.5 : 1);
    b.v = [rnd(-0.08, 0.08), rnd(-0.25, 0), rnd(0.08, 0.45) - 2.4 * near];
    b.w = [rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)];
  }
  hang(p, 0.3 * (1 - 0.6 * (p.push || 0)));
  pourSound(1.4);
  drop();
}
// The pane gives way to its shards.
function drop() {
  for (const b of bodies) {
    b.rel += b.layer*.38;
    if (b.layer) b.v[2] -= .55*b.layer;
    if (glass==='molten') { b.rel+=.48*(b.cy+1); b.w=b.w.map(v=>v*.28) as Vec3; }
  }
  nextLayer=1;
  crackDuration=cClock;
  brickOffset=brick?.trk.length ?? 0;
  frames = [];
  sim = { t: 0, acc: 0, steps: 0, active: true };
  record();
  state = 'shattered';
  pane.visible = false;
  shardMesh.visible = true;
  upload();
  showChip();
}
function rewind() {
  if (!ready || rw) return;
  if (frozen) freeze(false);
  if (playhead>=0) {seek(1);playhead=-1;}
  stopBall();
  dust.visible=false;
  if (glass==='gold') gild();
  endUse();
  if (state === 'whole') { if (brick) removeBrick(); showChip(); return; }
  pending = bulge = null;
  if (brick) { brick.ri = brick.trk.length - 1; brick.rr = 2; }
  if (reduce) {
    removeBrick();
    // Reduced motion crossfades the broken pane to the whole one.
    rw = { phase: 'fade', t: 0 };
    if (state === 'shattered') { pane.visible = true; paneMat.uniforms.uCrackK.value = 0; paneMat.uniforms.uOpacity.value = 0; }
    unzipSound(0.35);
  } else if (state === 'shattered') {
    if (sim!.active) { record(); sim!.active = false; }
    const secs = frames.length / 60, rate = Math.max(1.5, secs / 2);
    rw = { phase: 'A', s: frames.length - 1, t: 0, rate };
    whoosh(secs / rate + 0.12);
  } else unzip();
  showChip();
  wake();
}
function unzip() {
  const dur = clamp(cClock * 0.45, 0.35, 1);
  rw = { phase: 'B', rate: cClock / dur, c0: cClock };
  // The brick flies back out the way it came, in step with the cracks.
  if (brick) brick.rr = Math.max(1, brick.ri / (dur * 60));
  unzipSound(dur);
}
// Time runs backwards: shards replay their fall, then cracks close.
function stepRewind(dt: number) {
  if (rw!.phase === 'A') {
    rw!.t += dt;
    const n = dt * 60 * rw!.rate * (0.4 + 0.6 * Math.min(1, rw!.t / 0.3));
    rw!.s -= n;
    if (brick) rewindBrick(n);
    applyFrame(Math.max(0, rw!.s));
    upload();
    if (rw!.s > 0) return;
    // Every shard is home; the cracked pane takes over seamlessly.
    shardMesh.visible = false;
    pane.visible = true;
    state = 'cracked';
    sim = null;
    unzip();
  } else if (rw!.phase === 'B') {
    if (brick) rewindBrick(dt * 60 * brick.rr);
    cClock = Math.max(0, cClock - dt * rw!.rate);
    // Dents and bow flatten as the cracks close.
    bendK = rw!.c0 > 0 ? cClock / rw!.c0 : 0;
    if (cClock <= 0) heal();
  } else {
    rw!.t += dt;
    const k = Math.min(1, rw!.t / 0.35);
    if (state === 'shattered') { shardMat.uniforms.uOpacity.value = 1 - k; paneMat.uniforms.uOpacity.value = k; }
    else { paneMat.uniforms.uCrackK.value = 1 - k; bendK = 1 - k; }
    if (k >= 1) heal();
  }
}
function heal(quiet?: boolean) {
  resetExtras();
  segs.length = 0;
  cells.clear();
  addCame();
  tips.length = 0;
  cClock = 0;
  growEnd = -1;
  damage = 0;
  // Tempered glass takes a few blows; which one breaks it is luck.
  crazed = false;
  limit = mode() === 'rice' ? 1 : mode() === 'laminated' || mode() === 'armored' ? Infinity : mode() === 'tempered' ? 3 + Math.floor(Math.random() * 3) : 5 + (Math.random() < 0.5 ? 1 : 0);
  pending = rw = sim = bulge = lastWeb = null;
  removeBrick();
  if (holeMesh) { holeN = 0; holeMesh.geometry.instanceCount = 0; }
  for (const D of dents) { D.sink = D.goal = 0; D.r = 1; }
  sag = sagGoal = 0;
  bendK = 1;
  bodies = [];
  frames = [];
  state = 'whole';
  pane.visible = true;
  shardMesh.visible = false;
  paneMat.uniforms.uCrackK.value = paneMat.uniforms.uOpacity.value = shardMat.uniforms.uOpacity.value = 1;
  ribbons();
  if (!quiet) flexAt(0, 0, 0.004);
  showChip();
}
// A new glass: a fresh pane, its own frame colour and voice.
const LOOK: Record<GlassKind, LookSpec> = {
  ice:{face:[.7,.05,235],side:[.43,.04,220],abs:[.17,.05,.01],quench:.3,hold:'burst',rice:.75},
  obsidian:{face:[.19,.025,285],side:[.34,.04,268],abs:[2.4,2.8,2],quench:0,hold:'shatter',dich:.45},
  mirror:{face:[.72,.015,235],side:[.46,.02,265],abs:[0,0,0],quench:0,hold:'shatter'},
  molten:{face:[.43,.14,38],side:[.65,.19,53],abs:[.01,.44,.93],quench:0,hold:'shatter'},
  crystal:{face:[.71,.035,266],side:[.42,.04,255],abs:[.032,.026,.01],quench:0,hold:'shatter',dich:.32},
  gold:{face:[.31,.03,255],side:[.71,.14,80],abs:[.03,.065,.15],quench:0,hold:'shatter'},
  annealed: { face: [0.42, 0.035, 170], side: [0.3, 0.025, 170], abs: [0.07, 0.016, 0.05], quench: 0, hold: 'shatter' },
  tempered: { face: [0.42, 0.04, 255], side: [0.3, 0.03, 255], abs: [0.07, 0.02, 0.04], quench: 1, hold: 'burst' },
  laminated: { face: [0.52, 0.055, 75], side: [0.38, 0.04, 70], abs: [0.03, 0.035, 0.1], quench: 0, hold: 'bulge' },
  armored: { face: [0.3, 0.012, 250], side: [0.23, 0.01, 250], abs: [0.16, 0.035, 0.1], quench: 0, armor: 1, hold: 'pound' },
  reeded: { face: [0.46, 0.04, 58], side: [0.34, 0.03, 58], abs: [0.06, 0.02, 0.045], quench: 0, reed: 1, hold: 'shatter' },
  dichroic: { face: [0.22, 0.008, 280], side: [0.18, 0.008, 280], abs: [0.02, 0.02, 0.02], quench: 0, dich: 1, hold: 'shatter' },
  shuttle: { face: [0.19, 0.004, 260], side: [0.66, 0.008, 90], abs: [0.05, 0.035, 0.02], quench: 0, armor: 0.8, dich: 0.2, craze: true, hold: 'pound' },
  stained: { face: [0.27, 0.012, 55], side: [0.2, 0.01, 55], abs: [0.015, 0.015, 0.015], quench: 0, stain: 1, hold: 'shatter' },
  rice: { face: [0.62, 0.03, 85], side: [0.48, 0.03, 80], abs: [0.012, 0.035, 0.1], quench: 0, rice: 1, hold: 'shatter' },
};
// Ring: frequency in Hz, decay in seconds.
const RINGF: Record<GlassKind, Vec2> = { annealed: [11, 0.12], tempered: [14, 0.2], laminated: [7, 0.05], armored: [18, 0.06], reeded: [11, 0.12], dichroic: [12, 0.14], shuttle: [20, 0.05], stained: [9, 0.1], rice: [6, 0.04],
  ice:[16,.16], obsidian:[8,.09], mirror:[13,.22], molten:[4,.06], crystal:[22,.42], gold:[10,.24] };
function applyLook() {
  const L = LOOK[glass];
  if (!frameMat) return;
  frameMat.color.setRGB(...lin(...L.face));
  beadMat.color.setRGB(...lin(...L.side));
  for (const m of [paneMat, shardMat]) {
    const u = m.uniforms;
    u.uAbs.value.set(...L.abs);
    u.uQuench.value = L.quench;
    u.uReed.value = L.reed || 0;
    u.uDich.value = L.dich || 0;
    u.uArmor.value = L.armor || 0;
    u.uStain.value = L.stain || 0;
    u.uRice.value = L.rice || 0;
    u.uFinish.value = Math.max(0,KINDS.indexOf(glass)-8);
    u.uDisp.value = glass==='crystal' ? .86 : m===paneMat ? .18 : .12;
  }
  backDirty = true;
}
function setGlass(v: string) {
  if (!KINDS.includes(v as GlassKind)) return;
  if (v !== glass) clearGold();
  glass = v as GlassKind;
  try { localStorage.setItem('stimming.glass.kind', v); } catch (err) { /* storage is optional */ }
  applyLook();
  if (!ready) return;
  endUse();
  heal();
  draw();
  wake();
}

/* ---------- tools: hammer, gun and brick ---------- */
function setTool(v: string) {
  const option = toolOptions.find(o => o.value === v);
  if (!option || v === tool) return;
  endUse();
  tool = v as ToolKind;
  ui.action('tool').label = option.label;
  try { localStorage.setItem('stimming.glass.tool', tool); } catch { /* Storage is optional. */ }
}

// Bullet holes: place, radius and birth time, drawn into the crack field.
const HOLES = 128;
let holeN = 0, holeMesh: THREE_NS.Mesh<THREE_NS.InstancedBufferGeometry, THREE_NS.ShaderMaterial> | null = null;
// A stuck round has a negative radius.
function addHole(x: number, y: number, t: number, stuck = false) {
  if (holeN >= HOLES) return;
  const a = holeMesh!.geometry.getAttribute('aHole');
  a.setXYZW(holeN++, x, y, S * rnd(0.007, 0.0095) * (stuck ? -1.3 : 1), t);
  a.needsUpdate = true;
  holeMesh!.geometry.instanceCount = holeN;
  crackDirty = true;
}
// The shuttle's outer pane crazes after enough blows; the pressure panes hold.
let crazed = false;
function bruise(x: number, y: number, k: number) {
  damage += k;
  if (!LOOK[glass].craze || crazed || damage < 6) return;
  crazed = true;
  craze(x, y, cClock, capNow());
  for (let i = 0; i < segs.length; i++) segs[i].g *= 0.8;
  growEnd = Math.max(growEnd, cClock + (reduce ? 0.1 : 0.26));
  sfx(() => crazeSound(x / (PW / 2), 0.26));
}
// A shot's web: short radials and a ring or two close in.
function shotWeb(x: number, y: number): WebInfo {
  const t0 = cClock, m = mode(), lam = m === 'laminated', arm = m === 'armored', a0 = Math.random() * TAU, rads: RadialPt[][] = [];
  const n = (lam ? 9 : arm ? 12 : 5) + Math.floor(Math.random() * 4);
  const rate = (d: number) => 0.18 * (d / S) ** 0.8;
  for (let k = 0; k < n; k++) {
    const len = S * (arm ? rnd(0.02, 0.05) : rnd(0.03, lam ? 0.1 : 0.17) * (Math.random() < 0.2 ? 2 : 1));
    const r = grow(x, y, a0 + (k + rnd(-0.3, 0.3)) * (TAU / n), len, t0, rate, 0.8, 0.35, null);
    rads.push(r.pts);
    if (r.open && !lam && !arm) tips.push([r.x, r.y, r.dir]);
  }
  // Armored glass rings up in a tight bullseye.
  const r1 = S * (arm ? 0.012 : 0.022), gr = arm ? 1.38 : 1.6;
  for (let j = 0; j < (lam ? 3 : arm ? 4 : 1); j++) ringAt(x, y, rads, r1 * gr ** j, 0.2, 0.6);
  let end = t0;
  for (const s of segs) if (s.tb > end) end = s.tb;
  growEnd = Math.max(growEnd, end);
  return { x, y, end, ticks: [0.004, 0.009, 0.016, 0.026], rNext: r1 * gr ** 3 };
}
// The flash sits on the line from the eye to the aim point.
// The gun is held just below the eye, to the right; it leans toward the aim.
function muzzle(x: number, y: number) {
  const c = camera.position;
  // It sits at the lens, centred below the frame; only its top shows.
  tmpV.set(0.56 + 0.14 * (x / (PW / 2)), -1.12 + 0.06 * (y / (PH / 2)), 0.5).unproject(camera).sub(c).normalize().multiplyScalar(0.18).add(c);
  flash = { t0: performance.now(), x: tmpV.x, y: tmpV.y, z: tmpV.z, s: 0.1 * Math.min(1, camera.aspect) ** 0.3 * rnd(0.9, 1.1) };
  // A timer clears the flash even if frames stop.
  clearTimeout(flashT);
  flashT = setTimeout(endFlash, 150);
  flashCore.position.set(flash.x, flash.y, flash.z);
  flashCore.material.uniforms.uSeed.value = rnd(0, 1);
  flashLight.position.set(flash.x, flash.y, flash.z);
}
// The flash runs on the clock: 45 ms full, 40 ms at half size, then dark.
function stepFlash() {
  const t = performance.now() - flash!.t0, w = t < 45 ? 1 : t < 85 ? 0.5 : 0;
  if (!w) return endFlash(false);
  flashU.value.set(flash!.x, flash!.y, flash!.z, w * (reduce ? 0.4 : 1));
  flashMesh.visible = !reduce;
  flashCore.scale.setScalar(flash!.s * (w < 1 ? 0.85 : 1));
  flashMesh.children.forEach(m => { ((m as THREE_NS.Mesh).material as THREE_NS.ShaderMaterial).uniforms.uK.value = w; });
  // The lens hazes over while the flash lasts.
  bloom.strength = 0.6 + 0.1 * w * (reduce ? 0.3 : 1);
  flashLight.intensity = 20 * w * (reduce ? 0.4 : 1);
}
function endFlash(redraw = true) {
  clearTimeout(flashT);
  flash = null;
  flashU.value.w = 0;
  flashMesh.visible = false;
  flashLight.intensity = 0;
  bloom.strength = 0.6;
  if (redraw && ready) draw();
}
function shoot(x: number, y: number, auto = false) {
  if (!ready || rw) return;
  muzzle(x, y);
  wake();
  sfx(() => gunSound(x / (PW / 2), auto));
  // A shattered pane only loses a hanging piece; one giving way only hears it.
  if (state === 'shattered') { knock(x, y); return; }
  if (pending) return;
  impact(x,y);
  const kind = mode();
  // Armored glass stops the round: a crater with the bullet in it.
  addHole(x, y, cClock, kind === 'armored');
  state = 'cracked';
  flexAt(x, y, -0.006);
  if (kind === 'armored') sfx(() => { if (Math.random() < 0.35) ricochetSound(x / (PW / 2)); });
  if (kind === 'tempered') {
    // One bullet is enough: the stress lets go all at once.
    pending = { at: cClock, x, y };
  } else {
    const w = shotWeb(x, y);
    lastWeb = w;
    sfx(() => crackSound(x / (PW / 2), false, w.ticks, kind));
    if (kind === 'annealed' || kind === 'rice') { damage += kind === 'rice' ? 1 : 0.75; if (damage >= limit) pending = { at: w.end, x, y }; }
    if (kind === 'armored') bruise(x, y, 1);
  }
  ribbons();
  showChip();
  wake();
}

// The brick: one rigid body that flies, strikes and lands.
const BX = 0.21, BY = 0.066, BZ = 0.1;
let brick: BrickBody | null = null, brickMesh = null as unknown as THREE_NS.Mesh;
function makeBrick(p0: Vec3, v0: Vec3): BrickBody {
  const m = BX * BY * BZ, cp: number[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) cp.push((x * BX) / 2, (y * BY) / 2, (z * BZ) / 2);
  const ax = rnd(-1, 1), ay = rnd(-1, 1), az = rnd(-1, 1), al = Math.hypot(ax, ay, az) || 1, ang = rnd(0, TAU);
  return {
    p: p0, v: v0, q: [(Math.sin(ang / 2) * ax) / al, (Math.sin(ang / 2) * ay) / al, (Math.sin(ang / 2) * az) / al, Math.cos(ang / 2)],
    w: [rnd(-9, 9), rnd(-6, 6), rnd(-4, 4)], im: 1 / m,
    ii: [12 / (m * (BY * BY + BZ * BZ)), 12 / (m * (BX * BX + BZ * BZ)), 12 / (m * (BX * BX + BY * BY))],
    cp: new Float32Array(cp), size: BX, iw: new Float64Array(9), rel: 0, hit: -1, still: 0, lain: 0, sleep: false,
    brick: true, flying: true, t: 0, acc: 0, steps: 0, trk: [], ri: 0, rr: 1,
  };
}
function brickPose() {
  brickMesh.position.set(...brick!.p);
  brickMesh.quaternion.set(...brick!.q);
}
function removeBrick() {
  brick = null;
  if (brickMesh) brickMesh.visible = false;
}
// The throw starts below the viewer and lands on the aim point.
function throwBrick(x: number, y: number, power: number) {
  if (!ready || rw) return;
  const g = grav(), th = lerp(0.62, 0.34, power) * (reduce ? 0.6 : 1);
  const P: Vec3 = [x, FH / 2 + y, T / 2 + 0.05], p0: Vec3 = [x * 0.3 + rnd(-0.25, 0.25), camera.position.y - 0.95, camera.position.z - 1.3];
  brick = makeBrick(p0, [(P[0] - p0[0]) / th, (P[1] - p0[1]) / th + 0.5 * g * th, (P[2] - p0[2]) / th]);
  brick.power = power;
  brickMesh.visible = true;
  brickPose();
  sfx(() => swishSound(th));
  showChip();
  stir();
}
// The brick meets the pane: each glass answers in its own way.
function strike(x: number, y: number) {
  impact(x,y);
  const b = brick!, k = b.power!, kind = mode(), v = b.v;
  sfx(() => thudSound(x / (PW / 2), 0.7 + 0.5 * k));
  if (pending) { pending.push = k; b.v = v.map(c => c * 0.4) as Vec3; return; }
  state = 'cracked';
  if (kind === 'armored') {
    // The brick bounces off a small bruise.
    bruise(x, y, 3);
    const w = web(x, y, false);
    lastWeb = w;
    flexAt(x, y, -0.01);
    sfx(() => crackSound(x / (PW / 2), false, w.ticks, kind));
    b.v = [v[0] * 0.35, v[1] * 0.3, -v[2] * 0.2];
    b.w = b.w.map(c => -c * 0.7) as Vec3;
  } else if (kind === 'laminated') {
    // The interlayer catches the brick; it drops in front of the pane.
    const w = web(x, y, true);
    lastWeb = w;
    dentAt(x, y, 0.05 + 0.06 * k, S * (0.14 + 0.08 * k));
    sagGoal = Math.min(0.05, sagGoal + 0.012);
    flexAt(x, y, -0.03);
    sfx(() => crackSound(x / (PW / 2), true, w.ticks, kind));
    b.v = [v[0] * 0.3, v[1] * 0.2, -v[2] * 0.08];
    b.w = b.w.map(c => -c * 0.5) as Vec3;
  } else {
    // Annealed and tempered both give way; the brick carries on.
    const w = kind === 'tempered' ? null : web(x, y, true);
    if (w) { lastWeb = w; sfx(() => crackSound(x / (PW / 2), true, w.ticks, kind)); }
    pending = { at: cClock, x, y, push: k };
    b.v = v.map(c => c * 0.3) as Vec3;
  }
  ribbons();
}
function stepBrick(dt: number) {
  const b = brick!, g = grav();
  b.acc += dt;
  const n = Math.min(8, Math.floor(b.acc / H));
  b.acc = n === 8 ? 0 : b.acc - n * H;
  for (let i = 0; i < n && !b.sleep; i++) {
    if (b.flying) {
      const p = b.p, v = b.v, w = b.w, q = b.q;
      v[1] -= g * H;
      p[0] += v[0] * H; p[1] += v[1] * H; p[2] += v[2] * H;
      const dx = 0.5 * H * (w[0] * q[3] + w[1] * q[2] - w[2] * q[1]), dy = 0.5 * H * (w[1] * q[3] + w[2] * q[0] - w[0] * q[2]);
      const dz = 0.5 * H * (w[2] * q[3] + w[0] * q[1] - w[1] * q[0]), dw = -0.5 * H * (w[0] * q[0] + w[1] * q[1] + w[2] * q[2]);
      q[0] += dx; q[1] += dy; q[2] += dz; q[3] += dw;
      const ql = Math.hypot(...q);
      for (let k = 0; k < 4; k++) q[k] /= ql;
      // The nearest corner decides when the brick reaches the glass.
      let zMin = 1e9;
      for (let k = 0; k < 8; k++) zMin = Math.min(zMin, qrot(q, b.cp[3 * k], b.cp[3 * k + 1], b.cp[3 * k + 2], tv)[2] + p[2]);
      if (state === 'shattered' ? p[2] < FD / 2 : zMin <= T / 2) {
        b.flying = false;
        if (state !== 'shattered') strike(clamp(p[0], -PW / 2, PW / 2), clamp(p[1] - FH / 2, -PH / 2, PH / 2));
      }
    } else stepBody(b, g, b.t);
    b.t += H;
    if (++b.steps % REC === 0 && b.trk.length < 900) b.trk.push(Float32Array.from([...b.p, ...b.q]));
  }
  brickPose();
  // Seen through the glass, the brick lives in the backdrop.
  if (b.p[2] < 0) backDirty = true;
}
// Rewind plays the brick's track backwards by n records.
function rewindBrick(n: number) {
  const b = brick!;
  b.ri -= n;
  if (b.ri <= 0 && rw) return removeBrick();
  b.ri=Math.max(0,b.ri);
  const i0 = Math.floor(b.ri), f = b.ri - i0, A = b.trk[i0], B = b.trk[Math.min(b.trk.length - 1, i0 + 1)];
  for (let k = 0; k < 3; k++) b.p[k] = lerp(A[k], B[k], f);
  const sg = A[3] * B[3] + A[4] * B[4] + A[5] * B[5] + A[6] * B[6] < 0 ? -1 : 1;
  for (let k = 0; k < 4; k++) b.q[k] = lerp(A[3 + k], sg * B[3 + k], f);
  const ql = Math.hypot(...b.q);
  for (let k = 0; k < 4; k++) b.q[k] /= ql;
  brickPose();
  if (b.p[2] < 0) backDirty = true;
}

/* ---------- views and repairs ---------- */
let homeZ=5, viewTexture: THREE_NS.Texture | null=null;
function fitView() {
  const size=wallMat.uniforms.uViewSize.value;
  if (!viewTexture) return size.set(0,0);
  const {width,height}=viewTexture.image, aspect=width/height;
  const h=Math.max(PH*1.26,PW*1.12/aspect)*(1-WALLZ/homeZ);
  size.set(h*aspect,h);
}
function changeView() {
  const id=backdrop;
  viewTexture?.dispose();
  viewTexture=null;
  wallMat.uniforms.tView.value=null;
  fitView();
  backDirty=true;
  wake();
  if (id==='city') return;
  new THREE.TextureLoader().load(`./${id}.webp`, tex=>{
    if (backdrop!==id) {tex.dispose();return;}
    tex.colorSpace=THREE.SRGBColorSpace;
    viewTexture?.dispose();
    viewTexture=wallMat.uniforms.tView.value=tex;
    fitView();
    backDirty=true;
    wake();
  });
}
const goldCanvas=document.createElement('canvas');
goldCanvas.width=1536;
goldCanvas.height=1024;
let goldMap: THREE_NS.CanvasTexture;
function clearGold() {
  goldCanvas.getContext('2d')!.clearRect(0,0,goldCanvas.width,goldCanvas.height);
  if (goldMap) goldMap.needsUpdate=true;
}
function gild() {
  const ctx=goldCanvas.getContext('2d')!, w=goldCanvas.width, h=goldCanvas.height;
  ctx.strokeStyle='white';
  ctx.lineWidth=3;
  ctx.lineCap='round';
  ctx.beginPath();
  for (const s of segs) {
    ctx.moveTo((s.ax/PW+.5)*w,(.5-s.ay/PH)*h);
    ctx.lineTo((s.bx/PW+.5)*w,(.5-s.by/PH)*h);
  }
  ctx.stroke();
  goldMap.needsUpdate=true;
}

/* ---------- freeze and recorded playback ---------- */
const replay=document.querySelector<HTMLElement>('#replay')!, scrub=replay.querySelector('input')!;
let crackDuration=0, brickOffset=0, liveClock=0, playhead=-1;
function seek(s:number) {
  const cracks=Math.max(.01,crackDuration)*60;
  const pos=s*(cracks+frames.length-1)-cracks;
  pane.visible=pos<0;
  shardMesh.visible=!pane.visible;
  cClock=pos<0 ? (pos+cracks)/60 : liveClock;
  if (frames.length) {applyFrame(Math.max(0,Math.min(pos,frames.length-1)));upload();}
  if (brick && brick.trk.length) {
    brick.ri=clamp(brickOffset+pos,0,brick.trk.length-1);
    rewindBrick(0);
  }
  showDust(Math.max(0,pos/60));
}
scrub.oninput=()=>{
  if (!frozen) return;
  playhead=scrub.valueAsNumber/1000;
  if (frames.length) seek(playhead);
  else cClock=liveClock*playhead;
  draw();
};
function freeze(on:boolean) {
  if (!ready || rw || frozen===on) return;
  if (on) {
    endUse();
    endFlash(false);
    if (playhead<0) {
      liveClock=cClock;
      if (sim) record();
    }
    scrub.value=String(playhead<0 ? 1000 : Math.round(playhead*1000));
    scrub.hidden=!frames.length && !liveClock;
  } else {
    if (playhead>=0 && !frames.length) { cClock=liveClock; playhead=-1; }
    wake();
  }
  frozen=on;
  replay.hidden=!on || scrub.hidden;
  ui.action('freeze').pressed=on;
  ui.action('freeze').label=on?'Resume':'Freeze';
  draw();
}
function playRecorded(dt:number) {
  playhead=Math.min(1,playhead+dt/(Math.max(.01,crackDuration)+(frames.length-1)/60));
  seek(playhead);
  if (playhead===1) playhead=-1;
}

/* ---------- impact and suspended chips ---------- */
let extras: THREE_NS.Group, dust: THREE_NS.Points<THREE_NS.BufferGeometry,THREE_NS.PointsMaterial>;
let ball: THREE_NS.Mesh, cable: THREE_NS.Mesh;
let nextLayer=1, waveAge=9, impactX=0, impactY=0;
function createExtras() {
  extras=new THREE.Group();
  scene.add(extras);
  ball=new THREE.Mesh(new THREE.SphereGeometry(.155,32,20),new THREE.MeshStandardMaterial({color:0x565b63,metalness:.86,roughness:.27}));
  cable=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,1,8),new THREE.MeshStandardMaterial({color:0x878994,metalness:.78}));
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(720*3),3));
  dust=new THREE.Points(g,new THREE.PointsMaterial({color:0xd8f1ff,size:.008,transparent:true,depthWrite:false}));
  dust.frustumCulled=false;
  dust.visible=ball.visible=cable.visible=false;
  extras.add(ball,cable,dust);
}
function impact(x:number,y:number) {
  impactX=x;
  impactY=y;
  waveAge=0;
}
function showDust(t:number) {
  dust.visible=!reduce && t>0 && t<2.4;
  if (!dust.visible) return;
  const attr=dust.geometry.getAttribute('position');
  for(let i=0;i<attr.count;i++) {
    const a=i*2.39996, r=(.15+1.15*(i%47)/47)*(1-Math.exp(-t*4));
    attr.setXYZ(i,impactX+Math.cos(a)*r,1+impactY+Math.sin(a)*r-.38*t*t,.03+r*Math.sin(i*17)*.67);
  }
  attr.needsUpdate=true;
  dust.material.opacity=.75*(1-t/2.4);
}

/* ---------- pendulum ---------- */
interface Swing {x:number;y:number;angle:number;speed:number;released:boolean;hit:boolean}
let ballState:Swing|null=null;
function stopBall() {
  ballState=null;
  ball.visible=cable.visible=false;
}
function swing(dt:number) {
  const b=ballState!;
  const len=2.45-b.y;
  if (!b.released && using) {
    b.angle=clamp(.24+Math.hypot(using.at.x-b.x,using.at.y-b.y)/len, .24,1.08);
  } else {
    b.speed-=Math.sin(b.angle)*dt*10/len;
    b.angle+=b.speed*dt;
    if (!b.hit && len*Math.sin(b.angle)<.11) {
      b.hit=true;
      tap(b.x,b.y,true);
      if (pending) pending.push=1;
      else if (mode()==='armored' || mode()==='laminated') b.speed*=-.6;
      sfx(()=>thudSound(b.x/XB,1));
    }
    if (b.hit && (b.angle<-.7 || b.speed>=0 && b.angle>.12 || Math.abs(b.speed)<.01)) {stopBall();return;}
  }
  const z=len*Math.sin(b.angle), y=len*Math.cos(b.angle);
  ball.visible=cable.visible=true;
  ball.position.set(b.x,3.45-y,z);
  cable.position.set(b.x,3.45-y*.5,z*.5);
  cable.scale.y=len;
  cable.rotation.x=-b.angle;
}

/* ---------- scored glass and loose shards ---------- */
let stroke:Vec2[]=[], outline:Vec2[]=[], flicked:Body|null=null;
let force:Vec2=[0,0], previous:Vec2=[0,0], resonance=0;
function resetExtras() {
  clearTimeout(holdT2);
  using=null;
  stopBall();
  stroke=[]; outline=[]; flicked=null;
  dust.visible=false;
  waveAge=9;
  resonance=0;
  playhead=-1;
  if (frozen) {
    frozen=false;
    replay.hidden=true;
    ui.action('freeze').pressed=false;
    ui.action('freeze').label='Freeze';
  }
}
function ringPane(x:number) {
  const a=live();
  if (!a || voices>=MAXV) return;
  const dst=bus(a,x/XB), freq=220*Math.pow(2,[0,5,-4,-7,3,9,-2,7,12,10,-5,4,-12,14,2][KINDS.indexOf(glass)]/12);
  const [o,gs]=partials(a,dst,a.currentTime+LEAD,freq,RING,RING_G,RING_D.map(d=>d*2),level());
  track(o,...gs,dst);
}
function score(x:number,y:number) {
  if (!stroke.length || stroke.length>=180) return;
  const [a,b]=stroke[stroke.length-1], d=Math.hypot(x-a,y-b);
  if (d<S*.014) return;
  const chain=tool==='trace', start=chain ? Math.max(cClock,growEnd):cClock;
  const t=start+(chain ? d*1.1 : .008);
  addSeg(a,b,x,y,start,t,1.7);
  if (chain && stroke.length%3===0) {
    const dir=Math.atan2(y-b,x-a)+(stroke.length%2?1:-1)*rnd(.55,1.4);
    grow(x,y,dir,S*rnd(.08,.26),t,r=>r*.6,.86,.31,null);
    sfx(()=>tinkle(.07,1.3,x/XB));
  }
  growEnd=Math.max(growEnd,t);
  for(const s of segs) growEnd=Math.max(growEnd,s.tb);
  stroke.push([x,y]);
  state='cracked';
  ribbons();showChip();wake();
}
function closeCut() {
  if (stroke.length<3) return;
  if (polyArea(stroke.flat())<0) stroke.reverse();
  if (polyArea(stroke.flat())<.001) return;
  outline=stroke;
  const [a,b]=stroke[0], [x,y]=stroke[stroke.length-1];
  addSeg(x,y,a,b,cClock,cClock+.05,2);
  growEnd=Math.max(growEnd,cClock+.05);
  ribbons();wake();
}
function punch(x:number,y:number) {
  let inside=false;
  outline.forEach(([a,b],i)=>{
    const [c,d]=outline[(i+1)%outline.length];
    if ((b>y)!==(d>y) && x<a+(y-b)*(c-a)/(d-b)) inside=!inside;
  });
  if (!inside) return false;
  // The cutout falls as one body. Triangles around the hole stay in the frame.
  const w=PW/2,h=PH/2;
  const border=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>new THREE.Vector2(u,v));
  const hole=outline.map(([u,v])=>new THREE.Vector2(u,v)), verts=border.concat(hole);
  const polys=THREE.ShapeUtils.triangulateShape(border,[hole]).map(tri=>{
    const pts=tri.map(i=>verts[i].toArray());
    return (polyArea(pts.flat())<0 ? pts.reverse():pts).flat();
  });
  const size=polyArea(outline.flat());
  if (!buildShards([outline.flat(),...polys])) return false;
  for (const b of bodies) {
    if (Math.abs(b.size*b.size-size)>.000001) b.hang=true;
    else { b.v=[0,.1,-1.4]; b.w=[2,1,.4]; }
  }
  impact(x,y); drop(); wake();
  sfx(()=>popSound(x/XB,1));
  return true;
}
function gather(x:number,y:number) {
  if (!sim) return;
  hfInit();
  for(const b of bodies) {
    if (b.sweep || b.hang) continue;
    if (tool==='brush') {
      if (Math.hypot(x-b.p[0],y+1-b.p[1])>.38) continue;
      b.sweep=(force[0]===0 ? x>=0?1:-1 : Math.sign(force[0]))*3.2;
    }
    b.sleep=false;
    b.still=b.lain=0;
    b.rel=sim.t;
  }
  sim.active=true;wake();
}
function moveUse(x:number,y:number) {
  if (!using) return;
  force=[clamp((x-previous[0])*44,-5,5),clamp((y-previous[1])*44,-5,5)];
  previous=[x,y];
  if (tool==='brush') gather(x,y);
  else if (tool==='cut' || tool==='trace') score(x,y);
  if (flicked) flicked.v=[...force,.6];
}
// One press: the tool acts now, and a hold does more.
let using: UseState | null = null, holdT2 = 0;
function beginUse(at: { x: number; y: number }, hard: boolean) {
  if (frozen || rw || playhead>=0) return;
  endUse();
  using = { at, t0: performance.now() };
  previous=[at.x,at.y]; force=[0,0]; flicked=null;
  if (tool==='magnet' || tool==='brush') {
    if (!sim && !pending) tap(at.x,at.y,true);
    if (sim) gather(at.x,at.y);
  } else if (state==='shattered') knock(at.x,at.y);
  else if (tool==='fork') {
    ringPane(at.x);
    flexAt(at.x,at.y,.021);
    holdT2=setTimeout(()=>{
      if (!using || frozen || pending || rw || state==='shattered') return;
      const {x,y}=using.at;
      tap(x,y,true);
      pending={at:growEnd,x,y};
      resonance=0;
      wake();
    },1500);
  } else if (tool==='ball') {
    ballState={x:at.x,y:at.y,angle:.24,speed:0,released:false,hit:false};
    showChip();
  } else if (tool==='cut' || tool==='trace') {
    if (pending) return;
    if (tool==='cut' && outline.length && punch(at.x,at.y)) return;
    stroke=[[at.x,at.y]];
    ringPane(at.x);
  } else if (tool === 'hammer') {
    tap(at.x, at.y, hard);
    // On armored glass a held hammer pounds on, four blows a second.
    const pound = () => { if (!using || mode() !== 'armored') return; tap(at.x, at.y, true); holdT2 = setTimeout(pound, 250); };
    holdT2 = setTimeout(() => (mode() === 'armored' ? pound() : press(at.x, at.y)), 480);
  } else if (tool === 'gun') {
    shoot(at.x, at.y);
    // Held, the gun fires on, about ten rounds a second.
    const auto = () => {
      if (!using) return;
      const sp = S * 0.012;
      shoot(clamp(at.x + rnd(-sp, sp), -PW / 2 + BEAD, PW / 2 - BEAD), clamp(at.y + rnd(-sp, sp), -PH / 2 + BEAD, PH / 2 - BEAD), true);
      holdT2 = setTimeout(auto, 95);
    };
    holdT2 = setTimeout(auto, 260);
  } else using.wind = true;
  wake();
}
function endUse() {
  clearTimeout(holdT2);
  release();
  const u = using;
  using = null;
  if (u && tool==='cut') closeCut();
  stroke=[];
  resonance=0;
  if (ballState) ballState.released=true;
  if (u && tool==='magnet' && sim) for (const b of bodies) {
    if (b.hang || b.sweep) continue;
    b.rel=sim.t;
    b.v=[force[0]+rnd(-.7,.7),force[1]+rnd(.1,1),rnd(-1,1)];
    b.w=[rnd(-6,6),rnd(-4,4),2];
  }
  if (u && u.wind) throwBrick(u.at.x, u.at.y, windPower(u));
}
// A longer wind-up throws harder.
const windPower = (u: UseState) => 0.35 + 0.65 * clamp((performance.now() - u.t0) / 900);

/* ---------- one loop, only while something moves ---------- */
let raf = 0, last = 0, onScreen = true, slow = 0, drift = 0, dClock = 0, liveUntil = 0;
function wake() {
  if (!raf && ready && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
// Use sets the city drifting for a while.
function stir() {
  liveUntil = performance.now() + 3000;
  wake();
}
function frame(ms: number) {
  raf = 0;
  if (frozen) { draw(); return; }
  const raw = Math.max(0, (ms - last) / 1000), elapsed = Math.min(raw, 1 / 30);
  // Only the glass and projectile run in slow motion.
  const dt = rw ? elapsed : elapsed*(slowMotion ? .25 : bullet && !reduce && waveAge<.35 ? .075 : 1);
  last = ms;
  if (playhead>=0 && !rw) {playRecorded(dt);draw();wake();return;}
  // Sustained slow frames drop the pixel ratio to 1.
  if (!lowDpr) {
    slow = raw > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 20) { lowDpr = true; dispatchEvent(new Event('perf-low')); }
  }
  let busy = !!pending;
  if (waveAge<.5) {waveAge+=dt;busy=true;}
  if (ballState && !rw) {swing(dt);busy=true;}
  if (using && tool==='fork' && !pending && !rw && state!=='shattered') {
    const {x,y}=using.at;
    flex.x=x; flex.y=y;
    resonance=clamp((ms-using.t0)/1500);
    busy=true;
  }
  if (rw) { stepRewind(dt); busy = true; }
  else if (cClock < growEnd + GLOW) { cClock = Math.min(cClock + dt, growEnd + GLOW); busy = true; }
  if (pending && cClock >= pending.at) shatter();
  if (flex.t < 0.7) { flex.t += dt; busy = true; }
  if (sim && sim.active && !rw) {
    stepSim(dt); upload(); busy = true;
    if (nextLayer<layers && sim.t>=nextLayer*.38) {
      nextLayer++;
      sfx(()=>shatterSound(impactX/XB));
    }
    showDust(sim.t);
    if (!sim.active) dust.visible=false;
  }
  if (bulge && !rw) { stepBulge(dt); busy = true; }
  if (brick && !brick.sleep && !rw) { stepBrick(dt); busy = true; }
  if (using && using.wind) busy = true;
  if (flash) { stepFlash(); busy = true; }
  // Dents and the bow ease toward their goals.
  const ez = reduce ? 1 : 1 - Math.exp(-dt * 9);
  for (const D of dents) if (Math.abs(D.goal - D.sink) > 1e-5) { D.sink += (D.goal - D.sink) * ez; busy = true; }
  if (Math.abs(sagGoal - sag) > 1e-5) { sag += (sagGoal - sag) * (reduce ? 1 : ez * 0.4); busy = true; }
  // The city drifts while in use, then eases to a stop.
  const want = !reduce && backdrop==='city' && ms < liveUntil ? 1 : 0;
  if (want || drift > 0) {
    drift += (want - drift) * (1 - Math.exp(-elapsed * (want ? 1.5 : 0.8)));
    if (!want && drift < 0.01) drift = 0;
    dClock += elapsed * drift;
    bokehMat.uniforms.uT.value = dClock;
    backDirty = true;
    busy = true;
  }
  draw();
  // A wake during this frame may already hold the next one.
  if (busy && onScreen && !document.hidden) raf ||= requestAnimationFrame(frame);
  else if (!raf) rest();
}
function draw() {
  if (backDirty) renderBack();
  if (crackDirty || cClock !== lastCT) { renderCracks(); lastCT = cClock; crackDirty = false; }
  const [hz, tau] = RINGF[glass], k = flex.t < 0.7 ? Math.cos(flex.t * TAU * hz) * Math.exp(-flex.t / tau) : 0;
  const buzz = reduce ? 0 : resonance*.096*Math.sin(resonance*TAU*18);
  paneMat.uniforms.uFlex.value.set(flex.x, flex.y, flex.a * k + buzz, S * 0.3);
  paneMat.uniforms.uWave.value.set(impactX,impactY,bullet && !reduce && !rw ? waveAge*5 : 9);
  paneMat.uniforms.uStretch.value=glass==='molten' ? Math.min(1,sag*9+damage*.16)*bendK : 0;
  // Dents sink away from the viewer.
  const U = paneMat.uniforms.uDent.value;
  dents.forEach((D, i) => U[i].set(D.x, D.y, -D.sink * bendK, D.r));
  paneMat.uniforms.uSag.value = -sag * bendK;
  // The aim ring shows for keys, and grows while a brick winds up.
  const wind = using && using.wind ? windPower(using) : 0;
  mark.visible = (kbd && state !== 'shattered' && !rw) || wind > 0;
  if (mark.visible) {
    const at = wind ? using!.at : aim;
    mark.position.set(at.x, FH / 2 + at.y, T / 2 + 0.004);
    mark.scale.setScalar(1 + 2.2 * Math.max(0, wind - 0.35));
  }
  composer.render();
}

/* ---------- input ---------- */
let ptr = -1, downX = 0, downY = 0, spaceDown = false;
// The pointer's place on the pane; the gun and brick follow it.
const cur = { x: 0, y: 0 };
function toPane(e: PointerEvent) {
  const r = panel.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(paneP, hitV)) return null;
  const x = hitV.x, y = hitV.y - FH / 2;
  if (state==='shattered' && (tool==='magnet'||tool==='brush')) return {x,y};
  return Math.abs(x) < PW / 2 - BEAD && Math.abs(y) < PH / 2 - BEAD ? { x, y } : null;
}
panel.addEventListener('pointerdown', e => {
  if (!ready || ptr >= 0 || (e.pointerType === 'mouse' && e.button !== 0)) return;
  if (frozen || replay.contains(e.target as Node)) return;
  kbd = false;
  const p = toPane(e);
  if (!p) return;
  ptr = e.pointerId;
  downX = e.clientX;
  downY = e.clientY;
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  aim.x = cur.x = p.x;
  aim.y = cur.y = p.y;
  beginUse(cur, e.pointerType === 'pen' && e.pressure > 0.85);
  stir();
});
panel.addEventListener('pointermove', e => {
  if (e.pointerId !== ptr) return;
  if (frozen) return;
  const p = toPane(e);
  if (p) { cur.x = p.x; cur.y = p.y; moveUse(p.x,p.y); }
  // A hammer that drags is no longer a hold.
  if (tool === 'hammer' && Math.hypot(e.clientX - downX, e.clientY - downY) > 14) clearTimeout(holdT2);
});
const lift = (e: PointerEvent) => { if (e.pointerId === ptr) { ptr = -1; endUse(); } };
(['pointerup', 'pointercancel', 'lostpointercapture'] as const).forEach(t => panel.addEventListener(t, lift));
// The aim ring shows only for keyboard use.
panel.addEventListener('focus', () => { kbd = panel.matches(':focus-visible'); if (ready) draw(); });
panel.addEventListener('blur', () => { kbd = false; if (ready) draw(); });
const ARROWS: Record<string, Vec2> = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if ((e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
  const k = e.key;
  if (/^[1-9]$/.test(k)) setTool(TOOL_KEYS[+k - 1]);
  else if (k === ' ') {
    if ((e.target as Element).closest?.('button, a')) return;
    e.preventDefault();
    if (e.repeat || !ready || spaceDown) return;
    kbd = spaceDown = true;
    beginUse(aim, false);
    stir();
    draw();
  } else if (ARROWS[k]) {
    e.preventDefault();
    if (!ready) return;
    kbd = true;
    const st = S * 0.06;
    aim.x = clamp(aim.x + ARROWS[k][0] * st, -PW / 2 + BEAD, PW / 2 - BEAD);
    aim.y = clamp(aim.y + ARROWS[k][1] * st, -PH / 2 + BEAD, PH / 2 - BEAD);
    draw();
  }
});
addEventListener('keyup', e => { if (e.key === ' ' && spaceDown) { spaceDown = false; endUse(); } });
applyLook();
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) stir(); }).observe(panel);
document.addEventListener('visibilitychange', () => { if (!document.hidden) stir(); });

/* ---------- start: WebGL setup in idle slices ---------- */
function failed() {
  (panel.querySelector('.fail') as HTMLElement).hidden = false;
}
async function start() {
  let RoomEnvironment: typeof RoomEnvironmentT, RoundedBoxGeometry: typeof RoundedBoxGeometryT, EffectComposer: typeof EffectComposerT, RenderPass: typeof RenderPassT, UnrealBloomPass: typeof UnrealBloomPassT, OutputPass: typeof OutputPassT;
  try {
    THREE = await import('three');
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
    ({ RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js'));
    [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
      import('../../shared/flashguard-three.js').then(() => import('three/addons/postprocessing/UnrealBloomPass.js')), import('three/addons/postprocessing/OutputPass.js'),
    ]);
  } catch (err) {
    console.error(err);
    return failed();
  }
  stage('build');
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.error(err);
    return failed();
  }
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(CLEAR);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 100);
  ray = new THREE.Raycaster();
  ndc = new THREE.Vector2();
  hitV = new THREE.Vector3();
  tmpV = new THREE.Vector3();
  dbs = new THREE.Vector2();
  paneP = new THREE.Plane(new THREE.Vector3(0, 0, 1), -T / 2);
  floorP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  await idle();

  // The room lights the frame and mirrors in the glass.
  const room = new RoomEnvironment();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(room, 0.04).texture;
  const cubeRT = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  new THREE.CubeCamera(0.1, 100, cubeRT).update(renderer, room);
  room.dispose();
  pm.dispose();
  await idle();

  const V3 = (c: Vec3) => new THREE.Vector3(...c), town = city();
  // Jewel tones for stained glass, as transmission colours.
  const PAL = [lin(0.7, 0.2, 25), lin(0.64, 0.17, 262), lin(0.78, 0.16, 150), lin(0.88, 0.15, 82), lin(0.66, 0.17, 310), lin(0.96, 0.025, 95)];
  wallMat = new THREE.ShaderMaterial({
    vertexShader: WORLD_VS, fragmentShader: WALL_FS,
    uniforms: {
      tView:{value:null},uViewSize:{value:new THREE.Vector2()},
      uSkyTop: { value: V3(lin(0.12, 0.024, 272)) }, uSkyLow: { value: V3(lin(0.2, 0.035, 292)) }, uHaze: { value: V3(lin(0.5, 0.075, 58, 0.6)) },
      uFar: { value: V3(lin(0.21, 0.03, 285)) }, uMid: { value: V3(lin(0.16, 0.024, 282)) }, uNear: { value: V3(lin(0.115, 0.016, 278)) },
      uWinA: { value: V3(lin(0.84, 0.09, 75, 0.32)) }, uWinB: { value: V3(lin(0.86, 0.04, 222, 0.26)) }, uWinC: { value: V3(lin(0.9, 0.02, 100, 0.3)) },
      uFarR: { value: town.far }, uMidR: { value: town.mid }, uNearR: { value: town.near },
    },
  });
  wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), wallMat);
  wall.position.z = WALLZ;
  floorMat = new THREE.ShaderMaterial({
    vertexShader: WORLD_VS, fragmentShader: FLOOR_FS,
    uniforms: {
      uBase: { value: V3(lin(0.15, 0.012, 280)) }, uPool: { value: V3(lin(0.27, 0.02, 285)) }, uSpill: { value: V3(lin(0.36, 0.08, 40, 0.8)) },
      uPoolC: { value: new THREE.Vector2() }, uPoolR: { value: 1 }, uWallZ: { value: WALLZ },
    },
  });
  floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = WALLZ + 200;
  // The city's lights: one instanced quad per light.
  const quad = new THREE.PlaneGeometry(2, 2), bg = new THREE.InstancedBufferGeometry();
  bg.setIndex(quad.index);
  bg.setAttribute('position', quad.getAttribute('position'));
  bg.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(town.A), 4));
  bg.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(town.B), 4));
  bg.setAttribute('aTw', new THREE.InstancedBufferAttribute(new Float32Array(town.TW), 1));
  bg.instanceCount = town.TW.length;
  bokehMat = new THREE.ShaderMaterial({
    vertexShader: BOKEH_VS, fragmentShader: BOKEH_FS, uniforms: { uT: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  bokeh = new THREE.Mesh(bg, bokehMat);
  bokeh.frustumCulled = false;
  frameMat = new THREE.MeshPhysicalMaterial({ roughness: 0.46, clearcoat: 0.4, clearcoatRoughness: 0.32, envMapIntensity: 0.8 });
  beadMat = new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, envMapIntensity: 0.7 });
  frameShader(frameMat, seamU);
  frameShader(beadMat, seamU);
  frameG = new THREE.Group();
  // A key light from the upper left; the city glow rims the frame from behind.
  const key = new THREE.DirectionalLight(new THREE.Color(...lin(0.97, 0.02, 85)), 1.7);
  key.position.set(-0.45, 0.75, 0.5);
  const back = new THREE.DirectionalLight(new THREE.Color(...lin(0.8, 0.09, 60)), 0.9);
  back.position.set(0.25, 0.35, -1);
  scene.add(wall, floor, bokeh, frameG, key, back);

  backRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  // The screen shows the backdrop target on one quad behind the glass.
  bgMat = new THREE.ShaderMaterial({
    vertexShader: BACK_VS, fragmentShader: BACK_FS, depthTest: false, depthWrite: false,
    uniforms: { tBack: { value: backRT.texture }, uRes: { value: new THREE.Vector2(1, 1) } },
  });
  bgQuad = new THREE.Mesh(quad, bgMat);
  bgQuad.frustumCulled = false;
  bgQuad.renderOrder = -1;
  scene.add(bgQuad);
  crackRT = new THREE.WebGLRenderTarget(256, 144, { depthBuffer: false });
  flashU.value = new THREE.Vector4(0, 0, 0, 0);
  flashS.value = new THREE.Vector2(0.02, 0);
  goldMap = new THREE.CanvasTexture(goldCanvas);
  createExtras();
  const glassU = () => ({
    uFinish:{value:0},uStretch:{value:0},tGold:{value:goldMap},uWave:{value:new THREE.Vector3(0,0,9)},
    tBack: { value: backRT.texture }, tCrack: { value: crackRT.texture }, tEnv: { value: cubeRT.texture },
    uRes: { value: new THREE.Vector2(1, 1) }, uTexel: { value: new THREE.Vector2(1 / 256, 1 / 144) }, uPane: { value: new THREE.Vector2(PW, PH) },
    uRefr: { value: 0.25 }, uOpacity: { value: 1 }, uCrackK: { value: 1 }, uEdge: { value: 1 }, uEnvI: { value: 0.4 },
    uWallZ: { value: WALLZ }, uLine: { value: 1 }, uDisp: { value: 0.18 }, uBend: { value: 0.7 },
    uAbs: { value: new THREE.Vector3(0.07, 0.016, 0.05) }, uQuench: { value: 0 }, uReed: { value: 0 }, uDich: { value: 0 }, uArmor: { value: 0 },
    uStain: { value: 0 }, uRice: { value: 0 }, uCells: { value: Array.from({ length: NCELL }, () => new THREE.Vector3(99, 99, 0)) }, uPal: { value: PAL.map(c => V3(c)) },
    uFlash: flashU, uFlashS: flashS, uFlashC: { value: V3(lin(0.96, 0.035, 80, 1)) },
    uBoxA: { value: new THREE.Vector4() }, uBoxB: { value: new THREE.Vector4() }, uKey: { value: V3(lin(0.97, 0.025, 80, 0.6)) },
  });
  paneMat = new THREE.ShaderMaterial({ vertexShader: PANE_VS, fragmentShader: GLASS_FS, transparent: true, uniforms: {
    ...glassU(), uFlex: { value: new THREE.Vector4(0, 0, 0, 1) }, uSag: { value: 0 },
    uDent: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 1)) },
  } });
  pane = new THREE.Mesh(new THREE.BufferGeometry(), paneMat);
  xfTex = new THREE.DataTexture(new Float32Array(CAPS * 3 * 8), CAPS * 3 * 2, 1, THREE.RGBAFormat, THREE.FloatType);
  xfTex.needsUpdate = true;
  shardMat = new THREE.ShaderMaterial({ vertexShader: SHARD_VS, fragmentShader: GLASS_FS, transparent: true, uniforms: { ...glassU(), tXf: { value: xfTex } } });
  shardMat.uniforms.uRefr.value = 0.07;
  shardMat.uniforms.uEdge.value = 0;
  shardMat.uniforms.uLine.value = 0.6;
  shardMat.uniforms.uDisp.value = 0.12;
  shardMat.uniforms.uBend.value = 0.25;
  // One stand-in triangle lets the shard shader compile up front.
  const stand = new THREE.BufferGeometry();
  stand.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0], 3));
  stand.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  stand.setAttribute('aPuv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
  stand.setAttribute('aSid', new THREE.Float32BufferAttribute([0, 0, 0], 1));
  stand.setAttribute('aSide', new THREE.Float32BufferAttribute([0, 0, 0], 1));
  shardMesh = new THREE.Mesh(stand, shardMat);
  shardMesh.frustumCulled = pane.frustumCulled = false;
  // The keyboard aim ring keeps the dark-theme focus colour.
  mark = new THREE.Mesh(new THREE.RingGeometry(0.028, 0.038, 40), new THREE.MeshBasicMaterial({ color: 0x40e2f3, toneMapped: false, depthTest: false, transparent: true }));
  mark.renderOrder = 2;
  mark.visible = false;
  scene.add(pane, shardMesh, mark);
  crackScene = new THREE.Scene();
  crackCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  crackMat = new THREE.ShaderMaterial({
    vertexShader: CRACK_VS, fragmentShader: CRACK_FS, uniforms: { uTime: { value: 0 } },
    depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
  crackMesh = new THREE.Mesh(new THREE.BufferGeometry(), crackMat);
  crackMesh.frustumCulled = false;
  const hg = new THREE.InstancedBufferGeometry();
  hg.setIndex(quad.index);
  hg.setAttribute('position', quad.getAttribute('position'));
  hg.setAttribute('aHole', new THREE.InstancedBufferAttribute(new Float32Array(HOLES * 4), 4).setUsage(THREE.DynamicDrawUsage));
  hg.instanceCount = 0;
  holeMesh = new THREE.Mesh(hg, new THREE.ShaderMaterial({
    vertexShader: HOLE_VS, fragmentShader: HOLE_FS, uniforms: { uTime: crackMat.uniforms.uTime },
    depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }));
  holeMesh.frustumCulled = false;
  crackScene.add(crackMesh, holeMesh);
  // A plain clay brick with mottled colour.
  const brickMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(...lin(0.44, 0.08, 36)), roughness: 0.92 });
  brickMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <color_fragment>', `#include <color_fragment>
  vec3 c = floor(vLoc * 140.0);
  diffuseColor.rgb *= 0.8 + 0.3 * fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))) * 43758.5453);`);
  };
  brickMesh = new THREE.Mesh(new RoundedBoxGeometry(BX, BY, BZ, 2, 0.008), brickMat);
  brickMesh.visible = false;
  // The flash sits between the eye and the pane and lights the frame.
  const add = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending };
  const plane = new THREE.PlaneGeometry(1, 1);
  flashCore = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    vertexShader: FLASH_VS, fragmentShader: FLASH_FS, ...add,
    uniforms: { uSeed: { value: 0 }, uK: { value: 1 }, uCore: { value: new THREE.Color(...lin(0.99, 0.06, 100, 4)) }, uRay: { value: new THREE.Color(...lin(0.9, 0.15, 90, 3)) } },
  }));
  flashMesh = new THREE.Group();
  flashMesh.add(flashCore);
  flashMesh.children.forEach(m => { m.renderOrder = 3; m.frustumCulled = false; });
  flashMesh.visible = false;
  flashLight = new THREE.PointLight(new THREE.Color(...lin(0.96, 0.03, 80)), 0, 0, 2);
  scene.add(brickMesh, flashMesh, flashLight);

  panel.prepend(canvas);
  // The backdrop draws only into its target.
  wall.visible = floor.visible = bokeh.visible = false;
  // The scene renders linear, then bloom, then tone mapping on output.
  // Only highlights above the threshold bloom: speculars, the flash, lit cracks.
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.42, 0.72);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  fitRenderer(renderer, panel, 2, onSize, 4.2e6);
  // A panel with no size yet still gets a frame.
  if (!built) onSize(16, 9);
  await idle();
  shardMesh.visible = brickMesh.visible = flashMesh.visible = mark.visible = true;
  // Async compile keeps the shader builds off the main thread.
  // Each scene compiles for its own target, so the first tap compiles nothing.
  renderer.setRenderTarget(composer.readBuffer);
  const warm = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(crackRT);
  const warmCracks = renderer.compileAsync(crackScene, crackCam);
  renderer.setRenderTarget(null);
  await Promise.all([warm, warmCracks]);
  // One hidden draw takes each program's first-use cost before the canvas shows.
  renderBack();
  composer.render();
  renderCracks();
  shardMesh.visible = brickMesh.visible = flashMesh.visible = mark.visible = false;
  applyLook();
  renderCracks();
  ready = true;
  if (backdrop!=='city') changeView();
  draw();
  stir();
  requestAnimationFrame(() => { canvas.classList.add('on'); stage('first-frame'); });
}
start().catch(err => { console.error(err); failed(); });
