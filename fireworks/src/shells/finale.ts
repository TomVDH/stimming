import * as THREE from 'three';
import { beachDist, fromBeach } from '../world/barges.ts';
import { game } from '../state.ts';
import { pick } from './patterns.ts';
import { burstPoint } from './fire.ts';
import { fire } from './bill.ts';
import { finaleLevel } from '../main.ts';
import { wake } from '../loop.ts';
import { commitStars } from '../fx/sparks.ts';
import { commitSmoke } from '../fx/smoke.ts';
export const finaleAt = (x: number, y: number) => new THREE.Vector2(x, game.horizonNdc + y * (0.92 - game.horizonNdc));
export function startFinale() {
  if (game.show || game.finale) return;
  game.finale = { t0: performance.now(), acc: 0 };
  wake();
}
export function finaleTick(dt: number) {
  if (!game.finale) return;
  const L = finaleLevel();
  game.finale.acc += (1.2 + 11 * Math.pow(L, 1.5)) * dt;
  let n = 0;
  while (game.finale.acc >= 1) {
    game.finale.acc -= 1;
    const pool = ['peony', 'chrysanthemum', 'ring', 'pistil'];
    if (L >= 0.35) pool.push('crossette', 'palm', 'willow', 'crackle');
    if (L >= 0.7) pool.push('strobe', 'crackle', 'kamuro');
    const type = pick(pool), cal = 0.85 + 0.85 * L + Math.random() * 0.2;
    const ndc = finaleAt((Math.random() - 0.5) * 1.8, 0.3 + 0.5 * Math.random());
    const style = type === 'strobe' ? 'dark' : pick(['gold', 'glitter', 'colour', 'spin', 'crackle']);
    if (fromBeach(type, cal)) fire(burstPoint(ndc, cal, undefined, beachDist()), game.simT, type, cal, style, 'beach');
    else fire(burstPoint(ndc, cal), game.simT, type, cal, style, 'barge');
    n++;
  }
  if (n) { commitStars(); commitSmoke(); }
}
// The gold crown: a fan of willows and kamuros from level L, launched at t0.
export function crown(L: number, t0: number) {
  const n = Math.round(3 + 6 * L), cal = 1.5 + 0.6 * L;
  for (let i = 0; i < n; i++) {
    const ndc = finaleAt(-0.8 + (1.6 * i) / (n - 1), 0.62 + (0.18 * i) / (n - 1));
    fire(burstPoint(ndc, cal), t0 + i * 0.06, i % 2 ? 'willow' : 'kamuro', cal, 'gold', 'barge');
  }
  if (L >= 0.95) fire(burstPoint(finaleAt(0, 0.78), 2.2), t0 + 0.35, 'supernova', 2.2, 'gold', 'barge');
}
export function endFinale() {
  if (!game.finale) return;
  const L = finaleLevel();
  game.finale = null;
  if (L >= 0.15) { crown(L, game.simT); commitStars(); commitSmoke(); }
  wake();
}
