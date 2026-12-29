// A and B: one picture beside the page, or above it. A phone has one layout for both.
import * as kit from './kit.js';
const { toys, series, esc, w, hex, card, mark, foot, at } = kit;

function make(key, name) {
  const st = { side: 'toys', roll: 'all', hand: 'kaleido' };
  function draw({ root, page, toy, signal }) {
    const right = () => key === 'a' && !kit.phone();
    root.dataset.dir = right() ? 'a' : 'b';
    let shown = '';
    const paint = (src = shown) => {
      shown = src;
      const c = root.querySelector('canvas'), side = right();
      if (!c || !src) return;
      const span = side ? c.clientWidth * 0.3 : c.clientHeight * 0.42, H = c.clientHeight;
      kit.dots(c, src, (x, y) => Math.max(0, (side ? x : H - y) / span) ** 0.8);
    };
    const fit = () => {
      const t = root.querySelector('.ly-title'), p = t.parentElement, cs = getComputedStyle(p);
      kit.fitLine(t, p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), kit.phone() ? 58 : right() ? 104 : 132);
    };
    const title = (t, sub) => `<div class="ly-name"><h1 class="ly-title">${esc(t)}</h1><div class="ly-sub">${sub}</div></div>`;
    const pic = (inner) => `<aside class="ly-pic">${inner}</aside>`;

    function hold(id) {
      st.hand = id;
      root.querySelector('.ly-name').outerHTML = title(toys[id].name, esc(toys[id].tag));
      root.querySelectorAll('.sm-card').forEach((c) => c.classList.toggle('is-act', c.dataset.id === id));
      fit(); paint(kit.stillOf(id));
    }
    function menu() {
      const ids = kit.rollIds(st.side, st.roll);
      const strip = `<div class="bar ly-strip">${w('data-roll="all"', st.roll === 'all', 'All')}${kit.seriesOf(st.side).map((k) => w(`data-roll="${k}" aria-label="${esc(series[k].name)}" title="${esc(series[k].name)}"`, st.roll === k, hex(k))).join('')}</div>`;
      const sides = `<div class="bar ly-sides">${w('data-side="toys"', st.side === 'toys', 'Toys')}<span class="sl">/</span>${w('data-side="vistas"', st.side === 'vistas', 'Vistas')}</div>`;
      const top = `<header class="ly-top">${mark()}</header>`, grid = `<div class="sm-sheet-grid">${ids.map(card).join('')}</div>`;
      const field = pic(`<canvas aria-hidden="true"></canvas>${title('', '')}${right() ? strip : ''}`);
      root.innerHTML = right() ? `${field}<main class="ly-body">${top}${sides}${grid}</main>` : `${top}${field}<main class="ly-body"><div class="ly-row">${sides}${strip}</div>${grid}</main>`;
      hold(ids.includes(st.hand) ? st.hand : ids[0]);
    }
    function annex() {
      const t = toys[toy], has = kit.words[toy];
      const top = `<header class="ly-top"><div class="bar ly-back"><a class="w" href="${kit.page(toy)}"><b>↑</b>Back to toy</a></div>${right() ? '' : `<span class="ly-series">${esc(series[t.series].name)}${hex(t.series)}</span>`}</header>`;
      const field = pic(`<canvas aria-hidden="true"></canvas>${title(t.name, `<span class="ly-nl">${esc(t.nl)}<i>/${esc(t.ipa)}/</i></span><br>${esc(t.tag)}`)}`);
      const ps = (list) => list.map((p) => `<p>${esc(p)}</p>`).join('');
      const body = has ? `<div class="rd ly-text"><h3>Idea</h3>${ps(has.idea)}<h3>How</h3>${ps(has.how)}</div>` : `<p class="ly-one">${kit.NO_WORDS}</p>`;
      const part = (head, inner) => `<section class="ly-part"><h2 class="ly-lab ly-ink">${head}</h2>${inner}</section>`;
      const facts = has ? part('Made me think of this', kit.song(toy)) + part('Attributions', `<ul class="ly-attr">${kit.sourcesOf(toy).map((r) => `<li>${esc(r.what)}<em>${esc(r.lic)}</em></li>`).join('')}</ul>`) : '';
      const also = has ? part('Also try', `<div class="ly-also">${kit.near(toy).map(card).join('')}</div>`) : '';
      root.innerHTML = right()
        ? `${field}<main class="ly-body">${top}<div class="ly-read">${body}${facts}${also}</div>${foot()}</main>`
        : `${top}${field}<main class="ly-body"><div class="ly-read ly-b3"><div>${facts}</div><div>${body}${also}</div></div>${foot()}</main>`;
      fit(); paint(kit.wideOf(toy));
    }
    function credits() {
      const REST = 'Point at a source to see its toys.', n = kit.shelf.length;
      const W = right() ? Math.min(innerWidth * 0.47, innerHeight * 1.12) : root.clientWidth, H = (innerHeight - 46) * (right() ? 1 : kit.phone() ? 0.46 : 0.6);
      // The column count that leaves the fewest holes in the last row.
      const best = Math.round(Math.sqrt(n * W / H)), cols = [best - 1, best, best + 1, best + 2].filter((c) => c > 2).sort((a, b) => (a - n % a) % a - (b - n % b) % b || Math.abs(a - best) - Math.abs(b - best))[0];
      const top = `<header class="ly-top">${mark()}</header>`;
      const field = pic(`<div class="ly-mos" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${kit.shelf.map((id) => `<img src="${kit.stillOf(id)}" data-id="${id}" alt="">`).join('')}</div>${title('Attributions', REST)}`);
      const body = `<main class="ly-body">${right() ? top : ''}<div class="ly-read"><div class="rd ly-state">${kit.statement}</div><div class="ly-part ly-list">${kit.kinds.map(kit.sourceList).join('')}</div></div>${foot()}</main>`;
      root.innerHTML = right() ? field + body : top + field + body;
      fit();
      const mos = root.querySelector('.ly-mos'), sub = root.querySelector('.ly-sub');
      kit.pointAtSources(root, signal, (row) => {
        mos.classList.toggle('is-on', !!row?.ids.size);
        mos.querySelectorAll('img').forEach((i) => i.classList.toggle('is-lit', !!row?.ids.has(i.dataset.id)));
        sub.textContent = row ? row.used.join(', ') : REST;
      });
    }
    ({ menu, annex, credits })[page]();
    if (page !== 'menu') return;
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-side], [data-roll]');
      if (!b) return;
      if (b.dataset.side) { st.side = b.dataset.side; st.roll = 'all'; } else st.roll = b.dataset.roll;
      menu();
    }, { signal });
    const over = (e) => { const c = e.target.closest?.('.sm-card'); if (c && c.dataset.id !== st.hand) hold(c.dataset.id); };
    root.addEventListener('pointerover', over, { signal }); root.addEventListener('focusin', over, { signal });
  }
  return { key, name, by: 'Claude', draw };
}
export default [make('a', 'Picture right'), make('b', 'Picture on top')];
