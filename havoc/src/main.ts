// Boot: renderer, state, controls, first world, loop, hooks.
// Patches three before any material builds.
import './view/threepatch.ts';
import * as THREE from 'three/webgpu';
import { forceGL } from '../../shared/backend.js';
import { createRenderer, showBanner } from './view/renderer.ts';
import { installHooks } from './qa.ts';
import { createState } from './app/state.ts';
import { lookControls } from './app/look.ts';
import { waterControls, waterFor } from './app/water.ts';
import { qualityControls } from './app/quality.ts';
import { buildControls } from './app/build.ts';
import { frameControls } from './app/frame.ts';
import { createHud } from './ui/hud.ts';
import { createLoader } from './ui/toyloader.ts';
import { createRowStore } from './ui/rowstore.ts';
import { createSettings, resolveTier } from './ui/settings.ts';
import { createRig } from './view/rig.ts';
import { createPipeline, NO_AO_LAYER } from './view/pipeline.ts';
import { createSky } from './view/sky.ts';
import { createBlastLight } from './view/blast.ts';
import { createMeteorLight } from './view/meteor.ts';
import { shippedLook } from './view/fxstyles/index.ts';
import { setLook } from './view/fxlook.ts';
import { AQUA_DEFAULTS, resolveWaterMode } from './view/aqua/toylook.ts';
import { knobs } from './view/knobs.ts';
import { createLoopGate } from './view/loopgate.ts';
import defaults from './config/defaults.json' with { type: 'json' };
import type { RowStore } from './ui/rowstore.ts';

const errors: string[] = [];
const consoleError = console.error.bind(console);
// Keep every error for the errors() hook.
console.error = (...args) => { errors.push(args.map(String).join(' ')); consoleError(...args); };
window.addEventListener('error', (e) => errors.push(`error: ${e.message}`));
window.addEventListener('unhandledrejection', (e) => errors.push(`rejection: ${e.reason}`));

const params = new URLSearchParams(location.search);
// A valid ?tier= pins the tier over the saved and default tiers.
const urlTier = resolveTier({ query: params.get('tier'), fallback: null });
const app = createState(params.get('seed') ?? 'havoc-1', urlTier ?? 'high', errors);

const bootStart = performance.now();
const loader = createLoader();
app.loader = loader;
let r: Awaited<ReturnType<typeof createRenderer>>;
try {
  r = await loader.step('Waking the graphics card', 0.15, () => createRenderer(document.getElementById('view') as HTMLCanvasElement, { tier: app.tier, debug: params.get('debug') !== '0', webgl: params.has('webgl') || forceGL(location.search, navigator.userAgent) }));
} catch (e) {
  loader.fail(e);
  throw e;
}
app.renderer = r.renderer;
app.timer = r.timer;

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
Object.defineProperty(app, 'focus', { get: () => app.rig.focusDistance() });
// Defaults come from src/config/defaults.json, then the viewer's saved changes.
// The page default water mode comes from <html data-water>.
// index.html has none, so it opens on Classic.
const pageWater = document.documentElement.dataset.water ?? 'classic';
// Private windows can refuse storage; then nothing persists.
let rowStore: RowStore | null = null;
try { rowStore = createRowStore(localStorage); } catch { /* storage may be blocked */ }
app.settings = createSettings(app, defaults, { page: pageWater, store: rowStore, pins: urlTier ? { 'quality.tier': urlTier } : {} });
// Settings set the frame cap and the blur pause at boot.
app.loopGate = createLoopGate();
// The tier is read first; building at another tier compiles everything twice.
app.tier = resolveTier({ saved: app.settings.peek('quality.tier') });
app.pipeline = createPipeline(app.renderer, app.scene, app.camera, app.tier);
app.sky = createSky(app.scene, app.renderer, app.pipeline);
app.knobs = knobs;
// Shipped look rig values from src/config/fx.json; {} changes nothing.
for (const [k, v] of Object.entries(shippedLook(app.look.fxStyle ?? 'toy'))) setLook(k, v);

// The canvas fills the shell's stage, not the window.
const stage = document.getElementById('stage') as HTMLElement;
function fitStage() { app.setSize(stage.clientWidth, stage.clientHeight); }
const frame = frameControls(app, { resize: r.resize, bootStart });
const quality = qualityControls(app, fitStage);
frame.setGovernor(quality.govern);
Object.assign(app, lookControls(app), waterControls(app), quality.controls, buildControls(app), frame.controls);

fitStage();
// A frame later: a resize inside the observer would trip its own loop guard.
new ResizeObserver(() => requestAnimationFrame(() => {
  fitStage();
  // A new size clears the canvas, so the picture draws again at once.
  // A sleeping or paused loop would leave it blank.
  if (app.ui && !app.busy && app.size.w > 0 && app.size.h > 0) app.renderFrame();
})).observe(stage);
// The bar stands before the first build, so the load screen hands over to it.
const hud = createHud(app);

try {
  // The water cell decides the world grid, so it is read before the build.
  app.look.fluidCell = Number(app.settings.peek('water.resolution') ?? 4);
  // The first build needs the water mode and the Aqua rows.
  app.look.seaState = String(app.settings.peek('water.seaState') ?? 'regular');
  for (const id of Object.keys(AQUA_DEFAULTS)) app.aqua[id] = Number(app.settings.peek(`aqua.${id}`) ?? AQUA_DEFAULTS[id]);
  app.look.water = resolveWaterMode({ query: params.get('water'), saved: String(app.settings.peek('water.mode')), page: pageWater });
  app.look.water = app.waterActive = await waterFor(app, app.look.water);
  await app.buildPhased(app.seed);
  // Settings apply once every view and the HUD exist.
  app.settings.boot();
  app.ui = hud;
  hud.onWorld();
  loader.finish();
} catch (e) {
  loader.fail(e);
  throw e;
}

// The gate pauses a background loop and holds the frame cap.
app.loopGate.attach();
app.renderer.setAnimationLoop(frame.loop);

installHooks(app);
