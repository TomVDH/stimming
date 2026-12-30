// Boot: renderer, world, views, loop, hooks.
// Patches three before any material builds.
import './view/threepatch.js';
import * as THREE from 'three/webgpu';
import { forceGL } from '../../shared/backend.js';
import { createRenderer, showBanner } from './view/renderer.js';
import { installHooks } from './hooks.js';
import { buildWorld, tickWorld } from './sim/world.js';
import { restoreWorld } from './sim/snapshot.js';
import { advance, setScale, alpha, TICK } from './sim/clock.js';
import { dropObject } from './sim/objects.js';
import { createHud, TOY } from './ui/hud.js';
import { createTerrainView } from './view/terrain.js';
import { createSlabView } from './view/slab.js';
import { createRig } from './view/rig.js';
import { createPipeline, NO_AO_LAYER } from './view/pipeline.js';
import { qualityFor, tierIndex } from './engine/quality.js';
import { createSky } from './view/sky.js';
import { createWaterView } from './view/water.js';
import { sea, setSea } from './view/seapalette.js';
import { uSimTime } from './view/simtime.js';
import { createRoadView } from './view/roads.js';
import { createStructureView } from './view/structures.js';
import { createPropsView } from './view/props.js';
import { createVegetationView } from './view/vegetation.js';
import { createCropsView } from './view/crops.js';
import { createGroundView } from './view/groundtex.js';
import { createBlastLight } from './view/blast.js';
import { makeFxViews } from './view/fxviews.js';
import { getStyle, shippedLook } from './view/fxstyles/index.js';
import { setLook } from './view/fxlook.js';
import { createNightLightView } from './view/nightlight.js';
import { createYardView } from './view/yards.js';
import { createLoader } from './ui/toyloader.js';
import { createCropView } from './view/crop.js';
import { createDebrisView } from './view/debris.js';
import { createLifeView } from './view/life.js';
import { createProjectileView } from './view/projectiles.js';
import { createAircraftView } from './view/aircraft.js';
import { createToyImpacts } from './view/aqua/toyimpacts.js';
import { BAKE_URL, releaseAquaWaves, commitAquaWaves, rollbackAquaWaves } from './view/aqua/toywater.js';
import { warnOnce, freeBuffer } from './view/internals.js';
import { WATER_MODES, AQUA_DEFAULTS, BAKE_OF, resolveWaterMode, liteFallback } from './view/aqua/toylook.js';
import { createMeteorLight } from './view/meteor.js';
import { knobs } from './view/knobs.js';
import { toyUniforms, SHADE_TINTS } from './view/materials.js';
import { uEdge } from './view/edge.js';
import { createSettings, resolveTier } from './ui/settings.js';
import { createRowStore } from './ui/rowstore.js';
import { createLoopGate, frameDelta } from './view/loopgate.js';
import defaults from './config/defaults.json' with { type: 'json' };

const errors = [];
const consoleError = console.error.bind(console);
// Keep every error for the errors() hook.
console.error = (...args) => { errors.push(args.map(String).join(' ')); consoleError(...args); };
window.addEventListener('error', (e) => errors.push(`error: ${e.message}`));
window.addEventListener('unhandledrejection', (e) => errors.push(`rejection: ${e.reason}`));

const params = new URLSearchParams(location.search);
const app = {
  seed: params.get('seed') ?? 'havoc-1',
  tier: params.get('tier') ?? 'high',
  speed: 1,
  simMs: 0,
  // Look knobs the lab drawer turns.
  look: { band: 0.15, mode: 'tiltshift', crop: 'on', cropSize: 320, fluidCell: 4, sea: 'channel', waterLook: 'glass', resolution: 'auto', shadowDepth: 0, shadowColour: 'neutral', edge: 'slab', edgeWidth: 90, fxStyle: 'toy', water: 'classic', seaState: 'regular' },
  // The water mode the views are built with; look.water is the pick.
  waterActive: null,
  // The note under the Water row after a fallback.
  waterNote: '',
  // The Aqua rows by schema id; they outlive every water view.
  aqua: { ...AQUA_DEFAULTS },
  // Counts Aqua row changes.
  // A change makes the water tune its shapes again.
  aquaVersion: 0,
  firstFrameMs: null,
  counts: {},
  calls: {},
  errors,
  world: null, views: [], ui: null, audio: null,
  size: { w: 0, h: 0 },
};

