import type { MeshStandardMaterial } from 'three';
import GRAIN from './grain.glsl';

/* ---------- roughness grain for the set materials ---------- */
// The grain breaks each highlight a little, like moulded plastic.
// amt is the roughness swing, plus or minus half.
export function addGrain<M extends MeshStandardMaterial>(m: M, amt: number): M {
  m.onBeforeCompile = sh => {
    sh.uniforms.uGrain = { value: amt };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGrainP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrainP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GRAIN}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + uGrain * grain(vGrainP), 0.04, 1.0);');
  };
  // Every grained material of one type shares a program.
  m.customProgramCacheKey = () => 'grain';
  return m;
}
