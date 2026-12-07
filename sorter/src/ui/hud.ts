// On the stage: the run and best, a mark at each cage, the jam tags.
import { Vector3 } from 'three';
import { reduced } from '../../../shared/stim.js';
import { state } from '../state.ts';
import { stage, TOY } from '../setup.ts';
import { camera } from '../scene/world.ts';
import { CAGES } from '../scene/cages.ts';
import { GATES } from '../scene/gates.ts';

const BEST_KEY = `stimming.${TOY}.best`;
try { state.best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { /* storage is optional */ }

const div = (cls: string) => {
  const d = document.createElement('div');
  d.className = cls;
  return d;
};
const tally = div('so-tally');
tally.setAttribute('role', 'status');
const run = div('run'), best = div('best');
tally.append(run, best);
const tags = [0, 1].map(() => {
  const t = div('so-jam');
  t.textContent = 'Jam · tap';
  t.setAttribute('role', 'status');
  t.hidden = true;
  return t;
});
stage.append(tally, ...tags);

// Plays a CSS animation again from its start.
function again(el: HTMLElement, cls: string) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

// Writes the run, and keeps a new best.
let shown = 0;
export function showTally() {
  const n = state.world.run;
  if (n > state.best) {
    state.best = n;
    try { localStorage.setItem(BEST_KEY, String(n)); } catch { /* storage is optional */ }
    again(best, 'new');
  }
  run.textContent = `In a row ${n}`;
  best.textContent = `Best ${state.best}`;
  if (n === 0 && shown > 0) again(run, 'broke');
  else if (n > shown) again(run, 'up');
  shown = n;
}

const at = new Vector3();
// Puts an element over a point of the scene.
function place(el: HTMLElement, x: number, y: number, z: number) {
  at.set(x, y, z).project(camera);
  el.style.left = `${(at.x + 1) * 50}%`;
  el.style.top = `${(1 - at.y) * 50}%`;
}

const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
// A mark rises from a cage: a tick and the run, or a cross.
export function mark(cage: number, right: boolean, count: number) {
  const m = div(right ? 'so-mark' : 'so-mark wrong');
  m.innerHTML = right ? `${TICK}<span>${count}</span>` : CROSS;
  place(m, CAGES[cage].x, 1.5, CAGES[cage].z);
  if (reduced()) m.classList.add('still');
  stage.append(m);
  // A timer, since reduced motion cuts every animation short.
  setTimeout(() => m.remove(), 1100);
}
export function clearMarks() {
  for (const m of stage.querySelectorAll('.so-mark')) m.remove();
}

export function showTags() {
  tags.forEach((t, g) => {
    t.hidden = state.world.jam[g] === null;
    // The tag sits beside the pivot, clear of the boxes.
    if (!t.hidden) place(t, -GATES[g].side * 1.55, 1.2, GATES[g].at.z - 0.5);
  });
}

showTally();
