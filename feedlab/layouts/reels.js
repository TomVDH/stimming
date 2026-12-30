// 15: three reels. The series, the names and the pictures roll, and meet on one line.
import * as kit from './kit.js';
import { mod, fresh, sides, onControls, onStep, name, title, inOrder, REST, reading } from './mine.js';
const { toys, series, esc, hex, mark, foot, w } = kit;
const st = fresh();

// A reel: items of one height, placed round the line. Only the items on view are in the page.
// `open` px on each side of the line stay free for the name in hand.
function reel(box, { size, make, loop = true, open = 0 }) {
  let list = [], at = 0, line = 0, H = 0; const live = new Map();
  const place = (p = at) => {
    at = p; const n = list.length, half = Math.ceil(H / size) + 1, seen = new Set(), wrap = loop && n * size > H + size;
    for (let i = Math.floor(p) - half; i <= Math.ceil(p) + half; i++) {
      const k = wrap ? mod(i, n) : i; if (k < 0 || k >= n) continue; const y = line + (i - p) * size + Math.max(-1, Math.min(1, i - p)) * open;
      if (y > H + size || y < -size || seen.has(k)) continue; seen.add(k);
      let el = live.get(k); if (!el) { box.insertAdjacentHTML('beforeend', make(list[k], k)); el = box.lastElementChild; live.set(k, el); }
      el.style.transform = `translateY(${(y - size / 2).toFixed(1)}px)`;
    }
    for (const [k, el] of live) if (!seen.has(k)) { el.remove(); live.delete(k); }
  };
  return { set(l, p) { box.replaceChildren(); live.clear(); list = l; H = box.clientHeight; line = +box.dataset.line * H; place(p); }, place, get at() { return at; }, get n() { return list.length; }, mark(k) { for (const [i, el] of live) el.classList.toggle('is-held', i === k); } };
}

