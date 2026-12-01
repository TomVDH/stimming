precision highp float;
precision highp sampler2D;

// State: x is depth, y and z are face velocities.
// y is the velocity through the cell's +x face; z through its +y face.
uniform sampler2D uState;
// Bed: x is bed height, y is first depth, w is inflow weight.
uniform sampler2D uBed;
uniform float uDx;
uniform float uDt;

const float G = 9.81;
// A cell with less water than EPS is dry.
const float EPS = 0.002;

ivec2 inGrid(ivec2 p) { return clamp(p, ivec2(0), textureSize(uState, 0) - 1); }
vec4 S(ivec2 p) { return texelFetch(uState, inGrid(p), 0); }
float B(ivec2 p) { return texelFetch(uBed, inGrid(p), 0).x; }

// The state's channel c at grid point q, in cell units.
float bilinear(vec2 q, int c) {
  vec2 f = q - 0.5;
  ivec2 i = ivec2(floor(f));
  vec2 t = fract(f);
  float a = S(i)[c], b = S(i + ivec2(1, 0))[c];
  float d = S(i + ivec2(0, 1))[c], e = S(i + ivec2(1, 1))[c];
  return mix(mix(a, b, t.x), mix(d, e, t.x), t.y);
}
