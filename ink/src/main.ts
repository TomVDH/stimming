import { initPage, audioKit, linFit, pixelRatio, whenVisible, reduced, quality as siteQuality, setQuality as setSiteQuality, onQuality, stage, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import type * as Three from 'three/webgpu';
import type { ComputeNode, Node } from 'three/webgpu';
import type { texture3D } from 'three/tsl';

type Vec3 = [number, number, number];
type Quality = 'low' | 'medium' | 'standard' | 'high';
type InkId = 'indigo' | 'carmine' | 'sumi' | 'saffron';
// r187 types: a node carries its TSL methods itself, and a number stands in for a node.
type TSLNode = Node;
type NodeRepresentation = Node | number;
// A texture level as a number: TSL takes it, r187 types want a node.
const lod0 = 0 as unknown as Node;
type ComputeFn = (fn: () => void) => () => { compute(count: number): ComputeNode };
type Storage3D = Three.StorageTexture & { wrapR: Three.Wrapping };
type Texture3D = ReturnType<typeof texture3D> & { sample(p: NodeRepresentation): ReturnType<typeof texture3D> };
interface Grade { cells: number; pressure: number; march: number; dpr?: number; ink: number; }
interface Live {
  weight?(): void; drop?(): void; clear?(): void; light?(): void; wake?(): void; quality?(v: Quality): void;
}
interface LoopVoice { ac: AudioContext; src: AudioBufferSourceNode; f: BiquadFilterNode; g: GainNode; }
interface Press {
  id: number; x: number; y: number; cx: number; cy: number; mode: 'press' | 'hold' | 'drag';
  last: Vec3 | null; timer: number; ink: Vec3;
}
type Emitter = [Vec3, number, Vec3, number, Vec3, number];
interface Sim {
  grid: Vec3; W: number; readonly dye: Three.Texture; readonly vel: Storage3D;
  compile(): Promise<void>; step(): void; clear(): void; resampleFrom(old: Sim): void; dispose(): void;
}

stage('libs');
// The intro holds until the page, the font and the first frame are ready.
playIntro({ ready: pageReady(9000) });
const panel = document.getElementById('ink')!;

// Without WebGPU the stage shows one line and nothing runs.
// A background tab gets its adapter only once it shows.
async function hasWebGPU() {
  if (!navigator.gpu) return false;
  try {
    return !!(await navigator.gpu.requestAdapter());
  } catch {
    return false;
  }
}
// Only the logo and the name stay.
function noWebGPU() {
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls();
  // The fail line counts as the first frame, so the intro lifts.
  stage('first-frame');
}

/* ---------- tank ---------- */
// The tank fills the stage clear of the bar; its width follows the stage's shape.
// Height and depth are fixed, in world units.
let W = 0.6;
const H = 1, D = 0.3;
const GAP_PX = 8, SIDE_PX = 16, MIN_W = 0.45, MAX_W = 2.4;
// Returns the stage's top and bottom bands that the bar takes.
// Each band is 24 px at least, before the bar arrives.
function bands() {
  const c = ui.cover();
  return [Math.max(GAP_PX * 2, c.top) + GAP_PX, Math.max(GAP_PX * 2, c.bottom) + GAP_PX];
}
function tankWidth() {
  const [top, bot] = bands();
  const freeW = panel.clientWidth - SIDE_PX * 2, freeH = panel.clientHeight - top - bot;
  const w = freeH > 0 ? (freeW / freeH) * H : 0.6;
  return Math.round(Math.min(MAX_W, Math.max(MIN_W, w)) * 100) / 100;
}
// Each quality step sets the cell count, the pressure solve, the ray steps and the pixel ratio.
const GRADES: Record<Quality, Grade> = {
  low: { cells: 120e3, pressure: 10, march: 40, dpr: 1, ink: 1.5 },
  medium: { cells: 240e3, pressure: 10, march: 48, dpr: 1.25, ink: 1.5 },
  standard: { cells: 420e3, pressure: 12, march: 56, ink: 1.5 },
  high: { cells: 1.6e6, pressure: 20, march: 80, ink: 1.5 },
};
// The ink grid is finer than the flow grid by the grade's ink factor.
// So threads and sheets come out thinner than one flow cell.
// Cells stay cubes, so the grid takes the tank's shape at the step's cell count.
function gridFor(grade: Grade, w: number): Vec3 {
  const gy = Math.round(Math.cbrt(grade.cells / ((w / H) * (D / H))));
  return [Math.round((gy * w) / H), gy, Math.round((gy * D) / H)];
}
const LADDER: Quality[] = ['high', 'standard', 'medium', 'low'];

/* ---------- inks ---------- */
// Absorption per unit mass, red, green and blue.
// The scattered colour follows from these values, so inks mix as real ones do.
const INKS: Record<InkId, Vec3> = {
  indigo: [1.0, 0.4, 0.08],
  carmine: [0.12, 1.0, 0.7],
  sumi: [0.95, 1.0, 1.05],
  saffron: [0.03, 0.22, 1.0],
};
// Mixed gives each drop the next ink in this order.
const MIX: InkId[] = ['indigo', 'carmine', 'saffron', 'sumi'];

/* ---------- settings ---------- */
const saved = (k: string) => { try { return localStorage.getItem(`stimming.ink.${k}`); } catch { return null; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(`stimming.ink.${k}`, String(v)); } catch { /* storage is optional */ } };
let inkPick = ((INKS[saved('ink') as InkId] || saved('ink') === 'mixed') ? saved('ink') : 'indigo') as InkId | 'mixed';
let weight = Math.min(2, Math.max(0.2, parseFloat(saved('weight') as string) || 1));
let light = saved('light') === 'backlit' ? 'backlit' : 'dark';
let water = saved('water') === 'drift' ? 'drift' : 'still';
// Low and Medium are this toy's own steps; Standard and High follow the site-wide choice.
const ownQuality = saved('quality');
let quality: Quality = ownQuality === 'low' || ownQuality === 'medium' ? ownQuality : siteQuality();
// A picked step stays; otherwise a slow GPU steps quality down.
let qualityAuto = !(ownQuality === 'low' || ownQuality === 'medium');
// Mixed counts drops, so each takes the next ink.
let mixAt = 0;

/* ---------- bar ---------- */
// The sim fills these hooks once it runs; until then a control only stores its value.
const live: Live = {};
const cap = (v: string) => v[0].toUpperCase() + v.slice(1);
const DOTS: Record<InkId, string> = { indigo: 'oklch(0.62 0.14 265)', carmine: 'oklch(0.6 0.2 15)', sumi: 'oklch(0.75 0.01 80)', saffron: 'oklch(0.82 0.15 75)' };
const ui = initPage({ id: 'ink', bar: {
  choice: { label: 'Ink', value: inkPick,
    options: [...(Object.keys(DOTS) as InkId[]).map(v => ({ value: v, label: cap(v), dot: DOTS[v] })),
      { value: 'mixed', label: 'Mixed', dot: `linear-gradient(135deg, ${DOTS.indigo}, ${DOTS.carmine}, ${DOTS.saffron})` }],
    onPick: v => { inkPick = v as InkId | 'mixed'; mixAt = 0; save('ink', v); } },
  slider: { label: 'Weight', min: 0.2, max: 2, step: 0.01, value: weight,
    onInput: v => { weight = v; save('weight', v); live.weight?.(); } },
  actions: [
    { verb: 'drop', label: 'Drop', key: 'Space', onPress: () => live.drop?.() },
    { verb: 'clear', key: 'C', onPress: () => live.clear?.() },
  ],
  settings: [
    { type: 'choice', id: 'light', label: 'Light', value: light,
      options: [{ value: 'backlit', label: 'Backlit' }, { value: 'dark', label: 'Dark field' }],
      onPick: v => { light = v; save('light', v); live.light?.(); } },
    { type: 'choice', id: 'water', label: 'Water', value: water,
      options: [{ value: 'still', label: 'Still' }, { value: 'drift', label: 'Drift' }],
      onPick: v => { water = v; save('water', v); live.wake?.(); } },
    { type: 'choice', id: 'quality', label: 'Quality', value: quality,
      options: ['low', 'medium', 'standard', 'high'].map(v => ({ value: v, label: cap(v) })),
      onPick: v => live.quality?.(v as Quality) },
  ],
  keys: [['click', 'add a drop of ink'], ['hold', 'add a thread of ink'], ['drag', 'stir the water'], ['space', 'add a drop of ink']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Add a drop of ink'], ['hold', 'Add a thread of ink'], ['hold + drag', 'Draw a thread of ink'],
    ['drag', 'Stir the water'], ['space', 'Add a drop of ink'], ['C', 'Clear the tank']],
} });
// Drop and Clear wait for the sim.
ui.action('drop').disabled = ui.action('clear').disabled = true;

/* ---------- sound ---------- */
// Web Audio voices on the shared kit: muted by default, started by a gesture.
const kit = audioKit({ keys: new Set([' ']), sleepMs: 2600 });
const jit = (v: number, r: number) => v * (1 + (Math.random() * 2 - 1) * r);
let busyUntil = 0, fizz: LoopVoice | null = null, swish: LoopVoice | null = null;
// The context sleeps once every voice has ended and no gesture is held.
const quiet = () => performance.now() > busyUntil && !fizz && !swish;
function settle(ms: number) {
  busyUntil = Math.max(busyUntil, performance.now() + ms);
  kit.rest(quiet);
}
function noiseSrc(ac: AudioContext, loop = false) {
  const src = ac.createBufferSource();
  src.buffer = kit.noise;
  src.loop = loop;
  src.playbackRate.value = jit(1, 0.1);
  return src;
}
function panned(ac: AudioContext, pan: number) {
  const p = ac.createStereoPanner();
  p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
  p.connect(kit.out as GainNode);
  return p;
}
// Drip: the bubble a drop pulls under rings as it rises, with a small splash.
// Bloom: a low swell of noise follows as the ink spreads.
function dripSound(pan: number) {
  const ac = kit.live();
  if (!ac) return;
  const t = ac.currentTime + Math.random() * 0.012, out = panned(ac, pan);
  const osc = ac.createOscillator(), og = ac.createGain(), f0 = jit(600, 0.12);
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(f0 * jit(2.7, 0.1), t + 0.04);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(jit(0.3, 0.2), t + 0.004);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  osc.connect(og).connect(out);
  osc.start(t);
  osc.stop(t + 0.16);
  const splash = noiseSrc(ac), bp = ac.createBiquadFilter(), sg = ac.createGain();
  bp.type = 'bandpass';
  bp.frequency.value = jit(3200, 0.2);
  bp.Q.value = 1.2;
  sg.gain.setValueAtTime(jit(0.1, 0.2), t);
  sg.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  splash.connect(bp).connect(sg).connect(out);
  splash.start(t, Math.random() * 0.5);
  splash.stop(t + 0.06);
  const bloom = noiseSrc(ac, true), lp = ac.createBiquadFilter(), bg = ac.createGain(), tb = t + 0.12;
  lp.type = 'lowpass';
  lp.frequency.value = jit(380, 0.2);
  // The swell peaks at -30 dB.
  bg.gain.setValueAtTime(0, tb);
  bg.gain.linearRampToValueAtTime(0.032, tb + 0.7);
  bg.gain.linearRampToValueAtTime(0, tb + 2);
  bloom.connect(lp).connect(bg).connect(out);
  bloom.start(tb, Math.random() * 0.5);
  bloom.stop(tb + 2.05);
  settle(2300);
}
// Fizz and swish loop while a gesture is held; each fades out on release.
function loopVoice(type: BiquadFilterType, freq: number, q: number) {
  const ac = kit.live();
  if (!ac) return null;
  const src = noiseSrc(ac, true), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.value = 0;
  src.connect(f).connect(g).connect(kit.out as GainNode);
  src.start(0, Math.random() * 0.5);
  return { ac, src, f, g };
}
function fadeLoop(v: LoopVoice | null) {
  if (!v) return;
  const t = v.ac.currentTime;
  v.g.gain.setTargetAtTime(0, t, 0.06);
  v.src.stop(t + 0.4);
}
// Pipette: a soft high fizz, with a little flutter.
function fizzSound() {
  fizz ||= loopVoice('highpass', 3500, 0.7);
  if (fizz) fizz.g.gain.setTargetAtTime(jit(0.026, 0.3), fizz.ac.currentTime, 0.05);
}
// Stir: a muffled swish below 500 Hz; its level follows the drag speed.
function swishSound(speed: number) {
  swish ||= loopVoice('lowpass', 300, 0.8);
  if (!swish) return;
  const k = Math.min(1, speed / 1.2), t = swish.ac.currentTime;
  swish.g.gain.setTargetAtTime(0.13 * k, t, 0.05);
  swish.f.frequency.setTargetAtTime(220 + 280 * k, t, 0.08);
}
function gestureSoundOff() {
  fadeLoop(fizz);
  fadeLoop(swish);
  fizz = swish = null;
  settle(500);
}
// Clear: one long, soft wash.
function washSound() {
  const ac = kit.live();
  if (!ac) return;
  const t = ac.currentTime, src = noiseSrc(ac, true), lp = ac.createBiquadFilter(), g = ac.createGain();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(300, t);
  lp.frequency.exponentialRampToValueAtTime(1400, t + 0.6);
  lp.frequency.exponentialRampToValueAtTime(260, t + 1.6);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.07, t + 0.4);
  g.gain.linearRampToValueAtTime(0, t + 1.6);
  src.connect(lp).connect(g).connect(kit.out as GainNode);
  src.start(t, Math.random() * 0.5);
  src.stop(t + 1.65);
  settle(1900);
}

