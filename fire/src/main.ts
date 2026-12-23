import { initPage, audioKit, whenVisible, reduced, onReducedChange, oklchRgb, quality as siteQuality, setQuality as setSiteQuality, onQuality, pixelRatio, stage, buildSteps } from '../../shared/stim.js';
import { createFire } from '../../shared/fire.js';
import type * as Three from 'three/webgpu';
import type { ComputeNode, Node, PassNode } from 'three/webgpu';

// r187 types: a node carries its TSL methods itself, and a number stands in for a node.
type TSLNode = Node;
type NodeRepresentation = Node | number;
// A uniform's node type follows its value.
type UniformNode<T> = T extends number ? Node<'float'> : T extends Three.Vector2 ? Node<'vec2'> : T extends Three.Vector3 ? Node<'vec3'> : T extends Three.Color ? Node<'color'> : T extends Three.Matrix4 ? Node<'mat4'> : Node;
type Uniform<T> = UniformNode<T> & { value: T };
type FireUniforms = {
  time: Uniform<number>; size: Uniform<Three.Vector3>; buoyancy: Uniform<number>; turbulence: Uniform<number>; vorticity: Uniform<number>;
  swirl: Uniform<number>; wind: Uniform<Three.Vector3>; cooling: Uniform<number>; dissipation: Uniform<number>;
  emitDensity: Uniform<number>; emitTemperature: Uniform<number>; emitGain: Uniform<number>; emitCount: Node<'uint'> & { value: number };
  emitMatrix: Uniform<Three.Matrix4>; sourcePosition: Uniform<Three.Vector3>; sourceVelocity: Uniform<Three.Vector3>; sourceSpeed: Uniform<number>;
  gustPosition: Uniform<Three.Vector3>; gustVelocity: Uniform<Three.Vector3>; intensity: Uniform<number>; glowSpread: Uniform<number>;
  startColor: Uniform<Three.Color>; midColor: Uniform<Three.Color>; endColor: Uniform<Three.Color>; smokeTint: Uniform<Three.Color>;
  tintStart: Uniform<Three.Color>; tintMid: Uniform<Three.Color>; tintEnd: Uniform<Three.Color>; tintFeed: Uniform<number>; tintSpot: Uniform<Three.Vector2>;
};
type StorageNode = TSLNode & { element(index: NodeRepresentation): Node<'vec4'> };
type Compute = TSLNode & { compute(count: number): ComputeNode };
type ScenePass = PassNode & { setLayers(layers: Three.Layers): void; setResolutionScale(scale: number): void; compileAsync(renderer: Three.WebGPURenderer): Promise<void> };
type RenderPipeline = { outputNode: NodeRepresentation; render(): void };
type NodeMaterial = Three.MeshStandardMaterial & { emissiveNode: TSLNode };
// The renderer's private animation loop: r187 types no longer list it.
type Animation = { _requestId: number | null; start(): void; stop(): void; nodes: { nodeFrame: { update(): void } } };
const loopOf = (r: Three.WebGPURenderer) => (r as unknown as { _animation: Animation })._animation;
type Colour = [number, number, number];
type BaseId = 'wood' | 'methanol' | 'magnesium';
type SaltId = 'strontium' | 'lithium' | 'calcium' | 'sodium' | 'barium' | 'boron' | 'copper' | 'cesium' | 'potassium';
type FuelId = BaseId | SaltId;
type Motion = 'steady' | 'gusts' | 'twister' | 'pulse';
type Quality = 'low' | 'medium' | 'standard' | 'high';
type Chem = { ramp: [Colour, Colour, Colour, Colour]; smoke: number; crackle: number; sparks: number; spark: Colour; sputter: number; glow?: number };
type Feel = { buoy: number; life: number; turb: number; flick: number; kick: number; ember: number; size: number; drag: number; fall: number; tone: number };
type AudioKit = ReturnType<typeof audioKit> & { out: GainNode; noise: AudioBuffer };
type Roar = { lp: BiquadFilterNode; g: GainNode };
type Grain = { p: Three.Vector3; v: Three.Vector3; t: number; T: number; spot: Three.Vector2; spin: number };
type Press = { x: number; y: number; t: number; onBlock: boolean; moved: boolean; at: Three.Vector3 };
type Libs = [
  typeof import('three/webgpu'),
  typeof import('three/tsl'),
  typeof import('three/addons/tsl/math/curlNoise.js'),
  typeof import('three/addons/math/ImprovedNoise.js'),
  typeof import('three/addons/tsl/display/GaussianBlurNode.js'),
  typeof import('three/addons/tsl/display/BloomNode.js'),
  typeof import('three/addons/controls/DragControls.js'),
  typeof import('three/addons/utils/BufferGeometryUtils.js'),
  typeof import('three/addons/geometries/RoundedBoxGeometry.js'),
];

stage('libs');
// Adapted from the three.js webgpu_volume_fire example (MIT).
const panel = document.getElementById('fire') as HTMLElement;

/* ---------- sound: crackle, roar, whoosh and flare ---------- */
// All sound is synthesised; it starts after the first gesture.
const kit = audioKit({ gain: 0.6, noiseSeconds: 2 }) as AudioKit;
let roar: Roar | null = null, nextCrackle = 0, lastWhoosh = 0;
// A brown noise loop feeds the low roar.
function roarVoice(ac: AudioContext) {
  if (roar) return roar;
  const len = ac.sampleRate * 3, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < len; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5; }
  // A linear tilt joins the loop ends, so the seam stays silent.
  const tilt = d[len - 1] - d[0];
  for (let i = 0; i < len; i++) d[i] -= tilt * (i / len);
  const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; src.loop = true;
  lp.type = 'lowpass'; lp.frequency.value = 200; lp.Q.value = 0.8;
  g.gain.value = 0;
  src.connect(lp).connect(g).connect(kit.out);
  src.start();
  roar = { lp, g };
  return roar;
}
// A crackle is a short noise band between 1 and 6 kHz.
function crackle(ac: AudioContext, t: number, amt: number) {
  const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
  const dur = 0.003 + Math.random() ** 2 * 0.02;
  src.buffer = kit.noise;
  bp.type = 'bandpass'; bp.frequency.value = 1000 * 6 ** Math.random(); bp.Q.value = 1.5 + Math.random() * 4;
  g.gain.setValueAtTime(amt * (0.25 + Math.random() ** 3 * 1.4), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(kit.out);
  src.start(t, Math.random() * 1.9, dur + 0.01);
}
// A pop is a lower snap, then a spray of small crackles.
function pop(ac: AudioContext, t: number, amt: number) {
  const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = kit.noise;
  bp.type = 'bandpass'; bp.frequency.value = 450 + Math.random() * 800; bp.Q.value = 1.2;
  g.gain.setValueAtTime(amt * 1.6, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  src.connect(bp).connect(g).connect(kit.out);
  src.start(t, Math.random() * 1.9, 0.04);
  const n = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < n; i++) crackle(ac, t + 0.01 + Math.random() * 0.07, amt * 0.6);
}
// A fast drag sweeps a band of noise up and down.
function whoosh(ac: AudioContext, amt: number) {
  const t = ac.currentTime, src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = kit.noise;
  bp.type = 'bandpass'; bp.Q.value = 1.1;
  bp.frequency.setValueAtTime(320, t);
  bp.frequency.exponentialRampToValueAtTime(1500 + 1200 * amt, t + 0.12);
  bp.frequency.exponentialRampToValueAtTime(420, t + 0.5);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.25 + 0.35 * amt, t + 0.07);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  src.connect(bp).connect(g).connect(kit.out);
  src.start(t, Math.random(), 0.6);
}
// A flare is a low whump: a falling sine under opening noise.
function whump() {
  const ac = kit.live(); if (!ac || !kit.noise) return;
  const t = ac.currentTime;
  const o = ac.createOscillator(), og = ac.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.5);
  og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.7, t + 0.03); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  o.connect(og).connect(kit.out); o.start(t); o.stop(t + 0.65);
  const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = kit.noise;
  lp.type = 'lowpass'; lp.Q.value = 0.9;
  lp.frequency.setValueAtTime(150, t); lp.frequency.exponentialRampToValueAtTime(2400, t + 0.18); lp.frequency.exponentialRampToValueAtTime(300, t + 0.8);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
  src.connect(lp).connect(g).connect(kit.out); src.start(t, Math.random(), 0.9);
}
// Salt hitting the fire fizzes: a bright hiss, then crackles.
function fizz(amt: number) {
  const ac = kit.live(); if (!ac || !kit.noise) return;
  const t = ac.currentTime, src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = kit.noise;
  bp.type = 'bandpass'; bp.Q.value = 0.7;
  bp.frequency.setValueAtTime(5200, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 0.4);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * amt, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  src.connect(bp).connect(g).connect(kit.out); src.start(t, Math.random(), 0.5);
  const n = 3 + Math.floor(Math.random() * 5 * amt);
  for (let i = 0; i < n; i++) crackle(ac, t + Math.random() * 0.35, 0.5 + 0.5 * amt);
}

