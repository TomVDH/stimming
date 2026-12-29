import * as kit from './kit.js';

const { esc, toys } = kit;
const state = { side: 'toys', roll: 'all', held: { toys: 'oilslick', vistas: 'window' } };
const wrap = (i, n) => (i % n + n) % n;

// Each row sets the reach of one bundle of bristles.
// The narrow gaps at both ends let the ground show through.
const marks = [
  [0, 74, 8, 76], [2, 61, 14, 64], [3, 67, 19, 73],
  [4, 78, 26, 85], [6, 52, 18, 58], [7, 59, 25, 81],
  [8, 89, 19, 91], [9, 45, 32, 56], [10, 84, 22, 89],
  [12, 49, 27, 93], [13, 39, 22, 42], [16, 44, 33, 88],
  [17, 96, 25, 97], [20, 38, 39, 82], [22, 33, 30, 36],
  [23, 85, 30, 88], [25, 30, 45, 78], [29, 81, 39, 83],
  [31, 22, 42, 26], [33, 26, 52, 80], [37, 19, 56, 76],
  [39, 13, 48, 16], [41, 16, 62, 72], [44, 12, 58, 69],
  [47, 75, 56, 77], [50, 9, 63, 67], [52, 5, 68, 7],
  [55, 7, 72, 62], [58, 68, 64, 71], [62, 3, 78, 57],
  [64, 59, 73, 62], [67, 9, 86, 51], [70, 54, 76, 56],
  [74, 6, 82, 8], [76, 13, 89, 47], [79, 49, 90, 51],
  [82, 11, 93, 14], [84, 17, 94, 43], [88, 21, 98, 27],
  [89, 35, 96, 39], [90, 15, 100, 16], [92, 28, 99, 33],
  [94, 44, 98, 45], [1, 55, 9, 56], [7, 47, 23, 49],
  [14, 35, 21, 36], [22, 27, 37, 28], [32, 17, 40, 18],
  [46, 4, 50, 5], [61, 64, 79, 65], [72, 58, 83, 60],
  [83, 54, 87, 55], [40, 84, 52, 85], [25, 90, 34, 92],
];

function stroke(w, h, vertical = false, margin = 0, rise = 1) {
  const length = vertical ? h : w, breadth = vertical ? w : h;
  return marks.map(([a, b, c, d]) => {
    const along = (n) => Math.round(margin + n * (length - 2 * margin) / 100);
    const across = (n) => Math.round(breadth * (0.5 + (n - 50) * rise / 100));
    return vertical
      ? [breadth - across(d), length - along(c), breadth - across(b), length - along(a)]
      : [along(a), across(b), along(c), across(d)];
  });
}

// All rectangles wind clockwise, so overlaps keep the same photograph.
function mask(rects) {
  const path = rects.map(([x, y, r, b]) => `M${x} ${y}H${r}V${b}H${x}Z`).join('');
  return `path("${path || 'M0 0Z'}")`;
}

function sweep(rects, w, h, direction, k) {
  if (k === 1) return rects;
  const across = Math.abs(direction) === 1, axis = across ? 0 : 1;
  const far = direction > 0 ? axis + 2 : axis;
  const size = across ? w : h;
  return rects.flatMap((rect, i) => {
    const reach = Math.round(size * Math.max(0, k * 1.14 - (i * 5 % 8) * 0.02));
    const part = rect.slice();
    part[far] = direction > 0 ? Math.min(rect[far], reach) : Math.max(rect[far], size - reach);
    return part[axis + 2] > part[axis] ? [part] : [];
  });
}

