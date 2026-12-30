import * as kit from './kit.js';

const { esc, toys } = kit;
const wrap = (i, n) => (i % n + n) % n;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const selection = { toys: 'prism', vistas: 'window' };
let view = 'toys', roll = 'all';

function string(id, at, size = 1) {
  const ink = kit.series[kit.homeOf(id)].color;
  return `<div class="x17-cord" style="--tone:${ink};--drop:${at};--size:${size}">
    <a class="x17-toy" data-id="${id}" href="${kit.page(id)}" aria-label="${esc(toys[id].name)}" draggable="false">
      <img src="${kit.iconOf(id)}" alt="" draggable="false">
    </a>
  </div>`;
}

const arrow = (by) => `<button class="w x17-step" type="button" data-by="${by}"
  aria-label="${by < 0 ? 'Previous' : 'Next'} group">${by < 0 ? '←' : '→'}</button>`;

// Restart each pull at the last visible step.
function move(cord, to, signal, ms = 232) {
  cord.run?.abort();
  const from = Number(cord.style.getPropertyValue('--drop'));
  if (from === to) return;
  cord.run = new AbortController();
  kit.play(ms, (k) => {
    cord.style.setProperty('--drop', k === 1 ? to : from + k * (to - from));
  }, AbortSignal.any([signal, cord.run.signal]));
}

