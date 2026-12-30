// The frame that Claude's directions 49 to 63 share. Each direction brings its own stage.
import * as kit from './kit.js';
import { fresh, top, fill, listOf, onControls, onStep, onPoint, name, title, inOrder, next, REST } from './mine.js';
const { toys, esc, mark, foot } = kit;
export const all = inOrder(kit.shelf);
export const toy = (id, cls = 'mn-toy') => `<a class="${cls}" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`;
export const shot = (id, cls = 'mn-pic') => `<a class="${cls}" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.stillOf(id)}" alt="" draggable="false"></a>`;
export const inkOf = (id) => { const a = toys[id].accent; return a.includes('gradient(') ? a : `linear-gradient(${a}, ${a})`; };
export const named = (box, id, room, cap) => { box.innerHTML = name(id); kit.fitLine(box.querySelector('.ly-title'), room, cap); };
// Marks the toy in hand in a set, and keeps it on view in a set that scrolls.
export const mark1 = (set, id) => { for (const s of set.querySelectorAll('[data-id]')) { const on = s.dataset.id === id; s.classList.toggle('is-held', on); if (on && (set.scrollWidth > set.clientWidth + 2)) set.scrollLeft = s.offsetLeft - set.clientWidth / 2; } };
// The number of columns that fills a W x H box with n cells, w / h = ratio.
export const cols = (n, W, H, ratio = 1) => { let c = 1; while (Math.ceil(n / c) * (W / c) / ratio > H) c++; return c; };

// A menu: `html` is the stage, set(ids) draws the toys, hold(id, by) shows one.
export function menu(root, signal, st, { html, set, hold, sel = '.mn-toy', step, touch = 'x', wheel = true }) {
  root.innerHTML = top() + html; const low = kit.phone(); let ids;
  const go = (id, by = 0) => { st.at[st.side] = id; hold(id, by, ids); };
  const deal = () => { ids = listOf(st); fill(root, st); set?.(ids); go(st.at[st.side]); };
  deal(); onControls(root, st, signal, deal);
  if (wheel) onStep(root, signal, step ? (by) => { const id = step(by, ids, st.at[st.side]); if (id) go(id, by); } : (by) => go(next(ids, st.at[st.side], by), by), { touch });
  if (sel) onPoint(root, signal, sel, (el) => { if (el.dataset.id !== st.at[st.side]) go(el.dataset.id); });
  // On a touch screen the first tap takes a toy in hand.
  if (sel) root.addEventListener('click', (e) => { const s = low && e.target.closest(sel); if (s && s.dataset.id !== st.at[st.side]) { e.preventDefault(); go(s.dataset.id); } }, { signal });
  return { go, deal, get ids() { return ids; }, get id() { return st.at[st.side]; } };
}
// An annex: a stage, the name, then the parts. `room` is the free width of the name.
export function annex(root, id, { stage = shot(id, 'mn-pic lt-pic'), part = kit.partHtml, cap = 150, low = 70 } = {}) {
  const parts = kit.annexParts(id); root.classList.toggle('is-bare', !parts.length);
  root.innerHTML = `<div class="lt-annex"><div class="lt-stage" data-movie>${stage}</div><header class="lt-head">${kit.back(id)}<div class="lt-name">${title(toys[id].name, kit.nameParts(id))}</div></header><main class="lt-main">${parts.length ? parts.map(part).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}</main>${foot()}</div>`;
  fit(root, kit.phone() ? low : cap); return parts;
}
export const fit = (root, cap) => { const t = root.querySelector('.ly-title'), box = t.parentElement; kit.fitLine(t, box.clientWidth, cap); };
// Attributions: a stage for the toys of the source in hand. show(list, source) draws it.
export function credits(root, signal, { show, cap = 130, low = 64, list = kit.sourceList, rest = all } = {}) {
  root.innerHTML = `<div class="lt-cred"><header class="lt-head">${mark()}<div class="lt-name">${title('Attributions', `<span>${REST}</span>`)}</div></header><div class="lt-stage" data-no-deal></div><main class="lt-main"><div class="rd">${kit.statement}</div><div class="mn-list">${kit.kinds.map(list).join('')}</div></main>${foot()}</div>`;
  fit(root, kit.phone() ? low : cap);
  const stage = root.querySelector('.lt-stage'), sub = root.querySelector('.ly-sub span'); let was;
  const light = (r) => { if (r === was) return; was = r; show(stage, r?.ids.size ? all.filter((id) => r.ids.has(id)) : rest, r); sub.textContent = r ? r.used.join(', ') : REST; };
  light(null); kit.pointAtSources(root, signal, light);
}
// The plain stage: a grid that fills its box, large when the toys are few.
export const fillWith = (one = toy, ratio = 1, max = 99) => (stage, list) => { const l = list.slice(0, max), H = stage.clientHeight, c = cols(l.length, stage.clientWidth, H, ratio), h = H / Math.ceil(l.length / c); stage.style.gridTemplate = `repeat(${Math.ceil(l.length / c)}, ${h}px) / repeat(${c}, minmax(0, ${h * ratio}px))`; stage.innerHTML = l.map((id) => one(id)).join(''); };
export const make = (key, name, { menu: m, annex: a, credits: c }) => { const st = fresh(); return { key, name, by: 'Claude', draw({ root, page, toy: t, signal }) { if (page === 'menu') m(root, signal, st); else if (page === 'annex') a(root, t, signal); else c(root, signal); } }; };
