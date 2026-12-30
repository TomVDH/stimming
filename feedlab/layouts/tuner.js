// 3: the dial unrolled. Every toy is a mark on one straight scale, and the needle picks one.
import * as kit from './kit.js';
import { fresh, sides, listOf, onControls, onStep, onPoint, title, ticks, INK, inOrder } from './mine.js';
const { toys, series, esc, hex, mark, foot } = kit;
const st = fresh();

// A scale of `ids`: marks near the one in hand grow, the others stay small.
function scale(box, ids, { big = 128, small = 13 } = {}) {
  box.innerHTML = `<canvas aria-hidden="true"></canvas>${ids.map((id) => `<a class="c3-mark" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`).join('')}<div class="c3-bands"></div>`;
  const els = [...box.querySelectorAll('.c3-mark')], W = box.clientWidth, y = box.clientHeight - 58;
  let xs = [];
  // on: a set of toys that all stand up. i: the one in hand.
  const set = (i, on) => {
    const size = ids.map((id, n) => on ? (on.has(id) ? Math.min(92, W / on.size * 0.8) : 4) : Math.max(small, big * Math.exp(-(((n - i) / 2.3) ** 2))));
    const sum = size.reduce((a, b) => a + b, 0), k = W / sum;
    let x = 0;
    xs = size.map((s) => { const c = x + s * k / 2; x += s * k; return c; });
    els.forEach((el, n) => { const s = Math.min(size[n], size[n] * k); el.style.width = el.style.height = `${s}px`; el.style.transform = `translate(${xs[n] - s / 2}px, ${y - 26 - s}px)`; el.classList.toggle('is-held', !on && n === i); });
    ticks(box.querySelector('canvas'), (g) => {
      const line = (px, len, a, wd = 1) => { g.strokeStyle = INK(a); g.lineWidth = wd; g.beginPath(); g.moveTo(px, y); g.lineTo(px, y - len); g.stroke(); };
      g.strokeStyle = INK(0.5); g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke();
      xs.forEach((c, n) => { line(c, 18, n === i && !on ? 1 : 0.7, n === i ? 3 : 1.5); const to = xs[n + 1]; if (to) for (let q = 1; q < 5; q++) if ((to - c) / 5 > 3) line(c + (to - c) * q / 5, 8, 0.25); });
    });
    // The bands under the line: one for each series.
    const keys = [...new Set(ids.map(kit.homeOf))];
    let end = -99;
    box.querySelector('.c3-bands').innerHTML = on ? '' : keys.map((key) => { const all = ids.map((id, n) => kit.homeOf(id) === key ? xs[n] : null).filter((v) => v !== null); const l = all[0]; const show = l - end > 34; if (show) end = l; return show ? `<button type="button" class="w" data-band="${key}" style="left:${l - 15}px" title="${esc(series[key].name)}" aria-label="${esc(series[key].name)}">${hex(key)}</button>` : ''; }).join('');
    return xs[i];
  };
  return { set, W, get xs() { return xs; } };
}

function menu(root, signal) {
  root.innerHTML = `<header class="c3-top">${mark()}<div class="bar c3-sides"></div></header><div class="c3-win"><a class="c3-pic"><img alt=""></a><div class="c3-name"></div></div><i class="c3-needle"></i><div class="c3-scale"></div>`;
  const win = root.querySelector('.c3-win'), box = root.querySelector('.c3-scale'), low = kit.phone();
  let ids, sc;
  const hold = (id) => {
    st.at[st.side] = id;
    const x = sc.set(ids.indexOf(id)) + box.offsetLeft, W = root.clientWidth, s = win.clientHeight, a = win.firstChild, img = new Image();
    img.src = kit.stillOf(id); img.alt = ''; a.replaceChildren(img); a.href = kit.page(id);
    // The picture rides over the needle. The name takes the wider side.
    const px = Math.max(box.offsetLeft, Math.min(W - s - box.offsetLeft, x - s / 2)), left = px + s / 2 > W / 2;
    a.style.left = `${low ? (W - s) / 2 : px}px`;
    const n = win.lastChild; n.innerHTML = title(toys[id].name, `<span>${esc(toys[id].tag)}</span>`); n.classList.toggle('is-left', left);
    kit.fitLine(n.firstChild, low ? W - 40 : (left ? px : W - px - s) - box.offsetLeft + s * 0.28, low ? 52 : 128);
    if (!low) { n.style.left = left ? 'auto' : `${px + s * 0.72}px`; n.style.right = left ? `${W - px - s * 0.28}px` : 'auto'; }
    root.querySelector('.c3-needle').style.left = `${x}px`;
  };
  const deal = () => { ids = listOf({ ...st, roll: 'all' }); root.querySelector('.c3-sides').innerHTML = sides(st); sc = scale(box, ids, { big: low ? 74 : 128, small: low ? 2.6 : 13 }); hold(ids.includes(st.at[st.side]) ? st.at[st.side] : ids[0]); };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(ids[Math.min(ids.length - 1, Math.max(0, ids.indexOf(st.at[st.side]) + by))]), { size: 14 });
  // The pointer sweeps the whole scale, so any toy is one move away.
  box.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const n = Math.floor((e.clientX - box.offsetLeft) / sc.W * ids.length), id = ids[Math.min(ids.length - 1, Math.max(0, n))]; if (!e.target.closest('.w') && id !== st.at[st.side]) hold(id); }, { signal });
  onPoint(root, signal, '.never', () => {});
  root.addEventListener('focusin', (e) => { const m = e.target.closest('.c3-mark'); if (m?.matches(':focus-visible')) hold(m.dataset.id); }, { signal });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-band]'); if (b) hold(ids.find((id) => kit.homeOf(id) === b.dataset.band)); }, { signal });
}

