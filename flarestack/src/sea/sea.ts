// The sea: a ring mesh under the camera, shaped by a live FFT ocean.
// The ocean follows Buoy Business; the mirror and the glint come from the shared water bundle.
import { Vector3, Vector4 } from 'three';
import type { WebGLRenderer } from 'three';
import { WATER } from '../../../shared/water.js';
import { createFFT } from './fft.ts';
import { createFoamFluid, FLUID_L } from './foamfluid.ts';
import { SKYFN, skyU } from '../scene/sky.ts';
import { TUNE } from '../tune.ts';
import { weather as air } from '../../../shared/weather.js';
import { CASCADES, fillH0, seaAt } from './spectrum.ts';

import { DISP, seaFragmentShader, SPILL, createSeaSurface, ringMesh, ROLLERS } from '../../../shared/ocean-surface.js';
export { DISP, ringMesh, SPILL };

const FS = seaFragmentShader(SKYFN, FLUID_L);

const surface = createSeaSurface(skyU, SKYFN, [CASCADES[0].size, CASCADES[1].size, CASCADES[2].size], FLUID_L);
export const seaU = surface.uniforms as typeof surface.uniforms & Record<string, any>;
export const sea = surface.mesh;

// The Weather slider's start: a fresh breeze.
export const WEATHER0 = 0.35;
let weather = WEATHER0, stale = true, foamLife = 3, lastT = 0;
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
export function stepSea(dt: number) { seaU.uTime.value += dt * SLOW; stepRogue(); }

// The rogue wave (Tom, 2026-12-06): 320 m long; its height peaks as it reaches the near rig.
const ROGUE_K = 2 * Math.PI / 320, ROGUE_C = Math.sqrt(9.81 / ROGUE_K), ROGUE_TAU = 15;
const rogue = { t0: -1e9, a0: 0, next: -1 };
// Sends a rogue wave; its crest reaches the near rig 39 s of sea time from now.
export function sendRogue() {
  rogue.t0 = seaU.uTime.value + 2.6 * ROGUE_TAU;
  // Its crest stands 22 to 30 m high, so it buries the cellar deck at 20 m.
  rogue.a0 = Math.min(30, Math.max(22, 2.2 * seaU.uHero.value));
}
export const rogueLive = () => Math.abs(seaU.uTime.value - rogue.t0) < 3 * ROGUE_TAU;
function stepRogue() {
  const t = seaU.uTime.value, tt = t - rogue.t0, live = rogueLive();
  const a = live ? rogue.a0 * Math.exp(-((tt / ROGUE_TAU) ** 2)) : 0;
  // It breaks only near its peak.
  const b = Math.min(1, Math.max(0, (a / Math.max(rogue.a0, 1) - 0.55) / 0.3));
  seaU.uRogue.value.set(ROGUE_C * tt, a, ROGUE_K, b * b * (3 - 2 * b));
  // Code red sends one soon, then one every one to two minutes of sea time.
  if (codeRed() < 0.5) { rogue.next = -1; return; }
  if (live) return;
  if (rogue.next < 0) rogue.next = t + 15 + 15 * Math.random();
  else if (t > rogue.next) { sendRogue(); rogue.next = rogue.t0 + 3 * ROGUE_TAU + 60 + 60 * Math.random(); }
}
// The rogue's height at a point; sv takes its sideways shift and speed. It matches rogue() in the shader.
const SV = new Vector4();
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

// The shared water noise, as wtH and wtNoised in shared/water.js.
const fr = (v: number) => v - Math.floor(v);
function wtH(x: number, y: number) {
  let qx = fr(x * 0.1031), qy = fr(y * 0.1031), qz = fr(x * 0.1031);
  const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33);
  qx += d; qy += d; qz += d;
  return fr((qx + qy) * qz);
}
function vn(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = wtH(ix, iy), b = wtH(ix + 1, iy), c = wtH(ix, iy + 1), d = wtH(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
const ss = (e0: number, e1: number, x: number) => { const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
// How white the breaking crests stand at a point; r is its distance from the camera.
// It matches spill() in the shader, so spray leaves the white caps.
export function crestCap(x: number, z: number, r: number) {
  const t = seaU.uTime.value, red = seaU.uRed.value;
  let c = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z, ph = k * run - om * t;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    const along = alongK(k, dx * z - dz * x, len), m = mix(0.015, 0.035, red);
    let big = ss(mix(0.45, 0.3, red), mix(0.85, 0.7, red), grp * along) * ss(14 * len, 7 * len, r) * Math.sqrt(rel);
    big *= ss(mix(0.3, 0.25, red), mix(0.6, 0.5, red), vn(x * m + len, z * m + len));
    c += big * ss(mix(0.93, 0.6, red), 1, Math.cos(ph + 0.2 - 0.55 * red));
  }
  return c * seaU.uBreak.value;
}

// How tall a roller stands along its crest; it matches roller() in the shader.
function alongK(k: number, across: number, len: number) {
  const red = seaU.uRed.value;
  return 0.75 - 0.2 * red + (0.25 + 0.2 * red) * Math.sin(k * (0.21 + 0.29 * red) * across + len * 1.7);
}
// The rollers' height at a point, for the camera; it matches roller() in the shader.
export function rollerHeight(x: number, z: number) {
  // The clouds keep their own clock, so their speed can change with no jump.
  skyU.uST.value += Math.max(0, seaU.uTime.value - lastT) * TUNE.cloudSpeed;
  return seaHeight(x, z);
}
// The rollers and the rogue at a point; it touches no clock.
export function seaHeight(x: number, z: number) {
  const t = seaU.uTime.value;
  let h = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    const along = alongK(k, dx * z - dz * x, len);
    h += seaU.uHero.value * rel * grp * along * Math.cos(k * run - om * t);
  }
  return h + rogueAt(x, z);
}

// The near rig's legs on the sea: x and z in metres, and their radius.
let legXZ: [number, number][] = [], legR = 0;
export function seaLegs(xz: [number, number][], r: number) { legXZ = xz; legR = r; }
export const legsOnSea = () => ({ xz: legXZ, r: legR });
// Where the rollers carry the water that stands at a leg, and how fast; it matches roller() in the shader.
// The foam lives where the water rests, so the leg sways in the foam's frame.
function legSway(x: number, z: number, t: number, out: Vector4) {
  let sx = 0, sz = 0, vx = 0, vz = 0, h = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z, ph = k * run - om * t;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    const along = alongK(k, dx * z - dz * x, len);
    const a = seaU.uHero.value * rel * grp * along, side = -1.6 * a * Math.sin(ph), sv = 1.6 * a * om * Math.cos(ph);
    sx += dx * side; sz += dz * side; vx += dx * sv; vz += dz * sv; h += a * Math.cos(ph);
  }
  h += rogueAt(x, z);
  out.set(x - sx - SV.x, z - sz - SV.y, -vx - SV.z, -vz - SV.w);
  return h;
}

