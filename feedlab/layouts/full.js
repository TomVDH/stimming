// D: one full dial in the centre, with every toy on it at once. Nothing is dealt or hidden.
// The picture is a square inside the dial. On the reading pages the words run down both sides.
import * as kit from './kit.js';
const { toys, series, esc, w, hex, mark, foot } = kit;

const st = { side: 'toys', roll: '', at: { toys: 'kaleido', vistas: 'window' } };
const TAU = Math.PI * 2;

// Toys of one series stand together, in shelf order.
const inOrder = (ids) => { const keys = Object.keys(series); return [...ids].sort((a, b) => keys.indexOf(kit.homeOf(a)) - keys.indexOf(kit.homeOf(b))); };

// Builds the dial in `box`, D px wide. Returns the size left free inside the rings.
function makeDial(box, ids, D, { rings = 1, face = 26, small = false } = {}) {
  const c = D / 2, outer = c - face, list = inOrder(ids);
  const space = rings === 1 ? Math.min(TAU * outer / list.length, small ? 60 : 128) : TAU * (outer * 2 - 60) / list.length;
  const icon = Math.min(rings === 1 ? space * 0.74 : space * 0.82, D * 0.16), r0 = outer - icon / 2, r1 = r0 - icon * 1.24;
  const n0 = rings === 1 ? list.length : Math.round(list.length * r0 / (r0 + r1));
  const spots = list.map((id, i) => {
    const on0 = i < n0, r = on0 ? r0 : r1, a = (on0 ? i / n0 : (i - n0) / (list.length - n0)) * TAU - TAU / 4;
    return { id, a, x: c + r * Math.cos(a), y: c + r * Math.sin(a) };
  });
  box.style.width = box.style.height = `${D}px`; box.style.setProperty('--ic', `${Math.round(icon)}px`); box.style.setProperty('--D', `${Math.round(D)}px`);
  box.innerHTML = `<canvas class="d-face" aria-hidden="true"></canvas>${spots.map((s, i) => `<a class="d-slot" href="${kit.page(s.id)}" data-id="${s.id}" data-roll="${kit.homeOf(s.id)}" aria-label="${esc(toys[s.id].name)}" style="left:${Math.round(s.x)}px;top:${Math.round(s.y)}px;--i:${i}"><img src="${kit.iconOf(s.id)}" alt="" draggable="false"></a>`).join('')}`;
  return { spots, inner: (rings === 1 ? r0 : r1) - icon / 2 - 8, D };
}
// The face: a ring of ticks. `part` of them, from the top, are bright.
function drawFace(box, part = 0, n = 180) {
  const c = box.querySelector('.d-face'), D = box.clientWidth, d = Math.min(devicePixelRatio, 2), g = c.getContext('2d');
  c.width = c.height = D * d; g.scale(d, d); g.translate(D / 2, D / 2);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU - TAU / 4, long = i % 15 === 0, on = i / n < part, r = D / 2 - 1;
    g.strokeStyle = `oklch(0.94 0.008 275 / ${on ? 1 : long ? 0.6 : 0.26})`; g.lineWidth = on || long ? 2 : 1;
    g.beginPath(); g.moveTo(r * Math.cos(a), r * Math.sin(a)); g.lineTo((r - (long ? 15 : 8)) * Math.cos(a), (r - (long ? 15 : 8)) * Math.sin(a)); g.stroke();
  }
}
// The largest square, and the name across its foot.
function makeMiddle(box, inner, big) {
  const side = Math.floor(inner * Math.SQRT2 * (big ? 0.93 : 0.96)), el = document.createElement('div');
  el.className = 'd-mid'; el.style.setProperty('--sq', `${side}px`);
  el.innerHTML = '<a class="d-pic"><img alt=""></a><div class="d-name"></div>';
  box.append(el);
  return (label, sub, src, href) => {
    const a = el.firstChild, img = a.firstChild, name = el.lastChild;
    if (href) a.href = href;
    if (src) { img.remove(); img.src = src; a.append(img); }
    a.hidden = !src && !img.getAttribute('src');
    name.innerHTML = `<h1 class="ly-title">${esc(label)}</h1><div class="ly-sub">${sub}</div>`;
    kit.fitLine(name.firstChild, kit.phone() ? innerWidth - 40 : side * (big ? 1.34 : 1.2), kit.phone() ? 50 : side * (big ? 0.27 : 0.21));
  };
}

