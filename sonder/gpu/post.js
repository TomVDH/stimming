// @ts-check
// Sonder on WebGPU: the picture chain, after ../main.js of the WebGL toy.
// Order: bokeh, bloom, grade, inserts, ACES and sRGB, edge smoothing, film.
// Bokeh, bloom and grade are the twins of the WebGL toy's passes.
// Film is the shared TSL twin, off by default.
// The WebGL toy's NaN scrub and output dither are not here (stimming-um9j).
import BloomNode from 'three/addons/tsl/display/BloomNode.js';
import { smaa } from 'three/addons/tsl/display/SMAANode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { bloomPass, bokehPass, filmGrade } from '../../shared/three-post-tsl.js';
import { GRADE_DEFAULTS } from '../../shared/three-post.js';
import { makeToyFilm } from '../../shared/film-tsl.js';

/**
 * @param {any} THREE The three/webgpu namespace.
 * @param {any} TSL The three/tsl namespace.
 * @param {any} renderer
 * @param {any} scene
 * @param {any} camera Its near and far must be final: bokeh reads them once.
 * @param {any} _U The page's shared uniforms; no stage reads them yet.
 * @param {{ toy?: string, bloom: { strength: number, radius: number, threshold: number, dirt?: number }, grade: { tint: number[], vig: number, vigIn: number, grain: number }, bokeh?: Record<string, number> | false, film?: boolean, aa?: string }} opts
 *   The toy's values, by shared/three-post.ts names. bokeh: false turns it off.
 */
export function makePost(THREE, TSL, renderer, scene, camera, _U, opts) {
  const toy = opts.toy ?? 'sonder';
  let blur = opts.bokeh !== false, aa = opts.aa ?? 'smaa', grain = opts.grade.grain;
  const beauty = TSL.pass(scene, camera);
  const sharp = beauty.getTextureNode(), depth = beauty.getTextureNode('depth');
  const dof = bokehPass(THREE, TSL, sharp, depth, camera);
  const softTex = TSL.convertToTexture(dof.node);
  const glow = bloomPass(THREE, TSL, BloomNode, blur ? softTex : sharp, { ...opts.bloom, renderer });
  const size = new THREE.Vector2();
  /** Takes {focus, aperture, blades, punch}. */
  const aim = k => {
    if (!k) return;
    if (k.focus !== undefined) dof.set(k.focus, k.aperture);
    if (k.blades !== undefined) dof.look(k.blades, k.punch);
  };
  aim(opts.bokeh);
  // The pipeline must not map tones a second time.
  const pipe = new THREE.RenderPipeline(renderer);
  pipe.outputColorTransform = false;
  const film = makeToyFilm(TSL, THREE, renderer, { toy, camera, depth, look: opts.film ? {} : null });
  /** @type {any} */
  let grade = null;
  let lift = 0;
  const shadows = () => {
    grade.uniforms.uCon.value = GRADE_DEFAULTS.con - 0.08 * lift;
    grade.uniforms.uTint.value.fromArray(opts.grade.tint).addScalar(0.0015 * lift);
  };
  /** @type {((node: any) => any)[]} */
  const inserts = [];
  const build = () => {
    const base = blur ? softTex : sharp;
    glow.inputNode = base;
    grade = filmGrade(THREE, TSL, TSL.vec4(base.rgb.add(glow.rgb), 1), opts.grade);
    shadows();
    let linear = grade.node;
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
      renderer.getDrawingBufferSize(size);
      dof.setSize(size.x, size.y);
      const now = performance.now();
      // Film brings its own grain, so the grade's grain stops.
      grade.uniforms.uGrain.value = film.on ? 0 : grain;
      grade.uniforms.uSeed.value = (now * 0.024) % 1000;
      if (!film.on) { pipe.render(); return; }
      renderer.setRenderTarget(film.frame(now));
      pipe.render();
      film.render(now);
    },
    /** Compiles the scene's shaders, or one mesh's, for the pass's own target. @param {any} [mesh] */
    compile(mesh = scene) {
      // The pass sets these late, and compiled shaders depend on them.
      beauty.renderTarget.samples = renderer.samples;
      beauty.renderTarget.texture.type = renderer.getOutputBufferType();
      // Frames draw during the wait, so the target goes back at once.
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(beauty.renderTarget);
      const done = renderer.compileAsync(mesh, camera, scene);
      renderer.setRenderTarget(was);
      return done;
    },
    /** The passes read the drawing buffer's size on each frame. */
    resize(_w, _h, _pr) {},
    /** Adds a linear stage before tone mapping, such as the wet pane. */
    insert(fn) { inserts.push(fn); build(); },
    /** Takes { bloom: {strength, radius, threshold, knee}, grade: {grain}, bokeh: knobs or false, film: look or null, aa }. */
    set(next) {
      for (const [k, v] of Object.entries(next.bloom ?? {})) {
        const u = k === 'knee' ? glow.smoothWidth : glow[k];
        if (u && typeof v === 'number') u.value = v;
      }
      aim(next.bokeh);
      if (next.grade?.grain !== undefined) grain = next.grade.grain;
      if (next.grade?.lift !== undefined) { lift = next.grade.lift; shadows(); }
      if (next.film !== undefined) film.set(next.film);
      const on = next.bokeh === undefined ? blur : next.bokeh !== false, edges = next.aa ?? aa;
      if (on !== blur || edges !== aa) { blur = on; aa = edges; build(); }
    },
    dispose() { glow.dispose(); film.dispose(); dof.dispose(); beauty.dispose(); pipe.dispose(); },
  };
}