function menu(root, signal) {
  const small = kit.phone();
  const lengths = small ? [.46, .8, .29, .61, .37] : [.66, .36, .79, .49, .25, .56, .38, .74, .31];
  const count = lengths.length;
  root.innerHTML = `<div class="x17-stage">
    <header class="x17-head">${kit.mark()}<nav class="bar x17-sides">
      ${kit.w('data-side="toys"', view === 'toys', 'Toys')}
      ${kit.w('data-side="vistas"', view === 'vistas', 'Vistas')}
    </nav></header>
    <a class="x17-scene" data-no-deal draggable="false">
      <img data-movie alt="" draggable="false">
      <div class="x17-name" aria-live="polite"></div>
    </a>
    <div class="x17-rack"></div>
    <nav class="bar x17-foot">${arrow(-1)}<div class="bar x17-rolls"></div>${arrow(1)}</nav>
  </div>`;
  const stage = root.querySelector('.x17-stage'), rack = root.querySelector('.x17-rack');
  const scene = root.querySelector('.x17-scene'), film = scene.querySelector('img');
  const name = root.querySelector('.x17-name'), rolls = root.querySelector('.x17-rolls');
  let ids, cords, current, start, drag;

  function controls() {
    root.querySelectorAll('[data-side]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.side === view));
    rolls.innerHTML = ['all', ...kit.seriesOf(view)].map((key) => {
      const label = esc(kit.series[key]?.name ?? 'All');
      return kit.w(`data-roll="${key}" title="${label}" aria-label="${label}"`, key === roll,
        key === 'all' ? 'All' : kit.hex(key));
    }).join('');
  }

  function rest(i) {
    return lengths[i + Math.floor((count - cords.length) / 2)];
  }

  function show(i, pull, entering = false) {
    const next = cords[i], link = next.querySelector('a'), id = link.dataset.id;
    if (current !== i || entering) {
      current = i;
      selection[view] = id;
      scene.dataset.id = id;
      scene.href = link.href;
      film.src = kit.stillOf(id);
      name.innerHTML = `<h1 class="ly-title">${esc(toys[id].name)}</h1>`;
      const title = name.querySelector('h1'), W = stage.clientWidth;
      const edge = small ? 20 : 44;
      kit.fitLine(title, W - edge * 2, Math.min(small ? 72 : 126, stage.clientHeight * .12));
      const x = next.getBoundingClientRect().left + next.offsetWidth / 2 - stage.getBoundingClientRect().left;
      name.style.left = `${Math.round(clamp(x - title.offsetWidth / 2, edge, W - edge - title.offsetWidth))}px`;
      cords.forEach((c) => c.querySelector('a').classList.toggle('is-held', c === next));
      root.querySelectorAll('[data-roll]').forEach((b) => b.classList.toggle('x17-home', b.dataset.roll === kit.homeOf(id)));
    }
    cords.forEach((c, j) => {
      c.classList.toggle('x17-down', j === i && pull);
      move(c, j === i && pull ? 1 : rest(j), signal, entering ? 265 + j * 33 : 232);
    });
  }

  function deal(index) {
    start = Math.floor(index / count) * count;
    const batch = ids.slice(start, start + count);
    rack.innerHTML = batch.map((id, i) => string(id, .08, [1, .84, .94, .88][i % 4])).join('');
    cords = [...rack.querySelectorAll('.x17-cord')];
    cords.forEach((c, i) => {
      c.style.left = `${50 + (i - (batch.length - 1) / 2) * 100 / count}%`;
    });
    show(index - start, true, true);
  }

  function filter() {
    ids = kit.rollIds(view, roll);
    root.querySelectorAll('.x17-step').forEach((b) => { b.hidden = ids.length <= count; });
    deal(Math.max(0, ids.indexOf(selection[view])));
  }
  controls();
  filter();

  function group(by) {
    if (ids.length <= count) return;
    const page = wrap(start / count + by, Math.ceil(ids.length / count));
    deal(page * count);
  }

  function step(index) {
    const idx = wrap(index, ids.length);
    if (idx < start || idx >= start + cords.length) deal(idx);
    else show(idx - start, false);
    cords[current].querySelector('a').focus({ preventScroll: true });
  }

  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('.ly-rv') || drag) return;
    switch (e.key) {
      case 'ArrowLeft': step(start + current - 1); break;
      case 'ArrowRight': step(start + current + 1); break;
      case 'ArrowDown': case 'ArrowUp':
        show(current, e.key === 'ArrowDown');
        cords[current].querySelector('a').focus({ preventScroll: true });
        break;
      case 'Enter':
        if (e.target.closest('button, .x17-scene')) return;
        scene.click();
        break;
      default: return;
    }
    e.preventDefault();
  }, { signal });
  rack.addEventListener('focusin', (e) => {
    const i = cords.indexOf(e.target.closest('.x17-cord'));
    if (i >= 0 && current !== i && e.target.matches(':focus-visible')) show(i, false);
  }, { signal });

  let sum = 0, last = -Infinity;
  stage.addEventListener('wheel', (e) => {
    if (e.ctrlKey || drag) return;
    const across = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (across && rolls.contains(e.target)) return;
    e.preventDefault();
    const delta = (across ? e.deltaX : e.deltaY) * (e.deltaMode ? 32 : 1);
    if (e.timeStamp - last < 230) return;
    sum = Math.sign(delta) === Math.sign(sum) ? sum + delta : delta;
    if (Math.abs(sum) < 45) return;
    group(Math.sign(sum));
    sum = 0;
    last = e.timeStamp;
  }, { signal, passive: false });

  let block = false, lastX = -1, lastY = -1;
  stage.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    block = false;
    if (e.target.closest('nav, header')) return;
    const cord = e.target.closest('.x17-cord');
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cord, axis: '', pages: 0 };
  }, { signal });

  stage.addEventListener('pointermove', (e) => {
    if (!drag) {
      if (e.pointerType === 'touch' || e.buttons || (lastX === e.clientX && lastY === e.clientY)) return;
      lastX = e.clientX;
      lastY = e.clientY;
      const i = cords.indexOf(e.target.closest('.x17-cord'));
      if (i !== -1 && i !== current) show(i, false);
      return;
    }
    if (drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      stage.setPointerCapture(e.pointerId);
      block = true;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : drag.cord ? 'pull' : 'y';
      if (drag.axis === 'pull') {
        const i = cords.indexOf(drag.cord);
        if (i !== current) show(i, false);
        drag.cord.run?.abort();
        drag.cord.classList.remove('x17-down');
        drag.from = Number(drag.cord.style.getPropertyValue('--drop'));
        drag.height = rack.clientHeight;
      }
    }
    if (drag.axis === 'pull') {
      const frame = Math.floor(e.timeStamp / 33.4);
      if (frame === drag.frame) return;
      drag.frame = frame;
      const y = clamp(drag.from + dy / drag.height, .16, 1);
      drag.cord.style.setProperty('--drop', Math.round(y * 60) / 60);
    } else {
      const distance = drag.axis === 'x' ? -dx : -dy;
      const pages = Math.trunc(distance / (small ? 92 : 140));
      if (pages !== drag.pages) group(pages - drag.pages);
      drag.pages = pages;
    }
  }, { signal });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.axis === 'pull') show(current, e.type === 'pointerup' && e.clientY > drag.y + 18);
    drag = null;
  }
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, release, { signal });

  stage.addEventListener('click', (e) => {
    if (block && e.detail) { e.preventDefault(); return; }
    const button = e.target.closest('button');
    if (button) {
      const data = button.dataset;
      if (data.by) group(Number(data.by));
      else if (data.side) {
        view = data.side;
        roll = 'all';
        controls();
        filter();
      } else if (data.roll) {
        roll = data.roll;
        rolls.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === button));
        filter();
      }
      return;
    }
    const i = cords.indexOf(e.target.closest('.x17-cord'));
    if (i >= 0 && !e.target.closest('a')) show(i, true);
  }, { signal });
}

