/* ---------- neon ---------- */
// Glass tube: a hot core where the gas glows face-on, the colour thinning at the edges.
import { linFit } from '../../../shared/stim.js';
import * as THREE from 'three';
import { type Vec3 } from '../values.ts';
import { game } from '../state.ts';
import { wx } from '../sky/weather.ts';
import { V3 } from '../palette.ts';
import { U } from '../main.ts';
export const NEON_RED = linFit(0.66, 0.24, 28) as Vec3, NEON_WHITE = linFit(0.95, 0.03, 90) as Vec3, NEON_YELLOW = linFit(0.86, 0.17, 88) as Vec3;
export const FRY_SIGN: { m: THREE.ShaderMaterial; role: string; col: Vec3 }[] = [];
export function neonTube(col: Vec3) {
  return new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Vector3(...col) }, uOn: { value: 1 } },
    vertexShader: /* glsl */`varying vec3 vN, vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
    uniform vec3 uCol;
    uniform float uOn;
    varying vec3 vN, vV;
    void main() {
      float f = abs(dot(normalize(vN), normalize(vV)));
      vec3 c = uCol * (0.8 + 4.0 * f * f) + vec3(1.0, 0.97, 0.92) * pow(f, 8.0) * 2.0;
      // An unlit tube still shows its glass.
      gl_FragColor = vec4(mix(uCol * 0.06, c, uOn), 1.0);
    }`,
  });
}
export const electrodeMats: THREE.MeshBasicMaterial[] = [];
export const tube = (pts: Vec3[], r = 0.016) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3), false, 'catmullrom', 0), pts.length * 8, r, 8, false);

export function stepFrySign(t: number, dt: number) {
  if (game.sputter > 0) game.sputter -= dt;
  else if (Math.random() < dt * wx.rain * 2.5) game.sputter = 0.05 + Math.random() * 0.2;
  const on = game.sputter > 0 ? 0.15 + 0.2 * Math.random() : 1;
  for (const s of FRY_SIGN) s.m.uniforms.uOn.value = s.role === 'cone' ? Math.max(on, 0.6) : on;
  // Its reflection in the wet cobbles follows it.
  U.uRefCone.value.set(...NEON_YELLOW).multiplyScalar(1.4 * on);
}
