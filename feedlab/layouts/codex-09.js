import * as kit from './kit.js';

const { esc, toys, series } = kit;
const state = { side: 'toys', toys: 'marble', vistas: 'gasgiant' };
const routes = { x: ['left', 'right'], y: ['up', 'down'] };
const keys = { ArrowLeft: ['x', -1], ArrowRight: ['x', 1], ArrowUp: ['y', -1], ArrowDown: ['y', 1] };

function menu(root, signal) {
  const sides = ['toys', 'vistas'].map(side =>
    kit.w(`data-side="${side}"`, side === state.side, side === 'toys' ? 'Toys' : 'Vistas'));
  const slots = ['centre', ...routes.x, ...routes.y];
  root.innerHTML = `<div class="x09-stage">
    <header>${kit.mark()}<nav class="bar x09-sides">${sides.join('<span class="sl">/</span>')}</nav></header>
    <main class="x09-cross">
      ${slots.map(slot => `<a class="x09-photo" data-slot="${slot}" draggable="false"><img alt="" draggable="false"></a>`).join('')}
      <h1 class="ly-title" aria-live="polite" aria-atomic="true"></h1>
    </main>
    <nav class="x09-series" aria-label="Series"></nav>
  </div>`;
  const stage = root.firstElementChild;
  const cross = stage.querySelector('main');
  let title = cross.querySelector('h1');
  const hexes = stage.querySelector('.x09-series');
  const links = Object.fromEntries([...cross.querySelectorAll('a')].map(a => [a.dataset.slot, a]));
  links.centre.setAttribute('aria-current', 'true');
  links.centre.toggleAttribute('data-movie', true);
  let rolls, finish;

  function switchSide(side) {
    state.side = side;
    stage.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === side));
    const buttons = kit.seriesOf(side).map(key => {
      const name = esc(series[key].name);
      return kit.w(`data-series="${key}" aria-label="${name}"`, false, kit.hex(key));
    });
    const half = Math.ceil(buttons.length / 2);
    hexes.innerHTML = [buttons.slice(0, half), buttons.slice(half)].map(group =>
      `<div class="bar">${group.join('')}</div>`).join('');
    const ids = kit.rollIds(side);
    show(ids.includes(state[side]) ? state[side] : ids[0]);
  }

  function next(axis, by) {
    const ids = rolls[axis];
    if (ids.length < 2) return null;
    return ids[(ids.indexOf(state[state.side]) + by + ids.length) % ids.length];
  }

  function picture(a, id) {
    a.hidden = !id;
    if (!id || a.dataset.id === id) return;
    a.dataset.id = id;
    a.href = kit.page(id);
    a.setAttribute('aria-label', toys[id].name);
    a.querySelector('img').src = kit.stillOf(id);
    if (a !== links.centre) {
      a.querySelector('.ly-title')?.remove();
      a.insertAdjacentHTML('beforeend', `<span class="ly-title" aria-hidden="true">${esc(toys[id].name)}</span>`);
    }
  }

  function show(id, axis, by) {
    finish?.();
    const pair = kit.calm() ? null : routes[axis];
    const leaving = pair && links[pair[by > 0 ? 0 : 1]];
    const outgoing = leaving?.cloneNode();
    if (outgoing) {
      outgoing.classList.remove('ly-deal');
      outgoing.toggleAttribute('data-no-deal', true);
      outgoing.innerHTML = `<img srcset="${kit.stillOf(leaving.dataset.id)}" alt="">`;
    }
    state[state.side] = id;
    const home = kit.homeOf(id);
    rolls = { x: kit.rollIds(state.side), y: kit.rollIds(state.side, home) };
    picture(links.centre, id);
    const arms = dir => routes[dir].forEach((slot, i) => picture(links[slot], next(dir, i ? 1 : -1)));
    const settle = () => {
      if (!pair || axis !== 'x') arms('x');
      if (!pair || axis !== 'y') arms('y');
      const nextTitle = title.cloneNode();
      title.replaceWith(nextTitle);
      title = nextTitle;
      title.textContent = toys[id].name;
      const size = links.centre.offsetWidth;
      kit.fitLine(title, size * 0.96, size * 0.225);
      hexes.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.series === home));
    };
    if (!pair) return settle();
    arms(axis);

    // The centre link always opens the destination, even during travel.
    outgoing.tabIndex = -1;
    outgoing.setAttribute('aria-hidden', 'true');
    cross.append(outgoing);
    cross.dataset.moving = axis;
    const horizontal = axis === 'x';
    const length = horizontal ? 'width' : 'height';
    const start = horizontal ? 'left' : 'top';
    const span = cross.getBoundingClientRect()[length];
    const square = links.centre.getBoundingClientRect()[length];
    const arm = (span - square) / 2;
    const line = [links[pair[0]], links.centre, links[pair[1]]];
    if (by < 0) line.reverse();
    line.unshift(outgoing);
    const end = () => {
      outgoing.remove();
      for (const link of line) {
        link.style.removeProperty(length);
        link.style.removeProperty(start);
      }
      delete cross.dataset.moving;
      finish = null;
      settle();
    };
    finish = end;
    function slide(t) {
      if (finish !== end) return;
      if (t === 1) return end();
      // The four cuts stay flush as the end pictures change width.
      const cuts = [0, arm * (1 - t), arm + square * (1 - t), span - arm * t, span];
      line.forEach((link, i) => {
        link.style[start] = `${by > 0 ? cuts[i] : span - cuts[i + 1]}px`;
        link.style[length] = `${cuts[i + 1] - cuts[i]}px`;
      });
    }
    slide(0);
    kit.play(200, slide, signal);
  }

  function move(axis, by) {
    const id = next(axis, by);
    if (id) show(id, axis, by);
  }
  switchSide(state.side);
  stage.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    const { side, series } = button.dataset;
    if (side && side !== state.side) switchSide(side);
    if (series === kit.homeOf(state[state.side])) move('y', 1);
    else if (series) show(kit.rollIds(state.side, series)[0]);
  }, { signal });
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return;
    if (e.key === 'Enter' && e.target === document.body) links.centre.click();
    if (!Object.hasOwn(keys, e.key)) return;
    e.preventDefault();
    move(...keys[e.key]);
    links.centre.focus({ preventScroll: true });
  }, { signal });
  gestures(stage, move, signal);
}

