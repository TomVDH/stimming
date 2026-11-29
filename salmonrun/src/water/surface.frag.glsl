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
// The dye field and the solve's grid size in cells.
// 1 while the camera is under the water.
uniform float uUnder;
uniform sampler2D uDye;
uniform vec2 uGrid;
in float vH;
in vec2 vVel;
in vec3 vN;
in vec3 vWorld;
in vec2 vCell;
in float vGravel;
out vec4 o;

// Tannin absorbs blue first: tea in the shallows, black in the pools.
// Per metre of path, in linear red, green, blue.
const vec3 SIGMA = vec3(1.2, 2.4, 4.6);
// The little light the brown water scatters back.
const vec3 SCATTER = vec3(0.016, 0.008, 0.003);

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

// The mirror: dark forest at the horizon, overcast sky above,
// and overhead the canopy: dark crowns of cedar and hemlock with bright gaps.
vec3 sky(vec3 r) {
  vec3 forest = vec3(0.018, 0.026, 0.017);
  vec3 cloud = vec3(0.5, 0.53, 0.5);
  vec3 c = mix(forest, cloud, smoothstep(0.08, 0.55, r.y));
  vec2 q = r.xz / max(r.y, 0.2) * 1.6;
  float crowns = smoothstep(0.38, 0.62, wtNoised(q).x * 0.6 + wtNoised(q * 2.7 + 3.1).x * 0.4);
  return mix(c, forest * 1.4, crowns * 0.85 * smoothstep(0.25, 0.7, r.y));
}

// The ray distance to the bed at a screen point.
float bedDist(vec2 uv, float cosView) {
  float z = perspectiveDepthToViewZ(texture(uSceneDepth, uv).x, uNear, uFar);
  return -z / cosView;
}

void main() {
  if (vH < 0.001) discard;
  vec3 toEye = cameraPosition - vWorld;
  float dist = length(toEye);
  vec3 d = -toEye / dist;
  float speed = length(vVel);
  vec3 c;
  float a = 1.0;

  if (uMode == 0) {
    // Ripples: the dye's streaks raise and lower the surface, carried by the flow.
    // A fine chop on top only stirs in time; nothing resets, so nothing pulses.
    vec2 duv = (vCell + 0.5) / uGrid;
    vec2 tx = 1.0 / (uGrid * 2.0);
    vec4 dye = texture(uDye, duv);
    float dA = texture(uDye, duv + vec2(tx.x, 0.0)).r - texture(uDye, duv - vec2(tx.x, 0.0)).r;
    float dL = texture(uDye, duv + vec2(0.0, tx.y)).r - texture(uDye, duv - vec2(0.0, tx.y)).r;
    // One texel is 6.25 cm; streak relief grows with the speed.
    float relief = 0.004 + 0.012 * smoothstep(0.1, 1.4, speed);
    vec2 slope = vec2(dL, dA) * relief / 0.125;
    float foot = wtFoot(dist, max(-d.y, 0.0), uFocal);
    float sig2 = 0.0006;
    float chop = 0.03 + 0.12 * smoothstep(0.2, 1.6, speed);
    slope += wtChopN(vWorld.xz * 4.0, uTime * 0.8, foot * 4.0, chop, 4, sig2);
    vec3 n = normalize(normalize(vN) + vec3(-slope.x, 0.0, -slope.y));

    if (uUnder > 0.5) {
      // From below: Snell's window shows the sky and the forest through a cone.
      // Outside the cone the surface mirrors the dark water.
      vec3 t = refract(d, -n, 1.33);
      // The mirror glows warmer toward the window, where light pours in.
      vec3 mirror = mix(vec3(0.028, 0.018, 0.007), vec3(0.07, 0.045, 0.018), smoothstep(0.15, 0.66, d.y));
      vec3 win = sky(vec3(t.x, abs(t.y), t.z)) * 0.7;
      float inside = dot(t, t) > 0.0 ? 1.0 : 0.0;
      // The window's rim is brightest, where the sky comes in low.
      float rim = inside * smoothstep(0.2, 0.0, t.y) * 0.5;
      c = mix(mirror, win * (1.0 + rim), inside);
      // Foam shades the window from below.
      float shade = smoothstep(0.25, 0.6, dye.g) * (0.7 + 0.3 * dye.r);
      c *= 1.0 - shade * 0.7;
      float fogU = smoothstep(uFog.x, uFog.y, dist);
      o = linearToOutputTexel(vec4(mix(c, uFogColor, fogU), 1.0));
      return;
    }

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
    // Clean spawning gravel shows pale even through the tea.
    under = mix(under, under * 1.9 + vec3(0.03, 0.025, 0.015), vGravel * 0.7);

    // The surface mirror and the sun's glint on it.
    vec3 r = reflect(d, n);
    r.y = abs(r.y);
    // Dark tannin water makes a strong mirror; a floor of 3.5 % keeps the canopy in it from above.
    float F = max(wtFresnel(d, n), 0.035);
    c = mix(under, sky(r), F) + uSunColor * wtGlint(r, uSun, sig2, 0.06) * F * 1.2;

    // A faint film of bubbles marks the streaks and the seams between currents.
    c *= 0.9 + 0.22 * dye.r;
    // White foam, as the pour's: thick rafts where the fine flow gathered it, lace at the edges.
    float lace = smoothstep(0.25, 0.6, dye.g) * (0.7 + 0.3 * dye.r);
    vec3 foamCol = vec3(0.6, 0.58, 0.54) * (0.55 + 0.45 * max(dot(n, uSun), 0.0));
    c = mix(c, foamCol, lace * 0.92);

    // The shore: water thinner than 3 cm along the view fades into the wet bed.
    // The depth texture gives this per pixel, so the edge never steps with the grid.
    a = smoothstep(0.0, 0.03, path);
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
