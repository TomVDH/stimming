// The Shader bench's Pollen film card: dust on a still pond, seen from above, on either backend.
// Play lets drops fall. A drag on the picture stirs the water.
// Both backends step the same field with the same drops.
import { dragOn } from './drag.js';
import { OUTPUT } from '../shared/output.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/', STEP = 1 / 60, GRID = [288, 216], HALF = [1.2, 0.9], DROPS = 5;
/** A drop's place, from its number. */
const placeOf = n => { const f = x => x - Math.floor(x); return [(f(n * 0.61803) * 2 - 1) * 0.85 * HALF[0], (f(n * 0.41421 + 0.3) * 2 - 1) * 0.8 * HALF[1]]; };

/** The drops and the stir, the same for both backends. */
function water() {
  const drops = Array.from({ length: DROPS }, () => [0, 0, 99, 0]), stir = [9, 9, 0, 0];
  let clock = 0, count = 0, next = 0.2;
  return {
    drops, stir,
    fall(x, y, power = 1) { drops.shift(); drops.push([x, y, 0, power]); },
    step(rate) {
      clock += STEP;
      for (const d of drops) d[2] += STEP;
      if (rate > 0 && clock > next) { next = clock + 1 / rate; this.fall(...placeOf(++count)); }
      stir[2] *= 0.86; stir[3] *= 0.86;
    },
    calm() { for (const d of drops) d[2] = 99; stir.fill(0); clock = 0; count = 0; next = 0.2; },
  };
}

const WATER = /* glsl */`
uniform vec4 uDrop[${DROPS}];  // place, age, power
uniform vec4 uStir;            // place, speed
// A ring runs out from each drop: xy is the slope, z the speed of the push.
vec3 ring(vec2 d, float age, float power) {
  float r = length(d), front = r - 0.42 * age, k = power * exp(-age * 1.1) * exp(-front * front * 260.0);
  return vec3(d / max(r, 1e-4) * k * cos(front * 60.0) * 0.4, k);
}
void waterAt(vec2 p, out vec2 slope, out vec2 flow, out float torn) {
  slope = flow = vec2(0.0);
  torn = 0.0;
  for (int i = 0; i < ${DROPS}; i++) {
    vec2 d = p - uDrop[i].xy;
    vec3 g = ring(d, uDrop[i].z, uDrop[i].w);
    slope += g.xy;
    flow += d / max(length(d), 1e-4) * g.z * 0.9;
    torn += uDrop[i].w * 9.0 * exp(-dot(d, d) * 420.0) * exp(-uDrop[i].z * 9.0);
  }
  vec2 s = p - uStir.xy;
  flow += uStir.zw * exp(-dot(s, s) * 45.0);
}`;
const HEAD = '#version 300 es\nprecision highp float;\nin vec2 vUv;\nout vec4 o;\n';

async function webgl2(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  const [{ TRI_VS, program, linked, tri, target, bind }, { POLLEN, pollenUniforms }] = await Promise.all([import('../shared/gl.js'), import('../shared/pollen.js')]);
  const P = await linked(gl, {
    step: program(gl, TRI_VS, `${HEAD}uniform sampler2D uField;\n${POLLEN}${WATER}
void main() {
  vec2 half1 = vec2(${HALF}), at = (vUv * 2.0 - 1.0) * half1, slope, flow, a, b, c;
  float torn, t;
  waterAt(at, slope, flow, torn);
  waterAt(at + vec2(0.01, 0.0), a, b, t);
  waterAt(at + vec2(0.0, 0.01), a, c, t);
  vec3 was = texture(uField, plFrom(vUv, flow, half1 * 2.0, ${STEP})).xyz;
  o = vec4(plCarry(was, flow, (b.x - flow.x + c.y - flow.y) / 0.01, torn, ${STEP}), 1.0);
}`),
    view: program(gl, TRI_VS, `${HEAD}uniform sampler2D uField;\nuniform vec2 uSpan;\nuniform float uPx;\n${POLLEN}${WATER}${OUTPUT}
void main() {
  vec2 at = (vUv * 2.0 - 1.0) * uSpan, slope, flow;
  float torn;
  waterAt(at, slope, flow, torn);
  vec3 n = normalize(vec3(-slope.x, 1.0, slope.y)), sun = normalize(vec3(-0.45, 0.8, -0.4)), rf = reflect(vec3(0.0, -1.0, 0.0), n);
  vec3 c = vec3(0.012, 0.05, 0.05) + vec3(0.55, 0.68, 0.8) * (0.022 + 1.4 * dot(slope, slope)) + vec3(3.0, 2.8, 2.4) * pow(max(dot(rf, sun), 0.0), 60.0);
  vec2 f = plFilm(at, texture(uField, at / vec2(${HALF}) * 0.5 + 0.5).xyz, uPx);
  c = mix(c, plColor(f.y) * (vec3(1.5, 1.42, 1.25) * max(dot(n, sun), 0.0) + vec3(0.2, 0.24, 0.28)), f.x);
  o = vec4(ouFilm(c, 0.8, gl_FragCoord.xy), 1.0);
}`),
  });
  const vao = gl.createVertexArray();
  let field = [0, 1].map(() => target(gl, ...GRID, { clear: true }));
  const common = (pr, v, w) => {
    gl.useProgram(pr.p);
    for (const [k, x] of Object.entries(pollenUniforms(v))) gl.uniform4fv(pr.u[k], x);
    gl.uniform4fv(pr.u.uDrop ?? pr.u['uDrop[0]'], w.drops.flat());
    gl.uniform4fv(pr.u.uStir, w.stir);
    bind(gl, pr, 'uField', 0, field[0]);
  };
  return {
    backend: 'webgl2',
    size(w, h) { canvas.width = w; canvas.height = h; },
    step(v, w) { common(P.step, v, w); tri(gl, field[1], vao); field.reverse(); },
    draw(v, w, span, px) { common(P.view, v, w); gl.uniform2fv(P.view.u.uSpan, span); gl.uniform1f(P.view.u.uPx, px); tri(gl, null, vao); },
    clear() { for (const t of field) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } },
    dispose() { for (const p of Object.values(P)) gl.deleteProgram(p.p); gl.deleteVertexArray(vao); },
  };
}

