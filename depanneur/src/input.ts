// Snow takes the shovel. The rest of the frame takes the camera.
import { Raycaster, Vector2, Vector3, type PerspectiveCamera } from 'three/webgpu';
import { HOUSE } from './measures.ts';
import { groundAt, inside, topAt, type Snow } from './snow/grid.ts';
import type { Shovel } from './snow/shovel.ts';
import type { Rig } from './camera.ts';

/** Metres a second under the arrow keys. */
const WALKS = 1.6;
/** A throw takes the hand's pace over this many milliseconds. */
const RECENT = 110;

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

export function createInput(stage: HTMLElement, canvas: HTMLElement, camera: PerspectiveCamera, snow: Snow, shovel: Shovel, rig: Rig, wake: () => void): Input {
  const pick = picker(camera, snow, canvas), keys = new Set<string>();
  // The blade runs on the ground: a drag keeps the gap it starts with.
  let drag = -1, gapX = 0, gapZ = 0;
  const fingers = new Map<number, PointerEvent>();
  const grip = () => {
    const [a, b = a] = fingers.values();
    return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2,
      span: Math.max(12, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) };
  };
  // The last places of the hand: they give its pace when it lets go.
  const trail: { t: number; x: number; z: number }[] = [];
  const pace = (t: number): [number, number] => {
    const last = trail.at(-1), first = trail.find(p => t - p.t < RECENT);
    if (!first || !last || last.t - first.t < 8) return [0, 0];
    const s = (Math.max(last.t, t) - first.t) / 1000;
    return [(last.x - first.x) / s, (last.z - first.z) / s];
  };
  const lookAt = (e: { clientX: number; clientY: number }) => {
    const r = canvas.getBoundingClientRect();
    rig.point((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
  };
  canvas.addEventListener('wheel', e => {
    // Shift and the wheel scroll the page.
    if (e.shiftKey || drag >= 0) return;
    e.preventDefault();
    // A trackpad pinch arrives as a control-wheel event.
    const wheel = e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? .01 : .0017);
    rig.zoom(Math.exp(-Math.max(-.5, Math.min(.5, wheel))));
    shovel.hide();
    wake();
  }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (fingers.size >= 2 || (fingers.size && e.pointerType !== 'touch')) return;
    fingers.set(e.pointerId, e);
    canvas.setPointerCapture(e.pointerId);
    keys.clear();
    const p = !e.button && fingers.size === 1 ? pick(e, 'top') : null;
    if (!p) {
      drag = -1;
      rig.hold(false);
      rig.point(0, 0);
      shovel.hide();
      wake();
      return;
    }
    const g = pick(e, 'ground');
    drag = e.pointerId;
    gapX = g ? p[0] - g[0] : 0; gapZ = g ? p[1] - g[1] : 0;
    trail.length = 0;
    // A moving eye would drag the blade along.
    rig.hold(true);
    shovel.down(...p);
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (fingers.size && !fingers.has(e.pointerId)) return;
    if (fingers.size) {
      const previous = grip();
      fingers.set(e.pointerId, e);
      if (drag < 0) {
        const now = grip();
        rig.pan((now.x - previous.x) / canvas.clientWidth, (now.y - previous.y) / canvas.clientHeight);
        if (fingers.size === 2) rig.zoom(now.span / previous.span);
        wake();
        return;
      }
    }
    if (e.pointerType === 'mouse') lookAt(e);
    // A fast hand gives several places per event.
    for (const c of drag >= 0 && e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const p = pick(c, drag >= 0 ? 'ground' : 'top');
      if (drag >= 0) {
        if (!p) continue;
        shovel.to(p[0] + gapX, p[1] + gapZ);
        trail.push({ t: c.timeStamp, x: p[0], z: p[1] });
        if (trail.length > 60) trail.shift();
      }
      else if (e.pointerType === 'mouse') { if (p) shovel.hover(...p); else shovel.hide(); }
    }
    wake();
  });
  const end = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    if (e.pointerId !== drag) return;
    drag = -1;
    rig.hold(false);
    shovel.up(...(e.type === 'pointerup' ? pace(e.timeStamp) : [0, 0] as const));
    wake();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
  canvas.addEventListener('pointerleave', () => { rig.point(0, 0); if (drag < 0 && !keys.size) { shovel.hide(); wake(); } });

  stage.addEventListener('keydown', e => {
    if (!e.key.startsWith('Arrow') || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    // One hand holds the blade: the keys wait for the drag to end.
    if (fingers.size) return;
    if (!keys.size) shovel.down(shovel.x, shovel.z);
    keys.add(e.key);
    wake();
  });
  const release = () => { if (keys.size) { keys.clear(); shovel.up(); wake(); } };
  stage.addEventListener('keyup', e => { if (keys.delete(e.key) && !keys.size) shovel.up(); });
  stage.addEventListener('blur', release);

  // Up runs away from the camera, along the ground.
  const view = new Vector3();
  return {
    step(dt) {
      if (!keys.size) return false;
      const f = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0), s = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      camera.getWorldDirection(view);
      const n = Math.hypot(view.x, view.z), ux = view.x / n, uz = view.z / n;
      const dx = ux * f - uz * s, dz = uz * f + ux * s, len = Math.hypot(dx, dz);
      // One short step ahead: the blade stops with the key.
      if (len) shovel.to(shovel.x + dx / len * Math.max(0.1, WALKS * dt), shovel.z + dz / len * Math.max(0.1, WALKS * dt), WALKS);
      return true;
    },
  };
}
