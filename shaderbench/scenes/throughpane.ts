// Pane drops' Simulated pane on the scene's frame, on WebGPU: shared/wetglass-tsl.ts.
// The drops are shared/wetglass-sim.ts; the twin draws them over the scene's linear light.
// The renderer's tone mapping then makes the picture.
import * as GPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import { wetRates } from '../../shared/glass-fx.js';
import { createWetGlassSim } from '../../shared/wetglass-sim.js';
import { makeWetGlassTSL } from '../../shared/wetglass-tsl.js';
import type { MakeThrough } from './through.js';

// Rain on glass's haze colour, linear sRGB: bench.js, SIM_HAZE.
const SIM_HAZE = [0.121, 0.1214, 0.161];

export const throughPane: MakeThrough = async ({ renderer, shoot, ask }) => {
  const { texture, renderOutput } = TSL as any, canvas = renderer.domElement;
  const pane = (makeWetGlassTSL as any)(TSL, GPU, renderer, createWetGlassSim({ haze: SIM_HAZE })), sim = pane.sim;
  const pipe = new (GPU as any).RenderPipeline(renderer, renderOutput(pane.node(texture(shoot.frame.texture))));
  pipe.outputColorTransform = false;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  let v: Record<string, any> = {}, t = 0, clock = 0, key = '';
  // A drag wipes the mist and the drops.
  const off = new AbortController(), on = { signal: off.signal };
  const strokes = new Map<number, { x: number; y: number; R: number }>();
  const local = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', e => {
    if (!key || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const [x, y] = local(e), R = sim.brush(e.pointerType);
    strokes.set(e.pointerId, { x, y, R });
    sim.wipe(x, y, R);
    ask();
  }, on);
  canvas.addEventListener('pointermove', e => {
    const s = strokes.get(e.pointerId);
    if (!s) return;
    const [x, y] = local(e);
    if (Math.hypot(x - s.x, y - s.y) < 0.5) return;
    sim.stroke(s.x, s.y, x, y, s.R);
    s.x = x;
    s.y = y;
    ask();
  }, on);
  for (const n of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(n, e => strokes.delete(e.pointerId), on);

  return {
    after: true,
    set(next) { v = next; },
    tick(dt) { t += Math.min(0.05, dt); },
    grabs: () => true,
    show(_now, cut) {
      const { width: w, height: h } = canvas, cssW = canvas.clientWidth || w, cssH = canvas.clientHeight || h;
      const drive = { ...wetRates(v), fog: v.simFog, reduce: still() };
      // Layout in CSS pixels, targets in device pixels.
      const size = `${w}x${h}:${cssW}x${cssH}`;
      if (size !== key) { key = size; pane.size(w, h, cssW, cssH, w / cssW, { ...drive, reduce: false }); }
      const dt = Math.min(0.1, Math.max(0, t - clock));
      clock = t;
      pane.advance(dt, drive);
      pane.draw(dt);
      renderer.setRenderTarget(null);
      pipe.render();
      // The left share of a compare shows the bare scene.
      if (cut) {
        const k = renderer.getPixelRatio(), clear = renderer.autoClear;
        renderer.autoClear = false;
        renderer.setScissorTest(true);
        renderer.setScissor(0, 0, w / k * cut, h / k);
        shoot.show();
        renderer.setScissorTest(false);
        renderer.autoClear = clear;
      }
    },
    dispose() { off.abort(); pipe.dispose(); pane.dispose(); },
  };
};
