// The picture: the scene, the haze over it, the tone map, then Film.
import { ACESFilmicToneMapping, SRGBColorSpace, type RenderTarget } from 'three';
import { film, live } from './film.ts';
import { G, type N, T } from './gpu.ts';
import { drawHaze, overHaze } from './scene/haze.ts';
import { camera, scene } from './scene/world.ts';
import { renderer } from './setup.ts';

const beauty = T.pass(scene, camera, { samples: 4 }), pipe = new G.RenderPipeline(renderer);
// A lamp far brighter than its edge would leave a hard step there.
// So the scene draws with its light squeezed under 1, and opens up again after the edges mix.
const top = (c: N) => T.max(c.r, T.max(c.g, c.b));
beauty.contextNode = T.context({ getOutput: (c: N) => T.Fn(() => { const v = T.vec4(c).toVar(); return T.vec4(v.rgb.div(top(v).add(1)), v.a); })() });
const scenery = T.Fn(() => { const v = T.vec4(beauty.getTextureNode()).toVar(); return T.vec4(v.rgb.div(top(v).oneMinus().max(1e-3)), v.a); })();
// The pipeline must not map the tones a second time.
pipe.outputColorTransform = false;
pipe.outputNode = T.renderOutput(overHaze(scenery), ACESFilmicToneMapping, SRGBColorSpace);

/** Builds the scene's shaders before the first frame. */
export const warm = (): Promise<void> => beauty.compileAsync(renderer);

/** Draws one frame. shade: it redraws the shadows. cut: it does not follow the last one. */
export function paint(shade: boolean, cut: boolean) {
  // Else a second draw in one screen frame shows the old scene.
  (renderer as N)._nodes.nodeFrame.update();
  drawHaze(shade);
  if (!live()) { pipe.render(); return; }
  if (cut) film.reset();
  const now = performance.now();
  renderer.setRenderTarget(film.frame(now) as RenderTarget | null);
  pipe.render();
  film.render(now);
}
