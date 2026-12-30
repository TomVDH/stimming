// 46: twelve o'clock. The live dial, whole: twelve square flash boxes on the clock, over the full picture.
// The next twelve come in order, so every toy has its hour.
import * as kit from './kit.js';
import { mod, fresh, top, fill, listOf, onControls, onStep, onPoint, name, title, picture, inOrder, ticks, INK, reading, REST } from './mine.js';
const { toys, esc, mark, foot } = kit;
const st = fresh();
const TAU = Math.PI * 2;
// The dial: `box` gets twelve places. set(ids) deals, point(i) turns the hand.
function clock(box, { cell, r }) {
  box.innerHTML = '<canvas class="c24-face" aria-hidden="true"></canvas><div class="c24-hours"></div>'; const face = box.firstChild, hours = box.lastChild; let hand = 0;
  Object.assign(box.style, { width: `${(r + cell / 2) * 2}px`, height: `${(r + cell / 2) * 2}px` }); box.style.setProperty('--cell', `${cell}px`);
  // The face stands just inside the boxes: sixty ticks and the hand.
  const draw = () => ticks(face, (g, W) => { const c = W / 2, r1 = r - cell * 0.68; for (let n = 0; n < 60; n++) { const a = n / 60 * TAU, big = n % 5 === 0; g.strokeStyle = INK(big ? 0.9 : 0.5); g.lineWidth = big ? 3 : 1.5; const r0 = r1 - (big ? 12 : 6); g.beginPath(); g.moveTo(c + r0 * Math.sin(a), c - r0 * Math.cos(a)); g.lineTo(c + r1 * Math.sin(a), c - r1 * Math.cos(a)); g.stroke(); } if (hand === null) return; const a = hand / 12 * TAU, h0 = r1 - 52; g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(c + h0 * Math.sin(a), c - h0 * Math.cos(a)); g.lineTo(c + r1 * Math.sin(a), c - r1 * Math.cos(a)); g.stroke(); });
  let run = null;
  return {
    hours,
    set(ids) { hours.innerHTML = ids.map((id, i) => { const a = i / 12 * TAU; return `<a class="c24-hour" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}" style="left:${Math.round(r + cell / 2 + r * Math.sin(a) - cell / 2)}px;top:${Math.round(r + cell / 2 - r * Math.cos(a) - cell / 2)}px"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`; }).join(''); },
    // The hand goes the short way round, in film frames.
    point(i, signal, now) { run?.abort(); if (i === null || hand === null || now) { hand = i; draw(); return; } run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true }); const from = hand, d = mod(i - from + 6, 12) - 6; kit.play(170, (k) => { hand = k === 1 ? i : from + d * (1 - (1 - k) ** 2); draw(); }, run.signal); },
  };
}
const marks = (n) => n > 1 ? Array.from({ length: n }, (_, i) => `<button type="button" data-hand="${i}" aria-label="Twelve toys, ${i + 1}" aria-pressed="false"><i></i></button>`).join('') : '';

