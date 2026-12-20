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

// Rushing fog (stimming-9n5m): near fog that streams past the eye.
// Noise stretches along a flow direction and moves by a travel offset.
// A short jittered march samples it in the near metres; an optional tail continues it.
// Layers: puffs, ground drift, gust fronts, curtains and banks. Each layer has its own gain.
// Lifted from Whiteout (puffs, drift, gusts) and Window seat (curtains, banks).
// RUSH_FOG declares its uniforms (uRf*); rushUniforms() gives their values.
//
// Use: define the three host functions, then paste RUSH_FOG:
//   vec4 rfNoise(vec3 s) { return texture(uNoise, s); }      // a tiling 3D noise; see the channels below
//   float rfGust(float u) { return 0.0; }                      // gust strength u metres downwind
//   vec3 rfLight(vec3 p, vec3 d, float t, float g, float fine) { return uAmb; }
//   ${RUSH_FOG}
//   vec4 f = rfMarch(ro, d, tSurface, jitter);                 // inscatter in rgb, transmittance in a
//   col = col * f.a + f.rgb;
// Noise channels: r is a soft value noise, g is soft cells, b is a large bank noise.
// shared/cloudnoise.js bakeNoise() fills all three.
// rfLight() is the host's light at p. fine is 1 in the near span and 0 in the tail.
// The host sets uRfFlow (the way the air moves, any length) and uRfTravel (metres the air has moved).

/** Module defaults: Whiteout's storm at a mid wind. Keys are the Dev rows' keys. */
export const RUSH = {
  puff: 0.015, drift: 0.3, driftH: 0.5, driftRun: 0.6, curtain: 0, bank: 0, cover: 0.6, gust: 4.5,
  size: 1, near: 0.3, far: 42, tail: 170, steps: 34, tailSteps: 10,
};

/**
 * The uRf* uniform values for a set of rushing fog values.
 * uRfFlow and uRfTravel are the host's; they are not in the result.
 * @param {Partial<typeof RUSH>} [v]
 * @returns {Record<string, number>}
 */
export function rushUniforms(v = {}) {
  const r = { ...RUSH, ...v };
  return {
    uRfPuff: r.puff, uRfDrift: r.drift, uRfDriftH: r.driftH, uRfDriftRun: r.driftRun,
    uRfCurtain: r.curtain, uRfBank: r.bank, uRfCover: r.cover, uRfGust: r.gust, uRfSize: r.size,
    uRfNear: r.near, uRfFar: r.far, uRfTail: r.tail, uRfSteps: r.steps, uRfTailSteps: r.tailSteps,
  };
}

/**
 * The fog's bodies, in the WebGPU twin alone (fogvolume-tsl.ts): RUSH_FOG has no such uniforms.
 * part: how far the fog parts into drifts, 0 to 1. body: the size of a drift, in metres.
 * low: the height over which the fog thins, in metres. At 0 for part and low, the twin is RUSH_FOG.
 * The next four change that height; they need a low above 0.
 * swell: how far the top rises and sinks. swellSize: metres from one rise to the next.
 * lift: how far a gust raises the top and the ground drift. aloft: the share that does not thin.
 */
export const BODY = { part: 0, body: 6, low: 0, swell: 0, swellSize: 24, lift: 0, aloft: 0 };

/**
 * The uniform values for a set of body values.
 * @param {Record<string, number>} v
 * @returns {Record<string, number>}
 */
export function bodyUniforms(v = {}) {
  const r = { ...BODY, ...v };
  return { uRfPart: r.part, uRfBody: Math.max(0.5, r.body), uRfLow: r.low, uRfSwell: r.swell, uRfSwellSize: Math.max(1, r.swellSize), uRfLift: r.lift, uRfAloft: r.aloft };
}

