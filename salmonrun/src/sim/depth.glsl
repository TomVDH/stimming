// Pass 2: the new depth from the face flows; velocities pass through.
uniform float uFlow;
// A touch: xy in cells, z the radius in cells, w the height in metres.
uniform vec4 uPoke;
out vec4 o;

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 n = textureSize(uState, 0);
  ivec2 ex = ivec2(1, 0), ey = ivec2(0, 1);
  vec4 s = S(p);
  float h = s.x;
  // The near and left edges are walls.
  float uR = s.y, uL = p.x > 0 ? S(p - ex).y : 0.0;
  float vT = s.z, vB = p.y > 0 ? S(p - ey).z : 0.0;
  // Each face carries the depth of the cell the flow leaves.
  float fR = uR * (uR > 0.0 ? h : S(p + ex).x);
  float fL = uL * (uL > 0.0 ? S(p - ex).x : h);
  float fT = vT * (vT > 0.0 || p.y == n.y - 1 ? h : S(p + ey).x);
  float fB = vB * (vB > 0.0 ? S(p - ey).x : h);
  h -= uDt / uDx * (fR - fL + fT - fB);
  // The inflow enters at the upstream cells.
  h += uDt * uFlow * texelFetch(uBed, p, 0).w;
  // A touch lifts wet water only.
  vec2 d = (vec2(p) + 0.5 - uPoke.xy) / uPoke.z;
  if (h > EPS) h += uPoke.w * exp(-dot(d, d));
  o = vec4(max(h, 0.0), s.y, s.z, 0.0);
}
