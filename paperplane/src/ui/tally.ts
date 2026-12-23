// The flight distance over the resting plane, and the longest one kept.
import { Vector3 } from 'three';
import type { Flight } from '../glide.ts';
import { camera } from '../scene/world.ts';
import { stage, TOY } from '../setup.ts';
import { state } from '../state.ts';

const BEST_KEY = `stimming.${TOY}.best`;
// Metres to one decimal, so a tie on screen is a tie here.
const round = (m: number) => Math.round(m * 10) / 10;
let best = (() => { try { return Math.max(0, +(localStorage.getItem(BEST_KEY) ?? '') || 0); } catch { return 0; } })();

const box = document.createElement('div');
box.className = 'tally';
box.setAttribute('role', 'status');
const now = document.createElement('div'), top = document.createElement('div');
now.className = 'tally-now';
top.className = 'tally-best';
box.append(now, top);
stage.append(box);

// The flight already counted.
let counted: Flight | null = null;
function count(p: Flight) {
  counted = p;
  const m = round(p.dist);
  // The first flight sets the mark; it beats nothing.
  now.classList.toggle('record', best > 0 && m > best);
  if (m > best) {
    best = m;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* storage is optional */ }
  }
  now.textContent = `${m.toFixed(1)} m`;
  top.textContent = `Best ${best.toFixed(1)} m`;
}

const at = new Vector3();
// Metres from the plane's centre up to the label.
const LIFT = 0.9;
/** Shows the label over a plane at rest; hides it at all other times. */
export function placeTally() {
  const p = state.flight;
  if (p?.phase !== 'rest') {
    if (counted) { counted = null; now.textContent = top.textContent = ''; }
    return;
  }
  if (p !== counted) count(p);
  at.set(p.x, p.y + LIFT, p.z).project(camera);
  const w = stage.clientWidth, h = stage.clientHeight;
  // The label stays whole on a narrow stage.
  const half = box.offsetWidth / 2 + 12;
  box.style.left = `${Math.max(half, Math.min(w - half, (at.x + 1) / 2 * w))}px`;
  box.style.top = `${(1 - at.y) / 2 * h}px`;
}
