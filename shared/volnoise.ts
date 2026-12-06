// Shared volume noise: a tiled 3D billow texture, baked once on the GPU.
// R holds Perlin-Worley billows; G holds fine Worley for erosion; B holds Worley.
// Clouds, smoke and fire volumes sample it with texture(uVol, p).
// The GLSL is word for word Railgun's bake (railgun/storms.js).
// Flare stack is the reference toy. Plan: docs/plans/ts-shared-fx.md, Track A item 2.
//
// Use:
//   import * as THREE from 'three';
//   uniforms.uVol.value = volTex(THREE, renderer);
// The shader declares: precision highp sampler3D; uniform sampler3D uVol;
import type { Camera, Mesh, PlaneGeometry, ShaderMaterial, Texture, WebGL3DRenderTarget, WebGLRenderer } from 'three';

/** The three.js classes and constants that volTex() needs. Pass the three.js namespace. */
export interface VolThree {
  Camera: new () => Camera;
  Mesh: new (geometry: PlaneGeometry, material: ShaderMaterial) => Mesh;
  PlaneGeometry: new (width: number, height: number) => PlaneGeometry;
  ShaderMaterial: new (parameters: ConstructorParameters<typeof ShaderMaterial>[0]) => ShaderMaterial;
  WebGL3DRenderTarget: new (width: number, height: number, depth: number, options?: { depthBuffer?: boolean }) => WebGL3DRenderTarget;
  LinearFilter: Texture['minFilter'] & Texture['magFilter'];
  RepeatWrapping: Texture['wrapS'];
}

/** The noise functions in GLSL. volAt(p) gives the four channels at p, in a unit cube that tiles. */
export const VOL_NOISE = /* glsl */`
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

// One bake per renderer and size.
const made = new WeakMap<WebGLRenderer, Map<number, Texture>>();

/**
 * Returns the noise volume for this renderer; the first call bakes it, one slice per draw.
 * size is the cube's edge in texels: 64 costs about 1 MB, 96 about 3.5 MB.
 */
export function volTex(three: VolThree, renderer: WebGLRenderer, size = 64): Texture {
  let sizes = made.get(renderer);
  const kept = sizes?.get(size);
  if (kept) return kept;
  const rt = new three.WebGL3DRenderTarget(size, size, size, { depthBuffer: false });
  rt.texture.minFilter = rt.texture.magFilter = three.LinearFilter;
  rt.texture.wrapS = rt.texture.wrapT = rt.texture.wrapR = three.RepeatWrapping;
  const bake = new three.ShaderMaterial({
    uniforms: { uZ: { value: 0 } }, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`varying vec2 vUv; uniform float uZ;
    ${VOL_NOISE}
    void main() { gl_FragColor = volAt(vec3(vUv, uZ)); }`,
  });
  const quad = new three.Mesh(new three.PlaneGeometry(2, 2), bake), flat = new three.Camera();
  const keep = renderer.getRenderTarget();
  for (let z = 0; z < size; z++) {
    bake.uniforms.uZ.value = (z + 0.5) / size;
    renderer.setRenderTarget(rt, z);
    renderer.render(quad, flat);
  }
  renderer.setRenderTarget(keep);
  bake.dispose(); quad.geometry.dispose();
  if (!sizes) made.set(renderer, sizes = new Map());
  sizes.set(size, rt.texture);
  return rt.texture;
}
