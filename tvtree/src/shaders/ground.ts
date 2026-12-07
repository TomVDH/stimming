import { LIB } from '../lib.ts';
import GROUND_VS from './ground.vert.glsl';

/* ---------- the ground ---------- */
// The ground is a pool of dark earth that fades into the night.
// Screens and the lantern light it from above.
export { GROUND_VS };
export const GROUND_FS = `
uniform vec3 uSoil, uMoon, uLanP, uLanC;
uniform vec3 uTvP[16], uTvC[16];
varying vec3 vW;
${LIB}
void main() {
  float r = length(vW.xz * vec2(0.7, 1.0));
  vec3 base = uSoil * (0.7 + 0.6 * fbm(vW.xz * 2.5));
  vec3 col = base * 0.25;
  vec3 tv = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    vec3 L = uTvP[i] - vW;
    float d2 = dot(L, L);
    tv += uTvC[i] * max(L.y, 0.0) * inversesqrt(d2) / (1.0 + d2 * 1.6);
  }
  col += base * tv * 7.0;
  vec3 LL = uLanP - vW;
  float ld = dot(LL, LL);
  col += base * uLanC * max(LL.y, 0.0) * inversesqrt(ld) / (1.0 + ld * 2.5) * 4.0;
  // Moonlight grazes the far side of the patch, smooth and faint.
  // It fades before the patch edge, so no band shows.
  col += uMoon * 0.02 * smoothstep(0.0, -2.0, vW.z) * (1.0 - smoothstep(1.6, 3.6, r));
  gl_FragColor = vec4(col, 1.0 - smoothstep(2.6, 5.2, r));
}`;
