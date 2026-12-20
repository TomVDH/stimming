// @ts-check
// The sky from the ground, by physics: Rayleigh, Mie and ozone, single scatter.
// Two lights fill it: the sun, and the moon at its phase. Twilight comes from the Earth's shadow.
// The scatter itself is air.js; this file aims it from a place on the ground,
// adds the two discs and a city-glow term, and gives the same sky on the CPU for lights.
// sunmoon.js says where the sun and the moon stand.
//
// GLSL: paste AIR (air.js) first, then ATMOSPHERE. It declares no uniforms.
//   vec3 T;
//   vec3 c = atSky(dir, eyeKm, sun, sunE, moon, moonE, T);   // dir: unit, y up
// or, as small passes that add up (kinder to the Windows shader compiler):
//   atOne(dir, eyeKm, light, lightE, T)       one light, one scatter
//   atSecond(dir, eyeKm, light, lightE)       its second bounce
// Prune each pass with pruneGLSL() from glsl-prune.js.
// ATMOSPHERE_MULTI has the same functions with every bounce: sunsets keep their orange.
// Its sky is darker by day, as a real one is, so a toy that takes it sets its levels again.
// Paste AIR_FIT before it, not AIR: its twilight is blue, as a full spectrum gives.
// Pair it with { multi: true } in the JS below, so the lights match the sky.
//   c += atSun(dir, sun, 0.00465) * sunE * T;                 // the sun's disc
//   c += atMoon(dir, moon, sun, moonSize) * moonDisc * T;     // the moon, lit as its phase says
//   c += atCity(dir, glow, k);                                // light from a city under the sky
// A sky changes slowly: bake it to a small target when the hour moves, not each frame.
//
// JS:
//   const a = atmosphereAt(new Date(), 49.28, -123.12);
//   const b = atmosphereFor(d.sun, d.moon, { multi: true });   // the same lights from two directions, as daytime.js gives
//   a.sun.dir, a.moon.dir      unit vectors: x east, y up, z south
//   a.sunE, a.moonE            light scales for atSky; the moon's follows its phase
//   a.sunLight, a.moonLight    the key light that reaches the ground, linear RGB
//   a.ambient, a.zenith        the sky's own light, linear RGB, for a fill light
//   a.exposure                 a suggested exposure; night is about a million times darker than day
// Units are kilometres. Sources: air.js (Ascent), Hillaire (airmulti.js), Meeus and Allen (the moon's brightness).

import { FIT, R_EARTH, R_AIR, sunLight } from './air.js';
import { MULTI_GLSL, multiAt } from './airmulti.js';
import { sunAt, moonAt } from './sunmoon.js';

/** The sun's light scale; Ascent uses the same number. */
export const SUN_E = 20;
/** A full moon against the sun: about 0.25 lux against 100,000. */
export const MOON_RATIO = 2.5e-6;

