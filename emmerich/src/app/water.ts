// Water mode: Classic, New Lite or New, switched on the same world.
import { WATER_MODES, BAKE_OF, liteFallback } from '../view/aqua/toylook.ts';
import { releaseAquaWaves, commitAquaWaves, rollbackAquaWaves } from '../view/aqua/toywater.ts';
import { gpuOf } from '../view/internals.ts';
import { disposeMeshes, disposeViews, makeViews, revealAll } from './views.ts';
import type { WaterMode } from '../view/aqua/toylook.ts';
import type { App } from './state.ts';

// True when every bake file is on the server.
// Each bake is a .json head and a .bin body.
async function bakesFound() {
  try {
    const files = Object.values(BAKE_OF).flatMap((n) => [`bakes/${n}.json`, `bakes/${n}.bin`]);
    const heads = await Promise.all(files.map((f) => fetch(f, { method: 'HEAD', cache: 'no-store' })));
    return heads.every((r) => r.ok);
  } catch { return false; }
}
// Returns the mode to build for a pick.
// New Lite without bakes runs as New and sets a note.
// WebGL 2 has no compute for the Aqua sea, so it draws Classic.
export async function waterFor(app: App, mode: WaterMode): Promise<WaterMode> {
  if (mode !== 'classic' && !gpuOf(app.renderer).isWebGPUBackend) {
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
export function waterControls(app: App): Pick<App, 'setWaterMode'> {
  let chain: Promise<unknown> = Promise.resolve();
  return {
    setWaterMode(mode) {
      if (!WATER_MODES.includes(mode)) throw new Error(`unknown water mode "${mode}"`);
      // Boot sets the mode before the first build.
      // A settings apply at boot changes nothing.
      if (!app.ui) return Promise.resolve(false);
      app.look.water = mode;
      // A failed switch rejects its own promise; the queue stays usable.
      const p = chain.then(() => switchWater(app, mode));
      // The mode built can differ from the pick, so the row reads it back.
      chain = p.catch(() => {}).then(() => app.ui?.sync());
      return p;
    },
  };
}

async function switchWater(app: App, mode: WaterMode): Promise<boolean> {
  // A later pick replaces this one.
  if (mode !== app.look.water) return false;
  const next = await waterFor(app, mode);
  app.look.water = next;
  if (next === app.waterActive) return false;
  while (app.busy) await new Promise((r) => setTimeout(r, 50));
  // A ?water= in the address follows the pick.
  const url = new URL(location.href);
  if (url.searchParams.has('water')) { url.searchParams.set('water', next); history.replaceState(null, '', url); }
  const t0 = performance.now(), prev = app.waterActive;
  app.loader.show();
  app.waterActive = next;
  try {
    await swapViews(app);
  } catch (e) {
    // The old views stay, so the old mode stays.
    app.waterActive = prev;
    if (prev) app.look.water = prev;
    app.loader.fail(e);
    throw e;
  }
  // Classic draws no Aqua waves, so their textures and buffers go.
  if (next === 'classic') await releaseAquaWaves();
  app.loader.finish();
  app.lastWaterSwitch = { mode: next, ms: Math.round(performance.now() - t0) };
  return true;
}

// Builds new views on the same world.
// The old views hide until the new ones compile.
// A failed build frees the new views and shows the old.
async function swapViews(app: App) {
  app.busy = true;
  const old = { views: app.views, group: app.worldGroup };
  const keep = { views: app.views, worldGroup: app.worldGroup, terrainView: app.terrainView, waterView: app.waterView, particles: app.particles, crop: app.crop };
  old.group.visible = false;
  let ok = false;
  try {
    app.views = [];
    await app.loader.step('Pouring the sea', 0.4, () => makeViews(app, { keepCam: true }));
    const restore = revealAll(app.worldGroup);
    try {
      await app.loader.step('Mixing the paints', 0.85, async () => {
        await app.waterView.ready;
        await app.pipeline.warm();
        await app.particles.warm();
      });
    } finally {
      restore();
    }
    await app.loader.step('First light', 1, async () => {
      app.renderFrame();
      await gpuOf(app.renderer).device?.queue.onSubmittedWorkDone();
    });
    ok = true;
  } finally {
    if (ok) {
      disposeViews(app, old.views, old.group);
      commitAquaWaves();
    } else {
      // A build that threw early has views only as meshes in its group.
      if (app.worldGroup !== keep.worldGroup) {
        if (app.views.length) disposeViews(app, app.views, app.worldGroup);
        else disposeMeshes(app, app.worldGroup, old.group);
      }
      Object.assign(app, keep);
      old.group.visible = true;
      // The old views draw with the old waves, so those come back.
      rollbackAquaWaves(keep.waterView?.waves ?? null);
    }
    app.busy = false;
  }
}
