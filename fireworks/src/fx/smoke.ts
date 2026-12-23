/* ---------- end K6 ---------- */

/* ---------- smoke: lit puffs that drift away on the wind ---------- */
// A ring buffer of billboard puffs; every burst light lights each puff.
import * as THREE from 'three';
import { rnd } from '../util.ts';
import { type Vec } from '../types.ts';
import { game } from '../state.ts';
import { sphereDir } from '../shells/patterns.ts';
import { opts, sA, sB, sC, smokeGeo } from '../main.ts';
import { posAt } from './sparks.ts';
export const SCAP = 640;
export const WIND = new THREE.Vector3(2.2, 0.3, -0.8);

export const sslot = (name: string) => {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(SCAP * 4), 4);
  a.setUsage(THREE.DynamicDrawUsage);
  smokeGeo.setAttribute(name, a);
  return a;
};
export function writePuff(p0: Vec, t0: number, v0: Vec, size: number, grow: number, life: number, dens: number) {
  const i = game.sHead;
  game.sHead = (game.sHead + 1) % SCAP;
  if (game.sFrom < 0) game.sFrom = i;
  game.sN = Math.min(SCAP, game.sN + 1);
  sA.setXYZW(i, p0.x, p0.y, p0.z, t0);
  sB.setXYZW(i, v0.x, v0.y, v0.z, size);
  sC.setXYZW(i, grow, life, rnd(), dens);
  smokeGeo.instanceCount = Math.max(smokeGeo.instanceCount, i + 1);
  game.smokeEnd = Math.max(game.smokeEnd, t0 + life);
}
export function commitSmoke() {
  if (game.sFrom < 0) return;
  const a = game.sFrom, n = game.sN, run = Math.min(n, SCAP - a);
  for (const at of [sA, sB, sC]) {
    at.addUpdateRange(a * 4, run * 4);
    if (n > run) at.addUpdateRange(0, (n - run) * 4);
    at.needsUpdate = true;
  }
  game.sFrom = -1; game.sN = 0;
}
export const thick = () => opts.smoke === 'thick';
// A burst leaves a ragged shell of puffs where its stars burned.
export function smokeBurst(pos: Vec, t0: number, cal: number, s: number) {
  const n = Math.round((7 + 4 * cal) * (thick() ? 1.6 : 1)), R = 45 * cal * s, pp = new THREE.Vector3(), pv = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    sphereDir(i, n, pv);
    pp.copy(pos).addScaledVector(pv, R * (0.2 + rnd() * 0.5));
    writePuff(pp, t0 + 0.2 + rnd() * 0.6, pv.multiplyScalar(R * 0.6), R * (0.35 + rnd() * 0.25), 0.8 + rnd() * 0.7, 16 + rnd() * 6, 0.32 + rnd() * 0.2);
  }
}
// The climb leaves a thin trail of smoke.
export function smokeTrail(base: Vec, up: Vec, k: number, t0: number, T: number) {
  const pp = new THREE.Vector3(), zero = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    const ts = T * (0.08 + 0.11 * i);
    posAt(base, up, k, ts, pp);
    writePuff(pp, t0 + ts, zero, 3 + rnd() * 2, 1.6, 6 + rnd() * 2, 0.3);
  }
}
