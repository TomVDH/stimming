// Load order: loop runs first.
import './loop.ts';
import { canvas, stage } from './setup.ts';
import { S } from './ride/ride.ts';
import { size } from './view/size.ts';
import { wake } from './loop.ts';
import { tableHit } from './cabin/table.ts';

/* ---------- input ---------- */
// One finger leans the head; two fingers pinch it toward the glass.
const touches = new Map<number, { x: number; y: number }>();
// A one-finger press: its start, its last point, and whether it began on the view.
interface Press { id: number; x: number; y: number; lx: number; ly: number; moved: boolean; view: boolean }
let press: Press | null = null, pinch = 0;
const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
stage.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touches.size === 2) { pinch = spread(); if (press?.moved) S.drag(0, 0, false); press = null; }
  // The capture sends the release to the stage, so the press notes whether it began on the view.
  else if (touches.size === 1) press = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, view: e.target === canvas };
  wake();
});
stage.addEventListener('pointermove', e => {
  if (!press && e.pointerType === 'mouse') tableHit(e, false);
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touches.size === 2 && pinch) {
    const d = spread();
    S.lean(d / pinch);
    pinch = d;
    wake();
    return;
  }
  if (!press || e.pointerId !== press.id) return;
  if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) { press.moved = true; stage.classList.add('dragging'); }
  if (press.moved) { S.drag((e.clientX - press.lx) / size.w, (e.clientY - press.ly) / size.h, true); wake(); }
  press.lx = e.clientX; press.ly = e.clientY;
});
function endPress(e: PointerEvent) {
  touches.delete(e.pointerId);
  if (touches.size < 2) pinch = 0;
  if (!press || e.pointerId !== press.id) return;
  if (press.moved) S.drag(0, 0, false);
  // A plain click on the top pane tips it open or shut; elsewhere it leans to the glass, or sits back.
  else if (e.type === 'pointerup' && press.view && !tableHit(e,true)) { if (S.hopAt(e.clientX, e.clientY)) S.toggleHop(); else S.zoom(); }
  stage.classList.remove('dragging');
  press = null;
  wake();
}
stage.addEventListener('pointerup', endPress);
stage.addEventListener('pointercancel', endPress);
// Scroll up leans toward the glass; scroll down sits back.
stage.addEventListener('wheel', e => { e.preventDefault(); S.lean(Math.exp(-e.deltaY * 0.0015)); wake(); }, { passive: false });
