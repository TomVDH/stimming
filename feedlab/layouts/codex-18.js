import * as kit from './kit.js';

const { esc, toys } = kit;
const mod = (i, n) => ((i % n) + n) % n;
const memory = { side: 'toys', roll: 'all', toys: 'pool', vistas: 'window' };
const name = (id) => esc(toys[id].name);
const photo = (id) => `<img draggable="false" src="${kit.stillOf(id)}" alt="">`;
const color = (id) => kit.series[kit.homeOf(id)]?.color ?? 'var(--fg)';

// Each cut leaves the next turn on its clockwise edge.
function turns(box, count, small) {
  const W = box.clientWidth, H = box.clientHeight;
  const tall = H > W, gap = small || tall ? 3 : 5;
  const min = small ? 46 : tall ? 52 : 80;
  const tiles = [];
  let x = 0, y = 0, w = W, h = H, edge = tall ? 1 : 0;
  while (tiles.length < count) {
    const span = edge % 2 ? h : w;
    if (span < 46 + gap + min && tiles.length) break;
    const first = tall && !small && !tiles.length;
    const cut = first ? Math.max(H * 0.55, H - W * 0.625) : span * 0.618;
    const size = Math.max(46, Math.min(span - gap - min, Math.round(cut)));
    // A short series ends in one picture around the centre.
    if (tiles.length + 1 === count && span - size > min * 1.5) {
      tiles.push([x, y, w, h]);
      const d = Math.min(min + gap, w, h);
      x += edge === 0 || edge === 3 ? w - d : 0;
      y += edge === 0 || edge === 1 ? h - d : 0;
      if (count === 1) { x = W - d; y = 0; }
      w = h = d;
      break;
    }
    if (edge % 2) {
      tiles.push([x, y + (edge === 3 ? h - size : 0), w, size]);
      if (edge === 1) y += size + gap;
      h -= size + gap;
    } else {
      tiles.push([x + (edge === 2 ? w - size : 0), y, size, h]);
      if (edge === 0) x += size + gap;
      w -= size + gap;
    }
    edge = (edge + 1) % 4;
  }
  return { tiles, hub: [x, y, w, h], tall };
}

function place(el, [x, y, w, h]) {
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;
}

// Keep the movie at full resolution throughout the turn.
function moveFilm(link, [x, y, w, h], [, , width, height]) {
  const scale = Math.max(w / width, h / height);
  const dx = (width * scale - w) / 2, dy = (height * scale - h) / 2;
  link.style.transform = `translate(${x - dx}px, ${y - dy}px) scale(${scale})`;
  link.style.clipPath = `inset(${dy / scale}px ${dx / scale}px)`;
}

// Fixed links keep keyboard focus and pointer capture through a turn.
function spiral(box, signal, small = false) {
  let ids, at, slots, links, hub, caption, run;
  const current = () => ids[at];
  function show(by = 0) {
    run?.abort();
    const { tiles, tall } = slots;
    const before = new Map(links.map((a, i) => [a.dataset.id, tiles[i]]));
    box.querySelector('.x18-out')?.remove();
    let outgoing;
    if (by > 0 && !kit.calm()) {
      outgoing = document.createElement('a');
      outgoing.className = 'x18-out';
      outgoing.href = kit.page(current());
      outgoing.dataset.id = current();
      outgoing.dataset.noDeal = '';
      outgoing.inert = true;
      outgoing.innerHTML = photo(current());
      place(outgoing, tiles[0]);
      box.prepend(outgoing);
    }
    at = mod(at + by, ids.length);
    const id = current();
    const [x, y, w, h] = slots.hub;
    const start = links.map((a, i) => {
      const key = ids[(at + i) % ids.length];
      a.dataset.id = key;
      a.href = kit.page(key);
      a.setAttribute('aria-label', small || !i ? toys[key].name : `Select ${toys[key].name}`);
      a.title = toys[key].name;
      a.querySelector('img').src = kit.stillOf(key);
      if (before.has(key)) return before.get(key);
      if (by < 0) {
        const [, , width, height] = tiles[0];
        return [tall ? 0 : -width, tall ? -height : 0, width, height];
      }
      return [x, y, w, h];
    });
    hub.href = kit.page(id);
    hub.dataset.id = id;
    hub.setAttribute('aria-label', toys[id].name);
    hub.innerHTML = `<img draggable="false" src="${kit.iconOf(id)}" alt="">`;
    if (caption) {
      caption.innerHTML = `<h1 class="ly-title">${name(id)}</h1>`;
      const [, , width, height] = tiles[0];
      const inset = Math.round(Math.min(width, height) * 0.055);
      caption.style.left = `${inset}px`;
      caption.style.bottom = `${box.clientHeight - height + inset}px`;
      kit.fitLine(caption.querySelector('h1'), width - inset * 2, Math.round(Math.min(154, height * 0.2)));
    }
    const lead = links[0];
    place(lead, tiles[0]);
    const frame = (k) => {
      const t = Math.round(9 * k) / 9;
      links.forEach((a, i) => {
        const rect = tiles[i].map((v, j) => Math.round(start[i][j] * (1 - t) + v * t));
        if (i) place(a, rect);
        else if (t < 1) moveFilm(a, rect, tiles[0]);
        else {
          lead.style.transform = '';
          lead.style.clipPath = '';
        }
      });
      if (outgoing) {
        if (t === 1) outgoing.remove();
        else outgoing.style.transform = tall ? `translateY(-${100 * t}%)` : `translateX(-${100 * t}%)`;
      }
      // The player measures the final crop on this class change.
      box.classList.toggle('x18-turning', t < 1);
    };
    if (!by || kit.calm()) { frame(1); return; }
    run = new AbortController();
    frame(0);
    kit.play(300, frame, AbortSignal.any([signal, run.signal]));
  }
  function deal(list, selected) {
    ids = list;
    at = Math.max(0, ids.indexOf(selected));
    slots = turns(box, ids.length, small);
    box.innerHTML = slots.tiles.map((_, i) =>
      `<a class="x18-photo" draggable="false" data-step="${i}" ${i ? '' : 'data-movie'}><img alt="" draggable="false"></a>`
    ).join('') + '<a class="x18-centre is-held" draggable="false"></a>'
      + (small ? '' : '<div class="x18-caption" aria-live="polite" aria-atomic="true"></div>');
    links = [...box.querySelectorAll('.x18-photo')];
    hub = box.querySelector('.x18-centre');
    caption = box.querySelector('.x18-caption');
    place(hub, slots.hub);
    const [, , w, h] = slots.hub;
    hub.style.setProperty('--x18-icon', `${Math.min(72, w - 6, h - 6)}px`);
    show();
  }
  return {
    deal, current,
    get full() { return ids.length <= links.length; },
    step(by) { if (by % ids.length) show(by); },
    open() { links[0].click(); },
    focus() { links[0].focus({ preventScroll: true }); },
    centre() {
      const r = hub.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    },
  };
}

