import * as kit from './kit.js';

const state = { side: 'toys', roll: 'all', toys: 'soap', vistas: 'planetarium' };

function toyLink(id, picture) {
  const name = kit.esc(kit.toys[id].name);
  return `<a class="x02-toy" data-id="${id}" href="${kit.page(id)}" aria-label="${name}">
    <img src="${picture(id)}" alt="" draggable="false">
  </a>`;
}

function seriesButtons() {
  return ['all', ...kit.seriesOf(state.side)].map(key => {
    const name = kit.esc(kit.series[key]?.name ?? 'All');
    return kit.w(`data-roll="${key}" aria-label="${name}" title="${name}"`,
      state.roll === key, key === 'all' ? 'All' : kit.hex(key));
  }).join('');
}

// The last row can start between two columns.
function neighbour(links, current, key) {
  const i = links.indexOf(current);
  if (key === 'Home') return links[0];
  if (key === 'End') return links.at(-1);
  if (key === 'ArrowLeft') return links.at(i - 1);
  if (key === 'ArrowRight') return links[(i + 1) % links.length];
  const direction = key === 'ArrowUp' ? -1 : 1;
  const y = current.offsetTop, x = current.offsetLeft;
  const rows = [...new Set(links.map(link => link.offsetTop))];
  const next = rows[(rows.indexOf(y) + direction + rows.length) % rows.length];
  return links.filter(link => link.offsetTop === next).reduce((a, b) =>
    Math.abs(a.offsetLeft - x) <= Math.abs(b.offsetLeft - x) ? a : b);
}

function menu(root, signal) {
  root.innerHTML = `<div class="x02-menu">
    <header class="x02-nav">
      ${kit.mark()}
      <div class="bar x02-sides">
        ${kit.w('data-side="toys"', state.side === 'toys', 'Toys')}
        ${kit.w('data-side="vistas"', state.side === 'vistas', 'Vistas')}
      </div>
      <div class="bar x02-series" role="group" aria-label="Series">${seriesButtons()}</div>
    </header>
    <div class="x02-scene">
      <nav class="x02-river"><div class="x02-rows"></div></nav>
      <a class="x02-picture">
        <span class="x02-half"><img alt="" draggable="false"></span>
        <span class="x02-half"><img alt="" draggable="false"><span class="x02-caption"></span></span>
      </a>
    </div>
  </div>`;
  const series = root.querySelector('.x02-series');
  const river = root.querySelector('.x02-river');
  const rows = river.firstElementChild;
  const picture = root.querySelector('.x02-picture');
  const caption = picture.querySelector('.x02-caption');
  const halves = picture.querySelectorAll('img');
  let links, selected, opened = false;

  async function select(link) {
    if (link === selected) return;
    selected?.removeAttribute('aria-current');
    selected = link;
    selected.setAttribute('aria-current', 'true');
    const id = link.dataset.id;
    state[state.side] = id;
    const src = kit.stillOf(id);
    // A late image must not replace a newer selection.
    const image = await kit.picOf(src).catch(() => null);
    if (signal.aborted || link !== selected) return;
    for (const half of halves) half.src = image ? src : kit.iconOf(id);
    picture.href = kit.page(id);
    caption.innerHTML = `<span class="ly-title">${kit.esc(kit.toys[id].name)}</span>`;
    const cap = Math.min(132, picture.clientHeight * 0.145, picture.clientWidth * 0.135);
    kit.fitLine(caption.firstElementChild, caption.clientWidth, cap);
    if (opened) return;
    opened = true;
    kit.play(200, k => picture.style.setProperty('--x02-open', k), signal);
  }

  function populate() {
    const ids = kit.rollIds(state.side, state.roll);
    rows.innerHTML = ids.map(id => toyLink(id, kit.iconOf)).join('');
    links = [...rows.children];
    const link = links.find(el => el.dataset.id === state[state.side]) ?? links[0];
    select(link);
    river.scrollTop = link.offsetTop - (river.clientHeight - link.offsetHeight) / 2;
  }
  populate();

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-side], [data-roll]');
    if (!button) return;
    if (button.dataset.side) {
      state.side = button.dataset.side;
      state.roll = 'all';
      root.querySelectorAll('[data-side]').forEach(el =>
        el.setAttribute('aria-pressed', el.dataset.side === state.side));
      series.innerHTML = seriesButtons();
    } else {
      state.roll = button.dataset.roll;
      series.querySelectorAll('[data-roll]').forEach(el =>
        el.setAttribute('aria-pressed', el.dataset.roll === state.roll));
    }
    populate();
  }, { signal });

  river.addEventListener('focusin', event => {
    const link = event.target.closest('.x02-toy');
    if (link) select(link);
  }, { signal });
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target !== document.body && !root.contains(event.target)) return;
    if (event.key === 'Enter' && event.target === document.body) {
      selected.click();
      return;
    }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.target.closest('.w') && event.key === 'ArrowDown'
      ? selected : neighbour(links, selected, event.key);
    select(next);
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, { signal });

  // The browser handles vertical swipes inside the opening.
  let touch = null, dragged = false;
  river.addEventListener('pointerdown', event => {
    dragged = false;
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    touch = event;
    const link = event.target.closest('.x02-toy');
    if (link) select(link);
  }, { signal });
  river.addEventListener('pointermove', event => {
    let target = event.target;
    if (event.pointerType === 'touch') {
      if (touch?.pointerId !== event.pointerId) return;
      if (!dragged && Math.hypot(event.clientX - touch.clientX, event.clientY - touch.clientY) > 8) {
        dragged = true;
        river.setPointerCapture(event.pointerId);
      }
      target = document.elementFromPoint(event.clientX, event.clientY);
    }
    const link = target?.closest('.x02-toy');
    if (link && rows.contains(link)) select(link);
  }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    river.addEventListener(type, event => {
      if (event.type === 'lostpointercapture' && event.target !== river) return;
      if (touch?.pointerId === event.pointerId) touch = null;
    }, { signal });
  }
  river.addEventListener('click', event => {
    if (dragged && event.detail) event.preventDefault();
    dragged = false;
  }, { signal });
}

