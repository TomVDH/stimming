/* ---------- spatter ---------- */
// Droplets of oil jump from the boil and glint in the lamp light.
import { OIL_Y, WELL_Z } from '../world/measures.ts';
import { type Well } from '../types.ts';
import { game } from '../state.ts';
import { rnd } from '../palette.ts';
import { dropPos, drops } from '../main.ts';
export const DROPS = 160;

export function spit(w: Well, n: number) {
  for (const d of drops) {
    if (n <= 0) break;
    if (d.live) continue;
    d.live = true; n--;
    d.p.set(w.x + (rnd() - 0.5) * 0.7, OIL_Y + 0.02, WELL_Z + (rnd() - 0.5) * 0.3);
    // A jump of 5 to 30 cm.
    d.v.set((rnd() - 0.5) * 0.6, Math.sqrt(2 * 9.8 * (0.05 + rnd() * 0.25)), (rnd() - 0.5) * 0.5);
  }
}
export function stepSpatter(dt: number) {
  game.dropsLive = 0;
  const P = dropPos.array;
  drops.forEach((d, i) => {
    if (d.live) {
      d.v.y -= 9.8 * dt;
      d.p.addScaledVector(d.v, dt);
      if (d.p.y < OIL_Y && d.v.y < 0) d.live = false;
      else game.dropsLive++;
    }
    if (d.live) P.set([d.p.x, d.p.y, d.p.z], i * 3);
    else P.set([0, -10, 0], i * 3);
  });
  dropPos.needsUpdate = true;
}
