/* ---------- end K2 ---------- */

/* ---------- K2: grade ---------- */
// Lifted from Canal at dusk: linear grade before tone mapping, vignette, fixed grain.
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import * as THREE from 'three';
import { type GradeOptions } from '../types.ts';
export function makeGrade({ tint, vig, vigIn, grain }: GradeOptions) {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uTint: { value: new THREE.Vector3(...tint) },
      uVig: { value: vig },
      uVigIn: { value: vigIn },
      uGrain: { value: grain },
      uDV: { value: 1 },
      uFrame: { value: 0 },
      uFlick: { value: 0 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform vec3 uTint;
    uniform float uVig, uVigIn, uGrain, uDV, uFrame, uFlick;
    varying vec2 vUv;
    // An integer hash per pixel; float hashes draw faint stripes here.
    float h(vec2 p) {
      // The grain changes every frame, like film.
      uvec2 q = uvec2(p) + uvec2(uint(uFrame) * 7919u, uint(uFrame) * 104729u);
      uint n = (q.x * 1597334677u) ^ (q.y * 3812015801u);
      n *= 1597334677u; n ^= n >> 16; n *= 2246822519u; n ^= n >> 13;
      return float(n) / 4294967295.0;
    }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (uDV > 0.5) {
        // Tape colour: full-detail brightness, colour smeared sideways over a few pixels.
        vec2 dx = vec2(2.0 / uRes.x, 0.0);
        vec3 wide = (texture2D(tDiffuse, vUv - dx * 1.5).rgb + c + texture2D(tDiffuse, vUv + dx * 1.5).rgb) / 3.0;
        float y = dot(c, vec3(0.2126, 0.7152, 0.0722)), yw = dot(wide, vec3(0.2126, 0.7152, 0.0722));
        // Keep each pixel's brightness; take its colour from the smear. Never below zero.
        c = wide * (y / max(yw, 1e-4));
        // Red sits a pixel off from blue, as through a cheap lens.
        c.r = mix(c.r, texture2D(tDiffuse, vUv + dx * 0.6).r, 0.5);
        // Shadows lean cool green, blacks lift a little.
        c = c * mix(vec3(0.95, 1.03, 1.0), vec3(1.0), smoothstep(0.0, 0.15, y)) + vec3(0.0015, 0.002, 0.002);
      }
      c += uTint;
      // Split tone: cool teal in the shadows, warm in the lights.
      float yl = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= mix(vec3(0.9, 1.0, 1.08), vec3(1.06, 1.0, 0.92), smoothstep(0.02, 0.5, yl));
      vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
      c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
      // Stop-motion: the exposure flickers a little from step to step.
      c *= 1.0 + uFlick;
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= 1.0 + (h(gl_FragCoord.xy) - 0.5) * uGrain * (0.6 + 0.4 * smoothstep(0.0, 0.3, lum)) * 2.0;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
  });
}
