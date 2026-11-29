// Fine pass 1: carry the velocity, pull it toward the solve's flow, stop it at walls.
uniform sampler2D uVel;
// How fast the fine flow returns to the solve's flow, per second.
uniform float uNudge;
void main() {
  vec2 fs = fineSize(), x = gl_FragCoord.xy, q = coarseAt(x);
  if (solid(q)) { o = vec4(0.0); return; }
  vec2 v = texture(uVel, x / fs).xy;
  vec2 adv = texture(uVel, (x - uDt * v / uDxF) / fs).xy;
  adv += (coarseVel(q) - adv) * min(1.0, uDt * uNudge);
  o = vec4(adv, 0.0, 0.0);
}
