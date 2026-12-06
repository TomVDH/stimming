// The hand on the stage: a drag turns the world, the wheel and a pinch zoom.
// A tap does nothing yet; the worlds' weather comes in step 8.
import type { Rig } from './rig.ts';

export function bindInput(stage: HTMLElement, canvas: HTMLCanvasElement, rig: Rig, wake: () => void, blocked: () => boolean) {
  const local = (e: PointerEvent) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  // A press becomes a drag after 8 px.
  const p = { id: null as number | null, x0: 0, y0: 0, drag: false };
  const cursor = () => { canvas.style.cursor = p.drag && rig.canTurn() ? 'grabbing' : rig.canTurn() ? 'grab' : ''; };

  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0 || p.id !== null || (e.target !== canvas && e.target !== stage)) return;
    try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
    const [x, y] = local(e);
    Object.assign(p, { id: e.pointerId, x0: x, y0: y, drag: false });
    wake();
  });
  stage.addEventListener('pointermove', e => {
    if (e.pointerId !== p.id) { if (e.pointerType === 'mouse') cursor(); return; }
    const [x, y] = local(e);
    if (!p.drag && Math.hypot(x - p.x0, y - p.y0) > 8) { p.drag = true; rig.grab(true); cursor(); }
    if (!p.drag || touches.size > 1) return;
    rig.drag(x - p.x0, y - p.y0, stage.clientHeight);
    wake();
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== p.id) return;
    p.id = null; p.drag = false;
    rig.grab(false);
    cursor();
    wake();
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) stage.addEventListener(t, end);

  // The wheel zooms, inverted as Star Chart's.
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    if (blocked()) return;
    // Line and page scrolls, as from some mice, count as pixels.
    const px = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1;
    rig.zoomBy(-Math.max(-120, Math.min(120, e.deltaY * px)) * 0.0025);
    wake();
  }, { passive: false });

  // Two fingers pinch the zoom; the second finger ends the drag.
  const touches = new Map<number, readonly [number, number]>();
  let pinch0 = 0;
  const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  stage.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    touches.set(e.pointerId, local(e));
    if (touches.size === 2) { pinch0 = spread(); rig.grab(false); }
  });
  stage.addEventListener('pointermove', e => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, local(e));
    if (touches.size !== 2 || !pinch0 || blocked()) return;
    const d = spread();
    rig.zoomBy(Math.log2(pinch0 / Math.max(d, 1)));
    pinch0 = d;
    wake();
  });
  for (const t of ['pointerup', 'pointercancel'] as const) stage.addEventListener(t, e => { touches.delete(e.pointerId); if (touches.size < 2) pinch0 = 0; });
  cursor();
  return { cursor };
}
