// Pass 1: the new face velocities; the depth passes through.
uniform float uManning;
out vec4 o;

// The state's channel c at grid point q, in cell units.
float bilinear(vec2 q, int c) {
  vec2 f = q - 0.5;
  ivec2 i = ivec2(floor(f));
  vec2 t = fract(f);
  float a = S(i)[c], b = S(i + ivec2(1, 0))[c];
  float d = S(i + ivec2(0, 1))[c], e = S(i + ivec2(1, 1))[c];
  return mix(mix(a, b, t.x), mix(d, e, t.x), t.y);
}

// One face: this cell (h0, b0) and its next cell (h1, b1).
// along is the face's own velocity; cross is the other part there.
float face(float h0, float b0, float h1, float b1, float carried, float cross) {
  float e0 = b0 + h0, e1 = b1 + h1;
  // Gravity moves water down the surface slope.
  float u = carried - G * uDt * (e1 - e0) / uDx;
  // A dry cell gives no water.
  if (h0 < EPS) u = min(u, 0.0);
  if (h1 < EPS) u = max(u, 0.0);
  // A dry cell above the wet surface is a wall.
  if (h0 < EPS && e0 > e1) u = 0.0;
  if (h1 < EPS && e1 > e0) u = 0.0;
  // Manning friction, implicit, so thin water cannot overshoot.
  float hf = max(0.5 * (h0 + h1), 0.02);
  u /= 1.0 + uDt * G * uManning * uManning * length(vec2(u, cross)) / pow(hf, 1.3333);
  // This limit keeps every depth at zero or above in pass 2.
  float lim = 0.25 * uDx / uDt;
  return clamp(u, -lim, lim);
}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 n = textureSize(uState, 0);
  ivec2 ex = ivec2(1, 0), ey = ivec2(0, 1);
  vec4 s = S(p);
  float h0 = s.x, b0 = B(p);

  // The other velocity part at each face: the mean of four faces.
  float vAtU = 0.25 * (s.z + S(p + ex).z + S(p - ey).z + S(p + ex - ey).z);
  float uAtV = 0.25 * (s.y + S(p + ey).y + S(p - ex).y + S(p + ey - ex).y);
  // Each velocity comes from the point the flow left one step before.
  vec2 here = vec2(p) + 0.5;
  float uAdv = bilinear(here - uDt * vec2(s.y, vAtU) / uDx, 1);
  float vAdv = bilinear(here - uDt * vec2(uAtV, s.z) / uDx, 2);

  float u = face(h0, b0, S(p + ex).x, B(p + ex), uAdv, vAtU);
  float v = face(h0, b0, S(p + ey).x, B(p + ey), vAdv, uAtV);
  // The side edges are walls.
  if (p.x == n.x - 1) u = 0.0;
  // The far edge lets the water leave at critical speed.
  if (p.y == n.y - 1) v = h0 > EPS ? sqrt(G * h0) : 0.0;
  o = vec4(h0, u, v, 0.0);
}