let fft: ReturnType<typeof createFFT> | null = null;
let fluid: ReturnType<typeof createFoamFluid> | null = null;
// Runs the wave transform for this frame; call it before the scene draws.
export function runSea(renderer: WebGLRenderer) {
  if (!fft) {
    fft = createFFT(renderer);
    seaU.uC0.value = fft.out(0);
    seaU.uC1.value = fft.out(1);
    seaU.uC2.value = fft.out(2);
    fluid = createFoamFluid(renderer, `uniform float uTime, uRed;\nuniform vec4 uRogue;\n${WATER}\n${SPILL}`,
      { uTime: seaU.uTime, uRed: seaU.uRed, uRogue: seaU.uRogue });
  }
  if (stale) {
    // A new weather value changes each wave's size and keeps its phase.
    const s = seaAt(weather);
    fft.cascades.forEach((c, i) => { fillH0(c.data, i, s.systems); c.h0.needsUpdate = true; });
    seaU.uChopK.value = s.chop;
    // Fog stills the sea through the shared weather(): 1 with no fog.
    const w0 = air(weather), wf = air(weather, { fog: FOG_MAX * FOG.k });
    calm = w0.wind > 0 ? wf.wind / w0.wind : 1;
    // Heavy weather: the rollers grow and the FFT drops to detail.
    const sm = Math.min(1, Math.max(0, (weather - 0.3) / 0.7)), ease = sm * sm * (3 - 2 * sm);
    const red = seaU.uRed.value = codeRed();
    seaU.uHero.value = 4.5 * weather ** 1.4 * TUNE.waves * (1 + 0.4 * red) * (wf.swell / w0.swell);
    seaU.uFft.value = 1 - 0.5 * ease;
    seaU.uHs.value = s.hs * seaU.uFft.value + seaU.uHero.value * 1.2;
    // Rollers start to break in a strong wind; the small whitecaps follow the FFT's share.
    const br = Math.min(1, Math.max(0, (weather - 0.3) / 0.5));
    seaU.uBreak.value = br * br * (3 - 2 * br) * TUNE.foam * calm;
    seaU.uFoam.value = 0.8 * seaU.uFft.value * TUNE.foam;
    foamLife = s.foamLife;
    seaU.uChop.value = (0.03 + 0.08 * weather + 0.06 * red) * (wf.chop / w0.chop);
    // The sky is never clear here: broken cloud in a breeze, a full deck in a storm.
    skyU.uSCover.value = (0.55 + 0.45 * weather) * (1 - TUNE.clear);
    stale = false;
  }
  // The foam fades by sea time, so a sleeping sea keeps its foam.
  const t = seaU.uTime.value;
  // The clouds keep their own clock, so their speed can change with no jump.
  skyU.uST.value += Math.max(0, t - lastT) * TUNE.cloudSpeed;
  const lastT0 = lastT;
  fft.run(t, Math.max(0, t - lastT), seaU.uChopK.value, foamLife);
  lastT = t;
  seaU.uFoamMap.value = fft.foam();
  const dt = Math.max(0, t - lastT0);
  // The legs: a wave that climbs past half its height breaks white round the leg.
  const f = fluid!;
  f.setLegR(legR);
  legXZ.forEach(([x, z], i) => {
    const h = legSway(x, z, t, f.legs[i]) / Math.max(0.4, seaU.uHero.value);
    f.climb.setComponent(i, Math.min(1, Math.max(0, (h - 0.35) / 0.5)));
  });
  // Wind and waves drift the surface slowly down the wind.
  f.drift.set(0.939, 0.343).multiplyScalar((0.15 + 0.5 * weather + 0.8 * codeRed()) * calm);
  f.step(dt, seaU.uBreak.value);
  seaU.uFluid.value = fluid!.texture();
}
