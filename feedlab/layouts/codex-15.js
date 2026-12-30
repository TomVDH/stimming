import * as kit from './kit.js';

const { toys, esc } = kit;
const wrap = (n, size) => (n % size + size) % size;
const letters = (name) => [...name.toUpperCase()];
const chars = new Map(kit.shelf.map(id => [id, letters(toys[id].name)]));
const ink = id => toys[id].accent?.match(/oklch\([^)]+\)/)?.[0] ?? kit.series[kit.homeOf(id)].color;
const glyphs = (word, at) => word.map((c, i) =>
  `<span${i === at ? ' class="x15-key"' : ''}>${esc(c)}</span>`).join('');

// The two halves of a name fit independently around one axis.
function line(word, at, axis, width, cap) {
  const cell = Math.min(cap / 2, axis / (at + .5), (width - axis) / (word.length - at - .5));
  return { at, cell, left: axis - cell * (at + .5), width: cell * word.length };
}

function register(el, layout, from) {
  el.style.fontSize = `${layout.cell * 2}px`;
  el.style.left = `${layout.left}px`;
  const dx = from - layout.left;
  return remaining => { el.style.transform = `translateX(${dx * remaining}px)`; };
}

function slide(moves, signal) {
  const frame = k => moves.forEach(move => move((1 - k) ** 3));
  frame(0);
  kit.play(235, frame, signal);
}

function link(id, cls, src, attrs = '') {
  return `<a class="${cls}" href="${kit.page(id)}" data-id="${id}" draggable="false"
    aria-label="${esc(toys[id].name)}" ${attrs}><img src="${src}" draggable="false" alt=""></a>`;
}

