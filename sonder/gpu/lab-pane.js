// @ts-check
// Sonder lab: the camera's wet pane as TSL beside the WebGL original.
// The original is createWetGlassSim on raw WebGL2; no second page is needed.
// Both sides get the same frame, the same weather and the same random run.
// Query: ?gl forces WebGL2 on the TSL side, ?size=<width>, ?steps=<frames>, ?wind=<m/s>, ?fog=, ?rain=, ?lod.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { createWetGlassSim } from '../../shared/wetglass-sim.js';
import { makePane } from './pane.js';
import { PANE } from '../wetpane.js';

const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? Number(q.get(k)) : d);
const W = num('size', 640), H = Math.round(W * 9 / 16), steps = num('steps', 240);
const weather = { rain: num('rain', 1), wind: num('wind', 8), fog: num('fog', 0.5) };
const $ = id => /** @type {any} */ (document.getElementById(id));
const HAZE = [0.02, 0.018, 0.024];

// A seeded random run for one side's drops.
function seeded() {
  let s = 12345;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
function sim() {
  const rnd = seeded(), was = Math.random;
  Math.random = rnd;
  const s = createWetGlassSim({ haze: HAZE });
  Math.random = was;
  // Only the sim draws from this run; three takes its ids elsewhere.
  for (const k of ['alloc', 'seed', 'advance']) {
    const f = s[k];
    s[k] = (...a) => { const was = Math.random; Math.random = rnd; try { return f(...a); } finally { Math.random = was; } };
  }
  return s;
}

// The test frame: a dark facade with lit windows, as bytes, top row first.
function frameBytes() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')), rnd = seeded();
  g.fillStyle = '#141826';
  g.fillRect(0, 0, W, H);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) {
    const v = rnd();
    g.fillStyle = v > 0.7 ? '#ffc878' : v > 0.55 ? '#8fb4ff' : '#05070c';
    g.fillRect(x * W / 12 + 6, y * H / 8 + 6, W / 12 - 12, H / 8 - 14);
  }
  return new Uint8Array(g.getImageData(0, 0, W, H).data.buffer);
}

/** The original: the sim on its own WebGL2 canvas, with the soft copy of wetPanePass(). */
function original(canvas, bytes) {
  canvas.width = W; canvas.height = H;
  const gl = /** @type {WebGL2RenderingContext} */ (canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false }));
  const tex = (w, h, data) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  // GL reads row 0 at the bottom, so the rows turn over.
  const up = new Uint8Array(bytes.length);
  for (let y = 0; y < H; y++) up.set(bytes.subarray(y * W * 4, (y + 1) * W * 4), (H - 1 - y) * W * 4);
  const sharp = tex(W, H, up), sw = Math.ceil(W / 4), sh = Math.ceil(H / 4), soft = tex(sw, sh, null);
  const sfb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, sfb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, soft, 0);
  const prog = /** @type {WebGLProgram} */ (gl.createProgram());
  for (const [type, src] of /** @type {const} */ ([
    [gl.VERTEX_SHADER, '#version 300 es\nout vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.0-1.0,0,1);}'],
    [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;uniform sampler2D s;in vec2 v;out vec4 o;void main(){vec2 t=vec2(${1 / W},${1 / H});o=vec4((texture(s,v-t).rgb+texture(s,v+vec2(t.x,-t.y)).rgb+texture(s,v+vec2(-t.x,t.y)).rgb+texture(s,v+t).rgb)*0.25,1);}`]])) {
    const s = /** @type {WebGLShader} */ (gl.createShader(type));
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.viewport(0, 0, sw, sh);
  gl.bindTexture(gl.TEXTURE_2D, sharp);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  // ?lod reads the frame at level 0, as the TSL side does.
  if (q.has('lod')) {
    const src = gl.shaderSource.bind(gl);
    gl.shaderSource = (s, c) => src(s, c.replace(/texture\((uSharp|uSoft), (uv \+ dl \* [0-9.]+|luv|ruv)\)/g, 'textureLod($1, $2, 0.0)'));
  }
  const pane = sim();
  pane.init(gl);
  pane.finish();
  let seededOnce = false;
  return (dt, w) => {
    const d = { rain: w.rain * PANE.rain * 45, mist: w.rain * PANE.rain * 320, wind: Math.min(1.6, w.wind / 15), reduce: false, fog: PANE.fog * (0.4 + w.fog), side: 1 };
    if (!seededOnce) {
      seededOnce = true;
      pane.layout(W * PANE.grow, H * PANE.grow);
      pane.setPixelRatio(1 / PANE.grow);
      pane.alloc(W, H);
      pane.seed(d);
    }
    pane.advance(dt, d);
    gl.disable(gl.DEPTH_TEST);
    pane.render(sharp, soft, dt, { fb: null, w: W, h: H, linear: true });
  };
}

async function main() {
  const bytes = frameBytes();
  const canvas = $('a');
  canvas.style.cssText = `width:${W}px;height:${H}px`;
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: q.has('gl') });
  await renderer.init();
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const tex = new THREE.DataTexture(bytes, W, H);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const pane = makePane(THREE, TSL, renderer, sim());
  const pipe = new THREE.RenderPipeline(renderer);
  pipe.outputColorTransform = false;
  pipe.outputNode = pane.node(TSL.texture(tex, TSL.screenUV));
  const gl = original($('b'), bytes);
  const copy = src => {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    g.drawImage(src, 0, 0);
    return g.getImageData(0, 0, W, H).data;
  };
  for (let i = 0; i < steps; i++) {
    gl(1 / 60, weather);
    pane.step(1 / 60, weather);
    pipe.render();
    renderer._nodes.nodeFrame.update();
  }
  pipe.render();
  const a = copy(canvas), b = copy($('b'));
  const diff = $('d');
  diff.width = W; diff.height = H;
  const dg = diff.getContext('2d'), img = dg.createImageData(W, H);
  let sum = 0, max = 0, over = 0;
  for (let i = 0; i < a.length; i += 4) {
    let p = 0;
    for (let k = 0; k < 3; k++) { const v = Math.abs(a[i + k] - b[i + k]); sum += v; p = Math.max(p, v); img.data[i + k] = v * 4; }
    img.data[i + 3] = 255;
    max = Math.max(max, p);
    if (p > 8) over++;
  }
  dg.putImageData(img, 0, 0);
  const result = { backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2', W, H, steps, mean: +(sum / (W * H * 3)).toFixed(3), max, overPct: +(over * 100 / (W * H)).toFixed(3) };
  Object.assign(globalThis, { __result: result });
  $('capA').textContent = `TSL (${result.backend})`;
  $('say').textContent = JSON.stringify(result, null, 2);
}
main().catch(err => { console.error(err); $('say').textContent = String(err.stack ?? err); Object.assign(globalThis, { __result: { error: String(err) } }); });