export const ATMOSPHERE = /* glsl */`
// The second bounce reaches 20 km up for its light, and has this strength.
const float AT_UP = 20.0, AT_MS = 1.5;
// One light, scattered once, along dir for an eye eyeKm above the ground.
// T is what the air lets through.
vec3 atOne(vec3 dir, float eyeKm, vec3 light, float lightE, out vec3 T) {
  vec3 o = vec3(0.0, AR_R + max(eyeKm, 0.001), 0.0), L;
  // A ray under the horizon stops at the ground.
  vec2 g = arSphere(o, dir, AR_R);
  arScatter(o, dir, g.x > 0.0 ? g.x : 1e9, light, lightE, L, T);
  if (g.x > 0.0) T = vec3(0.0);
  return L;
}
// The same light after a second bounce, by a short cut.
// The air glows with light from the sunlit layers above it.
// It fills the day sky and keeps twilight blue: one bounce alone goes pink.
vec3 atSecond(vec3 dir, float eyeKm, vec3 light, float lightE) {
  vec3 o = vec3(0.0, AR_R + max(eyeKm, 0.001), 0.0);
  vec2 g = arSphere(o, dir, AR_R), ta = arSphere(o, dir, AR_RA);
  float t1 = g.x > 0.0 ? g.x : ta.y;
  if (t1 <= 0.0) return vec3(0.0);
  vec3 od = vec3(0.0), L = vec3(0.0);
  const int N = 12;
  for (int i = 0; i < N; i++) {
    float s0 = float(i) / float(N), s1 = float(i + 1) / float(N);
    float a = s0 * s0, b = s1 * s1, ds = (b - a) * t1;
    vec3 p = o + dir * (0.5 * (a + b) * t1);
    float r = length(p);
    vec3 dn = arDensity(max(r - AR_R, 0.0));
    vec3 tv = exp(-arExtinction(od) - arExtinction(dn) * ds * 0.5);
    L += tv * arSunT(p * (1.0 + AT_UP / r), light) * AR_BR * dn.x * ds;
    od += dn * ds;
  }
  return L * lightE * AT_MS / (4.0 * AR_PI);
}
// The whole sky in one call: both lights, both bounces.
// This is a large shader. On Windows, bake atOne and atSecond in passes of their own.
vec3 atSky(vec3 dir, float eyeKm, vec3 sun, float sunE, vec3 moon, float moonE, out vec3 T) {
  vec3 T2;
  vec3 L = atOne(dir, eyeKm, sun, sunE, T) + atOne(dir, eyeKm, moon, moonE, T2);
  return L + atSecond(dir, eyeKm, sun, sunE) + atSecond(dir, eyeKm, moon, moonE);
}
// The sun's disc: 1 inside, with a darker limb. size is its radius in radians.
float atSun(vec3 dir, vec3 sun, float size) {
  float a = acos(clamp(dot(dir, sun), -1.0, 1.0)) / size;
  if (a >= 1.0) return 0.0;
  float mu = sqrt(1.0 - a * a);
  return (0.4 + 0.6 * mu) * smoothstep(1.0, 0.97, a);
}
// The moon's disc, 0 to 1: a ball lit from where the sun really stands.
// The phase and the tilt of the lit edge come out by themselves.
float atMoon(vec3 dir, vec3 moon, vec3 sun, float size) {
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), moon)), up = cross(moon, right);
  vec2 p = vec2(dot(dir, right), dot(dir, up)) / sin(size);
  float r2 = dot(p, p);
  if (r2 >= 1.0 || dot(dir, moon) < 0.0) return 0.0;
  // The ball's face toward the eye.
  vec3 n = right * p.x + up * p.y - moon * sqrt(1.0 - r2);
  float lit = max(dot(n, sun), 0.0);
  // The seas are darker; the far side still catches a little light from the Earth.
  float sea = 0.82 + 0.18 * sin(p.x * 7.0 + 1.3) * sin(p.y * 5.0 - 0.7) * sin((p.x - p.y) * 3.1);
  return (pow(lit, 0.75) * sea + 0.012) * smoothstep(1.0, 0.96, r2);
}
// Light from a city, low in the sky and thin overhead. k sets how much.
vec3 atCity(vec3 dir, vec3 glow, float k) {
  float up = max(dir.y, 0.0);
  return glow * k * (0.12 + 0.88 * exp(-up * 5.5));
}
`;

