// Builds and resets: the first world, a new one, and the calm one back again.
import { buildWorld, tickWorld } from '../sim/world.ts';
import { restoreWorld } from '../sim/snapshot.ts';
import { gpuOf } from '../view/internals.ts';
import { disposeViews, makeViews, makeWorld, revealAll } from './views.ts';
import type { App } from './state.ts';

// The world is a pure function of its seed, so a rebuild plus a replay
// to the first trigger restores it exactly.
// The old world stays alive, hidden, until the new world compiles.
// Its render objects hold the shared programs, so nothing compiles twice.
async function rebuildReset(app: App): Promise<boolean> {
  const target = app.world?.havocSince;
  if (target === null || target === undefined || app.busy) return false;
  app.busy = true;
  // Phase times in ms, for the perf gate and the hooks.
  const ms: Record<string, number> = {}, t0 = performance.now();
  let t = t0;
  const lap = (k: string) => { const now = performance.now(); ms[k] = Math.round(now - t); t = now; };
  const old = { views: app.views, group: app.worldGroup };
  old.group.visible = false;
  try {
    app.views = [];
    app.world = buildWorld(app.seed, { fluidCell: app.look.fluidCell });
    lap('world');
    makeViews(app, { keepCam: true });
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
    await gpuOf(app.renderer).device?.queue.onSubmittedWorkDone();
    lap('frame');
  } finally {
    disposeViews(app, old.views, old.group);
    lap('dispose');
    ms.total = Math.round(performance.now() - t0);
    app.lastReset = ms;
    app.busy = false;
  }
  return true;
}

// Runs one rebuild at a time, with the frame loop held.
// A half-built world must not draw: its hidden shapes show, and passes mix.
async function alone(app: App, work: () => Promise<void>) {
  while (app.busy) await new Promise((r) => setTimeout(r, 50));
  app.busy = true;
  app.loader.show();
  try {
    await work();
    app.loader.finish();
  } catch (e) {
    app.loader.fail(e);
  } finally {
    app.busy = false;
  }
}

type Controls = Pick<App, 'build' | 'buildPhased' | 'setFluidCell' | 'reset' | 'newWorld'>;

export function buildControls(app: App): Controls {
  const { loader } = app;
  return {
    // The quick path for reset and hooks: no loader, no yields.
    build(seed, opts) {
      makeWorld(app, seed);
      makeViews(app, opts);
    },
    // The boot and new-world path: phases yield, so the loader keeps painting.
    async buildPhased(seed, from = 0.15, viewOpts = {}) {
      await loader.step('Raising the land', from + (0.85 - from) * 0.4, () => makeWorld(app, seed));
      await loader.step('Planting the village', from + (0.85 - from) * 0.75, () => makeViews(app, viewOpts));
      const restore = revealAll(app.scene);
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
          await gpuOf(app.renderer).device?.queue.onSubmittedWorkDone();
        });
      } finally {
        restore();
      }
    },
    // Water cell size rebuilds the same village with a finer or coarser sea.
    async setFluidCell(cell) {
      if (cell === app.look.fluidCell) return;
      app.look.fluidCell = cell;
      if (!app.ui) return;
      await alone(app, () => app.buildPhased(app.seed, 0, { keepCam: true }));
    },
    // Reset restores the calm world kept at the first trigger, in place.
    // Views keep their objects and only resync, so nothing rebuilds or compiles.
    // A view without reset() would keep stale effects, so Reset then rebuilds instead.
    reset() {
      const calm = app.world?.calm;
      if (!calm || app.world.havocSince === null || app.busy) return false;
      if (!app.views.every((v) => typeof v.reset === 'function')) return rebuildReset(app);
      const t0 = performance.now();
      restoreWorld(app.world, calm);
      for (const v of app.views) v.reset?.();
      app.sky.dirtyShadow();
      app.lastReset = { total: Math.round(performance.now() - t0), inPlace: true };
      return true;
    },
    async newWorld(seed = `mooton-${Math.floor(Math.random() * 36 ** 5).toString(36)}`) {
      const url = new URL(location.href);
      url.searchParams.set('seed', seed);
      history.replaceState(null, '', url);
      await alone(app, () => app.buildPhased(seed, 0));
      return seed;
    },
  };
}