function annex(root, toy, signal) {
  const parts = kit.annexParts(toy);
  root.classList.toggle('is-bare', !parts.length);
  root.innerHTML = `<header class="c3-top">${kit.back(toy)}<span class="ly-series">${esc(series[toys[toy].series].name)}${hex(toys[toy].series)}</span></header>
    <div class="c3-head"><div class="c3-name">${title(toys[toy].name, kit.nameParts(toy))}</div><img src="${kit.wideOf(toy)}" alt=""></div>
    ${parts.length ? `<main class="c3-read">${parts.map(kit.partHtml).join('')}</main>` : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}${parts.length ? '<div class="c3-run"><canvas aria-hidden="true"></canvas></div>' : ''}`;
  kit.fitLine(root.querySelector('.ly-title'), root.clientWidth * (kit.phone() ? 0.88 : 0.46), kit.phone() ? 54 : 128);
  if (!parts.length) return;
  // The scale is the length of the page: a long part takes a long band.
  const run = root.querySelector('.c3-run'), secs = [...root.querySelectorAll('[data-part]')], full = document.documentElement.scrollHeight - innerHeight, W = run.clientWidth;
  const tops = secs.map((s) => Math.min(1, Math.max(0, (s.getBoundingClientRect().top + scrollY - innerHeight * 0.45) / full)));
  const wide = secs.map((s) => s.dataset.part.length * (kit.phone() ? 7.4 : 10) + 18), left = tops.map((t) => t * W);
  // Names never cover each other: the last ones push the earlier ones left.
  for (let i = left.length - 1, end = W; i >= 0; i--) { left[i] = Math.min(left[i], end - wide[i]); end = left[i]; }
  run.insertAdjacentHTML('beforeend', secs.map((s, i) => `<button type="button" class="w" data-to="${i}" style="left:${left[i]}px">${s.dataset.part}</button>`).join(''));
  const face = () => ticks(run.firstChild, (g) => { const at = Math.min(1, scrollY / full) * W; for (let i = 0; i <= 200; i++) { const x = i / 200 * (W - 2) + 1, near = Math.exp(-(((x - at) / 26) ** 2)); g.strokeStyle = INK(x <= at ? 0.95 : 0.3); g.lineWidth = x <= at ? 2 : 1; g.beginPath(); g.moveTo(x, 26); g.lineTo(x, 26 - (i % 10 ? 7 : 13) - near * 12); g.stroke(); } });
  face(); addEventListener('scroll', face, { signal, passive: true });
  run.addEventListener('click', (e) => { const b = e.target.closest('[data-to]'); if (b) scrollTo({ top: secs[b.dataset.to].getBoundingClientRect().top + scrollY - 110, behavior: kit.calm() ? 'auto' : 'smooth' }); }, { signal });
}

function credits(root, signal) {
  const REST = 'Point at a source to see its toys.';
  root.innerHTML = `<header class="c3-top">${mark()}</header><div class="c3-name">${title('Attributions', `<span>${REST}</span>`)}</div><main class="c3-cred"><div class="rd c3-state">${kit.statement}</div><div class="c3-list">${kit.kinds.map(kit.sourceList).join('')}</div></main>${foot()}<div class="c3-scale is-fixed"></div>`;
  kit.fitLine(root.querySelector('.ly-title'), root.clientWidth - 88, kit.phone() ? 54 : 128);
  const sc = scale(root.querySelector('.c3-scale'), inOrder(kit.shelf), { big: 13 }), sub = root.querySelector('.ly-sub span');
  sc.set(-1);
  kit.pointAtSources(root, signal, (row) => { sc.set(-1, row?.ids.size ? row.ids : null); sub.textContent = row ? row.used.join(', ') : REST; });
}
export default { key: 'c3', name: 'Tuner', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