// The short cut's two parts, as ATMOSPHERE holds them.
const SHORT_HEAD = /* glsl */`// The second bounce reaches 20 km up for its light, and has this strength.
const float AT_UP = 20.0, AT_MS = 1.5;
`, SHORT = /* glsl */`// The same light after a second bounce, by a short cut.
// The air glows with light from the sunlit layers above it.
// It fills the day sky and keeps twilight blue: one bounce alone goes pink.
vec3 atSecond(vec3 dir, float eyeKm, vec3 light, float lightE) {
  vec3 o = vec3(0.0, AR_R + max(eyeKm, 0.001), 0.0);
  vec2 g = arSphere(o, dir, AR_R), ta = arSphere(o, dir, AR_RA);
  float t1 = g.x > 0.0 ? g.x : ta.y;
  if (t1 <= 0.0) return vec3(0.0);
  vec3 od = vec3(0.0), L = vec3(0.0);
  const int N = 12;
  for (int i = 0; i < N; i++) {
    float s0 = float(i) / float(N), s1 = float(i + 1) / float(N);
    float a = s0 * s0, b = s1 * s1, ds = (b - a) * t1;
    vec3 p = o + dir * (0.5 * (a + b) * t1);
    float r = length(p);
    vec3 dn = arDensity(max(r - AR_R, 0.0));
    vec3 tv = exp(-arExtinction(od) - arExtinction(dn) * ds * 0.5);
    L += tv * arSunT(p * (1.0 + AT_UP / r), light) * AR_BR * dn.x * ds;
    od += dn * ds;
  }
  return L * lightE * AT_MS / (4.0 * AR_PI);
}
`;
/** ATMOSPHERE with every bounce in place of the short cut: the same names and arguments. */
export const ATMOSPHERE_MULTI = MULTI_GLSL + ATMOSPHERE.replace(SHORT_HEAD, '').replace(SHORT, /* glsl */`// The same light after two bounces or more.
// Each point takes the light its own height sees, so low air at sunset glows warm.
vec3 atSecond(vec3 dir, float eyeKm, vec3 light, float lightE) {
  vec3 o = vec3(0.0, AR_R + max(eyeKm, 0.001), 0.0);
  vec2 g = arSphere(o, dir, AR_R), ta = arSphere(o, dir, AR_RA);
  float t1 = g.x > 0.0 ? g.x : ta.y;
  if (t1 <= 0.0) return vec3(0.0);
  vec3 od = vec3(0.0), L = vec3(0.0);
  const int N = 12;
  for (int i = 0; i < N; i++) {
    float s0 = float(i) / float(N), s1 = float(i + 1) / float(N);
    float a = s0 * s0, b = s1 * s1, ds = (b - a) * t1;
    vec3 p = o + dir * (0.5 * (a + b) * t1);
    float r = length(p), h = max(r - AR_R, 0.0);
    vec3 dn = arDensity(h);
    vec3 tv = exp(-arExtinction(od) - arExtinction(dn) * ds * 0.5);
    L += tv * arMulti(h, dot(p, light) / r) * (AR_BR * dn.x + AR_BMS * dn.y) * ds;
    od += dn * ds;
  }
  return L * lightE;
}
`);

const AT_UP = 20, AT_MS = 1.5;
// How much of the key light the exposure meter reads beside the sky, with every bounce on.
const METER = 0.038;
// Dusk stays dim: the exposure falls to this share from a sun 10 degrees up to 4 down.
const DUSK = 0.42;
const BR = [5.802e-3, 13.558e-3, 33.1e-3], BMS = 3.996e-3, BME = 4.44e-3, BO = [0.65e-3, 1.881e-3, 0.085e-3], G = 0.76;
const PLAIN = { gas: BR, ozone: BO };

/**
 * The sky's light along one direction, on the CPU: atOne plus atSecond in JS, for lights and exposure.
 * @param {number[]} dir Unit vector, y up.
 * @param {number[]} sun Unit vector to the light.
 * @param {number} sunE The light's scale.
 * @param {number} [eyeKm] The eye's height over the ground.
 * @param {number[]} [out]
 * @param {boolean} [multi] Every bounce, as ATMOSPHERE_MULTI draws it.
 * @returns {number[]} Linear RGB.
 */
