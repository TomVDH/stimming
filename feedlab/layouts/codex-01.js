import * as kit from './kit.js';

const { esc, toys, series } = kit;
const state = { side: 'toys', roll: 'all', at: {} };

const arrows = `<div class="bar x01-arrows">
  <button type="button" class="w" data-by="-1" aria-label="Previous toy">↙</button>
  <button type="button" class="w" data-by="1" aria-label="Next toy">↗</button>
</div>`;

function photo(id) {
  const a = document.createElement('a');
  a.className = 'x01-photo';
  a.href = kit.page(id);
  a.draggable = false;
  a.setAttribute('aria-label', toys[id].name);
  a.innerHTML = `<img src="${kit.stillOf(id)}" draggable="false" alt=""><span>${esc(toys[id].name)}</span>`;
  return a;
}

// Both pages keep the same links as the pictures move.
function staircase(box, signal, select) {
  const pile = box.querySelector('.x01-pile');
  const buttons = box.querySelector('.x01-arrows');
  let ids, first, links, finish;
  const idAt = (p) => ids[(first + p + ids.length) % ids.length];
  const place = (a, p) => { a.style.setProperty('--p', p); a.toggleAttribute('data-movie', p === 0); };

  function load(list, start = 0) {
    finish?.();
    ids = list;
    first = start;
    links = ids.slice(0, 5).map((_, i) => photo(idAt(i)));
    links.forEach(place);
    pile.replaceChildren(...links);
    pile.style.setProperty('--steps', Math.max(1, links.length - 1));
    buttons.hidden = ids.length <= (select ? 1 : 5);
    if (select) select(idAt(0));
    else kit.play(7 * 33.4, (k) => {
      if (list === ids) pile.style.setProperty('--lift', k);
    }, signal);
  }

  function step(by, keyboard = false) {
    if (buttons.hidden) return;
    finish?.();
    const focus = keyboard || pile.contains(document.activeElement);
    const forward = by > 0;
    first = (first + by + ids.length) % ids.length;
    const entering = photo(idAt(forward ? links.length - 1 : 0));
    const leaving = forward ? links.shift() : links.pop();
    if (forward) {
      links.push(entering);
      pile.append(entering);
    } else {
      links.unshift(entering);
      pile.prepend(entering);
    }
    leaving.tabIndex = -1;
    pile.classList.add('x01-moving');
    const frame = (k) => {
      links.forEach((a, i) => place(a, Math.min(links.length - 1, i + by * (1 - k))));
      place(leaving, forward ? -k : links.length - 1);
    };
    const done = () => {
      frame(1);
      leaving.remove();
      pile.classList.remove('x01-moving');
      finish = null;
    };
    finish = done;
    frame(0);
    select?.(idAt(0));
    if (focus) links[0].focus({ preventScroll: true });
    kit.play(7 * 33.4, (k) => {
      if (finish !== done) return;
      if (k === 1) done();
      else frame(k);
    }, signal);
  }

  buttons.addEventListener('click', (e) => {
    const b = e.target.closest('[data-by]');
    if (b) step(Number(b.dataset.by));
  }, { signal });
  return { load, step };
}