const arrows = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

function wind(box, dial, step, signal) {
  let drag, suppress = false;
  box.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const [cx, cy] = dial.centre();
    const x = e.clientX, y = e.clientY;
    const angle = Math.hypot(y - cy, x - cx) < 28 ? null : Math.atan2(y - cy, x - cx);
    drag = { id: e.pointerId, cx, cy, x, y, angle, arc: 0, turned: false };
    suppress = false;
    (e.target.closest('a') ?? box).setPointerCapture(e.pointerId);
  }, { signal });
  box.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    const x = e.clientX - drag.cx, y = e.clientY - drag.cy;
    if (!suppress && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    suppress = true;
    box.classList.add('x18-winding');
    const angle = Math.atan2(y, x);
    // Crossing the centre must not count as half a revolution.
    if (Math.hypot(x, y) < 28) { drag.angle = null; return; }
    if (drag.angle !== null) {
      const delta = angle - drag.angle;
      drag.arc += Math.atan2(Math.sin(delta), Math.cos(delta));
    }
    drag.angle = angle;
    const notch = Math.PI / 5;
    const by = Math.trunc(drag.arc / notch);
    if (by) {
      drag.arc -= by * notch;
      drag.turned = true;
      step(by);
    }
  }, { signal });
  const end = (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = drag.x - e.clientX, dy = drag.y - e.clientY;
    if (e.type === 'pointerup' && !drag.turned && Math.max(Math.abs(dx), Math.abs(dy)) >= 46) {
      suppress = true;
      step(Math.sign(Math.abs(dx) > Math.abs(dy) ? dx : dy));
    }
    box.classList.remove('x18-winding');
    drag = null;
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(type, end, { signal });
  box.addEventListener('click', (e) => {
    if (suppress && e.detail) { e.preventDefault(); return; }
    const by = Number(e.target.closest('[data-step]')?.dataset.step);
    if (!by || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    step(by);
    dial.focus();
  }, { signal });
}

function menu(root, signal) {
  root.innerHTML = `<header class="x18-top">${kit.mark()}<nav class="bar x18-sides">
    ${kit.w('data-side="toys"', memory.side === 'toys', 'Toys')}
    ${kit.w('data-side="vistas"', memory.side === 'vistas', 'Vistas')}
    </nav></header><nav class="bar x18-series" aria-label="Series"></nav><main class="x18-dial"></main>`;
  const series = root.querySelector('.x18-series'), box = root.querySelector('.x18-dial');
  const dial = spiral(box, signal);
  function remember() {
    const id = dial.current();
    memory[memory.side] = id;
    root.style.setProperty('--x18-color', color(id));
    for (const b of series.querySelectorAll('[data-roll]')) {
      b.classList.toggle('x18-home', b.dataset.roll === kit.homeOf(id));
      b.setAttribute('aria-pressed', b.dataset.roll === memory.roll);
    }
  }
  function deal(side) {
    if (side) {
      memory.side = side;
      for (const b of root.querySelectorAll('[data-side]')) b.setAttribute('aria-pressed', b.dataset.side === side);
      series.innerHTML = ['all', ...kit.seriesOf(side)].map((key) => {
        const label = esc(kit.series[key]?.name ?? 'All');
        return kit.w(`data-roll="${key}" title="${label}" aria-label="${label}"`, memory.roll === key, key === 'all' ? 'All' : kit.hex(key));
      }).join('');
    }
    dial.deal(kit.rollIds(memory.side, memory.roll), memory[memory.side]);
    remember();
  }
  deal(memory.side);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-side], [data-roll]');
    if (!b) return;
    memory.roll = b.dataset.roll ?? 'all';
    deal(b.dataset.side);
  }, { signal });
  const step = (by) => { dial.step(by); remember(); };
  wind(box, dial, step, signal);
  let sum = 0, last = -Infinity;
  root.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (e.timeStamp - last < 105) return;
    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (sum * delta < 0) sum = 0;
    sum += e.deltaMode ? 40 * delta : delta;
    if (Math.abs(sum) < 36) return;
    step(Math.sign(sum));
    sum = 0;
    last = e.timeStamp;
  }, { signal, passive: false });
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('.ly-rv')) return;
    if (arrows[e.key]) {
      e.preventDefault();
      step(arrows[e.key]);
      dial.focus();
    } else if (e.key === 'Enter' && !e.target.closest?.('a, button')) {
      e.preventDefault();
      dial.open();
    }
  }, { signal });
}

