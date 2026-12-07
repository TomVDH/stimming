// Zoom and look around: the wheel or a pinch zooms about the pointer, a drag pans.
// Keys: + and - zoom about the centre, 0 goes back to the set view.
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { canvas } from '../setup.ts';
import { camera, panBy, zoomBy, zoomHome } from '../view.ts';
import { redraw, wake } from '../loop.ts';

const ray = new Raycaster(), ndc = new Vector2(), hit = new Vector3();
const ground = new Plane(new Vector3(0, 1, 0), 0);
// The ground point under a screen point, or null above the horizon.
function groundAt(x: number, y: number): [number, number] | null {
  const r = canvas.getBoundingClientRect();
  ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(ground, hit) ? [hit.x, hit.z] : null;
}
const nudge = () => { wake(); redraw(); };

// A wheel notch of about 100 zooms by about a sixth.
const WHEEL = 0.0015;
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const g = groundAt(e.clientX, e.clientY);
  zoomBy(Math.exp(-e.deltaY * WHEEL * (e.deltaMode === 1 ? 33 : 1)), g?.[0], g?.[1]);
  nudge();
}, { passive: false });

// Pointers on the canvas: one drags, two pinch.
const pts = new Map<number, { x: number; y: number }>();
let pinch = 0;
canvas.addEventListener('pointerdown', e => {
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.setPointerCapture?.(e.pointerId);
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId);
  if (!p) return;
  if (pts.size === 1) {
    const from = groundAt(p.x, p.y), to = groundAt(e.clientX, e.clientY);
    if (from && to) { panBy(from[0] - to[0], from[1] - to[1]); nudge(); }
  }
  p.x = e.clientX; p.y = e.clientY;
  if (pts.size === 2) {
    const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch > 0 && d > 0) {
      const g = groundAt((a.x + b.x) / 2, (a.y + b.y) / 2);
      zoomBy(d / pinch, g?.[0], g?.[1]);
      nudge();
    }
    pinch = d;
  }
});
const lift = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; };
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);

const STEP = 1.4;
window.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest?.('input, textarea, select')) return;
  if (e.key === '+' || e.key === '=') zoomBy(STEP);
  else if (e.key === '-' || e.key === '_') zoomBy(1 / STEP);
  else if (e.key === '0') zoomHome();
  else return;
  nudge();
});
