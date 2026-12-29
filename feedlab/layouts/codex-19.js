import * as kit from './kit.js';

const name = (id) => kit.toys[id].name;
const label = (id) => kit.esc(name(id));
const colour = (id) => kit.series[kit.homeOf(id)].color;
const middle = (lo, hi) => ({ lo, hi, at: Math.floor((lo + hi) / 2) });
const icon = (id) => `<img src="${kit.iconOf(id)}" alt="" draggable="false">`;
const link = (id, cls, text = '') => `<a class="${cls}" data-id="${id}" href="${kit.page(id)}"
  title="${label(id)}" aria-label="${label(id)}" draggable="false">${icon(id)}${text}</a>`;

// Both halves share one crop. Only the cut lines move.
function hourglass(el, neck, levels) {
  const edge = (side, close) => {
    const points = [[0, side < 0 ? close * 50 : 100 - close * 50]];
    let x = 0;
    for (const [y, fraction] of levels) {
      const inset = (50 - neck / 2) * fraction;
      const height = y + (50 - y) * close;
      const row = side < 0 ? height : 100 - height;
      points.push([x, row], [inset, row]);
      x = inset;
    }
    return points;
  };
  return (direction = 0, amount = 0) => {
    const top = edge(-1, direction <= 0 ? amount : 0);
    const bottom = edge(1, direction >= 0 ? amount : 0);
    const left = [...top, ...bottom.reverse()];
    const right = left.map(([x, y]) => [100 - x, y]).reverse();
    el.style.clipPath = `polygon(${[...left, ...right].map(([x, y]) => `${x}% ${y}%`).join(',')})`;
  };
}

// Keep the original link under capture until the gesture ends.
function pull(box, signal, move, finish) {
  let start = null, dragged = false;
  box.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    dragged = false;
    start = e;
    (e.target.closest('a, button') || box).setPointerCapture(e.pointerId);
  }, { signal });
  const track = (e) => {
    if (start?.pointerId !== e.pointerId) return;
    const x = e.clientX - start.clientX, y = e.clientY - start.clientY;
    dragged ||= Math.hypot(x, y) >= 8;
    if (e.type === 'pointermove') {
      if (dragged) move(x, y, e);
      return;
    }
    start = null;
    if (dragged) finish(x, y, e.type !== 'pointerup');
  };
  for (const type of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
    box.addEventListener(type, track, { signal });
  }
  box.addEventListener('click', (e) => {
    if (!dragged || !e.detail) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, { signal, capture: true });
}

