// Fine pass 2: the curl of the velocity.
uniform sampler2D uVel;
vec2 V(ivec2 p) { return texelFetch(uVel, clamp(p, ivec2(0), ivec2(fineSize()) - 1), 0).xy; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float w = (V(p + ivec2(1, 0)).y - V(p - ivec2(1, 0)).y - V(p + ivec2(0, 1)).x + V(p - ivec2(0, 1)).x) / (2.0 * uDxF);
  o = vec4(w, 0.0, 0.0, 0.0);
}
