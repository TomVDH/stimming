// What Claude's menus share: the side and series controls, stepping, and pointing.
import * as kit from './kit.js';
const { series, esc, w, hex } = kit;

export const mod = (a, n) => ((a % n) + n) % n;
export const fresh = () => ({ side: 'toys', roll: 'all', at: { toys: 'kaleido', vistas: 'window' } });
export const sides = (st) => w('data-side="toys"', st.side === 'toys', 'Toys') + '<span class="sl">/</span>' + w('data-side="vistas"', st.side === 'vistas', 'Vistas');
export const rolls = (st) => ['all', ...kit.seriesOf(st.side)].map((k) => w(`data-roll="${k}" title="${esc(series[k]?.name ?? 'All')}" aria-label="${esc(series[k]?.name ?? 'All')}"`, st.roll === k, k === 'all' ? 'All' : hex(k))).join('');
// Toys of one series stand together, in shelf order.
export const inOrder = (ids) => { const keys = Object.keys(series); return [...ids].sort((a, b) => keys.indexOf(kit.homeOf(a)) - keys.indexOf(kit.homeOf(b))); };
export const listOf = (st) => { const ids = inOrder(kit.rollIds(st.side, st.roll)); if (!ids.includes(st.at[st.side])) st.at[st.side] = ids[0]; return ids; };

export function onControls(root, st, signal, redraw) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-side], .w[data-roll]');
    if (!b) return;
    if (b.dataset.side) { st.side = b.dataset.side; st.roll = 'all'; } else st.roll = b.dataset.roll;
    redraw();
  }, { signal });
}
// The wheel, the arrow keys and a touch drag each give one step.
export function onStep(root, signal, step, { touch = 'x', size = 48 } = {}) {
  let sum = 0, last = 0, grab = null, moved = false;
  root.addEventListener('wheel', (e) => { e.preventDefault(); sum += e.deltaY || e.deltaX; if (Math.abs(sum) < 40 || e.timeStamp - last < 60) return; step(Math.sign(sum)); sum = 0; last = e.timeStamp; }, { signal, passive: false });
  addEventListener('keydown', (e) => { const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); step(by); } }, { signal });
  const at = (e) => touch === 'x' ? e.clientX : e.clientY;
  root.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { grab = at(e); moved = false; } }, { signal });
  root.addEventListener('pointermove', (e) => { if (grab === null || Math.abs(at(e) - grab) < size) return; step(at(e) < grab ? 1 : -1); grab = at(e); moved = true; }, { signal });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { grab = null; }, { signal });
  root.addEventListener('click', (e) => { if (moved && e.target.closest('a')) { e.preventDefault(); moved = false; } }, { signal });
}
// Calls fn(el) when a real pointer move or the focus reaches `sel`. A moving layout does not count.
export function onPoint(root, signal, sel, fn) {
  let x = -1, y = -1;
  root.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || (e.clientX === x && e.clientY === y)) return; x = e.clientX; y = e.clientY; const s = e.target.closest?.(sel); if (s) fn(s); }, { signal });
  root.addEventListener('focusin', (e) => { const s = e.target.closest(sel); if (s?.matches(':focus-visible')) fn(s); }, { signal });
}
export const title = (t, sub = '') => `<h1 class="ly-title">${esc(t)}</h1><div class="ly-sub">${sub}</div>`;
export const ticks = (c, draw) => { const d = Math.min(devicePixelRatio, 2), W = c.clientWidth, H = c.clientHeight, g = c.getContext('2d'); c.width = W * d; c.height = H * d; g.scale(d, d); draw(g, W, H); };
export const INK = (a) => `oklch(0.94 0.008 275 / ${a})`;
