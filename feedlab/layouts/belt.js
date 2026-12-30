// 4: a belt. The toys come in at the top right, go round the roller at the left, and leave at the foot.
// The reading pages lie on the belt too: a scroll moves them sideways.
import * as kit from './kit.js';
import { mod, fresh, sides, rolls, listOf, onControls, onStep, onPoint, title, ticks, INK } from './mine.js';
const { toys, series, esc, hex, mark, foot } = kit;
const st = fresh();

function menu(root, signal) {
  root.innerHTML = `<header class="c4-top">${mark()}</header><canvas class="c4-line" aria-hidden="true"></canvas><div class="c4-items"></div><nav class="c4-hub"><div class="bar c4-sides"></div><div class="bar c4-rolls"></div></nav><div class="c4-mid"><a class="c4-pic"><img alt=""></a><div class="c4-name"></div></div>`;
  const low = kit.phone(), W = root.clientWidth, H = innerHeight - 46, ic = low ? 58 : 104, gap = low ? 76 : 136;
  const y1 = low ? 128 : 168, y2 = H - (low ? 190 : 84), r = (y2 - y1) / 2, xl = low ? W * 0.5 : r + ic / 2 + 26, holder = root.querySelector('.c4-items'), mid = root.querySelector('.c4-mid');
  // A phone has a flat roller, so the picture keeps its room.
  const rx = low ? W * 0.5 - 40 : r, L1 = W + ic - xl, arc = Math.PI * (low ? (rx + r) / 2 : r), total = L1 * 2 + arc;
  const path = (s) => {
    if (s < L1) return [W + ic - s, y1];
    if (s < L1 + arc) { const a = (s - L1) / arc * Math.PI; return [xl - rx * Math.sin(a), y1 + r - r * Math.cos(a)]; }
    return [xl + (s - L1 - arc), y2];
  };
  let ids, els, p = 0, run = null;
  const slot = L1 + arc / 2;
  const place = () => {
    const loop = Math.max(total, ids.length * gap);
    els.forEach((el, i) => { const s = mod(slot + (p - i) * gap, loop), on = s < total; el.style.visibility = on ? '' : 'hidden'; if (on) { const [x, y] = path(s); el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; } });
    // The belt's links move with the toys.
    ticks(root.querySelector('.c4-line'), (g) => { const step = gap / 6, off = mod(p * gap, step), n0 = Math.round(mod(p * gap, gap) / step); for (let s = off, n = 0; s < total; s += step, n++) { const [x, y] = path(s), [u, v] = path(Math.min(total, s + 1)), k = Math.hypot(u - x, v - y) || 1, nx = (v - y) / k, ny = -(u - x) / k, long = mod(n - n0, 6) === 0, o = ic / 2 + 10, len = long ? 13 : 7; g.strokeStyle = INK(long ? 0.75 : 0.3); g.lineWidth = long ? 2 : 1; g.beginPath(); g.moveTo(x + nx * o, y + ny * o); g.lineTo(x + nx * (o + len), y + ny * (o + len)); g.stroke(); } });
  };
  const hold = (i) => {
    const id = ids[i]; st.at[st.side] = id;
    els.forEach((el, n) => el.classList.toggle('is-held', n === i));
    const a = mid.firstChild, img = new Image(); img.src = kit.stillOf(id); img.alt = ''; a.replaceChildren(img); a.href = kit.page(id);
    mid.lastChild.innerHTML = title(toys[id].name, `<span>${esc(toys[id].tag)}</span>`);
    kit.fitLine(mid.querySelector('.ly-title'), low ? W - 110 : mid.clientWidth * 0.68, low ? 46 : 124);
  };
  const go = (to, from, ms) => { run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true }); kit.play(ms, (k) => { p = k === 1 ? to : from + (to - from) * (1 - (1 - k) ** 3); place(); }, run.signal); };
  const deal = () => {
    ids = listOf(st);
    root.querySelector('.c4-sides').innerHTML = sides(st); root.querySelector('.c4-rolls').innerHTML = rolls(st);
    holder.innerHTML = ids.map((id, i) => `<a class="c4-item" href="${kit.page(id)}" data-i="${i}" data-id="${id}" data-no-deal aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`).join('');
    els = [...holder.children];
    const i = ids.indexOf(st.at[st.side]); hold(i);
    // The feed: a full load runs in from the right.
    go(i, i - 9, 1100);
  };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => { const i = Math.round(p) + by, m = mod(i, ids.length); go(i, p, 200); hold(m); }, { size: 40 });
  onPoint(root, signal, '.c4-item', (el) => { if (!el.classList.contains('is-held')) hold(+el.dataset.i); });
}