function menu(root, signal) {
  const half = (by, arrow) => `<div class="x19-half" data-half="${by}">
    <button type="button" class="x19-cut" data-cut="${by}"><span>${arrow}</span><span>${arrow}</span></button>
    <div class="x19-ends"></div></div>`;
  root.innerHTML = `<div class="x19-menu">
    <header>${kit.mark()}
      <nav class="bar x19-sides">${kit.w('data-side="toys"', true, 'Toys')}${kit.w('data-side="vistas"', false, 'Vistas')}</nav>
      <button type="button" class="w x19-undo" aria-label="Restore range" title="Restore range (Backspace)">↶</button>
    </header>
    <nav class="bar x19-rolls" aria-label="Series"></nav>
    <main class="x19-glass">
      ${half(-1, '↑')}${half(1, '↓')}
      <a class="x19-photo" draggable="false" tabindex="-1"></a>
      <button type="button" class="w x19-step" data-step="-1" aria-label="Previous toy">←</button>
      <div class="x19-hold" aria-live="polite" aria-atomic="true">
        <a class="x19-toy is-held" draggable="false"></a>
      </div>
      <button type="button" class="w x19-step" data-step="1" aria-label="Next toy">→</button>
    </main></div>`;
  const find = (s) => root.querySelector('.x19-' + s);
  const glass = find('glass'), photo = find('photo'), toy = find('toy');
  const rolls = find('rolls'), undo = find('undo');
  const width = glass.clientWidth, height = glass.clientHeight;
  const small = kit.phone();
  const mask = hourglass(photo, 100 * (small ? 110 : 156) / width,
    small ? [[11, 0.43], [19, 0.76], [37, 1]]
      : [[12, 0.2], [20, 0.4], [27, 0.6], [35, 0.8], [42, 1]]);
  mask();
  let ids, range, side, film, motion;
  const history = [];
  const halves = [...glass.querySelectorAll('.x19-half')];
  const bounds = (by) => by < 0 ? [range.lo, range.at - 1] : [range.at + 1, range.hi];
  const available = (by) => by < 0 ? range.lo < range.at : range.at < range.hi;

  function picture(id) {
    photo.href = kit.page(id);
    photo.setAttribute('aria-label', name(id));
    // The TV keeps its last frame while the next still loads.
    film?.abort();
    film = new AbortController();
    const canvas = !kit.calm() && kit.movie(id, width, height, (frame) => {
      if (frame.parentNode !== photo) photo.replaceChildren(frame);
    }, film.signal);
    if (!canvas) {
      photo.dataset.id = id;
      photo.innerHTML = `<img data-movie src="${kit.stillOf(id)}" alt="" draggable="false">`;
    } else if (!photo.hasChildNodes()) {
      photo.style.backgroundImage = `url("${kit.stillOf(id)}")`;
    }
  }

  function endpoints(box) {
    const by = Number(box.dataset.half);
    const [a, b] = bounds(by);
    const cut = box.querySelector('.x19-cut'), ends = box.querySelector('.x19-ends');
    box.hidden = a > b;
    if (box.hidden) { ends.replaceChildren(); return; }
    const pair = a === b ? [ids[a]] : [ids[a], ids[b]];
    cut.setAttribute('aria-label', pair.map(name).join(' to '));
    cut.title = name(ids[middle(a, b).at]);
    if (ends.dataset.pair === pair.join(' ') && ends.childElementCount) return;
    ends.dataset.pair = pair.join(' ');
    ends.innerHTML = pair.map((id, i) => link(id, `x19-end x19-${i ? 'right' : 'left'}`,
      `<span>${label(id)}</span>`)).join('');
  }

  function show() {
    const id = ids[range.at];
    root.style.setProperty('--ink', colour(id));
    undo.disabled = !history.length;
    for (const b of glass.querySelectorAll('[data-step]')) b.hidden = ids.length === 1;
    halves.forEach(endpoints);
    toy.dataset.id = id;
    toy.href = kit.page(id);
    toy.innerHTML = `${icon(id)}<h1 class="ly-title">${label(id)}</h1>`;
    kit.fitLine(toy.querySelector('h1'), small ? width - 32 : width * 0.74,
      Math.min(height * (small ? 0.094 : 0.118), small ? 54 : 114));
    picture(id);
  }

  function fold(by, from = 0, cancel = false) {
    motion?.abort();
    motion = new AbortController();
    kit.play(cancel ? 134 : 368, (k) => {
      const close = cancel ? from * (1 - k)
        : k < 0.36 ? from + (1 - from) * k / 0.36 : (1 - k) / 0.64;
      mask(by, close * 0.94);
    }, motion.signal);
  }
  signal.addEventListener('abort', () => { film?.abort(); motion?.abort(); }, { once: true });

  function halve(by, from = 0) {
    if (!available(by)) return;
    history.push(range);
    range = middle(...bounds(by));
    fold(by, from);
    show();
  }
  function restore() {
    if (!history.length) return;
    range = history.pop();
    fold(0);
    show();
  }
  function step(by) {
    if (ids.length < 2) return;
    const at = (range.at + by + ids.length) % ids.length;
    // A step past an endpoint opens the enclosing range again.
    while (at < range.lo || at > range.hi) range = history.pop();
    range = { ...range, at };
    motion?.abort();
    mask();
    show();
  }
  function choose(nextSide, roll) {
    if (side !== nextSide) {
      rolls.innerHTML = ['all', ...kit.seriesOf(nextSide)].map((key) => {
        const title = kit.esc(kit.series[key]?.name ?? 'All');
        return kit.w(`data-roll="${key}" aria-label="${title}" title="${title}"`, false,
          key === 'all' ? 'All' : kit.hex(key));
      }).join('');
    }
    side = nextSide;
    for (const b of root.querySelectorAll('[data-side], [data-roll]')) {
      b.setAttribute('aria-pressed', b.dataset.side === side || b.dataset.roll === roll);
    }
    ids = kit.rollIds(side, roll).sort((a, b) => name(a).localeCompare(name(b), 'en', { sensitivity: 'base', numeric: true }));
    history.length = 0;
    range = middle(0, ids.length - 1);
    motion?.abort();
    mask();
    show();
  }
  choose('toys', 'all');
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.side) choose(b.dataset.side, 'all');
    else if (b.dataset.roll) choose(side, b.dataset.roll);
    else if (b.dataset.cut) halve(Number(b.dataset.cut));
    else if (b.dataset.step) step(Number(b.dataset.step));
    else if (b === undo) restore();
  }, { signal });
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    if (e.target !== document.body && !root.contains(e.target)) return;
    const by = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === 'Enter' && e.target === document.body) toy.click();
    else if (e.key === 'Backspace') restore();
    else if (by && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) halve(by);
    else if (by) step(by);
    else return;
    e.preventDefault();
    if (by || e.key === 'Backspace') toy.focus({ preventScroll: true });
  }, { signal });
  let sum = 0, last = -Infinity;
  glass.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (e.timeStamp - last < 105) return;
    if (sum * delta < 0) sum = 0;
    sum += delta * (e.deltaMode ? 40 : 1);
    if (Math.abs(sum) < 40) return;
    step(Math.sign(sum));
    last = e.timeStamp;
    sum = 0;
  }, { signal, passive: false });

  let preview = 0, direction = 0;
  pull(glass, signal, (x, y) => {
    const by = Math.sign(y);
    const amount = Math.abs(y) > Math.abs(x) && available(by)
      ? Math.min(0.75, Math.floor(Math.abs(y) / 12) / 12) : 0;
    if (kit.calm() || (direction === by && amount === preview)) return;
    motion?.abort();
    direction = by;
    preview = amount;
    mask(by, amount);
  }, (x, y, cancelled) => {
    if (!cancelled && Math.abs(x) > Math.abs(y) && Math.abs(x) >= 32) step(-Math.sign(x));
    else if (!cancelled && Math.abs(y) >= 32 && available(Math.sign(y))) halve(Math.sign(y), preview);
    else if (preview) fold(direction, preview, true);
    preview = direction = 0;
  });
}

