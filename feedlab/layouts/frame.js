// 12: the frame. Every toy runs round the edge of the screen, and the picture fills the middle.
import * as kit from './kit.js';
import { fresh, sides, rolls, listOf, onControls, onStep, onPoint, name, title, picture, next, inOrder, mod, REST } from './mine.js';
const { toys, esc, mark, foot } = kit;
const st = fresh();

// Cells round the edge, clockwise from the wordmark. `cut` cells at the top left hold the wordmark.
function edge(n, W, H, low, word) {
  let best = null;
  for (let N = low ? 7 : 9; N <= (low ? 7 : 40); N++) for (let M = 5; M <= 30; M++) {
    const w = W / N, h = H / M, cut = Math.ceil(word / w), C = 2 * (N + M) - 4 - cut;
    if (C < n && !low) continue;
    const bad = Math.abs(Math.log(w / h)) * 6 + (low ? 0 : (C - n) * 0.12); if (!best || bad < best.bad) best = { N, M, w, h, cut, C, bad };
  }
  const { N, M, w, h, cut } = best;
  best.at = (i) => { i += cut; const [x, y, side] = i < N ? [i, 0, 'top'] : i < N + M - 1 ? [N - 1, i - N + 1, 'right'] : i < 2 * N + M - 2 ? [2 * N + M - 3 - i, M - 1, 'bottom'] : [0, 2 * (N + M) - 4 - i, 'left']; return { x: x * w, y: y * h, side }; };
  return best;
}
const cell = (id, p, e, icon) => `<a class="c12-toy mn-toy${icon ? '' : ' is-still'}" href="${kit.page(id)}" data-id="${id}" data-edge="${p.side}" aria-label="${esc(toys[id].name)}" style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px;width:${e.w.toFixed(1)}px;height:${e.h.toFixed(1)}px"><img src="${icon ? kit.iconOf(id) : kit.stillOf(id)}" alt="" draggable="false"></a>`;

function menu(root, signal) {
  root.innerHTML = `<div class="c12-word">${mark()}</div><div class="c12-mid"><header class="mn-top"><div class="bar mn-sides"></div><div class="bar mn-rolls"></div></header><a class="mn-pic c12-pic"></a></div><nav class="c12-ring"></nav><i class="c12-stem"></i><div class="mn-name c12-name"></div>`;
  const low = kit.phone(), ring = root.querySelector('.c12-ring'), mid = root.querySelector('.c12-mid'), say = root.querySelector('.c12-name'), stem = root.querySelector('.c12-stem'), pic = root.querySelector('.c12-pic');
  let ids, e, W, H;
  // A phone holds a part of the toys, so there the ring turns and the toy in hand stays at the foot.
  const lay = () => {
    const n = ids.length, C = e.C, turn = n > C, home = turn ? e.N + e.M - 1 + Math.floor(e.N / 2) - e.cut : 0, at = ids.indexOf(st.at[st.side]);
    const list = turn ? Array.from({ length: C }, (_, s) => [ids[mod(at + s - home, n)], s]) : ids.map((id, i) => [id, Math.round(i * C / n)]);
    ring.innerHTML = list.map(([id, s]) => cell(id, e.at(s), e, st.side === 'toys')).join('');
  };
  const hold = (id) => {
    st.at[st.side] = id; if (ids.length > e.C) lay();
    let el; for (const c of ring.children) { const on = c.dataset.id === id; c.classList.toggle('is-held', on); if (on) el = c; }
    picture(pic, id); say.innerHTML = name(id); kit.fitLine(say.firstChild, low ? W - e.w * 2 - 24 : W * 0.44, low ? 40 : 124);
    // The name grows out of the toy, inward.
    const x = parseFloat(el.style.left), y = parseFloat(el.style.top), side = el.dataset.edge, w = say.offsetWidth, h = say.offsetHeight, bar = pic.offsetTop + e.h, L = e.w, R = W - e.w - w, B = H - e.h - h, cap = (v, a, b) => Math.max(a, Math.min(b, v));
    say.style.left = `${side === 'left' ? L : side === 'right' ? R : cap(x + e.w / 2 - w / 2, L, R)}px`; say.style.top = `${side === 'top' ? bar : side === 'bottom' ? B : cap(y + e.h / 2 - say.firstChild.offsetHeight / 2, bar, B)}px`;
    say.classList.toggle('is-end', side === 'right');
    stem.style.cssText = side === 'top' ? `left:${x + e.w / 2 - 3}px;top:${e.h}px;height:${bar - e.h}px` : 'display:none';
  };
  const deal = () => {
    ids = listOf(st); W = root.clientWidth; H = innerHeight - 46; e = edge(ids.length, W, H, low, low ? 170 : 236);
    root.querySelector('.mn-sides').innerHTML = sides(st); root.querySelector('.mn-rolls').innerHTML = rolls(st);
    mid.style.cssText = `inset:${e.h}px ${e.w}px`; root.firstChild.style.cssText = `width:${e.w * e.cut}px;height:${e.h}px`;
    lay(); hold(st.at[st.side]);
  };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(next(ids, st.at[st.side], by)));
  onPoint(root, signal, '.c12-toy', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
}
function annex(root, toy) {
  const parts = kit.annexParts(toy);
  root.classList.toggle('is-bare', !parts.length);
  // The toy's picture is the frame. The words stand in a dark window inside it.
  root.innerHTML = `<div class="c12-back"><img src="${kit.wideOf(toy)}" alt=""></div><div class="c12-open">${kit.back(toy)}<div class="mn-name">${title(toys[toy].name, kit.nameParts(toy))}</div></div><main class="c12-win">${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}</main>`;
  kit.fitLine(root.querySelector('.ly-title'), kit.phone() ? innerWidth - 56 : innerWidth * 0.6, kit.phone() ? 52 : 150);
}
function credits(root, signal) {
  const low = kit.phone(), W = document.documentElement.clientWidth, H = innerHeight - 46, ids = inOrder(kit.shelf), e = edge(ids.length, W, H, low, low ? 170 : 236);
  root.innerHTML = `<nav class="c12-ring is-fixed"></nav><div class="c12-word is-fixed" style="width:${e.w * e.cut}px;height:${e.h}px">${mark()}</div><main class="c12-in" style="padding:${e.h + 34}px ${e.w + (low ? 12 : 44)}px ${e.h}px"><div class="mn-name">${title('Attributions', `<span>${REST}</span>`)}</div><div class="rd c12-state">${kit.statement}</div><div class="mn-list c12-list">${kit.kinds.map(kit.sourceList).join('')}</div>${foot()}</main>`;
  const ring = root.firstChild, sub = root.querySelector('.ly-sub span'), lay = (list) => { ring.innerHTML = list.slice(0, e.C).map((id, i) => cell(id, e.at(Math.round(i * e.C / Math.min(e.C, list.length))), e, true)).join(''); };
  ring.style.cssText = `height:${H}px;--ew:${e.w}px;--eh:${e.h}px`; lay(ids);
  kit.fitLine(root.querySelector('.ly-title'), W - e.w * 2 - (low ? 24 : 88), low ? 46 : 150);
  // A phone's frame is short, so it shows only the toys of the source.
  kit.pointAtSources(root, signal, (r) => { if (low) lay(r?.ids.size ? ids.filter((id) => r.ids.has(id)) : ids); ring.classList.toggle('mn-dim', !!r?.ids.size); ring.querySelectorAll('.mn-toy').forEach((c) => c.classList.toggle('is-lit', !!r?.ids.has(c.dataset.id))); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c12', name: 'Frame', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
