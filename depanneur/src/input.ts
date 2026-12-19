// The hand: a drag pushes the shovel, and the arrow keys push it too.
import { Raycaster, Vector2, type PerspectiveCamera } from 'three/webgpu';
import { HOUSE, SHOT } from './measures.ts';
import { groundAt, inside, topAt, type Snow } from './snow/grid.ts';
import type { Shovel } from './snow/shovel.ts';

/** Metres a second under the arrow keys. */
const WALKS = 1.6;

/** The place under a pointer, on the snow's top or on the bare ground; null off the ground. */
export function picker(camera: PerspectiveCamera, snow: Snow, el: HTMLElement) {
  const ray = new Raycaster(), at = new Vector2();
  return (e: { clientX: number; clientY: number }, on: 'top' | 'ground'): [number, number] | null => {
    const r = el.getBoundingClientRect();
    at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(at, camera);
    const { origin: o, direction: d } = ray.ray;
    if (d.y >= -0.01) return null;
    const over = (t: number) => {
      const x = o.x + d.x * t, z = o.z + d.z * t;
      return o.y + d.y * t - (on === 'top' ? topAt(snow, x, z) : groundAt(x, z));
    };
    for (let t = 0; t < 60; t += 0.05) {
      const x = o.x + d.x * t, z = o.z + d.z * t;
      if (inside(x, z) && o.y + d.y * t < HOUSE.h) return null;
      if (over(t) > 0) continue;
      // Halve the last step: a coarse hit makes the blade twitch.
      let a = t - 0.05, b = t;
      for (let k = 0; k < 8; k++) { const m = (a + b) / 2; if (over(m) > 0) a = m; else b = m; }
      return [o.x + d.x * b, o.z + d.z * b];
    }
    return null;
  };
}

export interface Input {
  /** Feeds the held arrow keys to the shovel. True while a key is down. */
  step(dt: number): boolean;
}

export function createInput(stage: HTMLElement, canvas: HTMLElement, camera: PerspectiveCamera, snow: Snow, shovel: Shovel, wake: () => void): Input {
  const pick = picker(camera, snow, canvas), keys = new Set<string>();
  // The blade runs on the ground: a drag keeps the gap it starts with.
  let drag = -1, gapX = 0, gapZ = 0;
  canvas.addEventListener('pointerdown', e => {
    if (e.button || drag >= 0) return;
    const p = pick(e, 'top'), g = pick(e, 'ground');
    if (!p) return;
    drag = e.pointerId;
    gapX = g ? p[0] - g[0] : 0; gapZ = g ? p[1] - g[1] : 0;
    canvas.setPointerCapture(drag);
    shovel.down(...p);
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (drag >= 0 && e.pointerId !== drag) return;
    // A fast hand gives several places per event.
    for (const c of drag >= 0 && e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const p = pick(c, drag >= 0 ? 'ground' : 'top');
      if (drag >= 0) { if (p) shovel.to(p[0] + gapX, p[1] + gapZ); }
      else if (e.pointerType === 'mouse') { if (p) shovel.hover(...p); else shovel.hide(); }
    }
    wake();
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== drag) return;
    drag = -1;
    shovel.up();
    wake();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { if (drag < 0 && !keys.size) { shovel.hide(); wake(); } });

  stage.addEventListener('keydown', e => {
    if (!e.key.startsWith('Arrow') || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (drag < 0 && !keys.size) shovel.down(shovel.x, shovel.z);
    keys.add(e.key);
    wake();
  });
  const release = () => { if (keys.size) { keys.clear(); shovel.up(); wake(); } };
  stage.addEventListener('keyup', e => { if (keys.delete(e.key) && !keys.size) shovel.up(); });
  stage.addEventListener('blur', release);

  // Up runs away from the camera, along the ground.
  const fx = SHOT.aim[0] - SHOT.pos[0], fz = SHOT.aim[2] - SHOT.pos[2], n = Math.hypot(fx, fz), ux = fx / n, uz = fz / n;
  return {
    step(dt) {
      if (!keys.size) return false;
      const f = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0), s = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      const dx = ux * f - uz * s, dz = uz * f + ux * s, len = Math.hypot(dx, dz);
      // One short step ahead: the blade stops with the key.
      if (len) shovel.to(shovel.x + dx / len * Math.max(0.1, WALKS * dt), shovel.z + dz / len * Math.max(0.1, WALKS * dt), WALKS);
      return true;
    },
  };
}
