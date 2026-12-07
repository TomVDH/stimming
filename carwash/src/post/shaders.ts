// Load order: scene/scene runs first.
import '../scene/scene.ts';
import { BOKEH } from '../../../shared/bokeh.js';
import { GRADE } from '../../../shared/grade.js';
import { OUTPUT } from '../../../shared/output.js';

// Box steps down; depth rides along in alpha.
export const DOWN_FS = `#version 300 es
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uTx, uDst;
out vec4 outC;
void main() {
  vec2 uv = gl_FragCoord.xy / uDst;
  outC = 0.25 * (texture(tSrc, uv + uTx * vec2(-1.0, -1.0)) + texture(tSrc, uv + uTx * vec2(1.0, -1.0))
    + texture(tSrc, uv + uTx * vec2(-1.0, 1.0)) + texture(tSrc, uv + uTx * vec2(1.0, 1.0)));
}`;
// The eye focuses on the glass, so the tunnel opens into discs. Near things stay sharper.
export const BOK_FS = `#version 300 es
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uRad, uDst;
uniform float uFocus, uRim;
out vec4 outC;
${BOKEH}
void main() {
  vec2 uv = gl_FragCoord.xy / uDst;
  float z = max(texture(tSrc, uv).a, 0.2);
  float coc = clamp(abs(1.0 / uFocus - 1.0 / z) * uFocus, 0.12, 1.0);
  outC = vec4(bokeh(tSrc, uv, uRad * coc, 0.0, 0.015, 500.0, uRim), 1.0);
}`;

// A soft knee picks the light for the bloom; halos lean a little toward white.
export const KNEE_FS = `#version 300 es
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uTx, uDst;
uniform float uThr, uKnee;
out vec4 outC;
void main() {
  vec2 uv = gl_FragCoord.xy / uDst;
  vec3 c = 0.25 * (texture(tSrc, uv + uTx * vec2(-1.0, -1.0)).rgb + texture(tSrc, uv + uTx * vec2(1.0, -1.0)).rgb
    + texture(tSrc, uv + uTx * vec2(-1.0, 1.0)).rgb + texture(tSrc, uv + uTx * vec2(1.0, 1.0)).rgb);
  float br = max(c.r, max(c.g, c.b));
  // Light just over the threshold eases in, so no hard rim forms round a sign.
  float s = clamp(br - uThr + uKnee, 0.0, 2.0 * uKnee);
  s = s * s / (4.0 * uKnee + 1e-4);
  c *= max(s, br - uThr) / max(br, 1e-4);
  // A sign's halo is a little paler than its tube, so it never floods one flat colour.
  c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), 0.25);
  outC = vec4(min(c, vec3(8.0)), 1.0);
}`;

export const FINAL_FS = `#version 300 es
precision highp float;
out vec4 outC;
uniform sampler2D tPane, tBloom;
uniform vec2 uRes;
uniform vec3 uTint;
uniform float uBloomK, uVig, uGrain, uSeed, uExpo, uFade;
${GRADE}
${OUTPUT}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 col = texture(tPane, uv).rgb + texture(tBloom, uv).rgb * uBloomK;
  col = gdGrade(col, uv, uRes.x / uRes.y, gl_FragCoord.xy + vec2(uSeed * 37.0, uSeed * 91.0), uTint, uVig, 0.4, uGrain);
  col *= uFade * uExpo;
  // The hottest light goes toward white before the curve, so tube cores burn white, not flat.
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(col, vec3(max(col.r, max(col.g, col.b))), smoothstep(1.0, 5.0, l) * 0.55);
  vec3 c = ouSrgb(ouAces(col));
  // Two hashes give a triangular dither of one step: dark gradients do not band.
  c += (ouHash(gl_FragCoord.xy) + ouHash(gl_FragCoord.xy + vec2(71.3, 19.7)) - 1.0) / 255.0;
  outC = vec4(c, 1.0);
}`;
// A plain copy keeps the glass when the frame changes size.
export const COPY_FS = `#version 300 es
precision highp float;
uniform sampler2D tA, tB;
uniform vec2 uDst;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
void main() { vec2 uv = gl_FragCoord.xy / uDst; o0 = texture(tA, uv); o1 = texture(tB, uv); }`;
