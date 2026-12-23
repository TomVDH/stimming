import type * as THREE_NS from 'three';
import { clamp } from './util.ts';
import { buildGeometry } from './surface.ts';
import { endStroke } from './strokes.ts';
import { game } from './state.ts';
import { whoosh } from './sound.ts';
import { soapMaterial, SW } from './scene.ts';
import { INK } from './preview.ts';
import { awake, dirty } from './pieces.ts';
import { nowS, reduce } from './main.ts';
import { wake } from './loop.ts';
import { rgb, SOAPS } from './colour.ts';
import { bond, chatAx, chatPitch, measure, owner, scorePlanes } from './bar.ts';
import { K, NC, type Piece } from './values.ts';
import { finishAuto } from './autocut.ts';
export const outBack = (u: number) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;

export function resetBar() {
  owner.fill(0);
  for (const b of bond) b.fill(0);
  for (const c of chatAx) c.fill(0);
  for (const c of chatPitch) c.fill(0);
  for (const s of scorePlanes) s.clear();
  dirty.clear();
  game.pN = 0;
  awake.length = 0;
  game.planAt = 0;
  game.barSoap = game.soapAt;
  const v = SOAPS[game.soapAt];
  game.barMat = soapMaterial(v, game.THREE.FrontSide);
  game.shaveMat = soapMaterial(v, game.THREE.DoubleSide);
  const ink = new game.THREE.Color().setRGB(...rgb(v.ink), game.THREE.SRGBColorSpace);
  INK[0] = ink.r; INK[1] = ink.g; INK[2] = ink.b;
  game.pvKey = '-';
  game.bar = { id: 0, cells: Array.from({ length: NC }, (_, i) => i), mesh: null, frozen: false, dead: false, q: [1, 0, 0, 0], c: [0, 0, 0], c0: [0, 0, 0] } as Piece;
  game.pieces = [game.bar];
  game.shavings = [];
  measure();
  game.bar.mesh = new game.THREE.Mesh(buildGeometry(0, game.bar.cells, false), game.barMat);
  game.stage.add(game.bar.mesh);
}
export function makeStage() {
  game.stage = new game.THREE.Group();
  game.stage.scale.setScalar(K);
  game.scene.add(game.stage);
}
export function newBar(first = false) {
  if (!game.ready || game.sweep) return;
  if (game.stroke?.kind === 'auto') finishAuto();
  if (game.stroke) endStroke();
  game.queued = 0;
  game.hover = null;
  game.gust = null;
  game.press = null;
  const old = first ? null : game.stage, mats = [game.barMat, game.shaveMat];
  for (const pc of game.pieces) pc.frozen = true;
  makeStage();
  resetBar();
  game.stage.position.x = reduce && !first ? 0 : SW;
  game.sweep = { t0: nowS(), old, mats: first ? [] : mats, dur: reduce ? 0.35 : first ? 0.9 : 1.1, inAt: first ? 0 : reduce ? 0 : 0.32 };
  if (!first) whoosh();
  wake();
}
export function updateSweep(now: number) {
  if (!game.sweep) return false;
  const u = clamp((now - game.sweep.t0) / game.sweep.dur);
  if (game.sweep.old) {
    // Reduced motion swaps the bars without the slide.
    const k = reduce ? 1 : clamp(u / 0.5);
    game.sweep.old.position.x = -SW * k * k * k;
    game.sweep.old.visible = k < 1;
  }
  const k2 = clamp((u - game.sweep.inAt) / (1 - game.sweep.inAt));
  game.stage.position.x = reduce ? 0 : SW * (1 - outBack(k2));
  if (u >= 1) {
    game.stage.position.x = 0;
    if (game.sweep.old) {
      game.sweep.old.traverse(o => (o as THREE_NS.Mesh).geometry?.dispose());
      game.sweep.old.removeFromParent();
      for (const m of game.sweep.mats) m.dispose();
    }
    game.sweep = null;
    // A soap picked mid-sweep arrives next.
    if (game.barSoap !== game.soapAt) newBar();
  }
  return true;
}
