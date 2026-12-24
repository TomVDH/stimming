// Dust in the air: sun shafts under the roof strips and soft cones under the gantry lamps.
// Each surface adds the light that the air sends toward the eye in front of it.
// The light along a view ray is a sum of exact pieces, so it has no grain.
// shared/clouds.js gives the shafts their look; this file gives the lit metres.
import { AdditiveBlending, Vector2, Vector3, Vector4, type Material, type Mesh, type Scene } from 'three';
import { CLOUDS } from '../../../shared/clouds.js';
import { CLOUDLIGHT_FX } from '../../../shared/clouds-fx.js';
import { LOOPS } from './flow.ts';
import { GANTRY, MEGA, ROOF } from './mega.ts';

/** The shared shafts' gain; its Dev row comes from shared/devrows.js. */
export const SHAFT = { gain: CLOUDLIGHT_FX.defaults.gain };
/** The hub's own values; the Dev sheet (?dev) edits them. */
export const AIR = { streaks: 0.8, cones: 1, reach: 420 };
export const air = {
  // The way to the sun or the moon, then the shafts' strength.
  uAirSun: { value: new Vector4(0, 1, 0, 0) },
  uAirGlow: { value: new Vector3(1, 1, 1) },
  uAirLamp: { value: new Vector3() },
  // Streaks, then the metres in which the haze dims a shaft.
  uAirLook: { value: new Vector2(AIR.streaks, AIR.reach) },
};