function annex(root, id, signal) {
  const parts = kit.annexParts(id);
  const title = `<h1 class="ly-title">${esc(toys[id].name)}</h1>`;
  const names = `<div class="ly-sub">${kit.nameParts(id)}</div>`;
  root.classList.toggle('x17-bare', !parts.length);
  root.innerHTML = `<main class="x17-article">
    <div class="x17-cover">${parts.length ? `<img alt="" src="${kit.wideOf(id)}">` : ''}
      ${kit.back(id)}${title}
    </div>
    <div class="x17-copy">${names}
      ${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}
    </div>
    ${kit.foot()}
  </main>`;
  kit.fitLine(root.querySelector('h1'), root.querySelector('.x17-copy').clientWidth, kit.phone() ? 58 : 92);
  if (!parts.length) return;

  // The live drawing and the icon share one positioned link.
  for (const card of root.querySelectorAll('.ly-also .sm-card')) {
    const link = card.querySelector('a');
    link.dataset.id = card.dataset.id;
    link.replaceChildren(card.querySelector('img'));
    card.removeAttribute('data-id');
  }

  // Each cord ends at its own heading.
  const sections = [...root.querySelectorAll('.ly-part')];
  sections.forEach((section, i) => section.style.setProperty('--order', i));
  const arrive = () => {
    for (const section of sections) {
      if (section.dataset.arrived || section.getBoundingClientRect().top > innerHeight - 80) continue;
      section.dataset.arrived = 'true';
      kit.play(265, (k) => section.style.setProperty('--slack', `${Math.round(38 * (1 - k))}px`), signal);
    }
  };
  arrive();
  if (!kit.calm()) addEventListener('scroll', arrive, { signal, passive: true });
}

function credits(root, signal) {
  const columns = kit.phone() ? 1 : 3;
  root.innerHTML = `<main class="x17-credits">
    <div class="rd x17-statement">${kit.statement}</div>
    <div class="x17-loft">
      ${Array.from({ length: columns }, () => `<div class="x17-set bar">
        ${arrow(-1)}<div class="x17-line"></div>${arrow(1)}
      </div>`).join('')}
    </div>
    <div class="x17-bib">${kit.kinds.map(kit.sourceList).join('')}</div>
    ${kit.foot()}
  </main>`;
  const sets = [...root.querySelectorAll('.x17-set')];
  const loft = root.querySelector('.x17-loft');
  const capacity = clamp(Math.floor((sets[0].clientWidth - 92) / 54), 2, 7);
  const column = (el) => {
    const x = el.getBoundingClientRect().left + el.offsetWidth / 2;
    return sets.findIndex((s, i) => i === sets.length - 1 || s.getBoundingClientRect().right > x);
  };

  // Give each column examples from its own sources.
  const samples = sets.map(() => new Set());
  for (const el of root.querySelectorAll('.ly-src')) {
    const group = samples[column(el)];
    const row = kit.sourceAt(el.dataset.src);
    const id = [...row.ids].find((key) => !group.has(key));
    if (id) group.add(id);
  }

  function hang(set, ids, active) {
    const line = set.querySelector('.x17-line');
    const pages = Math.ceil(ids.length / capacity);
    set.querySelectorAll('button').forEach((b) => { b.hidden = pages <= 1; });
    let page = 0;
    function draw(by) {
      page = wrap(page + by, pages || 1);
      const visible = ids.slice(page * capacity, (page + 1) * capacity);
      line.innerHTML = visible.map((id) => string(id, .02)).join('');
      if (active) line.querySelector('a')?.classList.add('is-held');
      line.querySelectorAll('.x17-cord').forEach((c, i) => {
        const depth = active ? .91 - (i % 2) * .13 : [.31, .68, .44, .24, .57, .37, .74][i];
        move(c, depth, signal, 200 + 33 * i);
      });
    }
    set.advance = draw;
    draw(0);
  }

  const reset = (i) => hang(sets[i], [...samples[i]].slice(0, capacity), false);
  sets.forEach((_, i) => reset(i));
  let previous = null, index = -1;
  kit.pointAtSources(root, signal, (row, el) => {
    if (previous === el) return;
    const next = el ? column(el) : -1;
    if (index !== -1 && index !== next) reset(index);
    previous = el;
    index = next;
    sets.forEach((s, i) => s.classList.toggle('x17-away', !!el && next !== i));
    if (row) hang(sets[index], [...row.ids], true);
  });
  loft.addEventListener('click', (e) => {
    const b = e.target.closest('[data-by]');
    if (b) b.closest('.x17-set').advance(Number(b.dataset.by));
  }, { signal });
  root.addEventListener('keydown', (e) => {
    const held = root.querySelector('.ly-src.is-held');
    if (!held) return;
    if (e.key === 'ArrowUp' && e.target === held) {
      const link = sets[column(held)].querySelector('a');
      if (link) { e.preventDefault(); link.focus({ preventScroll: true }); }
    } else if (e.key === 'Escape' && loft.contains(e.target)) held.focus();
  }, { signal });
}

export default {
  key: 'x17', name: 'Pull Strings', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
