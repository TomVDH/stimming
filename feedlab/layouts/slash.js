// 47: slash. The bar's TOYS / VISTAS at the size of the screen. Every toy stands in the slash between them.
import * as kit from './kit.js';
import { mod, onStep, onPoint, name, title, picture, inOrder, REST } from './mine.js';
const { toys, series, esc, w, hex, mark, foot } = kit;
const st = { side: 'toys', roll: 'all', at: { toys: 'kaleido', vistas: 'window' } };
const SIDES = ['toys', 'vistas'], both = Object.fromEntries(SIDES.map((s) => [s, inOrder(kit.rollIds(s))])), sideOf = (id) => kit.isVista(id) ? 'vistas' : 'toys';
const slot = (id) => `<a class="mn-toy c25-toy" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`;
// The slash: rows of `n` upright boxes; each row stands one step further left than the row over it.
function slash(H, n, rows, { lean = 0.3 } = {}) {
  const cell = H / rows, step = Math.round(cell * lean), run = step * (rows - 1);
  // The left edge of the slash at row i, from its own left end.
  const x = (i) => run - i * step;
  const line = (at, back) => { const p = []; for (let i = 0; i < rows; i++) p.push(`${at + x(i)}px ${(i * cell).toFixed(1)}px`, `${at + x(i)}px ${((i + 1) * cell).toFixed(1)}px`); return back ? p.reverse() : p; };
  return { cell, wide: run + n * cell, x, left: (at) => `polygon(0 0, ${line(at).join(',')}, 0 100%)`, right: (at) => `polygon(100% 0, ${line(at + n * cell).join(',')}, 100% 100%)` };
}
const rowsOf = (n) => [...Array.from({ length: Math.ceil(both.toys.length / n) }, (_, i) => both.toys.slice(i * n, i * n + n)), null, ...Array.from({ length: Math.ceil(both.vistas.length / n) }, (_, i) => both.vistas.slice(i * n, i * n + n))];
const fillSlash = (el, s, rows) => { el.style.width = `${s.wide}px`; el.style.setProperty('--cell', `${s.cell}px`); el.innerHTML = rows.map((r, i) => r ? `<div class="c25-row" style="top:${i * s.cell}px;left:${s.x(i)}px">${r.map(slot).join('')}</div>` : '').join(''); };

