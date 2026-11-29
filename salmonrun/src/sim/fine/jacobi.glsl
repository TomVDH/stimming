// Fine pass 5: one Jacobi sweep of the pressure; a wall takes this cell's value.
uniform sampler2D uP;
uniform sampler2D uDiv;
float P(ivec2 p, float self) {
  ivec2 c = clamp(p, ivec2(0), ivec2(fineSize()) - 1);
  return solid(coarseAt(vec2(c) + 0.5)) ? self : texelFetch(uP, c, 0).x;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float s = texelFetch(uP, p, 0).x;
  float d = texelFetch(uDiv, p, 0).x;
  float n = P(p + ivec2(1, 0), s) + P(p - ivec2(1, 0), s) + P(p + ivec2(0, 1), s) + P(p - ivec2(0, 1), s);
  o = vec4((n - d * uDxF * uDxF) * 0.25, 0.0, 0.0, 0.0);
}