function annex(root, id, signal) {
  const parts = kit.annexParts(id);
  const jumps = parts.map((p, i) => `<button type="button" class="w" data-jump="${i}">
    <b aria-hidden="true">↓</b>${kit.esc(p.head)}</button>`).join('');
  root.innerHTML = `<article class="x19-article">
    ${kit.back(id)}
    <div class="x19-opener">
      <div class="x19-wide"><img src="${kit.wideOf(id)}" alt="" draggable="false"></div>
      <h1 class="ly-title">${label(id)}</h1>
      <div class="ly-sub">${kit.nameParts(id)}</div>
      ${jumps ? `<nav class="bar x19-jumps">${jumps}</nav>` : ''}
    </div>
    ${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}
    ${kit.foot()}</article>`;
  const opener = root.querySelector('.x19-opener');
  const wide = opener.querySelector('.x19-wide');
  hourglass(wide, kit.phone() ? 28 : 18, [[9, 0.25], [17, 0.5], [23, 0.75], [28, 1]])();
  kit.fitLine(opener.querySelector('h1'), opener.clientWidth * (kit.phone() ? 0.88 : 0.36), kit.phone() ? 58 : 80);
  if (!parts.length) return;

  // The live drawing needs the same parent as the static icon.
  for (const card of root.querySelectorAll('.ly-also .sm-card')) {
    const other = card.dataset.id;
    card.outerHTML = link(other, 'x19-related', `<span>${label(other)}</span>`);
  }
  const sections = [...root.querySelectorAll('.ly-part')];
  let trip, target;
  const stop = () => trip?.abort();
  signal.addEventListener('abort', stop, { once: true });
  for (const type of ['wheel', 'pointerdown', 'keydown']) {
    addEventListener(type, stop, { signal, passive: true });
  }
  function jump(button) {
    const heading = sections[Number(button.dataset.jump)].querySelector('h2');
    const from = scrollY, dy = heading.getBoundingClientRect().top - 28;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    stop();
    trip = new AbortController();
    kit.play(334, (k) => scrollTo(0, Math.round(from + dy * (1 - (1 - k) ** 3))), trip.signal);
  }
  pull(opener, signal, (x, y, e) => {
    target?.classList.remove('x19-aim');
    target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.x19-jumps button');
    target?.classList.add('x19-aim');
  }, (x, y, cancelled) => {
    target?.classList.remove('x19-aim');
    if (!cancelled && target) jump(target);
    target = null;
  });
  opener.addEventListener('click', (e) => {
    const button = e.target.closest('[data-jump]');
    if (button) jump(button);
  }, { signal });
}