async function start() {
  if (!(await hasWebGPU())) return noWebGPU();

  const [THREE, TSL, { snoiseVec3 }] = await Promise.all([
    import('three/webgpu'),
    import('three/tsl'),
    import('three/addons/tsl/math/curlNoise.js'),
  ]);
  stage('build');
  const {
    vec2, vec3, vec4, uvec3, float, int, Fn, uniform, texture3D, textureStore, storageTexture, storage, instanceIndex,
    Loop, If, Break, min, max, exp, pow, floor, mix, smoothstep, mx_noise_float, sin, cos,
    cameraPosition, positionWorld, screenCoordinate, interleavedGradientNoise,
  } = TSL as typeof TSL & { interleavedGradientNoise: typeof TSL.hash };

  const renderer = new THREE.WebGPURenderer({ antialias: false });
  await renderer.init();
  // WebGPURenderer can fall back to WebGL 2; this toy does not.
  if (!(renderer.backend as unknown as { isWebGPUBackend: boolean }).isWebGPUBackend) {
    renderer.dispose();
    return noWebGPU();
  }
  // Neutral tone mapping keeps the ink's hue and saturation.
  renderer.toneMapping = THREE.NeutralToneMapping;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  const queueDone = () => (renderer.backend as unknown as { device: GPUDevice }).device.queue.onSubmittedWorkDone();

  /* ---------- K3: volume fluid ---------- */
  // Lifted from fire/index.html and retuned for ink: dye sinks and absorbs colour.
  // Copy K3 from here, not from Fire.
  // Dye is heavier than water, so buoyancy points down.
  const BUOYANCY_SIGN = -1;
  // Dye rgb holds absorption times mass; dye a holds mass.
  const DYE_CHANNELS = 'rgb absorption, a mass';
  // At most eight emitters act in one step; each takes three vec4.
  const EMIT_MAX = 8;

  // These uniforms hold across grid changes.
  const uDt = uniform(1 / 60);
  const uTime = uniform(0);
  // Weight scales the pull on dyed water; the slider runs 0.2 to 2.
  const uWeight = uniform(weight);
  const uGravity = uniform(0.6);
  const uVorticity = uniform(4);
  // Drag sets a slow terminal speed, as water's viscosity does.
  const uVelDamping = uniform(0.3);
  const uViscosity = uniform(0.2);
  // Faint curl noise seeds the instabilities that grow into fingers.
  const uTurbulence = uniform(0.06);
  // Clear multiplies dye by keep each step; wash stirs the water meanwhile.
  const uKeep = uniform(1);
  const uWash = uniform(0);
  // Drift drives one slow convection roll through the tank.
  const uDrift = uniform(0);

  // Each emitter: position and radius, velocity and grip, absorption and mass.
  const emitAttr = new THREE.StorageBufferAttribute(new Float32Array(EMIT_MAX * 3 * 4), 4);
  const emitBuf = storage(emitAttr, 'vec4', EMIT_MAX * 3).toReadOnly();
  const uEmitCount = uniform(0, 'int');
  // Emitters past eight wait for the next step.
  const pending: Emitter[] = [];

  // Builds the sim for one tank width and grid; a change builds a new one.
  function createK3(grade: Grade, W: number): Sim {
    const grid = gridFor(grade, W);
    const [GX, GY, GZ] = grid;
    const WORLD = vec3(W, H, D);
    const CELLS = GX * GY * GZ;
    // Jacobi iterations stay even, so pressure ends in A.
    const PRESSURE_ITERATIONS = grade.pressure;
    const CELL = H / GY;
    const DIMS = vec3(GX, GY, GZ);
    const TX = 1 / GX, TY = 1 / GY, TZ = 1 / GZ;
    const [IX, IY, IZ] = grid.map(n => Math.round(n * grade.ink));
    const INK_CELLS = IX * IY * IZ, INK_DIMS = vec3(IX, IY, IZ);

    // rgba16float is storage-writable and linearly filterable.
    const textures: Storage3D[] = [];
    function createStorage3D(name: string, [x, y, z]: Vec3 = grid) {
      const texture = new (THREE as unknown as { Storage3DTexture: new (w: number, h: number, d: number) => Storage3D }).Storage3DTexture(x, y, z);
      texture.name = name;
      texture.format = THREE.RGBAFormat;
      texture.type = THREE.HalfFloatType;
      texture.minFilter = texture.magFilter = THREE.LinearFilter;
      texture.wrapS = texture.wrapT = texture.wrapR = THREE.ClampToEdgeWrapping;
      textures.push(texture);
      return texture;
    }
    const velTexA = createStorage3D('velocity A');
    const velTexB = createStorage3D('velocity B');
    // Dye A is the current field, B the forward pass, C the corrected result.
    const dyeTexA = createStorage3D('dye A', [IX, IY, IZ]);
    const dyeTexB = createStorage3D('dye B', [IX, IY, IZ]);
    const dyeTexC = createStorage3D('dye C', [IX, IY, IZ]);
    const divTex = createStorage3D('divergence');
    const pressTexA = createStorage3D('pressure A');
    const pressTexB = createStorage3D('pressure B');
    const curlNoiseTex = createStorage3D('curl noise');
    curlNoiseTex.wrapS = curlNoiseTex.wrapT = curlNoiseTex.wrapR = THREE.RepeatWrapping;
    // Curl holds the vorticity vector in xyz and its length in w.
    const curlTex = createStorage3D('curl');
    // A and C swap each step through these two nodes.
    const dyeRead = texture3D(dyeTexA) as Texture3D;
    const dyeWrite = storageTexture(dyeTexC).toWriteOnly();
    const curlNoiseNode = texture3D(curlNoiseTex) as Texture3D;

    const voxel = (id: Node<'uint'>) => uvec3(id.mod(GX), id.div(GX).mod(GY), id.div(GX * GY));
    const uvwOf = (coord: Node<'uvec3'>) => vec3(coord).add(0.5).div(DIMS);
    const inkVoxel = (id: Node<'uint'>) => uvec3(id.mod(IX), id.div(IX).mod(IY), id.div(IX * IY));
    const inkUvwOf = (coord: Node<'uvec3'>) => vec3(coord).add(0.5).div(INK_DIMS);
    const worldOf = (uvw: Node<'vec3'>) => uvw.sub(0.5).mul(WORLD);

    // Curl noise is computed once into a 3D texture.
    const curlNoisePass = (Fn as unknown as ComputeFn)(() => {
      const coord = voxel(instanceIndex);
      const p = uvwOf(coord).mul(vec3(W / H, 1, D / H)).mul(6);
      const e = float(0.02);
      const dx = vec3(e, 0, 0), dy = vec3(0, e, 0), dz = vec3(0, 0, e);
      const x0 = snoiseVec3(p.sub(dx)), x1 = snoiseVec3(p.add(dx));
      const y0 = snoiseVec3(p.sub(dy)), y1 = snoiseVec3(p.add(dy));
      const z0 = snoiseVec3(p.sub(dz)), z1 = snoiseVec3(p.add(dz));
      const x = y1.z.sub(y0.z).sub(z1.y).add(z0.y);
      const y = z1.x.sub(z0.x).sub(x1.z).add(x0.z);
      const z = x1.y.sub(x0.y).sub(y1.x).add(y0.x);
      textureStore(curlNoiseTex, coord, vec4(vec3(x, y, z).div(e.mul(2)), 0)).toWriteOnly();
    })().compute(CELLS);

    // Clear empties velocity and pressure; the ink clear empties both dye fields.
    const clearPass = (Fn as unknown as ComputeFn)(() => {
      const coord = voxel(instanceIndex);
      textureStore(velTexA, coord, vec4(0)).toWriteOnly();
      textureStore(pressTexA, coord, vec4(0)).toWriteOnly();
    })().compute(CELLS);
    const clearInkPass = (Fn as unknown as ComputeFn)(() => {
      const coord = inkVoxel(instanceIndex);
      textureStore(dyeTexA, coord, vec4(0)).toWriteOnly();
      textureStore(dyeTexC, coord, vec4(0)).toWriteOnly();
    })().compute(INK_CELLS);

    // Vorticity is the curl of the projected velocity.
    const curlPass = (Fn as unknown as ComputeFn)(() => {
      const coord = voxel(instanceIndex);
      const uvw = uvwOf(coord);
      const vR = texture3D(velTexA, uvw.add(vec3(TX, 0, 0)), 0).xyz;
      const vL = texture3D(velTexA, uvw.sub(vec3(TX, 0, 0)), 0).xyz;
      const vU = texture3D(velTexA, uvw.add(vec3(0, TY, 0)), 0).xyz;
      const vD = texture3D(velTexA, uvw.sub(vec3(0, TY, 0)), 0).xyz;
      const vF = texture3D(velTexA, uvw.add(vec3(0, 0, TZ)), 0).xyz;
      const vB = texture3D(velTexA, uvw.sub(vec3(0, 0, TZ)), 0).xyz;
      const w = vec3(
        vU.z.sub(vD.z).sub(vF.y.sub(vB.y)),
        vF.x.sub(vB.x).sub(vR.z.sub(vL.z)),
        vR.y.sub(vL.y).sub(vU.x.sub(vD.x)),
      ).div(2 * CELL);
      textureStore(curlTex, coord, vec4(w, w.length())).toWriteOnly();
    })().compute(CELLS);

    // A sphere test for emitter i: 1 at the centre, 0 at the rim.
    const emitWeight = (p: Node<'vec3'>, i: Node<'int'>) => {
      const e0 = emitBuf.element(i.mul(3));
      return smoothstep(0, 1, p.distance(e0.xyz).div(e0.w).oneMinus().mul(1.6));
    };

    // Advects velocity, then adds the dye's weight, curl noise, drift and emitters.
    const advectVelocityPass = (Fn as unknown as ComputeFn)(() => {
      const coord = voxel(instanceIndex);
      const uvw = uvwOf(coord);
      const vel = texture3D(velTexA, uvw, 0).xyz;
      const prevPos = uvw.sub(vel.div(WORLD).mul(uDt));
      const v = texture3D(velTexA, prevPos, 0).xyz.toVar();
      // A light viscous blend damps the odd-even stripes of the pressure solve.
      const near = texture3D(velTexA, prevPos.add(vec3(TX, 0, 0)), 0).xyz
        .add(texture3D(velTexA, prevPos.sub(vec3(TX, 0, 0)), 0).xyz)
        .add(texture3D(velTexA, prevPos.add(vec3(0, TY, 0)), 0).xyz)
        .add(texture3D(velTexA, prevPos.sub(vec3(0, TY, 0)), 0).xyz)
        .add(texture3D(velTexA, prevPos.add(vec3(0, 0, TZ)), 0).xyz)
        .add(texture3D(velTexA, prevPos.sub(vec3(0, 0, TZ)), 0).xyz);
      v.assign(mix(v, near.div(6), uViscosity));
      const mass = dyeRead.sample(uvw).level(lod0).a;
      const dyed = mass.clamp(0, 1);

      // Heavy dye sinks; Weight scales the pull.
      v.addAssign(vec3(0, mass.mul(uWeight).mul(uGravity).mul(BUOYANCY_SIGN), 0).mul(uDt));
      const noisePos = uvw.mul(0.8).add(vec3(0, uTime.mul(0.02), uTime.mul(0.01)));
      v.addAssign(curlNoiseNode.sample(noisePos).level(lod0).xyz.mul(uTurbulence.mul(dyed).add(uWash)).mul(uDt));
      // The drift roll is divergence-free: it turns once through the tank.
      const a = uvw.x.mul(Math.PI), b = uvw.y.mul(Math.PI);
      v.addAssign(vec3(sin(a).mul(cos(b)), cos(a).mul(sin(b)).negate(), 0).mul(uDrift).mul(uDt));
      v.mulAssign(max(float(1).sub(uVelDamping.mul(uDt)), 0));

      // Vorticity confinement keeps the fine curls; dye mass weights it.
      const wC = texture3D(curlTex, uvw, 0);
      const eta = vec3(
        texture3D(curlTex, uvw.add(vec3(TX, 0, 0)), 0).w.sub(texture3D(curlTex, uvw.sub(vec3(TX, 0, 0)), 0).w),
        texture3D(curlTex, uvw.add(vec3(0, TY, 0)), 0).w.sub(texture3D(curlTex, uvw.sub(vec3(0, TY, 0)), 0).w),
        texture3D(curlTex, uvw.add(vec3(0, 0, TZ)), 0).w.sub(texture3D(curlTex, uvw.sub(vec3(0, 0, TZ)), 0).w),
      );
      const N = eta.div(eta.length().add(1e-5));
      v.addAssign(N.cross(wC.xyz).mul(uVorticity.mul(CELL)).mul(dyed.mul(0.8).add(0.2)).mul(uDt));

      // Emitters pull velocity toward their own inside their spheres.
      const p = worldOf(uvw);
      Loop(uEmitCount, ({ i }: { i: Node<'int'> }) => {
        const e1 = emitBuf.element(i.mul(3).add(1));
        v.assign(mix(v, e1.xyz, emitWeight(p, i).mul(e1.w)));
      });

      // Velocity fades near the tank walls.
      const edge = min(uvw, vec3(1).sub(uvw));
      v.mulAssign(smoothstep(0.0, 0.035, min(edge.x, min(edge.y, edge.z))));
      textureStore(velTexB, coord, vec4(v, 0)).toWriteOnly();
    })().compute(CELLS);

    const divergencePass = (Fn as unknown as ComputeFn)(() => {
      const coord = voxel(instanceIndex);
      const uvw = uvwOf(coord);
      const vR = texture3D(velTexB, uvw.add(vec3(TX, 0, 0)), 0).x;
      const vL = texture3D(velTexB, uvw.sub(vec3(TX, 0, 0)), 0).x;
      const vU = texture3D(velTexB, uvw.add(vec3(0, TY, 0)), 0).y;
      const vD = texture3D(velTexB, uvw.sub(vec3(0, TY, 0)), 0).y;
      const vF = texture3D(velTexB, uvw.add(vec3(0, 0, TZ)), 0).z;
      const vB = texture3D(velTexB, uvw.sub(vec3(0, 0, TZ)), 0).z;
      const divergence = vR.sub(vL).add(vU.sub(vD)).add(vF.sub(vB)).mul(0.5);
      textureStore(divTex, coord, vec4(divergence, 0, 0, 0)).toWriteOnly();
    })().compute(CELLS);

    // Jacobi pressure solve ping-pongs between A and B.
    const jacobi = (pressRead: Three.StorageTexture, pressWrite: Three.StorageTexture) => (Fn as unknown as ComputeFn)(() => {
      const coord = voxel(instanceIndex);
      const uvw = uvwOf(coord);
      const pR = texture3D(pressRead, uvw.add(vec3(TX, 0, 0)), 0).x;
      const pL = texture3D(pressRead, uvw.sub(vec3(TX, 0, 0)), 0).x;
      const pU = texture3D(pressRead, uvw.add(vec3(0, TY, 0)), 0).x;
      const pD = texture3D(pressRead, uvw.sub(vec3(0, TY, 0)), 0).x;
      const pF = texture3D(pressRead, uvw.add(vec3(0, 0, TZ)), 0).x;
      const pB = texture3D(pressRead, uvw.sub(vec3(0, 0, TZ)), 0).x;
      const divergence = texture3D(divTex, uvw, 0).x;
      const pressure = pR.add(pL).add(pU).add(pD).add(pF).add(pB).sub(divergence).div(6);
      textureStore(pressWrite, coord, vec4(pressure, 0, 0, 0)).toWriteOnly();
    })().compute(CELLS);
    const jacobiPassAB = jacobi(pressTexA, pressTexB);
    const jacobiPassBA = jacobi(pressTexB, pressTexA);

    // Subtracting the pressure gradient makes velocity divergence-free.
    const projectPass = (Fn as unknown as ComputeFn)(() => {
      const coord = voxel(instanceIndex);
      const uvw = uvwOf(coord);
      const pR = texture3D(pressTexA, uvw.add(vec3(TX, 0, 0)), 0).x;
      const pL = texture3D(pressTexA, uvw.sub(vec3(TX, 0, 0)), 0).x;
      const pU = texture3D(pressTexA, uvw.add(vec3(0, TY, 0)), 0).x;
      const pD = texture3D(pressTexA, uvw.sub(vec3(0, TY, 0)), 0).x;
      const pF = texture3D(pressTexA, uvw.add(vec3(0, 0, TZ)), 0).x;
      const pB = texture3D(pressTexA, uvw.sub(vec3(0, 0, TZ)), 0).x;
      const gradient = vec3(pR.sub(pL), pU.sub(pD), pF.sub(pB)).mul(0.5);
      const vel = texture3D(velTexB, uvw, 0).xyz.sub(gradient);
      textureStore(velTexA, coord, vec4(vel, 0)).toWriteOnly();
    })().compute(CELLS);

    // MacCormack, step 1: a plain semi-Lagrangian pass into B.
    const dyeForwardPass = (Fn as unknown as ComputeFn)(() => {
      const coord = inkVoxel(instanceIndex);
      const uvw = inkUvwOf(coord);
      const vel = texture3D(velTexA, uvw, 0).xyz;
      const prevPos = uvw.sub(vel.div(WORLD).mul(uDt));
      textureStore(dyeTexB, coord, dyeRead.sample(prevPos).level(lod0)).toWriteOnly();
    })().compute(INK_CELLS);

    // MacCormack, step 2: trace B back and correct by half the error.
    // The result stays inside the neighbours' range, so it never rings.
    // Emitters add dye here; nothing dissipates.
    const dyeCorrectPass = (Fn as unknown as ComputeFn)(() => {
      const coord = inkVoxel(instanceIndex);
      const uvw = inkUvwOf(coord);
      const step = texture3D(velTexA, uvw, 0).xyz.div(WORLD).mul(uDt);
      const prevPos = uvw.sub(step);
      const forward = texture3D(dyeTexB, uvw, 0).toVar();
      const now = dyeRead.sample(uvw).level(lod0).toVar();
      const dye = vec4(0).toVar();
      // In clear water the correction can only be non-positive. Skip its nine reads.
      If(forward.a.add(now.a).greaterThan(0), () => {
        const back = texture3D(dyeTexB, uvw.add(step), 0);
        const base = floor(prevPos.mul(INK_DIMS).sub(0.5));
        const lo = vec4(1e4).toVar(), hi = vec4(-1e4).toVar();
        for (const o of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]) {
          const s = dyeRead.sample(base.add(vec3(...o)).add(0.5).div(INK_DIMS)).level(lod0).toVar();
          lo.assign(min(lo, s));
          hi.assign(max(hi, s));
        }
        dye.assign(min(max(forward.add(now.sub(back).mul(0.5)), lo), hi).mul(uKeep));
      });

      // Emitters add ink; fine noise makes the drop uneven, so fingers grow.
      const p = worldOf(uvw);
      Loop(uEmitCount, ({ i }: { i: Node<'int'> }) => {
        const e2 = emitBuf.element(i.mul(3).add(2));
        const amount = emitWeight(p, i).toVar();
        If(amount.mul(e2.w).greaterThan(0), () => {
          const lumpy = mx_noise_float(p.mul(90).add(e2.xyz.mul(7))).mul(0.45).add(0.8);
          dye.addAssign(e2.mul(amount).mul(lumpy));
        });
      });
      textureStore(dyeWrite as unknown as Three.StorageTexture, coord, max(dye, vec4(0))).toWriteOnly();
    })().compute(INK_CELLS);

    const stepPasses = [curlPass, advectVelocityPass, divergencePass];
    for (let i = 0; i < PRESSURE_ITERATIONS; i++) stepPasses.push(i % 2 === 0 ? jacobiPassAB : jacobiPassBA);
    stepPasses.push(projectPass, dyeForwardPass, dyeCorrectPass);

    return {
      grid,
      W,
      get dye() { return dyeRead.value; },
      get vel() { return velTexA; },
      async compile() {
        await (renderer as unknown as { compileComputeAsync(nodes: ComputeNode[]): Promise<void> }).compileComputeAsync([curlNoisePass, clearPass, clearInkPass, ...new Set(stepPasses)]);
        renderer.compute(curlNoisePass);
        renderer.compute([clearPass, clearInkPass]);
      },
      step() {
        renderer.compute(stepPasses);
        const swap = dyeRead.value;
        dyeRead.value = dyeWrite.value;
        dyeWrite.value = swap;
      },
      clear() { renderer.compute([clearPass, clearInkPass]); },
      // A new grid takes the old ink and flow, resampled, so nothing is wiped.
      resampleFrom(old: Sim) {
        const oldDye = texture3D(old.dye) as Texture3D, oldVel = texture3D(old.vel) as Texture3D;
        renderer.compute([
          (Fn as unknown as ComputeFn)(() => {
            const coord = voxel(instanceIndex);
            textureStore(velTexA, coord, oldVel.sample(uvwOf(coord)).level(lod0)).toWriteOnly();
          })().compute(CELLS),
          (Fn as unknown as ComputeFn)(() => {
            const coord = inkVoxel(instanceIndex);
            textureStore(dyeRead.value as unknown as Three.StorageTexture, coord, oldDye.sample(inkUvwOf(coord)).level(lod0)).toWriteOnly();
          })().compute(INK_CELLS),
        ]);
      },
      dispose() { textures.forEach(t => t.dispose()); },
    };
  }

  // Queues one emitter for a coming step.
  function emit({ pos, radius, vel = [0, 0, 0], grip = 0, ink = INKS.indigo, mass = 0 }: { pos: Vec3; radius: number; vel?: Vec3; grip?: number; ink?: Vec3; mass?: number }) {
    pending.push([pos, radius, vel, grip, ink, mass]);
  }
  function loadEmitters() {
    if (!pending.length) { uEmitCount.value = 0; return; }
    const a = emitAttr.array;
    const batch = pending.splice(0, EMIT_MAX);
    batch.forEach(([pos, radius, vel, grip, ink, mass], i) => {
      a.set([...pos, radius, ...vel, grip, ink[0] * mass, ink[1] * mass, ink[2] * mass, mass], i * 12);
    });
    emitAttr.needsUpdate = true;
    uEmitCount.value = batch.length;
  }

  /* ---------- drop ---------- */
  // A drop is a short downward jet of ink just under the surface.
  // The jet rolls into a vortex ring by itself.
  // Sizes are in world units, so they hold on every grid.
  const DROP_RADIUS = 0.042, DROP_SPEED = 0.5, WALL = 0.025;
  function drop(x: number, z: number, ink: Vec3 = INKS.indigo) {
    // Reduced motion lets the ring form more slowly.
    const speed = DROP_SPEED * (reduced() ? 0.6 : 1);
    // A small random tilt makes the ring wobble before it breaks.
    const tilt = (Math.random() - 0.5) * 0.12, yaw = Math.random() * Math.PI * 2;
    const vel: Vec3 = [Math.sin(tilt) * Math.cos(yaw) * speed, -speed, Math.sin(tilt) * Math.sin(yaw) * speed];
    emit({ pos: [x, H / 2 - DROP_RADIUS - WALL, z], radius: DROP_RADIUS, vel, grip: 1, ink, mass: 1 });
  }
  // The pipette lays a thin thread of ink with the pointer's motion.
  function pipette(p: Vec3, v: Vec3, ink: Vec3, share = 1) {
    emit({ pos: p, radius: 0.02, vel: v, grip: 0.25, ink, mass: 0.12 * Math.max(share, 0.4) });
  }
  // A stir pushes the water along the drag; it adds no ink.
  function stir(p: Vec3, v: Vec3) {
    emit({ pos: p, radius: 0.05, vel: v, grip: reduced() ? 0.18 : 0.35 });
  }
  /* ---------- end K3 ---------- */

  let grade = GRADES[quality];
  W = tankWidth();
  let sim = createK3(grade, W);

  /* ---------- raymarch ---------- */
  const vec = (L: number, C: number, h: number) => new THREE.Vector3(...(linFit(L, C, h) as Vec3));
  const scene = new THREE.Scene();
  // Outside the tank the stage is near black.
  scene.background = new THREE.Color().setRGB(...(linFit(0.07, 0.008, 255) as Vec3), THREE.LinearSRGBColorSpace);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 20);

  // The render reads the sim's current dye through this node.
  const renderDye = texture3D(sim.dye) as Texture3D;
  // Mass turns dye into optical depth per world unit.
  const uMass = uniform(55);
  // Scatter adds a grey share to extinction, so the plume shades itself.
  const SCATTER = 1.3, BACKLIT_DEPTH = 7;
  // Tint sets how strongly absorption colours the scattered light.
  const uTint = uniform(3.8);
  // The light comes from the left, 70 degrees from the vertical.
  const lightDir = new THREE.Vector3(-Math.sin(1.22), Math.cos(1.22), 0.12).normalize();
  const uLightDir = uniform(lightDir);
  // The beam's axis in the picture: the way the light travels, left to right and down.
  const BEAM = new THREE.Vector2(-lightDir.x, -lightDir.y).normalize();
  const uLight = uniform(vec(0.97, 0.012, 270).multiplyScalar(8.4));
  const uHaze = uniform(vec(0.51, 0.065, 266).multiplyScalar(0.16));
  // The water matches the stage, so the tank has no visible box.
  const uWater = uniform(vec(0.07, 0.008, 255));
  // The lightbox is warm at the top and cool at the foot.
  const uBoxTop = uniform(vec(0.96, 0.02, 85));
  const uBoxFoot = uniform(vec(0.94, 0.02, 235));

  const extinction = (dye: Node<'vec4'>) => dye.rgb.add(dye.a.mul(SCATTER));
  // The ink's scattered colour follows its absorption per unit mass.
  const albedoOf = (dye: Node<'vec4'>) => {
    const sig = dye.rgb.div(max(dye.a, 1e-4));
    return exp(sig.sub(min(sig.x, min(sig.y, sig.z))).mul(uTint).negate()).mul(0.9);
  };

  // Henyey-Greenstein phase; g leans the scatter forward.
  const phase = Fn(([cosT, g]: [Node<'float'>, Node<'float'>]) => {
    const g2 = g.mul(g);
    return g2.oneMinus().div(pow(g2.add(1).sub(g.mul(cosT).mul(2)), 1.5).mul(4 * Math.PI));
  });

  // Dark field: light from the side scatters off the ink against black water.
  // Backlit: the lightbox shines through the ink, which absorbs its colours.
  // The march takes the tank's current width when it is built.
  function raymarch(mode: string, steps: number) {
    const SHADOW_STEPS = steps >= 80 ? 8 : steps >= 56 ? 5 : 3;
    const BMIN = vec3(-W / 2, -H / 2, -D / 2), BMAX = vec3(W / 2, H / 2, D / 2), WORLD = vec3(W, H, D);
    // Shadow rays leave the tank through the walls the light faces.
    const LIGHT_EXIT = vec3(...(['x', 'y', 'z'] as const).map(k => (lightDir[k] > 0 ? 0.5 : -0.5) * { x: W, y: H, z: D }[k]));
    const dyeAt = (p: Node<'vec3'>) => renderDye.sample(p.sub(BMIN).div(WORLD)).level(lod0);
    // The side light is a broad sheet, brightest in the middle plane.
    const sheet = (p: Node<'vec3'>) => {
      const zf = p.z.div(D * 0.42);
      return exp(zf.mul(zf).negate()).mul(0.75).add(0.25).mul(p.x.div(W).mul(-0.5).add(0.85));
    };
    // The lightbox behind the tank: brightest in the middle, 0.8 at the edges.
    const lightbox = (p: Node<'vec3'>) => {
      const u = p.x.div(W), v = p.y.div(H);
      const cu = u.add(0.14), cv = v.sub(0.12);
      const core = exp(cu.mul(cu).mul(5).add(cv.mul(cv).mul(3)).negate());
      return mix(uBoxFoot, uBoxTop, smoothstep(-0.5, 0.5, v)).mul(mix(0.58, 1, core));
    };
    return Fn(() => {
      const ro = cameraPosition;
      const rd = positionWorld.sub(ro).normalize();
      const t0 = BMIN.sub(ro).div(rd), t1 = BMAX.sub(ro).div(rd);
      const tmin = min(t0, t1), tmax = max(t0, t1);
      const tNear = max(max(tmin.x, tmin.y), max(tmin.z, 0));
      const tFar = min(min(tmax.x, tmax.y), tmax.z);
      const ds = tFar.sub(tNear).div(steps).toVar();
      // A jittered start hides the step bands.
      const jitter = interleavedGradientNoise(screenCoordinate).toVar();
      const t = tNear.add(ds.mul(jitter)).toVar();
      const T = vec3(1).toVar();
      const L = vec3(0).toVar();
      const ph = phase(uLightDir.dot(rd), float(0.35));
      Loop(steps, () => {
        const p = ro.add(rd.mul(t)).toVar();
        const raw = dyeAt(p).toVar();
        // Clear water costs one texture read; the rest runs only in ink.
        If(raw.a.mul(uMass).greaterThan(0.01), () => {
          // Fine noise breaks up the grid cells in thin ink.
          const grain = mx_noise_float(p.mul(80)).mul(0.23).add(0.88);
          const dye = raw.mul(grain).toVar();
          const m = dye.a.mul(uMass);
          if (mode === 'dark') {
            const lit = sheet(p);
            If(m.greaterThan(0.01), () => {
              // The shadow march finds how much light reaches this sample.
              const exitT = LIGHT_EXIT.sub(p).div(uLightDir);
              const sds = min(min(exitT.x, exitT.y), exitT.z).div(SHADOW_STEPS).toVar();
              const od = vec3(0).toVar();
              // r187 types have no name in Loop's object; TSL names the counter j at run time.
              (Loop as unknown as (o: object, f: (a: { j: Node<'int'> }) => void) => void)({ start: int(0), end: int(SHADOW_STEPS), type: 'int', name: 'j' }, ({ j }) => {
                // The shadow ray shares the jitter, so its steps do not band.
                od.addAssign(extinction(dyeAt(p.add(uLightDir.mul(sds.mul(float(j).add(jitter)))))));
              });
              const Tl = exp(od.mul(uMass).mul(sds).negate());
              // Each step scatters what it takes out, so dense cores cannot blow out.
              // A little scattered fill keeps the folds visible on the far side.
              L.addAssign(T.mul(albedoOf(dye)).mul(Tl.mul(0.91).add(0.09)).mul(uLight).mul(lit).mul(ph).mul(exp(m.mul(ds).negate()).oneMinus()).mul(14));
            });
            T.mulAssign(exp(extinction(dye).mul(uMass).mul(ds).negate()));
          } else {
            // Through light, ink mostly absorbs; a little scatter softens thick ink.
            // Thin ink must still read against the bright box, so the depth is raised.
            If(m.greaterThan(0.01), () => {
              L.addAssign(T.mul(albedoOf(dye)).mul(uBoxTop).mul(exp(m.mul(ds).mul(BACKLIT_DEPTH).negate()).oneMinus()).mul(0.12));
            });
            T.mulAssign(exp(dye.rgb.add(dye.a.mul(0.2)).mul(uMass).mul(ds).mul(BACKLIT_DEPTH).negate()));
          }
        });
        t.addAssign(ds);
        // An opaque ray stops; later steps add nothing visible.
        If(max(T.x, max(T.y, T.z)).lessThan(0.004), () => { Break(); });
      });
      if (mode === 'dark') {
        // Faint haze shows the light sheet; it is summed once, so it has no step bands.
        // A soft pool lights the tank; a faint beam slants in from the upper left, the light's side.
        // Both fall to near nothing at the walls, so the water has no edge.
        const mid = ro.add(rd.mul(tNear.add(tFar).mul(0.5)));
        const fx = mid.x.div(W / 2), fy = mid.y.sub(0.08).div(H / 2);
        const pool = exp(fx.mul(fx).mul(2.2).add(fy.mul(fy).mul(1.8)).negate());
        const qx = mid.x.add(W * 0.24), qy = mid.y.sub(0.16);
        const along = qx.mul(BEAM.x).add(qy.mul(BEAM.y)).div(W * 0.55);
        const across = qx.mul(BEAM.y).sub(qy.mul(BEAM.x)).div(0.24);
        const beam = exp(along.mul(along).add(across.mul(across)).negate());
        const fade = pool.mul(0.55).add(beam.mul(1.1))
          .mul(smoothstep(0, 1, mid.x.abs().negate().add(W / 2).div(0.3)))
          .mul(smoothstep(0, 1, mid.y.abs().negate().add(H / 2).div(0.2)));
        L.addAssign(uHaze.mul(sheet(mid)).mul(tFar.sub(tNear)).mul(fade).mul(T.add(1).mul(0.5)));
        // A dither of one 8-bit step hides banding in the dark haze.
        return vec4(L.add(T.mul(uWater)).add(jitter.sub(0.5).mul(1.5 / 255)), 1);
      }
      // The lightbox is a soft oval of light that falls off into the dark stage, so no frame shows.
      // Its hot spot sits up and to the left, the side the light comes from.
      const back = ro.add(rd.mul(tFar));
      const bx = back.x.add(W * 0.1).div(W / 2), by = back.y.sub(0.1).div(H / 2);
      const glow = exp(bx.mul(bx).mul(2.6).add(by.mul(by).mul(2.4)).negate())
        .mul(smoothstep(0, 1, back.x.abs().negate().add(W / 2).div(0.18)))
        .mul(smoothstep(0, 1, back.y.abs().negate().add(H / 2).div(0.3)));
      return vec4(L.add(T.mul(mix(uWater, lightbox(back), glow))).add(jitter.sub(0.5).mul(1.5 / 255)), 1);
    })();
  }

  const volMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
  const tank = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), volMat);
  tank.scale.set(W, H, D);
  // A backdrop behind the tank takes the same tone mapping as the water.
  // So the water and the stage around it match, and the tank has no edge.
  const backMat = new THREE.MeshBasicNodeMaterial({ depthWrite: false });
  backMat.colorNode = vec4(uWater, 1);
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), backMat);
  backdrop.position.z = -D / 2 - 0.05;
  backdrop.renderOrder = -1;
  scene.add(backdrop, tank);

  // The light mode picks the march and the exposure.
  function setLight() {
    volMat.colorNode = raymarch(light, grade.march);
    volMat.needsUpdate = true;
    renderer.toneMappingExposure = light === 'dark' ? 1.6 : 1.15;
  }
  setLight();

  /* ---------- size ---------- */
  // The tank fits the free stage above the bar; the camera faces it.
  // A new stage shape rebuilds the tank at the new width, after a short pause.
  let reshapeTimer = 0;
  function resize() {
    const want = tankWidth();
    clearTimeout(reshapeTimer);
    if (Math.abs(want - W) / W > 0.06) reshapeTimer = setTimeout(() => rebuild(want), 250);
    const w = panel.clientWidth || 1, h = panel.clientHeight || 1;
    const cap = grade.dpr;
    // Each extra pixel traces the whole tank. Keep the fine dye grid on Retina.
    renderer.setPixelRatio(cap ? Math.min(devicePixelRatio || 1, cap)
      : Math.min(1.5, pixelRatio(w, h, { quality: quality as 'standard' | 'high' })));
    renderer.setSize(w, h, false);
    const [top, bot] = bands();
    const freeW = w - SIDE_PX * 2, freeH = h - top - bot;
    const s = Math.min(freeH / H, freeW / W);
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const dist = h / s / (2 * tan);
    const lift = (bot - top) / 2 / s;
    camera.aspect = w / h;
    camera.position.set(0, -lift, dist + D / 2);
    camera.lookAt(0, -lift, 0);
    camera.updateProjectionMatrix();
    if (!running) draw();
  }
  function draw() {
    renderDye.value = sim.dye;
    renderer.render(scene, camera);
  }

  /* ---------- quality and shape ---------- */
  // A new grid or width builds the next sim off the frame path, then swaps it in.
  let buildToken: object | null = null;
  async function rebuild(w: number) {
    const token = (buildToken = {});
    if (gridFor(grade, w).join() !== sim.grid.join() || w !== sim.W) {
      const next = createK3(grade, w);
      await next.compile();
      if (buildToken !== token) return next.dispose();
      next.resampleFrom(sim);
      const old = sim;
      sim = next;
      W = w;
      renderDye.value = sim.dye;
      await queueDone();
      old.dispose();
    }
    if (buildToken === token) buildToken = null;
    tank.scale.set(W, H, D);
    setLight();
    resize();
  }
  function setGrade(q: Quality) {
    quality = q;
    grade = GRADES[q];
    return rebuild(W);
  }
  // A slow GPU steps quality down one grade, never back up; the chip follows.
  // High always steps down once, to Standard; a picked Low or Medium stays.
  let slowFor = 0, frameEma = 1 / 60, runSince = 0;
  function watchdog(raw: number) {
    const runFor = performance.now() - runSince;
    if ((!qualityAuto && quality !== 'high') || runFor < 4000 || raw > 0.25 || quality === 'low' || buildToken) return;
    frameEma += (raw - frameEma) * 0.05;
    slowFor = frameEma > 1 / 38 ? slowFor + raw : 0;
    if (slowFor > 2) {
      slowFor = 0;
      frameEma = 1 / 60;
      const next = LADDER[LADDER.indexOf(quality) + 1];
      ui.setting('quality').set(next);
      setGrade(next);
    }
  }

  /* ---------- loop ---------- */
  const SIM_STEP = 1 / 60;
  // Clear fades the dye over 1.5 s, then empties the tank.
  const CLEAR_TIME = 1.5, CLEAR_FADE = 0.4;
  let clearLeft = 0;
  function simulate() {
    gesture();
    loadEmitters();
    uKeep.value = clearLeft > 0 ? Math.exp(-SIM_STEP / CLEAR_FADE) : 1;
    uWash.value = clearLeft > 0 ? 0.5 * (clearLeft / CLEAR_TIME) : 0;
    uDrift.value = water === 'drift' && !reduced() ? 0.012 : 0;
    uDt.value = SIM_STEP;
    uTime.value += SIM_STEP;
    sim.step();
    if (clearLeft > 0 && (clearLeft -= SIM_STEP) <= 0) {
      sim.clear();
      if (!press && !pending.length) asleep = true;
    }
  }

  // Full rate while input is fresh, 30 Hz after 12 s, asleep after 60 s.
  const SLOW_AFTER = 12000, SLEEP_AFTER = 60000;
  let running = false, visible = true, asleep = false, lastInput = performance.now();
  let lastTime = 0, simAcc = 0;
  function frame() {
    const now = performance.now();
    const idle = now - lastInput;
    if (idle > SLOW_AFTER && !press && now - lastTime < 32) return;
    const raw = (now - lastTime) / 1000, delta = Math.min(raw, 1 / 20);
    lastTime = now;
    if (idle <= SLOW_AFTER) watchdog(raw);
    // Two steps at most per frame; a slow GPU slows the ink, never spirals.
    simAcc = Math.min(simAcc + delta, SIM_STEP * 2);
    try {
      let stepped = false;
      while (simAcc >= SIM_STEP && !asleep) {
        simulate();
        simAcc -= SIM_STEP;
        stepped = true;
      }
      // A fast display draws only when the ink moved.
      if (stepped) draw();
    } finally {
      if (asleep || (idle > SLEEP_AFTER && !press)) { asleep = true; sync(); }
    }
  }
  function sync() {
    const run = visible && !asleep;
    if (run === running) return;
    running = run;
    lastTime = runSince = performance.now();
    renderer.setAnimationLoop(run ? frame : null);
  }
  function wake() {
    lastInput = performance.now();
    asleep = false;
    sync();
  }

  /* ---------- input ---------- */
  // The next drop takes the picked ink, or the next in turn for Mixed.
  const nextInk = () => INKS[inkPick === 'mixed' ? MIX[mixAt++ % MIX.length] : inkPick];
  // The pointer's point on the tank's middle plane, kept inside the walls.
  const ray = new THREE.Vector3();
  function tankPoint(clientX: number, clientY: number): Vec3 {
    const r = canvas.getBoundingClientRect();
    ray.set(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2, 0.5).unproject(camera).sub(camera.position);
    const k = -camera.position.z / ray.z;
    const lx = W / 2 - DROP_RADIUS - WALL, ly = H / 2 - WALL * 2;
    return [
      Math.min(lx, Math.max(-lx, camera.position.x + ray.x * k)),
      Math.min(ly, Math.max(-ly, camera.position.y + ray.y * k)),
      0,
    ];
  }
  // Each drop enters at a random depth.
  function dropAt(x: number) {
    wake();
    drop(x, (Math.random() - 0.5) * D * 0.5, nextInk());
    dripSound((x / (W / 2)) * 0.7);
  }

  // A press turns into a drag after 8 px, or a hold after 260 ms.
  // A release that is neither is a tap.
  const HOLD_MS = 260, DRAG_PX = 8, MAX_SPEED = 1.5;
  let press: Press | null = null;
  function endPress() {
    if (press) clearTimeout(press.timer);
    if (press && press.mode !== 'press') gestureSoundOff();
    press = null;
  }
  panel.addEventListener('pointerdown', e => {
    wake();
    if (e.button || press) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, mode: 'press', last: null } as Press;
    press.timer = setTimeout(() => {
      if (press?.mode !== 'press') return;
      press.mode = 'hold';
      press.ink = nextInk();
      wake();
    }, HOLD_MS);
    try { panel.setPointerCapture(e.pointerId); } catch { /* a lost pointer cannot be captured */ }
  });
  panel.addEventListener('pointermove', e => {
    if (!press || e.pointerId !== press.id) return;
    press.cx = e.clientX;
    press.cy = e.clientY;
    if (press.mode === 'press' && Math.hypot(e.clientX - press.x, e.clientY - press.y) >= DRAG_PX) {
      clearTimeout(press.timer);
      press.mode = 'drag';
    }
    wake();
  });
  panel.addEventListener('pointerup', e => {
    if (!press || e.pointerId !== press.id) return;
    if (press.mode === 'press') dropAt(tankPoint(e.clientX, e.clientY)[0]);
    endPress();
  });
  panel.addEventListener('pointercancel', endPress);
  panel.addEventListener('lostpointercapture', endPress);

  // Each sim step turns a held or dragged pointer into emitters.
  function gesture() {
    if (!press || press.mode === 'press') return;
    const p = tankPoint(press.cx, press.cy);
    const from = press.last || p;
    press.last = p;
    let v = p.map((c, i) => (c - from[i]) / SIM_STEP) as Vec3;
    const speed = Math.hypot(...v);
    if (press.mode === 'hold') fizzSound();
    else swishSound(Math.min(speed, MAX_SPEED));
    if (speed > MAX_SPEED) v = v.map(c => (c * MAX_SPEED) / speed) as Vec3;
    // A fast move lays splats along its path, so the thread and the stir have no gaps.
    const n = Math.min(4, Math.max(1, Math.ceil(Math.hypot(p[0] - from[0], p[1] - from[1]) / 0.02)));
    for (let i = 1; i <= n; i++) {
      const at = from.map((c, k) => c + ((p[k] - c) * i) / n) as Vec3;
      if (press.mode === 'hold') pipette(at, v, press.ink, 1 / n);
      else stir(at, v);
    }
  }

  // Any key on the stage wakes the sim.
  panel.addEventListener('keydown', wake);

  /* ---------- controls ---------- */
  // Drop, on the chip or Space, lands at a random x.
  live.drop = () => dropAt((Math.random() - 0.5) * (W - 0.2));
  live.weight = () => { uWeight.value = weight; wake(); };
  // Clear ends a held pipette, so the thread stops.
  live.clear = () => {
    endPress();
    pending.length = 0;
    clearLeft = CLEAR_TIME;
    washSound();
    wake();
  };
  live.light = () => { setLight(); wake(); };
  live.wake = wake;
  live.quality = v => {
    qualityAuto = false;
    save('quality', v === 'low' || v === 'medium' ? v : 'site');
    if (v === 'standard' || v === 'high') setSiteQuality(v);
    setGrade(v);
    wake();
  };
  ui.setting('quality').set(quality);
  // A site-wide change from another tab moves this toy too, unless it is on its own step.
  onQuality(q => {
    if (quality === 'low' || quality === 'medium' || q === quality) return;
    ui.setting('quality').set(q);
    setGrade(q);
  });

  /* ---------- warm-up ---------- */
  // Shaders compile off the critical path, so loading never freezes.
  await sim.compile();
  // Start three jets partway down the tank. Their different depths let the
  // rolled edges pass in front of each other before the colours mix.
  const spread = Math.min(0.17, W * 0.23);
  const SEED_STEPS = 32, SEED_BATCH = 8;
  for (let i = 0; i < SEED_STEPS; i++) {
    if (!i) {
      const speed = reduced() ? 0.42 : 0.68;
      emit({ pos: [-spread, 0.22, 0.035], radius: 0.069, vel: [0.12, -speed, -0.035], grip: 1, ink: INKS.indigo, mass: 1.1 });
      emit({ pos: [0, 0.33, -0.045], radius: 0.056, vel: [-0.04, -speed, 0.06], grip: 1, ink: INKS.carmine, mass: 0.95 });
      emit({ pos: [spread, 0.13, 0.01], radius: 0.062, vel: [-0.14, -speed, 0.02], grip: 1, ink: INKS.saffron, mass: 1 });
    }
    loadEmitters();
    sim.step();
    if (i % SEED_BATCH === SEED_BATCH - 1) await queueDone();
  }
  renderDye.value = sim.dye;
  await renderer.compileAsync(scene, camera);

  panel.prepend(canvas);
  const fit = new ResizeObserver(resize);
  fit.observe(panel);
  // A bar that arrives, wraps or moves refits the tank.
  ui.onCover(resize);
  resize();
  ui.action('drop').disabled = ui.action('clear').disabled = false;
  canvas.classList.add('on');
  lastInput = performance.now();
  stage('first-frame');
  // A hidden page stops the sim and every held sound.
  whenVisible(panel, v => {
    visible = v;
    if (!v) endPress();
    sync();
  });
  sync();
}
start().catch(err => { console.error(err); stage('first-frame'); });
