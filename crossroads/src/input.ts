// The hand: drag turns round the pole, wheel or pinch walks in and out.
import { canvas, stage } from './setup.ts';
import { state } from './state.ts';
import { clampGoal, goal } from './view.ts';

// Degrees per pixel of drag, and the zoom per wheel unit.
const TURN = 0.28, ZOOM = 0.0016;
const pts = new Map<number, { x: number, y: number }>();
let pinch = 0, dragging = false, sx = 0, sy = 0;

const spread = () => {
  const [a, b] = [...pts.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};

export function bindInput(wake: () => void) {
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { sx = e.clientX; sy = e.clientY; dragging = false; }
    if (pts.size === 2) pinch = spread();
    state.pressed = true;
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) {
      const s = spread();
      if (pinch > 0 && s > 0) goal.dist *= pinch / s;
      pinch = s;
    } else {
      // A press becomes a drag after 8 px.
      if (!dragging && Math.hypot(e.clientX - sx, e.clientY - sy) < 8) return;
      dragging = true;
      goal.az -= dx * TURN;
      goal.el += dy * TURN * 0.7;
    }
    clampGoal();
    wake();
  });
  const end = (e: PointerEvent) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = 0;
    if (!pts.size) { state.pressed = false; dragging = false; }
    wake();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    goal.dist *= Math.exp(e.deltaY * (e.deltaMode === 1 ? 16 : 1) * ZOOM);
    clampGoal();
    wake();
  }, { passive: false });
  // Arrows turn; plus and minus walk in and out.
  stage.addEventListener('keydown', e => {
    const k = e.key;
    if (k === 'ArrowLeft') goal.az += 8;
    else if (k === 'ArrowRight') goal.az -= 8;
    else if (k === 'ArrowUp') goal.el += 5;
    else if (k === 'ArrowDown') goal.el -= 5;
    else if (k === '+' || k === '=') goal.dist *= 0.8;
    else if (k === '-' || k === '_') goal.dist *= 1.25;
    else return;
    e.preventDefault();
    clampGoal();
    wake();
  });
}
