/* ---------- steam ---------- */
// Soft puffs. Each rises by buoyancy, cools, grows, and drifts with the wind.
import { OIL_Y, S, WELL_Z } from '../world/measures.ts';
import { type Vec3 } from '../values.ts';
import { type Well } from '../types.ts';
import { game } from '../state.ts';
import { SIMMER } from '../shack/fryer.ts';
import { rnd } from '../palette.ts';
import { aFade, aPos, HEADER, puff, ROOF, wells, wind } from '../main.ts';
export const PUFFS = 400;
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Wind grows with height above the square, as in a log profile.
export const windAt = (y: number) => wind * game.gust * 1.6 * Math.log(1 + Math.max(0, y) / 0.3) / Math.log(1 + 10 / 0.3);
// kind 0: the vent plume; kind 1: fryer steam, denser and hotter.
export function emit(src: Vec3, n: number, { speed = 0.3, spread = 0.06, size = 0.12, life = 6, kind = 0, out = 0 } = {}) {
  for (let k = 0; k < n; k++) {
    if (game.livePuffs >= game.puffCap) return;
    const q = puff.find(o => o.age >= o.life);
    if (!q) return;
    game.livePuffs++;
    q.p.set(src[0] + (rnd() - 0.5) * spread, src[1], src[2] + (rnd() - 0.5) * spread * 0.5);
    q.v.set((rnd() - 0.5) * 0.12, speed * (0.7 + rnd() * 0.6), out * (0.6 + rnd() * 0.8));
    q.T = 1; q.age = 0; q.life = life * (0.7 + rnd() * 0.6); q.size = size * (0.8 + rnd() * 0.4); q.seed = rnd(); q.kind = kind;
  }
}
// Steam from one well; out flings it toward the window.
export const emitWell = (w: Well, n: number, o: { speed?: number; spread?: number; size?: number; life?: number; kind?: number; out?: number } = {}) => emit([w.x, OIL_Y + 0.06, WELL_Z], n, { speed: 0.5, spread: 0.6, size: 0.1, life: 6.5, kind: 1, ...o });
export function stepSteam(dt: number, plume = 1) {
  // The vent breathes a thin plume while the toy is awake.
  game.emitAcc += dt * 9 * plume;
  while (game.emitAcc >= 1) { game.emitAcc -= 1; emit([S.vent[0], S.vent[1] + 0.06, S.vent[2]], 1); }
  // Each well steams with its boil.
  for (const w of wells) {
    w.steamAcc = (w.steamAcc ?? 0) + dt * 26 * Math.max(0, w.boil - SIMMER);
    while (w.steamAcc >= 1) { w.steamAcc -= 1; emitWell(w, 1); }
  }
  game.fryPuffs = game.livePuffs = 0;
  for (const q of puff) {
    if (q.age >= q.life) continue;
    q.age += dt;
    // Lift follows the excess heat; the puff cools as it mixes.
    q.T *= Math.exp(-dt / 1.4);
    const drag = 0.9 + q.size * 1.5;
    // Warm air keeps a little lift after the steam itself has cooled.
    q.v.y += (0.9 * q.T + 0.18 - drag * q.v.y * 0.5) * dt;
    const inside = q.p.z < S.apZ && q.p.z > S.z0 && q.p.x > S.x0 && q.p.x < S.x1 && q.p.y < S.top;
    if (inside) {
      // Steam pools under the roof and spills toward the window.
      q.v.x -= q.v.x * dt * 2;
      if (q.p.y > 1.7) q.v.z += 2.4 * dt;
      q.v.z -= q.v.z * dt * 0.8;
      if (q.p.y > ROOF) { q.p.y = ROOF; q.v.y = Math.min(q.v.y, 0); }
      // The wall above the window holds it back until it sinks below the header.
      if (q.p.z > S.apZ - 0.1 && q.p.y > HEADER) { q.v.z = Math.min(q.v.z, 0); q.v.y -= 1.2 * dt; }
      // Beside the window the front wall holds it in.
      if (q.p.z > S.apZ - 0.1 && (q.p.x < S.ap[0] + 0.1 || q.p.x > S.ap[1] - 0.1)) { q.v.z = Math.min(q.v.z, 0); q.v.x += Math.sign(S.lamp[0] - q.p.x) * 1.5 * dt; }
      q.p.x = Math.max(S.x0 + 0.15, Math.min(S.x1 - 0.15, q.p.x));
      q.p.z = Math.max(S.z0 + 0.12, q.p.z);
      // Crowded steam spreads sideways.
      q.size += dt * 0.12;
    } else {
      // Under the awning, steam slides out along the flap.
      if (q.p.z > S.apZ && q.p.z < 2.1 && q.p.y > 1.9 && q.p.y < 2.6 && q.p.x > S.ap[0] - 0.1 && q.p.x < S.ap[1] + 0.1) {
        const lid = 2.08 + (q.p.z - 1.24) * 0.466 - 0.08;
        if (q.p.y > lid) { q.p.y = lid; q.v.y = Math.min(q.v.y, 0); q.v.z += 1.6 * dt; }
      }
      q.v.x += (windAt(q.p.y) - q.v.x) * drag * dt * 0.8;
      q.v.z += (-q.v.z * drag * 0.4 + windAt(q.p.y) * 0.15) * dt;
      // In the open, dry night air takes the steam up faster.
      if (q.kind === 1) q.age += dt * 0.7;
    }
    q.p.addScaledVector(q.v, dt);
    q.size += dt * (0.08 + 0.18 * (1 - q.T));
    if (q.age < q.life) { game.livePuffs++; if (q.kind === 1) game.fryPuffs++; }
  }
}
export function writeSteam() {
  const P = aPos.array, F = aFade.array;
  puff.forEach((q, i) => {
    const live = q.age < q.life;
    const u = live ? q.age / q.life : 1;
    P.set([q.p.x, q.p.y, q.p.z, live ? q.size : 0], i * 4);
    // Clear at the source; white once it condenses, a few cm out; gone as it mixes.
    // Cigarette smoke is thin; it shows no condensation gap.
    F[i * 2] = live ? (q.kind === 2 ? 0.35 * (1 - u) : smooth(0.1, 0.4, q.age) * (1 - smooth(0.45, 1, u)) * (q.kind ? 0.9 : 0.7)) : 0;
    F[i * 2 + 1] = q.seed;
  });
  aPos.needsUpdate = aFade.needsUpdate = true;
}
