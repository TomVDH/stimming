// The Shader bench's Bokeh card on the dockyard at night: shared/bokeh-tsl.ts.
// Albedo, the scene it opens on, is in albedobench.js.
// The page maps three 0.186.1 in a scope, apart from the bench's three 0.170.
// WebGPU first; the WebGL2 backend takes over where WebGPU fails.
// It draws on change only: the frame is still.
import { makeBokeh } from '../shared/bokeh-tsl.js';
import { startRenderer } from '../shared/backend.js';
import { standardStage } from './stages.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// The page rewrites its query later, so ?gl and ?gpu are read at load.
const SEARCH = location.search;
// The stage's views, in the order of the View knob.
const VIEWS = ['water', 'street', 'gi'];

/**
 * Builds the Bokeh card on the frame's canvas.
 * @param {HTMLCanvasElement} host
 * @param {import('./frame.js').CardCtx} ctx
 */
export async function make(host, ctx) {
  const [THREE, TSL] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js')]);
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, { antialias: false, search: ctx.backend === 'webgl2' ? '?gl' : SEARCH, canvas: host });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  // A failed WebGPU start swaps the canvas.
  const canvas = renderer.domElement;

  let hour = 21;
  const st = standardStage(THREE, { hour });
  const scene = new THREE.Scene();
  scene.add(st.group);
  scene.background = st.background;
  scene.fog = st.fog;
  scene.environment = st.environment;
  scene.environmentIntensity = 0.4;
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 400);
  const bk = makeBokeh(TSL, THREE, renderer, scene, camera);

  let shown = false, view = '';
  const aim = id => {
    const v = st.views[id] ?? st.views.water;
    view = id;
    camera.position.copy(v.eye);
    camera.lookAt(v.target);
    camera.fov = v.fov;
    camera.updateProjectionMatrix();
  };
  aim('water');
  const draw = () => { if (shown) bk.render(); };
  // The diorama loads after the first frame.
  // Two draws: the first one compiles.
  st.ready.then(() => { draw(); requestAnimationFrame(draw); });
  return {
    canvas,
    /** 'webgpu' or 'webgl2'. */
    backend,
    splits: ['off'],
    /** Sizes the canvas to w x h CSS pixels and draws. */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (w * h))));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      bk.aspect(w / h);
      draw();
    },
    /**
     * Sets the card's values.
     * @param {Record<string, number>} v Module roots, plus the scene knobs hour, lamp, dock and show.
     * @param {'off' | null} left The sharp frame, left of the split.
     * @param {number} split 0 to 1.
     */
    set(v, left, split) {
      const id = VIEWS[Math.round(v.dock ?? 0)] ?? 'water';
      if (id !== view) aim(id);
      if (v.hour !== hour) { hour = v.hour; st.setHour(hour); }
      // The quay stage has no light(); its lamps follow the hour alone.
      st.light?.(1, v.lamp ?? 1);
      bk.set({ ...v, cut: left === 'off' ? split : 0 });
      draw();
    },
    dispose() { renderer.dispose(); },
    show(on) { const was = shown; shown = on; if (on && !was) draw(); },
  };
}
