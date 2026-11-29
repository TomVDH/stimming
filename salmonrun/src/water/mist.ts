// Load order: water/surface runs first.
import './surface.ts';
import { BufferAttribute, BufferGeometry, Fog, GLSL3, Mesh, ShaderMaterial, DoubleSide } from 'three';
import { camera, onLeave, scene } from '../setup.ts';
import { LENGTH, WIDTH, mulberry } from '../sim/bed.ts';
import { res, timeU, under } from './surface.ts';

// Mist: soft flat cards that drift down the creek just above the water.
// Each card follows the channel; the shader moves it, so it costs no CPU.
const CARDS = 14;
// Cards wrap over this span of the reach, in metres.
const SPAN = LENGTH + 8;
const rnd = mulberry(31);

const pos: number[] = [], card: number[] = [], idx: number[] = [];
for (let k = 0; k < CARDS; k++) {
  // Start along the reach, height above the water, drift speed, width, depth.
  const c = [rnd() * SPAN, 0.2 + rnd() * 0.7, 0.1 + rnd() * 0.15, 5 + rnd() * 4, 2.5 + rnd() * 2.5];
  const base = pos.length / 3;
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    pos.push(u, v, 0);
    card.push(...c);
  }
  idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
geo.setAttribute('aCardA', new BufferAttribute(new Float32Array(card.filter((_, i) => i % 5 < 3)), 3));
geo.setAttribute('aCardB', new BufferAttribute(new Float32Array(card.filter((_, i) => i % 5 >= 3)), 2));
geo.setIndex(idx);

const VERT = /* glsl */`
// aCardA: start along the reach, height above water, drift speed.
// aCardB: half width along, half depth across.
in vec3 aCardA;
in vec2 aCardB;
uniform float uTime;
uniform vec2 uSize;
uniform float uSpan;
out vec2 vUv;
out vec3 vWorld;
out float vViewZ;
out float vEdge;
const float TAU = 6.2831853;
// The channel and the valley floor, as in sim/bed.ts.
float centre(float y) { return uSize.y * 0.5 + 2.4 * sin(y * TAU / 34.0 + 0.6) + 0.6 * sin(y * TAU / 13.0); }
float valley(float y) {
  float z = 1.0 - 0.008 * y;
  z -= 0.22 * smoothstep(17.6, 18.4, y);
  z -= 0.22 * smoothstep(33.6, 34.4, y);
  return z;
}
void main() {
  float ys = mod(aCardA.x + aCardA.z * uTime, uSpan) - 4.0;
  vec3 w;
  w.x = ys - uSize.x * 0.5 + position.x * aCardB.x;
  float yc = clamp(ys, 0.0, uSize.x);
  w.z = centre(yc) - uSize.y * 0.5 + position.y * aCardB.y + 0.6 * sin(uTime * 0.05 + aCardA.x);
  w.y = valley(yc) - 0.14 + aCardA.y + 0.08 * sin(uTime * 0.11 + aCardA.x * 3.0);
  vUv = position.xy * 0.5 + 0.5;
  // Cards fade in and out at the ends of their run.
  vEdge = smoothstep(-4.0, 2.0, ys) * smoothstep(uSize.x + 4.0, uSize.x - 2.0, ys);
  vWorld = w;
  vec4 v = viewMatrix * vec4(w, 1.0);
  vViewZ = v.z;
  gl_Position = projectionMatrix * v;
}`;

const FRAG = /* glsl */`
#include <packing>
uniform float uTime;
// How much mist the step holds, 0 to 1.
uniform float uMist;
uniform sampler2D uSceneDepth;
uniform vec2 uRes;
uniform float uNear;
uniform float uFar;
uniform vec3 uFogColor;
uniform vec2 uFog;
in vec2 vUv;
in vec3 vWorld;
in float vViewZ;
in float vEdge;
out vec4 o;
float mh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float mn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mh(i), mh(i + vec2(1.0, 0.0)), f.x), mix(mh(i + vec2(0.0, 1.0)), mh(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  // Soft wisps that churn slowly as they drift.
  vec2 p = vWorld.xz * 0.45;
  float t = uTime * 0.04;
  float n = mn(p + vec2(t, -t * 0.6)) * 0.55 + mn(p * 2.3 - vec2(t * 1.7, t)) * 0.3 + mn(p * 5.1 + t * 2.0) * 0.15;
  // Each card fades to nothing at its edges.
  float edge = (1.0 - smoothstep(0.25, 0.5, abs(vUv.x - 0.5))) * (1.0 - smoothstep(0.2, 0.5, abs(vUv.y - 0.5)));
  float a = uMist * smoothstep(0.55, 0.92, n) * edge * vEdge * 0.22;
  // Soft where the mist meets the bank or a log.
  float scene = perspectiveDepthToViewZ(texture(uSceneDepth, gl_FragCoord.xy / uRes).x, uNear, uFar);
  a *= smoothstep(0.0, 0.6, vViewZ - scene);
  if (a < 0.003) discard;
  vec3 col = vec3(0.34, 0.37, 0.35);
  float fog = smoothstep(uFog.x, uFog.y, length(cameraPosition - vWorld));
  o = linearToOutputTexel(vec4(mix(col, uFogColor, fog), a));
}`;

const fog = scene.fog as Fog;
const mat = new ShaderMaterial({
  glslVersion: GLSL3,
  vertexShader: VERT,
  fragmentShader: FRAG,
  uniforms: {
    uTime: timeU,
    uMist: { value: 0 },
    uSize: { value: [LENGTH, WIDTH] },
    uSpan: { value: SPAN },
    uSceneDepth: { value: under.depthTexture },
    uRes: { value: res },
    uNear: { value: camera.near },
    uFar: { value: camera.far },
    uFogColor: { value: fog.color },
    uFog: { value: [fog.near, fog.far] },
  },
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
});
const mist = new Mesh(geo, mat);
// The step's weather sets the mist: none on a clear summer day.
export function setMist(k: number): void { mat.uniforms.uMist.value = k; }
// The shader places every card, so the CPU bounds are wrong.
mist.frustumCulled = false;
mist.renderOrder = 3;
// Mist hides under the water.
mist.userData.above = true;
scene.add(mist);

onLeave(() => { geo.dispose(); mat.dispose(); });
