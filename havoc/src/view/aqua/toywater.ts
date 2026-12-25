// The toy's water with the Aqua sea on top: the toy keeps its solver, foam, cut faces and stream.
// Only the surface changes: Aqua waves, light, glint and foam.
// Mode 'new' builds the waves on the GPU.
// Mode 'lite' plays the bakes.
// ?sea=calm|regular|choppy|stormy|soup picks the opening sea state; opts.seaState is next.
import * as THREE from 'three/webgpu';
import { vec2, vec3, float, smoothstep, attribute } from 'three/tsl';
import { createWaterView, sectionStrip, EDGES, bodyLight, waterTune } from '../water.ts';
import { seabedColour } from '../terrain.ts';
import { toNodes, createSeaMaterial, createWallMaterial, seaDefaults, blankTexture, waterFx } from './sea.ts';
import { createWaveSource } from './waves.ts';
import { morphOf, morphWeight, retarget, settle, nextPick, isStale, blendShape, blendAt, leading, remorph } from './seamorph.ts';
import { tuneShape, applyLook, spectrumTweak, SPECTRUM } from './toylook.ts';
import { GPU_LAYOUT } from './spectrum.ts';
import { SWELL_DEPTH } from './waveshare.ts';
import { HALF } from '../../sim/grid.ts';
import { DRY } from '../../sim/water.ts';
import { uSunDir, uDaylight } from '../sky.ts';
import { sea } from '../seapalette.ts';
import { uSimTime } from '../simtime.ts';
import { qualityFor } from '../../engine/quality.ts';
import type { AquaLook } from './toylook.ts';
import type { Tile, WaveSource } from './waves.ts';
import type { Blend, Morph } from './seamorph.ts';
import type { SeaUniforms } from './sea.ts';
import { disposeMaterial, isMesh } from '../internals.ts';
import { rgb } from '../tsl.ts';
import type { World } from '../../sim/world.ts';
import type { Edge } from '../slab.ts';
import type { WaterOpts, WaterView } from '../water.ts';
import type { V2 } from '../tsl.ts';

// Sea states: a spectrum preset and the wave shape over it.
// soft 50 stands for no softening, so a morph eases it smoothly.
// Foam is the bench value times 0.79, the toy's own Regular scale.
// A sea state's wave shape; amp holds the three tiles, long to short.
export interface WaveShape {
  amp: [number, number, number];
  lambda: number;
  soft: number;
  sets: number;
  elev: number;
  relief: number;
  sharp: number;
  foam: number;
}
interface SeaState extends WaveShape { spectrum: string }
export const SEA_STATES: Record<string, SeaState> = {
  calm: { spectrum: 'calm', amp: [1, 1, 1], lambda: 1, soft: 50, sets: 0.4, elev: 1, relief: 0.6, sharp: 0, foam: 0.5 },
  regular: { spectrum: 'groups', amp: [1.3, 0.7, 1], lambda: 1.3, soft: 6, sets: 0.5, elev: 1.6, relief: 0.73, sharp: 0.4, foam: 1.6 },
  choppy: { spectrum: 'choppy', amp: [1, 1, 1], lambda: 1.3, soft: 4, sets: 0.3, elev: 1, relief: 0.6, sharp: 0.8, foam: 1.2 },
  stormy: { spectrum: 'rough', amp: [1, 1, 1], lambda: 1.5, soft: 50, sets: 0.3, elev: 1.2, relief: 1, sharp: 1.2, foam: 1 },
  soup: { spectrum: 'soup', amp: [1, 1, 1], lambda: 1.5, soft: 50, sets: 0.2, elev: 1.3, relief: 1.2, sharp: 1.5, foam: 1.6 },
};
// Light loss in thin water, as a share of the Aqua sea's own.
const SHALLOW_CLEAR = 0.5;

// The opening sea state: the URL's ?sea=, then the setting, else Regular.
function openingState(fallback: string | undefined): string {
  const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('sea');
  return q && SEA_STATES[q] ? q : fallback && SEA_STATES[fallback] ? fallback : 'regular';
}
// The bakes sit next to the page and stay out of git: they weigh 768 MB.
const BAKE_URL = 'bakes/';
// A spectrum slider waits this long at rest before the sea retunes.
const TWEAK_REST_MS = 250;

