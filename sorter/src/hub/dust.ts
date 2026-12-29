// The dust cloud where the giant box lands: a marched volume on the floor.
// shared/smoke.js gives the light in the dust, shared/volnoise.ts its billows.
// This file has the shape of the cloud and its march.
import * as THREE from 'three';
import { fxPreset } from '../../../shared/fx-presets.js';
import { SMOKE } from '../../../shared/smoke.js';
import { SMOKE_FX } from '../../../shared/smoke-fx.js';
import { VOLNOISE_FX } from '../../../shared/volnoise-fx.js';
import { volTex } from '../../../shared/volnoise.js';
import { renderer, TOY } from '../setup.ts';
import { smooth } from './fall.ts';

/** The shared smoke light and noise; the toy's values are in shared/fx-presets.js. */
export const DUSTLIGHT = { ...SMOKE_FX.defaults, ...fxPreset(TOY, 'smoke') };
export const BILLOW = { ...VOLNOISE_FX.defaults };
/** The hub's own values; the Dev sheet (?dev) edits them. */
export const DUST = { thick: 1.3, spread: 13, high: 7.5, last: 30 };

// Half the width of the volume, and its height.
const WIDE = 17, TALL = 12;
export const dust = {
  uVol: { value: null as THREE.Texture | null },
  // The seconds since the landing, the extinction, the reach and the height.
  uDust: { value: new THREE.Vector4() },
  uDustAt: { value: new THREE.Vector3() },
  // Half the size of the box, then its turn.
  uDustBox: { value: new THREE.Vector4(1, 1, 1, 0) },
  uDustSun: { value: new THREE.Vector3(0, 1, 0) },
  uDustKey: { value: new THREE.Color() },
  uDustFill: { value: new THREE.Color() },
  // absorb, ambient, powder, multi, then the phase.
  uDustSmoke: { value: new THREE.Vector4() },
  uDustG: { value: 0 },
};
export function setDustLook() {
  dust.uDustSmoke.value.set(DUSTLIGHT.absorb, DUSTLIGHT.ambient, DUSTLIGHT.powder, DUSTLIGHT.multi);
  dust.uDustG.value = DUSTLIGHT.g;
  dust.uVol.value = volTex(THREE, renderer, BILLOW.size);
}

