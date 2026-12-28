// @ts-check
// Shared GLSL: the flash guard. It keeps broken light out of a blur.
// A half-float buffer holds 65504 at most; more light becomes Inf.
// Some drivers also give NaN. The tone curve turns both into black.
// A blur spreads one such pixel into a black blot.
// Paste FLASHGUARD into a fragment shader. It declares no uniforms.
//
// Read a scene texel through it before a blur or a bloom:
//   vec3 c = fgSafe(texture(tScene, uv).rgb);
// Or guard the colour a scene pass writes:
//   outC = vec4(fgSafe(col), 1.0);
// NaN becomes 0. Inf and overflow become 60000, so a hot light stays bright.
// It compiles in raw WebGL2 and in a three.js ShaderMaterial.
// A three.js toy imports flashguard-three.js for its UnrealBloomPass.

/** The front: the guard has no knobs. @type {import('./fx-spec.js').FxSpec} */
export const FLASHGUARD_FX = { id: 'flashguard', role: 'part', partners: ['glow', 'crt'], group: 'Flash guard', defaults: {}, rows: [], sections: [] };

/** GLSL: `vec3 fgSafe(vec3 c)`. */
export const FLASHGUARD = /* glsl */`
vec3 fgSafe(vec3 c) {
  // NaN fails every comparison, so the second test catches it too.
  if (any(isnan(c)) || !all(greaterThanEqual(c, vec3(-1e9)))) c = vec3(0.0);
  return clamp(c, 0.0, 6e4);
}
`;
