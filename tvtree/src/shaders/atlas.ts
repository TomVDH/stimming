import { LIB, BIG } from '../lib.ts';
import QUAD_VS from './quad.vert.glsl';

/* ---------- the channel atlas ---------- */
// Channels draw into one atlas of four by four tiles.
// Each tile is 160 by 120 pixels.
export const TW = 160, TH = 120, TC = 4;
export { QUAD_VS };
// One atlas shader per channel group; each holds 25 programmes.
export const atlasFS = (code: string) => `
uniform float uTime;
uniform vec4 uA[16], uB[16], uC[16], uD[16], uBig;
varying vec2 vUv;
${LIB}
${BIG}
${code}
void main() {
  vec2 fc = gl_FragCoord.xy, ts = vec2(${TW}.0, ${TH}.0);
  ivec2 tl = ivec2(floor(fc / ts));
  int i = tl.y * ${TC} + tl.x;
  vec2 uv = (fc - vec2(tl) * ts) / ts;
  vec4 A = uA[i], B = uB[i], C = uC[i], D = uD[i];
  float st = A.z, t = uTime + D.z;
  vec2 cu = uv;
  // A slipping picture rolls.
  // A weak signal tears sideways.
  cu.y = fract(cu.y + A.w);
  float ln = floor(uv.y * 120.0);
  cu.x += (h21(vec2(ln, floor(uTime * 25.0))) - 0.5) * 0.12 * st * st + sin(uv.y * 38.0 + uTime * 13.0) * 0.014 * B.w;
  vec3 col = channel(int(A.x + 0.5), cu, t, A.y, B.yz);
  if (B.x > 0.001) {
    vec2 P = C.xy + cu.x * (C.zw - C.xy) + cu.y * (D.xy - C.xy);
    col = mix(col, bigImage(P, uBig.y, uBig.zw, uBig.x), B.x);
  }
  float y = fract(uv.y + A.w);
  col *= mix(1.0, smoothstep(0.0, 0.05, y) * smoothstep(1.0, 0.93, y), step(0.002, abs(A.w)));
  float n = h21(floor(uv * ts) + mod(floor(uTime * 30.0), 97.0) * vec2(17.0, 23.0));
  col = mix(col, vec3(n * 0.95), st);
  gl_FragColor = vec4(col, 1.0);
}`;