const FRAG = /* glsl */`
uniform sampler3D uVol;
uniform vec4 uDust, uDustBox, uDustSmoke;
uniform vec3 uDustAt, uDustSun, uDustKey, uDustFill;
uniform float uDustG;
varying vec3 vAt;
#include <common>
#include <fog_pars_fragment>
${SMOKE}
// The dust at p, in metres from the landing: a roll at the front, a thin skirt behind it.
float dustAt(vec3 p, float fine) {
  float r = length(p.xz), age = uDust.x;
  vec2 way = p.xz / max(r, 0.01);
  // The front runs further in some directions, and the top is uneven.
  float front = uDust.z * (0.62 + 0.5 * texture(uVol, vec3(way * 0.21 + 0.5, 0.37)).r), u = r / front;
  float top = uDust.w * (0.25 + texture(uVol, vec3(p.xz * 0.9 / (uDust.z + 4.0), 0.71)).b);
  vec2 q = vec2((r - 0.74 * front) / (0.29 * front + 0.5), (p.y - 0.33 * top) / (0.67 * top));
  float roll = 1.0 - dot(q, q), skirt = (1.0 - smoothstep(0.75, 1.0, u)) * exp(-p.y / (0.42 * top));
  float s = max(roll, skirt);
  if (s <= 0.0) return 0.0;
  // The billows grow with the cloud and turn over at its front.
  vec3 w = vec3(p.x, p.y * 1.1, p.z) * (2.0 / (uDust.z + 3.0)) + vec3(0.13, -0.014 * age, 0.41);
  float n = smoothstep(0.52, 0.96, texture(uVol, w).r);
  n -= fine * 0.34 * (1.0 - texture(uVol, w * 2.7 + 0.31).g);
  return smoothstep(0.0, 0.4, 1.2 * s - 0.95 * (1.0 - n));
}
// Where a ray enters and leaves a box about the middle.
vec2 span(vec3 o, vec3 d, vec3 h) {
  vec3 a = (-h - o) / d, b = (h - o) / d, lo = min(a, b), hi = max(a, b);
  return vec2(max(max(lo.x, lo.y), lo.z), min(min(hi.x, hi.y), hi.z));
}
void main() {
  vec3 o = cameraPosition - uDustAt, d = normalize(vAt - cameraPosition) + 1e-6;
  // A young cloud is small, so its steps are short.
  vec3 room = min(vec3(1.13 * uDust.z, 0.64 * uDust.w, 1.13 * uDust.z), vec3(${WIDE.toFixed(1)}, ${(TALL / 2).toFixed(1)}, ${WIDE.toFixed(1)}));
  vec2 way = span(o - vec3(0.0, room.y, 0.0), d, room);
  way.x = max(way.x, 0.0);
  // The march stops at the giant box.
  float c = cos(uDustBox.w), s = sin(uDustBox.w);
  mat3 turn = mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
  vec2 solid = span(turn * (o - vec3(0.0, uDustBox.y, 0.0)), turn * d, uDustBox.xyz);
  if (solid.x < solid.y && solid.x > 0.0) way.y = min(way.y, solid.x);
  if (way.y <= way.x) discard;
  float dt = (way.y - way.x) / 30.0, T = 1.0;
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 sum = vec3(0.0), sunC = uDustKey * smPhase(dot(-d, uDustSun), uDustG) * 12.56637;
  for (int i = 0; i < 30; i++) {
    vec3 p = o + d * (way.x + dt * (float(i) + jitter));
    float k = dustAt(p, 1.0) * uDust.y;
    if (k <= 0.001) continue;
    float a = 1.0 - exp(-k * dt);
    float tau = (dustAt(p + uDustSun * 0.9, 0.0) * 1.2 + dustAt(p + uDustSun * 2.6, 0.0) * 2.4) * uDust.y * uDustSmoke.x * 0.5;
    // Little room light reaches the foot of a thick cloud.
    float deep = mix(0.3, 1.0, clamp(p.y / uDust.w, 0.0, 1.0));
    sum += T * a * (sunC * smLight(tau, uDustSmoke.w, uDustSmoke.z, uDustSmoke.y) + uDustFill * deep);
    T *= 1.0 - a;
    if (T < 0.01) break;
  }
  float a = 1.0 - T;
  if (a < 0.003) discard;
  gl_FragColor = vec4(sum / a * vec3(0.52, 0.47, 0.4), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;
const VERT = /* glsl */`
varying vec3 vAt;
#include <common>
#include <fog_pars_vertex>
void main() {
  vAt = (modelMatrix * vec4(position, 1.0)).xyz;
  vec4 mvPosition = viewMatrix * vec4(vAt, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

export function buildDust(scene: THREE.Scene) {
  setDustLook();
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...dust },
    vertexShader: VERT, fragmentShader: FRAG, fog: true, transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2 * WIDE, TALL, 2 * WIDE).translate(0, TALL / 2, 0), mat);
  mesh.visible = false;
  // The cloud covers the soft shadow under the box.
  mesh.renderOrder = 2;
  scene.add(mesh);
  return mesh;
}
/** Sets the cloud to its look, age seconds after the landing. Returns false when it is gone. */
export function dustAt(age: number) {
  const k = 1 - Math.exp(-Math.max(0, age) / 3.4);
  dust.uDust.value.set(age, DUST.thick * smooth(age / 0.5) * Math.exp(-age / (0.32 * DUST.last)) * (1 - smooth((age / DUST.last - 0.6) / 0.4)),
    2.4 + (DUST.spread - 2.4) * k, 0.9 + (DUST.high - 0.9) * (1 - Math.exp(-Math.max(0, age) / 4.5)));
  return age > 0 && age < DUST.last;
}
