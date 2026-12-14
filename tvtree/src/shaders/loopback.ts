/* ---------- the loopback encode: the linear scene to picture values ---------- */
// The tube shader reads picture values and decodes them with a 2.2 power.
// The scene target is linear, so this pass tone maps and encodes to match.
export const LOOP_FS = `
uniform sampler2D tScene;
varying vec2 vUv;
// The same neutral curve and exposure as the last pass of the main view.
vec3 neutral(vec3 c) {
  const float start = 0.8 - 0.04, desat = 0.15;
  c = max(c, 0.0) * 0.95;
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < start) return c;
  float d = 1.0 - start, top = 1.0 - d * d / (peak + d - start);
  c *= top / peak;
  float g = 1.0 - 1.0 / (desat * (peak - top) + 1.0);
  return mix(c, vec3(top), g);
}
void main() {
  vec3 c = neutral(texture2D(tScene, vUv).rgb);
  gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
}
`;
