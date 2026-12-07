// Weathering for the rig's PBR materials: rust streaks, grime, the splash zone, wet steel.
// It patches a MeshStandardMaterial; the instance colours stay the base.
import type { MeshStandardMaterial } from 'three';

// uWet is 0 dry to 1 soaked; the storm and the spray set it.
export const wearU = { uWet: { value: 0 } };

const VS_HEAD = /* glsl */`
varying vec3 vWearL;
varying float vWearY;
`;
const VS_BODY = /* glsl */`
#include <begin_vertex>
vec4 wearL = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
wearL = instanceMatrix * wearL;
#endif
// Local place for the noise, so a turning crane keeps its marks.
vWearL = wearL.xyz;
vWearY = (modelMatrix * wearL).y;
`;
const FS_HEAD = /* glsl */`
uniform float uWet;
varying vec3 vWearL;
varying float vWearY;
float wearH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float wearN(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wearH(i), wearH(i + vec3(1, 0, 0)), f.x), mix(wearH(i + vec3(0, 1, 0)), wearH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(wearH(i + vec3(0, 0, 1)), wearH(i + vec3(1, 0, 1)), f.x), mix(wearH(i + vec3(0, 1, 1)), wearH(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
`;

/**
 * Adds the wear to a material. rust and grime are 0 to 1.
 * Each call needs its own key, so each material gets its own program.
 */
export function wear(mat: MeshStandardMaterial, key: string, rust: number, grime: number) {
  const R = rust.toFixed(3), G = grime.toFixed(3);
  mat.customProgramCacheKey = () => 'wear-' + key;
  mat.onBeforeCompile = sh => {
    sh.uniforms.uWet = wearU.uWet;
    sh.vertexShader = VS_HEAD + sh.vertexShader.replace('#include <begin_vertex>', VS_BODY);
    sh.fragmentShader = FS_HEAD + sh.fragmentShader
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
  // Streaks run down the steel: the noise stretches tall.
  float wearS = wearN(vWearL * vec3(0.9, 0.07, 0.9)) * 0.65 + wearN(vWearL * vec3(2.3, 0.25, 2.3)) * 0.35;
  float wearB = wearN(vWearL * 0.45 + 13.0);
  float wearR = smoothstep(0.55, 0.85, wearS * 0.7 + wearB * 0.45) * ${R};
  // Rust in linear light: a dark brown, not an orange.
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.038, 0.017) * (0.6 + 0.6 * wearB), wearR);
  diffuseColor.rgb *= 1.0 - ${G} * (1.0 - wearS);
  // The splash zone: dark wet steel, and weed at the waterline.
  float wearZ = 1.0 - smoothstep(4.0, 15.0, vWearY);
  diffuseColor.rgb *= 1.0 - 0.5 * wearZ;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.075, 0.045), 0.8 * (1.0 - smoothstep(0.0, 4.0, vWearY)));
  // Wet paint and steel go darker.
  float wearW = max(uWet, wearZ);
  diffuseColor.rgb *= 1.0 - 0.3 * uWet;`)
      .replace('#include <roughnessmap_fragment>', /* glsl */`#include <roughnessmap_fragment>
  // Rust is rough; a film of water is smooth.
  roughnessFactor = clamp(roughnessFactor + 0.3 * wearR - 0.5 * wearW * roughnessFactor, 0.1, 1.0);`);
  };
}