async function webgpu(canvas) {
  if (!('gpu' in navigator)) return null;
  const [THREE, T, { makePollen }] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/pollen-tsl.js')]);
  const renderer = new THREE.WebGPURenderer({ canvas });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  // The pass writes screen colour itself, as the WebGL2 side does.
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const { Fn, clamp, cos, dot, exp, float, fract, length, max, mix, normalize, pow, reflect, screenCoordinate, step, texture, uniform, uniformArray, uv, vec2, vec3, vec4 } = T;
  const L = makePollen(T), D = Array.from({ length: DROPS }, () => new THREE.Vector4(0, 0, 99, 0)), drop = uniformArray(D, 'vec4'), stir = uniform(new THREE.Vector4(9, 9, 0, 0)), span = uniform(new THREE.Vector2(...HALF)), px = uniform(0.001);
  const rt = [0, 1].map(() => { const t = new THREE.RenderTarget(...GRID, { type: THREE.HalfFloatType, depthBuffer: false }); t.texture.generateMipmaps = false; return t; });
  const read = texture(rt[0].texture), half = vec2(...HALF), dt = float(STEP);
  const waterAt = p => {
    const slope = vec2(0).toVar(), flow = vec2(0).toVar(), torn = float(0).toVar();
    for (let i = 0; i < DROPS; i++) {
      const o = drop.element(i), d = p.sub(o.xy).toVar(), r = max(length(d), 1e-4).toVar(), front = r.sub(o.z.mul(0.42)).toVar(), k = o.w.mul(exp(o.z.mul(-1.1))).mul(exp(front.mul(front).mul(-260))).toVar();
      slope.addAssign(d.div(r).mul(k).mul(cos(front.mul(60))).mul(0.4));
      flow.addAssign(d.div(r).mul(k).mul(0.9));
      torn.addAssign(o.w.mul(9).mul(exp(dot(d, d).mul(-420))).mul(exp(o.z.mul(-9))));
    }
    const s = p.sub(stir.xy).toVar();
    flow.addAssign(stir.zw.mul(exp(dot(s, s).mul(-45))));
    return { slope, flow, torn };
  };
  // QuadMesh's uv runs down the target; the field counts from the foot.
  const foot = () => vec2(uv().x, uv().y.oneMinus()), at = q => vec2(q.x, q.y.oneMinus());
  const stepMat = new THREE.MeshBasicNodeMaterial(), viewMat = new THREE.MeshBasicNodeMaterial();
  stepMat.fragmentNode = Fn(() => {
    const p = foot().mul(2).sub(1).mul(half).toVar(), w = waterAt(p), b = waterAt(p.add(vec2(0.01, 0))).flow, c = waterAt(p.add(vec2(0, 0.01))).flow;
    const was = read.sample(at(L.from(foot(), w.flow, half.mul(2), dt))).xyz.toVar();
    return vec4(L.carry(was, w.flow, b.x.sub(w.flow.x).add(c.y.sub(w.flow.y)).div(0.01), w.torn, dt), 1);
  })();
  viewMat.fragmentNode = Fn(() => {
    const p = foot().mul(2).sub(1).mul(span).toVar(), w = waterAt(p), n = normalize(vec3(w.slope.x.negate(), 1, w.slope.y)).toVar(), sun = normalize(vec3(-0.45, 0.8, -0.4));
    const c = vec3(0.012, 0.05, 0.05).add(vec3(0.55, 0.68, 0.8).mul(dot(w.slope, w.slope).mul(1.4).add(0.022))).add(vec3(3, 2.8, 2.4).mul(pow(max(dot(reflect(vec3(0, -1, 0), n), sun), 0), 60)));
    const f = L.film(p, read.sample(at(p.div(half).mul(0.5).add(0.5))).xyz, px).toVar();
    const x = mix(c, L.color(f.y).mul(vec3(1.5, 1.42, 1.25).mul(max(dot(n, sun), 0)).add(vec3(0.2, 0.24, 0.28))), f.x).mul(0.8), ac = clamp(x.mul(x.mul(2.51).add(0.03)).div(x.mul(x.mul(2.43).add(0.59)).add(0.14)), 0, 1);
    const srgb = mix(ac.mul(12.92), pow(ac, vec3(1 / 2.4)).mul(1.055).sub(0.055), step(0.0031308, ac)), q = fract(screenCoordinate.xyx.mul(0.1031)).toVar();
    q.addAssign(dot(q, q.yzx.add(33.33)));
    return vec4(srgb.add(fract(q.x.add(q.y).mul(q.z)).sub(0.5).div(255)), 1);
  })();
  const stepQuad = new THREE.QuadMesh(stepMat), viewQuad = new THREE.QuadMesh(viewMat);
  const common = (v, w) => { L.set(v); w.drops.forEach((d, i) => D[i].set(...d)); stir.value.set(...w.stir); read.value = rt[0].texture; };
  const clear = () => { for (const t of rt) { renderer.setRenderTarget(t); renderer.clear(); } renderer.setRenderTarget(null); };
  renderer.setClearColor(0x000000, 0);
  clear();
  return {
    backend: 'webgpu', renderer,
    size(w, h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); },
    step(v, w) { common(v, w); renderer.setRenderTarget(rt[1]); stepQuad.render(renderer); renderer.setRenderTarget(null); rt.reverse(); },
    draw(v, w, s, p) { common(v, w); span.value.set(...s); px.value = p; viewQuad.render(renderer); },
    clear,
    dispose() { stepMat.dispose(); viewMat.dispose(); for (const t of rt) t.dispose(); renderer.dispose(); },
  };
}

