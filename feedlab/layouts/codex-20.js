import * as kit from './kit.js';

const keys = 'ASDFG';
const tips = [[3, 20], [12, 10], [20.5, 6], [29, 9], [37, 14]];
const mod = (i, n) => ((i % n) + n) % n;
const label = id => kit.esc(kit.toys[id].name);
const position = i => `left:${tips[i][0] * 2.5}%;top:${tips[i][1] * 2.5}%`;

// The mask and the links share a forty-unit grid.
function outline(finger = -1, depth = 0) {
  const [a, s, d, f, g] = tips.map(([, y], i) => y + (finger === i ? depth : 0));
  return [
    [16, 40], [16, 37], [14, 37], [14, 36], [12, 36], [12, 35],
    [10, 35], [10, 34], [8, 34], [8, 32], [6, 32], [6, 30],
    [4, 30], [4, 28], [2, 28], [2, 26], [1, 26], [1, a + 4],
    [0, a + 4], [0, a + 1], [1, a + 1], [1, a], [5, a], [5, a + 1],
    [6, a + 1], [6, a + 2], [7, a + 2], [7, a + 3], [8, a + 3], [8, 24], [9, 24],
    [9, s + 1], [10, s + 1], [10, s], [14, s], [14, s + 1], [15, s + 1],
    [15, 19], [17, 19], [17, d + 1], [18, d + 1], [18, d], [23, d],
    [23, d + 1], [24, d + 1], [24, 18], [26, 18],
    [26, f + 1], [27, f + 1], [27, f], [31, f], [31, f + 1], [32, f + 1],
    [32, 20], [34, 20], [34, g + 1], [35, g + 1], [35, g], [39, g],
    [39, g + 1], [40, g + 1], [40, 30], [39, 30], [39, 33], [38, 33],
    [38, 35], [36, 35], [36, 36], [34, 36], [34, 37], [33, 37], [33, 40],
  ];
}

function silhouette(finger, depth) {
  return `polygon(${outline(finger, depth).map(([x, y]) => {
    const h = y === 40 ? '100%' : `calc((100% - var(--tail, 0px)) * ${y / 40})`;
    return `${x * 2.5}% ${h}`;
  }).join(',')})`;
}

// Keep the movie surface intact while the fingers change length.
function projector(screen, signal) {
  let last;
  screen.style.clipPath = silhouette();
  return id => {
    if (last === id) return;
    last = id;
    const tint = kit.series[kit.homeOf(id)]?.color ?? 'var(--fg)';
    screen.style.setProperty('--pigment', tint);
    const film = !kit.calm() && kit.movie(id, screen.clientWidth, screen.clientHeight, canvas => {
      if (canvas.parentNode !== screen) screen.replaceChildren(canvas);
    }, signal);
    if (!film) {
      screen.replaceChildren();
      screen.style.backgroundImage = `url("${kit.stillOf(id)}")`;
    } else screen.style.backgroundImage = '';
  };
}

function icon(id, i, menu = false) {
  if (!id) return '';
  const shortcut = menu ? `aria-keyshortcuts="${keys[i]}"` : '';
  return `<a class="x20-tip${i === 2 ? ' is-held' : ''}" style="${position(i)}"
    data-finger="${i}" data-id="${id}" href="${kit.page(id)}" aria-label="${label(id)}" ${shortcut} draggable="false">
    <img src="${kit.iconOf(id)}" alt="" draggable="false">
    ${menu ? `<b aria-hidden="true">${keys[i]}</b>` : ''}
  </a>`;
}

// Small rolls use each available toy once.
function neighbours(ids, index) {
  const jump = Math.min(5, Math.floor((ids.length - 1) / 2));
  const at = by => ids[mod(index + by, ids.length)];
  return [ids.length >= 5 && at(-jump), ids.length >= 3 && at(-1), at(0),
    ids.length >= 2 && at(1), ids.length >= 4 && at(Math.max(2, jump))];
}

const state = { side: 'toys', roll: 'all', toys: 'pop', vistas: 'window' };