const bootStart = performance.now();
const loader = createLoader();
app.loader = loader;
let r;
try {
  r = await loader.step('Waking the graphics card', 0.15, () => createRenderer(document.getElementById('view'), { tier: app.tier, debug: params.get('debug') !== '0', webgl: params.has('webgl') || forceGL(location.search, navigator.userAgent) }));
} catch (e) {
  loader.fail(e);
  throw e;
}
Object.assign(app, { renderer: r.renderer, timer: r.timer });

r.onDeviceLost((info) => {
  errors.push(`device lost: ${info.reason ?? 'unknown'}: ${info.message}`);
  showBanner('The GPU reset. Reload to continue.', 'Reload', () => location.reload());
});

app.scene = new THREE.Scene();
// World content sits in a clipping group, so the iso crop can cut it.
app.root = new THREE.ClippingGroup();
app.scene.add(app.root);
// FX lights exist from load at zero and outlive every rebuild.
// Hiding a world group then never changes the light set.
app.lights = { blast: createBlastLight(), meteor: createMeteorLight() };
app.root.add(app.lights.blast, app.lights.meteor);
app.camera = new THREE.PerspectiveCamera(28, 16 / 9, 10, 9000);
app.camera.layers.enable(NO_AO_LAYER);

app.rig = createRig(app.camera, app.renderer.domElement, () => app.world);
// Defaults come from config/defaults.json, then the viewer's saved changes.
// The page default water mode comes from <html data-water>.
// index.html has none, so it opens on Classic.
const pageWater = document.documentElement.dataset.water ?? 'classic';
// A valid ?tier= pins the tier over the saved and default tiers.
const urlTier = resolveTier({ query: params.get('tier'), fallback: null });
// Private windows can refuse storage; then nothing persists.
let rowStore = null;
try { rowStore = createRowStore(localStorage, { toy: TOY, table: `${TOY}.settings` }); } catch { /* storage may be blocked */ }
app.settings = createSettings(app, defaults, { storageKey: `${TOY}.settings`, page: pageWater, store: rowStore, pins: urlTier ? { 'quality.tier': urlTier } : {} });
// Settings set the frame cap and the blur pause at boot.
app.loopGate = createLoopGate();
// The tier is read first; building at another tier compiles everything twice.
app.tier = resolveTier({ saved: app.settings.peek('quality.tier') });
app.pipeline = createPipeline(app.renderer, app.scene, app.camera, app.tier);
app.sky = createSky(app.scene, app.renderer, app.pipeline);
app.setCam = (name) => app.rig.jump(app.rig.named(name));
app.knobs = knobs;
// Shipped look rig values from config/fx.json; {} changes nothing.
for (const [k, v] of Object.entries(shippedLook(app.look.fxStyle ?? 'toy'))) setLook(k, v);
Object.defineProperty(app, 'focus', { get: () => app.rig.focusDistance() });

// Frees the meshes of a part-built group, sparing anything the keep group shares.
// Sprites share one three geometry, so they are skipped.
function disposeMeshes(group, keepGroup) {
  const used = new Set();
  keepGroup.traverse((o) => { used.add(o.geometry); for (const m of [o.material].flat()) used.add(m); });
  group.traverse((o) => {
    if (o.isSprite) return;
    if (o.geometry && !used.has(o.geometry)) o.geometry.dispose();
    for (const m of [o.material].flat()) if (m && !used.has(m)) m.dispose();
  });
  disposeViews([], group);
}

