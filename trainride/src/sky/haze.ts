// Load order: world/tiles runs first.
import '../world/tiles.ts';
import * as THREE from 'three';
import { NG, NOISE, out } from '../world/base.ts';
import { OUTU } from '../world/land.ts';

// Light, sky and haze for night and day; uDay blends the two.
export const HAZE = /* glsl */`
uniform vec3 uMoon, uSun, uSunTint, uSkyLow;
uniform float uDay, uRain, uDusk;
// How wet the ground is, 0 to 1: it lags the rain and dries slowly.
uniform float uWet;
uniform vec4 uGP[${NG}];
uniform vec4 uGC[${NG}];
uniform vec4 uCity;
// A city's light on the night air, seen along d: 0 to uCity.w.
// The sight line's share over the city, the near part counting most.
float cityK(vec3 d) {
  if (uCity.w <= 0.0) return 0.0;
  vec2 h = normalize(d.xz + 1e-4);
  float L = 2500.0, T = 9000.0, t0 = 0.0, t1 = T;
  if (abs(h.x) > 1e-3) {
    float a = uCity.x / h.x, b = uCity.y / h.x;
    t0 = clamp(min(a, b), 0.0, T); t1 = clamp(max(a, b), 0.0, T);
  } else if (uCity.x > 0.0 || uCity.y < 0.0) return 0.0;
  return uCity.w * (exp(-t0 / L) - exp(-t1 / L)) / (1.0 - exp(-T / L));
}
// The glow's colour: lamp light scattered in the low air.
const vec3 CITYC = vec3(0.6, 0.29, 0.09);
// Day light: the sun and the blue sky; rain greys both.
// The hour tints the sun; a low sun is weaker.
vec3 sunC() { return uSunTint * 3.2 * mix(0.55, 1.0, smoothstep(0.03, 0.4, uSun.y)) * (1.0 - 0.85 * uRain); }
vec3 skyA(float ny) { return mix(mix(vec3(0.25, 0.4, 0.75) * 0.55, uSkyLow * 0.42, uDusk * 0.4), vec3(0.45, 0.48, 0.52) * 0.75, uRain) * (0.55 + 0.45 * ny); }
vec3 skyCol(vec3 d) {
  float up = max(d.y, 0.0);
  // Night: deep blue, a glow round the moon, a far town low on the left.
  vec3 n = vec3(0.004, 0.006, 0.013) + vec3(0.02, 0.03, 0.05) * exp(-up * 9.0);
  float m = max(dot(d, uMoon), 0.0);
  n += vec3(0.25, 0.3, 0.38) * (pow(m, 200.0) * 0.4 + pow(m, 10.0) * 0.05);
  n += vec3(0.5, 0.22, 0.07) * 0.05 * exp(-up * 22.0) * pow(max(dot(normalize(d.xz + 1e-4), normalize(vec2(-0.7, -1.0))), 0.0), 6.0);
  // A city lights the low sky, brightest at the horizon.
  n += CITYC * 0.2 * cityK(d) * (0.8 * exp(-up * 7.0) + 0.2 * exp(-up * 1.5)) * (1.0 + 0.6 * uRain);
  // Day: pale at the horizon, deep blue overhead, bright round the sun.
  float s = max(dot(d, uSun), 0.0);
  vec3 dc = mix(vec3(0.55, 0.68, 0.88), vec3(0.08, 0.22, 0.6), pow(up, 0.4)) * 1.1;
  // Morning and evening: a warm band at the horizon, a deeper sky overhead, warmest toward the sun.
  float sideSun = 0.6 + 0.4 * max(dot(normalize(d.xz + 1e-4), normalize(uSun.xz + 1e-4)), 0.0);
  dc = mix(dc, uSkyLow * 1.05, uDusk * exp(-up * 5.0) * sideSun);
  dc *= 1.0 - 0.3 * uDusk * smoothstep(0.1, 0.8, up);
  dc += uSunTint * (pow(s, 6.0) * 0.18 + pow(s, 60.0) * 0.5);
  dc = mix(dc, vec3(0.42, 0.45, 0.5) * (0.75 + 0.35 * up), uRain * 0.85);
  return mix(n, dc, uDay);
}
// Day haze per metre of sight line to P: x the thin blue air, y the valley layer.
// The layer lies on the lake and the valley floor with a 130 m scale height; ridges stand up out of it.
vec2 dayTau(vec3 P) {
  float kd = 1.0 / 1500.0, g0 = cameraPosition.y + 40.0, g1 = max(P.y + 40.0, 0.0), dg = g1 - g0;
  float avd = abs(dg) < 1.0 ? exp(-g0 * kd) : (exp(-g0 * kd) - exp(-g1 * kd)) / (dg * kd);
  float kv = 1.0 / 130.0, v0 = cameraPosition.y + 5.0, v1 = max(P.y + 5.0, 0.0), dv = v1 - v0;
  float avv = abs(dv) < 0.05 ? exp(-v0 * kv) : (exp(-v0 * kv) - exp(-v1 * kv)) / (dv * kv);
  return vec2((0.00005 + 0.00016 * uRain) * avd, 0.00012 * avv);
}
float hazeBase(vec3 P) {
  float dist = length(P - cameraPosition);
  // Night: valley haze with a 90 m scale height, and mist on the water.
  float k = 1.0 / 90.0, h0 = cameraPosition.y + 50.0, h1 = max(P.y + 50.0, 0.0), dh = h1 - h0;
  float avg = abs(dh) < 0.01 ? exp(-h0 * k) : (exp(-h0 * k) - exp(-h1 * k)) / (dh * k);
  float mist = smoothstep(0.0, -38.0, P.y) * smoothstep(100.0, 500.0, dist) * 0.1;
  float night = clamp(1.0 - exp(-dist * 0.0004 * avg - dist * (0.00001 + 0.00003 * uRain)) + mist, 0.0, 1.0);
  // Day: thin blue air with a 1.5 km scale height, rain thickening it, and the valley layer.
  vec2 tau = dayTau(P);
  float day = 1.0 - exp(-dist * (tau.x + tau.y));
  return mix(night, day, uDay);
}
// Haze takes the horizon colour: warmed over each town at night, lit by the sun by day.
vec3 hazeBaseCol(vec3 d, vec3 P) {
  vec3 hz = skyCol(normalize(vec3(d.x, max(d.y, 0.0) * 0.4 + 0.02, d.z)));
  vec3 n = hz * 0.7;
  if (uDay < 0.99) for (int i = 0; i < ${NG}; i++) n += uGC[i].rgb * uGP[i].w * 0.3 * exp(-length(P.xz - uGP[i].xz) / 110.0);
  vec3 dy = hz * 0.92 + vec3(1.0, 0.9, 0.75) * pow(max(dot(d, uSun), 0.0), 8.0) * 0.25 * (1.0 - uRain);
  // Where the valley layer leads, the haze turns milky: paler and less blue.
  vec2 tau = dayTau(P);
  dy = mix(dy, vec3(dot(dy, vec3(0.2126, 0.7152, 0.0722))) * 1.08, 0.5 * tau.y / (tau.x + tau.y));
  return mix(n, dy, uDay);
}
// Mist and low cloud: uMist lies on the lakes, uCloud hangs on the slopes.
// uLakeY is the lake's height near the eye; uMistT drifts the banks.
uniform float uMist, uCloud, uLakeY, uMistT;
float mHash(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 19.19); return fract(p.x * p.y); }
float mNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(mHash(i), mHash(i + vec2(1.0, 0.0)), u.x), mix(mHash(i + vec2(0.0, 1.0)), mHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// Banks: two octaves, slowly drifting down the valley.
float mBank(vec2 p) { return mNoise(p) * 0.65 + mNoise(p * 2.7 + 5.3) * 0.35; }
float mistAmt(vec3 P) {
  if (uMist + uCloud <= 0.0) return 0.0;
  vec3 C = cameraPosition, D = P - C;
  float dist = length(D), tau = 0.0;
  if (uMist > 0.0) {
    // The lake mist thins with a 14 m scale height above the water.
    float k = 1.0 / 14.0, h0 = max(C.y - uLakeY, 0.0), h1 = max(P.y - uLakeY, 0.0), dh = h1 - h0;
    float avg = abs(dh) < 0.01 ? exp(-h0 * k) : (exp(-h0 * k) - exp(-h1 * k)) / (dh * k);
    // It clears near the train, so the bank beside the line stays sharp.
    float bank = smoothstep(0.3, 0.75, mBank(P.xz * 0.0035 + vec2(uMistT * 0.012, uMistT * 0.004)));
    tau += uMist * 0.0035 * avg * max(dist - 50.0, 0.0) * (0.2 + 0.8 * bank);
  }
  if (uCloud > 0.0) {
    // Low cloud fills a band 550 to 1000 m above the eye.
    float c0 = 550.0, c1 = 1000.0, ya = C.y, yb = P.y;
    float lo = max(min(ya, yb), c0), hi = min(max(ya, yb), c1);
    if (hi > lo) {
      float len = abs(yb - ya) > 1.0 ? (hi - lo) / abs(yb - ya) * dist : dist;
      // The cloud's texture is read where the ray crosses the middle of the band.
      vec3 Q = C + D * clamp((0.5 * (lo + hi) - ya) / (yb - ya + 1e-4), 0.0, 1.0);
      float n = smoothstep(0.35, 0.7, mBank(Q.xz * 0.0012 + vec2(uMistT * 0.004, 0.0)));
      // The band's edges are soft: the cloud thickens toward its middle.
      float mid = 1.0 - abs(0.5 * (lo + hi) - 0.5 * (c0 + c1)) / (0.5 * (c1 - c0));
      tau += uCloud * 0.008 * len * n * (0.3 + 0.7 * mid);
    }
  }
  return 1.0 - exp(-tau);
}
// Haze and mist together: mist on top of the haze.
float hazeAmt(vec3 P) { return 1.0 - (1.0 - hazeBase(P)) * (1.0 - mistAmt(P)); }
vec3 hazeCol(vec3 d, vec3 P) {
  vec3 hc = hazeBaseCol(d, P);
  float m = mistAmt(P);
  if (m <= 0.0) return hc;
  float h = hazeBase(P);
  // Mist is paler than haze: grey-white by day, toward the sun a little warm.
  float l = dot(hc, vec3(0.2126, 0.7152, 0.0722));
  vec3 day = mix(hc, vec3(l), 0.65) * 1.2 + sunC() * 0.04 * pow(max(dot(d, uSun), 0.0), 3.0);
  vec3 mc = mix(hc * 0.95, day, uDay);
  return mix(hc, mc, m / max(m + h * (1.0 - m), 1e-4));
}
`;

