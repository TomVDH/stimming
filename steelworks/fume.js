// Steelworks fume: the gas over the taphole and the trough, drawn lit.
// shared/fluid3d.ts solves it. Here: the emitters, the hood's draught, the dye and the march.
import * as THREE from 'three';
import { createFluid3D } from '../shared/fluid3d.js';

// Grid size in cells, and tiles per atlas row.
const NX = 56, NY = 40, NZ = 48, TC = 8;
export const CELL = 0.3;
// The box: 16.8 m wide, 12 m tall, 14.4 m deep, over the taphole and the trough.
export const BOX_MIN = new THREE.Vector3(-8.5, -0.6, -12);
export const BOX_MAX = new THREE.Vector3(BOX_MIN.x + NX * CELL, BOX_MIN.y + NY * CELL, BOX_MIN.z + NZ * CELL);

// Emitters: point and radius, axis and length, speed, heat and fume.
// 0 is the taphole jet; 1 to 3 lie along the hot iron and rise.
const JETS = /* glsl */`
uniform vec4 uJetP[4];
uniform vec4 uJetA[4];
uniform vec4 uJetK[4];
uniform vec4 uHood;
uniform float uDraft;
// The hood's draught: a column under the duct; xz centre, radius, bottom.
float inHood(vec3 P) {
  return smoothstep(uHood.z, uHood.z * 0.5, length(P.xz - uHood.xy)) * smoothstep(uHood.w - 1.5, uHood.w + 1.0, P.y);
}
// How much a point lies in jet i's core: 1 on the axis, 0 outside.
float inJet(int i, vec3 P) {
  vec3 d = P - uJetP[i].xyz;
  float t = dot(d, uJetA[i].xyz);
  if (t < -0.2 || t > uJetA[i].w) return 0.0;
  float r = length(d - uJetA[i].xyz * t);
  return smoothstep(uJetP[i].w, uJetP[i].w * 0.35, r);
}`;

// What the shared velocity pass adds for this toy.
const EMIT = /* glsl */`${JETS}
float fl3Stuff(vec4 dye) { return clamp(dye.g * 0.5 + dye.r, 0.0, 1.0); }
void fl3Emit(inout vec3 v, vec3 P) {
  // Each emitter drives its core along its axis.
  for (int i = 0; i < 4; i++) {
    float k = inJet(i, P);
    v = mix(v, uJetA[i].xyz * uJetK[i].x, k * 0.6);
  }
  // The hood pulls the fume up into its duct.
  v = mix(v, vec3(0.0, uDraft, 0.0), inHood(P) * 0.08);
}`;

// Dye: r dust and spray, g heat, b age.
const DYE = /* glsl */`${JETS}
uniform float uDiss, uCool, uPick;
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 pc = vec3(c) + 0.5, P = BMIN + pc * CELL;
  vec3 v = F(tVel, c).xyz;
  vec4 d = S(tDye, pc - v * uDt / CELL);
  float dust = d.r * max(1.0 - uDiss * uDt, 0.0);
  float heat = d.g * max(1.0 - uCool * uDt, 0.0);
  float age = d.b + uDt;
  float add = 0.0;
  // Each emitter heats its column and breathes fume into it.
  for (int i = 0; i < 4; i++) {
    float k = inJet(i, P);
    heat += k * uJetK[i].y * uDt;
    float n = 0.4 + 1.2 * vn3(P * 1.7 + vec3(0.0, -uTime * 2.0, uTime * 0.5));
    float h = k * uJetK[i].z * n * uDt;
    dust += h; add += h;
  }
  // The duct swallows what the hood draws in.
  dust *= 1.0 - inHood(P) * smoothstep(uHood.w + 0.5, uHood.w + 3.0, P.y) * uPick * uDt;
  age = mix(age, 0.0, clamp(add / max(dust, 1e-3), 0.0, 1.0));
  // Gas fades out before it meets the far walls and the roof.
  vec3 e = min(pc, NF - pc);
  float fade = smoothstep(0.0, 6.0, min(e.x, e.z)) * smoothstep(0.0, 4.0, e.y + (c.y < 4 ? 9.0 : 0.0));
  o = vec4(dust * fade, clamp(heat, 0.0, 8.0) * fade, dust < 0.003 ? 0.0 : age, 0.0);
}`;

