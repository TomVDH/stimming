// A tiled 3D billow noise, baked once on the GPU. The clouds and the blast share it.
// R holds Perlin-Worley billows; G holds fine Worley for erosion; B holds Worley.
// The noise GLSL is copied from Railgun (railgun/storms.js).
import { Camera, LinearFilter, Mesh, PlaneGeometry, RepeatWrapping, ShaderMaterial, WebGL3DRenderTarget } from 'three';
import type { Texture, WebGLRenderer } from 'three';

const VOL_NOISE = /* glsl */`
vec3 vh3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453123);
}
// Inverted Worley noise; it tiles at f cells.
float vworley(vec3 uv, float f) {
  vec3 id = floor(uv * f), p = fract(uv * f);
  float md = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 o = vec3(float(x), float(y), float(z));
    vec3 d = o + vh3(mod(id + o, f)) * 0.8 + 0.1 - p;
    md = min(md, dot(d, d));
  }
  return clamp(1.0 - sqrt(md), 0.0, 1.0);
}
float vgrad(vec3 i, vec3 w, vec3 o, float f) { return dot(vh3(mod(i + o, f)) * 2.0 - 1.0, w - o); }
// Gradient noise; it tiles at f cells.
float vperlin(vec3 uv, float f) {
  vec3 p = uv * f, i = floor(p), w = fract(p);
  vec3 u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(vgrad(i, w, vec3(0, 0, 0), f), vgrad(i, w, vec3(1, 0, 0), f), u.x), mix(vgrad(i, w, vec3(0, 1, 0), f), vgrad(i, w, vec3(1, 1, 0), f), u.x), u.y),
             mix(mix(vgrad(i, w, vec3(0, 0, 1), f), vgrad(i, w, vec3(1, 0, 1), f), u.x), mix(vgrad(i, w, vec3(0, 1, 1), f), vgrad(i, w, vec3(1, 1, 1), f), u.x), u.y), u.z);
}
vec4 volAt(vec3 p) {
  float pf = clamp(0.5 + 0.8 * (vperlin(p, 4.0) + 0.5 * vperlin(p, 8.0) + 0.25 * vperlin(p, 16.0)), 0.0, 1.0);
  float wf = vworley(p, 4.0) * 0.625 + vworley(p, 8.0) * 0.25 + vworley(p, 16.0) * 0.125;
  float fine = vworley(p, 6.0) * 0.625 + vworley(p, 12.0) * 0.25 + vworley(p, 24.0) * 0.125;
  return vec4(wf + pf * (1.0 - wf), fine, wf, 1.0);
}`;
const VOL_N = 64;
let made: Texture | null = null;
// Returns the noise volume; the first call bakes it, one slice per draw.
export function volTex(renderer: WebGLRenderer): Texture {
  if (made) return made;
  const rt = new WebGL3DRenderTarget(VOL_N, VOL_N, VOL_N, { depthBuffer: false });
  rt.texture.minFilter = rt.texture.magFilter = LinearFilter;
  rt.texture.wrapS = rt.texture.wrapT = rt.texture.wrapR = RepeatWrapping;
  const bake = new ShaderMaterial({
    uniforms: { uZ: { value: 0 } }, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`varying vec2 vUv; uniform float uZ;
    ${VOL_NOISE}
    void main() { gl_FragColor = volAt(vec3(vUv, uZ)); }`,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), bake), flat = new Camera();
  const keep = renderer.getRenderTarget();
  for (let z = 0; z < VOL_N; z++) {
    bake.uniforms.uZ.value = (z + 0.5) / VOL_N;
    renderer.setRenderTarget(rt, z);
    renderer.render(quad, flat);
  }
  renderer.setRenderTarget(keep);
  bake.dispose(); quad.geometry.dispose();
  made = rt.texture;
  return made;
}
