import * as kit from './kit.js';

const name = id => kit.esc(kit.toys[id].name);
const state = { side: 'toys', roll: 'all', toys: 'morpher', vistas: 'window' };

// The vertical edges keep the two pictures flush.
function cut(short, long, middle = long) {
  const heights = kit.phone() ? [short, middle, short] : [short, long, short, middle, short, long, short];
  const edge = heights.flatMap((y, i) => [i, i + 1].map(x => `${100 * x / heights.length}% ${y}%`));
  return `polygon(0 0, ${edge.join(', ')}, 100% 0)`;
}

// The larger picture changes sides between beats three and four.
const beats = [
  [54, 76, 82], [46, 76, 82], [46, 62, 68], [42, 62, 68],
  [42, 38, 32], [46, 38, 32], [46, 24, 18],
];
const backPull = [[60, 76, 82], [60, 82, 88]];

function picture(id, icon = false) {
  return `<img src="${icon ? kit.iconOf(id) : kit.stillOf(id)}" alt="" draggable="false">`;
}

function link(id, cls, icon = false) {
  return `<a class="${cls}" data-id="${id}" href="${kit.page(id)}" aria-label="${name(id)}"
    draggable="false">${picture(id, icon)}</a>`;
}

function menu(root, signal) {
  root.innerHTML = `<div class="x13-menu">
    <header class="x13-top">${kit.mark()}
      <nav class="bar x13-sides">${['toys', 'vistas'].map(side =>
        kit.w(`data-side="${side}"`, side === state.side, side)).join('')}</nav>
    </header>
    <nav class="bar x13-series" aria-label="Series"></nav>
    <div class="x13-field">
      <div class="x13-scenes" data-no-deal></div>
      <div class="x13-name" aria-live="polite"></div>
      <div class="x13-grip"></div>
    </div>
    <nav class="bar x13-near">
      <button type="button" class="w" data-step="-1" aria-label="Previous toy">↑</button>
      <div class="x13-icons"></div>
      <button type="button" class="w" data-step="1" aria-label="Next toy">↓</button>
    </nav>
  </div>`;
  const find = selector => root.querySelector(selector);
  const field = find('.x13-field'), scenes = find('.x13-scenes'), strip = find('.x13-icons');
  const series = find('.x13-series'), title = find('.x13-name'), grip = find('.x13-grip');
  let ids, index, upper, lower, held, other, beat, busy = false, drag = null, suppress = false;
  const at = delta => ids[(index + delta + ids.length) % ids.length];

  function filters() {
    root.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === state.side));
    series.innerHTML = ['all', ...kit.seriesOf(state.side)].map(key => {
      const label = kit.esc(kit.series[key]?.name ?? 'All');
      return kit.w(`data-roll="${key}" aria-label="${label}" title="${label}"`,
        key === state.roll, key === 'all' ? label : kit.hex(key));
    }).join('');
  }

  function setToy(a, id, icon) {
    if (a.dataset.id === id) return;
    a.href = kit.page(id);
    a.dataset.id = id;
    a.setAttribute('aria-label', kit.toys[id].name);
    a.innerHTML = picture(id, icon);
  }

  function select() {
    const id = at(0), home = kit.homeOf(id);
    state[state.side] = id;
    root.style.setProperty('--x13-color', kit.series[home].color);
    field.classList.toggle('x13-bottom', held === lower);
    held.setAttribute('data-movie', '');
    other?.removeAttribute('data-movie');
    grip.innerHTML = link(id, 'x13-icon is-held', true);
    title.innerHTML = `<h1 class="ly-title">${name(id)}</h1>`;
    const w = field.clientWidth, h = field.clientHeight;
    kit.fitLine(title.querySelector('h1'), w * (kit.phone() ? 0.9 : 0.62), Math.min(h * 0.16, w * (kit.phone() ? 0.17 : 0.068)));
    const before = Math.min(3, Math.floor((ids.length - 1) / 2));
    const after = Math.min(3, ids.length - 1 - before);
    const neighbours = [-3, -2, -1, 1, 2, 3].filter(n => n >= -before && n <= after).map(at);
    // Reuse the links so the deal runs once per roll.
    if (!strip.childElementCount) strip.innerHTML = neighbours.map(i => link(i, 'x13-neighbour', true)).join('');
    else strip.querySelectorAll('a').forEach((a, i) => setToy(a, neighbours[i], true));
    strip.querySelectorAll('a').forEach(a => { a.title = kit.toys[a.dataset.id].name; });
  }

  function place(n) {
    if (beat === n) return;
    const fromTop = beat < 4 ? held === upper : held === lower;
    const exchange = beat < 4 && n >= 4;
    beat = n;
    const shape = n < 0 ? backPull[-n - 1] : beats[n];
    const levels = shape.map(y => fromTop ? y : 100 - y);
    upper.style.clipPath = cut(...levels);
    field.style.setProperty('--x13-y', `${(levels[0] + levels[2]) / 2}%`);
    if (exchange) {
      index = ids.indexOf(other.dataset.id);
      const focus = held.matches(':focus-visible') || !!grip.querySelector(':focus-visible');
      [held, other] = [other, held];
      select();
      if (focus) held.focus({ preventScroll: true });
    }
  }

  function deal() {
    ids = kit.rollIds(state.side, state.roll);
    index = Math.max(0, ids.indexOf(state[state.side]));
    const single = ids.length === 1;
    field.classList.toggle('x13-single', single);
    find('.x13-near').hidden = single;
    strip.replaceChildren();
    scenes.innerHTML = link(at(0), 'x13-upper') + (single ? '' : link(at(1), 'x13-lower'));
    held = upper = find('.x13-upper');
    other = lower = find('.x13-lower');
    beat = 0;
    if (!single) upper.style.clipPath = cut(...beats[0]);
    field.style.setProperty('--x13-y', '68%');
    select();
  }

  filters();
  deal();

  function settle(commit) {
    const start = beat, end = commit ? 6 : 0;
    busy = true;
    kit.play(Math.max(1, Math.abs(end - start) * 33), k => {
      place(start + Math.round((end - start) * k));
      if (k < 1) return;
      if (commit) setToy(other, at(1), false);
      beat = 0;
      busy = false;
    }, signal);
  }

  function step(by) {
    if (!other || busy || drag) return;
    setToy(other, at(by), false);
    settle(true);
  }

  root.addEventListener('click', e => {
    if (e.target.closest('.x13-field') && ((busy && beat < 4) || (suppress && e.detail))) {
      e.preventDefault();
      return;
    }
    const b = e.target.closest('button');
    if (!b || busy || drag) return;
    if (b.dataset.step) return step(Number(b.dataset.step));
    if (b.dataset.side) {
      state.side = b.dataset.side;
      state.roll = 'all';
      filters();
    } else if (b.dataset.roll) {
      state.roll = b.dataset.roll;
      series.querySelectorAll('button').forEach(el => el.setAttribute('aria-pressed', el === b));
    } else return;
    deal();
  }, { signal });

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('#rv')) return;
    const by = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (by) {
      e.preventDefault();
      held.focus({ preventScroll: true });
      step(by);
    } else if (e.key === 'Enter' && e.target === document.body) {
      e.preventDefault();
      held.click();
    }
  }, { signal });

  let sum = 0, last = -Infinity;
  root.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const delta = (e.deltaY || e.deltaX) * (e.deltaMode ? 40 : 1);
    if (e.timeStamp - last > 160 || delta * sum < 0) sum = 0;
    last = e.timeStamp;
    if (busy || drag) return;
    sum += delta;
    if (Math.abs(sum) >= 36) { step(Math.sign(sum)); sum = 0; }
  }, { signal, passive: false });

  field.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    suppress = busy;
    if (busy) return;
    const a = e.target.closest('a');
    if (!a) return;
    a.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, y: e.clientY, x: e.clientX, height: field.clientHeight };
  }, { signal });
  function pull(e) {
    const dy = e.clientY - drag.y;
    if (!suppress && Math.hypot(e.clientX - drag.x, dy) < 8) return 0;
    suppress = true;
    if (!other) return 0;
    const distance = dy * (held === upper ? -1 : 1);
    if (Math.abs(distance) >= 8) setToy(other, at(distance < 0 ? -1 : 1), false);
    if (!kit.calm()) place(Math.max(-2, Math.min(3, Math.round(distance / (drag.height * 0.045)))));
    return Math.abs(distance);
  }
  field.addEventListener('pointermove', e => {
    if (drag?.id === e.pointerId) pull(e);
  }, { signal });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    const commit = e.type === 'pointerup' && pull(e) >= Math.min(54, drag.height * 0.08);
    drag = null;
    if (!other || !suppress) return;
    if (!commit) setToy(other, at(1), false);
    settle(commit);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) field.addEventListener(type, release, { signal });
}

