/* ---------- end city dimming ---------- */

/* ---------- slow TV ---------- */
// Left alone, the barges keep a calm, sparse show going.
// shared/slowtv times it: calm starts the show, the run-out ends it.
// No salutes or strobes: unasked flashes stay out of slow TV.
import { reduced } from '../../../shared/stim.js';
import * as THREE from 'three';
import { FIRE, fires } from '../world/festival.ts';
import { game } from '../state.ts';
import { pick } from './patterns.ts';
import { burstPoint } from './fire.ts';
import { fire } from './bill.ts';
import { FX, tv } from '../main.ts';
import { wake } from '../loop.ts';
import { commitStars } from '../fx/sparks.ts';
import { commitSmoke } from '../fx/smoke.ts';
import { live } from '../fx/lights.ts';
export const SLOW_SHELLS = ['peony', 'peony', 'chrysanthemum', 'chrysanthemum', 'willow', 'palm', 'kamuro', 'ring', 'pistil', 'saturn'];

export const engage = () => { game.engaged = true; wake(); };
export const slowOn = () => game.engaged && !reduced() && !game.show && !game.finale && !game.press && tv.state === 'calm';
export function slowTick(now: number) {
  if (!slowOn()) { game.slowNext = 0; return; }
  if (!game.slowNext) game.slowNext = now + 1500;
  if (now < game.slowNext) return;
  // Most beats are one shell; some a pair; now and then a short volley.
  const r = Math.random(), n = r < 0.05 ? 3 + Math.floor(Math.random() * 3) : r < 0.22 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const ndc = new THREE.Vector2((Math.random() - 0.5) * 1.5, game.horizonNdc + (0.35 + Math.random() * 0.4) * (0.92 - game.horizonNdc));
    const cal = 1.2 + Math.random() * 0.6, type = pick(SLOW_SHELLS);
    fire(burstPoint(ndc, cal), game.simT + i * (0.25 + Math.random() * 0.5), type, cal, pick(['gold', 'colour', 'spin']));
  }
  commitStars(); commitSmoke();
  game.slowNext = now + 4000 + Math.random() * 6000;
}
/* ---------- end slow TV ---------- */
export function orbList() {
  const list = live.filter(L => !L.wide).slice(0, 3).map(L => ({ pos: L.pos, size: 1.4, color: L.col, k: L.I * 0.12 * L.eye * FX.orbs }));
  for (const f of fires.slice(0, 6)) list.push({ pos: f, size: 0.1, color: FIRE, k: 0.006 });
  return list;
}
