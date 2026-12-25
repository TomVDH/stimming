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
  const deck = makeCloudDeck(THREE, renderer, { sky: { glsl: `${SKYBAKE_GLSL}\n${SKY_BASE}\nvec3 cdSky(vec3 d) { return skyBase(d); }`, u: bake.u } });
  deck.light({ dir: SUN, gain: GAIN, night: NIGHT });
  deck.set(DECK);
  const n = deck.u.uCdNight.value;
  // A storm closes the deck from the Dev row's cover.
  let closed = 0;
  function set() { deck.set({ ...DECK, cover: DECK.cover + (1 - DECK.cover) * closed }); }
  return {
    overU: deck.overU,
    set,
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
