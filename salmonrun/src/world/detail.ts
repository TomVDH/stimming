import type { MeshStandardMaterial } from 'three';

// GLSL: value noise and fbm for surface detail.
export const NOISE = /* glsl */`
float dHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float dNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dHash(i), dHash(i + vec2(1.0, 0.0)), f.x), mix(dHash(i + vec2(0.0, 1.0)), dHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float dFbm(vec2 p) { return 0.5 * dNoise(p) + 0.3 * dNoise(p * 2.03 + 7.1) + 0.2 * dNoise(p * 4.11 + 3.7); }
// A bump from a height's screen slopes, as three's bump map does it.
vec3 dBump(vec3 pos, vec3 n, float h, float face) {
  vec3 sx = normalize(dFdx(pos)), sy = normalize(dFdy(pos));
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * face;
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - g);
}
`;

// Hooks a standard material: a position varying, a colour step and a bump height.
// space: 'world' or 'local' position for the pattern.
// colour: GLSL that edits diffuseColor.rgb, given vec3 P.
// height: a GLSL expression in P for the bump, in metres.
// uniforms: extra uniforms the colour step reads; extra declares them.
export function detailed(m: MeshStandardMaterial, space: 'world' | 'local', colour: string, height: string, extra = '', uniforms: Record<string, { value: unknown }> = {}): void {
  // three caches programs by the hook's text, which is the same for every caller.
  // The key keeps each caller's shader apart.
  m.customProgramCacheKey = () => `${space}|${colour}|${height}|${extra}`;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const pos = space === 'world' ? '(modelMatrix * vec4(transformed, 1.0)).xyz' : 'position';
    const inst = space === 'world' ? '(modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz' : 'position';
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvP = ${inst};\n#else\nvP = ${pos};\n#endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP;\n${NOISE}\n${extra}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 P = vP;\n${colour}\n}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec3 P = vP; normal = dBump(-vViewPosition, normal, ${height}, faceDirection); }`);
  };
}
