// A tap adds a ball; a drag up or down sets the throw height.
import { canvas, stage } from './setup.ts';
import { sim, state } from './state.ts';
import { addBall, H_MAX, H_MIN, setHeight } from './pattern.ts';

const SLOP = 8;
const HOLD = 260;

export function bindInput(wake: () => void) {
  let id = -1, x0 = 0, y0 = 0, h0 = 0, t0 = 0, drag = false;
  const end = (tap: boolean) => {
    if (id < 0) return;
    id = -1;
    state.pressed = false;
    canvas.classList.remove('dragging');
    if (tap && !drag && performance.now() - t0 < HOLD) addBall(sim);
    wake();
  };
  canvas.addEventListener('pointerdown', e => {
    if (id >= 0 || e.button !== 0) return;
    id = e.pointerId;
    x0 = e.clientX; y0 = e.clientY; h0 = sim.h; t0 = performance.now(); drag = false;
    state.pressed = true;
    canvas.setPointerCapture(id);
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    if (!drag && Math.hypot(e.clientX - x0, e.clientY - y0) < SLOP) return;
    drag = true;
    canvas.classList.add('dragging');
    // The full stage height spans the full range.
    setHeight(sim, h0 + (y0 - e.clientY) / Math.max(1, canvas.clientHeight) * (H_MAX - H_MIN) * 1.2);
    wake();
  });
  canvas.addEventListener('pointerup', e => { if (e.pointerId === id) end(true); });
  canvas.addEventListener('pointercancel', e => { if (e.pointerId === id) end(false); });
  canvas.addEventListener('lostpointercapture', e => { if (e.pointerId === id) end(false); });
  stage.addEventListener('keydown', e => {
    if (e.target !== stage) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') setHeight(sim, sim.h + (e.key === 'ArrowUp' ? 0.1 : -0.1));
    else if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) addBall(sim); }
    else return;
    e.preventDefault();
    wake();
  });
}
