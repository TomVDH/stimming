// The hand: tap a car to fetch it, tap an empty pallet for a new car, drag to turn the garage, or scroll or pinch to zoom.
// The pointer shows which cars it can take.
import { type Mesh, Raycaster, Vector2 } from 'three';
import { canvas, stage } from './setup.ts';
import { blocks, camera } from './scene/world.ts';
import { hidden, hits } from './scene/cars.ts';
import { carOn, palletOf } from './lot.ts';
import { trayAt } from './scene/pallets.ts';
import { garage } from './site.ts';
import { chosen } from './street.ts';
import { getOff } from './ride.ts';
import { home, turn, zoom } from './view.ts';
import { reduced } from '../../shared/stim.js';

const ray = new Raycaster(), at = new Vector2();

// What stops a ray: the box of each car, and the ground.
const solids = () => [...hits, ...blocks];
// The pallet under the pointer, or -1.
function pick(e: PointerEvent): number {
  const r = canvas.getBoundingClientRect();
  at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(at, camera);
  const out = chosen(), bare = trayAt(ray.ray, [...carOn.keys()].filter(p => carOn[p] < 0 && !out.includes(p)));
  for (const hit of ray.intersectObjects(solids(), false)) {
    if (hit.distance > bare.far) break;
    if (blocks.includes(hit.object as Mesh)) return -1;
    const c = hit.object.userData.car as number, p = palletOf(c);
    if (p >= 0 && !out.includes(p) && !hidden(c)) return p;
  }
  return bare.p;
}

// A drag over the whole stage width turns the garage half a turn.
const HALF_TURN = 180;
// A release throws the turn on by this many seconds of its speed.
const THROW = 0.25;
// A hand on the view ends a ride. The next one waits this long, in seconds.
const AFTER = 8;
// The arrow keys turn by one step, in degrees. The plus and minus keys zoom by one step.
const STEP = 30, CLOSER = 1.4;
// The wheel zooms by this power of e for each pixel. A pinch on a trackpad sends small steps.
const WHEEL = 0.0016, PINCH = 0.01;

export function bindInput(wake: () => void) {
  let press: { id: number; x: number; y: number; last: number; t: number; speed: number; drag: boolean } | null = null;
  const end = () => { press = null; canvas.classList.remove('drag'); };
  // The fingers on the stage. Two of them zoom.
  const touch = new Map<number, { x: number; y: number }>();
  const place = (x: number, y: number) => { const r = canvas.getBoundingClientRect(); return [((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2] as const; };
  const gap = () => { const [a, b] = [...touch.values()]; return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)); };
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const step = e.deltaMode === 1 ? 16 * e.deltaY : e.deltaY;
    getOff(AFTER);
    zoom(Math.exp(-Math.max(-300, Math.min(300, step)) * (e.ctrlKey ? PINCH : WHEEL)), solids(), ...place(e.clientX, e.clientY));
    wake();
  }, { passive: false });
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') {
      touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touch.size > 1) { end(); return; }
    }
    if (e.button !== 0 || press) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, t: e.timeStamp, speed: 0, drag: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (touch.size > 1 && touch.has(e.pointerId)) {
      const was = gap();
      touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = [...touch.values()];
      getOff(AFTER);
      zoom(gap() / was, solids(), ...place((a.x + b.x) / 2, (a.y + b.y) / 2));
      wake();
      return;
    }
    if (!press) {
      if (e.pointerType !== 'mouse') return;
      const p = pick(e);
      canvas.classList.toggle('over', p >= 0);
      // The lamps near it wake.
      if (p >= 0 && garage.touch(performance.now() / 1000, p)) wake();
      return;
    }
    if (e.pointerId !== press.id) return;
    if (!press.drag) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) <= 8) return;
      press.drag = true;
      getOff(AFTER);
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
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(type, e => touch.delete(e.pointerId));
  canvas.addEventListener('pointerup', e => {
    if (!press || e.pointerId !== press.id) return;
    const p = press;
    end();
    if (!p.drag) {
      const car = pick(e);
      if (car >= 0) { garage.fetch(car); wake(); }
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
    if (e.key === 'Enter') garage.fetch(garage.anyCar());
    else if (e.key === 'ArrowLeft') turn(STEP);
    else if (e.key === 'ArrowRight') turn(-STEP);
    else if (e.key === '+' || e.key === '=') zoom(CLOSER, solids());
    else if (e.key === '-') zoom(1 / CLOSER, solids());
    else if (e.key === 'Home') home();
    else return;
    if (e.key !== 'Enter') getOff(AFTER);
    e.preventDefault();
    wake();
  });
}
