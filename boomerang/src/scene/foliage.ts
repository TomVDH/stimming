// Leaf and blade shading: one normal for both faces, and light from behind.
import type { MeshStandardMaterial } from 'three';
import { SUN } from './world.ts';

export function foliage<T extends MeshStandardMaterial>(material: T, glow: number): T {
  material.onBeforeCompile = shader => {
    shader.uniforms.uSun = { value: SUN };
    shader.uniforms.uGlow = { value: glow };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSun; uniform float uGlow;')
      // A back face keeps its normal, so it does not go black.
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float behind = pow(max(dot(normalize(-vViewPosition), normalize((viewMatrix * vec4(uSun, 0.0)).xyz)), 0.0), 4.0);
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.6, 1.2, 0.5) * behind * uGlow;`);
  };
  return material;
}
