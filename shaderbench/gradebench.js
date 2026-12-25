// @ts-check
// The Shader bench's Grade card: one still scene through shared/grade-fx.js, on either backend.
// The scene draws its linear light into a half-float target; the grade draws that to the screen.
// It holds the grading chart and the dockyard; Albedo, the scene the card opens on, is in albedobench.js.
// While a scope shows, a small copy of the light comes back once a scene, and the CPU grades it.
import { startRenderer } from '../shared/backend.js';
import { buildGradeChart } from './gradechart.js';
import { standardStage } from './stages.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
const VIEWS = ['gi', 'water', 'street'];
/** The scopes' copy of the picture, in pixels. */
const SCOPE_W = 256, SCOPE_H = 144;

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
    return { set: grade.set, pixels: grade.pixels, draw() { pipe.render(); }, dispose() { pipe.dispose(); grade.dispose(); } };
  };
  const copy = () => new THREE.RenderTarget(SCOPE_W, SCOPE_H, { type: THREE.HalfFloatType });
  const fetch = (/** @type {any} */ t) => renderer.readRenderTargetPixelsAsync(t, 0, 0, SCOPE_W, SCOPE_H);
  return { THREE, renderer, backend, light, side, copy, fetch };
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
    return { set: grade.set, pixels: grade.pixels, draw() { grade.render(renderer.properties.get(light.texture).__webglTexture, null); renderer.resetState(); }, dispose: grade.dispose };
  };
  const copy = () => new THREE.WebGLRenderTarget(SCOPE_W, SCOPE_H, { type: THREE.HalfFloatType });
  const fetch = (/** @type {any} */ t) => renderer.readRenderTargetPixelsAsync(t, 0, 0, SCOPE_W, SCOPE_H, new Uint16Array(SCOPE_W * SCOPE_H * 4));
  return { THREE, renderer, backend: /** @type {'webgl2'} */ ('webgl2'), light, side, copy, fetch };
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
  /** The scopes' target and its light on the CPU; a new scene counts up. @type {any} */
  let small = null, /** @type {Uint16Array | null} */ seen = null, shot = 0, dead = false;
  /** @type {Record<string, any>} */
  let v = { scene: 1, part: 0, dock: 0, hour: 21 };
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
    const yardOn = v.scene === 2;
    if (yardOn) {
      dock ??= yard();
      if (dock.hour !== v.hour) { dock.hour = v.hour; dock.st.setHour(v.hour); }
      const at = dock.st.views[VIEWS[Math.round(v.dock)]] ?? dock.st.views.gi;
      camera.fov = at.fov;
      camera.position.copy(at.eye);
      camera.lookAt(at.target);
    } else chart.frame(camera, Math.round(v.part));
    camera.updateProjectionMatrix();
    renderer.setRenderTarget(light);
    renderer.render(yardOn ? dock.scene : chart.scene, camera);
    if (v.scope > 0) {
      small ??= rig.copy();
      renderer.setRenderTarget(small);
      renderer.render(yardOn ? dock.scene : chart.scene, camera);
      const mine = ++shot;
      rig.fetch(small).then((/** @type {Uint16Array} */ px) => { if (!dead && mine === shot) { seen = px; tell(); } }, (/** @type {Error} */ e) => console.error('Scopes:', e));
    }
    renderer.setRenderTarget(null);
  }
  /** Hands the scopes the graded pixels. The first scope that asks pays for them. */
  function tell() {
    if (!(v.scope > 0) || !seen) { ctx.read({}); return; }
    const light = seen;
    /** @type {Float32Array | undefined} */
    let px;
    ctx.read({ scope: { w: SCOPE_W, px: () => px ??= right.pixels(light) } });
  }
  function draw() {
    if (stale) { stale = false; expose(); }
    right.draw();
    if (v.scope > 0) tell();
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
      if (['scene', 'part', 'dock', 'hour'].some(k => next[k] !== v[k]) || next.scope > 0 && !(v.scope > 0)) stale = true;
      v = { ...v, ...next };
      right.set(v);
      clean = side === 'off'; cut = split;
      again();
    },
    show(on) { shown = on; if (on) again(); },
    dispose() {
      cancelAnimationFrame(soon);
      dead = true;
      right.dispose();
      left.dispose();
      for (const root of [chart.scene, dock?.scene]) root?.traverse((/** @type {any} */ o) => {
        o.geometry?.dispose();
        for (const m of [o.material ?? []].flat()) { for (const x of Object.values(m)) if (/** @type {any} */ (x)?.isTexture) /** @type {any} */ (x).dispose(); m.dispose(); }
      });
      light.dispose();
      small?.dispose();
      renderer.dispose();
    },
  };
}