/* ---------- menu ---------- */

function menu(root, signal) {
  root.innerHTML = `<header class="d-top">${mark()}</header><div class="bar d-sides"></div><div class="d-dial"></div><div class="bar d-series"></div>`;
  const [, sides, box, list] = root.children;
  let dial, say;
  const hold = (id) => {
    st.at[st.side] = id;
    box.querySelectorAll('.d-slot').forEach((s) => s.classList.toggle('is-held', s.dataset.id === id));
    say(toys[id].name, esc(toys[id].tag), kit.stillOf(id), kit.page(id));
    list.querySelectorAll('.w').forEach((b) => b.classList.toggle('is-home', b.dataset.roll === kit.homeOf(id)));
  };
  const light = (roll) => { box.classList.toggle('is-on', !!roll); box.querySelectorAll('.d-slot').forEach((s) => s.classList.toggle('is-lit', s.dataset.roll === roll)); };
  function deal() {
    const low = kit.phone(), H = innerHeight - 46, keys = kit.seriesOf(st.side);
    // A phone holds one series at a time: the dial is small.
    if (low && !keys.includes(st.roll)) st.roll = kit.homeOf(st.at[st.side]);
    const ids = kit.rollIds(st.side, low ? st.roll : 'all');
    dial = makeDial(box, ids, low ? Math.min(innerWidth - 24, H * 0.56) : Math.min(H - 36, innerWidth * 0.62), { rings: ids.length > 40 ? 2 : 1 });
    drawFace(box); say = makeMiddle(box, dial.inner, !low);
    sides.innerHTML = w('data-side="toys"', st.side === 'toys', 'Toys') + w('data-side="vistas"', st.side === 'vistas', 'Vistas');
    list.innerHTML = keys.map((k) => w(`data-roll="${k}"`, low ? st.roll === k : st.roll === k, `<span class="d-sn">${esc(series[k].name)}</span>${hex(k)}`)).join('');
    hold(ids.includes(st.at[st.side]) ? st.at[st.side] : dial.spots[0].id);
    light(low ? '' : st.roll);
  }
  deal();
  root.addEventListener('click', (e) => {
    const b = e.target.closest('.w');
    if (!b) return;
    if (b.dataset.side) { st.side = b.dataset.side; st.roll = ''; deal(); return; }
    st.roll = st.roll === b.dataset.roll && !kit.phone() ? '' : b.dataset.roll;
    if (kit.phone()) { deal(); return; }
    list.querySelectorAll('.w').forEach((x) => x.setAttribute('aria-pressed', x.dataset.roll === st.roll));
    light(st.roll);
    if (st.roll) hold(dial.spots.find((s) => kit.homeOf(s.id) === st.roll).id);
  }, { signal });
  const over = (e) => {
    const s = e.target.closest?.('.d-slot'), b = e.target.closest?.('.d-series .w');
    if (s && s.dataset.id !== st.at[st.side]) hold(s.dataset.id);
    if (!kit.phone()) light(b ? b.dataset.roll : st.roll);
  };
  root.addEventListener('pointerover', over, { signal }); root.addEventListener('focusin', over, { signal });
  // The wheel and the arrow keys step round the dial.
  const step = (by) => { const a = dial.spots.filter((s) => kit.phone() || !st.roll || kit.homeOf(s.id) === st.roll), i = a.findIndex((s) => s.id === st.at[st.side]); hold(a[(i + by + a.length) % a.length].id); };
  let sum = 0, last = 0;
  root.addEventListener('wheel', (e) => { e.preventDefault(); sum += e.deltaY; if (Math.abs(sum) < 40 || e.timeStamp - last < 70) return; step(Math.sign(sum)); sum = 0; last = e.timeStamp; }, { signal, passive: false });
  addEventListener('keydown', (e) => { const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (by) { e.preventDefault(); step(by); } }, { signal });
}

/* ---------- the two reading pages ---------- */

