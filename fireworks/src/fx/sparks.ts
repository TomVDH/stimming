/* ---------- end crowd ---------- */

/* ---------- K6: burst particles ---------- */
// A ring buffer of star slots on one instanced streak quad.
// Each frame moves only uTime; a burst writes its stars once.
import * as THREE from 'three';
import { linFit } from '../../../shared/stim.js';
import { rnd } from '../util.ts';
import { type Vec } from '../types.ts';
import { game } from '../state.ts';
import { aA, aB, aC, aD, starGeo } from '../main.ts';
export const CAP = 48000;
export const G = new THREE.Vector3(0, -9.8, 0);
export const RAMPS = [
  linFit(0.62, 0.24, 25), // strontium red
  linFit(0.75, 0.2, 150), // barium green
  linFit(0.6, 0.15, 255), // copper blue, dim on purpose
  linFit(0.82, 0.16, 80), // sodium gold
  linFit(0.97, 0.02, 90), // magnesium white
  linFit(0.58, 0.2, 310), // strontium and copper purple
  linFit(0.74, 0.18, 55), // calcium orange
  linFit(0.8, 0.13, 195), // aqua
  linFit(0.72, 0.19, 350), // pink
];
export const EMBER = linFit(0.5, 0.17, 35);
// The same closed form on the CPU, for splits and comet sparks.
export function posAt(p0: Vec, v0: Vec, k: number, t: number, out: Vec) {
  const vt = G.y / k, e = (1 - Math.exp(-k * t)) / k;
  return out.set(p0.x + v0.x * e, p0.y + vt * t + (v0.y - vt) * e, p0.z + v0.z * e);
}
export function velAt(v0: Vec, k: number, t: number, out: Vec) {
  const vt = G.y / k, e = Math.exp(-k * t);
  return out.set(v0.x * e, vt + (v0.y - vt) * e, v0.z * e);
}
// The launch speed whose apex lies h above the start, and the climb time.
export function climb(h: number, k: number) {
  const vt = G.y / k;
  const apex = (v0: number) => { const T = Math.log((v0 - vt) / -vt) / k; return [vt * T + (v0 - vt) * (1 - Math.exp(-k * T)) / k, T]; };
  let lo = 1, hi = 800;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (apex(m)[0] < h) lo = m; else hi = m; }
  return { v0: hi, T: apex(hi)[1] };
}

export const slot = (name: string) => {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
  a.setUsage(THREE.DynamicDrawUsage);
  starGeo.setAttribute(name, a);
  return a;
};
// Write one star into the next slot; the oldest slot gives way.
export function writeStar(p0: Vec, t0: number, v0: Vec, k: number, ramp: number, life: number, trail: number, size: number, kind = 0, gain = 1, ramp2 = -1) {
  const i = game.head;
  game.head = (game.head + 1) % CAP;
  if (game.dirtyFrom < 0) game.dirtyFrom = i;
  game.dirtyN = Math.min(CAP, game.dirtyN + 1);
  aA.setXYZW(i, p0.x, p0.y, p0.z, t0);
  aB.setXYZW(i, v0.x, v0.y, v0.z, k);
  aC.setXYZW(i, ramp, life, trail, size);
  aD.setXYZW(i, kind, rnd() * 100, ramp2 + 1, gain);
  starGeo.instanceCount = Math.max(starGeo.instanceCount, i + 1);
  game.lastDeath = Math.max(game.lastDeath, t0 + life);
}
// Upload only the slots a launch wrote; a wrap gives two ranges.
// Ranges add up until the next render, which uploads and clears them.
export function commitStars() {
  if (game.dirtyFrom < 0) return;
  const a = game.dirtyFrom, n = game.dirtyN, run = Math.min(n, CAP - a);
  for (const at of [aA, aB, aC, aD]) {
    at.addUpdateRange(a * 4, run * 4);
    if (n > run) at.addUpdateRange(0, (n - run) * 4);
    at.needsUpdate = true;
  }
  game.dirtyFrom = -1; game.dirtyN = 0;
}