function gestures(stage, move, signal) {
  let last = -Infinity, total = 0, lastAxis;
  stage.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const axis = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) ? 'x' : 'y';
    const delta = axis === 'x' ? e.deltaX || e.deltaY : e.deltaY;
    if (axis !== lastAxis || Math.sign(total) !== Math.sign(delta)) total = 0;
    lastAxis = axis;
    if (e.timeStamp - last < 175) return;
    total += delta * (e.deltaMode ? 40 : 1);
    if (Math.abs(total) < 36) return;
    last = e.timeStamp;
    move(axis, Math.sign(total));
    total = 0;
  }, { passive: false, signal });

  let drag, suppress = false;
  stage.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    suppress = false;
    if (e.target.closest('button')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, { signal });
  function track(e) {
    if (drag?.id !== e.pointerId) return;
    const dx = drag.x - e.clientX, dy = drag.y - e.clientY;
    if (!drag.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 9) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      suppress = true;
      if (e.buttons) stage.setPointerCapture(e.pointerId);
    }
    const delta = drag.axis === 'x' ? dx : dy;
    if (Math.abs(delta) < (drag.moved ? 100 : 36)) return;
    move(drag.axis, Math.sign(delta));
    drag.moved = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
  }
  stage.addEventListener('pointermove', track, { signal });
  window.addEventListener('pointerup', e => {
    track(e);
    if (drag?.id === e.pointerId) drag = null;
  }, { signal });
  window.addEventListener('pointercancel', () => { drag = null; }, { signal });
  stage.addEventListener('click', e => {
    if (suppress && e.detail) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, { signal, capture: true });
}

function related(id) {
  return `<a data-id="${id}" href="${kit.page(id)}"><img src="${kit.stillOf(id)}" alt="" loading="lazy">
    <span>${esc(toys[id].name)}</span></a>`;
}

function annex(root, toy) {
  const parts = kit.annexParts(toy);
  const article = parts.length ? `
    <div class="x09-wide is-held" data-id="${toy}" data-movie><img src="${kit.stillOf(toy)}" alt=""></div>
    ${parts.map(part => {
      if (part.key !== 'Also try') return kit.partHtml(part);
      const pictures = kit.near(toy).map(related).join('');
      return kit.partHtml({ ...part, html: `<div class="x09-also">${pictures}</div>` });
    }).join('')}` : `<p class="ly-one">${esc(kit.NO_WORDS)}</p>`;
  root.innerHTML = `<main class="x09-read">
    ${kit.back(toy)}
    <div class="x09-name">
      <h1 class="ly-title">${esc(toys[toy].name)}</h1>
      <div class="ly-sub">${kit.nameParts(toy)}</div>
    </div>
    ${article}
    ${kit.foot()}
  </main>`;
  const name = root.querySelector('.x09-name');
  kit.fitLine(name.firstElementChild, name.clientWidth, Math.min(94, innerWidth * 0.14));
}