function menu(root, signal) {
  root.innerHTML = `<div class="x01-menu">
    <header>${kit.mark()}<nav class="bar x01-sides">
      ${kit.w('data-side="toys"', state.side === 'toys', 'Toys')}
      ${kit.w('data-side="vistas"', state.side === 'vistas', 'Vistas')}
    </nav></header>
    <nav class="bar ly-strip x01-series" aria-label="Series"></nav>
    <div class="x01-pile"></div>
    <div class="x01-caption" aria-live="polite" aria-atomic="true">
      <a class="ly-title" tabindex="-1" draggable="false"></a>
    </div>
    ${arrows}
  </div>`;
  const box = root.firstElementChild;
  const strip = box.querySelector('.x01-series');
  const title = box.querySelector('.ly-title');
  const stack = staircase(box, signal, (id) => {
    state.at[state.side] = id;
    title.href = kit.page(id);
    title.textContent = toys[id].name;
    kit.fitLine(title, title.parentElement.clientWidth - 2, kit.phone() ? 64 : 120);
  });

  function deal(sideChanged) {
    const { side, roll, at } = state;
    if (sideChanged) {
      box.querySelectorAll('[data-side]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.side === side));
      strip.innerHTML = ['all', ...kit.seriesOf(side)].map((key) => {
        const name = esc(series[key]?.name ?? 'All');
        return kit.w(`data-roll="${key}" aria-label="${name}" title="${name}"`, key === roll, key === 'all' ? name : kit.hex(key));
      }).join('');
      strip.scrollLeft = 0;
    }
    for (const b of strip.children) b.setAttribute('aria-pressed', b.dataset.roll === roll);
    const ids = kit.rollIds(side, roll);
    stack.load(ids, Math.max(0, ids.indexOf(at[side])));
  }
  deal(true);
  strip.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-side], [data-roll]');
    if (!b) return;
    if (b.dataset.side) {
      state.side = b.dataset.side;
      state.roll = 'all';
      deal(true);
    } else {
      state.roll = state.roll === b.dataset.roll ? 'all' : b.dataset.roll;
      deal(false);
    }
  }, { signal });

  let sum = 0, last = -Infinity, turned = -Infinity;
  box.addEventListener('wheel', (e) => {
    if (e.ctrlKey || (strip.contains(e.target) && Math.abs(e.deltaX) > Math.abs(e.deltaY))) return;
    e.preventDefault();
    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (e.timeStamp - last > 150 || delta * sum < 0) sum = 0;
    last = e.timeStamp;
    if (last - turned < 155) return;
    sum += delta * (e.deltaMode ? 40 : 1);
    if (Math.abs(sum) < 38) return;
    stack.step(Math.sign(sum));
    turned = last;
    sum = 0;
  }, { signal, passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.target !== document.body && !box.contains(e.target)) return;
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (by) {
      e.preventDefault();
      stack.step(by, true);
    } else if (e.key === 'Enter' && e.target === document.body) {
      title.click();
    }
  }, { signal });

  // Capture on the link so a tap keeps its native destination.
  let grab, dragged = false;
  box.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    dragged = false;
    if (e.target.closest('.bar, header')) return;
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.target.setPointerCapture(e.pointerId);
  }, { signal });
  box.addEventListener('pointermove', (e) => {
    if (e.pointerId !== grab?.id) return;
    if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 8) dragged = true;
  }, { signal });
  box.addEventListener('pointerup', (e) => {
    if (e.pointerId !== grab?.id) return;
    const dx = grab.x - e.clientX, dy = e.clientY - grab.y;
    const travel = kit.phone() ? -dy : dx + dy * 0.65;
    grab = null;
    if (Math.abs(travel) < 32) return;
    dragged = true;
    stack.step(Math.sign(travel));
  }, { signal });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    box.addEventListener(type, (e) => {
      if (e.pointerId === grab?.id) grab = null;
    }, { signal });
  }
  box.addEventListener('click', (e) => {
    if (dragged && e.detail && e.target.closest('a')) e.preventDefault();
  }, { signal });
}

function annex(root, toy) {
  const parts = kit.annexParts(toy);
  root.innerHTML = `<article class="x01-article${parts.length ? '' : ' x01-bare'}">
    ${kit.back(toy)}
    <div class="x01-opening">
      <div class="x01-name">
        <h1 class="ly-title">${esc(toys[toy].name)}</h1>
        <div class="ly-sub">${kit.nameParts(toy)}</div>
      </div>
      ${parts.length ? `<img src="${kit.wideOf(toy)}" alt="">` : ''}
    </div>
    ${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${esc(kit.NO_WORDS)}</p>`}
    ${kit.foot()}
  </article>`;
  const title = root.querySelector('h1');
  kit.fitLine(title, title.parentElement.clientWidth - 4, kit.phone() ? 56 : 88);
}

function bibliography() {
  if (kit.phone()) return kit.kinds.map(kit.sourceList).join('');
  // A long category repeats its heading in the next column.
  const count = innerWidth < 1200 ? 2 : 3;
  const limit = Math.ceil(kit.kinds.reduce((n, k) => n + k.rows.length, 0) / count);
  const columns = [''];
  let room = limit;
  kit.kinds.forEach(({ head, rows }, i) => {
    let start = 0;
    while (start < rows.length) {
      if (room < 3 && columns.length < count) {
        columns.push('');
        room = limit;
      }
      const end = columns.length === count ? rows.length : Math.min(rows.length, start + room);
      const body = rows.slice(start, end).map((row, j) => kit.sourceRow(row, `${i}.${start + j}`)).join('');
      columns[columns.length - 1] += `<section class="ly-kind"><h2>${esc(head)}</h2>${body}</section>`;
      room -= end - start;
      start = end;
    }
  });
  return columns.map((html, i) => `<div style="--column:${i}">${html}</div>`).join('');
}

function credits(root, signal) {
  root.innerHTML = `<div class="x01-credits">
    <div class="x01-preface">${kit.mark()}<h1>Attributions</h1>
      <div class="rd">${kit.statement}</div>
    </div>
    <aside class="x01-related">
      <div class="x01-pile"></div>
      <div class="x01-source"></div>${arrows}
    </aside>
    <div class="x01-sources">${bibliography()}</div>
    ${kit.foot()}
  </div>`;
  const box = root.querySelector('.x01-related');
  const stack = staircase(box, signal);
  const label = box.querySelector('.x01-source');
  const initial = kit.kinds.flatMap((kind) => kind.rows).find((row) => row.ids.size);
  let shown;
  function light(row) {
    if (shown === row) return;
    shown = row;
    label.textContent = row.ids.size ? row.what : row.used.join(', ');
    stack.load([...row.ids]);
  }
  light(initial);
  kit.pointAtSources(root, signal, (row) => light(row ?? initial));
}

export default {
  key: 'x01', name: 'Giant Steps', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy);
    else credits(root, signal);
  },
};
