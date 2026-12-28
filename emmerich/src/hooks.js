// Test hooks on window.__havoc.
// No hook waits for requestAnimationFrame; a hidden pane never fires it.
import * as THREE from 'three/webgpu';
import { tickWorld, hashWorld } from './sim/world.js';
import { captureStill } from './view/capture.js';
import { PALETTE } from './view/palette.js';
import { countStates } from './sim/agents/cows.js';
import { fractions } from './sim/ground.js';

function pct(values) {
  const s = [...values].sort((a, b) => a - b);
  const at = (q) => +(s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0).toFixed(3);
  return { p50: at(0.5), p95: at(0.95) };
}

// tools/dev_server.py writes the body into the task evidence folder.
async function saveEvidence(name, blob) {
  const base = String(name).replace(/\.jpg$/i, '');
  if (!/^[A-Za-z0-9._-]+$/.test(base)) throw new Error(`bad evidence name "${name}"`);
  const res = await fetch(`/__evidence/${base}.jpg`, { method: 'POST', body: blob });
  if (!res.ok) throw new Error(`evidence upload failed: HTTP ${res.status}`);
  return res.json();
}

function drawLabel(g, text, x, y, tileH) {
  const size = Math.round(tileH / 22), pad = Math.round(tileH / 60);
  g.font = `600 ${size}px system-ui, sans-serif`;
  g.textBaseline = 'top';
  g.globalAlpha = 0.75;
  g.fillStyle = PALETTE.cowPatch;
  g.fillRect(x + pad, y + pad, g.measureText(text).width + 2 * pad, size + 2 * pad);
  g.globalAlpha = 1;
  g.fillStyle = PALETTE.cowWhite;
  g.fillText(text, x + 2 * pad, y + 2 * pad);
}

