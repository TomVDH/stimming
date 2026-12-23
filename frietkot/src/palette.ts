/* ---------- sauces and neon ---------- */
import * as THREE from 'three';
import { reduced } from '../../shared/stim.js';
import { type Vec3 } from './values.ts';
import { game } from './state.ts';
import { stage } from './main.ts';
export const SAUCES: { value: string; label: string; lch: Vec3 }[] = [
  { value: 'mayo', label: 'Mayonnaise', lch: [0.93, 0.05, 95] },
  { value: 'andalouse', label: 'Andalouse', lch: [0.72, 0.13, 50] },
  { value: 'samurai', label: 'Samurai', lch: [0.66, 0.17, 38] },
  { value: 'stoof', label: 'Stoofvlees', lch: [0.34, 0.06, 45] },
  { value: 'curry', label: 'Curry ketchup', lch: [0.5, 0.17, 28] },
  { value: 'tartaar', label: 'Tartaar', lch: [0.88, 0.04, 120] },
  { value: 'pickles', label: 'Pickles', lch: [0.78, 0.15, 92] },
];
// Each neon gas glows in its own colour.
export const NEON: Record<string, Vec3> = { red: [0.66, 0.24, 28], blue: [0.62, 0.17, 255], green: [0.8, 0.2, 145] };
// Weather sits on the bar. Its pick keeps the key it had as a Settings row.
export const WX_KEY = 'stimming.frietkot.weather';
export const WX_PICKS = [{ value: 'shift', label: 'Changing' }, { value: 'dry', label: 'Dry' }, { value: 'drizzle', label: 'Drizzle' }, { value: 'rain', label: 'Rain' }, { value: 'fog', label: 'Fog' }];
// The establishing title types on once the intro has gone, holds, then fades.
export const ESTABLISH = ['Vrijdagavond', "Op 't kerkplein"];
export function whenIntroGone(fn: () => void) {
  if (!document.querySelector('.intro')) return setTimeout(fn, 900);
  const mo = new MutationObserver(() => { if (!document.querySelector('.intro')) { mo.disconnect(); setTimeout(fn, 900); } });
  mo.observe(document.body, { childList: true, subtree: true });
}
export const V3 = (a: Vec3) => new THREE.Vector3(...a);

export const rnd = () => (game.seed = (game.seed * 16807) % 2147483647) / 2147483647;
export function establish() {
  const box = document.createElement('div');
  box.className = 'establish';
  box.setAttribute('aria-hidden', 'true');
  const lines = ESTABLISH.map((t, i) => { const p = document.createElement('p'); p.className = 'e' + (i + 1); box.append(p); return p; });
  stage.append(box);
  const cur = document.createElement('span');
  cur.className = 'cur';
  cur.textContent = '\u2588';
  const fade = () => setTimeout(() => { box.classList.add('out'); setTimeout(() => box.remove(), 1400); }, 3800);
  if (reduced()) { lines.forEach((p, i) => (p.textContent = ESTABLISH[i])); fade(); return; }
  let li = 0, ci = 0;
  const type = () => {
    const p = lines[li];
    p.textContent = ESTABLISH[li].slice(0, ++ci);
    p.append(cur);
    if (ci < ESTABLISH[li].length) return setTimeout(type, 70 + Math.random() * 50);
    if (++li < lines.length) { ci = 0; return setTimeout(type, 520); }
    setTimeout(() => cur.remove(), 1600);
    fade();
  };
  type();
}
