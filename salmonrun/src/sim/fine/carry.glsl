// Fine pass 7: carry the dye one step on the fine flow.
// The first half of a MacCormack step: a plain backward look.
uniform sampler2D uVel;
uniform sampler2D uDye;
void main() {
  vec2 fs = fineSize(), x = gl_FragCoord.xy;
  vec2 v = texelFetch(uVel, ivec2(x), 0).xy;
  o = texture(uDye, (x - uDt * v / uDxF) / fs);
}
