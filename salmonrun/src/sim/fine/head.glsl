precision highp float;
precision highp sampler2D;

// The fine fluid: twice the solve's grid, about 6 cm a cell.
// It rides the solve's depth-averaged flow and adds eddies the solve cannot hold.
// uCoarse: the solve state (depth, face u, face v, foam). Nearest filter.
uniform sampler2D uCoarse;
uniform float uDt;
// The fine cell size in metres.
uniform float uDxF;
out vec4 o;

const float EPS = 0.002;

// The fine grid size in cells.
vec2 fineSize() { return vec2(textureSize(uCoarse, 0)) * 2.0; }
// This texel's place in coarse cells.
vec2 coarseAt(vec2 fragXY) { return fragXY * 0.5; }

vec4 C(ivec2 p) { return texelFetch(uCoarse, clamp(p, ivec2(0), textureSize(uCoarse, 0) - 1), 0); }
// The coarse channel c at a point q in coarse cells; centres at k + 0.5.
float cBilinear(vec2 q, int c) {
  vec2 f = q - 0.5;
  ivec2 i = ivec2(floor(f));
  vec2 t = fract(f);
  return mix(mix(C(i)[c], C(i + ivec2(1, 0))[c], t.x), mix(C(i + ivec2(0, 1))[c], C(i + ivec2(1, 1))[c], t.x), t.y);
}
// The coarse flow in metres per second; faces sit half a cell off.
vec2 coarseVel(vec2 q) { return vec2(cBilinear(q - vec2(0.5, 0.0), 1), cBilinear(q - vec2(0.0, 0.5), 2)); }
float coarseDepth(vec2 q) { return cBilinear(q, 0); }
// A cell with water under 3 cm is a wall to the fine fluid.
bool solid(vec2 q) { return coarseDepth(q) < 0.03; }
