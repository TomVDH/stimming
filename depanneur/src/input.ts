// Snow takes the shovel. The rest of the frame takes the camera.
import { Raycaster, Vector2, Vector3, type PerspectiveCamera } from 'three/webgpu';
import { HOUSE, SHOVEL, SNOW } from './measures.ts';
import { inside, solidAt, topAt, type Snow } from './snow/grid.ts';
import type { Shovel } from './snow/shovel.ts';
import type { Rig } from './camera.ts';

/** Metres a second under the arrow keys. */
const WALKS = 1.6;
/** A throw takes the hand's pace over this many milliseconds. */
const RECENT = 110;

/** Pick the snow once. Drag along the plane through that hit. */
export function picker(camera: PerspectiveCamera, snow: Snow, el: HTMLElement) {
  const ray = new Raycaster(), at = new Vector2();
  let height = 0;
  return (e: PointerEvent, dragging = false, r = el.getBoundingClientRect()): [number, number] | null => {
    at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(at, camera);
    const { origin: o, direction: d } = ray.ray;
    if (d.y >= -0.01) return null;
    if (dragging) {
      const t = (height - o.y) / d.y;
      return t > 0 && t < 60 ? [o.x + d.x * t, o.z + d.z * t] : null;
    }
    const over = (t: number) => {
      const x = o.x + d.x * t, z = o.z + d.z * t;
      return o.y + d.y * t - topAt(snow, x, z);
    };
    for (let t = 0; t < 60; t += 0.05) {
      const x = o.x + d.x * t, z = o.z + d.z * t;
      if (inside(x, z) && o.y + d.y * t < HOUSE.h) return null;
      if (over(t) > 0) continue;
      // Halve the last step: a coarse hit makes the blade twitch.
      let a = t - 0.05, b = t;
      for (let k = 0; k < 8; k++) { const m = (a + b) / 2; if (over(m) > 0) a = m; else b = m; }
      const px = o.x + d.x * b, pz = o.z + d.z * b;
      if (px < SNOW.x0 || px >= SNOW.x0 + snow.nx * SNOW.cell ||
          pz < SNOW.z0 || pz >= SNOW.z0 + snow.nz * SNOW.cell || solidAt(snow, px, pz)) return null;
      height = o.y + d.y * b;
      return [px, pz];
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
  const view = new Vector3();
  let drag = -1, moved = false;
  const fingers = new Map<number, PointerEvent>();
  const grip = () => {
    const [a, b = a] = fingers.values();
    return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2,
      span: Math.max(12, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) };
  };
  // The last places of the hand: they give its pace when it lets go.
  const trail: { t: number; x: number; z: number }[] = [];
  const stroke = (e: PointerEvent, rect: DOMRect) => {
    const p = pick(e, true, rect);
    if (!p) return;
    const [x, z] = p, last = trail.at(-1)!;
    if (Math.hypot(x - last.x, z - last.z) < .001) return;
    if (Math.hypot(x - trail[0].x, z - trail[0].z) >= SHOVEL.gap) moved = true;
    shovel.to(x, z);
    trail.push({ t: e.timeStamp, x, z });
    if (trail.length > 60) trail.shift();
  };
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
    if (e.shiftKey || drag >= 0 || keys.size) return;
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
    const p = !e.button && fingers.size === 1 ? pick(e) : null;
    if (!p) {
      drag = -1;
      rig.hold(false);
      rig.point(0, 0);
      shovel.hide();
      wake();
      return;
    }
    drag = e.pointerId;
    moved = false;
    trail.length = 0;
    trail.push({ t: e.timeStamp, x: p[0], z: p[1] });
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
    if (drag >= 0) {
      const samples = e.getCoalescedEvents?.(), rect = canvas.getBoundingClientRect();
      if (samples?.length) for (const sample of samples) stroke(sample, rect);
      else stroke(e, rect);
    } else if (e.pointerType === 'mouse' && !keys.size) {
      lookAt(e);
      const p = pick(e);
      if (p) shovel.hover(...p); else shovel.leave();
    }
    wake();
  });
  const end = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    if (e.pointerId !== drag) return;
    if (e.type === 'pointerup') {
      stroke(e, canvas.getBoundingClientRect());
      if (moved) shovel.up(...pace(e.timeStamp));
      else {
        // A tap takes one short scoop away from the camera.
        camera.getWorldDirection(view);
        view.setY(0).normalize();
        shovel.to(shovel.x + view.x * .32, shovel.z + view.z * .32);
        shovel.up(view.x * 2, view.z * 2);
      }
    } else shovel.hide();
    drag = -1;
    rig.hold(false);
    wake();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
  canvas.addEventListener('pointerleave', () => { rig.point(0, 0); if (drag < 0 && !keys.size) { shovel.leave(); wake(); } });

  stage.addEventListener('keydown', e => {
    // Nobody shovels from inside the shop.
    if (!e.key.startsWith('Arrow') || e.ctrlKey || e.metaKey || e.altKey || inside(camera.position.x, camera.position.z)) return;
    e.preventDefault();
    // One hand holds the blade: the keys wait for the drag to end.
    if (fingers.size) return;
    if (!keys.size) { rig.hold(true); shovel.down(shovel.x, shovel.z); }
    keys.add(e.key);
    wake();
  });
  const release = () => { if (keys.size) { keys.clear(); rig.hold(false); shovel.up(); wake(); } };
  stage.addEventListener('keyup', e => {
    if (keys.size === 1 && keys.has(e.key)) release();
    else keys.delete(e.key);
  });
  stage.addEventListener('blur', release);
  window.addEventListener('blur', release);

  // Up runs away from the camera, along the ground.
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