// The film and the brush can advance on different frames.
function makeBrush(field, signal) {
  const w = field.clientWidth, h = field.clientHeight, vertical = h > w;
  const width = vertical ? Math.min(150, w * 0.4) : Math.min(440, h * 0.61);
  const shape = stroke(w, h, vertical, vertical ? 36 : w * 0.063,
    vertical ? width * 2.35 / w : Math.min(1, width * 1.7 / h));
  const full = mask(shape);
  const old = field.querySelector('.x16-old'), film = field.querySelector('.x16-film');
  const picture = field.querySelector('.x16-picture');
  old.style.clipPath = picture.style.clipPath = full;
  const scale = Math.min(devicePixelRatio || 1, 1.5, 1920 / w);
  old.width = film.width = Math.round(w * scale);
  old.height = film.height = Math.round(h * scale);
  const g = film.getContext('2d');
  let reel, run, trail = [], last, current;

  function load(id) {
    if (current === id) return;
    current = id;
    reel?.abort();
    reel = new AbortController();
    const active = AbortSignal.any([signal, reel.signal]);
    const frame = kit.movie(id, w, h, (src) => {
      g.drawImage(src, 0, 0, film.width, film.height);
    }, active);
    if (!frame) kit.picOf(kit.stillOf(id)).then((img) => {
      if (active.aborted) return;
      const size = Math.max(film.width, film.height);
      g.drawImage(img, (film.width - size) / 2, (film.height - size) / 2, size, size);
    });
  }

  function start(id) {
    run?.abort();
    old.getContext('2d').drawImage(film, 0, 0);
    old.hidden = false;
    film.style.clipPath = mask([]);
    trail = [];
    last = null;
    load(id);
  }

  function dab(x, y) {
    const distance = last ? Math.hypot(x - last.x, y - last.y) : 0;
    if (last && distance < 9) return;
    const steps = Math.max(1, Math.ceil(distance / 24));
    for (let i = 1; i <= steps; i++) {
      const u = Math.round(x + ((last?.x ?? x) - x) * (1 - i / steps));
      const v = Math.round(y + ((last?.y ?? y) - y) * (1 - i / steps));
      const r = Math.round(width * (0.42 + (trail.length % 5) * 0.02));
      trail.push([u - r, v - r, u + r, v + r]);
    }
    last = { x, y };
    if (trail.length > 160) trail = trail.slice(-160);
    film.style.clipPath = mask(trail);
  }

  function finish(direction) {
    run?.abort();
    run = new AbortController();
    const path = trail;
    kit.play(path.length ? 265 : 365, (k) => {
      if (k === 1) {
        film.style.clipPath = full;
        old.hidden = true;
        return;
      }
      const next = sweep(shape, w, h, direction, k);
      film.style.clipPath = mask(next.concat(path.slice(Math.floor(path.length * k * k))));
    }, AbortSignal.any([signal, run.signal]));
  }
  return { start, dab, finish, vertical };
}

