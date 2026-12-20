// Shared WebGL2: the physical sky, baked to a small map: the GLSL half of makeSkyBake() in atmosphere-tsl.ts.
// The air is AIR_FIT with every bounce, and two layers on top: town haze near the ground, and smoke.
// A sky changes slowly, so the host draws it again only when the light or the air changes.
//
//   import * as THREE from 'three';
//   const sky = makeSkyBakeGL(THREE, renderer);
//   sky.render({ dir, sunE: 20, eyeKm: 0.06, haze: 1 / 36, hazeKm: 0.6, smoke: 0.04 });
//   // In a shader, with sky.u among its uniforms:
//   //   ${SKYBAKE_GLSL}
//   //   c = sbAt(viewDir);          the sky's light along a unit ray
//   //   s = sbSun(heightKm, mu);    the share of sunlight that reaches a height, under a sun of sine mu
//
// haze is extinction per km at the ground, and hazeKm its layer's height.
// smoke is an optical depth: 0.04 is a clear day, 0.5 is forest-fire smoke. It reddens a low sun.
// hazeSun() and smokeSun() dim the CPU's sun by the same air.
import type * as Three from 'three';
import type { DataTexture, Texture, WebGLRenderer } from 'three';
import { FIT } from './air.js';
import { MULTI_H, MULTI_W, SMOKE, SUN_H, SUN_W, multiTable, sunTable } from './airmulti.js';

/** The three.js classes the bake needs. Pass the three.js namespace. */
export type BakeThree = Pick<typeof Three, 'AdditiveBlending' | 'Camera' | 'DataTexture' | 'DataUtils' | 'HalfFloatType' | 'LinearFilter' | 'Mesh' | 'NoBlending' | 'PlaneGeometry' | 'RGBAFormat' | 'RepeatWrapping' | 'ShaderMaterial' | 'Vector3' | 'WebGLRenderTarget'>;

/** The air a sky is baked for, and its light. */
export interface SkyLight { dir: readonly number[]; sunE?: number; eyeKm?: number; haze?: number; hazeKm?: number; smoke?: number }

/** Extinction per km of the clean air at the ground: gas by channel, and dust. */
export const AIR_KM = { gas: FIT.gas, dust: 4.44e-3 };

// Kasten and Young's air mass holds to the horizon, where 1 / sin does not.
const airMass = (sunY: number) => {
  const deg = Math.asin(Math.min(1, Math.max(-1, sunY))) * 180 / Math.PI;
  return deg < -2 ? Infinity : 1 / (Math.max(sunY, 0) + 0.50572 * Math.pow(Math.max(deg, 0) + 6.07995, -1.6364));
};
/** The share of sunlight that passes a low haze layer. sunY is the sine of the sun's height. */
export const hazeSun = (sunY: number, haze: number, hazeKm: number) => Math.exp(-haze * hazeKm * airMass(sunY));
/** The share of sunlight that passes the smoke, by channel. */
export const smokeSun = (sunY: number, smoke: number) => SMOKE.ext.map(k => (smoke ? Math.exp(-smoke * k * airMass(sunY)) : 1));

const v3 = (a: readonly number[]) => `vec3(${a.join(', ')})`;
const PLACE = /* glsl */`
vec2 sbSpot(float h, float mu, vec2 n) {
  vec2 p = vec2(0.5 + 0.5 * sign(mu) * sqrt(abs(mu)), sqrt(clamp(h / 100.0, 0.0, 1.0)));
  return (p * (n - 1.0) + 0.5) / n;
}`;
/** The baked sky for a host's shaders; its uniforms are in the bake's u. */
export const SKYBAKE_GLSL = /* glsl */`
uniform sampler2D uSbMap, uSbSun;
${PLACE}
// Half of the rows lie within 22 degrees of the horizon, where the colour changes fastest.
vec3 sbAt(vec3 d) {
  float e = asin(clamp(d.y, -1.0, 1.0)) / 1.5707963;
  return textureLod(uSbMap, vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, 0.5 + 0.5 * sign(e) * sqrt(abs(e))), 0.0).rgb;
}
vec3 sbSun(float h, float mu) { return textureLod(uSbSun, sbSpot(h, mu, vec2(${SUN_W}.0, ${SUN_H}.0)), 0.0).rgb; }`;

const VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const HEAD = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec3 uSun;
uniform float uSunE, uEye, uHaze, uHazeKm, uSmoke;
uniform sampler2D uTable;
${PLACE}
const float R0 = 6371.0, RA = 6471.0, PI = 3.14159265;
const vec3 BR = ${v3(FIT.gas)}, BO = ${v3(FIT.ozone)}, SE = ${v3(SMOKE.ext)}, SB = ${v3(SMOKE.back)};
const float BMS = 3.996e-3, BME = 4.44e-3;
// Near and far hits; x > y when the ray misses.
vec2 ball(vec3 o, vec3 d, float r) {
  float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c;
  if (h < 0.0) return vec2(-1.0, -2.0);
  h = sqrt(h);
  return vec2(-b - h, h - b);
}
// Air, dust with town haze, ozone and smoke at height h.
vec4 density(float h) {
  return vec4(exp(-h / 8.0), exp(-h / 1.2) + uHaze / BME * exp(-h / uHazeKm), max(0.0, 1.0 - abs(h - 25.0) / 15.0), uSmoke / ${SMOKE.km.toFixed(2)} * exp(-h / ${SMOKE.km.toFixed(2)}));
}
vec3 extinction(vec4 od) { return BR * od.x + od.y * BME + BO * od.z + SE * od.w; }
// What a step lets through to the eye: a dense step needs its mean, not its middle.
vec3 past(vec4 od, vec4 dn, float ds) {
  vec3 t = max(extinction(dn) * ds, 1e-5);
  return exp(-extinction(od)) * (1.0 - exp(-t)) / t;
}
// The ray for this texel, from an eye uEye km up; t1 is where it leaves the air or meets the ground.
void ray(out vec3 o, out vec3 d, out float t1) {
  float a = (vUv.x - 0.5) * 2.0 * PI, s = vUv.y * 2.0 - 1.0, e = s * abs(s) * PI * 0.5;
  d = vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e));
  o = vec3(0.0, R0 + max(uEye, 0.001), 0.0);
  float g = ball(o, d, R0).x;
  t1 = max(g > 0.0 ? g : ball(o, d, RA).y, 0.0);
}`;
// The light's first bounce.
const ONE = /* glsl */`${HEAD}
// Sunlight that reaches p; the Earth's shadow has a soft 4 km edge.
vec3 sunT(vec3 p) {
  float r = length(p), b = dot(p, uSun), low = b < 0.0 ? sqrt(max(0.0, r * r - b * b)) : r, vis = smoothstep(-2.0, 2.0, low - R0);
  if (vis <= 0.0) return vec3(0.0);
  float far = max(ball(p, uSun, RA).y, 0.0);
  vec4 od = vec4(0.0);
  // Town haze lies low: the steps crowd toward p.
  for (int j = 0; j < 12; j++) {
    float a = float(j * j) / 144.0, b = float((j + 1) * (j + 1)) / 144.0;
    od += density(max(length(p + uSun * (0.5 * (a + b) * far)) - R0, 0.0)) * (b - a) * far;
  }
  return exp(-extinction(od)) * vis;
}
float lobe(float mu, float g) { return 3.0 / (8.0 * PI) * (1.0 - g * g) / (2.0 + g * g) * (1.0 + mu * mu) / pow(1.0 + g * g - 2.0 * g * mu, 1.5); }
void main() {
  vec3 o, d; float t1; ray(o, d, t1);
  float mu = dot(d, uSun);
  // Town haze adds a narrow forward peak: the glow round the sun.
  vec3 pR = BR * 3.0 / (16.0 * PI) * (1.0 + mu * mu), pS = SB * lobe(mu, ${SMOKE.g});
  float pM = BMS * (0.8 * lobe(mu, 0.76) + 0.2 * lobe(mu, 0.94));
  vec3 L = vec3(0.0);
  vec4 od = vec4(0.0);
  for (int i = 0; i < 44; i++) {
    float s0 = float(i) / 44.0, s1 = float(i + 1) / 44.0, a = s0 * s0 * s0, b = s1 * s1 * s1, ds = (b - a) * t1;
    vec3 p = o + d * (0.5 * (a + b) * t1);
    vec4 dn = density(max(length(p) - R0, 0.0));
    L += past(od, dn, ds) * sunT(p) * (pR * dn.x + pM * dn.y + pS * dn.w) * ds;
    od += dn * ds;
  }
  gl_FragColor = vec4(L * uSunE, 1.0);
}`;
// Every bounce after the first, from the table.
const MORE = /* glsl */`${HEAD}
void main() {
  vec3 o, d, L = vec3(0.0); float t1; ray(o, d, t1);
  vec4 od = vec4(0.0);
  for (int i = 0; i < 32; i++) {
    float s0 = float(i) / 32.0, s1 = float(i + 1) / 32.0, a = s0 * s0 * s0, b = s1 * s1 * s1, ds = (b - a) * t1;
    vec3 p = o + d * (0.5 * (a + b) * t1);
    float r = length(p), h = max(r - R0, 0.0);
    vec4 dn = density(h);
    vec3 m = exp(textureLod(uTable, sbSpot(h, dot(p, uSun) / r, vec2(${MULTI_W}.0, ${MULTI_H}.0)), 0.0).rgb);
    L += past(od, dn, ds) * m * (BR * dn.x + dn.y * BMS + SB * dn.w) * ds;
    od += dn * ds;
  }
  gl_FragColor = vec4(L * uSunE, 1.0);
}`;

/** Makes the bake. render() draws it; u holds the maps for SKYBAKE_GLSL. */
export function makeSkyBakeGL(three: BakeThree, renderer: WebGLRenderer, { width = 384, height = 256 } = {}) {
  const target = new three.WebGLRenderTarget(width, height, { type: three.HalfFloatType, format: three.RGBAFormat, depthBuffer: false, minFilter: three.LinearFilter, magFilter: three.LinearFilter, wrapS: three.RepeatWrapping });
  const table = (w: number, h: number) => {
    const t = new three.DataTexture(new Uint16Array(w * h * 4), w, h, three.RGBAFormat, three.HalfFloatType);
    t.minFilter = t.magFilter = three.LinearFilter;
    return t;
  };
  const fill = (t: DataTexture, from: Float32Array) => {
    const to = t.image.data as unknown as Uint16Array;
    for (let i = 0; i < from.length; i++) to[Math.floor(i / 3) * 4 + i % 3] = three.DataUtils.toHalfFloat(from[i]);
    t.needsUpdate = true;
  };
  const multi = table(MULTI_W, MULTI_H), sun = table(SUN_W, SUN_H);
  const uniforms = { uSun: { value: new three.Vector3(0, 1, 0) }, uSunE: { value: 20 }, uEye: { value: 0.02 }, uHaze: { value: 0 }, uHazeKm: { value: 0.6 }, uSmoke: { value: 0 }, uTable: { value: multi } };
  const geo = new three.PlaneGeometry(2, 2), flat = new three.Camera();
  const quads = [ONE, MORE].map((fragmentShader, i) => {
    const m = new three.Mesh(geo, new three.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, transparent: i > 0, blending: i ? three.AdditiveBlending : three.NoBlending }));
    m.frustumCulled = false;
    return m;
  });
  let tabled = '';
  return {
    /** The uniforms of SKYBAKE_GLSL. */
    u: { uSbMap: { value: target.texture as Texture }, uSbSun: { value: sun as Texture } },
    /** The share of sunlight at the ground for the CPU, linear RGB. mu is the sine of the sun's height. */
    sunShare: (mu: number) => smokeSun(mu, uniforms.uSmoke.value).map((s, c) => s * hazeSun(mu, uniforms.uHaze.value, uniforms.uHazeKm.value) * Math.exp(-(FIT.gas[c] * 8 + AIR_KM.dust * 1.2) * airMass(mu))),
    /** Draws the map for a light and an air. New air also makes the tables again, about 40 ms. */
    render({ dir, sunE = 20, eyeKm = 0.02, haze = 0, hazeKm = 0.6, smoke = 0 }: SkyLight) {
      uniforms.uSun.value.set(dir[0], dir[1], dir[2]);
      uniforms.uSunE.value = sunE;
      uniforms.uEye.value = eyeKm;
      uniforms.uHaze.value = haze;
      uniforms.uHazeKm.value = hazeKm;
      uniforms.uSmoke.value = smoke;
      const key = `${haze}:${hazeKm}:${smoke}`;
      if (key !== tabled) {
        tabled = key;
        const sunlit = sunTable({ haze, hazeKm, smoke });
        fill(sun, sunlit);
        fill(multi, multiTable({ haze, hazeKm, smoke, sunlit }));
      }
      const was = renderer.getRenderTarget(), clear = renderer.autoClear;
      renderer.setRenderTarget(target);
      renderer.autoClear = false;
      for (const q of quads) renderer.render(q, flat);
      renderer.autoClear = clear;
      renderer.setRenderTarget(was);
    },
    dispose() {
      target.dispose(); multi.dispose(); sun.dispose(); geo.dispose();
      for (const q of quads) (q.material as Three.Material).dispose();
    },
  };
}
export type SkyBake = ReturnType<typeof makeSkyBakeGL>;
