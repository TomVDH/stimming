// FX lab's Film card: shared/film.js on its own WebGPU canvas.
// The page maps three 0.186.1 in a scope, apart from the bench's three 0.170.
// Two Films read one frame: the left of the split runs a look, the right runs the knobs.
import { FILM, filmDue } from '../shared/film.js';
import { makeFilm } from '../shared/film-tsl.js';
import { oklchRgb } from '../shared/stim.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// Pillars on a dark yard: thin, high contrast, at many depths, so the move shows.
const ROWS = [-4, -7, -11, -16, -22, -30, -40], SIDES = [-5.5, -2.8, 2.8, 5.5];
// The camera sweeps 55 degrees each way and strafes 3 m, once in 14 s at speed 1.
const SWEEP = 0.96, STRAFE = 3, PERIOD = 14;

/**
 * Builds the Film card on a new canvas, placed after the bench canvas.
 * Resolves to null when the browser has no WebGPU.
 * @param {HTMLElement} after
 * @param {(r: { drawn: number }) => void} [onRead] Called twice a second while it plays.
 */
export async function filmBench(after, onRead) {
  if (!('gpu' in navigator)) return null;
  const [THREE, TSL] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js')]);
  const renderer = new THREE.WebGPURenderer();
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  const canvas = renderer.domElement;
  // The page's canvas rule sets display, so hidden alone does not hide it.
  canvas.style.display = 'none';
  after.after(canvas);
  const ok = (L, C, h, k = 1) => new THREE.Color().setRGB(...oklchRgb(L, C, h), THREE.SRGBColorSpace).multiplyScalar(k);

  const scene = new THREE.Scene();
  scene.background = ok(0.14, 0.02, 265);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ color: ok(0.2, 0.01, 260) }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  scene.add(ground);
  const grid = new THREE.GridHelper(300, 150, ok(0.45, 0.04, 250), ok(0.3, 0.03, 255));
  grid.position.y = 0.01;
  scene.add(grid);
  const white = new THREE.MeshBasicMaterial({ color: ok(0.9, 0.01, 90) });
  const cap = [new THREE.MeshBasicMaterial({ color: ok(0.8, 0.15, 60) }), new THREE.MeshBasicMaterial({ color: ok(0.8, 0.12, 200) })];
  const post = new THREE.BoxGeometry(0.28, 3.4, 0.28), tip = new THREE.BoxGeometry(0.4, 0.4, 0.4);
  ROWS.forEach((z, i) => SIDES.forEach((x, j) => {
    const p = new THREE.Mesh(post, white), c = new THREE.Mesh(tip, cap[(i + j) % 2]);
    p.position.set(x + ((i * 7) % 3 - 1) * 0.6, 1.7, z);
    c.position.set(p.position.x, 3.6, z);
    scene.add(p, c);
  }));
  // A bright ball on a ring: it moves on its own, so only the blend shows it.
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 16), new THREE.MeshBasicMaterial({ color: ok(0.97, 0.06, 90) }));
  scene.add(ball);
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 400);
  camera.position.set(0, 1.6, 0);

  const scenePass = TSL.pass(scene, camera);
  const frame = new THREE.RenderPipeline(renderer, TSL.renderOutput(scenePass));
  frame.outputColorTransform = false;
  const depth = scenePass.getTextureNode('depth');
  const A = makeFilm(TSL, THREE, renderer, { camera, depth });
  const B = makeFilm(TSL, THREE, renderer, { camera, depth, input: A.frame() });
  A.set({ ...FILM });
  // The split: pixels left of it take the A look, the rest take the knobs.
  const cut = TSL.uniform(0);
  const both = new THREE.RenderPipeline(renderer, TSL.vec4(TSL.mix(B.shown.sample(TSL.uv()).rgb, A.shown.sample(TSL.uv()).rgb, TSL.step(TSL.uv().x, cut)), 1));
  both.outputColorTransform = false;

  let look = { ...FILM }, versus = null, at = 0, lastA = 0, lastB = 0, speed = 1;
  let simT = 0, raf = 0, playing = false, shown = false, lastNow = 0, drawn = 0, since = 0;
  const pose = () => {
    const a = simT * Math.PI * 2 / PERIOD;
    camera.position.set(Math.sin(a * 0.5) * STRAFE, 1.6, 0);
    camera.rotation.set(0, Math.sin(a) * SWEEP, 0);
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    ball.position.set(Math.cos(a * 3) * 2.2, 1.6 + Math.sin(a * 3) * 0.5, -9 + Math.sin(a * 3) * 0.1);
  };
  // One frame of the lab: draws the scene when either Film is due, then both halves.
  const draw = now => {
    pose();
    const dueA = versus && filmDue(now, lastA, versus.fps), dueB = filmDue(now, lastB, look.fps);
    if (dueA || dueB) {
      renderer.setRenderTarget(A.frame());
      B.frame();
      frame.render();
      renderer.setRenderTarget(null);
      if (dueA) { A.render(now, false); lastA = now; }
      if (dueB) { B.render(now, false); lastB = now; drawn++; }
    }
    cut.value = versus ? at : 0;
    both.render();
  };
  const run = now => {
    raf = 0;
    if (!playing || !shown || document.hidden) { lastNow = 0; return; }
    simT += lastNow ? Math.min(0.1, (now - lastNow) / 1000) * speed : 0;
    lastNow = now;
    draw(now);
    if (!since) since = now;
    if (now - since >= 500) { onRead?.({ drawn: drawn * 1000 / (now - since) }); drawn = 0; since = now; }
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) raf = requestAnimationFrame(run); };
  // A held frame must not trail into the next one, and a pause keeps the last frame.
  document.addEventListener('visibilitychange', () => { A.reset(); B.reset(); kick(); });
  const still = () => { if (shown && !playing) { A.reset(); B.reset(); lastA = lastB = 0; draw(performance.now()); } };
  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (w * h))));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      still();
    },
    /**
     * Sets the knobs, the look on the left (null for none), and where the split stands, 0 to 1.
     * @param {{ fps: number, blend: number, shutter: number, speed: number }} v
     * @param {{ fps: number, blend: number, shutter: number } | null} vs
     * @param {number} split
     */
    set(v, vs, split) {
      const { speed: s, ...next } = v;
      speed = s;
      look = next;
      B.set(next);
      versus = vs;
      if (vs) A.set(vs);
      at = split;
      still();
    },
    show(on) { const was = shown; shown = on; canvas.style.display = on ? '' : 'none'; if (on && !was) { lastNow = 0; still(); } kick(); },
    play(on) { playing = on; lastNow = 0; since = 0; drawn = 0; kick(); },
    get playing() { return playing; },
  };
}