/* PBR: one specular model for the train sides, the cabin and the buildings. */
// V points from the surface to the eye. r is the perceptual roughness, f0 the reflectance at normal incidence.
export const PBRL = /* glsl */`
// GGX with Smith-Schlick shadowing and Schlick Fresnel, times N.L.
float ggxSpec(vec3 N, vec3 V, vec3 L, float r, float f0) {
  vec3 H = normalize(L + V);
  float NoL = max(dot(N, L), 0.0), NoV = max(dot(N, V), 1e-3), NoH = max(dot(N, H), 0.0), VoH = max(dot(V, H), 0.0);
  float a = max(r * r, 0.002), a2 = a * a, d = NoH * NoH * (a2 - 1.0) + 1.0, k = a * 0.5;
  float F = f0 + (1.0 - f0) * pow(1.0 - VoH, 5.0);
  return a2 / (3.14159 * d * d) * 0.25 / ((NoL * (1.0 - k) + k) * (NoV * (1.0 - k) + k)) * F * NoL;
}
// Fresnel for the mirrored surroundings; a rough surface loses the grazing gain.
float envF(vec3 N, vec3 V, float r, float f0) { return f0 + (max(1.0 - r, f0) - f0) * pow(1.0 - max(dot(N, V), 0.0), 5.0); }
// Tilts N by the screen slope of a height h in metres; no tangents are needed.
vec3 bumpN(vec3 N, vec3 P, float h) {
  vec3 dpx = dFdx(P), dpy = dFdy(P), r1 = cross(dpy, N), r2 = cross(N, dpx);
  float det = dot(dpx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * N - g);
}
// 1 while a feature of size w spans several pixels, 0 before it can shimmer.
float bumpFade(vec3 P, float w) { return 1.0 - smoothstep(0.25, 0.7, length(fwidth(P)) / w); }
`;