/* ---------- chemicals: OKLCH ramps and behaviour ---------- */
// Ramps run hottest first: start, mid and end, then the smoke tint.
// Smoke, crackle and sparks scale the base fire; sparks are per second.
// Sputter makes the flame stutter and spit, from 0 to 1.
// Glow scales the light; it defaults to 1.
const CHEMS: Record<FuelId, Chem> = {
  wood: { ramp: [[0.93, 0.11, 95], [0.72, 0.19, 52], [0.6, 0.24, 30], [0.8, 0.03, 50]], smoke: 1, crackle: 1, sparks: 90, spark: [0.82, 0.17, 58], sputter: 0 },
  sodium: { ramp: [[0.98, 0.1, 105], [0.88, 0.18, 92], [0.75, 0.18, 68], [0.84, 0.035, 85]], smoke: 0.6, crackle: 0.5, sparks: 30, spark: [0.93, 0.16, 95], sputter: 0 },
  calcium: { ramp: [[0.9, 0.1, 75], [0.68, 0.2, 45], [0.52, 0.2, 32], [0.8, 0.03, 45]], smoke: 0.8, crackle: 0.8, sparks: 50, spark: [0.8, 0.18, 50], sputter: 0.1 },
  strontium: { ramp: [[0.86, 0.1, 35], [0.6, 0.24, 25], [0.45, 0.2, 20], [0.78, 0.05, 15]], smoke: 0.9, crackle: 0.6, sparks: 70, spark: [0.7, 0.22, 28], sputter: 0.15 },
  lithium: { ramp: [[0.86, 0.1, 10], [0.6, 0.23, 5], [0.45, 0.2, 355], [0.78, 0.04, 0]], smoke: 0.5, crackle: 0.4, sparks: 20, spark: [0.7, 0.2, 10], sputter: 0 },
  copper: { ramp: [[0.92, 0.08, 175], [0.72, 0.18, 152], [0.48, 0.14, 162], [0.8, 0.035, 165]], smoke: 0.6, crackle: 0.7, sparks: 30, spark: [0.85, 0.17, 150], sputter: 0.25 },
  boron: { ramp: [[0.95, 0.12, 135], [0.78, 0.22, 142], [0.55, 0.18, 150], [0.82, 0.04, 140]], smoke: 0.35, crackle: 0.3, sparks: 10, spark: [0.88, 0.2, 140], sputter: 0 },
  barium: { ramp: [[0.96, 0.08, 112], [0.85, 0.15, 120], [0.62, 0.14, 130], [0.84, 0.03, 115]], smoke: 0.6, crackle: 0.5, sparks: 25, spark: [0.9, 0.14, 115], sputter: 0.05 },
  potassium: { ramp: [[0.9, 0.07, 320], [0.66, 0.22, 310], [0.5, 0.24, 295], [0.78, 0.04, 305]], smoke: 0.4, crackle: 0.4, sparks: 15, spark: [0.75, 0.18, 315], sputter: 0.1 },
  cesium: { ramp: [[0.88, 0.08, 270], [0.62, 0.2, 275], [0.44, 0.2, 285], [0.78, 0.04, 275]], smoke: 0.4, crackle: 0.6, sparks: 35, spark: [0.75, 0.17, 270], sputter: 0.2 },
  methanol: { ramp: [[0.9, 0.06, 240], [0.62, 0.16, 250], [0.4, 0.14, 262], [0.8, 0.02, 250]], smoke: 0.04, crackle: 0, sparks: 0, spark: [0.8, 0.1, 250], sputter: 0, glow: 0.6 },
  magnesium: { ramp: [[1, 0, 0], [0.97, 0.03, 90], [0.86, 0.07, 70], [0.82, 0.005, 90]], smoke: 0.8, crackle: 1.6, sparks: 600, spark: [0.98, 0.04, 95], sputter: 0.8, glow: 1.5 },
};

// Each chemical also has a feel; 1 is the wood baseline.
// Buoy lifts the gas, life keeps the flame hot, turb stirs it.
// Kick, ember, size, drag and fall shape the sparks; tone tunes the roar.
const FEEL: Record<FuelId, Feel> = {
  wood: { buoy: 1, life: 1, turb: 1, flick: 1, kick: 0.8, ember: 1.6, size: 1.3, drag: 1, fall: 0.6, tone: 1 },
  sodium: { buoy: 1, life: 1.15, turb: 0.7, flick: 0.6, kick: 0.7, ember: 1, size: 1, drag: 1, fall: 1, tone: 1.1 },
  calcium: { buoy: 1.05, life: 0.9, turb: 1.1, flick: 1.1, kick: 1, ember: 1.1, size: 1.1, drag: 1, fall: 1, tone: 1 },
  strontium: { buoy: 1.25, life: 0.95, turb: 1.25, flick: 1.3, kick: 1.6, ember: 0.8, size: 0.9, drag: 0.6, fall: 1.4, tone: 1.2 },
  lithium: { buoy: 0.9, life: 1.25, turb: 0.8, flick: 0.8, kick: 0.8, ember: 1, size: 1, drag: 1, fall: 1, tone: 0.9 },
  copper: { buoy: 1, life: 0.9, turb: 1.35, flick: 1.5, kick: 1.2, ember: 0.7, size: 0.8, drag: 1.2, fall: 1, tone: 1.3 },
  boron: { buoy: 1.3, life: 1.3, turb: 0.9, flick: 0.9, kick: 1, ember: 0.9, size: 0.9, drag: 1, fall: 1, tone: 1.2 },
  barium: { buoy: 1.05, life: 1.1, turb: 0.9, flick: 0.8, kick: 0.9, ember: 1, size: 1, drag: 1, fall: 1, tone: 1.1 },
  potassium: { buoy: 0.95, life: 0.7, turb: 1.1, flick: 1.2, kick: 0.9, ember: 0.8, size: 0.9, drag: 1, fall: 1, tone: 1.1 },
  cesium: { buoy: 1.2, life: 1, turb: 1.45, flick: 1.4, kick: 1.3, ember: 0.9, size: 0.9, drag: 0.9, fall: 1.1, tone: 1.4 },
  methanol: { buoy: 0.9, life: 1.1, turb: 0.5, flick: 0.35, kick: 0.5, ember: 1, size: 1, drag: 1, fall: 1, tone: 0.7 },
  magnesium: { buoy: 1.5, life: 0.8, turb: 1.5, flick: 1.6, kick: 2.6, ember: 0.6, size: 0.6, drag: 0.35, fall: 2.2, tone: 1.6 },
};

// Settings persist per browser; storage is optional.
const saved: (k: string) => string | null = k => { try { return localStorage.getItem(`stimming.fire.${k}`); } catch { return null; } };
const save = (k: string, v: string | number) => { try { localStorage.setItem(`stimming.fire.${k}`, String(v)); } catch { /* storage is optional */ } };
const unit = (k: string, d: number) => { const v = saved(k); return v !== null && Number.isFinite(+v) ? Math.min(1, Math.max(0, +v)) : d; };
const MOTIONS: Motion[] = ['steady', 'gusts', 'twister', 'pulse'];
// The fuel burns; a click adds the salt.
const BASES: BaseId[] = ['wood', 'methanol', 'magnesium'];
const SALT_IDS: SaltId[] = ['strontium', 'lithium', 'calcium', 'sodium', 'barium', 'boron', 'copper', 'cesium', 'potassium'];
// An old Fuel pick becomes the base or the salt.
const oldFuel = saved('fuel');
let fuel: BaseId = BASES.includes(saved('base') as BaseId) ? saved('base') as BaseId : BASES.includes(oldFuel as BaseId) ? oldFuel as BaseId : 'wood';
let salt: SaltId = SALT_IDS.includes(saved('salt') as SaltId) ? saved('salt') as SaltId : SALT_IDS.includes(oldFuel as SaltId) ? oldFuel as SaltId : 'strontium';
let intensity = unit('intensity', 0.6), temp = unit('temp', 0.5), chaos = unit('chaos', 0.4);
let motion: Motion = MOTIONS.includes(saved('motion') as Motion) ? saved('motion') as Motion : 'steady';
// The fire burns on bare floor; 'block' shows the iron box.
const object: 'none' | 'block' = 'none';
// Each step trades detail for frame rate.
// Dpr and pixels cap the canvas; march sets the volume's ray steps.
// Shadow redraws the smoke shadow every Nth frame.
// The fluid step stays fixed, because a longer step changes the flame.
const QUALITY = {
  low: { dpr: 0.8, pixels: 0.7e6, march: 12, shadow: 4 },
  medium: { dpr: 1.1, pixels: 1e6, march: 16, shadow: 3 },
  standard: { dpr: 1.5, pixels: 1.4e6, march: 22, shadow: 2 },
  // High renders at the screen's full resolution; pixelRatio sets the ratio.
  high: { dpr: 3, pixels: Infinity, march: 22, shadow: 2 },
};
// Low and Medium are this toy's own steps; Standard and High follow the site-wide choice.
// An older saved 'high' was a pick of today's Standard.
const ownQuality = saved('quality');
let quality: Quality = ownQuality === 'low' || ownQuality === 'medium' ? ownQuality : siteQuality();
// A picked step stays; otherwise a slow GPU steps quality down.
// High is always a pick, so it never steps down.
let qualityAuto = !ownQuality && quality !== 'high';

/* ---------- the bar ---------- */
// Salts run round the spectrum.
// Each dot is the salt's mid colour.
const cap: (w: string) => string = w => w[0].toUpperCase() + w.slice(1);
const SALTS = SALT_IDS.map(v => ({ value: v, label: cap(v), dot: `oklch(${CHEMS[v].ramp[1].join(' ')})` }));
// The sim binds these hooks when it is ready.
// Until then a control only sets the state the sim starts from.
const sim = { fuel() {}, salt() {}, tune() {}, changed() {}, quality(q: Quality) { quality = q; }, reset() {} };
// Low and Medium are Fire's own steps.
// Standard and High set the site choice.
function pickQuality(v: Quality) {
  qualityAuto = false;
  save('quality', v === 'low' || v === 'medium' ? v : 'site');
  if (v === 'standard' || v === 'high') setSiteQuality(v);
  sim.quality(v);
  sim.changed();
}
// Letters burn a word, so no action takes a letter key.
const ui = initPage({ id: 'fire', bar: {
  choice: { label: 'Salt', display: 'stepper', value: salt, options: SALTS,
    onPick: v => { salt = v as SaltId; save('salt', v); sim.salt(); } },
  slider: { label: 'Size', min: 0, max: 1, step: 0.01, value: intensity,
    onInput: v => { intensity = v; save('intensity', v); sim.tune(); } },
  settings: [
    { type: 'choice', id: 'base', label: 'Fuel', value: fuel, options: BASES.map(v => ({ value: v, label: cap(v) })),
      onPick: v => { fuel = v as BaseId; save('base', v); sim.fuel(); } },
    { type: 'choice', id: 'motion', label: 'Motion', value: motion, options: MOTIONS.map(v => ({ value: v, label: cap(v) })),
      onPick: v => { motion = v as Motion; save('motion', v); sim.changed(); } },
    { type: 'slider', id: 'temp', label: 'Temperature', min: 0, max: 1, step: 0.01, value: temp,
      onInput: v => { temp = v; save('temp', v); sim.tune(); } },
    { type: 'slider', id: 'chaos', label: 'Turbulence', min: 0, max: 1, step: 0.01, value: chaos,
      onInput: v => { chaos = v; save('chaos', v); sim.tune(); } },
    { type: 'choice', id: 'quality', label: 'Quality', value: quality, onPick: pickQuality as (v: string) => void,
      options: ['low', 'medium', 'standard', 'high'].map(v => ({ value: v, label: cap(v) })) },
  ],
  // Reset sits in Settings; the hook does nothing until the sim binds it.
  reset: () => sim.reset(),
  keys: [['click', 'add salt'], ['hold', 'add a stream of salt'], ['drag', 'blow on the fire'], ['type', 'burn a word']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Add salt'], ['click', 'Flare the fire'], ['hold', 'Add a stream of salt'], ['drag', 'Blow on the fire'], ['drag', 'Move the fire'],
    ['A-Z 0-9', 'Burn a word'], ['backspace', 'Remove a letter'], ['esc', 'Remove the word'], ['enter', 'Add salt'], ['space', 'Flare the fire']],
} });
// A site change moves Fire too, except from Low or Medium.
onQuality(q => {
  if (quality === 'low' || quality === 'medium') return;
  sim.quality(q);
  ui.setting('quality').set(q);
});