function menu(root, signal) {
  const low = kit.phone(), H = innerHeight - 46, pic = low ? Math.min(innerWidth - 60, H * 0.38) : Math.min(innerWidth * 0.36, H * 0.66), step = low ? 44 : 62;
  root.innerHTML = `<header class="c15-top">${mark()}<div class="bar mn-sides"></div></header><div class="c15-reel is-series" data-line="${low ? 0.5 : 0.52}"></div><div class="c15-reel is-names" data-line="${low ? 0.5 : 0.52}"></div><div class="c15-reel is-pics" data-line="${low ? 0.5 : 0.52}" style="${low ? `height:${pic + 40}px` : `width:${pic}px`}"></div><div class="mn-name c15-name"></div>`;
  const [a, b, c] = root.querySelectorAll('.c15-reel'), say = root.querySelector('.c15-name');
  const A = reel(a, { size: low ? 42 : 66, loop: false, make: (k, i) => `<div class="bar c15-it">${w(`data-key="${i}" title="${esc(series[k].name)}"`, false, `${hex(k)}<span>${esc(series[k].name)}</span>`)}</div>` });
  const B = reel(b, { size: step, open: low ? 26 : 54, make: (id) => `<a class="c15-it c15-toy" href="${kit.page(id)}" data-id="${id}"><img src="${kit.iconOf(id)}" alt="" draggable="false"><span>${esc(toys[id].name)}</span></a>` });
  const C = reel(c, { size: pic + 12, make: (id) => `<a class="c15-it c15-shot" href="${kit.page(id)}" data-pic="${id}" style="height:${pic}px;margin-top:6px"><img src="${kit.stillOf(id)}" alt="" draggable="false"></a>` });
  let ids, keys, run = null;
  const hold = (i) => {
    const id = ids[i]; st.at[st.side] = id; const k = keys.indexOf(kit.homeOf(id));
    B.mark(i); C.mark(i); A.mark(k); a.querySelectorAll('.w').forEach((x) => x.setAttribute('aria-pressed', +x.dataset.key === k));
    say.innerHTML = name(id); kit.fitLine(say.firstChild, low ? innerWidth - 24 : innerWidth - pic - 60 - (innerWidth * 0.2), low ? 46 : 132);
  };
  // All three reels run together and stop together.
  const roll = (i, ms) => {
    const n = ids.length, from = B.at, d = mod(i - from + n / 2, n) - n / 2, ka = A.at, kb = keys.indexOf(kit.homeOf(ids[i]));
    root.classList.add('is-rolling'); run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true });
    kit.play(ms ?? Math.min(620, 140 + Math.abs(d) * 45), (t) => { const e = 1 - (1 - t) ** 3; B.place(t === 1 ? i : from + d * e); C.place(t === 1 ? i : from + d * e); A.place(t === 1 ? kb : ka + (kb - ka) * e); if (t === 1) { root.classList.remove('is-rolling'); hold(i); } }, run.signal);
  };
  const deal = () => {
    root.querySelector('.mn-sides').innerHTML = sides(st); run?.abort(); root.classList.remove('is-rolling');
    ids = inOrder(kit.rollIds(st.side)); keys = [...new Set(ids.map(kit.homeOf))]; const i = Math.max(0, ids.indexOf(st.at[st.side]));
    A.set(keys, keys.indexOf(kit.homeOf(ids[i]))); B.set(ids, i); C.set(ids, i); hold(i);
  };
  deal(); onControls(root, st, signal, deal);
  const now = () => ids.indexOf(st.at[st.side]); let want = null;
  onStep(root, signal, (by) => { want = mod((run && !run.signal.aborted && root.classList.contains('is-rolling') ? want : now()) + by, ids.length); roll(want); }, { touch: 'y', size: 40 });
  // A press rolls a toy to the line. On the line, it opens.
  root.addEventListener('click', (e) => {
    const s = e.target.closest('[data-key]'), t = e.target.closest('.c15-toy, .c15-shot');
    if (s) { const j = ids.findIndex((id) => kit.homeOf(id) === keys[+s.dataset.key]); roll(j); return; }
    if (t && !t.classList.contains('is-held')) { e.preventDefault(); roll(ids.indexOf(t.dataset.id ?? t.dataset.pic)); }
  }, { signal });
}
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy), low = kit.phone();
  root.classList.toggle('is-bare', !parts.length);
  // The heads are a reel on the line: the part you read stands on it.
  root.innerHTML = `<header class="c15-open"><img src="${kit.wideOf(toy)}" alt="">${kit.back(toy)}<div class="mn-name">${title(toys[toy].name, kit.nameParts(toy))}</div></header>${parts.length ? `<div class="c15-page"><aside><div class="c15-reel is-heads" data-line="0.42"></div></aside><main>${parts.map(kit.partHtml).join('')}</main></div>` : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth * 0.7, low ? 54 : 170);
  if (!parts.length) return;
  const heads = [...root.querySelectorAll('.ly-part')], R = reel(root.querySelector('.c15-reel'), { size: low ? 34 : 84, loop: false, make: (p, i) => `<button type="button" class="c15-it c15-hd" data-to="${i}">${p.head === 'Made me think of this' ? 'Song' : p.head}</button>` });
  let first = true, run = null; R.set(parts, 0);
  reading(heads, signal, (n) => { if (first) { first = false; R.place(n); R.mark(n); return; } run?.abort(); run = new AbortController(); const from = R.at; kit.play(200, (t) => { R.place(from + (n - from) * t); R.mark(n); }, run.signal); });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-to]'); if (b) scrollTo({ top: heads[+b.dataset.to].getBoundingClientRect().top + scrollY - (low ? 120 : 90) }); }, { signal });
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone(), size = low ? 58 : 112;
  root.innerHTML = `<header class="c15-top">${mark()}</header><aside class="c15-used"><div class="c15-reel is-used" data-line="0.5"></div></aside><div class="mn-name c15-cn">${title('Attributions', `<span>${REST}</span>`)}</div><main class="c15-cred"><div class="rd">${kit.statement}</div><div class="mn-list">${kit.kinds.map(kit.sourceList).join('')}</div></main>${foot()}`;
  const sub = root.querySelector('.ly-sub span'), R = reel(root.querySelector('.is-used'), { size, make: (id) => `<a class="c15-it mn-toy" href="${kit.page(id)}" data-id="${id}" title="${esc(toys[id].name)}" style="height:${size}px"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>` });
  let run = null; const box = root.querySelector('.is-used');
  // The reel rolls once and stops on the toys of the source.
  const show = (list, lit) => { run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true }); const mid = (list.length - 1) / 2; R.set(list, mid - 2.4); box.classList.toggle('is-lit', lit); kit.play(240, (t) => R.place(mid - 2.4 * (1 - t) ** 2), run.signal); };
  R.set(ids, 0); kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 96 : innerWidth - 300, low ? 42 : 180);
  let was = null;
  kit.pointAtSources(root, signal, (r) => { if (r === was) return; was = r; const list = r ? ids.filter((id) => r.ids.has(id)) : ids; show(list.length ? list : ids, !!list.length && !!r); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c15', name: 'Reels', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
