// The picture: the scene, the haze over it, the tone map, then Film.
import { ACESFilmicToneMapping, HalfFloatType, SRGBColorSpace, type RenderTarget, Vector2 } from 'three';
import { film, live } from './film.ts';
import { G, type N, T } from './gpu.ts';
import { drawHaze, overHaze } from './scene/haze.ts';
import { camera, scene } from './scene/world.ts';
import { canvas, renderer } from './setup.ts';

const view = new G.RenderTarget(1, 1, { type: HalfFloatType, samples: 4 }), pipe = new G.RenderPipeline(renderer), size = new Vector2();
// A lamp far brighter than its edge would leave a hard step there.
// So the scene draws with its light squeezed under 1, and opens up again after the edges mix.
const top = (c: N) => T.max(c.r, T.max(c.g, c.b));
const squeeze = T.context({ getOutput: (c: N) => T.Fn(() => { const v = T.vec4(c).toVar(); return T.vec4(v.rgb.div(top(v).add(1)), v.a); })() });
const scenery = T.Fn(() => { const v = T.vec4(T.texture(view.texture).sample(T.uv())).toVar(); return T.vec4(v.rgb.div(top(v).oneMinus().max(1e-3)), v.a); })();
// The pipeline must not map the tones a second time.
pipe.outputColorTransform = false;
pipe.outputNode = T.renderOutput(overHaze(scenery), ACESFilmicToneMapping, SRGBColorSpace);

// The renderer draws the scene into its own picture, with the light squeezed.
// The early build and each frame use the same setup, else every shader builds twice.
function aimAtScene(): () => void {
  const r = renderer as N, context = r.contextNode;
  renderer.getDrawingBufferSize(size);
  view.setSize(size.x, size.y);
  renderer.setRenderTarget(view);
  r.contextNode = squeeze;
  return () => { renderer.setRenderTarget(null); r.contextNode = context; };
}

/** Builds the scene's shaders before the first frame. */
export async function warm(): Promise<void> {
  const done = aimAtScene();
  try { await renderer.compileAsync(scene, camera); } finally { done(); }
}

/** The last picture as a small image, for the page of the next garage. Call it right after a draw. */
export function still(): string {
  const { width, height } = canvas, k = Math.min(1, 1280 / Math.max(width, height)), c = document.createElement('canvas');
  c.width = Math.round(width * k);
  c.height = Math.round(height * k);
  c.getContext('2d')!.drawImage(canvas, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}

/** Draws one frame. shade: it redraws the shadows. cut: it does not follow the last one. */
export function paint(shade: boolean, cut: boolean) {
  // Else a second draw in one screen frame shows the old scene.
  (renderer as N)._nodes.nodeFrame.update();
  drawHaze(shade);
  const done = aimAtScene();
  try { renderer.render(scene, camera); } finally { done(); }
  if (!live()) { pipe.render(); return; }
  if (cut) film.reset();
  const now = performance.now();
  renderer.setRenderTarget(film.frame(now) as RenderTarget | null);
  pipe.render();
  film.render(now);
}