function menu(root, signal) {
  let side = 'toys', roll = 'all', ids, held, index, stops, matches, motion;
  const last = { toys: 'kaleido', vistas: 'window' };
  const visited = new Set();
  root.innerHTML = `<header class="x15-top">${kit.mark()}
      <div class="bar x15-sides">${kit.w('data-side="toys"', true, 'Toys')}<span class="sl">/</span>${kit.w('data-side="vistas"', false, 'Vistas')}</div>
      <nav class="bar x15-series" aria-label="Series"></nav>
    </header>
    <main class="x15-stage">
      <button class="x15-match x15-up" data-by="-1"></button>
      <div class="x15-scene">
        <a class="x15-picture" data-movie data-no-deal draggable="false"><img alt="" draggable="false"></a>
        <div class="x15-name" aria-live="polite"></div>
        <div class="x15-object"></div>
      </div>
      <button class="x15-match x15-down" data-by="1"></button>
    </main>
    <nav class="bar x15-shelf" aria-label="Shelf">
      ${kit.w('data-step="-1" aria-label="Previous toy"', false, '←')}
      <div class="x15-roll"></div>
      ${kit.w('data-step="1" aria-label="Next toy"', false, '→')}
    </nav>`;
  const find = selector => root.querySelector(selector);
  const stage = find('.x15-stage'), scene = find('.x15-scene'), photo = find('.x15-picture');
  const name = find('.x15-name'), object = find('.x15-object'), rail = find('.x15-roll');
  const series = find('.x15-series'), shelf = find('.x15-shelf');
  const rows = [...root.querySelectorAll('.x15-match')];
  const width = stage.clientWidth, height = scene.clientHeight;
  const thin = kit.phone();
  const titleCap = height * (thin ? .4 : .34);
  const cap = thin ? Math.min((stage.clientHeight - height) * .42, 94) : height * .292;
  let title, size, slots;

  function filter() {
    ids = kit.rollIds(side, roll);
    for (const b of root.querySelectorAll('[data-side]')) b.setAttribute('aria-pressed', b.dataset.side === side);
    series.innerHTML = ['all', ...kit.seriesOf(side)].map(key => {
      const label = esc(kit.series[key]?.name ?? 'All');
      return kit.w(`data-roll="${key}" title="${label}" aria-label="${label}"`, key === roll, key === 'all' ? 'All' : kit.hex(key));
    }).join('');
    rail.innerHTML = ids.map(id => link(id, 'x15-slot', kit.iconOf(id), `title="${esc(toys[id].name)}"`)).join('');
    slots = [...rail.querySelectorAll('.x15-slot')];
    shelf.hidden = ids.length === 1;
    hold(ids.includes(last[side]) ? last[side] : ids[0]);
  }

  function arrangeShelf() {
    const count = Math.min(ids.length - 1, Math.floor(rail.clientWidth / (thin ? 48 : 76)));
    const start = ids.indexOf(held) - Math.floor(count / 2);
    slots.forEach((slot, i) => {
      const order = wrap(i - start, ids.length);
      slot.hidden = order > count || ids[i] === held;
      slot.style.order = order;
    });
  }

  function hold(id, at) {
    held = last[side] = id;
    const word = chars.get(id), t = toys[id];
    root.style.setProperty('--ink', ink(id));
    photo.dataset.id = id;
    photo.href = kit.page(id);
    photo.setAttribute('aria-label', t.name);
    photo.querySelector('img').src = kit.stillOf(id);
    object.innerHTML = link(id, 'x15-icon is-held', kit.iconOf(id), 'tabindex="-1"');
    stops = word.flatMap((c, i) => /[\p{L}\p{N}]/u.test(c) ? [i] : []);
    const rank = i => Math.min(3, ids.filter(x => chars.get(x).includes(word[i])).length)
      - Math.abs((i + .5) / word.length - .5);
    const initial = at ?? stops.reduce((a, b) => rank(a) >= rank(b) ? a : b);
    size = Math.min(titleCap / 2, (width - 1) / (word.length + .5));
    name.innerHTML = `<h1 class="ly-title x15-word" style="--fit:${size * 2}px" aria-label="${esc(t.name)}">${glyphs(word)}</h1>`;
    title = name.querySelector('h1');
    for (const i of stops) title.children[i].dataset.at = i;
    arrangeShelf();
    select(initial, at != null);
  }

  function select(i, continuing = false) {
    const word = chars.get(held);
    if (!continuing) visited.clear();
    visited.add(held);
    index = i;
    title.querySelector('.x15-key')?.classList.remove('x15-key');
    title.children[i].classList.add('x15-key');
    const axis = width / 2 + (i + .5 - word.length / 2) * size;
    object.style.left = `${axis}px`;
    const old = rows.map(row => row.querySelector('.x15-word')?.getBoundingClientRect().left);
    const origin = stage.getBoundingClientRect().left;
    motion?.abort();
    motion = new AbortController();
    const run = AbortSignal.any([signal, motion.signal]);
    const moves = [], position = ids.indexOf(held);
    let candidates = [];
    for (const [order, id] of ids.entries()) {
      if (id === held) continue;
      const other = chars.get(id);
      other.forEach((c, j) => {
        if (c !== word[i]) return;
        const fit = line(other, j, axis, width, cap);
        if (fit.cell >= 8) candidates.push({ ...fit, id, order });
      });
    }
    if (candidates.every(item => visited.has(item.id))) visited.clear();
    matches = rows.map((row, n) => {
      const by = Number(row.dataset.by);
      // Prefer long lines that extend in opposite directions.
      const score = item => {
        const offset = (item.left + item.width / 2 - axis) / width;
        const distance = wrap((item.order - position) * by, ids.length);
        return item.cell * 2 / cap + Math.min(.59, item.width / width)
          - Math.abs(offset - by * .19) * 2 - distance / ids.length * .17
          - (visited.has(item.id) ? 2 : 0);
      };
      const best = candidates.sort((a, b) => score(b) - score(a))[0];
      row.hidden = !best;
      if (!best) return null;
      row.setAttribute('aria-label', toys[best.id].name);
      row.innerHTML = `<span class="x15-word">${glyphs(chars.get(best.id), best.at)}</span>`;
      const start = old[n] == null ? best.left + by * width * .24 : old[n] - origin;
      moves.push(register(row.querySelector('.x15-word'), best, start));
      candidates = candidates.filter(item => item.id !== best.id);
      return best;
    });
    if (moves.length) slide(moves, run);
  }

  const step = by => { if (ids.length > 1) hold(ids[wrap(ids.indexOf(held) + by, ids.length)]); };
  const shift = by => select(stops[wrap(stops.indexOf(index) + by, stops.length)]);
  function take(by) {
    const item = matches[by < 0 ? 0 : 1] ?? matches[0];
    if (item) hold(item.id, item.at);
    else step(by);
  }

  filter();
  let drag = null, moved = false;
  root.addEventListener('pointerdown', e => {
    moved = false;
    if (!e.isPrimary || e.button !== 0 || !e.target.closest('.x15-stage, .x15-shelf')) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, rail: shelf.contains(e.target) };
  }, { signal });
  root.addEventListener('pointermove', e => {
    if (drag) {
      if (e.pointerId === drag.id && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) moved = true;
      return;
    }
    const letter = e.target.closest('[data-at]');
    if (letter && e.pointerType === 'mouse' && +letter.dataset.at !== index) select(+letter.dataset.at);
  }, { signal });
  addEventListener('pointerup', e => {
    if (e.pointerId !== drag?.id) return;
    const x = e.clientX - drag.x, y = e.clientY - drag.y, onShelf = drag.rail;
    drag = null;
    moved ||= Math.hypot(x, y) > 9;
    if (Math.max(Math.abs(x), Math.abs(y)) < 28) return;
    if (onShelf) step(-Math.sign(x || y));
    else if (Math.abs(x) > Math.abs(y)) shift(-Math.sign(x));
    else take(-Math.sign(y));
  }, { signal });
  addEventListener('pointercancel', () => { drag = null; }, { signal });
  root.addEventListener('click', e => {
    if (moved && e.detail) { e.preventDefault(); return; }
    const el = e.target.closest('[data-side], [data-roll], [data-at], [data-by], [data-step]');
    if (!el) return;
    const d = el.dataset;
    if (d.side || d.roll) {
      if (d.side) { side = d.side; series.scrollLeft = 0; }
      roll = d.roll ?? 'all';
      filter();
      if (d.roll && !e.detail) series.querySelector('[aria-pressed="true"]').focus();
    } else if (d.at != null) select(+d.at);
    else if (d.by) take(+d.by);
    else step(+d.step);
  }, { signal });
  let sum = 0, time = -Infinity;
  root.addEventListener('wheel', e => {
    if (e.ctrlKey || (series.contains(e.target) && Math.abs(e.deltaX) > Math.abs(e.deltaY))) return;
    e.preventDefault();
    if (e.timeStamp - time < 90) return;
    sum += (e.deltaY || e.deltaX) * (e.deltaMode ? 30 : 1);
    if (Math.abs(sum) < 36) return;
    step(Math.sign(sum));
    sum = 0; time = e.timeStamp;
  }, { signal, passive: false });
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.target !== document.body && !root.contains(e.target))) return;
    const action = {
      ArrowLeft: () => shift(-1), ArrowRight: () => shift(1),
      ArrowUp: () => take(-1), ArrowDown: () => take(1),
      PageUp: () => step(-1), PageDown: () => step(1),
      Home: () => hold(ids[0]), End: () => hold(ids.at(-1)),
    }[e.key];
    if (typeof action === 'function') {
      e.preventDefault();
      action();
      photo.focus({ preventScroll: true });
    } else if (e.key === 'Enter' && e.target === document.body) photo.click();
  }, { signal });
}

