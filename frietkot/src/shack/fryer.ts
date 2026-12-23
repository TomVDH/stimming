/* ---------- fryer ---------- */
// Belgian fries cook twice: a blanch near 150 °C, then a crisp near 180 °C.
// r0: peak boil; tau: how fast the fry surface dries; cook: seconds in the oil.
import { linFit } from '../../../shared/stim.js';
import * as THREE from 'three';
import { OIL_Y } from '../world/measures.ts';
import { NOISE } from '../world/light.ts';
import { U } from '../main.ts';
export const FRY = [{ r0: 1.0, tau: 2.5, cook: 6.0 }, { r0: 1.2, tau: 1.5, cook: 4.5 }];
// Raw, blanched and golden.
export const FRIES_COL = [linFit(0.9, 0.035, 95), linFit(0.87, 0.075, 92), linFit(0.74, 0.14, 72)];
// The basket hangs this high above the oil, or sinks this low into it.
export const UP = 0.3, IN = -0.04, LIFT = 0.1;
// Simmer: hot oil with nothing in it still beads a little.
export const SIMMER = 0.04;
// The foam crown: a dome of bubbles that rises with the boil.
export const VOR = /* glsl */`
// F1 and F2 distances to the nearest bubble centres.
vec2 vor(vec2 p) {
  vec2 i = floor(p), f = fract(p), d = vec2(8.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), o = vec2(hash12(i + g), hash12(i + g + 19.7));
    float r = length(g + o - f);
    if (r < d.x) d = vec2(r, d.x); else if (r < d.y) d.y = r;
  }
  return d;
}`;

export function foamMat(seed: number) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uFoam: { value: 0 }, uSeed: { value: seed } },
    transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
    uniform float uTime, uFoam, uSeed;
    varying vec3 vP, vN;
    // Lumps that roll over the crown as it boils.
    float wob(vec3 p) {
      return sin(p.x * 7.0 + uTime * 5.0 + uSeed) * sin(p.z * 9.0 - uTime * 4.0)
           + 0.5 * sin(p.x * 15.0 - uTime * 7.0 + uSeed * 2.0) * sin(p.z * 13.0 + uTime * 6.0);
    }
    void main() {
      vec3 p = position;
      p.xz *= 1.0 + 0.1 * wob(p) * p.y;
      p.y *= 1.0 + 0.35 * wob(p.zyx + 3.0);
      vec4 w = modelMatrix * vec4(p, 1.0);
      vP = w.xyz;
      vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
    fragmentShader: /* glsl */`
    ${NOISE}
    ${VOR}
    uniform vec3 uLampCol;
    uniform float uFoam, uTime, uSeed;
    varying vec3 vP, vN;
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
      // Bubbles shrink as the fries dry, so the cells get finer as foam falls.
      float scale = mix(70.0, 34.0, uFoam);
      vec2 uv = vec2(vP.x + vP.z * 0.6, vP.y - ${OIL_Y.toFixed(3)}) * scale;
      uv.y -= uTime * (2.0 + 6.0 * uFoam) + uSeed * 9.0;
      vec2 d = vor(uv);
      float rim = 1.0 - smoothstep(0.0, 0.12, d.y - d.x);
      // A glint where a bubble wall faces the lamp.
      float glint = pow(1.0 - d.x, 8.0) * step(0.82, hash12(floor(uv) + uSeed));
      vec3 cream = vec3(1.0, 0.9, 0.68);
      // Lit from the ceiling tube: bright on top, shaded low down.
      float top = 0.55 + 0.45 * max(n.y, 0.0);
      vec3 c = cream * uLampCol * 0.16 * top * (0.7 + 0.3 * rim) + uLampCol * glint * 0.35 * uFoam;
      // The crown's edge breaks up into loose bubbles.
      float edge = smoothstep(0.05, 0.45, abs(dot(n, v)));
      float a = edge * mix(0.8, 1.0, rim) * smoothstep(0.0, 0.08, uFoam);
      gl_FragColor = vec4(c, a);
    }`,
  });
}
