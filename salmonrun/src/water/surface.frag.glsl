precision highp float;
// 0 scene, 1 depth, 2 speed, 3 Froude.
uniform int uMode;
uniform float uMesh;
uniform vec3 uSun;
uniform vec3 uFogColor;
uniform vec2 uFog;
in float vH;
in vec2 vVel;
in vec3 vN;
in vec3 vWorld;
in vec2 vCell;
out vec4 o;

// A model ramp: deep blue, cyan, green, yellow, red.
vec3 ramp(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c0 = vec3(0.05, 0.1, 0.45), c1 = vec3(0.1, 0.6, 0.85), c2 = vec3(0.3, 0.8, 0.3);
  vec3 c3 = vec3(0.95, 0.85, 0.2), c4 = vec3(0.85, 0.2, 0.1);
  if (t < 0.25) return mix(c0, c1, t * 4.0);
  if (t < 0.5) return mix(c1, c2, t * 4.0 - 1.0);
  if (t < 0.75) return mix(c2, c3, t * 4.0 - 2.0);
  return mix(c3, c4, t * 4.0 - 3.0);
}

void main() {
  if (vH < 0.004) discard;
  vec3 n = normalize(vN);
  vec3 view = normalize(cameraPosition - vWorld);
  float speed = length(vVel);
  vec3 c;
  float a;
  if (uMode == 0) {
    // Tannin water: tea in the shallows, near black in the pools.
    float k = 1.0 - exp(-vH * 3.2);
    c = mix(vec3(0.42, 0.28, 0.14), vec3(0.06, 0.035, 0.02), k);
    a = 0.35 + 0.6 * (1.0 - exp(-vH * 6.0));
    float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, view), 0.0), 5.0);
    c = mix(c, vec3(0.62, 0.68, 0.66), fres * 0.8);
    a = max(a, fres);
    vec3 hv = normalize(uSun + view);
    c += vec3(1.0, 0.95, 0.85) * pow(max(dot(n, hv), 0.0), 180.0) * 0.8;
  } else {
    float t = uMode == 1 ? vH / 1.2 : uMode == 2 ? speed / 2.0 : speed / sqrt(9.81 * max(vH, 0.004)) / 1.6;
    c = ramp(t);
    // Froude: a dark line marks critical flow.
    if (uMode == 3) c *= 0.35 + 0.65 * smoothstep(0.0, 0.04, abs(t - 1.0 / 1.6));
    a = 0.92;
  }
  if (uMesh > 0.5) {
    vec2 f = abs(fract(vCell) - 0.5);
    vec2 w = fwidth(vCell);
    float line = 1.0 - min(smoothstep(0.5 - w.x * 1.2, 0.5, f.x) + smoothstep(0.5 - w.y * 1.2, 0.5, f.y), 1.0);
    c = mix(vec3(0.0), c, 0.55 + 0.45 * line);
  }
  float fog = smoothstep(uFog.x, uFog.y, length(cameraPosition - vWorld));
  o = vec4(mix(c, uFogColor, fog), a);
}