function disposeViews(views, group) {
  // three r186: node-built instance buffers outlive the geometry dispose.
  // They go first; the geometry dispose forgets them.
  // Only instanced meshes own theirs; other node buffers may be shared.
  const objs = new Set(), R = app.renderer;
  group?.traverse((o) => { if (o.isInstancedMesh) objs.add(o); });
  if (objs.size && !R._objects?._renderObjects) warnOnce('three internals moved: renderer._objects is gone; instance buffers wait for GC.');
  for (const ro of [...(R._objects?._renderObjects ?? [])]) {
    if (!objs.has(ro.object)) continue;
    const own = new Set(Object.values(ro.geometry.attributes));
    for (const b of ro.attributes ?? []) if (!own.has(b) && b !== ro.geometry.index) freeBuffer(R, b);
  }
  for (const v of views) v.dispose();
  // Three frees a render object only on a dispose event.
  // Plain meshes never send one, so each object sends it here.
  group?.traverse((o) => o.dispatchEvent({ type: 'dispose' }));
  group?.removeFromParent();
}

function makeWorld(seed) {
  disposeViews(app.views, app.worldGroup);
  app.views = [];
  app.seed = seed;
  app.world = buildWorld(seed, { fluidCell: app.look.fluidCell });
}

function makeViews({ keepCam = false } = {}) {
  // Each world draws into its own group under the clipping root.
  const scene = new THREE.Group();
  scene.name = 'world';
  app.root.add(scene);
  app.worldGroup = scene;
  const ground = createGroundView(app.world);
  const night = createNightLightView(app.world, { sky: app.sky });
  const opts = { renderer: app.renderer, camera: app.camera, tier: app.tier, tierOf: () => app.pipeline.tier, sky: app.sky, ground, night,
    waterMode: app.waterActive, look: () => app.aqua, lookVersion: () => app.aquaVersion, seaState: app.look.seaState };
  const waterView = createWaterView(scene, app.world, opts);
  const terrainView = createTerrainView(scene, app.world, opts);
  app.terrainView = terrainView;
  app.waterView = waterView;
  setScale(app.world.clock, app.speed);
  const structures = createStructureView(scene, app.world, { ...opts, water: waterView });
  const props = createPropsView(scene, app.world, opts);
  const yards = createYardView(scene, app.world, opts);
  const trees = createVegetationView(scene, app.world, opts);
  const crops = createCropsView(scene, app.world, { ...opts, terrainView, getFocus: () => app.rig.target() });
  const { particles, blast, meteor } = makeFxViews(scene, { world: app.world, renderer: app.renderer, terrainView, water: waterView, ground, pipeline: app.pipeline, camera: app.camera, shake: (a) => { if (!app.still()) app.rig.shake(a); }, sky: app.sky, lights: app.lights, now: () => app.renderTime ?? app.world.time, style: getStyle(app.look.fxStyle ?? 'toy') });
  const life = createLifeView(scene, app.world);
  app.particles = particles;
  // The meteor view clears itself once no meteor is live, so Reset needs nothing from it.
  meteor.reset ??= () => {};
  app.views = [ground, night, createSlabView(scene, app.world, opts), terrainView, waterView, createRoadView(scene, app.world, opts), structures, props, yards, trees, crops, blast, particles, createDebrisView(scene, app.world), life, meteor,
    createProjectileView(scene, app.world, { camera: app.camera, particles, now: () => app.renderTime ?? app.world.time }),
    createAircraftView(scene, app.world, { camera: app.camera, now: () => app.renderTime ?? app.world.time })];
  // The Aqua sea rings and foams where hits land in water.
  // It binds its ripple field now, before the compile.
  if (waterView.seaUniforms) app.views.push(createToyImpacts(scene, app.world, { renderer: app.renderer, camera: app.camera, water: waterView, particles, now: () => app.renderTime ?? app.world.time }));
  app.calls.structures = structures.drawCalls();
  app.calls.props = props.drawCalls();
  app.calls.yards = yards.drawCalls();
  app.calls.trees = trees.drawCalls();
  app.calls.life = life.drawCalls();
  // View layers the hooks can hide one at a time.
  app.layers = { life, crops, structures, water: waterView };
  // Crop walls stay outside the clipping group, so the planes never cut them.
  app.crop = createCropView(app.scene, app.world, { root: app.root, water: waterView });
  app.views.push(app.crop);
  if (!keepCam) app.setCam('home');
  applyCasters();
  // New walls follow the Edge setting.
  app.setEdge(app.look.edge);
  app.ui?.onWorld();
}