export function skyLight(dir, sun, sunE, eyeKm = 0.02, out = [0, 0, 0], multi = false) {
  const air = multi ? FIT : PLAIN, { gas, ozone } = air;
  out[0] = out[1] = out[2] = 0;
  const oy = R_EARTH + Math.max(eyeKm, 0.001);
  // The ray's way out of the air, or down to the ground.
  const b = oy * dir[1], disc = b * b - (oy * oy - R_AIR * R_AIR);
  if (disc < 0) return out;
  let t1 = -b + Math.sqrt(disc);
  const dg = b * b - (oy * oy - R_EARTH * R_EARTH);
  if (dg > 0 && -b - Math.sqrt(dg) > 0) t1 = -b - Math.sqrt(dg);
  const mu = dir[0] * sun[0] + dir[1] * sun[1] + dir[2] * sun[2];
  const pR = 3 / (16 * Math.PI) * (1 + mu * mu);
  const pM = 3 / (8 * Math.PI) * ((1 - G * G) * (1 + mu * mu)) / ((2 + G * G) * Math.pow(1 + G * G - 2 * G * mu, 1.5));
  const N = 24, p = [0, 0, 0], lt = [0, 0, 0], hi = [0, 0, 0];
  let oR = 0, oM = 0, oO = 0;
  for (let i = 0; i < N; i++) {
    // Samples crowd near the eye, where the air changes fastest.
    const s0 = (i / N) ** 2, s1 = ((i + 1) / N) ** 2, ds = (s1 - s0) * t1, t = 0.5 * (s0 + s1) * t1;
    p[0] = dir[0] * t; p[1] = oy + dir[1] * t; p[2] = dir[2] * t;
    const h = Math.max(0, Math.hypot(p[0], p[1], p[2]) - R_EARTH);
    const dR = Math.exp(-h / 8), dM = Math.exp(-h / 1.2), dO = Math.max(0, 1 - Math.abs(h - 25) / 15);
    sunLight(p, sun, lt, air);
    for (let c = 0; c < 3; c++) {
      const tv = Math.exp(-(gas[c] * (oR + dR * ds * 0.5) + BME * (oM + dM * ds * 0.5) + ozone[c] * (oO + dO * ds * 0.5)));
      out[c] += tv * lt[c] * (gas[c] * dR * pR + BMS * dM * pM) * ds * sunE;
    }
    // The later bounces; the short cut takes light from the sunlit layers 20 km above.
    const r = Math.hypot(p[0], p[1], p[2]), up = 1 + AT_UP / r;
    if (multi) multiAt(h, (p[0] * sun[0] + p[1] * sun[1] + p[2] * sun[2]) / r, lt);
    else {
      hi[0] = p[0] * up; hi[1] = p[1] * up; hi[2] = p[2] * up;
      sunLight(hi, sun, lt);
    }
    for (let c = 0; c < 3; c++) {
      const tv = Math.exp(-(gas[c] * (oR + dR * ds * 0.5) + BME * (oM + dM * ds * 0.5) + ozone[c] * (oO + dO * ds * 0.5)));
      out[c] += multi ? tv * lt[c] * (gas[c] * dR + BMS * dM) * ds * sunE : tv * lt[c] * BR[c] * dR * ds * sunE * AT_MS / (4 * Math.PI);
    }
    oR += dR * ds; oM += dM * ds; oO += dO * ds;
  }
  return out;
}

/**
 * The moon's brightness against a full moon, from its lit share.
 * A quarter moon gives about a tenth of a full one, not a half.
 * @param {number} fraction 0 new to 1 full.
 * @returns {number} 0 to 1.
 */
export function moonBright(fraction) {
  const a = Math.acos(Math.min(1, Math.max(-1, 2 * fraction - 1))) * 180 / Math.PI;
  return Math.pow(10, -0.4 * (0.026 * a + 4e-9 * a ** 4));
}

/**
 * @typedef {object} Atmosphere
 * @property {import('./sunmoon.js').SkyPlace} sun
 * @property {ReturnType<typeof moonAt>} moon
 * @property {number} sunE The sun's scale for atSky.
 * @property {number} moonE The moon's scale for atSky; it follows the phase.
 * @property {number[]} sunLight Sunlight on the ground, linear RGB. Black with the sun down.
 * @property {number[]} moonLight Moonlight on the ground, linear RGB.
 * @property {number[]} zenith The sky straight up, linear RGB.
 * @property {number[]} ambient The sky's light on a surface that faces up, linear RGB: a fill light's colour and level.
 * @property {number} night 0 by day, 1 with the sun 18 degrees down.
 * @property {number} exposure A suggested exposure for the whole frame.
 */

const DOME = [[0, 1, 0], [0.87, 0.5, 0], [-0.87, 0.5, 0], [0, 0.5, 0.87], [0, 0.5, -0.87], [0.7, 0.14, 0.7], [-0.7, 0.14, 0.7], [0.7, 0.14, -0.7], [-0.7, 0.14, -0.7]]
  .map(d => { const l = Math.hypot(d[0], d[1], d[2]); return [d[0] / l, d[1] / l, d[2] / l]; });

