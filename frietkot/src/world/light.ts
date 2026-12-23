// The window's warm light; a drop flares it for a moment.
import * as THREE from 'three';
import { oklchLinear } from '../../../shared/stim.js';
import { linFit } from '../../../shared/stim.js';
import { type Vec3 } from '../values.ts';
import { game } from '../state.ts';
import { electrodeMats } from '../shack/neon.ts';
import { NEON } from '../palette.ts';
import { neonMat, signMat, U } from '../main.ts';
export const LAMP = new THREE.Vector3(...oklchLinear(0.9, 0.07, 70));
export const neonLin = new THREE.Vector3();
export const NOISE = /* glsl */`
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;
export const VS = /* glsl */`
varying vec3 vP, vN;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export function setLight() {
  const f = 1 + 0.3 * U.uFlare.value;
  U.uLampCol.value.copy(LAMP).multiplyScalar(7 * f);
  // What the lens sees through the window: the lit back wall and steam.
  U.uWin.value.copy(LAMP).multiplyScalar(1.4 * f);
  U.uStripCol.value.copy(LAMP).multiplyScalar(0.9);
  U.uAnnexCol.value.copy(LAMP).multiplyScalar(1.1);
}
export function setNeon(k: string) {
  game.neonKey = NEON[k] ? k : 'red';
  neonLin.set(...linFit(...NEON[game.neonKey]) as Vec3);
  U.uNeonCol.value.copy(neonLin).multiplyScalar(0.7);
  neonMat.color.setRGB(neonLin.x * 4, neonLin.y * 4, neonLin.z * 4);
  signMat.uniforms.uCol.value.copy(neonLin);
  if (typeof game.signKey === 'undefined' || game.signKey === 'neon') U.uRefSign.value.copy(neonLin).multiplyScalar(1.3);
  for (const m of electrodeMats) m.color.setRGB(neonLin.x * 6, neonLin.y * 6, neonLin.z * 6);
}