// Water cell size rebuilds the same village with a finer or coarser sea.
// Sea palette and water look switch live; no rebuild.
app.setSea = (name) => { app.look.sea = name; setSea(name); };
// Shade: the sky light left in shadows, as a level and a tint.
app.setShadowDepth = (v) => { app.look.shadowDepth = v; toyUniforms.shadeLift.value = 1 - 0.85 * v; };
app.setShadowColour = (name) => { app.look.shadowColour = name; toyUniforms.shade.value.set(SHADE_TINTS[name] ?? SHADE_TINTS.neutral); };
// Edge: Slab keeps the walls and cut faces; Fade dissolves the border and hides the walls.
app.setEdge = (v) => {
  app.look.edge = v;
  uEdge.on.value = v === 'fade' ? 1 : 0;
  // Walls are hidden, not removed; their shaders stay compiled.
  for (const view of app.views) if (view.walls) view.walls.visible = v !== 'fade';
  // Walls cast shadows, so the held map redraws.
  app.sky.dirtyShadow();
};
app.setEdgeWidth = (v) => { app.look.edgeWidth = v; uEdge.width.value = v; };
app.setWaterLook = (look) => { app.look.waterLook = look; sea.glass.value = look === 'glass' ? 1 : 0; };
// Sea state: calm to soup; only the Aqua water has one. It morphs live.
app.setSeaState = (name) => { app.look.seaState = name; return app.waterView.setSeaState?.(name); };
// One Aqua row; the live sea takes it at once.
app.setAqua = (id, v) => { app.aqua[id] = v; app.aquaVersion++; app.waterView?.setLook?.(app.aqua); };

// True when every bake file is on the server.
// Each bake is a .json head and a .bin body.
async function bakesFound() {
  try {
    const files = Object.values(BAKE_OF).flatMap((n) => [`${BAKE_URL}${n}.json`, `${BAKE_URL}${n}.bin`]);
    const heads = await Promise.all(files.map((f) => fetch(f, { method: 'HEAD', cache: 'no-store' })));
    return heads.every((r) => r.ok);
  } catch { return false; }
}
// Returns the mode to build for a pick.
// New Lite without bakes runs as New and sets a note.
// WebGL 2 has no compute for the Aqua sea, so it draws Classic.
async function waterFor(mode) {
  if (mode !== 'classic' && !app.renderer.backend.isWebGPUBackend) {
    app.waterNote = 'The new water needs WebGPU, so this browser shows Classic.';
    console.info(`[emmerich] ${app.waterNote}`);
    return 'classic';
  }
  const out = liteFallback(mode, mode !== 'lite' || await bakesFound());
  app.waterNote = out.note;
  if (out.note) console.info(`[emmerich] ${out.note}`);
  return out.mode;
}

