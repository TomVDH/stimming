/* ---------- end K2 ---------- */

/* ---------- tilt-shift ---------- */
// A sharp band on the shack; the blur grows above and below it.
// Two passes, across then down, nine taps each.
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import * as THREE from 'three';
import { type Vec2 } from '../values.ts';
import { type TiltPass } from '../types.ts';
export const tiltPass = (d: Vec2): TiltPass => {
  const p: TiltPass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uStep: { value: new THREE.Vector2() },
      uFocus: { value: 0.4 }, uBand: { value: 0.1 }, uRamp: { value: 0.4 }, uMax: { value: 8 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uStep;
    uniform float uFocus, uBand, uRamp, uMax;
    varying vec2 vUv;
    void main() {
      float r = uMax * smoothstep(uBand, uBand + uRamp, abs(vUv.y - uFocus));
      vec3 acc = vec3(0.0);
      float w = 0.0;
      for (int i = -4; i <= 4; i++) {
        float f = float(i), k = exp(-f * f / 8.0);
        acc += texture2D(tDiffuse, vUv + uStep * f * r * 0.25).rgb * k;
        w += k;
      }
      gl_FragColor = vec4(acc / w, 1.0);
    }`,
  });
  p.dir = d;
  return p;
};
