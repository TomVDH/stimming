// Surge for WebGL2: a dense cloud that runs over the ground, for three.js 0.170 or a raw host. The twin of surge-tsl.ts.
// The same front, the same map and the same numbers; the main version is the WebGPU one.
//
// Use:
//   const sg = createSurge(THREE, { noise });              // noise: volTex() of volnoise.ts
//   sg.set(values);                                        // SURGE_FX
//   sg.over(height, { x, z, size }, [[x0, z0]]);           // the ground, and where the cloud starts
//   sg.to(seconds);                                        // since the start; under 0 there is no cloud
//   shader: `${SURGE_GLSL}` with sg.uniforms, in a host with sampler3D precision;
//   vec4 c = sgMarch(eye, dir, tEnd, hit);                 // light, and cover in a; hit is the distance of its edge, or 1e9
//   float s = sgShade(p);                                  // the sunlight that gets through to a point
// A host with more lights defines SG_LIGHT(p, open) before the chunk: light at p, with open the share that reaches it.
import type * as Three from 'three';
import { SURGE, surgeKnobs, type SurgeValues } from './surge-fx.js';
import { surgeMap, WAKES, type SurgeBox, type SurgeMap, type SurgeRun } from './surge-map.js';
import type { Signals } from './signals.js';

const f = (n: number) => n.toFixed(2);
/** The cloud: SURGE's body, lobes and march, as in surge-tsl.ts. */
export const SURGE_GLSL = /* glsl */`
uniform sampler3D uSgVol;
uniform sampler2D uSgMap;
// The low corner, one over the side, and the cells across; then the knobs.
uniform vec4 uSgBox, uSgA, uSgB, uSgC;
uniform vec3 uSgTint, uSgSunD, uSgSun, uSgSky, uSgFireAt, uSgFire;
uniform float uSgTime, uSgReach;
uniform int uSgSteps;
// Metres inside, the share of the big lobe (0 in a crease), age in seconds, and height over the ground.
vec4 sgLobes(vec3 p, float fine) {
  vec4 m = textureLod(uSgMap, ((p.xz - uSgBox.xy) * uSgBox.z * (uSgBox.w - 1.0) + 0.5) / uSgBox.w, 0.0);
  float v = max(length(m.zw), 1.0), h = p.y - m.y, H = uSgA.x, L = uSgA.y, power = smoothstep(${f(WAKES[0])}, ${f(WAKES[1])}, v);
  vec2 way = m.zw / v;
  // Tongues run ahead of the rest.
  vec4 n = textureLod(uSgVol, vec3(p.xz / 1900.0, 0.37), 0.0);
  float back = (uSgTime - m.x) * v + (n.b * 0.6 + n.r * 0.4 - 0.55) * 4.0 * uSgC.x * power;
  // The nose leans out over the ground, most at a third of its height.
  back += sin(pow(clamp(h / (H * 0.85), 0.0, 1.0), 0.62) * 3.1416) * H * 0.55 * uSgC.y * power;
  float age = max(back / v, 0.0);
  // A tall head, a lower body, and heaps that grow behind it.
  float x = 1.0 - clamp(back / (H * 1.1), 0.0, 1.0), ride = uSgB.y * v * 16.0 * (1.0 - exp(-age / 16.0));
  float heap = textureLod(uSgVol, vec3((p.xz - way * ride) / 1500.0, 0.83), 0.0).r;
  float top = H * power * sqrt(max(1.0 - x * x, 0.0)) * mix(1.0, 0.72, smoothstep(1.0, 4.0, back / H)) * (1.0 + uSgC.z * (1.0 - exp(-age / 45.0))) * (heap * 1.3 + 0.3) * exp(-0.45 * age / uSgB.w);
  float d = min(top - h, back) - (1.0 - power) * 150.0, big = 0.5;
  vec3 q = vec3(p.x - way.x * ride, p.y - uSgB.z * 50.0 * (1.0 - exp(-age / 50.0)), p.z - way.y * ride) / (L * 4.0);
  // Far from the cloud its billows do not matter.
  if (d > -2.0 * L) big = textureLod(uSgVol, q, 0.0).b;
  d += (big - 0.62) * L * 1.9 * uSgA.z;
  if (fine > 0.0 && d > -0.6 * L) {
    float s = textureLod(uSgVol, q * 2.9 + 0.31, 0.0).b;
    d += ((s - 0.55) * 0.75 + (textureLod(uSgVol, q * 7.7 + 0.67, 0.0).g - 0.5) * 0.26) * L * uSgA.w * fine;
    big = big * 0.7 + s * 0.3;
  }
  return vec4(d, big, age, h);
}
// How thick the cloud is, 0 to 1. An old cloud goes soft and thin.
float sgThick(vec4 s) { float old = s.z / uSgB.w; return smoothstep(0.0, uSgA.y * (0.14 + 1.6 * old), s.x) * exp(-1.2 * old * old); }
// What stands between a point and the sun, in metres of full cloud.
float sgBetween(vec3 p) {
  float od = 0.0, far = uSgA.y * 0.35, was = 0.0;
  for (int i = 0; i < 3; i++) { od += sgThick(sgLobes(p + uSgSunD * far, 0.0)) * (far - was); was = far; far *= 2.8; }
  return od;
}
float sgShade(vec3 p) { return uSgTime > 0.0 ? exp(-sgBetween(p) * uSgB.x) : 1.0; }
float sgHg(float c, float g) { return (1.0 - g * g) / pow(max(1.0 + g * g - 2.0 * g * c, 1e-3), 1.5); }
#ifndef SG_LIGHT
#define SG_LIGHT(p, open) vec3(0.0)
#endif
// One sample a turn. state: 0 outside, 1 to 4 halving the last step to find the edge, 5 inside.
vec4 sgMarch(vec3 ro, vec3 rd, float tEnd, out float hit) {
  hit = 1e9;
  if (uSgTime <= 0.0) return vec4(0.0);
  vec3 col = vec3(0.0);
  float tr = 1.0, t = 0.0, low = 0.0, high = 0.0, pace = 1.0, mu = dot(rd, uSgSunD), phase = 0.5 * sgHg(mu, 0.55) + 0.5 * sgHg(mu, -0.2);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  int state = 0;
  for (int i = 0; i < uSgSteps; i++) {
    if (t > tEnd || tr < 0.015) break;
    // Later samples stand farther apart, so a grazing ray still reaches its end.
    pace += 0.03;
    float small = 9.0 + t * 0.0035;
    vec3 p = ro + rd * t;
    vec4 s = sgLobes(p, smoothstep(9000.0, 2500.0, t));
    float d = sgThick(s);
    if (state > 0 && state < 5) {
      if (d > 0.004) high = t; else low = t;
      state++;
      t = state == 5 ? high + small * grain : 0.5 * (low + high);
      continue;
    }
    if (d <= 0.004) {
      // Outside: a step as long as the gap. The slope of the ground takes a share off.
      state = 0; low = t;
      t += max(-0.72 * s.x, small * 1.6 * pace);
      continue;
    }
    if (state == 0 && t > 0.0) { high = t; state = 1; t = 0.5 * (low + high); continue; }
    state = 5;
    if (hit > 1e8) hit = t;
    float od = sgBetween(p) * uSgB.x;
    // Light that bounces about inside comes out again, softer.
    float through = 0.72 * exp(-od) + 0.28 * exp(-0.22 * od);
    float open = (0.15 + 0.85 * smoothstep(0.3, 0.8, s.y)) * exp(-1.1 * max(s.x, 0.0) / uSgA.y) * (0.45 + 0.55 * clamp(s.w / uSgA.x, 0.0, 1.0));
    vec3 L = uSgFireAt - p, light = uSgSun * through * phase + uSgSky * open * 1.5;
    // The fire shapes the billows too: one tap toward it.
    if (uSgFire.r > 0.0) light += uSgFire * uSgReach * uSgReach / (dot(L, L) + uSgReach * uSgReach) * (0.2 + 0.8 * open) * (0.3 + 1.1 * exp(-1.6 * sgThick(sgLobes(p + normalize(L) * uSgA.y * 0.45, 0.0))));
    light += SG_LIGHT(p, open);
    // Thin cloud takes long steps, but never past a whole billow.
    float st = min(clamp(0.3 / (d * uSgB.x), small * 1.1, max(small * 1.1, uSgA.y * (0.25 + 0.6 * s.z / uSgB.w) * pace)), tEnd - t + 1.0), al = 1.0 - exp(-d * uSgB.x * st);
    col += light * uSgTint * tr * al;
    tr *= 1.0 - al;
    low = t; t += st;
  }
  return vec4(col, 1.0 - tr);
}
`;

