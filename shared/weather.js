// @ts-check
// One weather value drives the bundled shaders together.
// 0 is dry and still; 1 is a storm. A toy eases k and passes the values on.
// Fog is a second input, 0 to 1, apart from the storm (Tom, 2026-12-06).
//
//   const w = weather(k, { fog });
//   wgPane(..., w.rain, speed + w.wind, 0.4, w.fog, w.patches, edge)   // wetglass.js
//   wtWaves(p, t, foot, w.swell, w.chop, w.sets, sig2)                 // water.js
//   wtRings(p, t, foot, w.rings, 0.6, sig2)
//   skHaze(cam, P, w.haze * 0.0008, 150.0)                             // sky.js
//   skHaze(cam, P, w.fogD, w.fogH)                                     // sky.js: the fog layer
//   ppRain(uv, asp, t, w.air, dir, 3)                                  // precip.js
//   weather(k, { t }): the air now moves at w.wind * w.gust            // flakes, flags
// Every value is a plain number, so a toy can override any one of them.

/** @param {number} a @param {number} b @param {number} x */
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The last quarter drives both sea and wind. @param {number} k Storm, 0 to 1. */
export const codeRed = k => ramp(0.75, 1, k);

/**
 * Mean offshore wind in m/s, including code red.
 * @param {number} k Storm, 0 to 1.
 * @param {number} calm Wind share after fog.
 */
export const offshoreWind = (k, calm = 1) => (4 + 16 * k + 18 * codeRed(k)) * calm;

/** Downwind in world XZ, along the sea's rollers. */
export const SEA_WIND = Object.freeze({ x: 0.939, z: 0.343 });

/**
 * Horizontal velocity in m/s. Omit time for the prevailing wind.
 * @param {number} mean Mean speed after shelter and fog.
 * @param {{t?: number, gain?: number, direction?: {x: number, z: number}, strength?: number}} [options]
 *   t: simulation seconds. Direction points downwind in world XZ.
 */
export function windAt(mean, { t, gain = 1, direction = SEA_WIND, strength = 0.35 } = {}) {
  const gust = t === undefined ? 1 : 1 + strength * Math.sin(t * 0.47) * Math.sin(t * 0.19 + 1.3);
  const veer = t === undefined ? 0 : 0.22 * (strength / 0.35) * Math.sin(t * 0.31 + 0.8);
  const speed = mean * gust * gain;
  const { x, z } = direction;
  return { x: (x - z * veer) * speed, z: (z + x * veer) * speed };
}

// Fog's visibility in metres: mist at the start, 60 m when thick.
const VIS_MIST = 5000, VIS_THICK = 60;

/**
 * @param {number} k The storm, 0 to 1.
 * @param {{ fog?: number, t?: number | null }} [o] fog: 0 to 1; 0 gives the values a storm alone gives.
 *   t: seconds, for the gusts; without it the wind is steady.
 */
export function weather(k, { fog = 0, t = null } = {}) {
  k = Math.min(1, Math.max(0, k));
  const f = Math.min(1, Math.max(0, fog));
  // Fog comes in still air: the wind and the chop drop.
  const still = 1 - 0.8 * f;
  const vis = VIS_MIST * (VIS_THICK / VIS_MIST) ** f;
  const w = {
    // Rain starts after the first tenth, so 0 stays fully dry.
    rain: 1.4 * ramp(0.08, 1, k),
    // Air speed over the glass, in m/s: it slants the runs.
    wind: 14 * k * k,
    // Gusts: a factor round 1 on the wind. The three slow waves never line up.
    gust: t === null ? 1 : 1 + 0.4 * Math.sin(t * 0.31) + 0.27 * Math.sin(t * 0.83 + 1.7) + 0.13 * Math.sin(t * 1.9 + 4),
    // The pane mists up as the rain sets in.
    fog: 0.5 * ramp(0.2, 0.85, k),
    patches: 0.5 * k,
    // Rain or snow in the air, 0 to 1.
    air: ramp(0.08, 0.8, k),
    // Rings on the water follow the rain.
    rings: ramp(0.08, 0.7, k),
    // The water roughens: more chop, a longer swell, stronger wave sets.
    chop: 0.08 + 0.26 * k,
    swell: 0.008 + 0.02 * k,
    sets: 0.3 + 0.5 * k,
    // Cloud cover, 0 to 1.
    clouds: 0.15 + 0.8 * k,
    // The air thickens: 0 to 1 for the sky's haze.
    haze: 0.25 + 0.6 * k,
    // Fog: density per metre at the ground, for skHaze(); 0 with no fog.
    // Visibility is about 3 / density.
    fogD: f > 0 ? 3 / vis - 3 / VIS_MIST : 0,
    // The fog layer's height in metres: thick fog lies low.
    fogH: 200 - 150 * f,
    // Visibility in metres, as 3 / density; 100 km with no fog.
    vis: f > 0 ? Math.min(100000, 3 / (3 / vis - 3 / VIS_MIST)) : 100000,
    // The share of direct sun that reaches the ground.
    sunK: 1 - 0.85 * f,
  };
  if (f > 0) {
    w.wind *= still;
    w.chop *= 1 - 0.6 * f;
    w.swell *= 1 - 0.3 * f;
    w.haze = Math.min(1, w.haze + 0.3 * f);
  }
  return w;
}