// The lights for a sun and a moon: their directions, the sun's altitude and the moon's lit share.
function lights(/** @type {number[]} */ sunDir, /** @type {number} */ sunAlt, /** @type {number[]} */ moonDir, /** @type {number} */ fraction, /** @type {number} */ eyeKm, multi = false) {
  const moonE = SUN_E * MOON_RATIO * moonBright(fraction);
  const eye = [0, R_EARTH + eyeKm, 0];
  const air = multi ? FIT : PLAIN;
  const sunL = sunLight(eye, sunDir, [0, 0, 0], air).map(v => v * SUN_E);
  const moonL = sunLight(eye, moonDir, [0, 0, 0], air).map(v => v * moonE);
  const a = [0, 0, 0], b = [0, 0, 0], ambient = [0, 0, 0];
  let zenith = [0, 0, 0];
  // A surface that faces up takes more light from high in the sky than from its rim.
  const total = DOME.reduce((s, d) => s + d[1], 0);
  DOME.forEach((d, i) => {
    skyLight(d, sunDir, SUN_E, eyeKm, a, multi);
    skyLight(d, moonDir, moonE, eyeKm, b, multi);
    for (let c = 0; c < 3; c++) ambient[c] += (a[c] + b[c]) * d[1] / total;
    if (i === 0) zenith = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  });
  const down = -sunAlt * 180 / Math.PI;
  const night = Math.min(1, Math.max(0, down / 18));
  // The eye opens up at night, but not all the way: night stays dark.
  const lum = 0.2126 * ambient[0] + 0.7152 * ambient[1] + 0.0722 * ambient[2]
    // The sunlit ground counts by its brightest channel, so red walls at sunset keep their colour.
    + (multi ? METER * (Math.max(...sunL) + Math.max(...moonL)) : 0);
  const up = Math.min(1, Math.max(0, (4 - down) / 14)), dim = multi ? DUSK + (1 - DUSK) * up * up * (3 - 2 * up) : 1;
  const exposure = Math.min(4e5, dim * Math.pow(0.6 / Math.max(lum, 1e-9), 0.8));
  return { sunE: SUN_E, moonE, sunLight: sunL, moonLight: moonL, zenith, ambient, night, exposure };
}

/**
 * The sky's two lights and its own light, for a date and a place.
 * @param {Date} date
 * @param {number} lat Degrees north.
 * @param {number} lon Degrees east; west is negative.
 * @param {{ eyeKm?: number, multi?: boolean }} [opts] multi: the lights of ATMOSPHERE_MULTI.
 * @returns {Atmosphere}
 */
export function atmosphereAt(date, lat, lon, { eyeKm = 0.02, multi = false } = {}) {
  const sun = sunAt(date, lat, lon), moon = moonAt(date, lat, lon);
  return { sun, moon, ...lights(sun.dir, sun.altitude, moon.dir, moon.fraction, eyeKm, multi) };
}

/**
 * A sun or a moon from a direction alone.
 * @typedef {{ dir: number[], altitude: number }} SkyDir
 */
/**
 * The lights for a staged sun and moon, such as daytime.js gives.
 * @typedef {Omit<Atmosphere, 'sun' | 'moon'> & { sun: SkyDir, moon: SkyDir & { fraction: number } }} StagedAtmosphere
 */

/**
 * The sky's two lights and its own light, from two directions, not from a date.
 * A toy on daytime.js's clock lights a physical sky with it.
 * @param {number[]} sunDir Unit vector to the sun: y up.
 * @param {number[]} moonDir Unit vector to the moon: y up.
 * @param {{ fraction?: number, eyeKm?: number, multi?: boolean }} [opts] fraction: the moon's lit share, 1 for full. multi: the lights of ATMOSPHERE_MULTI.
 * @returns {StagedAtmosphere}
 */
export function atmosphereFor(sunDir, moonDir, { fraction = 1, eyeKm = 0.02, multi = false } = {}) {
  const alt = (/** @type {number[]} */ d) => Math.asin(Math.min(1, Math.max(-1, d[1])));
  const sun = { dir: sunDir.slice(), altitude: alt(sunDir) }, moon = { dir: moonDir.slice(), altitude: alt(moonDir), fraction };
  return { sun, moon, ...lights(sun.dir, sun.altitude, moon.dir, fraction, eyeKm, multi) };
}
