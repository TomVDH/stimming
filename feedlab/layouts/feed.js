// 21: the feed. A choice pushes the grid up, and the new toys pop in along the bottom row.
import * as kit from './kit.js';
import { fresh, top, fill, listOf, onControls, onStep, onPoint, name, title, picture, next, inOrder, REST } from './mine.js';
const { toys, esc, mark, foot } = kit;
const st = fresh();
const cell = (id) => `<a class="c21-cell mn-toy" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`;
// The largest square cells that hold n toys in W by H.
const plan = (n, W, H, most) => { let best = { s: 0 }; for (let c = 3; c <= 14; c++) { const r = Math.ceil(n / c), s = Math.min(W / c, H / r, most); if (s > best.s) best = { c, r, s: Math.floor(s) }; } return best; };
// Fills `belt` from its bottom row up. What stood there leaves at the top.
function feed(belt, ids, G, ms, signal) {
  for (const old of [...belt.children].slice(0, -1)) old.remove();
  const was = belt.lastElementChild, H = belt.clientHeight, box = document.createElement('div');
  box.className = 'c21-rows'; box.dataset.noDeal = ''; box.style.cssText = `width:${G.c * G.s}px;grid-template-columns:repeat(${G.c}, ${G.s}px);grid-auto-rows:${G.s}px`; box.innerHTML = ids.map(cell).join(''); belt.append(box);
  const cells = [...box.children], up0 = was ? +was.dataset.up : 0; let shown = 0, up = 0;
  // A row step takes three frames.
  const place = (y) => { up = y; box.dataset.up = y; box.style.transform = `translateY(${H - y}px)`; if (was) was.style.transform = `translateY(${H - up0 - y}px)`; };
  place(0); let still = true;
  kit.play(ms, (k) => {
    const n = k === 1 ? cells.length : Math.floor(k * 1.06 * cells.length);
    for (; shown < Math.min(n, cells.length); shown++) { const el = cells[shown]; el.classList.add('is-in'); if (!still || k < 1) { el.style.setProperty('--at', '0ms'); el.classList.add('ly-deal'); setTimeout(() => el.classList.remove('ly-deal'), 700); } }
    const want = Math.ceil(shown / G.c) * G.s; place(k === 1 ? want : Math.min(want, up + Math.ceil(G.s / 3)));
    still = false; if (k === 1) was?.remove();
  }, signal);
  return box;
}
function menu(root, signal) {
  root.innerHTML = `${top()}<div class="c21-belt"></div><div class="c21-win"><a class="mn-pic"></a></div><div class="mn-name c21-name"></div>`;
  const low = kit.phone(), belt = root.querySelector('.c21-belt'), pic = root.querySelector('.mn-pic'), say = root.querySelector('.c21-name');
  let ids, box, run = null;
  const hold = (id) => { st.at[st.side] = id; for (const el of box.children) el.classList.toggle('is-held', el.dataset.id === id); picture(pic, id); say.innerHTML = name(id); kit.fitLine(say.firstChild, low ? innerWidth - 24 : innerWidth * 0.43, low ? 44 : 128); };
  const deal = () => { ids = listOf(st); fill(root, st); run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true }); const G = plan(ids.length, belt.clientWidth, belt.clientHeight, low ? 78 : 200); box = feed(belt, ids, G, 600 + ids.length * 17, run.signal); hold(st.at[st.side]); };
  deal(); onControls(root, st, signal, deal);
  if (!low) onStep(root, signal, (by) => hold(next(ids, st.at[st.side], by)));
  onPoint(root, signal, '.c21-cell', (el) => { if (el.dataset.id !== st.at[st.side] && box.contains(el)) hold(el.dataset.id); });
  root.addEventListener('click', (e) => { const c = low && e.target.closest('.c21-cell'); if (c && c.dataset.id !== st.at[st.side]) { e.preventDefault(); hold(c.dataset.id); } }, { signal });
}
function annex(root, toy) {
  const parts = kit.annexParts(toy), low = kit.phone(), all = inOrder(kit.shelf), i = all.indexOf(toy), by = [1, 2, 3].map((n) => all[(i + n) % all.length]);
  root.classList.toggle('is-bare', !parts.length);
  // One row of the menu's grid stands under the name: the toy, its picture, and the next toys.
  root.innerHTML = `<header class="c21-head">${kit.back(toy)}<div class="mn-name">${title(toys[toy].name, kit.nameParts(toy))}</div>${parts.length ? '' : `<p class="ly-one">${kit.NO_WORDS}</p>`}<div class="c21-row"><span class="c21-me"><img src="${kit.iconOf(toy)}" alt=""></span><img class="c21-wide" src="${kit.wideOf(toy)}" alt="">${by.map(cell).join('')}</div></header>${parts.length ? `<main class="c21-page">${parts.map(kit.partHtml).join('')}</main>` : ''}${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth * 0.72, low ? 56 : 176);
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone();
  root.innerHTML = `<div class="c21-cred"><aside>${mark()}<div class="mn-name">${title('Attributions', `<span>${REST}</span>`)}</div><div class="c21-belt"></div></aside><main><div class="rd">${kit.statement}</div><div class="mn-list">${kit.kinds.map(kit.sourceList).join('')}</div>${foot()}</main></div>`;
  const belt = root.querySelector('.c21-belt'), sub = root.querySelector('.ly-sub span'); kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : root.querySelector('aside').clientWidth - 50, low ? 50 : 130);
  let run = null, was;
  const show = (list) => { run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true }); feed(belt, list, plan(list.length, belt.clientWidth, belt.clientHeight, low ? 190 : 300), 240 + list.length * 9, run.signal); };
  show(ids);
  // A source feeds its own toys in. The rest leave at the top.
  kit.pointAtSources(root, signal, (r) => { if (r === was) return; was = r; sub.textContent = r ? r.used.join(', ') : REST; show(r ? ids.filter((id) => r.ids.has(id)) : ids); });
}
export default { key: 'c21', name: 'Feed', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
