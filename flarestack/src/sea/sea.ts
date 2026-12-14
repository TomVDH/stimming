// The sea: a ring mesh under the camera, shaped by a live FFT ocean.
// The ocean follows Buoy Business; the mirror and the glint come from the shared water bundle.
import { Vector4 } from 'three';
import type { PerspectiveCamera, WebGLRenderer } from 'three';
import { createWaterscape } from '../../../shared/waterscape.js';
import { renderer as gl } from '../setup.ts';
import { SKYFN, skyU } from '../scene/sky.ts';
import { TUNE } from '../tune.ts';
import { weather as air } from '../../../shared/weather.js';

import { DISP, SPILL, ringMesh, crestCap as capAt, rollerHeightAt } from '../../../shared/ocean-surface.js';
export { DISP, ringMesh, SPILL };

// The bundle owns the FFT, the surface and the foam fluid; this file keeps the weather, the rogue and the legs.
const bundle = createWaterscape(gl, { sky: { uniforms: skyU, fn: SKYFN }, rogue: (x, z, sv) => rogueAt(x, z, sv), legs: { xz: [], r: 3.6 }, fine: true, tintSpray: false });
// Foam model Fluid: the fluid round the rig, the foam field beyond it.
// Spray: the crests and the gale throw it, and the legs take slams.
bundle.layers({ fluid: true, legs: true, sim: true, spray: true });
// The surface stays the same after this call, so the host may keep its uniforms.
export const seaU = bundle.uniforms() as ReturnType<typeof bundle.uniforms> & Record<string, any>;
export const sea = bundle.group;
// The spray's key, sky and fog; world.ts sets them each frame.
export const seaSprayU = bundle.sprayUniforms!;

// The Weather slider's start: a fresh breeze.
export const WEATHER0 = 0.35;
let weather = WEATHER0, stale = true, pending = 0;
export function setWeather(k: number) { weather = k; stale = true; }
export const seaWeather = () => weather;
// Fog, 0 to 1 on the Settings slider; the top gives about 1 km of sight.
export const FOG_MAX = 0.4;
// k: the slider; d, h, vis and sunK: the shared weather() fog values.
export const FOG = { k: 0, d: 0, h: 200, vis: 1e5, sunK: 1 };
// Fog comes in still air: calm is the share of the wind that stays.
let calm = 1;
export function setFog(k: number) {
  const w = air(weather, { fog: FOG_MAX * k });
  Object.assign(FOG, { k, d: w.fogD, h: w.fogH, vis: w.vis, sunK: w.sunK });
  stale = true;
}
// Code red, 0 to 1: the top quarter of the Weather slider turns the sea brutal (Tom, 2026-12-06).
export const codeRed = () => { const k = Math.min(1, Math.max(0, (weather - 0.75) / 0.25)); return k * k * (3 - 2 * k); };
// The wind in m/s: a breeze to a gale, then a hurricane in code red.
export const windSpeed = () => (4 + 16 * weather + 18 * codeRed()) * calm;
// A Dev row changed: the next frame works the sea state out again.
export function retune() { stale = true; }
// Heavy water moves slower than real waves of the same size.
const SLOW = 0.6;
// The sea time the bundle takes in the next runSea.
export function stepSea(dt: number) { pending += dt * SLOW; stepRogue(); }

