// The Shader bench's Fluid 3D card: shared/fluid3d.js on its own WebGL2 canvas, three 0.170.
// The card adds one source on the floor, its dye pass and a plain march.
import * as THREE from 'three';
import { createFluid3D } from '../shared/fluid3d.js';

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

/**
 * Builds the Fluid 3D card on the frame's canvas.
 * Resolves to null when the browser has no WebGL2.
 * @param {HTMLCanvasElement} canvas
 */
export async function make(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch { return null; }
  const uEmit = { value: 1 };
  const fluid = createFluid3D(THREE, renderer, { cells: [NX, NY, NZ], tiles: TC, cell: CELL, boxMin: BOX_MIN, uniforms: { uEmit }, emit: EMIT, dye: DYE });
  const eye = new THREE.Vector3(0, 6, 22), aim = new THREE.Vector3(0, 6, 0);
  const basis = new THREE.Matrix4().lookAt(eye, aim, new THREE.Vector3(0, 1, 0));
  const U = {
    tDye: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uCam: { value: eye },
    uBoxMax: { value: new THREE.Vector3(-BOX_MIN[0], NY * CELL, -BOX_MIN[2]) },
    uBasis: { value: new THREE.Matrix3().setFromMatrix4(basis) }, uTan: { value: Math.tan(20 * Math.PI / 180) },
  };
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fluid.vertex, fragmentShader: march(fluid.head), uniforms: U, depthTest: false, depthWrite: false });
  const draw = () => { U.tDye.value = fluid.dye; fluid.pass(mat, null); };

  let raf = 0, playing = false, shown = false;
  const run = () => {
    raf = 0;
    if (!playing || !shown || document.hidden) return;
    fluid.step(STEP);
    draw();
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) raf = requestAnimationFrame(run); };
  document.addEventListener('visibilitychange', kick);
  return {
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(9e5 / (w * h))));
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(U.uRes.value);
      if (shown) draw();
    },
    set(v) {
      fluid.set(v);
      if (typeof v.emit === 'number') uEmit.value = v.emit;
      if (shown && !playing) draw();
    },
    show(on) { const was = shown; shown = on; if (on && !was) draw(); kick(); },
    play(on) { playing = on; kick(); },
    /** Runs n steps with no frames between, then draws one: a still for reduced motion. */
    warm(n) { for (let i = 0; i < n; i++) fluid.step(STEP); draw(); },
    clear() { fluid.clear(); draw(); },
    dispose() { document.removeEventListener('visibilitychange', kick); fluid.dispose(); mat.dispose(); renderer.dispose(); },
  };
}
