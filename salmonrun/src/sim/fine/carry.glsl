// Dye pass 1: carry the dye one step on the solve's flow.
// The first half of a MacCormack step: a plain backward look.
uniform sampler2D uDye;
void main() {
  vec2 fs = fineSize(), x = gl_FragCoord.xy;
  vec2 v = coarseVel(coarseAt(x));
  o = texture(uDye, (x - uDt * v / uDxF) / fs);
}