function menu(root, signal) {
  root.innerHTML = `<div class="x16-menu">
    <header class="x16-head">${kit.mark()}<div class="bar x16-sides">
      ${kit.w('data-side="toys"', state.side === 'toys', 'Toys')}
      ${kit.w('data-side="vistas"', state.side === 'vistas', 'Vistas')}
    </div></header>
    <div class="x16-field">
      <canvas class="x16-old" aria-hidden="true"></canvas>
      <canvas class="x16-film" aria-hidden="true"></canvas>
      <a class="x16-picture" tabindex="-1" draggable="false"></a>
      <a class="x16-held is-held" draggable="false" aria-live="polite" aria-atomic="true"></a>
      <div class="x16-tips"></div>
    </div>
    <nav class="bar x16-series" aria-label="Series"></nav>
  </div>`;
  const field = root.querySelector('.x16-field'), held = root.querySelector('.x16-held');
  const picture = root.querySelector('.x16-picture'), tips = root.querySelector('.x16-tips');
  const series = root.querySelector('.x16-series'), brush = makeBrush(field, signal);
  field.classList.toggle('x16-tall', brush.vertical);
  let ids, index, grab, suppress = false;
  const at = (by) => ids[wrap(index + by, ids.length)];
  const direction = (by) => Math.sign(by) * (brush.vertical ? -2 : 1);

  function select(by, way = direction(by), painted = false) {
    index = wrap(index + by, ids.length);
    const id = at(0);
    state.held[state.side] = id;
    if (!painted) brush.start(id);
    brush.finish(way);
    picture.href = held.href = kit.page(id);
    picture.setAttribute('aria-label', toys[id].name);
    held.dataset.id = id;
    held.innerHTML = `<img src="${kit.iconOf(id)}" alt="" draggable="false"><h1 class="ly-title">${esc(toys[id].name)}</h1>`;
    const room = field.clientWidth * (brush.vertical ? 0.94 : 0.71) - held.querySelector('img').offsetWidth - 16;
    kit.fitLine(held.querySelector('h1'), room, Math.min(field.clientHeight * 0.16, brush.vertical ? 58 : 126));
    for (const tip of tips.querySelectorAll('button')) {
      const step = Number(tip.dataset.step), other = at(step);
      tip.dataset.id = other;
      tip.title = toys[other].name;
      tip.setAttribute('aria-label', `${step > 0 ? 'Next' : 'Previous'} · ${tip.title}`);
      tip.innerHTML = `<img src="${kit.iconOf(other)}" alt="" draggable="false">`;
    }
  }

  function deal() {
    ids = kit.rollIds(state.side, state.roll);
    index = Math.max(0, ids.indexOf(state.held[state.side]));
    const steps = ids.length >= 5 ? [-2, -1, 1, 2] : ids.length > 1 ? [-1, 1] : [];
    tips.innerHTML = steps.map((step) => `<button class="x16-tip" data-step="${step}" type="button"></button>`).join('');
    root.querySelectorAll('[data-roll], [data-side]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.roll === state.roll || b.dataset.side === state.side);
    });
    select(0, direction(1));
  }
  function side() {
    series.innerHTML = kit.w('data-roll="all"', true, 'All') + kit.seriesOf(state.side).map((key) => {
      const name = esc(kit.series[key].name);
      return kit.w(`data-roll="${key}" aria-label="${name}" title="${name}"`, false, kit.hex(key));
    }).join('');
    deal();
  }
  side();

  root.addEventListener('click', (e) => {
    if (suppress && e.detail && field.contains(e.target)) { e.preventDefault(); return; }
    const b = e.target.closest('button');
    if (!b || grab) return;
    if (b.dataset.step) select(Number(b.dataset.step));
    if (b.dataset.side) { state.side = b.dataset.side; state.roll = 'all'; side(); }
    if (b.dataset.roll) { state.roll = b.dataset.roll; deal(); }
  }, { signal });

  let sum = 0, last = -Infinity;
  root.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey || grab || ids.length < 2) return;
    e.preventDefault();
    if (e.timeStamp - last < 140) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (sum * delta < 0) sum = 0;
    sum += e.deltaMode ? delta * 40 : delta;
    if (Math.abs(sum) < 42) return;
    select(Math.sign(sum));
    last = e.timeStamp;
    sum = 0;
  }, { signal, passive: false });
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || grab || e.target.closest?.('#rv')) return;
    const way = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[e.key];
    if (way) {
      e.preventDefault();
      if (ids.length > 1) select(Math.sign(way), way);
      held.focus({ preventScroll: true });
    } else if (e.key === 'Enter' && e.target === document.body) held.click();
  }, { signal });

  field.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || grab) return;
    suppress = false;
    const target = e.target.closest('button, a') ?? field;
    target.setPointerCapture(e.pointerId);
    grab = { pointer: e.pointerId, x: e.clientX, y: e.clientY, box: field.getBoundingClientRect(),
      tip: target.closest('.x16-tip'), reach: 0 };
  }, { signal });
  function move(e) {
    if (grab?.pointer !== e.pointerId) return;
    const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
    grab.reach = Math.max(grab.reach, Math.hypot(dx, dy));
    if (grab.reach < 9) return;
    suppress = true;
    if (ids.length < 2) return;
    const tick = Math.floor(e.timeStamp / 33.4);
    if (e.type === 'pointermove' && tick === grab.tick) return;
    grab.tick = tick;
    if (!grab.by) {
      grab.by = Number(grab.tip?.dataset.step) || (Math.abs(dx) > Math.abs(dy) ? -Math.sign(dx) : -Math.sign(dy));
      grab.way = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * 2;
      field.classList.add('x16-drag');
      brush.start(at(grab.by));
      brush.dab(grab.x - grab.box.left, grab.y - grab.box.top);
    }
    if (grab.tip) grab.tip.style.transform = `translate(${Math.round(dx)}px, ${Math.round(dy)}px)`;
    brush.dab(e.clientX - grab.box.left, e.clientY - grab.box.top);
  }
  field.addEventListener('pointermove', move, { signal });
  function release(e) {
    if (grab?.pointer !== e.pointerId) return;
    if (e.type === 'pointerup') move(e);
    const { by, reach, way, box, tip } = grab;
    if (tip) tip.style.removeProperty('transform');
    grab = null;
    field.classList.remove('x16-drag');
    if (!by) return;
    if (e.type === 'pointerup' && reach >= Math.min(140, box.width * 0.16, box.height * 0.2)) {
      select(by, way, true);
    } else {
      brush.start(at(0));
      brush.finish(-way);
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) field.addEventListener(type, release, { signal });
}

function expose(box, signal) {
  const w = box.clientWidth, h = box.clientHeight, shape = stroke(w, h);
  kit.play(365, (k) => { box.style.clipPath = mask(sweep(shape, w, h, 1, k)); }, signal);
}

function annex(root, id, signal) {
  const parts = kit.annexParts(id);
  const photo = () => `<div class="x16-print"><img src="${kit.wideOf(id)}" alt=""></div>`;
  root.innerHTML = `<article class="x16-read">
    ${kit.back(id)}
    <h1 class="ly-title">${esc(toys[id].name)}</h1>
    <div class="ly-sub">${kit.nameParts(id)}</div>
    ${parts.length ? photo() + parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}
  </article>${kit.foot()}`;
  const song = root.querySelector('[data-part="Song"]');
  if (!song) return;
  song.insertAdjacentHTML('beforeend', photo());
  const link = document.createElement('a');
  link.href = kit.words[id].pairing.apple;
  const track = song.querySelector('.ly-song');
  track.replaceWith(link);
  link.append(track);
  // Keep the shared names and give each live icon its link.
  for (const card of root.querySelectorAll('.ly-also .sm-card')) {
    const toy = card.querySelector('a'), img = card.querySelector('img');
    toy.dataset.id = card.dataset.id;
    card.removeAttribute('data-id');
    toy.replaceChildren(img);
  }
  const [opening, reprise] = root.querySelectorAll('.x16-print');
  expose(opening, signal);
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || signal.aborted) return;
    observer.disconnect();
    expose(reprise, signal);
  });
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  observer.observe(reprise);
}

