// The dye field: streaks and fine foam that ride the solved flow.
// It runs at twice the solve's grid and never resets, so it never loops.
// r: streak dye, 0 to 1. g: fine foam, 0 to 1.
uniform sampler2D uDye;
uniform vec2 uDyeSize;
uniform float uTime;
out vec4 o;

float dh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float dn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dh(i), dh(i + vec2(1.0, 0.0)), f.x), mix(dh(i + vec2(0.0, 1.0)), dh(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec2 grid = vec2(textureSize(uState, 0));
  // This texel's place in solve cells.
  vec2 q = gl_FragCoord.xy / uDyeSize * grid;
  // Face velocities sit on the faces, half a cell from the centres.
  vec2 vel = vec2(bilinear(q - vec2(0.5, 0.0), 1), bilinear(q - vec2(0.0, 0.5), 2));
  vec2 back = q - uDt * vel / uDx;
  vec4 d = texture(uDye, back / grid);
  float h = bilinear(q, 0);

  // New dye comes from time-varying noise, so no pattern repeats.
  float src = dn(q * 0.55 + vec2(uTime * 0.11, uTime * 0.07)) * 0.6 + dn(q * 1.7 - uTime * 0.23) * 0.4;
  // The shore, boulder tops and the inflow shed new dye; the shear makes streaks.
  float shore = 1.0 - smoothstep(0.03, 0.16, h);
  float inflow = 1.0 - smoothstep(1.0, 4.0, q.y);
  float rate = clamp(uDt * (0.04 + 2.5 * shore + 4.0 * inflow), 0.0, 1.0);
  float r = mix(d.r, src, rate);

  // Fine foam: the solve's foam cover, broken into flecks, then carried.
  float cover = bilinear(q, 3);
  float fleck = smoothstep(0.45, 0.75, dn(q * 3.1 + vec2(uTime * 1.3, -uTime * 0.9)));
  float g = max(d.g * exp(-uDt / 5.0), min(1.0, cover) * fleck * 0.9);

  // Dry ground holds no dye.
  if (h < EPS) { r = 0.5; g = 0.0; }
  o = vec4(r, clamp(g, 0.0, 1.0), 0.0, 1.0);
}