export function createSurge(THREE: typeof Three, { noise, steps = 100, cells = 192 }: { noise: Three.Data3DTexture | Three.Texture; steps?: number; cells?: number }) {
  const v3 = (...a: [number, number, number] | []) => ({ value: new THREE.Vector3(...a) }), v4 = () => ({ value: new THREE.Vector4() });
  const blank = new THREE.DataTexture(new Uint16Array([THREE.DataUtils.toHalfFloat(6e4), 0, 0, 0]), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  blank.needsUpdate = true;
  const uniforms = {
    uSgVol: { value: noise }, uSgMap: { value: blank as Three.Texture }, uSgBox: v4(), uSgA: v4(), uSgB: v4(), uSgC: v4(), uSgTint: v3(),
    uSgSunD: v3(0, 1, 0), uSgSun: v3(1, 1, 1), uSgSky: v3(0.3, 0.3, 0.3), uSgFireAt: v3(), uSgFire: v3(), uSgTime: { value: -1 }, uSgReach: { value: 1500 }, uSgSteps: { value: steps },
  };
  uniforms.uSgBox.value.set(0, 0, 1, 1);
  const values: SurgeValues = { ...SURGE };
  let place: { height: (x: number, z: number) => number; box: SurgeBox; from: SurgeRun['from'] } | null = null, map: SurgeMap | null = null;
  const api = {
    uniforms, values,
    get map() { return map; },
    /** The front's own numbers: SURGE_FX. After a Run knob, call over() again. */
    set(v: Partial<SurgeValues>) {
      for (const k of Object.keys(SURGE) as (keyof SurgeValues)[]) { const x = v[k]; if (typeof x === 'number') values[k] = x; }
      const k = surgeKnobs(values);
      uniforms.uSgA.value.set(...k.a); uniforms.uSgB.value.set(...k.b); uniforms.uSgC.value.set(...k.c); uniforms.uSgTint.value.set(...k.tint);
    },
    /** Works out the run over a ground: height(x, z) in a square, from each start as [x, z, delay]. With no arguments, the last ones again. */
    over(height = place?.height, box = place?.box, from = place?.from) {
      if (!height || !box || !from) return null;
      place = { height, box, from };
      map = surgeMap(height, { n: cells, ...box }, { from, speed: values.speed, release: values.release, friction: values.friction });
      const n = map.box.n, old = uniforms.uSgMap.value, t = new THREE.DataTexture(Uint16Array.from(map.data, x => THREE.DataUtils.toHalfFloat(x)), n, n, THREE.RGBAFormat, THREE.HalfFloatType);
      t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
      uniforms.uSgMap.value = t; old.dispose();
      uniforms.uSgBox.value.set(map.box.x, map.box.z, 1 / map.box.size, n);
      return map;
    },
    /** Seconds since the cloud started. */
    to(seconds: number) { uniforms.uSgTime.value = seconds; },
    /** The scene's light, from a system's signals. */
    take(now: Signals) {
      const key = now.key ?? now.sun, set = (u: { value: Three.Vector3 }, a: readonly number[], k = 1) => u.value.set(a[0]! * k, a[1]! * k, a[2]! * k);
      if (key) set(uniforms.uSgSunD, key);
      if (now.keyColour) set(uniforms.uSgSun, now.keyColour, now.keyLevel ?? 1);
      if (now.ambient) set(uniforms.uSgSky, now.ambient);
    },
    dispose() { uniforms.uSgMap.value.dispose(); },
  };
  api.set({});
  return api;
}
