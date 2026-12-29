// 18: the mixer. A fader per series: its cap slides over the toys, and the last one moved is in hand.
import * as kit from './kit.js';
import { fresh, sides, onControls, onStep, onPoint, name, title, picture, next, inOrder, ticks, INK, REST, reading } from './mine.js';
const { toys, series, esc, hex, mark, foot, w } = kit;
const st = fresh();
const caps = {};

const channel = (k, ids, named) => `<section class="c18-ch${named ? ' is-named' : ''}" data-key="${k}"><canvas aria-hidden="true"></canvas><i class="c18-cap"></i>${ids.map((id) => `<a class="c18-toy" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false">${named ? `<span>${esc(toys[id].name)}</span>` : ''}</a>`).join('')}<div class="bar">${w(`data-key="${k}" title="${esc(series[k].name)}" aria-label="${esc(series[k].name)}"`, false, hex(k))}</div></section>`;

function menu(root, signal) {
  const low = kit.phone();
  root.innerHTML = `<header class="mn-top">${mark()}<div class="bar mn-sides"></div></header><a class="mn-pic c18-pic"></a><div class="c18-desk"></div><div class="mn-name c18-name"></div>`;
  const desk = root.querySelector('.c18-desk'), pic = root.querySelector('.c18-pic'), say = root.querySelector('.c18-name');
  let ids, C;
  const chOf = (id) => C.find((c) => c.ids.includes(id));
  const hold = (id) => {
    st.at[st.side] = id; const c = chOf(id); caps[c.k] = id;
    C.forEach((x) => { x.el.classList.toggle('is-on', x === c); x.el.querySelector('.w').setAttribute('aria-pressed', x === c); });
    for (const el of desk.querySelectorAll('.c18-toy')) { el.classList.toggle('is-held', el.dataset.id === id); }
    c.cap.style.transform = `translateY(${c.at(c.ids.indexOf(id)).toFixed(1)}px)`;
    picture(pic, id); say.innerHTML = name(id); kit.fitLine(say.firstChild, low ? innerWidth - 24 : innerWidth * 0.44, low ? 44 : 118);
  };
  const deal = () => {
    root.querySelector('.mn-sides').innerHTML = sides(st); ids = inOrder(kit.rollIds(st.side)); const keys = [...new Set(ids.map(kit.homeOf))], named = keys.length < 5;
    desk.style.gridTemplateColumns = `repeat(${keys.length}, minmax(0, 1fr))`; desk.innerHTML = keys.map((k) => channel(k, ids.filter((id) => kit.homeOf(id) === k), named)).join('');
    C = [...desk.children].map((el, j) => {
      const k = keys[j], list = ids.filter((id) => kit.homeOf(id) === k), H = el.clientHeight - (low ? 38 : 48), W = el.clientWidth, big = Math.max(...keys.map((x) => ids.filter((id) => kit.homeOf(id) === x).length)), pitch = H / Math.max(list.length, Math.min(big, 8)), size = Math.min(pitch, W * 0.86, low ? 40 : 76), pad = (H - pitch * list.length) / 2;
      const c = { k, el, ids: list, cap: el.querySelector('.c18-cap'), at: (i) => pad + pitch * i, pitch, pad };
      el.style.setProperty('--pitch', `${pitch}px`); el.style.setProperty('--size', `${size}px`);
      el.querySelectorAll('.c18-toy').forEach((t, i) => { t.style.top = `${c.at(i).toFixed(1)}px`; });
      const i = Math.max(0, list.indexOf(caps[k] ?? list[Math.floor((list.length * ((j * 5) % 7)) / 7)])); caps[k] = list[i]; c.cap.style.transform = `translateY(${c.at(i).toFixed(1)}px)`;
      // The scale of the fader: a tick at each toy, small ones between.
      ticks(el.firstChild, (g, w2, h2) => { const x = named ? 8 : 5; for (let y = 6, n = 0; y < h2 - 4; y += pitch / Math.max(3, Math.round(pitch / 9)), n++) { g.fillStyle = INK(0.2); g.fillRect(x - 3, y, 5, 1); } for (let n = 0; n < list.length; n++) { g.fillStyle = INK(0.7); g.fillRect(x - 5, c.at(n) + pitch / 2 - 1, 10, 2); } });
      return c;
    });
    hold(st.at[st.side]);
  };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(next(ids, st.at[st.side], by)), { size: 9999 });
  onPoint(root, signal, '.c18-toy', (el) => { if (el.dataset.id !== st.at[st.side] && !drag) hold(el.dataset.id); });
  // A press or a drag on a channel moves its cap to the nearest toy.
  let drag = null, moved = false;
  const to = (e) => { const r = drag.el.getBoundingClientRect(), i = Math.max(0, Math.min(drag.ids.length - 1, Math.floor((e.clientY - r.top - drag.pad) / drag.pitch))); if (drag.ids[i] !== st.at[st.side]) { hold(drag.ids[i]); moved = true; } };
  desk.addEventListener('pointerdown', (e) => { const el = e.target.closest('.c18-ch'); if (!el || e.target.closest('.w')) return; drag = C.find((c) => c.el === el); moved = false; to(e); }, { signal });
  addEventListener('pointermove', (e) => { if (drag) to(e); }, { signal });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; }, { signal });
  desk.addEventListener('dragstart', (e) => e.preventDefault(), { signal });
  root.addEventListener('click', (e) => { const b = e.target.closest('.w[data-key]'); if (moved) { e.preventDefault(); moved = false; return; } if (b) hold(caps[b.dataset.key]); }, { signal });
}
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy), low = kit.phone();
  root.classList.toggle('is-bare', !parts.length);
  // A long fader at the right is the place in the page. Drag its cap to read on.
  root.innerHTML = `<header class="c18-head"><img src="${kit.wideOf(toy)}" alt="">${kit.back(toy)}<div class="mn-name">${title(toys[toy].name, kit.nameParts(toy))}</div></header>${parts.length ? `<div class="c18-page"><main>${parts.map(kit.partHtml).join('')}</main><aside><div class="c18-run"><canvas aria-hidden="true"></canvas>${parts.map((p, i) => `<div class="bar">${w(`data-to="${i}"`, false, p.head === 'Made me think of this' ? 'Song' : p.head)}</div>`).join('')}<i class="c18-cap"></i></div></aside></div>` : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth * 0.62, low ? 54 : 160);
  if (!parts.length || low) return;
  const run = root.querySelector('.c18-run'), cap = run.querySelector('.c18-cap'), main = root.querySelector('main'), heads = [...main.children], labs = [...run.querySelectorAll('.bar')], H = run.clientHeight - 64;
  const span = () => { const r = main.getBoundingClientRect(); return { top: r.top + scrollY - 80, len: Math.max(1, r.height - innerHeight * 0.5) }; };
  const y = (at) => 32 + H * Math.max(0, Math.min(1, at));
  const place = () => { const s = span(); cap.style.transform = `translateY(${y((scrollY - s.top) / s.len) - 21}px)`; };
  let last = 0; const s0 = span(); labs.forEach((b, i) => { const v = Math.max(last, y((heads[i].getBoundingClientRect().top + scrollY - 80 - s0.top) / s0.len)); b.style.top = `${v}px`; last = v + 42; });
  ticks(run.firstChild, (g, W, h) => { for (let t = 20; t <= h - 20; t += 8) { const big = Math.round((t - 20) / 8) % 5 === 0; g.fillStyle = INK(big ? 0.6 : 0.24); g.fillRect(W - 26 - (big ? 16 : 8), t, big ? 16 : 8, 1); } });
  reading(heads, signal, (n) => labs.forEach((b, i) => b.firstChild.setAttribute('aria-pressed', i === n)));
  addEventListener('scroll', place, { signal, passive: true }); place();
  let grab = false; run.addEventListener('pointerdown', (e) => { if (!e.target.closest('.w')) { grab = true; go(e); e.preventDefault(); } }, { signal });
  const go = (e) => { const s = span(), r = run.getBoundingClientRect(); scrollTo(0, s.top + s.len * (e.clientY - r.top - 32) / H); };
  addEventListener('pointermove', (e) => { if (grab) go(e); }, { signal }); addEventListener('pointerup', () => { grab = false; }, { signal });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-to]'); if (b) scrollTo({ top: heads[+b.dataset.to].getBoundingClientRect().top + scrollY - 80 }); }, { signal });
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone(), keys = [...new Set(ids.map(kit.homeOf))];
  // Every series is a level: its toys stand on each other, and a source lights them.
  root.innerHTML = `<header class="mn-top">${mark()}</header><div class="mn-name c18-cn">${title('Attributions', `<span>${REST}</span>`)}</div><div class="c18-cred"><main><div class="rd">${kit.statement}</div><div class="mn-list">${kit.kinds.map(kit.sourceList).join('')}</div></main><aside><div class="c18-levels">${keys.map((k) => `<div>${ids.filter((id) => kit.homeOf(id) === k).map((id) => `<a class="mn-toy" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`).join('')}<span title="${esc(series[k].name)}">${hex(k)}</span></div>`).join('')}</div></aside></div>${foot()}`;
  const all = root.querySelector('.c18-levels'), sub = root.querySelector('.ly-sub span'); kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth * 0.7, low ? 50 : 170);
  kit.pointAtSources(root, signal, (r) => { all.classList.toggle('mn-dim', !!r?.ids.size); all.querySelectorAll('.mn-toy').forEach((c) => c.classList.toggle('is-lit', !!r?.ids.has(c.dataset.id))); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c18', name: 'Mixer', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
