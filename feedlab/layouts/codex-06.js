import * as kit from './kit.js';

const direction = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
const wrap = (n, size) => (n % size + size) % size;
const mix = (a, b, k) => a + (b - a) * k;
const arrows = () => `<div class="bar x06-steps">
  ${kit.w('data-step="-1" aria-label="Previous toy"', false, '↑')}
  ${kit.w('data-step="1" aria-label="Next toy"', false, '↓')}
</div>`;

// The outer crops expose detail near the middle of each still.
function layers(width, height, small, count) {
  const square = (size, zoom = 1) => [size, size, zoom];
  if (small) {
    return Array.from({ length: count }, (_, i) =>
      square(width * (1 - (count - 1 - i) * 0.18), 1 + i * 0.18));
  }
  const short = Math.min(width, height);
  if (width < height) {
    const core = Math.min(width * 0.6875, height * 0.56);
    // Taller apertures give each strip a larger touch target.
    return Array.from({ length: count }, (_, i) => {
      const k = i / Math.max(1, count - 1);
      return [mix(core, width, k), mix(core, height, k * k * 0.45 + k * 0.55), 1 + i * 0.16];
    });
  }
  const core = short * 0.66;
  if (count === 1) return [square(core)];
  const span = width * 1.04;
  const middle = Math.min(short * 1.025, width * 0.87);
  const sizes = [square(core), square(mix(core, middle, 0.48), 1.24),
    square(middle, 1.58), square(mix(middle, width, 0.48), 2.45), square(span, 1.02)];
  const keep = [0, 4, 2, 1, 3].slice(0, count);
  return sizes.filter((_, i) => keep.includes(i));
}

function gestures(stage, step, signal) {
  let sum = 0, last = -Infinity, turn = -Infinity;
  stage.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey || stage.classList.contains('x06-static')) return;
    e.preventDefault();
    const delta = (e.deltaY || e.deltaX) * (e.deltaMode ? 20 : 1);
    if (e.timeStamp - last > 160 || delta * sum < 0) sum = 0;
    last = e.timeStamp;
    if (last - turn < 160) return;
    sum += delta;
    if (Math.abs(sum) < 32) return;
    step(Math.sign(sum));
    turn = last;
    sum = 0;
  }, { signal, passive: false });

  const touches = new Map();
  let start, span, moved, pinched;
  const distance = () => {
    const [a, b] = touches.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (!touches.size) {
      start = e;
      moved = pinched = false;
    }
    touches.set(e.pointerId, e);
    e.target.setPointerCapture(e.pointerId);
    if (touches.size === 2) {
      moved = pinched = true;
      span = distance();
    }
  }, { signal });
  stage.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, e);
    if (Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 8) moved = true;
  }, { signal });
  stage.addEventListener('pointerup', (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, e);
    const delta = pinched ? (touches.size === 2 ? span - distance() : 0) : start.clientY - e.clientY;
    touches.delete(e.pointerId);
    if (Math.abs(delta) >= (pinched ? 20 : 34)) {
      moved = true;
      step(Math.sign(delta));
    }
  }, { signal });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    stage.addEventListener(type, (e) => {
      if (touches.delete(e.pointerId)) moved = true;
    }, { signal });
  }
  stage.addEventListener('click', (e) => {
    if (e.detail && moved) e.preventDefault();
  }, { signal });
}

