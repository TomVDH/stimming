// @ts-check
// Shared GLSL: fog as a marched volume, after Wind farm's fog (stimming-fogv).
// Banks drift down the wind, the fog has a top, the sun glows through it, a flash lights it from inside.
// It is the costly path: sky.js skHaze() and weather.js fog stay the cheap fade by distance.
// Paste FOG_VOLUME into a fragment shader. It declares no uniforms.
// It compiles in raw WebGL2 and in a three.js ShaderMaterial. It works in metres.
//
// Use: paste FOG_VOLUME, then define the extinction field after it:
//   ${FOG_VOLUME}
//   float fvSigma(vec3 p) { return fvSea(p, uDrift) * uFogK; }   // or add layers of the toy's own
//   vec3 L = fvLight(d, sunDir, fogC, sunC, flashDir, flash);
//   vec4 f = fvMarch(ro, d, tMax, jitter, 320.0, 16.0, L);     // inscatter in rgb, transmittance in a
//   col = col * f.a + f.rgb;
// jitter is 0 to 1 per pixel; it shows as grain. steps is at most 16.
// The march and the light are Wind farm's word for word; fvSea() is its base layer, bank and mist terms.

export const FOG_VOLUME = /* glsl */`
// The host defines fvSigma() after this paste.
float fvSigma(vec3 p);
float fvHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float fvNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(fvHash(i), fvHash(i + vec2(1, 0)), f.x), mix(fvHash(i + vec2(0, 1)), fvHash(i + vec2(1, 1)), f.x), f.y);
}
float fvFbm(vec2 p) { return 0.5 * fvNoise(p) + 0.3 * fvNoise(p * 2.03 + 7.1) + 0.2 * fvNoise(p * 4.1 + 3.3); }
// Extinction per metre over water: a base layer broken into banks a few km wide, and mist on the surface.
// drift moves the banks down the wind, in metres.
float fvSea(vec3 p, vec2 drift) {
  float y = max(p.y, 0.0);
  vec2 q = p.xz - drift;
  float bank = 0.25 + 1.5 * smoothstep(0.3, 0.7, fvFbm(q / 2200.0));
  float s = exp(-y / 45.0) * bank / 2000.0;
  s += exp(-y / 7.0) * (0.6 + 0.8 * fvFbm(q / 500.0 + 41.0)) / 600.0;
  return s;
}
// Light the fog sends toward the eye: murk, a glow round the sun, and a flash lit from inside.
vec3 fvLight(vec3 d, vec3 sunDir, vec3 fog, vec3 sun, vec3 flashDir, float flash) {
  float a = acos(clamp(dot(d, sunDir), -1.0, 1.0));
  vec3 L = fog + sun * (0.5 * exp(-a / 0.12) + 0.3 * exp(-a / 0.5));
  float b = acos(clamp(dot(d, flashDir), -1.0, 1.0));
  return L + flash * vec3(0.5, 0.58, 0.78) * (0.2 + 1.4 * exp(-b / 0.35));
}
// March from ro along d to tMax, inside the fog under top. Returns inscatter in rgb, transmittance in a.
// Steps spread wider with distance, from 12 m out.
vec4 fvMarch(vec3 ro, vec3 d, float tMax, float jitter, float top, float steps, vec3 L) {
  float tS = 0.0;
  if (ro.y > top) { if (d.y >= 0.0) return vec4(0.0, 0.0, 0.0, 1.0); tS = (ro.y - top) / -d.y; }
  if (d.y > 0.0) tMax = min(tMax, max(top - ro.y, 0.0) / d.y);
  if (tMax <= tS) return vec4(0.0, 0.0, 0.0, 1.0);
  vec3 o = ro + d * tS;
  float len = tMax - tS, T = 1.0, t0 = 0.0, tMin = 12.0, N = steps;
  vec3 S = vec3(0.0);
  for (int i = 1; i <= 16; i++) {
    if (float(i) > N) break;
    float t1 = len <= tMin ? len * float(i) / N : tMin * pow(len / tMin, (float(i) - 1.0 + jitter) / (N - 1.0));
    t1 = min(t1, len);
    float dt = t1 - t0;
    if (dt <= 0.0) continue;
    float a = exp(-fvSigma(o + d * (t0 + dt * 0.5)) * dt);
    S += T * (1.0 - a) * L;
    T *= a;
    t0 = t1;
  }
  return vec4(S, T);
}
`;
