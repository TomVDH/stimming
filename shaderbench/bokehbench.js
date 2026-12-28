// The Shader bench's Bokeh card on a plain lamp scene: shared/bokeh-tsl.ts.
// The card falls back on it when Albedo does not load.
// Albedo, the scene it opens on, is in albedobench.js.
// The page maps three 0.186.1 in a scope, apart from the bench's three 0.170.
// WebGPU first; the WebGL2 backend takes over where WebGPU fails.
// It draws on change only: the frame is still.
import { makeBokeh } from '../shared/bokeh-tsl.js';
import { startRenderer } from '../shared/backend.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// The page rewrites its query later, so ?gl and ?gpu are read at load.
const SEARCH = location.search;
// Lamp colours, linear and above 1: bright points open into discs.
const TINTS = [[9, 6.2, 3.2], [8, 7.4, 6.4], [3.4, 5.6, 9], [9, 2.6, 1.6], [2.6, 8, 4.2]];
// Two rows of posts run from the camera into the distance.
const POSTS = 14, GAP = 6, SIDE = 2.6, HEAD = 3.2;

/**
 * Builds the lamp scene: a dark ground and two rows of lamp posts.
 * @param {any} THREE
 * @returns {{ scene: any, heads: { mat: any, tint: number[], glow: any }[] }}
 */
function lampScene(THREE) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070c);
  scene.add(new THREE.HemisphereLight(0x2a3550, 0x0a0a0c, 1.2));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 200), new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.55 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -80;
  scene.add(ground);
  const pole = new THREE.CylinderGeometry(0.05, 0.07, HEAD, 8), ball = new THREE.SphereGeometry(0.16, 16, 12);
  const dark = new THREE.MeshStandardMaterial({ color: 0x30343c, roughness: 0.7 });
  const heads = [];
  for (let i = 0; i < POSTS * 2; i++) {
    const row = i % 2 ? 1 : -1, z = 1 - Math.floor(i / 2) * GAP - (row > 0 ? GAP / 2 : 0), tint = TINTS[i % TINTS.length];
    const post = new THREE.Mesh(pole, dark);
    post.position.set(row * SIDE, HEAD / 2, z);
    const mat = new THREE.MeshBasicMaterial();
    const head = new THREE.Mesh(ball, mat);
    head.position.set(row * SIDE, HEAD, z);
    // Each lamp lights the ground near its post.
    const glow = new THREE.PointLight(new THREE.Color(...tint).multiplyScalar(0.12), 30, 12, 2);
    glow.position.copy(head.position);
    scene.add(post, head, glow);
    heads.push({ mat, tint, glow });
  }
  return { scene, heads };
}

/**
 * Builds the Bokeh card on the frame's canvas.
 * @param {HTMLCanvasElement} host
 * @param {import('./frame.js').CardCtx} ctx
 */
export async function make(host, ctx) {
  const [THREE, TSL] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js')]);
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, { antialias: false, search: ctx.backend === 'webgl2' ? '?gl' : SEARCH, canvas: host });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // A failed WebGPU start swaps the canvas.
  const canvas = renderer.domElement;

  const { scene, heads } = lampScene(THREE);
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 400);
  camera.position.set(0, 1.7, 6);
  camera.lookAt(0, 2.2, -30);
  const bk = makeBokeh(TSL, THREE, renderer, scene, camera);

  let shown = false, lamp = NaN;
  const draw = () => { if (shown) bk.render(); };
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
     * @param {Record<string, number>} v Module roots, plus the scene knobs lamp and show.
     * @param {'off' | null} left The sharp frame, left of the split.
     * @param {number} split 0 to 1.
     */
    set(v, left, split) {
      const k = v.lamp ?? 1;
      if (k !== lamp) {
        lamp = k;
        for (const h of heads) { h.mat.color.setRGB(h.tint[0] * k, h.tint[1] * k, h.tint[2] * k); h.glow.intensity = 30 * k; }
      }
      bk.set({ ...v, cut: left === 'off' ? split : 0 });
      draw();
    },
    dispose() { renderer.dispose(); },
    // Two draws: the first one compiles.
    show(on) { const was = shown; shown = on; if (on && !was) { draw(); requestAnimationFrame(draw); } },
  };
}
