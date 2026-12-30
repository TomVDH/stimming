// 17: pulses. A square wave per series; every pulse holds a toy, and the one in hand rises.
import * as kit from './kit.js';
import { fresh, sides, onControls, onStep, onPoint, name, title, picture, next, inOrder, REST } from './mine.js';
const { toys, series, esc, hex, mark, foot, w } = kit;
const st = fresh();

function menu(root, signal) {
  const low = kit.phone();
  root.innerHTML = `<header class="mn-top">${mark()}<div class="bar mn-sides"></div></header><nav class="c17-rows"></nav><div class="mn-name c17-name"></div>`;
  const rows = root.querySelector('.c17-rows'), say = root.querySelector('.c17-name'), lens = document.createElement('span'); lens.className = 'mn-pic c17-pic';
  let ids, keys, H;
  const hold = (id) => {
    st.at[st.side] = id; const k = kit.homeOf(id), many = keys.length, big = low ? (many > 3 ? Math.min(250, H * 0.36) : Math.min(innerWidth * 0.8, H * 0.6)) : many > 3 ? H * 0.43 : H * 0.62, rest = (H - big) / Math.max(1, many - 1), side = big - (low ? 12 : 22), most = Math.max(...keys.map((x) => ids.filter((t) => kit.homeOf(t) === x).length));
    rows.style.gridTemplateRows = keys.map((x) => `${x === k ? big : rest}px`).join(' ');
    let el; [...rows.children].forEach((row, i) => {
      const on = keys[i] === k, list = row.querySelectorAll('.c17-p'), room = rows.clientWidth - (low ? 44 : 60) - (on ? side + 16 : 0) - 16, wide = low ? (many > 3 ? 34 : 62) : Math.min(130, room / (on ? Math.max(1, list.length - 1) : most) - 16), size = Math.max(28, Math.min(low ? wide : on ? 72 : 130, rest - (low ? 6 : 10), wide));
      row.classList.toggle('is-on', on); row.style.setProperty('--p', `${size}px`); row.style.setProperty('--w', `${wide}px`); row.style.setProperty('--big', `${side}px`); row.querySelector('.w').setAttribute('aria-pressed', on);
      list.forEach((p) => { const h = p.dataset.id === id; p.classList.toggle('is-held', h); if (h) el = p; });
    });
    picture(lens, id); el.append(lens); say.innerHTML = name(id);
    const row = el.closest('.c17-row'), i = [...row.querySelectorAll('.c17-p')].indexOf(el), size = parseFloat(row.style.getPropertyValue('--w')), gap = low ? 8 : 16, x = (low ? 44 : 60) + i * (size + gap), y = keys.slice(0, keys.indexOf(k)).length * rest;
    if (low) { row.scrollLeft = Math.max(0, x - 60); kit.fitLine(say.firstChild, innerWidth - 40, 42); say.style.cssText = `left:20px;top:${rows.offsetTop + y + 16}px`; return; }
    // The name stands in the free air over the row's other pulses.
    const free = rows.clientWidth - x - side, right = free > rows.clientWidth * 0.36; kit.fitLine(say.firstChild, Math.max(right ? free : x, 420) + 40, 124);
    say.classList.toggle('is-end', !right); say.style.cssText = right ? `left:${rows.offsetLeft + x + side - 46}px;top:${rows.offsetTop + y + 34}px` : `right:${rows.clientWidth + rows.offsetLeft * 2 - rows.offsetLeft - x - 46}px;top:${rows.offsetTop + y + 34}px`;
  };
  const deal = () => {
    root.querySelector('.mn-sides').innerHTML = sides(st); ids = inOrder(kit.rollIds(st.side)); keys = [...new Set(ids.map(kit.homeOf))]; H = innerHeight - 46 - rows.offsetTop - 14; lens.remove();
    rows.innerHTML = keys.map((k) => `<section class="c17-row" style="--c:${series[k].color}"><div class="bar">${w(`data-key="${k}" title="${esc(series[k].name)}" aria-label="${esc(series[k].name)}"`, false, hex(k))}</div>${ids.filter((id) => kit.homeOf(id) === k).map((id) => `<a class="c17-p mn-toy" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a><i></i>`).join('')}</section>`).join('');
    hold(st.at[st.side]);
  };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(next(ids, st.at[st.side], by)), { touch: 'y', size: 44 });
  onPoint(root, signal, '.c17-p', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-key]'), p = low && e.target.closest('.c17-p'); if (b) hold(ids.find((id) => kit.homeOf(id) === b.dataset.key)); if (p && !p.classList.contains('is-held')) { e.preventDefault(); hold(p.dataset.id); } }, { signal });
}
function annex(root, toy) {
  const parts = kit.annexParts(toy), low = kit.phone();
  root.classList.toggle('is-bare', !parts.length);
  // One wave runs down the page. The parts stand in it, left and right in turn.
  root.innerHTML = `<header class="c17-head"><div>${kit.back(toy)}<div class="mn-name">${title(toys[toy].name, kit.nameParts(toy))}</div></div><img src="${kit.wideOf(toy)}" alt=""></header>${parts.length ? `<main class="c17-wave">${parts.map(kit.partHtml).join('')}</main>` : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth * 0.58, low ? 54 : 160);
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone();
  // Every toy is a point on one flat line. The toys of a source rise.
  root.innerHTML = `<header class="mn-top">${mark()}</header><nav class="c17-line">${ids.map((id) => `<a class="mn-toy" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`).join('')}</nav><main class="c17-cred"><div class="mn-name">${title('Attributions', `<span>${REST}</span>`)}</div><div class="rd">${kit.statement}</div><div class="mn-list">${kit.kinds.map(kit.sourceList).join('')}</div></main>${foot()}`;
  const line = root.querySelector('.c17-line'), sub = root.querySelector('.ly-sub span'); kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth * 0.8, low ? 50 : 180);
  const rise = (set) => { const n = set.size, W = line.clientWidth - (low ? 20 : 88), up = n === ids.length ? W / n : n ? Math.max(low ? 9 : 14, Math.min(low ? 58 : 100, (W * 0.86) / n)) : 0; line.style.setProperty('--up', `${up}px`); [...line.children].forEach((a) => a.classList.toggle('is-up', set.has(a.dataset.id))); };
  rise(new Set(ids)); kit.pointAtSources(root, signal, (r) => { rise(r ? r.ids : new Set(ids)); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c17', name: 'Pulses', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
