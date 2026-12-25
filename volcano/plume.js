// Volcano plume: the ash column, on the shared Explosion (shared/explosion.ts), and the umbrella it feeds.
import * as THREE from 'three';
import { VENT } from './erupt.js';
import { makeUmbrella } from './umbrella.js';
import { createExplosion, EXPLOSION_GLSL, ventJet } from '../shared/explosion.js';
import { EXPLOSION_FX } from '../shared/explosion-fx.js';
import { SMOKE_FX } from '../shared/smoke-fx.js';
import { fxValues } from '../shared/fxrows.js';

// The shared modules' values for this toy.
export const SMOKE_LOOK = fxValues(SMOKE_FX, 'volcano');
export const EXPLOSION = fxValues(EXPLOSION_FX, 'volcano');
/** The ash's clock: a third of real time brings its climb near filmed clouds of this size. */
export const ASH_FX = {
  id: 'ash', group: 'Ash', defaults: { pace: 0.33 },
  rows: [['pace', 'Ash pace', 0.15, 1, 0.01, 0.33, 'How fast the ash climbs and rolls. The wind keeps its own speed.']],
  sections: [['Ash', ['pace']]],
};
export const ASH = fxValues(ASH_FX, 'volcano');

/**
 * The ash at the vent, t seconds into a feed of size s with a share k still to come: its axis and its jet.
 * It comes in heaves and leans about, so the head rolls.
 * A big blast has a short throat: a long one draws a bare pillar.
 */
export function ashJet(s, k, t, wind) {
  const j = ventJet(s, k), heave = 1 + 0.6 * Math.sin(t * 1.3) * Math.sin(t * 0.47 + 1);
  return {
    axis: [0.07 * Math.sin(t * 0.9) - 0.05 * wind, 1, 0.07 * Math.cos(t * 0.7)],
    jet: { ...j, length: j.length * (1 - 0.55 * s), speed: j.speed * heave, smoke: j.smoke * heave },
  };
}

// The box: 3.4 km wide and deep, 5 km tall, from just under the vent.
// It sits downwind of the vent, so a bent column stays inside.
const NX = 48, NY = 72, NZ = 48, CELL = 70;
const BOX = [VENT[0] - NX * CELL * 0.62, VENT[1] - 60, VENT[2] - NZ * CELL / 2];

// The bolts light the ash. In the deck the umbrella takes over from the column.
// The clouds' shader declares uBoltPos, uBolt, BOLT, uShared and umbrella().
const HOST = /* glsl */`
vec3 exLight(vec3 p) {
  vec3 q = uBoltPos - p;
  return BOLT * uBolt * 2.5 * exp(-dot(q, q) / 4.0e5);
}
float exMask(vec3 p) {
  if (p.y < 3450.0 || uShared > 0.5) return 1.0;
  float u, ash;
  umbrella(p.xz, 4.0, u, ash);
  return 1.0 - u * smoothstep(3450.0, 3900.0, p.y);
}
`;

export function makePlume(renderer) {
  const ex = createExplosion(THREE, renderer, {
    cells: [NX, NY, NZ], tiles: 9, cell: CELL, boxMin: BOX, noise: 96,
    // At the cloud deck the gas stops rising. Over the deck's base the umbrella takes the ash.
    ceiling: { lo: 3650, hi: 4400, rate: 1.6 }, drain: { lo: 3950, hi: 4600, rate: 0.25 },
  });
  // The wind in m/s of real time.
  const wind = new THREE.Vector2(), umb = makeUmbrella(ex, wind);
  /** Hands the Dev values to the module. */
  function look() { ex.set(EXPLOSION); ex.smoke(SMOKE_LOOK); }
  look();
  return {
    ex, look, jet: ex.jet, glow: ex.glow, wind,
    /** What the cloud pass pastes, and the uniforms it reads. */
    glsl: `${ex.head}${HOST}${EXPLOSION_GLSL}`,
    MU: { ...ex.uniforms, tUmb: umb.tUmb },
    step(dt) {
      // The gas runs on the slow clock, so its wind grows to keep its true speed.
      ex.wind.copy(wind).divideScalar(ASH.pace);
      ex.step(dt * ASH.pace);
      umb.step(ex.fluid.dye, dt);
      renderer.setRenderTarget(null);
    },
    clear() { ex.clear(); umb.clear(); },
    stats: ex.fluid.stats,
  };
}
