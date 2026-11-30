// Fine pass 3: vorticity confinement keeps the eddies spinning.
uniform sampler2D uVel;
uniform sampler2D uCurl;
uniform float uEps;
float W(ivec2 p) { return texelFetch(uCurl, clamp(p, ivec2(0), ivec2(fineSize()) - 1), 0).x; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 v = texelFetch(uVel, p, 0).xy;
  if (solid(coarseAt(gl_FragCoord.xy))) { o = vec4(0.0); return; }
  vec2 g = vec2(abs(W(p + ivec2(1, 0))) - abs(W(p - ivec2(1, 0))), abs(W(p + ivec2(0, 1))) - abs(W(p - ivec2(0, 1))));
  vec2 n = g / (length(g) + 1e-5);
  float w = W(p);
  v += uDt * uEps * uDxF * vec2(n.y, -n.x) * w;
  o = vec4(v, 0.0, 0.0);
}
