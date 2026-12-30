// 14: the loupe. A grid of every toy; its rows and columns grow at the toy in hand.
import * as kit from './kit.js';
import { fresh, top, fill, listOf, onControls, onStep, onPoint, name, title, picture, next, inOrder, REST } from './mine.js';
const { toys, esc, mark, foot } = kit;
const st = fresh();

function menu(root, signal) {
  root.innerHTML = `${top()}<nav class="c14-grid"></nav><div class="mn-name c14-name"></div>`;
  const low = kit.phone(), grid = root.querySelector('.c14-grid'), say = root.querySelector('.c14-name'), lens = document.createElement('span');
  lens.className = 'mn-pic c14-lens'; let ids, cols, rows;
  const hold = (id) => {
    st.at[st.side] = id; const i = ids.indexOf(id), c = i % cols, r = Math.floor(i / cols), W = grid.clientWidth, H = grid.clientHeight;
    const side = Math.min(low ? W * 0.62 : W * 0.4, H * (low ? 0.42 : 0.62)), near = low ? 1 : 1.5;
    // The cell in hand takes `side` px; its neighbours stay a little larger than the rest.
    const tracks = (n, at, room) => { const parts = Array.from({ length: n }, (_, k) => Math.abs(k - at) === 1 ? near : 1), rest = parts.reduce((a, b) => a + b, 0) - 1, one = (room - side) / rest; return parts.map((v, k) => `${(k === at ? side : v * one).toFixed(2)}fr`); };
    const cx = tracks(cols, c, W), cy = tracks(rows, r, H);
    grid.style.gridTemplateColumns = cx.join(' '); grid.style.gridTemplateRows = cy.join(' ');
    for (const el of grid.children) el.classList.toggle('is-held', el.dataset.id === id);
    const a = grid.children[i]; picture(lens, id); a.append(lens);
    say.innerHTML = name(id); kit.fitLine(say.firstChild, low ? W * 0.86 : side * 1.24, low ? 44 : 118);
    const x = cx.slice(0, c).reduce((s, v) => s + parseFloat(v), 0), y = cy.slice(0, r + 1).reduce((s, v) => s + parseFloat(v), 0);
    // The name stands on the foot of the picture, and stays on the page.
    say.style.left = `${Math.max(low ? 0 : 12, Math.min(W - say.offsetWidth - (low ? 0 : 12), x - (low ? 0 : 34)))}px`; say.style.top = `${grid.offsetTop + y - say.offsetHeight - (low ? 8 : 18)}px`;
  };
  const deal = () => {
    ids = listOf(st); fill(root, st); const W = root.clientWidth, H = innerHeight - 46 - grid.offsetTop, n = ids.length;
    let best = null; for (let c = 1; c <= (low ? 6 : 15); c++) { const r = Math.ceil(n / c), bad = Math.abs(Math.log((W / c) / (H / r))) * 2 + (c * r - n) * 0.16; if (!best || bad < best.bad) best = { c, r, bad }; }
    cols = best.c; rows = best.r; grid.style.height = `${H}px`; lens.remove();
    grid.innerHTML = ids.map((id) => `<a class="c14-cell mn-toy" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`).join('');
    hold(st.at[st.side]);
  };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(next(ids, st.at[st.side], by)), { size: 9999 });
  onPoint(root, signal, '.c14-cell', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
  // On a phone the finger is the loupe: it slides over the grid.
  let slid = false; const under = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.c14-cell'); if (el && el.dataset.id !== st.at[st.side]) { hold(el.dataset.id); return true; } return false; };
  grid.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { slid = under(e); grid.setPointerCapture?.(e.pointerId); } }, { signal });
  grid.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' && under(e)) slid = true; }, { signal });
  grid.addEventListener('click', (e) => { if (slid) { e.preventDefault(); slid = false; } }, { signal });
}
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy), low = kit.phone();
  root.classList.toggle('is-bare', !parts.length);
  // One screen. Every part is a row with a large head, and the row in hand opens.
  root.innerHTML = `<header class="c14-head"><div>${kit.back(toy)}<div class="mn-name">${title(toys[toy].name, kit.nameParts(toy))}</div></div><img src="${kit.wideOf(toy)}" alt=""></header>${parts.length ? `<main class="c14-rows">${parts.map((p, i) => `<section class="c14-row${i ? '' : ' is-open'}" data-row="${i}"><h2><button type="button" aria-expanded="${!i}">${p.head}</button></h2><div class="c14-fold"><div>${p.html}</div></div></section>`).join('')}</main>` : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth * 0.5, low ? 54 : 140);
  const open = (row) => { if (!row || row.classList.contains('is-open')) return; root.querySelectorAll('.c14-row').forEach((r) => { r.classList.toggle('is-open', r === row); r.querySelector('button').setAttribute('aria-expanded', r === row); }); };
  root.addEventListener('click', (e) => { if (e.target.closest('.c14-row h2 button')) open(e.target.closest('.c14-row')); }, { signal });
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone();
  // One row of every toy. The toys of a source grow, and the others make room.
  root.innerHTML = `<header class="mn-top">${mark()}</header><nav class="c14-line">${ids.map((id) => `<a class="c14-cell mn-toy" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`).join('')}</nav><div class="mn-name c14-cn">${title('Attributions', `<span>${REST}</span>`)}</div><main class="c14-cred"><div class="rd c14-state">${kit.statement}</div><div class="mn-list c14-list">${kit.kinds.map(kit.sourceList).join('')}</div></main>${foot()}`;
  const line = root.querySelector('.c14-line'), cells = [...line.children], sub = root.querySelector('.ly-sub span');
  const size = (set) => { const n = low ? 0 : set.size && set.size < 40 ? Math.min(9, 60 / set.size + 2.4) : 1; line.style.gridTemplateColumns = low ? '' : cells.map((c) => `${set.has(c.dataset.id) ? n : 1}fr`).join(' '); };
  size(new Set()); kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth - 88, low ? 50 : 190);
  kit.pointAtSources(root, signal, (r) => { const set = r?.ids ?? new Set(); size(set); line.classList.toggle('mn-dim', !!set.size); cells.forEach((c) => { c.classList.toggle('is-lit', set.has(c.dataset.id)); c.hidden = low && set.size > 0 && !set.has(c.dataset.id); }); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c14', name: 'Loupe', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
