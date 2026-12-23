/* ---------- end look knobs ---------- */

/* ---------- burst lights ---------- */
// Eight burst lights; every lit shader reads this array.
import { linFit } from '../../../shared/stim.js';
import { reduced } from '../../../shared/stim.js';
import { brownTick, crowdTick } from '../world/festival.ts';
import { rnd } from '../util.ts';
import { type LiveLight, type StoredLight, type Vec } from '../types.ts';
import { game } from '../state.ts';
import { BOLT_COL, boltI } from '../sky/weather.ts';
import { cloudT } from '../sky/sky.ts';
import { WHITE } from '../shells/patterns.ts';
import { seedPulse } from '../shells/feel.ts';
import { CU, FX, U } from '../main.ts';
import { RAMPS } from './sparks.ts';
export const LN = 8;
// Snowfall follows the cloud: none under a clear sky.
export const snowAmt = { value: 0 };
export const LIGHTS_GLSL = /* glsl */`
uniform vec4 uL[${LN}];
uniform vec3 uLC[${LN}];
uniform int uLN;
// Light that a point gets from every live burst; r sets the reach.
vec3 burstLit(vec3 P, float r) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < ${LN}; i++) {
    if (i >= uLN) break;
    vec3 d = uL[i].xyz - P;
    s += uLC[i] * uL[i].w / (1.0 + dot(d, d) / (r * r));
  }
  return s;
}
// Glow that a view ray collects in the haze round each burst.
vec3 burstGlow(vec3 dir) {
  vec3 s = vec3(0.0);
  float up = max(dir.y, 0.0);
  for (int i = 0; i < ${LN}; i++) {
    if (i >= uLN) break;
    vec3 v = uL[i].xyz - cameraPosition;
    float dist = length(v);
    float c = dot(dir, v / dist) - 1.0;
    // A tight core, a mid halo, and a wide lift of the low haze.
    float g = 0.22 * exp(c * 2500.0) + 0.1 * exp(c * 60.0) + 0.05 * exp(c * 5.0) * exp(-up * 7.0);
    s += uLC[i] * uL[i].w * g * (900.0 / dist);
  }
  return s;
}`;
// Flash in 30 ms, fall with tau 0.35 s, then a glow tail with tau 1.5 s.
export const flash = (age: number, rise = 0.03) => (age < 0 ? 0 : Math.min(1, age / rise) * (0.78 * Math.exp(-age / 0.35) + 0.22 * Math.exp(-age / 1.5)));
/* ---------- burst lights over time ---------- */
export const lights: StoredLight[] = [], live: LiveLight[] = [];
export const SEED = linFit(0.95, 0.04, 80);
export const lightK = (cal: number) => 2.1 * cal;
// White carries most luminance, so it lights the haze at half gain.
export function addLight(pos: Vec, ramp: number, t0: number, k: number, flick = false) { lights.push({ pos: pos.clone(), col: RAMPS[ramp], t0, k: ramp === WHITE ? k * 0.5 : k, flick, seed: Math.random() * 100 }); }
export const HOT = [1.0, 0.92, 0.8], hash1 = (x: number) => { const v = Math.sin(x * 12.9898) * 43758.5453; return v - Math.floor(v); };

// The eight brightest lights win the uniform slots.
export function updateLights() {
  live.length = 0;
  const rise = reduced() ? 0.15 : 0.03;
  for (let i = lights.length - 1; i >= 0; i--) {
    const L = lights[i], age = game.simT - L.t0;
    let I = flash(age, rise) * L.k;
    if (age > 1 && I < 0.003) { lights.splice(i, 1); continue; }
    // Strobe and crackle light flickers at 14 Hz for 3 s; reduced motion holds it.
    if (L.flick && age < 3 && !reduced()) I *= 0.5 + 0.5 * hash1(L.seed + Math.floor(age * 14));
    // The flash is white-hot, then takes the burst's colour over 0.15 s.
    const h = Math.min(1, Math.max(0, age / 0.15)), col = [0, 1, 2].map(c => HOT[c] + (L.col[c] - HOT[c]) * h);
    if (I > 0.002) {
      const eye = L.pos.y > U.uCloud.value.x ? cloudT(L.pos, true) : 1;
      // Streak and ghosts each fade on their own envelope; the streak keeps a tail.
      const on = age < 0 ? 0 : Math.min(1, age / rise) * Math.min(1.5, L.k * 0.5) * eye;
      const st = on * ((1 - FX.streakTail) * Math.exp(-age / FX.streakFade) + FX.streakTail * Math.exp(-age / FX.streakTailFade));
      const gh = on * Math.exp(-age / FX.ghostFade);
      live.push({ pos: L.pos, col, I, eye, st, gh });
    }
  }
  if (game.press?.seed) {
    const over = (performance.now() - game.press.at) / 1000 - 4;
    live.push({ pos: game.press.seed, col: SEED, I: seedPulse() * (0.02 + 0.1 * game.press.charge) * (over > 0 ? 0.6 + 0.9 * rnd() * Math.min(1, over / 2) + Math.min(1, over / 2) : 1), eye: 1, st: 0, gh: 0 });
  }
  // Heat lightning: a far cloud flickers; wide lights get no orb.
  const bI = boltI();
  if (bI > 0.01 && game.bolt) live.push({ pos: game.bolt.pos, col: BOLT_COL, I: bI, eye: 1, st: 0, gh: 0, wide: true });
  live.sort((a, b) => b.I - a.I);
  const n = Math.min(LN, live.length);
  for (let i = 0; i < n; i++) {
    const L = live[i];
    // The deck shields the ground from bursts above it; the cloud sees them whole.
    U.uL.value[i].set(L.pos.x, L.pos.y, L.pos.z, L.I * cloudT(L.pos, false));
    CU.uLR.value[i] = L.I;
    U.uLC.value[i].set(L.col[0], L.col[1], L.col[2]);
  }
  U.uLN.value = n;
  crowdTick();
  brownTick();
}
