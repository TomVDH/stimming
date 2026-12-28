// The Shader bench's Fluid 3D card: one gas box on either backend.
// WebGPU runs shared/fluid3d-tsl.ts in compute, three 0.186.1. WebGL2 runs shared/fluid3d.js, three 0.170.
// The card adds one source on the floor, its dye pass and a plain march.
import * as THREE from 'three';
import { canWebGPU, forceGL } from '../shared/backend.js';
import { createFluid3D } from '../shared/fluid3d.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// The page rewrites its query later, so ?gl is read at load.
const SEARCH = location.search;
// The camera looks along -z, so its basis is the world's.
const EYE = [0, 6, 22], TAN = Math.tan(20 * Math.PI / 180), STEPS = 72;

// Grid size in cells, tiles per atlas row, and a cell's side.
const NX = 40, NY = 56, NZ = 40, TC = 8, CELL = 0.25;
const BOX_MIN = [-NX * CELL / 2, 0, -NZ * CELL / 2];
const STEP = 1 / 60;

// How much a point lies in the source: a soft ball just over the floor.
const SOURCE = /* glsl */`
uniform float uEmit;
float inSource(vec3 P) { return smoothstep(1.2, 0.4, length(P - vec3(0.0, 0.8, 0.0))); }`;

const EMIT = /* glsl */`${SOURCE}
float fl3Stuff(vec4 dye) { return clamp(dye.g * 0.5 + dye.r, 0.0, 1.0); }
void fl3Emit(inout vec3 v, vec3 P) {
  v = mix(v, vec3(0.0, 3.0, 0.0), inSource(P) * min(uEmit, 1.0) * 0.5);
}`;

// Dye: r smoke, g heat.
const DYE = /* glsl */`${SOURCE}
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 pc = vec3(c) + 0.5, P = BMIN + pc * CELL;
  vec3 v = F(tVel, c).xyz;
  vec4 d = S(tDye, pc - v * uDt / CELL);
  float n = 0.4 + 1.2 * vn3(P * 2.0 + vec3(0.0, -uTime * 2.0, uTime * 0.5));
  float add = inSource(P) * uEmit * n * uDt;
  float smoke = d.r * max(1.0 - 0.15 * uDt, 0.0) + add * 3.0;
  float heat = d.g * max(1.0 - 0.6 * uDt, 0.0) + add * 4.0;
  // Gas fades out before it meets the walls and the roof.
  vec3 e = min(pc, NF - pc);
  float fade = smoothstep(0.0, 5.0, min(e.x, e.z)) * smoothstep(0.0, 4.0, NF.y - pc.y);
  o = vec4(min(smoke, 4.0) * fade, min(heat, 4.0) * fade, 0.0, 0.0);
}`;

const march = head => /* glsl */`${head}
uniform sampler2D tDye;
uniform vec2 uRes;
uniform vec3 uCam, uBoxMax;
uniform mat3 uBasis;
uniform float uTan;
out vec4 o;
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  vec3 dir = normalize(uBasis * vec3(uv * uTan, -1.0));
  vec3 inv = 1.0 / dir, a = (BMIN - uCam) * inv, b = (uBoxMax - uCam) * inv;
  vec3 lo = min(a, b), hi = max(a, b);
  float t0 = max(max(lo.x, lo.y), max(lo.z, 0.0)), t1 = min(hi.x, min(hi.y, hi.z));
  vec3 bg = vec3(0.012, 0.014, 0.02), col = vec3(0.0);
  float tr = 1.0;
  if (t1 > t0) {
    float ds = (t1 - t0) / 72.0;
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < 72; i++) {
      vec3 c = (uCam + dir * (t0 + (float(i) + j) * ds) - BMIN) / CELL;
      vec4 s = S(tDye, c);
      if (s.r + s.g < 0.003) continue;
      float lit = exp(-S(tDye, c + vec3(0.0, 1.2 / CELL, 0.0)).r * 1.4);
      vec3 li = vec3(0.55, 0.6, 0.7) * (0.12 + lit) + vec3(1.0, 0.4, 0.12) * s.g * s.g * 0.5;
      float al = 1.0 - exp(-s.r * 2.0 * ds);
      col += tr * al * li;
      tr *= 1.0 - al;
    }
  }
  vec3 c = col + bg * tr;
  o = vec4(pow(c / (1.0 + c), vec3(1.0 / 2.2)), 1.0);
}`;

