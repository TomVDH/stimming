import * as kit from './kit.js';

const state = { side: 'toys', roll: 'all', toys: 'kaleido', vistas: 'window' };
const wrap = (n, size) => (n % size + size) % size;
const rad = Math.PI / 180;
const halves = [-1, 1];

function link(id) {
  return `<a class="x03-object" href="${kit.page(id)}" aria-label="${kit.esc(kit.toys[id].name)}"
    draggable="false"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`;
}

function arrow(by) {
  const label = by < 0 ? 'Previous' : 'Next';
  return `<button type="button" class="w x03-arrow" data-by="${by}" aria-label="${label}">${by < 0 ? '←' : '→'}</button>`;
}

// A tooth and its scale share one pitch.
function rim(count) {
  const pitch = 360 / count;
  const point = (angle, r) => [Math.cos(angle * rad), Math.sin(angle * rad)]
    .map(n => (r * n).toFixed(2)).join(' ');
  let edge = '', marks = '';
  for (let i = 0; i < count; ++i) {
    const a = pitch * i;
    for (const [f, r] of [[-0.5, 90], [-0.27, 90], [-0.17, 100], [0.17, 100], [0.27, 90]]) {
      edge += `${edge ? 'L' : 'M'}${point(a + pitch * f, r)}`;
    }
    marks += `<g transform="rotate(${a})">
      <path fill="currentColor" d="M81 -1.1H87V1.1H81Z"/>
      <path stroke="currentColor" stroke-width=".48" d="M83 0H86" transform="rotate(${pitch / 4})"/>
      <path stroke="currentColor" stroke-width=".48" d="M82 0H86" transform="rotate(${pitch / 2})"/>
      <path stroke="currentColor" stroke-width=".48" d="M83 0H86" transform="rotate(${pitch * .75})"/>
    </g>`;
  }
  return `<svg class="x03-rim" viewBox="-100 -100 200 200" aria-hidden="true">
    <path fill-rule="evenodd" d="${edge}Z M86 0 A86 86 0 1 1 -86 0 A86 86 0 1 1 86 0Z"/>
    ${marks}</svg>`;
}

function gears(host, count) {
  const svg = rim(count);
  host.insertAdjacentHTML('afterbegin', svg + svg);
  const pair = host.querySelectorAll('.x03-rim');
  return phase => pair.forEach((el, i) => {
    el.style.transform = `rotate(${(i * .5 - halves[i] * phase) * 360 / count}deg)`;
  });
}

