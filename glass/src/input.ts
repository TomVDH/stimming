// The pointer's place on the pane; the gun and brick follow it.
import { type Vec2 } from './types.ts';
import { game } from './state.ts';
import { BEAD } from './render/rendering.ts';
import { panel } from './main.ts';
import { endUse } from './crack/score.ts';
import { FH } from './crack/cracks.ts';
export const cur = { x: 0, y: 0 };
export const ARROWS: Record<string, Vec2> = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

export function toPane(e: PointerEvent) {
  const r = panel.getBoundingClientRect();
  game.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  game.ray.setFromCamera(game.ndc, game.camera);
  if (!game.ray.ray.intersectPlane(game.paneP, game.hitV)) return null;
  const x = game.hitV.x, y = game.hitV.y - FH / 2;
  if (game.state==='shattered' && (game.tool==='magnet'||game.tool==='brush')) return {x,y};
  return Math.abs(x) < game.PW / 2 - BEAD && Math.abs(y) < game.PH / 2 - BEAD ? { x, y } : null;
}
export const lift = (e: PointerEvent) => { if (e.pointerId === game.ptr) { game.ptr = -1; endUse(); } };