/* Sky dome: stars and moonlit cloud by night, cumulus by day. */
// The dome follows the camera, so a long ride never leaves it.
export const sky = (() => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(20000, 48, 24), new THREE.ShaderMaterial({
    uniforms: OUTU, side: THREE.BackSide, depthWrite: false,
    vertexShader: /* glsl */`varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
    varying vec3 vP;
    uniform float uTime;
    ${NOISE}
    ${HAZE}
    // Cloud density from a warped field on a flat sky plane.
    float cloud(vec2 p) { return fbm(p * 0.5 + fbm(p * 1.1) * 0.7); }
    void main() {
      vec3 d = normalize(vP - cameraPosition);
      vec3 c = skyCol(d);
      float night = 1.0 - uDay, m = dot(d, uMoon);
      // Stars: one in a few hundred cells of a sphere grid.
      if (night > 0.0 && d.y > 0.0) {
        vec3 sp = d * 260.0, ci = floor(sp), cf = fract(sp) - 0.5;
        float hs = hash1(ci.xy + ci.z * 7.31);
        float st = smoothstep(0.986, 1.0, hs) * exp(-dot(cf, cf) * 40.0);
        c += vec3(0.8, 0.86, 1.0) * st * night * (1.0 - 0.95 * uRain) * smoothstep(0.03, 0.25, d.y) * (0.8 + 0.2 * sin(uTime * 2.0 + hs * 90.0));
      }
      // The moon: a soft disc.
      c += vec3(0.9, 0.92, 1.0) * smoothstep(0.99982, 0.9999, m) * 1.1 * night;
      if (d.y > 0.0) {
        vec2 p = d.xz / (d.y + 0.06) * 2.2 + vec2(uTime * 0.006, 0.0);
        float base = cloud(p);
        // Rain closes the sky; day has more cloud than night.
        float cov = mix(mix(0.56, 0.47, uDay), 0.24, uRain);
        float cl = smoothstep(cov, cov + 0.2, base);
        // Day: tops lit toward the sun, grey bellies.
        vec2 ps = p + normalize(uSun.xz + 1e-4) * 0.12;
        float lit = clamp(0.55 + (base - cloud(ps)) * 5.0, 0.0, 1.0);
        vec3 dayC = mix(vec3(0.42, 0.48, 0.6), vec3(1.3, 1.26, 1.18), lit);
        dayC = mix(dayC, vec3(0.36, 0.38, 0.42), uRain * 0.8);
        // Night: dark cloud with a silver edge near the moon.
        float lm = pow(max(m, 0.0), 7.0);
        vec3 nightC = vec3(0.008, 0.01, 0.017) + vec3(0.5, 0.54, 0.65) * lm * (0.4 + 0.8 * (1.0 - cl));
        // Over a city the cloud bellies take its light.
        nightC += CITYC * 0.3 * cityK(d) * (1.0 - 0.5 * smoothstep(0.1, 0.8, d.y));
        // Far cloud sinks into the haze at the horizon.
        c = mix(c, mix(nightC, dayC, uDay), cl * 0.95 * smoothstep(0.0, 0.12, d.y));
      }
      // Low cloud and mist hide the sky behind them too.
      vec3 Pm = cameraPosition + d * 6000.0;
      float mm = mistAmt(Pm);
      if (mm > 0.0) c = mix(c, hazeCol(d, Pm), mm);
      gl_FragColor = vec4(c, 1.0);
    }`,
  }));
  m.renderOrder = -1;
  m.frustumCulled = false;
  out.add(m);
  return m;
})();