function credits(root, signal) {
  root.innerHTML = `<article class="x16-read">
    <header class="x16-head">${kit.mark()}</header>
    <h1 class="x16-heading">Attributions</h1>
    <div class="rd x16-statement">${kit.statement}</div>
    <div class="x16-proof">
      <div class="x16-print"><div class="x16-strip"></div></div>
      <div class="bar x16-caption">
        <span aria-live="polite"></span>
        <button class="w" type="button" data-skip="-1" aria-label="Previous toys">←</button>
        <button class="w" type="button" data-skip="1" aria-label="Next toys">→</button>
      </div>
    </div>
    <div class="x16-columns">${kit.kinds.map(kit.sourceList).join('')}</div>
  </article>${kit.foot()}`;
  const proof = root.querySelector('.x16-proof'), box = proof.querySelector('.x16-print');
  const strip = proof.querySelector('.x16-strip'), caption = proof.querySelector('.x16-caption span');
  const arrows = proof.querySelectorAll('[data-skip]');
  const initial = kit.kinds[0].rows[0];
  let shown, run, links = [], active, places, source;
  // One tab stop covers even a source that credits every toy.
  function aim(link) {
    if (link === active) return;
    if (active) {
      active.tabIndex = -1;
      active.removeAttribute('aria-current');
    }
    active = link;
    if (link) {
      link.tabIndex = 0;
      link.setAttribute('aria-current', 'true');
    }
  }
  function controls() {
    const end = strip.scrollWidth - strip.clientWidth;
    const first = Math.round(strip.scrollLeft * places / strip.clientWidth);
    const focused = links.indexOf(document.activeElement);
    aim(links[focused >= first && focused < first + places ? focused : first]);
    for (const button of arrows) {
      button.hidden = end < 2;
      button.disabled = button.dataset.skip === '-1' ? strip.scrollLeft < 1 : strip.scrollLeft >= end - 1;
    }
  }
  function show(row) {
    row ??= initial;
    if (shown === row) return;
    shown = row;
    run?.abort();
    run = new AbortController();
    const ids = kit.shelf.filter((id) => row.ids.has(id));
    places = Math.max(1, Math.min(ids.length, Math.round(box.clientWidth / 230)));
    strip.style.setProperty('--places', places);
    strip.innerHTML = ids.map((id) => `<a href="${kit.page(id)}" data-id="${id}" tabindex="-1" title="${esc(toys[id].name)}">
      <img src="${kit.stillOf(id)}" alt="${esc(toys[id].name)}" draggable="false" loading="lazy"></a>`).join('');
    links = [...strip.querySelectorAll('a')];
    strip.scrollLeft = 0;
    caption.textContent = row.what;
    proof.querySelector('.x16-used')?.remove();
    if (ids.length) expose(box, AbortSignal.any([signal, run.signal]));
    else box.insertAdjacentHTML('afterend', `<div class="x16-used">${esc(row.used.join(', '))}</div>`);
    controls();
  }
  strip.addEventListener('scroll', controls, { signal, passive: true });
  strip.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by || !links.length) return;
    e.preventDefault();
    const next = links[wrap(links.indexOf(e.target) + by, links.length)];
    aim(next);
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, { signal });
  proof.addEventListener('click', (e) => {
    const b = e.target.closest('[data-skip]');
    if (b) strip.scrollLeft += Number(b.dataset.skip) * strip.clientWidth;
  }, { signal });
  function identify(e) {
    const toy = e.target.closest('[data-id]');
    caption.textContent = toy ? `${shown.what} · ${toys[toy.dataset.id].name}` : shown.what;
  }
  for (const type of ['pointerover', 'focusin']) strip.addEventListener(type, identify, { signal });
  strip.addEventListener('pointerleave', () => { caption.textContent = shown.what; }, { signal });
  show(initial);
  kit.pointAtSources(root, signal, (row, el) => {
    source = el;
    if (el) el.setAttribute('aria-description', row.used.join(', '));
    show(row);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && e.target === source && active) {
      e.preventDefault();
      if (!source.classList.contains('is-held')) source.click();
      active.focus();
    } else if (e.key === 'ArrowDown' && strip.contains(e.target) && source) {
      e.preventDefault();
      source.focus();
    }
  }, { signal });
}

export default {
  key: 'x16', name: 'Broad Stroke', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
    // The live wordmark finds its letters by class.
    root.querySelectorAll('.title span').forEach((letter) => letter.classList.add('l'));
  },
};
