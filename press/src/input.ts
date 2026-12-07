// The hand: hold the pointer or Space to drive the ram down.
import { canvas, stage } from './setup.ts';
import { state } from './state.ts';

export function bindInput(wake: () => void) {
  const set = (on: boolean) => {
    if (state.pressed === on) return;
    state.pressed = on;
    canvas.classList.toggle('pressing', on);
    wake();
  };
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    set(true);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(ev, () => set(false));
  const isKey = (e: KeyboardEvent) => e.code === 'Space' || e.key === 'ArrowDown';
  stage.addEventListener('keydown', e => { if (!isKey(e)) return; e.preventDefault(); set(true); });
  stage.addEventListener('keyup', e => { if (isKey(e)) set(false); });
  // A lost focus lets go of the press.
  stage.addEventListener('blur', () => set(false));
  window.addEventListener('blur', () => set(false));
}