/* ---------- the volume and its blur ---------- */
const volume = head => /* glsl */`${head}
uniform sampler2D tDye, tVel, tDepth;
uniform vec2 uRes;
uniform mat4 uInvProj, uCamWorld;
uniform vec3 uCam, uFwd, uBoxMax, uLightP, uLightC, uAmb, uAlbedo, uJetA0, uJetA1, uJetC;
uniform float uNear, uFar, uTime, uFrame, uSigma, uAbs, uG, uHeatGlow;
uniform int uSteps;
layout(location = 0) out vec4 oCol;
layout(location = 1) out vec4 oHeat;
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / pow(1.0 + g2 - 2.0 * g * c, 1.5) * 0.0796; }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, 1.0, 1.0);
  vec3 dir = normalize((uCamWorld * vec4(v.xyz / v.w, 0.0)).xyz);
  // The ray meets the box, and stops at the first solid.
  vec3 inv = 1.0 / dir, a = (BMIN - uCam) * inv, b = (uBoxMax - uCam) * inv;
  vec3 lo = min(a, b), hi = max(a, b);
  float t0 = max(max(lo.x, lo.y), max(lo.z, 0.0)), t1 = min(hi.x, min(hi.y, hi.z));
  float zn = texture(tDepth, uv).x * 2.0 - 1.0;
  float ze = 2.0 * uNear * uFar / (uFar + uNear - zn * (uFar - uNear));
  t1 = min(t1, ze / max(dot(dir, uFwd), 1e-3));
  oCol = vec4(0.0); oHeat = vec4(0.0);
  if (t1 <= t0) return;
  float ds = (t1 - t0) / float(uSteps);
  // Interleaved gradient noise, turned each frame, hides the step bands.
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uFrame * 0.618034);
  float tr = 1.0, hSum = 0.0, hNoise = 0.0;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 96; i++) {
    if (i >= uSteps || tr < 0.01) break;
    vec3 p = uCam + dir * (t0 + (float(i) + j) * ds);
    vec3 c = (p - BMIN) / CELL;
    vec4 s = S(tDye, c);
    // Velocity warps the lookup, so the gas streaks with its flow.
    vec3 vw = S(tVel, c).xyz;
    s = S(tDye, c - vw * 0.05 / CELL);
    // Heat bends light: the march sums it, with moving cells for the shimmer.
    // Fine fast cells; the hot core saturates, so the plume stays readable.
    float hot = min(s.g, 2.5);
    hSum += s.g * ds;
    hNoise += hot * (vn3(p * vec3(5.0, 3.0, 5.0) + vec3(0.0, -uTime * 4.5, 0.0)) - 0.5) * ds;
    // Billows: coarse lumps, then fine wisps that age away.
    vec3 q = p - vw * 0.08 + vec3(0.0, -s.b * 0.6 - uTime * 0.25, 0.0);
    // Cloud erosion: the grid gives the body, three octaves cut its edges.
    float fb = vn3(q * 1.1) * 0.55 + vn3(q * 2.5 + 7.3) * 0.3 + vn3(q * 5.7 + vec3(uTime * 0.4, 0.0, 0.0)) * 0.15;
    float body = min(s.r, 3.0);
    float den = body * smoothstep(0.42, 0.62, fb + min(body, 1.0) * 0.12) * 2.6;
    if (den < 0.003) continue;
    // Light from the hot iron below, through three short shadow taps.
    vec3 L = uLightP - p;
    float dl = length(L);
    L /= dl;
    float sh = S(tDye, c + L * (0.5 / CELL)).r * 0.5 + S(tDye, c + L * (1.2 / CELL)).r * 0.7 + S(tDye, c + L * (2.4 / CELL)).r * 1.2;
    float tau = sh * uAbs;
    float lt = exp(-tau) + 0.35 * exp(-tau * 0.25);
    float powder = 1.0 - exp(-den * 4.0);
    // Cool shaft light from above, dimmed by the gas over this point.
    float up = exp(-S(tDye, c + vec3(0.0, 1.5 / CELL, 0.0)).r * uAbs * 0.8);
    vec3 Li = uAmb * (0.35 + 1.3 * up) + uLightC * lt * (0.4 + 0.6 * powder) * hg(dot(dir, L), uG) * 12.566 * (0.35 + 0.65 * smoothstep(0.2, 2.0, dl)) / (1.0 + dl * dl * 0.2);
    // The trough is a line light: the gas over it takes its glow.
    vec3 ab = uJetA1 - uJetA0;
    vec3 cp = uJetA0 + ab * clamp(dot(p - uJetA0, ab) / max(dot(ab, ab), 1e-3), 0.0, 1.0);
    vec3 J = cp - p;
    float dj = length(J);
    Li += uJetC * hg(dot(dir, J / max(dj, 1e-3)), 0.2) * 12.566 / (1.0 + dj * dj * 1.2);
    // Hot gas glows a little by itself near the jet.
    vec3 Le = vec3(1.0, 0.38, 0.12) * s.g * s.g * uHeatGlow;
    float al = 1.0 - exp(-den * uSigma * ds);
    col += tr * al * (Li * uAlbedo + Le);
    tr *= 1.0 - al;
  }
  oCol = vec4(col, 1.0 - tr);
  oHeat = vec4(hSum, hNoise, 0.0, 1.0);
}`;

