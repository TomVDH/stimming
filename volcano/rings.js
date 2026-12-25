// The rings of a blast, on one clock: the front runs from the vent at the speed of sound, and the boom rides on it.
// The clear shell and the dust ring are the shared Explosion's. The mist and the gap in the deck shape clouds.js.
import * as THREE from 'three';
import { C_SOUND, SUMMIT as VENT } from './erupt.js';
import { GRID } from './land.js';
import { CONE } from './terrain.js';
import { fxValues } from '../shared/fxrows.js';

export const RINGS_FX = {
  id: 'rings', group: 'Rings', defaults: { shell: 1, dust: 1, mist: 1, gap: 1 },
  rows: [
    ['shell', 'Shock wave', 0, 2, 0.05, 1, 'The clear shell of pressed air that bends the view.'],
    ['dust', 'Dust ring', 0, 2, 0.05, 1, 'Dust that the shock lifts from the slopes.'],
    ['mist', 'Mist ring', 0, 1.5, 0.05, 1, 'White mist behind the shock, near the summit cloud.'],
    ['gap', 'Rings in the clouds', 0, 2, 0.05, 1, 'How far the shock opens the clouds overhead.'],
  ],
  sections: [['Rings', ['shell', 'dust', 'mist', 'gap']]],
};
export const RINGS = fxValues(RINGS_FX, 'volcano');

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How strong the rings are: a small burst has none, and overpressure makes the strongest. */
export const ringSize = (s, over = 0) => smooth(0.35, 1, s) * (0.65 + 0.6 * over);

/** The rings t seconds after a blast of size s: the front in metres, then how strong each part is, 0 to 1.25. */
export function ringsAt(t, s, over = 0) {
  const k = ringSize(s, over), radius = t * C_SOUND;
  return {
    radius,
    shell: k * smooth(0, 0.3, t) * Math.exp(-t / 14),
    // Dust needs steep, loose ground: it dies at the foot.
    dust: k * smooth(0.3, 1.2, t) * smooth(14, 8, t),
    mist: k * smooth(2, 3.2, t) * smooth(6.5, 4.6, t),
  };
}

/** What the clouds read. The host has p in metres and hk, its height in km. */
export const RINGS_GLSL = /* glsl */`
// The newest blasts: their age in seconds and how strong.
uniform vec2 uFronts[3];
// The mist: the front's radius in km, and how strong.
uniform vec2 uMist;
// What the shock adds to the deck's depth in km: a gap first, then rings that die away.
float deckRings(vec3 p) {
  float far = length(p - vec3(0.0, ${VENT[1].toFixed(1)}, 0.0)), add = 0.0;
  for (int i = 0; i < 3; i++) {
    if (uFronts[i].y <= 0.0) break;
    float a = uFronts[i].x - far / ${C_SOUND.toFixed(1)};
    if (a > 0.0) add -= uFronts[i].y * 0.4 * cos(a * 1.7) * exp(-a / 9.0 - far / 16000.0) * smoothstep(0.0, 0.5, a);
  }
  return add;
}
// The mist's depth inside, in km: a hoop behind the front, in the damp air round the summit.
float mistRing(vec3 p, float hk) {
  float back = uMist.x - length(p - vec3(0.0, ${VENT[1].toFixed(1)}, 0.0)) / 1000.0;
  float d = min(0.15 - abs(back - 0.2), 0.3 - abs(hk - 1.55) * 0.8) - (1.0 - uMist.y) * 0.3;
  if (d < -0.12) return d;
  // Damp air lies in patches, so the hoop is broken.
  return d - smoothstep(0.62, 0.3, texture(uVol, vec3(p.xz / 2600.0, 0.37)).r) * 0.16;
}
`;

/** The ground's height for the dust ring. */
export const GROUND_GLSL = /* glsl */`
uniform sampler2D uGround;
float exGround(vec2 xz) { return texture(uGround, (xz - vec2(${(GRID.x0 - GRID.dx / 2).toFixed(1)}, ${(GRID.z0 - GRID.dx / 2).toFixed(1)})) / vec2(${(GRID.w * GRID.dx).toFixed(1)}, ${(GRID.h * GRID.dx).toFixed(1)})).r; }
`;
export function groundTexture(heights = CONE) {
  const h = new Uint16Array(heights.length);
  for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(heights[i] / 4);
  const t = new THREE.DataTexture(h, GRID.w, GRID.h, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** The rings' uniforms, and show(), which sets them from the sim. shock is the shared Explosion's. */
export function makeRings(shock) {
  const U = {
    ...shock, uGround: { value: groundTexture() }, uMist: { value: new THREE.Vector2() },
    uFronts: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
  };
  return {
    U,
    /** still: reduced motion, no rings. */
    show(rings, still) {
      const live = still ? [] : rings.filter(r => ringSize(r.s) > 0).slice(-3), last = live[live.length - 1];
      const now = ringsAt(last ? last.age : 0, last ? last.s : 0, last ? last.over : 0);
      shock.uExFront.value.set(...VENT, now.radius);
      // The mountain hides the shell below its slopes.
      shock.uExFrontY.value = VENT[1] - 0.6 * now.radius;
      shock.uExFrontK.value.set(now.shell * RINGS.shell, now.dust * RINGS.dust);
      U.uMist.value.set(now.radius / 1000, Math.min(1, now.mist * RINGS.mist));
      U.uFronts.value.forEach((v, i) => { const r = live[i]; v.set(r ? r.age : 0, r ? ringSize(r.s, r.over) * RINGS.gap : 0); });
    },
  };
}
