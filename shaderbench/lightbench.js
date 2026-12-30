// The Shader bench's Screen-space GI and reflections card: shared/screenlight-tsl.js in a test room.
// The page maps three 0.186.1 in a scope, apart from the bench's three 0.170.
// WebGPU first; the WebGL2 backend takes over where WebGPU fails.
import { makeScreenLight } from '../shared/screenlight-tsl.js';
import { startRenderer } from '../shared/backend.js';
import { buildRoom } from './lightroom.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
const D = R + 'examples/jsm/tsl/display/';
// The camera sways 0.6 m each way, once in 12 s, while Play runs.
const SWAY = 0.6, PERIOD = 12;
// The scene pass's targets, in bytes a pixel, with SSGI and reflections on.
const BYTES = 40;
const OUTPUTS = ['lit', 'shade', 'bounce', 'reflect'], VIEWS = ['gi', 'ssr'];
// The page rewrites its query later, so ?gl and ?gpu are read at load.
const SEARCH = location.search;

/**
 * Builds the card on the frame's canvas.
 * @param {HTMLCanvasElement} host
 * @param {import('./frame.js').CardCtx} ctx Its read() runs twice a second on Play.
 */
export async function make(host, ctx) {
  const [THREE, TSL, { ssgi }, { ao }, { ssr }, { traa }, { denoise }, { temporalReproject }, { recurrentDenoise }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'),
    import(D + 'SSGINode.js'), import(D + 'GTAONode.js'), import(D + 'SSRNode.js'), import(D + 'TRAANode.js'), import(D + 'DenoiseNode.js'), import(D + 'TemporalReprojectNode.js'), import(D + 'RecurrentDenoiseNode.js'),
  ]);
  // SSGI with reflections writes 40 bytes a pixel; WebGPU gives 32 unless asked.
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
  const wide = (adapter?.limits.maxColorAttachmentBytesPerSample ?? 0) >= BYTES;
  // An adapter without the room draws on WebGL2.
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, {
    antialias: false, search: ctx.backend === 'webgl2' || !wide ? '?gl' : SEARCH, canvas: host,
    ...(wide && { requiredLimits: { maxColorAttachmentBytesPerSample: BYTES } }),
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  // A failed WebGPU start swaps the canvas.
  const canvas = renderer.domElement;

  // Any scene with group, background, views, movables, bounds, light() and floorLook() drops in here.
  const scene = new THREE.Scene(), st = buildRoom(THREE);
  scene.add(st.group);
  scene.background = st.background;
  const VIEW = { gi: st.views.gi, ssr: st.views.ssr };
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
  const sl = makeScreenLight(TSL, THREE, renderer, scene, camera, { ssgi, ao, ssr, traa, denoise, temporalReproject, recurrentDenoise });

  let simT = 0, raf = 0, playing = false, shown = false, lastNow = 0, drawn = 0, since = 0;
  // Zoom scales the eye's distance from the target; the wheel sets it.
  let zoom = 1;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pose = () => {
    const s = reduced.matches ? 0 : Math.sin(simT * Math.PI * 2 / PERIOD) * SWAY;
    camera.position.subVectors(v0.eye, v0.target).multiplyScalar(zoom).add(v0.target).addScaledVector(side, s);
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
    if (now - since >= 500) { ctx.read({ drawn: drawn * 1000 / (now - since) }); drawn = 0; since = now; }
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) raf = requestAnimationFrame(run); };
  document.addEventListener('visibilitychange', kick);
  // A still frame needs many draws: the smoothing builds over frames.
  let settle = 0;
  const still = () => {
    if (!shown || playing) return;
    settle = 48;
    const step = () => { if (!shown || playing || settle-- <= 0) return; draw(); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  // Drag a ball or a box across the floor; the wheel zooms.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), grab = new THREE.Vector3();
  let held = null;
  const aimRay = e => {
    const b = canvas.getBoundingClientRect();
    ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  };
  canvas.addEventListener('pointerdown', e => {
    aimRay(e);
    const o = ray.intersectObjects(st.movables, false)[0];
    if (!o) return;
    held = o.object;
    // The drag plane runs level through the grab point.
    ground.constant = -o.point.y;
    grab.subVectors(held.position, o.point);
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
    e.stopPropagation();
  });
  canvas.addEventListener('pointermove', e => {
    if (!held) {
      aimRay(e);
      canvas.style.cursor = ray.intersectObjects(st.movables, false).length ? 'grab' : '';
      return;
    }
    aimRay(e);
    if (!ray.ray.intersectPlane(ground, hit)) return;
    const { x0, x1, z0, z1 } = st.bounds;
    held.position.x = Math.min(x1, Math.max(x0, hit.x + grab.x));
    held.position.z = Math.min(z1, Math.max(z0, hit.z + grab.z));
    if (!playing) draw();
    e.stopPropagation();
  });
  const drop = e => { if (!held) return; held = null; canvas.style.cursor = ''; canvas.releasePointerCapture?.(e.pointerId); still(); };
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoom = Math.min(1.5, Math.max(0.5, zoom * Math.exp(e.deltaY * 0.001)));
    still();
  }, { passive: false });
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
     * @param {Record<string, any>} v The card's values: gi and ssr are the models.
     * @param {'off' | null} left The frame with no screen light, left of the split.
     * @param {number} split 0 to 1.
     */
    set(v, left, split) {
      const cut = left === 'off' ? split : 0, id = VIEWS[Math.round(v.view ?? 0)];
      if (VIEW[id] !== v0) aim(id);
      st.light(v.sun ?? 1, v.lamp ?? 1);
      st.floorLook(v.floorMetal ?? 0, v.floorRough ?? 0.08);
      const knobs = Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === 'number'));
      sl.set({
        gi: v.gi, ssr: v.ssr, view: OUTPUTS[Math.round(v.show ?? 0)] ?? 'lit', cut,
      }, knobs, knobs);
      still();
    },
    dispose() { document.removeEventListener('visibilitychange', kick); renderer.dispose(); },
    show(on) { const was = shown; shown = on; if (on && !was) { lastNow = 0; still(); } kick(); },
    play(on) { playing = on; lastNow = 0; since = 0; drawn = 0; kick(); still(); },
    get playing() { return playing; },
    splits: ['off'],
  };
}
