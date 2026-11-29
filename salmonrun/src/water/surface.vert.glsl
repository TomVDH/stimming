precision highp float;
precision highp sampler2D;
// The state: depth, then the two face velocities.
uniform sampler2D uState;
// The bed: height in x.
uniform sampler2D uBed;
uniform float uDx;
// The reach in metres: length along, width across.
uniform vec2 uSize;
// position.xy is the cell: i across, j along.
out float vH;
out vec2 vVel;
out vec3 vN;
out vec3 vWorld;
out vec2 vCell;
// Painted spawning gravel under this vertex, 0 or 1.
out float vGravel;
// The solve's foam cover, 0 to 1.5: made at drops and fast shallows, carried downstream.
out float vFoam;

const float EPS = 0.002;
ivec2 inGrid(ivec2 p) { return clamp(p, ivec2(0), textureSize(uState, 0) - 1); }
vec4 S(ivec2 p) { return texelFetch(uState, inGrid(p), 0); }
float B(ivec2 p) { return texelFetch(uBed, inGrid(p), 0).x; }

// The surface at q; a dry cell takes the fallback height.
float surf(ivec2 q, float fallback) {
  float h = S(q).x;
  return h > EPS ? B(q) + h : fallback;
}

void main() {
  ivec2 p = ivec2(position.xy);
  ivec2 ex = ivec2(1, 0), ey = ivec2(0, 1);
  vec4 s = S(p);
  float b = B(p);
  float e = b + s.x;
  if (s.x <= EPS) {
    // A dry cell takes its highest wet neighbour's surface.
    // The bed then hides the water past the shore.
    float best = -1e9;
    ivec2 nb[4] = ivec2[4](ex, -ex, ey, -ey);
    for (int k = 0; k < 4; k++) {
      float h = S(p + nb[k]).x;
      if (h > EPS) best = max(best, B(p + nb[k]) + h);
    }
    e = best > -1e8 ? best : b - 0.05;
  }
  // World x runs along the reach; world z runs across it.
  float dEx = (surf(p + ey, e) - surf(p - ey, e)) / (2.0 * uDx);
  float dEz = (surf(p + ex, e) - surf(p - ex, e)) / (2.0 * uDx);
  vN = normalize(vec3(-dEx, 1.0, -dEz));
  vH = s.x;
  // The cell-centre velocity, in world x and z.
  vVel = vec2(0.5 * (s.z + S(p - ey).z), 0.5 * (s.y + S(p - ex).y));
  vCell = position.xy;
  vGravel = texelFetch(uBed, inGrid(p), 0).z;
  vFoam = s.w;
  vec3 w = vec3((position.y + 0.5) * uDx - 0.5 * uSize.x, e, (position.x + 0.5) * uDx - 0.5 * uSize.y);
  vWorld = w;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