function menu(root, signal) {
  root.innerHTML = `<main class="x03-stage">
    <header class="x03-top">${kit.mark()}<div class="bar x03-switch">
      ${kit.w('data-side="toys"', false, 'Toys')}<span class="sl">/</span>${kit.w('data-side="vistas"', false, 'Vistas')}
    </div></header>
    <div class="x03-hubs"></div>
    <a class="x03-photo" draggable="false"><img alt="" draggable="false"><h1 class="ly-title" aria-live="polite"></h1></a>
    <div class="x03-links"></div>
  </main>`;
  const stage = root.firstChild;
  const low = kit.phone(), W = stage.clientWidth, H = stage.clientHeight;
  const square = Math.floor(low ? Math.min(W - 32, H - 407) : Math.min(H * .76, W * .45));
  const cx = low ? W / 2 - Math.min(148, W * .36) * .94 : (W - square) / 2 - Math.min(104, W * .06);
  const radius = low ? (W / 2 - cx) / .94 : Math.min(H * .435, (cx - 8) / .8);
  const cy = low ? H - radius - 9 : H * .536;
  const size = Math.max(46, Math.round(radius * (low ? .334 : .22)));
  const reach = low ? 5 : 9, pitch = 180 / (reach - 1);
  const spin = gears(stage, (reach - 1) * 2);
  const hubs = stage.querySelector('.x03-hubs'), links = stage.querySelector('.x03-links');
  const photo = stage.querySelector('.x03-photo'), heading = photo.lastElementChild;
  const titleY = low ? 64 + square + 18 : H * .858;
  const room = low ? W - 112 : W - 2 * cx - size - 28;
  for (const [key, value] of Object.entries({ cx, cy, radius, square, size, titleY })) {
    stage.style.setProperty(`--${key}`, `${value}px`);
  }

  let ids, at, shown, finish, drag, moved = false;
  function show(id) {
    if (shown === id) return;
    shown = id;
    photo.href = kit.page(id);
    photo.firstElementChild.src = kit.stillOf(id);
    heading.textContent = kit.toys[id].name;
    kit.fitLine(heading, room, low ? 54 : Math.min(144, H * .139));
    const key = kit.homeOf(id);
    stage.style.setProperty('--x03-ink', kit.series[key].color);
    hubs.querySelectorAll('[data-roll]').forEach(b => b.classList.toggle('x03-home', b.dataset.roll === key));
  }

  // The nearest toys enter at opposite ends of the picture.
  function place(position) {
    spin((low ? -1 : 1) * position);
    const n = ids.length;
    for (let i = 0; i < n; ++i) {
      const el = links.children[i];
      const d = n / 2 - wrap(position - i + n / 2, n);
      const side = Math.sign(d), distance = Math.abs(d);
      // Only one icon passes over the still at the midpoint.
      el.hidden = distance < .5 || distance >= reach + 1;
      if (el.hidden) continue;
      const a = (Math.max(1, distance) - 1) * pitch * rad;
      const orbit = radius * (low ? .7 : .68);
      const x = side * (W / 2 - cx + (low ? -1 : 1) * orbit * Math.sin(a));
      const y = cy - side * orbit * Math.cos(a);
      const k = Math.min(1, 2 * distance - 1);
      el.style.left = `${W / 2 + x * k}px`;
      el.style.top = `${(low ? 64 + square / 2 : H * .49) * (1 - k) + y * k}px`;
      el.style.opacity = Math.min(1, reach + 1 - distance);
    }
  }

  function deal() {
    finish?.();
    ids = kit.rollIds(state.side, state.roll);
    at = Math.max(0, ids.indexOf(state[state.side]));
    state[state.side] = ids[at];
    stage.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === state.side));
    const keys = ['all', ...kit.seriesOf(state.side)];
    const mid = Math.ceil(keys.length / 2);
    hubs.innerHTML = halves.map((side, i) => `<div class="bar x03-hub">
      ${ids.length > 1 ? arrow(side) : ''}
      <div class="x03-hexes">${keys.slice(i * mid, (i + 1) * mid).map(key => {
        const label = kit.esc(kit.series[key]?.name ?? 'All');
        return kit.w(`data-roll="${key}" aria-label="${label}" title="${label}"`, key === state.roll,
          key === 'all' ? 'All' : kit.hex(key));
      }).join('')}</div>
    </div>`).join('');
    links.innerHTML = ids.map(link).join('');
    shown = null;
    place(at);
    show(ids[at]);
  }
  deal();

  function turn(by) {
    if (ids.length <= 1) return;
    finish?.();
    const from = at;
    at = wrap(at + by, ids.length);
    state[state.side] = ids[at];
    stage.classList.add('x03-turn');
    const run = new AbortController();
    finish = () => {
      run.abort();
      finish = null;
      stage.classList.remove('x03-turn');
      place(at);
      show(ids[at]);
    };
    kit.play(200, k => {
      if (k === 1) return finish();
      place(from + k * by);
      show(ids[k < .5 ? from : at]);
    }, AbortSignal.any([signal, run.signal]));
  }

  stage.addEventListener('click', e => {
    if (moved && e.detail) { e.preventDefault(); return; }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.by) return turn(+b.dataset.by);
    if (b.dataset.side) {
      state.side = b.dataset.side;
      state.roll = 'all';
    } else {
      state.roll = state.roll === b.dataset.roll ? 'all' : b.dataset.roll;
    }
    deal();
    if (!e.detail && b.dataset.roll) hubs.querySelector(`[data-roll="${b.dataset.roll}"]`).focus();
  }, { signal });

  function preview(el) {
    if (finish || drag) return;
    const i = Array.prototype.indexOf.call(links.children, el);
    show(ids[i < 0 ? at : i]);
  }
  links.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') preview(e.target.closest('a'));
  }, { signal });
  links.addEventListener('pointerleave', () => preview(null), { signal });
  stage.addEventListener('focusin', e => preview(e.target.closest('.x03-object')), { signal });

  window.addEventListener('keydown', e => {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (by) {
      e.preventDefault();
      photo.focus({ preventScroll: true });
      turn(by);
    } else if (e.key === 'Enter' && (e.target === document.body || e.target === photo)) {
      finish?.();
      if (e.target === document.body) photo.click();
    }
  }, { signal });

  let sum = 0, last = -Infinity;
  stage.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (e.timeStamp - last < 105) return;
    sum = (Math.sign(sum) === Math.sign(delta) ? sum : 0) + delta * (e.deltaMode ? 40 : 1);
    if (Math.abs(sum) < 32) return;
    last = e.timeStamp;
    turn(Math.sign(sum));
    sum = 0;
  }, { passive: false, signal });

  stage.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    moved = false;
    if (e.target.closest('button')) return;
    const target = e.target.closest('a') || stage;
    target.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, { signal });
  stage.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id) return;
    const dx = drag.x - e.clientX, dy = drag.y - e.clientY;
    if (!moved && Math.hypot(dx, dy) > 8) {
      moved = true;
      stage.setPointerCapture(e.pointerId);
    }
    const delta = Math.abs(dy) > Math.abs(dx) ? dy : dx;
    if (Math.abs(delta) < (low ? 40 : 58)) return;
    drag.x = e.clientX;
    drag.y = e.clientY;
    turn(Math.sign(delta));
  }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stage.addEventListener(type, e => {
      if (type === 'lostpointercapture' && stage.hasPointerCapture(e.pointerId)) return;
      if (drag?.id === e.pointerId) drag = null;
    }, { signal });
  }
}