function reading(root, signal, { top, left, right, ids, rings, say }) {
  root.innerHTML = `<header class="d-top">${top}</header><div class="d-cols"><main class="d-left">${left}</main><div class="d-pin"><div class="d-dial"></div></div><div class="d-right">${right}</div></div>`;
  const box = root.querySelector('.d-dial'), low = kit.phone();
  const D = low ? Math.min(innerWidth - 24, 420) : Math.min(innerHeight - 46 - 110, innerWidth * 0.43);
  const dial = makeDial(box, ids, D, { rings, small: true });
  const tell = makeMiddle(box, ids.length ? dial.inner : D / 2 - 34, false);
  say(tell);
  // The ticks fill as the page scrolls.
  let was = -1;
  const read = () => { const room = document.documentElement.scrollHeight - innerHeight, k = room > 40 ? Math.round(scrollY / room * 180) / 180 : 0; if (k !== was) { was = k; drawFace(box, k); } };
  read(); addEventListener('scroll', read, { signal, passive: true });
  return { box, tell };
}
const part = (head, inner) => `<section class="ly-part"><h2 class="ly-lab ly-ink">${head}</h2>${inner}</section>`;

function annex(root, toy, signal) {
  const t = toys[toy], has = kit.words[toy], ps = (list) => list.map((p) => `<p>${esc(p)}</p>`).join('');
  root.classList.toggle('is-bare', !has);
  const { box } = reading(root, signal, {
    top: `<div class="bar ly-back"><a class="w" href="${kit.page(toy)}"><b>↑</b>Back to toy</a></div><span class="ly-series">${esc(series[t.series].name)}${hex(t.series)}</span>`,
    left: has ? part('Idea', `<div class="rd ly-text">${ps(has.idea)}</div>`) : '',
    right: (has ? part('How', `<div class="rd ly-text">${ps(has.how)}</div>`) + part('Made me think of this', kit.song(toy)) + part('Attributions', `<ul class="ly-attr">${kit.sourcesOf(toy).map((r) => `<li>${esc(r.what)}<em>${esc(r.lic)}</em></li>`).join('')}</ul>`) : '') + foot(),
    // Also try is the dial itself: the rest of the series.
    ids: has ? kit.shelf.filter((id) => kit.homeOf(id) === kit.homeOf(toy)) : [], rings: 1,
    say: (tell) => tell(t.name, `<span class="ly-nl">${esc(t.nl)}<i>/${esc(t.ipa)}/</i></span><br>${esc(t.tag)}`, kit.wideOf(toy), kit.page(toy)),
  });
  box.querySelector(`[data-id="${toy}"]`)?.classList.add('is-held');
  if (!has) {
    // The one line runs round the ring, as an engraving does.
    const D = box.clientWidth, r = D / 2 - 52;
    box.insertAdjacentHTML('beforeend', `<svg class="d-round" viewBox="0 0 ${D} ${D}" role="img" aria-label="${kit.NO_WORDS}"><path id="d-arc" fill="none" d="M${D / 2 - r} ${D / 2}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r} 0 1 1 ${-r * 2} 0"/><text><textPath href="#d-arc" textLength="${Math.round(TAU * r * 0.97)}">${kit.NO_WORDS}</textPath></text></svg>`);
  }
}

function credits(root, signal) {
  const REST = 'Point at a source to see its toys.', lists = kit.kinds.map(kit.sourceList);
  // The list breaks where both sides end at about the same height.
  const size = kit.kinds.map((k) => k.rows.length + 2), all = size.reduce((a, b) => a + b, 0) + 26;
  let cut = 0, sum = 26;
  while (cut < size.length && sum + size[cut] / 2 < all / 2) sum += size[cut++];
  const { box, tell } = reading(root, signal, {
    top: mark(), left: `<div class="rd d-state">${kit.statement}</div>${lists.slice(0, cut).join('')}`, right: lists.slice(cut).join('') + foot(), ids: kit.shelf, rings: 2,
    say: (t) => t('Attributions', REST),
  });
  kit.pointAtSources(root, signal, (row) => {
    box.classList.toggle('is-on', !!row?.ids.size);
    box.querySelectorAll('.d-slot').forEach((s) => s.classList.toggle('is-lit', !!row?.ids.has(s.dataset.id)));
    box.querySelector('.ly-sub').textContent = row ? row.used.join(', ') : REST;
  });
  box.addEventListener('pointerover', (e) => { const s = e.target.closest('.d-slot'); if (s) box.querySelector('.ly-sub').textContent = toys[s.dataset.id].name; }, { signal });
}

export default { key: 'd', name: 'Every toy on one dial', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