function menu(root, signal) {
  root.innerHTML = `<main class="x20-stage">
    <header>${kit.mark()}<div class="bar x20-sides">
      ${kit.w('data-side="toys"', false, 'Toys')}${kit.w('data-side="vistas"', false, 'Vistas')}
    </div></header>
    <nav class="bar x20-rolls" aria-label="Series"></nav>
    <div class="x20-hand">
      <a class="x20-open" draggable="false"><div class="x20-skin"></div>
        <div class="x20-name" aria-live="polite"></div>
      </a>
      <div class="x20-fingers"></div>
    </div>
  </main>`;
  const stage = root.querySelector('.x20-stage'), hand = root.querySelector('.x20-hand');
  const rolls = root.querySelector('.x20-rolls'), fingers = hand.querySelector('.x20-fingers');
  const name = hand.querySelector('.x20-name'), open = hand.querySelector('.x20-open');
  const skin = hand.querySelector('.x20-skin'), paint = projector(skin, signal);
  let ids, slots, shown, motion = 0;
  let drag = null, suppress = false, hover = null;

  function preview(id) {
    if (id === shown) return;
    shown = id;
    paint(id);
    open.href = kit.page(id);
    name.innerHTML = `<h1 class="ly-title">${label(id)}</h1>`;
    kit.fitLine(name.querySelector('h1'), hand.clientWidth * 0.86, hand.clientHeight * 0.137);
    const home = kit.homeOf(id);
    stage.style.setProperty('--pigment', kit.series[home]?.color ?? 'var(--fg)');
    for (const b of rolls.querySelectorAll('button')) b.classList.toggle('x20-home', b.dataset.roll === home);
  }

  function deal(id, from) {
    const turn = ++motion;
    state[state.side] = id;
    slots = neighbours(ids, ids.indexOf(id));
    const focus = fingers.contains(document.activeElement);
    fingers.innerHTML = slots.map((toy, i) => icon(toy, i, true)).join('');
    // A new neighbour must wait for the pointer to return.
    hover = fingers.querySelector('.x20-tip:hover');
    preview(id);
    if (focus) open.focus({ preventScroll: true });
    skin.style.clipPath = silhouette();
    if (from == null || kit.calm()) return;

    const center = fingers.querySelector('.is-held');
    center.dataset.noDeal = '';
    const img = center.querySelector('img');
    const pressed = fingers.querySelector(`[data-finger="${from}"]`);
    const w = hand.clientWidth / 40, h = hand.clientHeight / 40;
    const [x, y] = tips[from];
    function move(k) {
      if (turn !== motion) return;
      const depth = Math.round(Math.min(1, k * 5, (1 - k) * 2) * (from ? 3 : 2));
      skin.style.clipPath = silhouette(from, depth);
      if (pressed) pressed.style.marginTop = `${depth * h}px`;
      const u = Math.min(1, k / 0.78);
      const dx = (x + (23 - x) * u - tips[2][0]) * w;
      const dy = (y + (28 - y) * u - tips[2][1]) * h;
      img.style.translate = u < 1 ? `${Math.round(dx)}px ${Math.round(dy)}px` : '';
      img.style.scale = String(u < 1 ? 1 - u ** 5 : Math.min(1, (k - 0.78) / 0.22));
    }
    move(0);
    kit.play(400, move, signal);
  }

  function filter() {
    ids = kit.rollIds(state.side, state.roll);
    for (const b of root.querySelectorAll('[data-side]')) b.setAttribute('aria-pressed', b.dataset.side === state.side);
    rolls.innerHTML = ['all', ...kit.seriesOf(state.side)].map(key => {
      const title = kit.esc(kit.series[key]?.name ?? 'All');
      return kit.w(`data-roll="${key}" title="${title}" aria-label="${title}"`, key === state.roll,
        key === 'all' ? 'All' : kit.hex(key));
    }).join('');
    const current = state[state.side];
    deal(ids.includes(current) ? current : ids[0]);
  }
  filter();

  function take(i) {
    if (i === 2) fingers.querySelector('.is-held').click();
    else if (slots[i]) deal(slots[i], i);
  }
  const step = direction => {
    if (ids.length > 1) deal(ids[mod(ids.indexOf(slots[2]) + direction, ids.length)], 2 + direction);
  };
  const point = e => e.target.closest('.x20-tip');
  stage.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    suppress = false;
    if (e.target.closest('header, nav')) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, slot: null };
    e.target.setPointerCapture(e.pointerId);
  }, { signal });
  stage.addEventListener('pointermove', e => {
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.x;
      if (!suppress && Math.hypot(dx, e.clientY - drag.y) < 8) return;
      suppress = true;
      if (drag.slot === null && Math.abs(dx) < 8) return;
      const box = hand.getBoundingClientRect(), x = 40 * (e.clientX - box.left) / box.width;
      let i = 2;
      for (let j = 0; j < 5; j++) {
        if (slots[j] && Math.abs(tips[j][0] - x) < Math.abs(tips[i][0] - x)) i = j;
      }
      drag.slot = i;
      preview(slots[i]);
      for (const a of fingers.querySelectorAll('a')) a.classList.toggle('x20-touch', +a.dataset.finger === i);
      return;
    }
    if (e.pointerType === 'touch') return;
    const tip = point(e);
    if (tip === hover) return;
    hover = tip;
    preview(tip?.dataset.id ?? slots[2]);
  }, { signal });
  stage.addEventListener('pointerleave', () => {
    hover = null;
    if (!drag) preview(slots[2]);
  }, { signal });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    const i = drag.slot;
    drag = null;
    if (!suppress) return;
    if (e.type === 'pointerup' && i != null && i !== 2) take(i);
    else {
      fingers.querySelector('.x20-touch')?.classList.remove('x20-touch');
      preview(slots[2]);
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(type, release, { signal });
  stage.addEventListener('click', e => {
    if (suppress && e.detail) { e.preventDefault(); return; }
    const b = e.target.closest('button'), tip = point(e);
    if (b) {
      if (b.dataset.side) state.side = b.dataset.side;
      state.roll = b.dataset.roll ?? 'all';
      filter();
      if (b.dataset.roll && !e.detail) rolls.querySelector('[aria-pressed="true"]').focus();
    } else if (tip && tip.dataset.finger !== '2' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.preventDefault();
      take(+tip.dataset.finger);
    }
  }, { signal });
  stage.addEventListener('focusin', e => {
    if (!drag && e.target.matches(':focus-visible')) preview(point(e)?.dataset.id ?? slots[2]);
  }, { signal });
  let sum = 0, last = -Infinity;
  stage.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    e.preventDefault();
    if (e.timeStamp - last < 105) return;
    sum += (e.deltaY || e.deltaX) * (e.deltaMode ? 40 : 1);
    if (Math.abs(sum) < 38) return;
    step(Math.sign(sum));
    sum = 0;
    last = e.timeStamp;
  }, { signal, passive: false });
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('.ly-rv')) return;
    const dir = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    const i = keys.indexOf(e.key.toUpperCase());
    if (dir) {
      step(dir);
      open.focus({ preventScroll: true });
    }
    else if (i !== -1 && !e.repeat) take(i);
    else if (e.key === 'Enter' && !e.target.closest('a,button')) take(2);
    else return;
    e.preventDefault();
  }, { signal });
}

