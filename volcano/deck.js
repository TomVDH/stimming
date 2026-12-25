// Volcano's use of the shared cloud deck (shared/clouddeck.ts).
// The toy's own deck in clouds.js is the fallback; the Dev row Clouds picks one.
// The collar and the twin's cap stay in clouds.js in both cases.
import * as THREE from 'three';
import { makeCloudDeck } from '../shared/clouddeck.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { makeSkyBakeGL, SKYBAKE_GLSL } from '../shared/atmosphere-gl.js';
import { fxValues } from '../shared/fxrows.js';
import { SKY_BASE } from './scene.js';

/** The deck's values: the module's defaults, then FX_PRESETS.volcano, then the Dev rows. */
export const DECK = fxValues(CLOUDDECK_FX, 'volcano');

// The sun stands 1.5 degrees under the horizon, behind the cone.
const SUN = [0, Math.sin(-0.026), -Math.cos(0.026)];
const GAIN = 1.4;
// The night floor carries the eruption: the module has no light with a place.
const NIGHT = [0.006, 0.008, 0.016], VENT_K = 0.035, FLASH_K = 0.16, BOLT_K = 0.05;

export function makeDeck(renderer, U) {
  const bake = makeSkyBakeGL(THREE, renderer);
  bake.render({ dir: SUN, eyeKm: 0.05 });
  const deck = makeCloudDeck(THREE, renderer, { sky: { glsl: `${SKYBAKE_GLSL}\n${SKY_BASE}\nvec3 cdSky(vec3 d) { return skyBase(d); }`, u: { ...bake.u, uTop: U.uTop, uLow: U.uLow, uWarm: U.uWarm, uPale: U.uPale } } });
  deck.light({ dir: SUN, gain: GAIN, night: NIGHT });
  deck.set(DECK);
  const n = deck.u.uCdNight.value;
  // A storm closes the deck from the Dev row's cover.
  let closed = 0, hour = -1, dim = 1;
  /** The light by the hour. The bake is far brighter by day, so the gain falls as the sun climbs. */
  function light(now) {
    if (Math.abs(now.hour - hour) < 0.01) return;
    hour = now.hour;
    const [x, y, z] = now.sun, low = Math.max(y > 0 ? y : y * 0.078, -0.06), up = Math.min(1, Math.max(0, (y + 0.02) / 0.3)), l = Math.hypot(x, low, z), dir = [x / l, low / l, z / l];
    bake.render({ dir, eyeKm: 0.05 });
    dim = 0.4 + 0.6 * (1 - now.night) + (now.hour > 18.5 && now.hour < 20.2 ? 0.6 * now.night : 0);
    deck.light({ dir, gain: GAIN * Math.min(1, dim) * 0.09 ** up, night: NIGHT });
  }
  function set() { deck.set({ ...DECK, cover: DECK.cover + (1 - DECK.cover) * closed }); }
  return {
    overU: deck.overU,
    set, light,
    settled: deck.settled,
    // Runs once a frame, before the scene draws.
    draw(camera, wx) {
      if (wx.air.closed !== closed) { closed = wx.air.closed; set(); }
      const v = Math.max(0, U.uHeat.value - 0.2) * VENT_K + U.uFlash.value * FLASH_K, b = U.uBolt.value * BOLT_K;
      n.set(NIGHT[0] + v + b * 0.62, NIGHT[1] + v * 0.33 + b * 0.68, NIGHT[2] + v * 0.07 + b);
      deck.move(wx.time, wx.travel);
      deck.view(camera);
    },
  };
}
