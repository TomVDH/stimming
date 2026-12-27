// The Shader bench's Volume noise card: one slice through the cube, on either backend.
// WebGPU draws shared/volnoise-tsl.ts: the baked atlas, or the noise itself at size 0.
// WebGL2 draws shared/volnoise.js through bench.js, with no finish over it.
// It draws on change only.
import { canWebGPU, forceGL } from '../shared/backend.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// The page rewrites its query later, so ?gl is read at load.
const SEARCH = location.search;
const CHANNELS = ['all', 'r', 'g', 'b'];

/** The slice on WebGL2: bench.js draws it. @param {HTMLCanvasElement} canvas @param {import('./frame.js').CardCtx} ctx */
async function webgl2(canvas, ctx) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;
  const b = await (await import('./bench.js')).bench(gl);
  return {
    backend: 'webgl2',
    size(w, h) { canvas.width = w; canvas.height = h; },
    // The slice is linear light: no glow, vignette, grain or tone curve, as WebGPU shows it.
    draw(v) { b.draw('noise', v, canvas.width, canvas.height, 0, { ...ctx.post('noise', v), glow: false, grade: false, output: false }); },
    dispose() {},
  };
}

/** The slice on WebGPU: volnoise-tsl.ts, the same panels as bench.js's noiseScene(). @param {HTMLCanvasElement} canvas */
async function webgpu(canvas) {
  const [THREE, T, { makeVolNoise, volAtNode }] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/volnoise-tsl.js')]);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  // The slice is linear light, with no tone curve over it.
  renderer.toneMapping = THREE.NoToneMapping;
  const { Fn, float, floor, min, mix, select, step, uniform, uv, vec2, vec3, vec4 } = T;
  const u = { res: uniform(new THREE.Vector2(1, 1)), slice: uniform(0.5), tiles: uniform(2), ch: uniform(0) };
  const volAt = volAtNode(T);
  /** @type {Map<number, { vol: any, quad: any, mat: any }>} One picture for each cube size; 0 is the noise itself. */
  const made = new Map();
  const picture = n => {
    const vol = n > 0 ? makeVolNoise(T, THREE, renderer, n) : null, mat = new THREE.MeshBasicNodeMaterial();
    mat.fragmentNode = Fn(() => {
      // QuadMesh's uv runs down the screen; the panels count from the foot.
      const asp = u.res.x.div(u.res.y), x = uv().x.mul(asp), y = uv().y.oneMinus();
      // A mask stands in for the branch: 1 with the three panels side by side.
      const all = float(1).sub(step(0.5, u.ch)), w = mix(asp, asp.div(3), all);
      const k = mix(u.ch.sub(1), min(floor(x.div(w)), 2), all), cx = x.sub(k.mul(w).mul(all));
      // A thin dark gap splits the three panels.
      const gap = all.mul(float(1).sub(step(0.004, cx).mul(step(cx, w.sub(0.004)))));
      const p = vec3(vec2(cx, y).mul(u.tiles), u.slice), s = vol ? vol.read(p) : volAt(p);
      const v = select(k.lessThan(0.5), s.r, select(k.lessThan(1.5), s.g, s.b));
      return vec4(vec3(v.mul(v)).mul(float(1).sub(gap)), 1);
    })();
    vol?.bake();
    return { vol, mat, quad: new THREE.QuadMesh(mat) };
  };
  return {
    backend: 'webgpu',
    size(w, h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); u.res.value.set(w, h); },
    draw(v) {
      const n = Math.round(v.size);
      if (!made.has(n)) made.set(n, picture(n));
      u.slice.value = v.slice;
      u.tiles.value = v.tiles;
      u.ch.value = Math.max(0, CHANNELS.indexOf(v.call));
      made.get(n).quad.render(renderer);
    },
    dispose() { for (const m of made.values()) { m.vol?.dispose(); m.mat.dispose(); } renderer.dispose(); },
  };
}

/**
 * Builds the slice on the frame's canvas: WebGPU first, WebGL2 where the card or the page asks, or WebGPU is absent.
 * @param {HTMLCanvasElement} canvas
 * @param {import('./frame.js').CardCtx} ctx
 */
export async function make(canvas, ctx) {
  const gpu = ctx.backend !== 'webgl2' && !forceGL(SEARCH, navigator.userAgent) && await canWebGPU();
  const G = (gpu && await webgpu(canvas)) || await webgl2(canvas, ctx);
  if (!G) return null;
  let shown = false, vals = { size: 64, slice: 0.5, tiles: 2, call: 'all' };
  const draw = () => { if (shown) G.draw(vals); };
  return {
    backend: G.backend,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      G.size(Math.round(w * dpr), Math.round(h * dpr));
      draw();
    },
    /** Sets the knob values. */
    set(v) { vals = { ...vals, ...v }; draw(); },
    show(on) { shown = on; draw(); },
    dispose() { G.dispose(); },
  };
}
