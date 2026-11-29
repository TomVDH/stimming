// Pass 2: the new depth and foam; velocities pass through.
uniform float uFlow;
// A touch: xy in cells, z the radius in cells, w the height in metres.
uniform vec4 uPoke;
out vec4 o;

// Foam lasts this long in still water and in fast water, in seconds.
// In a slow pool it drifts on; in fast water the bubbles break up.
const float FOAM_LIFE_SLOW = 18.0;
const float FOAM_LIFE_FAST = 4.0;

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
  float hNew = h - uDt / uDx * (fR - fL + fT - fB);
  // The inflow enters at the upstream cells.
  hNew += uDt * uFlow * texelFetch(uBed, p, 0).w;
  // A touch lifts wet water only.
  vec2 d = (vec2(p) + 0.5 - uPoke.xy) / uPoke.z;
  if (hNew > EPS) hNew += uPoke.w * exp(-dot(d, d));

  // Foam rides the cell-centre flow from where it was one step before.
  vec2 vc = 0.5 * vec2(uR + uL, vT + vB);
  float foam = bilinear(vec2(p) + 0.5 - uDt * vc / uDx, 3);
  // Fast shallow water and a falling surface make new foam.
  float froude = length(vc) / sqrt(G * max(h, 0.01));
  float make = smoothstep(0.55, 1.2, froude) * smoothstep(0.015, 0.06, h);
  float fall = (B(p - ey) + S(p - ey).x) - (B(p) + h);
  make = min(make + smoothstep(0.015, 0.08, fall), 1.0);
  float life = mix(FOAM_LIFE_SLOW, FOAM_LIFE_FAST, smoothstep(0.4, 1.3, length(vc)));
  // Foam rises toward what the water makes here, never past it, so it cannot pile up.
  // Downstream of the source it only decays: a thinning trail.
  foam *= exp(-uDt / life);
  if (make > foam) foam += (make - foam) * min(1.0, uDt * 3.0);
  foam = hNew > EPS ? foam : 0.0;
  o = vec4(max(hNew, 0.0), s.y, s.z, foam);
}
