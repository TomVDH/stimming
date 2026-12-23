/* ---------- layout ---------- */
// The face is square and sits between the bar's strips; the screen runs full bleed.
// Face geometry is in device pixels, y up.
// TRAIL shortens every phosphor's slow afterglow; GHOST_K is how much of the last frame lingers.
import { fitCanvas } from '../../../shared/stim.js';
import { clamp } from '../util.ts';
import { game } from '../state.ts';
import { pt, sample } from '../signal/traces.ts';
import { canvas, now, ui } from '../main.ts';
import { paintHud } from '../hud.ts';
import { clearAcc, drop, target } from '../crt/targets.ts';
import { paintGlass } from '../crt/passes.ts';
export const GHOST_K = 0.35, TRAIL = 0.6;

export function layout() {
  const { w, h, W, H } = fitCanvas(canvas, { budget: 2.6e6 });
  game.dpr = W / w;
  const m = clamp(Math.min(w, h) * 0.05, 14, 40), cov = ui.cover();
  const top = game.barTop = cov.top, bot = game.barBot = cov.bottom;
  // The readouts start under the bar's top strip.
  game.hudTop = Math.max(18, top + 10);
  const yBot = h - Math.max(m / 2, bot + 12);
  // With no room beside the face, the face drops below a strip for the HUD.
  let yTop = Math.max(m, top + 12), size = Math.max(60, Math.min(w - 2 * m, yBot - yTop));
  if ((w - size) / 2 < 190) { yTop = game.hudTop + 82; size = Math.max(60, Math.min(w - 2 * m, yBot - yTop)); }
  game.cssDiv = size / 10;
  game.cssC = [w / 2, (yTop + yBot) / 2];
  game.CX = game.cssC[0] * game.dpr; game.CY = (h - game.cssC[1]) * game.dpr; game.DIV = game.cssDiv * game.dpr;
  // A new size rebuilds the targets; a bar change only moves the face.
  const key = `${W}x${H}`;
  if (key === game.sizeKey && game.acc.length) { clearAcc(); paintHud(); restart(); return; }
  game.sizeKey = key;
  // The phosphor layer covers the whole screen, within a budget.
  game.K = Math.min(1, Math.sqrt(1.6e6 / (W * H)));
  const AW = Math.max(16, Math.round(W * game.K)), AH = Math.max(16, Math.round(H * game.K));
  game.K = AW / W;
  game.sigma = 1.5 * game.dpr * game.K * clamp(game.cssDiv / 70, 0.85, 1.35);
  [...game.acc, ...game.blm, ...game.ghost].forEach(drop);
  game.acc = [target(AW, AH), target(AW, AH)];
  game.ghost = [target(AW, AH), target(AW, AH)]; game.gi = 0;
  const BW = Math.max(4, Math.round(AW / 4)), BH = Math.max(4, Math.round(AH / 4));
  game.blm = [target(BW, BH), target(BW, BH)];
  game.ai = 0;
  paintGlass(W, H);
  paintHud();
  restart();
}
// The beam restarts in the new pixel space, so no stray streak shows.
// At rest, paintHud has already settled the face.
export function restart() {
  if (game.raf) { game.tS = now(); sample(game.ph, game.tS); game.last = [pt[0], pt[1]]; }
}