/** The gas on WebGL2: fluid3d.js and the GLSL above. @param {HTMLCanvasElement} canvas */
function webgl2(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch { return null; }
  const uEmit = { value: 1 };
  const fluid = createFluid3D(THREE, renderer, { cells: [NX, NY, NZ], tiles: TC, cell: CELL, boxMin: BOX_MIN, uniforms: { uEmit }, emit: EMIT, dye: DYE });
  const eye = new THREE.Vector3(...EYE), aim = new THREE.Vector3(0, 6, 0);
  const basis = new THREE.Matrix4().lookAt(eye, aim, new THREE.Vector3(0, 1, 0));
  const U = {
    tDye: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uCam: { value: eye },
    uBoxMax: { value: new THREE.Vector3(-BOX_MIN[0], NY * CELL, -BOX_MIN[2]) },
    uBasis: { value: new THREE.Matrix3().setFromMatrix4(basis) }, uTan: { value: TAN },
  };
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fluid.vertex, fragmentShader: march(fluid.head), uniforms: U, depthTest: false, depthWrite: false });
  return {
    backend: 'webgl2', renderer,
    size() { renderer.getDrawingBufferSize(U.uRes.value); },
    set(v) { fluid.set(v); if (typeof v.emit === 'number') uEmit.value = v.emit; },
    step(dt) { fluid.step(dt); },
    draw() { U.tDye.value = fluid.dye; fluid.pass(mat, null); },
    clear() { fluid.clear(); },
    dispose() { fluid.dispose(); mat.dispose(); renderer.dispose(); },
  };
}

