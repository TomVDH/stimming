// The small skip count beside each touch.
import { Vector3 } from 'three';
import { camera } from './scene/world.ts';
import { stage } from './setup.ts';

const layer = document.createElement('div');
layer.className = 'counts';
layer.setAttribute('aria-live', 'polite');
stage.append(layer);
const at = new Vector3();

// Far touches crowd together; closer than this in pixels, a number stays out.
const GAP = { x: 22, y: 15 };
let shown: { x: number; y: number; el: HTMLElement }[] = [];

export function showCount(x: number, z: number, text: string, last: boolean) {
  at.set(x, 0, z).project(camera);
  if (at.z > 1 || Math.abs(at.x) > 1) return;
  const px = (at.x + 1) / 2 * layer.clientWidth, py = (1 - at.y) / 2 * layer.clientHeight;
  shown = shown.filter(s => s.el.isConnected);
  const near = shown.filter(s => Math.abs(s.x - px) < GAP.x * (last ? 2 : 1) && Math.abs(s.y - py) < GAP.y);
  // The total wins its place; it clears the numbers under it.
  if (last) near.forEach(s => s.el.remove());
  else if (near.length) return;
  const el = document.createElement('span');
  el.textContent = text;
  if (last) el.className = 'last';
  el.style.left = `${px}px`;
  el.style.top = `${py}px`;
  el.addEventListener('animationend', () => el.remove());
  layer.append(el);
  shown.push({ x: px, y: py, el });
}
export function clearCounts() { layer.replaceChildren(); shown = []; }