function annex(root, toy) {
  const parts = kit.annexParts(toy);
  const part = (key) => kit.partHtml(parts.find((p) => p.key === key));
  root.innerHTML = `<main class="x18-read">
    ${kit.back(toy)}
    <header class="x18-heading">
      <h1 class="ly-title">${name(toy)}</h1>
      <div class="x18-parts">${kit.nameParts(toy)}</div>
    </header>
    ${parts.length ? `<div class="x18-overture">
      <a class="x18-lead" href="${kit.page(toy)}" data-id="${toy}" data-movie aria-label="${name(toy)}">${photo(toy)}</a>
      ${part('Also try')}${part('Song')}
    </div>
    ${part('Idea')}${part('How')}${part('Attributions')}` :
      `<p class="ly-one">${kit.NO_WORDS}</p>`}
    ${kit.foot()}
  </main>`;
  if (!parts.length) return;
  const also = root.querySelector('.ly-also');
  also.innerHTML = kit.near(toy).map((id, i) =>
    `<a class="x18-near" data-bend="${i}" href="${kit.page(id)}" data-id="${id}">
      ${photo(id)}<span>${name(id)}</span>
    </a>`
  ).join('');
}

function credits(root, signal) {
  root.innerHTML = `<main class="x18-read">
    <h1 class="x18-credit-title">Attributions</h1>
    <div class="rd x18-statement">${kit.statement}</div>
    <div class="x18-index">
      <aside class="x18-margin">
        <div class="x18-source">
          <h2 class="ly-lab"></h2>
          <div class="bar">
            ${kit.w('data-by="-1" aria-label="Previous toy"', false, '←')}
            ${kit.w('data-by="1" aria-label="Next toy"', false, '→')}
          </div>
        </div>
        <div class="x18-sample"></div>
        <div class="x18-used" aria-live="polite"></div>
      </aside>
      <div class="x18-list">${kit.kinds.map(kit.sourceList).join('')}</div>
    </div>
    ${kit.foot()}
  </main>`;
  const margin = root.querySelector('.x18-margin');
  const box = margin.querySelector('.x18-sample'), dial = spiral(box, signal, true);
  const label = margin.querySelector('h2'), used = margin.querySelector('.x18-used');
  const buttons = margin.querySelector('.bar');
  const first = kit.kinds.flatMap((k) => k.rows).find((r) => r.ids.size);
  let active;
  function caption() {
    const id = dial.current();
    used.textContent = toys[id].name;
    label.style.color = color(id);
  }
  function display(row) {
    row ??= first;
    if (active === row) return;
    active = row;
    const ids = kit.shelf.filter((id) => row.ids.has(id));
    label.textContent = row.what;
    if (ids.length) {
      dial.deal(ids);
      caption();
    } else {
      box.textContent = row.used.join(', ');
      label.style.color = '';
      used.textContent = '';
    }
    buttons.hidden = !ids.length || dial.full;
  }
  function step(by) {
    if (!active.ids.size) return;
    dial.step(by);
    caption();
  }
  display(first);
  for (const source of root.querySelectorAll('.ly-src')) {
    source.setAttribute('aria-description', kit.sourceAt(source.dataset.src).used.join(', '));
  }
  kit.pointAtSources(root, signal, display);
  margin.addEventListener('click', (e) => {
    const b = e.target.closest('[data-by]');
    if (b) step(Number(b.dataset.by));
  }, { signal });
  root.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    step(arrows[e.key]);
  }, { signal });
}

export default {
  key: 'x18', name: 'Inward Dial', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy);
    else credits(root, signal);
  },
};