const n = (v: number) => v.toFixed(4);
const LAMP = GANTRY.y - 0.48, NEAR = GANTRY.first + 5, FAR = GANTRY.first - GANTRY.step * (GANTRY.count - 1) - 5;
const AIR_GLSL = /* glsl */`
${CLOUDS}
uniform vec4 uAirSun;
uniform vec2 uAirLook;
uniform vec3 uAirGlow, uAirLamp;
varying vec3 vAir;
float airHash(float i) { return fract(sin(i * 12.9898) * 43758.5453); }
float airNoise(float x) { float i = floor(x), f = fract(x); return mix(airHash(i), airHash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
float airRamp(float x) { return x < 0.0 ? 0.0 : x < 1.0 ? 0.5 * x * x : x - 0.5; }
// The sum of a strip's light from one side up to u; its edges are 1.6 m soft.
float airStrip(float u) { return 1.6 * (airRamp((u + ${n(ROOF.gap / 2)}) / 1.6 + 0.5) - airRamp((u - ${n(ROOF.gap / 2)}) / 1.6 + 0.5)); }
// Keeps the part of a ray where a + b * t is below zero.
void airCut(float a, float b, inout float ta, inout float tb) {
  if (abs(b) < 1e-6) { if (a > 0.0) tb = -1.0; return; }
  if (b > 0.0) tb = min(tb, -a / b); else ta = max(ta, -a / b);
}
// The sunlit metres along the ray d, from the eye to far.
float airShafts(vec3 d, float far) {
  float mx = uAirSun.x / uAirSun.y, mz = uAirSun.z / uAirSun.y, ta = 0.0, tb = far, reach = uAirLook.y;
  // The shafts stand in the void between the decks.
  airCut(cameraPosition.x - ${n(ROOF.half)}, d.x, ta, tb);
  airCut(-cameraPosition.x - ${n(ROOF.half)}, -d.x, ta, tb);
  // u is the place in the roof that lights a point: a strip has its middle at each whole bay.
  float u0 = cameraPosition.z + mz * (${n(MEGA.roof)} - cameraPosition.y) - ${n(MEGA.far + ROOF.bay - ROOF.gap / 2)}, u1 = d.z - mz * d.y;
  if (abs(u1) < 1e-3) u1 = u1 < 0.0 ? -1e-3 : 1e-3;
  float ua = u0 + u1 * ta, ub = u0 + u1 * tb, way = sign(u1);
  // Beams keep their thickness when the sun leans.
  float thick = 1.0 / sqrt(1.0 + mx * mx);
  float k = floor(ua / ${n(ROOF.bay)} + 0.5), left = abs(floor(ub / ${n(ROOF.bay)} + 0.5) - k), sum = 0.0;
  for (int i = 0; i < 9; i++) {
    if (float(i) > left) break;
    float c = k * ${n(ROOF.bay)};
    float part = (airStrip(clamp(ub - c, ${n(-ROOF.bay / 2)}, ${n(ROOF.bay / 2)})) - airStrip(clamp(ua - c, ${n(-ROOF.bay / 2)}, ${n(ROOF.bay / 2)}))) / u1;
    if (part > 0.01) {
      float t = 0.5 * (clamp((c - way * ${n(ROOF.gap / 2)} - u0) / u1, ta, tb) + clamp((c + way * ${n(ROOF.gap / 2)} - u0) / u1, ta, tb));
      vec3 p = cameraPosition + d * t;
      // Grime on the glass cuts a strip into beams.
      float x = (p.x + mx * (${n(MEGA.roof)} - p.y)) * thick;
      float beams = 2.2 * smoothstep(0.35, 0.75, airNoise(x / 13.0 + 7.3)) * (0.8 + 0.4 * airNoise(x / 3.1));
      // A ray that runs along the strip crosses many beams: it takes their mean.
      float wide = abs(d.x - mx * d.y) * thick * part / 14.0;
      sum += part * exp(-t / reach) * mix(1.0, beams, uAirLook.x / (1.0 + wide * wide));
    }
    k += way;
  }
  // Far strips blend into one even glow.
  if (left >= 9.0) {
    float t = ((k - 0.5 * way) * ${n(ROOF.bay)} - u0) / u1;
    sum += ${n(ROOF.gap / ROOF.bay)} * reach * max(0.0, exp(-t / reach) - exp(-tb / reach));
  }
  return sum;
}
// The lamplight along the ray d: a soft wedge of dust hangs under each row of lamps.
float airCones(vec3 d, float far) {
  float sum = 0.0, y0 = ${n(LAMP)} - cameraPosition.y;
  for (int j = 0; j < 3; j++) {
    float x0 = cameraPosition.x - vec3(${LOOPS.map(n).join(', ')})[j];
    float ta = 0.0, tb = far;
    airCut(-y0, d.y, ta, tb);
    airCut(-cameraPosition.y, -d.y, ta, tb);
    airCut(cameraPosition.z - ${n(NEAR)}, d.z, ta, tb);
    airCut(${n(FAR)} - cameraPosition.z, -d.z, ta, tb);
    airCut(x0 - 0.3 - 0.5 * y0, d.x + 0.5 * d.y, ta, tb);
    airCut(-x0 - 0.3 - 0.5 * y0, -d.x + 0.5 * d.y, ta, tb);
    if (tb <= ta) continue;
    float dt = (tb - ta) / 6.0, thin = d.z * dt / 5.0;
    for (int i = 0; i < 6; i++) {
      float t = ta + dt * (float(i) + 0.5), h = y0 - d.y * t, w = 0.3 + 0.5 * h, e = (x0 + d.x * t) / w, z = cameraPosition.z + d.z * t;
      float one = 0.5 + 0.5 * cos(6.2831853 * (z - ${n(GANTRY.first)}) / ${n(GANTRY.step)});
      // Each lamp has its own cone near the top; lower down the cones meet.
      float cone = mix(1.0, one * one / 0.375, (1.0 - 0.75 * h / ${n(LAMP)}) / (1.0 + thin * thin));
      float ends = smoothstep(${n(FAR)}, ${n(FAR + 6)}, z) * (1.0 - smoothstep(${n(NEAR - 6)}, ${n(NEAR)}, z));
      sum += dt * (1.0 - e * e) * (1.0 - e * e) * cone * ends / (0.5 + 0.5 * h) * exp(-t / uAirLook.y);
    }
  }
  return sum;
}
vec3 airLight() {
  float far = length(vAir);
  vec3 d = vAir / far, c = vec3(0.0);
  if (uAirSun.w > 0.001) c = clShaftLook(c, d, vec2(1.0, 160.0 * airShafts(d, far)), uAirSun.xyz, uAirGlow, uAirSun.w);
  if (uAirLamp.g > 0.001) c += uAirLamp * airCones(d, far);
  return 1.0 - exp(-c);
}
`;

// Adds the air to each material that has fog.
export function fillAir(scene: Scene) {
  const done = new Set<Material>();
  scene.traverse(o => {
    const m = (o as Mesh).material as Material & { fog?: boolean };
    if (!m || done.has(m)) return;
    done.add(m);
    // An additive sheet lies on a surface that has the air already.
    if (!m.fog || m.blending === AdditiveBlending) return;
    const own = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile'), base = m.onBeforeCompile, key = own ? m.customProgramCacheKey() : '';
    m.onBeforeCompile = (shader, r) => {
      base.call(m, shader, r);
      Object.assign(shader.uniforms, air);
      shader.vertexShader = shader.vertexShader
        .replace('#include <fog_pars_vertex>', '#include <fog_pars_vertex>\nvarying vec3 vAir;')
        // The way from the eye to the point, in world metres.
        .replace('#include <fog_vertex>', '#include <fog_vertex>\nvAir = mvPosition.xyz * mat3(viewMatrix);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <fog_pars_fragment>', `#include <fog_pars_fragment>\n${AIR_GLSL}`)
        .replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb += airLight() * (1.0 - gl_FragColor.rgb);');
    };
    m.customProgramCacheKey = () => `${key}-air`;
  });
}
