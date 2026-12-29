// 6: pictures edge to edge. The one in hand grows over its neighbours.
import * as kit from './kit.js';
import { fresh, sides, rolls, listOf, onControls, onStep, onPoint, title, inOrder } from './mine.js';
const { toys, series, esc, hex, mark, foot } = kit;
const st = fresh();

function menu(root, signal) {
  root.innerHTML = `<div class="c6-wall"></div><div class="c6-big"><a><img alt=""></a><div class="c6-name"></div></div><div class="c6-head">${mark()}<div class="bar c6-sides"></div><div class="bar c6-rolls"></div></div>`;
  const wall = root.firstChild, big = root.querySelector('.c6-big'), head = root.querySelector('.c6-head'), low = kit.phone();
  let ids, cols, rows, cw, ch;
  const hold = (id) => {
    st.at[st.side] = id;
    const at = wall.querySelector(`[data-id="${id}"]`), c = Math.round(at.offsetLeft / cw), r = Math.round(at.offsetTop / ch), W = wall.clientWidth, n = low ? cols : Math.max(2, Math.round(Math.min(W * 0.36, innerHeight * 0.56) / cw)), m = low ? Math.round(W / ch) : Math.max(2, Math.round(n * cw / ch));
    // It stays on the wall's own grid, and never covers the head.
    const x = Math.max(0, Math.min(cols - n, c - Math.floor(n / 2))), y0 = Math.max(0, Math.min(rows - m, r - Math.floor(m / 2))), y = y0 < head.rows && x < head.cols ? Math.min(rows - m, head.rows) : y0;
    const a = big.firstChild, img = new Image(); img.src = kit.stillOf(id); img.alt = ''; a.replaceChildren(img); a.href = kit.page(id);
    big.style.cssText = low ? '' : `left:${x * cw}px;top:${y * ch}px;width:${n * cw}px;height:${m * ch}px`;
    big.classList.remove('is-new'); void big.offsetWidth; big.classList.add('is-new');
    big.lastChild.innerHTML = title(toys[id].name, `<span>${esc(toys[id].tag)}</span>`);
    kit.fitLine(big.querySelector('.ly-title'), low ? innerWidth - 40 : n * cw * 1.06, low ? 48 : 112);
    big.classList.toggle('is-end', x + n >= cols);
    [...wall.children].forEach((el) => el.classList.toggle('is-held', el.dataset.id === id));
  };
  const deal = () => {
    ids = listOf({ ...st, roll: 'all' }); if (!ids.includes(st.at[st.side])) st.at[st.side] = ids[0];
    const W = wall.clientWidth, H = innerHeight - 46;
    // The head takes a block of cells. The grid is the one that leaves the fewest holes.
    let best = null;
    for (let c = low ? 4 : 5; c <= (low ? 4 : 14); c++) { const hc = low ? 0 : Math.max(2, Math.round(c * 0.3)), hr = low ? 0 : c > 8 ? 2 : 1, r = Math.ceil((ids.length + hc * hr) / c), sq = (W / c) / (low ? W / c : H / r), miss = c * r - ids.length - hc * hr, bad = Math.abs(Math.log(sq)) * 3 + miss * 0.22; if (!best || bad < best.bad) best = { c, r, hc, hr, bad }; }
    cols = best.c; rows = best.r; cw = W / cols; ch = low ? cw : H / rows;
    head.cols = best.hc; head.rows = best.hr;
    if (!low) { head.style.width = `${best.hc * cw}px`; head.style.height = `${best.hr * ch}px`; }
    wall.style.gridTemplateColumns = `repeat(${cols}, 1fr)`; wall.style.gridAutoRows = `${ch}px`;
    wall.innerHTML = (low ? '' : `<span style="grid-area:1 / 1 / span ${best.hr} / span ${best.hc}"></span>`) + ids.map((id, i) => `<a class="c6-cell" style="--i:${i}" href="${kit.page(id)}" data-id="${id}" data-home="${kit.homeOf(id)}" aria-label="${esc(toys[id].name)}"><img src="${kit.stillOf(id)}" alt="" draggable="false"></a>`).join('');
    root.querySelector('.c6-sides').innerHTML = sides(st); root.querySelector('.c6-rolls').innerHTML = rolls(st);
    lit(st.roll === 'all' ? '' : st.roll);
    if (st.roll !== 'all') st.at[st.side] = ids.find((id) => kit.homeOf(id) === st.roll);
    hold(st.at[st.side]);
  };
  const lit = (k) => { wall.classList.toggle('is-on', !!k); wall.querySelectorAll('.c6-cell').forEach((e) => e.classList.toggle('is-lit', e.dataset.home === k)); };
  deal(); onControls(root, st, signal, deal);
  if (!low) onStep(root, signal, (by) => hold(ids[(ids.indexOf(st.at[st.side]) + by + ids.length) % ids.length]));
  onPoint(root, signal, '.c6-cell', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
  root.addEventListener('click', (e) => { const c = low && e.target.closest('.c6-cell'); if (c && c.dataset.id !== st.at[st.side]) { e.preventDefault(); hold(c.dataset.id); scrollTo(0, 0); } }, { signal });
}
// The picture falls apart in the wall's cells toward one edge.
async function crumble(c, src, dir) {
  const img = await kit.picOf(src); if (!c.isConnected) return;
  const W = c.clientWidth, H = c.clientHeight, d = Math.min(devicePixelRatio, 2), g = c.getContext('2d'), n = Math.round(W / (kit.phone() ? 34 : 60)), s = W / n, k = Math.max(W / img.width, H / img.height);
  c.width = W * d; c.height = H * d; g.scale(d, d); g.beginPath();
  for (let y = 0; y * s < H; y++) for (let x = 0; x < n; x++) { const far = dir === 'down' ? (y + 0.5) * s / H : (x + 0.5) / n, r = ((x * 7 + y * 13 + x * y * 3) % 17) / 17; if (far < 0.5 || r > (far - 0.5) / 0.5) g.rect(x * s, y * s, s + 0.5, s + 0.5); }
  g.clip(); g.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
}
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy);
  root.classList.toggle('is-bare', !parts.length);
  root.innerHTML = `<canvas class="c6-full" aria-hidden="true"></canvas><header class="c6-top">${kit.back(toy)}<span class="ly-series">${esc(series[toys[toy].series].name)}${hex(toys[toy].series)}</span></header><div class="c6-first"><div class="c6-name">${title(toys[toy].name, kit.nameParts(toy))}</div></div>${parts.length ? `<main class="c6-read">${parts.map(kit.partHtml).join('')}</main>` : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), kit.phone() ? innerWidth - 40 : innerWidth * 0.62, kit.phone() ? 54 : 150);
  crumble(root.firstChild, kit.wideOf(toy), 'down');
}
function credits(root, signal) {
  const REST = 'Point at a source to see its toys.', ids = inOrder(kit.shelf), W = innerWidth, H = innerHeight - 46;
  let cols = 4; for (let c = 4, b = 9; c < 16; c++) { const r = Math.ceil(ids.length / c), q = Math.abs(Math.log((W / c) / (H / r))) + (c * r - ids.length) * 0.05; if (q < b) { b = q; cols = c; } }
  root.innerHTML = `<div class="c6-back"><div class="c6-wall" style="grid-template-columns:repeat(${cols},1fr);grid-auto-rows:${H / Math.ceil(ids.length / cols)}px">${ids.map((id) => `<span class="c6-cell" data-id="${id}"><img src="${kit.stillOf(id)}" alt=""></span>`).join('')}</div></div><header class="c6-top">${mark()}</header><div class="c6-over"><div class="c6-name">${title('Attributions', `<span>${REST}</span>`)}</div><main><div class="rd c6-state">${kit.statement}</div><div class="c6-list">${kit.kinds.map(kit.sourceList).join('')}</div></main>${foot()}</div>`;
  kit.fitLine(root.querySelector('.ly-title'), innerWidth - 60, kit.phone() ? 54 : 150);
  const cells = [...root.querySelectorAll('.c6-cell')], sub = root.querySelector('.ly-sub span');
  // The words step back while a source shows its toys.
  kit.pointAtSources(root, signal, (r) => { root.classList.toggle('is-on', !!r?.ids.size); cells.forEach((c) => c.classList.toggle('is-lit', !!r?.ids.has(c.dataset.id))); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c6', name: 'Wall', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