// One wave source serves every water view on a renderer and mode.
// A world rebuild then reuses its tiles and compute pipelines.
// Another mode frees it first.
interface SharedWaves {
  renderer: THREE.WebGPURenderer;
  kind: 'new' | 'lite';
  eye: THREE.Camera | null;
  look: () => AquaLook;
  waves: WaveSource;
  ready: Promise<Tile[]>;
  M: Morph;
  fromShape: WaveShape;
  lastT: number | null;
  ms: number | null;
  tiles: Tile[] | null;
  // Bakes: the target tiles, a load in flight, a waiting pick.
  tilesB: Tile[] | null;
  loading: string | null;
  pending: string | null;
  // GPU: the spectrum rows on screen, and the retune time.
  tw: (number | undefined)[] | null;
  due: number;
  tuning: boolean;
}
let shared: SharedWaves | null = null;
// The source a mode switch replaced; it lives until the switch commits.
let retired: SharedWaves | null = null;
export function sharedWaves(renderer: THREE.WebGPURenderer, kind: 'new' | 'lite', seaState?: string): SharedWaves {
  if (shared?.renderer === renderer && shared.kind === kind) return shared;
  // Old views may come back after a failed switch, so the old source waits.
  if (shared) { retired?.waves.dispose(); retired = shared; }
  const from = openingState(seaState);
  // The harbour boats ride heightAt, so the GPU heights come back to the CPU.
  // The readback runs only while a caller asks heightAt; no boats, no readback.
  // Boats in shallow water barely move, so 10 readbacks a second suffice.
  // held matches the surface, whose push stops at the slab walls.
  const waves = createWaveSource({ renderer, mode: kind === 'lite' ? 'bake' : 'gpu', layout: GPU_LAYOUT, url: BAKE_URL, readback: 'auto', readHz: 10, held: true,
    timeOf: () => uSimTime.value, eyeOf: () => S.eye?.position, tweak: () => spectrumTweak(S.look()) });
  const t0 = performance.now();
  const ready = waves.load(SEA_STATES[from].spectrum).then((tiles) => {
    if (kind !== 'lite') waves.setSeas(SEA_STATES[from].spectrum);
    S.ms = Math.round(performance.now() - t0);
    S.tiles = tiles;
    return tiles;
  });
  const S: SharedWaves = { renderer, kind, eye: null, look: () => ({}), waves, ready, M: morphOf(from), fromShape: SEA_STATES[from], lastT: null, ms: null, tiles: null,
    tilesB: null, loading: null, pending: null, tw: null, due: 0, tuning: false };
  // A failed load leaves the cache, so the next build tries again.
  S.ready.catch(() => {
    if (shared !== S) return;
    shared = null;
    waves.dispose();
  });
  shared = S;
  return S;
}
// The cached source, for tests.
export const sharedNow = () => shared;

// Frees every wave source: bake textures and live tiles.
// A switch to Classic calls it after the swap succeeds.
export function releaseAquaWaves() {
  const list = [shared, retired].filter((S) => S !== null);
  shared = retired = null;
  return Promise.all(list.map((S) => S.waves.dispose()));
}

// A switch succeeded: the replaced source goes.
export function commitAquaWaves(): Promise<void> {
  const old = retired;
  retired = null;
  return old ? old.waves.dispose() : Promise.resolve();
}

// A switch failed: the new source goes and the replaced one returns.
// keep is the wave source of the views that come back, if any.
// With nothing retired, a source those views do not use goes too.
export function rollbackAquaWaves(keep: WaveSource | null = null): Promise<void> {
  const fresh = retired ? shared : shared && shared.waves !== keep ? shared : null;
  shared = retired ?? (fresh ? null : shared);
  retired = null;
  return fresh ? fresh.waves.dispose() : Promise.resolve();
}

// A blend of sea states as spectrum weights, for the wave source.
const spectra = (blend: Blend): Blend => Object.fromEntries(Object.entries(blend).map(([n, w]) => [SEA_STATES[n].spectrum, w]));

const lerp = (x: number, y: number, w: number) => x + (y - x) * w;
// Sets the wave shape uniforms between two tuned shapes.
// w is the morph weight.
function applyShape(U: SeaUniforms, A: WaveShape, B: WaveShape, w: number) {
  U.uAmp.value.set(lerp(A.amp[0], B.amp[0], w), lerp(A.amp[1], B.amp[1], w), lerp(A.amp[2], B.amp[2], w));
  U.uLambda.value = lerp(A.lambda, B.lambda, w);
  U.uSoft.value = lerp(A.soft, B.soft, w);
  U.uSets.value = lerp(A.sets, B.sets, w);
  U.uElev.value = lerp(A.elev, B.elev, w);
  U.uRelief.value = lerp(A.relief, B.relief, w);
  U.uSharp.value = lerp(A.sharp, B.sharp, w);
  U.uFoam.value = lerp(A.foam, B.foam, w);
}

