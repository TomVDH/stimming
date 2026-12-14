// FX lab's Screen GI and Screen reflections cards: shared/screenlight-tsl.js on the quay stage.
// The page maps three 0.186.1 in a scope, apart from the bench's three 0.170.
// One canvas serves both cards: the GI card runs no SSR, the SSR card runs no GI.
// WebGPU first; the WebGL2 backend takes over where WebGPU fails.
import { makeScreenLight } from '../shared/screenlight-tsl.js';
import { startRenderer } from '../shared/backend.js';
import { buildStage } from './stage.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
const D = R + 'examples/jsm/tsl/display/';
// The camera sways 0.6 m each way, once in 12 s, while Play runs.
const SWAY = 0.6, PERIOD = 12;
const VIEWS = ['lit', 'shade', 'bounce', 'reflect'];
// The page rewrites its query later, so ?gl and ?gpu are read at load.
const SEARCH = location.search;

/**
 * Builds the screen light cards on a new canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 * @param {(r: { drawn: number }) => void} [onRead] Called twice a second while it plays.
 */
export async function lightBench(after, onRead) {
  const [THREE, TSL, { ssgi }, { ao }, { ssr }, { traa }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'),
    import(D + 'SSGINode.js'), import(D + 'GTAONode.js'), import(D + 'SSRNode.js'), import(D + 'TRAANode.js'),
  ]);
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, { antialias: false, search: SEARCH });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  // The page's canvas rule sets display, so hidden alone does not hide it.
  canvas.style.display = 'none';
  after.after(canvas);

  const scene = new THREE.Scene(), st = buildStage(THREE);
  scene.add(st.group);
  scene.background = st.background;
  scene.fog = st.fog;
  scene.environment = st.environment;
  scene.environmentIntensity = 0.4;
  // GI looks down the street; SSR looks along the water.
  const VIEW = { gi: st.views.street, ssr: st.views.water };
  let v0 = VIEW.gi;
  const camera = new THREE.PerspectiveCamera(v0.fov, 16 / 9, 0.1, 400);
  const side = new THREE.Vector3();
  const aim = id => {
    v0 = VIEW[id];
    camera.fov = v0.fov;
    camera.updateProjectionMatrix();
    side.subVectors(v0.target, v0.eye).cross(camera.up).normalize();
  };
  aim('gi');
  const sl = makeScreenLight(TSL, THREE, renderer, scene, camera, { ssgi, ao, ssr, traa });

  let simT = 0, raf = 0, playing = false, shown = false, lastNow = 0, drawn = 0, since = 0, hour = -1;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pose = () => {
    const s = reduced.matches ? 0 : Math.sin(simT * Math.PI * 2 / PERIOD) * SWAY;
    camera.position.copy(v0.eye).addScaledVector(side, s);
    camera.lookAt(v0.target);
  };
  const draw = () => { pose(); sl.render(); drawn++; };
  const run = now => {
    raf = 0;
    if (!playing || !shown || document.hidden) { lastNow = 0; return; }
    simT += lastNow ? Math.min(0.1, (now - lastNow) / 1000) : 0;
    lastNow = now;
    draw();
    if (!since) since = now;
    if (now - since >= 500) { onRead?.({ drawn: drawn * 1000 / (now - since) }); drawn = 0; since = now; }
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) raf = requestAnimationFrame(run); };
  document.addEventListener('visibilitychange', kick);
  // A still frame needs a few draws: the smoothing builds over frames.
  let settle = 0;
  const still = () => {
    if (!shown || playing) return;
    settle = 12;
    const step = () => { if (!shown || playing || settle-- <= 0) return; draw(); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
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
      still();
    },
    /**
     * Sets the card's values.
     * @param {'gi' | 'ssr'} id The card.
     * @param {Record<string, any>} v The card's values: call is the model; hour and show are scene knobs.
     * @param {number} cut The clean frame's share, left of the split.
     */
    set(id, v, cut) {
      if (VIEW[id] !== v0) aim(id);
      if (v.hour !== hour) { hour = v.hour; st.setHour(hour); }
      const knobs = Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === 'number'));
      sl.set({
        gi: id === 'gi' ? v.call : 'off', ssr: id === 'ssr' ? v.call : 'off',
        view: id === 'ssr' ? (v.show > 0.5 ? 'reflect' : 'lit') : VIEWS[Math.round(v.show ?? 0)] ?? 'lit', cut,
      }, id === 'gi' ? knobs : {}, id === 'ssr' ? knobs : {});
      still();
    },
    show(on) { const was = shown; shown = on; canvas.style.display = on ? '' : 'none'; if (on && !was) { lastNow = 0; still(); } kick(); },
    play(on) { playing = on; lastNow = 0; since = 0; drawn = 0; kick(); still(); },
    get playing() { return playing; },
  };
}
