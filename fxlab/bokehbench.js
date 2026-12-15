// FX lab's Bokeh card: shared/bokeh-tsl.ts on the standard stage at night.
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
 * Builds the Bokeh card on a new canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 */
export async function bokehBench(after) {
  const [THREE, TSL] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js')]);
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, { antialias: false, search: SEARCH });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const canvas = renderer.domElement;
  // The page's canvas rule sets display, so hidden alone does not hide it.
  canvas.style.display = 'none';
  after.after(canvas);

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
  // The diorama loads after the first frame; the frame draws again with it.
  st.ready.then(draw);
  return {
    canvas,
    /** 'webgpu' or 'webgl2'. */
    backend,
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
     * @param {Record<string, number>} v Module roots, plus the scene knobs hour, lamp, view and show.
     * @param {number} cut The clean frame's share, left of the split.
     */
    set(v, cut) {
      const id = VIEWS[Math.round(v.view ?? 0)] ?? 'water';
      if (id !== view) aim(id);
      if (v.hour !== hour) { hour = v.hour; st.setHour(hour); }
      // The quay stage has no light(); its lamps follow the hour alone.
      st.light?.(1, v.lamp ?? 1);
      bk.set({ ...v, cut });
      draw();
    },
    show(on) { const was = shown; shown = on; canvas.style.display = on ? '' : 'none'; if (on && !was) draw(); },
  };
}