// The crest shaping height of one tile set, at the drawn amplitudes.
const refOf = (U: SeaUniforms, cs: Tile[]) => (cs[0].hmax ?? 0) * U.uAmp.value.x + (cs[1].hmax ?? 0) * U.uAmp.value.y * 0.5;
// A bake loop's phase at wave time t, in 0 to 1.
const phaseOf = (c: Tile, t: number) => (((t / c.T) % 1) + 1) % 1;
// The spectrum rows in a fixed order, for an allocation-free compare.
const TWEAK_IDS = Object.keys(SPECTRUM);

// The Aqua sea's inputs; the toy's own sun, palette and clock drive the rest.
// Only the values that differ from seaDefaults() are set here.
function seaUniforms(): ReturnType<typeof seaDefaults> {
  const v = <T>(value: T) => ({ value });
  const blank = blankTexture();
  return Object.assign(seaDefaults(), {
    uGlow: v(2), uDistFade: v(0),
    // The sky mirror uses the sky's own colours, not a cube render.
    uSkyMode: v(0),
    uRipple: v(blank), uRipWin: v(new THREE.Vector4(0, 0, 1, 0)),
    uHalf: v(HALF), uIsland: v(0), uDepth: v(90), uClarity: v(1.78),
    uShadowTex: v(blank), uDither: v(0), uGlint: v(2.5), uFishTex: v(blank),
  });
}

// One cut face with a vertex under each surface edge vertex.
// The end vertices reach out to the corners, so two faces meet.
export function wallStrip(world: World, edge: Edge, n: number) {
  const g = sectionStrip(world, edge, -HALF, HALF, (2 * HALF) / (n - 1));
  const pos = g.attributes.position, last = pos.count - 2;
  for (const [i, s] of [[0, -HALF - 0.05], [last, HALF + 0.05]]) {
    const [x, z] = edge.at(s);
    for (const j of [i, i + 1]) { pos.setX(j, x); pos.setZ(j, z); }
  }
  return g;
}

