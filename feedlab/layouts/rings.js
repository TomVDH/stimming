// 13: one ring per series, inside each other, from the bottom left corner. The ring in hand turns.
import * as kit from './kit.js';
import { mod, fresh, sides, onControls, onStep, onPoint, name, title, picture, ticks, INK, REST, reading } from './mine.js';
const { toys, series, esc, hex, mark, foot, w } = kit;
const st = fresh();

// Rings stand on the bottom left corner of a W by H box. Short series take the inner rings.
function makeRings(box, sets, { W, H, first, last, low, handles = true }) {
  const n = sets.length, gap = n > 1 ? (last - first) / (n - 1) : 0, edge = low ? 18 : 30;
  const rings = sets.map((s, j) => {
    const r = n === 1 ? last * 0.8 : first + j * gap, a0 = Math.max(Math.asin(Math.min(0.9, (low ? 46 : 76) / r)), r > W - edge ? Math.acos((W - edge) / r) : 0), a1 = Math.acos(Math.min(1, edge / r)), span = a1 - a0;
    const size = Math.min(gap || 150, low ? 60 : 140) * (low ? 0.9 : 0.88), pitch = Math.max(span / s.ids.length, size / r), s2 = Math.min(size, pitch * r);
    return { ...s, r, a0, a1, pitch, size: Math.max(s2, size * 0.8), off: Math.floor((s.ids.length - 1) / 2) };
  });
  box.innerHTML = `<canvas aria-hidden="true"></canvas>${rings.map((q, j) => q.ids.map((id) => `<a class="c13-toy mn-toy" href="${kit.page(id)}" data-id="${id}" data-ring="${j}" aria-label="${esc(toys[id].name)}" style="width:${q.size.toFixed(1)}px;height:${q.size.toFixed(1)}px"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`).join('')).join('')}${handles ? `<div class="bar c13-hexes">${rings.map((q, j) => `<span style="left:${q.r}px">${w(`data-ring="${j}" title="${esc(series[q.k].name)}" aria-label="${esc(series[q.k].name)}"`, false, hex(q.k))}</span>`).join('')}</div>` : ''}`;
  const els = [...box.querySelectorAll('.c13-toy')], c = box.firstChild; let hand = -1;
  const place = (q) => { const mid = (q.a0 + q.a1) / 2, n = q.ids.length; els.forEach((el) => { if (+el.dataset.ring !== q.i) return; const k = mod(q.ids.indexOf(el.dataset.id) - q.off + n / 2, n) - n / 2, a = mid - k * q.pitch, out = a < q.a0 - 0.01 || a > q.a1 + 0.01; el.hidden = out; if (!out) el.style.transform = `translate(${(q.r * Math.cos(a) - q.size / 2).toFixed(1)}px,${(H - q.r * Math.sin(a) - q.size / 2).toFixed(1)}px)`; }); };
  // Each ring is a line of ticks; the ring in hand is white.
  const draw = () => ticks(c, (g) => { rings.forEach((q, j) => { const m = Math.round(q.r * 1.57 / 9), on = j === hand; for (let i = 0; i <= m; i++) { const a = i / m * Math.PI / 2, big = i % 5 === 0, l = big ? 6 : 2.5; g.strokeStyle = INK(on ? 1 : big ? 0.5 : 0.24); g.lineWidth = 1; g.beginPath(); g.moveTo(Math.cos(a) * (q.r - l), H - Math.sin(a) * (q.r - l)); g.lineTo(Math.cos(a) * (q.r + l), H - Math.sin(a) * (q.r + l)); g.stroke(); } }); });
  rings.forEach((q, i) => { q.i = i; place(q); }); draw();
  return { rings, els, place, light(j) { if (j === hand) return; hand = j; draw(); box.querySelectorAll('.c13-hexes .w').forEach((b, i) => b.setAttribute('aria-pressed', i === j)); } };
}
const setsOf = (keys) => keys.map((k) => ({ k, ids: kit.shelf.filter((id) => kit.homeOf(id) === k) })).sort((a, b) => a.ids.length - b.ids.length);

