import * as kit from './kit.js';
const { toys, esc, w } = kit;
const state = { side: 'toys', roll: 'all', hand: 'prism' };
const name = id => esc(toys[id].name);
const link = id => `<a href="${kit.page(id)}"><img src="${kit.iconOf(id)}" alt="">${name(id)}</a>`;

function reel(ids, index, live = false) {
  if (!ids.length) return '';
  const span = Math.min(7, ids.length + (ids.length % 2 === 0 ? 1 : 0));
  const start = -Math.floor(span / 2);
  return Array.from({ length: span }, (_, i) => {
    const offset = start + i;
    const id = ids[(index + offset + ids.length) % ids.length];
    const img = `<img src="${kit.stillOf(id)}" alt="${name(id)}" draggable="false">`;
    const attr = `data-distance="${Math.abs(offset)}" title="${name(id)}"`;
    return live ? `<a ${attr} href="${kit.page(id)}">${img}</a>` : `<span ${attr}>${img}</span>`;
  }).join('');
}

function menu(root, signal) {
  let ids, index;
  const find = s => root.querySelector(s);
  const arrow = (n, title, glyph) => `<button type="button" class="w" aria-label="${title}" data-step="${n}">${glyph}</button>`;
  root.innerHTML = `<main class="f-menu">
    <header class="f-head">${kit.mark()}<div class="bar f-sides">${['toys','vistas'].map(s => w(`data-side="${s}"`, state.side === s, s)).join('<span class="sl">/</span>')}</div>
    <div class="bar f-series"></div></header>
    <div class="f-view"><div class="f-reel"></div>
    <div class="bar f-names">${arrow(-1,'Previous toy','←')}<a class="f-open"></a>${arrow(1,'Next toy','→')}</div>
    <div class="f-tag"></div></div>
    <nav class="f-keys"></nav></main>`;
  const keys = find('.f-keys'), track = find('.f-reel'), open = find('.f-open');
  function show(i) {
    index = (i + ids.length) % ids.length;
    const id = state.hand = ids[index];
    track.innerHTML = reel(ids, index, true);
    open.href = kit.page(id);
    open.innerHTML = `<h1 class="ly-title">${name(id)}</h1>`;
    kit.fitLine(find('h1'), find('.f-names').clientWidth - 110, kit.phone() ? 42 : 82);
    find('.f-tag').textContent = toys[id].tag ?? '';
    keys.querySelector('[aria-current]')?.removeAttribute('aria-current');
    keys.children[index].setAttribute('aria-current', 'true');
  }
  function filter() {
    ids = kit.rollIds(state.side, state.roll);
    root.querySelectorAll('[data-roll]').forEach(b => b.setAttribute('aria-pressed', b.dataset.roll === state.roll));
    root.querySelectorAll('[data-step]').forEach(b => b.disabled = ids.length < 2);
    keys.innerHTML = ids.map(id => `<a data-id="${id}" href="${kit.page(id)}" title="${name(id)}">
      <img src="${kit.iconOf(id)}" alt="${name(id)}" draggable="false"></a>`).join('');
    keys.scrollTop = 0;
    show(Math.max(0, ids.indexOf(state.hand)));
  }
  function side() {
    root.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === state.side));
    find('.f-series').innerHTML = w('data-roll="all"', true, 'All') + kit.seriesOf(state.side).map(k => {
      const label = esc(kit.series[k].name);
      return w(`data-roll="${k}" title="${label}" aria-label="${label}"`, false, kit.hex(k));
    }).join('');
    filter();
  }
  side();
  function move(n) {
    show(index + n);
    keys.children[index].scrollIntoView({ block: 'nearest' });
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b?.dataset.side) {
      state.side = b.dataset.side;
      state.roll = 'all';
      side();
    } else if (b?.dataset.roll) {
      state.roll = b.dataset.roll;
      filter();
    } else if (b?.dataset.step) move(Number(b.dataset.step));
  }, { signal });
  const select = e => {
    const id = e.target.closest('[data-id]')?.dataset.id;
    if (id && id !== state.hand) show(ids.indexOf(id));
  };
  keys.addEventListener('pointerover', select, { signal });
  keys.addEventListener('focusin', select, { signal });
  root.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const onTrack = track.contains(e.target);
    move(e.key === 'ArrowRight' ? 1 : -1);
    if (keys.contains(e.target)) keys.children[index].focus();
    else if (onTrack) open.focus();
  }, { signal });
}

function annex(root, id) {
  const t = toys[id], words = kit.words[id];
  const section = (head, body) => `<section><h2>${head}</h2>${body}</section>`;
  const copy = lines => `<div class="rd f-copy">${lines.map(p => `<p>${esc(p)}</p>`).join('')}</div>`;
  const sources = kit.sourcesOf(id).map(r => `<li>${esc(r.what)} <em>${esc(r.lic)}</em></li>`).join('');
  const article = words ? `${section('Idea', copy(words.idea))}${section('How', copy(words.how))}
    ${section('Made me think of this', kit.song(id))}
    ${section('Attributions', `<ul class="ly-attr">${sources}</ul>`)}
    ${section('Also try', `<nav class="f-related">${kit.near(id).map(link).join('')}</nav>`)}`
    : `<p class="ly-one">${kit.NO_WORDS}</p>`;
  root.innerHTML = `<div class="bar ly-back"><a class="w" href="${kit.page(id)}">↑ Back to toy</a></div>
    <main><div class="f-reel f-pan" aria-hidden="true">
    ${[2,1,0,1,2].map(d => `<span data-distance="${d}"><img alt="" src="${kit.wideOf(id)}"></span>`).join('')}</div>
    <div class="f-read"><div><h1 class="ly-title">${name(id)}</h1>
    <div class="ly-nl">${esc(t.nl)}<i>/${esc(t.ipa)}/</i></div><div class="f-tag">${esc(t.tag)}</div></div>
    ${article}</div></main>${kit.foot()}`;
}

function credits(root, signal) {
  root.innerHTML = `<header class="f-head">${kit.mark()}<h1>Attributions</h1></header>
    <main><div class="rd f-copy">${kit.statement}</div>
    <aside class="f-source"><div class="f-reel"></div><div class="f-used"></div></aside>
    <div class="f-list">${kit.kinds.map(kit.sourceList).join('')}</div></main>${kit.foot()}`;
  let previous;
  function light(row) {
    if (row === previous) return;
    previous = row;
    const ids = row ? [...row.ids] : kit.shelf;
    root.querySelector('.f-reel').innerHTML = reel(ids, 0);
    root.querySelector('.f-used').textContent = row?.used.join(', ') || '';
  }
  light(null);
  kit.pointAtSources(root, signal, light);
}

export default {
  key: 'f', name: 'Signal Reel', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy);
    else credits(root, signal);
  },
};