/** Builds the card on the frame's canvas, or gives null when the browser lacks the backend. @param {HTMLCanvasElement} canvas @param {import('./frame.js').CardCtx} ctx */
export async function make(canvas, ctx) {
  canvas.style.touchAction = 'none';
  const G = await (ctx.backend === 'webgl2' ? webgl2(canvas) : webgpu(canvas));
  if (!G) return null;
  const w = water();
  let vals = { drops: 0.7, zoom: 1 }, W = 1, H = 1, css = 1, shown = false, playing = false, raf = 0, rest = 0;
  // The picture stays inside the pond.
  const span = () => { const k = Math.min(HALF[0] / W, HALF[1] / H) / vals.zoom; return [W * k, H * k]; };
  const draw = () => { if (shown) { const s = span(); G.draw(vals, w, s, 2 * s[1] / H); } };
  const once = () => { w.step(playing ? vals.drops : 0); G.step(vals, w); };
  const run = () => { raf = 0; if (!shown || document.hidden) return; once(); draw(); if (playing || --rest > 0) raf = requestAnimationFrame(run); };
  const kick = () => { if (!raf && shown && !document.hidden) raf = requestAnimationFrame(run); };
  dragOn(canvas, (dx, dy, e) => {
    const s = span(), k = 2 * s[0] / (canvas.clientWidth || css), b = canvas.getBoundingClientRect();
    w.stir[0] = (e.clientX - b.left) * k - s[0];
    w.stir[1] = s[1] - (e.clientY - b.top) * k;
    w.stir[2] = Math.max(-3, Math.min(3, dx * k * 22));
    w.stir[3] = Math.max(-3, Math.min(3, -dy * k * 22));
    // The film needs time to close again.
    rest = 900;
    kick();
  });
  return {
    backend: G.backend, G,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w1, h1) { const k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / (w1 * h1))); css = w1; W = Math.round(w1 * k); H = Math.round(h1 * k); G.size(W, H); draw(); },
    set(v) { vals = { ...vals, ...v }; if (!raf) draw(); },
    show(on) { shown = on; if (on) { draw(); if (playing) kick(); } else { cancelAnimationFrame(raf); raf = 0; } },
    play(on) { playing = on; if (on) kick(); else rest = 0; },
    /** Runs n steps with no frames between, then draws one. */
    warm(n) { const p = playing; playing = true; for (let i = 0; i < n; i++) once(); playing = p; draw(); },
    clear() { w.calm(); G.clear(); draw(); },
    dispose() { cancelAnimationFrame(raf); G.dispose(); },
  };
}