// The rogue wave (Tom, 2026-12-06): 320 m long; its height peaks as it reaches the near rig.
const ROGUE_K = 2 * Math.PI / 320, ROGUE_C = Math.sqrt(9.81 / ROGUE_K), ROGUE_TAU = 15;
const rogue = { t0: -1e9, a0: 0, next: -1 };
// Sends a rogue wave; its crest reaches the near rig 39 s of sea time from now.
export function sendRogue() {
  rogue.t0 = bundle.common.uTime.value + 2.6 * ROGUE_TAU;
  // Its crest stands 22 to 30 m high, so it buries the cellar deck at 20 m.
  rogue.a0 = Math.min(30, Math.max(22, 2.2 * seaU.uHero.value));
}
export const rogueLive = () => Math.abs(bundle.common.uTime.value - rogue.t0) < 3 * ROGUE_TAU;
function stepRogue() {
  const t = bundle.common.uTime.value, tt = t - rogue.t0, live = rogueLive();
  const a = live ? rogue.a0 * Math.exp(-((tt / ROGUE_TAU) ** 2)) : 0;
  // It breaks only near its peak.
  const b = Math.min(1, Math.max(0, (a / Math.max(rogue.a0, 1) - 0.55) / 0.3));
  bundle.common.uRogue.value.set(ROGUE_C * tt, a, ROGUE_K, b * b * (3 - 2 * b));
  // Code red sends one soon, then one every one to two minutes of sea time.
  if (codeRed() < 0.5) { rogue.next = -1; return; }
  if (live) return;
  if (rogue.next < 0) rogue.next = t + 15 + 15 * Math.random();
  else if (t > rogue.next) { sendRogue(); rogue.next = rogue.t0 + 3 * ROGUE_TAU + 60 + 60 * Math.random(); }
}
// The rogue's height at a point; sv takes its sideways shift and speed. It matches rogue() in the shader.
const SV = new Vector4();
// The sea's state for the shared roller maths.
const field = () => ({ t: bundle.common.uTime.value, red: seaU.uRed.value, hero: seaU.uHero.value, brk: seaU.uBreak.value });
function rogueAt(x: number, z: number, sv = SV) {
  const r = seaU.uRogue.value;
  sv.set(0, 0, 0, 0);
  if (r.y <= 0) return 0;
  const ph = r.z * (0.939 * x + 0.343 * z - r.x), across = -0.343 * x + 0.939 * z;
  const a = r.y * Math.exp(-((ph / 3.46) ** 2) - (across / 350) ** 2);
  const s = -1.3 * a * Math.sin(ph), v = 1.3 * a * ROGUE_K * ROGUE_C * Math.cos(ph);
  sv.set(0.939 * s, 0.343 * s, 0.939 * v, 0.343 * v);
  return a * Math.cos(ph);
}

// How hard the rogue's breaking face strikes a point now, 0 to 1.
// The face runs just ahead of the crest, so each leg takes its hit in turn.
export function rogueStrike(x: number, z: number) {
  const r = seaU.uRogue.value;
  if (r.y <= 0 || r.w <= 0) return 0;
  const ph = r.z * (0.939 * x + 0.343 * z - r.x), across = -0.343 * x + 0.939 * z;
  const a = r.y * Math.exp(-((ph / 3.46) ** 2) - (across / 350) ** 2);
  return Math.max(0, 1 - Math.abs(ph - 0.3) / 0.55) * r.w * Math.min(1, a / 15);
}

// How white the breaking crests stand at a point; r is its distance from the camera.
// It matches spill() in the shader, so spray leaves the white caps.
export function crestCap(x: number, z: number, r: number) { return capAt(x, z, r, field()); }

// The rollers' height at a point, for the camera; it matches roller() in the shader.
export function rollerHeight(x: number, z: number) {
  // The clouds keep their own clock, so their speed can change with no jump.
  skyU.uST.value += Math.max(0, bundle.time - lastT) * TUNE.cloudSpeed;
  return seaHeight(x, z);
}
// The rollers and the rogue at a point; it touches no clock.
export function seaHeight(x: number, z: number) { return rollerHeightAt(x, z, field()) + rogueAt(x, z); }

// The near rig's legs on the sea: x and z in metres, and their radius.
let legXZ: [number, number][] = [], legR = 0;
export function seaLegs(xz: [number, number][], r: number) { legXZ = xz; legR = r; bundle.setLegs(xz, r); }
export const legsOnSea = () => ({ xz: legXZ, r: legR });

// The sea time of the last frame, for the clouds' clock.
let lastT = 0;
// Runs the sea for this frame; call it before the scene draws.
export function runSea(_renderer: WebGLRenderer, camera: PerspectiveCamera) {
  if (stale) {
    // Fog stills the sea through the shared weather(): 1 with no fog.
    const w0 = air(weather), wf = air(weather, { fog: FOG_MAX * FOG.k });
    calm = w0.wind > 0 ? wf.wind / w0.wind : 1;
    bundle.set({ weather, waves: TUNE.waves, foam: TUNE.foam, clear: TUNE.clear, calm, swellRatio: wf.swell / w0.swell, chopRatio: wf.chop / w0.chop });
    stale = false;
  }
  bundle.step(pending, camera);
  pending = 0;
  // The clouds keep their own clock, so their speed can change with no jump.
  const t = bundle.time;
  skyU.uST.value += Math.max(0, t - lastT) * TUNE.cloudSpeed;
  lastT = t;
}
