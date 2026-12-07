import { LIB, BIG } from '../lib.ts';

/* ---------- the backdrop: a flat night, and the big picture's ghost ---------- */
export const BG_FS = `
uniform vec3 uTop, uMid, uLow;
uniform vec2 uBase;
uniform float uAspect, uGhost;
uniform vec4 uBig, uView;
varying vec2 vUv;
${LIB}
${BIG}
void main() {
  // A flat night: three bands of violet, no glow.
  float y = vUv.y;
  vec3 col = mix(uLow, uMid, smoothstep(0.0, 0.45, y));
  col = mix(col, uTop, smoothstep(0.55, 1.0, y));
  // The trunk darkens its footprint.
  vec2 b = (vUv - uBase) * vec2(uAspect, 1.0);
  col *= 1.0 - 0.6 * exp(-dot(b / vec2(0.13, 0.022), b / vec2(0.13, 0.022)));
  // While the sets agree, their picture glows faintly behind the tree.
  if (uGhost > 0.001) {
    vec2 P = (vUv * 2.0 - 1.0 - uView.xy) * vec2(uView.w, 1.0) * 0.5 / uView.z;
    vec3 g = pow(bigImage(P, uBig.y, uBig.zw, uBig.x), vec3(2.2));
    col += g * uGhost * uGhost * 0.045 * exp(-dot(P, P) * 0.14);
  }
  gl_FragColor = vec4(col, 1.0);
}`;
