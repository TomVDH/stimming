import { LIB, BIG } from '../lib.ts';

/* ---------- the backdrop: a flat night, and the big picture's ghost ---------- */
export const BG_FS = `
uniform vec3 uTop, uMid, uLow;
uniform vec2 uBase;
uniform float uAspect, uGhost;
uniform vec4 uBig, uView, uProg, uSpot[4];
uniform sampler2D tAtlas;
uniform vec3 uAmb, uSpotC[4];
varying vec2 vUv;
${LIB}
${BIG}
// One soft read of the party's programme tile; uv runs 0 to 1 across the tile.
vec3 tile(vec2 uv) {
  vec2 o = vec2(0.025);
  vec3 c = texture2D(tAtlas, uProg.xy + uv * 0.25).rgb;
  c += texture2D(tAtlas, uProg.xy + clamp(uv + vec2(o.x, 0.0), 0.0, 1.0) * 0.25).rgb;
  c += texture2D(tAtlas, uProg.xy + clamp(uv - vec2(o.x, 0.0), 0.0, 1.0) * 0.25).rgb;
  c += texture2D(tAtlas, uProg.xy + clamp(uv + vec2(0.0, o.y), 0.0, 1.0) * 0.25).rgb;
  c += texture2D(tAtlas, uProg.xy + clamp(uv - vec2(0.0, o.y), 0.0, 1.0) * 0.25).rgb;
  return pow(c * 0.2, vec3(2.2));
}
void main() {
  // A flat night: three bands of violet, no glow.
  float y = vUv.y;
  vec3 col = mix(uLow, uMid, smoothstep(0.0, 0.45, y));
  col = mix(col, uTop, smoothstep(0.55, 1.0, y));
  // The trunk darkens its footprint.
  vec2 b = (vUv - uBase) * vec2(uAspect, 1.0);
  col *= 1.0 - 0.6 * exp(-dot(b / vec2(0.13, 0.022), b / vec2(0.13, 0.022)));
  // The crown-centred falloff lights the ambient and the party wash.
  vec2 w = (vUv - vec2(0.5, 0.6)) * vec2(uAspect, 1.0);
  float wash = exp(-dot(w / vec2(0.9, 0.7), w / vec2(0.9, 0.7)));
  // The lit channels tint the whole night a little.
  col += uAmb * 0.05 * wash;
  // Sets that share a channel glow softly where they hang.
  vec2 q = vUv * 2.0 - 1.0;
  for (int k = 0; k < 4; k++) {
    vec2 d = (q - uSpot[k].xy) * vec2(uAspect, 1.0);
    col += uSpotC[k] * uSpot[k].z * 0.06 * exp(-dot(d, d) / 0.12);
  }
  // While the sets agree, their picture lights the night behind the tree.
  if (uGhost > 0.001) {
    float k = smoothstep(0.0, 1.0, uGhost);
    vec2 P = (vUv * 2.0 - 1.0 - uView.xy) * vec2(uView.w, 1.0) * 0.5 / uView.z;
    bool prog = uProg.z > 0.5;
    // A programme party reads its own tile, kept upright at 4:3.
    vec3 g = prog ? tile(clamp(P * vec2(0.5, 0.5 * 4.0 / 3.0) + 0.5, 0.0, 1.0))
      : pow(bigImage(P, uBig.y, uBig.zw, uBig.x), vec3(2.2));
    // A wide soft projection of the picture.
    col += g * k * 0.15 * exp(-dot(P, P) * 0.1);
    // Five coarse samples average into one mean colour.
    vec3 m = vec3(0.0);
    for (int i = 0; i < 5; i++) {
      float a = float(i) * 1.2566;
      vec2 r = vec2(cos(a), sin(a)) * 0.9;
      m += prog ? pow(texture2D(tAtlas, uProg.xy + clamp(r * vec2(0.5, 0.5 * 4.0 / 3.0) + 0.5, 0.0, 1.0) * 0.25).rgb, vec3(2.2))
        : pow(bigImage(r, uBig.y, uBig.zw, uBig.x), vec3(2.2));
    }
    m *= 0.2;
    // The wash is broadest behind the crown and dim in the top band.
    col += m * k * 0.06 * wash * (1.0 - 0.5 * smoothstep(0.7, 1.0, y));
  }
  gl_FragColor = vec4(col, 1.0);
}`;
