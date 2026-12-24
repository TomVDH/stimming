// Test hooks on window.__qa.
// No hook waits for requestAnimationFrame; a hidden pane never fires it.
import { tickWorld, hashWorld } from './sim/world.ts';
import { captureStill } from './view/capture.ts';
import { countStates } from './sim/agents/cows.ts';
import { fractions } from './sim/ground.ts';
import { gpuOf } from './view/internals.ts';
import type * as THREE from 'three/webgpu';
import type { App } from './app/state.ts';
import type { Point } from './sim/grid.ts';
import type { StillOpts } from './view/capture.ts';

declare global {
  interface Window {
    __qa: ReturnType<typeof installHooks>;
    __app: App;
  }
}

// The typings leave the inspector's frame out.
const frameOf = (r: THREE.WebGPURenderer) => (r.inspector as unknown as { nodeFrame: { update(): void } }).nodeFrame;

type Target = string | Point;
type Shot = Partial<Pick<StillOpts, 'withJpeg' | 'withBlob'>>;

export function installHooks(app: App) {
  // Only the animation loop advances the node frame by itself.
  // A pass node renders once per node frame, so stuck frames repeat.
  const frame = () => {
    frameOf(app.renderer).update();
    app.renderFrame();
  };

  const shoot = (cam: string, w: number, h: number, opts: Shot = {}) => {
    app.setCam(cam);
    return captureStill({
      canvas: app.renderer.domElement, setSize: app.setSize, getSize: app.getSize,
      render: frame, w, h, ...opts,
    });
  };

  const hooks = {
    info: () => ({
      seed: app.seed,
      tick: app.world?.tick ?? 0,
      speed: app.speed,
      tier: app.tier,
      backend: gpuOf(app.renderer).isWebGPUBackend ? 'webgpu' : 'webgl2',
      focus: app.focus,
      firstFrameMs: app.firstFrameMs,
      counts: { debrisAwake: app.world?.debris?.awake ?? 0, debrisAlive: app.world?.debris?.count ?? 0 },
      calls: { ...app.calls },
    }),

    // The tier values the page applies now, for before and after dumps.
    quality: () => {
      const small = { on: 0, of: 0 };
      let terrain: boolean | null = null;
      app.worldGroup?.traverse((o) => {
        if (o.userData.caster === 'small') { small.of++; if (o.castShadow) small.on++; }
        else if (o.userData.caster === 'terrain') terrain = o.castShadow;
      });
      const sh = app.sky.sun.shadow;
      return {
        tier: app.pipeline.tier, pipeline: app.pipeline.made,
        pixelRatio: app.renderer.getPixelRatio(), resScale: app.resScale, dpr: window.devicePixelRatio,
        shadow: { size: sh.mapSize.x, radius: sh.radius }, small, terrain,
        fxBudget: app.knobs.fxBudget.value, fxTier: app.knobs.fxTier.value,
      };
    },

    errors: () => [...app.errors],

    resize: (w: number, h: number) => app.setSize(w, h),

    render: () => {
      if (!(app.size.w > 0 && app.size.h > 0)) return { skipped: true };
      const info = app.renderer.info;
      const t = performance.now();
      frame();
      return { ms: performance.now() - t, calls: info.render.drawCalls, tris: info.render.triangles };
    },

    reset: (seed = app.seed) => {
      const t = performance.now();
      app.build(seed);
      return { tick: app.world.tick, hash: hashWorld(app.world).hash, ms: performance.now() - t };
    },

    step: (n = 1) => {
      const t = performance.now();
      for (let i = 0; i < n; i++) tickWorld(app.world);
      return { tick: app.world.tick, hash: hashWorld(app.world).hash, ms: performance.now() - t };
    },

    hash: () => ({ tick: app.world.tick, ...hashWorld(app.world) }),

    // Returns stats; withJpeg adds a data URL.
    still: async ({ cam = 'home', w = 960, h = 540, withJpeg = false } = {}) => {
      const shot = await shoot(cam, w, h, { withJpeg });
      return withJpeg ? { stats: shot.stats, jpeg: shot.jpeg } : { stats: shot.stats };
    },

    // W0 knows one disaster: the dev test blast.
    trigger: (id: string, { at = 'plateau' }: { at?: Target } = {}) => {
      const points: Record<string, Point | undefined> = app.world.layout.points;
      const p = typeof at === 'string' ? points[at] : at;
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) throw new Error(`bad target ${JSON.stringify(at)}`);
      return app.trigger(id, p);
    },

    // How many agents of a kind exist, and what they are doing.
    agents: (kind: string) => {
      if (kind !== 'cow') throw new Error(`unknown agent kind "${kind}"`);
      return countStates(app.world.cows);
    },

    // Shows or hides one view layer.
    layer: (name: string, on: unknown) => {
      const view = app.layers[name];
      if (!view) throw new Error(`unknown layer "${name}"`);
      view.group.visible = Boolean(on);
      return { [name]: view.group.visible };
    },

    ground: () => fractions(app.world.ground),

    // Reads settings as nested JSON, or applies a nested or dotted object.
    settings: (obj?: object) => { if (obj) app.settings.load(JSON.stringify(obj)); return JSON.parse(app.settings.toJSON()); },

    // Forces a HUD refresh; the hidden pane never runs the frame loop.
    hud: () => { app.ui?.update(true); return { speed: app.speed }; },

    post: (on: unknown) => { app.pipeline.setEnabled(Boolean(on)); return app.pipeline.enabled; },

    // Sets the hour if given, then returns the sun state.
    time: (hour?: number) => {
      if (hour !== undefined) {
        app.sky.setHour(hour);
        // A still taken next must not wait for the rate-limited refresh.
        app.sky.refreshEnv();
      }
      return { hour: app.sky.hour, elevDeg: +app.sky.elevDeg.toFixed(2), night: +app.sky.uNight.value.toFixed(3) };
    },

    simulateDeviceLoss: () => {
      app.renderer.onDeviceLost({ api: 'WebGPU', message: 'simulated by __qa', reason: 'simulated', originalEvent: null });
      return true;
    },
  };
  window.__qa = hooks;
  // The whole app, for the browser checks.
  window.__app = app;
  return hooks;
}