function tunnel(panel, signal, small = false) {
  panel.innerHTML = `<div class="x06-stage">
    <div class="x06-planes"></div>
    <a class="x06-caption" aria-live="polite" tabindex="-1"></a>
  </div>${arrows()}`;
  const [stage, controls] = panel.children;
  const [planes, caption] = stage.children;
  const width = stage.clientWidth, height = stage.clientHeight;
  const capacity = small || width < height ? 4 : 5;
  let ids = [], cursor = 0, frames = [], generation = 0;
  let links = [], current;

  function identify(link) {
    if (!link || current === link) return;
    if (current) {
      current.classList.remove('is-held');
      current.removeAttribute('data-movie');
      current.querySelector('img').removeAttribute('src');
    }
    current = link;
    link.classList.add('is-held');
    link.toggleAttribute('data-movie', true);
    link.querySelector('img').src = kit.stillOf(link.dataset.id);
    caption.href = link.href;
    const title = document.createElement('span');
    title.className = 'ly-title';
    title.textContent = link.getAttribute('aria-label');
    caption.replaceChildren(title);
    const cap = small ? width * 0.097 : Math.min(height * 0.14, width * 0.16, 152);
    kit.fitLine(title, width * (small || kit.phone() ? 0.94 : 0.77), cap);
  }

  function place(link, from, to, k) {
    const [w, h, zoom] = to.map((end, i) => mix(from[i], end, k));
    link.style.width = `${w}px`;
    link.style.height = `${h}px`;
    link.querySelector('img').style.scale = zoom;
  }

  // Keep the links in depth order for Tab and Shift+Tab.
  function render(by = 0) {
    const run = ++generation;
    const leaving = by > 0 ? links[0] : links.at(-1);
    const old = by && !kit.calm() ? leaving.cloneNode() : null;
    if (old) {
      const still = new Image();
      still.srcset = kit.stillOf(leaving.dataset.id);
      old.append(still);
      old.removeAttribute('data-movie');
      old.classList.remove('is-held', 'ly-deal');
      old.toggleAttribute('data-no-deal', true);
      old.classList.add('x06-exit');
      old.style.zIndex = by > 0 ? capacity + 1 : 0;
      old.tabIndex = -1;
      old.setAttribute('aria-hidden', 'true');
    }
    planes.querySelector('.x06-exit')?.remove();
    current = null;
    links.forEach((link, i) => {
      const id = ids[(cursor + i) % ids.length];
      link.classList.remove('is-held');
      link.removeAttribute('data-movie');
      link.dataset.id = id;
      link.href = kit.page(id);
      link.setAttribute('aria-label', kit.toys[id].name);
      // Only the selected crop competes for the film by src.
      const img = link.querySelector('img');
      img.srcset = kit.stillOf(id);
      img.removeAttribute('src');
    });
    identify(links[0]);
    if (old) planes.append(old);
    const point = [0, 0, 1];
    const draw = (k) => {
      if (run !== generation) return;
      links.forEach((link, i) => {
        const from = i + by < 0 ? point : frames[i + by] ?? frames[i];
        place(link, from, frames[i], k);
      });
      if (old) {
        if (k === 1) old.remove();
        else if (by > 0) place(old, frames[0], point, k);
        else place(old, frames.at(-1), frames.at(-1), k);
      }
    };
    if (!old) draw(1);
    else {
      draw(0);
      kit.play(8 * 33.4, draw, signal);
    }
  }

  function set(list, at = 0) {
    ids = list;
    cursor = at;
    frames = layers(width, height, small, Math.min(capacity, ids.length));
    controls.hidden = ids.length < 2;
    stage.classList.toggle('x06-static', ids.length < 2);
    caption.hidden = !ids.length;
    planes.innerHTML = frames.map((_, i) => `<a class="x06-photo" draggable="false" style="z-index:${capacity - i}"><img alt="" draggable="false"></a>`).join('');
    links = [...planes.children];
    caption.style.top = `${Math.min(height * 0.92, (height + (frames[0]?.[1] ?? 0)) / 2)}px`;
    render();
  }

  function step(by) {
    if (ids.length < 2) return;
    cursor = wrap(cursor + by, ids.length);
    render(by);
    if (stage.contains(document.activeElement)) focus();
  }
  function focus() { links[0]?.focus({ preventScroll: true }); }
  for (const button of controls.children) {
    button.removeAttribute('aria-pressed');
    button.addEventListener('click', () => step(Number(button.dataset.step)), { signal });
  }
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch' && !e.buttons) identify(e.target.closest('.x06-photo'));
  }, { signal });
  stage.addEventListener('focusin', (e) => identify(e.target.closest('.x06-photo')), { signal });
  stage.addEventListener('pointerleave', () => identify(planes.querySelector(':focus-visible') ?? links[0]), { signal });
  stage.addEventListener('focusout', (e) => {
    if (!stage.contains(e.relatedTarget)) identify(links[0]);
  }, { signal });
  gestures(stage, step, signal);
  return { set, step, focus, get id() { return ids[cursor]; } };
}

