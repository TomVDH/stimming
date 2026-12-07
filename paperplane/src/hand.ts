// The throw: press, drag back, flick forward, release.
import { flick, FOLDS, launch, throwFrom } from './glide.ts';
import { canvas, stage } from './setup.ts';
import { state } from './state.ts';

// A drag shorter than this is a tap.
const SLOP = 8;
const sample = (e: PointerEvent) => ({ t: e.timeStamp, x: e.clientX, y: e.clientY });

export function reset() {
  state.flight = null;
  state.drag = null;
  canvas.style.cursor = '';
}

export function bindPointer(wake: () => void) {
  let id: number | null = null;
  const drop = () => { id = null; state.drag = null; canvas.style.cursor = ''; wake(); };
  canvas.addEventListener('pointerdown', e => {
    if (id !== null || e.button !== 0) return;
    // A press after a flight puts a fresh plane in the hand.
    reset();
    id = e.pointerId;
    canvas.setPointerCapture(id);
    canvas.style.cursor = 'grabbing';
    state.drag = [sample(e)];
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== id || !state.drag) return;
    state.drag.push(sample(e));
    // The first sample stays, for the drag offset.
    if (state.drag.length > 64) state.drag.splice(1, 1);
    wake();
  });
  canvas.addEventListener('pointerup', e => {
    if (e.pointerId !== id || !state.drag) return;
    const s = state.drag, first = s[0];
    const moved = Math.hypot(e.clientX - first.x, e.clientY - first.y) > SLOP || s.some(p => Math.hypot(p.x - first.x, p.y - first.y) > SLOP);
    const r = stage.getBoundingClientRect();
    // A narrow phone stage still asks for a real swipe.
    const unit = Math.max(480, Math.min(r.width, r.height));
    const fold = FOLDS[state.fold];
    // The release is a sample too, so a still hold counts.
    const end = sample(e);
    if (end.t > s[s.length - 1].t) s.push(end);
    const f = flick(s, end.t);
    // A soft release or a backward flick keeps the plane in the hand.
    const t = moved && f.speed > unit * 0.25 ? throwFrom(f, unit, fold, state.power) : null;
    if (t) state.flight = launch(fold, t.V, t.gamma, t.turn);
    drop();
  });
  const end = (e: PointerEvent) => { if (e.pointerId === id) drop(); };
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
}
