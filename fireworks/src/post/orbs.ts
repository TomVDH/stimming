/* ---------- end K2 ---------- */

/* ---------- K2: orbs ---------- */
// Soft glows round the brightest lights, squashed sideways, so light bleeds into haze.
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import * as THREE from 'three';
import { type Orb } from '../types.ts';
import { game } from '../state.ts';
import { camera } from '../main.ts';
export const ORB_N = 24;
export function makeOrbs() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uOP: { value: Array.from({ length: ORB_N }, () => new THREE.Vector3()) },
      uOC: { value: Array.from({ length: ORB_N }, () => new THREE.Vector4()) },
      uN: { value: 0 },
      uAsp: { value: 1 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec3 uOP[${ORB_N}];
    uniform vec4 uOC[${ORB_N}];
    uniform int uN;
    uniform float uAsp;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      for (int i = 0; i < ${ORB_N}; i++) {
        if (i >= uN) break;
        vec2 d = vUv - uOP[i].xy;
        float r = length(vec2(d.x * uAsp * 0.6, d.y));
        // A tight core and a wide skirt; z holds the orb size.
        c += uOC[i].rgb * uOC[i].w * (exp(-r * 40.0 / uOP[i].z) + 0.35 * exp(-r * 9.0 / uOP[i].z));
      }
      // A soft roll-off above 2 keeps bloom free of square tiles.
      float m = max(max(c.r, c.g), c.b);
      c *= m > 2.0 ? (2.0 + log(m - 1.0)) / m : 1.0;
      gl_FragColor = vec4(c, 1.0);
    }`,
  });
}
// Project the orbs to the screen; hidden ones get no glow.
export const tmpV = new THREE.Vector3();

export function placeOrbs(pass: ShaderPass, list: Orb[]) {
  camera.updateMatrixWorld();
  let n = 0;
  for (const o of list) {
    if (n >= ORB_N) break;
    tmpV.copy(o.pos).project(camera);
    if (tmpV.z > 1 || Math.abs(tmpV.x) > 1.3 || Math.abs(tmpV.y) > 1.3) continue;
    pass.uniforms.uOP.value[n].set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5, o.size);
    pass.uniforms.uOC.value[n].set(o.color[0], o.color[1], o.color[2], o.k);
    n++;
  }
  pass.uniforms.uN.value = n;
  pass.uniforms.uAsp.value = game.size.w / game.size.h;
}
