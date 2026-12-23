/* ---------- the boil ---------- */
import { reduced } from '../../../shared/stim.js';
import { OIL_Y, WELL_Z } from '../world/measures.ts';
import { syncActions } from '../ui/bar.ts';
import { type Well } from '../types.ts';
import { game } from '../state.ts';
import { spit, stepSpatter } from './spatter.ts';
import { FRIES_COL, FRY, IN, LIFT, SIMMER, UP } from './fryer.ts';
import { wells } from '../main.ts';
export const smooth01 = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
// Out of the oil: a fry that ran most of its time counts.
export function lift(w: Well) {
  if (!w.inOil) return;
  w.inOil = false;
  if (w.t > FRY[w.stage].cook * 0.6) w.fry = w.stage + 1;
  w.shake = Math.max(w.shake, 0.6);
  syncActions();
}

export function stepFryer(dt: number, now?: number) {
  for (const w of wells) {
    if (w.inOil) {
      w.t += dt;
      const F = FRY[w.stage];
      // Water at the fry surface flashes to steam, then dries off.
      const surge = 1 - Math.exp(-w.t / 0.12);
      const target = SIMMER + F.r0 * surge * Math.exp(-w.t / F.tau) + w.dip;
      w.boil += (target - w.boil) * (1 - Math.exp(-dt / 0.05));
      // The fries colour while they cook.
      const k = smooth01(w.t / F.cook);
      w.friesMat.uniforms.uAlb.value.set(...FRIES_COL[w.stage].map((c, j) => c + (FRIES_COL[w.stage + 1][j] - c) * k));
      if (w.t > F.cook) lift(w);
    } else {
      w.boil += (SIMMER - w.boil) * (1 - Math.exp(-dt / 0.3));
    }
    w.dip *= Math.exp(-dt / 0.5);
    // Foam lags the boil a little.
    w.foam += (w.boil - w.foam) * (1 - Math.exp(-dt / 0.25));
    // Bubbles spit oil; more as the boil grows.
    game.spatAcc += dt * (reduced() ? 30 : 90) * Math.max(0, w.boil - 0.15) ** 2;
    while (game.spatAcc >= 1) { game.spatAcc -= 1; spit(w, 1); }
    // The basket rides a stiff spring between the hook and the oil.
    const ty = w.inOil ? (w.shake > 0.05 ? IN + LIFT : IN) : UP;
    w.vy += (160 * (ty - w.y) - 16 * w.vy) * dt;
    w.y += w.vy * dt;
    w.shake = Math.max(0, w.shake - dt / 0.9);
  }
  stepSpatter(dt);
}
export function poseFryer(time: number) {
  for (const w of wells) {
    const h = 0.015 + 0.5 * w.foam;
    // The crown roils: its height jitters with the boil.
    const roil = 1 + 0.18 * w.foam * Math.sin(time * 13 + w.x * 5) * Math.sin(time * 7.3 + w.x);
    w.crown.scale.y = h * roil;
    w.crown.visible = w.foam > 0.05;
    w.crown.material.uniforms.uFoam.value = Math.min(1, w.foam);
    const a = (reduced() ? 0.4 : 1) * w.shake;
    const s = Math.sin(time * 50 + w.x);
    w.g.position.set(w.x + s * 0.03 * a, OIL_Y + w.y + Math.abs(s) * 0.025 * a, WELL_Z);
    // A hanging basket tips forward on its hook.
    w.g.rotation.x = smooth01((w.y - IN) / (UP - IN)) * 0.35;
    w.g.rotation.z = s * 0.08 * a;
    w.fries.visible = w.fry >= 0;
  }
  // The foam's glare flares the window.
  const glare = wells.reduce((m, w) => m + Math.max(0, w.foam - SIMMER), 0);
  return Math.min(1, glare * 0.55);
}
export function fryerBusy() {
  return game.dropsLive > 0 || wells.some(w => w.inOil || w.boil > SIMMER + 0.01 || w.foam > 0.06 || w.shake > 0 || Math.abs(w.vy) > 1e-3 || Math.abs(w.y - (w.inOil ? IN : UP)) > 1e-3);
}
