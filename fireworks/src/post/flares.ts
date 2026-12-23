/* ---------- end K2 ---------- */

/* ---------- flares ---------- */
// A fresh burst flares the lens: a horizontal streak and ghosts.
// The parts come from shared/flare.js; the look stays the toy's own.
// The pass runs before bloom, so the streak's core glows.
// Ghosts sit on the line from the burst through the frame centre.
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import * as THREE from 'three';
import { FLARE } from '../../../shared/flare.js';
import { reduced } from '../../../shared/stim.js';
import { game } from '../state.ts';
import { tmpV } from './orbs.ts';
import { camera } from '../main.ts';
import { live } from '../fx/lights.ts';
export const FL_N = 3;
export function makeFlares() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uFP: { value: Array.from({ length: FL_N }, () => new THREE.Vector4()) },
      uFC: { value: Array.from({ length: FL_N }, () => new THREE.Vector3()) },
      uN: { value: 0 },
      uAsp: { value: 1 },
      // Streak gain, length, thinness, warmth; ghost gain, spread.
      uSt: { value: new THREE.Vector4() },
      uGh: { value: new THREE.Vector2() },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec4 uFP[${FL_N}];
    uniform vec3 uFC[${FL_N}];
    uniform int uN;
    uniform float uAsp;
    uniform vec4 uSt;
    uniform vec2 uGh;
    varying vec2 vUv;
    ${FLARE}
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      for (int i = 0; i < ${FL_N}; i++) {
        if (i >= uN) break;
        vec2 p = uFP[i].xy;
        vec3 col = flWarm(uFC[i], uSt.w);
        c += col * flLine(flOffset(vUv, p, uAsp, 1.0), uSt.z, uSt.y) * uSt.x * uFP[i].z;
        c += col * flGhosts(vUv, p, uAsp, 1.0, uGh.y, 0.0) * uGh.x * 0.06 * uFP[i].w;
      }
      gl_FragColor = vec4(c, 1.0);
    }`,
  });
}

// The strongest fresh bursts that the camera sees take the flare slots.
export function placeFlares(pass: ShaderPass) {
  let n = 0;
  if (!reduced()) for (const L of live) {
    if (n >= FL_N) break;
    if (L.st < 0.01 && L.gh < 0.01) continue;
    tmpV.copy(L.pos).project(camera);
    if (tmpV.z > 1 || Math.abs(tmpV.x) > 1.05 || Math.abs(tmpV.y) > 1.05) continue;
    pass.uniforms.uFP.value[n].set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5, L.st, L.gh);
    pass.uniforms.uFC.value[n].set(L.col[0], L.col[1], L.col[2]);
    n++;
  }
  pass.uniforms.uN.value = n;
  pass.uniforms.uAsp.value = game.size.w / game.size.h;
}
