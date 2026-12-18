// Input: pointer, touch, keys and gamepad turn into aim, nudge, distance and spray.
// Press and drag sprays; right drag or two fingers move the drone dry.
import { Vector3 } from 'three';
import { edgeDrift } from './layout.js';

const NUDGE = 2;
// Metres per second at the very edge.
const EDGE = 2.2;
const DIST_STEP = 0.25;
const DEAD = 0.15;
const KEYS = { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1],
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

/**
 * @param {HTMLCanvasElement} canvas
 * @param {import('three').PerspectiveCamera} camera
 * @param {{ aim: (x: number, y: number) => void, nudge: (dx: number, dy: number) => void,
 *   drag: (dxPx: number, dyPx: number) => void,
 *   dist: (dm: number) => void, wake: () => void }} on
 */
export function createInput(canvas, camera, on) {
  const ptrs = new Map();
  const held = new Set();
  // The last pointer centre: a drag moves by its change, not by re-aiming.
  let last = null;
  // Drag speed in px/s, smoothed; a fast release flicks the drone on.
  let fv = [0, 0], fT = 0;
  let mode = null, pinch = 0, padSpray = false, padBtn = [false, false], padLive = false;
  const v = new Vector3();

  // The point on the wall plane under a screen point; off the wall is fine, the pilot clamps.
  function toWall(cx, cy) {
    const r = canvas.getBoundingClientRect();
    v.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1, 0.5).unproject(camera);
    v.sub(camera.position);
    if (v.z >= -1e-6) return null;
    const t = -camera.position.z / v.z;
    return [camera.position.x + v.x * t, camera.position.y + v.y * t];
  }
  const mid = () => {
    let x = 0, y = 0;
    for (const p of ptrs.values()) { x += p.x; y += p.y; }
    return [x / ptrs.size, y / ptrs.size];
  };
  const spread = () => {
    const [a, b] = [...ptrs.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  function aimAt(cx, cy) {
    const w = toWall(cx, cy);
    if (w) on.aim(w[0], w[1]);
  }

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size >= 2) { mode = 'move'; pinch = spread(); }
    else mode = e.button === 2 ? 'move' : 'spray';
    last = mid();
    fv = [0, 0]; fT = performance.now();
    // The first press stops any coast and aims at the wall under the pointer.
    if (ptrs.size === 1) { on.hold?.(); aimAt(last[0], last[1]); }
    on.wake();
  });
  canvas.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size >= 2) {
      // A pinch steps the distance: spread fingers come closer to the wall.
      const s = spread();
      if (Math.abs(s - pinch) > 40) { on.dist(s > pinch ? -DIST_STEP : DIST_STEP); pinch = s; }
    }
    // The camera trails the drone: re-aiming each move made the target jump.
    const m = mid();
    if (last) {
      on.drag(m[0] - last[0], m[1] - last[1]);
      const now = performance.now(), dt = Math.max(1, now - fT) / 1000;
      const k = Math.min(1, dt / 0.05);
      fv = [fv[0] + ((m[0] - last[0]) / dt - fv[0]) * k, fv[1] + ((m[1] - last[1]) / dt - fv[1]) * k];
      fT = now;
    }
    last = m;
    on.wake();
  });
  const up = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    // A release mid-swipe flicks the drone on; a stopped finger does not.
    if (!ptrs.size && performance.now() - fT < 60 && Math.hypot(fv[0], fv[1]) > 500) on.fling?.(fv[0], fv[1]);
    last = ptrs.size ? mid() : null;
    if (!ptrs.size) mode = null;
    on.wake();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    on.dist(e.deltaY > 0 ? DIST_STEP : -DIST_STEP);
    on.wake();
  }, { passive: false });

  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement) return;
    if (KEYS[e.code] || e.code === 'Space') { held.add(e.code); e.preventDefault(); }
    if (e.code === 'KeyQ') on.dist(-DIST_STEP);
    if (e.code === 'KeyE') on.dist(DIST_STEP);
    on.wake();
  });
  addEventListener('keyup', e => { held.delete(e.code); });

  function releaseAll() {
    ptrs.clear(); held.clear(); last = null;
    mode = null; padSpray = false;
  }
  addEventListener('blur', releaseAll);

  return {
    /** @returns {{ spray: boolean }} */
    read(dt) {
      let dx = 0, dy = 0;
      for (const k of held) if (KEYS[k]) { dx += KEYS[k][0]; dy += KEYS[k][1]; }
      const pad = navigator.getGamepads?.()[0];
      padLive = false;
      if (pad) {
        const ax = Math.abs(pad.axes[0]) > DEAD ? pad.axes[0] : 0, ay = Math.abs(pad.axes[1]) > DEAD ? pad.axes[1] : 0;
        dx += ax; dy -= ay;
        padSpray = (pad.buttons[7]?.value ?? 0) > 0.3;
        // Bumpers step the distance once per press.
        for (const [i, s] of [[4, -1], [5, 1]]) {
          const b = !!pad.buttons[i]?.pressed, j = i - 4;
          if (b && !padBtn[j]) on.dist(s * DIST_STEP);
          padBtn[j] = b;
        }
        padLive = !!(ax || ay || padSpray || padBtn[0] || padBtn[1]);
      }
      if (dx || dy) on.nudge(dx * NUDGE * dt, dy * NUDGE * dt);
      // One finger held near the edge glides the drone on past it.
      if (ptrs.size === 1) {
        const r = canvas.getBoundingClientRect(), [p] = ptrs.values();
        const [ex, ey] = edgeDrift(p.x - r.left, p.y - r.top, r.width, r.height);
        if (ex || ey) on.nudge(ex * EDGE * dt, ey * EDGE * dt);
      }
      return { spray: mode === 'spray' || held.has('Space') || padSpray };
    },
    releaseAll,
    busy() { return ptrs.size > 0 || held.size > 0 || padLive; }
  };
}