function annex(root, toy) {
  const parts = kit.annexParts(toy);
  const photo = shallow => `<div class="x13-wide${shallow ? ' x13-shallow' : ''}"
    style="clip-path:${shallow ? cut(64, 94, 100) : cut(62, 92, 100)}">
    <img src="${kit.wideOf(toy)}" alt="" draggable="false"></div>`;
  const article = parts.map(p => (p.key === 'Song' ? photo(true) : '') + kit.partHtml(p)).join('');
  root.innerHTML = `<article class="x13-annex${parts.length ? '' : ' x13-bare'}">
    ${kit.back(toy)}
    <div class="x13-heading">
      <h1 class="ly-title">${name(toy)}</h1>
      <div class="ly-sub">${kit.nameParts(toy)}</div>
    </div>
    ${parts.length ? photo(false) + article : `<p class="ly-one">${kit.NO_WORDS}</p>`}
    ${kit.foot()}
  </article>`;
  // The live drawing needs a positioned parent for each icon.
  for (const card of root.querySelectorAll('.ly-also .sm-card')) {
    const a = card.querySelector('a');
    a.dataset.id = card.dataset.id;
    a.append(card.querySelector('img'));
    card.querySelector('.obj').remove();
  }
}

function credits(root, signal) {
  root.innerHTML = `<div class="x13-credits">
    <h1>Attributions</h1>
    <div class="rd x13-statement">${kit.statement}</div>
    <div class="x13-sources">
      <div class="x13-index">
        <div class="x13-matches"></div>
        <div class="bar x13-caption">
          <button class="w" type="button" data-by="-1" aria-label="Previous pictures">←</button>
          <div class="x13-used"></div>
          <button class="w" type="button" data-by="1" aria-label="Next pictures">→</button>
        </div>
      </div>
      <div class="x13-cols">${kit.kinds.map(kit.sourceList).join('')}</div>
    </div>
    ${kit.foot()}
  </div>`;
  const matches = root.querySelector('.x13-matches'), used = root.querySelector('.x13-used');
  const arrows = root.querySelectorAll('[data-by]'), capacity = kit.phone() ? 3 : 7;
  let row, ids, start;

  function show() {
    const visible = ids.slice(start, start + capacity);
    matches.classList.toggle('x13-pair', visible.length === 2);
    matches.classList.toggle('x13-one', visible.length === 1);
    matches.innerHTML = visible.map(id => link(id, 'x13-match')).join('');
    matches.querySelectorAll('a').forEach((a, i) => {
      a.title = kit.toys[a.dataset.id].name;
      if (visible.length === 2 && !i) {
        a.classList.add('x13-upper');
        a.style.clipPath = cut(29, 75, 88);
      } else if (visible.length === 1) a.style.clipPath = cut(55, 91, 100);
      else if (i % 2) a.classList.add('x13-low');
    });
  }
  function light(source) {
    if (row === source) return;
    row = source;
    start = 0;
    ids = row ? kit.shelf.filter(id => row.ids.has(id)) : ['morpher', 'pop'];
    used.textContent = row?.used.join(', ') ?? '';
    used.scrollTop = 0;
    arrows.forEach(b => { b.hidden = ids.length <= capacity; });
    show();
  }
  light(null);
  kit.pointAtSources(root, signal, light);
  function turn(by) {
    const pages = Math.ceil(ids.length / capacity);
    if (pages < 2) return;
    start = ((start / capacity + by + pages) % pages) * capacity;
    show();
  }
  for (const b of arrows) b.addEventListener('click', () => turn(Number(b.dataset.by)), { signal });
  root.addEventListener('keydown', e => {
    if (!e.target.closest('.ly-src') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    turn(e.key === 'ArrowLeft' ? -1 : 1);
  }, { signal });
}

export default {
  key: 'x13', name: 'Zip Teeth', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy);
    else credits(root, signal);
  },
};