// Water mode: Classic, New Lite or New.
// A switch rebuilds the views behind the loader.
// The world and its sim stay as they are.
// Picks queue; the last pick wins.
let waterChain = Promise.resolve();
app.setWaterMode = (mode) => {
  if (!WATER_MODES.includes(mode)) throw new Error(`unknown water mode "${mode}"`);
  // Boot sets the mode before the first build.
  // A settings apply at boot changes nothing.
  if (!app.ui) return Promise.resolve(false);
  app.look.water = mode;
  // A failed switch rejects its own promise; the queue stays usable.
  const p = waterChain.then(() => switchWater(mode));
  // The mode built can differ from the pick, so the row reads it back.
  waterChain = p.catch(() => {}).then(() => app.ui.sync());
  return p;
};
async function switchWater(mode) {
  // A later pick replaces this one.
  if (mode !== app.look.water) return false;
  const next = await waterFor(mode);
  app.look.water = next;
  if (next === app.waterActive) return false;
  while (app.busy) await new Promise((r) => setTimeout(r, 50));
  // A ?water= in the address follows the pick.
  const url = new URL(location.href);
  if (url.searchParams.has('water')) { url.searchParams.set('water', next); history.replaceState(null, '', url); }
  const t0 = performance.now(), prev = app.waterActive;
  loader.show();
  app.waterActive = next;
  try {
    await swapViews();
  } catch (e) {
    // The old views stay, so the old mode stays.
    app.waterActive = app.look.water = prev;
    loader.fail(e);
    throw e;
  }
  // Classic draws no Aqua waves, so their textures and buffers go.
  if (next === 'classic') await releaseAquaWaves();
  loader.finish();
  app.lastWaterSwitch = { mode: next, ms: Math.round(performance.now() - t0) };
  return true;
}

// Builds new views on the same world.
// The old views hide until the new ones compile.
// A failed build frees the new views and shows the old.
async function swapViews() {
  app.busy = true;
  const old = { views: app.views, group: app.worldGroup };
  const keep = { views: app.views, worldGroup: app.worldGroup, terrainView: app.terrainView, waterView: app.waterView, particles: app.particles, crop: app.crop };
  old.group.visible = false;
  let ok = false;
  try {
    app.views = [];
    await loader.step('Pouring the sea', 0.4, () => makeViews({ keepCam: true }));
    const restore = revealAll(app.worldGroup);
    try {
      await loader.step('Mixing the paints', 0.85, async () => {
        await app.waterView.ready;
        await app.pipeline.warm();
        await app.particles.warm();
      });
    } finally {
      restore();
    }
    await loader.step('First light', 1, async () => {
      app.renderFrame();
      await app.renderer.backend.device?.queue.onSubmittedWorkDone();
    });
    ok = true;
  } finally {
    if (ok) {
      disposeViews(old.views, old.group);
      commitAquaWaves();
    } else {
      // A build that threw early has views only as meshes in its group.
      if (app.worldGroup !== keep.worldGroup) {
        if (app.views.length) disposeViews(app.views, app.worldGroup);
        else disposeMeshes(app.worldGroup, old.group);
      }
      Object.assign(app, keep);
      old.group.visible = true;
      // The old views draw with the old waves, so those come back.
      rollbackAquaWaves(keep.waterView?.waves ?? null);
    }
    app.busy = false;
  }
}

app.setFluidCell = async (cell) => {
  if (cell === app.look.fluidCell) return;
  app.look.fluidCell = cell;
  if (!app.ui) return;
  loader.show();
  try {
    await app.buildPhased(app.seed, 0, { keepCam: true });
    loader.finish();
  } catch (e) {
    loader.fail(e);
  }
};

// Shadow casters per quality tier: small things, and the terrain itself.
function applyCasters() {
  const q = qualityFor('toy', app.pipeline.tier);
  app.worldGroup?.traverse((o) => {
    if (o.userData.caster === 'small') o.castShadow = Boolean(q.smallShadows);
    else if (o.userData.caster === 'terrain') o.castShadow = Boolean(q.terrainShadows);
  });
  app.sky.dirtyShadow();
}

