// 48: honeycomb. The series' own shape, the hexagon, at the size of the page: every toy in a cell, the picture in the middle.
import * as kit from './kit.js';
import { fresh, top, fill, listOf, onControls, onStep, onPoint, next, name, title, picture, inOrder, REST } from './mine.js';
const { toys, series, esc, mark, foot } = kit;
const st = fresh();
/* ---------- the comb: cells with a point at the top, in steps across (q) and down (r) ---------- */
const Y = Math.sqrt(3) / 2, S = 1 / Math.sqrt(3);
const at = (q, r) => [q + r / 2, r * Y], ring = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
// Every cell whose middle lies in the box, for a cell 1 wide.
const cells = (x0, y0, x1, y1) => { const a = []; for (let r = Math.ceil(y0 / Y); r * Y <= y1; r++) for (let q = Math.ceil(x0 - r / 2); q + r / 2 <= x1; q++) a.push([q, r]); return a; };
// The outline of a group of cells, as a clip-path. (x, y) is the place of cell 0, 0.
function outline(list, w, x, y) {
  const P = [[0, -S], [0.5, -S / 2], [0.5, S / 2], [0, S], [-0.5, S / 2], [-0.5, -S / 2]], key = (a) => a.map((v) => Math.round(v * 1000)).join(), edge = new Map();
  for (const c of list) { const [cx, cy] = at(...c), v = P.map(([a, b]) => [cx + a, cy + b]); v.forEach((a, i) => { const b = v[(i + 1) % 6], back = `${key(b)}|${key(a)}`; if (edge.has(back)) edge.delete(back); else edge.set(`${key(a)}|${key(b)}`, [a, b]); }); }
  const from = new Map([...edge.values()].map(([a, b]) => [key(a), [a, b]])), out = []; let e = from.values().next().value;
  for (let n = 0; n < from.size; n++) { out.push(e[0]); e = from.get(key(e[1])); }
  return `polygon(${out.map(([a, b]) => `${(x + a * w).toFixed(1)}px ${(y + b * w).toFixed(1)}px`).join(',')})`;
}
// The picture comes in cell by cell: dark, white, then the picture.
const sweep = (list, w, x, y, d) => list.map((c) => { const [a, b] = at(...c); return `<i class="c26-hex" style="left:${x + a * w}px;top:${y + b * w}px;--w:${w}px;--d:${Math.round(d(...c) * 45)}ms"></i>`; }).join('');
const cell = (id, w, x, y, c, i = 0) => { const [a, b] = at(...c); return `<a class="c26-toy" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}" style="left:${Math.round(x + a * w)}px;top:${Math.round(y + b * w)}px;--w:${w}px;--c:${series[kit.homeOf(id)].color};--n:${i}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`; };