function split(toy, body, extra = '') {
  const image = `<div class="x02-slice"><img src="${kit.wideOf(toy)}" alt=""></div>`;
  return `<div class="x02-split ${extra}">${image}${body}${image}</div>`;
}

function annex(root, toy) {
  const name = `<div class="x02-name">
    <h1 class="ly-title">${kit.esc(kit.toys[toy].name)}</h1>
    <div class="ly-sub">${kit.nameParts(toy)}</div>
  </div>`;
  const parts = kit.annexParts(toy);
  const body = parts.length
    ? split(toy, name) + parts.map(part => part.key === 'Song'
      ? split(toy, kit.partHtml(part), 'x02-song') : kit.partHtml(part)).join('')
    : `<div class="x02-bare">${name}<p class="ly-one">${kit.NO_WORDS}</p></div>`;
  root.innerHTML = `<article class="x02-annex">${kit.back(toy)}${body}${kit.foot()}</article>`;
  // The label below each related toy shares its link.
  for (const card of root.querySelectorAll('.sm-card')) {
    const link = card.querySelector('a');
    link.append(card.querySelector('.sm-card-name'));
    card.replaceWith(link);
  }
}

function credits(root, signal) {
  root.innerHTML = `<div class="x02-credits">
    ${kit.mark()}
    <h1>Attributions</h1>
    <div class="rd x02-statement">${kit.statement}</div>
    <div class="x02-strip"></div>
    <div class="x02-sources">${kit.kinds.map(kit.sourceList).join('')}</div>
    ${kit.foot()}
  </div>`;
  const strip = root.querySelector('.x02-strip');
  const sources = root.querySelector('.x02-sources');
  const first = kit.kinds[0].rows[0];
  let previous;
  function show(row) {
    if (previous === row) return;
    previous = row;
    const ids = [...row.ids];
    const height = strip.clientHeight, width = strip.clientWidth;
    const lines = [1, 2, 3].find(n => n * Math.floor(width * n / height) >= ids.length) ?? 3;
    const size = Math.min(height / lines, width / Math.max(1, Math.ceil(ids.length / lines)));
    strip.style.setProperty('--x02-thumb', `${Math.max(46, Math.floor(size))}px`);
    strip.innerHTML = ids.length ? ids.map(id => toyLink(id, kit.stillOf)).join('')
      : `<span>${kit.esc(row.used.join(', '))}</span>`;
    strip.scrollTop = 0;
  }
  show(first);
  kit.pointAtSources(sources, signal, row => show(row ?? first));
}

export default {
  key: 'x02', name: 'Open Picture', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy);
    else credits(root, signal);
  },
};