function annex(root, id, signal) {
  const parts = kit.annexParts(id);
  root.innerHTML = `<main class="x15-read">
    ${kit.back(id)}
    <header class="x15-opening">
      ${parts.length ? `<img class="x15-wide" src="${kit.wideOf(id)}" alt="">` : ''}
      <div class="x15-spelling">
        <h1 class="ly-title">${esc(toys[id].name)}</h1>
        <div class="x15-gloss">${kit.nameParts(id)}</div>
      </div>
    </header>
    ${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}
  </main>${kit.foot()}`;
  const also = root.querySelector('.ly-also');
  if (also) {
    also.innerHTML = kit.near(id).map(other => `
      <a class="x15-other" href="${kit.page(other)}" data-id="${other}">
        <img src="${kit.iconOf(other)}" alt=""><span>${esc(toys[other].name)}</span>
      </a>`).join('');
  }

  // Keep the slashes and stress marks in the transcription.
  const rows = ['h1', '.ly-nl', '.ly-nl i'].map(selector => {
    const node = root.querySelector(selector).firstChild;
    const spans = [...node.textContent].map(c => {
      const span = document.createElement('span');
      span.textContent = c;
      return span;
    });
    node.replaceWith(...spans);
    return spans;
  });
  const names = rows.map(row => row.map(span => span.textContent.toLowerCase()));
  const shared = [...new Set(names[0])].filter(c => /\p{L}/u.test(c) && names.every(name => name.includes(c)));
  if (!shared.length || kit.calm()) return;
  let last = -1;
  kit.play(shared.length * 475, k => {
    const next = Math.floor(k * shared.length);
    if (next === last) return;
    last = next;
    rows.forEach((row, i) => row.forEach((span, j) => {
      span.classList.toggle('ly-ink', names[i][j] === shared[next]);
    }));
  }, signal);
}