function menu(root, signal) {
  root.innerHTML = `<header class="x06-head">
    ${kit.mark()}
    <nav class="bar x06-sides" aria-label="Collection">
      ${kit.w('data-side="toys"', true, 'Toys')}${kit.w('data-side="vistas"', false, 'Vistas')}
    </nav>
    <nav class="bar ly-strip x06-series" aria-label="Series"></nav>
  </header><div class="x06-view"></div>`;
  const series = root.querySelector('.x06-series');
  const view = tunnel(root.querySelector('.x06-view'), signal);
  const last = {};
  let side = 'toys';
  function filter(key) {
    const list = kit.rollIds(side, key);
    view.set(list, Math.max(0, list.indexOf(last[side] ?? view.id)));
    for (const button of series.children) button.setAttribute('aria-pressed', button.dataset.roll === key);
  }
  function collection() {
    series.innerHTML = ['all', ...kit.seriesOf(side)].map((key) => {
      const name = kit.esc(kit.series[key]?.name ?? 'All');
      return kit.w(`data-roll="${key}" title="${name}" aria-label="${name}"`, key === 'all', key === 'all' ? name : kit.hex(key));
    }).join('');
    root.querySelectorAll('[data-side]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.side === side));
    filter('all');
  }
  collection();
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-side], [data-roll]');
    if (!b) return;
    last[side] = view.id;
    if (b.dataset.side) {
      side = b.dataset.side;
      collection();
    } else filter(b.getAttribute('aria-pressed') === 'true' ? 'all' : b.dataset.roll);
  }, { signal });
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('.ly-rv')) return;
    const by = direction[e.key];
    if (by) {
      e.preventDefault();
      view.step(by);
      view.focus();
    } else if (e.key === 'Enter' && e.target === document.body) {
      root.querySelector('.x06-caption').click();
    }
  }, { signal });
}

function annex(root, toy, signal) {
  const parts = kit.annexParts(toy);
  const name = `<div class="x06-name">
    <h1 class="ly-title">${kit.esc(kit.toys[toy].name)}</h1>
    <div class="ly-sub">${kit.nameParts(toy)}</div>
  </div>`;
  const picture = parts.length ? `<div class="x06-wide" aria-hidden="true">
    ${[0, 1, 2, 3].map((i) => `<div style="--depth:${i}" ${i === 3 ? `data-id="${toy}" data-movie class="is-held"` : ''}><img src="${kit.stillOf(toy)}" alt=""></div>`).join('')}
  </div>` : '';
  root.innerHTML = `<article class="x06-article">
    ${kit.back(toy)}
    <div class="x06-opening">${picture}${name}</div>
    ${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.esc(kit.NO_WORDS)}</p>`}
    ${kit.foot()}
  </article>`;
  root.querySelectorAll('.sm-card').forEach((card) => {
    const link = card.querySelector('a');
    const icon = card.querySelector('.obj');
    icon.dataset.id = card.dataset.id;
    card.removeAttribute('data-id');
    link.addEventListener('focus', () => icon.classList.add('is-held'), { signal });
    link.addEventListener('blur', () => icon.classList.remove('is-held'), { signal });
    link.append(card.querySelector('.sm-card-name'));
  });
}

function credits(root, signal) {
  root.innerHTML = `<div class="x06-credits">
    <header>${kit.mark()}</header>
    <h1>Attributions</h1>
    <div class="rd x06-statement">${kit.statement}</div>
    <div class="x06-sources">
      <aside class="x06-preview">
        <div class="x06-view"></div>
        <div class="ly-lab x06-source"></div>
      </aside>
      <div class="x06-list">${kit.kinds.map(kit.sourceList).join('')}</div>
    </div>
    ${kit.foot()}
  </div>`;
  const list = root.querySelector('.x06-list');
  const label = root.querySelector('.x06-source');
  const view = tunnel(root.querySelector('.x06-view'), signal, true);
  const used = document.createElement('div');
  used.className = 'x06-used';
  root.querySelector('.x06-stage').append(used);
  let active;
  function select(row, button) {
    if (!row || active === button) return;
    active?.classList.remove('x06-current');
    active = button;
    active.classList.add('x06-current');
    label.textContent = row.what;
    used.textContent = row.ids.size ? '' : row.used.join(', ');
    view.set(kit.shelf.filter((id) => row.ids.has(id)));
  }
  const first = list.querySelector('.ly-src');
  select(kit.sourceAt(first.dataset.src), first);
  kit.pointAtSources(list, signal, select);
  const resume = () => {
    const held = list.querySelector('.is-held');
    if (held) select(kit.sourceAt(held.dataset.src), held);
  };
  list.addEventListener('pointerleave', resume, { signal });
  list.addEventListener('focusout', (e) => {
    if (!list.contains(e.relatedTarget)) resume();
  }, { signal });
  root.addEventListener('keydown', (e) => {
    const by = direction[e.key];
    if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
    const source = e.target.closest('.ly-src');
    if (source) select(kit.sourceAt(source.dataset.src), source);
    if (!view.id) return;
    e.preventDefault();
    view.step(by);
  }, { signal });
}

export default {
  key: 'x06', name: 'Square Tunnel', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
