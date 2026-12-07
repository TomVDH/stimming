// The hand: tap a car to fetch it. The pointer shows which cars it can take.
import { Raycaster, Vector2 } from 'three';
import type { Object3D } from 'three';
import { canvas, stage } from './setup.ts';
import { camera } from './scene/world.ts';
import { cars } from './scene/build.ts';
import { PALLETS, palletOf, park } from './park.ts';
import { fetch, run } from './run.ts';

const ray = new Raycaster(), at = new Vector2();

// The pallet under the pointer, or -1.
function pick(e: PointerEvent): number {
  const r = canvas.getBoundingClientRect();
  at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(at, camera);
  for (const hit of ray.intersectObjects(cars, true)) {
    let o: Object3D | null = hit.object;
    while (o && o.userData.car === undefined) o = o.parent;
    const p = o ? palletOf(o.userData.car as number) : -1;
    if (p >= 0 && p !== run.p) return p;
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

export function bindInput(wake: () => void) {
  let down: { x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', e => { if (e.button === 0) down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', e => {
    // A drag is no tap.
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { down = null; return; }
    down = null;
    const p = pick(e);
    if (p >= 0) { fetch(p); wake(); }
  });
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') canvas.classList.toggle('over', pick(e) >= 0); });
  stage.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    fetch(anyCar());
    wake();
  });
}
