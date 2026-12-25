// Krakatoa: the ash cloud that runs down over the slide and out on the plain (stimming-21cg). It is the shared Surge on the broken ground.
// It comes out of the hollow after the great blast, passes the rubble, and stops before the village.
import { SCAR } from './land.js';
import { createSurge, SURGE_GLSL } from '../shared/surge.js';
import { SURGE_FX, SURGE_RUN } from '../shared/surge-fx.js';
import { fxValues } from '../shared/fxrows.js';

/** The toy's values, for its Dev rows. */
export const SURGE = fxValues(SURGE_FX, 'volcano');
/** When it leaves the hollow, in seconds after the great blast. */
export const LEAVES = 13;
/** The square of ground that it can reach, and where it starts, in metres. */
export const REACH = { x: -5200, z: -2600, size: 12600 }, START = [Math.cos(SCAR) * 900, Math.sin(SCAR) * 900];

/** For the clouds' pass, which holds BOLT, FIRE, uBoltPos, uBolt, uWound and uLight. */
export const ASHCLOUD_GLSL = /* glsl */`
// The bolts and the strained mountain's red light reach it too.
vec3 sgHost(vec3 p, float open) {
  vec3 b = uBoltPos - p, v = uLight - p;
  return (BOLT * uBolt * 2.2 * exp(-dot(b, b) / 5.0e6) + vec3(1.0, 0.07, 0.022) * uWound * 1.2 * 2.2e7 / (dot(v, v) + 2.2e7)) * (0.25 + 0.75 * open);
}
#define SG_LIGHT(p, open) sgHost(p, open)
${SURGE_GLSL}`;

/** height is the broken ground's, and must hold while over() runs. noise is the clouds' own volume. */
export function makeAshCloud(THREE, noise) {
  const sg = createSurge(THREE, { noise });
  sg.set(SURGE);
  return {
    uniforms: sg.uniforms, get map() { return sg.map; },
    over(height) { sg.over(height, REACH, [START]); },
    /** The Dev sheet moved a knob: height must hold the broken ground. */
    tune(key) { sg.set(SURGE); if (sg.map && SURGE_RUN.includes(key)) sg.over(); },
    /** t is seconds after the great blast. U holds the scene's light. */
    show(t, U) {
      const secs = t - LEAVES, over = secs > (sg.map?.last ?? 0) + 2.3 * SURGE.life;
      sg.to(secs > 0 && !over ? secs : -1);
      if (secs <= 0 || over) return;
      sg.take({ key: U.uGlowD.value.toArray(), keyColour: U.uCGlow.value.toArray().map(c => c * 1.3), ambient: U.uCSky.value.toArray().map(c => c * 1.5) });
      const u = sg.uniforms, k = U.uHeat.value * 4 + U.uFlash.value * 6;
      u.uSgFireAt.value.copy(U.uLight.value); u.uSgFire.value.set(k, k * 0.38, k * 0.1); u.uSgReach.value = 2600;
    },
    hide() { sg.to(-1); },
  };
}
