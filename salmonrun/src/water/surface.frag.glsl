precision highp float;
#include <packing>
// 0 scene, 1 depth, 2 speed, 3 Froude.
uniform int uMode;
uniform float uMesh;
uniform float uTime;
uniform vec3 uSun;
uniform vec3 uSunColor;
uniform vec3 uFogColor;
uniform vec2 uFog;
// The bed and banks without water: colour and depth.
uniform sampler2D uScene;
uniform sampler2D uSceneDepth;
uniform vec2 uRes;
uniform float uNear;
uniform float uFar;
// The focal length in pixels.
uniform float uFocal;
in float vH;
in vec2 vVel;
in vec3 vN;
in vec3 vWorld;
in vec2 vCell;
in float vFoam;
out vec4 o;

// Tannin absorbs blue first: tea in the shallows, black in the pools.
// Per metre of path, in linear red, green, blue.
const vec3 SIGMA = vec3(1.9, 3.8, 6.8);
// The little light the brown water scatters back.
const vec3 SCATTER = vec3(0.016, 0.008, 0.003);
// One flow-map cycle in seconds.
const float CYCLE = 0.6;
// Foam resets faster, so its flecks do not stretch into streaks.
const float FOAM_CYCLE = 0.7;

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

// The mirror: dark forest at the horizon, overcast sky above.
vec3 sky(vec3 r) {
  vec3 forest = vec3(0.018, 0.026, 0.017);
  vec3 cloud = vec3(0.42, 0.44, 0.41);
  return mix(forest, cloud, smoothstep(0.08, 0.55, r.y));
}

// The ray distance to the bed at a screen point.
float bedDist(vec2 uv, float cosView) {
  float z = perspectiveDepthToViewZ(texture(uSceneDepth, uv).x, uNear, uFar);
  return -z / cosView;
}

void main() {
  if (vH < 0.004) discard;
  vec3 toEye = cameraPosition - vWorld;
  float dist = length(toEye);
  vec3 d = -toEye / dist;
  float speed = length(vVel);
  vec3 c;
  float a = 1.0;

  if (uMode == 0) {
    // Ripples ride the flow: two noise layers, each reset half a cycle apart.
    float foot = wtFoot(dist, max(-d.y, 0.0), uFocal);
    float ph = fract(uTime / CYCLE);
    float ph2 = fract(ph + 0.5);
    float w = abs(1.0 - 2.0 * ph);
    vec2 p = vWorld.xz;
    // Faster water is rougher.
    float chop = 0.05 + 0.32 * smoothstep(0.1, 1.6, speed);
    float sigA = 0.0, sigB = 0.0;
    vec2 gA = wtChopN((p - vVel * ph * CYCLE) * 4.0, uTime * 0.6, foot * 4.0, chop, 5, sigA);
    vec2 gB = wtChopN((p - vVel * ph2 * CYCLE) * 4.0 + 13.7, uTime * 0.6, foot * 4.0, chop, 5, sigB);
    vec2 slope = mix(gB, gA, w);
    float sig2 = 0.0006 + mix(sigB, sigA, w);
    vec3 n = normalize(normalize(vN) + vec3(-slope.x, 0.0, -slope.y));

    // The bed through the water, bent by the surface.
    vec2 uv = gl_FragCoord.xy / uRes;
    vec3 fwd = -vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z);
    float cosView = max(dot(d, fwd), 0.05);
    float path = max(bedDist(uv, cosView) - dist, 0.0);
    vec2 uvR = uv + n.xz * 0.05 * clamp(path, 0.0, 1.0) / max(dist * 0.15, 1.0);
    // A bent ray that lands on something above the water keeps the straight one.
    float pathR = bedDist(uvR, cosView) - dist;
    if (pathR < 0.0) uvR = uv; else path = pathR;
    // The bed under water is darker: wet stone and a film of algae.
    vec3 bed = texture(uScene, uvR).rgb * 0.6;
    vec3 T = exp(-SIGMA * path);
    vec3 under = bed * T + SCATTER * (1.0 - T);

    // The surface mirror and the sun's glint on it.
    vec3 r = reflect(d, n);
    r.y = abs(r.y);
    float F = wtFresnel(d, n);
    c = mix(under, sky(r), F) + uSunColor * wtGlint(r, uSun, sig2, 0.06) * F * 1.2;

    // Foam: lace that the flow carries, thicker where the solve made more.
    float fp = fract(uTime / FOAM_CYCLE), fp2 = fract(fp + 0.5), fw = abs(1.0 - 2.0 * fp);
    vec2 q = (p - vVel * fp * FOAM_CYCLE) * 11.0, q2 = (p - vVel * fp2 * FOAM_CYCLE) * 11.0 + 5.3;
    float lace = mix(wtNoised(q2).x * 0.55 + wtNoised(q2 * 2.7).x * 0.45, wtNoised(q).x * 0.55 + wtNoised(q * 2.7).x * 0.45, fw);
    float cover = clamp(vFoam, 0.0, 1.0);
    float foam = smoothstep(lace - 0.05, lace + 0.05, cover * 1.0 - 0.12) * smoothstep(0.02, 0.12, cover);
    vec3 foamCol = vec3(0.4, 0.39, 0.35) * (0.6 + 0.4 * max(dot(n, uSun), 0.0));
    c = mix(c, foamCol, foam * 0.85);

    // The shore: the last centimetres fade into the wet bed.
    a = smoothstep(0.0, 0.025, vH);
  } else {
    float t = uMode == 1 ? vH / 1.2 : uMode == 2 ? speed / 2.0 : speed / sqrt(9.81 * max(vH, 0.004)) / 1.6;
    c = ramp(t);
    // Froude: a dark line marks critical flow.
    if (uMode == 3) c *= 0.35 + 0.65 * smoothstep(0.0, 0.04, abs(t - 1.0 / 1.6));
    // The ramp is in display colour; the output turns linear back to display.
    c = pow(c, vec3(2.2));
    a = 0.92;
  }
  if (uMesh > 0.5) {
    vec2 f = abs(fract(vCell) - 0.5);
    vec2 fw = fwidth(vCell);
    float line = 1.0 - min(smoothstep(0.5 - fw.x * 1.2, 0.5, f.x) + smoothstep(0.5 - fw.y * 1.2, 0.5, f.y), 1.0);
    c *= 0.3 + 0.7 * line;
  }
  float fog = smoothstep(uFog.x, uFog.y, dist);
  o = linearToOutputTexel(vec4(mix(c, uFogColor, fog), a));
}
