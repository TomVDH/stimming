// 5: every toy is a full-height slice of its own picture, side by side. The one in hand opens.
import * as kit from './kit.js';
import { fresh, sides, rolls, listOf, onControls, onStep, onPoint, title, inOrder } from './mine.js';
const { toys, series, esc, hex, mark, foot } = kit;
const st = fresh();
const spine = (id, brk) => `<a class="c5-sp${brk ? ' is-first' : ''}" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.stillOf(id)}" alt="" draggable="false"></a>`;
const row = (ids) => ids.map((id, i) => spine(id, i && kit.homeOf(id) !== kit.homeOf(ids[i - 1]))).join('');

function menu(root, signal) {
  root.innerHTML = `<header class="c5-top">${mark()}<div class="c5-ctl"><div class="bar c5-sides"></div><div class="bar c5-rolls"></div></div></header><div class="c5-row"></div><div class="c5-name"></div>`;
  const box = root.querySelector('.c5-row'), name = root.querySelector('.c5-name'), low = kit.phone();
  let ids;
  const hold = (id) => {
    st.at[st.side] = id;
    const n = ids.indexOf(id), els = [...box.children], open = low ? 270 : Math.min(box.clientHeight, box.clientWidth * 0.5);
    els.forEach((el) => el.classList.toggle('is-held', el.dataset.id === id));
    // The open width is known, so the name can go to its place at once.
    const gaps = els.filter((el) => el.classList.contains('is-first')).length, before = els.slice(0, n + 1).filter((el) => el.classList.contains('is-first')).length, g = low ? 0 : 9;
    const thin = (box.clientWidth - open - gaps * g) / Math.max(1, ids.length - 1), x = thin * n + before * g;
    box.style.setProperty('--open', `${open}px`);
    name.innerHTML = title(toys[id].name, `<span>${esc(toys[id].tag)}</span>`);
    kit.fitLine(name.firstChild, low ? innerWidth - 64 : open * 1.16, low ? 46 : 118);
    if (low) { name.remove(); els[n].append(name); } else { const wide = name.firstChild.offsetWidth; name.style.left = `${Math.max(20, Math.min(root.clientWidth - wide - 20, x + box.offsetLeft + open / 2 - wide / 2))}px`; }
  };
  const deal = () => { if (low) root.append(name); ids = listOf(st); root.querySelector('.c5-sides').innerHTML = sides(st); root.querySelector('.c5-rolls').innerHTML = rolls(st); box.innerHTML = row(ids); hold(st.at[st.side]); };
  deal(); onControls(root, st, signal, deal);
  if (!low) onStep(root, signal, (by) => hold(ids[(ids.indexOf(st.at[st.side]) + by + ids.length) % ids.length]));
  onPoint(root, signal, '.c5-sp', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
  // On a phone the first tap opens a slice, and the second opens the toy.
  root.addEventListener('click', (e) => { const s = low && e.target.closest('.c5-sp'); if (s && s.dataset.id !== st.at[st.side]) { e.preventDefault(); hold(s.dataset.id); } }, { signal });
}
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy), cut = (n, i) => `<i style="background-image:url('${kit.wideOf(toy)}');background-position:${i / (n - 1) * 100}% 50%"></i>`;
  root.classList.toggle('is-bare', !parts.length);
  // The toy's picture stands in slices. They thin out toward the right.
  const N = 22, slices = Array.from({ length: N }, (_, i) => `<i style="flex:${(1 - i / N) ** 0.9 * 1 + 0.06};background-image:url('${kit.wideOf(toy)}');background-size:${N * 2.1 * 100}% auto;background-size:auto 100%;background-position:${i / (N - 1) * 100}% 50%"></i>`).join('');
  const side = (p, i) => `<div class="c5-part">${cut(6, i)}${kit.partHtml(p)}</div>`;
  root.innerHTML = `<header class="c5-top">${kit.back(toy)}<span class="ly-series">${esc(series[toys[toy].series].name)}${hex(toys[toy].series)}</span></header><div class="c5-cut">${slices}<div class="c5-name">${title(toys[toy].name, kit.nameParts(toy))}</div></div>
    <main class="c5-read">${parts.length ? parts.slice(0, 2).map(side).join('') + `<div class="c5-three">${parts.slice(2).map((p, i) => side(p, i + 3)).join('')}</div>` : `<p class="ly-one">${kit.NO_WORDS}</p>`}</main>${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), kit.phone() ? innerWidth - 40 : innerWidth * 0.6, kit.phone() ? 54 : 140);
}
function credits(root, signal) {
  const REST = 'Point at a source to see its toys.';
  root.innerHTML = `<header class="c5-top">${mark()}</header><div class="c5-pin"><div class="c5-row">${row(inOrder(kit.shelf))}</div><div class="c5-name">${title('Attributions', `<span>${REST}</span>`)}</div></div><main class="c5-cred"><div class="rd c5-state">${kit.statement}</div><div class="c5-list">${kit.kinds.map(kit.sourceList).join('')}</div></main>${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), innerWidth - 60, kit.phone() ? 54 : 118);
  const box = root.querySelector('.c5-row'), sub = root.querySelector('.ly-sub span');
  kit.pointAtSources(root, signal, (r) => { box.classList.toggle('is-on', !!r?.ids.size); [...box.children].forEach((el) => el.classList.toggle('is-lit', !!r?.ids.has(el.dataset.id))); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c5', name: 'Spines', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
