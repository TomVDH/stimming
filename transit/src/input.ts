// The hand: a drag and the arrow keys turn the block.
import { reduced } from '../../shared/stim.js';
import { canvas, stage } from './setup.ts';
import { home, turn } from './view.ts';

// A drag over the whole stage width turns the block by this many degrees.
const FULL = 180;
// A release throws the turn on by this many seconds of its speed.
const THROW = 0.25;
// The arrow keys turn by one step, in degrees.
const STEP = 30;

export function bindInput(wake: () => void) {
  let press: { id: number; x: number; y: number; last: number; t: number; speed: number; drag: boolean } | null = null;
  const end = () => { press = null; canvas.classList.remove('drag'); };
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || press) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, t: e.timeStamp, speed: 0, drag: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!press || e.pointerId !== press.id) return;
    if (!press.drag) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) <= 8) return;
      press.drag = true;
      canvas.classList.add('drag');
    }
    // The near face follows the pointer.
    const deg = (press.last - e.clientX) / canvas.clientWidth * FULL, dt = (e.timeStamp - press.t) / 1000;
    if (dt > 0) press.speed += (deg / dt - press.speed) * Math.min(1, dt / 0.05);
    press.last = e.clientX;
    press.t = e.timeStamp;
    turn(deg);
    wake();
  });
  canvas.addEventListener('pointerup', e => {
    if (!press || e.pointerId !== press.id) return;
    const p = press;
    end();
    if (p.drag && !reduced() && e.timeStamp - p.t < 80) {
      turn(Math.max(-60, Math.min(60, p.speed * THROW)));
      wake();
    }
  });
  for (const type of ['pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(type, e => { if (press?.id === e.pointerId) end(); });
  // The keys work before the stage has focus, but not in the bar or a sheet.
  addEventListener('keydown', e => {
    if (e.target !== document.body && e.target !== stage) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft') turn(STEP);
    else if (e.key === 'ArrowRight') turn(-STEP);
    else if (e.key === 'Home') home();
    else return;
    e.preventDefault();
    wake();
  });
}