export const RUSH_FOG = /* glsl */`
uniform vec3 uRfFlow;
uniform float uRfTravel, uRfPuff, uRfDrift, uRfDriftH, uRfDriftRun, uRfCurtain, uRfBank, uRfCover, uRfGust, uRfSize;
uniform float uRfNear, uRfFar, uRfTail, uRfSteps, uRfTailSteps;
// The host defines these three before the march runs.
vec4 rfNoise(vec3 s);
float rfGust(float u);
vec3 rfLight(vec3 p, vec3 d, float t, float g, float fine);
// p in the flow's frame: along the flow, up, across it.
vec3 rfFrame(vec3 p) {
  vec2 f = uRfFlow.xz / max(length(uRfFlow.xz), 1e-6);
  return vec3(dot(p.xz, f), p.y, dot(p.xz, vec2(-f.y, f.x)));
}
// Gust strength at p, from the host's front by distance downwind.
float rfGustAt(vec3 p) { return rfGust(rfFrame(p).x); }
// Extinction per metre at p, in gust g.
float rfDens(vec3 p, float g) {
  vec3 q = rfFrame(p);
  float a = q.x - uRfTravel, k = 1.0 / uRfSize, s = 0.0, gk = 1.0 + uRfGust * g;
  // Puffs: soft lumps stretched along the flow (Whiteout's air).
  if (uRfPuff > 0.0) {
    vec3 s1 = vec3(a * 0.02, q.y * 0.06, q.z * 0.045) * k;
    float puff = rfNoise(s1).r * 0.65 + rfNoise(s1 * 3.3 + vec3(0.37, 0.11, 0.73)).g * 0.35;
    s += uRfPuff * gk * (0.2 + 1.6 * puff * puff);
  }
  // Ground drift: low, fast streaks along the flow.
  if (uRfDrift > 0.0) {
    float gn = rfNoise(vec3((a - uRfTravel * uRfDriftRun) * 0.05, q.y * 0.4, q.z * 0.3) * k).g;
    s += uRfDrift * (1.0 + 1.6 * g) * exp(-max(q.y, 0.0) / uRfDriftH) * (0.25 + 1.5 * gn * gn);
  }
  // Curtains: tall thin sheets along the flow. Banks: large slow blobs (Window seat's wisps).
  if (uRfCurtain > 0.0 || uRfBank > 0.0) {
    vec3 w = vec3(a, q.y, q.z) * k;
    float n = rfNoise(w / vec3(136.0, 30.0, 9.0)).r * 0.78 + rfNoise(w / vec3(68.0, 10.0, 3.2) + 0.37).g * 0.22;
    float b = rfNoise(w / vec3(408.0, 80.0, 26.0) + 0.71).b, c = uRfCover;
    s += gk * max(uRfCurtain * smoothstep(0.64 - 0.16 * c, 0.78 - 0.14 * c, n), uRfBank * 0.85 * smoothstep(0.62 - 0.2 * c, 0.76 - 0.2 * c, b));
  }
  return s;
}
// March from ro along d to tEnd. Returns inscatter in rgb, transmittance in a.
// Even steps from uRfNear to uRfFar, then the tail's longer steps to uRfTail.
vec4 rfMarch(vec3 ro, vec3 d, float tEnd, float jitter) {
  float tA = min(tEnd, uRfFar), tB = min(tEnd, uRfTail), T = 1.0;
  int NA = int(uRfSteps), NB = uRfTail > uRfFar ? int(uRfTailSteps) : 0;
  vec3 S = vec3(0.0);
  for (int i = 0; i < 64; i++) {
    if (i >= NA + NB) break;
    float t0, dt, fine = 1.0;
    if (i < NA) { dt = (tA - uRfNear) / float(NA); t0 = uRfNear + dt * float(i); }
    else { dt = (tB - tA) / float(NB); t0 = tA + dt * float(i - NA); fine = 0.0; }
    if (dt <= 0.0) continue;
    float t = t0 + dt * jitter;
    vec3 p = ro + d * t;
    float g = rfGustAt(p), al = 1.0 - exp(-rfDens(p, g) * dt);
    if (al <= 0.0) continue;
    S += T * al * rfLight(p, d, t, g, fine);
    T *= 1.0 - al;
  }
  return vec4(S, T);
}
`;
