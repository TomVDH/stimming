// Volcano plume: the ash column, on the shared Explosion (shared/explosion.ts), and the umbrella it feeds.
import * as THREE from 'three';
import { SUMMIT as VENT } from './erupt.js';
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
  id: 'ash', group: 'Ash', defaults: { pace: 0.33, bend: 1 },
  rows: [
    ['pace', 'Ash pace', 0.15, 1, 0.01, 0.33, 'How fast the ash climbs and rolls. The wind keeps its own speed.'],
    ['bend', 'Wind on the ash', 0, 1.3, 0.05, 1, 'How far strong wind lowers the ash and carries it off.'],
  ],
  sections: [['Ash', ['pace', 'bend']]],
};
export const ASH = fxValues(ASH_FX, 'volcano');
/** How hard the wind works on the ash, for a wind of 0 to 1. */
const grip = wind => ASH.bend * wind;
// The gas grid halves the wind near the vent; the summit stands in the full wind.
const SUMMIT = 1.8;

/**
 * The ash at the vent, t seconds into a feed of size s with a share k still to come: its axis and its jet.
 * It comes in heaves and leans about, so the head rolls.
 * A big blast has a short throat: a long one draws a bare pillar.
 * Overpressure throws up a bigger head for the first minute.
 * Wind breaks the jet, so the ash leaves it lower, wider, thicker and cooler.
 */
export function ashJet(s, k, t, wind, over = 0) {
  const g = grip(wind), j = ventJet(s, k), heave = 1 + 0.6 * Math.sin(t * 1.3) * Math.sin(t * 0.47 + 1);
  const b = over * Math.min(1, Math.max(0, (60 - t) / 40));
  return {
    axis: [0.07 * Math.sin(t * 0.9) - 0.05 * wind - 0.3 * g, 1, 0.07 * Math.cos(t * 0.7)],
    jet: { ...j, radius: j.radius * (1 + 0.15 * g) * (1 + 0.45 * b), length: j.length * (1 - 0.55 * s) * (1 - 0.5 * g), speed: j.speed * heave * (1 - 0.33 * g) * (1 + 0.15 * b), heat: j.heat * (1 - 0.35 * g) * (1 + 0.4 * b), smoke: j.smoke * heave * (1 + 1.5 * g) * (1 + 0.5 * b) },
  };
}

// The box: 3.4 km wide and deep, 5 km tall, from just under the vent.
// It sits downwind of the vent, so a bent column stays inside.
const NX = 48, NY = 72, NZ = 48, CELL = 70;
export const VENT_BOX = [VENT[0] - NX * CELL * 0.62, VENT[1] - 60, VENT[2] - NZ * CELL / 2];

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

/** other changes the gas box (gas), its values and its pace; free takes the umbrella away, for the giant column. */
export function makePlume(renderer, other = null) {
  const ex = createExplosion(THREE, renderer, {
    cells: [NX, NY, NZ], tiles: 9, cell: CELL, boxMin: VENT_BOX, noise: 96,
    // At the cloud deck the gas stops rising. Over the deck's base the umbrella takes the ash.
    ceiling: { lo: 3650, hi: 4400, rate: 1.6 }, drain: { lo: 3950, hi: 4600, rate: 0.25 }, ...other?.gas,
  });
  // The wind in m/s of real time.
  const wind = new THREE.Vector2(), umb = makeUmbrella(ex, wind);
  let blows = 0, held = -1, choked = 0;
  /** Hands the Dev values to the module. Wind mixes in cold air, so the ash cools sooner; it falls out later. */
  function look() {
    held = grip(blows);
    // A giant column makes its own weather, so the wind takes less hold.
    const v = { ...EXPLOSION, ...other?.values }, g = other?.free ? 0.3 * held : held;
    ex.set({ ...v, cooling: v.cooling * (1 + 2 * g), fallout: v.fallout * Math.max(0, 1 - 0.7 * g) + 1.6 * choked });
    ex.smoke(SMOKE_LOOK);
  }
  look();
  return {
    ex, look, jet: ex.jet, glow: ex.glow,
    /** The wind on the column in m/s, and its strength from 0 to 1. */
    blow(x, z, strength) { wind.set(x, z); blows = strength; if (Math.abs(grip(blows) - held) > 0.004) look(); },
    /** The vent is blocked, 0 to 1: the old column falls out and thins away. */
    choke(k) { if (Math.abs(k - choked) > 0.02 || (k === 0 && choked > 0)) { choked = k; look(); } },
    /** What the cloud pass pastes, and the uniforms it reads. */
    glsl: `${ex.head}${other?.free ? HOST.replace('p.y < 3450.0 || uShared > 0.5', 'true').replace('4.0e5', '3.0e6') : HOST}${EXPLOSION_GLSL}`,
    MU: { ...ex.uniforms, tUmb: umb.tUmb },
    step(dt) {
      // The gas runs on the slow clock, so its wind grows to keep its true speed.
      const pace = other?.pace ?? ASH.pace;
      ex.wind.copy(wind).multiplyScalar(SUMMIT / pace);
      ex.step(dt * pace);
      if (!other?.free) umb.step(ex.fluid.dye, dt);
      renderer.setRenderTarget(null);
    },
    clear() { ex.clear(); umb.clear(); },
    stats: ex.fluid.stats,
  };
}