function annex(root, toy, signal) {
  const parts = kit.annexParts(toy);
  const opening = parts.length ? `<div class="x20-panorama">
    <div class="x20-cut"><img src="${kit.wideOf(toy)}" alt=""></div>
    <nav class="x20-index" aria-label="${label(toy)}">
      ${parts.map((part, i) => `<a href="#x20-part-${i}" style="${position(i)}">${kit.esc(part.key)}</a>`).join('')}
    </nav>
  </div>` : '';
  root.innerHTML = `<main class="x20-read${parts.length ? '' : ' x20-bare'}">
    ${kit.back(toy)}
    <header class="x20-lead">
      <div class="x20-heading">
        <h1 class="ly-title">${label(toy)}</h1>
        <div class="x20-meta">${kit.nameParts(toy)}</div>
      </div>
      ${opening}
    </header>
    ${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}
    ${kit.foot()}
  </main>`;
  if (!parts.length) return;

  const sections = root.querySelectorAll('.ly-part');
  sections.forEach((section, i) => {
    section.id = `x20-part-${i}`;
    section.tabIndex = -1;
  });
  // Keep the supplied cards and give each live icon its link.
  for (const card of root.querySelectorAll('.sm-card')) {
    const link = card.querySelector('a');
    link.dataset.id = card.dataset.id;
    link.replaceChildren(card.querySelector('img'));
    card.removeAttribute('data-id');
  }
  const pano = root.querySelector('.x20-panorama'), cut = pano.querySelector('.x20-cut');
  const index = pano.querySelector('.x20-index');
  const mask = outline();
  let previous;
  // The picture stays fixed as the hand sinks into its strip.
  function withdraw() {
    const { top, height } = pano.getBoundingClientRect();
    const low = Math.max(0, Math.min(1, -top / (height * 0.74)));
    const drop = kit.calm() || index.querySelector(':focus-visible') ? 0 : Math.round(low * 28);
    if (previous === drop) return;
    previous = drop;
    const width = index.offsetWidth, left = index.offsetLeft, h = index.offsetHeight;
    const shift = Math.round(drop * h / 40);
    index.style.transform = `translateY(${shift}px)`;
    index.style.clipPath = `inset(0 0 ${shift}px)`;
    const shape = mask.map(([x, y]) => `${left + width * x / 40}px ${Math.min(h, h * y / 40 + shift)}px`);
    cut.style.clipPath = `polygon(0 ${h}px, ${shape.join(',')}, 100% ${h}px, 100% 100%, 0 100%)`;
  }
  withdraw();
  addEventListener('scroll', withdraw, { passive: true, signal });
  index.addEventListener('focusin', withdraw, { signal });
  index.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link) return;
    e.preventDefault();
    const section = root.querySelector(link.hash);
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: 'start' });
  }, { signal });
}