// opts.waterMode is 'new' or 'lite'; opts.look() returns the Aqua rows.
export function createAquaWater(scene: THREE.Object3D, world: World, opts: WaterOpts): WaterView {
  // The Aqua sea hides the old foam and flow.
  // So neither builds.
  const view = createWaterView(scene, world, { ...opts, waterMode: 'classic', foam: false, flow: false });
  const meshes = view.group.children.filter(isMesh), surface = meshes[0];
  const kind = opts.waterMode === 'lite' ? 'lite' : 'new', bakes = kind === 'lite';
  const S = sharedWaves(opts.renderer, kind, opts.seaState), waves = S.waves;
  const look = opts.look ?? ((): AquaLook => ({}));
  // Bumps on every row change, so tuned shapes rebuild only then.
  const lookVersion = opts.lookVersion ?? (() => 0);
  S.look = look;
  // Tuned shapes per morph end.
  // They rebuild when an end or the rows change.
  let tuned: { A0: WaveShape; B0: WaveShape; v: number; A: WaveShape; B: WaveShape } | null = null;
  function tunedFor(A0: WaveShape, B0: WaveShape) {
    const v = lookVersion();
    if (tuned && A0 === tuned.A0 && B0 === tuned.B0 && v === tuned.v) return tuned;
    const L = look();
    const A = tuneShape(A0, L, SEA_STATES.regular);
    const B = B0 === A0 ? A : tuneShape(B0, L, SEA_STATES.regular);
    tuned = { A0, B0, v, A, B };
    return tuned;
  }
  // heightAt fades c1 by the distance to this camera, as the vertex does.
  S.eye = opts.camera ?? null;
  const U = toNodes(seaUniforms());
  const sky = opts.sky?.colors;
  // The toy drives light, colour and time; palette colours are lit, the sea wants body colours.
  Object.assign(U, {
    uTime: uSimTime, uSun: uSunDir, uSunCol: uDaylight,
    uSkyTop: sky?.top ?? rgb(uDaylight).mul(vec3(0.32, 0.45, 0.7)), uSkyHor: sky?.horizon ?? rgb(uDaylight).mul(vec3(0.62, 0.68, 0.74)),
    uDeep: sea.deep.mul(0.22), uShallow: sea.shallow.mul(0.3), uScatter: sea.glow, uBed: sea.bed, uAbsorb: sea.absorb, uGlowAmt: sea.glowAmt,
    uNight: float(1).sub(smoothstep(-0.1, 0.25, uSunDir.y)),
  });
  const t0 = tunedFor(S.fromShape, S.fromShape);
  applyShape(U, t0.A, t0.B, 0);
  applyLook(U, waterFx, look());
  // The solver texture: R is the surface height, G the depth.
  const tex = view.texNode;
  const at = (p: V2) => tex.sample(vec2(p.x.add(HALF).div(2 * HALF), p.y.add(HALF).div(2 * HALF))).level(float(0));
  const plain = surface.material;
  const { hue } = bodyLight();
  const base = (p: V2) => at(p).x;
  // Swell grows from the shallows to open water and never runs onto land.
  const waveK = (p: V2) => smoothstep(SWELL_DEPTH[0], SWELL_DEPTH[1], at(p).y);
  // The toy sea is open water: the slice trace and box fog never build.
  // The push holds still at the slab edge, where the cut walls stand.
  const seaMat = createSeaMaterial(U, {
    slice: false,
    boxFog: false,
    held: true,
    base,
    waveK,
    // The waterline fades in over the first half metre of depth.
    opacity: (p) => smoothstep(DRY, 0.5, at(p).y),
    // Sand shows through thin water, as on the toy water.
    // The bed estimate is the terrain's own sand, lit as the toy water lights it.
    shallow: { depth: (p) => at(p).y, bed: (p) => seabedColour(at(p).x.sub(at(p).y)).mul(hue).mul(waterTune.bed), clear: SHALLOW_CLEAR },
  });
  seaMat.depthWrite = true;
  surface.material = seaMat;
  for (const m of [plain].flat()) m.dispose();
  // The cut faces take the Aqua wall; its top row is the surface's edge row.
  const walls = meshes.filter((m) => m.geometry.attributes.aBed);
  const wallMat = createWallMaterial(U, { base, waveK, bed: (p) => at(p).x.sub(at(p).y), bottom: attribute('aBed', 'float') });
  if (walls[0]) disposeMaterial(walls[0]);
  walls.forEach((m, k) => {
    m.geometry.dispose();
    m.geometry = wallStrip(world, EDGES[k], view.n);
    m.material = wallMat;
  });
  // The live tiles bind before the warm-up, so the compile sees real textures.
  // A texture swap after the compile draws a broken sea.
  const bind = (tiles: Tile[]) => { waves.uniforms = U; waves.use(tiles, S.tilesB); };
  if (S.tiles) bind(S.tiles);
  view.ready = S.tiles ? Promise.resolve() : S.ready.then(bind).catch((e) => console.error('The live sea failed; the surface stays flat.', e));

  // Picks a sea state; the waves morph to it over MORPH_S seconds.
  // Mid-morph, the new morph starts from the blend on screen.
  // Bakes crossfade two seas.
  // A pick mid-morph waits for the morph to end.
  view.setSeaState = async (name) => {
    if (!SEA_STATES[name]) throw new Error(`unknown sea state "${name}"`);
    if (bakes) return bakeSea(name);
    S.M = nextPick(S.M);
    const ticket = S.M.pick;
    await waves.load(SEA_STATES[name].spectrum);
    if (isStale(S.M, ticket)) return;
    S.M = retarget(S.M, name, performance.now());
    S.fromShape = blendShape(SEA_STATES, S.M.from);
    // The start spectra mix the blend, so the GPU sea keeps every wave.
    waves.setSeas(spectra(S.M.from), S.M.to && SEA_STATES[S.M.to].spectrum);
  };
  async function bakeSea(name: string) {
    if (S.M.to || S.loading) { S.pending = name; return; }
    S.pending = null;
    const now = Object.keys(S.M.from)[0];
    if (name === now) return;
    S.loading = name;
    try {
      const B = await waves.load(SEA_STATES[name].spectrum);
      // A mode switch may have freed this source meanwhile.
      if (shared !== S) return;
      S.tilesB = B;
      if (S.tiles) waves.use(S.tiles, B);
      S.M = { ...nextPick(S.M), from: { [now]: 1 }, to: name, at: performance.now() };
    } finally {
      S.loading = null;
    }
  }
  // The pending pick, else the target, else the sea on screen.
  Object.defineProperty(view, 'seaState', { get: () => S.pending ?? S.loading ?? S.M.to ?? Object.keys(S.M.from)[0] });
  // Applies the non-shape Aqua rows; shape and spectrum rows apply each frame.
  view.setLook = (L) => applyLook(U, waterFx, L);
  Object.defineProperty(view, 'waves', { get: () => waves });
  // The sea uniforms; the impacts bind their ripple field here before the compile.
  view.seaUniforms = U;

  // A spectrum slider change morphs over TWEAK_S once the slider rests.
  // The start keeps the old waves; the target takes the new ones.
  async function retune() {
    S.tuning = true;
    try {
      const now = performance.now(), from = blendAt(S.M, now), to = S.M.to ?? leading(S.M, now);
      S.M = nextPick(S.M);
      const ticket = S.M.pick;
      await waves.retweak(spectra(from), SEA_STATES[to].spectrum);
      if (isStale(S.M, ticket) || shared !== S) return;
      S.M = remorph({ ...S.M, from, to: null }, to, performance.now());
      S.fromShape = blendShape(SEA_STATES, from);
    } finally {
      S.tuning = false;
    }
  }
  // The spectrum rows on screen, compared by value each frame.
  S.tw ??= TWEAK_IDS.map((id) => look()[id]);
  function watchTweak(now: number) {
    const L = look();
    if (!S.tw) return;
    let same = true;
    for (let i = 0; i < TWEAK_IDS.length; i++) if (L[TWEAK_IDS[i]] !== S.tw[i]) same = false;
    if (same) { S.due = 0; return; }
    if (!S.due) S.due = now + TWEAK_REST_MS;
    if (now >= S.due && !S.tuning && waves.live) {
      for (let i = 0; i < TWEAK_IDS.length; i++) S.tw[i] = L[TWEAK_IDS[i]];
      S.due = 0;
      retune();
    }
  }

  const sync = view.sync;
  view.sync = () => {
    sync();
    const now = performance.now(), done = settle(S.M, now);
    if (done !== S.M) {
      S.M = done;
      const name = Object.keys(S.M.from)[0];
      S.fromShape = SEA_STATES[name];
      if (!bakes) waves.setSeas(spectra(S.M.from));
      else {
        // The target bake takes over; the old one frees.
        S.tiles = S.tilesB ?? S.tiles;
        S.tilesB = null;
        if (S.tiles) waves.use(S.tiles);
        waves.drop(new Set([SEA_STATES[name].spectrum]));
        if (S.pending) bakeSea(S.pending);
      }
    }
    if (!bakes) watchTweak(now);
    const w = morphWeight(S.M, now);
    waves.morph = w;
    const T = tunedFor(S.fromShape, S.M.to ? SEA_STATES[S.M.to] : S.fromShape);
    applyShape(U, T.A, T.B, w);
    const q = qualityFor('toy', opts.tierOf?.() ?? opts.tier ?? 'high');
    U.uStepsWall.value = q.stepsWall;
    U.uShaftQ.value = q.shafts;
    // A paused clock keeps the last tiles; the compute runs once per wave time.
    const t = uSimTime.value;
    if (waves.live && (t !== S.lastT || S.M.to)) {
      S.lastT = t;
      waves.update(t);
    }
    // The crest shaping scales by the drawn wave height.
    const A = waves.tiles;
    if (!bakes) { U.uRef.value = Math.max(0.2, refOf(U, A)); return; }
    // Bakes: each loop plays at its own phase.
    // Two seas crossfade at equal power.
    const B = waves.tilesB ?? A, mixing = !!waves.tilesB;
    U.uPhase.value.set(phaseOf(A[0], t), phaseOf(A[1], t), phaseOf(A[2], t));
    U.uPhaseB.value.set(phaseOf(B[0], t), phaseOf(B[1], t), phaseOf(B[2], t));
    U.uW.value.set(mixing ? Math.cos((w * Math.PI) / 2) : 1, mixing ? Math.sin((w * Math.PI) / 2) : 0);
    U.uRef.value = Math.max(0.2, mixing ? refOf(U, A) * (1 - w) + refOf(U, B) * w : refOf(U, A));
  };
  return view;
}
