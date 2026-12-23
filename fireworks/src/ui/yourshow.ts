import { reduced } from '../../../shared/stim.js';
import { placeBarges } from '../world/barges.ts';
import { applyFX } from './dev.ts';
import { shellIcon } from './bar.ts';
import { game } from '../state.ts';
import { SHELL_LIST } from '../shells/patterns.ts';
import { VIEWS } from '../shells/fire.ts';
import { money } from '../shells/bill.ts';
import { billEl, camera, FX, FX_DEF, opts, orderEl, save, SU, ui, water } from '../main.ts';
import { draw, resize, stepView, wake } from '../loop.ts';
import { updateLights } from '../fx/lights.ts';
export const tileAt = (e: Event) => (e.target as Element | null)?.closest<HTMLElement>('.sgt-tile[data-value]') ?? null;
export const FX_GROUP: Record<string, string> = { 'Flare streak': 'Flare fade', 'Flare ghosts': 'Flare fade' };

export function drawOrder() {
  // The strip hides while a show plays.
  orderEl.hidden = game.order.length === 0 || !!game.show;
  orderEl.replaceChildren(...game.order.map((id, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.innerHTML = shellIcon(id);
    b.setAttribute('aria-label', SHELL_LIST.find(([v]) => v === id)![1]);
    b.addEventListener('click', () => setOrder(game.order.filter((_, k) => k !== i)));
    return b;
  }), Object.assign(document.createElement('button'), { type: 'button', textContent: '\u00d7', ariaLabel: 'Clear your show', onclick: () => setOrder([]) }));
}
export function setOrder(next: string[]) { game.order = next.slice(0, 12); save('order', game.order.join(',')); drawOrder(); }
export const holdEnd = () => { if (game.hold) clearTimeout(game.hold.timer); game.hold = null; };
/* ---------- end your show ---------- */
export const setDist = (v: number) => { opts.dist = v; save('dist', v); placeBarges(); draw(); };
export const setSmoke = (v: string) => { opts.smoke = v; save('smoke', v); SU.uSmokeK.value = v === 'thick' ? 1.15 : 0.75; };
export const setView = (v: string) => {
  opts.view = v; save('view', v);
  // A switch mid-ease starts from where the camera is now.
  game.viewFrom = { ...VIEWS[game.viewTo], y: camera.position.y, z: camera.position.z, hf: game.viewHf }; game.viewTo = v;
  game.viewT = reduced() ? 1 : 0;
  if (game.viewT === 1) { stepView(1); draw(); }
  wake();
};
export const setBill = (v: string) => { save('bill', v); billEl.hidden = v !== 'on'; game.shown = game.spent; billEl.textContent = money(game.spent); };
export const setWater = (v: string) => { water.material.uniforms.uRipple.value = v === 'ripple' ? 2 : 1; draw(); };
export const fxTouch = (k: string) => { applyFX(); if (k === 'bloomScale') resize(); updateLights(); draw(); };
export const fxChanged = () => Object.fromEntries(Object.entries(FX).filter(([k, v]) => v !== FX_DEF[k]));
// The bill sits 12 px under the top bar parts.
export const placeBill = () => { billEl.style.top = `${ui.cover().top + 12}px`; };
export const placeOrder = () => { orderEl.style.bottom = `${ui.cover().bottom + 10}px`; };
