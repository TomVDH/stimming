// 7: a periodic table. A series is a column, the vistas are the two rows at the foot.
// The picture stands in the table's gap.
import * as kit from './kit.js';
import { onStep, onPoint, title } from './mine.js';
const { toys, series, esc, hex, mark, foot } = kit;
const st = { id: 'kaleido' };

// Tall columns go to the two sides, short ones to the middle.
const columns = () => { const all = kit.seriesOf('toys').map((k) => ({ k, ids: kit.rollIds('toys', k) })).sort((a, b) => b.ids.length - a.ids.length), l = [], r = []; all.forEach((c, i) => (i % 2 ? r : l).push(c)); return [...l, ...r.reverse()]; };
const feet = () => kit.seriesOf('vistas').map((k) => ({ k, ids: kit.rollIds('vistas', k) }));
const cell = (id, style, i) => `<a class="c7-cell" style="${style};--i:${i}" href="${kit.page(id)}" data-id="${id}" data-home="${kit.homeOf(id)}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"><span>${esc(toys[id].name)}</span></a>`;
const headOf = (k, style) => `<span class="c7-key" style="${style}" title="${esc(series[k].name)}">${hex(k)}</span>`;
function table() {
  const cols = columns(), rows = Math.max(...cols.map((c) => c.ids.length)) + 1; let n = 0, html = '';
  cols.forEach((c, x) => { html += headOf(c.k, `grid-area:${rows - c.ids.length} / ${x + 1}`); c.ids.forEach((id, y) => { html += cell(id, `grid-area:${rows - c.ids.length + y + 1} / ${x + 1}`, n++); }); });
  // The vistas stand apart, as the last two rows of the real table do.
  let x = 1; const foots = feet(); foots.forEach((c) => { html += headOf(c.k, `grid-area:${rows + 2} / ${x++} `); c.ids.forEach((id) => { html += cell(id, `grid-area:${rows + 2 + Math.floor((x - 1) / cols.length)} / ${(x - 1) % cols.length + 1}`, n++); x++; }); });
  return { html: `<div class="c7-grid" style="--cols:${cols.length};--rows:${rows}">${html}</div>`, cols, rows };
}
// The gap: the columns and rows that hold no toy at the top.
const gap = ({ cols, rows }) => { let best = { a: 0 }; for (let l = 0; l < cols.length; l++) for (let r = l; r < cols.length; r++) { const free = rows - Math.max(...cols.slice(l, r + 1).map((c) => c.ids.length)) - 1, a = free * (r - l + 1); if (a > best.a) best = { a, l, r, free }; } return best; };

function menu(root, signal) {
  const low = kit.phone(), t = table(), g = gap(t);
  if (low) root.innerHTML = `<header class="c7-top">${mark()}</header><div class="c7-gap"><a class="c7-pic"><img alt=""></a><div class="c7-name"></div></div>${[...t.cols, ...feet()].map((c) => `<div class="c7-sec"><h2 class="ly-lab">${hex(c.k)}${esc(series[c.k].name)}</h2><div>${c.ids.map((id, i) => cell(id, '', i)).join('')}</div></div>`).join('')}`;
  else { root.innerHTML = `${t.html}<header class="c7-top">${mark()}</header>`; root.firstChild.insertAdjacentHTML('beforeend', `<div class="c7-gap" style="grid-area:1 / ${g.l + 1} / span ${g.free} / span ${g.r - g.l + 1}"><a class="c7-pic"><img alt=""></a><div class="c7-name"></div></div>`); }
  const ids = [...root.querySelectorAll('.c7-cell')].map((c) => c.dataset.id), win = root.querySelector('.c7-gap');
  const hold = (id) => {
    st.id = id;
    root.querySelectorAll('.c7-cell').forEach((c) => c.classList.toggle('is-held', c.dataset.id === id));
    const a = win.firstChild, img = new Image(); img.src = kit.stillOf(id); img.alt = ''; a.replaceChildren(img); a.href = kit.page(id);
    win.lastChild.innerHTML = title(toys[id].name, `<span>${esc(toys[id].tag)}</span>`);
    kit.fitLine(win.querySelector('.ly-title'), low ? innerWidth - 40 : win.clientWidth * 0.66, low ? 48 : 108);
  };
  hold(st.id);
  if (!low) onStep(root, signal, (by) => hold(ids[(ids.indexOf(st.id) + by + ids.length) % ids.length]));
  onPoint(root, signal, '.c7-cell', (el) => { if (el.dataset.id !== st.id) hold(el.dataset.id); });
  // Pointing at a series lights its column.
  root.addEventListener('pointerover', (e) => { const k = e.target.closest?.('.c7-key'), i = k && [...root.querySelectorAll('.c7-key')].indexOf(k), key = k && [...t.cols, ...feet()][i].k; root.classList.toggle('is-on', !!k); root.querySelectorAll('.c7-cell').forEach((c) => c.classList.toggle('is-lit', c.dataset.home === key)); }, { signal });
}
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy), t = toys[toy], ids = kit.shelf.filter((id) => kit.homeOf(id) === t.series);
  root.classList.toggle('is-bare', !parts.length);
  // One cell of the table, full size. Its column stands beside it.
  root.innerHTML = `<aside class="c7-col">${hex(t.series)}${ids.map((id, i) => cell(id, '', i)).join('')}</aside><main class="c7-page"><header class="c7-bar">${kit.back(toy)}<span class="ly-series">${esc(series[t.series].name)}</span></header>
    <div class="c7-el"><div class="c7-sym"><span>${t.number}</span><img class="is-held" src="${kit.iconOf(toy)}" alt=""></div><div class="c7-name">${title(t.name, kit.nameParts(toy))}</div><img class="c7-shot" src="${kit.wideOf(toy)}" alt=""></div>
    ${parts.length ? `<div class="c7-read">${parts.map(kit.partHtml).join('')}</div>` : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}</main>`;
  root.querySelector(`.c7-col [data-id="${toy}"]`)?.classList.add('is-held');
  kit.fitLine(root.querySelector('.ly-title'), kit.phone() ? innerWidth - 40 : innerWidth * 0.36, kit.phone() ? 54 : 120);
}
function credits(root, signal) {
  const REST = 'Point at a source to see its toys.', t = table(), g = gap(t);
  root.innerHTML = `<header class="c7-top">${mark()}</header><div class="c7-pin">${t.html}</div><main class="c7-cred"><div class="rd c7-state">${kit.statement}</div><div class="c7-list">${kit.kinds.map(kit.sourceList).join('')}</div></main>${foot()}`;
  root.querySelector('.c7-grid').insertAdjacentHTML('beforeend', `<div class="c7-gap" style="grid-area:1 / ${g.l + 1} / span ${g.free} / span ${g.r - g.l + 1}"><div class="c7-name">${title('Attributions', `<span>${REST}</span>`)}</div></div>`);
  const sub = root.querySelector('.ly-sub span');
  kit.fitLine(root.querySelector('.ly-title'), root.querySelector('.c7-gap').clientWidth * 0.96, kit.phone() ? 50 : 104);
  kit.pointAtSources(root, signal, (r) => { root.classList.toggle('is-on', !!r?.ids.size); root.querySelectorAll('.c7-cell').forEach((c) => c.classList.toggle('is-lit', !!r?.ids.has(c.dataset.id))); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c7', name: 'Table of toys', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
