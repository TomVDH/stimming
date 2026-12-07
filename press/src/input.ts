// The hand: hold the pointer or Space to drive the ram down.
import { canvas, stage } from './setup.ts';
import { state } from './state.ts';

export function bindInput(wake: () => void) {
  // The press holds while any pointer or the key is down.
  const held = new Set<number>();
  let key = false;
  const sync = () => {
    const on = held.size > 0 || key;
    if (state.pressed === on) return;
    state.pressed = on;
    canvas.classList.toggle('pressing', on);
    wake();
  };
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    held.add(e.pointerId);
    sync();
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(ev, e => { held.delete(e.pointerId); sync(); });
  const isKey = (e: KeyboardEvent) => e.code === 'Space' || e.key === 'ArrowDown';
  stage.addEventListener('keydown', e => { if (!isKey(e)) return; e.preventDefault(); key = true; sync(); });
  stage.addEventListener('keyup', e => { if (isKey(e)) { key = false; sync(); } });
  // A lost focus lets go of the press.
  const drop = () => { held.clear(); key = false; sync(); };
  stage.addEventListener('blur', drop);
  window.addEventListener('blur', drop);
  return drop;
}
