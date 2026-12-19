// @ts-check
// Sonder on WebGPU: the picture chain, after ../main.js of the WebGL toy.
// Order: bokeh, bloom, inserts, ACES and sRGB, edge smoothing, film.
// Bokeh and Film come from the shared TSL twins, with their setting names.
// Bloom is three's node until the toy's own bloom has a shared twin.
// Lens dirt, the film grade and the dither wait for that file (stimming-um9j).
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { smaa } from 'three/addons/tsl/display/SMAANode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { makeBokeh } from '../../shared/bokeh-tsl.js';
import { makeToyFilm } from '../../shared/film-tsl.js';
import { fxPreset, fxStored } from '../../shared/fx-presets.js';
import { DEV_ROWS } from '../../shared/devrows.js';

/**
 * @param {any} THREE The three/webgpu namespace.
 * @param {any} TSL The three/tsl namespace.
 * @param {any} renderer
 * @param {any} scene
 * @param {any} camera Its near and far must be final: bokeh reads them once.
 * @param {any} _U The page's shared uniforms; no stage reads them yet.
 * @param {{ toy?: string, bloom?: { strength: number, radius: number, threshold: number, knee?: number }, bokeh?: Record<string, number> | false, film?: boolean, aa?: string }} [opts]
 *   bloom: the toy's values, by shared/three-post.ts names. bokeh: DEV_ROWS.bokeh knobs, or false.
 */
export function makePost(THREE, TSL, renderer, scene, camera, _U, opts = {}) {
  const toy = opts.toy ?? 'sonder';
  // The module's defaults, then the central table, then Dev, then the page.
  const bk = makeBokeh(TSL, THREE, renderer, scene, camera);
  const keys = DEV_ROWS.bokeh.rows.map(r => String(r[0]));
  bk.set({ ...fxPreset(toy, 'bokeh'), ...fxStored(toy, 'bokeh', keys), ...(opts.bokeh || {}) });
  let blur = opts.bokeh !== false, aa = opts.aa ?? 'smaa';
  const soft = bk.pipe.outputNode;
  // The module keeps its scene pass private: find it in the graph.
  /** @type {any} */
  let beauty = null;
  soft.traverse(n => { if (n.isPassNode) beauty = n; });
  const sharp = beauty.getTextureNode();
  const softTex = TSL.convertToTexture(soft);
  const b = opts.bloom ?? { strength: 1, radius: 0, threshold: 0 };
  const glow = bloom(blur ? softTex : sharp, b.strength, b.radius, b.threshold);
  if (b.knee !== undefined) glow.smoothWidth.value = b.knee;
  // The pipeline must not map tones a second time.
  const pipe = new THREE.RenderPipeline(renderer);
  pipe.outputColorTransform = false;
  const film = makeToyFilm(TSL, THREE, renderer, { toy, camera, depth: beauty.getTextureNode('depth'), look: opts.film ? {} : null });
  /** @type {((node: any) => any)[]} */
  const inserts = [];
  const build = () => {
    const base = blur ? softTex : sharp;
    glow.inputNode = base;
    let linear = TSL.vec4(base.rgb.add(glow.rgb), 1);
    for (const fn of inserts) linear = fn(linear);
    // The renderer's exposure drives the curve.
    const shown = TSL.renderOutput(linear, THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace);
    pipe.outputNode = aa === 'smaa' ? smaa(shown) : aa === 'fxaa' ? fxaa(shown) : shown;
    pipe.needsUpdate = true;
  };
  build();
  return {
    uniforms: { strength: glow.strength, radius: glow.radius, threshold: glow.threshold, knee: glow.smoothWidth },
    film,
    /** Draws one frame. */
    render(_dt = 0) {
      // Else a second draw in one screen frame reuses the old scene.
      renderer._nodes.nodeFrame.update();
      if (!film.on) { pipe.render(); return; }
      const now = performance.now();
      renderer.setRenderTarget(film.frame(now));
      pipe.render();
      film.render(now);
    },
    /** Compiles the scene's shaders for the pass's own target. */
    compile() {
      // The pass sets these late, and compiled shaders depend on them.
      beauty.renderTarget.samples = renderer.samples;
      beauty.renderTarget.texture.type = renderer.getOutputBufferType();
      // Frames draw during the wait, so the target goes back at once.
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(beauty.renderTarget);
      const done = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(was);
      return done;
    },
    /** The passes follow the renderer's size; the disc needs the shape. */
    resize(w, h, _pr) { bk.aspect(w / h); },
    /** Adds a linear stage before tone mapping, such as the wet pane. */
    insert(fn) { inserts.push(fn); build(); },
    /** Takes { bloom: {strength, radius, threshold, knee}, bokeh: knobs or false, film: look or null, aa }. */
    set(next) {
      for (const [k, v] of Object.entries(next.bloom ?? {})) {
        const u = k === 'knee' ? glow.smoothWidth : glow[k];
        if (u && typeof v === 'number') u.value = v;
      }
      if (next.bokeh) bk.set(next.bokeh);
      if (next.film !== undefined) film.set(next.film);
      const on = next.bokeh === undefined ? blur : next.bokeh !== false, edges = next.aa ?? aa;
      if (on !== blur || edges !== aa) { blur = on; aa = edges; build(); }
    },
    dispose() { glow.dispose(); film.dispose(); bk.dispose(); pipe.dispose(); },
  };
}