// Quality tier: pipeline passes, shadow size and pixel ratio.
app.setTier = (tier) => {
  app.pipeline.setTier(tier);
  // Particle spawn share per quality tier.
  app.knobs.fxBudget.value = qualityFor('toy', tier).fxBudget;
  // FX styles read the tier as a number to cap costly loops.
  app.knobs.fxTier.value = tierIndex(tier);
  applyCasters();
  applyPixelRatio();
};

// Render scale steps for 'auto'; a fixed setting picks one directly.
const RES_STEPS = [1, 0.85, 0.72, 0.6];
app.resScale = 1;
function applyPixelRatio() {
  const tierScale = qualityFor('toy', app.pipeline.tier).scale;
  app.renderer.setPixelRatio(Math.min(window.devicePixelRatio * tierScale * app.resScale, 3));
  fitStage();
}
app.setResolution = (v) => {
  app.look.resolution = v;
  app.resScale = v === 'auto' ? 1 : Number(v);
  gov.ema = 16; gov.hold = 2000;
  applyPixelRatio();
};

// Auto resolution: slow frames step the scale down; frames at the display
// refresh step it back up. A failed step up waits 30 s before the next try.
const gov = { ema: 16, hold: 3000, refresh: 16.7, atRefresh: 0, noUpUntil: 0, lastUp: -1e9 };
function governResolution(ms, now) {
  if (ms > 60) return;
  gov.refresh = Math.min(gov.refresh * 1.002, ms);
  gov.ema += (ms - gov.ema) * 0.05;
  gov.atRefresh = ms < gov.refresh * 1.15 ? gov.atRefresh + ms : 0;
  gov.hold -= ms;
  if (gov.hold > 0) return;
  const i = RES_STEPS.indexOf(app.resScale);
  if (gov.ema > 20 && i < RES_STEPS.length - 1) {
    if (now - gov.lastUp < 6000) gov.noUpUntil = now + 30000;
    app.resScale = RES_STEPS[i + 1];
    gov.hold = 2500; gov.ema = 16;
    applyPixelRatio();
  } else if (i > 0 && gov.atRefresh > 4000 && now > gov.noUpUntil) {
    app.resScale = RES_STEPS[i - 1];
    gov.hold = 2500; gov.atRefresh = 0; gov.lastUp = now;
    applyPixelRatio();
  }
}

// Camera modes: default (no blur), tilt-shift, isometric with an optional square crop.
app.setCameraMode = (mode) => {
  app.look.mode = mode;
  app.rig.setMode(mode);
  app.pipeline.setDof(mode === 'tiltshift');
};

// The quick path for reset and hooks: no loader, no yields.
app.build = (seed, opts) => {
  makeWorld(seed);
  makeViews(opts);
};

// Shows hidden and empty objects for a moment, so their shaders compile during loading
// rather than on the first explosion. Returns the undo.
function revealAll(root = app.scene) {
  const undo = [];
  root.traverse((o) => {
    if (!o.visible) { o.visible = true; undo.push(() => { o.visible = false; }); }
    if ((o.isMesh || o.isSprite) && o.count === 0) { o.count = 1; undo.push(() => { o.count = 0; }); }
  });
  return () => { for (const f of undo) f(); };
}

// The boot and new-world path: phases yield, so the loader keeps painting.
app.buildPhased = async (seed, from = 0.15, viewOpts = {}) => {
  await loader.step('Raising the land', from + (0.85 - from) * 0.4, () => makeWorld(seed));
  await loader.step('Planting the village', from + (0.85 - from) * 0.75, () => makeViews(viewOpts));
  const restore = revealAll();
  try {
    // Async compile keeps the page alive while shaders build.
    await loader.step('Mixing the paints', 0.85, async () => {
      // The live sea binds its wave tiles first, so the compile sees them.
      let t = performance.now();
      const lap = () => { const d = Math.round(performance.now() - t); t = performance.now(); return d; };
      await app.waterView.ready;
      const water = lap(), passes = await app.pipeline.warm();
      lap();
      await app.particles.warm();
      app.warmMs = { water, passes, particles: lap() };
      console.info('Mixing the paints, ms:', JSON.stringify(app.warmMs));
    });
    // One real frame compiles the shadow and post-processing variants too.
    await loader.step('First light', 1, async () => {
      // Both post outputs compile now, so a camera mode switch never stalls.
      const tilt = app.look.mode === 'tiltshift';
      app.pipeline.setDof(!tilt);
      app.renderFrame();
      app.pipeline.setDof(tilt);
      app.renderFrame();
      await app.renderer.backend.device?.queue.onSubmittedWorkDone();
    });
  } finally {
    restore();
  }
};