/* Terrain: rows widen and thin with distance, out to 18 km. */
// Each row snaps to its own spacing, so the land never swims.
export const terrain = (() => {
  const N = 420, M = 360, Z0 = 2, Z1 = 18000;
  const pos = new Float32Array((N + 1) * (M + 1) * 3);
  let k = 0;
  for (let j = 0; j <= M; j++) {
    const t = j / M, z = -(Z0 + 380 * t + (Z1 - Z0 - 380) * t ** 3);
    const dx = 2 * (150 - z * 1.7) / N;
    // position holds the column index, the row's z and the row's spacing.
    for (let i = 0; i <= N; i++) { pos[k++] = i - N / 2; pos[k++] = z; pos[k++] = dx; }
  }
  const idx = new Uint32Array(N * M * 6);
  k = 0;
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + N + 1;
    idx.set([a, a + 1, b, a + 1, b + 1, b], k);
    k += 6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
})();
// Rail bridges (tools/line.py): uBr holds the two spans nearest the eye in world x.
export const BRL = /* glsl */`
uniform vec4 uBr;
uniform vec2 uBrK;
// Metres onto the nearest rail bridge; below zero off it.
float brIn(float x) { return max(min(x - uBr.x, uBr.y - x), min(x - uBr.z, uBr.w - x)); }
// Under a bridge the ground is dug out to a floor 6.5 m under the rails; it climbs back by 41 m out.
float brFloor(float z) { return mix(-9.0, -1.0, smoothstep(26.0, 41.0, -z)); }`;
