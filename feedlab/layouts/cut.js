// 44: cut out. The intro's flash box, large and in the toy's ink. The toy plays in its cut-out logo.
import * as kit from './kit.js';
import { fresh, top, fill, listOf, onControls, onStep, onPoint, next, title, picture, inOrder, REST } from './mine.js';
const { toys, esc, mark, foot } = kit;
const st = fresh();
const vars = (id) => `--em:${kit.emblemOf(id)};--a:${toys[id].accent.includes('gradient(') ? toys[id].accent : `linear-gradient(${toys[id].accent}, ${toys[id].accent})`}`.replaceAll('"', '&quot;');
// The intro's beat: the white box lands, holds, then parts to the ink and the picture.
function land(box, id) {
  box.innerHTML = `<div class="c22-cut" style="${vars(id)}"><a class="mn-pic" data-movie></a><i class="c22-dark"></i><i class="c22-ink"></i><i class="c22-white"></i></div>`;
  picture(box.querySelector('.mn-pic'), id);
}

function menu(root, signal) {
  root.innerHTML = `${top()}<div class="c22-body"><div class="c22-box"></div><div class="c22-side"><div class="c22-name"></div><div class="c22-set" data-no-deal></div></div></div>`;
  const low = kit.phone(), box = root.querySelector('.c22-box'), words = root.querySelector('.c22-name'), set = root.querySelector('.c22-set'); let ids;
  const hold = (id) => {
    st.at[st.side] = id; land(box, id);
    for (const s of set.children) { const on = s.dataset.id === id; s.classList.toggle('is-held', on); if (on && low) s.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    words.innerHTML = title(toys[id].name, kit.nameParts(id)); kit.fitLine(words.firstChild, words.clientWidth, low ? 44 : 176);
  };
  const deal = () => {
    ids = listOf(st); fill(root, st); hold(st.at[st.side]);
    const W = set.clientWidth, H = set.clientHeight; let n = 1; while (Math.ceil(ids.length / n) * (W / n) > H) n++;
    set.style.gridTemplateColumns = low ? '' : `repeat(${Math.max(n, 5)}, minmax(0, 1fr))`;
    set.innerHTML = ids.map((id, i) => `<a class="c22-toy" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}" style="${vars(id)};--at:${Math.round(i * Math.min(52, 1000 / ids.length))}ms"><img src="${kit.iconOf(id)}" alt="" draggable="false"><i></i></a>`).join('');
    hold(st.at[st.side]);
  };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(next(ids, st.at[st.side], by)), { touch: low ? 'y' : 'x' });
  onPoint(root, signal, '.c22-toy', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
  root.addEventListener('click', (e) => { const s = low && e.target.closest('.c22-toy'); if (s && !s.classList.contains('is-held')) { e.preventDefault(); hold(s.dataset.id); } }, { signal });
}
function annex(root, toy) {
  const parts = kit.annexParts(toy), low = kit.phone();
  root.classList.toggle('is-bare', !parts.length);
  root.innerHTML = `<div class="c22-page"><aside class="c22-box"></aside><main>${kit.back(toy)}<header>${title(toys[toy].name, kit.nameParts(toy))}</header>${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}</main></div>`;
  land(root.querySelector('aside'), toy); kit.fitLine(root.querySelector('.ly-title'), root.querySelector('header').clientWidth, low ? 64 : 168);
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone();
  root.innerHTML = `<div class="c22-page"><aside class="c22-quilt" data-no-deal></aside><main><header>${mark()}${title('Attributions', `<span>${REST}</span>`)}</header><div class="rd">${kit.statement}</div><div class="mn-list">${kit.kinds.map(kit.sourceList).join('')}</div>${foot()}</main></div>`;
  kit.fitLine(root.querySelector('.ly-title'), root.querySelector('header').clientWidth, low ? 60 : 118);
  const quilt = root.querySelector('.c22-quilt'), sub = root.querySelector('.ly-sub span'); let was = null;
  // Each toy is one box in its own ink, with the toy in the cut. Few boxes stand large.
  const show = (list) => {
    const W = quilt.clientWidth, H = quilt.clientHeight; let c = 1; while (Math.ceil(list.length / c) * (W / c) > H * 1.12) c++;
    // One more column where that leaves fewer empty places.
    const empty = (n) => Math.ceil(list.length / n) * n - list.length; if (list.length > 20 && empty(c + 1) < empty(c)) c++;
    quilt.style.gridTemplate = `repeat(${Math.ceil(list.length / c)}, minmax(0, 1fr)) / repeat(${c}, minmax(0, 1fr))`;
    quilt.innerHTML = list.map((id, i) => `<a class="c22-cut" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}" style="${vars(id)};--at:${Math.round(i * Math.min(40, 500 / list.length))}ms"><img src="${kit.stillOf(id)}" alt="" draggable="false"><i class="c22-ink"></i><i class="c22-white"></i></a>`).join('');
  };
  show(ids);
  kit.pointAtSources(root, signal, (r) => { if (r === was) return; was = r; show(r?.ids.size ? ids.filter((id) => r.ids.has(id)) : ids); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c22', name: 'Cut out', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy); else credits(root, signal); } };
