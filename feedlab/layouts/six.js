// 19: six up. Six large pictures at a time; the wheel feeds the next six in from below.
import * as kit from './kit.js';
import { mod, fresh, top, fill, listOf, onControls, onStep, onPoint, name, title, inOrder, REST } from './mine.js';
const { toys, esc, mark, foot } = kit;
const st = fresh();
const six = (ids) => `<div class="c19-six">${ids.map((id) => `<a class="c19-shot" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.stillOf(id)}" alt="" draggable="false"><span class="c19-lab"><img src="${kit.iconOf(id)}" alt=""><b>${esc(toys[id].name)}</b></span></a>`).join('')}</div>`;

function menu(root, signal) {
  root.innerHTML = `${top()}<div class="c19-win"></div><nav class="c19-rail" aria-label="Pages"></nav>`;
  const low = kit.phone(), win = root.querySelector('.c19-win'), rail = root.querySelector('.c19-rail');
  let ids, page = -1, run = null;
  const hold = (id) => {
    st.at[st.side] = id; const box = win.lastElementChild; let el;
    for (const s of box.children) { const on = s.dataset.id === id; s.classList.toggle('is-held', on); if (on) el = s; }
    win.querySelector('.c19-name')?.remove(); el.insertAdjacentHTML('beforeend', `<div class="mn-name c19-name">${name(id)}</div>`); kit.fitLine(el.querySelector('.ly-title'), el.clientWidth * (low ? 0.98 : 0.94), low ? 30 : 92);
  };
  // The new six push the old six out at the top.
  const show = (n, id) => {
    const pages = Math.ceil(ids.length / 6), by = page < 0 ? 0 : n - page || 0, was = win.lastElementChild; page = mod(n, pages); const list = ids.slice(page * 6, page * 6 + 6);
    run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true }); while (win.children.length > 1) win.firstElementChild.remove(); win.lastElementChild?.style.removeProperty('transform');
    win.insertAdjacentHTML('beforeend', six(list)); const box = win.lastElementChild; hold(id ?? (by < 0 ? list.at(-1) : list[0]));
    [...rail.children].forEach((b, i) => b.setAttribute('aria-pressed', i === page));
    if (!by || !was) { was?.remove(); return; }
    const d = Math.sign(by); box.dataset.noDeal = ''; kit.play(234, (k) => { const e = 1 - (1 - k) ** 2; was.style.transform = `translateY(${-d * e * 100}%)`; box.style.transform = k === 1 ? '' : `translateY(${d * (1 - e) * 100}%)`; if (k === 1) was.remove(); }, run.signal);
  };
  const deal = () => { ids = listOf(st); fill(root, st); page = -1; win.replaceChildren(); const pages = Math.ceil(ids.length / 6); rail.innerHTML = pages > 1 ? Array.from({ length: pages }, (_, i) => `<button type="button" data-to="${i}" aria-label="Page ${i + 1}" aria-pressed="false"><i></i></button>`).join('') : ''; const id = st.at[st.side]; show(Math.floor(ids.indexOf(id) / 6), id); };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by, from) => { if (from !== 'key') return ids.length > 6 && show(page + by); const i = mod(ids.indexOf(st.at[st.side]) + by, ids.length), p = Math.floor(i / 6); if (p === page) hold(ids[i]); else show(page + by, ids[i]); }, { touch: 'y', size: 70 });
  onPoint(root, signal, '.c19-shot', (el) => { if (el.dataset.id !== st.at[st.side] && el.parentElement === win.lastElementChild) hold(el.dataset.id); });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-to]'); if (b && +b.dataset.to !== page) show(+b.dataset.to); const s = low && e.target.closest('.c19-shot'); if (s && !s.classList.contains('is-held')) { e.preventDefault(); hold(s.dataset.id); } }, { signal });
}
function annex(root, toy) {
  const parts = kit.annexParts(toy), low = kit.phone();
  root.classList.toggle('is-bare', !parts.length);
  // The page keeps the menu's three columns. The name takes one whole box.
  root.innerHTML = `<main class="c19-page"><header>${kit.back(toy)}<div>${title(toys[toy].name, kit.nameParts(toy))}</div></header><div class="c19-shotbox"><img src="${kit.wideOf(toy)}" alt=""></div>${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}</main>${foot()}`;
  const h = root.querySelector('header'); kit.fitLine(root.querySelector('.ly-title'), h.clientWidth - (low ? 40 : 56), low ? 60 : 130);
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone(), first = ids.filter((id) => !kit.isVista(id)).slice(0, 6);
  root.innerHTML = `<div class="c19-cred"><aside><div class="c19-card"><header>${mark()}</header>${title('Attributions', `<span>${REST}</span>`)}</div><div class="c19-used"></div></aside><main><div class="rd">${kit.statement}</div><div class="mn-list">${kit.kinds.map(kit.sourceList).join('')}</div>${foot()}</main></div>`;
  const used = root.querySelector('.c19-used'), sub = root.querySelector('.ly-sub span'); kit.fitLine(root.querySelector('.ly-title'), root.querySelector('.c19-card').clientWidth - (low ? 40 : 56), low ? 56 : 130);
  // The pictures of a source's toys fill the box, large when they are few.
  const show = (list) => { const W = used.clientWidth, H = used.clientHeight; let c = 1; while (Math.ceil(list.length / c) * (W / c) > H * 1.25) c++; used.style.gridTemplateColumns = `repeat(${c}, minmax(0, 1fr))`; used.innerHTML = list.map((id) => `<a href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.stillOf(id)}" alt="" draggable="false"></a>`).join(''); };
  show(first); let was = null;
  kit.pointAtSources(root, signal, (r) => { if (r === was) return; was = r; const list = r ? ids.filter((id) => r.ids.has(id)) : first; show(list); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c19', name: 'Six up', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
