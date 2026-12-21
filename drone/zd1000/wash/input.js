// Input: pointer, touch, keys and gamepad turn into a point, nudge, distance and spray.
// Left hold or one finger sprays at the pointer; right hold flies there dry.
// Two fingers drag the drone dry and pinch its distance.
import { Vector3 } from 'three';

const NUDGE = 2;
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
  // The last two-finger centre: that drag moves by its change.
  let last = null;
  // The mouse over the canvas, pressed or not, in client pixels.
  let hover = null, attention = 0;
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
  canvas.addEventListener('pointerdown', e => {
    attention = 1.6;
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size >= 2) { mode = 'move'; pinch = spread(); last = mid(); }
    else mode = e.button === 2 ? 'fly' : 'spray';
    if (e.pointerType === 'mouse') hover = [e.clientX, e.clientY];
    on.wake();
  });
  canvas.addEventListener('pointermove', e => {
    attention = 1.6;
    if (e.pointerType === 'mouse') hover = [e.clientX, e.clientY];
    const p = ptrs.get(e.pointerId);
    if (!p) { if (hover) on.wake(); return; }
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size >= 2) {
      // A pinch steps the distance: spread fingers come closer to the wall.
      const s = spread();
      if (Math.abs(s - pinch) > 40) { on.dist(s > pinch ? -DIST_STEP : DIST_STEP); pinch = s; }
      const m = mid();
      if (last) on.drag(m[0] - last[0], m[1] - last[1]);
      last = m;
    }
    on.wake();
  });
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !ptrs.size) hover = null; });
  const up = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    // Two fingers down to one: the drone holds, no spray starts.
    if (ptrs.size === 1 && mode === 'move') mode = 'held';
    last = null;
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
    if (e.key === 'Shift') held.add(e.code);
    if (e.code === 'KeyQ') on.dist(-DIST_STEP);
    if (e.code === 'KeyE') on.dist(DIST_STEP);
    on.wake();
  });
  addEventListener('keyup', e => { held.delete(e.code); });

  function releaseAll() {
    ptrs.clear(); held.clear(); last = null; hover = null; attention = 0;
    mode = null; padSpray = false;
  }
  addEventListener('blur', releaseAll);

  return {
    read(dt) {
      attention = Math.max(0, attention - dt);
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
      const precision = held.has('ShiftLeft') || held.has('ShiftRight');
      const step = NUDGE * dt * (precision ? 0.3 : 1);
      if (dx || dy) on.nudge(dx * step, dy * step);
      // One pointer steers: it names the wall point under it each frame.
      const steer = ptrs.size === 1 && (mode === 'spray' || mode === 'fly');
      const [p] = ptrs.values();
      const at = steer ? toWall(p.x, p.y) : null;
      return {
        watching: attention > 0,
        precision,
        spray: mode === 'spray' || held.has('Space') || padSpray,
        /** The wall point the pointer steers to, or null. */
        at,
        /** The wall point under the mouse, pressed or not, or null. */
        hover: hover ? toWall(hover[0], hover[1]) : null
      };
    },
    releaseAll,
    busy() { return ptrs.size > 0 || held.size > 0 || padLive; }
  };
}
