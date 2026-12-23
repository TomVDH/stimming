import { clamp, rnd } from './util.ts';
import { game } from './state.ts';
import { gustSound } from './sound.ts';
import { BDc, BWc, retire, wakePiece } from './pieces.ts';
import { GUST_DIR, GUST_DUR, nowS, reduce } from './main.ts';
import { wake } from './loop.ts';
import { CUT_MIN } from './frames.ts';
import { type Piece } from './values.ts';
export const offMat = (x: number, z: number, pad: number) => Math.abs(x) > BWc / 2 + pad || Math.abs(z) > BDc / 2 + pad;

// Wind strength at a stage point now, zero to one.
export function windAt(x: number, z: number) {
  if (!game.gust) return 0;
  const u = (nowS() - game.gust.t0) / GUST_DUR;
  if (u >= 1) return 0;
  const front = -45 + 140 * u, d = x * GUST_DIR[0] + z * GUST_DIR[1];
  return clamp((front - d) / 10) * (1 - clamp((u - 0.7) / 0.3));
}
// Pieces too small to cut count as crumbs; bigger pieces stay put.
export const isCrumb = (pc: Piece) => pc !== game.bar && !pc.dead && !pc.frozen && !pc.held && pc.ncell < CUT_MIN;
export function blow() {
  if (!game.ready || game.sweep) return;
  gustSound();
  const crumbs = game.pieces.filter(isCrumb), flakes = game.shavings.filter(sh => !sh.growing && !sh.fade);
  if (reduce) {
    // Reduced motion lets them vanish without the flight.
    for (const sh of flakes) sh.fade = 1;
    for (const pc of crumbs) retire(pc);
    wake();
    return;
  }
  game.gust = { t0: nowS() };
  for (const pc of crumbs) {
    pc.blow = true;
    pc.age = 0;
    pc.gk = rnd(0.7, 1.3);
    if (!pc.kin) wakePiece(pc);
  }
  for (const sh of flakes) {
    sh.blow = true;
    sh.rest = false;
    sh.calm = 0;
    sh.gk = rnd(0.7, 1.4);
  }
  wake();
}
