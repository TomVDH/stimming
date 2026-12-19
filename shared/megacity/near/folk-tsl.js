// @ts-check
// Megacity near kit: the figures of folk.js on WebGPURenderer.
// One texture holds the same 41 scenes in the same cells.
// The functions come from folk-tsl-fns.js, which rooms-tsl.gen.mjs writes.
import { GLOBALS, folkFns } from './folk-tsl-fns.js';
import { parts, maker } from './tsl-parts.js';

const COLS = 8, ROWS = 6, CELL = 512;

/**
 * Makes the figures' texture. It stays empty, with nobody in it, until `start` ends.
 * @param {any} THREE three/webgpu
 * @param {any} T three/tsl
 * @param {any} renderer A started WebGPURenderer, on either backend.
 */
export function makeFolkGpu(THREE, T, renderer) {
  const target = new THREE.RenderTarget(COLS * CELL, ROWS * CELL, { format: THREE.RGFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const uT = T.uniform(0), uRow = T.uniform(0), uRows = T.uniform(ROWS);
  const { global, ret, call, pick } = parts(THREE, T);
  /** @type {Record<string, any>} */
  const G = {};
  for (const [n, type, count] of GLOBALS) G[n] = global(type, n, count);
  const material = new THREE.NodeMaterial();
  material.name = 'folk-bake';
  material.depthTest = material.depthWrite = material.toneMapped = material.fog = false;
  // The quad covers only the rows that redraw.
  const at = T.vec2(T.uv().x, uRow.add(T.uv().y.mul(uRows)).div(ROWS));
  const vAt = T.varying(at, 'vFolk');
  // A target's first texel row is its top, so the quad goes in upside down, back to front.
  material.side = THREE.DoubleSide;
  material.vertexNode = T.vec4(at.x.mul(2).sub(1), T.float(1).sub(at.y.mul(2)), 0, 1);
  material.fragmentNode = T.Fn(() => {
    const { folkAt } = folkFns(T, { uT }, G, maker(T, call), ret, pick);
    G.vUv.assign(vAt);
    return folkAt();
  })();
  const geometry = new THREE.PlaneGeometry(2, 2), mesh = new THREE.Mesh(geometry, material), scene = new THREE.Scene(), eye = new THREE.OrthographicCamera();
  mesh.frustumCulled = false;
  scene.add(mesh);
  let row = 0, live = false, gone = false;
  // Runs one job on the target and puts the renderer back.
  const on = job => {
    const was = renderer.getRenderTarget(), clear = renderer.autoClear;
    renderer.setRenderTarget(target);
    // A clear wipes the whole target, not only the rows.
    renderer.autoClear = false;
    const r = job();
    renderer.setRenderTarget(was);
    renderer.autoClear = clear;
    return r;
  };
  const draw = (t, from, rows) => { uT.value = t; uRow.value = from; uRows.value = rows; on(() => renderer.render(scene, eye)); };
  on(() => renderer.clear());
  return {
    texture: target.texture,
    /** Compiles off the main thread, then draws every figure. @param {number} [t] Seconds. */
    async start(t = 0) { await on(() => renderer.compileAsync(scene, eye)); if (gone) return; live = true; draw(t, 0, ROWS); },
    /** Moves the next rows of figures on. @param {number} t Seconds. @param {number} [rows] */
    step(t, rows = 2) { if (!live) return; draw(t, row, rows); row = (row + rows) % ROWS; },
    dispose() { gone = true; live = false; target.dispose(); geometry.dispose(); material.dispose(); },
  };
}