function menu(root, signal) {
  root.innerHTML = `<a class="mn-pic c24-pic" data-movie></a>${top()}<div class="c24-dial"></div><div class="c24-mid"></div><nav class="c24-marks" aria-label="Twelve toys at a time"></nav>`;
  const low = kit.phone(), W = root.clientWidth, H = innerHeight - 46, cell = low ? Math.floor(W * 0.19) : Math.round(Math.min(128, H * 0.142)), r = low ? (W - 16 - cell) / 2 : (H - 28 - cell) / 2;
  const dial = clock(root.querySelector('.c24-dial'), { cell, r }), mid = root.querySelector('.c24-mid'), pic = root.querySelector('.c24-pic'), rail = root.querySelector('.c24-marks'); let ids, dozen = -1;
  const hold = (id) => {
    const i = ids.indexOf(id), n = Math.floor(i / 12), again = n !== dozen; st.at[st.side] = id;
    if (again) { dozen = n; dial.set(ids.slice(n * 12, n * 12 + 12)); [...rail.children].forEach((b, k) => b.setAttribute('aria-pressed', k === n)); }
    for (const h of dial.hours.children) h.classList.toggle('is-held', h.dataset.id === id);
    dial.point(i % 12, signal, again && i % 12 === 0 && !low); picture(pic, id);
    mid.innerHTML = `<div class="mn-name">${name(id)}</div>`; kit.fitLine(mid.querySelector('.ly-title'), (r * 0.866 - cell / 2) * 2 - (low ? 4 : 24), low ? 40 : 104);
  };
  const deal = () => { ids = listOf(st); fill(root, st); dozen = -1; rail.innerHTML = marks(Math.ceil(ids.length / 12)); hold(st.at[st.side]); };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(ids[mod(ids.indexOf(st.at[st.side]) + by, ids.length)]));
  onPoint(root, signal, '.c24-hour', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-hand]'); if (b) hold(ids[+b.dataset.hand * 12]); const s = low && e.target.closest('.c24-hour'); if (s && !s.classList.contains('is-held')) { e.preventDefault(); hold(s.dataset.id); } }, { signal });
}
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy), low = kit.phone();
  root.classList.toggle('is-bare', !parts.length);
  // The picture stays; the words pass over it on a dark plate. The parts stand in flash boxes.
  root.innerHTML = `<a class="mn-pic c24-pic" data-movie></a><nav class="c24-parts">${parts.map((p, i) => `<button type="button" data-go="${i}" aria-current="false">${p.key}</button>`).join('')}</nav><main><header>${kit.back(toy)}${title(toys[toy].name, kit.nameParts(toy))}</header>${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}</main>`;
  picture(root.querySelector('.c24-pic'), toy); const h = root.querySelector('header'); kit.fitLine(root.querySelector('.ly-title'), h.clientWidth - (low ? 0 : 40), low ? 70 : 170);
  const heads = [...root.querySelectorAll('.ly-part')], keys = [...root.querySelectorAll('[data-go]')];
  if (heads.length) reading([h, ...heads], signal, (n) => keys.forEach((k, i) => k.setAttribute('aria-current', i === n - 1)));
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) scrollTo({ top: heads[+b.dataset.go].getBoundingClientRect().top + scrollY - 90, behavior: kit.calm() ? 'auto' : 'smooth' }); }, { signal });
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone(), W = root.clientWidth, H = innerHeight - 46;
  root.innerHTML = `<div class="c24-cred"><aside><header>${mark()}</header><div class="c24-dial"></div><div class="c24-mid">${title('Attributions', `<span>${REST}</span>`)}</div><nav class="c24-marks"></nav></aside><main><div class="rd">${kit.statement}</div><div class="mn-list">${kit.kinds.map(kit.sourceList).join('')}</div>${foot()}</main></div>`;
  const side = low ? W * 0.94 : Math.min(W * 0.44, H - 110), cell = Math.round(side * 0.155), r = (side - cell) / 2, dial = clock(root.querySelector('.c24-dial'), { cell, r }), rail = root.querySelector('.c24-marks'), sub = root.querySelector('.ly-sub span');
  kit.fitLine(root.querySelector('.ly-title'), (r - cell) * 2 - 6, 90);
  let list = ids, was = null, at = 0;
  const show = (n) => { at = n; dial.set(list.slice(n * 12, n * 12 + 12)); [...rail.children].forEach((b, k) => b.setAttribute('aria-pressed', k === n)); };
  const deal = (r) => { list = r?.ids.size ? ids.filter((id) => r.ids.has(id)) : ids; rail.innerHTML = marks(Math.ceil(list.length / 12)); dial.point(null); show(0); sub.textContent = r ? r.used.join(', ') : REST; };
  deal(null); kit.pointAtSources(root, signal, (r) => { if (r === was) return; was = r; deal(r); });
  onPoint(root, signal, '.c24-hour', (el) => { dial.point([...dial.hours.children].indexOf(el), signal); sub.textContent = toys[el.dataset.id].name; });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-hand]'); if (b && +b.dataset.hand !== at) show(+b.dataset.hand); }, { signal });
}
export default { key: 'c24', name: 'Twelve o\u2019clock', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
