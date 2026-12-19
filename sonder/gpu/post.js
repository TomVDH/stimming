// @ts-check
// Sonder on WebGPU: the picture chain, after ../main.js of the WebGL toy.
// Scene in linear half float, bloom, ACES and sRGB, then edge smoothing.
// Depth of field, lens dirt, the film grade and the dither are missing.
// Their TSL twins need a new shared file (stimming-um9j).
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { smaa } from 'three/addons/tsl/display/SMAANode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';

/** The WebGL toy's numbers. knee is the high pass width above the threshold. */
const BASE = { bloom: 0.45, threshold: 1.2, radius: 0.55, knee: 5, aa: 'smaa' };

/**
 * @param {any} THREE The three/webgpu namespace.
 * @param {any} TSL The three/tsl namespace.
 * @param {any} renderer
 * @param {any} scene
 * @param {any} camera
 * @param {any} _U The page's shared uniforms; no stage reads them yet.
 * @param {Partial<typeof BASE>} [opts]
 */
export function makePost(THREE, TSL, renderer, scene, camera, _U, opts = {}) {
  const look = { ...BASE, ...opts };
  const beauty = TSL.pass(scene, camera);
  const color = beauty.getTextureNode();
  const glow = bloom(color, look.bloom, look.radius, look.threshold);
  glow.smoothWidth.value = look.knee;
  // The pipeline must not map tones a second time.
  const pipe = new THREE.RenderPipeline(renderer);
  pipe.outputColorTransform = false;
  /** @type {((node: any) => any)[]} */
  const inserts = [];
  const build = () => {
    let linear = TSL.vec4(color.rgb.add(glow.rgb), 1);
    for (const fn of inserts) linear = fn(linear);
    // The renderer's exposure drives the curve.
    const shown = TSL.renderOutput(linear, THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace);
    pipe.outputNode = look.aa === 'smaa' ? smaa(shown) : look.aa === 'fxaa' ? fxaa(shown) : shown;
    pipe.needsUpdate = true;
  };
  build();
  return {
    uniforms: { strength: glow.strength, radius: glow.radius, threshold: glow.threshold, knee: glow.smoothWidth },
    /** Draws one frame. */
    render(_dt = 0) {
      // Else a second draw in one screen frame reuses the old scene.
      renderer._nodes.nodeFrame.update();
      pipe.render();
    },
    /** Compiles the scene's shaders for the pass's own target. */
    compile() {
      // The pass sets these late, and compiled shaders depend on them.
      beauty.renderTarget.samples = renderer.samples;
      beauty.renderTarget.texture.type = renderer.getOutputBufferType();
      return beauty.compileAsync(renderer);
    },
    /** The pass and the stages follow the renderer's size. */
    resize(_w, _h, _pr) {},
    /** Adds a linear stage before tone mapping, such as the wet pane. */
    insert(fn) { inserts.push(fn); build(); },
    /** Sets bloom, threshold, radius, knee and aa: 'smaa', 'fxaa' or 'off'. */
    set(next) {
      if (typeof next.bloom === 'number') glow.strength.value = next.bloom;
      if (typeof next.threshold === 'number') glow.threshold.value = next.threshold;
      if (typeof next.radius === 'number') glow.radius.value = next.radius;
      if (typeof next.knee === 'number') glow.smoothWidth.value = next.knee;
      if (next.aa && next.aa !== look.aa) { look.aa = next.aa; build(); }
    },
    dispose() { glow.dispose(); beauty.dispose(); pipe.dispose(); },
  };
}