function menu(root, signal) {
  root.innerHTML = `${top()}<div class="c26-comb"></div>`;
  const low = kit.phone(), comb = root.querySelector('.c26-comb'), W = comb.clientWidth, H = comb.clientHeight, R = low ? 2 : 3; let ids, w, x, y, core;
  const hold = (id) => {
    st.at[st.side] = id; for (const s of comb.querySelectorAll('.c26-toy')) s.classList.toggle('is-held', s.dataset.id === id);
    picture(comb.querySelector('.c26-pic'), id); comb.querySelector('.c26-sweep').innerHTML = sweep(core, w, x, y, ring);
    const el = comb.querySelector('.c26-name'); el.innerHTML = `<div class="mn-name">${name(id)}</div>`; kit.fitLine(el.querySelector('.ly-title'), w * (R * 2 + 1) * (low ? 1.3 : 1.05), low ? 44 : 118);
  };
  const deal = () => {
    ids = listOf(st); fill(root, st);
    // Many toys stand all round the picture; a few stand together at its right.
    const few = !low && ids.length < 20, mid = few ? 0.41 : 0.5;
    // The largest cell that still leaves a place for every toy.
    const free = (u) => { const h = H / u / 2 - S, b0 = W * mid / u - 0.5, b1 = W * (1 - mid) / u - 0.5; return R * Y > h + 0.001 || R > b0 + 0.001 ? [] : cells(-b0, -h, b1, h).filter((c) => ring(...c) > R && (!few || at(...c)[0] > R * 0.5)); };
    for (w = low ? 110 : 190; w > 30 && free(w).length < ids.length; w--);
    x = Math.round(W * mid); y = H / 2; core = cells(-R, -R, R, R).filter((c) => ring(...c) <= R);
    // The nearest cells, then round the picture, so a series stands together.
    const far = (c) => { const [a, b] = at(...c); return few ? Math.hypot(a - R, b) : Math.hypot(a, b); }, spots = free(w).sort((a, b) => far(a) - far(b)).slice(0, ids.length), turn = (c) => { const [a, b] = at(...c); return (Math.atan2(a, -b) + Math.PI * 2) % (Math.PI * 2); }; spots.sort(few ? (a, b) => a[1] - b[1] || a[0] - b[0] : (a, b) => turn(a) - turn(b));
    comb.innerHTML = `<a class="mn-pic c26-pic" data-movie style="left:${x - (R + 0.5) * w}px;top:${y - (R * Y + S) * w}px;width:${(R * 2 + 1) * w}px;height:${(R * Y + S) * 2 * w}px;clip-path:${outline(core, w, (R + 0.5) * w, (R * Y + S) * w)}"></a><div class="c26-sweep"></div>${ids.map((id, i) => cell(id, w, x, y, spots[i])).join('')}<div class="c26-name" style="left:${x}px;top:${y + R * 0.5 * Y * w}px"></div>`;
    hold(st.at[st.side]);
  };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(next(ids, st.at[st.side], by)));
  onPoint(root, signal, '.c26-toy', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
  root.addEventListener('click', (e) => { const s = low && e.target.closest('.c26-toy'); if (s && !s.classList.contains('is-held')) { e.preventDefault(); hold(s.dataset.id); } }, { signal });
}
function annex(root, toy) {
  const parts = kit.annexParts(toy), low = kit.phone(), W = root.clientWidth, H = innerHeight - 46;
  root.classList.toggle('is-bare', !parts.length);
  root.innerHTML = `<aside class="c26-side"><a class="mn-pic c26-pic" data-movie></a><div class="c26-sweep"></div></aside><main>${kit.back(toy)}<header>${title(toys[toy].name, kit.nameParts(toy))}</header>${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}</main>`;
  // The picture runs off three sides; its near edge is the comb.
  const box = root.querySelector('aside'), w = low ? 78 : Math.round(W * 0.105), bw = box.clientWidth, bh = box.clientHeight, list = cells(low ? -0.5 : 1, -0.5, bw / w + 1, bh / w + 0.5).filter(([q, r]) => low ? r * Y * w < bh - w * (1.0 + (Math.abs(q * 7 + r * 3) % 3 === 0 ? 0.7 : 0)) : q + r / 2 > 1 + (Math.abs(r * 5) % 4) * 0.5);
  const pic = root.querySelector('.c26-pic'); Object.assign(pic.style, { inset: 0, clipPath: outline(list, w, 0, 0) }); picture(pic, toy); root.querySelector('.c26-sweep').innerHTML = sweep(list, w, 0, 0, (q, r) => low ? r : q + r / 2);
  kit.fitLine(root.querySelector('.ly-title'), low ? W - 40 : W * 0.56, low ? 72 : 210);
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone();
  root.innerHTML = `<div class="c26-cred"><aside><header>${mark()}</header><div class="c26-comb"></div></aside><main><header>${title('Attributions', `<span>${REST}</span>`)}</header><div class="rd">${kit.statement}</div><div class="mn-list">${kit.kinds.map(kit.sourceList).join('')}</div>${foot()}</main></div>`;
  const comb = root.querySelector('.c26-comb'), W = comb.clientWidth, H = comb.clientHeight; let w = 150; const all = (u) => cells(0.5, S, W / u - 0.5, H / u - S); while (all(w).length < ids.length) w--;
  comb.innerHTML = all(w).slice(0, ids.length).map((c, i) => cell(ids[i], w, 0, 0, c, i)).join(''); kit.fitLine(root.querySelector('.ly-title'), root.querySelector('main header').clientWidth, low ? 62 : 150);
  const slots = [...comb.children], sub = root.querySelector('.ly-sub span'); let was = null;
  kit.pointAtSources(root, signal, (r) => { if (r === was) return; was = r; comb.classList.toggle('is-dim', !!r); for (const s of slots) s.classList.toggle('is-lit', !!r?.ids.has(s.dataset.id)); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c26', name: 'Honeycomb', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy); else credits(root, signal); } };