export function installHooks(app) {
  // Only the animation loop advances the node frame by itself.
  // A pass node renders once per node frame, so stuck frames repeat.
  const frame = () => {
    app.renderer.inspector.nodeFrame.update();
    app.renderFrame();
  };

  const shoot = (cam, w, h, opts = {}) => {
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
      backend: app.renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2',
      focus: app.focus,
      firstFrameMs: app.firstFrameMs,
      counts: { ...app.counts, debrisAwake: app.world?.debris?.awake ?? 0, debrisAlive: app.world?.debris?.count ?? 0 },
      calls: { ...app.calls },
    }),

    // The tier values the page applies now, for before and after dumps.
    quality: () => {
      const small = { on: 0, of: 0 };
      let terrain = null;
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

    resize: (w, h) => app.setSize(w, h),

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

    // Returns stats; withJpeg adds a data URL, save writes evidence.
    still: async ({ cam = 'home', w = 960, h = 540, withJpeg = false, save = null } = {}) => {
      const shot = await shoot(cam, w, h, { withJpeg, withBlob: Boolean(save) });
      const out = { stats: shot.stats };
      if (withJpeg) out.jpeg = shot.jpeg;
      if (save) out.saved = await saveEvidence(save, shot.blob);
      return out;
    },

    // Shoots each view into one labelled grid and saves it as evidence.
    sheet: async ({ name, shots, w = 960, h = 540, cols = 2 } = {}) => {
      if (!name || !shots?.length) throw new Error('sheet needs a name and shots');
      const hourBefore = app.sky.hour;
      const tiles = [];
      try {
        for (const s of shots) {
          const cam = s.cam ?? 'home';
          const sun = s.hour === undefined ? null : hooks.time(s.hour);
          const label = s.label ?? (sun ? `${cam} ${sun.hour} h` : cam);
          tiles.push({ cam, sun, label, shot: await shoot(cam, w, h) });
        }
      } finally {
        hooks.time(hourBefore);
      }
      const tw = tiles[0].shot.width, th = tiles[0].shot.height;
      const oc = new OffscreenCanvas(cols * tw, Math.ceil(tiles.length / cols) * th);
      const g = oc.getContext('2d');
      tiles.forEach(({ shot, label }, i) => {
        const x = (i % cols) * tw, y = Math.floor(i / cols) * th;
        g.putImageData(new ImageData(shot.data, shot.width, shot.height), x, y);
        drawLabel(g, label, x, y, th);
      });
      const blob = await oc.convertToBlob({ type: 'image/jpeg', quality: 0.85 });
      return {
        saved: await saveEvidence(name, blob),
        stats: tiles.map(({ cam, sun, label, shot }) => ({ cam, label, ...(sun ?? {}), ...shot.stats })),
      };
    },

    // W0 knows one disaster: the dev test blast.
    trigger: (id, { at = 'plateau' } = {}) => {
      const p = typeof at === 'string' ? app.world.layout.points[at] : at;
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) throw new Error(`bad target ${JSON.stringify(at)}`);
      return app.trigger(id, p);
    },

    // How many agents of a kind exist, and what they are doing.
    agents: (kind) => {
      if (kind !== 'cow') throw new Error(`unknown agent kind "${kind}"`);
      return countStates(app.world.cows);
    },

    // Shows or hides one view layer.
    layer: (name, on) => {
      const view = app.layers[name];
      if (!view) throw new Error(`unknown layer "${name}"`);
      view.group.visible = Boolean(on);
      return { [name]: view.group.visible };
    },

    ground: () => fractions(app.world.ground),

    // Reads settings as nested JSON, or applies a nested or dotted object.
    settings: (obj) => { if (obj) app.settings.load(JSON.stringify(obj)); return JSON.parse(app.settings.toJSON()); },

    // Forces a HUD refresh; the hidden pane never runs the frame loop.
    hud: () => { app.ui.update(true); return { speed: app.speed }; },

    post: (on) => { app.pipeline.setEnabled(Boolean(on)); return app.pipeline.enabled; },

    // Sets the hour if given, then returns the sun state.
    time: (hour) => {
      if (hour !== undefined) {
        app.sky.setHour(hour);
        // A still taken next must not wait for the rate-limited refresh.
        app.sky.refreshEnv();
      }
      return { hour: app.sky.hour, elevDeg: +app.sky.elevDeg.toFixed(2), night: +app.sky.uNight.value.toFixed(3) };
    },

    // Each frame ticks the sim once and renders once; GPU time comes from timestamps.
    bench: async ({ frames = 120, post = true, shadows = true, tier = app.pipeline.tier } = {}) => {
      const prev = { post: app.pipeline.enabled, shadows: app.renderer.shadowMap.enabled, tier: app.pipeline.tier };
      app.pipeline.setEnabled(post);
      app.renderer.shadowMap.enabled = shadows;
      app.pipeline.setTier(tier);
      const gpu = [], sim = [], submit = [];
      let calls = 0, tris = 0;
      const queue = app.renderer.backend.device.queue;
      for (let i = 0; i < frames + 10; i++) {
        await queue.onSubmittedWorkDone();
        const t0 = performance.now();
        tickWorld(app.world);
        const t1 = performance.now();
        frame();
        const t2 = performance.now();
        // Timestamps resolve out of step unless the GPU has finished the frame.
        await queue.onSubmittedWorkDone();
        const g = await app.renderer.resolveTimestampsAsync(THREE.TimestampQuery.RENDER);
        // The first frames compile pipelines, so they are skipped.
        if (i < 10) continue;
        gpu.push(g); sim.push(t1 - t0); submit.push(t2 - t1);
        calls = app.renderer.info.render.drawCalls;
        tris = app.renderer.info.render.triangles;
      }
      app.pipeline.setEnabled(prev.post);
      app.renderer.shadowMap.enabled = prev.shadows;
      app.pipeline.setTier(prev.tier);
      return { gpuMs: pct(gpu), simMs: pct(sim), submitMs: pct(submit), calls, tris };
    },

    // Shows or hides the whole water group, so a bench can price it.
    water: ({ hide = false } = {}) => {
      app.waterView.group.visible = !hide;
      return { visible: app.waterView.group.visible };
    },

    // Five fixed water stills, then GPU ms per tier with water shown and hidden.
    waterBaseline: async ({ name = 'water-baseline', frames = 120 } = {}) => {
      hooks.reset();
      const s = app.world.skeleton;
      const calm = [
        { cam: 'sea', hour: 12, label: 'sea noon' },
        { cam: 'coast', hour: 16, label: 'coast 16 h' },
        // 17.2 h puts the sun 7.6 degrees high: golden hour.
        { cam: 'sea', hour: 17.2, label: 'sea golden hour' },
        { cam: 'shallows', hour: 12, label: 'shallows noon' },
      ];
      const sheetCalm = await hooks.sheet({ name: `${name}-calm`, shots: calm });
      // The tsunami crest window opens at 30 s; 34 s is mid crest.
      hooks.trigger('tsunami', { at: { x: s.mouth.x, z: s.mouth.z + 300 } });
      hooks.step(1020);
      const sheetCrest = await hooks.sheet({ name: `${name}-crest`, shots: [{ cam: 'sea', hour: 12, label: 'tsunami crest 34 s' }], cols: 1 });
      hooks.reset();
      const tiers = {};
      for (const tier of ['xp', 'high', 'medium', 'low']) {
        hooks.water({ hide: false });
        const shown = await hooks.bench({ frames, tier });
        hooks.water({ hide: true });
        const hidden = await hooks.bench({ frames, tier });
        hooks.water({ hide: false });
        tiers[tier] = { shown, hidden, waterMs: +(shown.gpuMs.p50 - hidden.gpuMs.p50).toFixed(3) };
      }
      return { saved: [sheetCalm.saved, sheetCrest.saved], tiers };
    },

    simulateDeviceLoss: () => {
      app.renderer.onDeviceLost({ api: 'WebGPU', message: 'simulated by __havoc', reason: 'simulated', originalEvent: null });
      return true;
    },
  };
  window.__havoc = hooks;
  return hooks;
}
