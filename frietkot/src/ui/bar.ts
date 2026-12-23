/* ---------- bar ---------- */
// Order is free while a basket is empty and no order runs.
import { linFit } from '../../../shared/stim.js';
import { reduced } from '../../../shared/stim.js';
import { wake } from '../view/camera.ts';
import { type Vec3 } from '../values.ts';
import { act } from '../util.ts';
import { type Well } from '../types.ts';
import { game } from '../state.ts';
import { sfxCone, sfxDrop } from '../sound/sound.ts';
import { spit } from '../shack/spatter.ts';
import { FRY_SIGN } from '../shack/neon.ts';
import { FRIES_COL, FRY } from '../shack/fryer.ts';
import { fillCone } from '../shack/cone.ts';
import { SAUCES } from '../palette.ts';
import { emitWell } from '../fx/steam.ts';
export function syncActions() {
  // The diorama has no order button; the fryer runs itself.
}
// The neon dollop takes the colour of the sauce picked.
export function setDollop(v: string) { const sc = SAUCES.find(o => o.value === v) ?? SAUCES[0]; const d = FRY_SIGN.find(o => o.role === 'dollop'); if (d) d.m.uniforms.uCol.value.set(...linFit(...sc.lch) as Vec3).multiplyScalar(1.2); }
// The people are ink; ?people=line or haze shows the other looks.
export const LOOKS: Record<string, number> = { ink: 0, line: 1, haze: 2 };

// Into the oil: raw fries for the blanch, blanched ones for the second fry.
export function dropWell(w: Well) {
  if (w.fry === -1) w.fry = 0;
  w.stage = w.fry;
  w.inOil = true;
  w.t = 0;
  w.vy = -1.5;
  w.friesMat.uniforms.uAlb.value.set(...FRIES_COL[w.stage]);
  spit(w, reduced() ? 8 : 26);
  sfxDrop(w.x);
  // Wet fries flash a burst of steam.
  emitWell(w, reduced() ? 8 : 22, { speed: 0.8 });
  game.flare = 1;
  syncActions();
  wake();
}
// Golden fries go into a cone under the sauce.
export function fillWell(w: Well, sauce: string) {
  w.fry = -1;
  w.shake = 0.5;
  emitWell(w, 6, { speed: 0.4, size: 0.1 });
  setDollop(sauce);
  fillCone(sauce);
  sfxCone();
  syncActions();
  wake();
}
export function stepOrder() {
  const o = game.orderRun;
  if (!o) return;
  const w = o.w;
  // The blanched fries rest a moment on the hook, then go back in.
  if (!w.inOil && w.fry === 1 && (o.rest += 0.2) > 1.4) { o.rest = 0; dropWell(w); }
  if (w.inOil && w.stage === 1 && !o.shook && w.t > FRY[1].cook * 0.5) { o.shook = true; act.shake(); }
  if (!w.inOil && w.fry === 2 && (o.rest += 0.2) > 0.8) { endOrder(); fillWell(w, o.sauce); }
}
export function endOrder() {
  if (game.orderRun) clearInterval(game.orderRun.tick);
  game.orderRun = null;
  syncActions();
}