// The inner arcs stay in the margins as the article scrolls.
function reading(root, signal, headings) {
  const dock = document.createElement('nav');
  dock.className = 'x03-dock';
  dock.setAttribute('aria-label', 'Sections');
  root.append(dock);
  const spin = gears(dock, 16);
  spin(0);
  dock.insertAdjacentHTML('beforeend', '<div class="bar x03-index"></div><div class="bar x03-index"></div>');
  const [left, right] = dock.querySelectorAll('.x03-index');
  const low = kit.phone(), credits = root.dataset.page === 'credits';
  const buttons = headings.map((label, i) => {
    const button = document.createElement('button');
    button.className = 'w';
    button.type = 'button';
    button.textContent = label;
    button.dataset.jump = i;
    return button;
  });
  let current = -1, animation;
  function arrange(rail, list) {
    rail.replaceChildren(...list);
    list.forEach((b, i) => {
      const angle = (i - (list.length - 1) / 2) * Math.min(20, 90 / Math.max(1, list.length - 1)) * rad;
      b.style.setProperty('--inset', 1 - .8 * Math.cos(angle));
      b.style.setProperty('--rise', .73 * Math.sin(angle));
    });
    rail.scrollTop = rail === left && !credits ? rail.scrollHeight : 0;
  }
  const targets = [...root.querySelectorAll(credits ? '.ly-kind' : '.ly-part')];
  function select(index) {
    if (current === index) return;
    const before = current;
    current = index;
    const focus = document.activeElement;
    buttons.forEach((b, i) => b.setAttribute('aria-current', i === index ? 'location' : 'false'));
    if (credits) {
      if (before === -1) arrange(left, buttons);
      if (low) left.scrollTop = buttons[index].offsetTop - 46;
    } else {
      arrange(left, buttons.slice(0, index));
      arrange(right, buttons.slice(index));
      if (buttons.includes(focus)) focus.focus({ preventScroll: true });
    }
    if (before < 0) return;
    animation?.abort();
    animation = new AbortController();
    kit.play(200, k => spin((index - before) * k), AbortSignal.any([signal, animation.signal]));
  }
  dock.addEventListener('click', e => {
    const b = e.target.closest('[data-jump]');
    if (!b) return;
    const target = targets[+b.dataset.jump];
    const top = scrollY + target.getBoundingClientRect().top - 28;
    window.scrollTo({ top, behavior: 'instant' });
    select(+b.dataset.jump);
  }, { signal });

  function follow() {
    const line = Math.min(dock.clientHeight, innerHeight * .25);
    let i = targets.findLastIndex(t => t.getBoundingClientRect().top <= line);
    if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      if (current >= 0 && targets[current].getBoundingClientRect().top >= 0) return;
      i = targets.length - 1;
    }
    select(Math.max(0, i));
  }
  follow();
  window.addEventListener('scroll', follow, { signal, passive: true });
  return right;
}