// Without WebGPU the panel shows one line and nothing runs.
async function hasWebGPU() {
  if (!navigator.gpu) return false;
  try {
    const { default: WebGPU } = await import('three/addons/capabilities/WebGPU.js');
    return WebGPU.isAvailable();
  } catch {
    return false;
  }
}
// Only the logo and the name stay.
function noWebGPU() {
  (panel.querySelector('.fail') as HTMLElement).hidden = false;
  ui.hideControls();
  // The fail line counts as the first frame, so the intro lifts.
  stage('first-frame');
}

async function start() {
  if (!(await hasWebGPU())) return noWebGPU();

  // Each library moves the load line.
  let libs = 0;
  const got: <T>(m: T) => T = m => { stage('libs', ++libs / 9); return m; };
  const [
    THREE, TSL, { snoise, snoiseVec3 }, { ImprovedNoise }, { gaussianBlur }, { bloom },
    { DragControls }, { mergeGeometries }, { RoundedBoxGeometry },
  ] = await Promise.all([
    import('three/webgpu'),
    import('three/tsl'),
    import('three/addons/tsl/math/curlNoise.js'),
    import('three/addons/math/ImprovedNoise.js'),
    import('three/addons/tsl/display/GaussianBlurNode.js'),
    import('three/addons/tsl/display/BloomNode.js'),
    import('three/addons/controls/DragControls.js'),
    import('three/addons/utils/BufferGeometryUtils.js'),
    import('three/addons/geometries/RoundedBoxGeometry.js'),
  ].map(lib => lib.then(got))) as Libs;
  stage('build');
  // Its load line: the device, three compiles, then two frames.
  const built = buildSteps(6, ['Starting the GPU', 'Compiling the sparks', 'Compiling the hearth', 'Compiling the smoke', 'Drawing the first flames', 'Drawing the first flames']);
  const {
    vec3, vec4, float, Fn, uniform, texture3D, instanceIndex, pass, smoothstep, mix, min, max,
    mx_noise_float, If, positionWorld, positionLocal, saturation, cos, sin, abs, vec2, uint, hash, select, uv, instancedArray,
  } = TSL as typeof TSL & { instancedArray(count: number, type: string): StorageNode };

  const renderer = new THREE.WebGPURenderer();
  await renderer.init();
  built();
  // WebGPURenderer can fall back to WebGL 2; this toy does not.
  if (!(renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend) {
    renderer.dispose();
    return noWebGPU();
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 2;
  renderer.shadowMap.enabled = true;
  (renderer.shadowMap as { transmitted?: boolean }).transmitted = true;
  // PCF filters the key light's map.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  // OKLCH in, a THREE colour out.
  const okColor = (L: number, C: number, h: number, c = new THREE.Color()) => c.setRGB(...(oklchRgb(L, C, h) as Colour), THREE.SRGBColorSpace);

  /* ---------- constants and uniforms ---------- */
  const VOLUME_WORLD_SIZE_X = 12;
  const VOLUME_WORLD_SIZE_Y = 12;
  const VOLUME_WORLD_SIZE_Z = 24;
  const SIM_SPEED = 1.2;
  // Full fuel: the example's emit temperature and density.
  const EMIT_T = 5.5, EMIT_D = 7.0;

  // The shared module holds the fluid, its emitters and the volume.
  // Its default grid is 100 by 100 by 200 cells.
  const fire = createFire({ THREE, TSL, curl: { snoise, snoiseVec3 }, renderer, size: [VOLUME_WORLD_SIZE_X, VOLUME_WORLD_SIZE_Y, VOLUME_WORLD_SIZE_Z] });
  const {
    time: uTime, size: uVolumeWorldSize, buoyancy: uBuoyancy, turbulence: uTurbulence, vorticity: uVorticity,
    swirl: uSwirl, wind: uWind, cooling: uCooling, dissipation: uDissipation,
    emitDensity: uEmitDensity, emitTemperature: uEmitTemperature, emitGain: uEmitGain, emitCount: uEmitCount,
    emitMatrix: uBlockMatrix, sourcePosition: uBlockPosition, sourceVelocity: uBlockVelocity, sourceSpeed: uBlockSpeed,
    gustPosition: uAirPosition, gustVelocity: uAirVelocity, intensity: uFireIntensity, glowSpread: uFireGlowSpread,
    startColor: uFireStartColor, midColor: uFireMidColor, endColor: uFireEndColor, smokeTint: uSmokeTint,
    tintStart: uSaltStartColor, tintMid: uSaltMidColor, tintEnd: uSaltEndColor, tintFeed: uSaltFeed, tintSpot: uSaltSpot,
  } = fire.u as FireUniforms & typeof fire.u;
  // Salt is the module's tint: a second ramp the flicked grains feed.
  const { emitters: emitterBuffer, setEmitters, fireRamp, tintRamp: saltRamp } = fire;

  const uCoreIntensity = uniform(0.55);
  // Glow is the salt share of the fire light.
  const uSaltGlow = uniform(0.0);
  const uBlockAngle = uniform(0.0);
  // Rays is 1 for the slotted block and 0 for a word.
  const uRays = uniform(1.0);
  const uPointLightVolumeIntensity = uniform(2.0);
  const uPointLightSurfaceIntensity = uniform(10.0);
  const uLightNearIntensity = uniform(10.0);
  const uLightFarIntensity = uniform(15.0);
  const uLightFarDistance = uniform(10.0);
  const uPoolRadius = uniform(5.2);
  const uFlameHeight = uniform(3.5);
  const uSway = uniform(new THREE.Vector3());
  const uFlicker = uniform(1.0);
  const uColorNoise = uniform(0.0);
  const uSaturation = uniform(1.1);
  // Glow scales the fire light; 1 is the full example fire.
  const uGlow = uniform(1.0);
  const denoiseStrength = uniform(0.75);
  const cpuNoise = new ImprovedNoise();

  /* ---------- the block: a brut box with cut slots ---------- */
  // Width, height, wall, base and rim, in world units.
  const BW = 1.9, BH = 1.3, WALL = 0.24, BASE = 0.22, RIM = 0.2, SLOT = 0.16;
  const SLOTS = [-0.5, 0, 0.5];
  const INNER = BW / 2 - WALL;
  const shellParts: Three.BufferGeometry[] = [];
  // Rounded edges catch the fire light.
  const slab = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new RoundedBoxGeometry(w, h, d, 2, 0.028); g.translate(x, y, z); shellParts.push(g); };
  slab(BW, BASE, BW, 0, BASE / 2, 0);
  // The rim is a closed ring round the open top.
  for (const s of [-1, 1]) {
    slab(BW, RIM, WALL, 0, BH - RIM / 2, s * (INNER + WALL / 2));
    slab(WALL, RIM, 2 * INNER, s * (INNER + WALL / 2), BH - RIM / 2, 0);
  }
  // Each wall is cut into bars by three vertical slots.
  const wallH = BH - BASE - RIM, wallY = BASE + wallH / 2;
  const bars = (lo: number, hi: number) => {
    const e = [lo, ...SLOTS.flatMap(c => [c - SLOT / 2, c + SLOT / 2]), hi];
    const out: [number, number][] = [];
    for (let i = 0; i < e.length; i += 2) out.push([(e[i] + e[i + 1]) / 2, e[i + 1] - e[i]]);
    return out;
  };
  for (const s of [-1, 1]) {
    for (const [c, w] of bars(-BW / 2, BW / 2)) slab(w, wallH, WALL, c, wallY, s * (INNER + WALL / 2));
    for (const [c, w] of bars(-INNER, INNER)) slab(WALL, wallH, w, s * (INNER + WALL / 2), wallY, c);
  }
  const shellGeometry = mergeGeometries(shellParts);
  // The glowing core fills the box and shows through the slots.
  const coreH = BH - BASE - 0.1;
  const coreGeometry = new THREE.BoxGeometry(2 * INNER - 0.02, coreH, 2 * INNER - 0.02);
  coreGeometry.translate(0, BASE + coreH / 2, 0);

  // Emitter points: a thick layer over the open top.
  const blockPts: number[] = [];
  const STEP = 0.06;
  for (let x = -INNER + 0.04; x <= INNER - 0.04; x += STEP) {
    for (let z = -INNER + 0.04; z <= INNER - 0.04; z += STEP) {
      for (let y = BH - 0.1; y <= BH + 0.36; y += STEP) blockPts.push(x, y, z);
    }
  }
  setEmitters(blockPts);
  /* ---------- scene ---------- */
  const scene = new THREE.Scene();
  // The backdrop is a dark ember tint, not pure black.
  scene.background = okColor(0.12, 0.02, 35);

  // The fixed camera faces the key light, so the smoke backlights.
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
  camera.position.set(5.4, 4.7, -10.8);
  camera.lookAt(0, 3.5, 0);

  // The shared volume ray marches the dye; its twin casts the smoke shadow.
  const { mesh: volumetricMesh, shadowMesh: volumetricShadowMesh, material: volumetricMaterial, shadowMaterial } = fire.volume({ steps: QUALITY[quality].march });
  scene.add(volumetricMesh);
  scene.add(volumetricShadowMesh);

  const floorPlane = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: okColor(0.15, 0.02, 40), roughness: 0.85 }) as NodeMaterial);
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.y = 0.8;
  floorPlane.receiveShadow = true;
  scene.add(floorPlane);

  // The block: a matte iron shell round a glowing core.
  const block = new THREE.Group();
  const shell = new THREE.Mesh(shellGeometry, new THREE.MeshStandardMaterial({ color: okColor(0.22, 0.012, 50), roughness: 0.55, metalness: 0.55 }) as NodeMaterial);
  const core = new THREE.Mesh(coreGeometry, new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 1.0 }) as NodeMaterial);
  shell.receiveShadow = true;
  shell.castShadow = true;
  // An unseen box keeps the fire draggable with no object shown.
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, BW).translate(0, BH / 2, 0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  block.add(shell, core, proxy);
  const HOME_Y = floorPlane.position.y;
  block.position.set(0, HOME_Y, 0);
  scene.add(block);

  const prevBlockPos = block.position.clone();
  block.updateMatrixWorld();
  uBlockMatrix.value.copy(block.matrixWorld);
  uBlockPosition.value.copy(block.position);

  const isVolume = (Fn as (fn: (args: { material: { isVolumeNodeMaterial?: boolean } | null }) => NodeRepresentation) => () => Node<'float'>)(({ material }) => float(material && material.isVolumeNodeMaterial ? 1.0 : 0.0))();

  // Slot beam: 1 in a slot's beam, 0 behind a wall, soft between.
  // It returns the beam and the distance out from the block.
  const slotBeam = Fn(([P]: [Node<'vec3'>]) => {
    const d = P.xz.sub(uBlockPosition.xz);
    const c = cos(uBlockAngle), s = sin(uBlockAngle);
    const lx = c.mul(d.x).sub(s.mul(d.y));
    const lz = s.mul(d.x).add(c.mul(d.y));
    const ax = abs(lx), az = abs(lz);
    // Along runs out from the nearest face; across runs beside it.
    const along = max(ax, az);
    const across = ax.greaterThan(az).select(lz, lx);
    // Each floor point projects back onto the outer face.
    const atFace = across.mul(float(BW / 2).div(along.max(0.001)));
    const toSlot = min(abs(atFace.sub(SLOTS[0])), min(abs(atFace.sub(SLOTS[1])), abs(atFace.sub(SLOTS[2]))));
    // The penumbra widens with distance from the wall.
    const pen = along.sub(BW / 2).max(0).div(along.max(0.001)).mul(0.07).add(0.006);
    const beam = float(1.0).sub(smoothstep(float(SLOT / 2).sub(pen), float(SLOT / 2).add(pen), toSlot));
    return vec2(beam, along);
  });
  // The flame is a line light; the walls hide its lower part.
  // This gives the block a soft shadow on the floor.
  const floorShade = Fn(([P]: [Node<'vec3'>]) => {
    const b = slotBeam(P);
    const along = b.y;
    const W = float(BW / 2);
    const h = uBlockPosition.y.sub(HOME_Y);
    const k = along.div(along.sub(W).max(0.02));
    // Heights on the flame line, from the floor.
    const y0 = h.add(BH * 0.6), y1 = y0.add(uFlameHeight);
    const hidden = min(y1, h.add(BH).mul(k)).sub(max(y0, h.mul(k))).max(0).div(uFlameHeight);
    const open = mix(float(1.0).sub(hidden), float(1.0), b.x);
    const onFloor = P.y.lessThan(HOME_Y + 0.03).and(along.greaterThan(W));
    return onFloor.select(open, float(1.0));
  });

  // Fire light: a flickering capsule on smoke, a point on surfaces.
  const pointLightColor = Fn(() => {
    const P = positionWorld;
    const A = uBlockPosition;
    const H = vec3(0.0, uFlameHeight, 0.0);
    // Closest point on the swaying flame segment.
    const V = P.sub(A);
    const t = V.dot(H).div(H.dot(H)).clamp(0.0, 1.0);
    const C = A.add(uSway).add(H.mul(t));
    const distToSegment = P.sub(C).length();
    const r = float(1.2);
    const softAttenuation = float(1.0).div(distToSegment.pow(2.0).add(r.pow(2.0)));
    // The volume swaps point falloff for capsule falloff.
    const distToLight = P.sub(A).length();
    const defaultAttenuation = distToLight.pow(2.0).max(0.01).reciprocal();
    const attenuationCorrection = isVolume.equal(1.0).select(softAttenuation.div(defaultAttenuation), float(1.0));
    const currentIntensity = isVolume.equal(1.0).select(uPointLightVolumeIntensity, uPointLightSurfaceIntensity);
    const colorT = uEmitTemperature.div(8.34).mul(0.5).add(0.20).add(uColorNoise).clamp(0.0, 1.0);
    const finalFireColor = saturation(mix(fireRamp(colorT), saltRamp(colorT), uSaltGlow), uSaturation);
    // Glow carries temperature and density, as in the example.
    const fadeIn = smoothstep(0.0, 3.0, uTime);
    const baseColor = finalFireColor.mul(uGlow).mul(0.12).mul(uFireIntensity).mul(currentIntensity).mul(uFlicker).mul(fadeIn);
    const distRatio = distToSegment.div(uLightFarDistance).clamp(0.0, 1.0);
    const distanceScale = mix(uLightNearIntensity, uLightFarIntensity, smoothstep(0.0, 1.0, distRatio));
    const finalScale = isVolume.equal(1.0).select(distanceScale, float(1.0));
    // Only the slotted block shades the floor.
    const shade = isVolume.equal(1.0).select(float(1.0), mix(float(1.0), floorShade(P), uRays));
    return baseColor.mul(attenuationCorrection).mul(finalScale).mul(shade);
  })();

  const pointLight = new THREE.PointLight(0xffffff, 1, 100, 2) as Three.PointLight & { colorNode: TSLNode };
  pointLight.colorNode = pointLightColor;
  pointLight.castShadow = false;
  pointLight.position.y = BH * 0.6;
  block.add(pointLight);

  // A white spot lights the smoke and casts its shadow.
  const keyLight = new THREE.SpotLight(0xffffff, 1000);
  keyLight.position.set(-3 * (VOLUME_WORLD_SIZE_X / 8), 6 * (VOLUME_WORLD_SIZE_Y / 8) + VOLUME_WORLD_SIZE_Y / 2 + 0.4, 3 * (VOLUME_WORLD_SIZE_Z / 8));
  keyLight.angle = Math.PI / 5;
  keyLight.penumbra = 1;
  keyLight.decay = 2;
  keyLight.distance = 0;
  keyLight.castShadow = true;
  keyLight.shadow.intensity = 0.98;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 20 * (Math.max(VOLUME_WORLD_SIZE_X, VOLUME_WORLD_SIZE_Y, VOLUME_WORLD_SIZE_Z) / 8);
  keyLight.shadow.bias = -0.001;
  keyLight.shadow.focus = 1;
  // The draw call decides when the shadow map redraws.
  keyLight.shadow.autoUpdate = false;
  keyLight.target.position.set(1, 0, 0);
  scene.add(keyLight, keyLight.target);
  fire.u.lightPos.value = keyLight.position;

  /* ---------- render pipeline ---------- */
  // The volume renders alone on layer 10 at half resolution.
  const LAYER_VOLUMETRIC_LIGHTING = 10;
  const volumetricLayer = new THREE.Layers();
  volumetricLayer.disableAll();
  volumetricLayer.enable(LAYER_VOLUMETRIC_LIGHTING);
  volumetricMesh.layers.disableAll();
  volumetricMesh.layers.enable(LAYER_VOLUMETRIC_LIGHTING);
  keyLight.layers.enable(LAYER_VOLUMETRIC_LIGHTING);
  pointLight.layers.enable(LAYER_VOLUMETRIC_LIGHTING);

  const renderPipeline = new (THREE as typeof Three & { RenderPipeline: new (renderer: Three.WebGPURenderer) => RenderPipeline }).RenderPipeline(renderer);
  const scenePass = pass(scene, camera) as ScenePass;
  const volumetricPass = pass(scene, camera) as ScenePass;
  volumetricPass.setLayers(volumetricLayer);
  volumetricPass.setResolutionScale(0.5);

  // Lava flows across the core; embers keep a floor of glow.
  core.material.emissiveNode = Fn(() => {
    const p = positionLocal.mul(0.9);
    const flow = vec3(0.0, uTime.negate(), 0.0);
    const n1 = mx_noise_float(p.add(flow)).mul(0.5).add(0.5);
    const p2 = p.mul(2.0).sub(flow.mul(1.5));
    const n2 = mx_noise_float(p2.add(vec3(n1.mul(0.4)))).mul(0.5).add(0.5);
    const p3 = p.mul(4.0).add(flow.mul(2.5));
    const n3 = mx_noise_float(p3).mul(0.5).add(0.5);
    const noiseVal = n1.mul(0.50).add(n2.mul(0.35)).add(n3.mul(0.15));
    const lavaT = noiseVal.pow(1.6).clamp(0.0, 1.0);
    const coloredFire = saturation(fireRamp(lavaT.add(0.25)), uSaturation);
    return coloredFire.mul(max(uGlow, 0.3)).mul(0.12).mul(uFireIntensity).mul(uFlicker).mul(uCoreIntensity);
  })();

  // Light escapes through the slots and throws rays on the floor.
  // The rays turn with the block and soften with distance.
  floorPlane.material.emissiveNode = Fn(() => {
    const b = slotBeam(positionWorld);
    const along = b.y;
    const reach = float(1.0).sub(smoothstep(uPoolRadius.mul(0.6), uPoolRadius, along));
    const fall = mix(float(1.0), float(0.3), along.div(uPoolRadius).clamp(0.0, 1.0));
    // A lifted block throws weaker rays.
    const lift = float(1.0).sub(uBlockPosition.y.sub(HOME_Y).div(4.0).clamp(0.0, 0.8));
    const tint = saturation(fireRamp(float(0.62).add(uColorNoise)), uSaturation);
    const lit = b.x.mul(reach).mul(fall).mul(lift).mul(along.greaterThan(BW / 2) as unknown as Node<'float'>).mul(uRays); // TSL casts the bool at run time; r187 types do not
    return tint.mul(lit).mul(max(uGlow, 0.15)).mul(uFlicker).mul(smoothstep(0.0, 3.0, uTime)).mul(0.3);
  })();

  // Iron glows dull red near the open top.
  shell.material.emissiveNode = Fn(() => {
    const rim = smoothstep(BH - 0.6, BH, positionLocal.y).pow(2.0);
    const n = mx_noise_float(positionLocal.mul(5.0).add(vec3(0, uTime.mul(-0.4), 0))).mul(0.35).add(0.65);
    return uFireEndColor.mul(rim).mul(n).mul(max(uGlow, 0.2)).mul(uFlicker).mul(0.7);
  })();

  /* ---------- sparks: embers that ride the fluid ---------- */
  // xyz is the position; w is life, from 1 down to 0.
  const SPARKS = 4096;
  const sparkPos = instancedArray(SPARKS, 'vec4');
  // xyz is the velocity; w is the death rate per second.
  const sparkVel = instancedArray(SPARKS, 'vec4');
  const uSparkSpawn = uniform(0.0), uSparkDt = uniform(0.016), uSeed = uniform(0, 'uint');
  const uSparkColor = uniform(new THREE.Color());
  // The chemical's feel sets how sparks fly.
  const uSparkKick = uniform(1.0), uSparkEmber = uniform(1.0), uSparkSize = uniform(1.0);
  const uSparkDrag = uniform(3.0), uSparkFall = uniform(1.0);
  const sparkPass = (Fn as (fn: () => void) => () => Compute)(() => {
    const p = sparkPos.element(instanceIndex), v = sparkVel.element(instanceIndex);
    const seed = instanceIndex.mul(uint(8)).add(uSeed.mul(uint(SPARKS * 8)));
    const H: (k: number) => Node<'float'> = k => hash(seed.add(uint(k)));
    If(p.w.lessThanEqual(0.0), () => {
      // A dead ember respawns at a random emitter point.
      If(H(1).lessThan(uSparkSpawn).and(uEmitCount.greaterThan(uint(0))), () => {
        // r187 types give uint nodes no min(); TSL has it at run time.
        const k = (H(2).mul(uEmitCount.toFloat()).toUint() as unknown as { min(b: Node): Node }).min(uEmitCount.sub(uint(1)));
        const wp = uBlockMatrix.mul(vec4(emitterBuffer.element(k).xyz, 1.0)).xyz;
        p.assign(vec4(wp, 1.0));
        const kick = vec3(H(3).sub(0.5).mul(2.6), H(4).mul(3.0).add(1.2), H(5).sub(0.5).mul(2.6)).mul(uSparkKick);
        v.assign(vec4(kick, float(1.0).div(H(6).mul(1.6).add(0.5).mul(uSparkEmber))));
      });
    }).Else(() => {
      const uvw = p.xyz.sub(vec3(0, VOLUME_WORLD_SIZE_Y / 2, 0)).div(uVolumeWorldSize).add(0.5);
      const flow = texture3D(fire.vel, uvw.clamp(0.0, 1.0), 0).xyz;
      // Embers drift toward the flow and sink a little.
      const nv = mix(v.xyz, flow, float(1.0).sub(uSparkDt.mul(uSparkDrag).negate().exp())).add(vec3(0, -1.0, 0).mul(uSparkFall).mul(uSparkDt));
      const np = p.xyz.add(nv.mul(uSparkDt));
      const life = p.w.sub(v.w.mul(uSparkDt));
      // The floor and the volume walls kill an ember.
      const gone = np.y.lessThan(HOME_Y).or(uvw.x.lessThan(0.0)).or(uvw.x.greaterThan(1.0)).or(uvw.y.greaterThan(1.0)).or(uvw.z.lessThan(0.0)).or(uvw.z.greaterThan(1.0));
      p.assign(vec4(np, select(gone, float(0.0), life)));
      v.assign(vec4(nv, v.w));
    });
  })().compute(SPARKS);
  // Embers are small additive sprites that cool as they die.
  const sparkMat = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparkLife = sparkPos.element(instanceIndex).w;
  sparkMat.positionNode = sparkPos.element(instanceIndex).xyz;
  sparkMat.scaleNode = select(sparkLife.greaterThan(0.0), sparkLife.mul(0.05).add(0.018).mul(uSparkSize), float(0.0));
  sparkMat.colorNode = Fn(() => {
    const d = uv().sub(0.5).length().mul(2.0);
    const a = float(1.0).sub(d).max(0.0);
    return vec4(uSparkColor.mul(sparkLife.mul(7.0).add(1.0)), a.mul(a).mul(sparkLife.min(1.0)));
  })();
  const sparks = new THREE.Sprite(sparkMat) as Three.Sprite & { count: number };
  sparks.count = SPARKS;
  sparks.frustumCulled = false;
  scene.add(sparks);

  /* ---------- salt grains: a flicked pinch in flight ---------- */
  const GRAINS = 64;
  const grainMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.045, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), GRAINS);
  grainMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  grainMesh.frustumCulled = false;
  grainMesh.count = 0;
  scene.add(grainMesh);
  // Each grain flies a fixed arc; t runs from 0 to its flight time.
  const grains: Grain[] = [];
  const grainM = new THREE.Matrix4(), grainQ = new THREE.Quaternion(), grainS = new THREE.Vector3(), grainE = new THREE.Euler();

  // Blurred volume is composed over the scene, then bloomed.
  const blurredVolumetricPass = gaussianBlur(volumetricPass, denoiseStrength, 1);
  const adjustedVolumetric = vec4(saturation(blurredVolumetricPass.rgb, uSaturation), blurredVolumetricPass.a).mul(0.5);
  const scenePassColor = scenePass.max(adjustedVolumetric).add(adjustedVolumetric);
  const bloomPass = bloom(scenePassColor);
  bloomPass.threshold.value = 0.5;
  bloomPass.strength.value = 0.1;
  bloomPass.radius.value = 1.0;
  renderPipeline.outputNode = scenePassColor.add(bloomPass);

  /* ---------- the word: an iron plate with letters cut through ---------- */
  // Letters stand about one unit tall; a plate holds ten at most.
  const WORD_MAX = 10, PX = 160, LETTER = 1.05, PAD = 0.3, PLATE_T = 0.2, PLATE_W = 8, FOOT = 0.2;
  // Counters need stencil bridges, or the middles fall out.
  const BRIDGED = new Set('ABDOPQR04689');
  const FACE = Math.atan2(camera.position.x, camera.position.z);
  const fontReady = document.fonts.load('900 100px B612').catch(() => {});
  const plate = new THREE.Group();
  const plateIron = new THREE.MeshStandardMaterial({ color: okColor(0.2, 0.012, 50), roughness: 0.75, metalness: 0.35, alphaTest: 0.5, side: THREE.DoubleSide });
  const plateGlow = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 1.0, side: THREE.DoubleSide }) as NodeMaterial;
  plateGlow.emissiveNode = core.material.emissiveNode;
  const plateEdge = new THREE.MeshStandardMaterial({ color: okColor(0.22, 0.012, 50), roughness: 0.55, metalness: 0.55 });
  let word = '';

  // Draws the mask, builds the plate and returns emitter points.
  function buildWord(text: string) {
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    let F = 200;
    const fit = () => { ctx.font = `900 ${F}px B612`; ctx.letterSpacing = `${F * 0.05}px`; return ctx.measureText(text); };
    let m = fit();
    // Font size sets the cap height to the letter height.
    F *= (LETTER * PX) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
    m = fit();
    const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    // A long word shrinks to fit the widest plate.
    const room = (PLATE_W - 2 * PAD) * PX;
    if (inkW > room) { F *= room / inkW; m = fit(); }
    const capH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const W = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight + 2 * PAD * PX);
    const H = Math.ceil(capH + 2 * PAD * PX);
    cv.width = W; cv.height = H;
    fit();
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    const x0 = PAD * PX + m.actualBoundingBoxLeft, y0 = PAD * PX + m.actualBoundingBoxAscent;
    ctx.fillStyle = '#000'; ctx.fillText(text, x0, y0);
    // A white bar through each counter makes the bridge.
    ctx.fillStyle = '#fff';
    [...text].forEach((ch, i) => {
      if (!BRIDGED.has(ch)) return;
      const l = ctx.measureText(text.slice(0, i)).width, r = l + ctx.measureText(ch).width - F * 0.05;
      ctx.fillRect(x0 + (l + r) / 2 - F * 0.035, 0, F * 0.07, H);
    });

    // Plate size in world units.
    const Ww = W / PX, Hw = H / PX, cy = FOOT + Hw / 2;
    plate.children.forEach(o => (o as Three.Mesh).geometry.dispose());
    plate.clear();
    plateIron.alphaMap?.dispose();
    plateIron.alphaMap = new THREE.CanvasTexture(cv);
    plateIron.alphaMap.colorSpace = THREE.NoColorSpace;
    plateIron.needsUpdate = true;
    const add = (geo: Three.BufferGeometry, mat: Three.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.receiveShadow = true; o.castShadow = mat !== plateGlow; plate.add(o); };
    for (const z of [-PLATE_T / 2, PLATE_T / 2]) add(new THREE.PlaneGeometry(Ww, Hw), plateIron, 0, cy, z);
    add(new THREE.PlaneGeometry(Ww - 0.08, Hw - 0.08), plateGlow, 0, cy, 0);
    // Edges close the plate; a heavy foot holds it up.
    const iron = plateEdge;
    add(new THREE.BoxGeometry(Ww, 0.05, PLATE_T), iron, 0, FOOT + Hw - 0.025, 0);
    add(new THREE.BoxGeometry(0.05, Hw, PLATE_T), iron, -Ww / 2 + 0.025, cy, 0);
    add(new THREE.BoxGeometry(0.05, Hw, PLATE_T), iron, Ww / 2 - 0.025, cy, 0);
    add(new THREE.BoxGeometry(Ww + 0.3, FOOT, 0.9), iron, 0, FOOT / 2, 0);

    // Each letter cell gets four points through and past the plate.
    const img = ctx.getImageData(0, 0, W, H).data, out: number[] = [];
    for (let u = 0; u < Ww; u += STEP) {
      for (let v = 0; v < Hw; v += STEP) {
        const px = Math.floor(u * PX), py = Math.floor(v * PX);
        if (img[(py * W + px) * 4] > 127) continue;
        for (const z of [-0.2, -0.07, 0.07, 0.2]) out.push(u - Ww / 2, FOOT + Hw - v, z);
      }
    }
    return out;
  }
  // With no object, the fire burns on bare floor.
  const groundPts = blockPts.map((v, i) => (i % 3 === 1 ? v - BH + 0.12 : v));
  // A word shows the plate; otherwise the object setting decides.
  function rebuild() {
    block.remove(shell, core, plate);
    uEmitGain.value = 1;
    if (word) {
      setEmitters(buildWord(word));
      block.add(plate);
      uRays.value = 0; uEmitGain.value = 4;
    } else if (object === 'block') {
      block.add(shell, core);
      setEmitters(blockPts); uRays.value = 1;
    } else {
      setEmitters(groundPts); uRays.value = 0;
    }
  }
  function showWord(text: string) {
    word = text;
    rebuild();
  }

  /* ---------- size and quality ---------- */
  function setQuality(q: Quality) {
    quality = q;
    volumetricMaterial.steps = shadowMaterial.steps = QUALITY[q].march;
    resize();
  }
  // A slow GPU steps quality down, never back up; the chip follows.
  // High always steps down once, to Standard; a picked step stays.
  let slowFor = 0, frameEma = 1 / 60;
  function watchdog(raw: number, runFor: number) {
    // The first seconds hold shader compiles; long gaps are pauses.
    if ((!qualityAuto && quality !== 'high') || runFor < 4000 || raw > 0.25 || quality === 'low') return;
    frameEma += (raw - frameEma) * 0.05;
    slowFor = frameEma > 1 / 38 ? slowFor + raw : 0;
    if (slowFor > 2) {
      slowFor = 0; frameEma = 1 / 60;
      setQuality(quality === 'high' ? 'standard' : quality === 'standard' ? 'medium' : 'low');
      ui.setting('quality').set(quality);
    }
  }

  // The quality step caps the pixel ratio and the pixel count.
  // A tall stage widens the view, so the block stays in frame.
  function resize() {
    const w = panel.clientWidth || 1, h = panel.clientHeight || 1, Q = QUALITY[quality];
    renderer.setPixelRatio(quality === 'high' ? pixelRatio(w, h, { quality: 'high' }) : Math.min(devicePixelRatio || 1, Q.dpr, Math.sqrt(Q.pixels / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = Math.atan(Math.tan((25 * Math.PI) / 180) * 1.3 / camera.aspect) * 2 * (180 / Math.PI);
    camera.fov = Math.min(72, Math.max(50, fit));
    camera.updateProjectionMatrix();
    if (!running) draw();
  }

  /* ---------- fuel colours ---------- */
  const rampTarget = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
  const rampNow = [uFireStartColor.value, uFireMidColor.value, uFireEndColor.value, uSmokeTint.value];
  // Heat bleaches the hottest stops; cold darkens them.
  function setRamp(snap: boolean) {
    CHEMS[fuel].ramp.forEach(([L, C, h], i) => {
      const w = [1, 0.5, 0.25, 0][i];
      const dL = (temp - 0.5) * 0.16 * w, kC = 1 - Math.max(0, temp - 0.5) * 1.2 * w;
      okColor(Math.min(1, Math.max(0, L + dL)), C * kC, h, rampTarget[i]);
      if (snap) rampNow[i].copy(rampTarget[i]);
    });
  }

  // The salt ramp follows the picked salt and the Temperature.
  const saltTarget = [new THREE.Color(), new THREE.Color(), new THREE.Color()];
  const saltNow = [uSaltStartColor.value, uSaltMidColor.value, uSaltEndColor.value];
  const sparkBase = new THREE.Color(), sparkSalt = new THREE.Color(), grainColor = new THREE.Color();
  function setSaltRamp(snap: boolean) {
    CHEMS[salt].ramp.slice(0, 3).forEach(([L0, C, h], i) => {
      // A salt never burns darker than wood, so the flame keeps its size.
      const L = Math.max(L0, CHEMS.wood.ramp[i][0]);
      const w = [1, 0.5, 0.25][i];
      const dL = (temp - 0.5) * 0.16 * w, kC = 1 - Math.max(0, temp - 0.5) * 1.2 * w;
      okColor(Math.min(1, Math.max(0, L + dL)), C * kC, h, saltTarget[i]);
      if (snap) saltNow[i].copy(saltTarget[i]);
    });
    okColor(...CHEMS[salt].spark, sparkSalt);
    // A grain is a pale crystal with a hint of its flame.
    const [, , h] = CHEMS[salt].ramp[1];
    okColor(0.93, 0.03, h, grainColor);
    grainMesh.material.color.copy(grainColor);
  }

  /* ---------- smart sync ---------- */
  // Size, Temperature, Chaos and the chemical set every hidden parameter.
  const live = { emit: 1, smoke: 1, crackle: 1, sparks: 0, sputter: 0, flick: 1, sway: 1, height: 3.5, tone: 1 };
  function tune() {
    const I = intensity, T = temp, C = chaos, chem = CHEMS[fuel], f = FEEL[fuel];
    live.emit = 0.4 + 0.75 * I;
    live.height = 2.8 + 1.4 * I;
    uFireIntensity.value = (30 + 16 * I) * (chem.glow ?? 1);
    // Hot fires rise fast and burn clean; cool fires smoke and linger.
    uBuoyancy.value = (2.2 + 2.0 * T) * f.buoy;
    uCooling.value = 1 / ((0.9 + 0.9 * T + 0.4 * I) * f.life);
    uDissipation.value = 1 / Math.max(0.3, (3.2 - 1.8 * T) * (0.3 + 0.55 * chem.smoke));
    live.smoke = 0.6 + 0.4 * Math.min(chem.smoke, 1.5);
    uFireGlowSpread.value = 4.4 + 1.0 * T;
    // Chaos stirs the flow and the flicker.
    uTurbulence.value = ((1.8 + 3.4 * C) * f.turb) / Math.sqrt(SIM_SPEED);
    uVorticity.value = (1 + 6 * C) * f.turb;
    live.flick = (0.5 + 1.2 * C) * f.flick;
    live.sway = (0.5 + 1.3 * C) * f.turb;
    live.crackle = chem.crackle * (0.6 + 0.8 * C) * (0.5 + I);
    live.sparks = chem.sparks * (0.4 + 1.2 * I) * (0.6 + 0.8 * C);
    live.sputter = chem.sputter;
    live.tone = f.tone;
    uSparkKick.value = f.kick * (0.8 + 0.4 * C);
    uSparkEmber.value = f.ember;
    uSparkSize.value = f.size;
    uSparkDrag.value = 3 * f.drag;
    uSparkFall.value = f.fall;
  }

  rebuild();

  /* ---------- async warm-up ---------- */
  // Shaders compile off the critical path, so loading never freezes.
  await fire.compile([sparkPass]);
  built();
  await scenePass.compileAsync(renderer);
  built();
  const cameraMask = camera.layers.mask;
  camera.layers.mask = volumetricLayer.mask;
  await volumetricPass.compileAsync(renderer);
  built();
  camera.layers.mask = cameraMask;

  canvas.setAttribute('aria-hidden', 'true');
  panel.prepend(canvas);

  /* ---------- state ---------- */
  // The fire banks to embers after 45 s, then sleeps.
  const BANK_AFTER = 45000, SETTLE = 9000;
  let simulationTime = 0, simAccumulator = 0, lastTime = performance.now(), runSince = lastTime, frames = 0, shadowFrame = 0;
  let lastInput = performance.now(), running = false, asleep = false, visible = false, ready = false, skip = false;
  // Heat runs from 0 to 1.
  // A tap spikes the flare, which fades in half a second.
  let heat = 1, flare = 0, drive = 0, driveWas = 0;
  // Salt feed rises with each landed grain and burns down.
  // Burst adds sparks when grains land.
  let saltFeed = 0, saltGlow = 0, burst = 0;
  const spotGoal = new THREE.Vector2();
  const blockVel = new THREE.Vector3();
  const air = { vel: new THREE.Vector3(), pos: new THREE.Vector3(0, -100, 0), prev: new THREE.Vector3(), prevT: 0, on: false };

  // CPU noise drives flame height, sway, flicker and colour.
  function updateTemporalUniforms(time: number) {
    uTime.value = time % 1000;
    uFlameHeight.value = live.height + cpuNoise.noise(0, time * 2.5, 0) * 0.8 * live.sway;
    uSway.value.set(cpuNoise.noise(time * 3.5, 0, 0) * 0.4 * live.sway, 0, cpuNoise.noise(0, 0, time * 3.5) * 0.4 * live.sway);
    uFlicker.value = (cpuNoise.noise(0, time * 0.8, 0) * 0.12 + cpuNoise.noise(0, time * 15.0, 0) * 0.06) * live.flick + 0.82;
    uColorNoise.value = cpuNoise.noise(time * 5.0, time * 5.0, 0) * 0.08;
    uPoolRadius.value = 5.2 + cpuNoise.noise(0, time * 1.3, 4) * 0.3;
    // A word faces the camera and sways; the block turns.
    block.rotation.y = word ? FACE + Math.sin(time * 0.4) * 0.12 : time * 0.15;
    uBlockAngle.value = block.rotation.y;
    block.updateMatrixWorld();
    uBlockMatrix.value.copy(block.matrixWorld);
  }

  // Heat, flare and a gust set emission and the light's glow.
  // Boost carries Pulse and sputter; Size scales the base.
  let boost = 1;
  function feed(gust: number) {
    const base = heat * live.emit * boost;
    const t = EMIT_T * base + 4.5 * flare + 2.0 * gust * base;
    uEmitTemperature.value = t;
    uEmitDensity.value = (EMIT_D * base + 3.0 * flare) * live.smoke;
    const lt = Math.max(Math.min(t, 7.5), 3.2);
    const ld = Math.max(uEmitDensity.value, 0.4 * EMIT_D);
    uGlow.value = ((lt / 8.34) ** 4 * (ld / 11.02)) / 0.12;
  }

  // One fixed simulation step.
  function simulate(step: number) {
    simulationTime += step;
    updateTemporalUniforms(simulationTime);
    fire.step(step);
  }

  // Without the frame loop, passes need a manual frame tick.
  const tick = () => { if (!running) loopOf(renderer).nodes.nodeFrame.update(); };

  // Light reach grows in over the first three seconds.
  function draw() {
    if (!ready) return;
    tick();
    const sizeFactor = Math.sqrt((EMIT_T / 8.34) * (EMIT_D / 11.02) * (uFireIntensity.value / 5.63));
    const t = Math.min(Math.max(simulationTime / 3.0, 0.0), 1.0);
    pointLight.distance = Math.max(0.01, 40.0 * Math.max(0.2, sizeFactor) * t * t * (3.0 - 2.0 * t));
    // A still frame always redraws the shadow.
    keyLight.shadow.needsUpdate = !running || ++shadowFrame % QUALITY[quality].shadow === 0;
    renderPipeline.render();
    if (++frames >= 3 && !canvas.classList.contains('on')) { canvas.classList.add('on'); stage('first-frame'); }
    else if (frames < 3) built();
  }

  // Reduced motion: run the fire forward, then show one still frame.
  function still(steps: number) {
    heat = 1; feed(0);
    prevBlockPos.copy(block.position);
    uBlockPosition.value.copy(block.position);
    uBlockSpeed.value = 0; uBlockVelocity.value.set(0, 0, 0); uAirVelocity.value.set(0, 0, 0);
    rampNow.forEach((c, i) => c.copy(rampTarget[i]));
    saltNow.forEach((c, i) => c.copy(saltTarget[i]));
    uSaltSpot.value.copy(spotGoal);
    uSaltGlow.value = Math.min(1, saltFeed);
    for (let i = 0; i < steps; i++) { tick(); simulate((1 / 120) * SIM_SPEED); }
    flare = 0; feed(0);
    frames = 2; draw();
  }

  /* ---------- sound mix ---------- */
  function mixSound(delta: number) {
    const ac = kit.live();
    if (!ac || !kit.noise) { if (roar && kit.ac) roar.g.gain.setTargetAtTime(0, kit.ac.currentTime, 0.05); return; }
    const t = ac.currentTime, r = roarVoice(ac);
    // The roar swells and opens with drag speed and flares.
    // Size, Pulse and the twister swell it too.
    const swell = (0.5 + 0.7 * intensity) * boost + swirlNow / 40;
    const level = heat * (0.09 * swell + 0.5 * drive + 0.45 * flare) * uFlicker.value;
    r.g.gain.setTargetAtTime(level, t, 0.06);
    r.lp.frequency.setTargetAtTime((150 + 160 * temp) * live.tone + 1100 * drive + 900 * flare + 6 * swirlNow, t, 0.08);
    // Crackles fall as a Poisson stream; drag and flare raise the rate.
    const rate = 0.4 + heat * (3 * live.crackle * boost + 24 * drive + 40 * flare) + 14 * saltGlow * CHEMS[salt].crackle + 30 * burst;
    if (nextCrackle < t) nextCrackle = t + (-Math.log(1 - Math.random()) / rate);
    while (nextCrackle < t + delta + 0.03) {
      const amt = 0.35 + 0.5 * heat + 0.4 * drive;
      if (Math.random() < 0.1 + 0.3 * live.sputter) pop(ac, nextCrackle, amt); else crackle(ac, nextCrackle, amt);
      nextCrackle += -Math.log(1 - Math.random()) / rate;
    }
    // A fast drag past the threshold adds a whoosh.
    if (drive > 0.5 && driveWas <= 0.5 && performance.now() - lastWhoosh > 350) { whoosh(ac, drive); lastWhoosh = performance.now(); }
    driveWas = drive;
  }

  /* ---------- motion and sparks ---------- */
  // Pulse breathes, Gusts blow, Twister spins; sputter stutters any of them.
  let swirlNow = 0, frameSeed = 0;
  const windNow = new THREE.Vector3(), windGoal = new THREE.Vector3();
  function motionStep(delta: number) {
    const t = simulationTime, ease = 1 - Math.exp(-delta / 0.8);
    const pulse = motion === 'pulse' ? 0.35 + 1.4 * (0.5 + 0.5 * Math.sin(t * 2.2)) ** 4 : 1;
    const sp = live.sputter ? Math.min(2, Math.max(0.2, 1 + live.sputter * 1.6 * cpuNoise.noise(t * 11, 7, 0))) : 1;
    boost = pulse * sp;
    swirlNow += ((motion === 'twister' ? 14 + 18 * chaos : 0) - swirlNow) * ease;
    uSwirl.value = swirlNow;
    if (motion === 'gusts') {
      // A gust swells, then turns slowly round the compass.
      const g = Math.max(0, cpuNoise.noise(t * 0.4, 11, 0) + 0.2) ** 2 * (16 + 18 * chaos);
      const a = cpuNoise.noise(t * 0.12, 0, 5) * 4;
      windGoal.set(Math.cos(a) * g, 0, Math.sin(a) * g);
    } else windGoal.set(0, 0, 0);
    windNow.lerp(windGoal, 1 - Math.exp(-delta / 0.3));
    uWind.value.copy(windNow);
  }
  // Embers spawn at the chemical's rate; flares and pulses burst them.
  // With no sparks for four seconds, every ember is dead: skip the pass.
  let lastSpark = 0;
  function sparkStep(delta: number) {
    const rate = live.sparks * heat * boost * (1 + 12 * flare) + (40 + CHEMS[salt].sparks) * (0.6 * saltGlow + 4 * burst);
    const now = performance.now();
    // Sparks take the salt's colour while it burns.
    uSparkColor.value.copy(sparkBase).lerp(sparkSalt, Math.min(1, saltGlow * 1.3));
    if (rate > 0.5) lastSpark = now;
    sparks.visible = now - lastSpark < 4000;
    if (!sparks.visible) return;
    uSparkSpawn.value = Math.min(1, (rate * delta) / (SPARKS * 0.7));
    uSparkDt.value = delta * SIM_SPEED;
    uSeed.value = frameSeed = (frameSeed + 1) % 100000;
    renderer.compute(sparkPass);
  }

  /* ---------- salt: grains, feed and burn-off ---------- */
  const tmpV = new THREE.Vector3(), GRAVITY = 9;
  // A flick throws a pinch from the pointer toward a spot on the fire.
  function flick(from: Three.Vector3, n: number, spread: number) {
    const cx = (Math.random() * 2 - 1) * INNER * 0.7, cz = (Math.random() * 2 - 1) * INNER * 0.7;
    for (let i = 0; i < n && grains.length < GRAINS; i++) {
      const lx = cx + (Math.random() - 0.5) * spread, lz = cz + (Math.random() - 0.5) * spread;
      const dest = block.localToWorld(new THREE.Vector3(lx, BH + 0.05, lz));
      const T = 0.42 + Math.random() * 0.14;
      const start = from.clone().add(tmpV.set((Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2));
      const v = dest.clone().sub(start).multiplyScalar(1 / T);
      v.y += 0.5 * GRAVITY * T;
      grains.push({ p: start, v, t: 0, T, spot: new THREE.Vector2(lx, lz), spin: Math.random() * 6 });
    }
  }
  // A grain lands: the feed rises, sparks burst, the fire fizzes.
  let lastFizz = 0;
  function land(g: Grain) {
    saltFeed = Math.min(1.6, saltFeed + 0.16);
    spotGoal.lerp(g.spot, 0.5);
    burst = Math.min(1, burst + 0.12);
    const now = performance.now();
    if (now - lastFizz > 90) { fizz(Math.min(1, 0.4 + saltFeed * 0.5)); lastFizz = now; }
  }
  function saltStep(delta: number) {
    // Grains fly their arcs, then land in the fire.
    let n = 0;
    for (let i = grains.length - 1; i >= 0; i--) {
      const g = grains[i];
      g.t += delta;
      if (g.t >= g.T) { land(g); grains.splice(i, 1); continue; }
      g.v.y -= GRAVITY * delta;
      g.p.addScaledVector(g.v, delta);
    }
    for (const g of grains) {
      grainE.set(g.spin * g.t * 3, g.spin * g.t * 2, 0);
      grainQ.setFromEuler(grainE);
      grainS.setScalar(0.7 + 0.6 * (g.t / g.T));
      grainMesh.setMatrixAt(n++, grainM.compose(g.p, grainQ, grainS));
    }
    grainMesh.count = n;
    if (n) grainMesh.instanceMatrix.needsUpdate = true;
    // Feed and burst burn down; glow trails the feed.
    saltFeed *= Math.exp(-delta / 1.6);
    if (saltFeed < 0.002) saltFeed = 0;
    burst *= Math.exp(-delta / 0.25);
    const goal = Math.min(1, saltFeed * 1.2);
    saltGlow += (goal - saltGlow) * (1 - Math.exp(-delta / (goal > saltGlow ? 0.25 : 1.1)));
    uSaltFeed.value = saltFeed;
    uSaltGlow.value = saltGlow;
    uSaltSpot.value.lerp(spotGoal, 1 - Math.exp(-delta / 0.15));
    saltNow.forEach((c, i) => c.lerp(saltTarget[i], 1 - Math.exp(-delta / 0.25)));
  }
  // Holding still feeds a steady trickle of grains.
  let feeding: Three.Vector3 | null = null, feedAcc = 0;
  function feedStep(delta: number) {
    if (!feeding) return;
    feedAcc += delta;
    while (feedAcc > 0.07) { feedAcc -= 0.07; flick(feeding, 1, 0.35); }
    lastInput = performance.now();
  }

  /* ---------- animation loop ---------- */
  function animate() {
    const now = performance.now();
    const idle = now - lastInput;
    const banking = idle > BANK_AFTER;
    // Banked embers render at 30 Hz.
    if (banking && (skip = !skip)) return;
    const raw = (now - lastTime) * 0.001, delta = Math.min(raw, 1 / 30);
    lastTime = now;
    if (!banking) watchdog(raw, now - runSince);

    heat += ((banking ? 0 : 1) - heat) * (1 - Math.exp(-delta / (banking ? 2.2 : 0.7)));
    flare = Math.max(0, flare - delta * 2);
    // Fuel colours glide to the new ramp.
    rampNow.forEach((c, i) => c.lerp(rampTarget[i], 1 - Math.exp(-delta / 0.25)));

    // Block speed and velocity drive the wind.
    const currentPos = block.position;
    uBlockSpeed.value = delta > 0 ? currentPos.distanceTo(prevBlockPos) / delta : 0;
    if (delta > 0) blockVel.subVectors(currentPos, prevBlockPos).multiplyScalar(1 / delta);
    else blockVel.set(0, 0, 0);
    prevBlockPos.copy(currentPos);
    uBlockVelocity.value.copy(blockVel);
    uBlockPosition.value.copy(currentPos);

    // The air gust fades fast once the pointer stops.
    uAirVelocity.value.copy(air.vel);
    uAirPosition.value.copy(air.pos);
    const gustSpeed = air.vel.length();
    air.vel.multiplyScalar(Math.exp(-delta / 0.08));
    // A gust near the fire feeds it.
    const near = Math.max(0, 1 - Math.hypot(air.pos.x - currentPos.x, air.pos.z - currentPos.z) / 3);
    const gust = near * Math.min(1, gustSpeed / 12);
    motionStep(delta);
    feedStep(delta);
    saltStep(delta);
    feed(gust);

    const target = Math.min(1, Math.max(uBlockSpeed.value / 10, gustSpeed / 14));
    drive += (target - drive) * (target > drive ? 0.5 : 0.08);

    // Fixed steps; banked embers step at half rate.
    const simStep = (banking ? 1 / 60 : 1 / 120) * SIM_SPEED;
    simAccumulator = Math.min(simAccumulator + delta * SIM_SPEED, simStep * 8);
    while (simAccumulator >= simStep) {
      simulate(simStep);
      simAccumulator -= simStep;
    }
    sparkStep(delta);
    draw();
    mixSound(delta);

    // Once the embers settle, the loop and the audio sleep.
    if (banking && idle > BANK_AFTER + SETTLE) { asleep = true; sync(); }
  }

  // The renderer's own frame loop runs only while the fire burns.
  const frameLoop = loopOf(renderer);
  function sync() {
    const run = ready && visible && !asleep && !reduced();
    if (run === running) return;
    running = run;
    lastTime = runSince = performance.now();
    renderer.setAnimationLoop(run ? animate : null);
    if (run && frameLoop._requestId === null) frameLoop.start();
    if (!run) {
      frameLoop.stop();
      if (roar && kit.ac) roar.g.gain.setTargetAtTime(0, kit.ac.currentTime, 0.08);
      kit.rest(() => !running);
    }
  }
  // Any input rekindles the fire and keeps it burning.
  function wake() {
    lastInput = performance.now();
    asleep = false;
    sync();
  }
  function flareUp() {
    wake();
    flare = 1;
    whump();
    if (reduced()) { still(60); kit.rest(() => !running); }
  }

  /* ---------- input ---------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2(), plane = new THREE.Plane(), hitP = new THREE.Vector3(), camDir = new THREE.Vector3();
  function aim(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
  }
  // The air plane faces the camera through the middle of the flame.
  function airPoint(e: PointerEvent, out: Three.Vector3) {
    aim(e);
    camera.getWorldDirection(camDir);
    plane.setFromNormalAndCoplanarPoint(camDir, hitP.copy(block.position).setY(block.position.y + 1.8));
    return raycaster.ray.intersectPlane(plane, out);
  }

  // Dragging moves the block but keeps it inside the box.
  const dragControls = new DragControls([block], camera, canvas);
  dragControls.transformGroup = true;
  dragControls.rotateSpeed = 0;
  dragControls.addEventListener('drag', () => {
    const limitX = VOLUME_WORLD_SIZE_X / 2 - 1.5;
    const limitZ = VOLUME_WORLD_SIZE_Z / 2 - 1.5;
    block.position.x = Math.max(-limitX, Math.min(limitX, block.position.x));
    block.position.y = Math.max(HOME_Y, Math.min(VOLUME_WORLD_SIZE_Y - 1.5, block.position.y));
    block.position.z = Math.max(-limitZ, Math.min(limitZ, block.position.z));
    wake();
    if (reduced()) { block.updateMatrixWorld(); draw(); }
  });
  dragControls.addEventListener('dragend', () => {
    if (reduced()) { prevBlockPos.copy(block.position); uBlockPosition.value.copy(block.position); still(90); }
  });

  let press: Press | null = null, holdT = 0;
  // Reduced motion lands a flick at once and shows one still.
  function flickNow(from: Three.Vector3, n: number) {
    wake();
    flick(from, n, 0.3);
    if (reduced()) { while (grains.length) land(grains.pop()!); still(90); kit.rest(() => !running); }
  }
  // A flick from the keyboard comes from the camera side.
  function flickKey() {
    const from = block.position.clone().add(tmpV.set(1.6, 2.6, -2.4));
    flickNow(from, 7);
  }
  canvas.addEventListener('pointerdown', e => {
    wake();
    aim(e);
    const onBlock = raycaster.intersectObject(block, true).length > 0;
    press = { x: e.clientX, y: e.clientY, t: performance.now(), onBlock, moved: false, at: new THREE.Vector3() };
    if (!onBlock && airPoint(e, air.prev)) {
      air.prevT = performance.now(); air.on = true;
      press.at.copy(air.prev);
      // A still hold turns into a steady feed.
      clearTimeout(holdT);
      if (!reduced()) holdT = setTimeout(() => { if (press && !press.moved) { feeding = press.at; feedAcc = 0.07; } }, 260);
    }
  });
  canvas.addEventListener('pointermove', e => {
    wake();
    if (!press) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) { press.moved = true; feeding = null; }
    if (!air.on || reduced()) return;
    const p = new THREE.Vector3();
    if (!airPoint(e, p)) return;
    // Pointer speed in world units per second becomes the gust.
    const now = performance.now(), dt = Math.max((now - air.prevT) / 1000, 1 / 240);
    const v = p.clone().sub(air.prev).multiplyScalar(1 / dt);
    if (v.length() > 25) v.setLength(25);
    air.vel.lerp(v, 0.6);
    air.pos.copy(p);
    air.prev.copy(p); air.prevT = now;
  });
  // A tap on the fire flares it; a tap in the air flicks salt.
  const lift = () => {
    clearTimeout(holdT);
    if (press && !press.moved && !feeding && performance.now() - press.t < 350) {
      if (press.onBlock) flareUp(); else flickNow(press.at, 7);
    }
    press = null; air.on = false; feeding = null;
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', () => { clearTimeout(holdT); press = null; air.on = false; feeding = null; });
  // Typing burns a word; Backspace trims it; Escape clears it.
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || (e.repeat && e.key !== 'Backspace')) return;
    // Keys inside a shell sheet belong to the sheet.
    if ((e.target as Element).closest?.('input:not([type=range]), textarea, [contenteditable]')) return;
    let next = null;
    if (/^[a-z0-9]$/i.test(e.key)) next = (word + e.key.toUpperCase()).slice(0, WORD_MAX);
    else if (e.key === 'Backspace' && word) next = word.slice(0, -1);
    else if (e.key === 'Escape' && word) next = '';
    if (next === null || next === word) return;
    e.preventDefault();
    fontReady.then(() => {
      showWord(next);
      wake();
      flare = Math.max(flare, 0.5);
      const ac = kit.live();
      if (ac && kit.noise) pop(ac, ac.currentTime, 0.8);
      if (reduced()) { still(120); kit.rest(() => !running); }
    });
  });
  // Space flares the fire; Enter flicks salt.
  panel.addEventListener('keydown', e => {
    if ((e.key !== ' ' && e.key !== 'Enter') || e.target !== panel) return;
    e.preventDefault();
    if (e.key === ' ') flareUp(); else flickKey();
  });

  /* ---------- controls ---------- */
  function applyFuel(snap: boolean) {
    okColor(...CHEMS[fuel].spark, sparkBase);
    uSparkColor.value.copy(sparkBase);
    setRamp(snap);
    setSaltRamp(snap);
    tune();
  }
  // Any change rekindles the fire; reduced motion redraws one still.
  const changed = (steps = 120) => { wake(); if (reduced()) still(steps); };
  // A slider redraws its still once the drag rests.
  let settleT = 0;
  sim.tune = () => {
    setRamp(reduced()); setSaltRamp(reduced()); tune(); wake();
    if (reduced()) { clearTimeout(settleT); settleT = setTimeout(() => still(120), 180); }
  };
  sim.fuel = () => { applyFuel(reduced()); changed(); };
  // A new salt shows at once with a pinch.
  sim.salt = () => { setSaltRamp(reduced()); flickKey(); };
  sim.changed = changed;
  sim.quality = setQuality;
  sim.reset = () => {
    block.position.set(0, HOME_Y, 0);
    prevBlockPos.copy(block.position);
    fire.clear();
    simulationTime = 0; heat = 0; flare = 0; air.vel.set(0, 0, 0);
    saltFeed = 0; saltGlow = 0; burst = 0; grains.length = 0; grainMesh.count = 0; feeding = null;
    wake();
    if (reduced()) still(360);
  };
  applyFuel(true);

  onReducedChange(on => { sync(); if (on) still(120); else wake(); });
  whenVisible(panel, v => {
    visible = v;
    // Coming back to a live fire restarts its idle clock.
    if (v && !asleep) lastInput = performance.now();
    sync();
  });
  new ResizeObserver(resize).observe(panel);
  frameLoop.stop();
  ready = true;
  setQuality(quality);
  if (reduced()) still(360);
  else sync();
}

start().catch(err => console.error(err));
