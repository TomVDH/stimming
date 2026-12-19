// Load probe: one toy in an iframe, with its load split by cause.
// It runs from any page of the same origin, in a visible or a hidden tab.
// It patches the toy's window before the toy's modules run.
// Plan: docs/plans/fast/bench.md, Task A2.

import { fetchText } from './net.js';

const TIMED = {
  // Calls that wait for the driver to finish a compile or a link.
  link: ['getShaderParameter', 'getUniformLocation', 'getActiveUniform', 'getAttribLocation', 'getActiveAttrib', 'useProgram', 'getProgramInfoLog', 'getShaderInfoLog', 'getUniformBlockIndex', 'getActiveUniforms'],
  draw: ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements'],
  read: ['readPixels', 'finish', 'getError', 'clientWaitSync', 'getBufferSubData', 'checkFramebufferStatus'],
  tex: ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'generateMipmap', 'bufferData', 'bufferSubData', 'texStorage2D', 'texStorage3D'],
};
const COMPLETION_STATUS = 0x91b1, LINK_STATUS = 0x8b82;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// A message task is not throttled in a hidden tab.
const task = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

// A hidden tab fires no frames and no observers. Timers stand in for both.
function clock(w) {
  let n = 1;
  const live = new Map();
  w.requestAnimationFrame = cb => { const k = n++; live.set(k, w.setTimeout(() => { live.delete(k); cb(w.performance.now()); }, 16)); return k; };
  w.cancelAnimationFrame = k => { w.clearTimeout(live.get(k)); live.delete(k); };
  w.requestIdleCallback = cb => w.setTimeout(() => cb({ didTimeout: false, timeRemaining: () => 20 }), 1);
  w.IntersectionObserver = class {
    constructor(cb) { this.cb = cb; }
    observe(target) { w.setTimeout(() => this.cb([{ isIntersecting: true, intersectionRatio: 1, target, boundingClientRect: target.getBoundingClientRect() }], this), 0); }
    unobserve() {}
    disconnect() {}
  };
  w.ResizeObserver = class {
    constructor(cb) { this.cb = cb; }
    observe(target) { w.setTimeout(() => { const r = target.getBoundingClientRect(), b = [{ inlineSize: r.width, blockSize: r.height }]; this.cb([{ target, contentRect: r, contentBoxSize: b, borderBoxSize: b }], this); }, 0); }
    unobserve() {}
    disconnect() {}
  };
}

// Counts the time in driver calls. A cold run adds a new comment to each shader, so no cache matches.
function gpu(w, o, cold, open) {
  const now = () => w.performance.now();
  const bust = `\n// ${Math.random().toString(36).slice(2)}${Date.now()}`;
  const source = text => { const kb = text.length / 1024; o.srcKB += kb; o.srcMax = Math.max(o.srcMax, kb); };
  const began = () => { o.linkStart ??= Math.round(now()); };
  for (const G of [w.WebGL2RenderingContext?.prototype, w.WebGLRenderingContext?.prototype]) {
    if (!G) continue;
    for (const [key, names] of Object.entries(TIMED)) for (const name of names) {
      const fn = G[name];
      if (fn) G[name] = function (...a) { const t = now(); try { return fn.apply(this, a); } finally { if (open()) o[key] += now() - t; } };
    }
    const status = G.getProgramParameter, src = G.shaderSource, link = G.linkProgram;
    G.getProgramParameter = function (p, k) {
      const t = now(), v = status.call(this, p, k), e = now();
      if (open()) { o.link += e - t; if (v === true && (k === COMPLETION_STATUS || k === LINK_STATUS)) o.linkEnd = Math.round(e); }
      return v;
    };
    G.shaderSource = function (s, text) { if (open()) source(text); return src.call(this, s, cold ? text + bust : text); };
    G.linkProgram = function (p) { if (open()) { o.programs++; began(); } return link.call(this, p); };
  }
  const D = w.GPUDevice?.prototype;
  if (!D) return;
  const mod = D.createShaderModule;
  D.createShaderModule = function (d) { if (open()) source(d.code); return mod.call(this, cold ? { ...d, code: d.code + bust } : d); };
  for (const name of ['createRenderPipelineAsync', 'createComputePipelineAsync', 'createRenderPipeline', 'createComputePipeline']) {
    const fn = D[name];
    D[name] = function (d) {
      if (open()) { o.programs++; began(); }
      const r = fn.call(this, d), end = () => { if (open()) o.linkEnd = Math.round(now()); };
      r?.then ? r.then(end, () => {}) : end();
      return r;
    };
  }
}

/**
 * Loads one toy and returns its row.
 * @param {string} id  The toy's folder.
 * @param {{ cold?: boolean, cap?: number, query?: string, base?: string, width?: number, height?: number }} [options]
 */