function annex(root, toy, signal) {
  const parts = kit.annexParts(toy);
  root.innerHTML = `<main class="x03-read">${kit.back(toy)}
    <h1 class="ly-title">${kit.esc(kit.toys[toy].name)}</h1>
    <div class="ly-sub">${kit.nameParts(toy)}</div>
    ${parts.length ? `<img class="x03-wide" alt="" src="${kit.wideOf(toy)}">${parts.map(kit.partHtml).join('')}`
    : `<p class="ly-one">${kit.NO_WORDS}</p>`}
    ${kit.foot()}</main>`;
  if (!parts.length) return;
  root.classList.add('x03-article');
  for (const card of root.querySelectorAll('.sm-card')) {
    const anchor = card.querySelector('a');
    anchor.append(card.querySelector('.sm-card-name'));
  }
  reading(root, signal, parts.map(p => p.key));
}

function credits(root, signal) {
  root.innerHTML = `<div class="x03-brand">${kit.mark()}</div>
    <main class="x03-read"><h1>Attributions</h1>
      <div class="rd x03-statement">${kit.statement}</div>
      ${kit.kinds.map(kit.sourceList).join('')}${kit.foot()}
    </main>`;
  const rail = reading(root, signal, kit.kinds.map(k => k.head));
  rail.classList.add('x03-matches');
  rail.innerHTML = `<div class="x03-result"></div><div class="x03-nav">${arrow(-1)}${arrow(1)}</div>`;
  const [result, nav] = rail.children;
  const low = kit.phone(), limit = low ? 1 : 5;
  let active, ids, start;

  function paint() {
    const batch = ids.slice(start, start + limit);
    nav.hidden = ids.length <= limit;
    result.innerHTML = batch.map(link).join('');
    [...result.children].forEach((a, i) => {
      const angle = (i - (batch.length - 1) / 2) * 20 * rad;
      a.style.setProperty('--inset', 1 - .677 * Math.cos(angle));
      a.style.setProperty('--rise', .677 * Math.sin(angle));
      a.title = kit.toys[batch[i]].name;
    });
    const label = document.createElement('span');
    label.className = 'x03-label';
    label.textContent = batch.length ? (low ? kit.toys[batch[0]].name : active?.what ?? '') : active?.used.join(', ');
    result.append(label);
  }
  function light(row) {
    if (row === active) return;
    active = row;
    ids = row ? [...row.ids] : kit.shelf;
    start = 0;
    paint();
  }
  light(null);
  kit.pointAtSources(root, signal, light);
  nav.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    start = wrap(start / limit + Number(b.dataset.by), Math.ceil(ids.length / limit)) * limit;
    paint();
  }, { signal });
}

export default {
  key: 'x03', name: 'Twin Dials', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