/** The gas on WebGPU: fluid3d-tsl.ts, with the same source, dye and march as the GLSL above. @param {HTMLCanvasElement} canvas */
async function webgpu(canvas) {
  const [G, T, { createFluid3D: createGas }] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/fluid3d-tsl.js')]);
  const renderer = new G.WebGPURenderer({ canvas, antialias: false });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  // The march writes screen colour itself, as the WebGL2 side does.
  renderer.toneMapping = G.NoToneMapping;
  renderer.outputColorSpace = G.LinearSRGBColorSpace;
  const { Fn, If, Loop, dot, exp, float, fract, length, max, min, mix, normalize, pow, screenCoordinate, smoothstep, uniform, vec2, vec3, vec4 } = T;
  const uEmit = uniform(1), res = uniform(new G.Vector2(1, 1)), NF = vec3(NX, NY, NZ), LOW = vec3(...BOX_MIN);
  // How much a point lies in the source: a soft ball just over the floor.
  const inSource = P => float(1).sub(smoothstep(0.4, 1.2, length(P.sub(vec3(0, 0.8, 0)))));
  const gas = createGas({
    THREE: G, TSL: T, renderer, cells: [NX, NY, NZ], cell: CELL, boxMin: BOX_MIN,
    emit: (v, { P }) => { v.assign(mix(v, vec3(0, 3, 0), inSource(P).mul(min(uEmit, 1)).mul(0.5))); },
    // Dye: r smoke, g heat.
    dye: ({ d, P, pc, dt, time, noise }) => {
      const n = noise(P.mul(2).add(vec3(0, time.mul(-2), time.mul(0.5)))).mul(1.2).add(0.4);
      const add = inSource(P).mul(uEmit).mul(n).mul(dt).toVar();
      const smoke = d.r.mul(max(float(1).sub(dt.mul(0.15)), 0)).add(add.mul(3)), heat = d.g.mul(max(float(1).sub(dt.mul(0.6)), 0)).add(add.mul(4));
      // Gas fades out before it meets the walls and the roof.
      const e = min(pc, NF.sub(pc)), fade = smoothstep(0, 5, min(e.x, e.z)).mul(smoothstep(0, 4, NF.y.sub(pc.y)));
      return vec4(min(smoke, 4).mul(fade), min(heat, 4).mul(fade), 0, 0);
    },
  });
  await gas.compile();
  const mat = new G.MeshBasicNodeMaterial();
  mat.fragmentNode = Fn(() => {
    // The frame has y down in three.js. The GLSL works with y up.
    const px = vec2(screenCoordinate.x, res.y.sub(screenCoordinate.y)), uv = px.mul(2).sub(res).div(res.y);
    const cam = vec3(...EYE), dir = normalize(vec3(uv.mul(TAN), -1)).toVar();
    const a = LOW.sub(cam).div(dir), b = vec3(-BOX_MIN[0], NY * CELL, -BOX_MIN[2]).sub(cam).div(dir), lo = min(a, b), hi = max(a, b);
    const t0 = max(max(lo.x, lo.y), max(lo.z, 0)).toVar(), t1 = min(hi.x, min(hi.y, hi.z));
    // A ray that misses the box takes steps of no length.
    const ds = max(t1.sub(t0), 0).div(STEPS).toVar();
    const j = fract(fract(dot(px, vec2(0.06711056, 0.00583715))).mul(52.9829189));
    const at = c => gas.dye.sample(c.div(NF)).level(0);
    const col = vec3(0).toVar(), tr = float(1).toVar();
    Loop(STEPS, ({ i }) => {
      const c = cam.add(dir.mul(t0.add(float(i).add(j).mul(ds)))).sub(LOW).div(CELL).toVar(), s = at(c).toVar();
      If(s.r.add(s.g).greaterThanEqual(0.003), () => {
        const lit = exp(at(c.add(vec3(0, 1.2 / CELL, 0))).r.mul(-1.4));
        const li = vec3(0.55, 0.6, 0.7).mul(lit.add(0.12)).add(vec3(1, 0.4, 0.12).mul(s.g).mul(s.g).mul(0.5));
        const al = float(1).sub(exp(s.r.mul(-2).mul(ds))).toVar();
        col.addAssign(tr.mul(al).mul(li));
        tr.mulAssign(float(1).sub(al));
      });
    });
    const c = col.add(vec3(0.012, 0.014, 0.02).mul(tr));
    return vec4(pow(c.div(c.add(1)), vec3(1 / 2.2)), 1);
  })();
  const quad = new G.QuadMesh(mat);
  return {
    backend: 'webgpu', renderer,
    size() { renderer.getDrawingBufferSize(res.value); },
    set(v) { gas.set(v); if (typeof v.emit === 'number') uEmit.value = v.emit; },
    step(dt) { gas.step(dt); },
    draw() { quad.render(renderer); },
    clear() { gas.clear(); },
    dispose() { gas.dispose(); mat.dispose(); renderer.dispose(); },
  };
}

/**
 * Builds the gas box on the frame's canvas: WebGPU first, WebGL2 where the card or the page asks, or WebGPU is absent.
 * Resolves to null when the browser has neither.
 * @param {HTMLCanvasElement} canvas
 * @param {import('./frame.js').CardCtx} ctx
 */
export async function make(canvas, ctx) {
  const gpu = ctx.backend !== 'webgl2' && !forceGL(SEARCH, navigator.userAgent) && await canWebGPU();
  const G = (gpu && await webgpu(canvas)) || webgl2(canvas);
  if (!G) return null;
  const draw = () => G.draw();

  let raf = 0, playing = false, shown = false;
  const run = () => {
    raf = 0;
    if (!playing || !shown || document.hidden) return;
    G.step(STEP);
    draw();
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) raf = requestAnimationFrame(run); };
  document.addEventListener('visibilitychange', kick);
  return {
    backend: G.backend,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      G.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(9e5 / (w * h))));
      G.renderer.setSize(w, h, false);
      G.size();
      if (shown) draw();
    },
    set(v) {
      G.set(v);
      if (shown && !playing) draw();
    },
    show(on) { const was = shown; shown = on; if (on && !was) draw(); kick(); },
    play(on) { playing = on; kick(); },
    /** Runs n steps with no frames between, then draws one: a still for reduced motion. */
    warm(n) { for (let i = 0; i < n; i++) G.step(STEP); draw(); },
    clear() { G.clear(); draw(); },
    dispose() { document.removeEventListener('visibilitychange', kick); G.dispose(); },
  };
}
