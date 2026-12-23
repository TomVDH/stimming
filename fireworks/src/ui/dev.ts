import { applyCover } from '../sky/weather.ts';
import { POST } from '../post/chain.ts';
import { bloomPass, COOL, CU, flarePass, FX, grade, U } from '../main.ts';
export function applyFX() {
  bloomPass.strength = FX.bloom; bloomPass.radius = FX.bloomRadius; bloomPass.threshold = FX.bloomThreshold;
  flarePass.uniforms.uSt.value.set(FX.flare, FX.flareLength, FX.flareThin, FX.flareWarmth);
  flarePass.uniforms.uGh.value.set(FX.ghosts, FX.ghostSpread);
  U.uCloud.value.x = FX.cloudBase; U.uCloud.value.y = FX.cloudDepth;
  applyCover();
  CU.uGlow.value = FX.cloudGlow;
  U.uCool.value.copy(COOL).multiplyScalar(FX.ambient);
  U.uHaze.value = FX.haze * 0.001;
  grade.uniforms.uVig.value = FX.vignette;
  grade.uniforms.uGrain.value = FX.grain;
  grade.uniforms.uTint.value.set(...POST.tint.map(v => v * FX.lift));
}