app.setSpeed = (s) => {
  setScale(app.world.clock, s);
  app.speed = s;
};

// Drops one object from the table in src/sim/objects.js.
app.trigger = (id, at) => dropObject(app.world, id, at);

// Reset restores the calm world kept at the first trigger, in place.
// Views keep their objects and only resync, so nothing rebuilds or compiles.
// A view without reset() would keep stale effects, so Reset then rebuilds instead.
app.reset = () => {
  const calm = app.world?.calm;
  if (!calm || app.world.havocSince === null || app.busy) return false;
  if (!app.views.every((v) => typeof v.reset === 'function')) return rebuildReset();
  const t0 = performance.now();
  restoreWorld(app.world, calm);
  for (const v of app.views) v.reset();
  app.sky.dirtyShadow();
  app.lastReset = { total: Math.round(performance.now() - t0), inPlace: true };
  return true;
};

// The world is a pure function of its seed, so a rebuild plus a replay
// to the first trigger restores it exactly.
// The old world stays alive, hidden, until the new world compiles.
// Its render objects hold the shared programs, so nothing compiles twice.
async function rebuildReset() {
  const target = app.world?.havocSince;
  if (target === null || target === undefined || app.busy) return false;
  app.busy = true;
  // Phase times in ms, for the perf gate and the hooks.
  const ms = {}, t0 = performance.now();
  let t = t0;
  const lap = (k) => { const now = performance.now(); ms[k] = Math.round(now - t); t = now; };
  const old = { views: app.views, group: app.worldGroup };
  old.group.visible = false;
  try {
    app.views = [];
    app.world = buildWorld(app.seed, { fluidCell: app.look.fluidCell });
    lap('world');
    makeViews({ keepCam: true });
    lap('views');
    for (let i = 0; i < target; i++) tickWorld(app.world);
    lap('replay');
    const restore = revealAll(app.worldGroup);
    try {
      await app.waterView.ready;
      await app.pipeline.warm();
      lap('warm');
      await app.particles.warm();
      lap('particles');
    } finally {
      restore();
    }
    // Warm-up skips the shadow pass; one real frame builds it now.
    app.renderFrame();
    await app.renderer.backend.device?.queue.onSubmittedWorkDone();
    lap('frame');
  } finally {
    disposeViews(old.views, old.group);
    lap('dispose');
    ms.total = Math.round(performance.now() - t0);
    app.lastReset = ms;
    app.busy = false;
  }
  return true;
}

app.newWorld = async (seed = `mooton-${Math.floor(Math.random() * 36 ** 5).toString(36)}`) => {
  const url = new URL(location.href);
  url.searchParams.set('seed', seed);
  history.replaceState(null, '', url);
  loader.show();
  try {
    await app.buildPhased(seed, 0);
    loader.finish();
  } catch (e) {
    loader.fail(e);
  }
  return seed;
};

// The share of a blast flash that Calm and reduced motion keep.
const CALM_FLASH = 0.2;