function credits(root, signal) {
  root.innerHTML = `<main class="x09-read">
    ${kit.mark()}
    <div class="rd x09-statement">${kit.statement}</div>
    ${kit.kinds.map((kind, i) => `<section class="ly-kind">
      <h2>${esc(kind.head)}</h2>
      <div class="x09-rows">${kind.rows.map((row, j) => kit.sourceRow(row, `${i}.${j}`)).join('')}</div>
      <div class="x09-strip"></div>
    </section>`).join('')}
    ${kit.foot()}
  </main>`;

  // Each category keeps its height when a source narrows the crossing.
  const strips = [...root.querySelectorAll('.x09-strip')].map((strip, i) => {
    const kind = kit.kinds[i];
    const rows = strip.previousElementSibling.querySelectorAll('.ly-src');
    rows.forEach(source => source.setAttribute('aria-pressed', 'false'));
    const all = new Set(kind.rows.flatMap(row => [...row.ids]));
    const pictures = [...all].map(id => {
      const link = document.createElement('a');
      link.href = kit.page(id);
      link.dataset.id = id;
      link.title = toys[id].name;
      link.innerHTML = `<img loading="lazy" src="${kit.stillOf(id)}" alt="${esc(toys[id].name)}">
        <span class="ly-title" aria-hidden="true">${esc(toys[id].name)}</span>`;
      strip.append(link);
      return link;
    });
    const used = document.createElement('span');
    strip.append(used);
    function light(row, el, justHeld) {
      strip.toggleAttribute('data-lit', !!row);
      strip.removeAttribute('data-pin');
      if (el) {
        // Keep the crossing below the pointer in a long category.
        const room = innerHeight - parseFloat(getComputedStyle(root).paddingBottom) - strip.offsetHeight;
        const bottom = el.getBoundingClientRect().bottom;
        if (bottom < room || justHeld) {
          strip.setAttribute('data-pin', '');
          if (bottom >= room) el.scrollIntoView({ block: 'center' });
        }
      }
      const ids = row ? row.ids : all;
      for (const link of pictures) {
        link.hidden = !ids.has(link.dataset.id);
        link.tabIndex = -1;
      }
      const focused = strip.contains(document.activeElement) && !document.activeElement.hidden;
      const first = focused ? document.activeElement : pictures.find(link => !link.hidden);
      if (first) first.tabIndex = 0;
      used.hidden = !!first;
      used.textContent = first ? '' : (row ? row.used : kind.rows.flatMap(r => r.used)).join(', ');
      if (!focused) strip.scrollLeft = 0;
    }
    light(null);
    return light;
  });

  let active = null, held = null;
  kit.pointAtSources(root, signal, (row, el) => {
    const selection = root.querySelector('.ly-src.is-held');
    const changed = selection !== held;
    if (changed) {
      held?.setAttribute('aria-pressed', 'false');
      held = selection;
      held?.setAttribute('aria-pressed', 'true');
    } else if (active === el) {
      return;
    }
    const previous = active?.dataset.src.split('.')[0];
    const current = el?.dataset.src.split('.')[0];
    if (active && previous !== current) strips[previous](null);
    active = el;
    if (el) strips[current](row, el, changed && held === el);
  });
  // A long crossing uses one Tab stop.
  root.addEventListener('keydown', e => {
    const strip = e.target.closest('.x09-strip');
    if (!strip || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const links = [...strip.querySelectorAll('a:not([hidden])')];
    const i = links.indexOf(e.target);
    const j = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: links.length - 1 }[e.key];
    if (!links[j]) return;
    e.target.tabIndex = -1;
    links[j].tabIndex = 0;
    links[j].focus();
  }, { signal });
}

export default {
  key: 'x09', name: 'Crossing Paths', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy);
    else credits(root, signal);
    if (page === 'menu') return;
    for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout']) {
      root.addEventListener(type, e => {
        const link = e.target.closest('a[data-id]');
        if (!link || link.contains(e.relatedTarget)) return;
        const active = type === 'pointerover' || type === 'focusin' || link.matches(':hover, :focus-visible');
        link.classList.toggle('is-held', active);
        link.toggleAttribute('data-movie', active);
      }, { signal });
    }
  },
};
