import type { Color, MeshStandardMaterial } from 'three';
import GRAIN from './grain.glsl';

/* ---------- roughness grain for the set materials ---------- */
// The grain breaks each highlight a little, like moulded plastic.
// amt is the roughness swing, plus or minus half.
// A rim uniform adds a faint edge light, for the hovered set.
export type Rim = { uRim: { value: number }; uRimC: { value: Color } };
export function addGrain<M extends MeshStandardMaterial>(m: M, amt: number, rim?: Rim): M {
  m.onBeforeCompile = sh => {
    sh.uniforms.uGrain = { value: amt };
    if (rim) Object.assign(sh.uniforms, rim);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGrainP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrainP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GRAIN}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + uGrain * grain(vGrainP), 0.04, 1.0);');
    // The rim light grows toward grazing angles.
    if (rim) sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uRim;\nuniform vec3 uRimC;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uRimC * uRim * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);');
  };
  // Every grained material of one type shares a program.
  m.customProgramCacheKey = () => (rim ? 'grain-rim' : 'grain');
  return m;
}
