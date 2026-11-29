// Fine pass 6: take the pressure's slope out, so the flow neither piles nor drains.
uniform sampler2D uVel;
uniform sampler2D uP;
float P(ivec2 p) { return texelFetch(uP, clamp(p, ivec2(0), ivec2(fineSize()) - 1), 0).x; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  if (solid(coarseAt(gl_FragCoord.xy))) { o = vec4(0.0); return; }
  vec2 v = texelFetch(uVel, p, 0).xy;
  v -= vec2(P(p + ivec2(1, 0)) - P(p - ivec2(1, 0)), P(p + ivec2(0, 1)) - P(p - ivec2(0, 1))) / (2.0 * uDxF);
  o = vec4(v, 0.0, 0.0);
}