// A three-tap blur along one axis, on both targets.
const BLUR = /* glsl */`
precision highp float;
uniform sampler2D tA, tB;
uniform vec2 uStep;
layout(location = 0) out vec4 oA;
layout(location = 1) out vec4 oB;
void main() {
  vec2 uv = gl_FragCoord.xy / vec2(textureSize(tA, 0));
  vec2 s = uStep / vec2(textureSize(tA, 0));
  oA = texture(tA, uv) * 0.5 + (texture(tA, uv + s) + texture(tA, uv - s)) * 0.25;
  oB = texture(tB, uv) * 0.5 + (texture(tB, uv + s) + texture(tB, uv - s)) * 0.25;
}`;

/** @param {import('three').WebGLRenderer} renderer @param {Record<string, number>} values The fluid's knobs. */
export function makeFluid(renderer, values) {
  const jetU = {
    uJetP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
    uJetA: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 1, 0, 0)) },
    uJetK: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
    uHood: { value: new THREE.Vector4(0, 0, 2.5, 5) }, uDraft: { value: 3.5 },
  };
  const own = { uDiss: { value: 0.09 }, uCool: { value: 0.4 }, uPick: { value: 1.5 } };
  const fluid = createFluid3D(THREE, renderer, { cells: [NX, NY, NZ], tiles: TC, cell: CELL, boxMin: BOX_MIN.toArray(), uniforms: { ...jetU, ...own }, emit: EMIT, dye: DYE, values });
  /* ---------- the volume and its blur ---------- */
  const mrt = () => {
    const t = new THREE.WebGLRenderTarget(1, 1, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    t.textures.forEach(x => { x.generateMipmaps = false; });
    return t;
  };
  const volRT = mrt(), blurRT = mrt();
  const VU = {
    tDye: { value: null }, tVel: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) },
    uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() },
    uCam: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3() }, uBoxMax: { value: BOX_MAX.clone() },
    uLightP: { value: new THREE.Vector3() }, uLightC: { value: new THREE.Color() },
    uJetA0: { value: new THREE.Vector3() }, uJetA1: { value: new THREE.Vector3() }, uJetC: { value: new THREE.Color() },
    uAmb: { value: new THREE.Color(0.012, 0.018, 0.03) }, uAlbedo: { value: new THREE.Color(0.75, 0.58, 0.45) },
    uNear: { value: 0.5 }, uFar: { value: 2000 }, uTime: { value: 0 }, uFrame: { value: 0 },
    uSigma: { value: 2.2 }, uAbs: { value: 1.6 }, uG: { value: 0.3 }, uHeatGlow: { value: 0.0015 }, uSteps: { value: 48 },
  };
  const raw = (fs, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fluid.vertex, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  const mVol = raw(volume(fluid.head), VU);
  const mBlur = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fluid.vertex, fragmentShader: BLUR, uniforms: { tA: { value: null }, tB: { value: null }, uStep: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false });

  function draw(camera, depthTex, frame) {
    VU.tDye.value = fluid.dye;
    VU.tVel.value = fluid.vel;
    VU.tDepth.value = depthTex;
    VU.uInvProj.value.copy(camera.projectionMatrixInverse);
    VU.uCamWorld.value.copy(camera.matrixWorld);
    VU.uCam.value.setFromMatrixPosition(camera.matrixWorld);
    camera.getWorldDirection(VU.uFwd.value);
    VU.uNear.value = camera.near; VU.uFar.value = camera.far;
    VU.uTime.value = fluid.U.uTime.value;
    VU.uFrame.value = frame % 64;
    fluid.pass(mVol, volRT);
    // Blur across, then down: the dither melts into soft billows.
    mBlur.uniforms.tA.value = volRT.textures[0]; mBlur.uniforms.tB.value = volRT.textures[1];
    mBlur.uniforms.uStep.value.set(1, 0);
    fluid.pass(mBlur, blurRT);
    mBlur.uniforms.tA.value = blurRT.textures[0]; mBlur.uniforms.tB.value = blurRT.textures[1];
    mBlur.uniforms.uStep.value.set(0, 1);
    fluid.pass(mBlur, volRT);
  }

  function resize(w, h) {
    volRT.setSize(w, h); blurRT.setSize(w, h);
    VU.uRes.value.set(w, h);
  }

  return {
    jetU, VU, draw, resize,
    U: { ...fluid.U, ...own },
    set: fluid.set, step: fluid.step, tick: fluid.tick, clear: fluid.clear, stats: fluid.stats,
    get col() { return volRT.textures[0]; },
    get heat() { return volRT.textures[1]; },
    // The materials, for an early compile.
    mats: [...fluid.mats, mVol, mBlur],
  };
}