function menu(root, signal) {
  const low = kit.phone();
  root.innerHTML = `<header class="c13-top">${mark()}<div class="bar mn-sides"></div></header><a class="mn-pic c13-pic"></a><div class="c13-rings"></div><div class="mn-name c13-name"></div>`;
  const box = root.querySelector('.c13-rings'), pic = root.querySelector('.c13-pic'), say = root.querySelector('.c13-name');
  let R, run = null;
  const ringOf = (id) => R.rings.find((q) => q.ids.includes(id));
  const hold = (id) => {
    st.at[st.side] = id; const q = ringOf(id); R.light(q.i);
    R.els.forEach((el) => el.classList.toggle('is-held', el.dataset.id === id));
    picture(pic, id); say.innerHTML = name(id); kit.fitLine(say.firstChild, low ? innerWidth * 0.62 : innerWidth * 0.4, low ? 44 : 120);
  };
  // The ring turns until the toy stands on its middle.
  const turn = (id) => {
    const q = ringOf(id), n = q.ids.length, from = q.off, to = q.ids.indexOf(id), d = mod(to - from + n / 2, n) - n / 2;
    run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true });
    kit.play(Math.min(480, 130 + Math.abs(d) * 50), (k) => { q.off = k === 1 ? to : from + d * (1 - (1 - k) ** 3); R.place(q); }, run.signal); hold(id);
  };
  const deal = () => {
    root.querySelector('.mn-sides').innerHTML = sides(st);
    const W = root.clientWidth, H = innerHeight - 46, sets = setsOf(kit.seriesOf(st.side)), many = sets.length > 3;
    run?.abort(); R = makeRings(box, sets, { W, H, low, first: low ? (many ? 62 : 200) : many ? 132 : 330, last: low ? (many ? 440 : 400) : Math.min(H - 104, W * 0.53) });
    const q = ringOf(st.at[st.side]); q.off = q.ids.indexOf(st.at[st.side]); R.place(q); hold(st.at[st.side]);
  };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => { const q = ringOf(st.at[st.side]), i = q.ids.indexOf(st.at[st.side]) + by; if (i >= 0 && i < q.ids.length) return turn(q.ids[i]); const o = R.rings[mod(q.i + by, R.rings.length)]; turn(o.ids[by > 0 ? 0 : o.ids.length - 1]); });
  onPoint(root, signal, '.c13-toy', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
  root.addEventListener('click', (e) => { const b = e.target.closest('.w[data-ring]'); if (b) { const q = R.rings[+b.dataset.ring]; turn(q.ids[Math.round(mod(q.off, q.ids.length)) % q.ids.length]); } }, { signal });
}
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy), low = kit.phone();
  root.classList.toggle('is-bare', !parts.length);
  // Each part of the page is a ring. The ring in white is the part you read.
  root.innerHTML = `<img class="c13-wide" src="${kit.wideOf(toy)}" alt=""><header class="c13-top">${kit.back(toy)}</header><div class="mn-name c13-head">${title(toys[toy].name, kit.nameParts(toy))}</div>${parts.length ? `<div class="c13-body"><aside class="c13-turn"><canvas aria-hidden="true"></canvas>${parts.map((p, i) => `<div class="bar">${w(`data-to="${i}"`, false, p.head === 'Made me think of this' ? 'Song' : p.head)}</div>`).join('')}</aside><main>${parts.map(kit.partHtml).join('')}</main></div>` : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth * 0.56, low ? 54 : 160);
  if (!parts.length) return;
  const c = root.querySelector('.c13-turn canvas'), heads = [...root.querySelectorAll('.ly-part')], labs = [...root.querySelectorAll('.c13-turn .w')];
  if (!low) labs.forEach((b, i) => { const r = 150 + (parts.length - 1 - i) * 74, a = 0.86; b.parentElement.style.cssText = `left:${r * Math.cos(a)}px;bottom:${r * Math.sin(a)}px`; });
  const draw = (on) => { labs.forEach((b, i) => b.setAttribute('aria-pressed', i === on)); if (!low) ticks(c, (g, W, H) => { parts.forEach((p, j) => { const r = 150 + (parts.length - 1 - j) * 74, m = Math.round(r * 1.57 / 7); for (let i = 0; i <= m; i++) { const a = i / m * Math.PI / 2, big = i % 5 === 0, l = big ? 9 : 4; g.strokeStyle = INK(j === on ? (big ? 1 : 0.6) : big ? 0.3 : 0.14); g.lineWidth = j === on && big ? 2 : 1; g.beginPath(); g.moveTo(Math.cos(a) * (r - l), H - Math.sin(a) * (r - l)); g.lineTo(Math.cos(a) * (r + l), H - Math.sin(a) * (r + l)); g.stroke(); } }); }); };
  reading(heads, signal, draw);
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-to]'); if (b) scrollTo({ top: heads[+b.dataset.to].getBoundingClientRect().top + scrollY - 90 }); }, { signal });
}
function credits(root, signal) {
  const low = kit.phone(), W = document.documentElement.clientWidth, H = innerHeight - 46, bw = low ? W : Math.round(Math.min(W * 0.43, H - 150)), bh = low ? 270 : bw + 20;
  root.innerHTML = `<header class="c13-top">${mark()}</header><div class="mn-name c13-head">${title('Attributions', `<span>${REST}</span>`)}</div><div class="c13-body is-cred"><aside class="c13-turn"><div class="c13-rings" style="height:${bh}px"></div></aside><main><div class="rd">${kit.statement}</div><div class="mn-list c13-list">${kit.kinds.map(kit.sourceList).join('')}</div>${foot()}</main></div>`;
  const box = root.querySelector('.c13-rings'), sub = root.querySelector('.ly-sub span');
  makeRings(box, setsOf([...kit.seriesOf('toys'), ...kit.seriesOf('vistas')]), { W: bw, H: bh, low, first: low ? 40 : 70, last: low ? bh - 16 : bw - 26, handles: false });
  kit.fitLine(root.querySelector('.ly-title'), low ? W - 40 : W * 0.62, low ? 50 : 160);
  kit.pointAtSources(root, signal, (r) => { box.classList.toggle('mn-dim', !!r?.ids.size); box.querySelectorAll('.mn-toy').forEach((c) => c.classList.toggle('is-lit', !!r?.ids.has(c.dataset.id))); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c13', name: 'Rings', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
