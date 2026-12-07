// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The final image: the scene, three's own output step, colour split, film grain.
// K: Star Chart's colour split and grain, ported from starchart/render.js (the final pass).
// With every part at 0 the scene renders straight to the screen, as before.
import { Fn, clamp, cos, float, floor, log, max, pass, renderOutput, screenCoordinate, sqrt, uint, uniform, uv, vec3, vec4 } from 'three/tsl';
import { RenderPipeline, type PerspectiveCamera, type Scene, type WebGPURenderer } from 'three/webgpu';
import { reduced } from '../../../shared/stim.js';

// Star Chart's film grain, 0.018, times 0.9 in its final pass.
const GRAIN = 0.018 * 0.9;
// A new frame of grain 24 times a second.
const FPS = 24;
// Star Chart's colour split on the full view: 0.0025 of the frame per half frame.
// Planetarium has no long lens weight, so the long lens's extra 0.0015 stays out.
const SPLIT = 0.0025;
// Star Chart's rows reach further above 1: the split 3 times as far.
const reach = (v: number) => v <= 1 ? v : 1 + (v - 1) * 3;

// PCG3D (Jarzynski and Olano 2020): three independent 32-bit draws.
// The last z step is left out: only x and y are read.
const pcg3 = (a, b, c) => {
  const M = uint(1664525), A = uint(1013904223), S = uint(16);
  const x = a.mul(M).add(A).toVar(), y = b.mul(M).add(A).toVar(), z = c.mul(M).add(A).toVar();
  x.addAssign(y.mul(z)); y.addAssign(z.mul(x)); z.addAssign(x.mul(y));
  x.assign(x.bitXor(x.shiftRight(S))); y.assign(y.bitXor(y.shiftRight(S))); z.assign(z.bitXor(z.shiftRight(S)));
  x.addAssign(y.mul(z)); y.addAssign(z.mul(x));
  return [x, y];
};

export type Post = { grain: { value: number }; split: { value: number }; setSplit(v: number): void; render(): void };

export function makePost(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera): Post {
  const grain = uniform(1), split = uniform(1), time = uniform(0), dpr = uniform(1);
  // The scene's pass matches three's own frame buffer: half floats, the same samples.
  const scenePass = pass(scene, camera, { samples: renderer.samples });
  const out = Fn(() => {
    // The lens splits colour toward the frame's edge: red out, blue in, 1.4 times as far.
    const t = scenePass.getTextureNode(), u = uv();
    const ca = u.sub(0.5).mul(split.mul(SPLIT));
    const r = renderOutput(t.sample(u.add(ca))), g = renderOutput(t.sample(u)), b = renderOutput(t.sample(u.sub(ca.mul(1.4))));
    const c = vec4(vec3(r.r, g.g, b.b), g.a).toVar();
    // One CSS pixel a grain; an integer hash per grain and frame never repeats.
    const gi = floor(screenCoordinate.xy.div(max(dpr, 1)));
    const [gx, gy] = pcg3(uint(gi.x), uint(gi.y), uint(floor(time.mul(FPS))));
    // Box-Muller turns two uniform draws into one gaussian of unit spread.
    const S = uint(8);
    const ux = float(gx.shiftRight(S)).add(0.5).div(16777216), uy = float(gy.shiftRight(S)).add(0.5).div(16777216);
    const gr = clamp(sqrt(log(ux).mul(-2)).mul(cos(uy.mul(6.2831853))), -4, 4);
    return vec4(clamp(c.rgb.add(gr.mul(GRAIN).mul(grain)), 0, 1), c.a);
  })();
  const pipe = new RenderPipeline(renderer, out);
  // The pass applies three's output step itself, before the grain.
  pipe.outputColorTransform = false;

  return {
    grain, split,
    setSplit(v) { split.value = reach(v); },
    render() {
      if (grain.value <= 0 && split.value <= 0) { renderer.render(scene, camera); return; }
      // Reduced motion stills the grain.
      time.value = reduced() ? 0 : performance.now() / 1000;
      dpr.value = renderer.getPixelRatio();
      pipe.render();
    },
  };
}
