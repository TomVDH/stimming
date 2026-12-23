// The hand: tap a car to fetch it, or drag to turn the tower.
// The pointer shows which cars it can take.
import { Raycaster, Vector2 } from 'three';
import { canvas, stage } from './setup.ts';
import { camera } from './scene/world.ts';
import { hidden, hits } from './scene/cars.ts';
import { PALLETS, palletOf, park } from './park.ts';
import { fetch, run } from './run.ts';
import { wakeBox } from './sensors.ts';
import { where } from './tower.ts';
import { home, turn } from './view.ts';
import { reduced } from '../../shared/stim.js';

const ray = new Raycaster(), at = new Vector2();

// The pallet under the pointer, or -1.
function pick(e: PointerEvent): number {
  const r = canvas.getBoundingClientRect();
  at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(at, camera);
  for (const hit of ray.intersectObjects(hits, false)) {
    const c = hit.object.userData.car as number, p = palletOf(c);
    if (p >= 0 && p !== run.p && !hidden(c)) return p;
  }
  return -1;
}

/** A random pallet with a car, other than the one in the run. */
export function anyCar(): number {
  for (;;) {
    const p = Math.floor(Math.random() * PALLETS);
    if (p !== run.p && park.carOn[p] >= 0) return p;
  }
}

// A drag over the whole stage width turns the tower half a turn.
const HALF_TURN = 180;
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
    if (!press) {
      if (e.pointerType !== 'mouse') return;
      const p = pick(e);
      canvas.classList.toggle('over', p >= 0);
      // The lamps near the car wake.
      if (p >= 0 && wakeBox(performance.now() / 1000, where(park.grid, p))) wake();
      return;
    }
    if (e.pointerId !== press.id) return;
    if (!press.drag) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) <= 8) return;
      press.drag = true;
      canvas.classList.add('drag');
    }
    // The near face follows the pointer.
    const deg = (press.last - e.clientX) / canvas.clientWidth * HALF_TURN, dt = (e.timeStamp - press.t) / 1000;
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
    if (!p.drag) {
      const car = pick(e);
      if (car >= 0) { fetch(car); wake(); }
    } else if (!reduced() && e.timeStamp - p.t < 80) {
      turn(Math.max(-60, Math.min(60, p.speed * THROW)));
      wake();
    }
  });
  for (const type of ['pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(type, e => { if (press?.id === e.pointerId) end(); });
  // The keys work before the stage has focus, but not in the bar or a sheet.
  addEventListener('keydown', e => {
    if (e.target !== document.body && e.target !== stage) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key === 'Enter') fetch(anyCar());
    else if (e.key === 'ArrowLeft') turn(STEP);
    else if (e.key === 'ArrowRight') turn(-STEP);
    else if (e.key === 'Home') home();
    else return;
    e.preventDefault();
    wake();
  });
}
