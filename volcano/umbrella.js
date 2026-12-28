// The umbrella: ash that reaches the cloud deck spreads out there and turns into cloud.
// A flat map round the vent holds it: r is how much cloud, g is how much of that is still ash.
import * as THREE from 'three';
import { VENT } from './erupt.js';

// The map in metres. It reaches farther downwind of the vent.
const N = 128, SIZE = 22000, X0 = VENT[0] - 14000, Z0 = VENT[2] - SIZE / 2;
const f = n => n.toFixed(1);

/** How the deck reads the umbrella. Heights are in km. The host declares uVol and uT. */
export const UMBRELLA_GLSL = /* glsl */`
uniform sampler2D tUmb;
// The umbrella's depth inside in km; u is its strength, ash its share of ash.
float umbrella(vec2 xz, float hk, out float u, out float ash) {
  vec2 m = texture(tUmb, (xz - vec2(${f(X0)}, ${f(Z0)})) / ${f(SIZE)}).rg;
  u = smoothstep(0.03, 0.6, m.r);
  ash = u * clamp(m.g / max(m.r, 1e-3), 0.0, 1.0);
  // Pouches hang from the underside.
  float pouch = smoothstep(0.25, 0.7, texture(uVol, vec3(xz / 3600.0, 0.41 + uT * 0.0004)).b);
  float base = 3.95 - u * (0.3 + 0.3 * pouch), top = 3.98 + 0.65 * u;
  return min(top - hk, (hk - base) * 1.2) - (1.0 - u) * 0.16;
}`;

const SPREAD = head => /* glsl */`${head}
uniform sampler2D tMap, tDye;
uniform float uDt, uKeep;
uniform vec2 uWind;
out vec4 o;
void main() {
  const float CM = ${f(SIZE / N)};
  vec2 uv = gl_FragCoord.xy / ${f(N)}, e = vec2(1.0 / ${f(N)}, 0.0);
  vec2 xz = vec2(${f(X0)}, ${f(Z0)}) + uv * ${f(SIZE)};
  float c = texture(tMap, uv).r, l = texture(tMap, uv - e.xy).r, r = texture(tMap, uv + e.xy).r, d = texture(tMap, uv - e.yx).r, t = texture(tMap, uv + e.yx).r;
  // Thick ash pushes outward under its own weight; thin ash stays put. The wind bears it off.
  float K = 20000.0 * c;
  vec2 v = uWind * 0.35 - vec2(r - l, t - d) / (2.0 * CM) * K;
  v *= min(1.0, 45.0 / max(length(v), 1e-3));
  vec2 m = texture(tMap, uv - v * uDt / ${f(SIZE)}).rg;
  m *= clamp(1.0 + K * (l + r + d + t - 4.0 * c) / (CM * CM) * uDt, 0.5, 1.5);
  // The column feeds it where it meets the deck.
  vec3 q = (vec3(xz.x, 0.0, xz.y) - BMIN) / CELL;
  if (q.x > 0.0 && q.z > 0.0 && q.x < NF.x && q.z < NF.z) {
    float a = 0.0;
    for (int i = 0; i < 4; i++) a += min(S(tDye, vec3(q.x, (3500.0 + 250.0 * float(i) - BMIN.y) / CELL, q.z)).r, 2.0) * 0.25;
    m += a * 0.12 * uDt;
  }
  // The ash falls out first; the cloud it seeded stays longer.
  m *= vec2(1.0 - uDt / 420.0, 1.0 - uDt / 150.0);
  vec2 edge = min(uv, 1.0 - uv);
  m *= smoothstep(0.0, 0.03, min(edge.x, edge.y));
  o = vec4(min(m, vec2(1.4)) * uKeep, 0.0, 0.0);
}`;

/** The map and its step, on the gas of the shared Explosion. wind is a Vector2 in m/s. */
export function makeUmbrella(ex, wind) {
  const { fluid } = ex;
  const map = () => new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const maps = [map(), map()], tUmb = { value: maps[0].texture };
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: fluid.vertex, fragmentShader: SPREAD(fluid.head), depthTest: false, depthWrite: false,
    uniforms: { tMap: { value: null }, tDye: { value: null }, uDt: { value: 0 }, uWind: { value: wind }, uKeep: { value: 1 } },
  });
  let due = 0;
  return {
    maps, mat, tUmb,
    // Slow drift needs only four steps a second; longer steps also survive half floats.
    step(dye, dt) {
      due += dt;
      if (due < 0.25) return;
      mat.uniforms.uDt.value = due;
      due = 0;
      mat.uniforms.tMap.value = maps[0].texture;
      mat.uniforms.tDye.value = dye;
      fluid.pass(mat, maps[1]);
      maps.reverse();
      tUmb.value = maps[0].texture;
    },
    /** Empties the map. */
    clear() {
      due = 0;
      mat.uniforms.uKeep.value = 0;
      for (const m of maps) { mat.uniforms.tMap.value = m === maps[0] ? maps[1].texture : maps[0].texture; mat.uniforms.tDye.value = fluid.dye; fluid.pass(mat, m); }
      mat.uniforms.uKeep.value = 1;
    },
  };
}
