import { Mesh, MeshStandardMaterial, type Material } from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import { composer, draw, renderer, scene } from './view/render.ts';
import { camera } from './view/camera.ts';
import { drawAtlas } from './view/atlas.ts';
import { sets } from './world/sets.ts';
import { step } from './loop.ts';

/* ---------- the QA hook: ?qa times a frame and its parts on the GPU ---------- */
// The timer works in a hidden tab, where frame rates say nothing.
type Part = 'frame' | 'atlas' | 'scene' | 'post';
const RUNS: Record<Part, () => void> = {
  frame: draw,
  atlas: drawAtlas,
  // The scene alone goes straight to the canvas, with no post.
  scene: () => { renderer.setRenderTarget(null); renderer.render(scene, camera); },
  post: () => composer.render(),
};
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
// Times n runs of one part; it gives the median and the minimum in ms.
async function gpu(part: Part = 'frame', n = 30) {
  const gl = renderer.getContext() as WebGL2RenderingContext, ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!ext) return 'no timer';
  const run = RUNS[part], list: WebGLQuery[] = [];
  run();
  for (let i = 0; i < n; i++) {
    const q = gl.createQuery() as WebGLQuery;
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    run();
    gl.endQuery(ext.TIME_ELAPSED_EXT);
    gl.flush();
    list.push(q);
    await wait(20);
  }
  // A hidden tab can leave queries pending, so each gets time to land.
  const ready = (q: WebGLQuery) => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE);
  for (let k = 0; k < 300 && !list.every(ready); k++) await wait(20);
  if (gl.getParameter(ext.GPU_DISJOINT_EXT)) return 'disjoint';
  const ms = list.filter(ready).map(q => gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6).sort((a, b) => a - b);
  list.forEach(q => gl.deleteQuery(q));
  const px = renderer.domElement.width * renderer.domElement.height;
  return { part, n: ms.length, med: +ms[ms.length >> 1].toFixed(2), min: +ms[0].toFixed(2), mpx: +(px / 1e6).toFixed(2) };
}
// The scene's size in draws and triangles, after one plain render.
function count() {
  RUNS.scene();
  const { calls, triangles } = renderer.info.render;
  return { calls, triangles };
}

// CPU time of n steps and draws, as the loop runs them; the GPU waits after each.
function cpu(n = 60) {
  const gl = renderer.getContext(), st: number[] = [], dr: number[] = [];
  let now = performance.now();
  for (let i = 0; i < n; i++) {
    now += 1000 / 60;
    let t = performance.now();
    step(1 / 60, now);
    st.push(performance.now() - t);
    t = performance.now();
    draw();
    dr.push(performance.now() - t);
    gl.finish();
  }
  const med = (a: number[]) => +a.sort((p, q) => p - q)[a.length >> 1].toFixed(2);
  return { step: med(st), draw: med(dr) };
}
// Triangles by top-level object, the largest first.
function tris() {
  const out: Record<string, number> = {};
  for (const o of scene.children) {
    let t = 0;
    o.traverse(m => { if (m instanceof Mesh && m.visible) { const g = m.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    const k = o.name || o.type;
    out[k] = (out[k] || 0) + t;
  }
  return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 8);
}

/* ---------- switches for the cost split ---------- */
const bloom = (on: boolean) => { composer.passes[1].enabled = on; };
// The scene targets rebuild at the new sample count.
function msaa(n: number) {
  for (const rt of [composer.renderTarget1, composer.renderTarget2]) {
    rt.samples = n;
    rt.dispose();
  }
}
// One resolve: a copy moves the smoothed scene into a plain target before bloom.
let copy: ShaderPass | null = null;
function resolveFirst(on: boolean) {
  if (on === !!copy) return;
  if (copy) composer.removePass(copy);
  copy = on ? new ShaderPass(CopyShader) : null;
  if (copy) composer.insertPass(copy, 1);
  composer.renderTarget2.samples = on ? 0 : 4;
  composer.renderTarget2.dispose();
  // The scene must render into the smoothed target.
  if (composer.readBuffer.samples === 0) composer.swapBuffers();
  return composer.readBuffer.samples;
}
// Plain sets swap every case part to one plain material.
const plain = new MeshStandardMaterial({ color: 0x555566, roughness: 0.5 }), kept = new Map<Mesh, Material>();
function plainSets(on: boolean) {
  for (const s of sets) s.group.traverse(o => {
    if (!(o instanceof Mesh) || !(o.material instanceof MeshStandardMaterial) || o.material === plain) {
      if (!on && o instanceof Mesh && kept.has(o)) o.material = kept.get(o) as Material;
      return;
    }
    if (on) { kept.set(o, o.material); o.material = plain; }
  });
  if (!on) kept.clear();
}

if (new URLSearchParams(location.search).has('qa')) Object.assign(window, { __qa: { gpu, cpu, count, tris, bloom, msaa, plainSets, resolveFirst } });
