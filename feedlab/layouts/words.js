// 20: the word wall. Every name runs on as one text, and fills the screen round the picture.
import * as kit from './kit.js';
import { fresh, top, fill, listOf, onControls, onStep, onPoint, name, title, picture, next, inOrder, REST } from './mine.js';
const { toys, esc, hex, mark, foot } = kit;
const st = fresh();
const word = (id) => `<a class="c20-w" href="${kit.page(id)}" data-id="${id}"><img src="${kit.iconOf(id)}" alt="" draggable="false"><b>${esc(toys[id].name)}</b></a>`;

function menu(root, signal) {
  root.innerHTML = `${top()}<div class="c20-wall"><div class="c20-win"><a class="mn-pic"></a><div class="mn-name"></div></div><p class="c20-text"></p></div>`;
  const low = kit.phone(), wall = root.querySelector('.c20-wall'), text = root.querySelector('.c20-text'), win = root.querySelector('.c20-win'), pic = win.firstChild, say = win.lastChild;
  let ids;
  const hold = (id) => { st.at[st.side] = id; for (const el of text.children) el.classList.toggle('is-held', el.dataset.id === id); picture(pic, id); say.innerHTML = name(id); kit.fitLine(say.firstChild, win.clientWidth * (low ? 0.92 : 0.98), low ? 46 : 112); };
  const deal = () => {
    ids = listOf(st); fill(root, st); text.innerHTML = ids.map(word).join(' ');
    // The largest type that still fits the page.
    const H = innerHeight - 46 - wall.offsetTop - (low ? 6 : 16); let a = 10, b = low ? 64 : 190;
    while (b - a > 0.5) { const m = (a + b) / 2; text.style.fontSize = `${m}px`; if (wall.scrollHeight <= H && text.scrollWidth <= text.clientWidth + 1) a = m; else b = m; }
    text.style.fontSize = `${a}px`; hold(st.at[st.side]);
  };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(next(ids, st.at[st.side], by)));
  onPoint(root, signal, '.c20-w', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
  root.addEventListener('click', (e) => { const el = low && e.target.closest('.c20-w'); if (el && !el.classList.contains('is-held')) { e.preventDefault(); hold(el.dataset.id); } }, { signal });
}
function annex(root, toy) {
  const parts = kit.annexParts(toy), low = kit.phone();
  root.classList.toggle('is-bare', !parts.length);
  // The page is one running text. Each part starts in the line, in a white box.
  root.innerHTML = `<div class="c20-page"><main>${kit.back(toy)}<div class="mn-name">${title(toys[toy].name, kit.nameParts(toy))}</div>${parts.length ? `<div class="c20-run">${parts.map(kit.partHtml).join('')}</div>` : `<p class="ly-one">${kit.NO_WORDS}</p>`}</main><aside><img src="${kit.wideOf(toy)}" alt=""></aside></div>${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth * 0.62, low ? 54 : 170);
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone();
  // The sources run on as one small text, as the last page of a book does.
  root.innerHTML = `<header class="mn-top">${mark()}</header><main class="c20-cred"><div class="mn-name">${title('Attributions', `<span>${REST}</span>`)}</div><div class="rd">${kit.statement}</div><div class="c20-bib">${kit.kinds.map((k, i) => `<section class="ly-kind"><h2>${esc(k.head)}</h2><p>${k.rows.map((r, j) => `<span role="button" tabindex="0" class="ly-src" data-src="${i}.${j}"><b>${esc(r.what)}.</b> ${esc(r.by)}. ${esc(r.lic)}</span>`).join(' ')}</p></section>`).join('')}</div></main><nav class="c20-names">${ids.map(word).join(' ')}</nav>${foot()}`;
  const names = root.querySelector('.c20-names'), sub = root.querySelector('.ly-sub span'); kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth - 88, low ? 50 : 210);
  kit.pointAtSources(root, signal, (r) => { names.classList.toggle('is-on', !!r?.ids.size); [...names.children].forEach((c) => c.classList.toggle('is-lit', !!r?.ids.has(c.dataset.id))); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c20', name: 'Word wall', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