function credits(root, signal) {
  root.innerHTML = `<header class="x19-mast">${kit.mark()}<h1>Attributions</h1></header>
    <div class="rd x19-statement">${kit.statement}</div>
    <div class="x19-sources">
      <div class="x19-pinch">
        <div class="x19-sample"></div>
        <div class="x19-passage">
          <button class="w" data-scroll="-1" aria-label="Previous toys">←</button>
          <div class="x19-run" role="group" aria-label="Toys" tabindex="-1"></div>
          <button class="w" data-scroll="1" aria-label="Next toys">→</button>
        </div>
      </div>
      <div class="x19-list">${kit.kinds.map(kit.sourceList).join('')}</div>
    </div>${kit.foot()}`;
  const sample = root.querySelector('.x19-sample'), run = root.querySelector('.x19-run');
  const arrows = [...root.querySelectorAll('[data-scroll]')];
  const mask = hourglass(sample, 12, [[9, 0.26], [16, 0.54], [23, 0.78], [29, 1]]);
  let current, motion, slide;
  signal.addEventListener('abort', () => { motion?.abort(); slide?.abort(); }, { once: true });

  function limits() {
    const end = run.scrollWidth - run.clientWidth;
    for (const b of arrows) {
      b.style.visibility = end > 1 ? '' : 'hidden';
      b.disabled = b.dataset.scroll === '-1' ? run.scrollLeft <= 1 : run.scrollLeft >= end - 1;
    }
  }
  function light(row) {
    if (current === row) return;
    current = row;
    motion?.abort();
    slide?.abort();
    const ids = row ? kit.shelf.filter((id) => row.ids.has(id)) : kit.shelf;
    const id = ids[0];
    sample.hidden = !id;
    sample.innerHTML = id ? `<img data-movie src="${kit.stillOf(id)}" alt="">` : '';
    run.innerHTML = id ? ids.map((toy) => link(toy, 'x19-match')).join('')
      : `<span>${kit.esc(row?.used.join(', '))}</span>`;
    // One Tab crosses the row, even for a site-wide source.
    for (const item of run.querySelectorAll('a')) item.tabIndex = item.dataset.id === id ? 0 : -1;
    run.scrollLeft = 0;
    limits();
    motion = new AbortController();
    kit.play(234, (k) => {
      mask(0, (1 - k) * 0.92);
      run.style.clipPath = k === 1 ? '' : `inset(0 ${(1 - k) * 50}%)`;
    }, motion.signal);
  }
  light(null);
  kit.pointAtSources(root, signal, light);
  run.addEventListener('scroll', limits, { signal, passive: true });
  run.addEventListener('pointerdown', () => slide?.abort(), { signal });
  run.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const items = [...run.querySelectorAll('a')];
    const next = items[items.indexOf(e.target) + by];
    if (!next) return;
    slide?.abort();
    e.target.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  }, { signal });
  for (const button of arrows) button.addEventListener('click', () => {
    slide?.abort();
    slide = new AbortController();
    const from = run.scrollLeft;
    const distance = Math.max(46, run.clientWidth - 68) * Number(button.dataset.scroll);
    kit.play(201, (k) => { run.scrollLeft = from + Math.round(k * distance); }, slide.signal);
  }, { signal });
}

export default {
  key: 'x19', name: 'Half Again', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
