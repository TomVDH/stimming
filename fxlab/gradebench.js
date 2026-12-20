// @ts-check
// FX lab's Grade card: one still scene through shared/grade-fx.js, on either backend.
// The scene draws its linear light into a half-float target; the grade draws that to the screen.
// The grading chart is the first scene, the dockyard the second.
import { startRenderer } from '../shared/backend.js';
import { buildGradeChart } from './gradechart.js';
import { standardStage } from './stages.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
const VIEWS = ['gi', 'water', 'street'];

/** The WebGPU side: grade-tsl.js in a pipeline over the target. @param {HTMLCanvasElement} canvas @param {() => void} changed */
async function gpuRig(canvas, changed) {
  const [THREE, TSL, { makeGrade }] = await Promise.all([
    import(/** @type {any} */ (R + 'build/three.webgpu.min.js')), import(/** @type {any} */ (R + 'build/three.tsl.min.js')), import('../shared/grade-tsl.js'),
  ]);
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, { antialias: false, search: '', canvas });
  const light = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const side = () => {
    const grade = makeGrade(TSL, THREE, { changed }), pipe = new THREE.RenderPipeline(renderer, grade.node(TSL.texture(light.texture)));
    pipe.outputColorTransform = false;
    return { set: grade.set, draw() { pipe.render(); }, dispose() { pipe.dispose(); grade.dispose(); } };
  };
  return { THREE, renderer, backend, light, side };
}
/** The WebGL2 side: grade-gl.js reads the target's own texture. @param {HTMLCanvasElement} canvas @param {() => void} changed */
async function glRig(canvas, changed) {
  const [THREE, { makeGrade }] = await Promise.all([import(/** @type {any} */ (R + 'build/three.module.min.js')), import('../shared/grade-gl.js')]);
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  const light = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const side = () => {
    const grade = makeGrade(gl, { changed });
    return { set: grade.set, draw() { grade.render(renderer.properties.get(light.texture).__webglTexture, null); renderer.resetState(); }, dispose: grade.dispose };
  };
  return { THREE, renderer, backend: /** @type {'webgl2'} */ ('webgl2'), light, side };
}

/**
 * Builds the Grade card on the frame's canvas.
 * Resolves to null when the browser has no WebGL2.
 * @param {HTMLCanvasElement} host
 * @param {import('./frame.js').CardCtx} ctx
 * @returns {Promise<import('./frame.js').CardInst | null>}
 */
export async function make(host, ctx) {
  let soon = 0, shown = false, w = 1, h = 1, clean = false, cut = 0, stale = true;
  // Many changes in one screen refresh draw once.
  const again = () => { soon ||= requestAnimationFrame(() => { soon = 0; if (shown) draw(); }); };
  const rig = await (ctx.backend === 'webgl2' ? glRig : gpuRig)(host, () => again());
  if (!rig) return null;
  const { THREE, renderer, backend, light } = rig, canvas = renderer.domElement, size = new THREE.Vector2();
  // The grade holds the tone curve and sRGB.
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  const chart = buildGradeChart(THREE), camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 400);
  const right = rig.side(), left = rig.side();
  /** The dockyard, from the first time the Scene row picks it. @type {any} */
  let dock = null;
  /** @type {Record<string, any>} */
  let v = { scene: 0, part: 0, view: 0, hour: 21 };
  const yard = () => {
    const st = standardStage(THREE, { hour: v.hour }), scene = new THREE.Scene();
    scene.add(st.group);
    Object.assign(scene, { background: st.background, fog: st.fog, environment: st.environment, environmentIntensity: 0.4 });
    // The diorama loads after the first frame.
    st.ready.then(() => { stale = true; again(); });
    return { st, scene, hour: v.hour };
  };
  /** The scene's light changes only with the scene, so a knob draws the grade alone. */
  function expose() {
    renderer.getDrawingBufferSize(size);
    light.setSize(size.x, size.y);
    if (v.scene) {
      dock ??= yard();
      if (dock.hour !== v.hour) { dock.hour = v.hour; dock.st.setHour(v.hour); }
      const at = dock.st.views[VIEWS[Math.round(v.view)]] ?? dock.st.views.gi;
      camera.fov = at.fov;
      camera.position.copy(at.eye);
      camera.lookAt(at.target);
    } else chart.frame(camera, Math.round(v.part));
    camera.updateProjectionMatrix();
    renderer.setRenderTarget(light);
    renderer.render(v.scene ? dock.scene : chart.scene, camera);
    renderer.setRenderTarget(null);
  }
  function draw() {
    if (stale) { stale = false; expose(); }
    right.draw();
    if (!clean) return;
    // A scissored clear would still empty the whole canvas.
    renderer.autoClear = false;
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, w * cut, h);
    left.draw();
    renderer.setScissorTest(false);
    renderer.autoClear = true;
  }
  return {
    canvas, backend,
    splits: ['off'],
    size(cw, ch) {
      w = cw; h = ch;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2e6 / (w * h))));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      stale = true;
      again();
    },
    set(next, side, split) {
      if (['scene', 'part', 'view', 'hour'].some(k => next[k] !== v[k])) stale = true;
      v = { ...v, ...next };
      right.set(v);
      clean = side === 'off'; cut = split;
      again();
    },
    show(on) { shown = on; if (on) again(); },
    dispose() {
      cancelAnimationFrame(soon);
      right.dispose();
      left.dispose();
      for (const root of [chart.scene, dock?.scene]) root?.traverse((/** @type {any} */ o) => {
        o.geometry?.dispose();
        for (const m of [o.material ?? []].flat()) { for (const x of Object.values(m)) if (/** @type {any} */ (x)?.isTexture) /** @type {any} */ (x).dispose(); m.dispose(); }
      });
      light.dispose();
      renderer.dispose();
    },
  };
}