app.renderFrame = () => {
  // The sky updates first, so light refreshes stay out of frame counters.
  app.sky.setLensShift(app.rig.lensShift(), app.rig.apparentDist());
  // Havoc and fast time redraw the shadow map every frame.
  app.sky.update(app.camera, app.world.havocSince !== null || app.speed > 1);
  app.renderer.info.reset();
  // Shaders run between ticks, so motion is smooth at any frame rate.
  app.renderTime = app.world.time + alpha(app.world.clock) * TICK;
  uSimTime.value = app.renderTime;
  for (const v of app.views) v.sync();
  // Less motion also means no hard flash.
  if (app.still()) {
    app.pipeline.u.flash.value *= CALM_FLASH;
    app.lights.blast.intensity *= CALM_FLASH;
  }
  const f = app.rig.focusDistance();
  app.pipeline.u.focus.value = f;
  // A band proportional to focus keeps the miniature look at every zoom.
  app.pipeline.u.band.value = app.look.band * f;
  // The iso crop follows the camera target.
  const [cx, cz] = app.rig.target();
  app.crop?.set(app.look.mode === 'iso' && app.look.crop === 'on' ? { x: cx, z: cz, size: app.look.cropSize } : null);
  app.pipeline.render();
};

app.setSize = (w, h) => {
  app.size = { w, h };
  if (!r.resize(w, h)) return false;
  app.camera.aspect = w / h;
  app.camera.updateProjectionMatrix();
  return true;
};
app.getSize = () => ({ ...app.size });

// The canvas fills the shell's stage, not the window.
const stage = document.getElementById('stage');
function fitStage() { app.setSize(stage.clientWidth, stage.clientHeight); }
fitStage();
// A frame later: a resize inside the observer would trip its own loop guard.
new ResizeObserver(() => requestAnimationFrame(fitStage)).observe(stage);
// The bar stands before the first build, so the load screen hands over to it.
const hud = createHud(app);
const loop = (t) => {
  const gate = app.loopGate.frame(t);
  if (!gate.run) return;
  app.timer.update(t);
  // A reset compiles the new world; the last frame stays on screen.
  if (app.busy) return;
  const dt = frameDelta(app.timer.getDelta(), gate.resumed);
  const ticks = advance(app.world.clock, dt);
  const t0 = performance.now();
  for (let i = 0; i < ticks; i++) tickWorld(app.world);
  if (ticks) app.simMs = (performance.now() - t0) / ticks;
  if (!(app.size.w > 0 && app.size.h > 0)) return;
  app.rig.update(dt);
  app.renderFrame();
  // A resumed frame has no length, so the governor skips it.
  if (app.look.resolution === 'auto' && app.ui && dt > 0) governResolution(dt * 1000, performance.now());
  if (app.firstFrameMs === null) app.firstFrameMs = performance.now() - bootStart;
  app.ui?.update();
};
// Sleep takes the loop away, so an idle page does no per-frame work.
app.sleep = (on) => {
  if (app.loopGate.asleep === on) return;
  app.loopGate.setAsleep(on);
  app.renderer.setAnimationLoop(on ? null : loop);
};

try {
  // The water cell decides the world grid, so it is read before the build.
  app.look.fluidCell = app.settings.peek('water.resolution') ?? 4;
  // The first build needs the water mode and the Aqua rows.
  app.look.seaState = app.settings.peek('water.seaState') ?? 'regular';
  for (const id of Object.keys(AQUA_DEFAULTS)) app.aqua[id] = app.settings.peek(`aqua.${id}`) ?? AQUA_DEFAULTS[id];
  app.look.water = resolveWaterMode({ query: params.get('water'), saved: app.settings.peek('water.mode'), page: pageWater });
  app.look.water = app.waterActive = await waterFor(app.look.water);
  await app.buildPhased(app.seed);
  // Settings apply once every view and the HUD exist.
  app.settings.boot();
  app.ui = hud;
  app.ui.onWorld();
  loader.finish();
} catch (e) {
  loader.fail(e);
  throw e;
}

// The gate pauses a background loop and holds the frame cap.
app.loopGate.attach();
app.renderer.setAnimationLoop(loop);

installHooks(app);
window.__app = app;
