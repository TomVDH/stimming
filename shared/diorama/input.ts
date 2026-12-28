// The hand on a diorama: a drag turns and tilts the block; the wheel and a pinch zoom at the pointer.
// On a long street (view.rail) a drag travels and tilts. With Shift or two fingers it turns. A wheel to the side travels too.
import { reduced } from '../stim.js';
import type { View } from './view.js';

// A drag over the whole stage width turns the block by this many degrees.
const FULL = 180;
// A drag over the whole stage height tilts it by this many degrees.
const RISE = 60;
// A release throws the turn on by this many seconds of its speed.
const THROW = 0.25;
// One press of an arrow key turns or tilts by this many degrees. A plus or minus key zooms by this factor.
const STEP = 30, LEAN = 6, ZOOM = 1.1;
// One press of an arrow key travels by this part of the picture's height.
const WALK = 0.4;

/** Binds the pointer, the wheel and the keys to the view. wake starts the frame loop. */
export function bindInput({ canvas, stage, view: { home, rail, slide, tilt, turn, zoom }, wake }: { canvas: HTMLCanvasElement; stage: HTMLElement; view: View; wake: () => void }) {
  // Zooms by a factor at a point of the page.
  function zoomAt(by: number, x: number, y: number) {
    const r = canvas.getBoundingClientRect();
    zoom(by, (x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2);
  }
  let press: { id: number; x: number; y: number; last: number; lastY: number; t: number; speed: number; drag: boolean; turns: boolean } | null = null;
  // The second finger, and the last distance between the two.
  let pinch: { id: number; x: number; y: number; far: number; mid?: number } | null = null;
  const end = () => { press = pinch = null; canvas.classList.remove('drag'); };
  function start(id: number, e: MouseEvent) {
    press = { id, x: e.clientX, y: e.clientY, last: e.clientX, lastY: e.clientY, t: e.timeStamp, speed: 0, drag: false, turns: !rail || e.shiftKey };
    canvas.setPointerCapture(id);
  }
  /** Ends the press. A quick release throws the turn on. */
  function release(t: number) {
    const p = press!;
    end();
    if (p.drag && !reduced() && t - p.t < 80) {
      const far = Math.max(-60, Math.min(60, p.speed * THROW));
      if (p.turns) turn(far); else slide(far / FULL * canvas.clientWidth / canvas.clientHeight);
      wake();
    }
  }
  canvas.addEventListener('pointerdown', e => {
    if (press && !pinch && e.pointerType === 'touch') {
      pinch = { id: e.pointerId, x: e.clientX, y: e.clientY, far: Math.hypot(e.clientX - press.last, e.clientY - press.lastY) };
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button !== 0 || press) return;
    start(e.pointerId, e);
  });
  // A browser that missed the release of the right button sends no pointerdown and no pointerup for the left one.
  // Its mousedown and mouseup still come.
  let mouse: number | null = null;
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = e.pointerId; });
  canvas.addEventListener('mousedown', e => { if (e.button === 0 && !press && mouse !== null) start(mouse, e); });
  addEventListener('mouseup', e => { if (e.button === 0 && press && press.id === mouse && !pinch) release(e.timeStamp); });
  canvas.addEventListener('pointermove', e => {
    if (press && pinch && (e.pointerId === press.id || e.pointerId === pinch.id)) {
      if (e.pointerId === pinch.id) { pinch.x = e.clientX; pinch.y = e.clientY; } else { press.last = e.clientX; press.lastY = e.clientY; }
      const mid = (pinch.x + press.last) / 2;
      if (rail && pinch.mid !== undefined) turn((pinch.mid - mid) / canvas.clientWidth * FULL);
      pinch.mid = mid;
      const far = Math.max(1, Math.hypot(pinch.x - press.last, pinch.y - press.lastY));
      zoomAt(pinch.far / far, (pinch.x + press.last) / 2, (pinch.y + press.lastY) / 2);
      pinch.far = far;
      wake();
      return;
    }
    if (!press || e.pointerId !== press.id) return;
    if (!press.drag) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) <= 8) return;
      press.drag = true;
      canvas.classList.add('drag');
    }
    // The near face follows the pointer.
    const deg = (press.last - e.clientX) / canvas.clientWidth * FULL, dt = (e.timeStamp - press.t) / 1000;
    if (dt > 0) press.speed += (deg / dt - press.speed) * Math.min(1, dt / 0.05);
    tilt((e.clientY - press.lastY) / canvas.clientHeight * RISE);
    press.last = e.clientX;
    press.lastY = e.clientY;
    press.t = e.timeStamp;
    if (press.turns) turn(deg); else slide(deg / FULL * canvas.clientWidth / canvas.clientHeight);
    wake();
  });
  canvas.addEventListener('pointerup', e => {
    // The end of a pinch ends the drag too, so the view never jumps.
    if (pinch) { if (e.pointerId === pinch.id || e.pointerId === press?.id) end(); return; }
    if (press && e.pointerId === press.id) release(e.timeStamp);
  });
  for (const type of ['pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(type, e => { if (press?.id === e.pointerId || pinch?.id === e.pointerId) end(); });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (rail && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { slide(e.deltaX / canvas.clientHeight); wake(); return; }
    zoomAt(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY);
    wake();
  }, { passive: false });
  // The keys work before the stage has focus, but not in the bar or a sheet.
  addEventListener('keydown', e => {
    if (e.target !== document.body && e.target !== stage) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const turns = !rail || e.shiftKey;
    if (e.key === 'ArrowLeft') { if (turns) turn(STEP); else slide(-WALK); }
    else if (e.key === 'ArrowRight') { if (turns) turn(-STEP); else slide(WALK); }
    else if (e.key === 'ArrowUp') tilt(LEAN);
    else if (e.key === 'ArrowDown') tilt(-LEAN);
    else if (e.key === '-') zoom(ZOOM);
    else if (e.key === '+' || e.key === '=') zoom(1 / ZOOM);
    else if (e.key === 'Home') home();
    else return;
    e.preventDefault();
    wake();
  });
}
