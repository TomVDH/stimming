// 45: the bar. The menu is a toy page: one stage, one Signal Stim bar, one ribbon tray, all in the toy's ink.
import * as kit from './kit.js';
import { fresh, listOf, onControls, onStep, onPoint, next, title, picture, inOrder, reading } from './mine.js';
const { toys, series, esc, hex, mark, foot } = kit;
const st = fresh();
const btn = (attr, on, body, cls = '') => `<button type="button" class="sg-btn ${cls}" ${attr} aria-pressed="${on}"><span>${body}</span></button>`;
const tile = (id, on = false) => `<a class="sgt-tile c23-tile" href="${kit.page(id)}" style="--f:1" aria-label="${esc(toys[id].name)}" aria-pressed="${on}"><span class="sgt-well" data-id="${id}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></span><span class="sgt-name">${esc(toys[id].name)}</span></a>`;
// The bar's own beat for a sheet: the white box fills, then parts.
const beat = (el) => { el.querySelector(':scope > .c23-box')?.remove(); el.insertAdjacentHTML('beforeend', '<i class="c23-box"></i>'); };
const toHead = (el) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 70, behavior: kit.calm() ? 'auto' : 'smooth' });

function menu(root, signal) {
  root.innerHTML = `<div class="c23-stage"><a class="mn-pic c23-pic" data-movie></a><header class="c23-top">${mark()}</header><div class="sg-ui" data-v5><div class="sgt-glass" data-on data-clear></div><div class="c23-tray"><div class="c23-hd"></div><div class="sgt-ribbon more-left more-right"><div class="sgt-ladder"></div></div></div><div class="sg-bar"></div></div></div>`;
  const low = kit.phone(), stage = root.firstChild, pic = root.querySelector('.c23-pic'), hd = root.querySelector('.c23-hd'), row = root.querySelector('.sgt-ladder'), bar = root.querySelector('.sg-bar');
  let ids, tiles, run = null;
  // The ribbon runs to the toy in hand, in film frames.
  const centre = (el, now) => {
    const from = row.scrollLeft, to = el.offsetLeft + el.offsetWidth / 2 - row.clientWidth / 2;
    run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true });
    if (now) row.scrollLeft = to; else kit.play(300, (k) => { row.scrollLeft = from + (to - from) * (1 - (1 - k) ** 3); }, run.signal);
  };
  const drawBar = (id) => {
    const home = kit.homeOf(id), keys = kit.seriesOf(st.side), was = document.activeElement?.matches?.('.c23-stage input');
    bar.innerHTML = `<div class="sg-grp"><div class="sg-seg">${btn('data-side="toys"', st.side === 'toys', 'Toys')}${btn('data-side="vistas"', st.side === 'vistas', 'Vistas')}</div></div>${keys.length > 1 ? `<div class="sg-grp"><div class="sg-seg c23-keys">${keys.map((k) => btn(`data-to="${k}" title="${esc(series[k].name)}" aria-label="${esc(series[k].name)}"`, k === home, hex(k))).join('')}</div></div>` : ''}<div class="sg-grp"><a class="sg-btn" href="${kit.page(id)}"><span>Play</span></a></div><div class="sg-grp c23-run"><label class="sg-slider"><input type="range" min="0" max="${ids.length - 1}" step="1" aria-label="Toy"><span>${esc(series[home].name)}</span></label></div>`;
    const input = bar.querySelector('input'); input.value = ids.indexOf(id); input.parentNode.style.setProperty('--v', `${100 * ids.indexOf(id) / (ids.length - 1)}%`); if (was) input.focus();
  };
  const hold = (id, { still, now } = {}) => {
    st.at[st.side] = id; kit.ink(stage, id); picture(pic, id);
    for (const t of tiles) { const on = t.firstChild.dataset.id === id; t.classList.toggle('is-held', on); t.setAttribute('aria-pressed', on); if (on && !still) centre(t, now); }
    hd.innerHTML = title(toys[id].name, esc(toys[id].tag)); kit.fitLine(hd.firstChild, hd.clientWidth, low ? 54 : 132); beat(hd);
    // A drag on the slider keeps its own handle.
    if (bar.querySelector('input:active')) { const l = bar.querySelector('.sg-slider'); l.style.setProperty('--v', `${100 * ids.indexOf(id) / (ids.length - 1)}%`); l.lastChild.textContent = series[kit.homeOf(id)].name; for (const b of bar.querySelectorAll('[data-to]')) b.setAttribute('aria-pressed', b.dataset.to === kit.homeOf(id)); } else drawBar(id);
  };
  const deal = () => {
    st.roll = 'all'; ids = listOf(st); const by = kit.seriesOf(st.side);
    row.innerHTML = by.map((k) => `<section class="sgt-seg"><div class="sgt-seg-name">${esc(series[k].name)}</div><div class="sgt-seg-row">${ids.filter((id) => kit.homeOf(id) === k).map((id) => tile(id)).join('')}</div></section>`).join('');
    tiles = [...row.querySelectorAll('.c23-tile')]; ids = tiles.map((t) => t.firstChild.dataset.id); hold(st.at[st.side], { now: true });
  };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(next(ids, st.at[st.side], by)), { touch: 'y', size: 60 });
  // A point takes the toy in hand where it stands; the ribbon does not run away.
  onPoint(root, signal, '.c23-tile', (el) => { const id = el.firstChild.dataset.id; if (id !== st.at[st.side]) hold(id, { still: true }); });
  bar.addEventListener('input', (e) => hold(ids[+e.target.value]), { signal });
  bar.addEventListener('change', () => drawBar(st.at[st.side]), { signal });
  bar.addEventListener('keydown', (e) => { if (e.target.matches('input')) e.stopPropagation(); }, { signal });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-to]'); if (b) hold(ids.find((id) => kit.homeOf(id) === b.dataset.to));
    const t = low && e.target.closest('.c23-tile'); if (t && !t.classList.contains('is-held')) { e.preventDefault(); hold(t.firstChild.dataset.id); }
  }, { signal });
}
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy), low = kit.phone();
  root.classList.toggle('is-bare', !parts.length); kit.ink(root, toy);
  root.innerHTML = `<div class="c23-stage"><a class="mn-pic c23-pic" data-movie></a><div class="c23-shade"></div><div class="c23-hd">${title(toys[toy].name, kit.nameParts(toy))}${parts.length ? '' : `<p class="ly-one">${kit.NO_WORDS}</p>`}</div></div><main>${parts.map(kit.partHtml).join('')}${foot()}</main><div class="sg-ui c23-fix" data-v5><div class="sgt-glass" data-on></div><div class="sg-bar"><div class="sg-grp"><a class="sg-btn" href="${kit.page(toy)}"><span>↑ Back to toy</span></a></div>${parts.length ? `<div class="sg-grp"><div class="sg-seg">${parts.map((p, i) => btn(`data-go="${i}"`, false, p.key)).join('')}</div></div>` : ''}</div></div>`;
  picture(root.querySelector('.c23-pic'), toy); const hd = root.querySelector('.c23-hd'); kit.fitLine(hd.firstChild, hd.clientWidth, low ? 76 : 236); beat(hd);
  const heads = [...root.querySelectorAll('.ly-part')], keys = [...root.querySelectorAll('[data-go]')];
  if (heads.length) reading([hd, ...heads], signal, (n) => keys.forEach((k, i) => k.setAttribute('aria-pressed', i === n - 1)));
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) toHead(heads[+b.dataset.go]); }, { signal });
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone();
  root.innerHTML = `<header class="c23-head">${mark()}</header><main><div class="c23-hd">${title('Attributions')}</div><div class="rd c23-say">${kit.statement}</div><div class="mn-list">${kit.kinds.map(kit.sourceList).join('')}</div>${foot()}</main><div class="sg-ui c23-fix" data-v5><div class="sgt-glass" data-on></div><div class="c23-tray" hidden><div class="sgt-ribbon"><div class="sgt-ladder"></div></div></div><div class="sg-bar"><div class="sg-grp"><div class="sg-seg">${kit.kinds.map((k, i) => btn(`data-go="${i}"`, false, esc(k.head))).join('')}</div></div></div></div>`;
  root.querySelector('.ly-sub').remove(); const hd = root.querySelector('.c23-hd'); kit.fitLine(hd.firstChild, hd.clientWidth, low ? 76 : 236); beat(hd);
  const tray = root.querySelector('.c23-tray'), row = root.querySelector('.sgt-ladder'), glass = root.querySelector('.sgt-glass'), keys = [...root.querySelectorAll('[data-go]')], heads = [...root.querySelectorAll('.ly-kind')]; let was = null, key = null;
  // A source opens the tray of its toys over the bar, in the ink of the first.
  kit.pointAtSources(root, signal, (r, el) => {
    if (r === was) return; was = r; const list = r ? ids.filter((id) => r.ids.has(id)) : [], now = r ? heads.indexOf(el.closest('.ly-kind')) : null;
    if (now !== key) { key = now; keys.forEach((k, i) => k.setAttribute('aria-pressed', i === key)); }
    tray.hidden = !list.length; glass.toggleAttribute('data-tall', !!list.length); if (!list.length) return;
    kit.ink(root, list[0]); row.innerHTML = `<div class="sgt-seg-row">${list.map((id) => tile(id)).join('')}</div>`; beat(tray);
  });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) toHead(heads[+b.dataset.go]); }, { signal });
}
export default { key: 'c23', name: 'The bar', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