function credits(root, signal) {
  root.innerHTML = `<main class="x20-read">
    <h1 class="x20-credit-title">Attributions</h1>
    <div class="rd x20-statement">${kit.statement}</div>
    <div class="x20-display">
      <div class="x20-mini">
        <div class="x20-skin"></div>
        <div class="x20-fingers"></div>
        <div class="x20-name" aria-live="polite"></div>
      </div>
      <div class="x20-pages bar">
        <button type="button" class="w" data-by="-1" aria-label="Previous toys">←</button>
        <span></span>
        <button type="button" class="w" data-by="1" aria-label="Next toys">→</button>
      </div>
    </div>
    <div class="x20-biblio">${kit.kinds.map(kit.sourceList).join('')}</div>
    ${kit.foot()}
  </main>`;
  const display = root.querySelector('.x20-display'), hand = display.querySelector('.x20-mini');
  const pages = display.querySelector('.x20-pages'), name = hand.querySelector('.x20-name');
  const paint = projector(hand.querySelector('.x20-skin'), signal);
  const fingers = hand.querySelector('.x20-fingers');
  const order = [2, 1, 3, 0, 4];
  let source, ids, first, center, shown;
  function preview(id) {
    if (!id || id === shown) return;
    shown = id;
    paint(id);
    name.innerHTML = `<span class="ly-title">${label(id)}</span>`;
    kit.fitLine(name.querySelector('.ly-title'), hand.clientWidth * 0.82, hand.clientHeight * 0.135);
  }
  function show(by = 0) {
    const count = Math.ceil(ids.length / 5);
    first = count ? mod(first + by, count) : 0;
    for (const b of pages.querySelectorAll('button')) b.hidden = count < 2;
    hand.hidden = !count;
    const group = ids.slice(first * 5, first * 5 + 5);
    const positions = order.slice(0, group.length).sort((a, b) => a - b);
    center = group[positions.indexOf(2)];
    fingers.innerHTML = group.map((id, i) => icon(id, positions[i])).join('');
    preview(center);
    if (by) kit.play(166, k => {
      fingers.style.translate = `0 ${Math.round((1 - k) * 4) * 4}px`;
    }, signal);
  }
  function light(row, el) {
    if (el === source) return;
    source = el;
    ids = row ? [...row.ids] : kit.near('pop', 4);
    if (!row) ids.splice(2, 0, 'pop');
    first = 0;
    pages.querySelector('span').textContent = row ? (ids.length ? row.what : row.used.join(', ')) : '';
    show();
  }
  light(null, null);
  kit.pointAtSources(root, signal, light);
  display.addEventListener('click', e => {
    const b = e.target.closest('[data-by]');
    if (b) show(Number(b.dataset.by));
  }, { signal });
  for (const type of ['pointerover', 'focusin']) display.addEventListener(type, e => {
    preview(e.target.closest('.x20-tip')?.dataset.id ?? center);
  }, { signal });
  display.addEventListener('pointerleave', () => preview(center), { signal });
  root.addEventListener('keydown', e => {
    if (!source || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape' && display.contains(e.target)) source.focus();
    if (ids.length <= 5 || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const focus = fingers.contains(e.target);
    show(e.key === 'ArrowLeft' ? -1 : 1);
    if (focus) fingers.querySelector('.is-held').focus({ preventScroll: true });
  }, { signal });
  root.addEventListener('click', e => {
    if (!e.detail && source?.classList.contains('is-held') && e.target.closest('.ly-src')) {
      fingers.querySelector('.is-held')?.focus({ preventScroll: true });
    }
  }, { signal });
}

export default {
  key: 'x20', name: 'Show of Hands', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