export async function probe(id, { cold = true, cap = 45000, query = '', base = '/', width = 1024, height = 768 } = {}) {
  const url = new URL(`${base}${id}/${query}`, location.origin).href;
  const o = { id, cold, libs: null, build: null, ff: null, link: 0, draw: 0, read: 0, tex: 0, programs: 0, srcKB: 0, srcMax: 0, linkStart: null, linkEnd: null, block: 0, blockMax: 0, assetEnd: 0, kb: 0, n: 0, remote: 0, big: [], fail: false, errors: [] };
  const f = document.createElement('iframe');
  f.style.cssText = `position:fixed;inset:0;width:${width}px;height:${height}px;border:0`;
  f.src = url;
  document.body.append(f);
  const t0 = performance.now();
  let w = null, over = false;
  while (performance.now() - t0 < 5000) {
    const c = f.contentWindow;
    try { if (c?.location.href.startsWith(url) && c.document.documentElement) { w = c; break; } } catch { /* not there yet */ }
    await task();
  }
  if (!w) { f.remove(); o.errors.push('no page'); return o; }
  clock(w);
  gpu(w, o, cold, () => !over);
  w.addEventListener('error', e => o.errors.push(String(e.message).slice(0, 120)));
  w.addEventListener('unhandledrejection', e => o.errors.push(`rejected: ${String(e.reason).slice(0, 120)}`));
  // A late timer shows a blocked main thread.
  let last = performance.now();
  const beat = setInterval(() => { const n = performance.now(), d = n - last; last = n; if (d > 60) { o.block += d; o.blockMax = Math.max(o.blockMax, d); } }, 10);
  const mark = name => w.performance.getEntriesByName(`stim:${name}`)[0]?.startTime ?? null;
  while (performance.now() - t0 < cap && mark('first-frame') === null) await sleep(20);
  over = true;
  clearInterval(beat);
  o.libs = mark('libs'); o.build = mark('build'); o.ff = mark('first-frame');
  const end = o.ff ?? Infinity, res = w.performance.getEntriesByType('resource').filter(r => r.startTime < end);
  const own = res.filter(r => r.name.startsWith(location.origin));
  const assets = own.filter(r => !/(\.(js|css|json|woff2|svg|html)|\/)$/.test(r.name.split('?')[0]));
  o.n = res.length;
  o.remote = res.length - own.length;
  o.kb = own.reduce((a, r) => a + r.decodedBodySize, 0) / 1024;
  o.assetEnd = Math.max(0, ...assets.map(r => r.responseEnd));
  o.big = own.filter(r => r.decodedBodySize > 150e3).sort((a, b) => b.decodedBodySize - a.decodedBodySize).slice(0, 3).map(r => `${r.name.split('/').slice(-2).join('/')}:${Math.round(r.decodedBodySize / 1024)}`);
  o.fail = [...w.document.querySelectorAll('.fail')].some(e => !e.hidden && w.getComputedStyle(e).display !== 'none');
  for (const k in o) if (typeof o[k] === 'number') o[k] = Math.round(o[k]);
  o.errors = o.errors.slice(0, 2);
  // An empty page first, so the toy frees its GPU context.
  f.src = 'about:blank';
  await sleep(200);
  f.remove();
  return o;
}

// The vertex shader of Meshball's ball program, frozen with reference.glsl.
const REF_VS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
let refFragment = null;

// Loads the fragment shader once. Throws when the file does not load.
export async function loadReference() {
  refFragment ??= await fetchText(fetch.bind(globalThis), new URL('./reference.glsl', import.meta.url).href);
}

/**
 * Times one fixed program on a fresh WebGL2 context, in whole milliseconds.
 * A busy PC makes it slower. Returns null when WebGL2 or the link fails.
 */
export async function reference() {
  await loadReference();
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return null;
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const lose = gl.getExtension('WEBGL_lose_context');
  try {
    const mk = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); return s; };
    // A new comment each time misses the browser's shader cache.
    const bust = `\n// ${Math.random().toString(36).slice(2)}${Date.now()}`;
    const p = gl.createProgram();
    const t0 = performance.now();
    const vs = mk(gl.VERTEX_SHADER, REF_VS), fs = mk(gl.FRAGMENT_SHADER, refFragment + bust);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.compileShader(vs);
    gl.compileShader(fs);
    gl.linkProgram(p);
    // A message task is not throttled in a hidden tab.
    if (par) while (!gl.getProgramParameter(p, COMPLETION_STATUS) && performance.now() - t0 < 30000) await task();
    const ok = gl.getProgramParameter(p, LINK_STATUS);
    const ms = Math.round(performance.now() - t0);
    return ok ? ms : null;
  } finally {
    lose?.loseContext();
  }
}

export const COLUMNS = ['id', 'cold', 'ff', 'libs', 'build', 'linkStart', 'linkEnd', 'link', 'draw', 'read', 'tex', 'programs', 'srcMax', 'srcKB', 'block', 'blockMax', 'assetEnd', 'kb', 'n', 'remote', 'fail', 'ref', 'noisy'];
// One row of the run file: tab-separated, in the order of COLUMNS. An empty cell is null.
export const line = o => COLUMNS.map(k => (o[k] === true ? 1 : o[k] === false ? 0 : o[k] ?? '')).join('\t');
