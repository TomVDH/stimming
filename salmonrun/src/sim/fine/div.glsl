// Fine pass 4: the divergence; walls carry no flow.
uniform sampler2D uVel;
vec2 V(ivec2 p) {
  ivec2 c = clamp(p, ivec2(0), ivec2(fineSize()) - 1);
  return solid(coarseAt(vec2(c) + 0.5)) ? vec2(0.0) : texelFetch(uVel, c, 0).xy;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float d = (V(p + ivec2(1, 0)).x - V(p - ivec2(1, 0)).x + V(p + ivec2(0, 1)).y - V(p - ivec2(0, 1)).y) / (2.0 * uDxF);
  o = vec4(d, 0.0, 0.0, 0.0);
}