// A strip of columns on a belt. The page's scroll moves it sideways.
function sideways(root, signal, { top, first, body, names }) {
  root.innerHTML = `<div class="c4-stage"><header class="c4-top">${top}</header><div class="c4-track"><section class="c4-first">${first}</section>${body}</div><div class="c4-rail"><canvas aria-hidden="true"></canvas></div></div>`;
  if (kit.phone()) return null;
  // A text in columns grows sideways. Its part takes that width.
  root.querySelectorAll('.ly-text, .c4-state').forEach((t) => { const n = Math.ceil(t.scrollWidth); t.style.width = `${n}px`; });
  const track = root.querySelector('.c4-track'), rail = root.querySelector('.c4-rail'), stage = root.firstChild, max = Math.max(0, track.scrollWidth - stage.clientWidth + 44);
  root.style.height = `${max + innerHeight}px`;
  const heads = [...track.querySelectorAll('[data-part]')], x0 = heads.map((h) => h.getBoundingClientRect().left);
  if (names) rail.insertAdjacentHTML('beforeend', heads.map((h, i) => `<button type="button" class="w" data-to="${i}">${h.dataset.part}</button>`).join(''));
  const labs = [...rail.querySelectorAll('.w')];
  const move = () => {
    const x = Math.min(max, scrollY); track.style.transform = `translateX(${-Math.round(x)}px)`;
    // A name rides over its part, then waits at the left edge.
    labs.forEach((l, i) => { l.style.transform = `translateX(${Math.round(Math.max(0, x0[i] - 44 - x))}px)`; l.style.visibility = x0[i + 1] !== undefined && x0[i + 1] - 44 - x < l.offsetWidth ? 'hidden' : ''; });
    ticks(rail.firstChild, (g, W) => { const off = mod(-x, 22); for (let q = off, n = Math.round((x + off) / 22); q < W; q += 22, n++) { g.strokeStyle = INK(n % 6 ? 0.3 : 0.75); g.lineWidth = n % 6 ? 1 : 2; g.beginPath(); g.moveTo(q, 0); g.lineTo(q, n % 6 ? 7 : 13); g.stroke(); } });
  };
  move(); addEventListener('scroll', move, { signal, passive: true });
  rail.addEventListener('click', (e) => { const b = e.target.closest('[data-to]'); if (b) scrollTo({ top: x0[b.dataset.to] - 44, behavior: kit.calm() ? 'auto' : 'smooth' }); }, { signal });
  return rail;
}
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy);
  root.classList.toggle('is-bare', !parts.length);
  sideways(root, signal, {
    top: `${kit.back(toy)}<span class="ly-series">${esc(series[toys[toy].series].name)}${hex(toys[toy].series)}</span>`, names: true,
    first: `<img src="${kit.wideOf(toy)}" alt=""><div class="c4-name">${title(toys[toy].name, kit.nameParts(toy))}</div>`,
    body: (parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`) + foot(),
  });
  kit.fitLine(root.querySelector('.ly-title'), kit.phone() ? innerWidth - 40 : innerWidth * 0.5, kit.phone() ? 54 : 124);
}
function credits(root, signal) {
  const REST = 'Point at a source to see its toys.';
  const rail = sideways(root, signal, {
    top: mark(), names: false, first: `<div class="c4-name">${title('Attributions', `<span>${REST}</span>`)}</div>`,
    body: `<div class="rd c4-state">${kit.statement}</div>${kit.kinds.map(kit.sourceList).join('')}${foot()}`,
  });
  kit.fitLine(root.querySelector('.ly-title'), kit.phone() ? innerWidth - 40 : innerWidth * 0.36, kit.phone() ? 54 : 104);
  const sub = root.querySelector('.ly-sub span');
  rail?.insertAdjacentHTML('beforeend', '<div class="c4-load"></div>');
  const load = rail?.querySelector('.c4-load');
  kit.pointAtSources(root, signal, (row) => {
    sub.textContent = row ? row.used.join(', ') : REST;
    if (load) load.innerHTML = row ? [...row.ids].slice(0, 14).map((id, i) => `<a class="c4-got" style="--i:${i}" href="${kit.page(id)}" title="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="${esc(toys[id].name)}"></a>`).join('') : '';
  });
}
export default { key: 'c4', name: 'Belt', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