function menu(root, signal) {
  root.innerHTML = `${SIDES.map((s) => `<a class="mn-pic c25-pic" data-on="${s}"></a>`).join('')}<header class="c25-top">${mark()}</header><div class="bar c25-word" data-on="toys"></div><div class="bar c25-word" data-on="vistas"></div><div class="c25-slash"></div>${SIDES.map((s) => `<div class="c25-name" data-on="${s}"></div>`).join('')}<div class="bar mn-rolls"></div>`;
  const low = kit.phone(), W = root.clientWidth, H = low ? Math.round((innerHeight - 46) * 0.42) : innerHeight - 46, n = low ? 0 : 5, rows = low ? null : rowsOf(n);
  const of = (cls, s) => root.querySelector(`.${cls}[data-on="${s}"]`), pics = SIDES.map((s) => of('c25-pic', s)), band = root.querySelector('.c25-slash'), rolls = root.querySelector('.mn-rolls');
  const cut = low ? slash(H, 0, 9, { lean: 0.32 }) : slash(H, n, rows.length); let at = null, run = null;
  if (low) band.innerHTML = [...both.toys, ...both.vistas].map(slot).join(''); else fillSlash(band, cut, rows);
  const slots = [...band.querySelectorAll('.c25-toy')], gap = low ? 7 : 0;
  // The slash gives the side in hand more room.
  const rest = () => (st.side === 'toys' ? 0.6 : 0.4) * W - cut.wide / 2;
  const place = (x) => {
    at = x; const [a, b] = pics, right = Math.round(x); if (!low) band.style.transform = `translateX(${Math.round(x)}px)`;
    a.style.width = `${Math.round(x + cut.wide)}px`; a.style.clipPath = cut.left(Math.round(x) - gap); b.style.left = `${right}px`; b.style.width = `${W - right}px`; b.style.clipPath = cut.right(gap);
    if (low) return; const top = Math.round(x + cut.x(1)); of('c25-word', 'toys').style.right = `${W - top + 8}px`; of('c25-word', 'vistas').style.left = `${top + n * cut.cell + 8}px`;
  };
  const words = () => {
    for (const s of SIDES) {
      const on = s === st.side, id = st.at[s], el = of('c25-name', s), a = pics[SIDES.indexOf(s)]; of('c25-word', s).innerHTML = w(`data-side="${s}"`, on, s); el.classList.toggle('is-on', on);
      el.innerHTML = on ? `<div class="mn-name">${name(id)}</div>` : `<div class="c25-other">${esc(toys[id].name)}</div>`; a.toggleAttribute('data-movie', on);
      if (on) kit.fitLine(el.querySelector('.ly-title'), low ? W - 40 : s === 'toys' ? at + cut.x(rows.length - 1) - 70 : W - at - cut.wide * 0.55 - 70, low ? 50 : 128);
    }
    rolls.innerHTML = ['all', ...kit.seriesOf(st.side)].map((k) => w(`data-roll="${k}" title="${esc(series[k]?.name ?? 'All')}" aria-label="${esc(series[k]?.name ?? 'All')}"`, st.roll === k, k === 'all' ? 'All' : hex(k))).join('');
    root.classList.toggle('mn-dim', st.roll !== 'all'); for (const s of slots) { const id = s.dataset.id; s.classList.toggle('is-held', id === st.at[st.side]); s.classList.toggle('is-lit', st.roll !== 'all' && sideOf(id) === st.side && kit.homeOf(id) === st.roll); }
  };
  const hold = (id) => {
    const s = sideOf(id), turn = s !== st.side; if (turn) { st.side = s; st.roll = 'all'; } st.at[s] = id;
    run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true });
    if (!turn) { picture(pics[SIDES.indexOf(s)], id); words(); return; }
    const from = at, to = rest(); words();
    kit.play(200, (k) => { place(from + (to - from) * (1 - (1 - k) ** 2)); if (k === 1) { for (const [i, x] of SIDES.entries()) picture(pics[i], st.at[x]); words(); } }, run.signal);
  };
  place(rest()); SIDES.forEach((s, i) => picture(pics[i], st.at[s])); words();
  const lit = () => both[st.side].filter((id) => st.roll === 'all' || kit.homeOf(id) === st.roll);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-side], .w[data-roll]'); if (b?.dataset.side) hold(st.at[b.dataset.side]); else if (b) { st.roll = b.dataset.roll; const l = lit(); if (l.includes(st.at[st.side])) words(); else hold(l[0]); }
    const s = low && e.target.closest('.c25-toy'); if (s && !s.classList.contains('is-held')) { e.preventDefault(); hold(s.dataset.id); }
  }, { signal });
  // The steps run through both sides, across the slash.
  onStep(root, signal, (by) => { const l = st.roll === 'all' ? [...both.toys, ...both.vistas] : lit(); hold(l[mod(l.indexOf(st.at[st.side]) + by, l.length)]); });
  onPoint(root, signal, '.c25-toy', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
}
function annex(root, toy) {
  const parts = kit.annexParts(toy), low = kit.phone(), W = root.clientWidth, H = innerHeight - 46;
  root.classList.toggle('is-bare', !parts.length);
  root.innerHTML = `<section class="c25-first"><a class="mn-pic c25-pic" data-movie></a><header>${kit.back(toy)}<div>${title(toys[toy].name, kit.nameParts(toy))}${parts.length ? '' : `<p class="ly-one">${kit.NO_WORDS}</p>`}</div></header></section>${parts.length ? `<main>${parts.map(kit.partHtml).join('<i class="c25-sl">/</i>')}</main>` : ''}${foot()}`;
  const pic = root.querySelector('.c25-pic'), h = low ? Math.round(H * 0.44) : H, cut = slash(h, 0, low ? 9 : 19, { lean: low ? 0.3 : 0.3 }), x = low ? W - cut.wide - 10 : Math.round(W * 0.4);
  Object.assign(pic.style, { width: `${x + cut.wide}px`, height: `${h}px`, clipPath: cut.left(x) }); picture(pic, toy);
  const box = root.querySelector('header > div:last-child'); if (!low) box.style.marginLeft = `${Math.round(x + cut.wide * 0.62)}px`; kit.fitLine(root.querySelector('.ly-title'), box.clientWidth, low ? 70 : 190);
}
function credits(root, signal) {
  const low = kit.phone(), H = innerHeight - 46, W = root.clientWidth, n = 5, rows = rowsOf(n);
  root.innerHTML = `<header class="c25-head">${mark()}${title('Attributions', `<span>${REST}</span>`)}</header><div class="c25-cred"><main class="rd">${kit.statement}</main><aside><div class="c25-slash"></div></aside><div class="mn-list">${kit.kinds.map(kit.sourceList).join('')}</div></div>${foot()}`;
  const band = root.querySelector('.c25-slash'), sub = root.querySelector('.ly-sub span'); if (low) band.innerHTML = [...both.toys, ...both.vistas].map(slot).join(''); else fillSlash(band, slash(H - 40, n, rows.length, { lean: 0.22 }), rows);
  kit.fitLine(root.querySelector('.ly-title'), low ? W - 40 : W * 0.56, low ? 64 : 190); const slots = [...band.querySelectorAll('.c25-toy')]; let was = null;
  kit.pointAtSources(root, signal, (r) => { if (r === was) return; was = r; root.classList.toggle('mn-dim', !!r); for (const s of slots) s.classList.toggle('is-lit', !!r?.ids.has(s.dataset.id)); sub.textContent = r ? r.used.join(', ') : REST; if (low && r) slots.find((s) => s.classList.contains('is-lit'))?.scrollIntoView({ block: 'nearest', inline: 'center' }); });
}
export default { key: 'c25', name: 'Slash', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy); else credits(root, signal); } };