// Keep uses outside the shelf as the source spells them.
function uses(row) {
  const items = [...row.ids].map(id => ({ id, name: toys[id].name }));
  for (const name of row.used) {
    if (name && !items.some(item => item.name === name)) items.push({ name });
  }
  return items.map(item => ({ ...item, word: letters(item.name) }));
}

// Prefer a common letter near the middle of each name.
function groupUses(items) {
  const result = [];
  while (items.length) {
    const scores = new Map();
    for (const { word } of items) {
      for (const c of new Set(word)) {
        if (!/\p{L}/u.test(c)) continue;
        const distance = Math.min(...word.map((v, i) => v === c ? Math.abs((i + .5) / word.length - .5) : Infinity));
        scores.set(c, (scores.get(c) ?? 0) + 1 - distance / items.length);
      }
    }
    const key = [...scores.keys()].sort((a, b) => scores.get(b) - scores.get(a))[0];
    const group = items.filter(item => !key || item.word.includes(key));
    for (const item of group) {
      const mid = (item.word.length - 1) / 2;
      const hits = item.word.flatMap((c, i) => c === key ? [i] : []);
      item.at = group.length > 1 ? hits.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0] : undefined;
      result.push(item);
    }
    items = items.filter(item => !group.includes(item));
  }
  return result;
}

function credits(root, signal) {
  root.innerHTML = `<main class="x15-credit">
    <article class="rd x15-statement">${kit.statement}</article>
    <header class="x15-index">
      <h1>Attributions</h1>
      <div class="x15-uses" role="region" hidden></div>
    </header>
    <div class="x15-sources">${kit.kinds.map(kit.sourceList).join('')}</div>
  </main>${kit.foot()}`;
  const panel = root.querySelector('.x15-uses'), heading = root.querySelector('h1');
  let current, motion;
  kit.pointAtSources(root, signal, (row, el) => {
    if (current === el) return;
    current = el;
    motion?.abort();
    const items = row ? groupUses(uses(row)) : [];
    heading.hidden = !!items.length;
    panel.hidden = !items.length;
    panel.replaceChildren();
    if (!items.length) return;
    panel.setAttribute('aria-label', row.what);
    motion = new AbortController();
    const run = AbortSignal.any([signal, motion.signal]);
    const columns = kit.phone() || items.length <= 3 ? 1 : Math.min(3, Math.ceil(items.length / 3));
    const rows = Math.ceil(items.length / columns);
    panel.style.setProperty('--columns', columns);
    panel.innerHTML = Array.from({ length: columns }, (_, i) =>
      `<div>${items.slice(i * rows, (i + 1) * rows).map(item => {
        const tag = item.id ? 'a' : 'span';
        const attr = item.id ? `href="${kit.page(item.id)}" style="--ink:${ink(item.id)}"` : '';
        return `<${tag} ${attr} class="x15-use" aria-label="${esc(item.name)}">
          <span class="x15-word">${glyphs(item.word, item.at)}</span>
        </${tag}>`;
      }).join('')}</div>`).join('');
    panel.scrollTop = 0;
    const cap = Math.min(70, (panel.clientHeight - 6) / Math.min(rows, 3));
    panel.style.setProperty('--line', `${cap}px`);
    const width = panel.querySelector('.x15-use').clientWidth - 2;
    const moves = [...panel.querySelectorAll('.x15-word')].map((el, i) => {
      const { word, at } = items[i];
      const layout = line(word, at ?? (word.length - 1) / 2, width / 2, width, cap);
      return register(el, layout, layout.left + (i % 2 ? 1 : -1) * width * .14);
    });
    slide(moves, run);
    panel.tabIndex = panel.scrollHeight > panel.clientHeight ? 0 : -1;
  });
  root.addEventListener('click', e => {
    if (!e.detail && e.target.closest('.ly-src.is-held') && !panel.hidden) {
      (panel.querySelector('a') ?? panel).focus({ preventScroll: true });
    }
  }, { signal });
  panel.addEventListener('keydown', e => {
    if (e.key === 'Escape') root.querySelector('.ly-src.is-held')?.focus();
  }, { signal });
}

export default {
  key: 'x15', name: 'Common Letter', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
