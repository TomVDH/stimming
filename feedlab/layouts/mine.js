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
// The wheel, the arrow keys and a touch drag each give one step(by, from).
export function onStep(root, signal, step, { touch = 'x', size = 48 } = {}) {
  let sum = 0, last = 0, grab = null, moved = false;
  root.addEventListener('wheel', (e) => { e.preventDefault(); sum += e.deltaY || e.deltaX; if (Math.abs(sum) < 40 || e.timeStamp - last < 60) return; step(Math.sign(sum), 'wheel'); sum = 0; last = e.timeStamp; }, { signal, passive: false });
  addEventListener('keydown', (e) => { const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); step(by, 'key'); } }, { signal });
  const at = (e) => touch === 'x' ? e.clientX : e.clientY;
  root.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { grab = at(e); moved = false; } }, { signal });
  root.addEventListener('pointermove', (e) => { if (grab === null || Math.abs(at(e) - grab) < size) return; step(at(e) < grab ? 1 : -1, 'touch'); grab = at(e); moved = true; }, { signal });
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
// The wordmark, the sides and the series in one row; fill(root, st) writes the controls again.
export const top = () => `<header class="mn-top">${kit.mark()}<div class="bar mn-sides"></div><div class="bar mn-rolls"></div></header>`;
export const fill = (root, st) => { root.querySelector('.mn-sides').innerHTML = sides(st); root.querySelector('.mn-rolls').innerHTML = rolls(st); };
// The name in hand: a white title with its line in white under it.
export const name = (id, more = '') => title(kit.toys[id].name, more || `<span>${esc(kit.toys[id].tag)}</span>`);
export const REST = 'Point at a source to see its toys.';
// Shows a new picture as a new image, so its entrance runs again.
export const picture = (a, id) => { const img = new Image(); img.src = kit.stillOf(id); img.alt = ''; img.draggable = false; a.replaceChildren(img); a.href = kit.page(id); a.setAttribute('aria-label', kit.toys[id].name); };
export const next = (ids, id, by) => ids[mod(ids.indexOf(id) + by, ids.length)];
// Tells cb(i) which part of the page is read now.
export const reading = (parts, signal, cb) => { let at = -1; const look = () => { let n = 0; parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * 0.5) n = i; }); if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 4) n = parts.length - 1; if (n !== at) cb(at = n); }; addEventListener('scroll', look, { signal, passive: true }); look(); };
