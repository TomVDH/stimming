// The photo pass: what a real camera adds after the picture is exposed.
// Film grain, a lens vignette, and colour fringes toward the edges.
import { Vector2 } from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// The Dev sheet edits these.
export const PHOTO = { grain: 0.025, vignette: 0.2, fringe: 0.0012 };

export const photoPass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    uRes: { value: new Vector2(1, 1) },
    uSeed: { value: 0 },
    uGrain: { value: PHOTO.grain },
    uVig: { value: PHOTO.vignette },
    uFringe: { value: PHOTO.fringe },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform float uSeed, uGrain, uVig, uFringe;
    varying vec2 vUv;
    float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main() {
      vec2 d = vUv - 0.5;
      d.x *= uRes.x / uRes.y;
      float r2 = dot(d, d);
      // Lateral colour: red and blue land a little apart at the edges.
      vec2 off = (vUv - 0.5) * uFringe * r2 * 4.0;
      vec3 c = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      // The lens loses light toward the corners.
      c *= 1.0 - uVig * smoothstep(0.05, 0.75, r2);
      // Grain shows most in the mid tones, least in the highlights.
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      float n = hash(vUv * uRes + uSeed) + hash(vUv * uRes * 1.7 - uSeed) - 1.0;
      c += n * uGrain * (0.35 + l * (1.0 - l) * 2.6);
      gl_FragColor = vec4(c, 1.0);
    }`,
});

// Sets the uniforms for one frame; the grain moves only when a frame draws.
export function setPhoto(w: number, h: number) {
  const u = photoPass.uniforms;
  u.uRes.value.set(w, h);
  u.uSeed.value = (u.uSeed.value + 17.31) % 1000;
  u.uGrain.value = PHOTO.grain;
  u.uVig.value = PHOTO.vignette;
  u.uFringe.value = PHOTO.fringe;
}
