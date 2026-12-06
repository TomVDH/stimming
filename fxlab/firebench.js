// FX lab's Fire card: shared/fire.js on its own WebGPU canvas.
// The page maps three 0.186.1 in a scope, apart from the bench's three 0.170.
import { createFire } from '../shared/fire.js';
import { oklchRgb } from '../shared/stim.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// Fire's box and its default grid of 100 x 100 x 200 cells.
const SIZE = [12, 12, 24];
// The burner: a square of emitter points, as in Fire's block.
const HALF = 0.71, TOP = 1.3, FLOOR = 1.2;
// Fire's wood ramp: hot, middle, cool, smoke, as OKLCH.
const RAMP = [[0.93, 0.11, 95], [0.72, 0.19, 52], [0.6, 0.24, 30], [0.8, 0.03, 50]];
// One fixed step, at Fire's sim speed.
const STEP = 1.2 / 60;

/**
 * Builds the Fire card on a new canvas, placed after the bench canvas.
 * Resolves to null when the browser has no WebGPU.
 * @param {HTMLElement} after
 */
export async function fireBench(after) {
  if (!('gpu' in navigator)) return null;
  const [THREE, TSL, curl] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'),
    import(R + 'build/three.tsl.min.js'),
    import(R + 'examples/jsm/tsl/math/curlNoise.js'),
  ]);
  const renderer = new THREE.WebGPURenderer();
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 2;
  renderer.shadowMap.enabled = true;
  // The smoke casts its shadow through castShadowNode.
  renderer.shadowMap.transmitted = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  // The page's canvas rule sets display, so hidden alone does not hide it.
  canvas.style.display = 'none';
  after.after(canvas);
  const ok = (L, C, h, c = new THREE.Color()) => c.setRGB(...oklchRgb(L, C, h), THREE.SRGBColorSpace);

  const fire = createFire({ THREE, TSL, curl, renderer, size: SIZE });
  const u = fire.u;
  [u.startColor, u.midColor, u.endColor, u.smokeTint].forEach((x, i) => ok(...RAMP[i], x.value));
  const pts = [];
  for (let x = -HALF + 0.04; x <= HALF - 0.04; x += 0.06)
    for (let z = -HALF + 0.04; z <= HALF - 0.04; z += 0.06)
      for (let y = TOP - 0.1; y <= TOP + 0.36; y += 0.06) pts.push(x, y, z);
  fire.setEmitters(pts);

  const scene = new THREE.Scene();
  scene.background = ok(0.12, 0.02, 35);
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
  camera.position.set(5.4, 4.7, -10.8);
  camera.lookAt(0, 3.5, 0);
  let steps = 22;
  const vol = fire.volume({ steps });
  scene.add(vol.mesh, vol.shadowMesh);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: ok(0.15, 0.02, 40), roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR;
  floor.receiveShadow = true;
  scene.add(floor);
  // Fire's key light: behind the plume, so the smoke backlights.
  const key = new THREE.SpotLight(0xffffff, 1000);
  key.position.set(-4.5, 15.4, 9);
  key.angle = Math.PI / 5;
  key.penumbra = 1;
  key.decay = 2;
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 60;
  key.shadow.bias = -0.001;
  key.target.position.set(1, 0, 0);
  scene.add(key, key.target);
  u.lightPos.value = key.position;
  await fire.compile();

  let simT = 0, raf = 0, playing = false, shown = false;
  const run = () => {
    raf = 0;
    if (!playing || !shown || document.hidden) return;
    simT += STEP;
    u.time.value = simT;
    fire.step(STEP);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) raf = requestAnimationFrame(run); };
  document.addEventListener('visibilitychange', kick);
  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (w * h))));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = Math.min(72, Math.max(50, Math.atan(Math.tan(25 * Math.PI / 180) * 1.3 / camera.aspect) * 360 / Math.PI));
      camera.updateProjectionMatrix();
      if (shown) renderer.render(scene, camera);
    },
    /** Sets the knob values: fire.u scalars, and steps for the ray march. */
    set(v) {
      for (const [k, x] of Object.entries(v)) {
        if (k === 'steps') { if (x !== steps) { steps = x; fire.setSteps(x); } }
        else if (u[k] && typeof u[k].value === 'number') u[k].value = x;
      }
      if (shown && !playing) renderer.render(scene, camera);
    },
    show(on) { const was = shown; shown = on; canvas.style.display = on ? '' : 'none'; if (on && !was) renderer.render(scene, camera); kick(); },
    play(on) { playing = on; kick(); },
    get playing() { return playing; },
    /** Runs n steps with no frames between, then draws one: a still for reduced motion. */
    warm(n) { for (let i = 0; i < n; i++) { simT += STEP; u.time.value = simT; fire.step(STEP); } renderer.render(scene, camera); },
    clear() { fire.clear(); simT = 0; renderer.render(scene, camera); },
  };
}
